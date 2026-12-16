const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
function render(amp,input){
 let Limiter
 vm.runInNewContext(fs.readFileSync(__dirname+'/limiter.js','utf8'),{AudioWorkletProcessor:class{},registerProcessor:(_,c)=>Limiter=c,sampleRate:48000})
 const fx=new Limiter(),result=[]
 for(let i=0;i<input.length+fx.delay;i+=128){
  const left=Float32Array.from({length:128},(_,k)=>input[i+k]||0)
  const out=[new Float32Array(128),new Float32Array(128)]
  fx.process([[left,left.map(n=>n*.5)]],[out],{boost:[amp]})
  for(let j=0;j<128;j++){
   assert.equal(out[1][j],out[0][j]*.5)
   result.push(out[0][j])
  }
 }
 return result.slice(fx.delay,fx.delay+input.length)
}
test('unity and quiet 200% stay linear',()=>{
 const x=Float32Array.from({length:24000},(_,i)=>.3*Math.sin(i*.13))
 for(const amp of [1,2])assert.deepEqual(render(amp,x),Array.from(x,n=>n*amp))
})
test('linked limiter catches transients and recovers',()=>{
 const x=Array(96000).fill(.125)
 for(let i=0;i<42000;i++)x[i]=i%277===0?1.75:Math.sin(i*.13)
 const y=render(2,x)
 const peak=y.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
 assert.ok(peak<=.89001&&peak>.85)
 assert.ok(Math.abs(y.at(-1)-.25)<.001)
})
test('boost is remembered for its own output only',()=>{
 const map=new Map()
 global.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
 const {outputVolumes}=require('./volume.cjs')
 let levels=outputVolumes()
 assert.equal(levels.select('default',.63),.63)
 levels.select('mix',.63)
 levels.remember(2)
 assert.equal(levels.select('phones',2),.63)
 levels=outputVolumes()
 assert.equal(levels.select('mix',1),2)
 assert.equal(levels.select('default',2),.63)
})
