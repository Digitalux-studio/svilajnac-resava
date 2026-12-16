// Short, original interior Foley. Make the PCM in small idle slices and
// reuse one buffer per surface. Alternating weight and a slight change in
// pitch give each foot a different sound without running a live reverb.
const rate=22050
const sounds={
 oakStep28:[.36,131,304,.133,.52],
 stairStep28:[.4,106,233,.164,.81],
 stoneStep28:[.324,153,419,.108,.25],
 latch28:[.386,512,1239,.113,1],
 close28:[.414,106,205,.115,.79]
}
const {sin,PI,exp,min}=Math
function* synth(name,pcm){
 const [,lo,hi,gain,wood]=sounds[name],door=name==='latch28',shut=name==='close28'
 let seed=(lo*5779)|0,muffle=0,rub=0,slow=0
 const dry=new Float32Array(pcm.length)
 for(let i=0;i<pcm.length;i++){
   if(i&&!(i%768))yield
   const t=i/rate
   seed=(Math.imul(1664525,seed)+1013904223)|0
   const air=seed/2147483648
   muffle+=(air-muffle)*.52
   rub+=(muffle-rub)*.186
   slow+=(rub-slow)*.041
   const grit=muffle-rub,sole=rub-slow
   let s
   if(door){
     const a=t-.057,c=t-.119,d=t-.047
     // A lever, the tongue of the latch and a quiet, short hinge.
     s=(grit*2.64+.43*sin(6461*t))*exp(-128*t)
     if(a>0)s+=(sole*5+grit*.72+.51*sin(2*PI*hi*a))*exp(-97*a)
     if(c>0)s+=(rub*2.71+.28*sin(2*PI*lo*c))*exp(-61*c)
     if(d>0)s+=(sole+.182*sin((1603-281*d)*d+.5*sin(40*d)))*min(1,d*16)*exp(-9*d)
   }else{
     const u=t-.038,v=t-.069,a=2*PI*t
     const low=sin((lo-152*t)*a)*.59+sin(hi*a)*wood*.36
     s=(low+sole*(1.81+wood)+grit*(1.67-wood))*exp(-33*t)
     if(u>0)s+=(grit*.73+sole*1.32)*min(1,u*104)*exp(-19*u)
     if(v>0)s+=(shut?2.54:.65)*(grit+sole+sin(2*PI*hi*v)*.34)*exp(-68*v)
     if(!shut)s+=grit*.57*min(1,t*15)*exp(-13*t)
   }
   // Three early returns in a small room. Keep both ends click-free.
   dry[i]=s*gain*min(1,i/23)
   pcm[i]=(dry[i]+.178*(dry[i-384]||0)+.115*(dry[i-697]||0)+.078*(dry[i-1172]||0))*min(1,(pcm.length-1-i)/128)
 }
}
export function roomAudio28(){
 const pending=new Map(),data=new Map(),buffers=new Map()
 let context,left=-1
 for(const name of Object.keys(sounds)){
   const pcm=new Float32Array(Math.ceil(sounds[name][0]*rate))
   data.set(name,pcm);pending.set(name,synth(name,pcm))
 }
 function advance(name){if(pending.get(name).next().done)pending.delete(name)}
 function prepare(){
   if(pending.size)advance(pending.keys().next().value)
   return !pending.size
 }
 function play(name,c,out){
   if(!data.has(name))return false
   if(c!==context){buffers.clear();context=c}
   let b=buffers.get(name)
   if(!b){
     while(pending.has(name))advance(name)
     const pcm=data.get(name)
     b=c.createBuffer(1,pcm.length,rate);b.getChannelData(0).set(pcm)
     buffers.set(name,b)
   }
   const source=c.createBufferSource()
   source.buffer=b
   if(name.endsWith('Step28'))left=-left
   if(source.playbackRate)source.playbackRate.value=.961+.071*Math.random()+left*.02
   source.connect(out);source.start()
   return true
 }
 return {prepare,play}
}
