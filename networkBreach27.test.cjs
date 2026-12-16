// Network protocol, actual arena receivers, Rapier and structure packets.
// WS binds only to loopback. Peer discovery and ordered channels are in
// memory, with the game's own seat reservation and Web Crypto handshake.
'use strict'
const {test,before}=require('node:test'),assert=require('node:assert/strict')
const {EventEmitter,once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const {WebSocket,WebSocketServer}=require('ws')
const {createRooms}=require('./server/rooms.cjs')
const {createInternet}=require('./server/internet.cjs')
const noop=()=>{},online='resava-online-4',old='resava-online-3',release='cd127ab'
const origin='http://127.0.0.1:4567',players=[0,1,2].map(id=>({id,name:'Gost '+id,team:id%2}))
const bundle=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:[
  "export {arena} from './src/arena.js'",
  "export {arenaLobby} from './src/arenaLobby.js'",
  "export {arenaNet} from './src/arenaNet.js'",
  "export {socketSession} from './src/arenaSocket.js'",
  "export {createMatch} from './src/arenaRules.js'",
  "export {createStructures} from './src/destruction26.js'",
  "export {sides27} from './src/breach27.js'",
  "export {blocks} from './src/collision.js'",
  "export {droneSpace} from './src/droneSpace.js'",
  "export {initPhysics,Game} from './src/simulation.js'",
  "export {fleet} from './src/layout.js'"
 ].join('\n')},
 bundle:true,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary'},
 external:['peerjs'],write:false
}).outputFiles[0].text

async function until(predicate,note,ms=6500){
 const end=performance.now()+ms
 while(performance.now()<end){
  const answer=predicate()
  if(answer)return answer
  await delay(8)
 }
 assert.fail('Timeout '+note)
}
function element(){
 const nodes=new Map()
 return {value:'',textContent:'',dataset:{},style:{},classList:{add:noop,remove:noop,toggle:noop},
  setAttribute:noop,removeAttribute:noop,getAttribute:noop,append:noop,focus:noop,
  showModal(){this.open=true},close(){this.open=false},replaceChildren(...a){this.children=a},
  querySelector(k){if(!nodes.has(k))nodes.set(k,element());return nodes.get(k)}}
}
const doc=Object.assign(new EventTarget(),{createElement:element,getElementById:element,body:element()})
const win=Object.assign(new EventTarget(),{performance}),peers=new Map(),links=[]
let target,publicUrl,grid,air,legacy
win.resavaParty={attach(handlers){target.handlers=handlers;return target.lobby}}
function schedule(fn,ms){
 if(ms===50&&target){target.flush=fn;return}
 return setInterval(fn,ms)
}
class Channel extends EventEmitter{
 constructor(peer,options){
  super();Object.assign(this,options);this.peer=peer;this.sent=[]
  this.dataChannel={ordered:true,readyState:'connecting',bufferedAmount:0}
 }
 activate(){if(!this.closed){this.open=true;this.dataChannel.readyState='open';this.emit('open')}}
 send(data){
  if(this.peerConnection&&Buffer.byteLength(data)>this.peerConnection.sctp.maxMessageSize)throw Error('channel limit')
  assert(this.open);this.sent.push(data)
  queueMicrotask(()=>{if(this.other?.open)this.other.emit('data',data)})
 }
 close(){
  if(this.closed)return
  this.open=false;this.closed=true;this.dataChannel.readyState='closed'
  this.emit('close');this.other?.close()
 }
}
class Peer extends EventEmitter{
 constructor(id){
  super();this.id=id;peers.set(id,this)
  queueMicrotask(()=>{this.open=true;this.emit('open')})
 }
 connect(id,options){
  const host=peers.get(id)
  assert.ok(host)
  if(legacy)options={...options,label:legacy}
  const guest=new Channel(id,options),down=new Channel(this.id,options)
  guest.other=down;down.other=guest
  links.push({guest,down,host})
  queueMicrotask(()=>{host.emit('connection',down);down.activate();guest.activate()})
  return guest
 }
 destroy(){peers.delete(this.id);this.open=false}
}
const sockets=[]
class LocalWS extends WebSocket{
 constructor(url){
  // Only the production URL *selection* is tested. No DNS or remote IO.
  if(url.hostname==='svilajnac-resava-online.onrender.com')url=new URL(publicUrl)
  assert.equal(url.hostname,'127.0.0.1')
  super(url,{origin});sockets.push(this);this.sent=[];this.raw=[]
  this.on('message',b=>this.raw.push(JSON.parse(b)))
 }
 send(data){this.sent.push(JSON.parse(data));return super.send(data)}
}
const pkg={exports:{}},page=new URL(origin)
new Function('module','require','window','document','location','RTCPeerConnection','WebSocket','matchMedia','setInterval',bundle)(
 pkg,k=>k==='peerjs'?{Peer}:require(k),win,doc,page,class {},LocalWS,()=>({matches:false}),schedule)
