// Node-only transport tests. No live signaling service or network needed.
const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {readFileSync}=require('node:fs')
const delay=require('node:timers/promises').setTimeout
const code=require('esbuild').transformSync(readFileSync(require.resolve('./src/arenaNet.js'),'utf8'),{format:'cjs'}).code

async function until(predicate){
  for(let i=0;i<200;i++){
    if(predicate())return
    await delay(3)
  }
  assert.fail('No expected channel event')
}

// Only signaling, channels and deadlines are simulated. Handshake challenges
// and signatures go through the same Web Crypto implementation as in the game.
function fixture(){
  let time=0,latest
  const timers=new Set(),connections=[],win=new EventTarget(),doc=new EventTarget()
  function schedule(fn,ms){const timer={fn,at:time+ms};timers.add(timer);return timer}
  function advance(ms){
    const end=time+ms
    for(;;){
      const next=Array.from(timers).sort((a,b)=>a.at-b.at)[0]
      if(!next||next.at>end)break
      time=next.at;timers.delete(next);next.fn()
    }
    time=end
  }
  class Channel extends EventEmitter{
    constructor(id,options){
      super()
      Object.assign(this,options)
      this.sent=[];this.peer=id
      this.dataChannel={ordered:true,readyState:'connecting',bufferedAmount:0}
    }
    activate(){this.open=true;this.dataChannel.readyState='open';this.emit('open')}
    send(raw){
      assert(this.open)
      this.sent.push(raw)
      const other=this.other
      if(other)queueMicrotask(()=>{if(other.open)other.emit('data',raw)})
    }
    close(){
      if(this.closed)return
      this.open=false;this.closed=true;this.dataChannel.readyState='closed'
      this.emit('close')
      this.other?.close()
    }
  }
  class Peer extends EventEmitter{
    constructor(id){super();this.id=id;latest=this}
    connect(to,options){
      assert.equal(to,host.peer.id)
      const a=new Channel(to,options),b=new Channel(this.id,options)
      a.other=b;b.other=a
      connections.push({guest:a,host:b,open(){host.peer.emit('connection',b);b.activate();a.activate()}})
      return a
    }
    reconnect(){this.disconnected=false;this.emit('open')}
    destroy(){this.destroyed=true}
  }
  const mod={exports:{}}
  new Function('module','require','document','window','RTCPeerConnection','Date','setTimeout','clearTimeout',code)(
    mod,()=>({Peer}),doc,win,class {},{now:()=>time},schedule,t=>timers.delete(t))
  function endpoint(code){
    const events=[]
    const net=mod.exports.arenaNet({event:(type,id,data)=>events.push({type,id,data})})
    if(code)net.join(code)
    else net.host()
    const peer=latest
    peer.emit('open')
    return {peer,net,events,count:(type,id)=>events.filter(e=>e.type===type&&e.id===id).length}
  }
  const host=endpoint(),room=host.events[0].data,guest=endpoint(room),first=connections[0]
  function offer(recovery=2){
    const c=new Channel(guest.peer.id,{label:'disaster-v2',serialization:'raw',reliable:true,metadata:{recovery}})
    host.peer.emit('connection',c)
    return c
  }
  return {host,guest,first,connections,offer,advance,win}
}

test('guest resumes at original ID, even while host still sees the old link',async()=>{
  const {host,guest,first,connections,advance}=fixture()
  first.open()
  await delay(0)
  guest.net.send(0,{t:'hello'})
  await delay(0)
  first.guest.other=null
  first.guest.close()
  assert.equal(guest.net.send(0,{t:'move'}),false)
  advance(500)
  const second=connections[1]
  assert.deepEqual(second.guest.metadata,{recovery:2})
  second.open()
  await until(()=>guest.count('resumed',0))
  assert(first.host.closed)
  first.host.emit('data',JSON.stringify({t:'stale'}))
  first.guest.emit('iceStateChanged','failed')
  assert.equal(host.count('resumed',1),1)
  assert.equal(host.count('connect',1),1)
  assert.equal(guest.count('connect',0),1)
  assert.equal(host.count('data',1),1)
  assert.equal(host.count('leave',1),0)
  assert.equal(guest.count('leave',0),0)
  assert(guest.net.send(0,{t:'move'}))
  host.net.broadcast({t:'snap'})
  await until(()=>guest.count('data',0)===1&&host.count('data',1)===2)
  second.host.close()
  advance(1000)
  connections[2].open()
  await until(()=>guest.count('resumed',0)===2)
  advance(30000)
  assert.equal(host.count('leave',1),0)
  assert.equal(host.count('resumed',1),2)
})

