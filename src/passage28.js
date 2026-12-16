// Shared by the fixed player step and multiplayer. The building hint is
// never an arrival instruction. Every traverse must include a real open
// threshold, and the only way to change storeys is to follow a flight.
import {inside27} from './cityIndex27.js'
import {stairAt28} from './stairs28.js'
import {touches27} from './roomTour27.js'
import {layout28} from './interior28.js'
const {abs,max,min,hypot,ceil}=Math
export const sillReach28=.64
// Ground floor plus the same toe clearance as obstacles27. Headroom
// depends on the whole opening, including adjacent cuts and the door.
export const groundCut28=cut=>cut.low<=.105+.036
export function doorGap28(g,x,z,r=.215){
 const dx=x-g.x,dz=z-g.z
 const s=dx*g.nx+dz*g.nz
 return s<=sillReach28&&s>=-.38&&abs(dx*g.u+dz*g.v)<g.width*.5-r-.016
}
export function gapAt28(plan,x,z,r=.215){
 for(const d of plan.doors28)if(doorGap28(d,x,z,r))return d
 // A break can extend around a corner or meet a doorway. Project onto
 // every nearby facade, not just the one nearest the centre of the cut.
 // The collision boxes include every surviving strip from feet to head
 // and both jambs. A few point samples can miss a narrow lip or lintel.
 for(const cut of plan.cuts){
   if(!groundCut28(cut)||abs(cut.x-x)>3.4||abs(cut.z-z)>3.4)continue
   const part=plan.sections(0)[0]
   let gate,best=Infinity
   for(const e of part.rooms.edges){
     const dx=x-e.x,dz=z-e.z,s=dx*e.nx+dz*e.nz
     if(s>sillReach28||s<-.38)continue
     const t=dx*e.u+dz*e.v,over=t-min(e.len,max(0,t))
     // Use the nearest point on the segment. At a missing corner a
     // projection can be past both ends, even after rounding by 1 mm.
     const d=s*s+over*over
     if(d>sillReach28*sillReach28||d>=best)continue
     const u=x-(s+.095)*e.nx-over*e.u,v=z-(s+.095)*e.nz-over*e.v
     if(!touches27(part.blocks,u,v,r)){gate=e;best=d}
   }
   return gate
 }
}
function normalRail(plan,f,x,z,n){
 if(!n)return
 for(const s of plan.flights){
   if(s.floor!==f&&s.floor+1!==f)continue
   const r=s.well,dx=x-r.x,dz=z-r.z
   const off=abs(dx*r.u+dz*r.v),t=dz*r.u-dx*r.v+r.b
   if(off>r.a+.4||t<-.4||t>2*r.b+.4)continue
   const side=min(abs(off-r.a),s.straight?Infinity:off)
   const end=min(abs(t),abs(t-2*r.b),s.straight?Infinity:abs(t-s.run))
   n.x=side<end?r.u:-r.v;n.z=side<end?r.v:r.u
   return
 }
}
// The first ~60 cm of the outside threshold are also checked against
// the detailed room, before a capsule meets the broad street collider.
export function footStep28(plan,state,x,z,slop=0,n){
 const f=state?.floor??0,k=state?.wing??0
 let part=plan.sections(f)[k]
 if(!part)return false
 const r=part.radius-slop
 const inside=inside27(part.volume.f,x,z)
 let gate
 if(!inside){
   if(f!==0)return false
   gate=gapAt28(plan,x,z,r)
   if(!gate){
     if(!state){
       // The broad street collider can miss a low lintel. At a broken
       // wall keep the visitor outside until the whole capsule fits.
       if(plan.cuts.length&&touches27(part.blocks,x,z,r,n))return false
       return null
     }
     // The exterior controller is ready to take the capsule back.
     if(!inside27(part.volume.f,x,z,.397))return null
     if(n)for(const d of plan.doors28){
       if(abs(d.x-x)+abs(d.z-z)<1.82){n.x=d.u;n.z=d.v;break}
     }
     return false
   }
 }else if(!state&&!gapAt28(plan,x,z,r))return false
 const step=plan.flights.length?stairAt28(plan.flights,f,x,z,r,state?.height??.105):null
 if(step===false){normalRail(plan,f,x,z,n);return false}
 const floor=step?.floor??f
 const wing=step?(floor===step.s.floor?step.s.wing:step.s.upperWing):k
 if(floor!==f||wing!==k){
   part=plan.sections(floor)[wing]
   if(!part||!inside27(part.volume.f,x,z))return false
 }
 if(touches27(part.blocks,x,z,r,n))return false
 let height=step?.y??part.lo
 if(gate){
   // A short sloping stone sill joins the finished floor to the sidewalk.
   const dx=x-gate.x,dz=z-gate.z,s=dx*gate.nx+dz*gate.nz
   const u=dx*gate.u+dz*gate.v
   const depth=gate.len?hypot(s,max(0,-u,u-gate.len)):s
   const t=max(0,min(1,depth/.55))
   height*=1-t*t*(3-2*t)
 }
 if(state&&abs(state.height-height)>.275+slop)return false
 return {id:plan.item.id,floor,wing,height,onStair:!!step}
}

export function passage28(structures,a,from,to,inside=null,slop=0,active=null){
 if(!a||a.kind||structures?.hp?.[a.id]===0||inside&&inside.id!==a.id||
    !from||!to||!Number.isFinite(from.x+from.z+to.x+to.z))return false
 const dx=to.x-from.x,dz=to.z-from.z,len=hypot(dx,dz)
 if(len>28||!Number.isFinite(slop)||slop<0||slop>.02)return false
 const {l,r,t,b}=a.extent||a
 if(!inside&&(max(from.x,to.x)<l-.7||min(from.x,to.x)>r+.7||max(from.z,to.z)<t-.7||min(from.z,to.z)>b+.7))return null
 const damage=structures?.holes?.get(a.id)
 const plan=active&&active.item===a&&active.damage===damage?active:layout28(a,damage)
 if(!plan)return false
 let state=inside
 const n=max(1,ceil(len/.056))
 for(let j=1;j<=n;j++){
   const s=j/n
   const next=footStep28(plan,state,from.x+dx*s,from.z+dz*s,slop)
   if(next===false)return false
   state=next
 }
 return state
}
