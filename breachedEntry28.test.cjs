'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const mod={exports:{}}
const source=`
 export {Game,initPhysics} from './src/simulation.js'
 export {blocks} from './src/collision.js'
 export {town27} from './src/cityIndex27.js'
 export {sides27} from './src/breach27.js'
 export {gapAt28,passage28} from './src/passage28.js'
 export {walkInput28} from './src/onlineFloors28.js'
 export {layout28} from './src/interior28.js'
 export {entrance28} from './src/entrances28.js'
 export {touches27} from './src/roomTour27.js'
 export {createStructures} from './src/destruction26.js'
`
new Function('module','require','exports','matchMedia',require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:source},platform:'node',format:'cjs',target:'node20',
 write:false,bundle:true,loader:{'.bin':'binary','.webp':'empty','.jpg':'empty','.png':'empty'}
}).outputFiles[0].text)(mod,require,mod.exports,()=>({matches:false}))
const {Game,initPhysics,blocks,town27,sides27,gapAt28,passage28,walkInput28,layout28,entrance28,touches27,createStructures}=mod.exports
const {items,lookup}=town27(),a=items[lookup.get(397685200)],d=entrance28(a)
const at=(e,s=0,t=0)=>({x:e.x+e.u*s+e.nx*t,z:e.z+e.v*s+e.nz*t})
const mm=p=>({x:Math.round(p.x*1000)/1000,z:Math.round(p.z*1000)/1000})
const travel=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)

let g
test.before(async()=>{await initPhysics();g=new Game(blocks(),()=>{})})
test.after(()=>g?.world.free())

// Install matching geometry through the ordinary snapshot path. The
// player and the authority must each use their own copy of the layout.
function approach(edge,offset,points,pass=true){
 const outside=at(edge,offset,1.26),middle=at(edge,offset)
 g.reset('disaster',{eye:[outside.x,outside.z,middle.x,middle.z,1.55]})
 assert(travel(g.p,outside)<.01)
 const host=createStructures(),local=g.disaster.structures
 const user={...mm(g.p),hp:100,y:1.68,room28:null},walk=g.walk28
 for(const point of points)host.damage({item:a,point},6)
 if(points.length){
   assert(local.restore(host.snapshot()))
   assert(local.holes.has(a.id))
   assert.notEqual(local.holes.get(a.id),host.holes.get(a.id))
   g.syncStructures(local);g.world.step()
 }
 const depth=()=>(g.p.x-edge.x)*edge.nx+(g.p.z-edge.z)*edge.nz
 function tick(key){
   const before=walk.height
   g.walk(1/30,key)
   const m={...mm(g.p),b:walk.hint}
   const next=walkInput28(host,user,m,false,travel(user,m))
   assert.notEqual(next,false,'host rejected movement at '+depth())
   assert.equal(next?.id,walk.inside?.id)
   assert.equal(next?.floor,walk.inside?.floor)
   assert(Math.abs((next?.height??0)-walk.height)<.002)
   assert(Math.abs(before-walk.height)<.045,'abrupt floor transition')
   Object.assign(user,m,{room28:next})
 }
 for(let i=0;i<38&&depth()>-.8;i++)tick({KeyW:true,ShiftLeft:true})
 if(pass){
   assert(depth()<=-.8)
   assert.equal(walk.inside?.id,a.id)
   assert.equal(walk.inside.floor,0)
   assert.equal(walk.height,.105)
 }else{
   assert(depth()>.27)
   assert.equal(walk.inside,null)
 }
 for(let i=0;i<38&&depth()<1;i++)tick({KeyS:true})
 assert(depth()>=1)
 assert.equal(walk.inside,null)
 assert.equal(user.room28,null)
}
const point=(side,y=1.35)=>({...at(d,side),y})
test('Disaster walk enters and leaves through intact doors and merged or separate openings',()=>{
 approach(d,0,[])
 approach(d,0,[point(2.4)])
 approach(d,2.4,[point(2.4)])
 approach(d,-1,[point(-1.8)])
 approach(d,1.52,[point(0),point(0)])
})
test('the return face of a broken corner is also traversable',()=>{
 const [side,front]=sides27(a),corner={...at(front,.08),y:1.35}
 approach(side,side.len-1,[corner,corner])
 const u=side.nx+front.nx,v=side.nz+front.nz,length=Math.hypot(u,v)
 approach({...front,nx:u/length,nz:v/length},0,[corner,corner])
})
test('a low lintel or a raised sill cannot let the street capsule slip through',()=>{
 approach(d,2.4,[point(2.4,.21)],false)
 approach(d,2.4,[point(2.4,2.53)],false)
 approach(d,3,[point(-2.4)],false)
})
test('the full capsule, not only the centre, must clear an irregular opening',()=>{
 const host=createStructures()
 for(let i=0;i<2;i++)host.damage({item:a,point:point(0)},6)
 const plan=layout28(a,host.holes.get(a.id)),part=plan.sections(0)[0]
 let open=0,closed=0
 for(let i=0;i<=100;i++){
   const s=-2.5+.05*i,p=at(d,s)
   const blocked=touches27(part.blocks,p.x,p.z,part.radius)
   assert.equal(!!gapAt28(plan,p.x,p.z,part.radius),!blocked)
   const from=at(d,s,1.12),to=at(d,s,-.72)
   const state=passage28(host,a,from,to)
   if(blocked){
     assert.equal(state,false)
     closed++
   }else{
     assert.equal(state.id,a.id)
     assert.equal(passage28(host,a,to,from,state),null)
     open++
   }
 }
 assert(open>50&&closed>20)
})
test('a stationary inactive visitor releases the entrance until respawn',()=>{
 const outside=at(d,0,1.14)
 g.reset('disaster',{eye:[outside.x,outside.z,d.x,d.z,1.55]})
 const {occupants}=g.disaster.structures
 g.walk28.update()
 assert(occupants.at(a.id).members.has(g.p))
 g.hp=0
 g.walk28.update()
 assert.equal(occupants.at(a.id),undefined)
 g.hp=100
 g.walk28.update()
 assert(occupants.at(a.id).members.has(g.p))
})
