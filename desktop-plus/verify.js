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
if(process.argv.includes('--storage-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   await v.executeJavaScript("location.hash='/settings'")
   await new Promise(r=>setTimeout(r,1200))
   console.log(await v.executeJavaScript(`(async()=>{
    document.querySelector('#storageEntry').click()
    await new Promise(r=>setTimeout(r,1200))
    return document.querySelector('#landStoragePanel').innerText
   })()`))
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },5000))
}
if(process.argv.includes('--probe-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const test=code=>v.executeJavaScript(code)
   await test("document.querySelector('#landImportBtn').click()")
   await new Promise(r=>setTimeout(r,500))
   console.log('buttons',await test("document.querySelectorAll('#landImportPanel section').length"))
   const row=await test("window.landImport('list').then(rows=>rows.find(x=>x.group==='lx'&&x.enabled))")
   if(!row)throw Error('no fixture')
   console.log('probe',await test("window.landImport('probe',"+JSON.stringify(row)+")").catch(e=>e.message))
   if(appState.dataPath.includes('check-plus')&&row.name==='ListenLandFixture'){
    const result=test("window.landImport('remove',"+JSON.stringify(row)+")")
    await test(`new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{clearInterval(poll);reject(Error('confirmation missing'))},3000)
     const poll=setInterval(()=>{
      const button=document.querySelector('#landRemove button[value=remove]')
      if(button){clearTimeout(timer);clearInterval(poll);button.click();resolve(true)}
     },50)
    })`)
    console.log('remove',await result)
   }
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },6500))
}
if(process.argv.includes('--ui-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   const wait=ms=>new Promise(r=>setTimeout(r,ms))
   const shot=async name=>{await wait(550);require('fs').writeFileSync('work/'+name+'.png',(await v.capturePage()).resize({width:840}).toPNG())}
   await run("document.querySelector('#root').classList.remove('landPic');document.querySelector('[data-m=light]').click();location.hash='/settings?type=app&id=hotkey'")
   await wait(800)
   console.log(await run("document.querySelector('.settings-title')?.textContent"))
   await shot('keys')
   await run("document.querySelector('#storageEntry').click()")
   await shot('storelight')
   await run("document.querySelector('[data-m=dark]').click()")
   await shot('storedark')
   await run("document.querySelector('#landStoragePanel').close()")
   await shot('keysdark')
   await run("document.querySelector('#landImportBtn').click()")
   await shot('manage')
   v.setZoomFactor(1.25)
   await shot('manage-small')
   await run(`document.querySelector('#landImportPanel').close()
    document.querySelector('#storageEntry').click()`)
   await wait(500)
   await run(`for(const row of document.querySelectorAll('#landStoragePanel section:has(nav)')){
    const next=document.createElement('p');next.className='next';next.textContent='重启后 → E:/Music/ListenLand/'+row.dataset.kind;row.querySelector('nav').before(next)
   }`)
   await shot('store-small')
   v.setZoomFactor(1)
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },4500))
}
if(process.argv.includes('--music-ui-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   const shot=async name=>{await new Promise(r=>setTimeout(r,700));require('fs').writeFileSync('work/'+name+'.png',(await v.capturePage()).resize({width:900}).toPNG())}
   await run("document.querySelector('#root').classList.remove('landPic');document.querySelector('[data-m=light]').click();document.querySelector('.my-list-container .list-item .container').click()")
   await shot('library')
   console.log(await run(`['.toolbar input','.name-cell','.my-list','.player-inner button','.control-btns','.my-list-container .list-item'].map(s=>{let el=document.querySelector(s),arr=[];while(el&&arr.length<7){arr.push(el.className);el=el.parentElement}return arr.join(' / ')}).join('\\n')`))
   await run("document.querySelector('[data-m=dark]').click()")
   await shot('library-night')
   await run("document.querySelectorAll('.my-list-container .list-item .container')[2]?.click()")
   v.setZoomFactor(1.25)
   await shot('playlist-small')
   v.setZoomFactor(1)
   await run("document.querySelector('.player-inner button').click()")
   await shot('now-night')
   console.log(await run("(()=>{const pic=document.querySelector('.play-detail .cover .empty-pic');if(!pic)return 'artwork';const s=getComputedStyle(pic,'::before');return [s.content,s.width,s.height,s.backgroundImage.slice(0,50)]})()"))
   await run("document.querySelector('[data-m=light]').click()")
   await shot('now')
   v.setZoomFactor(1.25)
   await shot('now-small')
   v.setZoomFactor(1)
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },4800))
}
if(process.argv.includes('--outputs-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   console.log('choices',await run("Array.from(document.querySelectorAll('#landOutput option'),o=>o.text).join('|')"))
   console.log('initial',await run("document.querySelector('#landOutput select').selectedOptions[0].text"))
   if(appState.dataPath.includes('check-plus')){
    const reset=process.argv.includes('--reset-output')
    console.log('changed',await run(`(async()=>{
      const menu=document.querySelector('#landOutput select')
      const target=[...menu.options].find(x=>${reset?"x.value==='default'":"x.text.includes('伴奏')"})
      if(!target)return 'no test output'
      menu.value=target.value
      await menu.onchange()
      await new Promise(resolve=>setTimeout(resolve,950))
      return menu.selectedOptions[0].text
    })()`))
   }
   console.log('devices',await run("navigator.mediaDevices.enumerateDevices().then(ds=>ds.filter(x=>x.kind==='audiooutput').map(x=>x.label).join('|'))"))
   require('fs').writeFileSync('work/outputs.png',(await v.capturePage()).resize({width:860}).toPNG())
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },5000))
}
if(process.argv.includes('--volume-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   if(!appState.dataPath.includes('check-plus'))throw Error('test profile required')
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   console.log('volume check',await v.executeJavaScript(`(async()=>{
    const menu=document.querySelector('#landOutput select'),vol=window.testPlayerVolume
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    async function select(name){
     const option=[...menu.options].find(o=>name?o.text.startsWith(name):o.value==='default')
     if(!option)throw Error('volume check missing device')
     menu.value=option.value
     await menu.onchange()
     await wait(450)
     if(menu.value!==option.value)throw Error('volume check sink failed')
     return vol.get()
    }
    const write=${process.argv.includes('write')}
    const first=vol.get()
    await select('Analog Out')
    if(write)vol.set(0.37)
    const a=await select('伴奏')
    if(write)vol.set(0.14)
    const b=await select('Analog Out')
    const c=await select('伴奏')
    if(!write)await select('')
    await wait(700)
    return [first,a,b,c]
   })()`))
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },4000))
}
if(process.argv.includes('--queue-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   if(!appState.dataPath.includes('check-plus'))throw Error('test profile required')
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   await run(`document.querySelector('.player-inner use[*|href="#icon-playlist"]').closest('button').click()`)
   await new Promise(r=>setTimeout(r,800))
   require('fs').writeFileSync('work/queue.png',(await v.capturePage()).resize({width:800}).toPNG())
   console.log(await run(`(async()=>{
    const head=document.querySelector('.land-queue-head')
    if(!head)throw Error('missing header')
    const [cancel,clear]=head.querySelectorAll('button')
    const result=[head.innerText]
    clear.click();cancel.click();result.push(head.innerText)
    clear.click();clear.click()
    await new Promise(r=>setTimeout(r,1500))
    result.push(head.innerText,clear.disabled)
    return JSON.stringify(result)
   })()`))
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },4600))
}
if(process.argv.includes('--boost-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   if(!appState.dataPath.includes('check-plus'))throw Error('test profile required')
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   console.log(await run(`(async()=>{
    const vol=window.testPlayerVolume,wait=ms=>new Promise(r=>setTimeout(r,ms))
    const original=vol.get()
    window.addEventListener('landBoostFailed',e=>{e.stopImmediatePropagation();console.log('failed')},true)
    try{
     vol.set(2.3)
     await wait(900)
     document.querySelector('.player-inner use[*|href^="#icon-volume"]').closest('button').click()
     await wait(550)
     return [original,vol.get(),vol.ready(),document.querySelector('.land-volume')?.innerText]
    }finally{window.restoreLevel=()=>vol.set(original)}
   })()`))
   require('fs').writeFileSync('work/boost.png',(await v.capturePage()).resize({width:840}).toPNG())
   await run('window.restoreLevel()')
   await new Promise(r=>setTimeout(r,700))
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },4700))
}
if(process.argv.includes('--download-check')){
 electron.app.whenReady().then(()=>setTimeout(async()=>{
  try{
   const v=electron.webContents.getAllWebContents().find(c=>c.getURL().includes('view-main'))
   const run=code=>v.executeJavaScript(code)
   const snap=async name=>{await new Promise(r=>setTimeout(r,600));require('fs').writeFileSync('work/'+name+'.png',(await v.capturePage()).resize({width:850}).toPNG())}
   await run("document.querySelector('.my-list-container .list-item .container').click()")
   await snap('download-list')
   await run("document.querySelector('.my-list .name-cell').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:350,clientY:280,button:2}))")
   await snap('download-menu')
   console.log(await run("document.body.innerText.includes('下载歌曲')"))
   await run("document.querySelector('.land-save-all').click()")
   await snap('download-all')
   console.log(await run("document.querySelector('#landDownloads').innerText"))
  }catch(e){console.error(e)}finally{electron.app.quit()}
 },5000))
}
