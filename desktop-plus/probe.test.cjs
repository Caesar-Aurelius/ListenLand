const assert=require('node:assert/strict')
const vm=require('node:vm')
const test=require('node:test')
const instrument=require('./probe.cjs')
test('LX checks only the requested script and verifies the returned URL',async()=>{
 const code=instrument('({async musicUrl(params) {throw Error("fallback")}})','lx-api-source-loader')
 let verified=0
 const context={scripts:[{id:'first',sources:{wy:['128k']},getMusicUrl:async()=>{throw Error('offline')}},{id:'second',sources:{wy:['128k']},getMusicUrl:async()=>'https://audio.example/song'}],verifyUrl:async url=>{assert.equal(url,'https://audio.example/song');verified++}}
 const loader=vm.runInNewContext(code,context)
 const check=id=>loader.musicUrl({landProbe:{id,samples:[{meta:{source:'wy'}}]}})
 assert.equal((await check('first')).ok,undefined)
 assert.equal(verified,0)
 assert.equal((await check('second')).ok,true)
 assert.equal(verified,1)
})
test('MusicFree subscription skips disabled and unrelated children',async()=>{
 const code=instrument('var musicUrl = async (params) => {throw Error("fallback")};musicUrl','musicfree-source-loader')
 const checked=[]
 const probe=vm.runInNewContext(code,{getAllSources:async()=>[{id:'a',subscriptionId:'1'},{id:'b',subscriptionId:'2'},{id:'c',subscriptionId:'1'},{id:'d'}],getEnabledSubscribedIds:async()=>['b','c'],readProbe:async()=>'song',probeSource:async s=>{checked.push(s.id);return {mediaOk:true}}})
 assert.equal((await probe({landProbe:{group:'sub',id:'1'}})).ok,true)
 assert.equal((await probe({landProbe:{group:'mf',id:'d'}})).ok,true)
 assert.deepEqual(checked,['c','d'])
})
