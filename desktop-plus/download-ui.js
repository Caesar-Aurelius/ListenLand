;(()=>{
 const modal=document.createElement('dialog')
 modal.id='landDownloads'
 modal.innerHTML='<header><h2>下载管理</h2><button>关闭</button></header><div class="folder"><span></span><button>更改目录</button><button>打开</button></div><form hidden><strong></strong><div><select aria-label="优先下载音质"><option value="auto">自动 · 跟随播放音质并换源</option><option value="128k">标准 128K</option><option value="320k">高品质 320K</option><option value="flac">无损 FLAC</option><option value="flac24bit">Hi-Res</option><option value="master">MASTER</option></select><button>开始下载</button></div><small>实际音质由音源提供。可用时同时保存封面和歌词。</small></form><output role="status"></output><main></main><footer>暂停后继续会重新下载该首歌曲。已完成的文件会优先用于本地播放。</footer>'
 document.body.append(modal)
 const get=s=>modal.querySelector(s),form=get('form'),quality=get('select'),msg=get('output'),box=get('main')
 const invoke=window.landDownloads
 let chosen=[],timer,serial=0
 get('header button').onclick=()=>modal.close()
 modal.onclose=()=>{clearTimeout(timer);serial++;chosen=[]}
 const size=n=>n? (n/1048576).toFixed(1)+' MB':''
 const error=e=>e.message.split('Error: ').pop()
 async function load(op='list',arg,initial=false){
  const stamp=++serial
  clearTimeout(timer)
  try{
   const data=await invoke(op,arg)
   if(stamp!==serial||!modal.open)return
   if(initial)quality.value=data.quality
   if(op==='add'){
    form.hidden=true
    msg.textContent='已加入 '+data.added+' 首，跳过 '+(chosen.length-data.added)+' 首重复或不可下载的歌曲'
    chosen=[]
   }
   get('.folder span').textContent=data.dir
   const offset=box.scrollTop
   const frag=document.createDocumentFragment()
   let pending=false
   for(const task of data.rows.slice().reverse()){
    const row=document.createElement('article'),text=document.createElement('div')
    const name=document.createElement('strong'),detail=document.createElement('small')
    name.textContent=task.name+' · '+task.singer
    const running=['等待中','解析中','下载中','保存附件'].includes(task.status)
    pending||=running
    const progress=task.size?Math.floor(task.bytes/task.size*100)+'%':size(task.bytes)
    detail.textContent=[task.actual||quality.querySelector('option[value="'+task.quality+'"]')?.text,task.status,task.status==='下载中'?progress:size(task.bytes),task.error,task.extra].filter(Boolean).join(' · ')
    text.append(name,detail)
    if(task.status==='下载中'){
     const bar=document.createElement('progress')
     if(task.size){bar.max=task.size;bar.value=task.bytes}
     text.append(bar)
    }
    row.append(text)
    if(task.status!=='保存附件'){
     const b=document.createElement('button')
     b.textContent=task.file?'定位':running?'暂停':task.status==='已暂停'?'继续':'重试'
     b.onclick=()=>load(task.file?'open':running?'pause':'retry',task.id)
     row.append(b)
    }
    frag.append(row)
   }
   box.replaceChildren(frag)
   box.scrollTop=offset
   if(!data.rows.length&&!chosen.length)box.textContent='暂无下载任务。右键点击歌曲，选择「下载歌曲」。'
   if(pending)timer=setTimeout(()=>load(),850)
  }catch(e){msg.textContent=error(e)}
 }
 get('.folder button').onclick=()=>load('dir')
 get('.folder button:last-child').onclick=()=>load('open')
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=get('form button')
  b.disabled=true
  try{await load('add',{quality:quality.value,songs:chosen})}finally{b.disabled=false}
 }
 window.landChooseDownload=(songs=[])=>{
  chosen=JSON.parse(JSON.stringify(songs.filter(t=>!t.isLocal)))
  msg.textContent=songs.length&&!chosen.length?'所选歌曲已是本地文件':''
  form.hidden=!chosen.length
  get('form strong').textContent=chosen.length===1?chosen[0].name+' · '+chosen[0].singer:'下载 '+chosen.length+' 首在线歌曲'
  if(!modal.open)modal.showModal()
  load('list',null,true)
 }
 function mount(){
  const anchor=document.querySelector('#landImportBtn')
  if(anchor&&!document.getElementById('landDownloadBtn')){
   const b=document.createElement('button')
   b.id='landDownloadBtn';b.textContent='下载管理'
   b.onclick=()=>window.landChooseDownload()
   anchor.after(b)
  }
  for(const h of document.querySelectorAll('.view-container>.header .control-btns,.view-container>.header:has(>.btns)')){
   const parent=h.closest('.view-container')
   if(!parent?.landTracks||h.querySelector('.land-save-all'))continue
   const b=document.createElement('button')
   b.className='land-save-all';b.title='下载歌单';b.setAttribute('aria-label','下载歌单')
   b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
   b.onclick=()=>window.landChooseDownload(parent.landTracks())
   h.querySelector('.btns:last-child')?.prepend(b)
  }
 }
 let scheduled=false
 new MutationObserver(()=>{
  if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount()})}
 }).observe(document.querySelector('#root'),{childList:true,subtree:true})
 mount()
})()
