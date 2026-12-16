// Run source code in a disposable worker inside an opaque-origin sandbox.
function lxWorker(){
 onmessage=({data:{code,name,version,track}})=>{
  let handler,ready=false
  function request(url,opt,cb){
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),10000)
   const headers=new Headers(opt.headers||{})
   let body=opt.body
   if(opt.form)body=new URLSearchParams(opt.form)
   else if(body&&typeof body==='object'){body=JSON.stringify(body);headers.set('Content-Type','application/json')}
   fetch(url,{method:opt.method||'GET',headers,body,credentials:'omit',signal:controller.signal}).then(async r=>{
    let value=await r.text()
    try{value=JSON.parse(value)}catch{}
    cb(null,{statusCode:r.status,headers:Object.fromEntries(r.headers),body:value},value)
   }).catch(e=>cb(e)).finally(()=>clearTimeout(timer))
   return ()=>controller.abort()
  }
  globalThis.lx={version:'2.0.0',env:'desktop',currentScriptInfo:{name,version,rawScript:code},
   EVENT_NAMES:{inited:'inited',request:'request',updateAlert:'updateAlert'},request,
   on(event,fn){if(event==='request')handler=fn},
   async send(event,data){
    if(event!=='inited'||ready)return
    ready=true
    setTimeout(async()=>{
     try{
      const supported=Object.keys(data.sources||{}).filter(k=>data.sources[k]?.actions?.includes('musicUrl'))
      if(!data.status||!supported.length||!handler)throw Error('未注册播放接口')
      if(!track)return postMessage({supported})
      const source=track.source
      const types=data.sources[source]?.qualitys||[]
      const type=['320k','128k','flac','flac24bit'].find(t=>types.includes(t))||types[0]||'128k'
      const url=await handler({source,action:'musicUrl',info:{musicInfo:track,type}})
      postMessage({url})
     }catch(e){postMessage({error:String(e.message).slice(0,90)})}
    },0)
   }}
  try{Function(code)()}catch(e){postMessage({error:String(e.message).slice(0,90)})}
 }
}
function executeLX(item,track){
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),channel=new MessageChannel()
  frame.hidden=true
  frame.sandbox='allow-scripts'
  const timer=setTimeout(()=>finish({error:'响应超时'}),12000)
  function finish(value){
   clearTimeout(timer);channel.port1.close();frame.remove()
   if(value?.error)reject(Error(value.error))
   else resolve(value)
  }
  channel.port1.onmessage=e=>finish(e.data)
  frame.onload=()=>frame.contentWindow.postMessage({js:'('+lxWorker.toString()+')()',item:{...item,track}},'*',[channel.port2])
  frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\' \'unsafe-eval\';worker-src blob:;connect-src https:"><script>onmessage=e=>{const w=new Worker(URL.createObjectURL(new Blob([e.data.js],{type:"text/javascript"})));w.onmessage=r=>e.ports[0].postMessage(r.data);w.onerror=()=>e.ports[0].postMessage({error:"脚本运行失败"});w.postMessage(e.data.item)}</script>'
  document.body.append(frame)
 })
}
const custom=JSON.parse(localStorage.lxImports||'[]')
const zone=document.createElement('div')
zone.innerHTML='<button id="pickLX" style="width:100%;border:1px dashed #8976ef;color:#6451bf;padding:18px">＋ 导入 LX 音源　·　拖放或选择 .js 文件</button><input hidden type=file accept=".js" multiple><p>启用后脚本可联网获取歌曲地址，请只启用信任的来源。</p><small></small><div id="lxList"></div>'
$('#cards').before(zone)
const picker=zone.querySelector('input'),notice=zone.querySelector('small')
notice.style.cssText='float:none;display:block;overflow-wrap:anywhere'
$('#pickLX').onclick=()=>picker.click()
function saveLX(){
 try{localStorage.lxImports=JSON.stringify(custom)}catch{notice.textContent='存储空间不足，未保存变更';return false}
 return true
}
function drawLX(){
 const list=$('#lxList');list.replaceChildren()
 for(const item of custom){
  const box=el('article',list,'')
  el('button',box,'移除').onclick=()=>{
   if(!confirm('移除 '+item.name+'？'))return
   custom.splice(custom.indexOf(item),1);saveLX();drawLX()
  }
  el('button',box,item.enabled?'停用':'启用').onclick=async e=>{
   e.target.disabled=true
   if(item.enabled)item.enabled=false
   else try{
    e.target.textContent='检测中…'
    const result=await executeLX(item)
    if(!Array.isArray(result.supported))throw Error('无效的音源')
    item.platforms=result.supported;item.enabled=true;item.status='初始化成功'
   }catch(err){item.status='初始化失败 · '+err.message}
   saveLX();drawLX()
  }
  el('b',box,item.name+'　'+item.version)
  el('p',box,(item.enabled?'已启用 · '+item.platforms.join(' / '):'未启用')+'　'+(item.status||''))
 }
}
async function importLX(files){
 if(!$('dialog').open)$('#manage').click()
 const notes=[]
 for(const file of files){
  try{
   if(!/\.js$/i.test(file.name)||file.size>2097152)throw Error('仅支持 2 MB 内的 JS 文件')
   const code=await file.text()
   const name=code.match(/@name[ \t]+([^\r\n*]+)/)?.[1].trim()
   const version=code.match(/@version[ \t]+([^\r\n*]+)/)?.[1].trim()||''
   if(!name)throw Error('缺少 LX @name 标记')
   if(custom.some(x=>x.code===code))throw Error('已导入')
   custom.push({name,version,code,enabled:false})
   if(!saveLX()){custom.pop();throw Error('存储空间不足')}
   notes.push(name+' 已导入，请启用')
  }catch(e){notes.push(file.name+' · '+e.message)}
 }
 notice.textContent=notes.join('　');drawLX()
}
picker.onchange=()=>{importLX([...picker.files]);picker.value=''}
window.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'})
window.addEventListener('drop',e=>{e.preventDefault();importLX([...e.dataTransfer.files])})
drawLX()
function lxCandidates(t){
 const track=t.lx|| (t.source==='网易云'&&t.id?{name:t.name,singer:t.singer,source:'wy',songmid:t.id,songId:t.id}:null)
 if(!track)return []
 return custom.filter(x=>x.enabled&&x.platforms.includes(track.source)).map(item=>({...t,source:item.name,resolve:async()=>{
  try{
   const result=await executeLX(item,track)
   const url=new URL(result.url)
   if(url.protocol!=='https:')throw Error('需要 HTTPS 音频地址')
   item.status='已获取播放地址';return url.href
  }catch(e){item.status='获取失败 · '+e.message;return null}
  finally{saveLX();drawLX()}
 }}))
}
