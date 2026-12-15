import {promenade,inCarsija,route} from './layout.js'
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
 for(let i=0;i<count;i++){
   const x=X(i),z=Z(i)
   if(!inCarsija(x,z))continue
   mask[i]=norm(x+55.43,z-109.34)<5.43**2?2:1
 }
 const inset=mask.slice()
 for(let i=0;i<count;i++)if(mask[i]&&dirs.some(d=>!inset[i+d]))mask[i]=0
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
 const heap=[],scores=[]
 function add(id){
  const a=abs(id%cols-gx),b=abs(floor(id/cols)-gz)
  const f=dist[id]+10*max(a,b)+4*min(a,b)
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
export function mapRoute(p,goal,driving){
 if(!driving){
   const path=localPath(p,goal)
   if(path)return path
 }
 return route(p,goal,driving)
}
