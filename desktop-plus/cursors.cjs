const fs=require('node:fs'),path=require('node:path')
const {Resvg}=require('@resvg/resvg-js')
function sprite(shape,accent='',rotate=0){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
 <defs><linearGradient id="ink" x1="0" x2=".6" y2="1"><stop stop-color="#5e5e5e"/><stop offset=".5" stop-color="#303030"/><stop offset="1" stop-color="#111111"/></linearGradient></defs>
 <g transform="rotate(${rotate} 16 16)" stroke-linejoin="round" stroke-linecap="round">
 <path d="${shape}" stroke="#080808" stroke-opacity=".64" stroke-width="4" fill="#fff"/>
 <path d="${shape}" stroke="white" stroke-width="2.4" fill="white"/>
 <path d="${shape}" fill="url(#ink)"/>${accent}</g></svg>`
 return 'url("data:image/png;base64,'+new Resvg(svg,{font:{loadSystemFonts:false}}).render().asPng().toString('base64')+'")'
}
const arrow='M4 3L24 16Q25 17 23 17.5L15.5 18.5L10 25Q9 26 8.5 24Z'
const hand='M10 16V5a2 2 0 0 1 4 0v7q2-3 4 0q3-2 4 1q4-1 4 3v4q0 4-4 8H12L4 17q-1-4 3-3Z'
const shine='<path d="M7 8l2.1 11L12 16Z" fill="#e6e6e6"/>'
const ring='<circle cx="16" cy="19" r="2.5" fill="#f5f5f5"/>'
const resize='M3 16l6-6v4.5h14V10l6 6-6 6v-4.5H9V22Z'
const move='M16 3l5 5h-3.5v6.5H24V11l5 5-5 5v-3.5h-6.5V24H21l-5 5-5-5h3.5v-6.5H8V21l-5-5 5-5v3.5h6.5V8H11Z'
const cursors={
 default:[sprite(arrow,shine),4,3],
 pointer:[sprite(hand,ring),12,4],
 text:[sprite('M10 5h12v2h-5v18h5v2H10v-2h5V7h-5Z'),16,16],
 grab:[sprite(hand,ring,-14),16,16],
 grabbing:[sprite('M6 19v-6q1-4 4-2V9q2-4 4 0q2-4 4 0q3-2 4 2q4-1 4 3v6l-4 6H11Z',ring),16,16],
 move:[sprite(move),16,16],
 help:[sprite(arrow,shine+'<circle cx="23" cy="23" r="5" fill="#212121" stroke="white"/><path d="M21 22q2-4 4 0l-2 2m0 2v.1" stroke="white" stroke-width="1.3" fill="none"/>'),4,3],
 'not-allowed':[sprite('M16 5a11 11 0 1 1-.01 0Z','<path d="M9 9l14 14" stroke="white" stroke-width="3"/>'),16,16]
}
for(const [index,axis] of ['ew','nwse','ns','nesw'].entries())cursors[axis+'-resize']=[sprite(resize,'',45*index),16,16]
const vars=Object.entries(cursors).map(([name,[url,x,y]])=>'--land-cursor-'+name+':'+url+' '+x+' '+y+', '+name+';').join('\n')
const css=`:root{${vars}cursor:var(--land-cursor-default)}
:where(button,a[href],label[for],summary,select,input[type=range],input[type=checkbox],input[type=radio],[role=button],[role=slider],[role=menuitem]){cursor:var(--land-cursor-pointer)}
:where(input:not([type]),input[type=text],input[type=search],input[type=password],input[type=number],input[type=url],textarea,[contenteditable=true]){cursor:var(--land-cursor-text)}
:is(button,input,textarea,select):disabled,[aria-disabled=true]{cursor:var(--land-cursor-not-allowed)!important}
`
module.exports=function install(base){
 for(const view of ['view-main','view-lyric']){
  const dir=path.join(base,'dist',view)
  for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.css')&&f!=='land-cursors.css')){
   const name=path.join(dir,file),before=fs.readFileSync(name,'utf8')
   const after=before.replace(/\bcursor\s*:\s*([a-z-]+)(?=\s*[;!}])/g,(all,key)=>Object.hasOwn(cursors,key)?'cursor:var(--land-cursor-'+key+')':all)
   if(before!==after)fs.writeFileSync(name,after)
  }
  const index=path.join(dir,'index.html'),html=fs.readFileSync(index,'utf8')
  if(!html.includes('</head>'))throw Error('Missing head: '+view)
  fs.writeFileSync(path.join(dir,'land-cursors.css'),css)
  if(!html.includes('land-cursors.css'))fs.writeFileSync(index,html.replace('</head>','<link rel="stylesheet" href="./land-cursors.css"></head>'))
 }
}
