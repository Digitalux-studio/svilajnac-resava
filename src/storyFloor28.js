import {town27} from './cityIndex27.js'
import {layout28} from './interior28.js'
import {footStep28} from './passage28.js'
import {entranceView28} from './doorView28.js'

export function storyPosition28(g){
 const {x,z,angle,pitch}=g.p,position={x,z,angle,car:!!g.driving}
 const s=g.walk28?.inside
 if(s&&!position.car){
   // Parcel IDs depend on map order. Only the original key survives a rebuild.
   const {key}=town27().items[s.id]
   position.room28={key,floor:s.floor,wing:s.wing,height:s.height,pitch}
 }
 return position
}

function stand28(g,plan,{x,z,angle,room28}){
 const {floor,wing,height,pitch}=room28
 if(!Number.isInteger(floor)||floor<0||floor>=plan.profile.floors||
    !Number.isInteger(wing)||wing<0||!Number.isFinite(height))return false
 // The previous height disambiguates stacked flights. Recompute support,
 // walls, furniture and rails before placing either the eye or the capsule.
 const s=footStep28(plan,{floor,wing,height},x,z)
 if(!s||s.floor!==floor||s.wing!==wing||Math.abs(s.height-height)>.0001)return false
 if(g.solids.sync(x,z))g.world.step()
 // Only this house's broad street collider is superseded by the room.
 if(g.world.intersectionWithShape({x,y:.86+s.height,z},{x:0,y:0,z:0,w:1},
    g.human.shape,undefined,undefined,g.human,undefined,
    body=>g.solids.handles.get(body.handle)!==plan.item.key))return false
 g.jump=g.lift=g.sway=g.onFootSpeed=g.orbit=g.orbitY=0
 g.jumpBuffered=false
 Object.assign(g.p,{x,z,angle,y:1.68+s.height,pitch:Number.isFinite(pitch)&&pitch>=-1.24&&pitch<=1.26?pitch:0})
 g.walk28.restore(s)
 g.syncPlayer()
 g.world.step()
 g.emit('travel',plan.item)
 return true
}

export function resumeRoom28(g,position){
 if(!position.room28||position.car!==false||g.driving||!g.walk28)return false
 const city=town27(),item=city.items[city.lookup.get(position.room28.key)]
 if(!item||item.kind)return false
 const {x,z}=position,{l,r,t,b}=item.extent||item
 if(x<l-.7||x>r+.7||z<t-.7||z>b+.7)return false
 const plan=layout28(item)
 // For an obsolete floor or a blocked landing, prefer this house's street
 // entrance before applying the standard safe street / home recovery.
 return !!plan&&(stand28(g,plan,position)||g.visit(entranceView28(item,2)))
}
