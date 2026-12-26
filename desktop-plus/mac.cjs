const fs=require('node:fs'), crypto=require('node:crypto')
const {execFileSync:run}=require('node:child_process')
const {Resvg}=require('@resvg/resvg-js')
const asar=require('@electron/asar')
const base='work/mac-base', app='dist/听屿音乐.app'
const resources=app+'/Contents/Resources', archive=resources+'/app.asar'
const plist=app+'/Contents/Info.plist'
function fetchFile(url,file){
 if(fs.existsSync(file))return
 run('curl',['-fsSL','--retry','2',url,'-o',file+'.part'],{stdio:'inherit'})
 fs.renameSync(file+'.part',file)
}
function prepare(ref){
 if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('请使用 Apple Silicon Mac 和 ARM64 Node.js')
 fs.mkdirSync('work',{recursive:true})
 fs.mkdirSync(ref+'/packages/shared/theme',{recursive:true})
 for(const file of ['LICENSE','packages/shared/theme/index.json']){
  fetchFile('https://raw.githubusercontent.com/any-listen/any-listen/cbc6abc7af5760d048f7107b459cb9bd14614aa5/'+file,ref+'/'+file)
 }
 fetchFile('https://github.com/any-listen/any-listen-desktop/releases/download/v0.11.0-beta.1/any-listen-0.11.0-beta.1-mac_arm64.zip','work/mac.zip')
 const hash=crypto.createHash('sha256').update(fs.readFileSync('work/mac.zip')).digest('hex')
 if(hash!=='210714c71f799de1e8adf8e3c5a30e4f14a5be60a3283015186f17e7e779caf8')throw Error('Mac 底包校验失败，请检查 work/mac.zip')
 for(const dir of [base,app,'work/mac'])fs.rmSync(dir,{recursive:true,force:true})
 fs.mkdirSync('dist',{recursive:true})
 run('ditto',['-xk','work/mac.zip','work/mac'])
 fs.renameSync('work/mac/any-listen.app',app)
 fs.copyFileSync(ref+'/LICENSE',resources+'/LICENSE-AnyListen.txt')
 fs.writeFileSync(resources+'/ListenLand.txt','听屿音乐基于 Any Listen 0.11.0-beta.1 修改了界面、音源、存储及更新机制。仅限非商业用途。https://github.com/any-listen/any-listen')
 const icons='work/ListenLand.iconset'
 fs.mkdirSync(icons,{recursive:true})
 const svg=fs.readFileSync('desktop-plus/mark.svg')
 for(const size of [16,32,128,256,512])for(const scale of [1,2]){
  const png=new Resvg(svg,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:size*scale}}).render().asPng()
  fs.writeFileSync(icons+'/icon_'+size+'x'+size+(scale===2?'@2x':'')+'.png',png)
 }
 run('iconutil',['-c','icns',icons,'-o',resources+'/icon.icns'])
}
// The customization hooks target the exact minified web bundle used in Windows CI.
// Only copy the platform-neutral renderer. Keep all native code and preload from macOS.
function renderer(view){
 const file='work/renderer.7z'
 fetchFile('https://github.com/any-listen/any-listen-desktop/releases/download/v0.11.0-beta.1/any-listen-0.11.0-beta.1-win_x64-green.7z',file)
 const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
 if(hash!=='b993ffb255f3536bffa5a2c249c226e37a3f0833227c96c36c79e76d41fcea09')throw Error('界面底包校验失败，请检查 '+file)
 const tmp=fs.mkdtempSync('work/renderer-')
 try{
  run('tar',['-xf',file,'-C',tmp,'resources/app.asar'])
  asar.extractAll(tmp+'/resources/app.asar',tmp+'/web')
  fs.rmSync(view,{recursive:true})
  fs.cpSync(tmp+'/web/dist/view-main',view,{recursive:true})
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
function patch(view){
 const file=view+'land.js'
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replaceAll('Windows','macOS'))
}
function sign(){
 const hash=crypto.createHash('sha256').update(asar.getRawHeader(archive).headerString).digest('hex')
 const set=command=>run('/usr/libexec/PlistBuddy',['-c',command,plist])
 set('Set :ElectronAsarIntegrity:Resources/app.asar:hash '+hash)
 set('Set :CFBundleIdentifier com.listenland.plus')
 set('Set :CFBundleDisplayName 听屿音乐')
 set('Delete :CFBundleURLTypes')
 run('codesign',['--deep','--force','--sign','-',app],{stdio:'inherit'})
 run('codesign',['--verify','--deep','--strict',app])
}
module.exports={base,archive,prepare,renderer,patch,sign}
