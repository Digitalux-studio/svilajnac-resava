import {gap27,partitionGone27} from './breach27.js'
import {occupied27,islandSafe27,contents27} from './floorPlan27.js'

const {max,min,abs,sin,cos,hypot,PI}=Math
const wood=[0x985531,0xc88a4f,0xb07142,0x8e6037]
const plaster=[0xf0e4ce,0xcebaa0,0xe0d3b7,0xb9b2a6,0x918b82]
const clay=[0x9f5141,0xa66544,0x773c2c,0xc67957]
const glass=[0x91b1bb,0xb3d9dc,0x86bdbb,0xb1cfd9]
const ceramic=[0xe2d9bd,0x879d97,0xd1c6b6,0xbcb3a2]
const casing=new Set(['desk','wardrobe','kitchen','bookcase','counter','shop','workshop','tv','bath'])
// Ordered rims, seen from above. The fractured end of a lath has two
// splintered tongues. The flat edge of a ceramic fragment survives intact.
const lath=[[-.5,-.26],[-.365,-.5],[.39,-.5],[.5,-.29],[.28,-.04],[.467,.201],[.167,.5],[-.448,.5]]
const chip=[[-.5,-.13],[-.293,-.48],[.33,-.41],[.5,.034],[.127,.5],[-.30,.23]]
const flake=[[-.46,-.226],[-.056,-.5],[.5,-.07],[.162,.5],[-.382,.301]]
const shard=[[-.46,-.5],[.5,-.156],[-.226,.5]]
const tile=[[-.5,-.5],[.22,-.5],[.5,-.219],[.098,.472],[-.5,.181]]
const rect=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]

function distance2(e,x,z){
 const t=max(0,min(e.len,(x-e.x)*e.u+(z-e.z)*e.v))
 return (x-e.x-e.u*t)**2+(z-e.z-e.v*t)**2
}

// Find the largest open interval on this floor of this wing. A split at
// a corner can touch two walls, but only gets one scatter on this plate.
function throat(cut,edges,lo,hi){
 if(cut.low>=hi||cut.high<=lo)return
 const sills=new Map()
 let best,score=0
 for(const e of edges){
   const d=distance2(e,cut.x,cut.z)
   if(d>(cut.w*1.32+.19)**2)continue
   let low=e.len,high=0,area=0
   for(const row of cut.rows){
     const h=min(hi,row.top)-max(lo,row.base)
     if(h<=0)continue
     const span=gap27(e,row)
     if(!span)continue
     low=min(low,span[0]);high=max(high,span[1])
     area+=(span[1]-span[0])*h
     if(row.base<=lo&&row.top>lo)sills.set(e,span)
   }
   const weight=area/(.53+d)
   if(weight>score){
     score=weight;best={e,low,high,sills,area}
   }
 }
 return best
}

