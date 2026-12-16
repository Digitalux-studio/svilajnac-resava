// Node geometry and motion tests. Drawing commands are stubbed, so these
// checks don't certify WebGL compilation, lighting or the finished picture.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const raw=require('node:zlib').gunzipSync(fs.readFileSync(require.resolve('./assets/people.bin')))
const bodies=JSON.parse(raw.subarray(0,raw.indexOf(10)))
const pkg={exports:{}}
const script=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {Visit,interiors} from './src/rooms.js'
   export {employee} from './src/cast27.js'
   export {workwear} from './src/staff27Fabric.js'
   export {peopleBatches} from './src/peopleMeshes.js'
   export {makeHero} from './src/walkers.js'
   export {animateRig,cycleLength,jointCount} from './src/peopleRig.js'
   export {Group,TextureLoader,Texture,Vector3,Matrix4,Raycaster,Box3,Triangle,ShaderLib} from 'three'
 `},
 loader:{'.bin':'binary','.webp':'empty','.jpg':'empty','.png':'empty'},
 bundle:true,write:false,platform:'node',format:'cjs',target:'node20'
}).outputFiles[0]
new Function('module','require','exports',script.text)(pkg,require,pkg.exports)
const {Visit,interiors,employee,workwear,peopleBatches,makeHero,animateRig,cycleLength,jointCount}=pkg.exports
const {Group,TextureLoader,Texture,Vector3,Matrix4,Raycaster,Box3,Triangle,ShaderLib}=pkg.exports
TextureLoader.prototype.load=()=>new Texture()

function canvas(){
 const element={}
 const pixels=(w,h)=>({data:new Uint8ClampedArray(4*w*h)})
 const context=new Proxy({canvas:element,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h)},
   {get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
 element.getContext=()=>context
 return element
}

// Measure sole contact on actual skinned shoe vertices. A nominal ankle
// height alone wouldn't detect floating toes on a lateral grade.
function soleSampler({position,boneId,boneWt,role},positive){
 const vertices=[]
 for(let i=0;i<position.count;i++){
   if(role.getX(i)!==4||(position.getX(i)>0)!==positive)continue
   vertices.push(i)
 }
 assert(vertices.length>100)
 const v=new Vector3(),p=new Vector3(),point=new Vector3()
 return (pose,grade)=>{
   let low=Infinity
   for(const i of vertices){
     point.set(0,0,0);v.fromBufferAttribute(position,i)
     for(let j=0;j<4;j++){
       const w=boneWt.getComponent(i,j)
       if(w)point.addScaledVector(p.copy(v).applyMatrix4(pose[boneId.getComponent(i,j)]),w)
     }
     low=Math.min(low,point.y-grade.x*point.x-grade.z*point.z)
   }
   return low
 }
}
test('All nine rigs plant both shoes on level, uphill and downhill steps',()=>{
 const row=new Float32Array(jointCount*16)
 let worst=0,samples=0
 for(const hero of [false,true]){
   const scene=new Group(),batch=peopleBatches(scene,hero)
   for(let id=hero?8:0;id<(hero?9:8);id++){
     let rig
     batch.start()
     batch.emit({x:0,z:0,alpha:1,id,look:id,d:0,yaw:0,pose12:r=>{rig=r}},0,0,2)
     batch.finish()
     const body=scene.children.find(o=>o.visible&&o.material.isMeshStandardMaterial)
     assert.equal(body.count,1)
     const left=soleSampler(body.geometry.attributes,true),right=soleSampler(body.geometry.attributes,false)
     for(const run of [0,.6,1])for(const grade of [{x:0,z:0},{x:.115,z:.16},{x:-.065,z:-.16}]){
       const stride=cycleLength(rig,id,run,1)
       const actor={id,hero,run,motion:1}
       for(const foot of [10,17]){
         const sample=foot===10?left:right
         let flat,highest=0,lastPelvis
         for(let frame=0;frame<100;frame++){
           const u=frame/100
           actor.phase=(u+(foot===10?0:.5))%1
           const pose=animateRig(rig,actor,u,1,row,0,null,grade)
           assert(row.every(Number.isFinite))
           const y=sample(pose,grade)
           highest=Math.max(highest,y)
           if(u<(run?.269:.559)){
             worst=Math.max(Math.abs(y),worst);samples++
             assert(Math.abs(y)<.0025,`model ${id}, joint ${foot}, run ${run}, phase ${u}, gap ${y}`)
           }
           if(u>=.1&&u<=(run?.13:.35)){
             const heel=rig.p[foot].clone().applyMatrix4(pose[foot])
             heel.z+=u*stride
             heel.y+=grade.z*u*stride
             flat??=heel
             assert(heel.distanceTo(flat)<.0004,'world-space slip during flat-foot stance')
           }
           const pelvis=pose[0].elements[13]
           if(lastPelvis!==undefined)assert(Math.abs(pelvis-lastPelvis)<.022,'abrupt pelvis shift')
           lastPelvis=pelvis
         }
         assert(highest>(run?.15:.041),'foot never left the pavement')
       }
     }
   }
   batch.dispose()
   assert.equal(scene.children.length,0)
 }
 console.log('Sole samples',samples,'maximum contact gap, mm',(worst*1000).toFixed(3))
})

// Advance the actual street avatar. Its phase comes from travelled metres,
// which also tests the speed blend between walking and full sprint.
test('Hero keeps a planted foot, opposite shoulder rotation and clear palms at street speeds',()=>{
 const scene=new Group(),show=makeHero(scene)
 const avatar={x:0,y:0,z:0,alpha:1,angle:Math.PI,speed:1.48,lift:0}
 show(0,avatar)
 const mesh=scene.children.find(o=>o.visible&&o.material?.isMeshStandardMaterial)
 const shader={...ShaderLib.standard,uniforms:{}}
 mesh.material.onBeforeCompile(shader)
 const row=shader.uniforms.characterPoses.value.image.data
 const pivots=bodies[8].pivots.map(p=>new Vector3(...p))
 const world=new Matrix4(),bone=new Matrix4()
 const joint=(i,v=pivots[i].clone())=>v.applyMatrix4(bone.fromArray(row,16*i)).applyMatrix4(world)
 let time=0
 for(const speed of [1.48,3.85,7.1]){
   let opposite=0,planted=0,passing=0
   const previous=new Vector3()
   avatar.speed=speed
   for(let i=0;i<180;i++){
     avatar.z+=speed/60
     show(time+=1/60,avatar)
     mesh.getMatrixAt(0,world)
     assert(row.every(Number.isFinite))
     const spine=joint(1)
     for(const hand of [13,20]){
       const rest=pivots[hand].clone().sub(pivots[hand-1]).setLength(.105).add(pivots[hand])
       const palm=joint(hand,rest).sub(spine)
       if(Math.abs(palm.z)<.14){
         passing++
         assert(Math.abs(palm.x)>.18,'hand crossed hip at speed '+speed)
       }
     }
     const ankle=joint(10)
     if(ankle.distanceTo(previous)<.0005)planted++
     previous.copy(ankle)
     // Z components of the two transverse axes, pelvis and upper chest.
     if(row[2]*row[2*16+2]<0)opposite++
   }
   assert(passing>90&&opposite>140&&planted>=4,'incomplete street stride at speed '+speed)
 }
 show(time+1/60,null)
 assert.equal(mesh.visible,false)
})

// Flood the actual collision map from the entrance. Stay on the shopper's
// side of the till when selecting the nearest place to stand.
function approach(room){
 const [cx,cz]=room.counter,q=[[0,0]],seen=new Set()
 let best=Infinity,destination
 for(let i=0;i<q.length;i++){
   const [a,b]=q[i],x=.09*a,z=-1.22+.09*b,key=a*1024+b
   if(seen.has(key))continue
   seen.add(key)
   if(!room.free(x,z))continue
   const gap=Math.hypot(x-cx,z-cz-.44)
   if(gap<best){best=gap;destination={x,z}}
   q.push([a-1,b],[a+1,b],[a,b-1],[a,b+1])
 }
 assert(best<.54,'inaccessible counter '+room.entry.id)
 return destination
}

function nearbyFixtures(walls,{x,z}){
 const area=new Box3(new Vector3(x-.8,.04,z-.44),new Vector3(x+.8,2.12,z+.82))
 const torso=new Box3(new Vector3(x-.24,.05,z-.2),new Vector3(x+.24,1.82,z+.23))
 const result=[],t=new Triangle(),box=new Box3()
 for(const {geometry} of walls){
   const {index,attributes:{position}}=geometry
   for(let i=0;i<index.count;i+=3){
     t.a.fromBufferAttribute(position,index.getX(i))
     t.b.fromBufferAttribute(position,index.getX(i+1))
     t.c.fromBufferAttribute(position,index.getX(i+2))
     box.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c)
     if(!box.intersectsBox(area)||!area.intersectsTriangle(t))continue
     assert(!torso.intersectsTriangle(t),'employee standing inside a fixture')
     result.push(t.clone())
   }
 }
 return result
}

function inspectRoom(room){
 const {scene,staff,host,pos}=room,id=room.entry.id
 const outfit=workwear(staff)
 assert.equal(staff,employee(id));assert.equal(outfit.model%2,1-staff.look%2)
 const joints=bodies[outfit.model].pivots.map(p=>new Vector3(...p))
 const figures=scene.children.filter(o=>o.isInstancedMesh)
 assert.equal(figures.length,2,'one animated employee and one contact shadow')
 const body=figures.find(o=>o.material.isMeshStandardMaterial)
 assert.equal(body.count,1)
 assert(body.geometry.drawRange.count<57000)
 const shader={...ShaderLib.standard,uniforms:{}}
 body.material.onBeforeCompile(shader)
 assert.match(shader.fragmentShader,/uniform vec3 workPattern/)
 const texture=shader.uniforms.characterPoses.value,row=texture.image.data
 assert.equal(texture.image.height,1)
 const world=new Matrix4(),bone=new Matrix4()
 body.getMatrixAt(0,world)
 const joint=(i,v=joints[i].clone())=>v.applyMatrix4(bone.fromArray(row,i*16)).applyMatrix4(world)
 scene.updateMatrixWorld(true)
 const walls=scene.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)
 const fixtures=nearbyFixtures(walls,host)
 function sight(origin=pos){
   for(const eye of [14,21]){
     const p=new Vector3(origin.x,origin.y,origin.z),to=joint(eye).sub(p),distance=to.length()
     const ray=new Raycaster(p,to.normalize(),0,distance)
     assert.equal(ray.intersectObjects(walls,false).length,0,'obstructed eye in '+id)
     const gaze=new Vector3(0,0,1).transformDirection(bone).transformDirection(world)
     assert(gaze.angleTo(to.negate())<.052,'eye line in '+id)
   }
 }
 assert(!room.ready&&!room.atDoor&&room.free(pos.x,pos.z))
 assert(!room.free(host.x,host.z))
 sight()
 const destination=approach(room)
 for(let i=0;i<126&&!room.ready;i++)room.tick(1/60,{KeyW:1})
 assert(room.ready,'straight approach failed in '+id)
 const idle=Math.max(joint(13).y,joint(20).y)
 Object.assign(pos,destination)
 assert(room.ready,'checkout failed in '+id)
 let raised=0,offered=0
 for(let i=0;i<240;i+=3){
   if(i===102){sight();room.greet()}
   room.tick(.05,{})
   assert(row.every(Number.isFinite))
   for(const hand of [13,20]){
     const wrist=joint(hand)
     const tip=joint(hand,joints[hand].clone().sub(joints[hand-1]).setLength(.15).add(joints[hand]))
     const box=new Box3().setFromPoints([wrist,tip]).expandByScalar(.037)
     assert(!fixtures.some(t=>box.intersectsTriangle(t)),'hand passes through the till in '+id)
     if(i<102)raised=Math.max(raised,wrist.y-idle)
     else offered=Math.max(offered,tip.z-host.z)
   }
 }
 assert(raised>.13,'no arrival gesture in '+id)
 assert(offered>.5,'no service gesture in '+id)
 // A paused conversation may switch from a bottom sheet to a side panel
 // on rotation. The normal view must survive all three compositions.
 const original={...pos}
 room.greet()
 for(const [width,height,portraitFraming,compact] of [
   [390,844,true,false],[844,390,false,true],[1280,720,false,false]]){
   room.conversation={portraitFraming,compact}
   room.frameEye(width/height,false)
   const eye=joint(14).lerp(joint(21),.5).project(room.eye)
   const x=(eye.x+1)/2,y=(1-eye.y)/2
   assert(eye.z>-1&&eye.z<1)
   assert(portraitFraming?x>.46&&x<.54&&y>.11&&y<.19:
     x>.18&&x<(compact?.25:.31)&&y>.32&&y<.4,'face behind dialogue in '+id)
   sight()
 }
 room.conversation=null
 room.frameEye(4/3,true)
 assert.deepEqual(pos,original)
 assert(!room.eye.view.enabled)
 assert.equal(room.eye.fov,46)
 assert.equal(room.eye.rotation.y,pos.angle)
 // An interaction away from the normal counter mark should still have
 // an unobstructed face and eye contact. Moving the camera is temporary.
 Object.assign(pos,{x:host.x+.93,z:host.z-.15})
 room.conversation={}
 room.frameEye(16/9,false)
 const camera=room.eye.position
 assert(camera.z>host.z+1&&room.free(camera.x,camera.z))
 sight(camera)
 room.conversation=null
 room.frameEye(16/9,false)
 assert.equal(camera.x,host.x+.93)
 assert.equal(camera.z,host.z-.15)
 const assets=new Set([texture,body.material,body.geometry,body,...figures])
 for(const resource of assets)resource.addEventListener('dispose',()=>assets.delete(resource))
 let atlasDisposed=false
 const atlas=body.material.map,onDispose=()=>{atlasDisposed=true}
 atlas.addEventListener('dispose',onDispose)
 const position=body.geometry.attributes.position
 room.dispose()
 atlas.removeEventListener('dispose',onDispose)
 assert(!atlasDisposed&&assets.size===0)
 assert.equal(scene.children.length,0)
 return position
}
test('All 15 shops have a reachable, responsive adult behind the counter and clean re-entry',t=>{
 global.document={createElement:canvas};global.Path2D=class {}
 t.after(()=>{delete global.document;delete global.Path2D})
 const names=new Set(),portraits=new Set(),colors=new Set(),streams=new Set()
 assert.equal(interiors.size,15)
 for(const id of interiors.keys()){
   const room=new Visit({id},()=>{})
   const style=workwear(room.staff)
   names.add(room.staff.name);portraits.add(style.portrait)
   const shader={uniforms:{},fragmentShader:''}
   style.tailor(shader,new Vector3());colors.add(shader.uniforms.workCloth.value.getHex())
   streams.add(inspectRoom(room))
 }
 assert.equal(names.size,15);assert.equal(portraits.size,15);assert.equal(colors.size,15)
 assert.equal(streams.size,8)
 assert(streams.has(inspectRoom(new Visit({id:'mts'},()=>{}))),'reuse base meshes on re-entry')
})
