const fs=require('fs'),path=require('path'),{Resvg}=require('@resvg/resvg-js')
const svg=fs.readFileSync(path.join(__dirname,'mark.svg'),'utf8')
function png(source,width){return new Resvg(source,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:width}}).render().asPng()}
function ico(source){
 const sizes=[16,20,24,32,40,48,64,96,128,256]
 const header=Buffer.alloc(6+16*sizes.length),images=[]
 header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
 let pos=header.length
 sizes.forEach((size,i)=>{
  const b=png(source,size),p=6+16*i
  header[p]=header[p+1]=size%256
  header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6)
  header.writeUInt32LE(b.length,p+8);header.writeUInt32LE(pos,p+12)
  images.push(b);pos+=b.length
 })
 return Buffer.concat([header,...images])
}
function tray(dir){
 // Keep upstream theme filenames compatible with existing preferences.
 const appIcon=fs.readFileSync(path.join(__dirname,'..','icon.ico'))
 for(const name of ['tray_origin','tray_black','trayTemplate']){
  fs.writeFileSync(path.join(dir,name+'.ico'),appIcon)
  for(const scale of [1,1.5,2,3,4])fs.writeFileSync(path.join(dir,name+(scale===1?'':'@'+scale+'x')+'.png'),png(svg,16*scale))
 }
}
if(require.main===module){
 fs.writeFileSync('icon.ico',ico(svg))
 fs.writeFileSync('desktop-plus/icon.png',png(svg,256))
}
module.exports={tray}
