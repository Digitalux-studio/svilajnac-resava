// All hit reactions are sampled in seconds. No animation alters the hit
// boxes, movement speed or the authoritative online health/life counter.
import * as T from 'three'
const {PI,sin,cos,atan2,acos,max,min,exp}=Math
const {smoothstep:s,lerp,clamp}=T.MathUtils
const turn=new T.Euler(),pivot=new T.Vector3(),offset=new T.Vector3()
const delta=new T.Matrix4(),target=new T.Matrix4()
const qa=new T.Quaternion(),qb=new T.Quaternion()
const upper=[1,2,3,4,5,6,7,11,12,13,14,18,19,20,21]
const head=[3,4,5,6,7,14,21]

export const reactionFade=t=>t>=0?1-s(t,3.18,4):1
export const hitWeight=t=>t>=0&&t<.44?s(t,0,.063)*(1-s(t,.063,.43)):0

// A new life reuses an existing seat. Do not carry a prior stagger or
// show a fall when joining a room with somebody already waiting to return.
export function trackReaction(slot,u,now){
 const total=u.hp+(u.shield||0)
 if(slot.id!==u.id||slot.life!==u.life||slot.alive===undefined){
   slot.id=u.id
   slot.life=u.life
   slot.hitAt=-Infinity
   slot.fellAt=-Infinity
   slot.phase=(u.id*.294)%1
   slot.motion=slot.run=0
 }else if(u.hp>0){
   if(!slot.alive){slot.hitAt=-Infinity;slot.fellAt=-Infinity}
   else if(slot.total>total)slot.hitAt=now
 }else if(slot.alive&&!slot.boarded){
   slot.fellAt=now
   slot.restX=u.x;slot.restZ=u.z;slot.restYaw=u.yaw
 }
 slot.total=total
 slot.boarded=u.driving
 slot.alive=u.hp>0
 slot.hit26=now-slot.hitAt
 slot.down26=slot.alive?-1:now-slot.fellAt
 slot.alpha=reactionFade(slot.down26)
 return slot.alpha>.002&&!u.driving
}

function tilt(rig,pose,indices,x,y,z){
 pivot.copy(rig.p[indices[0]]).applyMatrix4(pose[indices[0]])
 delta.makeRotationFromEuler(turn.set(x,y,z,'YXZ'))
 offset.copy(pivot).applyMatrix4(delta).negate().add(pivot)
 delta.setPosition(offset)
 for(const i of indices)pose[i].premultiply(delta)
}

// Blend rotations, not matrix entries. Even during the fall, the child
// joint must coincide with its pivot in the parent's new pose.
function joint(rig,pose,i,parent,t,x,y,z){
 pivot.copy(rig.p[i]).applyMatrix4(pose[parent])
 target.makeRotationFromEuler(turn.set(x,y,z,'YXZ'))
 if(rig.inverse[i])target.multiply(rig.inverse[i])
 if(t<1){
   qa.setFromRotationMatrix(pose[i]);qb.setFromRotationMatrix(target)
   target.makeRotationFromQuaternion(qa.slerp(qb,t))
 }
 offset.copy(rig.p[i]).applyMatrix4(target).negate().add(pivot)
 pose[i].copy(target).setPosition(offset)
}

function fall(rig,pose,t,side){
 // Feet retain contact while the hips fold. The back follows more
 // slowly, then shoulders and wrists rebound independently on landing.
 const blend=s(t,.018,.255),drop=s(t,.082,.61),sit=s(t,.054,.54)
 const roll=s(t,.192,.777),settle=s(t,.62,.935)
 const bump=max(t-.75,0),bounce=sin(bump*26)*exp(-bump*8)
 const yaw=side*(.094*s(t,.012,.32)+.139*roll)
 const pitch=-.25*hitWeight(t)+.12*s(t,.136,.33)-1.67*roll+.132*bounce
 const pelvis=pose[0],hipY=lerp(pelvis.elements[13],.157,drop)+.021*bounce
 const back=.45*sit+.079*roll
 const sway=.102*side*drop
 target.makeRotationFromEuler(turn.set(pitch*.72,yaw,.04*side*drop,'YXZ'))
 qa.setFromRotationMatrix(pelvis);qb.setFromRotationMatrix(target)
 pelvis.makeRotationFromQuaternion(qa.slerp(qb,blend))
 pelvis.setPosition(lerp(pelvis.elements[12],sway,blend),hipY,-back)
 joint(rig,pose,1,0,blend,pitch*.88,yaw,side*.07*roll)
 joint(rig,pose,2,1,blend,pitch,yaw,side*.064*roll)
 const neck=pitch+.38*s(t,.08,.46)-.39*settle
 joint(rig,pose,3,2,blend,neck,yaw,side*.067)
 joint(rig,pose,4,3,blend,neck-.06*settle,yaw+side*.073,-side*.35*settle)
 for(const i of [5,6,7,14,21]){
   joint(rig,pose,i,4,blend,neck+(i===6?.414:i===7?-.13:-.06)*settle,yaw+side*.073,-side*.35*settle)
 }
 for(const i of [8,15]){
   const sign=i===8?1:-1,lead=sign===side
   const delayed=s(t,lead?.46:.57,lead?.86:1.03)
   const {thigh:a,calf:b}=rig
   // Solve the ankle position in the sagittal plane so knees bend as
   // weight shifts back. One knee stays raised at rest.
   const forward=back+sign*.034+(lead?.238:.323)*delayed
   const down=max(.016,hipY-rig.foot)
   const k=acos(clamp((down*down+forward*forward-a*a-b*b)/(2*a*b),-.995,.999))
   const flex=atan2(-forward,down)-atan2(b*sin(k),a+b*cos(k))
   const legYaw=sign*(.043+.211*delayed)
   joint(rig,pose,i,0,blend,flex,legYaw,sign*.044)
   joint(rig,pose,i+1,i,blend,flex+k,legYaw,sign*.017)
   joint(rig,pose,i+2,i+1,blend,-1.37*delayed,legYaw,sign*.194*settle)
   // Arms release the held object and spread, with a separate elbow
   // angle and wrist lag. The two sides have different settle times.
   const relax=s(t,lead?.06:.115,lead?.79:.9)
   const swing=sin(relax*PI)
   const arm=-.52-.997*relax-.23*swing+.15*bounce
   const spread=yaw+sign*(.15+(.78-.21*+lead)*relax+.23*swing)
   joint(rig,pose,i+3,2,blend,arm,spread,sign*.27*swing)
   joint(rig,pose,i+4,i+3,blend,arm-.62*(1-relax)-.019,spread-sign*.31,sign*.16*swing)
   joint(rig,pose,i+5,i+4,blend,arm-.28*(1-relax)+.032*bounce,spread-sign*.21,sign*.24*settle)
 }
}

export function reactionPose(slot,rig,pose,row,start){
 if(slot.child)return
 const t=slot.down26,hit=slot.hit26
 const side=(slot.id&1)?1:-1
 if(t>=0)fall(rig,pose,min(1.58,t),side)
 else if(hit>=0&&hit<.51){
   const v=hitWeight(hit),lag=hitWeight(hit-.049)
   tilt(rig,pose,upper,-.24*v+.084*lag,.245*v*side,.196*lag*side)
   tilt(rig,pose,head,.184*lag,-.19*lag*side,-.126*v*side)
 }else return
 for(let i=0;i<pose.length;i++)pose[i].toArray(row,start+16*i)
}
