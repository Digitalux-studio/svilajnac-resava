// Two borrowed sedan shells. Keep per-patrol paint, fade and rolling wheel
// state private so the parked cars elsewhere in town never change.
import * as T from 'three'
import {ground} from './layout.js'
import {road27,beacon27} from './beacon27.js'
import {createParkedCar} from './models.js'

function unit(scene){
 const car=createParkedCar(0xe8edf4,1),materials=[]
 car.name='Patrola · Tuđi dug'
 let wheel
 for(const part of [...car.children]){
   const base=part.material,mat=base.clone()
   mat.onBeforeCompile=base.onBeforeCompile
   mat.customProgramCacheKey=base.customProgramCacheKey
   mat.alphaHash=true
   materials.push(mat)
   if(!base.userData.lifeWheel){part.material=mat;continue}
   const geo=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(part.geometry.attributes))geo.setAttribute(name,attr)
   geo.setIndex(part.geometry.index)
   wheel=new T.InstancedBufferAttribute(new Float32Array(1),1).setUsage(T.DynamicDrawUsage)
   geo.setAttribute('lifeWheel',wheel)
   const trim=new T.InstancedMesh(geo,mat,1)
   trim.setMatrixAt(0,new T.Matrix4())
   car.remove(part);car.add(trim)
 }
 const pieces=[]
 const block=(...p)=>pieces.push(p)
 block(0,1.516,.14,1.31,.075,.282,0x162035)
 for(const s of [-1,1]){
   block(s*.394,1.596,.14,.531,.099,.258,0x224ab0)
   block(s*.887,.608,.019,.031,.248,1.724,0x173d6f)
   block(s*.889,.457,.019,.03,.029,1.724,0x3273ae)
   block(s*.493,1.476,.14,.17,.066,.215,0x111b2c)
   block(s*.195,.526,-2.005,.18,.035,.026,0x24456a)
 }
 const decor=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({alphaHash:true}),pieces.length)
 const matrix=new T.Matrix4()
 pieces.forEach(([x,y,z,w,h,l,color],i)=>{
   decor.setMatrixAt(i,matrix.makeScale(w,h,l).setPosition(x,y,z))
   decor.setColorAt(i,new T.Color(color))
 })
 car.add(decor)
 materials.push(decor.material)
 const beacon=beacon27(car,materials)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.05,4.37),new T.MeshBasicMaterial({color:0x141824,transparent:true,opacity:.35,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.033;car.add(shadow)
 scene.add(car)
 const blue=new T.Color(2.2,3.4,9),red=new T.Color(7,1.3,.85),dim=new T.Color(.07,.09,.21)
 let alpha=0,phase=-1
 return (u,story,dt,time,road)=>{
   alpha=u?(u.alpha??1):story?Math.max(0,alpha-1.65*dt):0
   car.visible=alpha>.001
   if(!car.visible)return
   if(u){
     const dx=-Math.sin(u.yaw),dz=-Math.cos(u.yaw)
     car.position.set(u.x,ground(u.x,u.z)+.018,u.z)
     const pitch=Math.atan2(ground(u.x+dx,u.z+dz)-ground(u.x-dx,u.z-dz),2)
     car.rotation.set(pitch,u.yaw,0,'YXZ')
     wheel.setX(0,u.wheel||0);wheel.needsUpdate=true
   }
   for(const m of materials)m.opacity=alpha
   shadow.material.opacity=.35*alpha
   const blink=beacon(u,alpha,time,road)
   if(blink!==phase){
     phase=blink
     for(const i of [1,5])decor.setColorAt(i,blink===0?blue:dim)
     for(const i of [6,10])decor.setColorAt(i,blink===1?red:dim)
     decor.instanceColor.needsUpdate=true
   }
 }
}
// Each pickup is one instanced draw. Assemble it only on first approach.
function pickup(scene,kind){
 const parts=[]
 const add=(x,y,z,w,h,l,color)=>parts.push([x,y,z,w,h,l,color])
 const brown=0x753f29,brass=0xc89b52,ink=0x191f27,paper=0xffe6a8
 if(kind==='case'){
   add(0,.27,0,.72,.48,.247,brown)
   add(0,.27,0,.727,.491,.044,0x3e241a)
   for(const sign of [-1,1]){
     add(sign*.233,.27,0,.05,.504,.26,0x442819)
     add(sign*.233,.359,.133,.069,.055,.012,brass)
     add(sign*.09,.545,0,.021,.081,.035,brass)
     for(const y of [.064,.473])add(sign*.323,y,0,.086,.084,.261,brass)
   }
   add(0,.583,0,.206,.041,.044,ink)
   add(.078,.332,.127,.135,.082,.012,paper)
 }else if(kind==='recorder'){
   add(0,.174,0,.474,.30,.158,ink)
   add(0,.174,.08,.445,.239,.013,0x737c78)
   add(0,.195,.09,.258,.137,.018,0x282323)
   for(const s of [-1,1]){
     add(s*.069,.202,.102,.065,.065,.01,paper)
     add(s*.069,.202,.108,.024,.024,.01,ink)
     for(let i=0;i<8;i++)add(s*.179,.091+i*.024,.09,.055,.008,.009,ink)
   }
   for(let i=0;i<5;i++)add(-.089+i*.045,.331,0,.037,.024,.052,i?paper:0xff4428)
 }else{
   add(0,.047,0,.277,.035,.207,0x47291d)
   add(-.016,.073,.02,.253,.009,.168,paper)
   for(let i=0;i<5;i++)add(-.028,.079,-.021+i*.017,.161-i%2*.056,.001,.005,0x7c6258)
   add(.073,.084,.066,.036,.008,.038,0xb3221a)
 }
 const object=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.66}),parts.length)
 const m=new T.Matrix4()
 parts.forEach(([x,y,z,w,h,l,color],i)=>{
   object.setMatrixAt(i,m.makeScale(w,h,l).setPosition(x,y,z))
   object.setColorAt(i,new T.Color(color))
 })
 object.rotation.y=kind==='case'?1.03:2.15
 scene.add(object)
 return object
}
export function campaignPatrol(scene,makeWalkers){
 let marker,item,notes,stack,previous,officers
 const cars=[],walking=[]
 const actor={id:142,look:5,alpha:0,glance:0,pitch:0,turn:0,accel:0,
   uniform12:new Float32Array([.165,.13,.108,0,.075,.21,.51,0,.101,.157,.252,0,.27,.31,.36,0,.9,.87,.85,.12])}
 const props=new Map()
 return (g,time)=>{
   const story=g.mode==='free'&&g.story?.active?g.story:null
   const c=story?.pursuit,goal=story&&g.destination
   // Cash stays visible for the entire pickup window, even after the
   // pedestrian has faded. All bundles share a single lazy draw call.
   let count=0
   if(story&&g.encounters26)for(const a of g.encounters26.values()){
     if(a.down==null||a.taken||g.t-a.down>=22||Math.hypot(a.x-g.p.x,a.z-g.p.z)>36)continue
     if(!notes){
       stack=new T.Object3D()
       notes=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),64)
       const mint=new T.Color(0x66edce),paper=new T.Color(0xffefbc)
       for(let i=0;i<64;i++)notes.setColorAt(i,i%2?paper:mint)
       notes.frustumCulled=false
       scene.add(notes)
     }
     stack.position.set(a.x,ground(a.x,a.z)+.32+.045*Math.sin(time*3+a.id),a.z)
     stack.rotation.set(.22,time*1.6+a.id,0)
     stack.scale.set(.32,.066,.158);stack.updateMatrix();notes.setMatrixAt(count++,stack.matrix)
     stack.scale.set(.074,.072,.165);stack.updateMatrix();notes.setMatrixAt(count++,stack.matrix)
     if(count===64)break
   }
   if(notes){notes.visible=count>0;notes.count=count;if(count)notes.instanceMatrix.needsUpdate=true}
   const dt=previous==null?0:Math.max(0,Math.min(time-previous,.15))
   previous=time
   for(let i=0;i<2;i++){
     const road=road27.value[i]
     road.z=0
     const u=i===0?c:c?.backup
     if(u?.body)cars[i]??=unit(scene)
     cars[i]?.(u?.body?u:null,story,dt,time+i*.293,road)
   }
   if(c?.officer&&makeWalkers){
     officers??=makeWalkers(scene)
     Object.assign(actor,c.officer)
   }else actor.alpha=story?Math.max(0,actor.alpha-dt*2.35):0
   if(officers&&(actor.alpha>.002||walking.length)){
     walking.length=0
     if(actor.alpha>.002)walking.push(actor)
     officers(time,walking,g.trafficQuality??1)
   }
   if(item)item.visible=false
   // A single open marker at ground level also identifies the home and shop.
   if(goal?.story&&Math.hypot(g.p.x-goal.x,g.p.z-goal.z)<62){
     if(!marker){
       marker=new T.Mesh(new T.CylinderGeometry(1,1,.14,40,1,true),new T.MeshBasicMaterial({
         color:0xffc059,transparent:true,side:T.DoubleSide,depthWrite:false}))
       scene.add(marker)
     }
     marker.visible=true
     marker.material.color.setHex(story.goalType==='job'?0xffc059:0x66edce)
     marker.material.opacity=.57+.13*Math.cos(time*3.8)
     const radius=goal.gate?4.4:goal.car?2.6:1.65
     marker.scale.set(radius,goal.gate?4:1,radius)
     const y=ground(goal.x,goal.z)
     marker.position.set(goal.x,y+(goal.gate?.32:.125),goal.z)
     if(goal.prop){
       if(!props.has(goal.prop))props.set(goal.prop,pickup(scene,goal.prop))
       item=props.get(goal.prop)
       item.visible=true
       item.position.set(goal.x,y+.041,goal.z)
     }
   }else if(marker)marker.visible=false
 }
}
