'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const pkg={exports:{}}
const source=`
 export {initPhysics} from './src/simulation.js'
 export {createStructures} from './src/destruction26.js'
 export {solveBurst27,shards27} from './src/shards27.js'
 export {sides27} from './src/breach27.js'
 export {buckle27} from './src/fracture27.js'
 export {Matrix4,Vector3,BufferGeometry,BufferAttribute,Mesh} from 'three'
`
new Function('module','require','exports',require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:source},platform:'node',format:'cjs',target:'node20',
 write:false,bundle:true,loader:{'.bin':'binary','.webp':'empty','.jpg':'empty','.png':'empty'}
}).outputFiles[0].text)(pkg,require,pkg.exports)
const {initPhysics,createStructures,solveBurst27,shards27,sides27,buckle27,
 Matrix4,Vector3,BufferGeometry,BufferAttribute,Mesh}=pkg.exports
const key=397685200,flat=()=>0
function setup(name=key){
 const city=createStructures(),a=city.items[city.lookup.get(name)]
 const e=sides27(a).reduce((q,k)=>q.len>=k.len?q:k)
 const p={x:e.x+e.u*e.len*.5,y:1.5,z:e.z+e.v*e.len*.5}
 if(!a.kind)city.damage({item:a,point:p},6)
 return {city,a,p:city.holes.get(a.id)?.point||p,plan:city.holes.get(a.id),e}
}
test.before(()=>initPhysics())
const poses=sim=>{
 const parts=[]
 sim.draw((m,c,k)=>{assert(m.elements.every(Number.isFinite));parts.push([...m.elements,c,k])})
 return parts
}
test('A newly opened room and the same room from a snapshot settle identically with different frame pacing',()=>{
 const {a,city,p,plan}=setup()
 const incoming=createStructures()
 assert(incoming.restore(city.snapshot(),true))
 assert(incoming.historical.has(a.id))
 const second=incoming.holes.get(a.id)
 const local=solveBurst27(a,p,plan,219,flat),late=solveBurst27(a,second.point,second,219,flat)
 try{
   assert(local.bodies.length>20&&local.bodies.length<=64)
   const start=poses(local)
   local.advance(36)
   assert.equal(local.steps,36)
   assert(local.contacts>0)
   const mid=poses(local)
   assert(mid.some((r,i)=>start[i]&&Math.abs(start[i][13]-r[13])>.41))
   assert(mid.some((r,i)=>start[i]&&Math.abs(start[i][0]-r[0])>.065))
   while(!local.done)local.advance(1)
   while(!late.done)late.advance(3)
   assert.equal(late.steps,local.steps)
   assert(local.steps<=223)
   assert(local.dust.length>1&&local.dust.length<=18)
   assert.deepEqual(poses(local),poses(late))
   assert(poses(local).every(r=>r[13]>-.15))
   assert(poses(local).some(r=>r[13]<.29))
   assert(local.bodies.every(o=>o.b===null))
   assert.equal(local.advance(4),0)
   const q={...p,y:p.y+2.92}
   city.damage({item:a,point:q},6)
   assert(incoming.restore(city.snapshot()))
   assert(!incoming.historical.has(a.id))
   assert.equal(incoming.holes.get(a.id).cuts.length,2)
 }finally{local.finish();late.finish()}
})
test('Source facade panes follow a physical support including contact rotation without changing dimensions',()=>{
 const {a,p}=setup(),sim=solveBurst27(a,p,null,47,flat)
 try{
   assert(sim.drivers.length>1)
   const d=sim.drivers[0],geo=new BufferGeometry()
   const src=Float32Array.from([-.5,-.5, .5,-.5, .5,.5, -.5,.5].flatMap((q,i,arr)=>
     i%2?[]:[q*d.u,arr[i+1],q*d.v]))
   const out=src.slice()
   geo.setAttribute('position',new BufferAttribute(out,3));geo.setIndex([0,1,2,0,2,3])
   geo.userData.panels27=true
   const node=new Mesh(geo);node.position.set(d.x,d.y,d.z);node.updateMatrixWorld()
   const part={node,start:0,end:12}
   sim.advance(36)
   buckle27(part,a,p,.37,src,out,sim.drivers)
   assert.equal(part.attachments.count,1)
   const origin=new Vector3(d.x,d.y,d.z)
   const v=i=>new Vector3().fromArray(out,3*i)
   assert(Math.abs(v(0).distanceTo(v(1))-1)<.0001)
   assert(Math.abs(v(2).distanceTo(v(1))-1)<.0001)
   assert(v(0).distanceTo(new Vector3().fromArray(src,0))>.08)
   const expected=new Vector3().fromArray(src,0).add(origin).applyMatrix4(d.delta).sub(origin)
   assert(v(0).distanceTo(expected)<.0002)
   sim.advance(290)
   assert(sim.contacts>0&&sim.done)
   assert(poses(sim).length>=sim.bodies.length)
   geo.dispose();node.material.dispose()
 }finally{sim.finish()}
})
test('Stone, parked cars and a moving wreck use separate bodies. Chassis settles to the original pose',()=>{
 for(const name of ['mary','parked3','coach0']){
   const {a,p}=setup(name)
   const sim=solveBurst27(a,p,null,9,(x,z)=>.033*(x-a.x)-.015*(z-a.z))
   try{
     const recoil=new Matrix4()
     // The coach has a lower impulse and lands earlier than a small car.
     sim.advance(8)
     assert.equal(sim.suspension(recoil,a.x,0,a.z),a.kind===2)
     if(a.kind===2){
       const raised=new Vector3(a.x,.4,a.z).applyMatrix4(recoil)
       assert(raised.y>.43&&raised.y<1.21)
       assert(Math.hypot(raised.x-a.x,raised.z-a.z)<.19)
     }
     assert(poses(sim).length>=6)
     sim.advance(99)
     assert(!sim.suspension(recoil,a.x,0,a.z))
     sim.advance(200)
     assert(sim.done&&sim.contacts>0)
     assert(poses(sim).length>8)
   }finally{sim.finish()}
 }
})
test('Late restoration is silent, bounded, and clears partial debris only after the collapsing shell reaches it',()=>{
 const {a,p,plan}=setup(),s=shards27(flat)
 const models=new Map([[a.key,{userData:{plan}}]])
 const fx={puff(){assert.fail('unexpected replay of an old dust burst')}}
 let n=0,chips=0
 const run=t=>s.frame(t,p.x,p.z,()=>chips++,fx,undefined,()=>chips=0)
 try{
   for(let i=0;i<6;i++)s.restore(models,[],0,p.x,p.z)
   const first=s.jobs.values().next().value
   assert(first?.catchup)
   run(1)
   assert.equal(first.sim.ticks,3);assert.equal(chips,0)
   while(s.jobs.size&&++n<100)run(1+n/60)
   assert(first.sim.done&&chips>20)
   assert.equal(s.settled.size,1)
   s.drop(a.id,4)
   run(4.2);assert(chips>0)
   run(5.5);assert.equal(chips,0);assert.equal(s.size,0)
   for(let i=0;i<6;i++)s.restore(models,[],6,p.x,p.z)
   run(6.1)
   assert(s.jobs.size)
   s.reset()
   for(let i=0;i<7;i++)s.start({...a,id:500+i},p,null,10)
   assert.equal(s.jobs.size,4)
   run(10.7)
   assert([...s.jobs.values()].every(r=>r.sim.ticks===6))
   s.reset();assert.equal(s.size,0)
   const car={x:p.x,z:p.z,angle:.58}
   s.start(car,p,null,15,0)
   const firstCar=s.jobs.get('fleet/0').sim
   s.clearFleet(0)
   assert(firstCar.done&&s.size===0)
   s.start(car,p,null,16,0)
   assert.notEqual(firstCar,s.jobs.get('fleet/0').sim)
   s.clearFleet(0)
   const heavy={id:18,vehicle:true,x:p.x,z:p.z,yaw:.78}
   s.start(heavy,p,null,18,7)
   const active=s.jobs.get('fleet/7').sim
   active.advance(8)
   assert(s.recoil(heavy,0,new Matrix4()))
   s.clearFleet(7)
   assert.equal(s.size,0)
 }finally{s.reset()}
})
