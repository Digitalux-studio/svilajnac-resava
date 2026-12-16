// View-dependent sector pruning for a camera already inside one intact
// shell. All portal corners are conservative in world coordinates. No
// texture of the street, second camera or depth readback is needed.
import * as T from 'three'
import {doorLight28} from './doorGlass28.js'
import {ground} from './layout.js'
const {min,max,abs}=Math
function rect(out,r,low,high,face){
 const p=[],y=ground(r.x,r.z)
 for(const u of [-r.a-.083,r.a+.083])for(const v of [-.18,.18]){
   const x=r.x+u*r.u-v*r.v,z=r.z+u*r.v+v*r.u
   p.push(x,y+low-.102,z,x,y+high+.102,z)
 }
 if(face)p.face28=face
 out.push(p)
 return p
}
export function portals28(plan){
 const openings=[],walls=[]
 for(const d of plan.doors28){
   const gate=rect(openings,{...d,a:d.width*.5},0,plan.doorTop,d)
   if(plan.profile.tops){
     const w=doorLight28(d,plan.profile.tops[1],0,0)
     gate.closed28=rect([],{...w,a:w.width*.5},w.low,w.high,d)
   }
 }
 for(let i=0;i<plan.profile.floors;i++)for(const q of plan.sections(i)){
   for(const w of q.windowCuts)rect(openings,w.rect28,w.low,w.high,w.frame28)
   const base=ground(q.volume.x,q.volume.z)
   for(const e of q.rooms.partitions)walls.push({...e,lo:base+q.lo+.15,hi:base+q.hi-.15})
 }
 // For a street view keep the full opening even if a partition behind it
 // would hide a distant sector. Custom shells can have separate galleries.
 const exterior=!plan.item.layers&&!plan.profile.prefab?{openings,walls:[],street28:true}:null
 return {openings,walls,exterior}
}
// The entire angular hull has to be behind ONE uninterrupted partition.
// Four clipped corners on different walls are insufficient at a doorway.
export function hidden28(p,eye,walls){
 test:for(const e of walls){
   const x=eye.x-e.x,z=eye.z-e.z
   const h=z*e.u-x*e.v
   if(abs(h)<.105)continue
   const offset=x*e.u+z*e.v
   for(let k=0;k<p.length;k+=3){
     const dx=p[k]-eye.x,dz=p[k+2]-eye.z
     const depth=dx*e.v-dz*e.u
     if(!depth)continue test
     const t=h/depth
     if(t<=0||t>=1)continue test
     const y=eye.y+(p[k+1]-eye.y)*t
     const along=offset+(dx*e.u+dz*e.v)*t
     if(along<.048||along>e.len-.048||y<e.lo||y>e.hi)continue test
   }
   return true
 }
 return false
}
export function portalView28(){
 const matrix=new T.Matrix4(),crop=new T.Matrix4(),cones=[]
 const saved=[]
 let count=0
 const view={
   active:false,enabled:true,closed:false,visible:0,tested:0,skipped:0,
   box(b){
     view.tested++
     for(let i=0;i<count;i++)if(cones[i].intersectsBox(b))return true
     view.skipped++
     return false
   },
   begin(cam,ports,roots,gates){
     view.tested=view.skipped=count=view.visible=0;view.closed=false
     if(!ports||!view.enabled)return
     matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     const e=matrix.elements
     for(const region of ports.openings){
       // A fully closed leaf can still show the outside world through
       // its glazed upper light, even after that light has broken.
       const p=region.closed28&&gates?.closed(region.face28)?region.closed28:region
       // Rays entering the occupied volume must pass through an outward
       // facing edge first. Leave a margin for the thickness of the jamb
       // and for clipping at the threshold, even at a grazing angle.
       const d=ports.street28&&p.face28
       if(d&&(cam.position.x-d.x)*d.nx+(cam.position.z-d.z)*d.nz<-.46)continue
       let l=1,r=-1,b=1,t=-1,near=false,keep=31
       for(let i=0;i<p.length;i+=3){
         const x=p[i],y=p[i+1],z=p[i+2]
         const w=x*e[3]+y*e[7]+z*e[11]+e[15]
         const a=x*e[0]+y*e[4]+z*e[8]+e[12],h=x*e[1]+y*e[5]+z*e[9]+e[13]
         keep&=(a< -w?1:0)|(a>w?2:0)|(h< -w?4:0)|(h>w?8:0)|(w<.001?16:0)
         if(w<.12){near=true;continue}
         l=min(l,a/w);r=max(r,a/w);b=min(b,h/w);t=max(t,h/w)
       }
       if(keep||hidden28(p,cam.position,ports.walls))continue
       if(near||count>=10)return
       const pad=.018
       l=max(-1,l-pad);r=min(1,r+pad);b=max(-1,b-pad);t=min(1,t+pad)
       if((r-l)*(t-b)>3.74)return
       const f=cones[count]??=new T.Frustum()
       crop.set(2/(r-l),0,0,-(l+r)/(r-l),0,2/(t-b),0,-(t+b)/(t-b),0,0,1,0,0,0,0,1)
       f.setFromProjectionMatrix(crop.multiply(matrix))
       count++
     }
     view.visible=count
     if(!count){
       view.closed=true
       for(const root of roots)if(root.visible){saved.push(root);root.visible=false}
     }else view.active=true
   },
   end(){
     view.active=false
     for(const r of saved)r.visible=true
     saved.length=0
   }
 }
 return view
}