const {arena,arenaLobby,socketSession,createMatch,createStructures,sides27,blocks,droneSpace,initPhysics,Game,fleet}=pkg.exports
before(async()=>{await initPhysics();grid=blocks();air=droneSpace({solids:{grid}})})

function receiver(t,id,dedicated){
 const g=new Game(grid,noop),out=[]
 const c={g,out,get city(){return g.disaster.structures},
  lobby:{leave:noop,send:(to,m)=>out.push(m),broadcast:(msg,base)=>out.push({msg,base})},
  begin(){target=c;c.handlers.begin({id,dedicated,players,long:false});target=null},
  receive:m=>c.handlers.receive(0,m)}
 target=c
 arena({g,start:()=>g.reset('online'),solo:noop,notice:noop,paused:()=>false})
 target=null
 t.after(()=>{g.disaster?.clear();g.world.free()})
 return c
}
const mainKey=397685200
function houses(city){
 const a=city.items[city.lookup.get(mainKey)]
 const b=city.items.find(o=>!o.kind&&o!==a&&o.h>3&&sides27(o).filter(e=>e.len>6).length>=2)
 return [a,b].sort((u,v)=>v.id-u.id)
}
function touch(city,a,index,scaled=1){
 const edges=sides27(a).filter(e=>e.len>6),e=edges[index]
 const point={x:e.x+e.u*e.len*.5,y:1.5,z:e.z+e.v*e.len*.5}
 city.damage({item:a,point},6,scaled)
}
function prime(city){
 // More than 16 earlier lots makes the next frame a delta, not a baseline.
 const except=houses(city)
 for(const item of city.items)if(!except.includes(item)){
  city.damage({item,point:{x:item.x,z:item.z,y:1}},0)
  if(city.changed.size===20)return
 }
}
function compare(city,clients,count){
 for(const client of clients)for(const a of houses(city)){
  const model=city.holes.get(a.id),guest=client.city.holes.get(a.id)
  assert.equal(client.city.hp[a.id],city.hp[a.id])
  assert.deepEqual(client.city.point(a),city.point(a))
  assert.equal(guest?.cuts.length||0,count)
  assert.deepEqual(guest?.walls,model?.walls)
  assert.deepEqual(guest?.rooms.solids,model?.rooms.solids)
  const g=client.g
  g.solids.sync(a.x,a.z);g.world.step()
  const cut=g.solids.cuts.get(a.key)
  if(!count){assert.equal(cut,undefined);continue}
  assert.equal(cut.plan,guest)
  const pieces=[...model.walls,...model.rooms.solids]
  assert.equal(cut.pieces.length,pieces.length)
  for(let i=0;i<pieces.length;i++){
   const p=pieces[i],a=cut.pieces[i],v=a.translation(),h=a.halfExtents()
   assert.ok(Math.hypot(v.x-p.x,v.y-p.base-p.h*.5,v.z-p.z)<.0003)
   assert.ok(Math.hypot(h.x-p.w*.5,h.y-p.h*.5,h.z-p.d*.5)<.00001)
  }
 }
}


