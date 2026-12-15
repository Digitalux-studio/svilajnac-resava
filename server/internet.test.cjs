'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {performance}=require('node:perf_hooks')
const {WebSocket}=require('ws')
const {createInternet}=require('./internet.cjs')

const version='resava-online-1'
const origin='https://svilajnac-resava.vercel.app',local='http://127.0.0.1:4173'
const host={t:'host',version,name:'Domaćin',long:false}
const join=code=>({t:'join',version,code,name:'Gost'})

async function run(t,testOrigin){
  const {server,close}=createInternet({testOrigin})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(close)
  const address='127.0.0.1:'+server.address().port
  const socket=(site=origin,path='/match')=>new WebSocket('ws://'+address+path,{origin:site})
  async function connect(first,site){
    const ws=socket(site),queue=[]
    ws.on('message',data=>queue.push(JSON.parse(data.toString())))
    await once(ws,'open')
    function send(m){ws.send(JSON.stringify(m))}
    send(first)
    async function read(type){
      if(!queue.length)await once(ws,'message',{signal:AbortSignal.timeout(5000)})
      const msg=queue.shift()
      assert.equal(msg.t,type,msg.message)
      return msg
    }
    return {ws,send,read}
  }
  async function rejected(message){
    const client=await connect(message)
    const err=await client.read('error')
    assert.equal(typeof err.message,'string')
    assert(!('token' in err))
    return err.message
  }
  return {base:'http://'+address,socket,connect,rejected}
}

test('public endpoint only accepts the game origin, route and initial handshake',async t=>{
  const {base,socket,rejected}=await run(t)
  const health=await fetch(base+'/healthz',{headers:{origin}})
  assert.equal(health.status,200)
  assert.equal(health.headers.get('Access-Control-Allow-Origin'),origin)
  assert.deepEqual(await health.json(),{status:'ok'})
  const home=await fetch(base,{redirect:'manual'})
  assert.equal(home.status,302)
  assert.equal(home.headers.get('Location'),origin+'/#soba=')
  assert.equal((await fetch(base+'/match')).status,404)
  assert.equal((await fetch(base+'/healthz',{method:'POST'})).status,405)
  for(const ws of [socket(local),socket(origin+'.invalid'),socket(origin,'/'),socket(origin,'/match?code=abc')]){
    await assert.rejects(once(ws,'open',{signal:AbortSignal.timeout(3000)}))
  }
  assert.match(await rejected({...host,version:'resava-online-2'}),/Verzije/)
  await rejected({t:'move',version})
  await rejected(null)
  for(const code of ['ABCDEFGH','11111111','1OAAAAAA','1ABC','1AAAAAAA2',null,{}]){
    assert.match(await rejected(join(code)),/brojem 1/)
  }
})

test('independent public rooms scope their identities, state and reconnect tokens',async t=>{
  const {connect,rejected}=await run(t,local)
  const a=await connect(host,local),b=await connect({...host,long:true,name:'Igrač B'})
  const one=await a.read('room'),two=await b.read('room')
  assert.notEqual(one.code,two.code)
  for(const room of [one,two])assert.match(room.code,/^1[A-HJ-NP-Z2-9]{7}$/)
  const c=await connect(join(one.code)),d=await connect(join(two.code))
  const guestA=await c.read('room'),guestB=await d.read('room')
  assert.equal(guestA.id,1)
  assert.equal(guestB.id,1)
  assert.deepEqual(guestA.players,(await a.read('room')).players)
  assert.deepEqual(guestB.players,(await b.read('room')).players)
  assert.equal(guestA.players[0].name,'Domaćin')
  assert.equal(guestB.players[0].name,'Igrač B')
  await rejected({t:'resume',version,code:two.code,token:guestA.token})
  c.send(join(two.code)) // already authenticated to the first room
  a.send({t:'start'})
  b.send({t:'start'})
  for(const [client,zones] of [[a,6],[b,12],[c,6],[d,12]]){
    await client.read('start')
    const snap=await client.read('snap')
    assert.equal(snap.z.length,zones)
    assert.equal(snap.p.length,30)
  }
  c.ws.terminate()
  const back=await connect({t:'resume',version,code:one.code,token:guestA.token})
  assert.equal((await back.read('start')).id,1)
  assert.equal((await back.read('snap')).z.length,6)
  a.send({t:'leave'})
  back.send({t:'leave'})
  await once(back.ws,'close')
  assert.match(await rejected(join(one.code)),/nije dostupna/)
  assert.equal((await d.read('snap')).z.length,12)
})

test('four rooms, cleanup on disconnect and a bounded host creation budget',async t=>{
  const {connect,rejected}=await run(t)
  await rejected({...host,name:'!'})
  const owners=[]
  for(let i=0;i<4;i++){
    const client=await connect(host)
    owners.push({...client,...await client.read('room')})
  }
  assert.match(await rejected(host),/zauzet/)
  const first=owners[0]
  first.ws.close()
  await once(first.ws,'close')
  // Unintentional disconnect preserves a slot for 25 s. Only the test clock
  // advances, without making the test suite sleep for the whole grace period.
  assert.match(await rejected(host),/zauzet/)
  const future=performance.now()+26000
  t.mock.method(performance,'now',()=>future)
  await new Promise(done=>setTimeout(done,1200))
  assert.match(await rejected(join(first.code)),/nije dostupna/)
  for(let i=0;i<8;i++){
    const client=await connect(host)
    await client.read('room')
    client.send({t:'leave'})
    await once(client.ws,'close')
  }
  assert.match(await rejected(host),/zauzet/)
})
