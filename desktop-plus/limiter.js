// Stereo-linked sample peak limiter, with 5 ms lookahead and 110 ms release.
class ListenLandLimiter extends AudioWorkletProcessor {
 static get parameterDescriptors(){
  return [{name:'boost',defaultValue:1,minValue:1,maxValue:2,automationRate:'a-rate'}]
 }
 constructor(){
  super()
  this.delay=Math.ceil(sampleRate*.005)
  this.release=1-Math.exp(-1/(sampleRate*.11))
  this.left=new Float32Array(this.delay)
  this.right=new Float32Array(this.delay)
  this.limit=new Float64Array(this.delay).fill(1)
  this.sum=this.delay
  this.index=0
  this.gain=1
  this.hold=0
  this.target=1
 }
 process(inputs,outputs,params){
  const input=inputs[0],out=outputs[0],boost=params.boost
  if(!out.length)return true
  for(let i=0;i<out[0].length;i++){
   const b=boost.length===1?boost[0]:boost[i]
   const l=(input[0]?.[i]||0)*b,r=(input[1]?.[i]??input[0]?.[i]??0)*b
   const peak=Math.max(Math.abs(l),Math.abs(r))
   // Keep 1 dB of headroom during enhancement. Fade the margin in near unity.
   const ceiling=1-.11*Math.min(1,(b-1)*10)
   const safe=b>1&&peak>ceiling?ceiling/peak:1
   if(safe<=this.target){
    this.target=safe
    this.hold=this.delay
   }else if(this.hold>0)this.hold--
   else this.target=safe
   // A moving average of held gains reaches the required level before
   // the transient exits the delay line, without clipping the waveform.
   const j=this.index
   this.sum+=this.target-this.limit[j]
   this.limit[j]=this.target
   const next=Math.max(0,Math.min(1,this.sum/this.delay))
   this.gain=next<this.gain?next:this.gain+(next-this.gain)*this.release
   out[0][i]=this.left[j]*this.gain
   if(out[1])out[1][i]=this.right[j]*this.gain
   this.left[j]=l
   this.right[j]=r
   this.index=(j+1)%this.delay
  }
  return true
 }
}
registerProcessor('listenland-limiter',ListenLandLimiter)
