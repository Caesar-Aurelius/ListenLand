const {BlockList,isIP}=require('node:net')
const blocked=new BlockList()
for(const [ip,bits] of [['0',8],['10',8],['100.64',10],['127',8],['169.254',16],['172.16',12],['192.0.0',24],['192.168',16],['198.18',15],['224',3]]){
 blocked.addSubnet((ip+'.0.0.0').split('.').slice(0,4).join('.'),bits)
}
const limit=2097152
function normalize(link){
 const url=new URL(link)
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.hostname.startsWith('['))throw Error('请使用有效的公开音源链接')
 if(url.hostname==='github.com'&&/^\/[^/]+\/[^/]+\/blob\//.test(url.pathname)){
  url.hostname='raw.githubusercontent.com'
  url.pathname=url.pathname.replace('/blob/','/')
 }
 return url
}
async function openMedia(link,signal,hops=0){
 if(hops>5)throw Error('链接重定向次数过多')
 const url=normalize(link)
 if(isIP(url.hostname)&&blocked.check(url.hostname))throw Error('不支持内网地址')
 const res=await new Promise((resolve,reject)=>{
  require('node:'+url.protocol.slice(0,-1)).get(url,{signal,agent:false,family:4,lookup(host,opts,cb){
   require('node:dns').lookup(host,4,(err,ip)=>{
    if(err)return cb(err)
    // Proxy DNS can map GitHub to a private IP. Keep TLS hostname verification.
    const github=url.protocol==='https:'&&!url.port&&['github.com','raw.githubusercontent.com','release-assets.githubusercontent.com'].includes(host)
    if(blocked.check(ip)&&!github)return cb(Error('不支持内网地址'))
    cb(null,ip,4)
   })
  }},resolve).on('error',reject)
 })
 if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){
  res.destroy()
  return openMedia(new URL(res.headers.location,url),signal,hops+1)
 }
 if(res.statusCode!==200){res.destroy();throw Error('下载失败 HTTP '+res.statusCode)}
 res.landName=url.pathname.split('/').pop()
 return res
}
async function download(link,signal){
 const res=await openMedia(link,signal)
 const chunks=[]
 let size=0
 for await(const chunk of res){
  if((size+=chunk.length)>limit)throw Error('音源超过 2 MB')
  chunks.push(chunk)
 }
 return {code:Buffer.concat(chunks).toString(),name:res.landName}
}
async function identify(input){
 let {name,code}=input,url
 if(input.url){
  const link=normalize(input.url.trim()).href
  ;({code,name}=await download(link,AbortSignal.timeout(20000)))
  url=link
 }
 if(typeof code!=='string'||Buffer.byteLength(code)>limit)throw Error('请选择 2 MB 以内的音源')
 code=code.trim()
 if(code.startsWith('<'))throw Error('收到的是网页，请提供音源文件直链')
 let action
 try{
  const json=JSON.parse(code)
  if(!Array.isArray(json)&&!['plugins','sources','data','list','items','plugin'].some(k=>Array.isArray(json?.[k])))throw Error('未找到音源订阅列表')
  action=url?'addSubscription':'addLocalSubscription'
 }catch(err){
  if(!(err instanceof SyntaxError))throw err
  if(/\bmodule\s*\.\s*exports\b|\bexports\s*\.\s*platform\b/.test(code))action='addLocalPlugin'
  else if(/^\/\*[\s\S]*?@name\s+\S/.test(code)&&/\blx\b|EVENT_NAMES|sendMessage/.test(code))action='addLocalSource'
  else throw Error('无法识别音源，请检查文件或链接内容')
 }
 const suffix=action.includes('Subscription')?'.json':'.js'
 name=String(name||'source').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,150)
 if(!name.toLowerCase().endsWith(suffix))name+=suffix
 return {action,name,code,url:action==='addSubscription'?url:undefined}
}
module.exports=identify
module.exports.openMedia=openMedia
