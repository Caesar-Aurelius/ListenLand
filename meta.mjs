import {parseFile} from 'music-metadata'
import fs from 'node:fs'
import path from 'node:path'
const dir=process.env.LISTENLAND_MUSIC||'E:/Music/download',out='src/'
fs.mkdirSync(out+'art',{recursive:true})
let data={}
for(let f of fs.readdirSync(dir,{recursive:true}).filter(x=>/\.(mp3|flac)$/i.test(x))){
let {common:c,format:r}=await parseFile(path.join(dir,f)).catch(()=>({common:{},format:{}}))
let art=c.picture?.[0]?.data,id=Object.keys(data).length
if(art)fs.writeFileSync(out+'art/'+id,art)
data[path.basename(f)]={art:art?'/art/'+id:null,album:c.album,seconds:Math.round(r.duration)}
}
fs.writeFileSync(out+'meta.json',JSON.stringify(data))
console.log(Object.values(data).filter(x=>x.art).length)


