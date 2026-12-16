;(()=>{
 const fs=require('fs'),path=require('path'),crypto=require('crypto')
 const dir=path.join(path.dirname(process.execPath),'portable/userData/AnyListenDatas/extension/datas/lx-api-source-loader')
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
 electron.ipcMain.handle('land:lx',(e,fileName,code)=>{
  if(!e.senderFrame.url.split('?')[0].endsWith('/view-main/index.html')||typeof code!=='string'||code.length>2097152)return '文件不可用'
  if(!fs.existsSync(config))return '请先安装 LX Music API Source Loader'
  const item=info(fileName,code)
  if(!item.name)return fileName+' 缺少 LX 名称'
  const p=path.join(pending,item.id+'.json')
  if(fs.existsSync(p)||JSON.parse(fs.readFileSync(config,'utf8')).importedScriptSources.some(x=>x.id===item.id))return item.name+' 已导入或等待导入'
  fs.mkdirSync(pending,{recursive:true})
  fs.writeFileSync(p,JSON.stringify({fileName,code}))
  return item.name+' 将在下次启动时导入，请在扩展管理中启用。'
 })
})();
