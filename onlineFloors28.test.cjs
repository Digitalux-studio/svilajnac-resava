// Exercise the room host, the same movement solver as solo and the actual
// arena receiver. A deterministic clock replaces transport timing only.
'use strict'
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:[
    "export {arena} from './src/arena.js'",
    "export {createMatch} from './src/arenaRules.js'",
    "export {Game,initPhysics} from './src/simulation.js'",
    "export {blocks} from './src/collision.js'",
    "export {boundary28,withinBounds28} from './src/bounds28.js'",
    "export {droneSpace} from './src/droneSpace.js'",
    "export {town27} from './src/cityIndex27.js'",
    "export {layout28} from './src/interior28.js'",
    "export {readFloors28,readPorches28} from './src/onlineFloors28.js'",
    "export {openDoor28} from './src/occupancy28.js'",
    "export {entrances28} from './src/entrances28.js'",
    "export {stairs28} from './src/stairs28.js'",
    "export {fleet,data,ground} from './src/layout.js'",
    "export {Group,TextureLoader,Texture,PerspectiveCamera} from 'three'",
    "export {createDisasterModels} from './src/disasterModels12.js'",
    "export {disasterFX} from './src/disasterFx12.js'"
  ].join('\n')},
  bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
  loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'},external:['peerjs']
}).outputFiles[0]
const noop=()=>{}
function element(){
  return {querySelector:element,getAttribute:noop,setAttribute:noop,append:noop,
    classList:{remove:noop,toggle:noop},replaceChildren(...children){this.children=children}}
}
let air,grid,clock=0,client
const doc={createElement:element,getElementById:element}
const win={performance:globalThis.performance,resavaParty:{attach(h){client.api=h;return client.lobby}}}
const pkg={exports:{}}
new Function('module','require','window','document','performance','setInterval','clearInterval',bundle.text)(
  pkg,k=>k==='peerjs'?{}:require(k),win,doc,{now:()=>clock},fn=>{client.flush=fn},noop)
const {arena,createMatch,Game,initPhysics,blocks,droneSpace,layout28,town27,readFloors28,entrances28,stairs28,fleet,data}=pkg.exports
const roster=Array.from({length:30},(_,id)=>({id,team:id%2}))
const city=town27(),a=city.items[city.lookup.get(397685200)]
const plan=layout28(a),door=plan.doors28[0],stairs=plan.flights[0]
const near=(d,t,off=0)=>({x:d.x+d.nx*t+d.u*off,z:d.z+d.nz*t+d.v*off})
const mm=x=>Math.round(x*1000)/1000
const metric=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const start=near(door,1.86)
const path=[start,near(door,-.56),...stairs.path]
const match=(cars=fleet)=>createMatch({players:roster,air,cars,fill:false})
const command=(u,p,b,y=1.68)=>({t:'move',life:u.life,a:.5,active:true,c:-1,x:mm(p.x),z:mm(p.z),b,y})
function segment(from,to,stride=.18){
 const n=Math.max(1,Math.ceil(metric(from,to)/stride))
 return Array.from({length:n},(_,i)=>({x:from.x+(to.x-from.x)*(i+1)/n,z:from.z+(to.z-from.z)*(i+1)/n}))
}
before(async()=>{
 await initPhysics();grid=blocks();air=droneSpace({solids:{grid}})
})

