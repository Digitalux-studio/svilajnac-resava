// Reuse the existing city sedan mesh. Only the two lightbar materials
// change while the car is in sight. No additional shadow maps or lights.
import * as T from 'three'
import {ground} from './layout.js'
import {createParkedCar} from './models.js'

function unit(scene){
 const car=createParkedCar(0xe8edf4,1)
 car.name='Patrola · Tuđi dug'
 const shape=new T.BoxGeometry(1,1,1)
 function block(x,y,z,w,h,l,color){
   const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color}))
   mesh.position.set(x,y,z);mesh.scale.set(w,h,l)
   car.add(mesh)
   return mesh
 }
 block(0,1.427,.14,1.31,.074,.256,0x162035)
 const blue=block(-.387,1.512,.14,.508,.106,.232,0x224ab0)
 const red=block(.387,1.512,.14,.508,.106,.232,0xaa3831)
 for(const sign of [-1,1]){
   block(.883*sign,.631,.019,.021,.184,1.724,0x173d6f)
   block(.884*sign,.505,.019,.023,.036,1.724,0x3273ae)
 }
 const shadow=new T.Mesh(new T.PlaneGeometry(2.05,4.37),new T.MeshBasicMaterial({color:0x141824,transparent:true,opacity:.35,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.033;car.add(shadow)
 scene.add(car)
 return {car,blue,red}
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
export function campaignPatrol(scene){
 let model,marker,item,notes,stack
 const props=new Map()
 const blue=new T.Color(2.2,3.4,9),red=new T.Color(7,1.3,.85)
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
   if(c?.body){
     model??=unit(scene)
     const {car,blue:b,red:r}=model
     car.visible=true
     const dx=-Math.sin(c.yaw),dz=-Math.cos(c.yaw)
     const y=ground(c.x,c.z)
     car.position.set(c.x,y+.018,c.z)
     const pitch=Math.atan2(ground(c.x+dx,c.z+dz)-ground(c.x-dx,c.z-dz),2)
     car.rotation.set(pitch,c.yaw,0,'YXZ')
     const phase=Math.floor(time*6)%2
     b.material.color.copy(blue).multiplyScalar(phase?.046:1)
     r.material.color.copy(red).multiplyScalar(phase?1:.051)
   }else if(model)model.car.visible=false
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
