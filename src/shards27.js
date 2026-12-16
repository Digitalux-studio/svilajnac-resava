import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {breakKits27} from './shardKits27.js'
import {opening27} from './breach27.js'

const {min,max,abs,sqrt,hypot,round,floor}=Math
const up=new T.Vector3(0,1,0),identity=new T.Quaternion()
const scale=new T.Vector3(1,1,1),point=new T.Vector3(),rotation=new T.Quaternion(),compose=new T.Matrix4()
const step27=1/60
let ready=false
function hasPhysics(){
 if(ready)return true
 // Node-only visual builders can run before Rapier's asynchronous init.
 // The game has already initialised WASM before entering a match.
 try{ready=!!R.version()}catch{return false}
 return ready
}
function localPart([x,y,z,w,h,d,c,k]){
 const matrix=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
 return {matrix,c,k}
}
// A small isolated fixed-step world, local to the event for numerical
// precision. It cannot move the network player or change the shared cover.
// The colliders are 3D, including the intact returns of a broken wall.
export function solveBurst27(a,p,plan,seed,surface){
 if(!hasPhysics())return
 const vehicle=a.kind===2||a.kind==null,stone=a.kind===1
 const origin=vehicle?{x:a.x,y:.88,z:a.z}:p
 const ox=origin.x,oz=origin.z,oy=surface(ox,oz)
 const world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=step27;world.numSolverIterations=4;world.maxCcdSubsteps=2
 const queue=new R.EventQueue(true)
 const staticParts=new Set(),dynamic=new Map()
 const bodies=[],dust=[],drivers=[]
 let chassis,rise,attitude,centreHeight
 const normal=new T.Vector3(surface(ox-1,oz)-surface(ox+1,oz),2,surface(ox,oz-1)-surface(ox,oz+1)).normalize()
 const slope=new T.Quaternion().setFromUnitVectors(up,normal)
 const axis=new T.Euler()
 function wall(x,y,z,w,h,d,q){
   if(w<=.004||h<=.004||d<=.004||!Number.isFinite(x+y+z+w+h+d))return
   const def=R.ColliderDesc.cuboid(w*.5,h*.5,d*.5).setTranslation(x,y,z).setFriction(.88).setRestitution(.073)
   if(q)def.setRotation(q)
   staticParts.add(world.createCollider(def).handle)
 }
 wall(-normal.x*.86,-normal.y*.86,-normal.z*.86,54,1.72,54,slope)
 if(plan&&!plan.rooms.profile.open){
   for(const piece of [...plan.walls,...plan.rooms.solids]){
     const {x,z,w,h,d,a,base}=piece
     if((x-ox)**2+(z-oz)**2>(6+w*.5)**2)continue
     if(base>p.y+4.5)continue
     wall(x-ox,base+h*.5-.06,z-oz,w,h,d,rotation.setFromEuler(axis.set(0,a,0)))
   }
   // Keep fragments which fall indoors on the slab they actually hit.
   // The short overlap around each opening avoids infinite planes
   // spanning a street or an unrelated building across the road.
   for(const c of plan.cuts){
     const e=c.edge
     const m=max(0,min(e.len,(c.x-e.x)*e.u+(c.z-e.z)*e.v))
     const x=e.x+m*e.u-ox,z=e.z+m*e.v-oz
     if(x*x+z*z>8**2)continue
     const q=rotation.setFromEuler(axis.set(0,e.a,0))
     const span=max(.29,min(8,m*2,(e.len-m)*2))
     for(const level of plan.rooms.profile.tops){
       if(level>p.y+3)continue
       wall(x-e.nx*1.9,level-.128,z-e.nz*1.9,span,.16,3.81,q)
     }
   }
 }else if(vehicle){
   const yaw=a.a??a.angle??a.yaw??0,bus=a.key==='coach0'||a.key==='coach1'
   const w=bus?2.43:a.vehicle?2.11:1.62,d=bus?10.3:a.vehicle?4.35:3.54
   centreHeight=bus?.87:a.vehicle?.638:.487
   // The shared wreck keeps its road position and heading. Its unsupported
   // suspension can rise, pitch, roll and strike the ground on either side.
   const k=bus?.34:a.vehicle?.75:1
   const desc=R.RigidBodyDesc.dynamic().setTranslation(0,centreHeight+.021,0)
     .setLinvel(0,3.18*k,0).enabledTranslations(false,true,false)
     .enabledRotations(true,false,true).setLinearDamping(.25).setAngularDamping(1.37)
     .setAngvel({x:Math.cos(yaw)*.64*k,y:0,z:-Math.sin(yaw)*.64*k})
   chassis=world.createRigidBody(desc)
   const collider=R.ColliderDesc.cuboid(w*.5,centreHeight,d*.5)
     .setRotation(rotation.setFromEuler(axis.set(0,yaw,0))).setFriction(.81).setDensity(334).setRestitution(.29)
   staticParts.add(world.createCollider(collider,chassis).handle)
   attitude=new T.Quaternion()
 }else if(!stone){
   // The collapsed inner floor forms a low support. Large fragments
   // resting on it remain visible above the permanent aggregate mound.
   const dx=a.x-ox,dz=a.z-oz
   if(hypot(dx,dz)<17)wall(dx,.035,dz,min(8,.48*a.w),min(1.5,a.h*.132),min(8,.48*a.d))
 }
 breakKits27(a,origin,plan,seed,row=>{
   if(bodies.length>=64)return
   const {pos,size,vel,rot,spin,delay,density,bounce}=row
   const [w,h,d]=size
   if(!Number.isFinite(w+h+d+pos[0]+pos[1]+pos[2])||min(w,h,d)<.009)return
   const q=rotation.setFromEuler(axis.set(...rot,'YXZ'))
   const start=round(delay*60)
   const desc=R.RigidBodyDesc.dynamic().setTranslation(...pos).setRotation(q)
     .setLinvel(...vel).setAngvel({x:spin[0],y:spin[1],z:spin[2]})
     .setLinearDamping(.18).setAngularDamping(.62)
     .setCanSleep(true).setEnabled(start===0)
   if(min(w,h,d)<.084)desc.setCcdEnabled(true)
   const b=world.createRigidBody(desc)
   const shape=R.ColliderDesc.cuboid(w*.497,h*.497,d*.497).setFriction(.71)
     .setDensity(density).setRestitution(bounce).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
   const coll=world.createCollider(shape,b)
   const body={b,start,visual:row.parts.map(localPart),size,id:bodies.length,resting:false,
     transform:new T.Matrix4(),shown:false,sound:false}
   if(row.plate){
     const x=ox+pos[0],y=oy+pos[1],z=oz+pos[2]
     const inverse=new T.Matrix4().compose(point.set(x,y,z),q,scale).invert()
     // The source material and UVs stay on the real facade. Its nearest
     // frames, panes and ledges follow this body's rigid transform.
     body.driver={x,y,z,w,h,u:Math.cos(rot[1]),v:-Math.sin(rot[1]),inverse,delta:new T.Matrix4()}
     drivers.push(body.driver)
   }
   dynamic.set(coll.handle,body);bodies.push(body)
 })
 let ticks=0,steps=0,done=false,awake=bodies.length,contacts=0
 const end=vehicle?211:plan?223:249
 function contact(h,k,begin){
   if(!begin)return
   contacts++
   if(ticks<7||dust.length>=18)return
   const body=staticParts.has(h)?dynamic.get(k):staticParts.has(k)?dynamic.get(h):null
   if(!body||body.sound||body.size[0]<.205)return
   const q=body.b.translation()
   body.sound=true
   dust.push({x:q.x+ox,y:q.y+oy,z:q.z+oz,t:ticks/60,
     size:min(1.55,.117+sqrt(body.size[0]*body.size[1])*.89),id:body.id})
 }
 function sample(){
   if(chassis){
     // Settle to the same canonical pose as a client that joined later.
     const f=1-T.MathUtils.smoothstep(ticks,61,92)
     const q=chassis.rotation()
     attitude.set(q.x,q.y,q.z,q.w).slerp(identity,1-f)
     rise=f*(chassis.translation().y-centreHeight)
   }
   for(const r of bodies){
     if(r.start>ticks||r.resting&&r.b.isSleeping())continue
     const b=r.b
     const pos=b.translation(),q=b.rotation()
     point.set(ox+pos.x,oy+pos.y,oz+pos.z)
     rotation.set(q.x,q.y,q.z,q.w)
     r.transform.compose(point,rotation,scale)
     if(r.driver)r.driver.delta.multiplyMatrices(r.transform,r.driver.inverse)
     r.shown=abs(pos.x)+abs(pos.z)<40&&pos.y>-.8
     r.resting=b.isSleeping()
   }
 }
 function finish(){
   if(done)return
   done=true;awake=0
   queue.free();world.free();chassis=null
   for(const o of bodies)o.b=null
   dynamic.clear();staticParts.clear()
 }
 function advance(n=1){
   if(done)return 0
   let took=0
   while(n-->0&&ticks<end){
     ticks++
     for(const r of bodies)if(r.start===ticks&&r.start>0)r.b.setEnabled(true)
     world.step(queue);took++;steps++
     queue.drainCollisionEvents(contact)
     if(ticks%12===0&&ticks>=48){
       awake=0
       for(const r of bodies)if(!r.b.isSleeping())awake++
       if(!awake)break
     }
   }
   sample()
   if(!awake||ticks>=end)finish()
   return took
 }
 function suspension(out,x,y,z){
   if(done||!attitude||ticks>=92||!Number.isFinite(rise))return false
   out.makeRotationFromQuaternion(attitude)
   point.set(x,y+centreHeight,z).applyMatrix4(out)
   out.setPosition(x-point.x,y+centreHeight+rise-point.y,z-point.z)
   return true
 }
 function draw(output,shadow,sink=0){
   for(const r of bodies)if(r.shown){
     if(shadow&&!sink){
       const e=r.transform.elements
       const [w,h,d]=r.size
       const extent=i=>abs(w*e[i])+abs(h*e[4+i])+abs(d*e[8+i])
       const y0=oy-((e[12]-ox)*normal.x+(e[14]-oz)*normal.z)/normal.y
       const clearance=e[13]-.5*extent(1)-y0
       if(clearance<.56)shadow(e[12],y0,e[14],extent(0),extent(2),max(0,clearance),slope)
     }
     for(const part of r.visual){
       compose.multiplyMatrices(r.transform,part.matrix)
       if(sink)compose.elements[13]-=sink*max(.94,compose.elements[13]-oy+1.2)
       output(compose,part.c,part.k)
     }
   }
 }
 sample()
 return {bodies,dust,drivers,advance,draw,finish,suspension,get done(){return done},get ticks(){return ticks},
   get contacts(){return contacts},get active(){return awake},get steps(){return steps}}
}

