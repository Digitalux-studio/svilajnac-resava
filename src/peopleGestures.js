// Direction +Z. Hand targets are measured in metres from the moving shoulder
// line, before the character's world transform. A shared scratch pose is
// consumed immediately, once per character, including the two hand sockets.
import * as T from 'three'
const {sin,cos,PI,max,min,sqrt}=Math,tau=2*PI
const ramp=T.MathUtils.smoothstep
const band=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const arm=()=>({on:false,goal:new T.Vector3(),palm:new T.Vector3()})
const right=arm(),left=arm()
const gesture={left,right}
function reach(hand,x,y,z,dx,dy,dz,twist=0,pole=.63){
  hand.on=true
  hand.goal.set(x,y,z)
  hand.palm.set(dx,dy,dz).normalize()
  hand.twist=twist;hand.pole=pole
}

// The phase belongs to the story clock. This avoids restarting a gesture
// when an actor comes back into the camera frustum or switches mesh detail.
export function performancePose(actor,time,scale,grip){
  const g=gesture,k=actor.id||0
  left.on=right.on=false
  left.grip=right.grip=grip
  g.down=g.back=g.cross=g.turn=g.bend=g.bank=g.gaze=g.nod=g.roll=g.speech=g.smile=g.brow=g.stance=0
  g.focus=1
  if(!actor.action){
    // Quiet, asynchronous reactions at the café tables.
    if(actor.seated){
      const listen=max(0,cos(time*1.39+k))
      g.smile=.12+.23*listen;g.brow=.27*listen;g.roll=.061*sin(time*.731+k)
    }
    return g
  }
  const t=actor.beat??(time*.183+k*.391)%1
  const a=t*tau,w=sin(a),c=cos(a),f=sin(2*a+.3)
  const child=!!actor.child,move=actor.motion||0
  switch(actor.action){
    case 'serve':{
      // Look up from work, acknowledge the arrival, then extend an open
      // palm over the counter only on a service request. The other hand
      // gathers back towards the chest. Separate left/right performances.
      const hello=actor.hello,reply=actor.reply,attention=actor.interest
      const present=band(reply,.13,.63,1.16,1.79)
      const up=band(hello,.084,.467,.83,1.38)*(1-band(reply,.02,.34,1.55,1.88))
      const dip=band(hello,.11,.32,.365,.71)+band(reply,.39,.63,.682,.98)
      const speak=band(reply,.08,.24,.81,1.08)+band(reply,.977,1.174,1.71,1.97)
      const side=k%3===0?1:-1
      const active=side===1?left:right,other=side===1?right:left
      const wave=sin(hello*13.8+k)*up,breath=sin(time*1.34+k)
      // Some people present a small item, others point across a display
      // or turn a palm over the till. Keep the free hand relaxed.
      const style=actor.style%5,spread=(style-2)*.038
      const turnPalm=style===0?.67:style===1?1.39:style===2?.35:style===3?1.12:.89
      const explain=style===0||style===3?present:0
      g.cross=.013*w+.015*present*side
      g.turn=.186*actor.glance-(.095+spread)*side*present
      g.bend=.028+.033*present+.044*(1-attention)
      g.bank=-.026*side*up+.014*f
      g.nod=.121*dip+.029*speak*sin(reply*11.4)+.014*f
      g.roll=.034*c+.039*side*up+.72*spread*present
      g.brow=.11+.45*up+.21*present+.09*speak
      g.speech=speak+.59*band(hello,.35,.46,.63,.79)*(1-present)
      g.smile=.061+.14*attention+.39*up+.345*present+.047*breath
      active.grip=.34-.25*up-(.209+.81*spread)*present
      other.grip=.44+.126*present+.064*w
      const back=.046*(1-attention)
      reach(active,side*(.179+.143*up+.038*wave+(-.061+spread)*present+.014*c),
        -.191+.231*up+(.142+.55*spread)*present+.059*sin(PI*present)+.011*breath,
        .183+.122*up+.207*present+.014*w-back,
        side*(-.426+.421*up+.145*wave+(.247-2.84*spread)*present),
        -.493+1.458*up+(.447+1.8*spread)*present,.92-.716*up,
        side*(.57+(turnPalm-.57)*present-1.55*up),.916)
      reach(other,-side*(.172+.042*up-.094*explain+.012*w),
        -.297+.12*explain+.011*c,.153+.046*explain-.047*up+.013*breath,
        side*(.41+.54*explain),-.84+.76*explain,.47,-side*(.03+.35*explain),.73)
      break
    }
    case 'pulse12':{
      // Arcade rig. Both palms carry the same luminous disc, independently
      // of the walk cycle or the height of the selected character.
      const spark=actor.flash||0
      const y=-.116+.016*w-.053*move+.045*spark
      const z=.367+.009*f-.056*spark
      g.bend=.061+.045*move-.037*spark
      g.focus=.35;g.stance=.041*(1-move);g.brow=.22*spark
      g.nod=.026+.021*c-.047*spark;g.down=.013
      left.grip=right.grip=.73
      reach(right,-.103,y,z,-.14,.29,1,-.82,.98)
      reach(left,.103,y,z,.14,.29,1,.82,.98)
      break
    }
    case 'leash':{
      const tug=band(t,.16,.31,.39,.59),check=band(t,.04,.22,.44,.66)
      g.gaze=-.28*check;g.nod=(actor.pitch?.051:.155)+.29*check
      g.bend=.027*move-.062*tug;g.turn=.069+.116*tug
      g.cross=.027*tug;g.roll=.056*w;g.smile=.23+.27*check
      right.grip=.94
      reach(right,-.324-.051*tug,-.349+.061*tug+.018*f,.238+.092*tug+.019*w,-.09,.15+.22*tug,1,-.28)
      break
    }
    case 'feed':{
      // Gather from the left palm, wind back, then release at .46.
      const wind=band(t,.14,.315,.33,.473),cast=band(t,.332,.503,.534,.823)
      const gather=1-band(t,.112,.293,.651,.934)
      const lean=band(t,.156,.351,.433,.71)
      g.turn=-.193*wind+.246*cast+.127*gather;g.cross=.029*w
      g.nod=.319+.192*gather-.121*cast;g.bend=.115+.19*lean+.095*cast
      g.down=.069*lean;g.back=.05*lean;g.roll=.076*w;g.smile=.27+.18*cast
      g.stance=.032;g.brow=.47*cast
      left.grip=.5;right.grip=.72-.58*cast-.27*gather
      reach(left,.116+.038*cast,-.29-.044*wind,.218+.038*gather,-.35,.138,1,1.28)
      reach(right,-.215+.238*gather-.071*wind,-.335+.122*gather-.119*wind+.286*cast,
        .183+.032*gather-.135*wind+.285*cast,.49*gather-.05*cast,-.29+.34*cast-.23*wind,1,-.57-.695*cast+.914*gather)
      break
    }
    case 'catch':{
      const load=band(t,0,.222,.292,.48),push=band(t,.28,.49,.538,.747)
      const drop=band(t,.509,.73,.74,1),brace=band(t,.821,.985,1,1.1)+1-ramp(t,0,.156)
      const open=band(t,.48,.601,.861,1)
      g.down=(child?.115:.076)*load+.029*drop+.014*brace
      g.back=.06*load-.031*push;g.bend=.057+.17*load+.093*push+.11*drop
      g.nod=(actor.pitch?0:child?-.155:.124)+.282*load-.093*push+.05*drop
      g.stance=.05;g.cross=.022*w;g.roll=.038*f;g.smile=.34+.48*push+.097*f
      g.brow=.43*brace+.66*push;g.speech=.81*push
      left.grip=right.grip=.22+.169*load-.091*open
      // Keep the gap between palms constant in world space for a 116 mm
      // radius ball, including on child-sized rigs.
      const width=(child?.124:.116)/scale+.011+.042*open
      const y=(child?-.038:-.145)-.124*load+.115*push-.107*drop
      const z=.371-.176*load+.062*push-.107*drop
      reach(left,width,y,z,.012+.22*open,.307-.254*push+.133*load,1,.118,.93)
      reach(right,-width,y,z,-.012-.22*open,.307-.254*push+.133*load,1,-.118,.93)
      break
    }
    case 'wave':{
      const raise=band(t,.011,.246,.72,.963),wave=sin(a*3-.5)*raise
      g.turn=.119*raise;g.bend=.054*raise;g.bank=-.068*raise;g.roll=-.086*raise
      g.gaze=-.109*raise;g.nod=.081*raise*sin(2*a);g.smile=.17+.69*raise
      g.speech=band(t,.097,.216,.333,.427);g.brow=.72*raise
      right.grip=.228-.157*raise
      reach(right,-.262-.088*raise+.058*wave,-.412+.578*raise,.109+.123*raise+.146*sin(raise*PI),
        .351*wave-.17*raise,-.84+1.82*raise,.49-.377*raise,1.29*raise,1.09)
      break
    }
    case 'photo':{
      const up=band(t,.074,.28,.8,.983),press=band(t,.509,.56,.578,.603)
      g.bend=.046+.032*up;g.nod=.271*(1-up)-.094*up
      g.gaze=.084*w*(1-up);g.focus=1-up;g.roll=-.038*up
      g.brow=.143*up;g.smile=.18*(1-up)
      right.grip=.62+.23*press;left.grip=.483
      // When raised, lock to the animated eye line in solveGesture.
      const z=.235+.126*sin(up*PI)
      reach(right,-.095,-.229,z,.089,.53,1,-.081)
      reach(left,.087,-.269,z+.026,-.285,.51,1,1.111)
      right.photo=left.photo=up
      break
    }
    case 'inspect':{
      const crouch=band(t,.086,.378,.693,.963),pick=band(t,.39,.498,.546,.669)
      g.bend=.221+.755*crouch;g.down=.238*crouch;g.back=.186*crouch
      g.turn=.143*crouch;g.bank=-.132*crouch;g.cross=.047*crouch;g.stance=.048
      g.nod=.39+.18*crouch-.057*pick;g.gaze=-.23*crouch+.085*w
      g.roll=-.088*crouch;g.smile=.21*pick;g.brow=.311*pick
      right.grip=.26+.439*pick
      reach(right,-.22+.092*crouch,-.43+.036*pick,.116+.064*crouch+.074*pick,.139,-1,.31+.28*pick,-.19)
      reach(left,.192,-.418+.056*crouch,.127-.122*crouch,-.045,-1,.19,.143)
      break
    }
    case 'watch':{
      const cheer=band(t,.148,.264,.386,.624)
      g.cross=.047;g.bank=.033;g.turn=-.081;g.nod=.17+.075*w;g.gaze=.226*f
      g.smile=.23+.38*cheer;g.speech=cheer;g.roll=.1*c;g.brow=.52*cheer
      reach(left,.202,-.329,.099,-.49,-1,.049,.37,1.2)
      reach(right,-.238-.073*cheer,-.41+.329*cheer,.14+.19*cheer,.12,-.96+1.32*cheer,.33+.51*cheer,-.831*cheer)
      break
    }
    case 'chat':{
      const speak=band(t,.035,.17,.421,.57),nod=band(t,.578,.678,.841,.987)
      const point=band(t,.119,.223,.273,.49)
      g.turn=.095*w;g.cross=.042*w;g.gaze=.068*c;g.bank=.062*f
      g.bend=.078*speak+.047*nod;g.nod=.042*f+.105*nod*sin(5*a)
      g.roll=.104*nod-.046*point;g.speech=speak;g.smile=.106+.462*nod+.213*point
      g.brow=.67*point+.29*nod
      right.grip=.28-.159*speak;left.grip=.28-.17*point
      reach(right,-.211-.046*f,-.397+.164*speak+.125*point,.151+.173*speak+.068*point,
        .268,-.656+.883*speak,.64,-.982*speak)
      reach(left,.213+.027*c,-.429+.195*point,.148+.15*point,-.21,-.716+.857*point,.63,.81*point)
      break
    }
  }
  return g
}

