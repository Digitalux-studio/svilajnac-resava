'use strict'
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const source=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {Game,initPhysics} from './src/simulation.js'
   export {blocks} from './src/collision.js'
   export {outside,data,ground} from './src/layout.js'
   export {droneSpace} from './src/droneSpace.js'
   export {createMatch} from './src/arenaRules.js'
   export {impactDamage12} from './src/damage12.js'
   export {wreck27} from './src/wreck27.js'
   export {parkedKey,tractor27} from './src/cityIndex27.js'
   export {createSchools13} from './src/schools13.js'
   export {cityWear27} from './src/cityWear27.js'
   export {createStructures} from './src/destruction26.js'
 `},
 bundle:true,write:false,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary'}
}).outputFiles[0]
new Function('module','require','exports',source.text)(pkg,require,pkg.exports)
const {Game,initPhysics,blocks,outside,createStructures}=pkg.exports
const {data,droneSpace,createMatch,impactDamage12,parkedKey,wreck27}=pkg.exports
const {tractor27,ground,createSchools13,cityWear27}=pkg.exports
let grid
before(async()=>{await initPhysics();grid=blocks()})

// Place a stationary vehicle in a large footprint. The four exit points
// are all inside the original polygon, well away from its exterior walls.
function parkedInside(t,online){
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 g.reset('walk')
 const local=createStructures(),host=online?createStructures():local
 const id=host.lookup.get(397299564),{x,z}=host.items[id]
 g.disaster={online,structures:local,clear(){}}
 g.syncStructures(local)
 const car=g.cars[0]
 g.solids.sync(x,z)
 Object.assign(car,{x,z,angle:0})
 g.place(car);g.enter(car);g.world.step()
 function remove(){
   for(let i=0;i<12&&host.hp[id];i++)assert(host.contact(id,car,.7))
   assert.equal(host.hp[id],0)
   if(online)assert(local.restore(host.snapshot()))
   g.syncStructures(local)
   g.world.step()
 }
 return {g,car,x,z,remove,local}
}
for(const online of [false,true])test('Intact lots reject a car exit, cleared lots allow one '+(online?'after a room update':'in solo'),t=>{
 const {g,car,x,z,remove,local}=parkedInside(t,online)
 assert(!outside(x-1.72,z))
 assert(local.blocked(x-1.72,z,.38))
 g.useCar()
 assert.equal(g.driving,car)
 remove()
 g.useCar()
 assert.equal(g.driving,null)
 assert(g.human.isEnabled()&&!g.finished&&g.hp===100)
 assert(!outside(g.p.x,g.p.z)&&!local.blocked(g.p.x,g.p.z,.38))
 g.reset('walk')
 assert(!g.canExitAt(x-1.72,z),'free walk must retain its intact city')
})
test('Wreck recovery checks live lots and the nearby fleet when every normal exit is blocked',t=>{
 const {g,car,x,z,remove,local}=parkedInside(t,false)
 remove()
 const exits=[[-1.72,0],[1.72,0],[0,3.1],[0,-3.1]]
 for(const [i,[u,v]] of exits.entries()){
   const other=g.cars[i+1]
   Object.assign(other,{x:x+u,z:z+v,angle:0})
   g.place(other)
 }
 g.world.step()
 for(const [u,v] of exits)assert(!g.canExitAt(x+u,z+v))
 car.damage=1
 g.leaveWreck()
 assert.equal(g.driving,null)
 assert(!g.finished&&g.hp===100&&g.human.isEnabled())
 assert(Math.hypot(g.p.x-x,g.p.z-z)>3.2,'recovery ring was not used')
 assert(!outside(g.p.x,g.p.z)&&!local.blocked(g.p.x,g.p.z,.38))
})

function roomAtCar(g,car){
 const room=createMatch({long:false,fill:false,players:[{id:0,team:0},{id:1,team:1}],
   cars:g.cars,air:droneSpace(g)})
 const u=room.people.get(0)
 u.x=car.x;u.z=car.z
 const move={life:u.life,c:0,active:true,x:car.x,z:car.z,y:1.39,a:car.angle}
 return {room,move}
}

test('Four Rapier contact directions agree in solo and room play against both parked and driveable cars',t=>{
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 // An angled space by the pedestrian zone catches world/local axis errors.
 const index=data.parked.findIndex(([x,z])=>x===-36.96&&z===12.6)
 assert(index>=0)
 const directions=[[2.15,0,-.8,0],[-2.15,0,.8,0],[0,4.4,0,-.8],[0,-4.4,0,.8]]
 for(const parked of [true,false]){
   const [x,z,angle]=parked?data.parked[index]:[.25,12.2,0]
   const sn=Math.sin(angle),cs=Math.cos(angle)
   for(const [panel,[u,v,du,dv]] of directions.entries()){
     let solo
     for(const online of [false,true]){
       g.reset('walk')
       const local=createStructures(),car=g.cars[0],other=g.cars[1]
       g.disaster={online,structures:local,clear(){},vehicles:[]}
       g.syncStructures(local)
       if(!parked){Object.assign(other,{x,z,angle});g.place(other)}
       Object.assign(car,{x:x+u*cs+v*sn,z:z+v*cs-u*sn,angle})
       g.solids.sync(car.x,car.z);g.place(car);g.enter(car);g.world.step()
       const dx=du*cs+dv*sn,dz=dv*cs-du*sn
       g.controller.computeColliderMovement(car.body,{x:dx,y:0,z:dz})
       const hit=g.controller.computedCollision(0),motion=g.controller.computedMovement()
       assert(hit&&Math.hypot(motion.x,motion.z)>.1)
       if(parked)assert.equal(g.solids.handles.get(hit.collider.handle),parkedKey(index))
       else assert.equal(hit.collider.handle,other.body.handle)
       impactDamage12(g,car,12.5,dx-motion.x,dz-motion.z)
       const id=local.lookup.get(parkedKey(index))
       if(!online){
         assert(car.dents[panel]>0)
         assert(parked?local.hp[id]<100:other.damage>0)
         solo={dents:car.dents,damage:car.damage,other:other.dents,hp:local.hp[id]}
         continue
       }
       assert.equal(car.damage,0,'wait for a confirmed room contact')
       assert.equal(car.collision27.panel,panel)
       const {room,move}=roomAtCar(g,car)
       move.x+=motion.x;move.z+=motion.z
       room.input(0,{...move,...car.collision27})
       const snapshot=room.snapshot()
       assert(local.restore(snapshot.props))
       assert.deepEqual(room.fleet[0].dents,solo.dents)
       assert.deepEqual(room.fleet[1].dents,solo.other)
       assert.equal(room.fleet[0].damage,solo.damage)
       assert.equal(local.hp[id],solo.hp)
       assert.deepEqual(snapshot.c[0].slice(5),solo.dents.map(v=>Math.round(v*100)/100))
     }
   }
 }
})

test('Missing or malformed panel hints keep the original front impact and damage',t=>{
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 const {room,move}=roomAtCar(g,g.cars[0])
 const car=room.fleet[0]
 for(const panel of [undefined,null,-1,4,1.5,'3',[1],{},false,NaN,Infinity]){
   const event={...move,impact:.035}
   if(panel!==undefined)event.panel=panel
   const before=car.damage
   room.input(0,event)
   assert.equal(car.damage,before+.035)
   assert.deepEqual(car.dents.map(n=>n>0),[false,false,true,false])
   room.step(.36)
 }
})

function shell(a,y=0){
 const parts=[],wheels=[]
 wreck27(a,y,(...p)=>parts.push(p),(...p)=>wheels.push(p))
 return {parts,wheels}
}
test('Parked cars, station coaches and the school tractor fit both debris batches with grounded wheels',()=>{
 const lots=createStructures()
 const cars=lots.items.filter(a=>a.kind===2)
 assert.equal(cars.length,data.parked.length+3)
 const sides=new Set()
 for(const a of cars){
   const {parts,wheels}=shell(a)
   assert(parts.length>0&&parts.length<=64)
   assert.equal(wheels.length,4)
   assert(parts.every(row=>row.length===10&&row.every(Number.isFinite)&&row.slice(3,6).every(n=>n>0)))
   assert(wheels.every(row=>row.length===7&&row.every(Number.isFinite)))
   const loose=wheels.filter(row=>Math.abs(row[6])>.5)
   assert.equal(loose.length,1)
   sides.add(loose[0][5])
   for(const [x,y,z,,scale,,tilt] of wheels){
     const radius=scale*(.28*Math.cos(tilt)+.109*Math.abs(Math.sin(tilt)))
     assert(Math.abs(y-radius)<.016)
     const v=(x-a.x)*Math.sin(a.a)+(z-a.z)*Math.cos(a.a)
     if(Math.abs(tilt)>.5)assert(v<0,'the dislodged wheel stays by the front axle')
   }
 }
 assert.deepEqual(sides,new Set([-1,1]))
})

test('Wreckage follows each original heading convention and preserves the car, patrol and coach silhouettes',()=>{
 const at={x:21.47,z:-70.28}
 const vehicles=[
   ...Array.from({length:6},(_,tune)=>[{tune},'angle',[-1.292,1.274]]),
   [{vehicle:true,team:0},'yaw',[-1.447,1.449]],
   [{vehicle:true,team:1},'yaw',[-1.653,.964,1.853]],
   [{key:'coach0'},'a',[-3.414,3.381]],
   [{key:'coach1'},'a',[-3.414,3.381]],
   [{key:'tractor'},'a',[-1.0235,.6955]]
 ]
 const near=(a,b)=>assert(Math.abs(a-b)<1e-8)
 const heights=[]
 for(const [type,heading,axles] of vehicles){
   const a=Object.freeze({...at,...type}),first=shell(a)
   const rotated=shell({...a,[heading]:Math.PI/2},3.647)
   assert.deepEqual(shell(a),first)
   assert(first.parts.length<=64&&first.wheels.length<=6)
   assert.equal(first.wheels.length,2*axles.length)
   for(const z of axles)assert.equal(first.wheels.filter(w=>Math.abs(w[2]-a.z-z)<.13).length,2)
   heights.push(Math.max(...first.parts.map(p=>p[1])))
   for(const [list,yaw] of [['parts',8],['wheels',3]]){
     for(const [i,p] of first[list].entries()){
       const q=rotated[list][i]
       near(q[0]-a.x,p[2]-a.z)
       near(q[2]-a.z,a.x-p[0])
       near(q[1],p[1]+3.647)
       near(q[yaw],p[yaw]+Math.PI/2)
     }
   }
 }
 assert(heights[0]<heights[2]&&heights[2]<heights[6])
 assert(heights[6]<heights[7]&&heights[7]<heights[8])
 assert(heights[8]>2.5)
})

test('The display tractor has separate geometry, large rear wheels and a clear school walkway',()=>{
 const scene=createSchools13(),wear=cityWear27(scene),city=createStructures()
 const [x,z,w,d,h,a]=tractor27,cs=Math.cos(a),sn=Math.sin(a),y=ground(x,z)
 const item=city.items[city.lookup.get('tractor')]
 const {wheels}=shell(item)
 assert(wheels[2][4]>1.7*wheels[0][4])
 const g={p:{x,z},disaster:{structures:city}}
 wear.update(g,0)
 const ranges=[...wear.bindings.get('tractor')]
 assert.equal(ranges.length,2,'body/wheels and close-range steering column')
 const geo=ranges[0].node.geometry.attributes
 const initial=geo.position.array.slice(),colors=geo.color.array.slice()
 const stripped=initial.slice()
 for(const {node,start,end} of ranges){
   assert.equal(node.geometry.attributes,geo)
   for(let i=start;i<end;i+=3){
     const X=initial[i]-x,Z=initial[i+2]-z,H=initial[i+1]-y
     assert(Math.abs(X*cs-Z*sn)<=w/2&&Math.abs(X*sn+Z*cs)<=d/2&&H>0&&H<=h)
   }
   stripped.fill(0,start,end)
 }
 // Distance from each corner to the nearer edge of the 4.06 m footpath.
 const dx=-167.78+156.01,dz=593.98-579.98
 for(let i=0;i<item.f.length;i+=2){
   const u=item.f[i]+156.01,v=item.f[i+1]-579.98
   assert(Math.abs(u*dz-v*dx)/Math.hypot(dx,dz)-2.03>.4)
 }
 assert(city.contact(item.id,item,.7))
 wear.update(g,.01)
 assert(geo.color.array[ranges[0].start]<colors[ranges[0].start])
 assert(city.contact(item.id,item,.7))
 wear.update(g,.19)
 assert.deepEqual(geo.position.array,stripped,'the beds, path and school remain untouched')
 g.disaster=null;wear.update(g,0)
 assert.deepEqual(geo.position.array,initial)
 assert.deepEqual(geo.color.array,colors)
})

test('Stationary wrecks remain solid after a guest snapshot and tile reload without new damage or a driver prompt',t=>{
 const g=new Game(grid,()=>{}),guest=createStructures(),host=createStructures()
 t.after(()=>g.world.free())
 g.reset('online')
 g.disaster={structures:guest,online:true,available:()=>true,clear(){},vehicles:[]}
 g.syncStructures(guest)
 for(const key of ['parked484','coach0','coach1','tractor']){
   const a=host.items[host.lookup.get(key)],{id,x,z}=a
   g.solids.sync(x,z);g.world.step()
   const verify=()=>{
     const [body]=g.solids.owners.get(key)
     assert(body.isEnabled()&&!body.parent())
     assert(guest.blocked(x,z,.38)&&!g.canExitAt(x,z))
     const hit=g.world.intersectionWithShape({x,y:.86,z},{x:0,y:0,z:0,w:1},g.human.shape,undefined,undefined,g.human)
     assert.equal(hit?.handle,body.handle)
     return body
   }
   verify()
   for(let i=0;i<2;i++)assert(host.contact(id,a,.7))
   assert(guest.restore(host.snapshot()))
   g.syncStructures(guest);g.world.step()
   verify()
   const prior=host.revision
   assert(!host.contact(id,a,.7))
   assert.equal(host.revision,prior)
   g.solids.sync(6500,6500);g.world.step()
   assert(!g.solids.owners.has(key))
   g.solids.sync(x,z);g.world.step()
   const body=verify()
   assert.equal(guest.hp[id],0)
   const car=g.cars[0]
   Object.assign(g.p,{x:x+Math.cos(a.a)*1.8,z:z-Math.sin(a.a)*1.8})
   assert(!g.nearCar)
   car.damageAt=-1
   impactDamage12({...g,controller:{numComputedCollisions:()=>1,computedCollision:()=>({collider:body})}},car,12,.1,.2)
   assert(car.collision27.impact>0&&car.collision27.lot===undefined&&car.collision27.other===-1)
 }
})

test('Patrol spawns keep both ends of each car clear of a wreck after a district reload',t=>{
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 for(const [key,x,z,angle] of [['parked115',-160,-249,2],['parked54',-239.9,-195.44,2.8555]]){
   g.reset('disaster')
   const s=g.disaster,city=s.structures,o=city.items[city.lookup.get(key)]
   g.driving=null;g.human.setEnabled(true)
   function arrive(x,z){
     Object.assign(g.p,{x,z,angle})
     g.solids.sync(x,z);g.syncPlayer();g.world.step()
     s.next=0
     g.tick(1/60)
   }
   arrive(x,z)
   for(let k=0;k<2;k++)assert(city.contact(o.id,o,.7))
   arrive(x+415,z+418)
   assert(!g.solids.owners.has(key))
   arrive(x,z)
   const [body]=g.solids.owners.get(key)
   assert(body.isEnabled())
   assert.equal(s.vehicles.filter(u=>u.body&&Math.hypot(u.x-x,u.z-z)<150).length,8)
   const overlaps=u=>u.body?.intersectsShape(body.shape,body.translation(),body.rotation())
   assert.deepEqual(s.vehicles.filter(overlaps).map(u=>u.id),[],key+' intersects a new patrol')
   assert(!s.space.clear(o.x,o.z,.38))
 }
})

test('A solo patrol cannot cut across a wreck corner between two open curb positions',t=>{
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 for(const key of ['parked484','coach0','tractor']){
   g.reset('disaster')
   const s=g.disaster,city=s.structures,id=city.lookup.get(key),a=city.items[id]
   const sn=Math.sin(a.a),cs=Math.cos(a.a)
   const w=Math.hypot(a.f[0]-a.f[2],a.f[1]-a.f[3])*.5
   const d=Math.hypot(a.f[4]-a.f[2],a.f[5]-a.f[3])*.5
   const local=(x,z)=>({x:a.x+cs*x+sn*z,z:a.z-sn*x+cs*z})
   for(let i=0;i<2;i++)assert(city.contact(id,a,.7))
   g.driving=null;g.human.setEnabled(true)
   Object.assign(g.p,local(w+8,d+3))
   g.solids.sync(g.p.x,g.p.z);g.syncPlayer();g.world.step()
   const u=s.units.find(v=>v.id===3),start=local(w+.43,d-.92)
   const dx=(sn-cs)*Math.SQRT1_2,dz=(sn+cs)*Math.SQRT1_2
   Object.assign(u,{...start,cx:start.x,cz:start.z,dx,dz,room:2.35,wait:10,hp:3})
   const free=(x,z)=>s.space.clear(x,z,.34)&&!city.blocked(x,z)
   assert(free(start.x,start.z)&&free(start.x+dx*2.35,start.z+dz*2.35))
   for(let i=0;i<54;i++){
     g.tick(1/60)
     assert(free(u.x,u.z),key+' crossed the corner on step '+i)
   }
   assert(Math.hypot(u.x-start.x,u.z-start.z)>.01)
   assert.equal(u.speed,0)
 }
})
