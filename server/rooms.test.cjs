'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter,once}=require('node:events')
const {performance}=require('node:perf_hooks')
const {WebSocket,WebSocketServer}=require('ws')
const {createRooms}=require('./rooms.cjs')
const version='test',host={t:'host',version,long:true,name:'Domaćin'}

function simulation(){
  const bundle=require('esbuild').buildSync({
    stdin:{resolveDir:__dirname,contents:`
      export {blocks} from '../src/collision.js'
      export {droneSpace} from '../src/droneSpace.js'
      export {createMatch} from '../src/arenaRules.js'
      export {fleet} from '../src/layout.js'
    `},
    loader:{'.bin':'binary'},bundle:true,write:false,platform:'node',target:'node22',format:'cjs'
  }).outputFiles[0]
  const mod={exports:{}}
  new Function('module','require','exports',bundle.text)(mod,require,mod.exports)
  const {blocks,droneSpace,createMatch,fleet}=mod.exports
  return {createMatch,cars:fleet,air:droneSpace({solids:{grid:blocks()}}),version}
}

test('two WebSocket players, actual city simulation, reconnect and owner departure',async t=>{
  const engine=createRooms(simulation())
  const server=new WebSocketServer({host:'127.0.0.1',port:0,maxPayload:4096})
  server.on('connection',engine.accept)
  t.after(async()=>{
    engine.close()
    for(const client of server.clients)client.terminate()
    await new Promise(done=>server.close(done))
  })
  await once(server,'listening')
  async function connect(hello){
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port)
    const queue=[]
    ws.on('message',data=>queue.push(JSON.parse(data.toString())))
    function send(m){ws.send(JSON.stringify(m))}
    async function read(type,condition=()=>true){
      const signal=AbortSignal.timeout(4000)
      for(;;){
        if(!queue.length)await once(ws,'message',{signal})
        const next=queue.shift()
        if(next.t==='error'&&type!=='error')assert.fail(next.message)
        if(next.t===type&&condition(next))return next
      }
    }
    await once(ws,'open')
    send(hello)
    return {ws,send,read}
  }
  const a=await connect(host),first=await a.read('room')
  const {code}=first
  assert.match(code,/^[A-HJ-NP-Z2-9]{8}$/)
  const b=await connect({t:'join',name:'Gost',version,code}),second=await b.read('room')
  assert.equal(second.id,1)
  assert.notEqual(second.token,first.token)
  assert.deepEqual((await a.read('room')).players,second.players)
  assert.deepEqual(second.players,[{id:0,name:'Domaćin',team:0},{id:1,name:'Gost',team:1}])
  b.send({t:'start'})
  b.send({t:'team',team:0})
  assert.equal((await a.read('room')).players[1].team,0)
  a.send({t:'start'})
  assert.equal((await a.read('start')).id,0)
  assert.equal((await b.read('start')).id,1)
  const state=await b.read('snap')
  assert.deepEqual(state,await a.read('snap'))
  assert.deepEqual([state.p.length,state.d.length,state.c.length,state.z.length],[30,20,6,12])
  const [,x,z,yaw,,,,life]=state.p[1]
  b.send({t:'move',id:0,life,x:x+.5,z,a:yaw,y:1.6,c:-1,active:true})
  const next=await a.read('snap',s=>s.p[1][1]===Math.round((x+.5)*100)/100)
  assert.equal(next.p[0][1],state.p[0][1])
  const resume={t:'resume',version,code,token:second.token}
  b.ws.terminate()
  const c=await connect(resume)
  assert.equal((await c.read('start')).id,1)
  assert((await c.read('snap')).seq>=next.seq)
  const d=await connect({...resume,token:first.token})
  assert.equal((await d.read('start')).id,0)
  await d.read('snap')
  await a.read('error')
  d.send({t:'leave'})
  const after=await c.read('snap',s=>s.p.every(u=>u[0]!==0))
  assert.equal(after.p.length,30)
  c.send({t:'leave'})
  await once(c.ws,'close')
  const fresh=await connect(host)
  assert.equal((await fresh.read('room')).players.length,1)
})

// Simulate time on the server without waiting for real grace/idle periods.
function harness(t){
  let now=0,tick
  t.mock.method(performance,'now',()=>now)
  t.mock.method(global,'setInterval',fn=>{tick=fn;return {unref(){}}})
  function advance(ms){now+=ms;tick()}
  const engine=createRooms({version})
  t.after(engine.close)
  function connect(message,autoPong=true){
    const socket=new EventEmitter()
    Object.assign(socket,{readyState:1,bufferedAmount:0,
      send(data){this.last=JSON.parse(data)},
      ping(){if(autoPong)this.emit('pong')},
      close(){this.readyState=3;this.emit('close')},
      terminate(){this.close()},
      input(m){this.emit('message',JSON.stringify(m),false)}})
    engine.accept(socket)
    if(message)socket.input(message)
    return socket
  }
  return {connect,advance}
}

test('room admission, team limits and closing a lobby',t=>{
  const {connect}=harness(t)
  for(const invalid of [{version:'old'},{long:0},{name:'!'}])assert.equal(connect({...host,...invalid}).last.t,'error')
  const owner=connect(host),{code}=owner.last
  const join={t:'join',name:'Gost',version,code}
  assert.equal(connect(host).last.t,'error')
  assert.equal(connect({...join,code:'wrong'}).last.t,'error')
  const guests=Array.from({length:29},()=>connect(join))
  assert.equal(connect(join).last.t,'error')
  guests[0].input({t:'team',team:0})
  assert.equal(owner.last.players.filter(p=>p.team===0).length,15)
  owner.input({t:'leave'})
  assert(guests.every(ws=>ws.last.t==='error'&&ws.readyState===3))
})

test('heartbeat, identity, expiry, malformed input, rate limit and idle cleanup',t=>{
  const {connect,advance}=harness(t)
  const owner=connect(host),{code}=owner.last
  const join={t:'join',name:'Gost',version,code}
  const missing=connect(),b=connect(join,false)
  const resume={t:'resume',version,code,token:b.last.token}
  owner.input({t:'ping'})
  assert.deepEqual(owner.last,{t:'pong'})
  owner.last=null
  owner.input({t:'ping'})
  assert.equal(owner.last,null)
  advance(1000)
  owner.input({t:'ping'})
  assert.equal(owner.last.t,'pong')
  assert.equal(connect({...resume,token:'wrong'}).last.t,'error')
  const bad=connect()
  bad.emit('message','{',false)
  assert.equal(bad.last.t,'error')
  const noisy=connect(join)
  for(let i=0;i<100;i++)noisy.input({t:'move'})
  assert.equal(noisy.last.t,'error')
  for(let i=0;i<4;i++)advance(8000)
  assert.equal(missing.last.t,'error')
  assert.equal(b.readyState,3)
  const returned=connect(resume)
  assert.equal(returned.last.id,1)
  returned.close()
  for(let i=0;i<4;i++)advance(8000)
  assert.equal(connect(resume).last.t,'error')
  assert.equal(owner.last.players.length,1)
  for(let i=0;i<150;i++)advance(8000)
  assert.equal(owner.last.t,'error')
  assert.equal(connect(host).last.id,0)
})