test('two contacts are atomic, repair after an invalid history, and a repeat visibly enlarges an existing opening',t=>{
 const match=createMatch({players,air,cars:fleet}),city=match.structures
 const c=receiver(t,1,false);c.begin()
 prime(city);c.receive(match.snapshot())
 const lots=houses(city)
 for(const a of lots)touch(city,a,0)
 c.receive(match.snapshot());compare(city,[c],1)
 for(const a of lots)touch(city,a,1)
 const m=match.snapshot(),[r,from,hp,points,prev]=m.props
 assert.equal(prev.length,14)
 const malformed=[
  [r,from,hp,points],
  [r,from,hp,points,prev.slice(7)+prev.slice(0,7)],
  [r,from,hp,points,prev.slice(0,7)],
  [r,from,hp,points,prev.slice(0,10)+prev.slice(3,7)],
  [r,from,hp.slice(0,4).repeat(2),points]
 ]
 for(const packet of malformed){
  assert.equal(c.city.restore(packet),false)
  for(const a of lots){
   assert.equal(c.city.hp[a.id],64)
   assert.equal(c.city.holes.get(a.id).cuts.length,1)
  }
 }
 const fresh=createStructures()
 assert.equal(fresh.restore([r,0,hp.slice(0,4).repeat(2),points]),false)
 assert.equal(fresh.revision,0)
 c.receive({...m,props:malformed[1]})
 c.flush()
 assert.equal(c.out.at(-1).repairCity,true)
 match.input(1,c.out.at(-1))
 const repaired=match.snapshot()
 assert.equal(repaired.props[1],0)
 c.receive(repaired);compare(city,[c],2)
 c.flush();assert.equal(c.out.at(-1).repairCity,undefined)
 for(const a of lots)touch(city,a,0,.25)
 const later=match.snapshot()
 assert.equal(c.city.restore(later.props.slice(0,4)),false)
 assert.equal(c.city.restore([...later.props.slice(0,3),points.slice(4)+points.slice(0,4),prev]),false)
 c.receive(later);compare(city,[c],2)
 c.receive(m);compare(city,[c],2)
 const host=createStructures(),join=createStructures(),a=houses(host)[0]
 touch(host,a,0);assert.ok(join.restore(host.snapshot()))
 const width=join.holes.get(a.id).cuts[0].w
 touch(host,a,0);assert.ok(join.restore(host.snapshot()))
 const expanded=join.holes.get(a.id).cuts
 assert.equal(expanded.length,1);assert.ok(expanded[0].w>width)
})


async function refused(url,hello,why){
 const ws=new WebSocket(url,{origin}),deadline=AbortSignal.timeout(4000)
 await once(ws,'open',{signal:deadline})
 const next=once(ws,'message',{signal:deadline})
 ws.send(JSON.stringify(hello))
 const m=JSON.parse((await next)[0])
 ws.terminate()
 assert.equal(m.t,'error');assert.match(m.message,why)
 assert(!('token' in m||'players' in m||'props' in m))
}
function connect(t,address,data,isPublic=false,consumer=null){
 const events=[],errors=[]
 const session=socketSession({origin:address,release,online:isPublic,event(type,id,m){
  if(type==='error')errors.push(m)
  if(type!=='data')return
  events.push(m)
  if(consumer){
   if(m.t==='start'&&!consumer.g.disaster)consumer.begin()
   if(m.t==='snap')consumer.receive(m)
  }
 }})
 session.begin(data)
 const ws=sockets.at(-1)
 t.after(()=>session.close())
 return {ws,events,errors,send:packet=>session.send(0,packet),room:()=>until(()=>events.find(m=>m.t==='room'),'room '+data.name)}
}

