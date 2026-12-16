// Skin matrices in character space. The world transform belongs to the
// instance so a pose can be solved in metres with the hip at the origin.
import * as T from 'three'
import {performancePose,solveGesture} from './peopleGestures.js'

const {sin,cos,acos,asin,atan2,sqrt,PI,min,max}=Math
const tau=2*PI,smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp
export const jointCount=22
const yawPitchRoll=new T.Euler(),target=new T.Vector3(),hip=new T.Vector3()
const pose=Array.from({length:jointCount},()=>new T.Matrix4())
const headScale=new T.Matrix4(),headBones=[3,4,5,6,7,14,21]
const placements=[{},{}]

export function bindRig(points,sole){
  const p=points.map(a=>new T.Vector3(...a)),inverse=[]
  // In the source pose the arms point out and the elbows already bend.
  // Undo the source bend and abduction, keeping each hand's relaxed twist.
  const bind=(i,j)=>{
    const axis=p[j].clone().sub(p[i]).normalize()
    const roll=atan2(axis.x,-axis.y),pitch=-asin(axis.z)
    inverse[i]=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,0,roll,'ZXY')).transpose()
  }
  for(const i of [8,15]){
    bind(i,i+1);bind(i+1,i+2)
    bind(i+3,i+4);bind(i+4,i+5)
    inverse[i+5]=inverse[i+4]
  }
  const thigh=p[8].distanceTo(p[9]),calf=p[9].distanceTo(p[10]),foot=sole+p[10].y
  const upper=p[11].distanceTo(p[12]),lower=p[12].distanceTo(p[13])
  return {p,inverse,thigh,calf,foot,length:thigh+calf,upper,lower}
}

// Sample the lower support envelope of the actual shoe once. A rolled
// sneaker and a heeled boot touch at different points, even on flat ground.
export function fitSoles(rig,attrs){
  const {position,role}=attrs,ankle=rig.p[10]
  const table=rig.soles=new Float32Array(33)
  rig.toe=rig.heel=rig.halfSole=0
  const c=table.map((_,j)=>cos(j/24-.25)),s=table.map((_,j)=>sin(j/24-.25))
  for(let i=0;i<position.count;i++){
    if(role.getX(i)!==4||position.getX(i)<0)continue
    const y=ankle.y-position.getY(i),z=position.getZ(i)-ankle.z
    rig.toe=max(rig.toe,z);rig.heel=max(rig.heel,-z)
    rig.halfSole=max(rig.halfSole,Math.abs(position.getX(i)-ankle.x))
    for(let j=0;j<table.length;j++)table[j]=max(table[j],y*c[j]+z*s[j])
  }
  rig.base=table[6]
  // Rolling without slip advances the ankle by the integral of its
  // height over the shoe's rotation. A curved trainer changes pivot
  // continuously. The same table handles a taller boot or a short heel.
  const arc=rig.arc=new Float32Array(table.length)
  for(let j=7;j<table.length;j++)arc[j]=arc[j-1]+(table[j]+table[j-1])/48
  for(let j=5;j>=0;j--)arc[j]=arc[j+1]-(table[j]+table[j+1])/48
}
function rollSole(placement,rig,roll){
  if(!rig.base){
    const fulcrum=(roll>0?.204:-.067)*rig.length/.87
    placement.height=fulcrum*sin(roll)+rig.foot*cos(roll)
    placement.arc=fulcrum*(1-cos(roll))+rig.foot*sin(roll)
    return
  }
  const n=clamp(6+24*roll,0,31.9999),i=n|0,t=n-i
  placement.height=rig.soles[i]+(rig.soles[i+1]-rig.soles[i])*t
  placement.arc=rig.arc[i]+(rig.arc[i+1]-rig.arc[i])*t
}

function swivel(p,i,parent,x,y=0,z=0){
  // parent x T(pivot) x R x T(-pivot)
  const m=pose[i].makeRotationFromEuler(yawPitchRoll.set(x,y,z,'YXZ'))
  target.copy(p[i]).applyMatrix4(m).negate().add(p[i])
  m.setPosition(target).premultiply(pose[parent])
}
function limb(rig,i,parent,x,y,z){
  const {inverse,p}=rig
  const m=pose[i].makeRotationFromEuler(yawPitchRoll.set(x,y,z,'YZX'))
  if(inverse[i])m.multiply(inverse[i])
  target.copy(p[i]).applyMatrix4(m).negate()
  m.setPosition(target.add(hip.copy(p[i]).applyMatrix4(pose[parent])))
}

