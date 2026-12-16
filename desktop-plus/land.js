(()=>{
const $=s=>document.querySelector(s),html=document.documentElement
const settings=JSON.parse(localStorage.listenLand||'{"mode":"light","hidden":[],"order":[],"shade":78}')
const media=matchMedia('(prefers-color-scheme: dark)')
const panel=document.createElement('dialog')
panel.id='landPanel'
panel.innerHTML='<button style="float:right" id="landClose">完成</button><h2>听屿 · 外观与菜单</h2><h3>主题</h3><div class="line"><button data-m="light">浅色</button><button data-m="dark">深色</button><button data-m="auto">跟随系统</button></div><h3>自定义背景</h3><input type="file" accept="image/png,image/jpeg,image/webp" hidden><button id="choosePic">选择图片</button> <button id="clearPic">清除背景</button><label>遮罩浓度<input type="range" min="15" max="98"><span></span></label><h3>侧栏菜单</h3><div id="landMenus"></div><button id="resetLand" style="margin-top:14px">恢复默认菜单</button><small>听屿 · 基于 Any Listen 个人定制，保留上游许可与署名。</small>'
document.body.append(panel)
const range=panel.querySelector('[type=range]'),file=panel.querySelector('[type=file]')
const palettes=[
 ['iris','听屿紫','#704acb','#bc9aff'],
 ['sea','深海蓝','#2563b9','#86beff'],
 ['pine','松石青','#08786d','#69d7bf'],
 ['rose','蔷薇粉','#b13b68','#ff9cbb'],
 ['amber','琥珀橙','#a55119','#ffb47a'],
 ['ink','雾岩灰','#51627a','#adc5df']
]
if(settings.mode==='native')settings.mode='auto'
const sheet=document.createElement('style')
document.head.append(sheet)
function picker(){
 const box=document.createElement('div')
 box.className='land-palette'
 box.setAttribute('role','group')
 box.setAttribute('aria-label','主题颜色')
 for(const [id,name,light,dark] of palettes){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=name
  b.dataset.tone=id
  b.style.setProperty('--day',light)
  b.style.setProperty('--night',dark)
  b.setAttribute('aria-pressed',String((settings.tone||'iris')===id))
  b.onclick=()=>{settings.tone=id;apply()}
  box.append(b)
 }
 return box
}
panel.querySelector('.line').after(picker())
function mountPalette(){
 const group=$('[id^="appSetting_theme.id_radio_"]')?.closest('.settings-item-radio-group')
 if(!group||group.nextElementSibling?.classList.contains('land-palette'))return
 group.style.setProperty('display','none','important')
 group.after(picker())
}
function paint(){
 const dark=html.dataset.land==='dark'
 const [id,,light,night]=palettes.find(p=>p[0]===settings.tone)||palettes[0]
 const accent=dark?night:light
 const mix=(pct,base)=>'color-mix(in srgb,'+accent+' '+pct+'%,'+base+')'
 const colors={
  primary:accent,theme:accent,'primary-font-hover':accent,'primary-font-active':accent,
  'primary-background-hover':mix(11,'transparent'),'primary-background-selected':mix(18,'transparent'),
  'primary-background-active':mix(24,'transparent'),
  'main-background':mix(4,dark?'#121419':'white'),
  'content-background':mix(6,dark?'#191b22':'white'),
  'app-background':mix(9,dark?'#191b22aa':'#ffffffaa'),
  font:mix(12,dark?'#f5f6fa':'#20212b')
 }
 for(let step=-10;step<=10;step++){
  const key='primary'+(step?(step<0?'-dark-':'-light-')+Math.abs(step)*100:'')
  const shade=step?mix(100-Math.abs(step)*9,step<0?'black':'white'):accent
  colors[key]=shade
  for(let a=1;a<=9;a++)colors[key+'-alpha-'+a*100]='color-mix(in srgb,'+shade+' '+(100-a*10)+'%,transparent)'
 }
 sheet.textContent=':root[data-land][data-tone]{--land-solid:'+light+';'+Object.entries(colors).map(([k,v])=>'--color-'+k+':'+v+'!important').join(';')+'}'
 html.dataset.tone=id
 document.querySelectorAll('.land-palette button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===id)))
}

function apply(){
 html.dataset.land=settings.mode==='auto'?(media.matches?'dark':'light'):settings.mode
 paint()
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
function brandAbout(about){
 if(about.querySelector('.land-intro'))return
 const intro=document.createElement('div')
 intro.className='land-intro'
 intro.innerHTML=`<div class="land-sign"><img src="./listenland.png" alt=""><div><strong>听屿音乐</strong><span>ListenLand · Windows 桌面版</span></div></div>
 <p>听屿音乐是一款 Windows 音乐播放器。你可以把本地歌曲和在线收藏放进同一张歌单，打开桌面歌词，或用喜欢的图片定制播放界面。</p>
 <p>播放时，听屿优先查找本地文件。在线链接失效时，它会按歌名和歌手寻找可用的替代音源。</p>
 <div class="land-links"><button data-link="home">项目主页 ↗</button><button data-link="issues">反馈问题 ↗</button></div>
 <div class="land-credit">基于 lyswhut 与社区贡献者开发的 Any Listen 0.11.0-beta.1 定制，非官方版本。上游采用 AGPL v3，并附加非商业使用条款。<button data-link="license">查看许可 ↗</button></div>`
 for(const button of intro.querySelectorAll('button'))button.onclick=()=>window.openLandLink(button.dataset.link)
 const upstream=about.querySelector('p:last-of-type button')
 if(upstream){
  upstream.textContent='Any Listen 源码 ↗'
  intro.querySelector('.land-credit').append(' ',upstream)
 }
 for(const child of about.children)child.hidden=true
 about.prepend(intro)
}
function mount(){
 mountPalette()
 const about=$('.settings-about')
 if(about)brandAbout(about)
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
const watched='[id^="appSetting_theme.id_radio_"],.aside-logo,.nav-item,.settings-about'
new MutationObserver(changes=>{if(changes.some(c=>Array.from(c.addedNodes).some(n=>n.nodeType===1&&(n.matches(watched)||n.querySelector(watched)))))mount()}).observe($('#root'),{childList:true,subtree:true})
})()
