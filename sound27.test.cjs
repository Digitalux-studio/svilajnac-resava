// Real Stereo PCM, a virtual Web Audio graph and clock. No audio hardware required.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const script=require('esbuild').buildSync({
 entryPoints:[require.resolve('./src/sound.js')],
 bundle:true,write:false,platform:'node',format:'cjs',target:'node20'
}).outputFiles[0]
new Function('module','require','exports',script.text)(pkg,require,pkg.exports)
const {Sound}=pkg.exports
const names=['collapse27','stone27','wreck27']

function param(value=1){
  function set(x,t){this.value=x;this.time=t;return this}
  return {value,setValueAtTime:set,setTargetAtTime:set,linearRampToValueAtTime:set,exponentialRampToValueAtTime:set}
}
function node(extra={}){
  return {outputs:new Set(),connect(to){this.outputs.add(to);return to},disconnect(){this.outputs.clear()},...extra}
}
class Context{
  state='running'
  sampleRate=48000
  currentTime=0
  destination={}
  voices=[]
  samples=[]
  createGain(){return node({gain:param()})}
  createBiquadFilter(){return node({frequency:param(),Q:param()})}
  createStereoPanner(){return node({pan:param()})}
  createDynamicsCompressor(){return node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()})}
  createPeriodicWave(){return {}}
  createOscillator(){return node({frequency:param(),start(){},stop(){},setPeriodicWave(){}})}
  createBuffer(count,length,sampleRate){
    const data=Array.from({length:count},()=>new Float32Array(length))
    const buffer={numberOfChannels:count,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]}
    if(sampleRate===24000)this.samples.push(buffer)
    return buffer
  }
  createBufferSource(){
    const context=this
    return node({
      playbackRate:param(),stops:0,
      start(){
        if(this.buffer.sampleRate!==24000)return
        assert.equal(this.outputs.size,1)
        this.gate=Array.from(this.outputs)[0]
        this.end=context.currentTime+this.buffer.duration/this.playbackRate.value
        context.voices.push(this)
      },
      stop(t){this.stops++;this.end=Math.min(t,this.end)}
    })
  }
  advance(dt){
    this.currentTime+=dt
    for(const v of this.voices)if(v.end<=this.currentTime)v.onended?.()
  }
}
function create(s=new Sound()){
  s.ctx=new Context()
  s.setup()
  return s
}
function prepare(s){
  for(let i=0;i<180;i++)s.tick(1/60,{active:false})
}
test('All three impact sounds can be prepared incrementally before opening Web Audio',()=>{
  const s=new Sound()
  assert.equal(s.debris.prepare(),false)
  let done=false
  for(let i=0;i<60&&!done;i++)done=s.debris.prepare(8)
  assert.equal(done,true)
  assert.equal(s.debris.prepare(0),true)
  assert.ok(!s.ctx)
})
function released(v){
  assert.equal(v.onended,null)
  assert.equal(v.outputs.size,0)
  assert.equal(v.gate.outputs.size,0)
}
function stats(buf){
  assert.equal(buf.numberOfChannels,2)
  const left=buf.getChannelData(0),right=buf.getChannelData(1)
  const a=1-Math.exp(-2*Math.PI*120/buf.sampleRate)
  let peak=0,power=0,bass=0,low=0,side=0,dc=0
  for(let i=0;i<buf.length;i++){
    const x=left[i],y=right[i]
    peak=Math.max(peak,Math.abs(x),Math.abs(y))
    power+=x*x
    dc+=x
    low+=(x-low)*a
    bass+=low*low
    side+=(x-y)**2
  }
  for(const arr of [left,right]){
    assert.equal(Math.abs(arr[0]),0)
    assert.equal(Math.abs(arr.at(-1)),0)
  }
  assert.ok(Number.isFinite(peak)&&peak>.1&&peak<=.25)
  assert.ok(Math.sqrt(power/buf.length)>.009)
  assert.ok(side/power>.005)
  assert.ok(Math.abs(dc/buf.length)<.001)
  return {peak,bass:bass/power}
}

