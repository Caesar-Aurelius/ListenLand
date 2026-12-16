const fs=require('node:fs'),p=require('node:path')
const inside=(root,file)=>{const r=p.relative(root,file);return !p.isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+p.sep)}
function verify(dir){
 if(!fs.lstatSync(dir).isDirectory()||p.relative(fs.realpathSync.native(dir),dir))throw Error('目录不可用或指向链接：'+dir)
}
function check(dir,roots){
 verify(p.dirname(dir))
 if(roots.some(root=>inside(root,dir)||inside(dir,root)))throw Error('请选择与原数据、缓存相互独立的目录')
 if(fs.existsSync(dir)){
  verify(dir)
  if(fs.readdirSync(dir).length)throw Error('目标目录已有内容，请换一个位置')
 }
 fs.accessSync(p.dirname(dir),fs.constants.W_OK)
}
function boot(home,{ipcMain,dialog,shell}){
 home=fs.realpathSync.native(home)
 const file=p.join(home,'land-storage.json')
 const cfg=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{}
 const data=cfg.data||p.join(home,'AnyListenDatas'),cache=cfg.cache||p.join(data,'cache')
 const save=obj=>{fs.writeFileSync(file+'.new',JSON.stringify(obj));fs.renameSync(file+'.new',file);Object.assign(cfg,obj)}
 if(cfg.data&&p.basename(data)!=='ListenLandData'||cfg.cache&&p.basename(cache)!=='ListenLandCache')throw Error('存储目录配置异常')
 if(cfg.data)verify(data)
 if(cfg.cache){
  if(!fs.existsSync(cache))fs.mkdirSync(cache)
  verify(cache)
 }
 const pending=cfg.pending||{}
 const legacy=p.join(process.env.APPDATA||home,'any-listen','AnyListenDatas')
 const dbName='anylisten.data.db'
 const available=()=>!cfg.data&&fs.existsSync(p.join(legacy,dbName))
 const paths={data,cache,temp:p.join(data,'temp'),backup:p.join(data,'backup','db_backups')}
 const clear=kind=>{
  const root=paths[kind]
  if(!fs.existsSync(root))return
  verify(root)
  if(kind==='backup')verify(p.dirname(root))
  function walk(dir){
   for(const item of fs.readdirSync(dir,{withFileTypes:true})){
    const f=p.join(dir,item.name)
    if(item.isDirectory()){verify(f);walk(f)}
    else if(item.isFile()&&(kind!=='backup'||/^anylisten\.data\.db\.\d+-\d+\.bak$/.test(item.name)))fs.unlinkSync(f)
   }
  }
  walk(root)
 }
 try{
  if(cfg.restore){
   if(!available())throw Error('未找到 Any Listen 音乐库')
   const dest=p.join(fs.mkdtempSync(p.join(home,'import-')),'ListenLandData')
   fs.mkdirSync(dest)
   const {DatabaseSync}=require('node:sqlite')
   const source=new DatabaseSync(p.join(legacy,dbName),{readOnly:true})
   try{
    source.prepare('SELECT count(*) FROM my_list_music_info').get()
    source.prepare('VACUUM INTO ?').run(p.join(dest,dbName))
   }finally{source.close()}
   const ext=p.join(legacy,'extension')
   if(fs.existsSync(ext))fs.cpSync(ext,p.join(dest,'extension'),{recursive:true,filter:f=>{
    if(fs.lstatSync(f).isSymbolicLink())throw Error('扩展目录存在链接')
    return !f.endsWith('.log')
   }})
   for(const name of ['config.json','hot_key.json','listenland-sources.json']){
    if(fs.existsSync(p.join(data,name)))fs.copyFileSync(p.join(data,name),p.join(dest,name))
   }
   save({...cfg,data:dest,restore:false,imported:true})
  }else if(cfg.revert){
   verify(p.join(home,'AnyListenDatas'))
   save({...cfg,data:null,revert:false,imported:false})
  }
  if(cfg.clean){
   for(const kind of cfg.clean)if(['cache','temp','backup'].includes(kind))clear(kind)
   save({...cfg,clean:[]})
  }
  if(pending.data||pending.cache){
   for(const key of Object.keys(pending)){
    const dest=pending[key]
    if(!['data','cache'].includes(key)||p.basename(dest)!==(key==='data'?'ListenLandData':'ListenLandCache'))throw Error('目标目录配置异常')
    check(dest,[home,data,cache,...Object.values(pending).filter(x=>x!==dest)])
    if(key==='data'){
     verify(data)
     fs.cpSync(data,dest,{recursive:true,force:false,errorOnExist:true,filter:f=>{
      if([p.join(data,'cache'),paths.temp].includes(f))return false
      if(fs.lstatSync(f).isSymbolicLink())throw Error('无法迁移链接 '+f)
      return true
     }})
    }else fs.mkdirSync(dest,{recursive:true})
   }
   save({...cfg,...pending,pending:{}})
  }
 }catch(err){
  dialog.showErrorBox('存储操作未完成，继续使用原目录',err.message)
  save({...cfg,pending:{},clean:[],restore:false,revert:false})
 }
 const dataPath=cfg.data||p.join(home,'AnyListenDatas'),cacheDataPath=cfg.cache||p.join(dataPath,'cache')
 const current={data:dataPath,cache:cacheDataPath,temp:p.join(dataPath,'temp'),backup:p.join(dataPath,'backup','db_backups')}
 async function size(dir){
  let n=0
  try{
   for(const entry of await fs.promises.readdir(dir,{withFileTypes:true})){
    const f=p.join(dir,entry.name)
    if(f===p.join(dataPath,'cache')||f===current.temp)continue
    if(entry.isDirectory())n+=await size(f)
    else if(entry.isFile())n+=(await fs.promises.stat(f)).size
   }
  }catch{}
  return n
 }
 ipcMain.handle('land:storage',async(e,action,key)=>{
  if(!e.senderFrame.url.split('?')[0].endsWith('/view-main/index.html'))throw Error('无效窗口')
  const dir=current[key]
  if(!Object.hasOwn(current,key))throw Error('未知目录')
  if(action==='restore'||action==='revert'){
   const restore=action==='restore'
   if(restore?!available():!cfg.imported)throw Error('当前无法切换音乐库')
   if(Object.keys(cfg.pending||{}).length||cfg.clean?.length)throw Error('请先完成或撤销存储操作')
   const result=await dialog.showMessageBox({type:'question',buttons:['取消','确认切换'],cancelId:0,defaultId:0,
    message:restore?'复制 Any Listen 歌单和扩展到独立音乐库？':'切回导入前的音乐库？',
    detail:(restore?legacy+'\n已启用的扩展和音源脚本也会运行，请确认来源可信。\n':'')+'下次启动时切换。两份数据均保留，不合并。'})
   if(result.response===1)save({...cfg,restore,revert:!restore})
  }else if((cfg.restore||cfg.revert)&&['pick','clean'].includes(action))throw Error('请先完成或撤销音乐库切换')
  else if(action==='pick'&&['data','cache'].includes(key)){
   const choice=await dialog.showOpenDialog({title:'选择存放位置，将自动创建听屿专用子目录',properties:['openDirectory','createDirectory']})
   if(!choice.canceled){
    const dest=p.join(fs.realpathSync.native(choice.filePaths[0]),key==='data'?'ListenLandData':'ListenLandCache')
    check(dest,[home,dataPath,cacheDataPath,cfg.pending?.[key==='data'?'cache':'data']].filter(Boolean))
    save({...cfg,pending:{...cfg.pending,[key]:dest}})
   }
  }else if(action==='open'){
   const error=await shell.openPath(dir)
   if(error)throw Error(error)
  }else if(action==='cancel')save({...cfg,pending:{},clean:[],restore:false,revert:false})
  else if(action==='clean'&&key!=='data'){
   const answer=await dialog.showMessageBox({type:'warning',buttons:['取消','确认清理'],cancelId:0,defaultId:0,
    message:'下次启动时清理'+({cache:'播放缓存',temp:'临时文件',backup:'数据库自动备份'})[key]+'？',detail:dir+'\n删除后不可恢复。歌单、收藏和原始音乐会保留。'})
   if(answer.response===1)save({...cfg,clean:[...new Set([...(cfg.clean||[]),key])]})
  }
  return {available:available(),imported:cfg.imported,switching:cfg.restore||cfg.revert,current,pending:cfg.pending||{},clean:cfg.clean||[],sizes:Object.fromEntries(await Promise.all(Object.entries(current).map(async([k,d])=>[k,await size(d)])))}
 })
 return {dataPath,cacheDataPath}
}
module.exports=boot