test('Every door and flight accepts a round trip in millimetre movement packets',t=>{
 const room=match([]),u=room.people.get(29)
 let houses=0,doors=0,flights=0,updates=0
 // A new local trial starts at each threshold or each end of the stair.
 // Only the initial state and time budget are supplied to the host.
 function trial(a,points,initial=null){
   Object.assign(u,points[0],{room28:initial})
   const run=points.concat(points.slice(0,-1).reverse())
   for(let i=1;i<run.length;i++){
     for(const p of segment(run[i-1],run[i],initial?.18:.16)){
       u.travel=6
       const m=command(u,p,a.id,9000)
       room.input(u.id,m);updates++
       if(u.correct28||u.x!==m.x||u.z!==m.z)assert.fail('blocked '+a.key+' step '+i+' at '+m.x+' '+m.z)
       if(u.room28)assert.equal(u.y,1.68+u.room28.height)
     }
     if(i===points.length-1){
       const received=readFloors28(room.snapshot())?.[u.id]
       assert.equal(received?.floor,initial?initial.floor+1:0,'level of '+a.key)
       assert.equal(received.wing,u.room28.wing)
       assert.equal(received.height,mm(u.room28.height))
     }
   }
   assert.equal(u.room28?.floor,initial?.floor)
 }
 for(const item of city.items){
   const entries=entrances28(item)
   if(!entries.length)continue
   houses++
   for(const d of entries){doors++;trial(item,[near(d,.89),near(d,-.89)])}
   for(const s of stairs28(item)){
     flights++
     trial(item,s.path,{id:item.id,floor:s.floor,wing:s.wing,height:s.lo,onStair:false})
   }
 }
 assert.equal(houses,9218)
 assert.ok(doors>=houses&&flights>=2693)
 t.diagnostic(JSON.stringify({houses,doors,flights,updates}))
})

test('The host owns the storey. Hints cannot cross a wall, claim a seat or take a shortcut to the top',()=>{
 const room=match([{...start,angle:0}]),u=room.people.get(0)
 assert.equal(room.snapshot().rooms28,undefined)
 const side=near(door,.94,2.25)
 Object.assign(u,side)
 for(const hint of [a.id,-1,1e9,'409',null,[]]){
   room.input(u.id,command(u,near(door,-.9,2.25),hint))
   assert.equal(metric(u,side),0)
 }
 Object.assign(u,start)
 room.input(u.id,{...command(u,path[1],a.id,9999),floor:17,height:6000})
 assert.equal(u.room28.floor,0)
 assert.equal(u.y,1.785)
 room.input(u.id,{...command(u,start,a.id),c:0})
 assert.equal(u.car,-1)
 assert.equal(room.fleet[0].driver,-1)
 u.travel=6
 room.input(u.id,command(u,stairs.end,a.id,stairs.hi+1.68))
 assert.equal(u.room28.floor,0)
 assert.equal(u.y,1.785)
 // Delayed outgoing packets need no hint when the host knows the house.
 u.travel=6
 room.input(u.id,command(u,path[1]))
 room.input(u.id,command(u,start))
 assert.equal(u.room28,null)
 assert.equal(room.snapshot().rooms28,undefined)
 // Normal travel still stops at the city boundary.
 const [w,n,e,s]=data.bounds
 for(const [x,z,i,j] of [[w,0,-1,0],[0,n,0,-1],[e,0,1,0],[0,s,0,1]]){
   Object.assign(u,{x,z,travel:3})
   room.input(u.id,command(u,{x:x+i,z:z+j}))
   assert.equal(u.x,x);assert.equal(u.z,z)
 }
})

test('Sparse snapshots round trip across JSON, reject malformed levels and vanish with a collapsed lot',()=>{
 const room=match(),u=room.people.get(0)
 Object.assign(u,start)
 for(let i=1;i<path.length;i++)for(const p of segment(path[i-1],path[i])){
   u.travel=6;room.input(0,command(u,p,a.id))
 }
 assert.equal(u.room28.floor,1)
 const snapshot=JSON.parse(JSON.stringify(room.snapshot()))
 const [row]=snapshot.rooms28
 assert.equal(row[4],Math.round(stairs.hi*1000))
 assert.equal(readFloors28(snapshot)[0].height,row[4]/1000)
 assert.equal(snapshot.p[0].length,20)
 for(const [index,bad] of [[0,-1],[1,999999],[1,'1'],[2,8],[2,0],[3,1],[4,-1],[4,1.2],[4,105],[4,row[4]+1],[5,2]]){
   const copy=[...row];copy[index]=bad
   assert.equal(readFloors28({...snapshot,rooms28:[copy]}),false)
 }
 assert.equal(readFloors28({...snapshot,rooms28:[row,row]}),false)
 assert.equal(readFloors28({...snapshot,correct28:2**30}),false)
 const point={...door,y:1.4},city=room.structures
 for(let i=0;i<2;i++){
   city.damage({item:a,point},6)
   room.input(0,command(u,u,a.id))
   assert.equal(room.snapshot().rooms28[0][2],1)
 }
 city.damage({item:a,point},6)
 assert.equal(city.hp[a.id],0)
 assert.equal(room.snapshot().rooms28,undefined)
 assert.equal(u.room28,null)
 assert.equal(u.y,1.68+city.lift(u.x,u.z))
})