test('A public version mismatch leaves the invite intact and offers the host a manual P2P fallback',async t=>{
 const ws=new WebSocketServer({host:'127.0.0.1',port:0,path:'/match'})
 await once(ws,'listening')
 const before=publicUrl,oldPage=page.href,oldAppend=doc.body.append
 page.href='https://svilajnac-resava.vercel.app/'
 publicUrl='ws://127.0.0.1:'+ws.address().port+'/match'
 const requests=[],lobbies=[]
 t.after(()=>{
  for(const l of lobbies)l.leave()
  for(const socket of ws.clients)socket.terminate()
  ws.close();page.href=oldPage;publicUrl=before;doc.body.append=oldAppend
 })
 ws.on('connection',conn=>conn.once('message',buf=>{
  requests.push(JSON.parse(buf))
  conn.send(JSON.stringify({t:'error',message:'Verzije igre i servera se razlikuju. Osveži igru.'}))
  conn.close()
 }))
 function attempt(code=''){
  let dialog
  doc.body.append=d=>dialog=d
  const ui=k=>dialog.querySelector('#arena'+k)
  const lobby=arenaLobby({solo:noop,begin:noop,fail:noop,notice:noop,receive:noop,leavePlayer:noop})
  lobbies.push(lobby)
  lobby.open(code);ui('Name').value='Gost V28'
  ui(code?'Join':'Host').onclick()
  return ui
 }
 const users=peers.size,code='1ABCDE23',guest=attempt(code)
 await until(()=>guest('Status').textContent.includes('Osveži'),'invite warning')
 assert.equal(guest('Code').value,code)
 assert.equal(guest('Fallback').hidden,true)
 const host=attempt()
 await until(()=>host('Status').textContent.includes('Osveži'),'host warning')
 assert.equal(host('Fallback').hidden,false)
 assert.equal(peers.size,users)
 assert.deepEqual(requests.map(p=>[p.t,p.version]),[['join',online],['host',online]])
 host('Fallback').onclick()
 await until(()=>host('RoomCode').textContent,'explicit P2P fallback')
 assert.match(host('RoomCode').textContent,/^[A-HJ-NP-Z2-9]{8}$/)
 assert.equal(requests.length,2)
})

test('public WS on loopback rejects old hosts, guests, late joins and resumes before exposing the roster or taking over a seat',async t=>{
 const {server,close}=createInternet({testOrigin:origin})
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(close)
 publicUrl='ws://127.0.0.1:'+server.address().port+'/match'
 const open={t:'host',name:'Domaćin',long:false}
 for(const version of ['resava-online-2',old])await refused(publicUrl,{...open,version},/Osveži/)
 const a=connect(t,origin,open,true),{code}=await a.room()
 assert.equal(a.ws.sent[0].version,online)
 const invite={t:'join',code,name:'Gost'}
 await refused(publicUrl,{...invite,version:old},/Osveži/)
 const b=connect(t,origin,invite,true)
 assert.equal((await b.room()).id,1)
 const c=connect(t,origin,{...invite,name:'Treći'},true)
 assert.equal((await c.room()).id,2)
 const tokens=[a,b,c].map(x=>x.ws.raw[0].token)
 assert.equal(new Set(tokens).size,3)
 const token=tokens[2]
 const resume={t:'resume',code,token}
 await refused(publicUrl,{...resume,version:old},/Osveži/)
 await refused(publicUrl,{...resume,version:online,token:'_'.repeat(32)},/povratak/)
 a.send({t:'start'})
 const first=await until(()=>a.events.find(m=>m.t==='snap'),'first public snapshot')
 for(const client of [b,c]){
  const same=await until(()=>client.events.find(m=>m.seq===first.seq),'same sequence')
  assert.deepEqual(same,first)
 }
 await refused(publicUrl,{...invite,version:online},/već počela/)
 await refused(publicUrl,{...resume,version:old},/Osveži/)
 await until(()=>c.events.some(m=>m.t==='snap'&&m.seq>first.seq),'current game continues after stale resume')
 const previous=sockets.length
 c.ws.terminate()
 await until(()=>sockets.length>previous&&sockets.at(-1).raw.some(m=>m.t==='snap'),'public resume')
 assert.deepEqual(sockets.at(-1).sent[0],{...resume,version:online})
 assert.equal(sockets.at(-1).raw[0].id,2)
 for(const client of [a,b,c]){
  assert.deepEqual(client.errors,[])
  assert(client.events.every(m=>!('token' in m)))
 }
})

