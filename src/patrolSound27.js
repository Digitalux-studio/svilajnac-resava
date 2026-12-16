// The two cars have independent clocks and positions. One band-limited
// oscillator per vehicle, with a low-pass filter for range and the cabin.
const {min,max,abs,sin,cos,hypot,exp,PI}=Math
const clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)

function voice(c,master,second,now){
  const horn=c.createOscillator(),tone=c.createBiquadFilter()
  const pan=c.createStereoPanner?.(),gate=c.createGain()
  const harmonics=second?[0,.81,.37,.11,.135,.062,.033]:[0,.88,.21,.19,.073,.062,.025]
  horn.setPeriodicWave(c.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)))
  tone.type='lowpass'
  tone.Q.value=.62
  gate.gain.value=0
  horn.connect(tone)
  tone.connect(pan||gate)
  pan?.connect(gate)
  gate.connect(master)
  return {c,horn,tone,pan,gate,start:now,at:-1,radial:0,end:Infinity}
}

export function patrolSound27(){
  const voices=[null,null]
  function release(i){
    const v=voices[i]
    if(!v)return
    v.horn.onended=null
    v.horn.disconnect()
    v.tone.disconnect()
    v.pan?.disconnect()
    v.gate.disconnect()
    voices[i]=null
  }
  function stop(i,fade){
    const v=voices[i]
    if(!v)return
    const t=v.c.currentTime
    if(v.c.state!=='running'){
      if(v.end===Infinity&&v.c.state!=='closed')v.horn.stop()
      release(i)
      return
    }
    if(v.end<=t+fade)return
    v.end=t+fade
    const gain=v.gate.gain
    gain.cancelScheduledValues?.(t)
    gain.setTargetAtTime(0,t,fade/6)
    v.horn.stop(v.end)
  }
  function silence(){
    stop(0,.022)
    stop(1,.022)
  }
  function update(i,c,master,u,p,angle,inside,driving){
    let v=voices[i]
    if(!u?.body||!Number.isFinite(u.x+u.z)||u.alpha<=0)return stop(i,.19)
    const x=u.x-p.x,z=u.z-p.z,d=hypot(x,z)
    if(d>=(v?177:165))return stop(i,.14)
    const t=c.currentTime
    if(v&&v.c!==c){
      if(v.c.state!=='closed'&&v.end===Infinity)v.horn.stop()
      release(i)
      v=null
    }
    if(!v){
      v=voices[i]=voice(c,master,i,t)
      v.horn.onended=()=>release(i)
    }
    const dt=t-v.at
    // Keep control updates bounded on high-refresh-rate screens. A close
    // pass may switch sides or reverse its Doppler shift within a second.
    if(v.end!==Infinity||dt<.024&&v.inside===inside&&v.driving===driving)return
    const first=v.at<0
    if(first||dt>.27||dt<=0||abs(d-v.range)>max(2,dt*77))v.radial=0
    else{
      const closing=max(-33,min(33,(v.range-d)/dt))
      v.radial+=(closing-v.radial)*(1-exp(-dt/.105))
    }
    v.range=d;v.at=t;v.inside=inside;v.driving=driving
    const r=max(d,1),near=1/(1+(d/26)**1.44),far=smooth(clamp((165-d)/55))
    const side=(x*cos(angle)-z*sin(angle))/r,front=-(x*sin(angle)+z*cos(angle))/r
    const age=t-v.start+(i?1.314:0)
    const slow=smooth(.5-.5*cos(2*PI*age*(i?.53:.57)+.19*sin(age*1.13)))
    const pair=smooth(clamp(.5+1.61*sin(age*(i?7.3:8.7))))
    // Alternate a long rising call with a short, softer two-note answer.
    // The second car answers first, so the two don't run in unison.
    const reply=smooth(clamp((i?.68:.32)+(i?1:-1)*sin(.73*age+.36)))
    const hz=(i?570:535)+(i?355:374)*(slow*(1-reply)+(.08+.61*pair)*reply)
    const pitch=(hz+2.8*sin(27*age))*(1+v.radial/343)
    const cutoff=inside?488+near*244:(830+near*3220)*(driving?.73:1)*(.87+.13*front)
    const level=(i?.034:.043)*near*far*clamp(u.alpha??1)*(inside?.15:driving?.88:1)*
      (u.officer?.47:1)*(.89+.11*front)*(.9+.1*cos(4.41*age)-.12*reply)
    if(first){
      v.horn.frequency.value=pitch
      v.tone.frequency.value=cutoff
      v.horn.start(t)
    }else{
      v.horn.frequency.setTargetAtTime(pitch,t,.027)
      v.tone.frequency.setTargetAtTime(cutoff,t,.074)
    }
    if(v.pan)v.pan.pan.setTargetAtTime(side*(inside?.42:.88),t,.047)
    const gain=v.gate.gain
    // Lose the siren even if a hidden tab stops receiving game frames.
    gain.cancelScheduledValues?.(t)
    gain.setTargetAtTime(level,t,first?.078:.045)
    if(gain.cancelScheduledValues)gain.setTargetAtTime(0,t+.32,.051)
  }
  function tick(c,master,pursuit,p,listenerYaw,inside,driving){
    if(!c||c.state!=='running'||!p||!Number.isFinite(p.x+p.z))return silence()
    if(!pursuit){
      stop(0,.19)
      stop(1,.19)
      return
    }
    const angle=Number.isFinite(listenerYaw)?listenerYaw:Number.isFinite(p.angle)?p.angle:0
    update(0,c,master,pursuit,p,angle,inside,driving)
    update(1,c,master,pursuit?.backup,p,angle,inside,driving)
  }
  return {tick,silence}
}
