import {promenade,inCarsija,route,size} from './layout.js'
import {fittings} from './promenade.js'
// 0.5 m walkable grid for the continuous pedestrian street only. The graph
// is allocated once on first use. A route cannot cut across a planter,
// the monument or either unpaved side of the square.
const {abs,min,max,ceil,floor,round,hypot,sin,cos}=Math
const step=.5,cols=184,rows=448,count=cols*rows
const X=i=>i%cols*step-102,Z=i=>floor(i/cols)*step+10
const idx=(x,z)=>round((z-10)/step)*cols+round((x+102)/step)
const norm=(x,z)=>x*x+z*z
const dirs=[1,-1,-cols,cols,cols-1,cols+1,-cols-1,1-cols]
let mask,dist,prev
function init(){
 if(mask)return
 mask=new Uint8Array(count)
 prev=new Int32Array(count)
 dist=new Float32Array(count)
 // The same odd/even rule as inCarsija, evaluated once per scanline.
 // Avoid 82,432 full polygon tests on the first walking destination.
 for(let row=0;row<rows;row++){
   const z=Z(row*cols),cuts=[]
   for(let i=0,j=promenade.length-2;i<promenade.length;j=i,i+=2){
     const x=promenade[i],y=promenade[i+1],v=promenade[j+1]
     if((y>z)!==(v>z))cuts.push(x+(promenade[j]-x)*(z-y)/(v-y))
   }
   cuts.sort((a,b)=>a-b)
   for(let k=0;k<cuts.length;k+=2){
     const l=max(0,ceil((cuts[k]+102)/step)),r=min(cols,ceil((cuts[k+1]+102)/step))
     for(let i=l;i<r;i++)mask[row*cols+i]=norm(X(i)+55.43,z-109.34)<5.43**2?2:1
   }
 }
 const inset=mask.slice()
 for(let i=0;i<count;i++)if(mask[i])for(let k=0;k<dirs.length;k++){
   if(!inset[i+dirs[k]]){mask[i]=0;break}
 }
 for(const [x,z,w,h,,a=0] of [...fittings,[-57.9,127.26,2.13,2.13,4,.25]]){
   const c=cos(a),s=sin(a),r=ceil(hypot(w,h)+1.5)
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
     let k=idx(x,z)+i+cols*j,u=X(k)-x,v=Z(k)-z
     if(abs(u*c-v*s)<w*.5+.625&&abs(u*s+v*c)<h*.5+.625)mask[k]=0
   }
 }
}
function project(p,free){
 let origin=idx(p.x,p.z),cost=Infinity,best=-1
 if(free(origin))return origin
 for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
   const m=origin+i+j*cols,score=norm(p.x-X(m),p.z-Z(m))
   if(score<cost&&free(m)){best=m;cost=score}
 }
 return best
}
export function localPath(from,to){
 if(!inCarsija(from.x,from.z)||!inCarsija(to.x,to.z))return null
 init()
 const fountain=norm(from.x+55.43,from.z-109.34)<5.6**2||norm(to.x+55.43,to.z-109.34)<5.6**2
 const free=i=>mask[i]===1||fountain&&mask[i]===2
 const start=project(from,free),goal=project(to,free)
 if(start<0||goal<0)return null
 const visible=(a,b)=>{
   const u=X(a),v=Z(a),dx=X(b)-u,dz=Z(b)-v,n=ceil(max(abs(dx),abs(dz))*5)
   for(let j=1;j<n;j++)if(!free(idx(u+dx*j/n,v+dz*j/n)))return false
   return true
 }
 if(visible(start,goal))return [from,to]
 const gx=goal%cols,gz=floor(goal/cols)
 const {heap,push,pop}=frontier()
 function add(id){
   const a=abs(id%cols-gx),b=abs(floor(id/cols)-gz)
   push(id,dist[id]+10*max(a,b)+4*min(a,b))
 }
 dist.fill(Infinity)
 dist[start]=0;prev[start]=-1;add(start)
 while(heap.length){
   const i=pop()
   if(i===goal){
     const ids=[]
     for(let n=i;n!==-1;n=prev[n])ids.push(n)
     let out=[from],n=ids.length-1
     while(n>0){
       let j=0
       while(j<n-1&&!visible(ids[n],ids[j]))j++
       if(j>0)out.push({x:X(ids[j]),z:Z(ids[j])})
       n=j
     }
     out.push(to)
     return out
   }
   for(let k=0;k<dirs.length;k++){
     const n=i+dirs[k],d=dist[i]+(k<4?10:14)
     if(!free(n)||d>=dist[n])continue
     if(k>=4&&(!free(i+Math.sign(dirs[k])*cols)||!free(i+(dirs[k]-Math.sign(dirs[k])*cols))))continue
     dist[n]=d;prev[n]=i;add(n)
   }
 }
 return null
}
function frontier(){
 const heap=[],scores=[]
 function push(id,f){
  let i=heap.length
  while(i){
    const p=(i-1)>>1
    if(scores[p]<=f)break
    heap[i]=heap[p];scores[i]=scores[p];i=p
  }
  heap[i]=id;scores[i]=f
 }
 function pop(){
   const top=heap[0],f=scores.pop(),id=heap.pop(),l=heap.length
   if(l){
     let i=0
     while(i*2+1<l){
       let c=i*2+1
       if(c+1<l&&scores[c+1]<scores[c])c++
       if(f<=scores[c])break
       heap[i]=heap[c];scores[i]=scores[c];i=c
     }
     heap[i]=id;scores[i]=f
   }
   return top
 }
 return {heap,push,pop}
}

