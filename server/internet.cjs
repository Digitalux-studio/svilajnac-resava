'use strict'
const http=require('node:http')
const {performance}=require('node:perf_hooks')
const {WebSocketServer}=require('ws')
const {createRooms,newCode}=require('./rooms.cjs')

const game='https://svilajnac-resava.vercel.app'
const version='resava-online-4'
const busy='Server je zauzet. Sačekaj malo pa pokušaj ponovo.'

// Build local source only. All matches share the city's collision index,
// but each gets a fresh simulation, roster, clock and resume credentials.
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

// Global budgets don't depend on proxy forwarding headers or store addresses.
function budget(burst,refillMs){
  let remaining=burst,last=performance.now()
  return ()=>{
    const now=performance.now()
    remaining=Math.min(burst,remaining+(now-last)/refillMs)
    last=now
    if(remaining<1)return false
    remaining--
    return true
  }
}
function reject(ws,message){
  if(ws.readyState!==1)return ws.terminate()
  ws.send(JSON.stringify({t:'error',message}))
  ws.close(1008)
}

function createInternet({testOrigin=''}={}){
  if(testOrigin&&(!/^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}$/.test(testOrigin)||new URL(testOrigin).origin!==testOrigin)){
    throw Error('RESAVA_TEST_ORIGIN zahteva lokalnu HTTP adresu sa portom.')
  }
  const shared=simulation(),rooms=new Map()
  const allowUpgrade=budget(160,80),allowHost=budget(8,4000)
  const sockets=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:4096,maxFragments:16,closeTimeout:3000})
  const allowed=req=>req.headers.origin===game||!!testOrigin&&req.socket.localAddress==='127.0.0.1'&&req.headers.origin===testOrigin
  const server=http.createServer({headersTimeout:10000,requestTimeout:15000},(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
    if(req.url==='/healthz'){
      if(allowed(req))res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end('{"status":"ok"}')
    }
    if(req.url==='/'){res.writeHead(302,{Location:game+'/#soba='});return res.end()}
    res.writeHead(404)
    res.end()
  })
  server.maxConnections=220
  function first(ws,raw,binary){
    let m
    if(!binary)try{m=JSON.parse(raw.toString())}catch{}
    if(!m||!['host','join','resume'].includes(m.t))return reject(ws,'Prvo napravi sobu ili unesi njen kod.')
    if(m.version!==version)return reject(ws,'Verzije igre i servera se razlikuju. Osveži igru na svim uređajima i ponovo otvori pozivnicu.')
    if(m.t==='host'){
      if(rooms.size>=4||!allowHost())return reject(ws,busy)
      let code
      do{code='1'+newCode().slice(1)}while(rooms.has(code))
      const engine=createRooms({...shared,roomCode:code,onEnd(){
        rooms.delete(code)
        engine.close()
      }})
      engine.accept(ws,{hello:m})
      // Invalid names, modes or failed handshakes must not occupy a room.
      if(ws.readyState===1)rooms.set(code,engine)
      else engine.close()
      return
    }
    if(typeof m.code!=='string'||!/^1[A-HJ-NP-Z2-9]{7}$/.test(m.code))return reject(ws,'Proveri kod javne sobe. Počinje brojem 1.')
    const engine=rooms.get(m.code)
    if(!engine)return reject(ws,'Soba nije dostupna. Proveri kod ili napravi novu sobu.')
    engine.accept(ws,{hello:m})
  }
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/match'||req.method!=='GET'||!allowed(req))return socket.destroy()
    if(sockets.clients.size>=160||!allowUpgrade())return socket.destroy()
    sockets.handleUpgrade(req,socket,head,ws=>{
      const timeout=setTimeout(()=>reject(ws,'Isteklo je vreme za prijavu.'),10000)
      ws.once('close',()=>clearTimeout(timeout))
      ws.once('error',()=>ws.terminate())
      ws.once('message',(raw,binary)=>{
        clearTimeout(timeout)
        if(ws.readyState===1)first(ws,raw,binary)
      })
    })
  })
  function close(){
    for(const engine of rooms.values())engine.close()
    for(const ws of sockets.clients)ws.terminate()
    sockets.close()
    server.close()
    server.closeAllConnections()
  }
  return {server,close}
}

if(require.main===module){
  const port=Number(process.env.PORT||10000)
  const exposed=process.env.RENDER==='true'||process.env.RESAVA_PUBLIC==='1'
  const testOrigin=process.env.RESAVA_TEST_ORIGIN
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Neispravan PORT.')
  if(exposed&&testOrigin)throw Error('Test poreklo je dostupno samo na lokalnom računaru.')
  const {server,close}=createInternet({testOrigin})
  server.listen(port,exposed?'0.0.0.0':'127.0.0.1',()=>console.log('Svilajnac · server je spreman na portu '+port))
  process.once('SIGINT',close)
  process.once('SIGTERM',close)
}
module.exports={createInternet}
