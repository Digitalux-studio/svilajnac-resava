// A handful of hand-modelled sites have solid plinths, shop floors or
// intersecting wings behind the facade. Trim them once, only for the
// active room. Never apply this clip to the furniture or to a neighbour.
import {ShapeUtils,Vector2} from 'three'
import {ground} from './layout.js'
import {cut28} from './interior28.js'
const sites=new Set([397369133,397317276,'museum','prestige','dome','church',397304220,
 -10634,397316542,397298367,684416619,1387813188,-4425,-4796,397659707,1387813937,'pump4'])
const {min,max,hypot}=Math

// Leave the original outer leaf. The live inner plaster is 239 mm
// behind the survey edge. Stop just before it to avoid coplanar faces.
function inset(edges,width=.214){
 return edges.map((e,i)=>{
   const p=edges[(i+edges.length-1)%edges.length]
   const t=width/max(.25,1+p.nx*e.nx+p.nz*e.nz)
   return new Vector2(e.x-t*(p.nx+e.nx),e.z-t*(p.nz+e.nz))
 })
}
function convex(loop){
 for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length],c=loop[(i+2)%loop.length]
   if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<-1e-7)return false
 }
 return true
}
// Each row of cutMesh27 accepts a convex polygon. Recombine neighbouring
// ears so long facades are processed as one slab, including L-shaped wings.
function split(loop){
 if(ShapeUtils.area(loop)<0)loop.reverse()
 if(convex(loop))return [loop]
 const pieces=ShapeUtils.triangulateShape(loop,[]).map(t=>t.map(i=>loop[i]))
 for(let i=0;i<pieces.length;i++){
   const p=pieces[i]
   for(let j=i+1;j<pieces.length;j++){
     const q=pieces[j]
     const a=p.findIndex((v,k)=>{
       const h=q.indexOf(v)
       return h>=0&&q[(h+q.length-1)%q.length]===p[(k+1)%p.length]
     })
     if(a<0)continue
     const b=q.indexOf(p[a])
     const joined=[...p.slice(a+1),...p.slice(0,a+1),...q.slice(b+1).concat(q.slice(0,b)).slice(0,-1)]
     if(!convex(joined))continue
     pieces.splice(j,1);pieces[i--]=joined;break
   }
 }
 return pieces
}

function add(cuts,points,low,high,slab){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 const planes=[]
 for(let i=0,j=points.length-1;i<points.length;j=i++){
   const p=points[j],q=points[i],dx=q.x-p.x,dz=q.y-p.y
   const len=hypot(dx,dz)
   if(len<1e-7)continue
   const nx=dz/len,nz=-dx/len
   planes.push([nx,nz,nx*p.x+nz*p.y])
   l=min(l,p.x);r=max(r,p.x);t=min(t,p.y);b=max(b,p.y)
 }
 const x=(l+r)*.5,z=(t+b)*.5,h=ground(x,z)
 low-=h;high-=h
 cuts.push({x,z,w:max(r-l,b-t)*.5,y:(low+high)*.5,low,high,
   inner28:{l,r,t,b,slab},rows:[{base:low,top:high,planes}]})
}
// The church tower overlaps the nave, and the glass museum entrance is
// recessed. Their public fronts sit well behind the map polygon. Keep
// that outer face intact while removing solid modelling boxes behind it.
function hall(cuts,a,front,start,end,halfWidth,y,h){
 const {u,v,nx,nz}=front
 const p=(s,t)=>new Vector2(a.x+u*s+nx*t,a.z+v*s+nz*t)
 const q=[p(-halfWidth,start),p(halfWidth,start),p(halfWidth,end),p(-halfWidth,end)]
 if(ShapeUtils.area(q)<0)q.reverse()
 add(cuts,q,y-.16,y+h-.055,false)
}
// The railway station's two low wings sit behind the survey line. Fit the
// outer window assemblies and their wall together in the thickness left
// for the facade. createRail's assembled geometry is station-local.
function stationSkin(xyz,i){
 const x=xyz[i],z=xyz[i+2]
 // The authored wings and eaves are within this local envelope. Leave
 // world-space geometry belonging to the same lot in its original frame.
 if(x< -28||x>39||Math.abs(z)>11)return
 if(x>37.1)xyz[i]+=.32
 else if(x< -26.4)xyz[i]-=.32
 if(x<3.25)return
 // The upper bay above the portico is already aligned to its own wall.
 // Moving these six arches with the lower wing would leave the old
 // glass and trim outside the depth of the new openings.
 if(x>7.7&&x<18.2&&xyz[i+1]>=4.11&&z>0)return
 if(z>5.85&&z<6.84)xyz[i+2]+=.27
 else if(z> -4.39&&z< -3.42)xyz[i+2]-=.175
}
// In schools13 the large inset classroom boxes back the detailed wall.
// Adjust only the box corners that form an exposed return of an upper wing.
function schoolSkin(a){
 const u=Math.cos(.736),v=Math.sin(.736)
 const near=(x,k)=>Math.abs(x-k)<.002
 return (xyz,i)=>{
   const dx=xyz[i]-a.x,dz=xyz[i+2]-a.z
   const x=dx*u+dz*v,z=dz*u-dx*v
   let s=0,t=0
   if(near(x,-12.32)||near(x,13.68)){
     if(near(x,-12.32))s=near(z,6.631)?-.105:-.322
     if(near(z,6.631)&&x>0)t=-.31
   }else if(near(x,-41.639)||near(x,-9.481)){
     if(near(z,-15.98)){t=-.223;if(x< -40)s=-.30}
     else if(near(z,2.64)&&x> -10)s=.42
   }else if(near(x,-8.9))s=-.124
   else if(near(x,34.705)&&near(z,.481))t=-.14
   if(s||t){xyz[i]+=u*s-v*t;xyz[i+2]+=v*s+u*t}
 }
}
export function reveal28(plan,cuts){
 const a=plan.item
 if(!sites.has(a.key))return
 const base=ground(a.x,a.z),n=plan.profile.floors
 if(a.key==='church'){
   hall(cuts,a,plan.doors28[0],-9.78,11.74,3.066,base,7.98)
   hall(cuts,a,plan.doors28[0],-8.52,9.59,4.97,base,7.98)
 }else if(a.key==='museum'){
   hall(cuts,a,plan.doors28[0],-15.88,14.29,28.5,base,plan.profile.height)
 }
 // The swimming-pool apron belongs to the terrain. It extends through
 // one end of the kiosk. Retain the deck outside the actual threshold.
 if(a.key===-10634){
   const d=plan.doors28[0]
   const sill=cut28({x:d.x+.55*d.nx,z:d.z+.55*d.nz,u:d.u,v:d.v,
     a:d.width*.5+.026,b:.93},.016,.47)
   cuts.push({...sill,shared28:true})
 }
 for(let floor=0;floor<(a.layers?n:1);floor++)for(const part of plan.sections(floor)){
   const top=a.layers?plan.profile.tops[floor+1]:plan.profile.height
   const low=base+(floor?part.lo-.135:-.16),high=base+top-.055
   const slab=a.key==='museum'||a.key==='church'||a.key===397316542||a.key===684416619
   const edges=part.rooms.edges
   for(const p of split(inset(edges,a.key===397369133?.094:.214)))add(cuts,p,low,high,slab)
 }
 if(a.key===397369133)cuts.at(-1).fit28=stationSkin
 if(a.key===397317276)cuts.at(-1).fit28=schoolSkin(a)
}
