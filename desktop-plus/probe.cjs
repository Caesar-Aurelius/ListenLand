// Extend the two loader adapters inside their existing VM. Never evaluate source
// scripts in the host or route a probe through the player's fallback chain.
module.exports=function instrument(code,id){
 const lx=id==='lx-api-source-loader'
 if(!lx&&id!=='musicfree-source-loader')return code
 const hook=lx?'async musicUrl(params) {':'var musicUrl = async (params) => {'
 if(code.split(hook).length!==2)return code
 const probe=lx?lxProbe:mfProbe
 // The preload validates the musicUrl envelope. The IPC caller reads only
 // probe and ok, and never plays, fetches or caches the reserved URL.
 return code.replace(hook,()=>hook+'\nif(params.landProbe)return {url:"https://probe.invalid/",quality:"128k",...await ('+probe.toString()+')(params.landProbe)};\n')
}
async function lxProbe({id,samples}){
 const script=scripts.find(s=>s.id===id)
 if(!script?.sources)return {probe:'启动未完成或初始化失败'}
 let attempted=false
 for(const sample of samples){
  const qualities=script.sources[sample.meta.source]
  if(!qualities?.length)continue
  attempted=true
  try{
   const url=await script.getMusicUrl(sample,qualities.includes('128k')?'128k':qualities[0])
   if(typeof url!=='string'||!/^https?:\/\//i.test(url))continue
   await verifyUrl(url,{timeout:4500})
   return {probe:'链接可访问 · '+sample.meta.source,ok:true}
  }catch{}
 }
 return {probe:attempted?'测试曲获取失败':'无匹配测试曲'}
}
async function mfProbe({id,group}){
 const enabled=group==='sub'?await getEnabledSubscribedIds():[]
 const rows=(await getAllSources()).filter(s=>group==='sub'?s.subscriptionId===id&&enabled.includes(s.id):s.id===id)
 if(!rows.length)return {probe:'没有可检测的插件'}
 const query=await readProbe()
 for(const row of rows){
  const health=await probeSource(row,query)
  if(health.mediaOk)return {ok:true,probe:group==='sub'?'有子音源可解析':'可解析播放链接'}
 }
 return {probe:'未解析到播放链接'}
}
