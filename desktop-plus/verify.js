if(process.argv.includes('--source-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   console.log(await v.executeJavaScript(`(async()=>{
    document.querySelector('#landSourcesBtn').click()
    const d=await window.landSources('check')
    return d.rows.map(x=>[x.id,x.ms,x.down])
   })()`))
   const result=await getMusicUrl({musicInfo:{name:'9420',singer:'麦小兜',id:'test',meta:{source:'wy'}}})
   console.log('local match',result.url.endsWith('.flac'))
   console.log('source cards',await v.executeJavaScript("document.querySelectorAll('#landAudio article').length"))
  }finally{electron.app.quit()}
 },5000))
}
if(process.argv.includes('--land-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   for(const v of electron.webContents.getAllWebContents()){
    if(v.isDestroyed()||!v.getURL().includes('view-main'))continue
    const fs=require('fs')
    const run=code=>v.executeJavaScript(code)
    const delay=ms=>new Promise(r=>setTimeout(r,ms))
    await run(`document.querySelector('#landGear').click();document.querySelector('[data-m="dark"]').click();document.querySelector('#landMenus input').click()`)
    await delay(400)
    fs.writeFileSync('work/dark.png',(await v.capturePage()).resize({width:700}).toPNG())
    console.log('hidden',await run("document.querySelectorAll('.nav-item[hidden]').length"))
    console.log('background',await run(`(async()=>{
      const f=document.querySelector('#landPanel input[type=file]'),c=document.createElement('canvas'),dt=new DataTransfer()
      const blob=await new Promise(ok=>c.toBlob(ok))
      dt.items.add(new File([blob],'test.png',{type:'image/png'}))
      f.files=dt.files
      await f.onchange()
      const ok=getComputedStyle(document.querySelector('#root')).backgroundImage.includes('data:image/jpeg')
      document.querySelector('#clearPic').click()
      return ok
    })()`))
    await run(`document.querySelector('#resetLand').click();document.querySelector('[data-m="light"]').click();document.querySelector('#landClose').click();document.querySelector('button[aria-label*="桌面歌词"]').click()`)
    await delay(1600)
    console.log('lyrics',electron.webContents.getAllWebContents().some(c=>c.getURL().includes('view-lyric')))
    await run(`document.querySelector('button[aria-label*="桌面歌词"]').click()`)
    await delay(600)
    fs.writeFileSync('work/land.png',(await v.capturePage()).resize({width:700}).toPNG())
    fs.writeFileSync('work/land-info.txt',await v.executeJavaScript("JSON.stringify([document.querySelectorAll('.aside-logo').length,document.querySelectorAll('.nav-item').length,document.title,document.body.innerText.slice(0,160)])"))
   }
  }finally{electron.app.quit()}
 },6500))
}
