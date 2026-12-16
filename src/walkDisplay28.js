import * as T from 'three'
import {ground} from './layout.js'
import {paneOffset28} from './paneOffsets28.js'
import {otherGlass28,windows28,lostWindow28} from './glazing28.js'
import {panelCut28} from './panelPlane28.js'
import {glassView28} from './glassView28.js'
import {roomRange28} from './roomRange28.js'
import {visitors28} from './visitors28.js'
import {entryLook28} from './entryLook28.js'
import {assemble27} from './roomShell27.js'
import {furnish27} from './roomProps27.js'
import {roomPaint27} from './roomPaint27.js'
import {windowLights27} from './roomDay27.js'
import {Channel27} from './channel27.js'
import {portals28} from './portalView28.js'
import {reveal28} from './reveal28.js'
import {cut28,layout28} from './interior28.js'
const {min,max,hypot}=Math

export function exterior28(plan){
 const cuts=[...plan.cuts]
 for(const d of plan.doors28){
   // Include the original panel, glass, sills and porch trim. Keep nearby
   // wall and shop lettering outside the narrow doorway untouched.
   const entry=cut28({x:d.x-.425*d.nx,z:d.z-.425*d.nz,u:d.u,v:d.v,
      a:d.width*.5+.028,b:1.825},.026,plan.doorTop+.033)
   const light=windows28(plan.item).find(q=>q.door28===d)
   if(light){entry.frame28=light;entry.removed28=lostWindow28(light,plan.cuts)}
   cuts.push(entry)
   // Replace the complete projecting stoop with the continuous shallow
   // entrance. Cutting just the centre leaves two isolated chunks.
   cuts.push(cut28({x:d.x+.53*d.nx,z:d.z+.53*d.nz,u:d.u,v:d.v,
      a:max(.99,d.width*.5+.12),b:.61},-.012,.47))
 }
 for(let i=0;i<plan.profile.floors;i++)for(const part of plan.sections(i)){
   for(const w of part.windowCuts)cuts.push(w)
   for(const s of part.going)cuts.push(cut28(s.well,s.hi-.54,s.hi+.29))
 }
 for(const w of otherGlass28(plan.item))cuts.push(panelCut28(w))
 reveal28(plan,cuts)
 return {item:plan.item,cuts,ports:plan.cuts.length?null:portals28(plan)}
}

// The front-door walk solver must never be attracted to a window. This
// visual query reuses its neighbourhood and the same single local slot
// when approaching a side or garden facade far from the entrance.
export function gardenView28(){
 let x=Infinity,z=Infinity,gen=-1,item,window
 return (w,active)=>{
   const p=w.g.p
   if(w.inside||w.distance<5.6||!w.doors.length||w.g.driving||w.inactive)return
   if(gen!==w.generation||(p.x-x)**2+(p.z-z)**2>.54){
     x=p.x;z=p.z;gen=w.generation
     const last=item
     item=window=null
     let best=8.6*8.6
     for(const {item:a} of w.doors){
       if(x<a.l-9||x>a.r+9||z<a.t-9||z>a.b+9||item===a)continue
       const scale=a===last?.86:1
       for(const q of windows28(a)){
         if(q.floor||q.door28||q.panel28||q.low>2.55)continue
         const dx=x-q.x,dz=z-q.z,d=dx*q.nx+dz*q.nz
         if(d<-.09||d>9)continue
         const side=max(0,Math.abs(dx*q.u+dz*q.v)-q.width*.5)
         const k=(d*d+side*side)*scale
         if(k>=best)continue
         best=k;item=a;window=q
       }
     }
   }
   if(!item)return
   const dx=p.x-window.x,dz=p.z-window.z,d=dx*window.nx+dz*window.nz
   if(d<-.12)return
   const side=max(0,Math.abs(dx*window.u+dz*window.v)-window.width*.5)
   const dist2=d*d+side*side
   if(item!==w.plan?.item&&(dist2>=w.distance*w.distance*.45||w.plan&&w.distance<7.9&&dist2>9))return
   if(dist2>8.6*8.6)return
   return {item,dist2,near:dist2<(item===active?.item?7.55:6.15)**2}
 }
}