// The shell passes its own vertex emitter and the count before this append.
// Positions use the same local floor datum as its slab, including upstairs.
export function splinters27(plan,rooms,i,lo,hi,residential,vertex,indices,base){
 if(!plan.cuts.length||rooms.profile.open||rooms.profile.prefab)return 0
 const start=indices.length,placed=[]
 let index=base
 for(const cut of plan.cuts){
   const hit=throat(cut,rooms.edges,lo,hi)
   if(!hit||hit.area<.018)continue
   const {e,low,high,sills}=hit
   const mid=(low+high)*.5,span=high-low
   const amount=min(1,.32+hit.area*.121)
   const single=[cut],local={rooms:plan.rooms,cuts:single}
   // Key each footprint independently. Rebuilding a streamed room or
   // opening another wall must not throw the first pieces around again.
   let state=rooms.seed^Math.imul(i+1,0x1e35a7bd)^Math.imul(cut.index+19,0x7feb352d)^
     Math.imul(Math.round(cut.x*19),1013)^Math.imul(Math.round(cut.z*19),1951)
   const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
   const pick=a=>a[Math.floor(rand()*a.length)]
   const live=[],islands=[],walls=[]
   let damaged,near=(cut.w+.98)**2
   for(const s of rooms.sites){
     const d=(s.cx-cut.x)**2+(s.cz-cut.z)**2
     if(d>5.75**2)continue
     if(occupied27(s,single,lo,hi))live.push(s)
     else if(d<near){near=d;damaged=s}
   }
   for(const s of rooms.islands)if(islandSafe27(s,single,lo,hi))islands.push(s)
   for(const w of rooms.partitions)if(!partitionGone27(local,w,i))walls.push(w)

   function fits(x,z,r){
     // An inside centre plus a clear circumcircle protects every vertex
     // and edge, even next to the re-entrant corner of an L-shaped wing.
     let inside=false
     for(const q of rooms.edges){
       const end=q.z+q.v*q.len
       if((q.z>z)!==(end>z)&&x<q.x+(z-q.z)*q.u/q.v)inside=!inside
       // A sharp corner can expose two sills under this one scatter.
       const sill=sills.get(q),along=(x-q.x)*q.u+(z-q.z)*q.v
       const opening=sill&&along-r>sill[0]+.135&&along+r<sill[1]-.135
       if(distance2(q,x,z)<(r+(opening ? .044 : .303))**2)return false
     }
     if(!inside)return false
     for(const w of walls)if(distance2(w,x,z)<(r+.093)**2)return false
     for(const w of rooms.doors)if(distance2(w,x,z)<(r+.137)**2)return false
     for(const s of live){
       const dx=x-s.cx,dz=z-s.cz
       if(abs(dx*s.u+dz*s.v)<1.25*s.scale+r&&abs(dx*s.nx+dz*s.nz)<.62*s.scale+r)return false
     }
     for(const s of islands)if((s.x-x)**2+(s.z-z)**2<(r+(residential?1.13:.635))**2)return false
     for(const p of placed)if((p.x-x)**2+(p.z-z)**2<(p.r+r)**2)return false
     placed.push({x,z,r})
     return true
   }
   // Omit the underside against the slab. Use a darker, full-size lower
   // rim and a broken pale upper one for the contact and chipped edge.
   function piece(x,z,angle,w,d,h,shape,color,material,flat=false,lift=0){
     const u=cos(angle),v=sin(angle),n=shape.length,k=index
     const point=(dx,dz,y,c,g)=>{
       vertex(x+dx*w*u-dz*d*v,lo+lift+y,z+dx*w*v+dz*d*u,c,material,g)
       index++
     }
     for(const [dx,dz] of shape)point(dx,dz,0,color,.283)
     for(let j=0;j<n;j++){
       const [dx,dz]=shape[j]
       const bevel=flat?1:.68+.239*Math.abs(sin(j*3.78+angle))
       point(dx*bevel,dz*bevel,h*(flat?1:.57+.31*sin(j*4.59+angle)),color,.85)
       const a=k+j,b=k+(j+1)%n
       indices.push(a,b,b+n,a,b+n,a+n)
     }
     point(0,0,h,color,1)
     for(let j=0;j<n;j++)indices.push(k+2*n,k+n+(j+1)%n,k+n+j)
   }
   const openingAngle=Math.atan2(e.v,e.u)
   // A displaced drawer face and its pull locate a lost cabinet. No new
   // collision volume, and nothing is left on an unsupported table top.
   if(damaged&&amount>.48){
     const scale=damaged.scale,w=.465*scale,d=.153*scale
     const angle=-damaged.a+.974+rand()*.86
     const x=damaged.cx,z=damaged.cz
     const cabinet=casing.has(contents27(rooms,damaged.index,i))
     if(fits(x,z,hypot(w,d)*.5)){
       piece(x,z,angle,w,d,.032,lath,wood[i%wood.length],1,true)
       if(cabinet){
         for(const j of [-1,1]){
           const t=j*.049*scale
           piece(x+cos(angle)*t,z+sin(angle)*t,angle,.018*scale,.02,.021,rect,0x75513b,3,true,.032)
         }
         const bar=index
         piece(x,z,angle,.114*scale,.018,.016,rect,0xbe985c,3,true,.053)
         // The raised grip is the one part with an exposed underside.
         indices.push(bar,bar+1,bar+2,bar,bar+2,bar+3)
       }
     }
   }
   // A heavier bank below one jamb and a loose fan across the threshold.
   const bank=rand()<.5?-1:1
   const strength=rand()*.32+.52
   const focus=mid+bank*span*(.19+.17*rand())
   function grit(x,z,angle,w,d,h,color){
     const u=cos(angle),v=sin(angle),k=index
     for(const [a,b] of shard)vertex(x+a*w*u-b*d*v,lo,z+a*w*v+b*d*u,color,2,.49)
     vertex(x,lo+h,z,color,2,.997)
     indices.push(k+3,k+1,k,k+3,k+2,k+1,k+3,k,k+2)
     index+=4
   }
   function scatter(count,kind){
     for(let j=0;j<Math.round(count*amount);j++){
       const coarse=kind===0||kind===1
       const cluster=rand()<strength
       const center=cluster?focus:mid
       const t=center+span*(rand()-.5)*(cluster ? .59 : 1.14)
       const depth=.139+rand()**1.5*(coarse?1.53:2.40)
       const x=e.x+e.u*t-e.nx*depth,z=e.z+e.v*t-e.nz*depth
       const s=.61+rand()*.39
       const angle=openingAngle+rand()*PI
       let w,d,h,shape,color,id
       if(kind===0){
         w=(.32+.35*rand())*s;d=w*(.067+.123*rand());h=.018+.024*rand()
         shape=lath;color=pick(wood);id=1
       }else if(kind===1){
         w=(.098+.179*rand())*s;d=w*(.57+.39*rand());h=w*(.24+.189*rand())
         shape=j%2?chip:flake;color=pick(j%3?plaster:clay);id=2
       }else if(kind===2){
         w=(.091+.161*rand())*s;d=w*(.49+.456*rand());h=.013+.017*rand()
         shape=j%3?tile:shard;color=pick(ceramic);id=2
       }else if(kind===3){
         w=(.058+.137*rand())*s;d=w*(.14+.403*rand());h=.011+.016*rand()
         shape=shard;color=pick(glass);id=5
       }else{
         w=(.021+.058*rand())*s;d=w*(.45+.52*rand());h=w*(.085+.23*rand())
         shape=shard;color=pick(j%4?plaster:clay);id=2
       }
       if(!fits(x,z,hypot(w,d)*.5))continue
       if(kind!==4)piece(x,z,angle,w,d,h,shape,color,id,kind===0)
       else grit(x,z,angle,w,d,h,color)
     }
   }
   const begin=placed.length
   scatter(residential?6:3,0)
   const first=placed.length
   scatter(16,1)
   const end=min(first+6,placed.length)
   scatter(residential?3:9,2)
   scatter(residential?10:18,3)
   scatter(49,4)
   // Dust accumulates in short trails beside the larger chips, with
   // isolated grains further into the room from the original fan.
   function grain(x,z){
     const w=.022+.036*rand(),d=w*(.49+.41*rand())
     if(fits(x,z,hypot(w,d)*.5))grit(x,z,rand()*PI,w,d,.006+.011*rand(),pick(plaster))
   }
   for(let j=first;j<end;j++){
     const p=placed[j],a=rand()*PI*2
     for(let t=0;t<4;t++){
       const d=p.r+.029+.061*rand(),angle=a+rand()*2.26
       grain(p.x+d*cos(angle),p.z+d*sin(angle))
     }
   }
   // Narrow wedges can miss every point in the fan. Search close to
   // the actual sill for a little grit without relaxing wall clearance.
   if(placed.length-begin<4)for(let j=0;j<72&&placed.length-begin<8;j++){
     const t=low+span*((j%12)+rand())/12,depth=.076+(j/12|0)*.064
     grain(e.x+e.u*t-e.nx*depth,e.z+e.v*t-e.nz*depth)
   }
 }
 return (indices.length-start)/3
}
