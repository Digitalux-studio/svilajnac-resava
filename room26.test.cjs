'use strict'
const {createRequire}=require('node:module')
const test=require('node:test')
const {once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const assert=require('node:assert/strict')
const local=createRequire(require('node:path').resolve(__dirname,'./package.json'))
const {WebSocket}=local('ws'),{createInternet}=local('./server/internet.cjs')
const origin='http://127.0.0.1:4567',version='resava-online-1'

test('Both room clients see the same contested object, held updates, departure and a late resume', {timeout:24000}, async t=>{
  const {server,close}=createInternet({testOrigin:origin})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(close)
  async function connect(m){
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/match',{origin})
    const records=[]
    ws.on('message',data=>records.push(JSON.parse(data)))
    await once(ws,'open')
    const send=m=>ws.send(JSON.stringify(m))
    send({...m,version})
    return {ws,records,send,wait:async predicate=>{
      for(let i=0;i<300;i++){
        const match=records.find(predicate)
        if(match)return match
        await delay(20)
      }
      throw Error('No '+predicate.toString())
    }}
  }
  const owner=await connect({t:'host',name:'QA1',long:false})
  const {code}=await owner.wait(m=>m.t==='room')
  const guest=await connect({t:'join',name:'QA2',code})
  const {token}=await guest.wait(m=>m.t==='room')
  owner.send({t:'start'})
  const snap=await owner.wait(m=>m.t==='snap')
  assert.deepEqual(snap,await guest.wait(m=>m.t==='snap'))
  const p=snap.p.find(v=>v[0]===0)
  assert.equal(snap.props.length,36)
  assert.equal(p.length,20)
  const d=[10-p[1],0,-14-p[2]],len=Math.hypot(...d)
  const packet={t:'move',x:p[1],z:p[2],a:0,y:1.55,c:-1,k:0,active:true,life:p[7],fire:d.map(v=>v/len),hold:true}
  const tick=setInterval(()=>{if(owner.ws.readyState===WebSocket.OPEN)owner.send(packet)},50)
  t.after(()=>clearInterval(tick))
  const changed=await owner.wait(m=>m.t==='snap'&&m.props[0]<100)
  const second=await guest.wait(m=>m.t==='snap'&&m.seq===changed.seq)
  assert.deepEqual(changed,second)
  const destroyed=await owner.wait(m=>m.t==='snap'&&m.props[0]===0)
  assert.deepEqual(destroyed,await guest.wait(m=>m.t==='snap'&&m.seq===destroyed.seq))
  console.log('Both clients confirmed new state at sequences',changed.seq,destroyed.seq,'charge',destroyed.p[0][17],'pulses',destroyed.p[0][19])
  guest.ws.terminate()
  const back=await connect({t:'resume',code,token})
  const resumed=await back.wait(m=>m.t==='snap')
  assert.equal(resumed.props[0],0)
  assert.equal(resumed.p.length,30)
  back.send({t:'leave'})
  const solo=await owner.wait(m=>m.t==='snap'&&!m.p.some(row=>row[0]===1))
  assert.equal(solo.p.length,30)
  assert.equal(solo.p.filter(row=>row[0]>=30).length,29)
  assert.equal(solo.p.filter(row=>row[14]===0).length,15)
  const latest=await owner.wait(m=>m.t==='snap'&&m.p[0][19]>=18)
  clearInterval(tick)
  owner.send({...packet,fire:null,hold:false})
  assert.equal(latest.props[0],0)
  assert.equal(latest.p[0][17],12-(latest.p[0][19]%12))
  const intervals=[]
  let prev=0,at=0
  for(const m of owner.records.filter(x=>x.t==='snap')){
    const n=m.p[0][19]
    if(n>prev){
      assert.equal(n,prev+1)
      if(at)intervals.push(m.seq-at)
      at=m.seq;prev=n
    }
  }
  console.log('Last peer exit seq',solo.seq,'intervals in ~100ms ticks',intervals)
  assert.ok(intervals.every((v,i)=>i===11?v>=10:v>=1&&v<=4))
  owner.send({t:'leave'})
})
test('Two full physics worlds reflect the same object revision, retain old geometry until confirmation, and release all objects on leaving the match', async t=>{
  const mod={exports:{}}
  const code=local('esbuild').buildSync({stdin:{resolveDir:require('node:path').resolve(__dirname,'.'),contents:`
    export {blocks} from './src/collision.js'
    export {initPhysics,Game} from './src/simulation.js'
    export {createStructures} from './src/destruction26.js'
    export {createMatch} from './src/arenaRules.js'
    export {droneSpace} from './src/droneSpace.js'
  `},loader:{'.bin':'binary'},bundle:true,write:false,platform:'node',target:'node20',format:'cjs'}).outputFiles[0]
  new Function('module','require','exports',code.text)(mod,local,mod.exports)
  const {blocks,Game,initPhysics,createStructures,createMatch,droneSpace}=mod.exports
  await initPhysics()
  const grid=blocks(),a=new Game(grid,()=>{}),b=new Game(grid,()=>{})
  t.after(()=>{a.world.free();b.world.free()})
  const props=createStructures(),other=createStructures(),wall=props.items[0]
  const o={x:wall.x-wall.w/2-1,y:1.1,z:wall.z},d={x:1,y:0,z:0}
  for(const [game,geom] of [[a,props],[b,other]]){
    game.reset('online')
    game.syncStructures(geom);game.world.step()
    assert.equal(game.bodies26.size,36)
    assert.ok(Math.abs(game.ray(o,d,4)-1)<.02)
  }
  for(let i=0;i<4;i++)props.damage({item:wall},5)
  assert.equal(wall.hp,0)
  a.syncStructures(props);a.world.step()
  assert.equal(a.bodies26.size,35)
  assert.equal(a.ray(o,d,4),4)
  assert.equal(b.bodies26.size,36)
  assert.ok(Math.abs(b.ray(o,d,4)-1)<.02)
  assert.ok(other.restore(props.snapshot()))
  b.syncStructures(other);b.world.step()
  assert.equal(b.bodies26.size,35)
  assert.equal(b.ray(o,d,4),4)
  a.reset('home');b.reset('free')
  assert.equal(a.bodies26.size+b.bodies26.size,0)
  const match=createMatch({long:false,players:[{id:0,team:0}],air:droneSpace(a),cars:[],fill:false})
  const person=match.people.get(0),item=match.structures.items[0]
  person.x=item.x-item.w/2-1;person.z=item.z
  const x=person.x,move={a:0,x:x+2,y:1.6,z:person.z,active:true,life:person.life,c:-1}
  match.input(0,move)
  assert.equal(person.x,x, 'An intact landmark blocks old clients too')
  const crossing={...move,x:item.x+item.w/2+.4}
  person.x=item.x-item.w/2-.4;person.travel=6
  match.input(0,crossing)
  assert.equal(person.x,item.x-item.w/2-.4,'No movement through intact landmark with single packet')
  const layout=match.structures.layoutRevision
  for(let i=0;i<5;i++)match.structures.damage({item},5)
  assert.equal(match.structures.layoutRevision,layout+1,'One graph invalidation per destroyed object')
  match.input(0,crossing)
  assert.equal(person.x,crossing.x,'Movement permitted immediately after destruction')
})
