// Bound to the bundled Any Listen 0.11.0-beta.1 player. Apply profiles only
// after the sink succeeds, including the native default-device recovery path.
function outputVolumes(){
 const key='listenland.outputVolumes.v1'
 const valid=n=>Number.isFinite(n)&&n>=0&&n<=2
 let values=new Map(),current=null,initial
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(valid(data?.initial))initial=Math.min(1,data.initial)
  if(Array.isArray(data?.levels))values=new Map(data.levels.filter(pair=>Array.isArray(pair)&&typeof pair[0]==='string'&&valid(pair[1])))
 }catch{}
 function remember(n){
  if(current===null||!valid(n))return
  values.set(current,n)
  try{localStorage.setItem(key,JSON.stringify({initial,levels:[...values]}))}catch{}
 }
 function select(id,level){
  current=id||'default'
  if(initial===undefined)initial=valid(level)?Math.min(1,level):0.5
  const value=values.get(current)??initial
  if(!values.has(current))remember(value)
  return value
 }
 return {select,remember}
}
module.exports=function patchVolume(view){
 const fs=require('node:fs')
 const file=view+fs.readdirSync(view).find(f=>/^index[\w-]+\.js$/.test(f))
 let code=fs.readFileSync(file,'utf8')
 function swap(from,to){
  if(code.split(from).length!==2)throw Error('播放器音量接口不匹配 '+from)
  code=code.replace(from,()=>to)
 }
 swap('wC=0,TC=0,','landLevels=('+outputVolumes.toString()+')(),wC=0,TC=0,')
 swap('wC=J.setting[`player.volume`]','wC=landLevels.select(vv(),J.setting[`player.volume`])')
 swap('m1(J.setting[`player.volume`])','m1(wC)')
 swap('dg(J.setting[`player.volume`])','dg(wC)')
 swap('m1(wC),dg(wC),kC()','m1(wC),dg(wC),landLevels.remember(wC),kC()')
 swap('TC>0?TC--:(m1(e),dg(e))','TC>0?TC--:(wC=e,m1(e),dg(e),landLevels.remember(e))')
 swap('sS=e,yv(e)','sS=e,AC(landLevels.select(e,wC)),yv(e)')
 swap('sS=`default`,yv(`default`)','sS=`default`,AC(landLevels.select(sS,wC)),yv(`default`)')
 require('./boost.cjs')(swap,view)
 if(process.argv.includes('--test-build'))code+='\nwindow.testPlayerVolume={set:n=>X.setVolume(n),get:()=>Z.volume,ready:landAmp.ready};\n'
 fs.writeFileSync(file,code)
}
module.exports.outputVolumes=outputVolumes
