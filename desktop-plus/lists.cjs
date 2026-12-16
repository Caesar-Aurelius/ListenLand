function setupLists(section){
 const key='listenland.listsCollapsed'
 const heading=section.querySelector('h2')
 const button=document.createElement('button')
 button.type='button'
 button.className='land-list-toggle'
 button.append(...heading.childNodes)
 heading.append(button)
 function render(collapsed){
  section.classList.toggle('land-lists-closed',collapsed)
  button.setAttribute('aria-expanded',String(!collapsed))
 }
 let closed=false
 try{closed=localStorage.getItem(key)==='1'}catch{}
 render(closed)
 button.onclick=()=>{
  closed=!closed
  render(closed)
  try{localStorage.setItem(key,closed?'1':'0')}catch{}
 }
}
module.exports=view=>{
 const fs=require('node:fs')
 const file=view+fs.readdirSync(view).find(f=>/^index[\w-]+\.js$/.test(f))
 const code=fs.readFileSync(file,'utf8')
 const hook='cb(n,{}),kb(N(n,2),{}),w(t),z(e,t)'
 if(code.split(hook).length!==2)throw Error('Sidebar lists hook missing')
 fs.writeFileSync(file,code.replace(hook,()=>hook+',('+setupLists.toString()+')(t)'))
}
