;(()=>{
 const panel=document.createElement('dialog')
 panel.id='landImportPanel'
 panel.innerHTML=`<button>关闭</button><h2>音源管理</h2>
 <form style="display:flex;gap:8px;flex-wrap:wrap"><input type="url" required placeholder="粘贴音源或订阅链接" aria-label="音源链接" style="min-width:140px;flex:1;color:inherit;background:transparent;border:1px solid #9078c577;padding:8px;border-radius:8px"><button>导入</button><button type="button">选择文件</button><input type="file" accept=".js,.json" multiple hidden></form>
 <small>支持拖入 .js 和 .json 文件。只启用可信来源，勾选后仍需检测可用性。</small>
 <output role="status" style="display:block;white-space:pre-wrap"></output>
 <h3><span></span><button type="button">全部启用</button></h3><div></div>`
 const style=document.createElement('style')
 style.textContent=`
 #landImportPanel[open]{width:min(660px,95vw);gap:6px}
 #landImportPanel[open] h3{gap:8px;flex-wrap:wrap;justify-content:flex-start}
 #landImportPanel h3 span{margin-right:auto;font-size:13px}
 #landImportPanel h3 button:first-of-type:not(:disabled){background:#6946d6;color:white}
 #landImportPanel button:disabled{opacity:.52;cursor:default}
 #landImportPanel[open] section{background:var(--ll-card);border:1px solid var(--ll-edge);border-radius:12px;margin-bottom:7px;padding:10px 12px}
 #landImportPanel section label{margin:0;padding:0;gap:8px;cursor:pointer}
 #landImportPanel section input{width:16px;height:16px;flex:none}
 #landImportPanel[open] section>span{margin-left:24px;font-size:12px;display:block;overflow-wrap:anywhere}
 #landImportPanel section>span[data-state=error]{color:var(--ll-danger)}
 #landImportPanel section>span[data-state=ok]{color:light-dark(#087652,#73dfbc)}
 #landImportPanel section>span[data-state=pending]{color:var(--ll-accent)}
 #landImportPanel section button{padding:6px 10px;font-size:13px}
 #landImportPanel output:empty{display:none}
 #landImportPanel[open] output:empty{display:block;height:0}
 #landImportPanel[open]>div{max-height:52vh}
 :root[data-land=dark] #landImportPanel section>span[data-state=ok]{color:#73dfbc}
 #landRemove{margin:auto;box-sizing:border-box;width:min(390px,92vw);max-height:90vh;padding:24px;border:1px solid var(--ll-edge);border-radius:20px;background:var(--ll-paper);color:var(--ll-ink);box-shadow:0 20px 70px #17102d38;font:14px/1.6 "Microsoft YaHei UI",sans-serif;-webkit-app-region:no-drag}
 #landRemove::backdrop{background:#18133255;backdrop-filter:blur(4px)}
 #landRemove h2{margin:0;display:flex;align-items:center;gap:12px;font-size:18px;font-weight:650}
 #landRemove svg{color:var(--ll-danger);background:color-mix(in srgb,var(--ll-danger) 11%,transparent);padding:10px;box-sizing:content-box;border-radius:13px}
 #landRemove article{margin:18px 0 10px;padding:12px 15px;background:var(--ll-card);border:1px solid var(--ll-edge);border-radius:12px;overflow-wrap:anywhere}
 #landRemove strong{font-weight:600;font-size:15px}
 #landRemove small{display:block;font-size:12px;color:var(--ll-soft)}
 #landRemove p{margin:0 0 22px;font-size:13px;color:var(--ll-soft)}
 #landRemove form{display:flex;justify-content:flex-end;gap:10px}
 #landRemove button{cursor:pointer;font:inherit;padding:8px 22px;border:0;border-radius:10px;color:var(--ll-accent);background:var(--ll-tint)}
 #landRemove button[value=remove]{background:#c03551;color:white}
 #landRemove button:hover{filter:brightness(.93)}
 #landRemove button:focus-visible{outline:2px solid var(--ll-accent);outline-offset:3px}
 `
 document.head.append(style)
 document.body.append(panel)
 window.landConfirmRemoval=({name,version,group})=>new Promise(resolve=>{
  const modal=document.createElement('dialog')
  modal.id='landRemove'
  modal.setAttribute('aria-labelledby','landRemoveTitle')
  modal.setAttribute('aria-describedby','landRemoveInfo')
  modal.innerHTML=`<h2 id="landRemoveTitle"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg><span></span></h2>
   <div id="landRemoveInfo"><article><strong></strong><small></small></article><p></p></div>
   <form method="dialog"><button value="cancel" autofocus>取消</button><button value="remove">确认移除</button></form>`
  modal.querySelector('span').textContent=group==='sub'?'移除订阅？':'移除音源？'
  modal.querySelector('strong').textContent=name
  modal.querySelector('small').textContent=({lx:'LX 音源',mf:'MusicFree 插件',sub:'MusicFree 订阅'}[group]||'音源')+(version?' · '+version:'')
  modal.querySelector('p').textContent=(group==='sub'?'订阅下的所有子音源也会一并移除。':'仅从听屿移除这个音源。')+'原始文件和歌单都会保留。'
  modal.onclose=()=>{modal.remove();resolve(modal.returnValue==='remove')}
  document.body.append(modal)
  modal.showModal()
 })
 panel.firstChild.onclick=()=>panel.close()
 const box=panel.querySelector('div')
 const results=new Map()
 const all=document.createElement('button')
 const enable=panel.querySelector('h3 button'),count=panel.querySelector('h3 span')
 all.textContent='检测已启用'
 panel.querySelector('h3').append(all)
 let disabledCount=0,enabledCount=0
 const sync=()=>{
  enable.disabled=busy||!disabledCount
  all.disabled=busy||!enabledCount
  count.textContent='已启用 '+enabledCount+' / '+(enabledCount+disabledCount)
  enable.textContent=disabledCount?'全部启用':enabledCount?'已全部启用':'全部启用'
 }
 const message=e=>e.message.split('Error: ').pop()
 async function operate(fn){
  if(busy)return
  busy=true;box.inert=true;sync()
  for(const el of form.elements)el.disabled=true
  try{await fn()}catch(e){status.textContent=message(e)}
  finally{
   busy=false;box.inert=false;sync()
   for(const el of form.elements)el.disabled=false
  }
 }
 async function refresh(){
  try{
   const rows=await window.landImport('list')
   const missing=rows.filter(x=>!x.enabled).map(({group,id})=>({group,id}))
   disabledCount=missing.length;enabledCount=rows.length-disabledCount;sync()
   enable.onclick=()=>operate(async()=>{
    status.textContent='正在启用 '+missing.length+' 个音源…'
    try{
     const errors=await window.landImport('enableAll',missing)
     for(const x of missing)results.delete(x.group+':'+x.id)
     await refresh()
     status.textContent=errors.length?errors.join('\n'):disabledCount?'还有 '+disabledCount+' 个未启用，请重试':'已全部启用。请等待加载完成后检测。'
    }catch(e){await refresh();throw e}
   })
   box.replaceChildren()
   const tests=[]
   if(!rows.length)box.textContent='还没有导入音源'
   for(const row of rows){
    const line=document.createElement('label'),cb=document.createElement('input')
    cb.type='checkbox';cb.checked=!!row.enabled
    cb.onchange=()=>operate(async()=>{
     results.delete(row.group+':'+row.id)
     try{await window.landImport(row.group,row.id)}catch(e){status.textContent=message(e)}
     await refresh()
    })
    line.append(cb,row.name+' '+(row.version||''))
    line.style.cssText='min-width:0;flex:1;overflow-wrap:anywhere'
    const key=row.group+':'+row.id
    const wrap=document.createElement('section'),tools=document.createElement('div')
    tools.style.cssText='display:flex;align-items:center;gap:6px'
    const test=document.createElement('button'),remove=document.createElement('button'),note=document.createElement('span')
    test.textContent='检测';remove.textContent='移除'
    function show(result){
     note.dataset.state=result?.state||(result?.ok?'ok':result?'error':'')
     note.textContent=({lx:'LX',mf:'MusicFree',sub:'订阅'}[row.group]||row.group)+' · '+(result?.text||'已启用，待检测')
    }
    show(results.get(key))
    const probe=async()=>{
     show({text:'检测中…',state:'pending'})
     const start=Date.now()
     try{
      const result=await window.landImport('probe',{group:row.group,id:row.id})
      const reason=result.probe==='启动未完成或初始化失败'?'尚未就绪，稍后重试':result.probe
      results.set(key,{text:reason+(result.ok?' · '+(Date.now()-start)+' ms':''),ok:result.ok})
     }catch(e){results.set(key,{text:message(e)})}
     show(results.get(key))
     return !!results.get(key)?.ok
    }
    if(row.enabled)tests.push(probe)
    else{test.disabled=true;show({text:'未启用',state:'off'})}
    test.onclick=()=>operate(probe)
    remove.onclick=()=>operate(async()=>{
     if(await window.landImport('remove',{group:row.group,id:row.id})){
      results.delete(key);status.textContent='已移除 '+row.name
      await refresh()
     }
    })
    tools.append(line,test,remove);wrap.append(tools,note);box.append(wrap)
   }
   all.onclick=()=>operate(async()=>{
    let done=0,passed=0
    for(const test of tests){
     if(!panel.open)break
     status.textContent='正在检测 '+(done+1)+' / '+tests.length
     if(await test())passed++
     done++
    }
    status.textContent='已检测 '+done+' / '+tests.length+'　通过 '+passed+'　未通过 '+(done-passed)
   })
  }catch(e){box.textContent=e.message}
 }
 const form=panel.querySelector('form'),[link,picker]=form.querySelectorAll('input'),status=panel.querySelector('output')
 let busy=false
 async function run(files){
  if(busy)return
  busy=true
  box.inert=true;sync()
  if(!panel.open)panel.showModal()
  const errors=[]
  for(const el of form.elements)el.disabled=true
  try{
   for(const file of files){
    status.textContent='正在识别并导入…'
    try{
     if(file.size>2097152)throw Error('文件超过 2 MB')
     const input=file.url?file:{name:file.name,code:await file.text()}
     panel.close()
     await window.landImport('auto',input)
     if(file.url)link.value=''
    }catch(e){errors.push((file.name||'链接')+' · '+e.message.split('Error: ').pop())}
    finally{if(!panel.open)panel.showModal()}
   }
   await refresh()
  }finally{
   status.textContent=errors.join('\n')
   for(const el of form.elements)el.disabled=false
   picker.value=''
   box.inert=false;busy=false;sync()
  }
 }
 form.onsubmit=e=>{e.preventDefault();run([{url:link.value.trim()}])}
 form.querySelector('button[type=button]').onclick=()=>picker.click()
 picker.onchange=()=>run([...picker.files])
 window.addEventListener('landDrop',e=>run(e.detail))
 function mount(){
  const anchor=document.querySelector('#landSourcesBtn')
  if(!anchor||document.querySelector('#landImportBtn'))return
  const b=document.createElement('button')
  b.id='landImportBtn';b.textContent='音源管理'
  b.onclick=()=>{panel.showModal();if(!busy)refresh()}
  anchor.after(b)
 }

 mount()
 new MutationObserver(mount).observe(document.querySelector('#root'),{childList:true,subtree:true})
})()
