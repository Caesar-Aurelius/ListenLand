;(()=>{
 const fs=require('fs'),path=require('path'),crypto=require('crypto')
 const dir=path.join(appState.dataPath,'extension/datas/lx-api-source-loader')
 const config=path.join(dir,'configuration.json'),pending=path.join(dir,'pending-land')
 function info(fileName,code){
  const header=code.match(/^\/\*[\s\S]+?\*\//)?.[0]||''
  const get=k=>header.match(new RegExp('@'+k+'[ \\t]+([^\\r\\n*]+)'))?.[1]?.trim().slice(0,120)||''
  const id=crypto.createHash('md5').update(code.trim()).digest('hex')
  return {id,fileName,name:get('name'),version:get('version'),description:get('description'),author:get('author'),homepage:'',fileDesc:get('description'),allowShowUpdateAlert:true}
 }
 if(fs.existsSync(config)&&fs.existsSync(pending)){
  for(const f of fs.readdirSync(pending).filter(x=>/^[a-f0-9]{32}\.json$/.test(x))){
   try{
    const p=path.join(pending,f),{fileName,code}=JSON.parse(fs.readFileSync(p,'utf8')),item=info(fileName,code)
    const c=JSON.parse(fs.readFileSync(config,'utf8'))
    if(!c.importedScriptSources.some(x=>x.id===item.id)){
     fs.writeFileSync(path.join(dir,'storage/scripts',item.id),code)
     c.importedScriptSources.push(item)
     fs.writeFileSync(config+'.tmp',JSON.stringify(c,null,2))
     fs.renameSync(config+'.tmp',config)
    }
    fs.unlinkSync(p)
   }catch(err){console.error(err.message)}
  }
 }
 const lx='lx-api-source-loader',mf='musicfree-source-loader'
 const pins={
  [lx]:'ed50a2442e555be8df448a18086a141769eace2fa1a44807cee9ec17cad806f3',
  [mf]:'583a363a802ff320a87fc787d5650c5c60f824441f534831b3fc8daa906ad1a8'
 }
 const loading=new Map()
 async function prepare(ext){
  let local=(await getLocalExtensionList()).find(x=>x.id===ext)
  if(!local){
   const manifest=await getOnlineExtensionDetail(ext)
   if(manifest?.id!==ext||!manifest.download_url?.startsWith('https://'))throw Error('未找到可用的加载器下载地址')
   const item=await downloadAndParseExtension(manifest.download_url,manifest)
   if(item.id!==ext||crypto.createHash('sha256').update(item.publicKey||'').digest('hex')!==pins[ext])throw Error('加载器签名不匹配')
   local=await installExtension(item)
  }
  if(!local.enabled)await enableExtension(ext)
  else if(local.loaded===false)await startExtension(ext)
 }
 function ensure(ext){
  if(!loading.has(ext))loading.set(ext,prepare(ext).catch(err=>{
   throw Error((ext===lx?'脚本':'插件')+'加载器启动失败，请检查网络后重试。'+err.message)
  }).finally(()=>loading.delete(ext)))
  return loading.get(ext)
 }
 const groups={lx:[lx,'importedScriptSources','enabledScripts'],mf:[mf,'standalonePlugins','enabledPlugins'],sub:[mf,'subscriptions','enabledSubscriptions']}
 const allowed=e=>e.senderFrame.url.split('?')[0].endsWith('/view-main/index.html')
 function samples(){
  const rows=new Map()
  const db=new (require('node:sqlite').DatabaseSync)(path.join(appState.dataPath,'anylisten.data.db'),{readOnly:true})
  try{
   for(const row of db.prepare('SELECT id,name,singer,interval,meta FROM my_list_music_info WHERE is_local=0').iterate()){
    const meta=JSON.parse(row.meta),source=meta.source||row.id.split('_')[0]
    if(!['wy','tx','kw','kg','mg'].includes(source)||rows.has(source))continue
    rows.set(source,{...row,meta:{...meta,source,musicId:meta.musicId||row.id.slice(3)}})
    if(rows.size===5)break
   }
  }finally{db.close()}
  if(!rows.has('wy'))rows.set('wy',{name:'晴天',singer:'周杰伦',interval:'04:29',meta:{source:'wy',musicId:'186016'}})
  return [...rows.values()]
 }
 let changing=false
 async function manage(action,{group,id},sender){
  if(!Object.hasOwn(groups,group)||typeof id!=='string'||!id)throw Error('无效音源')
  const [ext,items,enabled]=groups[group]
  const read=()=>getExtensionConfigValues(ext,[items,enabled,...(group==='sub'?['subscribedSources','enabledSubscriptionSources']:[])])
  let c=await read()
  const row=c[items]?.find(x=>x.id===id)
  if(!row)throw Error('音源已移除')
  if(action==='probe'){
   if(!c[enabled]?.includes(id))throw Error('请先启用该音源')
   let timer
   try{
    const result=await Promise.race([
     workers.extensionService.resourceAction('musicUrl',{extensionId:ext,landProbe:{group,id,samples:group==='lx'?samples():[]}}),
     new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('检测超时')),15000)})
    ])
    if(!result?.probe)throw Error('加载器不支持单独检测')
    return {ok:!!result.ok,probe:String(result.probe).slice(0,60)}
   }finally{clearTimeout(timer)}
  }
  const detail={name:row.name||row.title||row.fileName||id,version:row.version,group}
  const answer=await sender.executeJavaScript('window.landConfirmRemoval('+JSON.stringify(detail)+')')
  if(answer!==true)return false
  c=await read()
  const changes={[items]:c[items].filter(x=>x.id!==id),[enabled]:(c[enabled]||[]).filter(x=>x!==id)}
  if(group==='sub'){
   const all=c.subscribedSources||[],children=new Set(all.filter(x=>x.subscriptionId===id).map(x=>x.id))
   changes.subscribedSources=all.filter(x=>!children.has(x.id))
   changes.enabledSubscriptionSources=(c.enabledSubscriptionSources||[]).filter(x=>!children.has(x))
  }
  await updateExtensionSettings(ext,changes)
  if((await read())[items]?.some(x=>x.id===id))throw Error('移除未生效')
  return true
 }
 electron.ipcMain.handle('land:import',async(e,action,id)=>{
  if(!allowed(e))throw Error('无效窗口')
  if(action==='enableAll'){
   if(changing)throw Error('请等待上一次操作完成')
   changing=true
   try{
    const failures=[]
    for(const [group,[ext,items,enabled]] of Object.entries(groups)){
     const selected=id.filter(row=>row.group===group).map(row=>row.id)
     if(!selected.length)continue
     try{
      await ensure(ext)
      const c=await getExtensionConfigValues(ext,[items,enabled])
      const ids=new Set(c[enabled]||[])
      for(const row of c[items]||[])if(selected.includes(row.id))ids.add(row.id)
      if(ids.size!==(c[enabled]||[]).length)await updateExtensionSettings(ext,{[enabled]:[...ids]})
     }catch(err){failures.push(err.message)}
    }
    return failures
   }finally{changing=false}
  }
  if(action==='probe'||action==='remove'){
   if(changing)throw Error('请等待上一次操作完成')
   changing=true
   try{return await manage(action,id,e.sender)}finally{changing=false}
  }
  if(action==='list'){
   const rows=[]
   for(const [group,[ext,items,enabled]] of Object.entries(groups)){
    const c=await getExtensionConfigValues(ext,[items,enabled]).catch(()=>({}))
    for(const x of c[items]||[])rows.push({group,id:x.id,name:x.name||x.title||x.fileName||x.id,version:x.version,enabled:c[enabled]?.includes(x.id)})
   }
   return rows
  }
  if(Object.hasOwn(groups,action)){
   if(changing)throw Error('请等待批量操作完成')
   const [ext,items,enabled]=groups[action]
   const c=await getExtensionConfigValues(ext,[items,enabled])
   if(!c[items]?.some(x=>x.id===id))throw Error('找不到该音源')
   const ids=new Set(c[enabled]||[])
   if(ids.has(id))ids.delete(id);else ids.add(id)
   return updateExtensionSettings(ext,{[enabled]:[...ids]})
  }
  if(action!=='auto')throw Error('未知命令')
  const input=await require('./source-input.cjs')(id)
  const ext=input.action==='addLocalSource'?lx:mf
  await ensure(ext)
  for(let i=0;i<50;i++){
   const cmd=(await getResourceList()).commands.find(x=>x.command===input.action&&x.extensionId===ext)
   if(cmd)return workers.extensionService.executeCommand(cmd.fullCommand,[],input)
   await new Promise(resolve=>setTimeout(resolve,100))
  }
  throw Error('音源加载器启动超时，请从托盘退出听屿后重新打开')
 })
})();
