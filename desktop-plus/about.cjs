const fs=require('node:fs')
const path=require('node:path')
module.exports=function removeDonate(view){
 for(const name of fs.readdirSync(view).filter(n=>/^(index|main\.worker).*\.js$/.test(n))){
  const target=path.join(view,name)
  const original=fs.readFileSync(target,'utf8')
  const branded=original.replace(/settings__about:`([^`]+)`/g,(_,title)=>
   'settings__about:`'+(title.startsWith('关于')?'关于听屿音乐':title.startsWith('關於')?'關於聽嶼音樂':'About ListenLand')+'`')
  if(branded!==original)fs.writeFileSync(target,branded)
 }
 const file=path.join(view,fs.readdirSync(view).find(x=>/^AppSetting-.*\.js$/.test(x)))
 const input=fs.readFileSync(file,'utf8')
 if(!input.includes('donate.toside.cn'))return
 const result=input
  .replace(/,l=async\(\)=>\{C\(`https:\/\/donate\.toside\.cn\/qrcode\/`\)\}/,'')
  .replace(/var h=J\(f,2\);N\(h,\{onclick:l,children:[^;]*;var n=P\(\);[^;]*?\$\$slots:\{default:!0\}\}\),/,'')
  .replace('()=>o()(`settings__about_p2`)','()=>""')
 if(/donate\.toside\.cn|`donate`|settings__about_p2/.test(result)||!result.includes('github.com/any-listen/any-listen#readme'))throw Error('About view has changed')
 fs.writeFileSync(file,result)
}
