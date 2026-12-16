const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {Readable}=require('node:stream')
const {create}=require('./downloads.cjs')
const song={id:'wy_1',name:'Signal',singer:'Example',meta:{source:'wy'}}
const wav=Buffer.alloc(24000)
wav.write('RIFF');wav.write('WAVE',8)
function fixture(t,custom={}){
 const data=fs.mkdtempSync(path.resolve('work/dl-'))
 t.after(()=>fs.rmSync(data,{recursive:true,force:true}))
 const dir=path.join(data,'music')
 fs.mkdirSync(dir)
 const opt={data,dir,resolve:async(s,q)=>({url:'audio',quality:q}),pic:async()=>({url:'img'}),lyric:async()=>({info:{lyric:'[00:00]Signal'}}),
 open:async(url)=>{
  const b=url==='img'?Buffer.from([255,216,255,217]):wav
  return Object.assign(Readable.from([b.subarray(0,4),b.subarray(4)]),{headers:{'content-length':b.length}})
 },...custom}
 return {manager:create(opt),dir,opt}
}
async function until(m,status){
 for(let i=0;i<150;i++){
  const row=m.snapshot().rows[0]
  if(row.status===status)return row
  await new Promise(r=>setTimeout(r,15))
 }
 assert.fail(JSON.stringify(m.snapshot()))
}
test('batch deduplication, attachments, existing files, restart and local playback',async t=>{
 const {manager:m,dir,opt}=fixture(t)
 const old=path.join(dir,'Signal - Example.wav')
 fs.writeFileSync(old,'original')
 assert.equal(m.action('add',{songs:[song,song,{...song,isLocal:true,id:'local'}],quality:'320k'}).added,1)
 const row=await until(m,'完成')
 assert.equal(fs.readFileSync(old,'utf8'),'original')
 assert.deepEqual(fs.readFileSync(row.file),wav)
 assert.equal(row.extra,'封面、歌词')
 assert.equal(create(opt).find(song).file,row.file)
 assert.ok(!fs.readdirSync(dir).some(x=>x.endsWith('.part')))
})
test('pause, resume, invalid content and retry',async t=>{
 let attempt=0
 const {manager:m,dir}=fixture(t,{resolve:async()=>++attempt===1?new Promise(()=>{}):{url:'audio'},open:async()=>Object.assign(Readable.from([attempt===2?Buffer.alloc(5000):wav]),{headers:{}})})
 const row=m.action('add',{songs:[song],quality:'flac'}).rows[0]
 m.action('pause',row.id)
 await until(m,'已暂停')
 m.action('retry',row.id)
 await until(m,'失败')
 assert.equal(fs.readdirSync(dir).length,0)
 m.action('retry',row.id)
 await until(m,'完成')
 assert.ok(m.find(song))
})
