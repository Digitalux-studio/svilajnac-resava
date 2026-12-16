import {data,keyAt} from './layout.js'
const {abs,cos,sin,min,max}=Math
// A car owns its own four crush zones. Parking, towing and changing drivers
// preserve them; starting a new run clears them together with parked props.
export function resetDamage12(g){
  g.parkingDamage=new Map()
  for(const c of g.cars){c.damage=0;c.dents=null;c.damageAt=-1;c.collision27=null}
}
function impactPanel(c,worldX,worldZ){
  const angle=c.angle??c.yaw??0,a=cos(angle),b=sin(angle)
  const dx=worldX-c.x,dz=worldZ-c.z,x=dx*a-dz*b,z=dx*b+dz*a
  return abs(x)*2.13>abs(z)?x<0?0:1:z<0?2:3
}
export function applyDamage12(c,amount,worldX,worldZ,panel){
  if(!c||!(amount>0))return
  // The optional contact panel controls the visible dent only. Older
  // clients and invalid hints retain the original world-space fallback.
  const zone=Number.isInteger(panel)&&panel>=0&&panel<=3?panel:impactPanel(c,worldX,worldZ)
  const dents=c.dents||=[0,0,0,0]
  dents[zone]=min(1,dents[zone]+amount*1.96)
  c.damage=min(1,(c.damage||0)+amount)
}
function parked(g,body){
  const e=body.shape?.halfExtents
  if(!e||abs(e.x-.89)>.001||abs(e.z-2.05)>.001)return
  const {x,z}=body.translation()
  const index=data.parked.findIndex(([u,v])=>abs(x-u)<.003&&abs(z-v)<.003)
  if(index<0)return
  if(!g.parkingDamage.has(index)){
    const [px,pz,angle]=data.parked[index]
    g.parkingDamage.set(index,{x:px,z:pz,angle,tile:keyAt(px,pz),damage:0})
  }
  return g.parkingDamage.get(index)
}
export function impactDamage12(g,c,speed,dx,dz){
  // A resting bumper, repeated sliding contacts and low-speed parking
  // corrections do not accumulate a new crash on every physics step.
  if(speed<1.75||g.t-c.damageAt<.34)return
  const contacts=g.controller.numComputedCollisions()
  if(!contacts)return
  const hit=g.controller.computedCollision(0)
  const collider=hit?.collider
  if(!collider)return
  let other=g.cars.find(v=>v!==c&&v.body.handle===collider.handle)
  if(!other)other=g.trafficModel.vehicleFor(collider)||g.disaster?.vehicles?.find(v=>v.body?.handle===collider.handle)||(!g.disaster&&parked(g,collider))
  // A wreck is a fixed obstacle. A fresh collision can dent the moving
  // car but must not update the wreck or queue another hit on that lot.
  if(g.disaster&&other?.damage>=1)other=null
  const len=Math.hypot(dx,dz)||1
  const x=hit.witness1?.x??c.x+dx/len,z=hit.witness1?.z??c.z+dz/len
  const severity=min(.72,.042+(speed-1.75)*.034)
  c.damageAt=g.t
  const city=g.disaster?.structures
  const id=city?.lookup.get(g.solids.handles.get(collider.handle))
  const lot=id!=null&&city.hp[id]?id:undefined
  if(g.disaster?.online){
    // Report a contact once. Both cars, including the locally driven car,
    // keep the same confirmed dents until the host applies the collision.
    c.collision27={impact:severity,panel:impactPanel(c,x,z),lot,other:other?g.cars.indexOf(other):-1}
    return
  }
  applyDamage12(c,severity,x,z)
  if(lot!=null)city.contact(lot,c,severity)
  if(other){
    applyDamage12(other,severity*.92,x,z)
  }
}