function receiver(t,id,dedicated,lobby){
 const g=new Game(grid,noop),c={g,lobby:{leave:noop,...lobby}}
 client=c
 try{
   arena({g,start:()=>g.reset('online'),solo:noop,notice:noop,paused:()=>false})
   c.api.begin({id,players:roster,long:false,dedicated})
 }finally{client=null}
 t.after(()=>{g.disaster?.clear();g.world.free()})
 return c
}
test('A shared porch opens before crossing, survives a rejoin and clears after the last ground visitor leaves',t=>{
 const {openDoor28,readPorches28}=pkg.exports
 const host=createMatch({players:roster,air,cars:fleet})
 const first=host.people.get(1),second=host.people.get(2)
 let sent
 const entrant=receiver(t,1,true,{send:(to,m)=>{sent=m;host.input(1,m)}})
 const guest=receiver(t,0,true,{send:noop})
 const places=[host.structures]
 const open=city=>{
   const group=city.occupants.at(a.id)
   return !!group&&openDoor28(group,door.x,1.3,door.z)
 }
 function send(u,dist,id=a.id){
   u.travel=6
   host.input(u.id,command(u,near(door,dist),id))
   assert.ok(metric(u,near(door,dist))<.002)
 }
 function frame(){
   const m=JSON.parse(JSON.stringify(host.snapshot()))
   guest.api.receive(0,m)
   assert.equal(guest.g.disaster.seq,m.seq)
   return m
 }
 Object.assign(first,near(door,2.15))
 Object.assign(second,near(door,4.35))
 entrant.api.receive(0,frame())
 places.push(guest.g.disaster.structures)
 entrant.g.walk28.update()
 assert.equal(entrant.g.walk28.hint,null)
 entrant.flush()
 assert.equal(sent.b,a.id)
 const porch=frame()
 assert.equal(porch.rooms28,undefined)
 assert.deepEqual(porch.doors28,[[1,a.id]])
 assert.equal(readPorches28(porch)[1],a.id)
 assert.equal(readPorches28({...porch,doors28:[[1,a.id],[1,a.id]]}),false)
 assert.equal(readPorches28({...porch,doors28:[[2,a.id]]})[2],undefined)
 assert.ok(places.every(open))
 const late=receiver(t,3,true,{send:noop})
 late.api.receive(0,porch)
 assert.ok(open(late.g.disaster.structures))
 assert.equal(late.g.disaster.remote.get(1).porch28,a.id)
 const resumed=receiver(t,1,true,{send:noop})
 resumed.api.receive(0,porch)
 assert.ok(open(resumed.g.disaster.structures))
 // No interpolation frame in between. The second visitor is still drawn
 // at 4.35 m, but the latest validated position is already at the door.
 send(second,1.32)
 send(first,4.1)
 const next=frame()
 assert.deepEqual(next.doors28,[[2,a.id]])
 assert.ok(places.every(open))
 send(second,.45)
 const crossed=frame()
 assert.equal(crossed.doors28,undefined)
 assert.equal(crossed.rooms28[0][1],a.id)
 assert.equal(readPorches28({...crossed,doors28:[[2,a.id]]},readFloors28(crossed)),false)
 assert.ok(places.every(open))
 function follow(points){
   for(const q of points)for(const p of segment(second,q)){
     second.travel=6
     host.input(2,command(second,p,a.id))
     assert.equal(second.correct28,false)
   }
 }
 follow(path.slice(1))
 frame()
 assert.ok(places.every(city=>!open(city)))
 assert.equal(guest.g.disaster.remote.get(2).room28.floor,1)
 send(first,1.28)
 const combined=frame()
 assert.deepEqual(combined.doors28,[[1,a.id]])
 assert.equal(combined.rooms28[0][2],1)
 for(const city of places){
   const group=city.occupants.at(a.id)
   assert.deepEqual([...group.members.values()].sort(),[0,1])
   assert.ok(open(city))
 }
 send(first,4.1)
 follow(path.slice(1,-1).reverse())
 send(second,1.39)
 assert.deepEqual(frame().doors28,[[2,a.id]])
 assert.ok(places.every(open))
 host.leave(2)
 assert.equal(frame().doors28,undefined)
 for(const city of places)assert.equal(city.occupants.at(a.id),undefined)
 send(first,.54)
 entrant.api.receive(0,frame())
 assert.ok(places.every(open))
 first.hp=0;first.respawn=20
 entrant.api.receive(0,frame())
 for(const city of places.concat(entrant.g.disaster.structures))assert.equal(open(city),false)
})

