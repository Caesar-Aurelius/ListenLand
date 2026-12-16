const fs=require('node:fs'),p=require('node:path')
const dbName='anylisten.data.db'
const settings=['config.json','hot_key.json','data.json','list_scroll_position.json','listenland-sources.json','play_time']
const exists=fs.existsSync
function snapshot(src,dest){
 const {DatabaseSync}=require('node:sqlite')
 const db=new DatabaseSync(p.join(src,dbName),{readOnly:true})
 try{
  db.prepare('SELECT count(*) FROM my_list_music_info').get()
  db.prepare('VACUUM INTO ?').run(p.join(dest,dbName))
 }finally{db.close()}
 const copy=new DatabaseSync(p.join(dest,dbName),{readOnly:true})
 try{if(copy.prepare('pragma quick_check').get().quick_check!=='ok')throw Error('音乐库校验失败')}
 finally{copy.close()}
 for(const name of settings){
  const f=p.join(src,name)
  if(!exists(f))continue
  const bytes=fs.readFileSync(f)
  if(name==='config.json')JSON.parse(bytes)
  fs.writeFileSync(p.join(dest,name),bytes)
 }
}
function copyMissing(src,dst){
 if(!exists(src))return
 const info=fs.lstatSync(src)
 if(info.isSymbolicLink())throw Error('迁移目录包含链接')
 if(info.isDirectory()){
  if(exists(dst)&&!fs.lstatSync(dst).isDirectory())throw Error('目标目录不可用')
  fs.mkdirSync(dst,{recursive:true})
  for(const f of fs.readdirSync(src)){
   if(!['temp','logs','cache'].includes(f)&&!f.endsWith('.log'))copyMissing(p.join(src,f),p.join(dst,f))
  }
 }else if(info.isFile()&&!exists(dst))fs.writeFileSync(dst,fs.readFileSync(src),{flag:'wx'})
}
module.exports=function migrate(dir,version,roaming=process.env.APPDATA){
 if(!roaming)return
 const state=p.join(roaming,'ListenLand'),pointer=p.join(state,'last-library.json')
 const db=p.join(dir,dbName),marker=p.join(dir,'listenland-profile.json')
 fs.mkdirSync(state,{recursive:true})
 fs.mkdirSync(dir,{recursive:true})
 const previous=exists(marker)?JSON.parse(fs.readFileSync(marker,'utf8')):null
 if(!exists(db)){
  if(previous)throw Error('原音乐库文件缺失，请检查 '+dir+' 下的 backup 文件夹')
  const candidates=[p.join(roaming,'听屿音乐','AnyListenDatas'),p.join(roaming,'听屿完整版','AnyListenDatas'),p.join(roaming,'any-listen','AnyListenDatas')]
  if(exists(pointer))candidates.unshift(JSON.parse(fs.readFileSync(pointer,'utf8')).dir)
  const src=candidates.find(d=>typeof d==='string'&&exists(p.join(d,dbName)))
  if(src){
   const stage=fs.mkdtempSync(p.join(dir,'import-'))
   snapshot(src,stage)
   for(const name of settings)copyMissing(p.join(stage,name),p.join(dir,name))
   copyMissing(p.join(src,'extension'),p.join(dir,'extension'))
   const {DatabaseSync}=require('node:sqlite')
   const staged=new DatabaseSync(p.join(stage,dbName),{readOnly:true})
   try{staged.prepare('VACUUM INTO ?').run(db)}finally{staged.close()}
  }
 }
 if(!previous||previous.version!==version){
  if(exists(db)){
   const backups=p.join(dir,'backup')
   fs.mkdirSync(backups,{recursive:true})
   snapshot(dir,fs.mkdtempSync(p.join(backups,'listenland-')))
  }
  if(exists(db))atomic(marker,{version})
 }
 if(exists(db)&&(!exists(pointer)||fs.readFileSync(pointer,'utf8')!==JSON.stringify({dir})))atomic(pointer,{dir})
}
function atomic(file,value){
 const temp=file+'.'+process.pid+'.tmp'
 fs.writeFileSync(temp,JSON.stringify(value))
 try{fs.renameSync(temp,file)}catch(error){
  if(error.code!=='EXDEV')throw error
  fs.writeFileSync(file,JSON.stringify(value))
  fs.unlinkSync(temp)
 }
}
