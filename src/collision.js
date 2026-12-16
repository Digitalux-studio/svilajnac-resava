import {parkedKey,pumpOwner,bust27,stands27,tractor27} from './cityIndex27.js'
import {terraceBlocks27} from './maraTerrace27.js'
import {frontBlocks18} from './front18.js'
import {nisBlocks18} from './nis18.js'
import {roadBlocks18} from './petra18.js'
import {courtBlocks16} from './courts16.js'
import {fenceBlocks16} from './fence16.js'
import {campusBlocks16} from './schoolYard16.js'
import {topParkBlocks15} from './topoljarPark15.js'
import {quayBridgeBlocks17} from './quayBridge17.js'
import {quayBlocks17} from './quaySite17.js'
import {bridgeBlocks14} from './resava14.js'
import {parkBlocks15} from './park15.js'
import {postBarriers14} from './postaSolids14.js'
import {dinoSolids13} from './dinoSolids13.js'
import {gateSolids} from './porta9.js'
import {flowers,market,bakery,tables7} from './streets6.js'
import {yard} from './yard.js'
import {byBuilding} from './retail.js'
import {fittings} from './promenade.js'
import pumpLots from './pump-lots.json'
import pumpBarriers from './pump-barriers.json'
import {stationBlocks} from './station.js'
import {data,along,keyAt,size,nearest} from './layout.js'
const {cos,sin,atan2,hypot,floor}=Math
function rectangle(f,x,z){
 const [a,b,c,d,e,g,u,v]=f
 return hypot((a+e)/2-x,(b+g)/2-z)<.02 && hypot((c+u)/2-x,(d+v)/2-z)<.02 &&
   Math.abs((c-a)*(e-c)+(d-b)*(g-d))<.02*hypot(c-a,d-b)
}
export function blocks(){
 const grid=new Map()
 let owner
 function add(x,z,w,d,h,a=0){
   if(!Number.isFinite(x+z+w+d+h+a)||w<.01||d<.01)return
   const k=keyAt(x,z)
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push({x,z,w,d,h,a,owner})
 }
 function line(x,z,u,v,w=.21,h=10){
   const l=hypot(u-x,v-z),q=Math.max(1,Math.ceil(l/100)),a=atan2(z-v,u-x)
   for(let i=0;i<q;i++)add(x+(u-x)*(i+.5)/q,z+(v-z)*(i+.5)/q,l/q+.075,w,h,a)
 }
 function local([x,z,w,d,a],right,front,width,depth,height,rot=0){
  add(x+right*cos(a)+front*sin(a),z-right*sin(a)+front*cos(a),width,depth,height,a+rot)
 }
 for(let [id,x,z,f,k,levels] of data.buildings){
  if(id===1082292215||pumpLots.includes(id)||id===398033592)continue
  owner=id
  const h=id===397300819?8.0:id===397313711?7.16:id===397300820?10.47:id===397316542?12.75:k==='industrial'?6.1:3.1*levels+.8
  if(f.length===8&&!byBuilding.has(id)&&rectangle(f,x,z)){
   let [a,b,c,d,e,g]=f
   add(x,z,hypot(c-a,b-d),hypot(e-c,g-d),h,atan2(b-d,c-a))
  }else{
   along(f,(a,b,c,d)=>line(a,b,c,d,.16,h))
   line(f.at(-2),f.at(-1),f[0],f[1],.16,h)
  }
 }
 owner=undefined
 add(625.08,1393.82,32.8,.22,1.39,-.5216)
 for(const b of bridgeBlocks14)add(...b)
 for(const b of [...quayBlocks17,...quayBridgeBlocks17])add(...b)
 function owned(key,b){owner=key;add(...b);owner=undefined}
 for(const [i,b] of parkBlocks15.entries())owned(i===0?'kolo':undefined,b)
 for(const [i,b] of topParkBlocks15.entries())owned(i<3?'memorial':undefined,b)
 for(const b of [...courtBlocks16,...fenceBlocks16,...campusBlocks16])owned(b===bust27?'bust':undefined,b)
 for(const [i,b] of postBarriers14.entries())owned(i<2?'kiosk':i>=4?397300819:undefined,b)
 for(const [i,o] of dinoSolids13.entries())owned(i<5?'dinoGate':undefined,o)
 for(const b of fittings)add(...b)
 for(const [i,b] of pumpBarriers.entries())owned(pumpOwner(i),b)
 for(const [i,b] of stationBlocks.entries())owned(i<2?'coach'+i:397304220,b)
 for(const [x,z,w,d,a] of [[-333.51,204.92,49.22,25.48,-.7452],[-339.245,238.25,21.44,11.94,-.708],[-367.45,210.98,9.32,9.07,-.772]])add(x,z,w,d,1.55,a)
 const lm=data.landmarks
 for(const [k,p] of Object.entries(lm)){
  if(k==='fuel'){
    for(const b of nisBlocks18)owned(1082292215,b)
    for(const b of frontBlocks18)owned(398398977,b)
    for(const b of roadBlocks18)add(...b)
  }else if(k!=='fountain'){
    owner=k
    local(p,0,0,p[2],p[3],({church:13,stevan:4,mary:6,prestige:20,dome:19,town:12,museum:8})[k])
    if(k==='museum'){local(p,-10.7,22,24,7,5);local(p,21,20,11,4,1.45)}
    if(k==='town')local(p,0,10.57,8.7,1.4,8)
    if(k==='prestige')for(const b of terraceBlocks27(p))local(p,...b)
    owner=undefined
  }
 }
 gateSolids(add)
 owned('jet',[84.86,449.96,4,4,.64])
 const stadium=data.soccer[0]
 owner=398033592
 for(const b of stands27)local(stadium,...b)
 owner=undefined
 for(const f of data.waterblock)along(f,(x,z,u,v)=>line(x,z,u,v,.31,3.4))
 const [x,z,u,v]=data.bounds
 line(x,z,u,z,.84,40);line(x,z,x,v,.84,40);line(x,v,u,v,.84,40);line(u,z,u,v,.84,40)
 for(const [x,z,h,k] of data.plants)if(k<3&&h>3.9)add(x,z,.32,.32,h*.52)
 for(let j=0;j<data.props.length;j++){
   const [x,z,a,k,w]=data.props[j]
   const gate=k==='wall'&&yard(j,x,z,a,w)
   if(gate){
     for(const [u,v,n] of gate.sections)add(u,v,n,.24,1.26,a)
     for(const offset of [gate.left,gate.right])add(x+cos(a)*offset,z-sin(a)*offset,.245,.31,1.39,a)
   }else if(k==='wall'||k==='rail')add(x,z,w,.19,k==='rail'?2.2:1.03,a)
   if(k==='lamp'||k==='pole'||k==='lantern')add(x,z,.17,.17,4.3)
   if(k==='bench'||k==='bus')add(x,z,k==='bench'?1.75:3.1,.51,.85,a)
 }
 for(const t of tables7)add(...bakery(t,.88),1.98,1.07,1.01,bakery.yaw)
 add(...flowers(8.44,6.37),9.94,3.26,1.08,flowers.yaw)
 add(...market(1.331,7.99),.137,.137,2.98,market.yaw)
 add(...market(35.06,6.48),2.37,1.21,.81,market.yaw)
 for(const [i,[x,z,a]] of data.parked.entries())owned(parkedKey(i),[x,z,1.78,4.1,1.41,a])
 owned('tractor',tractor27)
 return grid
}
// Maintain physics within a moving window. The strips overlap the visible play area beyond any query length.
export class NearbySolids{
 constructor(grid,add,remove){
  this.grid=grid;this.add=add;this.remove=remove;this.active=new Map()
  this.owners=new Map();this.handles=new Map();this.damage=null;this.fallen=0
  this.cuts=new Map();this.stamp=0;this.bounds=new WeakMap()
 }
 releaseCut(key){
   const old=this.cuts.get(key)
   if(!old)return
   for(const c of old.pieces){
     this.handles.delete(c.handle);this.remove(c)
   }
   this.cuts.delete(key)
 }
 section(plan){
   const {item:a}=plan,key=a.key
   const owners=this.owners.get(key)
   if(!owners?.size||this.cuts.get(key)?.plan===plan||plan.rooms.profile.open)return
   this.releaseCut(key)
   const pieces=[]
   this.cuts.set(key,{plan,pieces})
   for(const body of owners)this.open(body,a)
   for(const w of [...plan.walls,...plan.rooms.solids]){
     const c=this.add(w.x,w.z,w.w,w.d,w.h,w.a,w.base)
     this.handles.set(c.handle,key);pieces.push(c)
   }
 }
 open(body,a){
   // An adjoining terrace, pump or canopy has its own bounds. Keep those
   // solid instead of deleting the entire parcel on the first wall hit.
   const b=this.bounds.get(body)
   if(a.annexes?.some(o=>Math.abs(b.x-o.x)<.14&&Math.abs(b.z-o.z)<.14))return
   body.setEnabled(false)
 }
 setDamage(next){
  if(this.damage!==next){
    if(this.fallen||this.cuts.size)for(const bodies of this.owners.values())for(const c of bodies)c.setEnabled(true)
    for(const key of this.cuts.keys())this.releaseCut(key)
    this.damage=next;this.fallen=this.stamp=0
  }
  if(!next)return
  if(next.holes?.size)this.stamp=next.changesAfter(this.stamp,id=>{
    const plan=next.holes.get(id)
    if(plan)this.section(plan)
  })
  while(this.fallen<next.fallen.length){
    const {key,kind}=next.fallen[this.fallen++]
    this.releaseCut(key)
    // A burnt shell keeps the same fixed footprint as a disabled
    // driveable car. Only cleared non-vehicle lots become passable.
    if(kind===2)continue
    const active=this.owners.get(key)
    if(active)for(const c of active)c.setEnabled(false)
  }
 }
 track(b){
   const body=this.add(b.x,b.z,b.w,b.d,b.h,b.a)
   if(b.owner!==undefined){
     let owners=this.owners.get(b.owner)
     if(!owners)this.owners.set(b.owner,owners=new Set())
     owners.add(body);this.handles.set(body.handle,b.owner)
     this.bounds.set(body,b)
     if(this.damage&&!this.damage.intact(b.owner)){
       const lot=this.damage.items[this.damage.lookup.get(b.owner)]
       if(lot.kind!==2)body.setEnabled(false)
     }else if(this.damage?.holes?.size){
       const plan=this.damage.holes.get(this.damage.lookup.get(b.owner))
       if(plan){
         if(this.cuts.has(b.owner))this.open(body,plan.item)
         else this.section(plan)
       }
     }
   }
   return body
 }
 forget(body){
   const owner=this.handles.get(body.handle)
   if(owner!==undefined){
     const s=this.owners.get(owner)
     s.delete(body)
     if(!s.size){this.owners.delete(owner);this.releaseCut(owner)}
     this.handles.delete(body.handle)
   }
   this.remove(body)
 }
 sync(x,z){
  const i=floor(x/size),j=floor(z/size)
  if(this.i===i&&this.j===j)return false
  this.i=i;this.j=j
  const want=new Set()
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)want.add(a+','+b)
  for(let [key,bag] of this.active)if(!want.has(key)){
    for(let body of bag)this.forget(body)
    this.active.delete(key)
  }
  for(let key of want)if(!this.active.has(key)){
    this.active.set(key,(this.grid.get(key)||[]).map(b=>this.track(b)))
  }
  return true
 }
}
