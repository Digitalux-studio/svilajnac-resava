// Show a neighbour crossing a different doorway from ours. Share the
// geometry cache and assembly budget with the local walk. Never build
// a complete second city, and never create a camera or mesh per player.
import * as T from 'three'
import {roomPaint27} from './roomPaint27.js'
import {windowLights27} from './roomDay27.js'
import {layout28} from './interior28.js'
import {nearHinge28} from './occupancy28.js'

export function visitors28(scene,warm,prepare){
 const candidates=new Map(),faces=new Map(),units=[],rank=[]
 let prior=null
 function unit(){
   const mat=roomPaint27(true),shadows=windowLights27(mat)
   const mesh=new T.Mesh(warm,mat)
   mesh.name='Prolaz suseda';mesh.visible=false
   mesh.matrixAutoUpdate=false;mesh.renderOrder=7
   scene.add(mesh)
   const stage=new T.Scene(),proxy=new T.Mesh(warm,mat)
   proxy.frustumCulled=false;stage.add(proxy)
   return {mesh,proxy,stage,shadows,u:mat.uniforms,plan:null}
 }
 function release(q){
   if(!q.plan)return
   faces.delete(q.plan.item.id)
   q.mesh.visible=false;q.u.shadeMap27.value=null
   q.mesh.geometry=q.proxy.geometry=warm
   q.plan=null
 }
 function clear(){
   if(!prior)return
   for(const q of units)release(q)
   candidates.clear();rank.length=0;prior=null
 }
 function step(w,main,queue,activeBytes,dt,time){
   const s=w.g.disaster,p=w.g.p
   if(s!==prior)clear()
   if(!s?.structures||!w.doors.length){clear();queue.cancel();return}
   prior=s
   for(const e of candidates.values()){e.fresh=false;e.ttl-=dt}
   // A broken side or rear window can reveal a room before we ever see
   // its front door. Prefer occupied lots and use the same two spare
   // meshes and time slice for all other openings, including offline.
   if(s.structures.glass?.size)for(const a of w.items){
     if(a.id===main?.item.id||!s.structures.hp[a.id]||!s.structures.glass.slots(a.id)?.size)continue
     const dist=(Math.max(0,p.x-a.r,a.l-p.x))**2+(Math.max(0,p.z-a.b,a.t-p.z))**2
     if(dist>22*22)continue
     const e=candidates.get(a.id)||{item:a}
     e.score=dist+130;e.ttl=.84;e.fresh=true
     candidates.set(a.id,e)
   }
   if(s.online)for(const u of s.actors){
     const id=u.room28?.id??u.porch28
     if(id==null||id===main?.item.id||!(u.hp>0)||u.driving)continue
     const known=candidates.get(id)
     if(known?.fresh&&known.occupied===time)continue
     for(const {door:d,item} of w.doors){
       if(item.id!==id)continue
       const distance=(p.x-d.x)**2+(p.z-d.z)**2
       if(distance>22*22||!u.room28&&!nearHinge28(d,u,true))continue
       const e=known||{item}
       e.score=distance*(faces.has(id)?.78:1)
       e.fresh=true;e.ttl=1.3;e.occupied=time
       if(!known)candidates.set(id,e)
       break
     }
   }
   rank.length=0
   for(const [id,e] of candidates){
     if(e.ttl<=0||!s.structures.hp[id]||main?.item.id===id){candidates.delete(id);continue}
     rank.push(e)
   }
   if(rank.length>1)rank.sort((a,b)=>a.score-b.score)
   let bytes=activeBytes,asked=false,n=0
   for(const e of rank){
     if(n===2)break
     const item=e.item,damage=s.structures.holes.get(item.id)
     const plan=e.plan&&e.plan.damage===damage?e.plan:(e.plan=layout28(item,damage))
     if(plan!==e.sized){e.sized=plan;e.bytes=0}
     if(!plan||e.bytes+bytes>queue.limit)continue
     let slot=queue.cached(plan)
     if(!slot&&!asked&&!queue.busy){
       slot=queue.request(plan);asked=true
     }
     // Pinned local geometry always has first claim on the cache.
     if(!slot)continue
     e.bytes=slot.bytes
     if(slot.bytes+bytes>queue.limit)continue
     if(!faces.has(item.id)&&!queue.ready(slot))continue
     e.slot=slot;bytes+=slot.bytes
     rank[n++]=e
   }
   if(!asked)queue.cancel()
   rank.length=n
   for(const q of units){
     if(q.plan&&!rank.some(e=>e.plan===q.plan))release(q)
   }
   for(const e of rank){
     let q=units.find(o=>o.plan===e.plan)
     if(!q){
       q=units.find(o=>!o.plan)
       if(!q){q=unit();units.push(q)}
       q.mesh.geometry=q.proxy.geometry=e.slot.g
       q.mesh.visible=true;q.shadows.reset()
       q.plan=e.plan;faces.set(q.plan.item.id,e.slot.face)
       prepare(q.u,e.slot.g,q.plan,null,time)
     }
     q.u.clock27.value=time
     e.slot=null
   }
 }
 function bake(view){
   for(const q of units)if(q.plan)q.shadows.bake(view,q.stage,q.proxy,view.camera)
 }
 function reset(){for(const q of units)q.shadows.reset()}
 return {step,bake,clear,reset,faces}
}