// The street graph is deliberately shared with cars. A walk can meet a
// lamp column or a closed forecourt on one of its edges. Keep all the
// clear links. Search only a bounded neighbourhood of a blocked link.
function connect(from,to,free,clear,budget){
 const g=.5,pad=36
 const dx=to.x-from.x,dz=to.z-from.z
 const w=2*pad+1+ceil(abs(dx)/g),h=2*pad+1+ceil(abs(dz)/g)
 if(w*h>48000)return
 const ox=pad+max(0,-floor(dx/g)),oz=pad+max(0,-floor(dz/g))
 const X=i=>from.x+(i%w-ox)*g,Z=i=>from.z+(floor(i/w)-oz)*g
 const start=ox+oz*w
 const score=new Float32Array(w*h).fill(Infinity),prev=new Int32Array(w*h)
 const status=new Uint8Array(w*h)
 const {heap,push,pop}=frontier()
 function add(i,d){
   score[i]=d
   push(i,d+2*hypot(X(i)-to.x,Z(i)-to.z))
 }
 const moves=[1,-1,w,-w,w+1,w-1,1-w,-w-1]
 add(start,0)
 // Non-cardinal steps are checked in full, even between two free endpoints.
 while(heap.length&&budget.left>0){
   const i=pop()
   if(status[i]===2)continue
   status[i]=2;budget.left--
   const a={x:X(i),z:Z(i)}
   if(hypot(a.x-to.x,a.z-to.z)<1&&clear(a,to)){
     const result=[to]
     for(let k=i;k!==start;k=prev[k]){
       const p={x:X(prev[k]),z:Z(prev[k])}
       if(!clear(p,result.at(-1)))result.push({x:X(k),z:Z(k)})
     }
     return result.reverse()
   }
   const row=floor(i/w),col=i%w
   if(row===0||row===h-1||col===0||col===w-1)continue
   for(let k=0;k<8;k++){
     const j=i+moves[k],d=score[i]+(k<4?1:Math.SQRT2)
     if(status[j]===2||score[j]<=d+.00001)continue
     const b={x:X(j),z:Z(j)}
     if(!status[j])status[j]=free(b.x,b.z)?1:2
     if(status[j]===2||!clear(a,b))continue
     prev[j]=i;add(j,d)
   }
 }
}

