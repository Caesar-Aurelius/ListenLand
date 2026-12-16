electron.app.setAppUserModelId('ListenLand.Plus')
electron.app.on('browser-window-created',(_,win)=>{
 win.on('page-title-updated',(event,title)=>{
  if(title.includes('Any Listen')){event.preventDefault();win.setTitle(title.replaceAll('Any Listen','听屿音乐'))}
 })
})
