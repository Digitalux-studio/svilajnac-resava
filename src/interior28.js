// One floor plan for walking, the room mesh and the room host. No scene
// objects here. Only the handful of lots within reach are materialised.
import {entrances28} from './entrances28.js'
import {windows28,lostWindow28} from './glazing28.js'
import {stairs28} from './stairs28.js'
import {access28,applyAccess28} from './roomAccess28.js'
import {floorPlan27,profile27,glazing27,occupied27,islandSafe27,rackSafe27} from './floorPlan27.js'
import {sides27,wallParts27,partitionGone27} from './breach27.js'
import {obstacles27} from './roomTour27.js'
const {abs,min,max}=Math
const solid=(x,z,u,v,a,b)=>({x,z,u,v,a,b})
export function planes28({x,z,u,v,a,b}){
 const left=x*u+z*v,depth=z*u-x*v
 return [[u,v,left+a],[-u,-v,a-left],[-v,u,depth+b],[v,-u,b-depth]]
}
export function cut28(r,low,high){
 return {rect28:r,x:r.x,z:r.z,y:(low+high)*.5,w:max(r.a,r.b),low,high,
   rows:[{base:low,top:high,planes:planes28(r)}]}
}
export function contains28(q,x,z,extra=0){
 const u=q.u,v=q.v,dx=x-q.x,dz=z-q.z
 return abs(dx*u+dz*v)<q.a+extra&&abs(dz*u-dx*v)<q.b+extra
}
function overlap(p,q,pad){
 const x=p.x-q.x,z=p.z-q.z,h=abs(p.u*q.u+p.v*q.v),v=abs(p.u*q.v-p.v*q.u)
 return abs(x*q.u+z*q.v)<q.a+p.a*h+p.b*v+pad&&abs(z*q.u-x*q.v)<q.b+p.b*h+p.a*v+pad&&
   abs(x*p.u+z*p.v)<p.a+q.a*h+q.b*v+pad&&abs(z*p.u-x*p.v)<p.b+q.b*h+q.a*v+pad
}
// Cut just the intervening part of a partition, preserving the rest of
// that room. Never leave a floating picture or shelf on a removed wall.
function overlaps(e,q,margin){
 let lo=0,hi=e.len
 const dx=e.x-q.x,dz=e.z-q.z
 for(let i=0;i<2;i++){
   const u=i?-q.v:q.u,v=i?q.u:q.v
   const s=dx*u+dz*v,t=e.u*u+e.v*v,r=(i?q.b:q.a)+margin
   if(abs(t)<1e-7){if(abs(s)>r)return;continue}
   const a=(-r-s)/t,b=(r-s)/t
   lo=max(lo,min(a,b));hi=min(hi,max(a,b))
   if(lo>=hi)return
 }
 return [lo,hi]
}
function trim(e,reservations,out){
 const cuts=[]
 for(const r of reservations){
   const gap=overlaps(e,r,.14)
   if(gap)cuts.push(gap)
 }
 if(!cuts.length){out.push(e);return}
 cuts.sort((a,b)=>a[0]-b[0])
 let t=0
 const take=end=>{
   if(end-t>.36)out.push({...e,x:e.x+t*e.u,z:e.z+t*e.v,len:end-t,source28:e})
 }
 for(const [a,b] of cuts){take(a);t=max(t,b)}
 take(e.len)
}
function doorZone(d,depth){
 return solid(d.x-d.nx*depth*.5,d.z-d.nz*depth*.5,d.u,d.v,d.width*.5+.11,depth*.5+.12)
}
const frame28=d=>solid(d.x,d.z,d.u,d.v,d.width*.5,.4)
const doorTop28=profile=>min(2.45,profile.tops[1]-.23)
export function floorFeet28(profile,f){return profile.tops[f]+(f?.021:0)}
export function floorTop28(profile,f){return profile.tops[f+1]-(f===profile.floors-1?.115:.152)}
export function roomSection28(plan,volume,f,wing,edits=access28(plan.item.id,f,wing)){
 const {cuts,doors28,flights,profile}=plan
 const breakage={cuts,rooms:{profile}}
 const lo=floorFeet28(profile,f),hi=floorTop28(profile,f)
 const base=plan.base28.get(volume)??floorPlan27(volume,sides27(volume),cuts)
 plan.base28.set(volume,base)
 const going=flights.filter(s=>s.floor===f&&s.wing===wing)
 const coming=flights.filter(s=>s.floor+1===f&&s.upperWing===wing)
 const wells=going.concat(coming)
 const reservations=wells.map(s=>s.clear)
 const limits=wells.map(s=>({...s.clear,a:s.clear.a+.28,b:s.clear.b+.20}))
 // Widen across the mouth of each flight. In a narrow house the only
 // door in the transverse wall can otherwise open directly into a rail.
 for(const s of wells){
   const q=f===s.floor?s.lowerApproach:s.upperApproach
   const landing={...q,a:s.well.a+.50,b:max(.49,q.b)}
   reservations.push(landing);limits.push(landing)
 }
 const entries=f?[]:doors28
 for(const d of entries){
   reservations.push(doorZone(d,1.68));limits.push(doorZone(d,1.64))
 }
 const blocked=(rect,pad=0)=>limits.some(r=>overlap(r,rect,pad))
 const r={...base,catalog28:base.sites,partitions:[]}
 for(const e of base.partitions){
   if(!partitionGone27(breakage,e,f))trim(e,reservations,r.partitions)
 }
 r.doors=base.doors.filter(e=>!partitionGone27(breakage,e,f)&&!reservations.some(t=>overlaps(e,t,.21)))
 r.sites=base.sites.filter(s=>occupied27(s,cuts,lo,hi)&&
    (s.fromWall||r.partitions.includes(s.anchor))&&
    !blocked(solid(s.cx,s.cz,s.u,s.v,1.285*s.scale,.67*s.scale),.035))
 r.islands=base.islands.filter(s=>islandSafe27(s,cuts,lo,hi)&&!blocked(solid(s.x,s.z,s.u,s.v,.59,.39),.11))
 r.racks=base.racks.filter(s=>rackSafe27(s,cuts,lo,hi)&&!blocked(solid(s.x,s.z,s.u,s.v,s.width*.5,.38),.04))
 if(edits)applyAccess28(base,r,edits)
 if(!r.sites.length&&!r.islands.length&&!r.racks.length){
   // Even a workshop too narrow for a bench has storage above head
   // height. Choose an intact wall, away from the outside threshold.
   for(const e of base.edges){
     if(e.len<.97)continue
     const width=min(1.22,e.len-.45)
     const x=e.x+e.u*e.len/2-e.nx*.26,z=e.z+e.v*e.len/2-e.nz*.26
     const rack={x,z,u:e.u,v:e.v,nx:-e.nx,nz:-e.nz,width,anchor:e}
     if(!rackSafe27(rack,cuts,lo,hi)||entries.some(d=>contains28(doorZone(d,.29),x,z,width*.5)))continue
     if(wells.some(s=>contains28(s.well,x,z,.13)))continue
     r.racks.push(rack)
   }
 }
 r.lamps=base.lamps.filter(([x,z])=>!wells.some(s=>contains28(s.well,x,z,.37)))
 const glazing=r.glazing28=glazing27(r,f,lo,hi,cuts)
 if(glazing.bay){
   const s=glazing.bay
   if(blocked(solid(s.x,s.z,s.u,s.v,1.02,.54)))delete glazing.bay
 }
 // Keep the original clearance test for curtains and furniture used
 // by the offline staircase solver. It no longer defines window positions.
 const shades=[]
 const pane=(s,span,y,h,d)=>{
   const rect=solid(s.x-d*s.nx,s.z-d*s.nz,s.u,s.v,span*.5,.38)
   const cut=cut28(rect,y-h*.5,y+h*.5)
   if(blocked(rect,.06)||shades.some(c=>(c.x-rect.x)**2+(c.z-rect.z)**2<2.45))return false
   shades.push(cut);return true
 }
 for(const s of glazing.sites)if(!pane(s,1.21*min(s.scale,(hi-lo-.056)/2.56),lo+1.684,1.178,.335))glazing.sites.delete(s)
 if(glazing.bay&&!pane(glazing.bay,1.21,lo+1.59,1.13,0))delete glazing.bay
 // Pedestrians still meet the sill. Build window strips lazily so the
 // authoritative server never tessellates a building to move a player.
 const doorsAndDamage=f?cuts:plan.apertures28
 let blocks,windows,walls
 function openings(){
   if(windows)return windows
   windows=[]
   for(const w of windows28(plan.item)){
     if(w.door28||w.panel28||w.floor!==f||w.wing!==wing)continue
     const q=cut28(solid(w.x,w.z,w.u,w.v,w.width*.5,w.depth),w.low,w.high)
     // Cut out the old atlas card and roller, without shearing off
     // planters on the street side. Keep the full depth inside for the
     // jamb, insulation and matching plaster surface.
     if(profile.kind==='house'&&w.model&&!plan.item.layers){
       const m=w.model,offset=(m.x-w.x)*w.nx+(m.z-w.z)*w.nz
       if(offset>-.095&&offset<.16){
         const line=q.rows[0].planes.find(e=>e[0]*w.nx+e[1]*w.nz>.999)
         if(line)line[2]=w.nx*w.x+w.nz*w.z+max(.133,offset+.166)
       }
     }
     q.frame28=w;q.removed28=lostWindow28(w,cuts)
     windows.push(q)
   }
   return windows
 }
 const radius=profile.kind==='shed'?min(.192,entries[0]?.width*.24||.18):.215
 return {volume,rooms:r,wing,lo,hi,going,coming,entries,radius,shadeCount28:shades.length,
   get windowCuts(){return openings()},
   get walls(){return walls??=wallParts27(volume,doorsAndDamage.concat(openings()))},
   get blocks(){return blocks??=obstacles27(r,f,lo,hi,wallParts27(volume,doorsAndDamage))}}
}
// Keep a compact working set. Damage invalidates just its owning plan,
// never the geometry or state of a neighbouring house or another match.
const recent=new Map()
export function layout28(a,damage){
 if(!a||a.kind)return null
 const previous=recent.get(a)
 if(previous&&previous.damage===damage)return previous
 const doors28=entrances28(a)
 if(!doors28.length)return null
 const profile=profile27(a),flights=stairs28(a,doors28[0])
 const cuts=damage?.cuts||[],doorTop=doorTop28(profile)
 const apertures28=[...cuts,...doors28.map(d=>cut28(frame28(d),-.2,doorTop))]
 const sections=[]
 const plan={walk28:true,item:a,profile,damage,doors28,flights,cuts,doorTop,apertures28,
   point:damage?.point||doors28[0],earlier:damage?.earlier,base28:new Map(),
   get rooms(){return this.sections(0)[0].rooms},
   sections(f){
     if(sections[f])return sections[f]
     const parts=a.layers?a.layers.filter(v=>v.index===f):[a]
     return sections[f]=parts.map((p,i)=>roomSection28(plan,p,f,i))
   }}
 if(recent.size>=48&&!previous)recent.delete(recent.keys().next().value)
 recent.set(a,plan)
 return plan
}
