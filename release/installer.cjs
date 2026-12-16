const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const {build,Platform,Arch}=require('electron-builder')
const tag=process.env.RELEASE_TAG
if(!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag))throw Error('Expected vX.Y.Z')
const version=tag.slice(1)
const source=path.resolve(process.env.RUNTIME_DIR)
const productName='听屿音乐'
const url='https://github.com/Caesar-Aurelius/ListenLand/releases/latest/download/'
fs.mkdirSync('work',{recursive:true})
const root=fs.mkdtempSync(path.resolve('work/installer-'))
const out=root+'/app',base=root+'/base'
const write=fs.writeFileSync
function prepare(ref){
 fs.mkdirSync(out+'/resources',{recursive:true})
 for(const file of fs.readdirSync(source)){
  if(/^(locales|LICENSE.*|[\w.-]+\.(dll|pak|dat|bin)|vk_swiftshader_icd.json)$/i.test(file))
   fs.cpSync(source+'/'+file,out+'/'+file,{recursive:true})
 }
 for(const file of ['licenses','elevate.exe']){
  if(fs.existsSync(source+'/resources/'+file))fs.cpSync(source+'/resources/'+file,out+'/resources/'+file,{recursive:true})
 }
 const exe=out+'/'+productName+'.exe'
 fs.copyFileSync(source+'/any-listen.exe',exe)
 execFileSync('node_modules/rcedit/bin/rcedit-x64.exe',[exe,'--set-icon','icon.ico','--set-file-version',version,'--set-product-version',version,
  '--set-version-string','ProductName',productName,'--set-version-string','FileDescription',productName,'--set-version-string','OriginalFilename',productName+'.exe'])
 fs.copyFileSync(ref+'/LICENSE',out+'/LICENSE-AnyListen.txt')
 write(out+'/听屿说明.txt','听屿音乐 '+version+' 基于 lyswhut 与 Any Listen 贡献者的 Any Listen 0.11.0-beta.1 修改，定制界面、音源路由和更新机制，仅限非商业用途。\nhttps://github.com/any-listen/any-listen\nhttps://github.com/Caesar-Aurelius/ListenLand/tree/'+tag)
 write(out+'/resources/app-update.yml','provider: generic\nurl: '+url+'\nupdaterCacheDirName: listenland-updater\n')
}
function patch(dir,main){
 const pkg=JSON.parse(fs.readFileSync(dir+'/package.json'))
 write(dir+'/package.json',JSON.stringify({...pkg,version,productName,repository:'https://github.com/Caesar-Aurelius/ListenLand'}))
 let code=fs.readFileSync(main,'utf8')
 function swap(from,to){
  if(code.split(from).length!==2)throw Error('Update hook mismatch: '+from.slice(0,50))
  code=code.replace(from,()=>to)
 }
 swap('var version = "0.11.0-beta.1";','var version = "'+version+'";')
 // electron-updater emits "error" and rejects the same operation. Report
 // the rejection once, with context, without forwarding raw HTTP headers.
 swap('sendStatusToWindow("Error in auto-updater.");\n\t\tupdate$1.emit("error", err);','sendStatusToWindow("Error in auto-updater.");')
 swap('await import_main.autoUpdater.downloadUpdate().catch((err) => {\n\t\tupdate$1.emit("error", err);','await import_main.autoUpdater.downloadUpdate().catch(() => {\n\t\tupdate$1.emit("error", new Error("安装包下载失败，请稍后重试"));')
 const method=code.match(/async checkForUpdates\(isAutoUpdate\) \{ return false;[\s\S]*?return this\.checkUpdateStatus\(isAutoUpdate\);\s*\}/)
 if(!method)throw Error('Missing update check')
 swap(method[0],`async checkForUpdates(isAutoUpdate, background=false) {
  if(!background)this.emit("checking_for_update");
  try {
   this.info=await getUpdateInfo();
  } catch(err) {
   if(!background){
    const missing=err?.statusCode===404 || err?.code==="ERR_UPDATER_CHANNEL_FILE_NOT_FOUND" || /HttpError: 404/i.test(err?.message||"");
    this.emit("error",new Error(missing?"暂未找到可用的版本信息，请稍后再试":"无法获取版本信息，请检查网络后重试"));
   }
   return null;
  }
  return this.checkUpdateStatus(isAutoUpdate);
 }`)
 swap('await update.checkForUpdates(appState.appSetting["common.tryAutoUpdate"]).catch','await update.checkForUpdates(appState.appSetting["common.tryAutoUpdate"],true).catch')
 const view=path.join(dir,'dist/view-main')
 const modal=path.join(view,fs.readdirSync(view).find(f=>/^UpdateModal-.*\.js$/.test(f)))
 const ui=fs.readFileSync(modal,'utf8')
 const fixed=ui.replace(/\.then\((\w+)=>\{(?=\w+\(\1\?\w+\.t\(.update_modal\.check_result_new)/, '.then($1=>{if($1==null)return;')
 if(fixed===ui)throw Error('Missing update notification hook')
 write(modal,fixed)
 const start=code.indexOf('var address = [',code.indexOf('var pkgName = '))
 const end=code.indexOf('var Update = class extends UpdateEvent',start)
 if(start<0||end<=start)throw Error('Missing update provider')
 swap(code.slice(start,end),[
  'import_main.autoUpdater.autoInstallOnAppQuit = false;',
  'import_main.autoUpdater.allowPrerelease = false;',
  'import_main.autoUpdater.allowDowngrade = false;',
  'var getUpdateInfo = async () => {',
  ' const {updateInfo: info} = await import_main.autoUpdater.checkForUpdates();',
  ' if(!/^\\d+\\.\\d+\\.\\d+$/.test(info.version)) throw Error("Invalid stable release");',
  ' return {version:info.version,desc:info.releaseNotes||"",time:info.releaseDate,beta:[],history:[]};',
  '};\n'
 ].join('\n'))
 const check=code.match(/await checkUpdate\$1\(appState[\s\S]+?(?=this.emit\("update_available")/)
 if(!check)throw Error('Missing download hook')
 swap(check[0],'if (isAutoUpdate) setImmediate(() => downloadUpdate$1());\n')
 swap(code.match(/var checkUpdate\$1 = async [\s\S]+?(?=var downloadUpdate\$1 =)/)[0],'')
 write(main,code)
 execFileSync(process.execPath,['--check',main])
}
async function pack(){
 const output=path.resolve(process.env.LISTENLAND_RELEASE_DIR||'work/release')
 const file='ListenLand-Setup-'+version+'.exe'
 write(root+'/package.json',JSON.stringify({name:'listenland-plus',version,description:productName,author:'ListenLand'}))
 await build({projectDir:root,prepackaged:out,targets:Platform.WINDOWS.createTarget(['nsis'],Arch.x64),publish:'never',
  config:{appId:'ListenLand.Plus',productName,electronVersion:'43.8.13',artifactName:file,directories:{output},
   nsis:{include:path.resolve('release/audio.nsh'),installerIcon:path.resolve('icon.ico'),uninstallerIcon:path.resolve('icon.ico'),
    oneClick:false,allowToChangeInstallationDirectory:true,perMachine:false,deleteAppDataOnUninstall:false}}})
 const bytes=fs.readFileSync(path.join(output,file))
 const sha512=createHash('sha512').update(bytes).digest('base64')
 write(path.join(output,'latest.yml'),JSON.stringify({version,path:file,sha512,files:[{url:file,sha512,size:bytes.length}],
  releaseDate:new Date().toISOString(),releaseNotes:'听屿音乐 '+version+' · https://github.com/Caesar-Aurelius/ListenLand/releases/tag/'+tag},null,2))
}
module.exports={prepare,patch,pack,base,out,source}
