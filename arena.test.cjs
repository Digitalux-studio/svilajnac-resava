// Run with node arena.test.cjs. Compile the same modules as the game in memory.
const assert=require('node:assert/strict')
const test=require('node:test')
const esbuild=require('esbuild')
const bundle=esbuild.buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {blocks} from './src/collision.js'
    export {droneSpace} from './src/droneSpace.js'
    export * from './src/arenaRules.js'
    export {inviteCode} from './src/arenaInvite.js'
  `},
  loader:{'.bin':'binary'},bundle:true,write:false,platform:'node',target:'node20',format:'cjs'
}).outputFiles[0]
const mod={exports:{}}
// Navigation expands a bounded queue per step. Give it a reproducible CPU
// budget so unrelated machine load cannot change when bots discover a path.
let clockTicks=0
const navClock={now:()=>++clockTicks/8}
new Function('module','require','exports','performance',bundle.text)(mod,require,mod.exports,navClock)
const {blocks,droneSpace,createMatch,canEquip,kits}=mod.exports
const air=droneSpace({solids:{grid:blocks()}})

test('invites support manual codes, chat messages, PWA launches and old URLs',()=>{
  const {inviteCode}=mod.exports
  for(const input of ['abcd2345','ABCD-2345','abcd 2345',' #soba=ABCD2345 ',
    'https://svilajnac-resava.vercel.app/?soba=abcd2345',
    'Igraj https://svilajnac-resava.vercel.app/?soba=JJJJ5555#soba=ABCD2345.']){
    assert.equal(inviteCode(input),'ABCD2345')
  }
  for(const input of ['','ABCD1234','#soba=ABCD2345X','abc','?soba=%zz','https://']){
    assert.equal(inviteCode(input),'')
  }
})

test('ICE settings keep provider keys server-side and permit direct play on outage',async t=>{
  const headers={origin:'https://svilajnac-resava.vercel.app','x-resava-game':'disaster','sec-fetch-site':'same-origin'}
  const original={...process.env}
  const originalFetch=global.fetch
  t.after(()=>{global.fetch=originalFetch;for(const k of ['METERED_DOMAIN','METERED_TURN_API_KEY']){
    if(k in original)process.env[k]=original[k]
    else delete process.env[k]
  }})
  let calls=0,offline=false
  global.fetch=async()=>{
    calls++
    if(offline)throw Error('test offline')
    return {ok:true,json:async()=>[
      {urls:['turns:standard.relay.metered.ca:443?transport=tcp','turn:bad.invalid:443'],username:'fixture',credential:'short',apiKey:'omit'}
    ]}
  }
  async function invoke(h=headers){
    const result={status:200}
    const res={status(code){result.status=code;return res},end(){},setHeader(k,v){result[k]=v},json(v){result.body=v}}
    await require('./api/ice.js')({method:'POST',headers:h},res)
    return result
  }
  delete process.env.METERED_TURN_API_KEY
  assert.deepEqual((await invoke()).body,{iceServers:[]})
  process.env.METERED_DOMAIN='svilajnac.metered.live'
  process.env.METERED_TURN_API_KEY='fixture-api'
  assert.equal((await invoke({...headers,origin:'https://somewhere.invalid'})).status,403)
  assert.equal(calls,0)
  const [a,b]=await Promise.all([invoke(),invoke()])
  assert.deepEqual(a,b)
  assert.equal(calls,1)
  assert.equal(a['Cache-Control'],'private, no-store')
  assert.deepEqual(a.body.iceServers,[{urls:'turns:standard.relay.metered.ca:443?transport=tcp',username:'fixture',credential:'short'}])
  offline=true
  delete require.cache[require.resolve('./api/ice.js')]
  delete require.cache[require.resolve('./relay.cjs')]
  assert.deepEqual((await invoke()).body,{iceServers:[]})
})
const players=Array.from({length:30},(_,id)=>({id,team:id%2}))
const match=(options={})=>createMatch({long:false,air,cars:[],players,fill:false,...options})
const at=(u,p)=>Object.assign(u,{x:p.x,z:p.z})
const packet=(u,changes={})=>({life:u.life,x:u.x,z:u.z,a:u.yaw,y:u.y,c:u.car,active:true,...changes})
const send=(m,u,changes)=>m.input(u.id,packet(u,changes))
function advance(m,seconds,active=[]){
  for(let i=0;i<seconds*4;i++){
    for(const u of active)send(m,u)
    m.step(.25)
  }
}

for(const long of [false,true]){
  const n=long?12:6,duration=long?1800:900
  test(n+' zones, 30 participants, 20 drones and a full tied game on the city map',()=>{
    const m=match({long}),s=m.snapshot()
    assert.equal(s.left,duration)
    assert.equal(s.p.length,30)
    assert.equal(s.z.length,n)
    assert.equal(s.d.length,20)
    for(const team of [0,1]){
      assert.equal([...m.people.values()].filter(u=>u.team===team).length,15)
      assert.equal(m.drones.filter(d=>d.team===team).length,10)
      assert.equal(m.zones.filter(z=>z.owner===team).length,n/2)
    }
    for(const p of [...m.zones,...m.people.values(),...m.drones])assert(air.clear(p.x,p.z))
    const clients=[...m.people.values()]
    for(let i=0;i<duration;i++){
      advance(m,1,clients)
      for(const d of m.drones)assert(air.clear(d.x,d.z))
      if(i===duration-2)assert.equal(m.snapshot().t,'snap')
    }
    const end=m.snapshot()
    assert.equal(end.left,0)
    assert.equal(end.t,'over')
    assert.equal(end.reason,'time')
    assert.equal(end.winner,-1)
  })
  test('all '+n+' zones end the match immediately and freeze the result',()=>{
    const m=match({long}),team=+long,u=m.people.get(team)
    for(const other of m.people.values())other.active=false
    u.immune=Infinity
    for(const z of m.zones.filter(z=>z.owner!==team)){
      at(u,z)
      advance(m,8,[u])
      assert.equal(z.owner,team)
    }
    const s=m.snapshot()
    assert.equal(s.reason,'all')
    assert.equal(s.winner,team)
    assert.equal(s.left,duration-8*n/2)
    assert.equal(u.points,n/2*100)
    m.step(duration)
    send(m,u,{x:u.x+1})
    m.leave(u.id)
    assert.deepEqual(m.snapshot().p,s.p)
    assert.equal(m.snapshot().winner,team)
    assert.equal(m.snapshot().left,s.left)
  })
}

test('empty seats are filled per side and a disconnect is replaced by a teammate',()=>{
  const m=match({players:players.slice(0,2),fill:true})
  const check=expected=>{
    const users=[...m.people.values()]
    assert.equal(users.length,30)
    assert.equal(users.filter(u=>u.bot).length,expected)
    for(const team of [0,1])assert.equal(users.filter(u=>u.team===team).length,15)
  }
  check(28)
  const previous=m.snapshot().p
  advance(m,5)
  assert(m.snapshot().p.some((p,i)=>i>1&&(p[1]!==previous[i][1]||p[2]!==previous[i][2])))
  m.leave(1)
  check(29)
  assert.equal(m.people.has(1),false)
  assert.equal(m.snapshot().winner,null)
})

test('thin building edges cannot be crossed in a single long drone update',()=>{
  const wall={x:0,z:0,w:.16,d:35,h:4,a:0}
  // Translate the synthetic wall into an open part of the real map.
  let z=0
  while(z<2000&&!Array.from({length:61},(_,i)=>air.clear(i-30,z)).every(Boolean))z+=20
  assert(z<2000)
  const env=droneSpace({solids:{grid:new Map([[0,[{...wall,z}]]])}})
  const u={x:-30,z,y:25}
  assert(env.move(u,60,0))
  assert(u.x<0&&env.clear(u.x,u.z))
  assert(env.place(u,0,z)&&env.clear(u.x,u.z))
})

test('defenders pause and reverse capture, idle participants earn no bonus, majority wins at timeout',()=>{
  const m=match(),a=m.people.get(0),b=m.people.get(1),idle=m.people.get(2),z=m.zones[3]
  at(a,z)
  advance(m,3,[a])
  assert(z.progress>0&&z.progress<1)
  const before=z.progress
  at(b,z)
  advance(m,1,[a,b])
  assert.equal(z.progress,before)
  assert.equal(z.contested,true)
  assert.equal(canEquip(b,m.zones),false)
  send(m,a,{active:false})
  advance(m,4,[b])
  assert.equal(z.progress,0)
  assert.equal(z.contested,false)
  send(m,b,{active:false})
  at(idle,z)
  advance(m,8,[a])
  assert.equal(z.owner,a.team)
  assert.equal(a.points,100)
  assert.equal(idle.points,0)
  advance(m,m.snapshot().left)
  assert.equal(m.snapshot().reason,'time')
  assert.equal(m.snapshot().winner,a.team)
})

test('only the sender moves, impossible or stale updates and client results are ignored',()=>{
  const m=match(),u=m.people.get(0),v=m.people.get(1)
  const before=m.snapshot()
  m.input(999,packet(u))
  m.input(u.id,null)
  for(const patch of [{x:u.x+90},{x:NaN},{z:Infinity},{a:Infinity},{y:NaN},{c:5},{c:-2},{life:0}]){
    send(m,u,{x:u.x+1,...patch})
  }
  assert.deepEqual(m.snapshot().p,before.p)
  send(m,u,{id:v.id,x:u.x+1,hp:1,team:1,winner:1,points:9999,tags:100,kills:90,zones:[],shield:200,fire:[0,0,100]})
  const s=m.snapshot()
  assert.deepEqual(s.p[1],before.p[1])
  assert.equal(u.team,0)
  assert.equal(u.hp,100)
  assert.equal(u.shield,40)
  assert.equal(u.points,0)
  assert.equal(u.tags,0)
  assert.equal(u.kills,0)
  assert.deepEqual(s.kills,[0,0])
  assert.equal(s.winner,null)
  assert.equal(s.fx.length,0)
  assert.deepEqual(s.z,before.z)
  const start=u.x
  for(let i=0;i<20;i++)send(m,u,{x:u.x+1})
  assert(u.x-start<=2)
})

test('all six kits are available only in a friendly, operating, uncontested zone',()=>{
  const m=match(),u=m.people.get(0),home=m.zones[0]
  at(u,home)
  assert.equal(kits.length,6)
  for(let k=0;k<kits.length;k++){send(m,u,{k});assert.equal(u.kit,k)}
  send(m,u,{k:999})
  assert.equal(u.kit,5)
  for(const block of [{hp:0},{contested:true},{owner:1}]){
    Object.assign(home,{hp:100,contested:false,owner:0},block)
    send(m,u,{k:0})
    assert.equal(u.kit,5)
  }
  at(u,{x:1300,z:1300})
  send(m,u,{k:0})
  assert.equal(u.kit,5)
})

// Isolate the energy and collision rules on an empty test surface.
const openField={place(u,x,z){at(u,{x,z});return true},clear(){return true},move(){}}
const origin={x:1300,z:1300}
function fixture(cars=[]){
  const m=match({players:players.slice(0,2),cars,air:openField})
  advance(m,4)
  const a=at(m.people.get(0),origin),b=m.people.get(1)
  return {m,a,b}
}
function disable(m,u,target){
  for(let i=0;i<12&&target.hp;i++){
    if(i)m.step(.25)
    const dx=target.x-u.x,dy=(target.y??1.2)-u.y,dz=target.z-u.z
    const length=Math.hypot(dx,dy,dz)
    send(m,u,{fire:[dx/length,dy/length,dz/length]})
    const hp=target.hp
    send(m,u,{fire:[dx/length,dy/length,dz/length]})
    assert.equal(target.hp,hp)
  }
  assert.equal(target.hp,0)
}

test('shield, elimination, 20-second respawn, stale life and tied-zone tiebreaker',()=>{
  const {m,a,b}=fixture()
  at(b,{x:a.x+10,z:a.z})
  const old=packet(b)
  send(m,a,{fire:[1,0,0]})
  assert.equal(b.hp,100)
  assert(b.shield<40&&b.shield>0)
  m.step(.25)
  disable(m,a,b)
  assert.equal(a.kills,1)
  assert.equal(b.deaths,1)
  assert.deepEqual(m.snapshot().kills,[1,0])
  advance(m,19.75)
  assert.equal(b.hp,0)
  m.step(.25)
  assert.equal(b.life,old.life+1)
  assert.equal(b.hp,100)
  assert.equal(b.shield,40)
  const x=b.x
  m.input(b.id,{...packet(b),life:old.life,x:x+1})
  assert.equal(b.x,x)
  advance(m,m.snapshot().left)
  assert.equal(m.snapshot().winner,a.team)
})

test('drone shutdown and 20-second restart',()=>{
  const {m,a}=fixture(),d=m.drones[1],cycle=d.cycle
  at(d,{x:a.x+10,z:a.z})
  disable(m,a,d)
  advance(m,19.75)
  assert.equal(d.hp,0)
  m.step(.25)
  assert.equal(d.cycle,cycle+1)
  assert(d.hp>0)
})

test('blocked effects cause no damage and each event is delivered once in order',()=>{
  const blocked={...openField,clear(x){return Math.abs(x-origin.x-5)>.5}}
  const m=match({players:players.slice(0,2),air:blocked})
  const a=at(m.people.get(0),origin),b=at(m.people.get(1),{x:origin.x+10,z:origin.z})
  advance(m,4)
  send(m,a,{fire:[1,0,0]})
  send(m,a,{fire:[1,0,0]})
  const first=m.snapshot(),second=m.snapshot()
  assert.equal(b.hp,100)
  assert.equal(b.shield,40)
  assert.equal(a.points,0)
  assert.equal(first.fx.length,1)
  assert.equal(second.fx.length,0)
  assert.equal(second.seq,first.seq+1)
})

test('a disabled zone cannot equip, then repairs without changing owner',()=>{
  const {m,a,b}=fixture(),z=m.zones[3],hp=z.hp
  at(z,{x:a.x+10,z:a.z})
  disable(m,a,z)
  send(m,a,{active:false})
  at(b,z)
  assert.equal(canEquip(b,m.zones),false)
  advance(m,17.75)
  assert.equal(z.hp,0)
  m.step(.25)
  assert.equal(z.hp,hp)
  assert.equal(canEquip(b,m.zones),true)
  assert.equal(z.owner,b.team)
})

test('capturing a disabled zone takes five seconds and restores it to service',()=>{
  const {m,a}=fixture(),z=m.zones[3],hp=z.hp
  at(z,{x:a.x+10,z:a.z})
  disable(m,a,z)
  // Earlier ticks contributed some progress. Let it fully decay first.
  send(m,a,{active:false})
  advance(m,3)
  assert.equal(z.progress,0)
  advance(m,4.75,[a])
  assert.notEqual(z.owner,a.team)
  advance(m,.25,[a])
  assert.equal(z.owner,a.team)
  assert.equal(z.hp,hp)
  assert(canEquip(a,m.zones))
})

test('vehicle damage persists across driver changes and is present in snapshots',()=>{
  const {m,a,b}=fixture([{...origin,angle:0}]),car=m.fleet[0]
  send(m,a,{c:0})
  send(m,a,{impact:.25})
  advance(m,.5)
  send(m,a,{c:-1})
  assert.equal(car.driver,-1)
  at(b,car)
  send(m,b,{c:0})
  assert.equal(car.driver,b.id)
  assert.equal(car.damage,.25)
  const [vehicle]=m.snapshot().c
  assert.equal(vehicle[3],b.id)
  assert.equal(vehicle[4],.25)
  assert.equal(vehicle.length,9)
  assert(vehicle.slice(5).some(Boolean))
})

test('vehicle ownership, impact cooldown, disabled vehicle, reset on a new match',()=>{
  const cars=[{...origin,angle:0}]
  const {m,a,b}=fixture(cars),car=m.fleet[0]
  send(m,b,{c:0})
  assert.equal(car.driver,-1)
  send(m,a,{c:0})
  assert.equal(car.driver,a.id)
  at(b,car)
  send(m,b,{c:0})
  assert.equal(b.car,-1)
  send(m,a,{impact:.6})
  assert(car.damage>0&&car.dents.some(Boolean))
  const damage=car.damage
  send(m,a,{impact:.6})
  assert.equal(car.damage,damage)
  advance(m,.5)
  send(m,a,{impact:.6})
  assert.equal(car.damage,1)
  assert.equal(car.driver,-1)
  assert.equal(a.car,-1)
  assert.equal(a.hp,0)
  send(m,b,{c:0})
  assert.equal(car.driver,-1)
  const fresh=fixture(cars)
  assert.equal(fresh.m.fleet[0].damage,0)
  assert.equal(fresh.m.fleet[0].dents,null)
})

test('switching seats does not create unlimited travel, leaving releases the car',()=>{
  const {m,a}=fixture([{...origin,angle:0}])
  const start=a.x
  send(m,a,{c:0,x:start+5})
  assert.equal(a.car,-1)
  assert.equal(m.fleet[0].x,start)
  for(let i=0;i<20;i++){
    send(m,a,{c:0,x:a.x+1})
    send(m,a,{c:-1,x:a.x+1})
  }
  assert(a.x-start<10)
  advance(m,2)
  send(m,a,{c:0,x:m.fleet[0].x,z:m.fleet[0].z})
  assert.equal(m.fleet[0].driver,a.id)
  m.leave(a.id)
  assert.equal(m.fleet[0].driver,-1)
  assert.equal(m.snapshot().winner,1)
  assert.equal(m.snapshot().reason,'leave')
})

test('bot pulses deplete a human shield and health, then respect the 20 s return timer',()=>{
  const m=match({fill:true,players:players.slice(0,1)}),human=m.people.get(0)
  // Take drones out of the fixture so a hit cannot come from another source.
  for(const d of m.drones){d.hp=0;d.respawn=Infinity}
  at(human,m.zones[5])
  for(let i=0;i<240&&human.hp;i++){send(m,human);m.step(.05)}
  assert.equal(human.hp,0)
  assert.equal(human.shield,0)
  assert.equal(human.deaths,1)
  assert([...m.people.values()].some(u=>u.bot&&u.team===1&&u.kills>0))
  const life=human.life
  advance(m,19)
  assert.equal(human.hp,0)
  assert.equal(human.life,life)
  advance(m,2)
  assert.equal(human.life,life+1)
  assert.equal(human.hp,100)
})

test('bot teams independently traverse the city and contest objectives',()=>{
  const m=match({fill:true,players:players.slice(0,1)})
  const crossed=new Set(),original=m.zones.map(z=>z.owner)
  let changed=false
  for(let i=0;i<1200;i++){
    m.step(.1)
    if(i%10)continue
    changed||=m.zones.some((z,j)=>z.owner!==original[j])
    for(const u of m.people.values())if(u.bot){
      assert(air.clear(u.x,u.z))
      if(m.zones.some((z,j)=>original[j]!==u.team&&Math.hypot(z.x-u.x,z.z-u.z)<=z.radius))crossed.add(u.team)
    }
  }
  assert.equal(crossed.size,2)
  assert(changed)
  assert(m.snapshot().kills.every(k=>k>0))
})