// Bodies are local transient details. The underlying rubble pile, walk
// height, openings and wall collision come from the shared compact state.
// On arrival reconstruct final near poses gradually, never a replayed blast.
export function shards27(surface){
 const jobs=new Map(),settled=new Map(),covered=new Map(),near=[],cars=new WeakMap()
 const limit=4,visible=10,history=36
 let cursor=0,dirty=true,lastX=Infinity,lastZ=Infinity
 let warm=false
 // Compile the isolated contact/CCD path while Disaster prepares its
 // materials. No fixtures enter the game or the active fragment budget.
 function prime(){
   if(warm||!hasPhysics())return
   const body=solveBurst27({kind:2,x:0,z:0},null,null,1,()=>0)
   try{body.advance(10);warm=true}finally{body.finish()}
 }
 function key(a,p,plan){
   const id=a.id??0
   const code=(round(p.x*37)^round(p.z*13)^round(p.y*93))>>>0
   return [id,plan?(plan.earlier?2:1):0,code].join('/')
 }
 function start(a,p,plan,stamp,id=a.id,catchup=false){
   if(!hasPhysics()||!p)return
   const slot=a.kind===2||a.kind==null
   const k=a.kind==null?'fleet/'+id:key(a,p,plan)
   if(jobs.has(k)||settled.has(k))return
   if(jobs.size>=limit){
     if(catchup)return
     const first=Array.from(jobs).find(([,r])=>r.catchup)||jobs.entries().next().value
     first[1].sim.finish();jobs.delete(first[0])
   }
   dirty=true
   const index=(id*7+(plan?(plan.earlier?2:1):0))>>>0
   const sim=solveBurst27(a,p,plan,index,surface)
   if(!sim)return
   if(slot)cars.set(a,sim)
   jobs.set(k,{k,id:a.id,x:slot?a.x:p.x,z:slot?a.z:p.z,partial:!!plan,sim,stamp,catchup})
 }
 function reset(){
   for(const r of jobs.values())r.sim.finish()
   jobs.clear();settled.clear();covered.clear();cursor=0;dirty=true;near.length=0
 }
 function clearFleet(i){
   const k='fleet/'+i
   jobs.get(k)?.sim.finish()
   if(jobs.delete(k)||settled.delete(k))dirty=true
 }
 function drop(id,now){
   for(const list of [jobs,settled])for(const [k,r] of list)if(r.id===id&&r.partial){
     r.sim.finish();list.delete(k);dirty=true
     // Old chips stay on the sill until the new rubble reaches them.
     if(!r.catchup&&now!=null&&covered.size<6)covered.set(k,{...r,at:now})
   }
 }
 function restore(plans,near,now,x,z){
   if(!hasPhysics()||jobs.size||(++cursor%6!==0))return
   // Stream at most one old cluster per pass, and prioritise open rooms.
   let quota=visible
   for(const model of plans?.values()||[]){
     const plan=model.userData.plan,a=plan.item
     if(plan.rooms.profile.open||model.userData.falling)continue
     const {point:p,earlier:first}=plan
     if((x-p.x)**2+(z-p.z)**2>32**2)continue
     if(first){
       if(--quota<0)return
       const h=key(a,first,{})
       if(!jobs.has(h)&&!settled.has(h)){
         start(a,first,opening27(a,first),now,a.id,true)
         return
       }
     }
     if(--quota<0)return
     const k=key(a,p,plan)
     if(jobs.has(k)||settled.has(k))continue
     start(a,p,plan,now,a.id,true)
     return
   }
   for(const row of near){
     if(row.d>28**2)break
     const {a,hit:p}=row
     if(!p)continue
     if(--quota<0)return
     const k=key(a,p,null)
     if(jobs.has(k)||settled.has(k))continue
     start(a,p,null,now,a.id,true)
     return
   }
 }
 function frame(now,x,z,output,fx,shadow,clear){
   const changed=dirty||jobs.size||covered.size||(x-lastX)**2+(z-lastZ)**2>=9
   if(!changed)return false
   lastX=x;lastZ=z;dirty=false
   clear?.()
   let cap=visible,oldBudget=3
   for(const [k,r] of jobs){
     const {sim,catchup}=r
     if((r.x-x)**2+(r.z-z)**2>130**2){sim.finish();jobs.delete(k);continue}
     const n=catchup?oldBudget:min(6,max(0,floor((now-r.stamp)/step27+1e-5)-sim.ticks))
     if(n>0){
       const spent=sim.advance(n)
       if(catchup)oldBudget-=spent
     }
     if(sim.done){
       r.catchup=false
       settled.set(k,r);jobs.delete(k)
       if(settled.size>history)settled.delete(settled.keys().next().value)
       continue
     }
     if(catchup)continue
     sim.draw(output,shadow);cap--
     for(const f of sim.dust){
       const u=(sim.ticks/60-f.t)/.91
       if(u<0||u>=1)continue
       const size=f.size*(.71+u*2.19)
       fx.puff(f.x,f.y+.37*u,f.z,size,(1-u)**2*.64,f.id+u*.7,0x9f8a74,0,u,size*.72,f.id*1.41)
     }
   }
   for(const [k,r] of covered){
     const fade=T.MathUtils.smoothstep(now-r.at,.43,1.285)
     if(fade>=1)covered.delete(k)
     else if(cap>0){r.sim.draw(output,shadow,fade);cap--}
   }
   near.length=0
   for(const r of settled.values()){
     r.d=(r.x-x)**2+(r.z-z)**2
     if(r.d<59**2)near.push(r)
   }
   if(near.length>cap)near.sort((a,b)=>a.d-b.d)
   for(const r of near)if(cap-->0)r.sim.draw(output,shadow)
   return true
 }
 function drivers(a,p){return jobs.get(key(a,p,null))?.sim.drivers}
 function recoil(a,y,out){return cars.get(a)?.suspension(out,a.x,y,a.z)}
 return {prime,start,drop,clearFleet,reset,restore,frame,recoil,drivers,jobs,settled,get size(){return jobs.size+settled.size+covered.size}}
}
