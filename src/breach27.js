// A break is a stack of irregular convex sections. The renderer, local
// rigid bodies, host and clients all use these same half spaces. No Three,
// WebGL or mutable scene geometry is needed by the room simulation.
import {floorPlan27} from './floorPlan27.js'
const {min,max,abs,atan2,hypot,sqrt}=Math
const noise=i=>(Math.imul(i^(i>>>15),0x27d4eb2d)>>>0)/4294967296
export function sides27(a){
 const f=a.f,edges=[]
 let area=0
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2)area+=f[j]*f[i+1]-f[j+1]*f[i]
 const s=area<0?-1:1
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
   const x=f[j],z=f[j+1],dx=f[i]-x,dz=f[i+1]-z,len=hypot(dx,dz)
   if(len<.01)continue
   const u=dx/len,v=dz/len
   edges.push({x,z,u,v,len,nx:v*s,nz:-u*s,a:atan2(-v,u)})
 }
 return edges
}
function distance(e,x,z){
 const t=max(0,min(e.len,(x-e.x)*e.u+(z-e.z)*e.v))
 return (e.x+t*e.u-x)**2+(e.z+t*e.v-z)**2
}
function aperture(a,p,wide,index){
 let best=Infinity,edge,volume=a
 const bodies=a.layers||[a]
 for(const part of a.annexes?[...bodies,...a.annexes]:bodies){
   if(p.y<part.bottom-.3)continue
   for(const e of sides27(part)){
     const d=distance(e,p.x,p.z)+max(0,p.y-part.h)**2
     if(d<best){edge=e;best=d;volume=part}
   }
 }
 if(!edge)edge=sides27(a)[0]
 const x=p.x,z=p.z,y=p.y
 const w=wide?2.18:index?1.83:1.56
 const h=wide?2.02:index?1.67:1.47
 const low=y<2.08?-.49:y-h,high=y+h
 const seed=(a.id+1)*4049+index*1399
 const rows=[],n=12
 for(let i=0;i<n;i++){
   const k=seed+(i+1)*3911,base=low+(high-low)*i/n,top=low+(high-low)*(i+1)/n
   const dy=(base+top)*.5-y
   // Leave a walkable sill when the opening reaches the ground.
   const f=low<0&&dy<0?max(-.54,dy/h):dy/h
   const r=w*sqrt(max(.1,1-f*f))*(.9+.21*noise(k))
   const dx=x+(noise(k+399)-.5)*.19,dz=z+(noise(k+1309)-.5)*.19
   const b=r*(1.31+noise(k+61)*.14)
   const planes=[[1,0,dx+r],[-1,0,-dx+r],[0,1,dz+r],[0,-1,-dz+r],
     [1,1,dx+dz+b],[1,-1,dx-dz+b],[-1,1,-dx+dz+b],[-1,-1,-dx-dz+b]]
   rows.push({base,top,planes,x:dx,z:dz,r})
 }
 return {x,y,z,w,h,low,high,rows,edge,volume,index}
}
export function opening27(item,point,earlier){
 let cuts,wall,rooms,plates
 return {item,point,earlier,
   get cuts(){
     if(!cuts){
       const second=earlier&&(point.x-earlier.x)**2+(point.y-earlier.y)**2+(point.z-earlier.z)**2
       cuts=earlier&&second>=.32?[aperture(item,earlier,false,0),aperture(item,point,false,1)]:
         [aperture(item,earlier||point,!!earlier,0)]
     }
     return cuts
   },
   get walls(){return wall??=wallParts27(item.layers?.[0]||item,this.cuts)},
   get rooms(){return rooms??=floorPlan27(item,sides27(item),this.cuts)},
   // Most houses have one repeated footprint. Bespoke upper floors are
   // independent and are only materialized if an opening reaches them.
   sections(index){
     if(!item.layers||!index)return [{volume:item.layers?.[0]||item,rooms:this.rooms,walls:this.walls}]
     if(!plates)plates=[]
     if(!plates[index])plates[index]=item.layers.filter(v=>v.index===index).map(volume=>({
       volume,rooms:floorPlan27(volume,sides27(volume),this.cuts),walls:wallParts27(volume,this.cuts)
     }))
     return plates[index]
   }
 }
}
export function void27(plan,x,y,z){
 if(!plan)return false
 for(const cut of plan.cuts){
   if(y<cut.low||y>cut.high||abs(x-cut.x)>2.7||abs(z-cut.z)>2.7)continue
   const row=cut.rows[min(cut.rows.length-1,Math.floor((y-cut.low)/(cut.high-cut.low)*cut.rows.length))]
   let inVoid=true
   for(const p of row.planes)if(x*p[0]+z*p[1]>p[2]+1e-5){inVoid=false;break}
   if(inVoid)return true
 }
 return false
}
// Interval where an edge passes through a single row of one aperture.
export function gap27(e,row){
 let lo=0,hi=e.len
 for(const [x,z,k] of row.planes){
   const u=e.u*x+e.v*z,t=k-e.x*x-e.z*z
   if(abs(u)<1e-8){if(t<0)return;continue}
   if(u>0)hi=min(hi,t/u)
   else lo=max(lo,t/u)
   if(hi-lo<.001)return
 }
 return [lo,hi]
}
function strip(e,from,to,base,top){
 const m=(from+to)/2
 return {edge:e,from,to,base,top,x:e.x+m*e.u,z:e.z+m*e.v,
   w:to-from,d:.18,h:top-base,a:e.a}
}
export function wallParts27(a,cuts){
 const walls=[]
 for(const e of sides27(a)){
   const spans=[],breaks=[a.bottom||0,a.h]
   for(const cut of cuts){
     if(distance(e,cut.x,cut.z)>3.64**2)continue
     for(const row of cut.rows){
       const gap=gap27(e,row)
       if(!gap||row.top<=a.bottom||row.base>=a.h)continue
       const base=max(row.base,a.bottom||0),top=min(row.top,a.h)
       spans.push([base,top,...gap]);breaks.push(base,top)
     }
   }
   if(!spans.length){walls.push(strip(e,0,e.len,a.bottom||0,a.h));continue}
   breaks.sort((x,y)=>x-y);spans.sort((x,y)=>x[2]-y[2])
   for(let i=1;i<breaks.length;i++){
     const base=breaks[i-1],top=breaks[i]
     if(top-base<.001)continue
     let from=0
     for(const [low,high,lo,hi] of spans){
       if(low>=top||high<=base)continue
       if(lo>from+.014)walls.push(strip(e,from,lo,base,top))
       from=max(from,hi)
     }
     if(from<e.len-.014)walls.push(strip(e,from,e.len,base,top))
   }
 }
 return walls
}
export function wallBlocked27(plan,x,z,pad){
 return blocked(plan.walls,x,z,pad)||blocked(plan.rooms.solids,x,z,pad)
}
function blocked(parts,x,z,pad){
 for(const segment of parts){
   if(segment.base>1.71||segment.top<.045)continue
   const {edge:e}=segment,dx=x-e.x,dz=z-e.z
   if(abs(dx*e.v-dz*e.u)>segment.d*.5+pad)continue
   const u=dx*e.u+dz*e.v
   if(u>=segment.from-pad&&u<=segment.to+pad)return true
 }
 return false
}

