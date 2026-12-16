
;(()=>{
 window.landStorage=(action,key='data')=>electron.ipcRenderer.invoke('land:storage',action,key)
 window.landSources=(action,id)=>electron.ipcRenderer.invoke('land:sources',action,id)
 const repo='https://github.com/Caesar-Aurelius/ListenLand'
 const links=new Map([['home',repo],['issues',repo+'/issues'],['license','https://github.com/any-listen/any-listen/blob/cbc6abc7af5760d048f7107b459cb9bd14614aa5/LICENSE']])
 window.openLandLink=key=>links.has(key)&&electron.shell.openExternal(links.get(key))
 const scripts=e=>[...e.dataTransfer.files].filter(f=>/\.(js|json)$/i.test(f.name))
 window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()},true)
 window.addEventListener('drop',async e=>{
  if(!e.isTrusted)return
  const files=scripts(e)
  if(!files.length)return
  e.stopImmediatePropagation();e.preventDefault()
  window.dispatchEvent(new CustomEvent('landDrop',{detail:files}))
 },true)
})()
