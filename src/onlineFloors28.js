// Shared by a browser host and the dedicated room. A client may point to a
// door. Floors and stair heights are computed locally from its path, including
// crossings for which the user has already released the directional control.
import {town27} from './cityIndex27.js'
import {profile27} from './floorPlan27.js'
import {passage28,sillReach28} from './passage28.js'
import {entrances28} from './entrances28.js'
import {nearHinge28} from './occupancy28.js'
import {floorFeet28,layout28} from './interior28.js'

const {round}=Math
const near=(a,p,r=1.6)=>p.x>=a.l-r&&p.x<=a.r+r&&p.z>=a.t-r&&p.z<=a.b+r
function hinge(a,p){
 for(const door of entrances28(a))if(nearHinge28(door,p))return door
}
const levels=new WeakMap()
// A guest needs just the floor elevations, not meshes or furniture for
// buildings on the other side of town. Stair ownership changes at mid-rise.
function validLevel(a,floor,wing,mm,rise){
 let list=levels.get(a)
 if(!list){
   const profile=profile27(a)
   list=Array.from({length:profile.floors},(_,f)=>({
     y:round(floorFeet28(profile,f)*1000),
     wings:a.layers?a.layers.filter(v=>v.index===f).length:1
   }))
   levels.set(a,list)
 }
 const f=list[floor]
 if(!f||wing>=f.wings||mm<0)return false
 if(!rise)return floor?mm===f.y:mm<=f.y
 if(list.length===1)return false
 const other=list[floor+(mm<f.y?-1:1)]||f
 return Math.abs(mm-f.y)*2<=Math.abs(f.y-other.y)+2
}
// A process can host more people than the shared neighbourhood cache holds.
// Hold at most one plan per visitor, including the approach to the door
// before they have crossed the threshold. Never serialize it with the actor.
const plans=new WeakMap()

export function resetFloor28(u){
 plans.delete(u)
 u.room28=null;u.porch28=null;u.correct28=false
}

export function dropFloor28(city,u){
 if(u.porch28!=null&&(!u.hp||!city.hp[u.porch28])){
   city.occupants?.set(u,null)
   resetFloor28(u)
 }
 if(!u.room28)return
 if(city.hp[u.room28.id]){
   if(!u.hp)city.occupants?.set(u,null)
   return
 }
 city.occupants?.set(u,null)
 resetFloor28(u)
 u.y=1.68+city.lift(u.x,u.z)
}

// Returns null for street movement, false on a blocked segment or a new
// indoor state. The actor's previous storey always takes priority over hints.
export function walkInput28(city,u,m,enter,d){
 const last=u.room28,id=m.b
 if(id!=null&&(!Number.isInteger(id)||id<0||id>=city.items.length))return false
 let next=null,porch=null
 if(!enter&&(last||id!=null)){
   const a=city.items[last?.id??id]
   if(!a.kind&&city.hp[a.id]&&(last||near(a.extent||a,m,3.6))){
     const damage=city.holes.get(a.id)
     const door=!last&&hinge(a,m)
     // Start the shared hinge animation before the capsule reaches the
     // sill. An outside approach still has to pass normal street checks.
     const outside=door&&(m.x-door.x)*door.nx+(m.z-door.z)*door.nz>sillReach28
     if(last||((!outside||damage)&&near(a.extent||a,m))){
       let plan=plans.get(u)
       if(!plan||plan.item!==a||plan.damage!==damage){
         plan=layout28(a,damage)
         plans.set(u,plan)
       }else if(last&&!d)return last
       // Sub-centimetre slack covers input quantisation at the posts and
       // handrails. Only the two horizontal coordinates reach the solver.
       next=passage28(city,a,u,{x:m.x,z:m.z},last,.005,plan)
       if(next===false)return false
     }else if(plans.get(u)?.item!==a)plans.delete(u)
     if(!next&&(door||last&&hinge(a,m)))porch=a.id
   }else plans.delete(u)
 }else plans.delete(u)
 if(!next&&city.blocked(m.x,m.z,0))return false
 // Crossing a doorway in a delayed update cannot excuse walking through
 // another parcel. Check the segment from its outdoor end for a nearer hit.
 if(!enter&&d>.6&&(!last||!next)){
   const p=last?{x:m.x,z:m.z,y:1.55}:u,q=last?u:m
   const hit=city.trace(p,{x:(q.x-p.x)/d,y:0,z:(q.z-p.z)/d},d-.055)
   if(hit&&hit.item.id!==(last||next)?.id)return false
 }
 u.porch28=next?null:porch
 city.occupants?.set(u,next,next?plans.get(u):null,u.porch28)
 return next
}

// Stay wire-compatible with 20-field player rows. No extra bytes for street
// play. Every snapshot carries the complete sparse list, so dropped frames
// or a reconnect need no matching floor deltas. A correction bit is present
// only for a rejected passage. The receiver gives prediction time to settle.
export function snapshotFloors28(city,people,snap){
 let correct=0
 for(const u of people.values()){
   dropFloor28(city,u)
   if(u.correct28)correct|=1<<u.id
   const r=u.room28
   if(r)(snap.rooms28??=[]).push([u.id,r.id,r.floor,r.wing,round(r.height*1000),+!!r.onStair])
   else if(u.porch28!=null)(snap.doors28??=[]).push([u.id,u.porch28])
 }
 if(correct)snap.correct28=correct
 return snap
}

// Guests can see an opening before someone crosses it. Recompute the
// same distance check from the reported position, without loading a floor.
export function readPorches28(snap,rooms){
 if(snap.doors28===undefined)return null
 if(!Array.isArray(snap.doors28)||snap.doors28.length>30)return false
 const list=[],{items}=town27()
 for(const row of snap.doors28){
   if(!Array.isArray(row)||row.length!==2||!row.every(Number.isInteger))return false
   const [seat,id]=row,a=items[id]
   if(seat<0||seat>=30||rooms?.[seat]||list[seat]!=null||!a||a.kind)return false
   const person=snap.p.find(v=>v[0]===seat)
   if(!person||!person[4]||person[6]!==-1)return false
   const pos={x:person[1],z:person[2]}
   if(near(a.extent||a,pos,3.6)&&hinge(a,pos))list[seat]=id
 }
 return list
}

// The P2P authority is another browser. Bound all fields before they can
// select a floor plan, alter the camera or address a client-side array.
export function readFloors28(snap){
 if(snap.correct28!==undefined&&(!Number.isInteger(snap.correct28)||snap.correct28<0||snap.correct28>=(1<<30)))return false
 const rooms=snap.rooms28
 if(rooms===undefined)return null
 if(!Array.isArray(rooms)||rooms.length>30)return false
 const list=[],{items}=town27()
 for(const row of rooms){
   if(!Array.isArray(row)||row.length!==6||!row.every(Number.isInteger))return false
   const [seat,id,floor,wing,mm,rise]=row
   const a=items[id]
   if(seat<0||seat>=30||list[seat]||!a||a.kind||floor<0||wing<0||
      rise<0||rise>1||!validLevel(a,floor,wing,mm,rise))return false
   const person=snap.p.find(v=>v[0]===seat)
   if(!person||person[6]!==-1||!near(a.extent||a,{x:person[1],z:person[2]}))return false
   list[seat]={id,floor,wing,height:mm/1000,onStair:!!rise}
 }
 return list
}
