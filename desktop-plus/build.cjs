const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const {DatabaseSync}=require('node:sqlite')
const asar=require('@electron/asar')
const mac=process.argv.includes('--mac')||process.platform==='darwin'&&!process.argv.includes('--installed')?require('./mac.cjs'):null
if(mac&&process.argv.some(arg=>['--installed','--quick','--test-build'].includes(arg)))throw Error('Mac 构建不支持 Windows 打包参数')
const testing=process.argv.includes('--test-build')
const quick=!testing&&process.argv.includes('--quick')
const installed=process.argv.includes('--installed')?require('../release/installer.cjs'):null
const ref='original/any-reference',out=installed?installed.out:testing?path.resolve('work/check-plus'):quick?fs.mkdtempSync(path.resolve('work/portable-')):'D:/Code/听屿完整版',source=installed?installed.source:process.env.RUNTIME_DIR||(fs.existsSync('work/runtime/any-listen.exe')?'work/runtime':'E:/Music/any-listen')
const base=mac?mac.base:installed?installed.base:quick?out+'-source':'original/base'
const data=out+'/portable/userData/AnyListenDatas',old=process.env.APPDATA+'/any-listen/AnyListenDatas'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s)
async function build(){
if(mac){
 mac.prepare(ref)
}else if(installed){
 installed.prepare(ref)
}else{
if(!fs.existsSync(out+'/resources')){
 fs.mkdirSync(out,{recursive:true})
 for(const name of fs.readdirSync(source)){
  if(/\.exe$/i.test(name)||name==='resources')continue
  fs.cpSync(source+'/'+name,out+'/'+name,{recursive:true})
 }
 fs.mkdirSync(out+'/resources',{recursive:true})
}
const exe=out+'/听屿音乐.exe'
fs.copyFileSync(source+'/any-listen.exe',exe)
const args=[exe,'--set-icon','icon.ico']
for(const [key,value] of Object.entries({ProductName:'听屿音乐',FileDescription:'听屿音乐',InternalName:'ListenLand',OriginalFilename:'听屿音乐.exe'}))args.push('--set-version-string',key,value)
execFileSync('node_modules/rcedit/bin/rcedit-x64.exe',args)
fs.copyFileSync(ref+'/LICENSE',out+'/LICENSE-AnyListen.txt')
write(out+'/听屿说明.txt','听屿 · ListenLand 个人定制版，基于 lyswhut 与 Any Listen 贡献者的 Any Listen 0.11.0-beta.1 修改。仅限非商业用途，详见 LICENSE-AnyListen.txt。\nhttps://github.com/any-listen/any-listen\n修改内容：听屿外观、菜单管理、独立数据和升级策略。')
if(!quick&&!fs.existsSync(data+'/anylisten.data.db')){
 fs.mkdirSync(data,{recursive:true})
 const db=new DatabaseSync(old+'/anylisten.data.db',{readOnly:true})
 db.prepare('VACUUM INTO ?').run(data+'/anylisten.data.db');db.close()
 const config=JSON.parse(read(old+'/config.json'))
 Object.assign(config.setting,{'theme.id':'purple','theme.lightId':'purple','theme.darkId':'black','common.tryAutoUpdate':false,'player.startupAutoPlay':false,'desktopLyric.enable':false})
 write(data+'/config.json',JSON.stringify(config))
 fs.cpSync(old+'/extension',data+'/extension',{recursive:true,filter:f=>!f.endsWith('.log')})
}
}
asar.extractAll(mac?mac.archive:source+'/resources/app.asar',base)
const pkg=JSON.parse(read(base+'/package.json'))
if(pkg.version!=='0.11.0-beta.1')throw Error('检查上游版本')
pkg.name=testing?'listenland-test':'listenland-plus';pkg.productName=testing?'听屿验证':'听屿音乐'
write(base+'/package.json',JSON.stringify(pkg))
const main=base+'/dist/electron/main.js',view=base+'/dist/view-main/'
if(mac)mac.renderer(view)
require('./about.cjs')(view)
require('./brand.cjs')(base,mac?'macOS':'Windows')
for(const name of fs.readdirSync(view).filter(n=>/^index[\w-]+\.js$/.test(n))){
 const bundle=read(view+name)
 write(view+name,bundle.replaceAll('关于 Any Listen','关于听屿音乐').replaceAll('關於 Any Listen','關於聽嶼音樂').replaceAll('About Any Listen','About ListenLand'))
}
require('./icons.cjs').tray(base+'/dist/static/images/tray')
// All tray variants use the app icon, so omit the redundant style control.
const settingsFile=view+fs.readdirSync(view).find(n=>/^AppSetting-.*\.js$/.test(n))
const settingsCode=read(settingsFile)
const trayStyle=/\{field:`tray\.themeId`,name:`settings\.tray\.theme_id`,type:`radio`,enum:\[[^\]]+\]\},/
if(!trayStyle.test(settingsCode))throw Error('托盘样式设置入口不匹配')
write(settingsFile,settingsCode.replace(trayStyle,''))
fs.copyFileSync('desktop-plus/icon.png',view+'listenland.png')
write(main,read(main).replaceAll('tipInfo.defaultTip = i18n.t("app_name");','tipInfo.defaultTip = "听屿音乐";'))
for(const file of ['desktop-plus/providers.js','desktop-plus/sources.js','desktop-plus/router.js','desktop-plus/storage.js']){
 fs.copyFileSync(file,path.join(path.dirname(main),path.basename(file)))
}
const hook=read(main).match(/return getMusicUrl\$1\(\{\s*musicInfo,\s*isRefresh,\s*quality\s*\}\);/)?.[0]
if(read(main).split(hook).length!==2)throw Error('播放入口版本不匹配')
write(main,read(main).replace(hook,`return landRouter.resolve({musicInfo,quality,isRefresh},()=>getMusicUrl$1({musicInfo,quality,isRefresh}));`)
 .replace('await setUserDataPath();',`await setUserDataPath();
const landDownloads=require("./downloads.cjs").init(appState.dataPath,electron,{
 resolve:(musicInfo,quality)=>{
  const target=quality==='auto'?appState.appSetting["player.playQuality"]:quality;
  const native=()=>getMusicUrl$3({musicInfo,quality:target,type:require_tools.getFileType(target)});
  return quality==='auto'?landRouter.download(musicInfo,native):native();
 },
 pic:musicInfo=>getMusicPicUrl({musicInfo}),
 lyric:musicInfo=>getLyricInfo$1({musicInfo})
});
landRouter=require("./router").init(appState.dataPath,require_tools.encodePath,electron.ipcMain,landDownloads);`)
 .concat('\nvar landRouter;\n'))
