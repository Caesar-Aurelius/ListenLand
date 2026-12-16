;(()=>{
 const panel=document.createElement('dialog')
 panel.id='landStoragePanel'
 panel.innerHTML='<header><h2>存储与清理</h2><button>完成</button></header><main></main><footer><p role="status"></p><p>完全退出并重启后生效。迁移会保留原数据，播放缓存将重新生成。</p></footer>'
 document.body.append(panel)
 panel.querySelector('button').onclick=()=>panel.close()
 const body=panel.querySelector('main'),msg=panel.querySelector('[role=status]')
 function add(parent,tag,label,fn){
  const el=document.createElement(tag)
  el.textContent=label
  if(fn)el.onclick=fn
  parent.append(el)
  return el
 }
 async function run(action='info',key='data'){
  if(body.inert)return
  body.inert=true
  msg.textContent='正在读取…'
  try{
   const {current,pending,clean,sizes,imported,switching}=await window.landStorage(action,key)
   body.replaceChildren()
   if(switching)add(body,'p','下次启动时切换音乐库')
   else if(imported)add(body,'button','切回导入前的音乐库',()=>run('revert'))
   for(const [k,title] of Object.entries({data:'应用数据（含备份）',cache:'播放缓存',temp:'临时文件',backup:'数据库自动备份'})){
    const row=document.createElement('section')
    row.dataset.kind=k
    body.append(row)
    const heading=add(row,'div',''),actions=document.createElement('nav')
    const n=sizes[k]
    add(heading,'strong',title)
    add(heading,'b',(n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB'))
    add(row,'p',current[k])
    if(pending[k])add(row,'p','重启后 → '+pending[k]).className='next'
    if(['data','cache'].includes(k)){
     add(actions,'button','更改位置',()=>run('pick',k))
     add(actions,'button','打开目录',()=>run('open',k))
    }
    if(k!=='data'&&n)add(actions,clean.includes(k)?'span':'button',clean.includes(k)?'已安排清理':'清理',clean.includes(k)?null:()=>run('clean',k)).className='clear'
    if(actions.childElementCount)row.append(actions)
   }
   if(switching||clean.length||Object.keys(pending).length)add(body,'button','撤销所有待执行操作',()=>run('cancel'))
   msg.textContent=''
  }catch(err){msg.textContent=err.message.split('Error: ').pop()}
  finally{body.inert=false}
 }
 function mount(){
  const list=document.querySelector('.settings-app-list .list')
  if(!list||list.querySelector('#storageEntry'))return
  const b=document.createElement('button')
  b.id='storageEntry'
  b.textContent='存储与清理'
  b.onclick=()=>{panel.showModal();run()}
  list.prepend(b)
 }
 new MutationObserver(mount).observe(document.body,{childList:true,subtree:true})
 mount()
})()