const line=new T.Vector3(),elbow=new T.Vector3(),shoulder=new T.Vector3(),goal=new T.Vector3()
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
const roll=new T.Matrix4()

// Build a frame around the bone direction. Choosing a lateral reference
// avoids the Euler discontinuity when the palm swings above the shoulder.
function orient(rig,pose,i,origin,dir,twist){
  Y.copy(dir).normalize().negate()
  Z.set(0,-Y.z,Y.y).normalize()
  X.crossVectors(Y,Z)
  const m=pose[i].makeBasis(X,Y,Z)
  if(twist)m.multiply(roll.makeRotationY(twist))
  m.multiply(rig.inverse[i])
  line.copy(rig.p[i]).applyMatrix4(m)
  m.setPosition(line.negate().add(origin))
}

// Analytic two-link IK. Rotate the elbow away from the rib cage while the
// wrist follows its path. Clamp reach to each model's actual limb lengths.
export function solveGesture(rig,pose,i,hand,action){
  const p=rig.p,s=i===11?1:-1
  shoulder.copy(p[i]).applyMatrix4(pose[2])
  goal.copy(p[i]).setX(0).applyMatrix4(pose[2]).add(hand.goal)
  if(action==='photo'&&hand.photo>0){
    line.copy(p[6]).applyMatrix4(pose[4])
    line.x+=s*.093-.018;line.y-=s===1?.096:.057;line.z+=s===1?.046:.021
    goal.lerp(line,hand.photo)
  }
  const upper=rig.upper,lower=rig.lower
  line.subVectors(goal,shoulder)
  const reach=min(upper+lower-.001,max(.076,line.length()))
  line.normalize()
  goal.copy(shoulder).addScaledVector(line,reach)
  const projection=.5*(reach+(upper*upper-lower*lower)/reach)
  const radius=sqrt(max(0,upper*upper-projection*projection))
  elbow.set(s*hand.pole,-1,action==='photo'?-.036:-.78)
  elbow.addScaledVector(line,-elbow.dot(line)).normalize().multiplyScalar(radius)
    .add(shoulder).addScaledVector(line,projection)
  X.subVectors(elbow,shoulder)
  orient(rig,pose,i,shoulder,X,.16*hand.twist)
  X.subVectors(goal,elbow)
  orient(rig,pose,i+1,elbow,X,.81*hand.twist)
  orient(rig,pose,i+2,goal,hand.palm,hand.twist)
}

const palm=new T.Vector3()
export function handSockets(actor,rig,pose,world){
  for(let i=13;i<=20;i+=7){
    const target=i===13?(actor.leftHand??=new T.Vector3()):(actor.rightHand??=new T.Vector3())
    // Offset the lead and seeds into the curl of the carrying hand.
    palm.copy(rig.p[i]).sub(rig.p[i-1]).setLength(.084)
    if(i===20&&(actor.action==='leash'||actor.action==='feed')){
      const m=rig.inverse[i].elements
      const grip=actor.action==='leash'?.037:.018
      palm.x+=grip*m[0];palm.y+=grip*m[4];palm.z+=grip*m[8]
    }
    palm.add(rig.p[i]).applyMatrix4(pose[i])
    target.copy(palm).applyMatrix4(world)
  }
  const center=actor.handCenter??=new T.Vector3()
  center.addVectors(actor.leftHand,actor.rightHand).multiplyScalar(.5)
}
