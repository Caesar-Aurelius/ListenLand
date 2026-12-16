const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
const {openMedia}=require('./source-input.cjs')
const qualities=['auto','128k','320k','flac','flac24bit','master']
function filename(t){
 const part=s=>String(s||'').normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim().slice(0,72).replace(/[. ]+$/,'')
 return (part(t.name)||'未知歌曲')+' - '+(part(t.singer)||'未知歌手')
}
function format(b){
 const head=b.toString('latin1',0,12)
 if(head.startsWith('fLaC'))return 'flac'
 if(head.startsWith('OggS'))return 'ogg'
 if(head.startsWith('RIFF')&&head.slice(8)==='WAVE')return 'wav'
 if(head.slice(4,8)==='ftyp')return 'm4a'
 if(b[0]===255&&(b[1]&246)===240)return 'aac'
 if(head.startsWith('ID3')||b[0]===255&&(b[1]&224)===224)return 'mp3'
 throw Error('返回的内容不是支持的音频格式')
}
function within(job,signal,ms){
 return new Promise((resolve,reject)=>{
  const stop=()=>reject(Error('已暂停')),timer=setTimeout(()=>reject(Error('请求超时')),ms)
  signal.addEventListener('abort',stop,{once:true})
  if(signal.aborted)stop()
  Promise.resolve(job).then(resolve,reject).finally(()=>{clearTimeout(timer);signal.removeEventListener('abort',stop)})
  timer.unref?.()
 })
}
function create({data,dir,resolve,pic,lyric,open=openMedia}){
 const file=path.join(data,'listenland-downloads.json')
 let state={dir,quality:'auto',tasks:[]}
 if(fs.existsSync(file)){
  try{
   const saved=JSON.parse(fs.readFileSync(file,'utf8'))
   if(!Array.isArray(saved.tasks)||!path.isAbsolute(saved.dir))throw Error('下载记录损坏')
   state=saved
  }catch{fs.renameSync(file,file+'.'+Date.now()+'.bak')}
 }
 const {tasks}=state
 let active=null
 const save=()=>{fs.writeFileSync(file+'.new',JSON.stringify(state));fs.renameSync(file+'.new',file)}
 for(const t of tasks)if(['下载中','等待中','解析中','保存附件'].includes(t.status))t.status=t.file?'完成':'已暂停'
 const find=s=>tasks.findLast(t=>t.status==='完成'&&t.song.id===s.id&&t.file&&fs.existsSync(t.file))
 function snapshot(){
  return {dir:state.dir,quality:state.quality,rows:tasks.map(({id,song,quality,status,bytes,size,error,file,extra,actual})=>({id,actual,name:song.name,singer:song.singer,quality,status,bytes,size,error,file,extra}))}
 }
 async function extras(t,signal){
  const base=t.file.slice(0,t.file.lastIndexOf('.'))
  const write=(ext,b)=>fs.writeFileSync(base+'.'+ext,b,{flag:'wx'})
  const attach=async()=>{
   const {url}=await pic(t.song)
   const res=await open(url,signal)
   let n=0,parts=[]
   for await(const b of res){if((n+=b.length)>12*1024*1024)throw Error();parts.push(b)}
   const b=Buffer.concat(parts)
   const ext=b[0]===255&&b[1]===216?'jpg':b.readUInt32BE(0)===0x89504e47?'png':b.toString('ascii',8,12)==='WEBP'?'webp':null
   if(!ext)throw Error()
   write(ext,b)
   return '封面'
  }
  const words=async()=>{
   const info=await lyric(t.song)
   const lrc=info?.info?.lyric
   if(typeof lrc!=='string'||!lrc.trim()||lrc.length>2000000)throw Error()
   signal.throwIfAborted()
   write('lrc',lrc)
   return '歌词'
  }
  const results=await Promise.allSettled([within(attach(),signal,9000),within(words(),signal,9000)])
  t.extra=results.filter(r=>r.status==='fulfilled').map(r=>r.value).join('、')
 }
 async function transfer(t,signal){
  const tmp=path.join(t.dir,'.listenland-'+randomUUID()+'.part')
  let stream
  try{
   fs.mkdirSync(t.dir,{recursive:true})
   t.status='解析中';t.bytes=0;t.size=0;t.error=''
   const result=await within(resolve(t.song,t.quality),signal,25000)
   signal.throwIfAborted()
   if(!result?.url||result.freeTrialInfo)throw Error('没有可下载的完整音频')
   const res=await open(result.url,AbortSignal.any([signal,AbortSignal.timeout(600000)]))
   t.size=Number(res.headers['content-length'])||0
   t.actual=result.quality|| (t.quality==='auto'?'128k':t.quality)
   t.status='下载中'
   stream=await fs.promises.open(tmp,'wx')
   let head=Buffer.alloc(0)
   for await(const chunk of res){
    signal.throwIfAborted()
    if(head.length<12)head=Buffer.concat([head,chunk.subarray(0,12)])
    if((t.bytes+=chunk.length)>1024**3)throw Error('文件超过 1 GB')
    await stream.writeFile(chunk)
   }
   await stream.close();stream=null
   if(t.bytes<1024||t.size&&t.size!==t.bytes)throw Error('音频不完整')
   const ext=format(head)
   signal.throwIfAborted()
   const base=path.join(t.dir,filename(t.song))
   for(let i=0;i<10000;i++){
    const dest=base+(i?' ('+i+')':'')+'.'+ext
    try{await fs.promises.copyFile(tmp,dest,fs.constants.COPYFILE_EXCL);t.file=dest;break}
    catch(e){if(e.code!=='EEXIST')throw e}
   }
   if(!t.file)throw Error('同名文件过多')
   t.status='保存附件';save()
   await extras(t,AbortSignal.any([signal,AbortSignal.timeout(9500)]))
   t.status='完成'
  }finally{
   if(stream)await stream.close().catch(()=>{})
   fs.rmSync(tmp,{force:true})
  }
 }
 function pump(){
  if(active)return
  const t=tasks.find(x=>x.status==='等待中')
  if(!t)return
  const controller=new AbortController()
  active={t,controller}
  transfer(t,controller.signal).catch(e=>{
   t.status=t.file?'完成':controller.signal.aborted?'已暂停':'失败'
   if(t.status==='失败')t.error=/^(下载失败 HTTP|请求超时|音频不完整|返回的内容|没有可下载|文件超过)/.test(e.message)?e.message:'音源或目录不可用，请检查后重试'
  }).finally(()=>{active=null;save();pump()}).catch(console.error)
 }
 function action(op,arg){
  let added=0
  if(op==='add'){
   if(!qualities.includes(arg.quality)||!Array.isArray(arg.songs)||arg.songs.length>10000)throw Error('音质或曲目数量无效')
   state.quality=arg.quality
   const known=new Set(tasks.filter(t=>t.status!=='完成'||fs.existsSync(t.file)).map(t=>JSON.stringify([t.song.id,t.quality,t.dir])))
   for(const song of arg.songs){
    if(!song?.id||!song.name||song.isLocal||!song.meta)continue
    const key=JSON.stringify([song.id,state.quality,state.dir])
    if(known.has(key))continue
    known.add(key)
    tasks.push({id:randomUUID(),song,quality:state.quality,dir:state.dir,status:'等待中'})
    added++
   }
  }else if(op==='dir')state.dir=arg
  else if(op==='pause'||op==='retry'){
   const t=tasks.find(t=>t.id===arg)
   if(!t)throw Error('任务不存在')
   if(op==='pause'){
    if(t.status==='等待中')t.status='已暂停'
    else if(active?.t===t&&!t.file)active.controller.abort()
   }else if(['失败','已暂停'].includes(t.status))t.status='等待中'
  }else if(op!=='list')throw Error('未知操作')
  if(op!=='list'){save();pump()}
  return {...snapshot(),added}
 }
 return {action,find,snapshot}
}
function init(data,electron,api){
 const dir=process.env.LISTENLAND_MUSIC||(fs.existsSync('E:/Music/download')?'E:/Music/download':path.join(electron.app.getPath('music'),'听屿下载'))
 const manager=create({data,dir,...api})
 electron.ipcMain.handle('land:downloads',async(e,op,arg)=>{
  if(!e.senderFrame.url.split('?')[0].endsWith('/view-main/index.html'))throw Error('无效窗口')
  if(op==='dir'){
   const result=await electron.dialog.showOpenDialog({title:'选择歌曲下载目录',properties:['openDirectory','createDirectory']})
   if(result.canceled)return manager.snapshot()
   arg=result.filePaths[0]
  }
  if(op==='open'){
   const s=manager.snapshot(),row=s.rows.find(t=>t.id===arg)
   if(row?.file)electron.shell.showItemInFolder(row.file)
   else{
    fs.mkdirSync(s.dir,{recursive:true})
    const err=await electron.shell.openPath(s.dir)
    if(err)throw Error(err)
   }
   return s
  }
  return manager.action(op,arg)
 })
 return manager
}
module.exports={create,init,format}
