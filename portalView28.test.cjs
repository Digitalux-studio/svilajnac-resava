'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {entrances28,layout28,createStructures,Game,blocks,initPhysics,items,get,hero,door,point,
  T,portalView28,portals28,walkDisplay28,floorRadar28,ground}=require('./walkFixture28.cjs')
function camera(){
 const cam=new T.PerspectiveCamera(67,1.78,.11,800)
 cam.position.set(0,1.6,0);cam.lookAt(0,1.6,-5)
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 return cam
}
const panel=(cx,cz)=>{
 const v=[]
 for(const y of [0,2.4])for(const x of [cx-.58,cx+.58])for(const z of [cz-.1,cz+.1])v.push(x,y,z)
 return v
}
const box=(x,z,r=.3)=>new T.Box3(new T.Vector3(x-r,1.33,z-r),new T.Vector3(x+r,1.96,z+r))

test('only off-aperture sectors are culled, and the complete scene is returned to the next pass',()=>{
 const view=portalView28(),cam=camera()
 const roots=[{visible:true},{visible:false},{visible:true}]
 const apertures={openings:[panel(0,-4),panel(3,-4)],walls:[]}
 view.begin(cam,apertures,roots)
 assert(view.active)
 assert(view.box(box(0,-16)))
 assert(view.box(box(12,-16)))
 assert(!view.box(box(-11,-16)))
 assert.equal(view.skipped,1)
 view.end()
 assert(!view.active)
 view.begin(cam,{openings:[panel(0,4)],walls:[]},roots)
 assert(view.closed&&roots.every(q=>!q.visible))
 view.end()
 assert.deepEqual(roots.map(r=>r.visible),[true,false,true])
 view.begin(cam,{openings:[panel(0,-.15)],walls:[]},roots)
 assert(!view.active&&!view.closed)
 view.end()
})
test('a partition can cover a whole window but must not hide a partially visible one',()=>{
 const view=portalView28(),cam=camera()
 const part={x:-1,z:-2,u:1,v:0,len:2,lo:.1,hi:3.2}
 const ap={openings:[panel(0,-4)],walls:[part]}
 view.begin(cam,ap,[])
 assert(view.closed)
 view.end()
 part.len=.99
 view.begin(cam,ap,[])
 assert(view.active&&view.box(box(.4,-8)))
 view.end()
})
test('sampled sight lines through actual portals survive projection and culling',()=>{
 const view=portalView28(),cam=camera(),plan=layout28(hero)
 const ports=portals28(plan)
 assert(ports.openings.length>1)
 let checked=0
 for(const q of ports.openings){
   for(const b of [-2,0,2]){
     const p=new T.Vector3(q[0],q[1],q[2])
     cam.position.copy(p).add(new T.Vector3(b,.61,2.04))
     cam.lookAt(p);cam.updateMatrixWorld(true)
     view.begin(cam,{openings:[q],walls:[]},[])
     const along=p.clone().sub(cam.position)
     for(const d of [1,6,25,101]){
       const at=cam.position.clone().addScaledVector(along,d)
       const target=new T.Box3().setFromCenterAndSize(at,new T.Vector3(.05,.05,.05))
       assert(!view.closed&&(!view.active||view.box(target)))
       checked++
     }
     view.end()
   }
 }
 assert(checked>=24)
})
test('one indexed room and one shared glass batch cover all floors, keep their lighting, and release old buildings from cache',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),scene=new T.Scene(),r=walkDisplay28(scene)
 g.reset('walk')
 const step=()=>r.step(g,1/60,g.t,false,true)
 try{
   const visit=(a,d=2)=>{
     const door=entrances28(a)[0],p=point(door,d)
     assert(g.visit({eye:[p.x,p.z,door.x,door.z,1.53]}))
     assert(step())
   }
   visit(hero)
   const base=r.active.geometry,plan=r.plan,s=plan.flights[0]
   assert(r.active.visible&&base.index.count>0)
   assert.deepEqual(base.userData.storeys,[0,1])
   assert.equal(r.stats.builds,1)
   const light=r.light()
   assert.equal(light,false)
   const first=r.stats.activations
   for(const p of s.path){
     const upstairs=p.y>s.mid
     Object.assign(g.p,{x:p.x,z:p.z,y:p.y+1.68})
     g.walk28.restore({id:hero.id,wing:0,floor:+upstairs,height:p.y,onStair:p.y>s.lo&&p.y<s.hi})
     step()
     assert.equal(r.active.geometry,base)
     assert.equal(r.stats.activations,first)
   }
   assert.equal(r.stats.builds,1)
   assert.equal(r.light(),true)
   let disposed=false;base.addEventListener('dispose',()=>{disposed=true})
   for(const id of [397315568,397369133,397317276,397308359,397304220]){
     visit(get(id),1.16)
     assert(r.cached<=3)
     assert(r.memory<=14*1024*1024||r.cached===1)
   }
   assert(disposed)
   assert.equal(scene.children.filter(m=>m.visible&&!m.isInstancedMesh&&m!==r.glass.mesh).length,1)
   assert(r.glass.mesh.visible&&r.glass.count>0)
   assert.equal(r.glass.mesh.geometry.drawRange.count,r.glass.count*6)
   g.reset('free');step()
   assert.equal(r.active.visible,false)
   assert.equal(r.gates.leaves.visible,false)
   assert.equal(g.walk28.inside,null)
 }finally{g.world.free()}
})
test('remote visitors open the same visible door, and traffic, menus and upper floors do not',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),r=walkDisplay28(new T.Scene()),p=point(door,4.44)
 g.reset('walk');g.visit({eye:[p.x,p.z,door.x,door.z,1.53]})
 const remote={...point(door,-.57),hp:100,room28:{id:hero.id,floor:0}}
 g.mode='disaster';g.disaster={online:true,actors:[remote],structures:createStructures()}
 try{
   const draw=()=>r.step(g,.09,g.t,false,true)
   draw()
   assert.equal(r.gates.amount,1)
   remote.room28.floor=1
   for(let i=0;i<27;i++)draw()
   assert.equal(r.gates.amount,0)
   remote.room28.floor=0;remote.driving=true;draw()
   assert.equal(r.gates.amount,0)
   remote.driving=false;draw()
   assert.equal(r.gates.amount,1)
   r.step(g,.01,1,true)
   assert.equal(r.gates.leaves.visible,false)
   assert.equal(r.active.visible,false)
 }finally{g.world.free()}
})
test('a map can be drawn from every split wing and under a change of storey',t=>{
 let n=0,strokes=0
 const noop=()=>{},coord=(...values)=>{for(const v of values)assert(Number.isFinite(v),'finite canvas coordinates');strokes++}
 const canvas={save:noop,restore:noop,clip:noop,closePath:noop,fill:noop,stroke:noop,beginPath:noop,
   translate:coord,rotate:coord,moveTo:coord,lineTo:coord,fillRect:coord,arc:coord}
 for(const a of items)if(a.layers){
   const plan=layout28(a)
   if(!plan)continue
   for(let floor=0;floor<plan.profile.floors;floor++)for(const {wing,volume} of plan.sections(floor)){
     const inside={id:a.id,wing,floor}
     assert(volume.r>volume.l&&volume.b>volume.t)
     const g={p:{x:volume.x,z:volume.z,angle:-1.22},walk28:{plan,inside},
       disaster:{online:true,actors:[{room28:inside,x:volume.x,z:volume.z,hp:100}]}}
     assert(floorRadar28(g,canvas,184,184,noop))
     n++
   }
 }
 t.diagnostic(n+' wing plans, '+strokes+' drawing operations')
 assert.equal(n,27)
})
test('visibility compacts doors in place and restores their original transforms on a pan',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),r=walkDisplay28(new T.Scene()),p=point(door,3.62)
 g.reset('walk');g.visit({eye:[p.x,p.z,door.x,door.z,1.53]})
 try{
   r.step(g,.018,0,false,true)
   const {leaves,frames}=r.gates,cam=camera()
   const capture=()=>[frames.count,...frames.instanceMatrix.array.slice(0,16*frames.count),...leaves.instanceMatrix.array.slice(0,16*leaves.count),...leaves.instanceColor.array.slice(0,3*leaves.count)]
   const all=frames.count
   const y=ground(p.x,p.z)+1.57
   cam.position.set(p.x,y,p.z)
   cam.lookAt(door.x,y,door.z);cam.updateMatrixWorld()
   r.gates.cull(cam)
   const sample=capture()
   assert(sample[0]>0&&sample[0]<all)
   const before=frames.instanceMatrix.version
   r.gates.cull(cam)
   assert.equal(frames.instanceMatrix.version,before)
   cam.lookAt(p.x,y+19,p.z);cam.updateMatrixWorld()
   r.gates.cull(cam)
   assert.equal(leaves.count,0)
   assert.equal(frames.visible,false)
   cam.lookAt(door.x,y,door.z);cam.updateMatrixWorld()
   r.gates.cull(cam)
   assert.deepEqual(capture(),sample)
 }finally{g.world.free()}
})
test('neighbours enter another house without evicting our stairs or rebuilding on a hand-off',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),scene=new T.Scene(),r=walkDisplay28(scene),p=point(door,3.32)
 g.reset('walk');g.visit({eye:[p.x,p.z,door.x,door.z,1.53]})
 const match=g.disaster={online:true,actors:[],structures:createStructures()}
 g.mode='disaster'
 try{
   const frame=()=>r.step(g,.08,g.t+=.08,false,true)
   const main=frame(),origin=r.active.geometry
   assert.equal(main.item,hero)
   const near=g.walk28.doors.filter(({item,door:d})=>item!==hero&&Math.hypot(p.x-d.x,p.z-d.z)<21)
   assert(near.length>=1)
   for(const {door:d,item} of near)match.actors.push({...point(d,.61),hp:100,porch28:item.id})
   for(let i=0;i<48;i++)frame()
   const guests=r.guests.faces
   assert.equal(guests.size,Math.min(near.length,2))
   assert.equal(r.active.geometry,origin)
   assert(r.cached<=3)
   const face=[...guests.values()][0]
   const d=entrances28(face.item)[0],builds=r.stats.builds
   const q=point(d,1.24)
   Object.assign(g.p,q)
   g.walk28.reset()
   assert.equal(frame(),face)
   assert.equal(r.stats.builds,builds)
   assert(!guests.has(face.item.id))
   match.actors.length=0
   for(let i=0;i<23;i++)frame()
   assert.equal(guests.size,0)
   assert.equal(scene.children.filter(m=>m.visible&&!m.isInstancedMesh&&m!==r.glass.mesh).length,1)
   assert(r.glass.mesh.visible&&r.glass.count>0)
   assert.equal(r.glass.mesh.geometry.drawRange.count,r.glass.count*6)
 }finally{g.world.free()}
})
test('visibility limits touch only the index range and restore every triangle before a light pass',async t=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),r=walkDisplay28(new T.Scene()),cam=camera()
 g.reset('walk')
 try{
   let groups=0,saved=0
   const pt=new T.Vector3()
   for(const key of [397685200,'prestige',397317276,-6652,-10681,397369133]){
     const a=get(key),d=entrances28(a)[0],p=point(d,1.18)
     assert(g.visit({eye:[p.x,p.z,d.x,d.z,1.53],gate28:d}))
     const face=r.step(g,.02,0,false,true),model=r.active.geometry
     assert.equal(r.plan.item.key,key)
     const packets=model.userData.clusters28
     const raw=model.index.array.slice(),pos=model.attributes.position
     let cursor=0
     for(const group of packets){
       assert.equal(group.start,cursor);cursor=group.end
       for(let i=group.start;i<cursor;i++){
         pt.fromBufferAttribute(pos,raw[i])
         assert(group.box.containsPoint(pt),'bounds '+key)
       }
     }
     groups+=packets.length
     assert.equal(cursor,raw.length)
     cam.position.set(p.x,ground(p.x,p.z)+1.57,p.z)
     for(let i=0;i<12;i++){
       cam.rotation.set(-.18,Math.PI*i/6,0,'YXZ')
       cam.updateMatrixWorld(true)
       r.range.fit(cam,face.ports,null)
       const v=model.index.version
       r.range.fit(cam,face.ports,null)
       assert.equal(v,model.index.version)
       saved+=r.range.omitted
       assert.equal(Math.min(model.index.count,model.drawRange.count)+r.range.omitted,raw.length)
       assert.equal(model.drawRange.start%3,0)
     }
     r.range.full()
     assert.deepEqual(model.index.array,raw)
     assert.equal(model.drawRange.start,0)
     assert(model.drawRange.count>=raw.length)
   }
   t.diagnostic(groups+' bounded batches, '+Math.floor(saved/3)+' hidden triangles in 72 views')
   assert(saved>0)
 }finally{g.world.free()}
})
