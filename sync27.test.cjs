// Two real clients in a local V27 room. No browser, external listener,
// server-state injection or simulated snapshots.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {once,EventEmitter}=require('node:events')
const {WebSocket}=require('ws')
const {createInternet}=require('./server/internet.cjs')
const mod={exports:{}}
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {createStructures} from './src/destruction26.js'
    export {ORION} from './src/orion27.js'
  `},
  bundle:true,write:false,platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary'}
})
new Function('module','require',bundle.outputFiles[0].text)(mod,require)
const {createStructures,ORION}=mod.exports
const origin='http://127.0.0.1:4567',version='resava-online-3'

test('A dense update after an earlier baseline applies all contacts on first receipt',()=>{
  const host=createStructures(),guest=createStructures()
  const change=i=>{
    const item=host.items[i]
    host.damage({item,point:{x:item.x,y:.78,z:item.z}},0)
  }
  for(let i=0;i<25;i++)change(i)
  assert.ok(guest.restore(host.packet(1)))
  const end=26+Math.floor(host.items.length/3)
  for(let i=25;i<end;i++)change(i)
  const dense=host.packet(2)
  assert.equal(dense[2][0],'!')
  assert.equal(dense[1],0)
  assert.ok(guest.restore(dense))
  assert.equal(guest.revision,host.revision)
  assert.deepEqual(guest.hp,host.hp)
  for(let i=0;i<end;i++)assert.deepEqual(guest.point(guest.items[i]),host.point(host.items[i]))
  assert.ok(guest.restore(host.packet(3)))
  assert.equal(guest.missing,false)
})

test('Orion • two WebSocket clients and a reconnect agree on HP and exact parcel contact', {timeout:18000}, async t=>{
  const {server,close}=createInternet({testOrigin:origin})
  const sockets=[]
  t.after(()=>{
    for(const ws of sockets)if(ws.readyState!==WebSocket.CLOSED)ws.terminate()
    close()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='ws://127.0.0.1:'+server.address().port+'/match'
  const deadline=AbortSignal.timeout(14000)
  async function connect(hello){
    // Start from a clean city even on reconnect: the returning client must
    // be able to rebuild everything from the room's first baseline.
    const city=createStructures(),id=city.lookup.get('mary'),object=city.items[id]
    const ws=new WebSocket(url,{origin}),events=new EventEmitter(),records=[]
    sockets.push(ws)
    let fault
    const fail=error=>{fault=error;events.emit('change')}
    ws.on('error',fail)
    ws.on('close',()=>fail(Error('room socket closed')))
    ws.on('message',raw=>{
      try{
        const msg=JSON.parse(raw)
        if(msg.t==='error')throw Error(msg.message)
        if(msg.t==='snap'){
          assert(city.restore(msg.props),'client must be able to consume every property frame')
          records.push({...msg,hp:city.hp[id],point:city.point(object),owner:msg.p.find(p=>p[0]===0)})
        }else records.push(msg)
        events.emit('change')
      }catch(error){fail(error)}
    })
    await once(ws,'open',{signal:deadline})
    const send=packet=>ws.send(JSON.stringify(packet))
    send({...hello,version})
    async function wait(predicate){
      for(;;){
        if(fault)throw fault
        const record=records.find(predicate)
        if(record)return record
        await once(events,'change',{signal:deadline})
      }
    }
    const snapshot=seq=>wait(r=>r.t==='snap'&&r.seq===seq)
    return {ws,send,wait,snapshot,object,city}
  }
  const host=await connect({t:'host',name:'Sever',long:false})
  const {code}=await host.wait(r=>r.t==='room')
  const guest=await connect({t:'join',code,name:'Jug'})
  const {token,id}=await guest.wait(r=>r.t==='room')
  host.send({t:'start'})
  const initial=await host.wait(r=>r.t==='snap')
  assert.equal(initial.hp,100)
  const same=(a,b)=>{
    assert.equal(a.seq,b.seq)
    assert.equal(a.hp,b.hp)
    assert.deepEqual(a.point,b.point)
    assert.deepEqual(a.props,b.props)
  }
  same(initial,await guest.snapshot(initial.seq))

  // Use ordinary game input from the host's assigned spawn. No access to
  // match internals: only observable snapshots control the next input.
  function pulse(frame,y){
    const p=frame.owner,x=p[1],z=p[2]
    const dx=host.object.x-x,dz=host.object.z-z,length=Math.hypot(dx,dz)
    host.send({t:'move',x,z,a:p[3],y,c:-1,k:ORION,life:p[7],active:true,fire:[dx/length,0,dz/length]})
  }
  function checkContact(frame,count){
    assert.equal(frame.owner[9],ORION)
    assert.equal(frame.owner[19],count)
    assert.equal(frame.props.length,4)
    assert.ok(frame.props[3].length>=4)
    const effect=frame.fx.find(f=>f[7]===ORION&&f[9]===0)
    assert.ok(effect,'the room emitted the contact effect for this player')
    const {l,r,t,b,h}=host.object.extent||host.object
    // Effects round to centimetres. Structure contacts are quantized in
    // the local parcel. A matching default centre on both clients must fail.
    for(const [axis,n,error] of [['x',4,(r-l)/1022],['y',5,h/126],['z',6,(b-t)/1022]])
      assert.ok(Math.abs(frame.point[axis]-effect[n])<=error+.006,axis+' does not match the impact')
    assert.notDeepEqual(frame.point,initial.point)
  }
  pulse(initial,1.55)
  const first=await host.wait(r=>r.t==='snap'&&r.hp<100)
  checkContact(first,1)
  assert.equal(first.hp,13)
  same(first,await guest.snapshot(first.seq))

  const detached=once(guest.ws,'close',{signal:deadline})
  guest.ws.terminate()
  await detached
  // Advance by observed game time, independent of timer jitter or missed
  // snapshots. The second contact happens while the guest is disconnected.
  const later=await host.wait(r=>r.t==='snap'&&r.elapsed>=first.elapsed+1550)
  pulse(later,2.2)
  const second=await host.wait(r=>r.t==='snap'&&r.hp===0)
  checkContact(second,2)
  assert.notEqual(second.point.y,first.point.y)
  assert.equal(guest.city.hp[guest.object.id],13)
  assert.deepEqual(guest.city.point(guest.object),first.point)

  const back=await connect({t:'resume',code,token})
  assert.equal((await back.wait(r=>r.t==='start')).id,id)
  const restored=await back.wait(r=>r.t==='snap')
  assert.ok(restored.seq>=second.seq)
  assert.equal(restored.props[1],0,'resume must carry a full baseline')
  assert.equal(restored.hp,0)
  assert.deepEqual(restored.point,second.point)
  const continued=await back.wait(r=>r.t==='snap'&&r.seq>restored.seq)
  same(await host.snapshot(continued.seq),continued)
  assert.deepEqual(host.city.point(host.object),back.city.point(back.object))
  // Compare this parcel on the live objects too. Unrelated objects can
  // change between the two socket callbacks as a later snapshot arrives.
  assert.equal(host.city.hp[host.object.id],back.city.hp[back.object.id])
  t.diagnostic('HP 100 → 13 → 0, contact '+JSON.stringify(restored.point)+', resume sequence '+restored.seq)
})