// Lazily index the real collision rectangles. Reuse city.blocks, so routing
// never creates a second city or depends on rendering or Rapier. Only tiles
// along requested walks are indexed. Moving traffic is left to the player.
export function pedestrianIndex(grid){
 const seen=new Set(),buckets=new Map(),vehicles=new Map()
 const key=(x,z)=>16384*x+z
 let tx, tz
 function add(to,x,z,w,d,a){
   const c=cos(a),s=sin(a),b={x,z,w:w*.5,d:d*.5,c,s}
   const u=abs(c)*b.w+abs(s)*b.d+.5,v=abs(c)*b.d+abs(s)*b.w+.5
   for(let i=floor((x-u)/8);i<=floor((x+u)/8);i++)
   for(let j=floor((z-v)/8);j<=floor((z+v)/8);j++){
     const id=key(i,j)
     if(!to.has(id))to.set(id,[])
     to.get(id).push(b)
   }
 }
 function load(x,z){
   tx=x;tz=z
   for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
     const id=key(i,j)
     if(seen.has(id))continue
     seen.add(id)
     for(const b of grid.get(i+','+j)||[])add(buckets,b.x,b.z,b.w,b.d,b.a)
   }
 }
 function blocked(items,x,z){
   if(items)for(const b of items){
     const dx=x-b.x,dz=z-b.z
     const u=max(0,abs(dx*b.c-dz*b.s)-b.w),v=max(0,abs(dx*b.s+dz*b.c)-b.d)
     // Player capsule .34 m + .036 controller offset, with sampling margin.
     if(u*u+v*v<.44*.44)return true
   }
   return false
 }
 function free(x,z){
   const i=floor(x/size),j=floor(z/size)
   if(i!==tx||j!==tz)load(i,j)
   const id=key(floor(x/8),floor(z/8))
   return !blocked(buckets.get(id),x,z)&&!blocked(vehicles.get(id),x,z)
 }
 const samples=(a,b)=>ceil(hypot(b.x-a.x,b.z-a.z)/.21)
 function first(a,b,n){
   for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return i
   return n
 }
 function clear(a,b){
   const n=samples(a,b)
   return first(a,b,n)===n
 }
 function repair(path,cars=[]){
   vehicles.clear()
   for(const c of cars)add(vehicles,c.x,c.z,1.84,3.98,c.angle)
   if(path.length<2)return path
   const start=path[0],end=path.at(-1)
   const budget={left:5200},line=[start]
   for(let i=1;i<path.length;i++){
     const a=line.at(-1),b=path[i]
     if(i<path.length-1&&!free(b.x,b.z))continue
     const n=samples(a,b),k=first(a,b,n)
     if(k<n&&budget.left>0){
       // Keep the open part of a long street straight, even if a single
       // bollard near its far end calls for a short diversion.
       const t=max(0,k-8)/n,r=1-max(0,first(b,a,n)-8)/n
       const at=f=>({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f})
       const entry=t?at(t):a,exit=r<1?at(r):b
       const detour=connect(entry,exit,free,clear,budget)
       if(detour){
         if(entry!==a)line.push(entry)
         line.push(...detour)
         if(exit!==b)line.push(b)
         continue
       }
     }
     line.push(b)
   }
   return line
 }
 return {repair,clear}
}

// Three passages of the imported footway network intersect closed parcels
// in the game. Avoid those links in walking directions, leaving the map,
// traffic network, vehicle navigation and disconnected endpoints intact.
const sealed=new Set([825784735,825784736,825784737,1420757859,1455497348,1533117284])
const walkLink=r=>r[6]!==4||!sealed.has(r[12])
export function mapRoute(p,goal,driving,index,cars){
 if(driving)return route(p,goal,true)
 // Near a selected entrance, stay on the approach instead of following
 // the street graph away from the door and back again. Use the same
 // parked cars and capsule clearance as the long walking route.
 const d=goal.door28
 if(d&&index&&!inCarsija(p.x,p.z)&&hypot(p.x-d.x,p.z-d.z)<16&&
    (p.x-d.x)*d.nx+(p.z-d.z)*d.nz>=.22){
   const near=index.repair([p,goal],cars)
   if(near.length>=2&&near.every((q,i)=>!i||index.clear(near[i-1],q)))return near
 }
 const path=localPath(p,goal)||route(p,goal,false,false,walkLink)
 return index?index.repair(path,cars):path
}
