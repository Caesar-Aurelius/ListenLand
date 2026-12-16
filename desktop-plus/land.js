(()=>{
const $=s=>document.querySelector(s),html=document.documentElement
const settings=JSON.parse(localStorage.listenLand||'{"mode":"light","hidden":[],"order":[],"shade":78}')
const media=matchMedia('(prefers-color-scheme: dark)')
const panel=document.createElement('dialog')
panel.id='landPanel'
panel.innerHTML='<button style="float:right" id="landClose">完成</button><h2>听屿 · 外观与菜单</h2><h3>主题</h3><div class="line"><button data-m="light">浅色</button><button data-m="dark">深色</button><button data-m="auto">跟随系统</button><button data-m="native">原版皮肤</button></div><h3>自定义背景</h3><input type="file" accept="image/png,image/jpeg,image/webp" hidden><button id="choosePic">选择图片</button> <button id="clearPic">清除背景</button><label>遮罩浓度<input type="range" min="15" max="98"><span></span></label><h3>侧栏菜单</h3><div id="landMenus"></div><button id="resetLand" style="margin-top:14px">恢复默认菜单</button><small>听屿 · 基于 Any Listen 个人定制，保留上游许可与署名。<br>选择原版皮肤后可在设置中切换内置主题。</small>'
document.body.append(panel)
const range=panel.querySelector('[type=range]'),file=panel.querySelector('[type=file]')
function apply(){
 html.dataset.land=settings.mode==='auto'?(media.matches?'dark':'light'):settings.mode
 localStorage.listenLand=JSON.stringify(settings)
 panel.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('selected',b.dataset.m===settings.mode))
 range.value=settings.shade;range.nextElementSibling.textContent=settings.shade+'%'
 html.style.setProperty('--land-shade',settings.shade/100)
 $('#root').classList.toggle('landPic',!!localStorage.landPicture)
 html.style.setProperty('--land-bg','url("'+(localStorage.landPicture||'')+'")')
}
media.onchange=apply
range.oninput=()=>{settings.shade=+range.value;apply()}
panel.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{settings.mode=b.dataset.m;apply()})
$('#choosePic').onclick=()=>file.click()
file.onchange=async()=>{
 if(!file.files.length)return
 try{
 const image=await createImageBitmap(file.files[0])
 const k=Math.min(1,1920/image.width,1440/image.height),canvas=document.createElement('canvas')
 canvas.width=image.width*k;canvas.height=image.height*k
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 localStorage.landPicture=canvas.toDataURL('image/jpeg',.85)
 apply()
 }catch{alert('无法读取背景，请选择较小的 JPG 或 PNG 图片')}finally{file.value=''}
}
$('#clearPic').onclick=()=>{delete localStorage.landPicture;apply()}
function entries(){
 return Array.from(document.querySelectorAll('.aside .nav-item a')).map((a,i)=>({li:a.parentElement,key:a.getAttribute('href'),name:a.getAttribute('aria-label'),i})).sort((a,b)=>rank(a)-rank(b))
}
function rank(x){let i=settings.order.indexOf(x.key);return i<0?100+x.i:i}
function arrange(){
 entries().forEach(({li,key},i)=>{
 li.hidden=settings.hidden.includes(key)
 li.parentElement.style.display='flex';li.parentElement.style.flexDirection='column';li.style.order=i
 })
}
function menus(){
 const box=$('#landMenus');box.replaceChildren()
 const items=entries()
 items.forEach(({key,name},i)=>{
 const row=document.createElement('div');row.className='line'
 row.innerHTML='<input type="checkbox"><span></span><button>↑</button><button>↓</button>'
 row.children[1].textContent=name
 row.firstChild.checked=!settings.hidden.includes(key)
 row.firstChild.onchange=()=>{settings.hidden=settings.hidden.filter(v=>v!==key);if(!row.firstChild.checked)settings.hidden.push(key);apply();arrange()}
 for(const [btn,j] of [[row.children[2],i-1],[row.children[3],i+1]]){
 btn.disabled=!items[j]
 btn.onclick=()=>{let keys=items.map(t=>t.key);[keys[i],keys[j]]=[keys[j],keys[i]];settings.order=keys;apply();arrange();menus()}
 }
 box.append(row)
 })
}
$('#landClose').onclick=()=>panel.close()
$('#resetLand').onclick=()=>{settings.order=[];settings.hidden=[];apply();arrange();menus()}
function mount(){
 const logo=$('.aside-logo')
 if(!logo)return
 if(!$('#landGear')){
 logo.insertAdjacentHTML('beforeend','<span id="landBrand">听屿</span><button id="landGear">外观</button>')
 $('#landGear').onclick=()=>{menus();panel.showModal()}
 }
 arrange()
}
apply()
mount()
new MutationObserver(changes=>{if(changes.some(c=>Array.from(c.addedNodes).some(n=>n.nodeType===1&&(n.matches('.aside-logo,.nav-item')||n.querySelector('.aside-logo,.nav-item')))))mount()}).observe($('#root'),{childList:true,subtree:true})
})()
