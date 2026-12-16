const fs=require('node:fs')
function queueHeader(container,remove){
 const bar=document.createElement('div')
 bar.className='land-queue-head'
 bar.innerHTML='<strong>播放队列</strong><span></span><button type="button" hidden>取消</button><button type="button">清空队列</button>'
 const count=bar.querySelector('span'),[cancel,clear]=bar.querySelectorAll('button')
 container.prepend(bar)
 let pending=null,working=false,timer
 function reset(){
  clearTimeout(timer)
  pending=null
  cancel.hidden=true
  clear.textContent='清空队列'
  bar.classList.remove('confirm')
 }
 cancel.onclick=reset
 bar.onclick=e=>e.stopPropagation()
 clear.onclick=async()=>{
  if(working||!Z.playList.length)return
  if(!pending){
   pending=Z.playList.map(item=>item.itemId)
   cancel.hidden=false
   clear.textContent='确认清空'
   bar.classList.add('confirm')
   timer=setTimeout(reset,6000)
   return
  }
  const ids=pending
  reset()
  if(ids.length!==Z.playList.length||ids.some((id,i)=>id!==Z.playList[i].itemId))return
  working=true
  clear.disabled=true
  try{await remove(ids)}
  catch{clear.textContent='清空失败，重试'}
  finally{working=false;clear.disabled=!Z.playList.length}
 }
 return list=>{
  reset()
  count.textContent=list.length+' 首'
  clear.disabled=working||!list.length
 }
}
module.exports=view=>{
 const f=view+fs.readdirSync(view).find(n=>/^index[\w-]+\.js$/.test(n))
 const code=fs.readFileSync(f,'utf8')
 const anchor='V(l,e=>{n().length?e(u):e(d,-1)}),w(c),z(e,c),E(),a()}var ax='
 if(code.split(anchor).length!==2||!code.includes('bg=async e=>{await gg({action:`remove`,data:e})}')||!code.includes('initialscrollindexoffset:-100,keyname:`itemId`'))throw Error('播放队列接口不匹配')
 fs.writeFileSync(f,code.replace(anchor,()=> 'const landCount=('+queueHeader.toString()+')(c,bg);'+anchor.replace('n().length?', 'landCount(n()),n().length?')))
}
