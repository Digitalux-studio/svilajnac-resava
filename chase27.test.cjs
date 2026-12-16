// Headless story, real street graph, Rapier and civilian traffic. Stub
// texture loading only. No GPU rendering or visual acceptance is implied.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const source=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
  export {Story} from './src/campaign.js'
  export {Game,initPhysics} from './src/simulation.js'
  export {blocks} from './src/collision.js'
  export {route,outside} from './src/layout.js'
  export {validSurface} from './src/traffic12.js'
  export {carOnFootway17} from './src/footways17.js'
  export {directory} from './src/retail.js'
  export {beginPursuit,followPursuit} from './src/campaignChase.js'
  export {streetsTo,entries} from './src/pursuitRoad27.js'
  export {campaignPatrol} from './src/campaignPatrol.js'
  export {createParkedCar} from './src/models.js'
  export {makeWalkers} from './src/walkers.js'
  export {Scene,Texture,TextureLoader} from 'three'
 `},bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
 loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}
}).outputFiles[0]
const mod={exports:{}}
new Function('module','require',source.text)(mod,require)
const {Story,Game,initPhysics,blocks,route,outside,directory,validSurface,carOnFootway17,
 beginPursuit,followPursuit,campaignPatrol,createParkedCar,Scene,Texture,TextureLoader,makeWalkers}=mod.exports
const dt=1/60,d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
let grid
test.before(async()=>{await initPhysics();grid=blocks()})
function world(t,driver){
 const g=new Game(grid,()=>{}),store=new Map()
 const s=g.story=new Story(k=>store.get(k),(k,v)=>store.set(k,v),()=>{})
 g.reset('walk')
 s.resume(g)
 if(driver!=null)g.enter(g.cars[driver])
 t.after(()=>{s.reset();g.world.free()})
 return g
}
function start(g,x,z,angle=0){
 Object.assign(g.p,{x,z,angle})
 if(g.driving){Object.assign(g.driving,{x,z,angle});g.place(g.driving)}
 else g.syncPlayer()
 g.solids.sync(x,z)
 g.world.step()
}
function tick(g){
 g.tick(dt)
 g.story.tick(g,dt)
}
function roadPose(u){
 assert.ok(validSurface(u.x,u.z,true,true)&&!validSurface(u.x,u.z,false))
 assert.ok(!carOnFootway17(u.x,u.z,u.yaw)&&outside(u.x,u.z))
 assert.ok(d(u,u.body.translation())<.001)
}

test('all 137 tour streets dispatch onto a road and move without entering protected footpaths',t=>{
 const g=world(t,0),tour=require('./src/street-tour.json')
 assert.equal(tour.length,137)
 for(const {name,eye:[x,z,a,b]} of tour){
   start(g,x,z,Math.atan2(x-a,z-b))
   const n=g.world.colliders.len(),c=beginPursuit(g,1,22)
   assert.ok(c.body&&d(c,g.p)>=25,name)
   if(name==='Mike Alasa')assert.equal(validSurface(c.x,c.z,true),false)
   const from={x:c.x,z:c.z}
   for(let k=0;k<120;k++){
     if(k%30===0)g.world.step()
     followPursuit(c,g,dt)
     roadPose(c)
   }
   assert.ok(d(from,c)>2,name+' did not move')
   c.stop()
   assert.equal(g.world.colliders.len(),n)
 }
})

test('the same two physical cars pursue a driver through bends from the station to the boulevard',t=>{
 const g=world(t,4),s=g.story
 // Drive the target along the existing road graph at 14 m/s. Patrol
 // positions are entirely simulated, including the narrow station exit.
 const first={x:-369.9,z:358.15},last={x:-188.32,z:540.61}
 const path=[...route(g.p,first,true),...route(first,last,true)]
   .filter((p,i,a)=>!i||d(p,a[i-1])>.15).map(({x,z})=>({x,z}))
 start(g,path[0].x,path[0].z,Math.atan2(path[0].x-path[1].x,path[0].z-path[1].z))
 s.offense(g,2)
 const c=s.pursuit,previous=new Map(),distance=[0,0],handles=[]
 let k=1,along=0
 for(let i=0;i<27*60;i++){
   const a=path[k-1],b=path[k],t=along/d(a,b)
   const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
   start(g,x,z,Math.atan2(a.x-b.x,a.z-b.z))
   g.driving.speed=14
   s.tick(g,dt)
   assert.equal(s.pursuit,c)
   assert.equal(c.caught,0)
   for(const [j,u] of c.units.entries()){
     roadPose(u)
     handles[j]??=u.body
     assert.equal(u.body,handles[j])
     const old=previous.get(j)
     if(old){
       assert.ok(d(old,u)<.5)
       distance[j]+=d(old,u)
     }
     previous.set(j,{x:u.x,z:u.z})
   }
   along+=14*dt
   while(along>d(path[k-1],path[k])){along-=d(path[k-1],path[k]);k++}
 }
 assert.equal(c.units.length,2)
 assert.ok(distance[0]>300&&distance[1]>200&&c.gap<30,distance.join(','))
 assert.equal(c.fleet.length,g.cars.length+2)
 s.reset()
 assert.ok(!c.body&&!c.backup.body)
 assert.equal(c.fleet.length,g.cars.length)
})

test('actual throttle and civilian traffic keep the lead patrol close without overlapping a body',t=>{
 const g=world(t,0),s=g.story
 start(g,74.38,-1,Math.atan2(67.38-212.54,.11+25.37))
 s.offense(g,2)
 const c=s.pursuit,from={x:c.x,z:c.z}
 for(let i=0;i<375;i++){
   g.held={KeyW:g.driving.speed<11.5}
   tick(g)
   for(const u of c.units){
     roadPose(u)
     assert.ok(!g.world.intersectionWithShape(u.body.translation(),u.body.rotation(),
       u.body.shape,undefined,undefined,u.body))
   }
 }
 assert.ok(c.backup?.body&&g.traffic.length)
 assert.ok(g.p.x>130&&d(c,from)>77&&d(c,g.p)<20)
 assert.match(s.hint(g)[0],/★★ Potera · \d+ m · \d+ s/)
})

test('an occupied dispatch lane is retried and the same car can close a gap beyond 155 m',t=>{
 const g=world(t,0),s=g.story
 const {streetsTo,entries}=mod.exports
 start(g,-475.5,262.6,-2.25)
 g.traffic=entries(streetsTo(g,96),g,false)
 assert.ok(g.traffic.length)
 s.offense(g)
 const c=s.pursuit
 assert.equal(c.body,null)
 assert.match(s.hint(g)[0],/Potraga/)
 g.traffic=[]
 for(let i=0;i<44;i++)s.tick(g,dt)
 const body=c.body
 assert.ok(body)
 start(g,-350,390,-2.25)
 const gap=d(c,g.p)
 assert.ok(gap>200)
 for(let i=0;i<360;i++){
   tick(g)
   assert.equal(c.body,body)
   roadPose(c)
 }
 assert.ok(c.gap<gap-80)
})

test('a real wall cancels the stopping meter and a timed escape clears the vehicle',t=>{
 const g=world(t,0),s=g.story
 start(g,74.38,-1,-1.39)
 s.offense(g)
 const c=s.pursuit,cash=s.profile.cash
 for(let i=0;i<240;i++)tick(g)
 assert.ok(c.caught>.45)
 const wall=g.solids.add((g.p.x+c.x)/2,(g.p.z+c.z)/2,6,.14,2.9,
    Math.atan2(c.x-g.p.x,c.z-g.p.z))
 g.world.step()
 for(let i=0;i<420;i++)tick(g)
 assert.equal(c.caught,0)
 assert.ok(s.wanted)
 while(s.wanted&&g.t<23)tick(g)
 assert.equal(s.wanted,0)
 assert.equal(c.body,null)
 assert.equal(s.profile.cash,cash)
 g.solids.remove(wall)
})

test('a civilian slows for a stationary patrol outside the physics bubble and continues when released',t=>{
 const g=world(t,0),s=g.story
 start(g,74.38,-1,-1.39)
 tick(g)
 const driver=g.traffic.find(o=>o.lane.r[5]==='Milice Marković'&&o.lane.len-o.distance>20&&d(o,g.p)>23)
 assert.ok(driver&&driver.speed>7)
 s.offense(g)
 const c=s.pursuit,x=driver.x+driver.dx*13,z=driver.z+driver.dz*13
 Object.assign(c,{x,z,yaw:driver.yaw,speed:0})
 c.body.setTranslation({x,y:.715,z})
 c.body.setRotation({x:0,y:Math.sin(c.yaw/2),z:0,w:Math.cos(c.yaw/2)})
 g.world.step()
 for(let i=0;i<240;i++){g.tick(dt);assert.ok(d(driver,c)>5)}
 assert.ok(driver.speed<.2)
 s.reset()
 for(let i=0;i<160;i++)g.tick(dt)
 assert.ok(driver.speed>5&&driver.x<x)
})

test('the driver can get out, be followed on foot and re-enter while the same officer returns to the door',t=>{
 const g=world(t,1),s=g.story
 start(g,g.p.x,g.p.z,g.p.angle)
 s.offense(g)
 const c=s.pursuit,body=c.body
 for(let i=0;i<375;i++){
   if(i===145)g.useCar()
   tick(g)
 }
 assert.ok(!g.driving&&c.officer?.travel>3&&c.caught>1)
 assert.match(s.hint(g)[0],/Peške/)
 assert.match(s.hint(g)[2],/Zaustavljanje/)
 const before={x:c.x,z:c.z}
 g.useCar()
 for(let i=0;i<180;i++){
   tick(g)
   if(c.officer)assert.equal(d(before,c),0)
 }
 assert.ok(g.driving&&!c.officer&&c.body===body&&d(before,c)>1)
})

test('an approaching civilian leaves a clear path when the officer gets out by Matis',t=>{
 const g=world(t),s=g.story,shop=directory.find(o=>o.id==='matis-13618725395')
 start(g,shop.x,shop.z)
 s.offense(g,2)
 const c=s.pursuit
 let near=false
 for(let i=0;i<16*60&&s.wanted;i++){
   tick(g)
   const p=c.officer
   if(!p)continue
   assert.ok(g.canExitAt(p.x,p.z))
   if(g.traffic.some(o=>d(o,p)<6))near=true
 }
 assert.ok(near&&c.officer?.travel>5&&c.caught>=5&&!s.wanted)
})

test('on the promenade the patrol parks, the officer rounds obstacles and the scene fades after one fine',t=>{
 const g=world(t),s=g.story,shop=directory.find(o=>o.id==='bonbon')
 start(g,shop.x,shop.z)
 const scene=new Scene(),draw=campaignPatrol(scene,makeWalkers)
 const ordinary=createParkedCar(0xe8edf4,1)
 const loader=TextureLoader.prototype.load
 t.after(()=>{TextureLoader.prototype.load=loader})
 TextureLoader.prototype.load=()=>new Texture()
 s.offense(g,2)
 const c=s.pursuit,garage=g.cars.length
 const cash=s.profile.cash
 let foot=0,sawWalker=false
 for(let i=0;i<1200&&s.wanted;i++){
   tick(g)
   if(i%5===0||!s.wanted)draw(g,g.t)
   if(c.officer){
     const p=c.officer
     assert.ok(g.canExitAt(p.x,p.z)&&outside(p.x,p.z))
     assert.ok(p.travel-foot<.11)
     foot=p.travel
     if(c.body)roadPose(c)
     if(p.travel>5&&scene.children.some(o=>o.visible&&o.name.startsWith('Prolaznici')))sawWalker=true
   }
 }
 assert.ok(foot>43&&sawWalker&&!s.wanted)
 assert.equal(s.profile.cash,Math.max(0,cash-650))
 assert.ok(!c.body&&!c.backup.body&&g.cars.length===garage)
 const shells=scene.children.filter(o=>o.name.startsWith('Patrola'))
 assert.equal(shells.length,2)
 assert.ok(shells.every(o=>o.visible))
 const opacity=shells[0].children[0].material.opacity
 draw(g,g.t+.12)
 assert.ok(shells[0].children[0].material.opacity<opacity)
 for(let i=2;i<10;i++)draw(g,g.t+i*.12)
 assert.ok(shells.every(o=>!o.visible))
 assert.equal(ordinary.children[0].material.opacity,1)
 assert.equal(s.profile.cash,Math.max(0,cash-650))
})
