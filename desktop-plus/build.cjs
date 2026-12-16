const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const {DatabaseSync}=require('node:sqlite')
const asar=require('@electron/asar')
const testing=process.argv.includes('--test-build')
const installed=process.argv.includes('--installed')?require('../release/installer.cjs'):null
const ref='original/any-reference',base=installed?installed.base:'original/base',out=installed?installed.out:testing?path.resolve('work/check-plus'):'D:/Code/听屿完整版',source=installed?installed.source:'E:/Music/any-listen'
const data=out+'/portable/userData/AnyListenDatas',old=process.env.APPDATA+'/any-listen/AnyListenDatas'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s)
async function build(){
if(installed){
 installed.prepare(ref)
}else{
if(!fs.existsSync(out)){
 fs.mkdirSync(out,{recursive:true})
 for(const name of fs.readdirSync(source)){
  if(/\.exe$/i.test(name)||name==='resources')continue
  fs.cpSync(source+'/'+name,out+'/'+name,{recursive:true})
 }
 fs.mkdirSync(out+'/resources')
 fs.copyFileSync(source+'/any-listen.exe',out+'/听屿.exe')
 execFileSync('node_modules/rcedit/bin/rcedit-x64.exe',[out+'/听屿.exe','--set-icon','icon.ico'])
}
fs.copyFileSync(ref+'/LICENSE',out+'/LICENSE-AnyListen.txt')
write(out+'/听屿说明.txt','听屿 · ListenLand 个人定制版，基于 lyswhut 与 Any Listen 贡献者的 Any Listen 0.11.0-beta.1 修改。仅限非商业用途，详见 LICENSE-AnyListen.txt。\nhttps://github.com/any-listen/any-listen\n修改内容：听屿外观、菜单管理、独立数据和升级策略。')
if(!fs.existsSync(data+'/anylisten.data.db')){
 fs.mkdirSync(data,{recursive:true})
 const db=new DatabaseSync(old+'/anylisten.data.db',{readOnly:true})
 db.prepare('VACUUM INTO ?').run(data+'/anylisten.data.db');db.close()
 const config=JSON.parse(read(old+'/config.json'))
 Object.assign(config.setting,{'theme.id':'purple','theme.lightId':'purple','theme.darkId':'black','common.tryAutoUpdate':false,'player.startupAutoPlay':false,'desktopLyric.enable':false})
 write(data+'/config.json',JSON.stringify(config))
 fs.cpSync(old+'/extension',data+'/extension',{recursive:true,filter:f=>!f.endsWith('.log')})
}
}
asar.extractAll(source+'/resources/app.asar',base)
const pkg=JSON.parse(read(base+'/package.json'))
if(pkg.version!=='0.11.0-beta.1')throw Error('检查上游版本')
pkg.name=testing?'listenland-test':'listenland-plus';pkg.productName=testing?'听屿验证':'听屿完整版'
write(base+'/package.json',JSON.stringify(pkg))
const main=base+'/dist/electron/main.js',view=base+'/dist/view-main/'
for(const file of ['src/providers.js','src/sources.js','desktop-plus/router.js']){
 fs.copyFileSync(file,path.join(path.dirname(main),path.basename(file)))
}
const hook=read(main).match(/return getMusicUrl\$1\(\{\s*musicInfo,\s*isRefresh,\s*quality\s*\}\);/)?.[0]
if(read(main).split(hook).length!==2)throw Error('播放入口版本不匹配')
write(main,read(main).replace(hook,`return landRouter.resolve({musicInfo,quality,isRefresh},()=>getMusicUrl$1({musicInfo,quality,isRefresh}));`)
 .replace('await setUserDataPath();','await setUserDataPath();\nlandRouter=require("./router").init(appState.dataPath,require_tools.encodePath,electron.ipcMain);')
 .concat('\nvar landRouter;\n'))
write(main,read(main).replace('electron.app.setAsDefaultProtocolClient("anylisten");','').replace('async checkForUpdates(isAutoUpdate) {','async checkForUpdates(isAutoUpdate) { return false;')+'\n'+read('desktop-plus/host.js'))
const themes=JSON.parse(read(ref+'/packages/shared/theme/index.json'))
if(process.argv.includes('--test-build'))fs.appendFileSync(main,'\n'+read('desktop-plus/verify.js'))
write(main,read(main).replace('var DEFAULT_PORT = 19500;', 'var DEFAULT_PORT = 19620;').replace('await setUserDataPath();','await setUserDataPath();\n'+read('desktop-plus/import.js')))
fs.appendFileSync(base+'/dist/electron/view-main.preload.js','\n'+read('desktop-plus/drop.js'))
const colors=id=>Object.entries(themes.find(t=>t.id===id).config.themeColors).map(([k,v])=>k+':'+v+'!important').join(';')
const css=read('desktop-plus/land.css')
write(view+'land.css',css.replaceAll('#landPanel',':is(#landPanel,#landAudio)')+'\n:root[data-land="light"]{'+colors('purple')+'}\n:root[data-land="dark"]{'+colors('black')+'}')
write(view+'land.js',read('desktop-plus/land.js')+';\n'+read('desktop-plus/sources-ui.js'))
write(view+'index.html',read(view+'index.html').replace('<title>Any Listen</title>','<title>听屿音乐</title>').replace('</head>','<link rel="stylesheet" href="./land.css"><script defer src="./land.js"></script></head>'))
if(installed)installed.patch(base,main)
const target=out+'/resources/app.asar'
await asar.createPackage(base,target+'.new')
fs.renameSync(target+'.new',target)
if(installed)await installed.pack()
}
build().catch(e=>{console.error(e);process.exitCode=1})
