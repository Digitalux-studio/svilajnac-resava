// Occupants of the same lot share its current thresholds. Records belong
// to one match. The immutable layout can be shared between matches, but
// an open door or a disconnected occupant can never leak between them.
import {layout28} from './interior28.js'
import {leafPose28,leafAmount28,missingDoor28,light28,leafHeight28,leafBase28} from './doorGlass28.js'
import {paneOffset28} from './paneOffsets28.js'
export function nearHinge28(d,p,confirmed=false){
 return leafAmount28(d,p,confirmed)>0
}
function turn28(d,group){
 let amount=0
 for(const [p,floor] of group.members){
   if(floor||p.hp===0||p.driving)continue
   amount=Math.max(amount,leafAmount28(d,p,true))
   if(amount===1)break
 }
 return amount
}
// An open threshold no longer blocks the view down the hallway. Its
// actual moving timber leaf and glass stay in the same coordinate space.
function leafHit(group,o,dir,limit,glass,wall){
 const plan=group.layout
 if(!plan?.doors28.length)return wall
 const y=o.y??1.3,dy=dir.y||0,top=plan.doorTop
 let hit=wall
 if(hit)limit=Math.min(limit,hit.distance)
 if(Math.min(y,y+dy*limit)>top||Math.max(y,y+dy*limit)<leafBase28)return hit
 const doors=plan.doors28
 for(let i=0;i<doors.length;i++){
   const d=doors[i],amount=turn28(d,group)
   // The closed light is already part of the static wall query.
   if(!amount||missingDoor28(d,plan.cuts))continue
   const q=leafPose28(d,amount)
   const den=dir.x*q.nx+dir.z*q.nz
   if(Math.abs(den)<1e-7)continue
   const s=((q.x-o.x)*q.nx+(q.z-o.z)*q.nz)/den
   if(s<.001||s>limit)continue
   const x=(o.x+s*dir.x-q.x)*q.u+(o.z+s*dir.z-q.z)*q.v
   const u=x/d.width,v=(y+s*dy-leafBase28)/leafHeight28(plan.profile.tops[1])
   if(u<0||u>1||v<0||v>1)continue
   const sign=den<0?1:-1
   const item=plan.item
   let slot
   if(u>=light28.left&&u<=light28.right&&v>=light28.bottom&&v<=light28.top){
     // Entrance lights are the final slots, in door order.
     slot=paneOffset28(item.id+1)-paneOffset28(item.id)-doors.length+i
     if(glass.has(item.id,slot))continue
   }
   hit={item,distance:s,normal:{x:q.nx*sign,y:0,z:q.nz*sign}}
   if(slot!==undefined)hit.pane28=slot
   limit=s
 }
 return hit
}

export function occupancy28(items,hp,holes){
 const byActor=new WeakMap(),groups=new Map()
 // An outside approach only supplies the lot. Fetch its layout on the
 // first geometry query, once for the whole group, not for each arrival.
 function set(actor,state,known,porch){
   const id=state?.id??porch??known?.item.id
   let old=byActor.get(actor)
   if(old&&(old.id!==id||!hp[id])){
     if(old.group.members.delete(actor)&&!old.group.members.size)groups.delete(old.id)
     byActor.delete(actor);old=null
   }
   if(id==null||!hp[id])return
   if(!old){
     let group=groups.get(id)
     if(!group){
       group={members:new Map(),layout:null}
       groups.set(id,group)
     }
     old={id,group};byActor.set(actor,old)
   }
   old.group.members.set(actor,state?.floor||0)
   if(known&&known.item.id===id)old.group.layout=known
 }
 function at(id){
   const group=groups.get(id)
   if(!group||!hp[id])return
   const damage=holes.get(id)
   if(!group.layout||group.layout.damage!==damage)group.layout=layout28(items[id],damage)
   return group
 }
 // Sparse glass damage can expose a room with nobody standing in it.
 // Resolve its partitions only when a query actually reaches that lot.
 const interior=id=>layout28(items[id],holes.get(id))
 return {set,at,interior,leafHit,get count(){return groups.size}}
}
export function openDoor28(group,x,y,z){
 const plan=group.layout
 if(!plan||y<.065||y>plan.doorTop)return false
 for(const d of plan.doors28){
   const dx=x-d.x,dz=z-d.z
   if(Math.abs(dx*d.nx+dz*d.nz)>.39||Math.abs(dx*d.u+dz*d.v)>d.width*.5)continue
   // Remote poses interpolate toward the latest received coordinates.
   // The shared threshold uses those coordinates even during interpolation.
   if(turn28(d,group)>0)return true
 }
 return false
}