export function stairOpening28(plan,floor,x,z){
 for(const s of plan.flights){
   if(s.floor!==floor)continue
   const r=s.well,dx=x-r.x,dz=z-r.z
   if(abs(dx*r.u+dz*r.v)<r.a&&abs(dz*r.u-dx*r.v)<r.b)return true
 }
 return false
}
// A partition in a breached building stops subsequent traces. Include door
// openings, the lintel above each and the horizontal slabs between floors.
export function roomTrace27(plan,o,d,limit,inside){
 const {profile,partitions,doors}=plan.rooms
 if(profile.open)return
 const p=o.y??1.3,dy=d.y||0
 let candidate
 const commit=(t,x,y,z)=>{
   candidate={item:plan.item,distance:t,normal:{x,y,z}}
   limit=t
 }
 const levels=profile.tops
 if(abs(dy)>.00001)for(let i=1;i<levels.length;i++){
   const t=(levels[i]-p)/dy
   if(t<=.001||t>=limit)continue
   const sections=plan.item.layers
   const x=o.x+d.x*t,z=o.z+d.z*t
   if(plan.walk28&&stairOpening28(plan,i-1,x,z))continue
   if(sections?sections.some(q=>q.index===i-1&&inside(q.f,x,z)):inside(plan.item.f,x,z))commit(t,0,dy<0?1:-1,0)
 }
 function crossing(e,door=false,level=null){
   const det=d.x*e.v-d.z*e.u
   if(abs(det)<1e-8)return
   const x=e.x-o.x,z=e.z-o.z,t=(x*e.v-z*e.u)/det
   if(t<=.001||t>=limit)return
   const along=(x*d.z-z*d.x)/det,y=p+t*dy
   if(along<0||along>e.len||y<0||y>profile.height)return
   let f=0
   while(f<levels.length-2&&levels[f+1]<y)f++
   if(level!=null&&f!==level)return
   if(door&&y<levels[f]+2.18)return
   if(partitionGone27(plan,e,f))return
   const sign=det>0?-1:1
   commit(t,e.v*sign,0,-e.u*sign)
 }
 if(plan.item.layers||plan.walk28){
   for(let i=0;i<profile.floors;i++){
     if(levels[i+1]<min(p,p+dy*limit)||levels[i]>max(p,p+dy*limit))continue
     for(const s of plan.sections(i)){
       for(const e of s.rooms.partitions)crossing(e,false,i)
       for(const e of s.rooms.doors)crossing(e,true,i)
     }
   }
 }else{
   for(const e of partitions)crossing(e)
   for(const e of doors)crossing(e,true)
 }
 return candidate
}
export function partitionGone27(plan,e,f){
 const tops=plan.rooms.profile.tops
 return plan.cuts.some(c=>c.low<tops[f+1]&&c.high>tops[f]&&distance(e,c.x,c.z)<(c.w+.07)**2)
}
