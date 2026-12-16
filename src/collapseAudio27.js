// Short, original stereo Foley for falling masonry, splinters and crumpled
// panels. Render each cue only once. At 24 kHz all three use < 0.6 MiB.
const rate=24000,tau=2*Math.PI/rate
const cues={
  collapse27:[1.58,.25,2147],
  stone27:[.63,.17,3511],
  wreck27:[.84,.21,9631]
}
// Band-limited impacts use two one-pole filters on the same exciter.
// Inharmonic resonances can bend down as the metal panel loses tension.
function mixLayer(left,right,state,[t,duration,level,pan,rise,low,high,tone]){
  const begin=Math.round(t*rate),end=Math.min(left.length,begin+Math.round(duration*rate))
  const attack=1/(rate*rise),release=Math.exp(-6/(end-begin))
  const l=level*Math.sqrt(1-pan),r=level*Math.sqrt(1+pan)
  const a=1-Math.exp(-tau*low),b=1-Math.exp(-tau*high)
  let slow=0,fast=0,phase=0,hz=low,decay=1
  for(let i=begin;i<end;i++){
    let value
    if(tone){
      phase+=tau*hz
      hz+=(high-hz)*.0016
      value=Math.sin(phase)
    }else{
      state=(Math.imul(state,1664525)+1013904223)|0
      const v=(state>>>0)/2147483648-1
      slow+=(v-slow)*a
      fast+=(v-fast)*b
      value=fast-slow
    }
    const sample=value*decay*Math.min(1,(i-begin)*attack,(end-i-1)/96)
    left[i]+=sample*l
    right[i]+=sample*r
    decay*=release
  }
  return state
}
function normalize(left,right,peak){
  let max=0
  const frames=left.length
  for(let i=0;i<frames;i++)max=Math.max(max,Math.abs(left[i]),Math.abs(right[i]))
  const gain=peak/(max||1)
  for(let i=0;i<frames;i++){left[i]*=gain;right[i]*=gain}
}

