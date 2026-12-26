const fs=require('node:fs'),path=require('node:path')
const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'')
const equal=(a,b)=>key(a.name)===key(b.name)&&key(a.singer)&&key(a.singer)===key(b.singer)
async function audio(url){
 const r=await fetch(url,{headers:{Range:'bytes=0-2047'},signal:AbortSignal.timeout(4500)})
 let reader
 try{
  if(!r.ok||!r.body)throw Error('HTTP '+r.status)
  reader=r.body.getReader()
  const {value}=await reader.read()
  const buf=Buffer.from(value||[])
  const head=buf.toString('latin1',0,32)
  if(!buf.length||/^\s*[<{[]/.test(head))throw Error('非音频响应')
  if(!/^audio\//i.test(r.headers.get('content-type')||'')&&!/^(ID3|fLaC|OggS|RIFF|....ftyp|\xff[\xe0-\xff])/.test(head))throw Error('音频格式不明')
 }finally{await (reader||r.body)?.cancel().catch(()=>{})}
}
function limit(job,ms){
 let timer
 return Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('音源超时')),ms)})]).finally(()=>clearTimeout(timer))
}
function create({manager,lookup,netease,check=audio,local=()=>null,headStart=2200}){
 let latest='尚未请求播放',recent=new Map()
 const report=(id,action)=>manager.request(new URLSearchParams({id,action})).catch(console.error)
 async function resolve(info,native){
  const t=info.musicInfo,id=t.id,prev=recent.get(id)
  const bad=info.isRefresh?prev?.url:null
  if(bad&&prev.provider)await report(prev.provider,'fail')
  function accept(result,label,provider){
   if(!result?.url||result.url===bad)throw Error('失效地址')
   recent.set(id,{url:result.url,provider})
   if(recent.size>200)recent.delete(recent.keys().next().value)
   latest=t.name+' · '+label
   return result
  }
  if(!info.isRefresh){
   const file=local(t)
   if(file)return accept(file,'本地文件')
  }
  const original=async()=>{
   const result=await limit(native(),10000)
   if(result.url===bad)throw Error('重复地址')
   if(/^https?:/.test(result.url))await check(result.url)
   if(!result.url)throw Error('没有播放地址')
   return {result,label:'原生扩展 / 缓存'}
  }
  const alternatives=async()=>{
   const rows=['wy','au'].map(manager.active).filter(Boolean)
    .sort((a,b)=>(a.fail||0)-(b.fail||0)||(a.ms||0)-(b.ms||0))
   const q=encodeURIComponent(t.name+' '+t.singer)
   return limit(Promise.any(rows.map(async row=>{
    const tracks=await lookup(row.id,q,row.host)
    const match=tracks.find(x=>equal(t,x))
    if(!match)throw Error('无匹配歌曲')
    let url
    try{
     url=row.id==='wy'?await netease(match.id):match.url
     if(!url||url===bad)throw Error('地址不可用')
     await check(url)
    }catch(err){await report(row.id,'fail');throw err}
    if(!manager.active(row.id))throw Error('音源已停用')
    return {result:{url,quality:row.id==='wy'?'320k':'128k',isFromCache:false},label:row.name,provider:row.id}
   })),11000)
  }
  // Prefer the native result, but don't let a stalled request block a healthy source.
  const first=info.isRefresh?alternatives():original()
  let winner=await limit(first,headStart).catch(()=>null)
  if(!winner)winner=await Promise.any([first,info.isRefresh?original():alternatives()]).catch(()=>null)
  if(winner){
   if(winner.provider)await report(winner.provider,'verified')
   return accept(winner.result,winner.label,winner.provider)
  }
  latest=t.name+' · 未找到同名同歌手的可用地址'
  throw Error(latest)
 }
 return {resolve,latest:()=>latest}
}
function init(data,encodePath,ipc,downloads){
 const {json,lookup,netease}=require('./providers')
 const manager=require('./sources')(json,lookup,path.join(data,'listenland-sources.json'))
 const root=process.env.LISTENLAND_MUSIC||(process.platform==='darwin'?path.join(require('electron').app.getPath('music'),'听屿下载'):'E:/Music/download')
 const local=t=>{
  const saved=downloads?.find(t)
  if(saved)return {url:encodePath(saved.file),quality:saved.actual||saved.quality,isFromCache:false}
  if(!fs.existsSync(root))return
  try{
   const file=fs.readdirSync(root,{recursive:true}).find(f=>{
    if(!/\.(flac|mp3|wav|m4a|ogg|opus)$/i.test(f))return false
    const [name,...s]=path.parse(f).name.split(' - ')
    return equal(t,{name,singer:s.join(' - ')})
   })
   if(file)return {url:encodePath(path.resolve(root,file)),quality:file.toLowerCase().endsWith('.flac')?'flac':'128k',isFromCache:false}
  }catch{}
 }
 const router=create({manager,lookup,netease,local})
 const online=create({manager,lookup,netease})
 router.download=(musicInfo,native)=>online.resolve({musicInfo},native)
 ipc.handle('land:sources',async(e,action='',id='')=>{
  if(!e.senderFrame.url.split('?')[0].endsWith('/view-main/index.html')||!['','check','toggle','rollback'].includes(action))throw Error('无效操作')
  return {...await manager.request(new URLSearchParams({action,id})),latest:router.latest()}
 })
 return router
}
module.exports={init,create,audio}
