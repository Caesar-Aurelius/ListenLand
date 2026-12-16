;(()=>{
 const box=document.createElement('div')
 box.id='landOutput'
 box.innerHTML='<select hidden></select><div popover id="landDevices"><strong>音频输出</strong><div role="menu" aria-label="音频输出设备"></div><small>每个设备单独记忆音量</small></div>'
 const menu=box.querySelector('select')
 const panel=box.querySelector('#landDevices'),rows=panel.querySelector('[role=menu]')
 let anchor
 function position(){
  const rect=anchor.getBoundingClientRect()
  if(!anchor.isConnected)return
  panel.style.maxHeight=Math.max(100,rect.top-16)+'px'
  panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,rect.right-panel.offsetWidth))+'px'
  panel.style.top=(rect.top-panel.offsetHeight-8)+'px'
 }
 window.addEventListener('landVolumeOpen',({detail:volume})=>{
  const button=document.createElement('button')
  button.type='button'
  button.className='land-volume-output'
  button.innerHTML='<span>音频输出</span><b></b>›'
  button.setAttribute('aria-haspopup','menu')
  button.setAttribute('aria-controls','landDevices')
  button.onclick=e=>{e.stopPropagation();openDevices(button)}
  volume.append(button)
  label(button)
 })
 function label(button){
  button.querySelector('b').textContent=menu.selectedOptions[0]?.text.split(' · ')[0]||'选择设备'
  button.title=menu.selectedOptions[0]?.text||'选择设备'
 }
 function openDevices(button){
  if(menu.disabled)return
  anchor=button
  if(panel.matches(':popover-open'))return panel.hidePopover()
  panel.showPopover()
  position()
  rows.querySelector('[aria-checked=true]')?.focus()
 }
 panel.ontoggle=()=>anchor?.setAttribute('aria-expanded',String(panel.matches(':popover-open')))
 window.addEventListener('resize',()=>{if(panel.matches(':popover-open'))position()})
 panel.onkeydown=e=>{
  const n=rows.children.length,i=Array.from(rows.children).indexOf(document.activeElement)
  const index={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key]
  if(index===undefined&&e.key!=='Escape')return
  e.stopPropagation()
  e.preventDefault()
  if(e.key==='Escape'){panel.hidePopover();anchor?.focus()}
  else rows.children[index]?.focus()
 }
 let api,serial=0
 function describe(){
  document.querySelectorAll('.land-volume-output').forEach(label)
  const focused=rows.contains(document.activeElement)
  rows.replaceChildren(...Array.from(menu.options,opt=>{
   const item=document.createElement('button')
   item.type='button'
   item.setAttribute('role','menuitemradio')
   item.setAttribute('aria-checked',String(opt.selected))
   item.tabIndex=opt.selected?0:-1
   const [title,...detail]=opt.text.split(' · ')
   item.textContent=title
   if(detail.length){
    const sub=document.createElement('small')
    sub.textContent=detail.join(' · ')
    item.append(sub)
   }
   item.onclick=()=>{
    panel.hidePopover()
    ;anchor?.focus()
    if(!opt.selected&&!menu.disabled){menu.value=opt.value;menu.dispatchEvent(new Event('change'))}
   }
   return item
  }))
  if(focused)rows.querySelector('[aria-checked=true]')?.focus()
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
  }catch{for(const button of document.querySelectorAll('.land-volume-output'))button.title='无法读取音频输出设备，请在设置 → 播放中重试'}
 }
 menu.onchange=async()=>{
  menu.disabled=true
  try{await api.saveOutput(menu.value)}
  catch{alert('切换失败，请确认声卡已连接。')}
  finally{await refresh();menu.disabled=false}
 }
 document.body.append(box)
 import('./MediaDevice.js').then(mod=>{
  api=mod
  api.outputEvents.on('mediaDeviceChanged',refresh)
  navigator.mediaDevices?.addEventListener('devicechange',refresh)
  window.addEventListener('focus',refresh)
  refresh()
 }).catch(err=>console.error('音频输出',err))
})()
window.addEventListener('landBoostFailed',()=>alert('音量保护无法启动，已关闭增强。'))