for(const dedicated of [false,true])test((dedicated?'Dedicated':'Peer host')+' • two game clients walk a complete staircase and recover the correct level',t=>{
 clock=0
 let host,latest,lastMove,frame=0,room,correct=0
 const actor=receiver(t,1,dedicated,{send:(to,m)=>{
   lastMove=m
   if(dedicated)room.input(1,m)
   else host.api.receive(1,m)
 }})
 function publish(snapshot){
   latest=JSON.parse(JSON.stringify(snapshot))
   if(latest.correct28)correct++
   actor.api.receive(0,latest)
   if(dedicated)host.api.receive(0,latest)
 }
 // Change only the guest's starting position. Both browser clients use the
 // actual arena callback, Game.tick, Rapier and the regular 20 Hz sender.
 const withDamage=air.withDamage
 air.withDamage=city=>{
   const space=withDamage(city),place=space.place
   space.place=(u,x,z)=>{
     if(u.id!==1||u.life!==0)return place(u,x,z)
     Object.assign(u,start)
     return true
   }
   return space
 }
 try{
   host=receiver(t,0,dedicated,{broadcast:publish,send:(to,m)=>room.input(0,m)})
   if(dedicated){room=match();publish(room.snapshot())}
 }finally{air.withDamage=withDamage}
 const g=actor.g
 assert.ok(metric(g.p,start)<.01)
 function tick(){
   clock+=1000/60
   g.tick(1/60);host.g.tick(1/60)
   if(++frame%3===0){
     actor.flush();host.flush()
     if(dedicated){
       room.step(.05)
       if(frame%6===0)publish(room.snapshot())
     }
   }
 }
 function idle(n=60){for(let i=0;i<n;i++)tick()}
 function walk(points){
   g.held.KeyW=true
   for(const goal of points){
     for(let i=0;metric(g.p,goal)>.049&&i<200;i++){
       g.p.angle=Math.atan2(g.p.x-goal.x,g.p.z-goal.z)
       tick()
     }
     assert.ok(metric(g.p,goal)<.05,JSON.stringify({at:g.p,goal,correct}))
   }
   g.held.KeyW=false
   idle()
 }
 walk(path.slice(1))
 assert.equal(lastMove.b,a.id)
 assert.equal(g.walk28.inside.floor,1)
 assert.equal(g.disaster.mismatch,null)
 const other=host.g.disaster.remote.get(1)
 assert.equal(other.room28.floor,1)
 assert.ok(Math.abs(other.y-1.28-stairs.hi)<.005)
 assert.equal(correct,0)
 // A late first snapshot and a stale client can both have the exact
 // same XZ coordinates on a different floor.
 const resumed=receiver(t,1,dedicated,{send:noop})
 resumed.api.receive(0,latest)
 assert.equal(resumed.g.walk28.inside.floor,1)
 assert.ok(Math.abs(resumed.g.human.translation().y-.86-stairs.hi)<.005)
 g.walk28.restore({id:a.id,floor:0,wing:0,height:stairs.lo,onStair:false})
 idle()
 assert.equal(g.walk28.inside.floor,1)
 assert.ok(Math.abs(g.p.y-1.68-stairs.hi)<.015)
 g.walk28.inside.wing++
 idle()
 assert.equal(g.walk28.inside.wing,stairs.upperWing)
 walk(path.slice(0,-1).reverse())
 assert.equal(g.walk28.inside,null)
 assert.equal(other.room28,undefined)
 assert.equal(latest.rooms28,undefined)
 assert.equal(correct,0)
})

