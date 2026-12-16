// Actual match, arena client, driver and Rapier colliders. Only UI, timers
// and the interrupted channel are substituted. No wall-clock timing checks.
'use strict'
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const source=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:[
    "export {Game,initPhysics} from './src/simulation.js'",
    "export {blocks} from './src/collision.js'",
    "export {droneSpace} from './src/droneSpace.js'",
    "export {impactDamage12} from './src/damage12.js'",
    "export {arena} from './src/arena.js'",
    "export {createMatch} from './src/arenaRules.js'"
  ].join('\n')},
  bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
  loader:{'.bin':'binary'},external:['peerjs']
}).outputFiles[0]
const noop=()=>{}
function element(){
  return {querySelector:element,getAttribute:noop,setAttribute:noop,append:noop,
    classList:{remove:noop,toggle:noop},replaceChildren(...children){this.children=children}}
}
const doc={createElement:element,getElementById:element}
let clock=0,handlers,send,deliver,grid
const win={performance:globalThis.performance,resavaParty:{attach(f){handlers=f;return {leave:noop,send:(id,m)=>deliver(m)}}}}
new Function('module','require','window','document','performance','setInterval','clearInterval',source.text)(
  pkg,id=>id==='peerjs'?{}:require(id),win,doc,{now:()=>clock},fn=>{send=fn},noop)
const {Game,initPhysics,arena,createMatch,blocks,droneSpace}=pkg.exports
before(async()=>{await initPhysics();grid=blocks()})

function drive(t,dedicated){
  clock=0
  const g=new Game(grid,noop)
  t.after(()=>{g.disaster?.clear();g.world.free()})
  const players=Array.from({length:30},(_,id)=>({id,team:id%2}))
  const id=2,car=g.cars[0]
  const room=createMatch({long:false,players,cars:g.cars,air:droneSpace(g),fill:false})
  deliver=msg=>room.input(id,msg)
  arena({g,start:()=>g.reset('online'),solo:noop,notice:noop,paused:()=>false})
  handlers.begin({id,players,long:false,dedicated})
  function tick(ms=100,connected=true){
    clock+=ms
    room.step(ms/1000)
    if(connected)send()
    const snap=room.snapshot()
    if(connected)handlers.receive(0,snap)
  }
  tick()
  // Walk the assigned guest to the first car using the room's allowed steps.
  for(let i=0;i<7&&g.nearCar!==car;i++){
    const dx=car.x-g.p.x,dz=car.z-g.p.z,k=2.3/Math.hypot(dx,dz)
    g.p.x+=dx*k;g.p.z+=dz*k;g.syncPlayer();g.world.step()
    tick(240)
  }
  assert.ok(g.nearCar===car)
  g.useCar()
  tick()
  assert.equal(room.fleet[0].driver,id)
  assert.equal(g.disaster.fleet[0].driver,id)
  function predict(x,z,angle){
    Object.assign(car,{x,z,angle,speed:18})
    Object.assign(g.p,{x,z,angle})
    g.place(car);g.world.step()
  }
  return {g,room,car,tick,predict}
}

for(const [transport,distance] of [['P2P',30],['server',24.5]]){
  test(transport+' • povratak vozača posle razlike od '+distance+' m pomera i karoseriju i kolajder',t=>{
    const {g,room,car,tick,predict}=drive(t,transport==='server')
    const origin={x:car.x,z:car.z,angle:car.angle}
    // Predict locally while the driver is offline, then resume standard
    // inputs and snapshots. The displacement exceeds a full travel budget.
    for(let i=1;i<=18;i++){
      predict(origin.x+distance*i/18,origin.z,1.1)
      tick(100,false)
    }
    for(let i=0;i<8;i++)tick()
    assert.ok(g.driving===car)
    assert.equal(room.fleet[0].driver,2)
    const body=car.body.translation()
    for(const point of [car,g.p,body,room.fleet[0]]){
      assert.ok(Math.hypot(point.x-origin.x,point.z-origin.z)<.015,'Položaj vozača i vozila mora da se uskladi')
    }
    assert.ok(Math.abs(car.angle-origin.angle)<.01)
    assert.equal(car.speed,0)
    // A following movement and dent must reach the authority, not just the
    // local view. Compare to the packet's centimetre and two-decimal precision.
    predict(origin.x+.5,origin.z,origin.angle)
    car.collision27={impact:.25,panel:1}
    tick()
    assert.equal(room.fleet[0].x,origin.x+.5)
    assert.equal(car.damage,.25)
    assert.deepEqual(car.dents,[0,.49,0,0])
  })
}

