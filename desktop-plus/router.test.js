const test=require('node:test')
const assert=require('node:assert/strict')
const {create,audio}=require('./router')
const musicInfo={name:'Signal',singer:'Example',id:'001'}
const info={musicInfo}
const rows={wy:{id:'wy',name:'wy',ms:1},au:{id:'au',name:'au',ms:2},apple:{id:'apple',name:'preview'}}
function setup(options={}){
 const events=[]
 const manager={active:k=>rows[k],request:async q=>events.push(q.get('action'))}
 const router=create({manager,lookup:async id=>[{...musicInfo,url:id}],netease:async()=>'wy',check:async()=>{},...options})
 return {router,events}
}
test('a local file wins without network lookup',async()=>{
 const {router}=setup({local:()=>({url:'file'})})
 assert.equal((await router.resolve(info,assert.fail)).url,'file')
})
test('a broken extension URL and a failed first provider fall through to the second',async()=>{
 const {router,events}=setup({check:async url=>{if(url!=='au') throw Error('521')}})
 assert.equal((await router.resolve(info,async()=>({url:'https://bad.invalid'}))).url,'au')
 assert.deepEqual(events,['fail','verified'])
})
test('decoder retry skips the previous address',async()=>{
 const {router}=setup()
 const native=async()=>({url:'wy'})
 await router.resolve(info,native)
 assert.equal((await router.resolve({...info,isRefresh:true},native)).url,'au')
})
test('no wrong singer, preview or radio substitution',async()=>{
 const {router}=setup({lookup:async id=>[{...musicInfo,singer:['au','wy'].includes(id)?'Other':'Example',url:id}]})
 await assert.rejects(router.resolve(info,async()=>{throw Error()}),/未找到/)
})
test('reject HTML even with a successful HTTP response',async()=>{
 await assert.rejects(audio('data:text/html,%3Chtml%3E'))
})
test('a slow native result cannot overwrite a successful fallback',async()=>{
 let finish
 const {router}=setup({headStart:5,lookup:async id=>id==='wy'?[]:[{...musicInfo,url:'au'}]})
 const result=await router.resolve(info,()=>new Promise(resolve=>{finish=resolve}))
 assert.equal(result.url,'au')
 finish({url:'https://late.example'})
 await new Promise(r=>setImmediate(r))
 assert.equal(router.latest(),'Signal · au')
})
test('a stalled first alternate does not block a working second source',async()=>{
 const {router}=setup({lookup:async id=>id==='wy'?new Promise(()=>{}):[{...musicInfo,url:'second'}]})
 assert.equal((await router.resolve(info,async()=>{throw Error('GD 521')})).url,'second')
})
test('GD playback notices stay isolated from concurrent searches and modal prompts',async()=>{
 const gate=require('./playback-notices.cjs')
 const gd={extensionId:'gdstudio'},message={detail:'GD音乐台接口连接失败 [netease]，请检查网络后重试',type:'error'}
 await Promise.all(['musicUrl','musicPic','musicSearch'].map(action=>gate.run(action,gd,async()=>{
  await new Promise(r=>setImmediate(r))
  assert.equal(gate.quiet(gd.extensionId,message),action!=='musicSearch')
  assert.equal(gate.quiet(gd.extensionId,{...message,detail:'GD音乐台接口异常 [joox]：HTTP 521'}),action!=='musicSearch')
  assert.equal(gate.quiet(gd.extensionId,{...message,modal:true}),false)
  assert.equal(gate.quiet(gd.extensionId,{...message,detail:'请配置签名服务器'}),false)
  assert.equal(gate.quiet('other',message),false)
 })))
})