test('A waiting guest belongs to the original floor until collapse or the next life',t=>{
 const room=match(),guest=receiver(t,1,true,{send:noop}),g=guest.g
 const u=room.people.get(1),life=u.life
 Object.assign(u,start)
 for(let i=1;i<path.length;i++)for(const p of segment(path[i-1],path[i])){
   u.travel=6;room.input(1,command(u,p,a.id))
 }
 guest.api.receive(0,room.snapshot())
 assert.equal(g.walk28.inside.floor,1)
 u.hp=0;u.respawn=20
 guest.api.receive(0,room.snapshot())
 assert.equal(g.walk28.inside.floor,1)
 assert.equal(g.disaster.dead,20)
 room.input(1,command(u,start,a.id))
 assert.ok(metric(u,stairs.end)<.002)
 const last=room.snapshot()
 for(let i=0;i<3;i++)room.structures.damage({item:a,point:{...door,y:1.2}},6)
 const viewer=receiver(t,0,true,{send:noop})
 viewer.api.receive(0,{...last,props:room.structures.snapshot()})
 assert.equal(viewer.g.disaster.remote.get(1).room28,undefined)
 guest.api.receive(0,room.snapshot())
 assert.equal(g.walk28.inside,null)
 assert.ok(g.p.y<2)
 room.step(19.99)
 assert.equal(u.hp,0)
 room.step(.02)
 guest.api.receive(0,room.snapshot())
 assert.equal(g.disaster.life,life+1)
 assert.equal(g.hp,100)
 assert.equal(g.walk28.inside,null)
 assert.equal(g.walk28.hint,null)
 assert.ok(Math.abs(g.human.translation().y-.86)<.001)
})

test('The physical boundary and room enclose every edge footprint without opening the rest of the map',()=>{
 const {boundary28,withinBounds28}=pkg.exports
 const [w,n,e,s]=data.bounds
 let crossed=0,segments=0
 for(const a of city.items){
   if(a.kind||a.l>=w&&a.r<=e&&a.t>=n&&a.b<=s)continue
   crossed++
   for(let i=0;i<a.f.length;i+=2){
     const p={x:a.f[i],z:a.f[i+1]}
     assert.ok(withinBounds28(p,p),'edge of '+a.key)
   }
 }
 assert.equal(crossed,12)
 boundary28((x,z,u,v,width,height)=>{
   assert.equal(width,.84);assert.equal(height,40)
   const dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
   assert.ok(d>0)
   const p={x:(u+x)/2-dz*.1/d,z:(v+z)/2+dx*.1/d}
   const q={x:(u+x)/2+dz*.1/d,z:(v+z)/2-dx*.1/d}
   assert.notEqual(withinBounds28(p,p),withinBounds28(q,q))
   assert.equal(withinBounds28(p,q),false)
   assert.equal(withinBounds28(q,p),false)
   segments++
 })
 assert.equal(segments,4+4*crossed)
 const edge=city.items[city.lookup.get(-8538)]
 const p={x:edge.l-1,z:s+1},q={x:edge.l-3,z:s-.1}
 assert.ok(withinBounds28(p,p)&&withinBounds28(q,q))
 assert.equal(withinBounds28(p,q),false)
 assert.equal(withinBounds28(q,p),false)
})