write(main,read(main).replace('electron.app.setAsDefaultProtocolClient("anylisten");','').replace('async checkForUpdates(isAutoUpdate) {','async checkForUpdates(isAutoUpdate) { return false;')+'\n'+read('desktop-plus/host.js'))
const themes=JSON.parse(read(ref+'/packages/shared/theme/index.json'))
if(process.argv.includes('--test-build'))fs.appendFileSync(main,'\n'+read('desktop-plus/verify.js'))
write(main,read(main).replace('var DEFAULT_PORT = 19500;', 'var DEFAULT_PORT = 19620;').replace('await setUserDataPath();','await setUserDataPath();\n'+read('desktop-plus/import.js')))
fs.appendFileSync(base+'/dist/electron/view-main.preload.js','\n'+read('desktop-plus/drop.js'))
const colors=id=>Object.entries(themes.find(t=>t.id===id).config.themeColors).map(([k,v])=>k+':'+v+'!important').join(';')
const css=read('desktop-plus/land.css')
write(view+'land.css',':root[data-land="light"]{'+colors('purple')+'}\n:root[data-land="dark"]{'+colors('black')+'}\n'+css.replaceAll('#landPanel',':is(#landPanel,#landAudio)'))
write(view+'land.js',read('desktop-plus/land.js')+';\n'+read('desktop-plus/sources-ui.js'))
write(view+'index.html',read(view+'index.html').replace('<title>Any Listen</title>','<title>听屿音乐</title>').replace('</head>','<link rel="stylesheet" href="./land.css"><script defer src="./land.js"></script></head>'))
require('./integrate.cjs')(base,view)
require('./volume.cjs')(view)
require('./lists.cjs')(view)
require('./queue.cjs')(view)
require('./download-build.cjs')(base,view)
require('./open-audio.cjs')(base,view,main)
// Share the native player settings and device-change events with the toolbar.
const mediaFile=fs.readdirSync(view).find(f=>/^MediaDevice-.*\.js$/.test(f))
const media=read(view+mediaFile)
const mediaFns=[/\w+\(\w+\((\w+)\(\)\)\);\w+\(\(\)=>/,/let \w+=\(\)=>\{(\w+)\(\)\.then/,/onchange:\w+=>\{(\w+)\(\w+\)\}/,/(\w+)\.on\(`mediaDeviceChanged`/].map(re=>media.match(re)?.[1])
if(mediaFns.some(fn=>!fn))throw Error('音频输出接口不匹配')
fs.appendFileSync(view+mediaFile,'\nexport {'+mediaFns.map((fn,i)=>fn+' as '+['currentOutput','listOutputs','saveOutput','outputEvents'][i]).join(',')+'};\n')
fs.appendFileSync(view+'land.js',';\n'+read('desktop-plus/output.js').replace('./MediaDevice.js','./'+mediaFile))
const finishCss=read('desktop-plus/finish.css').replace(/icon\(([a-z-]+)\)/g,(_,name)=>{
 const data=fs.readFileSync('node_modules/lucide-static/icons/'+name+'.svg').toString('base64')
 return 'url("data:image/svg+xml;base64,'+data+'")'
})
fs.appendFileSync(view+'land.css','\n'+finishCss+'\n'+read('desktop-plus/music.css'))
const storageHook='appState.cacheDataPath = `${appState.dataPath}/cache`;'
if(!read(main).includes(storageHook))throw Error('存储入口不匹配')
let storageInit='Object.assign(appState,require("./storage")(userDataPath,electron));'
if(quick||installed){
 fs.copyFileSync('desktop-plus/migrate.cjs',path.join(path.dirname(main),'migrate.cjs'))
 storageInit+='\ntry { require("./migrate.cjs")(appState.dataPath,electron.app.getVersion()) } catch(error) { electron.dialog.showErrorBox("听屿音乐 · 数据保护",error.message+"\\n已停止启动，原音乐库保留。"); electron.app.exit(1); throw error }'
}
write(main,read(main).replace(storageHook,storageInit))
fs.appendFileSync(view+'land.js',';\n'+read('desktop-plus/storage-ui.js'))
if(quick){
 const entry=read(main).replace('node_path.default.join(node_path.default.dirname(electron.app.getPath("exe")), "/portable")','process.env.LISTENLAND_DATA')
   .replace("path.join(path.dirname(process.execPath),'portable/userData/","path.join(process.env.LISTENLAND_DATA,'userData/")
 if(!entry.includes('const portablePath = process.env.LISTENLAND_DATA'))throw Error('便携数据路径未生效')
 write(main,entry.replace('initSingleInstanceHandle();','electron.app.setPath("userData",require("node:path").join(process.env.LISTENLAND_DATA,"userData"));initSingleInstanceHandle();'))
}
require('./cursors.cjs')(base)
if(installed)installed.patch(base,main)
if(mac)mac.patch(view)
const target=mac?mac.archive:out+'/resources/app.asar'
await asar.createPackage(base,target+'.new')
fs.renameSync(target+'.new',target)
if(mac)mac.sign()
if(installed)await installed.pack()
if(quick)fs.writeFileSync('work/quick-stage.txt',out)
}
build().catch(e=>{console.error(e);process.exitCode=1})
