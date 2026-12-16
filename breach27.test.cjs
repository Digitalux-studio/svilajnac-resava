'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const source=`
 export {initPhysics,Game} from "./src/simulation.js"
 export {blocks} from "./src/collision.js"
 export {sides27,void27,gap27} from "./src/breach27.js"
 export {createStructures} from "./src/destruction26.js"
 export {ground} from "./src/layout.js"
`
const mod={exports:{}}
new Function('module','require','exports',require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:source},platform:'node',format:'cjs',target:'node20',
 write:false,bundle:true,loader:{'.bin':'binary','.webp':'empty','.jpg':'empty','.png':'empty'}
}).outputFiles[0].text)(mod,require,mod.exports)
const {initPhysics,Game,blocks,createStructures,sides27,void27,ground}=mod.exports
const key=397685200,house=c=>c.items[c.lookup.get(key)]
const at=(e,s=e.len/2,y=1.5,d=0)=>({x:e.x+e.u*s+d*e.nx,y,z:e.z+e.v*s+d*e.nz})
const strike=(c,p)=>c.damage({item:house(c),point:p},6)
const look=e=>({x:-e.nx,y:0,z:-e.nz})
test('An opening has thickness. It lets light and the player through the hit wall only, then a second wall. Reset is isolated',()=>{
 const c=createStructures(),g=createStructures(),a=house(c),f=sides27(a)
 const start=at(f[0],undefined,1.5,3),dir=look(f[0]),first=c.trace(start,dir,30)
 assert.equal(first.item,a)
 assert(Math.abs(first.distance-3)<.002)
 const contact=at(f[0])
 assert.equal(strike(c,contact),false)
 assert.equal(c.hp[a.id],64)
 const far=c.trace(start,dir,30)
 assert.equal(far.item,a)
 // The intact partition behind the front room takes the second contact.
 assert(far.distance>8&&far.distance<10)
 assert.equal(c.blocked(contact.x,contact.z,.38),false)
 assert.equal(g.blocked(contact.x,contact.z,.38),true)
 const intact=at(f[0],2.31)
 assert(c.blocked(intact.x,intact.z,.38))
 assert(g.restore(c.packet(1)))
 assert.deepEqual(g.holes.get(a.id).cuts,c.holes.get(a.id).cuts)
 const back={x:start.x+dir.x*far.distance,y:1.5,z:start.z+dir.z*far.distance}
 assert.equal(strike(c,back),false)
 assert.equal(c.hp[a.id],28)
 assert.equal(c.holes.get(a.id).cuts.length,2)
 assert.equal(c.trace(start,dir,far.distance+1),null)
 const opposite=c.trace(start,dir,30)
 assert.equal(opposite.item,a)
 assert(opposite.distance>15)
 assert.equal(c.blocked(back.x,back.z,.38),false)
 const snap=c.packet(2)
 assert.equal(snap.length,5)
 assert.equal(snap[4].length,7)
 for(const extra of [null,[],'.','AAAAAAA',snap[4].repeat(2),'~~~~~~~','AAA_2-_']){
   assert(!g.restore(snap.slice(0,4).concat([extra])))
   assert.equal(g.hp[a.id],64)
 }
 assert(g.restore(snap))
 const late=createStructures()
 assert(late.restore(c.snapshot()))
 for(const guest of [g,late]){
   assert.deepEqual(guest.holes.get(a.id).walls,c.holes.get(a.id).walls)
   assert.equal(guest.trace(start,dir,far.distance+1),null)
 }
 assert.equal(strike(c,intact),true)
 assert.equal(c.holes.size,0)
 assert(g.restore(c.packet(3)))
 assert.equal(g.holes.size,0)
 assert(late.intact(key))
})
test('Elevated openings do not erase the wall on the ground. Repeated contact expands without filling the gap',()=>{
 const c=createStructures(),a=house(c),e=sides27(a)[1],p=at(e,undefined,4.54)
 strike(c,p)
 const a1=c.holes.get(a.id),w=a1.cuts[0].w
 assert(void27(a1,p.x,p.y,p.z))
 assert(!void27(a1,p.x,.9,p.z))
 assert(c.blocked(p.x,p.z,.34))
 strike(c,p)
 const a2=c.holes.get(a.id)
 assert.equal(a2.cuts.length,1)
 assert(a2.cuts[0].w>w)
 assert(void27(a2,p.x,p.y,p.z))
 assert(c.blocked(p.x,p.z,.34))
})
test('The full city with two separate standing openings stays within one bounded guest snapshot and replays identically',()=>{
 const c=createStructures(),peer=createStructures()
 for(const a of c.items)if(!a.kind){
   for(const z of [a.t,a.b])c.damage({item:a,point:{x:a.x,y:1.6,z}},6)
 }
 const packet=c.snapshot()
 assert.equal(c.holes.size,9223)
 assert.equal(packet[4].length,7*c.holes.size)
 assert(Buffer.byteLength(JSON.stringify(packet))<118000)
 assert(peer.restore(packet))
 assert.equal(peer.holes.size,c.holes.size)
 for(let i=0;i<c.holes.size;i+=17){
   if(c.holes.has(i))assert.deepEqual(c.holes.get(i).walls,peer.holes.get(i).walls)
 }
})
test('Rapier capsule can move across a ground breach, respecting the jamb. Stream, fall and leave restore the original colliders',async t=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{})
 t.after(()=>g.world.free())
 g.reset('disaster')
 if(g.driving)g.useCar()
 const c=g.disaster.structures,a=house(c),e=sides27(a)[0]
 const p=at(e)
 function load(){
   g.solids.sync(p.x,p.z)
   g.syncStructures(c);g.world.step()
 }
 load()
 const old=g.solids.owners.get(key).size
 function walk(u){
   const start=at(e,u,1.5,1.2)
   Object.assign(g.p,start)
   g.syncPlayer();g.world.step()
   let travel=0
   for(let i=0;i<56;i++){
     g.controller.computeColliderMovement(g.human,{x:-.045*e.nx,y:0,z:-.045*e.nz})
     const d=g.controller.computedMovement()
     g.p.x+=d.x;g.p.z+=d.z;travel-=e.nx*d.x+e.nz*d.z
     g.syncPlayer();g.world.step()
   }
   return travel
 }
 assert(walk()<1)
 strike(c,p);load()
 assert(walk()>2.42)
 assert(walk(2.6)<1)
 const parts=g.solids.cuts.get(key).pieces
 assert(parts.length>3)
 g.solids.sync(0,0);g.world.step()
 assert(!g.solids.cuts.has(key))
 assert(parts.every(v=>!g.solids.handles.has(v.handle)))
 load()
 assert(walk()>2.42)
 g.syncStructures(null);g.world.step()
 assert(walk()<1)
 assert.equal(g.solids.owners.get(key).size,old)
 load()
 strike(c,p);strike(c,p);load()
 assert(!g.solids.cuts.has(key))
 assert(walk(2.6)>2.42)
 g.reset('walk')
 assert.equal(g.solids.cuts.size,0)
})
