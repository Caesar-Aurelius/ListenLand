const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const dir='dist/ListenLand'
fs.cpSync(path.dirname(require('electron')),dir,{recursive:true})
fs.rmSync(dir+'/resources/default_app.asar',{force:true})
fs.renameSync(dir+'/electron.exe',dir+'/听屿.exe')
for(const name of ['desktop.js','custom.js','server.js','sources.js','providers.js','index.html','icon.png','LICENSE','package.json']){
 fs.cpSync('src/'+name,dir+'/resources/app/'+name)
}
execFileSync('node_modules/rcedit/bin/rcedit-x64.exe',[dir+'/听屿.exe','--set-icon','icon.ico'])
if(fs.existsSync('src/meta.json')){
 fs.cpSync('src/meta.json',dir+'/resources/app/meta.json')
 fs.cpSync('src/art',dir+'/resources/app/art',{recursive:true})
}
