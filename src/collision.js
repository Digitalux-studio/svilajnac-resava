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
 function add(x,z,w,d,h,a=0){
   if(!Number.isFinite(x+z+w+d+h+a)||w<.01||d<.01)return
   const k=keyAt(x,z)
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push({x,z,w,d,h,a})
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
  const h=id===397300819?8.0:id===397313711?7.16:id===397300820?10.47:id===397316542?12.75:k==='industrial'?6.1:3.1*levels+.8
  if(f.length===8&&!byBuilding.has(id)&&rectangle(f,x,z)){
   let [a,b,c,d,e,g]=f
   add(x,z,hypot(c-a,b-d),hypot(e-c,g-d),h,atan2(b-d,c-a))
  }else{
   along(f,(a,b,c,d)=>line(a,b,c,d,.16,h))
   line(f.at(-2),f.at(-1),f[0],f[1],.16,h)
  }
 }
 add(625.08,1393.82,32.8,.22,1.39,-.5216)
 for(const b of bridgeBlocks14)add(...b)
 for(const b of [...quayBlocks17,...quayBridgeBlocks17])add(...b)
 for(const b of parkBlocks15)add(...b)
 for(const b of topParkBlocks15)add(...b)
 for(const b of [...courtBlocks16,...fenceBlocks16,...campusBlocks16])add(...b)
 for(const b of postBarriers14)add(...b)
 for(const o of dinoSolids13)add(...o)
 for(const b of fittings)add(...b)
 for(const b of pumpBarriers)add(...b)
 for(const b of stationBlocks)add(...b)
 for(const [x,z,w,d,a] of [[-333.51,204.92,49.22,25.48,-.7452],[-339.245,238.25,21.44,11.94,-.708],[-367.45,210.98,9.32,9.07,-.772]])add(x,z,w,d,1.55,a)
 const lm=data.landmarks
 for(const [k,p] of Object.entries(lm)){
  if(k==='fuel'){
    for(const b of [...nisBlocks18,...frontBlocks18,...roadBlocks18])add(...b)
  }else if(k!=='fountain'){
    local(p,0,0,p[2],p[3],({church:13,stevan:4,mary:6,prestige:20,dome:19,town:12,museum:8})[k])
    if(k==='museum'){local(p,-10.7,22,24,7,5);local(p,21,20,11,4,1.45)}
    if(k==='town')local(p,0,10.57,8.7,1.4,8)
  }
 }
 gateSolids(add)
 add(84.86,449.96,4,4,.64)
 const stadium=data.soccer[0]
 for(let a of [[-57.45,-10.5,9.85,51.6,5.8],[-63.5,-28,2.45,16.6,4.9],[-49.86,-10.5,5.3,47.6,1.7],[-37.2,-7,.7,6.4,.66],[-37.2,7,.7,6.4,.66],[0,52.68,7.48,2.04,2.44],[0,-52.68,7.48,2.04,2.44]])local(stadium,...a)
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
 for(const [x,z,a] of data.parked)add(x,z,1.78,4.1,1.41,a)
 return grid
}
// Maintain physics within a moving window. The strips overlap the visible play area beyond any query length.
export class NearbySolids{
 constructor(grid,add,remove){
  this.grid=grid;this.add=add;this.remove=remove;this.active=new Map()
 }
 sync(x,z){
  const i=floor(x/size),j=floor(z/size)
  if(this.i===i&&this.j===j)return false
  this.i=i;this.j=j
  const want=new Set()
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)want.add(a+','+b)
  for(let [key,bag] of this.active)if(!want.has(key)){
    for(let body of bag)this.remove(body)
    this.active.delete(key)
  }
  for(let key of want)if(!this.active.has(key)){
    this.active.set(key,(this.grid.get(key)||[]).map(b=>this.add(b.x,b.z,b.w,b.d,b.h,b.a)))
  }
  return true
 }
}
