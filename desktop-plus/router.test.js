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