export function cycleLength(rig,id,run,scale){
  const stride=rig.length*(1.62+.02*(id%4))
  return (stride+(3.165-stride)*run)*scale
}

// One compact finger shape per vertex, generated once from the rest pose.
// Follow an arc from the knuckles inward. The thumb stays outside the curl.
export function handMorph(rig,attrs){
  const {position,normal,role,boneId}=attrs
  const delta=new Int8Array(3*position.count)
  const left=rig.inverse[13].clone().transpose(),right=rig.inverse[20].clone().transpose()
  const size=rig.upper/.254,tip=new T.Vector3()
  for(let i=0;i<position.count;i++){
    const hand=boneId.getX(i)
    if((hand!==13&&hand!==20)||role.getX(i)!==0)continue
    target.fromBufferAttribute(position,i).sub(rig.p[hand]).applyMatrix4(rig.inverse[hand])
    const sign=hand===13?1:-1,bind=hand===13?left:right
    target.multiplyScalar(1/size)
    // Identify finger lanes in the hand, independent of the shoulder's
    // orientation. Restore the missing volume of the distal index phalanx.
    // The packed atlas retains distinct normals for its opposing surfaces.
    tip.fromBufferAttribute(normal,i).applyMatrix4(rig.inverse[hand])
    const h=-target.y,z=target.z,inner=-target.x*sign
    const index=smooth(z,.018,.024)*smooth(h,.104,.146)
    const thumb=smooth(z,.033,.046)*smooth(inner,.026,.04)*(1-index)
    const pinkie=1-smooth(z,-.034,-.024)
    const knuckle=smooth(h,.068,.101)*(1-smooth(h,.103,.126))
    const nail=smooth(h,.146-.026*pinkie,.16-.026*pinkie)
    const pad=index*(1-.27*nail)
    if(index>0){
      const centre=.021+.52*(h-.12)
      target.x+=sign*index*(.46*(inner-centre)+.0039*tip.x*sign)
      target.z+=.0062*tip.z*pad
      target.y+=index*(.006*nail+.0036*tip.y)
      tip.set(tip.x*1.42-sign*1.18*(inner-centre)*71,tip.y-.47*nail,tip.z).normalize()
      tip.applyMatrix4(bind)
      normal.setXYZ(i,tip.x,tip.y,tip.z)
    }
    // Slightly peaked knuckles, irregular dorsal tendons and creases.
    const dorsal=smooth(-inner,-.019,-.003)
    const tendon=dorsal*smooth(h,.014,.059)*(1-smooth(h,.09,.117))*cos(287*z+.73)
    target.x+=sign*(.0023*knuckle*dorsal+.0008*tendon)
    tip.copy(target).multiplyScalar(size).applyMatrix4(bind).add(rig.p[hand])
    position.setXYZ(i,tip.x,tip.y,tip.z)
    const pip=smooth(h,.111,.126)*(1-smooth(h,.128,.14))
    const shade=(1-.194*knuckle-.11*pip+.067*tendon)*(1-.087*nail)
    role.setY(i,min(255,Math.round(role.getY(i)*shade)))
    // The little finger closes first. The thumb opposes the fingers
    // and the palm stays behind the grip instead of collapsing inward.
    const t=max(0,h-.086+.009*pinkie)
    const k=29.73-19*thumb+3.9*pinkie,base=.412+.128*pinkie,angle=base+k*t
    const radius=(-target.x*sign-.013-.45*t)*smooth(t,0,.026)
    const dx=(cos(base)-cos(angle))/k-.45*t+radius*(cos(angle-base)-1)
    const dy=t-(sin(angle)-sin(base))/k+radius*sin(angle-base)
    // The shader adds the displacement *before* skinning. Return the arc
    // from hand space to bind space so the curl follows the wrist.
    target.set(-sign*dx*1000,dy*1000,-thumb*min(17,t*504)).multiplyScalar(size).applyMatrix4(bind)
    delta[i*3]=Math.round(clamp(target.x,-127,127))
    delta[i*3+1]=Math.round(clamp(target.y,-127,127))
    delta[i*3+2]=Math.round(clamp(target.z,-127,127))
  }
  return new T.BufferAttribute(delta,3)
}

