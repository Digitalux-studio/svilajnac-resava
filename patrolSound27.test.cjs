// Offline Web Audio graph and clock. No browser, audio device or timers.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const js=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {Sound} from './src/sound.js'
    export {patrolSound27} from './src/patrolSound27.js'
  `},bundle:true,write:false,platform:'node',format:'cjs',target:'node20'
}).outputFiles[0]
new Function('module','require','exports',js.text)(pkg,require,pkg.exports)
const {Sound,patrolSound27}=pkg.exports

function param(){
  function at(x,t,tau){
    assert(Number.isFinite(x+t))
    this.events.push({x,t,tau})
    return this
  }
  return {value:1,events:[],setValueAtTime:at,setTargetAtTime:at,
    linearRampToValueAtTime:at,exponentialRampToValueAtTime:at,
    cancelScheduledValues(t){this.events=this.events.filter(e=>e.t<t)},
    target(t){return this.events.findLast(e=>e.t<=t)?.x??this.value}}
}
function node(data={}){
  return {outputs:[],connect(q){this.outputs.push(q);return q},disconnect(){this.outputs=[]},...data}
}
class Clock{
  sampleRate=48000
  currentTime=0
  state='running'
  destination=node()
  oscillators=[]
  createOscillator(){
    const osc=node({frequency:param(),end:Infinity,stops:0,start(t){this.started=t??0},
      stop(t){this.stops++;this.end=t??0},setPeriodicWave(w){this.wave=w}})
    this.oscillators.push(osc)
    return osc
  }
  createPeriodicWave(real,imag){return {real,imag}}
  createGain(){return node({gain:param()})}
  createBiquadFilter(){return node({frequency:param(),Q:param()})}
  createStereoPanner(){const pan=param();pan.value=0;return node({pan})}
  createDynamicsCompressor(){return node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()})}
  createBuffer(n,len,rate){
    const a=Array.from({length:n},()=>new Float32Array(len))
    return {getChannelData:i=>a[i],sampleRate:rate}
  }
  createBufferSource(){return node({start(){},stop(){},playbackRate:param()})}
  advance(s){
    this.currentTime+=s
    for(const n of this.oscillators)if(n.end<=this.currentTime)n.onended?.()
  }
}
const unit=(x,z)=>({body:{},x,z,alpha:1})
const player=()=>({x:0,z:0,angle:0})
function graph(osc){
  const tone=osc.outputs[0],next=tone.outputs[0]
  const pan=next.pan?next:null,gate=pan?pan.outputs[0]:next
  return {osc,tone,pan,gate,level:t=>gate.gain.target(t),side:t=>pan.pan.target(t)}
}
function freed(v){
  assert.equal(v.osc.onended,null)
  for(const n of [v.osc,v.tone,v.pan,v.gate])if(n)assert.equal(n.outputs.length,0)
}

test('The title and existing start chime allocate no patrol oscillator, even when muted or outside range',()=>{
  const s=new Sound(),p=player(),pursuit=unit(7,0)
  s.tick(.03,{active:true,p,pursuit})
  assert(!s.ctx)
  const c=s.ctx=new Clock()
  s.setup()
  const before=c.oscillators.length
  s.tick(.04);s.tick(.04,{active:false,p,pursuit})
  assert.equal(c.oscillators.length,before)
  s.play('select')
  const start=c.oscillators.at(-1)
  assert.equal(start.type,'sine')
  assert.equal(start.frequency.target(0),767)
  assert.equal(start.outputs[0].outputs[0],s.master)
  s.tick(.02,{active:true,p})
  assert(s.stepIndex>0)
  s.score=()=>{}
  const initial=c.oscillators.length
  for(const u of [null,unit(185,2),{...pursuit,alpha:0},{...pursuit,body:null}]){
    s.tick(.04,{active:true,p,pursuit:u})
  }
  s.mute(true);s.tick(.04,{active:true,p,pursuit})
  assert.equal(c.oscillators.length,initial)
  s.mute(false);s.tick(.04,{active:true,p,pursuit})
  const v=graph(c.oscillators.at(-1))
  assert.equal(c.oscillators.length,initial+1)
  assert.equal(v.gate.outputs[0],s.master)
  assert.equal(s.master.gain.target(c.currentTime),.74)
})

test('Two independent sirens follow the cars, listening direction and cabin, even when an officer walks away',()=>{
  const c=new Clock(),master=c.createGain(),a=patrolSound27(),p=player()
  const u=unit(14,0);u.backup=unit(-29,0)
  const tick=(yaw,inside=false,car=false)=>{c.advance(.043);a.tick(c,master,u,p,yaw,inside,car)}
  tick()
  const [one,two]=c.oscillators.map(graph)
  const level=()=>one.level(c.currentTime),cutoff=()=>one.tone.frequency.target(c.currentTime)
  const near=level(),clear=cutoff()
  assert(near>two.level(c.currentTime)&&near<.043)
  assert(one.side(c.currentTime)>.8&&two.side(c.currentTime)<-.8)
  assert.notDeepEqual(one.osc.wave.imag,two.osc.wave.imag)
  for(const v of [one,two]){
    assert(v.osc.wave.imag.filter(x=>x!==0).length>=4)
    assert.equal(v.gate.outputs[0],master)
  }
  tick(Math.PI)
  assert(one.side(c.currentTime)<-.8&&two.side(c.currentTime)>.8)
  p.angle=Math.PI;tick()
  assert(one.side(c.currentTime)<-.8)
  p.angle=0;tick(0,false,true)
  assert(cutoff()<clear&&level()<near)
  tick(0,true)
  assert(level()>0&&level()<near*.21&&cutoff()<740)
  tick()
  assert(level()>near*.65)
  u.officer={x:-2,z:-1};tick()
  assert(level()<near*.61&&one.side(c.currentTime)>.8)
  p.x=-100;tick()
  assert(level()<near*.085)
  u.body=null;tick();c.advance(.21)
  freed(one)
  assert(two.level(c.currentTime)>0&&two.osc.stops===0)
  u.backup.body=null;tick();c.advance(.21);freed(two)
})

test('Doppler follows relative closing speed and rejects jumps. Control traffic stays bounded at high FPS',()=>{
  function approach(speed,listenerMoves=false){
    const c=new Clock(),master=c.createGain(),a=patrolSound27(),p=player(),u=unit(36,0)
    c.createStereoPanner=undefined
    for(let j=0;j<480;j++){
      a.tick(c,master,u,p)
      c.advance(1/480)
      if(listenerMoves)p.x+=speed/480
      else u.x-=speed/480
    }
    u.x=18;p.x=0;c.advance(.073);a.tick(c,master,u,p)
    const v=graph(c.oscillators[0]),freq=v.osc.frequency
    assert.equal(c.oscillators.length,1)
    assert(freq.events.length<45)
    assert(!v.pan)
    a.silence();c.advance(.03);freed(v)
    return [freq.target(.99),freq.target(1.08)]
  }
  const moving=approach(14),stationary=approach(0),away=approach(-14)
  assert(moving[0]>stationary[0]*1.035&&away[0]<stationary[0]*.965)
  assert(Math.abs(approach(14,true)[0]-moving[0])<.01)
  assert.equal(away[1],stationary[1])
})

test('Mute, menu, lost focus, suspended context and end of story terminate automation and release both graphs',()=>{
  const s=new Sound(),c=s.ctx=new Clock(),p=player(),u=unit(6,0)
  s.setup();s.score=()=>{};u.backup=unit(-11,0)
  const frame=(state={})=>{c.advance(.041);s.tick(.041,{active:true,p,pursuit:u,...state})}
  for(const action of ['muted','menu','hidden','suspended','end','closed']){
    frame()
    const voices=c.oscillators.slice(-2).map(graph)
    for(const v of voices)assert(v.level(c.currentTime)>0)
    if(action==='muted'){s.mute(true);s.mute(true);frame()}
    if(action==='menu'){s.tick(0);s.tick(0)}
    if(action==='hidden'){
      c.advance(.65)
      for(const v of voices)assert.equal(v.level(c.currentTime),0)
      s.tick(0)
    }
    if(action==='suspended'||action==='closed'){c.state=action;frame()}
    if(action==='end'){frame({pursuit:null});frame({pursuit:null})}
    if(c.state==='running'){
      for(const v of voices){
        assert.equal(v.osc.stops,1)
        assert(v.osc.end<=c.currentTime+(action==='end'?.2:.025))
        assert.equal(v.level(c.currentTime),0)
      }
    }
    c.advance(.23)
    voices.forEach(freed)
    c.state='running'
    s.mute(false)
  }
})

// Sample the actual automation and harmonic tables in memory. This
// checks level and motion before the browser filter and final compressor.
test('Offline dry signal changes pitch, crosses the stereo image and goes quiet without another frame',()=>{
  const c=new Clock(),master=c.createGain(),a=patrolSound27(),p=player(),u=unit(-13,-9)
  for(let i=0;i<540;i++){
    u.x=i<120?-13:i>420?13:(i-270)*13/150
    a.tick(c,master,u,p)
    c.advance(1/60)
  }
  assert.equal(c.oscillators.length,1)
  const v=graph(c.oscillators[0]),rate=24000
  function sample(q){
    let y=q.value,target=y,step=0,j=0
    return t=>{
      while(j<q.events.length&&q.events[j].t<=t){
        const e=q.events[j++]
        target=e.x;step=1-Math.exp(-1/(rate*e.tau))
      }
      y+=(target-y)*step
      return y
    }
  }
  const pitch=sample(v.osc.frequency),amp=sample(v.gate.gain),pan=sample(v.pan.pan)
  const table=v.osc.wave.imag
  const left=new Float64Array(10),right=new Float64Array(10)
  let angle=0,low=Infinity,high=0,peak=0,late=0
  for(let i=0;i<rate*10;i++){
    const t=i/rate,hz=pitch(t)
    low=Math.min(low,hz);high=Math.max(high,hz)
    angle+=2*Math.PI*hz/rate
    let x=0
    for(let n=1;n<table.length;n++)x+=table[n]*Math.sin(n*angle)
    x*=amp(t)
    const a=(pan(t)+1)*Math.PI/4
    left[Math.floor(t)]+=(x*Math.cos(a))**2
    right[Math.floor(t)]+=(x*Math.sin(a))**2
    peak=Math.max(peak,Math.abs(x))
    if(t>9.84)late=Math.max(late,Math.abs(x))
  }
  assert(high-low>310&&low>470&&high<1010)
  assert(left[1]>7*right[1]&&right[8]>7*left[8])
  assert(peak>.012&&peak<.054&&late<.00001)
  a.silence();c.advance(.03);freed(v)
})