// Choose an approaching doorway for VISUAL preparation only. In a narrow
// court, the closest door can be the one behind us until the final steps.
// Rapier, occupancy and the wall tests continue to use the nearest surface.
export function approach28(){
 let x=Infinity,z=Infinity
 return w=>{
   const p=w.g.p,dx=x-p.x,dz=z-p.z
   x=p.x;z=p.z
   if(w.inside||w.inactive||!w.doors.length||w.closest?.cut||w.distance<1.44)return
   const travel=hypot(dx,dz)
   // Use actual travel while walking sideways or rotating the camera.
   const motion=travel>.006&&travel<1.5
   const u=motion?dx/travel:Math.sin(p.angle),v=motion?dz/travel:Math.cos(p.angle)
   if(!Number.isFinite(u+v))return
   let best=Infinity,target
   for(const q of w.doors){
     const d=q.door,a=x-d.x,b=z-d.z,k=u*a+v*b
     if(k<.3||k>21.95||k>best||a*d.nx+b*d.nz<k*.21)continue
     const side=Math.abs(v*a-u*b)
     if(side>min(2.26,.68+k*.087))continue
     const cost=k+side*2.15
     if(cost>=best)continue
     if(k>11.95&&paneOffset28(q.item.id+1)-paneOffset28(q.item.id)<=88)continue
     target=q;best=cost
   }
   if(!target)return
   const d=target.door
   return {item:target.item,distance:hypot(x-d.x,z-d.z)}
 }
}