test('three loopback WS worlds apply two gaps on two lots; a returning guest gets the entire current city once',async t=>{
 let match
 const rooms=createRooms({version:release,cars:fleet,air,createMatch:p=>match=createMatch(p)})
 const server=new WebSocketServer({host:'127.0.0.1',port:0})
 server.on('connection',ws=>rooms.accept(ws))
 await once(server,'listening')
 t.after(()=>{rooms.close();for(const ws of server.clients)ws.terminate();server.close()})
 const port=server.address().port,address='http://127.0.0.1:'+port,url='ws://127.0.0.1:'+port+'/match'
 const live=[],clients=players.map(p=>receiver(t,p.id,true))
 let code
 for(const {id,name} of players){
  const hello=id?{t:'join',code,name}:{t:'host',name,long:false}
  const c=connect(t,address,hello,false,clients[id])
  live.push(c)
  const room=await c.room();code=room.code
  assert.equal(room.id,id)
  assert.deepEqual(c.ws.sent,[{...hello,version:release}])
 }
 await refused(url,{t:'join',code,name:'Star',version:'0a026'},/Osveži/)
 live[0].send({t:'start'})
 await until(()=>clients.every(c=>c.g.disaster?.structures),'three clients started')
 const city=match.structures,lots=houses(city)
 async function applied(which){
  const revision=city.revision
  await until(()=>which.every(c=>c.city.revision>=revision),'city revision '+revision)
  for(const c of which){c.flush();assert.equal(c.out.at(-1).repairCity,undefined)}
 }
 // Change the host model through its damage API. No guest state is edited.
 prime(city);await applied(clients)
 for(const a of lots)touch(city,a,0)
 await applied(clients);compare(city,clients,1)
 const before=sockets.length
 live[2].ws.terminate()
 for(const a of lots)touch(city,a,1)
 await applied(clients.slice(0,2))
 const delta=live[0].events.find(m=>m.props?.[0]===city.revision)
 assert.ok(delta.props[1]>0&&delta.props[4].length===14)
 assert.deepEqual(live[1].events.find(m=>m.seq===delta.seq),delta)
 await until(()=>sockets.length>before&&sockets.at(-1).raw.some(m=>m.t==='snap'),'mini resume')
 const back=sockets.at(-1),first=back.raw.find(m=>m.t==='snap')
 assert.equal(back.sent.length,1);assert.equal(back.sent[0].t,'resume')
 assert.equal(back.sent[0].version,release)
 assert.equal(first.props[1],0)
 const cold=createStructures();assert(cold.restore(first.props))
 for(const a of lots)assert.deepEqual(cold.holes.get(a.id).walls,city.holes.get(a.id).walls)
 await applied(clients);compare(city,clients,2)
 for(const a of lots)touch(city,a,1)
 await applied(clients);compare(city,clients,0)
 for(const c of live)assert.deepEqual(c.errors,[])
 t.diagnostic('WS 3 clients, 2 lots, 4 contacts, resume baseline rev '+first.props[0]+', no extra repair')
})


