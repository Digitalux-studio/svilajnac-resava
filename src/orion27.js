// Fictional arcade energy spheres. A room simulates the pulse once. Only the
// visible positions of airborne spheres and the final contact travel over wire.
import {span} from './combatPulse.js'
const {min,max,hypot,abs,round}=Math
const q=n=>round(n*100)/100
export const ORION=6
const speed=37,radius=5.25
export function orion27(city,candidates,affect,burst){
 const flying=[]
 let serial=0
 function launch(o,d,source){
   if(flying.length>=60)return false
   const {x,y,z}=o
   flying.push({id:++serial,team:source.team,source,x,y,z,d:{x:d.x,y:d.y,z:d.z},start:{x,y,z},remaining:span(ORION)})
   return true
 }
 function impact(orb,hit,structure){
   const {x,y,z,d}=orb
   // A contact just inside a wall must not illuminate its far side.
   const o={x:x-d.x*.035,y:y-d.y*.035,z:z-d.z*.035}
   candidates(orb.source,(v,k,r,h)=>{
     if(v===hit){affect(orb,v,k,1);return}
     const dx=v.x-x,dz=v.z-z,dy=h-y,range=hypot(dx,dy,dz)
     if(range>radius+r||range===0)return
     if(city.trace(o,{x:dx/range,y:dy/range,z:dz/range},max(0,range-r)))return
     affect(orb,v,k,.79-.49*max(0,range-r)/radius)
   })
   // Damage nearby facades only where their nearest face is exposed to
   // the same wave. Resolve all contacts before changing the shared layout.
   const hits=[]
   if(structure)hits.push([{item:structure.item,point:orb,pane28:structure.pane28},1])
   city.within(x,z,radius,a=>{
     if(a===structure?.item||y>a.h+radius)return
     let px=0,pz=0,near=radius*radius
     const f=a.f
     for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
       const vx=f[i]-f[j],vz=f[i+1]-f[j+1]
       const t=min(1,max(0,((o.x-f[j])*vx+(o.z-f[j+1])*vz)/(vx*vx+vz*vz||1)))
       const dx=f[j]+vx*t-o.x,dz=f[j+1]+vz*t-o.z
       if(dx*dx+dz*dz<near){near=dx*dx+dz*dz;px=dx;pz=dz}
     }
     const dy=min(a.h-.04-o.y,0),range=hypot(px,pz,dy)
     if(near>=radius*radius||range>=radius)return
     if(range>.05&&city.trace(o,{x:px/range,y:dy/range,z:pz/range},range-.04))return
     hits.push([{item:a,point:{x:o.x+px,y:o.y+dy,z:o.z+pz}},.79-.54*range/radius])
   })
   for(const [target,factor] of hits)city.damage(target,ORION,factor)
   burst(orb,hit)
 }
 function step(dt){
   for(let i=flying.length-1;i>=0;i--){
     const a=flying[i],{d}=a
     const step=min(dt*speed,a.remaining)
     let len=d.y<0?min(step,max(0,-a.y/d.y)):step
     const wall=city.trace(a,d,len)
     if(wall)len=wall.distance
     let hit
     candidates(a.source,(v,k,r,y)=>{
       const x=v.x-a.x,z=v.z-a.z,h=y-a.y
       const t=min(len,max(0,d.x*x+d.z*z+d.y*h))
       const dy=max(0,abs(h-d.y*t)-(k===0?.51:.21))
       const square=(x-d.x*t)**2+(z-d.z*t)**2+dy*dy
       if(square>r*r||wall&&t>=len&&d.x*x+d.z*z+d.y*h>len)return
       hit=v;len=t
     })
     a.x+=d.x*len;a.y+=d.y*len;a.z+=d.z*len;a.remaining-=len
     if(hit||wall||len<step||a.remaining<=.0001||a.y<=0){
       impact(a,hit,hit?null:wall)
       flying.splice(i,1)
     }
   }
 }
 const packet=()=>flying.length?flying.map(a=>[a.id,a.team,q(a.x),q(a.y),q(a.z),q(a.d.x),q(a.d.y),q(a.d.z)]):undefined
 return {launch,step,flying,packet}
}
// Clients interpolate authoritative samples. They never decide contacts.
export function syncOrbs(s,rows){
 const old=s.orbs||[]
 s.orbs=(rows||[]).map(([id,team,x,y,z,dx,dy,dz])=>{
   const a=old.find(o=>o.id===id)||{id,team,x,y,z,d:{x:dx,y:dy,z:dz}}
   a.tx=x;a.ty=y;a.tz=z
   return a
 })
}
