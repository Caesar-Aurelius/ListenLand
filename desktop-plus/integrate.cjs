const fs=require('fs')
module.exports=function integrate(base,view){
 const worker=base+'/dist/electron/extension-service.worker.js'
 const file=view+fs.readdirSync(view).find(f=>/^index[\w-]+\.js$/.test(f))
 const menu=/\{to:`\/extenstion`,name:[^{}]+?icon:`#icon-puzzle`[^{}]+?\}/
 const tabs='[`app`,`extension`,`logs`]'
 const ui=fs.readFileSync(file,'utf8')
 fs.copyFileSync('desktop-plus/source-input.cjs',base+'/dist/electron/source-input.cjs')
 fs.copyFileSync('desktop-plus/probe.cjs',base+'/dist/electron/probe.cjs')
 let js=fs.readFileSync(worker,'utf8')
 fs.copyFileSync('desktop-plus/playback-notices.cjs',base+'/dist/electron/playback-notices.cjs')
 // Supply only the selected bytes to the loader, never a filesystem path.
 const hooks=[
  ['return vmContext.preloadFuncs.resourceAction(action, params);',
   'return require("./playback-notices.cjs").run(action,params,()=>vmContext.preloadFuncs.resourceAction(action, params));'],
  ['async showMessageBox(key, options) {',`$&
   if(require("./playback-notices.cjs").quiet(extension.id,options))return 0;`],
  ['node_vm.default.runInContext(code, vmContext, {','node_vm.default.runInContext(require("./probe.cjs")(code,extension.id), vmContext, {'],
  ['var createCommon = (extension) => {','const landInputs=new Map();\nvar createCommon = (extension) => {'],
  ['async showInputBox(key, { validateInput, ...opts }) {',`$&
   const input=landInputs.get(extension.id)
   if(input?.url&&!input.used){input.used=true;return input.url}`],
  ['async showOpenBox(key, options) {',`$&
   const input=landInputs.get(extension.id)
   if(input&&!input.url&&!input.used){input.used=true;return ['content://'+input.name]}`],
  ['const rawPath = openDirs?.get(path);',`const input=landInputs.get(extension.id)
   if(input?.used&&!input.url&&path==='content://'+input.name)return input.code
   $&`],
  ['async executeCommand(commandName, args) {',`async executeCommand(commandName, args, input) {
   if(input){
    const cmd=extensionState.resourceList.commands.find(c=>c.fullCommand===commandName)
    if(!cmd||cmd.command!==input.action||!['lx-api-source-loader','musicfree-source-loader'].includes(cmd.extensionId))throw Error('无效音源命令')
    if(landInputs.has(cmd.extensionId))throw Error('请等待上一次导入完成')
    landInputs.set(cmd.extensionId,input)
    try{return await executeCommand(commandName,args)}finally{landInputs.delete(cmd.extensionId)}
   }`]
 ]
 for(const [from,to] of hooks){
  if(js.split(from).length!==2)throw Error('音源导入接口不匹配 '+from)
  js=js.replace(from,to)
 }
 if(!menu.test(ui)||!ui.includes(tabs)||!js.includes('extensionEvent.started();'))throw Error('检查扩展界面和启动入口')
 fs.copyFileSync('desktop-plus/extensions.cjs',base+'/dist/electron/land-extensions.cjs')
 fs.writeFileSync(worker,js.replace('extensionEvent.started();',`
 extensionEvent.started();
 if (!globalThis.__landRefresh) {
  const check=require('./land-extensions.cjs')({state:extensionState,list:getList,compare:require_tools.compareVersions,
    download:downloadAndParseExtension,update:updateExtension,discard:require_tools.removePath})
  setTimeout(check,15000).unref()
  globalThis.__landRefresh=setInterval(check,86400000).unref()
 }`))
 const land=view+'land.js'
 fs.writeFileSync(land,fs.readFileSync(land,'utf8')+';\n'+fs.readFileSync('desktop-plus/import-ui.js','utf8'))
 const css=view+'land.css'
 fs.writeFileSync(css,fs.readFileSync(css,'utf8').replaceAll('#landPanel',':is(#landPanel,#landImportPanel)').replaceAll('#landSourcesBtn',':is(#landSourcesBtn,#landImportBtn)'))
 fs.appendFileSync(base+'/dist/electron/view-main.preload.js',`
 window.landImport=(action,id)=>electron.ipcRenderer.invoke('land:import',action,id)
 `)
}