test('Tri stereo efekta imaju različite registre i ograničen zajednički vrh',()=>{
  const s=new Sound()
  prepare(s)
  assert.equal(s.ctx,undefined)
  create(s)
  const c=s.ctx
  assert.equal(c.samples.length,0)
  assert.equal(c.voices.length,0)
  names.forEach(k=>s.play(k))
  assert.equal(c.samples.length,3)
  const [building,chips,panel]=c.voices.map(v=>stats(v.buffer))
  assert.ok(building.bass>.25&&chips.bass<.03&&panel.bass>.04&&panel.bass<.18)
  assert.ok(building.peak+chips.peak+panel.peak<.631)
  assert.ok(c.samples.reduce((n,b)=>n+b.length*b.numberOfChannels*4,0)<600000)
  const cold=create()
  names.forEach(k=>cold.play(k))
  c.voices.forEach(({buffer},i)=>{
    for(const channel of [0,1])assert.deepEqual(cold.ctx.voices[i].buffer.getChannelData(channel),buffer.getChannelData(channel))
  })
})
test('Ulazak pre kraja pripreme daje isti zvuk i nema zakasnelih događaja',()=>{
  const s=new Sound()
  s.tick(1/15)
  create(s)
  const c=s.ctx
  s.play('wreck27')
  s.play('collapse27')
  assert.equal(c.voices.length,2)
  s.tick(.016,{active:true})
  s.play('stone27')
  c.advance(.68)
  assert.equal(typeof c.voices[0].onended,'function')
  assert.equal(typeof c.voices[1].onended,'function')
  released(c.voices[2])
  s.play('stone27')
  assert.equal(c.voices[3].buffer,c.voices[2].buffer)
  c.state='suspended'
  s.tick(.016,{active:false})
  c.state='running'
  c.advance(.04)
  c.voices.forEach(released)
  prepare(s)
  assert.equal(c.voices.length,4)
  assert.equal(c.samples.length,3)
  const fullyReady=create()
  prepare(fullyReady)
  for(const key of ['wreck27','collapse27','stone27'])fullyReady.play(key)
  fullyReady.ctx.voices.forEach((v,i)=>{
    for(const channel of [0,1])assert.deepEqual(v.buffer.getChannelData(channel),c.voices[i].buffer.getChannelData(channel))
  })
})
test('Niz ponovljenih događaja zadržava tri glasa, isti glavni izlaz i tri sačuvana snimka',()=>{
  const s=create(),c=s.ctx
  prepare(s)
  s.master.gain.value=.29
  const [limiter]=s.master.outputs
  assert.ok(limiter.outputs.has(c.destination))
  for(let i=0;i<100;i++){
    for(let j=0;j<10;j++)names.forEach(k=>s.play(k))
    assert.equal(c.voices.length,(i+1)*3)
    const current=c.voices.slice(-3)
    current.forEach((v,k)=>{
      assert.equal(v.gate.outputs.size,1)
      assert.ok(v.gate.outputs.has(s.master))
      assert.equal(v.buffer,c.voices[k].buffer)
      assert.equal(v.stops,0)
    })
    c.advance(2)
    current.forEach(released)
  }
  assert.notEqual(c.voices[0].playbackRate.value,c.voices[3].playbackRate.value)
  assert.equal(c.samples.length,3)
  assert.equal(s.master.gain.value,.29)
})
test('Bez reda čekanja pre pokretanja ili uz isključen zvuk, sa gašenjem pri pauzi',()=>{
  const blank=new Sound()
  names.forEach(k=>blank.play(k))
  blank.mute(true)
  const s=create(),c=s.ctx
  s.mute(true)
  prepare(s)
  names.forEach(k=>s.play(k))
  assert.equal(s.master.gain.value,0)
  assert.equal(c.samples.length,0)
  s.mute(false)
  assert.equal(s.master.gain.value,.74)
  for(const state of ['suspended','closed']){
    c.state=state
    names.forEach(k=>s.play(k))
  }
  assert.equal(c.voices.length,0)
  c.state='running'
  s.tick(.016,{active:true})
  assert.equal(c.voices.length,0)
  for(const reason of ['mute','pause']){
    names.forEach(k=>s.play(k))
    const current=c.voices.slice(-3)
    assert.equal(current.length,3)
    if(reason==='mute'){s.mute(true);s.mute(true)}
    else {s.tick(.016);s.tick(.016)}
    for(const v of current){
      assert.equal(v.stops,1)
      assert.equal(v.gate.gain.value,0)
      assert.ok(v.gate.gain.time>c.currentTime&&v.gate.gain.time<v.end)
      assert.ok(v.end<c.currentTime+.025)
    }
    c.advance(.03)
    current.forEach(released)
    s.mute(false)
  }
  assert.equal(c.voices.length,6)
})
test('A single fire bed pans with the listener, quietens in a car and stops at the menu',()=>{
  const s=create(),c=s.ctx
  const fire={x:4,z:0,power:.85},p={x:0,z:0,angle:0}
  s.score=()=>{}
  const frame=(options={})=>{s.tick(.026,{active:true,p,fire,...options});c.advance(.026)}
  frame()
  const bed=s.fireBed,pan=s.firePan,amplitude=bed.gain.value
  assert.ok(amplitude>.1&&pan.pan.value>.8)
  p.angle=Math.PI
  frame({driving:true})
  assert.ok(pan.pan.value<-.8&&bed.gain.value<amplitude)
  for(let i=0;i<60;i++){fire.x=-i;frame()}
  assert.equal(s.fireBed,bed)
  assert.equal(s.firePan,pan)
  frame({inside:true})
  assert.equal(bed.gain.value,0)
  frame();assert.ok(bed.gain.value>0)
  frame({active:false});assert.equal(bed.gain.value,0)
  frame({fire:null});assert.equal(bed.gain.value,0)
})
