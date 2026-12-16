// The network carries a smooth sole height. The staircase itself has flat
// treads. Match the local guest's feet to the same compact record used by
// stairMesh28, without changing the network position or loading a room.
import {town27} from './cityIndex27.js'
import {stairs28} from './stairs28.js'
const {abs,cos,sin,max,min,floor,atan2}=Math
function smooth(t,from,to){
 t=min(1,max(0,(t-from)/(to-from)))
 return t*t*(3-2*t)
}

// Resolve the lane from the interpolated position, not the latest packet's
// onStair bit. That packet can already be on the next landing.
export function guestStep28(slot,u,time,dt){
 const room=u.room28
 if(!room||!slot.alive||slot.d>=18)return null
 let data=slot.flights28
 if(data?.id!==room.id){
   const a=town27().items[room.id]
   data=slot.flights28={id:room.id,flights:stairs28(a),place:placeFoot}
 }
 const y=u.y-1.28
 for(const s of data.flights){
   if(room.floor!==s.floor&&room.floor!==s.floor+1)continue
   const r=s.well,x=slot.x-r.x,z=slot.z-r.z
   const off=x*r.u+z*r.v,t=z*r.u-x*r.v+r.b
   const first=s.straight||s.side*off>0,dir=first?1:-1
   const d=first?t:s.run-t
   if(abs(off)>=r.a||d<=-1.13||d>=s.run+1.13)continue
   const low=first?s.lo:s.mid,high=first&&!s.straight?s.mid:s.hi
   const ramp=low+min(1,max(0,d/s.run))*(high-low)
   if(abs(ramp-y)>.38)continue
   const landing=!s.straight&&t>=s.run+.24
   // Keep a walking gait across the turn even when the packet speed
   // temporarily spikes. Ease back into the town gait beyond the steps.
   const near=smooth(r.a-abs(off),.04,.2)*(1-smooth(slot.d,14,18))
   const mix=smooth(d,-.83,-.28)*(1-smooth(d,s.run,s.run+.65))*
     (s.straight?1:smooth(abs(off),.04,.25))*near
   const walk=near*smooth(d,-1.13,-.81)*(1-smooth(d,s.run+.81,s.run+1.13))
   if(walk<=0||!landing&&mix<=0&&!s.straight&&abs(off)<.04)continue
   // Packets can turn by 90 degrees in one frame on a half landing.
   // Ease the visible turn, never the player's network heading.
   const fresh=slot.step28===data&&time-data.time<.13
   if(fresh){
     const delta=slot.yaw-data.yaw,limit=dt*13
     slot.yaw=data.yaw+max(-limit,min(limit,atan2(sin(delta),cos(delta))))
   }
   data.yaw=slot.yaw;data.time=time
   const same=fresh&&s===data.flight&&first===data.first
   const moving=abs(u.speed||0)>.06||same&&abs(data.d-d)>dt*.012
   // On a stop, finish the swing at double support. Keep that phase
   // continuous across a restart, even when the next packet crosses
   // the midpoint of the swing. A change of flight has a new origin.
   const q=d*s.n/s.run,target=moving?q:floor(q+.68)
   const limit=dt*12
   data.q=same&&abs(q-data.q)<1.1&&(!moving||data.q!==data.raw)?
     data.q+max(-limit,min(limit,target-data.q)):target
   data.raw=q;data.first=first;data.flight=s
   data.release=same?dt*.96:1
   const ux=-dir*r.v,uz=dir*r.u,c=cos(slot.yaw),sn=sin(slot.yaw)
   data.ux=ux;data.uz=uz
   data.gx=ux*c-uz*sn;data.gz=ux*sn+uz*c
   data.n=s.n;data.d=d;data.run=s.run;data.mix=mix
   data.walk=walk
   data.going=s.run/(s.n-1);data.rise=(high-low)/s.n;data.base=low-y
   // At a slow turn the trailing heel and its penumbra can reach the
   // opposite flight before the hips have crossed the middle guard.
   data.ledge=landing&&abs(off)<.42?dir:0
   return data
 }
 return null
}

function placeFoot(ankle,rig,scale,side,sn,cs){
 const {gx,gz,q,going,rise,n,d,base,scaleX}=this
 // A full stride covers two treads. Clock it by position rather than by
 // time, so reversing, stopping or missing a packet cannot lose a step.
 const offset=side>0?0:1
 const j=2*floor((q-offset)*.5)+offset
 const t=max(0,q-j-1)
 // Lift before passing a nosing. Run the same arc backwards downstairs.
 // The upper landing is one rise away on the last trailing swing,
 // although it still spans two foot placements. Clear its rim earlier.
 const advance=smooth(t,.24,1),up=smooth(t,0,j===n-2?.43:.69)
 const y0=min(n,max(0,j+1)),y1=min(n,max(0,j+3))
 const lift=rise*.26*smooth(t,0,.28)*(1-smooth(t,.68,1))
 // Project the actual shoe onto the uphill axis (heel first downstairs).
 const a=gx*scaleX,b=gz*scale
 const toe=sn*a+cs*b
 const clear=.035+abs(cs*a-sn*b)*rig.halfSole+(toe>0?toe*rig.toe:-toe*rig.heel)
 const lateral=side*.094
 // Shorten the last pace on the deck so the trailing hip need not drop
 // suddenly to reach an imaginary extra tread on the landing.
 const mark=j+1+2*advance
 const shift=mark*going-clear-d-gx*lateral-min(1,max(0,mark-n))*going*.78
 ankle.stepX=(lateral+gx*shift)/scaleX
 ankle.stepZ=gz*shift/scale
 ankle.stepLift=lift/scale
 ankle.stepY=(base+(y0+(y1-y0)*up)*rise)/scale
}
