// Shared geometry is read-only. Each room stores HP and the last contact.
// IDs are compact indices in a fixed order, never scene graph or physics IDs.
import {data} from './layout.js'
import {void27,wallBlocked27,roomTrace27,stairOpening28} from './breach27.js'
import {panelHit28,panelBacking28} from './panelPlane28.js'
import {hasPanels28} from './paneOffsets28.js'
import {paneAt28,otherGlass28} from './glazing28.js'
import {wings27} from './wings27.js'
import {eaves27,profile27} from './floorPlan27.js'
import {pile27} from './pile27.js'
import {stationBlocks} from './station.js'
import {campusBlocks16} from './schoolYard16.js'
import {parkBlocks15} from './park15.js'
import {topParkBlocks15} from './topoljarPark15.js'
import {postBarriers14} from './postaSolids14.js'
import {dinoSolids13} from './dinoSolids13.js'
import pumpBarriers from './pump-barriers.json'
import {nisBlocks18} from './nis18.js'
import {frontBlocks18} from './front18.js'
import {fuelPlans} from './fuelPlans27.js'
import {terraceBlocks27} from './maraTerrace27.js'

const {floor,cos,sin,abs,hypot,min,max}=Math
const heights=new Map([[397300819,9.33],[397300820,11.3],[397313711,7.16],[397316542,12.75],
 [397317276,11.5],[397298367,13.7],[397308934,13.2],[397308359,11.1],[397369133,8.8],[397304220,7.6],
 [397367009,5.6],[397475612,12.9],[1082292215,4.7],[398033592,5.8]])
