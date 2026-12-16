const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict')
const root=fs.mkdtempSync(p.resolve('work/storage-')),home=p.join(root,'profile')
const event={senderFrame:{url:'file:///view-main/index.html'}}
let invoke,answer=1,choice=root
const boot=()=>require('./storage')(home,{ipcMain:{handle:(_,fn)=>invoke=(...args)=>fn(event,...args)},dialog:{
 showMessageBox:async()=>({response:answer}),showOpenDialog:async()=>({filePaths:[choice]}),showErrorBox:(_,error)=>assert.fail(error)
}})
async function test(){
 fs.mkdirSync(home)
 const {dataPath:d,cacheDataPath:c}=boot()
 for(const name of ['cache/proxy/a','temp/b','anylisten.data.db','backup/db_backups/daily/anylisten.data.db.20261217-010930435.bak','backup/db_backups/daily/song.mp3']){
  const f=p.join(d,name)
  fs.mkdirSync(p.dirname(f),{recursive:true})
  fs.writeFileSync(f,'keep')
 }
 choice=d
 await assert.rejects(invoke('pick','cache'))
 choice=root
 await invoke('pick','data')
 await invoke('cancel','data')
 assert.equal(boot().dataPath,d)
 answer=0
 assert.deepEqual((await invoke('clean','backup')).clean,[])
 answer=1
 for(const key of ['cache','temp','backup'])await invoke('clean',key)
 for(const key of ['data','cache'])await invoke('pick',key)
 assert.ok(fs.existsSync(p.join(c,'proxy/a')))
 const next=boot()
 assert.equal(next.dataPath,p.join(root,'ListenLandData'))
 assert.equal(next.cacheDataPath,p.join(root,'ListenLandCache'))
 for(const base of [next.dataPath,d]){
  assert.equal(fs.readFileSync(p.join(base,'anylisten.data.db'),'utf8'),'keep')
  assert.deepEqual(fs.readdirSync(p.join(base,'backup/db_backups/daily')),['song.mp3'])
  assert.ok(!fs.existsSync(p.join(base,'temp/b')))
 }
 assert.ok(!fs.existsSync(p.join(c,'proxy/a')))
 assert.deepEqual(boot(),next)
 console.log('storage tests passed')
}
test().finally(()=>fs.rmSync(root,{recursive:true}))
