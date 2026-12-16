// The elevation grid and map keep their original bounds. Only the invisible
// perimeter follows the twelve footprints that cross an edge. A destroyed
// building must never leave a player behind the old boundary collider.
import {data} from './layout.js'

const {min,max}=Math
const [west,north,east,south]=data.bounds
const pad=1.6
let edges

function outline(){
 if(edges)return edges
 edges=[[],[],[],[]]
 for(const row of data.buildings){
   const f=row[3]
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=0;i<f.length;i+=2){
     l=min(l,f[i]);r=max(r,f[i]);t=min(t,f[i+1]);b=max(b,f[i+1])
   }
   if(l<west&&r>=west)edges[0].push([t-pad,b+pad,west-l+pad])
   if(t<north&&b>=north)edges[1].push([l-pad,r+pad,north-t+pad])
   if(r>east&&l<=east)edges[2].push([t-pad,b+pad,r-east+pad])
   if(b>south&&t<=south)edges[3].push([l-pad,r+pad,b-south+pad])
 }
 for(const spans of edges){
   spans.sort((a,b)=>a[0]-b[0])
   let n=0
   for(const span of spans){
     const prior=spans[n-1]
     if(prior&&span[0]<=prior[1]){
       prior[1]=max(prior[1],span[1])
       prior[2]=max(prior[2],span[2])
     }else spans[n++]=span
   }
   spans.length=n
 }
 return edges
}

export function boundary28(line){
 for(const [i,spans] of outline().entries()){
   const edge=data.bounds[i],alongX=i%2
   const draw=(a,h,b,k)=>alongX?line(a,h,b,k,.84,40):line(h,a,k,b,.84,40)
   let from=alongX?west:north
   for(const [a,b,depth] of spans){
     const outer=edge+(i<2?-depth:depth)
     draw(from,edge,a,edge)
     draw(a,edge,a,outer)
     draw(a,outer,b,outer)
     draw(b,outer,b,edge)
     from=b
   }
   draw(from,edge,alongX?east:south,edge)
 }
}

// For an outward step, the whole portion beyond the old edge must fit a
// single extension. Testing endpoints alone would allow cutting a corner.
function fits(i,u,d,v,e){
 if(d<=0)u+=(v-u)*d/(d-e)
 else if(e<=0)v+=(u-v)*e/(e-d)
 for(const [a,b,depth] of outline()[i]){
   if(min(u,v)>=a&&max(u,v)<=b&&max(d,e)<=depth)return true
 }
 return false
}

export function withinBounds28(from,to){
 const x=from.x,z=from.z,u=to.x,v=to.z
 if(min(x,u)<west&&!fits(0,z,west-x,v,west-u))return false
 if(min(z,v)<north&&!fits(1,x,north-z,u,north-v))return false
 if(max(x,u)>east&&!fits(2,z,x-east,v,u-east))return false
 if(max(z,v)>south&&!fits(3,x,z-south,u,v-south))return false
 return true
}