// The original school mesh is centred on its chassis. The larger rear
// tyres put the centre of its full envelope 72.5 mm farther back.
export const tractorOffset27=.0725
const tractorHeading=Math.PI/2-.55
export const tractor27=[-158.9+sin(tractorHeading)*tractorOffset27,589.5+cos(tractorHeading)*tractorOffset27,1.59,2.88,2.25,tractorHeading]
export const parkedKey=i=>'parked'+i
export const pumps27=[1387813188,-4425,397659707,1097238029,'pump4',1387813937]
export const pumpOwner=i=>i<3?pumps27[0]:i<7?-4425:i===7?-4796:i<11?pumps27[2]:i<16?pumps27[3]:i<19?'pump4':pumps27[5]
export const kiosk27=postBarriers14[0]
export const bust27=campusBlocks16.find(a=>a[4]===1.96)
export const stands27=[[-57.45,-10.5,9.85,51.6,5.8],[-63.5,-28,2.45,16.6,4.9],[-49.86,-10.5,5.3,47.6,1.7],[-37.2,-7,.7,6.4,.66],[-37.2,7,.7,6.4,.66],[0,52.68,7.48,2.04,2.44],[0,-52.68,7.48,2.04,2.44]]
const cell=24,cellKey=(i,j)=>i*65536+j
let shared
export function box27(x,z,w,d,h,a=0){
 const c=cos(a)*w/2,s=-sin(a)*w/2,p=sin(a)*d/2,q=cos(a)*d/2
 return [x-c-p,z-s-q,x+c-p,z+s-q,x+c+p,z+s+q,x-c+p,z-s+q]
}
// The pump lot includes open traffic lanes. Use the shop's real wall
// coordinates and treat roofs, signs and dispensers as separate volumes.
export const shopBody=new Map()
for(const s of fuelPlans){
 const key=s.lots[0]??'pump4'
 for(const [k,source] of [[key,s.shop],[s.lots[1],s.garage]])if(source){
   const [u,v,w,d,a]=source,c=cos(s.a),t=sin(s.a)
   const height=s.garage===source?5.46:s.brand==='ND'?7.31:w>20?7.62:3.76
   shopBody.set(k,[s.x+c*u+t*v,s.z-t*u+c*v,w,d,height,s.a+a])
 }
}
shopBody.set(1082292215,[-813.38,198.48,14.24,11.60,4.31,-Math.PI/2])
export function nave27(x,z,a){
 const q=[[-5.34,-9.5],[-4.237,-9.5]]
 for(let i=0;i<8;i++){
   const t=(-7+2*i)*Math.PI/16
   q.push([4.32*sin(t),-9.32-4.32*cos(t)])
 }
 q.push([4.237,-9.5],[5.34,-9.5],[5.34,11.5],[3.282,11.5],[3.282,13.9315],[-3.282,13.9315],[-3.282,11.5],[-5.34,11.5])
 return q.flatMap(([u,v])=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)])
}
// Rooflines with a setback, several separate upper wings or a lower
// entrance. The first floor alone controls foot traffic and rubble.
const setbacks=new Set([397317276,397298367,397299564,397308359,1067912452,397369133,-4425,'dome'])
function stepped27(a){
 if(!setbacks.has(a.key))return
 const {tops,floors}=profile27(a),layers=[]
 let l=a.l,r=a.r,t=a.t,b=a.b
 for(let i=0;i<floors;i++){
   const loops=wings27(a,i)||[a.f]
   let last=i===floors-1
   for(const f of loops){
     let sx=0,sz=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
     for(let j=0;j<f.length;j+=2){
       left=min(left,f[j]);right=max(right,f[j]);top=min(top,f[j+1]);bottom=max(bottom,f[j+1])
       sx+=f[j];sz+=f[j+1]
     }
     l=min(l,left);r=max(r,right);t=min(t,top);b=max(b,bottom)
     layers.push({key:a.key,id:a.id,kind:0,index:i,l:left,r:right,t:top,b:bottom,
       x:2*sx/f.length,z:2*sz/f.length,bottom:i?tops[i]:0,h:last?a.h:tops[i+1],f})
   }
 }
 a.layers=layers
 a.extent={l,r,t,b,h:a.h}
}
export function town27(){
 if(shared)return shared
 const items=[],lookup=new Map(),grid=new Map()
 let slots=0
 function add(key,x,z,f,h,kind=0,a=0,secondary=false,bottom=0){
   if(!f||f.length<6||lookup.has(key)!==secondary)throw Error('Neispravna oznaka na mapi '+key)
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=0;i<f.length;i+=2){
     l=min(l,f[i]);r=max(r,f[i]);t=min(t,f[i+1]);b=max(b,f[i+1])
   }
   const id=secondary?lookup.get(key):items.length
   const o={id,key,slot:slots++,kind,x,z,h,a,f,l,r,t,b,w:r-l,d:b-t,bottom}
   if(!secondary){stepped27(o);lookup.set(key,id);items.push(o)}
   else {
     const main=items[id]
     main.annexes??=[]
     main.annexes.push(o)
     const extent=main.extent??={l:main.l,r:main.r,t:main.t,b:main.b,h:main.h}
     extent.l=min(extent.l,l);extent.r=max(extent.r,r);extent.t=min(extent.t,t);extent.b=max(extent.b,b);extent.h=max(extent.h,h)
   }
   // A canopy is above the drive, never a solid block across its lane.
   if(!secondary&&key===1097238029)o.bottom=4.65
   // Include the largest agent clearance at the edge of each spatial cell.
   for(let u=floor((l-1.6)/cell);u<=floor((r+1.6)/cell);u++)
   for(let v=floor((t-1.6)/cell);v<=floor((b+1.6)/cell);v++){
     const k=cellKey(u,v)
     let row=grid.get(k)
     if(!row)grid.set(k,row=[])
     row.push(o)
   }
 }
 function rect(key,b,k=0){add(key,b[0],b[1],box27(...b),b[4],k,b[5])}
 for(const [id,x,z,f,k,n,a] of data.buildings){
   if(shopBody.has(id))rect(id,shopBody.get(id))
   else{
     const h=heights.get(id)??(k==='industrial'?7.3:k==='shed'?3.6:n*3.1+1.54)
     add(id,x,z,f,max(h,eaves27(items.length,id)),0,a||0)
   }
 }
 const params={prestige:20,dome:19,church:24,museum:10,town:15,mary:6.8,stevan:5.8,fountain:.065}
 for(const [key,h] of Object.entries(params)){
   const [x,z,w,d,a]=data.landmarks[key]
   if(key==='church')add(key,x,z,nave27(x,z,a),11.28,0,a)
   else rect(key,[x,z,w,d,h,a],['mary','stevan','fountain'].includes(key)?1:0)
 }
 rect('jet',[84.86,449.96,4,4,1.5],1)
 rect('kolo',parkBlocks15[0],1)
 rect('memorial',topParkBlocks15[0],1)
 rect('bust',bust27,1)
 rect('kiosk',kiosk27)
 rect('dinoGate',dinoSolids13[0])
 rect('pump4',shopBody.get('pump4'))
 for(let i=0;i<2;i++)rect('coach'+i,stationBlocks[i],2)
 for(const [i,[x,z,a]] of data.parked.entries())rect(parkedKey(i),[x,z,1.78,4.1,1.49,a],2)
 rect('tractor',tractor27,2)
 // A single parcel can also own wings, a portico or an island outside
 // its primary footprint. Each volume has its own visit stamp, one shared HP.
 function extra(key,b,bottom=0){add(key,b[0],b[1],box27(...b),b[4],items[lookup.get(key)].kind,b[5],true,bottom)}
 function local(key,[x,z,,,angle],[u,v,w,d,h],bottom=0){
   extra(key,[x+u*cos(angle)+v*sin(angle),z-u*sin(angle)+v*cos(angle),w,d,h,angle],bottom)
 }
 for(const b of topParkBlocks15.slice(1,3))extra('memorial',b)
 for(const b of postBarriers14.slice(4))extra(397300819,b)
 extra('kiosk',postBarriers14[1])
 for(const b of dinoSolids13.slice(1,5))extra('dinoGate',b)
 for(const b of stationBlocks.slice(2))extra(397304220,b)
 for(const b of frontBlocks18)extra(398398977,b)
 // Preserve the original NIS shelf and counter solids; wall strips are
 // covered by the new shell, so must not bridge a new doorway.
 for(const [i,b] of nisBlocks18.entries())if(i<7||i>=12)extra(1082292215,b)
 local('church',data.landmarks.church,[0,10.64,5.962,5.962,24],8.18)
 extra(1082292215,[-835.94,196.72,12,20,5.51,0],4.56)
 for(const [i,b] of pumpBarriers.entries())if(![2,6,7,10,18,21].includes(i))extra(pumpOwner(i),b)
 for(const site of fuelPlans){
   const h=site.brand==='MOL'?4.86:site.brand==='DMB'?4.73:4.36
   for(const b of [site.roof,site.wing])if(b)local(site.lots[0]??'pump4',[site.x,site.z,0,0,site.a],[...b,h+.81],h-.19)
 }
 for(const b of stands27)local(398033592,data.soccer[0],b)
 local('museum',data.landmarks.museum,[-10.7,22,24,7,5])
 local('museum',data.landmarks.museum,[21,20,11,4,1.45])
 local('town',data.landmarks.town,[0,10.57,8.7,1.4,8])
 for(const b of terraceBlocks27(data.landmarks.prestige))local('prestige',data.landmarks.prestige,b)
 if(items.length>16384)throw Error('Previše objekata u ovoj verziji grada')
 return shared={items,lookup,grid,slots}
}
// Reuse the parcel grid. Walking streets should never scan the whole city.
export function nearLots28(x,z,r,out){
 const {items,grid}=town27()
 out.length=0
 for(let u=floor((x-r)/cell);u<=floor((x+r)/cell);u++)
 for(let v=floor((z-r)/cell);v<=floor((z+r)/cell);v++){
   const row=grid.get(cellKey(u,v))
   if(!row)continue
   for(const a of row){
     if(a.kind||items[a.id]!==a||x<a.l-r||x>a.r+r||z<a.t-r||z>a.b+r||out.includes(a))continue
     out.push(a)
   }
 }
 return out
}
// Exact polygon test also covers non-convex blocks and courtyards.
export function inside27(f,x,z,pad=0){
 let inside=false
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
   const ax=f[j],az=f[j+1],dx=f[i]-ax,dz=f[i+1]-az
   if((az>z)!==(f[i+1]>z)&&x<ax+dx*(z-az)/dz)inside=!inside
   if(pad>0){
     const u=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
     if((x-ax-dx*u)**2+(z-az-dz*u)**2<pad*pad)return true
   }
 }
 return inside
}
function hit27(a,o,d,limit,plan,group,openDoor,lot,glass,panels){
 if(a.layers){
   let closest
   for(const layer of a.layers){
     const hit=hit27(layer,o,d,limit,plan,group,openDoor,lot,glass,panels)
     if(hit&&hit.distance<limit){closest=hit;limit=hit.distance}
   }
   return plan&&roomTrace27(plan,o,d,limit,inside27)||closest
 }
 const f=a.f,y=o.y??1.3,dy=d.y||0
 let dist=limit,nx=0,nz=0,ny=0,found=false,pane28
 if(dy<-.00001&&y>=a.h){
   const t=(a.h-y)/dy
   if(t<=dist&&inside27(f,o.x+t*d.x,o.z+t*d.z)&&
      !(plan?.walk28&&a.index!=null&&stairOpening28(plan,a.index,o.x+t*d.x,o.z+t*d.z))&&
      !void27(plan,o.x+t*d.x,a.h,o.z+t*d.z)&&
      !(panels&&a.h===lot.h&&panelBacking28(a,panels,o,d,t,limit))){dist=t;ny=1;found=true}
 }
 if(a.bottom&&dy>.00001&&y<=a.bottom){
   const t=(a.bottom-y)/dy
   if(t<=dist&&inside27(f,o.x+t*d.x,o.z+t*d.z)&&!(plan?.walk28&&a.index>0&&stairOpening28(plan,a.index-1,o.x+t*d.x,o.z+t*d.z))&&!void27(plan,o.x+t*d.x,a.bottom,o.z+t*d.z)){dist=t;ny=-1;found=true}
 }
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
   const dx=f[i]-f[j],dz=f[i+1]-f[j+1],det=d.x*dz-d.z*dx
   if(abs(det)<1e-8)continue
   const x=f[j]-o.x,z=f[j+1]-o.z
   const s=(x*dz-z*dx)/det
   if(s<.001||s>dist||y+dy*s<(a.bottom||-.04))continue
   const above=y+dy*s>a.h
   if(above&&(!glass||a.kind||y+dy*s>a.h+12))continue
   const u=(x*d.z-z*d.x)/det
   if(u<0||u>1)continue
   if(plan&&void27(plan,o.x+s*d.x,y+dy*s,o.z+s*d.z))continue
   if(group&&openDoor(group,o.x+s*d.x,y+dy*s,o.z+s*d.z))continue
   // A glazed opening only changes a trace. The sill, drone exclusion
   // and the pedestrian/vehicle collision never disappear with a pane.
   let windowSlot
   if(glass&&!a.kind&&(lot===a||a.index!=null)){
     const slot=paneAt28(lot,o.x+s*d.x,y+dy*s,o.z+s*d.z,plan?.cuts)
     if(slot===-2||slot>=0&&glass.has(a.id,slot))continue
     if(slot>=0)windowSlot=slot
   }
   if(above&&windowSlot===undefined)continue
   if(panels&&windowSlot===undefined&&panelBacking28(a,panels,o,d,s,limit,dx,dz))continue
   const norm=(det>0?-1:1)/(hypot(dx,dz)||1)
   pane28=windowSlot;found=true;dist=s;nx=dz*norm;nz=-dx*norm;ny=0
 }
 const interior=plan&&a===plan.item&&roomTrace27(plan,o,d,dist,inside27)
 if(interior||!found)return interior||null
 const hit={item:a,distance:dist,normal:{x:nx,y:ny,z:nz}}
 if(pane28!=null)hit.pane28=pane28
 return hit
}
export function queries27(hp,{items,grid,slots},holes,occupants,openDoor,glass){
 const seen=new Uint32Array(slots)
 let token=0
 function blocked(x,z,pad=.35){
   const row=grid.get(cellKey(floor(x/cell),floor(z/cell)))
   if(row)for(const a of row){
     if(!(hp[a.id]||a.kind===2)||a.bottom>=1.8||a.h<=.1||x<a.l-pad-.1||x>a.r+pad+.1||z<a.t-pad-.1||z>a.b+pad+.1)continue
     const plan=holes?.get(a.id)
     if(plan&&plan.item===a&&!plan.rooms.profile.open&&plan.cuts.some(c=>c.low<.01&&c.high>1.71)){
       if(wallBlocked27(plan,x,z,pad))return true
     }else if(inside27(a.f,x,z,pad))return true
   }
   return false
 }
 function trace(o,d,limit,margin=0){
   if(!(limit>=0&&limit<=256&&margin>=0&&margin<=2&&Number.isFinite(o.x+o.z+d.x+d.z)&&abs(o.x)+abs(o.z)<=20000&&abs(d.x)+abs(d.z)<1.56))return null
   let best=null,far=limit+margin
   const ex=o.x+d.x*far,ez=o.z+d.z*far,x0=min(o.x,ex),x1=max(o.x,ex),z0=min(o.z,ez),z1=max(o.z,ez)
   token=(token+1)>>>0
   if(!token){token++;seen.fill(0)}
   for(let u=floor(x0/cell);u<=floor(x1/cell);u++)
   for(let v=floor(z0/cell);v<=floor(z1/cell);v++){
     const row=grid.get(cellKey(u,v))
     if(!row)continue
     for(let i=0;i<row.length;i++){
       const a=row[i],id=a.id
       if(!hp[id]||seen[a.slot]===token)continue
       const remote=glass&&items[id]===a&&hasPanels28(id)
       const pad=remote?1.6:0
       if(x0>a.r+pad||x1<a.l-pad||z0>a.b+pad||z1<a.t-pad)continue
       seen[a.slot]=token
       const group=occupants?.count?occupants.at(id):null
       const lot=items[id],primary=lot===a
       const broken=primary&&glass?.size&&glass.slots(id)?.size
       const plan=primary?(group?.layout||(broken&&occupants?.interior(id))||holes?.get(id)):null
       // Only the two clubhouse shells share the stadium windows. The
       // terraces, equipment and unrelated annexes stay solid.
       const club=glass&&!primary&&a.key===398033592&&(a===lot.annexes[0]||a===lot.annexes[1])
       const panels=remote||club?otherGlass28(lot):null
       // Adjoining buildings may share the very same wall. Test both
       // faces before resolving a numerical tie. The room we are leaving
       // owns the first surface, regardless of the order in the city grid.
       const adjacent=glass&&primary&&!a.kind&&best&&best.item!==lot&&!best.item.kind
       const range=adjacent?min(limit+margin,far+1e-7):far
       let hit=hit27(a,o,d,range,plan,primary&&group,openDoor,lot,glass,panels)
       if(remote)hit=panelHit28(a,panels,o,d,range,glass,hit)
       if(primary&&group&&glass)hit=occupants.leafHit?.(group,o,d,range,glass,hit)??hit
       if(!hit)continue
       if(adjacent&&abs(hit.distance-far)<=1e-7&&(hit.pane28!=null||best.pane28!=null)){
         const before=far-.0001,x=o.x+d.x*before,z=o.z+d.z*before
         const leaving=inside27(a.f,x,z),prior=inside27(best.item.f,x,z)
         if(prior&&!leaving||prior===leaving&&hit.distance>far)continue
       }else if(hit.distance>far)continue
       hit.item=lot;best=hit;far=hit.distance
     }
   }
   return best
 }
 function within(x,z,range,visit){
   const nearest=[]
   for(let i=floor((x-range)/cell);i<=floor((x+range)/cell);i++)
   for(let j=floor((z-range)/cell);j<=floor((z+range)/cell);j++){
     const row=grid.get(cellKey(i,j))
     if(row)for(const a of row)if(hp[a.id]&&x>=a.l-range&&x<=a.r+range&&z>=a.t-range&&z<=a.b+range&&!nearest.includes(items[a.id])&&inside27(a.f,x,z,range))nearest.push(items[a.id])
   }
   for(const a of nearest)visit(a)
 }
 function lift(x,z){
   const row=grid.get(cellKey(floor(x/cell),floor(z/cell)))
   if(row)for(const a of row){
     if(hp[a.id]||a.kind||a!==items[a.id]||x<a.l||x>a.r||z<a.t||z>a.b)continue
     const y=pile27(a,x,z)
     if(y>0)return y
   }
   return 0
 }
 return {blocked,trace,within,lift}
}
