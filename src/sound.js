// Procedural city ambience, vehicle sound, effects and an original 7/8 score.
// No audio requests. The first menu gesture unlocks one context for the session.
import {roomAudio28} from './roomAudio28.js'
import {collapseAudio27} from './collapseAudio27.js'
import {patrolSound27} from './patrolSound27.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const pitch=n=>440*Math.pow(2,(n-69)/12)
const vary=()=>.93+.14*Math.random()

function gain(ctx,out,level=0) {
  const g=ctx.createGain()
  g.gain.value=level
  g.connect(out)
  return g
}
function filter(ctx,out,type,f,q=.72) {
  const b=ctx.createBiquadFilter()
  b.type=type
  b.frequency.value=f
  b.Q.value=q
  b.connect(out)
  return b
}
export class Sound {
  muted=false
  active=false
  stepIndex=0
  at=0
  birdAt=0
  emberAt=0
  gear=0
  rpm=900
  last=Object.create(null)
  targets=new WeakMap()
  rooms=roomAudio28()
  debris=collapseAudio27()
  patrol=patrolSound27()

  start(){
    try {
      if (!this.ctx) {
        const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
        if (!Audio) return
        this.ctx=new Audio({ latencyHint:'interactive' })
        this.setup()
      }
      if(this.ctx.state!=='running') this.ctx.resume().catch(()=>{})
    } catch {
      // The game is still playable with audio blocked by the host browser.
      this.ctx=null
    }
  }
  setup(){
    const c=this.ctx
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-14
    limiter.knee.value=9
    limiter.ratio.value=4
    limiter.attack.value=.003
    limiter.release.value=.17
    limiter.connect(c.destination)
    this.master=gain(c,limiter,this.muted?0:.74)
    this.music=gain(c,this.master,0)
    this.air=gain(c,this.master,0)
    this.motor=gain(c,this.master,0)
    this.road=gain(c,this.master,0)
    this.noise=c.createBuffer(2,c.sampleRate*3,c.sampleRate)
    for(let i=0;i<2;i++) {
      const a=this.noise.getChannelData(i)
      for(let j=0;j<a.length;j++) a[j]=2*Math.random()-1
    }
    // A quiet, band-limited breeze and a separate tyre layer.
    const bed=c.createBufferSource()
    this.bed=bed
    bed.buffer=this.noise
    bed.loop=true
    bed.connect(filter(c,filter(c,this.air,'lowpass',730),'highpass',115))
    this.tarmac=filter(c,this.road,'lowpass',750)
    bed.connect(filter(c,this.tarmac,'highpass',68))
    // The same stereo noise bed feeds a separate spatial water layer.
    this.splash=gain(c,this.master,0)
    this.fountainPan=c.createStereoPanner?.()
    if(this.fountainPan)this.fountainPan.connect(this.splash)
    bed.connect(filter(c,filter(c,this.fountainPan||this.splash,'lowpass',5710,.67),'highpass',670))
    // One stereo bed for intake hiss, tread and friction, all band-limited.
    this.tyres=gain(c,this.master)
    this.skid=filter(c,this.tyres,'bandpass',1480,5.3)
    bed.connect(this.skid)
    this.wheelTone=c.createOscillator()
    this.wheelTone.type='sine'
    this.wheelTone.connect(gain(c,this.tyres,.084))
    this.wheelTone.start()
    this.intake=gain(c,this.master)
    this.throat=filter(c,this.intake,'bandpass',496,1.8)
    bed.connect(this.throat)
    bed.start()
    this.exhaust=filter(c,this.motor,'lowpass',284,.9)
    this.rev=c.createOscillator()
    this.rev.setPeriodicWave(c.createPeriodicWave(
      new Float32Array(13),new Float32Array([0,.62,.82,.34,.25,.3,.12,.14,.06,.04,.058,.02,.02])))
    this.rev.frequency.value=30
    this.rev.connect(this.exhaust)
    this.rev.start()
    this.valves=c.createOscillator()
    this.valves.type='triangle'
    this.valves.frequency.value=61
    this.valves.connect(gain(c,this.exhaust,.24))
    this.valves.start()
    this.crank=c.createOscillator()
    this.crank.setPeriodicWave(c.createPeriodicWave(new Float32Array(10),
       new Float32Array([0,.16,.7,.36,.222,.14,.22,.19,.1,.08])))
    this.crank.connect(gain(c,this.exhaust,.54))
    this.crank.start()
    this.birdAt=c.currentTime+4
  }
  mute(on) {
    this.muted=!!on
    if(this.muted){
      this.debris.silence(this.ctx)
      this.patrol.silence()
    }
    if(this.ctx&&this.master) this.master.gain.setTargetAtTime(this.muted?0:.74,this.ctx.currentTime,.015)
  }
  // A short envelope for both filtered noise and pitched oscillators.
  fx(type,hz,end,duration,amp,delay=0,pan=0,bus=this.master,attack=.006) {
    const c=this.ctx, t=c.currentTime+delay
    let out=bus
    if(pan && c.createStereoPanner) {
      out=c.createStereoPanner()
      out.pan.value=pan
      out.connect(bus)
    }
    const e=gain(c,out)
    e.gain.setValueAtTime(0,t)
    e.gain.linearRampToValueAtTime(amp,t+Math.min(duration*.34,attack))
    e.gain.exponentialRampToValueAtTime(.00005,t+duration)
    e.gain.linearRampToValueAtTime(0,t+duration+.006)
    let node,p
    if(type==='noise') {
      node=c.createBufferSource()
      node.buffer=this.noise
      const band=filter(c,e,'bandpass',hz,.9)
      p=band.frequency
      node.connect(band)
    } else {
      node=c.createOscillator()
      node.type=type
      p=node.frequency
      node.connect(e)
    }
    p.setValueAtTime(hz,t)
    p.exponentialRampToValueAtTime(end,t+duration*.84)
    if (type==='noise') node.start(t,Math.random())
    else node.start(t)
    node.stop(t+duration+.01)
  }
  chime(notes,tempo=.105,amp=.103) {
    notes.forEach((n,i)=>{
      const f=pitch(n),d=i*tempo,pan=i%2?.18:-.15
      this.fx('sine',f,f,.56,amp,d,pan,this.master,.012)
      this.fx('triangle',f*2.002,f*2,.21,amp*.31,d,pan)
      this.fx('sine',f*.998,f,.49,amp*.16,d+.246,-pan)
    })
  }
  play(name){
    if(!this.ctx||this.muted||typeof name!=='string')return
    if(name==='collapse27'||name==='stone27'||name==='wreck27')return this.debris.play(name,this.ctx,this.master)
    const t=this.ctx.currentTime
    const key=name.endsWith('Step28')?'step':name
    const interval=key==='crash'?.29:key==='step'?.112:key==='hurt'?.17:.034
    if(t-(this.last[key]??-1)<interval)return
    this.last[key]=t
    if(this.rooms.play(name,this.ctx,this.master))return
    const k=vary(),f=this.fx.bind(this)
    switch(name){
      case 'pass':
        f('noise',720,260,.08,.14)
        f('sine',202*k,67,.145,.21)
        break
      case 'wings':
        for(let j=0;j<9;j++)f('noise',670+142*j,3840,.115,.071-j*.005,j*.092,Math.sin(j)*.55)
        break
      case 'pulse':
        f('noise',5600,520,.17,.22)
        f('sine',292*k,47,.24,.29)
        f('triangle',1380*k,153,.139,.144,.003)
        f('sine',1945,507,.152,.043,.061,.32)
        break
      case 'hit':
        f('noise',5750,1960,.075,.126)
        f('sine',1144*k,783,.126,.12)
        f('sine',2174*k,1670,.104,.045,.018)
        break
      case 'down':
        f('noise',2140,132,.56,.33)
        f('sine',158,32,.49,.27,.026)
        f('triangle',804,104,.34,.099)
        f('noise',4800,1240,.29,.09,.136,-.27)
        break
      case 'hurt':
        f('triangle',182,42,.263,.21)
        f('noise',936,215,.179,.25)
        f('sine',225,126,.26,.097,.08)
        break
      case 'charge':
        f('triangle',211,849,.51,.062,.005,.12,this.master,.148)
        f('noise',846,5280,.46,.054,.01,-.13,this.master,.121)
        break
      case 'enter':
      case 'exit':
        f('noise',2270,510,.08,.14,0,-.28)
        f('noise',671,120,.26,.27,.082,-.31)
        f('sine',134,54,.226,.198,.083,-.28)
        if(name==='enter') f('triangle',61,132,.365,.051,.16)
        break
      case 'crash':
        f('noise',3494,115,.37,.42)
        f('sine',112,36,.36,.31)
        f('noise',810,286,.36,.18,.084,.31)
        break
      case 'step':
        this.foot=this.foot===1?-1:1
        f('noise',712*k,147,.144,.123,0,this.foot*.16)
        f('sine',126*k,66,.119,.063)
        f('noise',2740*k,818,.117,.043,.037,this.foot*.16)
        break
      case 'bell': f('sine',1437,1432,.63,.056);f('sine',2160,2156,.55,.025,.009);f('sine',1906,1893,.71,.046,.106);break
        case 'bag': f('noise',4800,1810,.29,.062);f('noise',3500,820,.32,.048,.165);this.chime([74,79,81],.088,.063);break
        case 'select': f('sine',767,883,.091,.078); break
      case 'interact': this.chime([69,74],.086,.084); break
      case 'ready': this.chime([62,69,76],.103,.084); break
      case 'checkpoint': this.chime([69,74,81],.078); break
      case 'win':
        this.chime([62,65,69,74,76,81,86],.132,.122)
        f('sine',73.4,73.4,1.68,.144,.13,0,this.master,.11)
        break
      case 'fail':
        this.chime([69,65,64,58],.19,.109)
        f('triangle',73.4,55,1.13,.157,.155)
        break
    }
  }
  score(t,danger,driving){
    const i=this.stepIndex++%56,m=i%7,bar=Math.floor(i/7)
    const root=[38,38,34,34,41,41,36,33][bar]
    const freq=pitch(root),bus=this.music
    const note=(type,f,end,duration,volume,pan=0,delay=0,attack=.007)=>{
      this.fx(type,f,end,duration,volume,t+delay,pan,bus,attack)
    }
    if(m===0||((driving||danger>.18)&&m===4)) {
      note('triangle',freq,freq,.773,.127)
      note('sine',freq*2,freq*2,.492,.05)
      if(driving||danger>.12)note('sine',126,39,.227,.145)
    }
    if(m===0&&bar%2===0) {
      note('sine',freq*4,freq*4,1.92,.045,-.38,.003,.28)
      note('sine',freq*5.996,freq*5.996,1.93,.034,.41,.084,.27)
    }
    if(m===2||(m===5&&bar%2)) {
      const n=pitch([69,72,65,69,72,76,67,64][bar]+(m===5?-5:0))
      note('sine',n,n,.53,.056,-.22)
      note('sine',n*1.002,n,.61,.019,.38,.313)
    }
    if(driving||danger>.1) {
      if(m===2||m===6) note('noise',2152,1246,.176,.048,.11)
      if(m%2===0||danger>.56) note('noise',7230,4692,.086,.035,-.16,.147)
      if(m===3&&danger>.37) note('triangle',freq*1.5,freq*1.5,.236,.094)
    }
  }
  tick(dt,{active=false,driving=false,speed=0,car=null,wet=0,danger=0,p,inside=false,fire,pursuit,listenerYaw}={}) {
    const c=this.ctx
    if(!active&&this.active)this.debris.silence(c)
    if(!active||this.muted)this.patrol.silence()
    else this.patrol.tick(c,this.master,pursuit,p,listenerYaw,inside,driving)
    // The menu ticks at 6–15 fps. Prepare PCM before the first gesture
    // without opening a context, scheduling a timer or playing any sound.
    if(!this.muted&&(!c||c.state==='running'))this.debris.prepare(active?1:3)
    if(!c||c.state==='suspended'||c.state==='closed')return
    const now=c.currentTime,v=Math.hypot(speed,car?.side||0),risk=clamp(danger)
    const adjust=(param,x,tau=.105)=>{
      if(Math.abs((this.targets.get(param)??-100)-x)<.0001)return
      this.targets.set(param,x)
      param.setTargetAtTime(x,now,tau)
    }
    if(!active) {
      if(this.active) {
        if(this.fireBed)adjust(this.fireBed.gain,0,.04)
        for(const bus of [this.air,this.music,this.motor,this.road,this.splash,this.tyres,this.intake])adjust(bus.gain,0,.04)
      }
      this.active=false
      this.at=now
      return
    }
    if(!this.active) this.at=now+.021
    this.active=true
    const throttle=car?.throttle||0,spin=car?.slip||0,gear=car?.gear||0
    if(this.gear!==gear&&gear>1&&this.gear>0&&!this.muted){
      this.fx('noise',360,120,.095,.124)
      this.fx('sine',98,54,.11,.065,.018)
    }
    this.gear=gear
    this.rpm=car?.rpm||850
    const ratio=[1,.945,.911,1.07,.99,.86][car?.tune]||1
    const hz=this.rpm*ratio/30+.56*Math.sin(now*12.1)+.32*Math.sin(now*29.4)
    const strain=clamp((this.rpm-900)/5600),cut=car?.shift?.47:1
    adjust(this.rev.frequency,hz,.031)
    adjust(this.crank.frequency,hz*.497,.029)
    adjust(this.valves.frequency,hz*2.008,.027)
    adjust(this.exhaust.frequency,hz*(2.82+2.3*throttle)+125,.055)
    adjust(this.tarmac.frequency,345+v*(wet?74:47))
    adjust(this.intake.gain,(.03+.185*strain)*throttle*cut,.055)
    adjust(this.throat.frequency,hz*3.2+98,.042)
    const scrub=clamp(spin*1.29-.14)*clamp(v/7)
    const squeal=752+strain*122+54*Math.sin(now*15.1)+21*Math.sin(now*38.3)
    adjust(this.skid.frequency,squeal*1.3,.032)
    adjust(this.wheelTone.frequency,squeal,.041)
    adjust(this.tyres.gain,scrub*(wet?.39:.48)*(1-.81*(car?.loose||0)),.051)
    adjust(this.motor.gain, driving ? (.079+strain*.052+throttle*.087)*cut : 0,.045)
    adjust(this.road.gain, driving ? (.115+.027*wet+.11*(car?.loose||0))*clamp(v/25) : 0)
    if(p){
      let x=-55.43-p.x,z=109.34-p.z
      if(p.z>310){x=84.86-p.x;z=449.96-p.z}
      const distance=Math.hypot(x,z)
      const water=clamp(1-Math.max(0,distance-3.9)/26)
      adjust(this.splash.gain,inside?0:water*water*(.088+.009*Math.sin(now*1.78))*(driving?.41:1),.21)
      if(this.fountainPan&&water>0)adjust(this.fountainPan.pan,.74*(x*Math.cos(p.angle)-z*Math.sin(p.angle))/Math.max(5,distance),.09)
    }
    // One shared spatial bed follows the closest loud fire. A large
    // pile-up costs no more audio nodes than one isolated wreck.
    if(fire?.power&&p&&!inside&&!this.muted){
      if(!this.fireBed){
        this.fireBed=gain(c,this.master)
        this.firePan=c.createStereoPanner?.()
        if(this.firePan)this.firePan.connect(this.fireBed)
        this.bed.connect(filter(c,filter(c,this.firePan||this.fireBed,'lowpass',392,.83),'highpass',52))
      }
      const x=fire.x-p.x,z=fire.z-p.z,a=p.angle||0
      const pan=.86*(x*Math.cos(a)-z*Math.sin(a))/Math.max(1,Math.hypot(x,z))
      const level=clamp(fire.power)*(driving?.66:1)
      if(this.firePan)adjust(this.firePan.pan,pan,.093)
      adjust(this.fireBed.gain,level*(.21+.026*Math.sin(now*9.6)+.019*Math.sin(now*15.3)),.07)
      if(now>=this.emberAt){
        this.fx('noise',2146+Math.random()*1710,487,.038+.079*Math.random(),level*.058,0,pan)
        this.emberAt=now+.072+Math.random()*.33
      }
    }else if(this.fireBed)adjust(this.fireBed.gain,0,.12)
    adjust(this.air.gain, inside ? .012 : driving ? .019 : .061,.45)
    adjust(this.music.gain,inside?.21:.35+(driving ? .21 : 0)+risk*.34,.38)
    if(this.muted) { this.at=now; return }
    if(this.at<now-.12)this.at=now
    while(this.at<=now+.115) {
      this.score(Math.max(0,this.at-now),risk,driving)
      this.at+=60/(2*(101+7*risk+(driving?5:0)))
    }
    if(!driving && risk<.1 && now>=this.birdAt) {
      const pan=Math.random()*1.5-.75,f=1692*vary()
      this.fx('sine',f,f*1.52,.166,.012,0,pan,this.air,.044)
      this.fx('sine',f*1.29,f*.96,.237,.014,.185,pan,this.air,.041)
      this.birdAt=now+9+Math.random()*8
    }
  }
}
