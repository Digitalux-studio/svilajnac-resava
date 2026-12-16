// Plan backwards from one moving objective. Both patrol cars share the
// shortest-path tree. A road ends at its curb even on a pedestrian job.
import {nearest,nearby,nodes,foot,dropOff} from './layout.js'
import {validSurface} from './traffic12.js'

const {hypot,max,min,cos,sin,abs}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const road=r=>r[6]!==4&&r[4]>3.4
const lane=r=>max(0,min(r[8]?.45:1.65,r[4]*.5-1.24,r[4]*.23))

// Dijkstra on directed links, bounded to the active district. Grow only
// as far as needed by the two drivers, including after a missed turn.
export function streetsTo(g,radius){
 const p=g.driving||dropOff(g.p),end=nearest(p.x,p.z,road)
 const paths=new Map(),queue=[],links=[]
 function link(i,r,next){
   const {x,z}=nodes[i],length=hypot(x-next.x,z-next.z)
   const n=length+next.length,old=paths.get(i)
   if(old&&old.length<=n+.0001)return
   const path={x,z,i,r,next,length:n}
   paths.set(i,path)
   let k=queue.length
   while(k>0&&queue[k-1].length<n)k--
   queue.splice(k,0,path)
 }
 const root={x:end.x,z:end.z,length:0},r=end.r
 link(r[9],r,root)
 if(!r[8]||end.t>.9999)link(r[10],r,root)
 while(queue.length&&links.length<620){
   const q=queue.pop()
   if(q!==paths.get(q.i))continue
   links.push(q)
   if(q.length>radius)continue
   for(const [i,r] of nodes[q.i].edges)if(road(r)&&(!r[8]||r[9]===i))link(i,r,q)
 }
 function start(u){
   let best,cost=Infinity
   for(const r of nearby(u.x,u.z,7)){
     if(!road(r))continue
     const a=foot(u.x,u.z,r)
     if(a.d>r[4]*.5+.45)continue
     function offer(q){
       if(!q)return
       const length=distance(a,q)
       let b=q
       while(distance(a,b)<.45&&b.next)b=b.next
       const direction=((a.x-b.x)*sin(u.yaw)+(a.z-b.z)*cos(u.yaw))/max(.01,distance(a,b))
       const score=length+q.length+3*a.d+max(0,.35-direction)*6
       if(score<cost){
         best={x:a.x,z:a.z,r,next:q,length:length+q.length}
         cost=score
       }
     }
     if(r===end.r&&(!r[8]||a.t<=end.t))offer(root)
     if(!r[8])offer(paths.get(r[9]))
     offer(paths.get(r[10]))
   }
   return best
 }
 return {links,start,root}
}

// Interpolate along the route rather than aiming at the nearest projection
// under the car. Look ahead past very short segments and lane-width changes.
export function aimAt(path,range,shift=0){
 let a=path
 while(a.next&&a.next.next&&range>a.length-a.next.length){
   range-=a.length-a.next.length
   a=a.next
 }
 const b=a.next,d=a.length-b.length,t=d>.001?min(1,range/d):0
 const dx=b.x-a.x,dz=b.z-a.z
 const w=max(0,a.r[4]*.5-1.04),s=max(-w,min(w,lane(a.r)+shift))/max(d,.001)
 return {x:a.x+t*dx-dz*s,z:a.z+t*dz+dx*s,r:a.r,yaw:Math.atan2(-dx,-dz)}
}

// Pick a connected incoming street behind the player. Stagger the second
// car and prefer a different approach instead of piling up in a narrow lane.
export function entries(tree,g,backup){
 const starts=[],p=g.p,a=g.driving?.angle??p.angle
 const desired=backup?59:39
 for(const link of tree.links){
   const {next,length}=link,len=length-next.length
   if(len<.8||length<desired-11||next.length>desired+28)continue
   const t=min(len-.22,max(.22,length-desired))
   const start=aimAt(link,t)
   const x=start.x-p.x,z=start.z-p.z,d=hypot(x,z)
   if(d<25||d>155)continue
   const rear=(x*sin(a)+z*cos(a))/d
   let rank=abs(length-t-desired)+max(0,desired-d)*.34+(backup?rear:-rear)*11
   // Some mapped roads meet a pavement at an uncut corner. Prefer a
   // continuous approach before adding a real body to the scene.
   let heading=start.yaw
   for(let k=t+.3;k<length-3;k+=.81){
     const q=aimAt(link,k)
     if(!validSurface(q.x,q.z,true,true)||validSurface(q.x,q.z,false)){
       rank+=60
       break
     }
     rank+=9*max(0,.94-cos(q.yaw-heading))
     heading=q.yaw
   }
   starts.push({...start,rank})
 }
 return starts.sort((a,b)=>a.rank-b.rank)
}