test('simulated PeerJS refuses stale lobbies, restores both contacts before the next delta and never broadcasts to unknown seats',async t=>{
 // Check that the actual game host passes its snapshot provider, then
 // drive the same lobby explicitly with an observable authoritative model.
 const hostGame=receiver(t,0,false)
 hostGame.begin()
 assert.deepEqual(hostGame.out[0].base(),hostGame.out[0].msg.props)
 let match
 const all=[],failures=[]
 t.after(async()=>{
  for(const endpoint of all.reverse())endpoint.leave()
  await delay(10)
  assert.deepEqual(failures,[])
 })
 function endpoint(name,code,guest){
  let dialog
  doc.body.append=d=>dialog=d
  const events=[],ui=k=>dialog.querySelector('#arena'+k)
  const lobby=arenaLobby({solo:noop,fail:msg=>failures.push(msg),notice:noop,leavePlayer:noop,
   begin(params){
    if(guest)guest.begin()
    else match=createMatch({...params,air,cars:fleet})
   },
   receive(from,m){events.push(m);guest.receive(m)}
  })
  all.push(lobby)
  lobby.open(code)
  ui('Name').value=name
  ui(code?'Join':'Host').onclick()
  return {lobby,ui,events}
 }
 const host=endpoint('Domaćin')
 const code=await until(()=>host.ui('RoomCode').textContent,'P2P room')
 const hostPeer=peers.get('resava-d1-'+code)
 t.after(()=>{legacy=false})
 for(const label of ['disaster-v1','disaster-v2']){
  legacy=label
  const oldGuest=endpoint('Stara verzija',code)
  await until(()=>oldGuest.ui('Status').textContent.includes('Osvežite'),'cached client version warning')
  legacy=false
  const stale=links.at(-1)
  assert.equal(stale.down.sent.length,1)
  const response=JSON.parse(stale.down.sent[0])
  assert.deepEqual(Object.keys(response).sort(),['error','t','version'])
  assert.equal(response.version,'disaster-v3')
  assert.match(response.error,/Osvežite/)
  assert.ok(!host.ui('Title').textContent.includes('2 /'))
 }
 const a=receiver(t,1,false),b=receiver(t,2,false)
 const one=endpoint('Gost A',code,a)
 await until(()=>one.ui('RoomCode').textContent,'P2P guest A')
 const two=endpoint('Gost B',code,b)
 await until(()=>host.ui('Title').textContent.includes('3 /'),'P2P guest B')
 const line=links.at(-1)
 assert.equal(line.guest.label,'disaster-v3')
 await host.ui('Start').onclick()
 await until(()=>a.g.disaster&&b.g.disaster,'P2P start')
 const city=match.structures,lots=houses(city)
 function publish(){
  const m=match.snapshot()
  host.lobby.broadcast(m,city.snapshot)
  return m
 }
 prime(city);publish()
 await until(()=>a.city?.revision===city.revision&&b.city?.revision===city.revision,'prime')
 for(const item of lots)touch(city,item,0)
 publish()
 await until(()=>a.city.revision===city.revision&&b.city.revision===city.revision,'first')
 compare(city,[a,b],1)
 const late=endpoint('Kasni',code)
 await until(()=>late.ui('Status').textContent.includes('već počela'),'late join refused')
 line.down.close()
 // A V27 recovery offer must not learn the challenge, a room roster or
 // a single state packet, even while the exact same peer ID is held.
 const wrong=new Channel(line.down.peer,{label:'disaster-v2',metadata:{recovery:2},serialization:'raw',reliable:true})
 hostPeer.emit('connection',wrong);wrong.activate()
 for(const item of lots)touch(city,item,1)
 const delta=publish()
 assert.ok(delta.props[1]>0)
 assert.equal(delta.props[4].length,14)
 publish()
 const idle=publish()
 assert.equal(idle.props[2],'')
 await until(()=>a.city.revision===city.revision,'online guest delta')
 assert.equal(b.city.holes.get(lots[0].id).cuts.length,1)
 assert.equal(wrong.sent.length,1);assert.equal(JSON.parse(wrong.sent[0]).version,'disaster-v3')
 await until(()=>b.city.revision===city.revision,'P2P full baseline after proof')
 const newLine=links.at(-1)
 assert.equal(newLine.guest.metadata.recovery,2)
 assert.equal(newLine.guest.label,'disaster-v3')
 assert(newLine.down.sent[0].startsWith('!host:'))
 assert(newLine.down.sent[1]==='!ok')
 assert.equal(b.g.disaster.id,2)
 assert.equal(two.events.at(-1).seq,idle.seq)
 assert.deepEqual(two.events.at(-1).props,city.snapshot())
 assert.deepEqual(one.events.at(-1).props,idle.props)
 compare(city,[a,b],2)
 for(const c of [a,b]){c.flush();assert.equal(c.out.at(-1).repairCity,undefined)}
 for(const item of lots)touch(city,item,1)
 publish()
 await until(()=>a.city.revision===city.revision&&b.city.revision===city.revision,'cleared')
 compare(city,[a,b],0)
 t.diagnostic('P2P 3 seats, HMAC return, full history at same sequence '+idle.seq+' while the online peer kept its delta')
})


for(const oldLabel of ['disaster-v1','disaster-v2'])test('a V28 guest stops dialing a '+oldLabel+' host that closes unknown labels',async t=>{
 const code='ABCDE234',cached=new Peer('resava-d1-'+code)
 const labels=[],events=[]
 cached.on('connection',c=>{labels.push(c.label);if(c.label!==oldLabel)c.close()})
 const guest=pkg.exports.arenaNet({event:(type,id,data)=>events.push({type,data})})
 t.after(()=>{guest.close();cached.destroy()})
 guest.join(code)
 await until(()=>events.some(e=>e.type==='error'),'client version warning')
 assert.ok(labels.length&&labels.length<=2&&labels.every(label=>label==='disaster-v3'))
 assert.match(events.at(-1).data,/Osvežite/)
 assert.ok(!events.some(e=>e.type==='connect'||e.type==='data'))
})