// One indexed mesh for every level of a house. Prefetch geometry in short slices as the
// visitor approaches the door. Switching floors does not allocate or load
// anything. Drop least recently used rooms by both count and actual bytes.
export function walkDisplay28(scene,probe,wear){
 const glass=glassView28(scene,probe)
 const gates=entryLook28(scene),range=roomRange28(),garden=gardenView28(),approach=approach28()
 const mat=roomPaint27(true),u=mat.uniforms
 // A three-vertex dummy allows the main asynchronous shader warmup
 // to link the room material even if the initial camera faces the river.
 const warm=new T.BufferGeometry()
 warm.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9),3))
 warm.setAttribute('paint27',new T.Uint8BufferAttribute(new Uint8Array(12),4,true))
 warm.setAttribute('tone27',new T.Float32BufferAttribute(new Float32Array(12),4))
 warm.userData.windows=[{x:0,y:1,z:0,w:1,h:1,nx:1,nz:0}]
 const active=new T.Mesh(warm,mat)
 active.name='Prohodna zgrada';active.visible=false
 active.matrixAutoUpdate=false;active.renderOrder=-3
 scene.add(active)
 const shadows=windowLights27(mat),booth=new T.Scene(),proxy=new T.Mesh(active.geometry,mat)
 proxy.frustumCulled=false;booth.add(proxy)
 const channel=new Channel27(u)
 const dark=new Set(),cache=new Map()
 const local={},remote={}
 let memory=0,plan,visible,fall=null,floor=-1
 const cap=14*1024*1024
 const stats={builds:0,reused:0,canceled:0,activations:0,slices:0,staging:0,urgent:0}
 function request(task,next,budget){
   const switched=task.target!==next
   if(switched){
     if(task.iterator){task.iterator.return();task.iterator=null;stats.canceled++}
     task.target=next
   }
   if(!next)return
   if(cache.has(next)){
     const hit=cache.get(next)
     if(switched&&next!==plan){cache.delete(next);cache.set(next,hit);stats.reused++}
     return hit
   }
   task.iterator??=assemble27(next,furnish27,false,true)
   const stop=performance.now()+budget
   do{
     const {value,done}=task.iterator.next()
     if(done){
       task.iterator=null
       const g=value,shade=g.userData.shade
       const bytes=2*g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+shade.map.image.data.byteLength
       const slot={g,bytes,face:exterior28(next)}
       cache.set(next,slot);memory+=bytes;stats.builds++
       return slot
     }
     stats.slices++
   }while(performance.now()<stop)
 }
 const guests=visitors28(scene,warm,prepare)
 // The already open service pavilion and stand have no street threshold.
 // Expose their real glazing without building a second interior for them.
 const fixed=new Map(),faces=new Map()
 let fixedRevision=-1
 function facades(w,menu){
   if(menu||!w.items?.length||w.cx===Infinity){
     fixedRevision=-1;fixed.clear()
     return guests.faces
   }
   if(fixedRevision!==w.generation){
     fixedRevision=w.generation;fixed.clear()
     for(const item of w.items){
       if(item.key!==1082292215&&item.key!==398033592||w.city?.hp[item.id]===0)continue
       const cuts=otherGlass28(item).map(panelCut28)
       if(!cuts.length)continue
       const damage=w.city?.holes.get(item.id)
       if(damage)cuts.push(...damage.cuts)
       fixed.set(item.id,{item,cuts})
     }
   }
   if(!fixed.size)return guests.faces
   faces.clear()
   for(const [id,q] of guests.faces)faces.set(id,q)
   for(const [id,q] of fixed)faces.set(id,q)
   return faces
 }
 let visibleFaces=guests.faces
 const queue={
   limit:cap,cached:key=>cache.get(key),get busy(){return !!local.iterator||local.staging},
   ready:slot=>!wear||wear.warm28(slot.face,.76),
   request:key=>request(remote,key,.78),cancel:()=>request(remote,null,0)
 }
 function prune(){
   if(cache.size<=3&&memory<=cap)return
   for(const [key,slot] of cache){
     if(key===plan||key===local.target||slot.g===active.geometry&&fall||guests.faces.get(key.item.id)===slot.face)continue
     if(slot.g===active.geometry){active.geometry=proxy.geometry=warm;u.shadeMap27.value=null}
     if(cache.size<=3&&memory<=cap)break
     slot.g.dispose();cache.delete(key);memory-=slot.bytes
   }
 }
 function sync(next,slot,time){
   if(plan===next)return
   const old=plan
   plan=next;floor=-1;visible=null
   range.setup(next?slot.g:null)
   channel.load([])
   if(!next){if(!fall)active.visible=false;return}
   fall=null;active.visible=true;stats.activations++
   const {g,face}=slot
   active.geometry=proxy.geometry=g
   visible=face;shadows.reset()
   prepare(u,g,next,old,time)
 }
 function prepare(u,g,next,old,time){
   const {shade}=g.userData
   u.roomBounds.value.copy(shade.bounds);u.grid27.value.copy(shade.grid)
   u.shadeMap27.value=shade.map;u.failure27.value.w=0
   u.lamps27.value=dark.has(next.item.id)?0:1
   const door=next.doors28[0]
   for(const [i,box] of [u.doorA.value,u.doorB.value].entries()){
     const hit=next.cuts[i]
     if(hit){
       const fresh=old?.item===next.item&&i===next.cuts.length-1
       box.set(hit.x,ground(hit.x,hit.z)+hit.y,hit.z,time-(fresh?0:10))
     }else if(i===0)box.set(door.x,ground(door.x,door.z)+1.47,door.z,time-10)
     else box.set(0,-10000,0,-10)
   }
 }
 function step(g,dt,time,menu,arrival=false){
   const w=g.walk28
   if(!w)return
   w.update()
   const ahead=!menu&&approach(w)
   const distance=ahead?.distance??w.distance
   const side=!menu&&!ahead&&garden(w,plan)
   const visual=ahead||side
   let next=menu?null:visual?layout28(visual.item,w.city?.holes.get(visual.item.id)):w.plan
   // A long public facade needs a longer lead-in than a small house.
   // Decode one plan at most, and only on foot near its actual entrance.
   if(!next&&!menu&&!w.g.driving&&w.closest&&w.distance<22){
     const {item:a}=w.closest
     if(paneOffset28(a.id+1)-paneOffset28(a.id)>88)next=layout28(a,w.city?.holes.get(a.id))
   }
   const nearby=next&&(w.inside||side?.near||(ahead||w.plan===next)&&distance<(next===plan?10.75:9.35))
   if(plan&&!menu&&g.disaster?.structures?.hp[plan.item.id]===0){
     const a=plan.item,point=g.disaster.structures.point(a),base=ground(a.x,a.z)
     const dx=point.x-a.x,dz=point.z-a.z,n=max(.35,hypot(dx,dz))
     u.slab27.value.set(dx/n,dz/n,base,max(a.h,1))
     u.failure27.value.set(point.x,base+point.y,point.z,.001)
     fall={t:0,span:min(1.66,.86+a.h*.031)}
   }
   // A glance at a garden window (often the next property) must not
   // force a synchronous build. Only a physical threshold or an explicit
   // arrival can consume the rest of a job in this frame.
   const instant=w.inside||!side&&distance<2.38||arrival&&nearby
   const id=next?.item.id,big=next&&paneOffset28(id+1)-paneOffset28(id)>88
   const pace=big?(nearby?3.3:2.2):1.12
   const slot=request(local,next,instant?Infinity:pace)
   local.staging=!!(slot&&wear&&plan!==next&&!wear.warm28(slot.face,instant?Infinity:pace))
   if(local.staging)stats.staging++
   if(instant&&next&&plan!==next&&!arrival)stats.urgent++
   sync(nearby&&slot&&!local.staging?next:null,slot,time)
   if(!menu&&(g.disaster?.online||g.disaster?.structures?.glass?.size)){
     guests.step(w,plan,queue,slot?.bytes||0,dt,time)
   }else{
     if(remote.iterator||remote.target)queue.cancel()
     guests.clear()
   }
   prune()
   gates.update(w,plan,dt,menu,guests.faces)
   visibleFaces=facades(w,menu)
   glass.step(g,dt,menu,visible,visibleFaces,gates)
   if(fall){
     fall.t+=dt
     const k=fall.t/fall.span
     u.failure27.value.w=min(1,k);u.lamps27.value=k<.105||k>.153&&k<.19?1:.04
     if(k>=.96||menu||!g.disaster){fall=null;active.visible=false;u.failure27.value.w=0}
   }
   if(!plan)return
   // Let the exterior wall and closed leaf reject hidden fragments
   // before shading furniture. Indoors the room itself is the occluder.
   active.renderOrder=w.inside&&w.distance>.27?-3:7
   const f=w.inside?.floor??-1
   if(f!==floor){
     floor=f;channel.load(active.geometry.userData.screens.filter(s=>s.floor===f))
     shadows.reset()
   }
   const target=dark.has(plan.item.id)?0:.99
   u.lamps27.value+=(target-u.lamps27.value)*(1-Math.exp(-dt*14))
   channel.tick(g.p,time)
   return visible
 }
 function prime(view){
   // A shader link alone may defer GPU validation until first use.
   // Do that once on a tiny viewport, while other city shaders warm up.
   if(active.geometry!==warm)return
   shadows.bake(view,booth,proxy,view.camera)
   view.grade.prepareFX([active,gates.frames,gates.leaves,glass.mesh],scene,view.camera,view.level)
   shadows.reset()
 }
 function bake(view){
   if(guests.faces.size)guests.bake(view)
   if(plan)shadows.bake(view,booth,proxy,view.camera,range.full)
 }
 function light(){
   if(!plan)return
   const id=plan.item.id
   if(dark.has(id))dark.delete(id);else dark.add(id)
   return !dark.has(id)
 }
 return {step,active,range,gates,glass,channel,guests,light,prime,bake,shadows,stats,
   get faces(){return visibleFaces},get plan(){return plan},get memory(){return memory},get cached(){return cache.size}}
}
