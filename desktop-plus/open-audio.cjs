const fs=require('node:fs')
function wire(electron){
 const path=require('node:path'),fs=require('node:fs')
 const pending=new Map()
 let target,timer
 const trusted=e=>e.senderFrame===e.sender.mainFrame&&e.sender.getURL().split(/[?#]/)[0].endsWith('/view-main/index.html')
 function send(){
  if(!target||target.isDestroyed()||!pending.size)return
  target.send('land:open-audio',[...pending.values()])
  pending.clear()
 }
 function add(args,cwd){
  if(!Array.isArray(args))return
  for(const arg of args){
   if(typeof arg!=='string'||arg.startsWith('-')||!/[.](mp3|flac|m4a|wav|ogg|oga)$/i.test(arg))continue
   const file=path.resolve(cwd,arg)
   if(process.platform!=='darwin'&&!/^[a-z]:[\\/]/i.test(file))continue
   try{if(fs.statSync(file).isFile())pending.set(process.platform==='darwin'?file:file.toLowerCase(),file)}catch{}
  }
  if(!pending.size)return
  clearTimeout(timer)
  timer=setTimeout(send,400)
 }
 electron.ipcMain.on('land:audio-ready',e=>{
  if(!trusted(e))return
  target=e.sender
  send()
 })
 electron.ipcMain.on('land:audio-drop',(e,files)=>{if(trusted(e))add(files,process.cwd())})
 if(process.platform==='darwin')electron.app.on('open-file',(event,file)=>{
  event.preventDefault()
  add([file],process.cwd())
 })
 electron.app.on('second-instance',(_,argv,cwd)=>add(argv.slice(1),cwd))
 add(process.argv.slice(1),process.cwd())
}
function preload(electron){
 window.landListenAudio=callback=>{
  electron.ipcRenderer.on('land:open-audio',(_,paths)=>callback(paths))
  electron.ipcRenderer.send('land:audio-ready')
 }
 window.addEventListener('drop',e=>{
  if(!e.isTrusted)return
  const paths=[...e.dataTransfer.files].filter(f=>/[.](mp3|flac|m4a|wav|ogg|oga)$/i.test(f.name)).map(f=>electron.webUtils.getPathForFile(f)).filter(Boolean)
  if(!paths.length)return
  e.preventDefault()
  e.stopImmediatePropagation()
  electron.ipcRenderer.send('land:audio-drop',paths)
 },true)
}
function renderer(){
 let chain=Promise.resolve()
 const ready=()=>window.landListenAudio(paths=>{
  chain=chain.then(async()=>{
   const tracks=await Xg(paths)
   if(!tracks.length)throw Error('无法读取所选音频文件')
   await wv(tracks,'','local',true)
   const index=Z.playList.findIndex(item=>item.musicInfo.id===tracks[0].id)
   if(index<0)throw Error('加入播放队列失败')
   j0(index)
  }).catch(error=>{console.error(error);window.alert('听屿音乐：'+error.message)})
 })
 if(Z.inited)ready()
 else{
  const off=X.on('inited',value=>{if(value){off();ready()}})
 }
}
module.exports=function install(base,view,main){
 const bundle=view+fs.readdirSync(view).find(f=>/^index[\w-]+\.js$/.test(f))
 const code=fs.readFileSync(bundle,'utf8')
 for(const key of ['Xg=async e=>q.createLocalMusicInfos(e)','wv=async(e,t,n=','j0=(e,t=-1)=>','Z.inited'])if(!code.includes(key))throw Error('音频文件接口不匹配 '+key)
 const src=fs.readFileSync(main,'utf8'),anchor='electron.app.on("second-instance", (event, argv, cwd) => {'
 if(src.split(anchor).length!==2)throw Error('单实例入口不匹配')
 fs.writeFileSync(main,src.replace(anchor,()=>';('+wire+')(electron);\n'+anchor))
 fs.appendFileSync(base+'/dist/electron/view-main.preload.js','\n;('+preload+')(electron);\n')
 fs.appendFileSync(bundle,'\n;('+renderer+')();\n')
}
