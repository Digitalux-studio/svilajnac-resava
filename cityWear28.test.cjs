'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {hero,door,point,get,entrances28,entranceView28,approach28,ground,layout28,cityWear27,exterior28,T,createStructures}=require('./walkFixture28.cjs')
test('an offset door across the passage cannot steal the view during approach to the opposite house',()=>{
 const [target,side]=[397312690,397312918].map(key=>{
   const item=get(key)
   return {item,door:entrances28(item)[0]}
 })
 const w={g:{p:{}},doors:[target,side]}
 const a=approach28(),d=target.door,b=side.door
 const arrival=entranceView28(target.item).eye
 assert(Math.hypot(arrival[0]-d.x,arrival[1]-d.z)<Math.hypot(arrival[0]-b.x,arrival[1]-b.z))
 for(let i=110;i>=14;i--){
   const t=i*.1
   const p=w.g.p={...point(d,t),angle:Math.atan2(d.nx,d.nz)}
   const other=Math.hypot(p.x-b.x,p.z-b.z)
   w.closest=t<other?target:side;w.distance=Math.min(t,other)
   const item=(a(w)||w.closest).item
   assert.equal(item,target.item)
 }
})
function sample(){
 const scene=new T.Scene(),wear=cityWear27(scene)
 const front=exterior28(layout28(hero)),p={x:door.x,z:door.z}
 const g={p,disaster:null}
 const wall=(n=3)=>{
   const mesh=new T.Mesh(new T.PlaneGeometry(6,4,n,n),new T.MeshBasicMaterial())
   mesh.userData.owner27=hero.key
   mesh.position.set(p.x,ground(p.x,p.z)+1.5,p.z)
   mesh.rotation.y=Math.atan2(door.nx,door.nz)
   scene.add(mesh);wear.track(mesh)
   const v=mesh.geometry.index.array,base=v.slice()
   function pristine(){assert.equal(mesh.children.length,0);assert.deepEqual(v,base)}
   function open(){assert.equal(mesh.children.length,1);assert(!base.every((k,i)=>v[i]===k))}
   return {mesh,v,pristine,open}
 }
 const step=(visit,visitors)=>wear.update(g,1/60,null,visit,visitors)
 return {wear,front,g,wall,step}
}

test('door, exterior and room are activated together after staging, including a cold join',()=>{
 const {wear,front,g,wall,step}=sample(),a=wall(),b=wall(21)
 assert(wear.warm28(front,Infinity))
 a.pristine();b.pristine()
 assert.equal(wear.preparing,2)
 g.disaster={structures:createStructures()}
 step(front)
 a.open();b.open()
 assert.equal(wear.previewStats.activated,2)
 assert.equal(wear.previewStats.canceled,0)
 const open=a.v.slice()
 step(null,new Map([[hero.id,front]]))
 step(front)
 assert.deepEqual(a.v,open)
 step(null)
 a.pristine();b.pristine()
 step(front)
 assert.deepEqual(a.v,open)
 step(null)
 a.pristine();b.pristine()
})
test('a changed target, an unloaded tile and a missed frame cancel work without applying a partial mask',()=>{
 const {wear,front,wall,step}=sample(),a=wall(101)
 wear.warm28(front,0)
 a.pristine()
 step(null)
 assert.equal(wear.preparing,1)
 const visible={...front}
 wear.warm28(visible,Infinity)
 assert.equal(wear.previewStats.canceled,1)
 a.pristine()
 step(null);step(null)
 a.pristine()
 assert.equal(wear.preparing,0)
 assert.equal(wear.previewStats.canceled,2)
 wear.warm28(front,Infinity)
 wear.detach(a.mesh)
 assert.equal(wear.previewStats.canceled,3)
 step(front)
 a.pristine()
 assert.equal(wear.preparing,0)
 const b=wall(5)
 step(front);b.open()
 wear.detach(b.mesh)
 b.pristine()
})
test('an intact facade can wait through a series of independent glass edits',()=>{
 const {wear,front,g,wall,step}=sample(),a=wall(18)
 const state=createStructures()
 g.disaster={structures:state}
 for(let i=0;i<3;i++){
   wear.warm28(front,Infinity)
   state.glass.break(hero.id,i)
   step(null);a.pristine()
   assert.equal(wear.preparing,1)
 }
 wear.warm28(front,Infinity)
 step(front);a.open()
 assert.equal(wear.previewStats.activated,1)
 step(null);a.pristine()
})