export function animateRig(rig,actor,time,scale,row,offset,gesture,grade){
  const {p,thigh:a,calf:b,foot,length}=rig
  const {id,seated}=actor
  const stair=actor.step28,stairs=stair?stair.mix:0
  const motion=seated?0:actor.motion||0,child=actor.child
  const act=gesture??performancePose(actor,time,scale,.22)
  const run=stair?(actor.run||0)*(1-stair.walk):actor.run||0,jump=actor.lift||0
  const turn=actor.turn||0,land=actor.land||0,accel=actor.accel||0
  const stride=cycleLength(rig,id,0,1)*(child?.915:1)
  const phase=actor.phase??((actor.travel||0)/(stride*scale)+(id%89)*.217)
  // Bend to clear the roof before lowering onto the seat. The outside
  // foot keeps supporting the body while the inside foot crosses the sill.
  // Character +Z faces forward but the car faces -Z.
  const board=actor.board||0,side=-(actor.side||-1)
  const duck=smooth(board,.015,.346)*(1-smooth(board,.59,1))
  const sit=smooth(board,.17,.83)
  const stepTurn=Math.abs(turn)*(1-motion)*(1-jump)
  const rest=(1-motion)*(1-jump)*(1-smooth(board,0,.21))
  const step=cos(phase*tau)*motion,rock=sin(phase*tau)*motion
  const breath=sin(time*(1.44+.063*(id%7))+id),drift=sin(time*.62+id*.53)
  // Favour one hip while waiting. In a gesture the authored shoulder
  // track and its hand targets take priority over this resting posture.
  const idle=actor.action||actor.hero||seated?0:rest
  const habit=(id%5-2)*.5
  const sideBias=id%2===0?1:-1
  const weight=rest*(.54*sin(time*.75+id*.5)+.38*cos(time*.49+id))
  const balance=idle*(.63*sideBias+.37*drift)
  const support=weight+.63*balance
  const tilt=seated?.106+.019*breath:.012+.038*motion+.012*breath+.184*run+.12*jump+
    .192*land+.095*accel+.665*duck+.107*sit+act.bend+idle*(.026+.033*habit)
  const walking=.011+motion*(.031+(child?.031:.023)*cos(2*tau*phase-.56))
  const running=.071+.042*cos(2*tau*(phase-.044))
  const drop=(walking+(running-walking)*run)*(1-jump)+.045*jump+.08*land+
    .01*stepTurn+.128*duck+.461*sit+.009*weight*weight+act.down+.006*idle
  const height=seated?.547/scale:length+foot-drop
  const swing=-(.114+.059*run)*(step+.147*rock)*(1-jump)+.091*jump+.066*weight-.068*turn+.102*balance
  const sway=(child?.037:.028)*rock+.037*support+.025*turn*motion+act.cross
  const bank=turn*(.043+.158*run)+side*.184*duck+act.bank
  const attend=((actor.glance||0)+turn*.265-side*.32*duck)*act.focus+act.gaze
  // The unsupported hip drops as the load crosses the planted foot.
  // The rib cage counter-rotates slightly later than the pelvis.
  const transfer=(rock-.114*step)*(1-.42*run)*(1-jump)
  const chestLag=(.034+.02*run)*rock*(1-jump)
  pose[0].makeRotationFromEuler(yawPitchRoll.set(0,swing,.042*transfer+.041*weight+.055*balance,'YXZ')).setPosition(sway,height,-act.back)
  const gx=grade?clamp(grade.x,-.24,.24):0,gz=grade?clamp(grade.z,-.24,.24):0
  const slopeLength=sqrt(1+gx*gx+gz*gz)
  let settle=0
  for(let i=8;i<22;i+=7){
    const s=i===8?1:-1,ankle=placements[s===1?0:1]
    const u=(phase+(s===1?0:.5))%1
    // Heel, full sole, toe and swing. During support the ankle moves
    // backwards exactly as fast as this character moves through town.
    const walkRoll=motion*(.664*smooth(u,.36,.61)*(1-smooth(u,.616,.877))-
      .208*(1-smooth(u,0,.092)+smooth(u,.852,1)))
    const runRoll=.98*smooth(u,.139,.325)*(1-smooth(u,.527,.757))-.134*(1-smooth(u,0,.06)+smooth(u,.831,1))
    const roll=(walkRoll+(runRoll-walkRoll)*run)*(1-stairs)
    rollSole(ankle,rig,roll)
    const low=.052*motion*smooth(u,.56,.746)*(1-smooth(u,.751,1))
    const high=.331*smooth(u,.269,.446)*(1-smooth(u,.487,.992))+
      .148*smooth(u,.605,.822)*(1-smooth(u,.833,1))
    const inside=s!==side
    const legSeat=inside?smooth(board,.08,.59):smooth(board,.418,.89)
    const over=inside?smooth(board,.09,.31)*(1-smooth(board,.41,.68)):
      smooth(board,.52,.69)*(1-smooth(board,.75,.98))
    const toeLift=(.082+.023*stepTurn)*stepTurn*smooth(u,.4,.72)*(1-smooth(u,.72,1))
    let lift=low+(high-low)*run+(.144+.013*s)*legSeat+(inside?.178:.129)*over+toeLift
    // Bias footfall up the slope so the lower foot needn't reach a long
    // way down at heel strike. Keep the ground speed unchanged in stance.
    const walkZ=stride*(.231-u+smooth(u,.559,1))*motion
    const runZ=.356+3.165*(smooth(u,.289,.965)-u)-.086*smooth(u,.635,.834)*(1-smooth(u,.834,1))
    const travel=walkZ+(runZ-walkZ)*run
    // Orient the *entire* shoe to the pavement. Express the height in
    // the local surface normal, then solve the lateral and forward tilt.
    const yaw=ankle.yaw=s*(seated?.169:.072+.071*idle+.036*s*balance)
    const sn=sin(yaw),cs=cos(yaw),sideSlope=cs*gx-sn*gz,foreSlope=sn*gx+cs*gz
    const contact=1-smooth(lift,.02,.134)
    ankle.bank=grade?atan2(sideSlope,1)*contact:0
    ankle.pitch=grade?roll-atan2(foreSlope,sqrt(1+sideSlope*sideSlope))*contact:roll
    let z=seated?.398+.034*s+.011*sin(id):travel+cs*ankle.arc+.55*motion*gz+(.058*rest+.026*habit*idle)*s+
      .503*legSeat+.097*sin(tau*u)*stepTurn-(inside?0:.086*duck*(1-legSeat))
    let x=(seated?.129:.101-.043*motion+.057*over+act.stance+.011*habit*idle)*s+
      side*.112*duck+sn*ankle.arc
    let tread=0
    if(stair){
      stair.place(ankle,rig,scale,s,sn,cs)
      x+=(ankle.stepX-x)*stairs
      z+=(ankle.stepZ-z)*stairs
      // The two clocks can have opposite leading feet. Transfer weight
      // through double support rather than blending to two raised shoes.
      lift=lift*(1-smooth(stairs,0,.5))+ankle.stepLift*smooth(stairs,.5,1)
      tread=ankle.stepY*stairs
    }
    hip.copy(p[i]).applyMatrix4(pose[0])
    ankle.dx=x-hip.x
    ankle.dz=z-hip.z
    ankle.dy=hip.y-lift-ankle.height*slopeLength-clamp(gx*x+gz*z,-.124,.124)-tread
    ankle.free=smooth(lift,0,.038)
    if(!seated&&!board&&!jump&&lift<.018){
      // Solve both feet before the spine. Lower the shared pelvis when a
      // short leg would otherwise hang in the air on a downhill strike.
      const span=length*length-ankle.dx*ankle.dx-ankle.dz*ankle.dz
      const deficit=ankle.dy-sqrt(max(.025,span))+.0011
      const release=clamp((deficit+.012)/.024,0,1)
      // Full correction while grounded. In flight allow the knee to
      // unfold towards the mark without tugging the torso after the shoe.
      const approach=smooth(u,.957,1)
      const load=1-smooth(u,.558-.29*run,.608-.29*run)
      const support=1-motion*(1-max(approach,load))*(1-stairs)
      settle=max(settle,support*(1-smooth(lift,0,.018))*(deficit*release+.012*release*(1-release)))
    }
  }
  settle=min(.122,settle)
  if(stair){
    // Transfer weight progressively when a stop plants the trailing
    // shoe. The leading foot stays loaded as the other knee extends.
    const old=stair.settle||0
    settle=clamp(settle,old-stair.release,old+stair.release)
    stair.settle=settle
  }
  pose[0].elements[13]-=settle
  swivel(p,1,0,tilt*.48,-swing*.95+.086*attend+.43*act.turn,-.071*transfer-.47*bank-.06*weight-.076*balance)
  swivel(p,2,1,tilt*.52,-swing*.91+chestLag+.107*attend+.57*act.turn,-.009*transfer+.015*drift-.53*bank-.028*balance)
  const glance=(actor.hero?.43:actor.action?.41:1)*act.focus*(.17*drift+.082*sin(time*.97-id)+.086*sin(time*.39+id))+.72*attend-.67*act.turn
  const talk=seated?max(0,sin(time*1.39+id)):act.speech
  const nod=(actor.pitch||0)*.68*act.focus+act.nod+(seated?.074*sin(time*2.7-id):.031*sin(time*.87-id))+
    .017*motion*sin(phase*tau*2-.72)+.042*idle*drift+.81*duck+.071*land
  swivel(p,3,2,-.51*tilt+.32*nod,glance*.31+swing*.36-chestLag*.41,.012*drift+.18*bank+.035*balance+.015*transfer)
  swivel(p,4,3,-.35*tilt+.68*nod,glance*.69+swing*.5-chestLag*.49,-.022*drift+.33*bank+act.roll+.014*transfer)
  swivel(p,5,4,talk*(.041+.026*sin(time*18+id)+.013*sin(time*27-id))+.018*run*(1+.52*breath))
  // Several unevenly spaced closures in a long cycle. Follow a change of
  // gaze with a slight lower lid lift, and soften the eyes during a smile.
  const period=10.3+.61*(id%7)
  const beat=(time+(id%51)*.347)%period
  const t=beat>.67*period?beat-.67*period:beat>.365*period?beat-.365*period:beat
  const shut=actor.conversation?0:smooth(t,.02,.086)*(1-smooth(t,.111,.254))
  const partial=.027+.038*act.smile+.016*breath+.027*max(0,nod)+.016*max(0,drift)
  const blink=partial+(1-partial)*shut
  swivel(p,6,4,.48*blink)
  swivel(p,7,4,-.116*blink-.011*act.smile)
  // Settle the eyes between short saccades, unlike a continuously
  // oscillating stare. Shift back toward the other speaker on reopening.
  const shift=.092*(smooth(sin(time*1.81+id),.47,.589)-.5)+
    .064*(smooth(cos(time*2.446-id),.622,.745)-.5)
  const attention=actor.action?.62:1
  const eyeYaw=.15*attend+act.focus*attention*(shift+.019*drift)*(1-.68*shut)
  const eyePitch=.084*nod+.021*drift+.009*breath+.032*shut

  for(let i=8;i<22;i+=7){
    const s=i===8?1:-1
    const inside=s!==side
    const ankle=placements[s===1?0:1]
    // Bend the knee along the toe line instead of keeping both kneecaps
    // parallel as a foot turns out. The two bone lengths stay invariant.
    const yaw=ankle.yaw*.68*(1-jump),sn=sin(yaw),cs=cos(yaw)
    const dx=cs*ankle.dx-sn*ankle.dz,dz=sn*ankle.dx+cs*ankle.dz
    const dy=ankle.dy-settle
    const down=sqrt(dy*dy+dx*dx)
    let kneeCos=(dy*dy+dx*dx+dz*dz-a*a-b*b)/(2*a*b)
    if(kneeCos>.902&&ankle.free){
      const excess=kneeCos-.902
      kneeCos-=ankle.free*excess*excess/(excess+.09)
    }
    const knee=acos(clamp(kneeCos,-.998,.9998))
    const pitch=atan2(-dz,down)-atan2(b*sin(knee),a+b*cos(knee))
    const abduction=atan2(dx,dy)
    const tuck=s===1?-1.12:-.053
    limb(rig,i,0,pitch+(tuck-pitch)*jump,yaw,abduction+.078*s*jump)
    limb(rig,i+1,i,pitch+knee+((s===1?.17:1.18)-pitch-knee)*jump,yaw,abduction)
    limb(rig,i+2,i+1,ankle.pitch+((s===1?.25:.93)-ankle.pitch)*jump,ankle.yaw,ankle.bank*(1-jump))

    let ex=eyePitch,ey=eyeYaw-(actor.action?.018:.011)*s
    if(actor.action==='serve'&&actor.interest>0){
      // Solve the two eye axes independently in head space. Compensate
      // the head's nod while the customer stands close to the counter.
      const m=pose[4].elements
      target.copy(p[i+6]).applyMatrix4(pose[4])
      target.subVectors(actor.contact,target)
      const x=m[0]*target.x+m[1]*target.y+m[2]*target.z
      const y=m[4]*target.x+m[5]*target.y+m[6]*target.z
      const z=m[8]*target.x+m[9]*target.y+m[10]*target.z
      ex+=actor.interest*(clamp(atan2(-y,sqrt(x*x+z*z)),-.32,.32)+.032*shut-ex)
      ey+=actor.interest*(clamp(atan2(x,z),-.427,.427)+.118*shift-ey)
    }
    swivel(p,i+6,4,ex,ey)
    const hand=s===1?act.left:act.right
    if(hand.on){
      solveGesture(rig,pose,i+3,hand,actor.action)
      continue
    }
    const gesture=s*sin(time*1.56+id)*talk
    // The elbow and wrist follow the shoulder with progressively more
    // lag. An unoccupied hand rests closer to the hip on the loaded side.
    const lead=s*step,lag=s*rock
    const swingArm=((child?.422:.344)*lead-.046*lag)*(1-run)+.717*run*cos((phase+.062)*tau)*s
    const restArm=idle*(.057+.059*habit+.072*s*drift+.024*breath)
    const pump=.104+swingArm+.022*drift+.235*run+.067*s*support+.136*land+restArm
    const reach=inside?smooth(board,.014,.21)*(1-smooth(board,.36,.67)):.44*duck
    const upper=seated?-.44+.072*gesture:pump+(-.09+.607*s-pump)*jump-
      .91*reach-.65*sit+.121*turn*s
    const lower=seated?-(actor.look%2?.897:1.06)-.65*max(0,gesture)-.021*drift:
      upper-.311-.098*motion+.082*lead+.114*lag-.87*run-.39*jump-.38*reach-.72*sit+.04*breath-
      idle*(.116+.053*habit+.095*s*sideBias)
    // At speed the elbow opens laterally as the wrist passes the hip,
    // then the forearm comes back across the chest on the forward swing.
    const trailing=run*smooth(upper,.193,.773)
    const spread=s*(seated?.105:.165+(id%3)*.013+.036*motion+.264*jump+.127*land+.253*reach+
      .026*idle*(1-s*sideBias)+.019*lag+.033*trailing)
    limb(rig,i+3,2,upper,s*(.046-.102*trailing)-.043*lag,spread)
    limb(rig,i+4,i+3,lower,-s*(seated?.331:.066+.285*run-.259*trailing+.178*idle),s*(seated?.021:.077-.033*idle))
    // Give the relaxed wrist its own follow-through at heel strike.
    limb(rig,i+5,i+4,lower+(seated?-.168:.102)-.034*gesture-.062*run+.083*lag-.033*lead,
      -s*(seated?.49:.139+.237*idle-.119*trailing),s*(.025+.041*lag+.026*idle*breath))
  }
  if(child){
    // The entire head, including the moving pupils and lids, shares a
    // scale pivot under the jaw. The neck blends into the smaller torso.
    hip.copy(p[3]).applyMatrix4(pose[3])
    headScale.makeScale(1.287,1.197,1.183).setPosition(-.287*hip.x,-.197*hip.y-.035,-.183*hip.z)
    for(const i of headBones)pose[i].premultiply(headScale)
  }
  for(let i=0;i<jointCount;i++)pose[i].toArray(row,offset+16*i)
  return pose
}
