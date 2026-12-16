// Embedded in the same module as the player. Use the player's actual output
// context so device selection, EQ, mute and the analyser continue to work.
module.exports=function installBoost(swap,view){
 require('fs').copyFileSync(__dirname+'/limiter.js',view+'land-limiter.js')
 const insert=function landBoost(){
  let state
  function connect(input,output){
   input.disconnect()
   if(state?.node&&state.ctx===input.context){
    state.node.disconnect()
    input.connect(state.node)
    state.node.connect(output)
   }else input.connect(output)
  }
  function apply(s){
   const gain=s.node.parameters.get('boost')
   const now=s.ctx.currentTime
   gain.cancelAndHoldAtTime(now)
   gain.linearRampToValueAtTime(Math.max(1,s.value),now+.025)
  }
  function fail(s,err){
   if(state!==s||o_!==s.ctx)return
   console.warn('音量保护未能启动',err)
   s.node?.disconnect()
   s.node=null
   if(s.source)connect(__||s.source,x_||s.ctx.destination)
   // A media element can be attached to a source node only once.
   s.failed=true
   if(wC>1)AC(1)
   window.dispatchEvent(new Event('landBoostFailed'))
  }
  function set(value){
   if(!Q)return
   Q.volume=Math.min(1,value)
   if(state?.ctx!==o_)state=null
   if(state){
    if(state.failed&&value>1){
     queueMicrotask(()=>{if(wC>1)AC(1)})
     return
    }
    state.value=value
    if(state.node)apply(state)
    return
   }
   if(value<=1)return
   const s=state={ctx:o_,value,node:null,source:null}
   Promise.resolve().then(()=>s.ctx.audioWorklet.addModule(new URL('./land-limiter.js',document.baseURI))).then(()=>{
    if(state!==s||o_!==s.ctx||!Q)return
    s.node=new AudioWorkletNode(s.ctx,'listenland-limiter',{outputChannelCount:[2]})
    s.node.onprocessorerror=e=>fail(s,e)
    s.source=__?s_:s.ctx.createMediaElementSource(Q)
    connect(__||s.source,x_||s.ctx.destination)
    apply(s)
    if(!Q.paused&&s.ctx.state==='suspended')s.ctx.resume().catch(e=>fail(s,e))
   }).catch(err=>fail(s,err))
  }
  function source(){
   if(state?.ctx===o_&&state.source){
    state.source.disconnect()
    return state.source
   }
   return o_.createMediaElementSource(Q)
  }
  return {set,connect,source,ready:()=>!!state?.node}
 }
 const fn=insert.toString()
 swap('m1=e=>{Q&&(Q.volume=e)}','landAmp=('+fn+')(),m1=e=>landAmp.set(e)')
 swap('s_=o_.createMediaElementSource(Q)','s_=landAmp.source()')
 swap('M_()||__.connect(o_.destination)','M_()||landAmp.connect(__,o_.destination)')
 swap('__.disconnect(),__.connect(x_)','landAmp.connect(__,x_)')
 swap('wC=e<0?0:e>1?1:e','wC=Number.isFinite(e)?Math.min(2,Math.max(0,e)):0')
 swap('{"player.volume":wC}','{"player.volume":Math.min(1,wC)}')
 swap('step:.01,deltaStep:.02,get value(){return i()},min:0,max:1,onchange:l','step:.01,deltaStep:.02,get value(){return i()},min:0,max:2,onchange:l')
 swap('q8=R(`<div class="setting svelte-1favswi">','q8=R(`<div class="setting land-volume svelte-1favswi">')
 swap('w(t),F(e=>B(s,`${e??``}%`),[()=>Math.trunc(i()*100)])','w(t),window.dispatchEvent(new CustomEvent("landVolumeOpen",{detail:t})),F(e=>{B(s,e+"%");t.classList.toggle("boosting",e>100)},[()=>Math.round(i()*100)])')
 swap('Math.trunc(i()*100)}%`),c=e=>{K8.exec(`player.setVolume`','Math.round(i()*100)}%`),c=e=>{K8.exec(`player.setVolume`')
}