test('Kratka predikcija i dobrovoljni izlazak pre potvrde sedišta ostaju lokalni',t=>{
  const {g,car,tick,predict,room}=drive(t,true)
  const origin={x:car.x,z:car.z,angle:car.angle}
  const forward=deliver
  deliver=noop
  predict(origin.x+3,origin.z,origin.angle)
  for(let i=0;i<8;i++)tick()
  assert.equal(car.x,origin.x+3)
  assert.equal(car.speed,18)
  assert.ok(g.driving===car)
  // A late confirmation of the old position may arrive just before the
  // exit. It must not shorten the grace interval for a new seat request.
  predict(origin.x+30,origin.z,origin.angle)
  for(let i=0;i<5;i++)tick()
  predict(origin.x,origin.z,origin.angle)
  car.speed=0
  g.useCar()
  assert.ok(!g.driving)
  for(let i=0;i<3;i++)tick()
  assert.ok(!g.driving)
  deliver=forward
  tick()
  assert.equal(room.fleet[0].driver,-1)
  assert.equal(g.disaster.fleet[0].driver,-1)
  assert.ok(!g.driving)
  assert.ok(g.human.isEnabled())
})

test('Sudar i izlazak u jednom mrežnom koraku daju jednu potvrdu štete pre ponovnog ulaska',t=>{
  const {g,car,tick,room}=drive(t,true)
  for(let i=0;i<6;i++)tick()
  const controller=g.controller
  // Model the contact between two network sends, retaining the real
  // collision-to-damage calculation and the ordinary voluntary exit.
  g.controller={numComputedCollisions:()=>1,computedCollision:()=>({
    collider:{handle:-1},witness1:{x:car.x+1,z:car.z}
  })}
  try{pkg.exports.impactDamage12(g,car,6,1,0)}
  finally{g.controller=controller}
  const {impact,panel}=car.collision27
  g.useCar()
  assert.ok(!g.driving)
  tick()
  assert.equal(room.fleet[0].driver,-1)
  assert.equal(room.fleet[0].damage,impact)
  assert.equal(car.damage,.19)
  assert.equal(car.dents[panel],.37)
  assert.equal(car.collision27,null)
  for(let i=0;i<10;i++)tick()
  g.useCar()
  assert.ok(g.driving===car)
  tick()
  assert.equal(room.fleet[0].driver,2)
  assert.equal(room.fleet[0].damage,impact)
})

test('Rani izlazak zadržava poslednji sudar samo za potvrđenog vozača',t=>{
  const {g,car,room,tick}=drive(t,false)
  const forward=deliver
  let release
  deliver=m=>{
    if(m.exitCar!=null){
      release=m
      forward({...m,exitCar:1})
      assert.equal(room.fleet[0].damage,0)
      assert.equal(room.fleet[1].damage,0)
    }
    forward(m)
  }
  car.collision27={impact:.28,panel:1}
  g.useCar()
  tick()
  assert.equal(release.exitCar,0)
  assert.equal(room.fleet[0].driver,2)
  assert.equal(room.fleet[0].damage,.28)
  for(let i=0;i<6;i++)tick()
  assert.equal(room.fleet[0].driver,-1)
  forward(release)
  assert.equal(room.fleet[0].damage,.28)
  assert.ok(!g.driving)
})
