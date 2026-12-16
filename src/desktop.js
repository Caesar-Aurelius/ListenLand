const {app,BrowserWindow,Menu,Tray,ipcMain}=require('electron')
let w,tray
function show(){if(w){w.restore();w.show();w.focus()}}
if(!app.requestSingleInstanceLock())app.quit()
else{
app.on('second-instance',show)
app.setAppUserModelId('TingYu.Music')
app.whenReady().then(()=>{
const server=require('./server')
server.on('error',e=>{require('electron').dialog.showErrorBox('听屿',e.message);app.quit()})
server.on('listening',()=>{
const icon=__dirname+'/icon.png'
Menu.setApplicationMenu(null)
w=new BrowserWindow({width:1220,height:810,minWidth:930,minHeight:620,icon,titleBarStyle:'hidden',titleBarOverlay:{color:'#f7f8fc',symbolColor:'#333449',height:46},backgroundColor:'#f7f8fc',webPreferences:{sandbox:true,contextIsolation:true}})
w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
w.webContents.on('will-navigate',e=>e.preventDefault())
w.loadURL('http://127.0.0.1:38726/')
w.on('closed',()=>app.quit())
tray=new Tray(icon)
tray.setToolTip('听屿音乐')
tray.on('click',show)
tray.setContextMenu(Menu.buildFromTemplate([{label:'打开听屿',click:show},...['上一首','播放 / 暂停','下一首'].map((label,i)=>({label,click:()=>w.webContents.sendInputEvent({type:'keyDown',keyCode:['Left','Space','Right'][i]})})),{label:'退出',click:()=>app.quit()}]))
if(process.argv.includes('--verify')){
 w.webContents.once('did-finish-load',async()=>{
 await new Promise(r=>setTimeout(r,1200))
 const result=await w.webContents.executeJavaScript("document.querySelector('audio').muted=true;document.querySelector('#all').click();document.querySelectorAll('section div').length")
 await new Promise(r=>setTimeout(r,1700))
 const t=await w.webContents.executeJavaScript("document.querySelector('audio').currentTime")
 console.log('tracks',result,'progress',t)
 require('fs').writeFileSync('work/view.png',(await w.webContents.capturePage()).resize({width:610}).toPNG())
 app.quit()
 })
}
})
})
}
