;(()=>{
 const box=document.createElement('label')
 box.id='landOutput'
 box.innerHTML='<span>输出</span><select aria-label="音频输出设备"></select>'
 const menu=box.querySelector('select')
 box.onclick=e=>{
  if(e.target===menu||menu.disabled||!menu.showPicker)return
  e.preventDefault()
  menu.focus()
  menu.showPicker()
 }
 let api,serial=0
 function describe(){
  const name=menu.selectedOptions[0]?.text
  if(name)box.title='音频输出设备 · '+name+'\n音量按输出设备单独记忆'
 }
 async function refresh(){
  const stamp=++serial
  try{
   const list=await api.listOutputs()
   if(stamp!==serial)return
   const devices=new Map([['default','跟随系统']])
   for(const d of list){
    if(!d.deviceId)continue
    const label=d.label.replace(/^(Default|默认|Communications|通信)\s*[-–]\s*/i,'')
    if(d.deviceId==='default')devices.set('default',label&&label!=='Default'?'跟随系统 · '+label:'跟随系统')
    else devices.set(d.deviceId,(d.deviceId==='communications'?'通信 · ':'')+(label||'输出设备 '+devices.size))
   }
   menu.replaceChildren(...Array.from(devices,([id,name])=>new Option(name,id)))
   const id=api.currentOutput()
   menu.value=devices.has(id)?id:'default'
   describe()
  }catch{box.title='无法读取音频输出设备，请在设置 → 播放中重试'}
 }
 menu.onchange=async()=>{
  menu.disabled=true
  try{await api.saveOutput(menu.value)}
  catch{alert('切换失败，请确认声卡已连接。')}
  finally{menu.disabled=false;await refresh()}
 }
 function mount(){
  const left=document.querySelector('.toolbar>.left')
  if(!left||box.parentNode===left)return
  left.append(box)
  refresh()
 }
 import('./MediaDevice.js').then(mod=>{
  api=mod
  api.outputEvents.on('mediaDeviceChanged',refresh)
  navigator.mediaDevices?.addEventListener('devicechange',refresh)
  window.addEventListener('focus',refresh)
  mount()
  new MutationObserver(()=>{if(!box.isConnected)mount()}).observe(document.body,{childList:true,subtree:true})
 }).catch(err=>console.error('音频输出',err))
})()
window.addEventListener('landBoostFailed',()=>alert('音量保护无法启动，已关闭增强。'))
