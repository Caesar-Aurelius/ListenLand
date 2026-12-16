(()=>{
 const dialog=document.createElement('dialog')
 dialog.id='landAudio'
 dialog.innerHTML='<button style="float:right">关闭</button><h2>自动音源</h2><p>本地优先 · 原生扩展 · 同歌名同歌手备用源</p><div></div><p></p><button>检测并更新</button><small>每 24 小时检查一次。Audius 和电台支持节点发现；电台不替换歌曲。Apple 仅提供试听。</small>'
 document.body.append(dialog)
 const box=dialog.querySelector('div'),status=box.nextElementSibling,check=status.nextElementSibling
 dialog.firstChild.onclick=()=>dialog.close()
 check.onclick=()=>load('check')
 let serial=0
 async function load(action='',id=''){
  const n=++serial
  check.disabled=true;status.textContent='正在检查…'
  try{
   const data=await window.landSources(action,id)
   if(n!==serial)return
   box.replaceChildren()
   for(const x of data.rows){
    const card=document.createElement('article')
    const button=(text,cmd)=>{
     const b=document.createElement('button')
     b.textContent=text;b.onclick=()=>load(cmd,x.id);card.append(b)
    }
    button(x.off?'启用':'停用','toggle')
    if(x.previous)button('回滚','rollback')
    if(x.id==='apple')button(x.preview?'关闭试听补位':'允许试听补位','preview')
    const title=document.createElement('strong')
    title.textContent=x.name+'　'+(x.off?'已停用':x.coolUntil>Date.now()?'暂时跳过':x.down?'不可用':x.ms?'搜索 '+x.ms+' ms':'检测中')
    const detail=document.createElement('p')
    detail.textContent=x.host+'　'+(x.play||'')
    card.append(title,detail);box.append(card)
   }
   status.textContent=data.latest+'　·　'+(data.busy?'检测中':new Date(data.time).toLocaleString())
   if(data.busy)setTimeout(()=>{if(dialog.open&&serial===n)load()},1500)
  }catch{status.textContent='检测失败，保留上次配置'}
  finally{if(n===serial)check.disabled=false}
 }
 function mount(){
  const nav=document.querySelector('.aside .nav-item')
  if(!nav||document.querySelector('#landSourcesBtn'))return
  const b=document.createElement('button')
  b.id='landSourcesBtn';b.textContent='♫　自动音源'
  b.onclick=()=>{dialog.showModal();load()}
  nav.parentElement.before(b)
 }
 mount()
 new MutationObserver(mount).observe(document.querySelector('#root'),{childList:true,subtree:true})
})()
