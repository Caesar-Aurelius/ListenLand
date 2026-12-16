// LX files are staged, never executed in the renderer.
;(()=>{
 window.landSources=(action,id)=>electron.ipcRenderer.invoke('land:sources',action,id)
 const scripts=e=>[...e.dataTransfer.files].filter(f=>/\.js$/i.test(f.name))
 window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()},true)
 window.addEventListener('drop',async e=>{
  if(!e.isTrusted)return
  const files=scripts(e)
  if(!files.length)return
  e.stopImmediatePropagation();e.preventDefault()
  const messages=[]
  for(const f of files){
   if(f.size>2097152){messages.push(f.name+' 超过 2 MB');continue}
   messages.push(await electron.ipcRenderer.invoke('land:lx',f.name,await f.text()))
  }
  alert(messages.join('\n'))
 },true)
})()