test('An edge stair can collapse without snapping the guest or leaving a barrier across the way back',t=>{
 const south=data.bounds[3],item=city.items[city.lookup.get(-8538)],flight=stairs28(item)[0]
 const outside=flight.path.findLastIndex(p=>p.z>south)
 assert.ok(outside>0)
 let room=match()
 function reachLanding(){
   const u=room.people.get(1)
   Object.assign(u,flight.start,{room28:{id:item.id,floor:0,wing:0,height:flight.lo,onStair:false}})
   for(let i=1;i<=outside;i++)for(const p of segment(flight.path[i-1],flight.path[i])){
     u.travel=6
     room.input(1,command(u,p,item.id))
     assert.equal(u.correct28,false)
   }
   assert.ok(u.room28.onStair&&u.z>south)
   return u
 }
 const u=reachLanding(),p={x:u.x,z:u.z}
 const guest=receiver(t,1,true,{send:(to,m)=>room.input(1,m)}),g=guest.g
 guest.api.receive(0,room.snapshot())
 assert.ok(g.walk28.inside.onStair)
 const intact=()=>Array.from(g.solids.owners.get(item.key)||[]).some(c=>c.isEnabled())
 assert.ok(intact())
 for(let i=0;i<3;i++)room.structures.damage({item,point:{...entrances28(item)[0],y:1.2}},6)
 guest.api.receive(0,room.snapshot())
 assert.equal(room.structures.hp[item.id],0)
 assert.equal(intact(),false)
 function run(frames){
   for(let i=1;i<=frames;i++){
     clock+=1000/60
     g.tick(1/60)
     if(i%3===0){guest.flush();room.step(.05)}
     if(i%6===0)guest.api.receive(0,room.snapshot())
   }
 }
 run(60)
 assert.equal(g.walk28.inside,null)
 assert.ok(Math.abs(g.lift)<1e-6)
 assert.ok(metric(g.p,p)<.01&&metric(u,p)<.01,'vertical fall at the same XZ')
 g.held.KeyW=true;g.p.angle=Math.PI
 run(90)
 assert.ok(g.p.z>item.b&&g.p.z<item.b+1.6,'held by the new perimeter')
 assert.ok(metric(g.p,u)<.01)
 g.p.angle=0
 run(120)
 assert.ok(g.p.z<south-1&&metric(g.p,u)<.01,'old edge is fully traversable')
 assert.equal(g.disaster.mismatch,null)
 // Relaunch with the same Rapier world. All walls and the stair return.
 room=match()
 reachLanding()
 client=guest
 try{guest.api.begin({id:1,players:roster,dedicated:true})}finally{client=null}
 guest.api.receive(0,room.snapshot())
 assert.ok(intact()&&g.walk28.inside.onStair)
 assert.ok(metric(g.p,p)<.01)
 assert.equal(g.lift,0)
})

test('A guest, its contact shadow, marker and camera stay on the occupied storey',t=>{
 const {Group,TextureLoader,Texture,PerspectiveCamera,ground,createDisasterModels,disasterFX}=pkg.exports
 t.mock.method(TextureLoader.prototype,'load',()=>new Texture())
 const scene=new Group(),models=createDisasterModels(scene)
 const {x,z}=stairs.end,height=stairs.hi,feet=ground(x,z)+height
 const u={x,z,id:1,team:1,hp:100,life:1,yaw:1,y:height+1.28,room28:{id:a.id,height,floor:1},kit:0}
 const s={units:[u],online:true,vehicles:[],p:{x:x+2,z}}
 const frustum={intersectsSphere:b=>Math.abs(b.center.y-(feet+1.1))<.01}
 models.update(s,1,.05,1,frustum,s.p)
 let body,shade
 scene.traverse(m=>{
   if(!m.visible||!m.count)return
   if(m.name.startsWith('Prolaznici'))body=m
   if(m.name==='Senke prolaznika')shade=m
 })
 assert.ok(body&&shade)
 assert.ok(Math.abs(body.instanceMatrix.array[13]-feet)<.002)
 assert.ok(Math.abs(shade.instanceMatrix.array[13]-feet-.004)<.002)
 const stage=new Group(),draw=disasterFX(stage),cam=new PerspectiveCamera()
 const g={p:{x,y:1.68+height,z},walk28:{inside:u.room28},hp:100,foes:[],disaster:{...s,online:false}}
 function frame(sec){
   cam.position.set(x,feet+1.68,z)
   draw(g,cam,sec,.04,1)
 }
 frame(0)
 let marker
 stage.traverse(m=>{if(m.count&&m.instanceMatrix?.count===48)marker=m})
 assert.ok(Math.abs(marker.instanceMatrix.array[13]-feet-2.22)<.002)
 g.hp=0;frame(.2);frame(1.1)
 assert.ok(Math.abs(cam.position.y-feet-.41)<.002)
})