test('full city history fits WS, crosses limited ordered P2P channels intact and never delivers a partial frame',async t=>{
 const seats=Array.from({length:30},(_,id)=>({id,team:id%2}))
 const room=createMatch({players:seats,air,cars:fleet,long:true}),city=room.structures
 for(const a of [...city.items].reverse()){
  city.damage({item:a,point:{x:a.x,y:1.56,z:a.t}},6)
  if(!a.kind)city.damage({item:a,point:{x:a.x,y:1.56,z:a.b}},6)
 }
 // Budget for every guest changing levels, with millimetre coordinates,
 // in the same frame as a full city repair.
 const occupied=city.items.filter(a=>!a.kind&&a.id>1000&&city.hp[a.id])
 for(const u of room.people.values()){
  const a=occupied[u.id]
  u.x=a.x+.123;u.z=a.z-.123;u.correct28=true
  u.room28={id:a.id,floor:0,wing:0,height:.105,onStair:false}
 }
 const packet=room.snapshot()
 assert.equal(packet.rooms28.length,30)
 assert.equal(packet.correct28,2**30-1)
 packet.fx=Array.from({length:48},(_,i)=>[1,-3842.83,10.17,-2211.76,-3118.41,10.12,2348.68,6,3,i])
 packet.orbs=Array.from({length:60},(_,i)=>[3445+i,1,-3842.83,10.17,-2211.76,-.34,-.39,-.87])
 const json=JSON.stringify(packet),bytes=Buffer.byteLength(json)
 assert.ok(bytes>65536&&bytes<=131072)
 assert.equal(packet.props[4].length,7*city.holes.size)
 let code
 const host=pkg.exports.arenaNet({event(type,id,data){if(type==='ready')code=data}})
 host.host();await until(()=>code,'large frame host')
 const guests=[]
 t.after(()=>{for(const g of guests)g.net.close();host.close()})
 for(const limit of [16384,65536,262144]){
  const events=[],before=links.length
  const net=pkg.exports.arenaNet({event:(type,id,data)=>events.push({type,data})})
  net.join(code)
  await until(()=>events.some(e=>e.type==='connect'),'large frame guest')
  const {down}=links[before]
  down.peerConnection={sctp:{maxMessageSize:limit}}
  down.sent.length=0
  guests.push({events,net,down,limit})
 }
 host.broadcast(packet)
 const chunks=[]
 for(const {down,events,limit} of guests){
  const received=await until(()=>events.find(e=>e.type==='data'),'large state '+limit)
  assert.equal(JSON.stringify(received.data),json)
  assert.equal(events.filter(e=>e.type==='data').length,1)
  assert(down.sent.every(s=>Buffer.byteLength(s)<=limit))
  chunks.push(down.sent.length)
  const guest=createStructures()
  assert(guest.restore(received.data.props))
  assert.deepEqual(guest.hp,city.hp)
  assert.equal(guest.holes.size,city.holes.size)
  for(const [id,plan] of city.holes){
   const copy=guest.holes.get(id)
   assert.deepEqual(copy.earlier,plan.earlier)
   assert.deepEqual(copy.point,plan.point)
  }
 }
 assert.deepEqual(chunks,[Math.ceil(bytes/16378),Math.ceil(bytes/65530),1])
 assert.equal(host.send(1,{t:'snap',s:'x'.repeat(131072)}),false)
 const first=guests[0]
 first.down.send('!part:{"t":"snap","seq":')
 await delay(0)
 assert.equal(first.events.filter(e=>e.type==='data').length,1)
 first.down.send('{"t":"snap","seq":777}')
 await until(()=>first.events.some(e=>e.type==='leave'),'unterminated fragment rejected')
 assert.equal(first.events.filter(e=>e.type==='data').length,1)
 t.diagnostic(city.holes.size+' lots, '+bytes+' bytes. Ordered chunks at 16/64/256 KiB: '+chunks.join('/'))
})
