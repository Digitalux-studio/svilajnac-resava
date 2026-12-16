// Run against the same in-memory rules and map collision as the room server.
const test=require('node:test')
const assert=require('node:assert/strict')
const esbuild=require('esbuild')
const pkg={exports:{}}
const source=esbuild.buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export * from './src/arenaRules.js'
    export {aimRay} from './src/combatPulse.js'
    export {droneSpace} from './src/droneSpace.js'
    export {createStructures} from './src/destruction26.js'
    export {stepDisaster} from './src/disaster12.js'
    export {orion27} from './src/orion27.js'
  `},bundle:true,write:false,platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary'}
}).outputFiles[0].text
new Function('module','require','exports',source)(pkg,require,pkg.exports)
const {aimRay,createMatch,droneSpace,kits,createStructures,stepDisaster}=pkg.exports
const plain={
  place(u,x,z){Object.assign(u,{x,z});return true},
  clear(){return true},
  move(u,x,z){u.x+=x;u.z+=z;return true}
}
const game=(n=2,air=plain,fill=false)=>createMatch({players:Array.from({length:n},(_,id)=>({id,team:id%2})),air,cars:[],fill})
const send=(m,u,values)=>m.input(u.id,{x:u.x,y:u.y,z:u.z,c:u.car,life:u.life,a:u.yaw,active:true,...values})
const aim={fire:[1,0,0]}
const held={...aim,hold:true}
function setup(m){
  const users=[...m.people.values()]
  for(const [i,u] of users.entries())Object.assign(u,{x:1300+i*11,z:1300,y:1.55,immune:0})
  return users
}

test('20 Hz host clock preserves cadence with jitter, duplicate packets and a lone human after departure',()=>{
  const run=(every,leave,dup)=>{
    const m=game(2,plain,true),[u]=setup(m)
    // Keep the other slots away from the observer. They are still simulated.
    Object.assign(u,{x:-950,z:-950,kit:2})
    const pulses=[]
    for(let i=0;i<116;i++){
      if(i===19&&leave)m.leave(1)
      if(i%every===0)for(let j=0;j<dup;j++)send(m,u,held)
      m.step(.05)
      pulses.push(u.pulses)
      if(i===29){
        const p=m.snapshot().p.find(row=>row[0]===0)
        assert.equal(p[17],0)
        assert(p[18]>0)
        assert.equal(p[19],12)
      }
    }
    assert.equal(m.people.size,30)
    assert.equal(m.people.has(1),!leave)
    assert(pulses.at(-1)>24)
    return pulses
  }
  const full=run(1,false,1)
  assert.deepEqual(run(2,true,1),full)
  assert.deepEqual(run(3,true,3),full)
})
test('pause, lost input, stale life and invalid directions cannot sustain energy use',()=>{
  for(const patch of [{active:false},{},{...held,fire:[20,1,0]},{...held,life:0},null]){
    const m=game(),[u]=setup(m)
    send(m,u,held)
    if(patch)send(m,u,patch)
    m.step(.6)
    m.step(.2)
    assert.equal(u.pulses,1)
    assert.equal(u.charge,11)
    send(m,u,{reload:true})
    assert.equal(m.snapshot().p[0][18],1250)
    m.step(1.26)
    assert.equal(u.charge,12)
  }
})
test('the starting arcade kit depletes a human avatar and starts the 20 second return countdown',()=>{
  const m=game(),[a,b]=setup(m)
  send(m,a,held)
  for(let i=0;i<12;i++){
    if(i<11)assert(b.hp>0)
    send(m,a,held)
    m.step(.05)
  }
  assert.equal(a.pulses,4)
  assert.equal(b.hp,0)
  assert.equal(a.kills,1)
  assert.equal(m.snapshot().p[1][8],20)
})
test('short arc has limited reach, sphere affects nearby opponents but excludes allies and occluded opponents',()=>{
  assert.equal(kits.length,7)
  const m=game(6,{...plain,clear:(x,z)=>z<1302}),[u,v,ally,other,,blocked]=setup(m)
  u.kit=4
  send(m,u,aim)
  assert.equal(v.shield,40)
  v.x=u.x+2
  m.step(.5)
  send(m,u,aim)
  assert(v.hp<100)
  assert.equal(u.charge,12)
  u.kit=5
  v.x=u.x+10
  Object.assign(other,{x:v.x,z:v.z+1.4})
  Object.assign(ally,{x:v.x,z:v.z-.7})
  Object.assign(blocked,{x:v.x,z:v.z+2.5})
  m.step(.5)
  send(m,u,aim)
  assert.equal(v.hp,0)
  assert(other.hp<100)
  assert.equal(blocked.shield,40)
  assert.equal(ally.shield,40)
  assert.equal(u.charge,8)
})
test('touch heading can reach an elevated drone, never assists through walls or onto teammates',()=>{
  const g={p:{x:0,z:0,y:1.55,angle:0,pitch:0},touchAim:true,ray:(o,d,r)=>r}
  const drone={x:.6,y:5.3,z:-10,drone:true,life:65,team:1}
  const s={kit:0,team:0,targets:[{x:0,y:1.55,z:-5,hp:100,team:0},drone]}
  const {d}=aimRay(g,s,true)
  assert.equal(s.assist,true)
  assert(d.y>.3&&d.x>0)
  assert(Math.abs(1-Math.hypot(d.x,d.y,d.z))<1e-6)
  g.ray=()=>2
  assert.equal(aimRay(g,s,true).d.y,0)
  assert.equal(s.assist,false)
  g.ray=(o,d,r)=>r
  g.touchAim=false
  assert.equal(aimRay(g,s,true).d.y,0)
  g.touchAim=true
  for(const patch of [{life:0},{team:0},{z:10},{x:21},{z:-70}]){
    s.targets=[{...drone,...patch}]
    assert.equal(aimRay(g,s,true).d.y,0)
  }
})
test('a drone safety margin is not a wall for players, the thin facade still stops pulses',()=>{
  const empty=droneSpace({solids:{grid:new Map()}})
  let z=0
  const city=createStructures()
  while(z<2000&&!Array.from({length:19},(_,i)=>empty.clear(i-9,z)&&
    [-3,0,3].every(dz=>!city.blocked(i-9,z+dz,1.3))).every(Boolean))z+=20
  assert(z<2000)
  const air=droneSpace({solids:{grid:new Map([[0,[{x:0,z,w:.12,d:14,h:6,a:0}]]])}})
  assert(!air.clear(-.65,z)&&air.clearPulse(-.65,z))
  assert(!air.clearPulse(0,z))
  const m=game(2,air),[a,b]=setup(m)
  Object.assign(a,{x:-.65,z:z-3});Object.assign(b,{x:-.65,z:z+3})
  send(m,a,{fire:[0,0,1]})
  assert(b.shield<40)
  b.shield=40
  Object.assign(b,{x:4,z:z-3})
  m.step(.21)
  send(m,a,aim)
  assert.equal(b.shield,40)
  const events=m.snapshot().fx
  assert.equal(events.at(-1)[8],-1)
  assert(Math.abs(events.at(-1)[4])<.3)
})

test('a drone above a targeted facade does not steal demolition inputs on touch',()=>{
  const g={p:{x:0,z:10,y:1.68,angle:0,pitch:0},touchAim:true,ray:(o,d,r)=>r}
  const s={structures:createStructures(),kit:5,team:0,targets:[{team:1,drone:true,x:0,y:4.1,z:4.6,life:4}]}
  for(const online of [true,false]){
    assert.equal(aimRay(g,s,online).d.y,0)
    assert.equal(s.assist,false)
  }
  const item=s.structures.items[s.structures.lookup.get('mary')]
  for(let i=0;i<2;i++)s.structures.damage({item},5)
  assert.ok(aimRay(g,s,true).d.y>0)
})

test('structures block room impacts until disabled, replicate to guests, and reset in a new session',()=>{
  const m=game(),[a,b]=setup(m),client=createStructures()
  // The city monument stands within reach of the live zone defenders.
  // Isolate the obstacle check from drone damage during these three seconds.
  for(const d of m.drones)d.next=Infinity
  const wall=m.structures.items[m.structures.lookup.get('mary')]
  Object.assign(a,{x:wall.x-wall.w/2-2,z:wall.z,kit:1})
  Object.assign(b,{x:wall.x+wall.w/2+2,z:wall.z})
  let attempts=0
  while(m.structures.hp[wall.id]&&attempts++<12){
    send(m,a,aim)
    assert.equal(b.shield,40)
    const snap=m.snapshot()
    assert.equal(snap.fx[0][8],-1)
    assert(snap.p.every(row=>row.length>=17&&row.length<=21))
    assert(snap.fx.every(row=>row.length>=7&&row.length<=11))
    assert(client.restore(snap.props))
    assert.equal(client.hp[wall.id],m.structures.hp[wall.id])
    m.step(.4)
  }
  assert.equal(m.structures.hp[wall.id],0)
  assert(!client.blocked(wall.x,wall.z))
  send(m,a,aim)
  assert(b.hp<100)
  assert.equal(game().structures.hp[wall.id],100)
})

test('solo scene impacts agree with the same destruction and wear data as a room',()=>{
  const structures=createStructures(),wall=structures.items[structures.lookup.get('mary')],events=[]
  const s={kit:5,actors:[],vehicles:[],units:[],next:3,bolts:[],structures,wave:1,limit:120}
  s.orion=pkg.exports.orion27(structures,()=>{},()=>{},()=>{})
  const p={x:wall.x-wall.w/2-2,y:1.55,z:wall.z,pitch:0,angle:-Math.PI/2}
  const g={p,foes:[],cars:[],world:{castRay:()=>null},disaster:s,t:0,hp:100,charge:12,cool:0,
    fired:0,play(){},emit:(e,data)=>events.push({e,data})}
  stepDisaster(g,1/60,true)
  assert.equal(structures.hp[wall.id],44)
  assert.equal(g.charge,8)
  const mark=events.find(v=>v.e==='impact23')
  assert(mark)
  assert.equal(mark.data.kit,5)
  assert.ok(Math.abs(mark.data.x+2/Math.cos(.2))<1e-6)
  assert.equal(mark.data.ox,p.x)
  assert.equal(mark.data.dx,1)
  assert.equal(g.fired,1)
})