function* render(name){
  const [length,peak,seed]=cues[name]
  const frames=Math.round(rate*length)
  const left=new Float32Array(frames),right=new Float32Array(frames)
  let state=seed
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const layers=[]
  const layer=(...args)=>layers.push(args)
  function ring(t,duration,level,pan,hz,end=hz,rise=.0018){
    layer(t,duration,level,pan,rise,hz,end,true)
  }
  function fragments(start,span,count,amount){
    for(let i=0;i<count;i++){
      const t=start+span*(i+rand()*.76)/count,pan=rand()*1.36-.68
      const level=amount*(1-.74*i/count)*(.5+.5*rand())
      layer(t,.048+.075*rand(),level,pan,.001,460+660*rand(),3300+3900*rand())
      ring(t+.002,.058+.114*rand(),level*.26,pan,730+1650*rand())
      if(i%3===0)ring(t+.004,.158,level*.115,pan,3500+2730*rand())
    }
  }
  if(name==='collapse27'){
    // First fracture, the heavier fall, then a trailing shower of grit.
    layer(0,.41,.37,0,.003,188,2250)
    ring(.004,.84,.36,0,128,51,.007)
    ring(.006,.33,.12,-.14,283,103)
    layer(.019,1.52,1.79,.08,.041,34,375)
    layer(.136,1.39,1.25,-.2,.023,58,524)
    ring(.235,.91,.28,.08,161,47,.006)
    layer(.234,.42,.49,.13,.005,140,1100)
    for(const t of [.19,.36,.58,.86,1.06,1.28]){
      const pan=rand()-.5,level=.41*(1.4-t)
      layer(t,.32,level,pan,.003,125,1330)
      ring(t,.24,.24*level,pan,211+rand()*126,73)
    }
    fragments(.084,1.19,23,.29)
  }else if(name==='stone27'){
    layer(0,.28,.76,-.04,.0016,420,3900)
    ring(0,.17,.25,.05,431,171)
    layer(.046,.47,.42,.17,.008,1130,6480)
    fragments(.009,.43,17,.64)
  }else{
    // Low pressure wave under the initial buckle, with quieter rebounds.
    ring(.004,.68,.153,-.03,148,39,.009)
    layer(.028,.76,.37,.08,.02,39,311)
    for(const [t,level,pan,pitch] of [[0,1,-.14,1],[.184,.63,.31,.871],[.389,.27,-.29,1.132]]){
      layer(t,.156,.54*level,pan,.0014,185,5040)
      layer(t+.018,.185,.3*level,pan,.004,620,4130)
      ring(t,.16,.16*level,pan,151*pitch,98*pitch)
      ring(t,.226,.122*level,pan,217*pitch,133*pitch)
      ring(t+.002,.29,.117*level,pan,497*pitch,381*pitch)
      ring(t+.003,.52,.112*level,-pan,939*pitch,893*pitch)
      ring(t+.005,.49,.072*level,-pan,953*pitch,918*pitch)
      ring(t+.007,.39,.092*level,-pan,2576*pitch,2431*pitch)
      ring(t+.008,.54,.064*level,-pan,1397*pitch,1391*pitch)
    }
    ring(.012,.62,.071,.03,649,611)
    ring(.017,.69,.051,.1,2051,2024)
    layer(.04,.31,.23,.22,.017,787,6380)
    layer(.086,.23,.24,-.09,.012,540,2890)
    for(let i=0;i<9;i++){
      const t=.033+i*.012+rand()*.013
      layer(t,.077,rand()*.31+.08,rand()-.5,.002,230,5560)
    }
    fragments(.37,.29,6,.16)
  }
  yield
  let work=0
  for(const piece of layers){
    state=mixLayer(left,right,state|0,piece)
    work+=piece[1]*rate
    if(work>=9400){yield;work=0}
  }
  // One common scale preserves the stereo image. Even a simultaneous
  // collapse, stone and wreck sum to <= .63 before the normal game mixer.
  yield
  normalize(left,right,peak)
  return [left,right]
}

export function collapseAudio27(){
  const buffers=new Map(),live=new Map(),rates=[1,.957,1.031,.988]
  // A small fixed amount of work per audio tick, including menu time.
  // No jobs, worker threads or timers outlive the owning Sound instance.
  const samples=new Map(),pending=new Map(Object.keys(cues).map(k=>[k,render(k)]))
  let index=0
  function advance(name){
    const next=pending.get(name).next()
    if(next.done){
      samples.set(name,next.value)
      pending.delete(name)
    }
  }
  function prepare(steps=1){
    for(let i=0;i<steps&&pending.size;i++)advance(pending.keys().next().value)
    return pending.size===0
  }
  function play(name,ctx,master){
    if(live.has(name)||ctx.state!=='running')return
    if(!buffers.has(name)){
      while(pending.has(name))advance(name)
      const [left,right]=samples.get(name),buffer=ctx.createBuffer(2,left.length,rate)
      buffer.getChannelData(0).set(left)
      buffer.getChannelData(1).set(right)
      buffers.set(name,buffer)
      samples.delete(name)
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=buffers.get(name)
    source.playbackRate.value=rates[index++%rates.length]
    source.connect(gain)
    gain.connect(master)
    live.set(name,{source,gain})
    source.onended=()=>{
      source.onended=null
      source.disconnect()
      gain.disconnect()
      live.delete(name)
    }
    source.start()
  }
  function silence(ctx){
    if(!ctx||!live.size)return
    const now=ctx.currentTime
    for(const voice of live.values()){
      if(voice.stopping)continue
      voice.stopping=true
      voice.gain.gain.setValueAtTime(1,now)
      voice.gain.gain.linearRampToValueAtTime(0,now+.018)
      voice.source.stop(now+.02)
    }
  }
  return {play,silence,prepare}
}
