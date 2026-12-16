'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {WebSocket,WebSocketServer}=require('ws')
const {createRooms}=require('./server/rooms.cjs')
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {createStructures} from './src/destruction26.js'
  export {createMatch} from './src/arenaRules.js'
  export {arena} from './src/arena.js'
  export {glassView28} from './src/glassView28.js'
  export {Scene} from 'three'
  export {paneOffset28,paneTotal28} from './src/paneOffsets28.js'
  export {panes28} from './src/glazing28.js'
  export {town27} from './src/cityIndex27.js'
  export {fleet} from './src/layout.js'
`},platform:'node',target:'node20',format:'cjs',bundle:true,write:false,external:['peerjs'],
  loader:{'.bin':'binary'}}).outputFiles[0].text
const noop=()=>{}
function element(){
  return {querySelector:element,getAttribute:noop,setAttribute:noop,append:noop,
    classList:{remove:noop,toggle:noop},replaceChildren(...children){this.children=children}}
}
const doc={createElement:element,getElementById:element},win={performance}
new Function('module','exports','require','window','document','setInterval',code)(
  pkg,pkg.exports,k=>k==='peerjs'?{}:require(k),win,doc,noop)
const {createStructures,createMatch,paneOffset28,paneTotal28,panes28,town27,fleet}=pkg.exports
const {items}=town27()
const count=id=>paneOffset28(id+1)-paneOffset28(id)
const houses=items.filter(a=>count(a.id)>0)
const a=houses.find(a=>count(a.id)>=2)
const air={place(u,x,z){u.x=x;u.z=z;return true},clear:()=>true,move(){}}
const copy=p=>JSON.parse(JSON.stringify(p))
const events=(glass,from=-1)=>{
  const log=[]
  const end=glass.after(from,(id,slot,quiet)=>log.push([id,slot,quiet]))
  assert.equal(end,glass.stamp)
  return log
}

test('Pane addresses match the facade records, including wings and buildings with no panes',t=>{
  assert.equal(paneOffset28(0),0)
  assert.equal(paneOffset28(items.length),paneTotal28)
  let total=0,largest=0
  for(const item of items){
    const panes=panes28(item)
    assert.equal(count(item.id),panes.length,'building '+item.key)
    for(let j=0;j<panes.length;j++)assert.equal(panes[j].slot,j)
    total+=panes.length
    largest=Math.max(largest,panes.length)
  }
  assert.equal(total,paneTotal28)
  t.diagnostic(JSON.stringify({houses:houses.length,total,largest}))
})

test('Only one pane breaks, even on repeated contact. Separate readers preserve quiet replay',()=>{
  const city=createStructures(),{glass}=city
  const baseline=city.snapshot(),point=city.point(a)
  assert.deepEqual(baseline,[0,0,''])
  assert.equal(glass.slots(a.id),undefined)
  for(const slot of [-1,1.5,NaN,Infinity,'1',count(a.id)]){
    assert.equal(glass.break(a.id,slot),false)
    assert.equal(city.damage({item:a,pane28:slot},0),false)
  }
  for(const id of [-1,'0',.5,items.length])assert.equal(glass.break(id,0),false)
  assert.equal(city.snapshot(),baseline)
  assert.equal(city.damage({item:a,pane28:0},0),false)
  assert.notEqual(city.snapshot(),baseline)
  assert.equal(glass.break(a.id,0),false)
  assert.equal(city.damage({item:a,pane28:0},0),false)
  assert.equal(city.revision,1)
  assert.equal(glass.has(a.id,0),true)
  assert.equal(glass.has(a.id,1),false)
  assert.deepEqual([...glass.slots(a.id)],[0])
  const stamp=glass.stamp
  assert.equal(glass.break(a.id,1,true),true)
  assert.deepEqual(events(glass,stamp),[[a.id,1,true]])
  assert.deepEqual(events(glass),[[a.id,0,false],[a.id,1,true]])
  assert.deepEqual(events(glass,glass.stamp),[])
  assert.equal(glass.size,2)
  assert.equal(city.revision,2)
  assert.equal(city.hp[a.id],100)
  assert.deepEqual(city.point(a),point)
  assert.equal(city.layoutRevision,0)
  assert.equal(city.changesAfter(-1,()=>assert.fail('unrelated structural rebuild')),0)
  assert.equal(city.holes.size,0)
  assert.equal(city.changed.size,0)
})

test('Glass-only deltas, coalesced packets, forced repair and quiet rejoin preserve each individual pane',()=>{
  const host=createStructures(),guest=createStructures()
  for(const item of houses.slice(0,21))host.glass.break(item.id,0)
  const first=copy(host.packet(1))
  assert.deepEqual(first.slice(0,5),[21,0,'','',''])
  assert.ok(guest.restore(first,true))
  assert.ok(events(guest.glass).every(e=>e[2]))
  const stamp=guest.glass.stamp
  host.glass.break(houses[23].id,0)
  const delta=copy(host.packet(2))
  assert.equal(delta[1],21)
  assert.ok(delta[5].length<=4)
  assert.ok(guest.restore(delta))
  assert.ok(guest.restore(delta))
  assert.deepEqual(events(guest.glass,stamp),[[houses[23].id,0,false]])
  assert.deepEqual(host.packet(3),[22,22,''])
  host.glass.break(houses[24].id,0)
  host.packet(4)
  host.glass.break(houses[25].id,0)
  assert.equal(guest.restore(host.packet(5)),false)
  assert.equal(guest.missing,true)
  assert.equal(guest.glass.size,22)
  const full=copy(host.packet(6,true))
  assert.equal(full[1],0)
  assert.ok(guest.restore(full))
  assert.equal(guest.missing,false)
  assert.deepEqual(events(guest.glass,22),[[houses[24].id,0,false],[houses[25].id,0,false]])
  const cold=createStructures()
  assert.ok(cold.restore(full,true))
  assert.deepEqual(cold.snapshot(),host.snapshot())
  assert.equal(cold.restore(delta),false)
  assert.ok(events(cold.glass).every(e=>e[2]))
})

test('Rejoining an existing arena restores missed panes silently and sounds the next live break',t=>{
  const {arena,glassView28,Scene}=pkg.exports
  const players=Array.from({length:30},(_,id)=>({id,team:id%2}))
  const host=createMatch({players,air,cars:[],fill:false})
  const house=items.find(a=>a.key===397685200),pane=panes28(house)[0]
  Object.assign(host.people.get(1),{x:pane.x,z:pane.z})
  const sounds=[],ctx={state:'running',currentTime:1}
  const g={p:{},cars:[],hp:100,solids:{grid:new Map(),sync:noop},human:{setEnabled:noop},
    world:{step:noop},syncPlayer:noop,syncStructures:noop,emit:noop,play:noop,
    audio28:{ctx,master:{},fx:type=>sounds.push(type)}}
  let api
  win.resavaParty={attach(handlers){api=handlers;return {leave:noop}}}
  arena({g,start:noop,solo:noop,notice:noop,paused:()=>false})
  api.begin({id:1,players,dedicated:true})
  const scene=new Scene(),view=glassView28(scene),guests=new Map()
  t.after(()=>{view.dispose();g.disaster.clear();delete win.resavaParty})
  function deliver(packet){
    ctx.currentTime+=1
    api.receive(0,copy(packet))
    view.step(g,.016,false,null,guests)
  }
  deliver(host.snapshot())
  const city=g.disaster.structures,glass=host.structures.glass
  glass.break(house.id,0)
  host.snapshot() // missed while disconnected
  glass.break(house.id,1)
  const last=host.snapshot()
  // Both the room server and a peer host repeat start on the same seat.
  api.receive(0,{t:'start',id:1,players})
  deliver({...last,props:host.structures.snapshot()})
  assert.equal(g.disaster.structures,city)
  assert.deepEqual(events(city.glass),[[house.id,0,true],[house.id,1,true]])
  assert.equal(scene.getObjectByName('glassFx28').count,0)
  assert.deepEqual(sounds,[])
  glass.break(house.id,2)
  const live=host.snapshot()
  deliver(live)
  assert.deepEqual(events(city.glass,2),[[house.id,2,false]])
  assert.ok(scene.getObjectByName('glassFx28').count>0)
  assert.ok(sounds.includes('noise'))
  // A fresh city can accompany a player frame that arrived before the cut.
  const heard=sounds.length
  glass.break(house.id,3)
  api.receive(0,{t:'start',id:1,players})
  deliver({...live,props:host.structures.snapshot()})
  assert.deepEqual(events(city.glass,3),[[house.id,3,true]])
  assert.equal(sounds.length,heard)
  glass.break(house.id,4)
  deliver(host.snapshot())
  assert.deepEqual(events(city.glass,4),[[house.id,4,false]])
  assert.ok(sounds.length>heard)
})

test('A malformed pane or contact rejects the entire mixed update before mutating either journal',()=>{
  const host=createStructures(),guest=createStructures()
  host.glass.break(a.id,0)
  host.damage({item:a,point:{x:a.x,y:1.2,z:a.t}},0)
  const packet=copy(host.snapshot()),word=packet[5]
  const replace=(p,i,v)=>p.map((x,j)=>i===j?v:x)
  for(const p of [replace(packet,0,1),replace(packet,3,'-'),replace(packet,4,'!'),
      replace(packet,5,null),replace(packet,5,''),replace(packet,5,'~'+word.slice(1)),
      replace(packet,5,'_'.repeat(word.length)),replace(packet,5,word.slice(1)),
      replace(packet,5,'!AAAA'),replace(replace(packet,0,3),5,word+word)]){
    assert.equal(guest.restore(p),false)
    assert.equal(guest.hp[a.id],100)
    assert.equal(guest.glass.size,0)
    assert.deepEqual(guest.snapshot(),[0,0,''])
  }
  assert.ok(guest.restore(packet))
  assert.deepEqual(guest.snapshot(),packet)
  host.glass.break(a.id,1)
  const next=host.snapshot()
  assert.equal(guest.restore(replace(next,5,next[5].slice(word.length))),false)
  assert.equal(guest.restore(next.slice(0,4)),false)
  assert.ok(guest.restore(next))
  assert.deepEqual(guest.snapshot(),next)
})

test('A broken pane can predate a collapsed building in one late-join baseline',()=>{
  const host=createStructures(),guest=createStructures()
  assert.ok(host.glass.break(a.id,0))
  for(let i=0;i<16&&host.hp[a.id];i++)host.damage({item:a},0)
  assert.equal(host.hp[a.id],0)
  assert.equal(host.glass.break(a.id,1),false)
  assert.ok(guest.restore(copy(host.snapshot()),true))
  assert.equal(guest.hp[a.id],0)
  assert.deepEqual(events(guest.glass),[[a.id,0,true]])
})

test('A full damage history, dense glass and 30 players fit one bounded network snapshot',t=>{
  const players=Array.from({length:30},(_,id)=>({id,team:id%2}))
  const match=createMatch({players,air,cars:fleet,long:true}),city=match.structures
  for(const item of items.slice().reverse()){
    for(let slot=0;slot<count(item.id);slot+=2)city.glass.break(item.id,slot)
    city.damage({item,point:{x:item.x,y:1.56,z:item.t}},6)
    if(!item.kind)city.damage({item,point:{x:item.x,y:1.56,z:item.b}},6)
  }
  for(const u of match.people.values()){
    const item=houses[2000+u.id]
    u.x=item.x+.123;u.z=item.z-.123;u.correct28=true
    u.room28={id:item.id,floor:0,wing:0,height:.105,onStair:false}
  }
  const m=match.snapshot()
  m.fx=Array.from({length:48},(_,i)=>[1,-3842.83,10.17,-2211.76,-3118.41,10.12,2348.68,6,3,i])
  m.orbs=Array.from({length:60},(_,i)=>[3445+i,1,-3842.83,10.17,-2211.76,-.34,-.39,-.87])
  const bytes=Buffer.byteLength(JSON.stringify(m)),packet=copy(m.props)
  t.diagnostic(JSON.stringify({bytes,properties:city.changed.size,broken:city.glass.size,glassBytes:packet[5].length}))
  assert.ok(bytes<=131072)
  assert.equal(packet[4][0],'!')
  assert.equal(packet[5][0],'!')
  assert.equal(packet[5].length,1+Math.ceil(paneTotal28/6))
  const guest=createStructures()
  const dense=packet[5]
  packet[5]=dense.slice(0,-1)+'?'
  assert.equal(guest.restore(packet),false)
  assert.equal(guest.revision,0)
  packet[5]=dense
  assert.ok(guest.restore(packet,true))
  assert.equal(guest.glass.size,city.glass.size)
  assert.deepEqual(guest.hp,city.hp)
  assert.deepEqual(guest.snapshot(),packet)
  for(const item of houses){
    assert.deepEqual(guest.glass.slots(item.id),city.glass.slots(item.id))
    assert.deepEqual(guest.holes.get(item.id)?.previous,city.holes.get(item.id)?.previous)
  }
  assert.ok(city.glass.break(a.id,1))
  const delta=city.packet(2)
  assert.ok(delta[5].length<=4)
  assert.ok(guest.restore(delta))
  assert.ok(guest.glass.has(a.id,1))
  // A change after mask allocation must also appear in the next repair.
  assert.deepEqual(guest.snapshot(),city.snapshot())
  assert.notEqual(city.snapshot()[5],dense)
})

test('Two WebSocket receivers see the same pane, and a returning guest silently restores missed panes',async t=>{
  const version='pane-test',server=new WebSocketServer({host:'127.0.0.1',port:0})
  let match
  const rooms=createRooms({version,air,cars:fleet,createMatch:p=>match=createMatch({...p,fill:false})})
  server.on('connection',socket=>rooms.accept(socket))
  t.after(async()=>{
    rooms.close()
    for(const socket of server.clients)socket.terminate()
    await new Promise(resolve=>server.close(resolve))
  })
  await once(server,'listening')
  const signal=AbortSignal.timeout(7000)
  async function connect(hello){
    const socket=new WebSocket('ws://127.0.0.1:'+server.address().port),inbox=[]
    const city=createStructures()
    socket.on('message',raw=>inbox.push(JSON.parse(raw)))
    const send=m=>socket.send(JSON.stringify(m))
    async function read(kind,rev=0){
      for(;;){
        if(!inbox.length)await once(socket,'message',{signal})
        const msg=inbox.shift()
        if(msg.t==='error')assert.fail(msg.message)
        if(msg.t==='snap')assert.ok(city.restore(msg.props,hello.t==='resume'&&!city.revision))
        if(msg.t===kind&&city.revision>=rev)return msg
      }
    }
    await once(socket,'open',{signal})
    send({...hello,version})
    return {socket,city,send,read}
  }
  const host=await connect({t:'host',name:'Domaćin',long:false})
  const {code}=await host.read('room')
  const guest=await connect({t:'join',name:'Gost',code})
  const {token}=await guest.read('room')
  host.send({t:'start'})
  await Promise.all([host.read('snap'),guest.read('snap')])
  const city=match.structures
  for(const item of houses.slice(-22))city.glass.break(item.id,0)
  await Promise.all([host.read('snap',22),guest.read('snap',22)])
  city.damage({item:a,pane28:0},0)
  const live=await host.read('snap',23)
  assert.equal(live.props[1],22)
  assert.deepEqual(live.props,(await guest.read('snap',23)).props)
  assert.ok(guest.city.glass.has(a.id,0)&&!guest.city.glass.has(a.id,1))
  guest.socket.terminate()
  city.glass.break(a.id,1)
  await host.read('snap',24)
  const resumed=await connect({t:'resume',token,code})
  const first=await resumed.read('snap',24)
  assert.equal(first.props[1],0)
  assert.deepEqual(resumed.city.snapshot(),host.city.snapshot())
  assert.ok(events(resumed.city.glass).every(e=>e[2]))
  assert.equal(resumed.city.hp[a.id],100)
})