test('same peer ID cannot recover a held seat without proof or receive game data',async()=>{
  const {host,guest,first,advance,offer}=fixture()
  first.open()
  await delay(0)
  first.host.close()
  guest.net.close()
  const stranger=offer()
  stranger.activate()
  stranger.emit('data','!return:1:'+'A'.repeat(24))
  await until(()=>stranger.sent.length>0)
  assert(stranger.sent[0].startsWith('!host:'))
  assert.equal(host.net.send(1,{t:'room'}),false)
  host.net.broadcast({t:'snap'})
  assert.equal(stranger.sent.length,1)
  stranger.emit('data','!guest:'+'0'.repeat(64))
  assert(stranger.closed)
  assert.equal(host.count('resumed',1),0)
  const other=offer(1)
  other.activate()
  assert.equal(host.count('connect',2),1)
  advance(23999)
  assert.equal(host.count('leave',1),0)
  advance(1)
  assert.equal(host.count('leave',1),1)
  offer(1).activate()
  assert.equal(host.count('connect',1),2)
})

test('a captured answer does not work on a later connection, even in a full room',async()=>{
  const {host,guest,first,advance,connections,offer}=fixture()
  first.open()
  await delay(0)
  for(let n=2;n<30;n++)offer(1).activate()
  first.guest.close()
  const extra=offer(1)
  extra.activate()
  assert.deepEqual(extra.sent,['!full'])
  advance(500)
  const second=connections[1]
  second.open()
  await until(()=>guest.count('resumed',0))
  const replay=offer()
  replay.activate()
  replay.emit('data',second.guest.sent[0])
  await until(()=>replay.sent.length===1)
  replay.emit('data',second.guest.sent[1])
  assert(replay.closed)
  assert(!second.guest.closed)
  assert.equal(host.count('resumed',1),1)
  assert(host.net.send(1,{t:'room'}))
  host.peer.emit('error',{type:'unavailable-id'})
  assert.equal(host.count('error',0),0)
  second.host.close()
  advance(24000)
  assert.equal(host.count('leave',1),1)
  assert.equal(guest.count('leave',0),1)
})

test('intentional guest leave, host kick and host shutdown notify immediately',async()=>{
  for(const action of ['leave','kick','shutdown']){
    const {host,guest,first,advance,connections}=fixture()
    first.open()
    await delay(0)
    if(action==='leave')guest.net.close()
    if(action==='kick')host.net.drop(1)
    if(action==='shutdown')host.net.close()
    await delay(0)
    if(action!=='shutdown')assert.equal(host.count('leave',1),1)
    if(action!=='leave')assert.equal(guest.count('leave',0),1)
    advance(30000)
    assert.equal(connections.length,1)
    assert.equal(guest.count('resumed',0),0)
  }
})

test('temporary ICE interruption keeps link, then recovery waits for signaling',async()=>{
  const {host,guest,first,advance,connections,win}=fixture()
  first.open()
  await delay(0)
  first.guest.emit('iceStateChanged','disconnected')
  advance(2000)
  first.guest.emit('iceStateChanged','connected')
  advance(2000)
  assert.equal(connections.length,1)
  guest.peer.disconnected=true
  first.guest.emit('iceStateChanged','disconnected')
  advance(4000)
  assert.equal(connections.length,1)
  win.dispatchEvent(new Event('online'))
  connections[1].open()
  await until(()=>guest.count('resumed',0)===1)
  assert.equal(host.count('resumed',1),1)
})

test('anonymous offers expire, closed sessions ignore callbacks, legacy links do not reserve',async()=>{
  const {host,guest,first,advance,offer,connections}=fixture()
  const legacy=offer(null)
  legacy.activate()
  assert.deepEqual(legacy.sent,[])
  legacy.close()
  assert.equal(host.count('leave',1),1)
  const pending=Array.from({length:31},()=>offer())
  assert(pending[30].closed)
  advance(7000)
  assert(pending.every(c=>c.closed))
  first.open()
  await delay(0)
  first.guest.close()
  advance(500)
  connections[1].open()
  host.net.close()
  guest.net.close()
  await delay(20)
  advance(60000)
  assert.equal(connections.length,2)
  assert.equal(host.count('resumed',1),0)
  assert.equal(host.count('leave',1),1)
})
