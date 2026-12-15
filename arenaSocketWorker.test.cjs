'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const vm=require('node:vm')
const esbuild=require('esbuild')
const {Worker}=require('node:worker_threads')

function script(entry){
 return esbuild.buildSync({entryPoints:['src/'+entry+'.js'],bundle:true,platform:'browser',
   write:false,format:'iife',target:'es2022',minify:true,globalName:'transport'}).outputFiles[0].text
}
const source=script('arenaSocketWorker')
const request={t:'join',code:'TEST2222',name:'Igor'}
const room={t:'room',code:request.code,token:'a'.repeat(32)}
function harness(Worker){
 const frames=[],opened=[],events=[]
 class WebSocket {
   constructor(url){
     this.readyState=1
     opened.push(this)
     this.url=url.href
   }
   send(raw){frames.push(JSON.parse(raw))}
   close(){this.readyState=3}
   deliver(data){this.onmessage({data:JSON.stringify(data)})}
 }
 const runtime={WebSocket,Worker,URL,Blob,performance,AbortController,setInterval,clearInterval,
   setTimeout,clearTimeout,document:Object.assign(new EventTarget(),{body:{dataset:{release:'abc'}}}),
   location:{origin:'http://10.0.2.16:4173'},window:new EventTarget(),__ARENA_WORKER__:source}
 vm.runInNewContext(script('arenaSocket'),runtime)
 const socket=runtime.transport.arenaSocket({event:(type,id,data)=>events.push({type,id,data})})
 return {socket,frames,opened,events,WebSocket}
}

test('Worker unavailable or blocked before opening falls back to a single connection',t=>{
 for(const Worker of [undefined,class {constructor(){throw Error('blocked')}},class {
   constructor(){this.blocked=true}
   set onerror(callback){if(callback)callback()}
   terminate(){}
 }]){
   const {socket,frames,opened,events}=harness(Worker)
   t.after(socket.close)
   socket.begin(request)
   assert.equal(opened.length,1)
   const ws=opened[0]
   assert.equal(ws.url,'ws://10.0.2.16:4173/match')
   ws.onopen()
   assert.deepEqual(frames,[{...request,version:'abc'}])
   ws.deliver(room)
   assert.equal(events[0].data.token,undefined)
   assert(socket.send(0,{t:'team',team:1}))
   socket.close()
   assert.deepEqual(frames.at(-1),{t:'leave'})
 }
})

test('Worker failure after the handshake does not cause a duplicate host',t=>{
 let thread
 const commands=[]
 const {socket,opened,events}=harness(class {
   constructor(){thread=this}
   postMessage(msg){commands.push(msg.type)}
   terminate(){}
 })
 t.after(socket.close)
 socket.begin({t:'host',long:false,name:'Maja'})
 thread.onmessage({data:{type:'ready'}})
 thread.onerror()
 assert.deepEqual(commands,['open','close'])
 assert.equal(events[0].type,'error')
 assert.equal(opened.length,0)
 assert.equal(socket.send(0,request),false)
})

test('Worker coalesces snapshots under backpressure and dispatches control messages immediately',()=>{
 const {opened,WebSocket}=harness()
 const packets=[]
 const self=Object.assign(new EventTarget(),{postMessage:m=>packets.push(m),close(){}})
 vm.runInNewContext(source,{self,WebSocket,URL,performance,AbortController,setInterval,clearInterval,setTimeout,clearTimeout})
 const post=(type,params)=>self.onmessage({data:{type,...params}})
 post('open',{request,online:true,origin:'https://svilajnac-resava.vercel.app'})
 const ws=opened[0]
 try{
   assert.equal(ws.url,'wss://svilajnac-resava-online.onrender.com/match')
   ws.onopen()
   ws.deliver(room)
   ws.deliver({...room,t:'start'})
   for(let seq=1;seq<=2000;seq++)ws.deliver({t:'snap',seq})
   assert.equal(packets.length,4)
   assert.equal(packets[3].data.seq,1)
   post('ack')
   assert.equal(packets[4].data.seq,2000)
   ws.deliver({t:'snap',seq:2001})
   ws.deliver({t:'over'})
   post('ack')
   assert.equal(packets.length,6)
   assert.equal(packets[5].data.t,'over')
   assert(!JSON.stringify(packets).includes(room.token))
 }finally{post('close')}
})

// Run with ARENA_STALL=1. The parent acts like a temporarily blocked page.
// A real loopback server and worker keep exchanging pings during that pause.
test('WebSocket survives a 13s UI stall without reconnecting',{skip:process.env.ARENA_STALL!=='1',timeout:20000},async t=>{
 const worker=new Worker(`
   const {parentPort}=require('node:worker_threads')
   const {WebSocketServer,WebSocket:WS}=require('ws')
   globalThis.self=Object.assign(new EventTarget(),{postMessage:m=>parentPort.postMessage(m),close:()=>process.exit(0)})
   parentPort.on('message',data=>self.onmessage({data}))
   const server=new WebSocketServer({host:'127.0.0.1',port:0})
   server.on('listening',()=>{
     const origin='http://127.0.0.1:'+server.address().port
     globalThis.WebSocket=class extends WS{constructor(url){super(url,{origin})}}
     let connections=0,pings=0
     server.on('connection',(ws,req)=>{
       ++connections
       if(req.headers.origin!==origin||req.url!=='/match')throw Error('origin or path')
       ws.on('message',text=>{
         const m=JSON.parse(text)
         if(m.t==='join'&&m.version==='abc')ws.send(JSON.stringify(${JSON.stringify(room)}))
         if(m.t==='ping'){++pings;ws.send('{"t":"pong"}')}
         if(m.t==='leave')self.postMessage({type:'bye',connections,pings})
       })
     })
     ;${source}
     self.postMessage({type:'listen',origin})
   })
 `,{eval:true})
 t.after(()=>worker.terminate())
 const bye=await new Promise((resolve,reject)=>{
   worker.on('error',reject)
   worker.on('message',m=>{
     if(m.type==='listen')worker.postMessage({type:'open',origin:m.origin,online:false,release:'abc',request})
     if(m.type==='data'&&m.data.t==='room'){
       Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,13000)
       worker.postMessage({type:'close'})
     }
     if(m.type==='warn'||m.type==='error')reject(Error(m.data))
     if(m.type==='bye')resolve(m)
   })
 })
 assert.equal(bye.connections,1)
 assert(bye.pings>=2)
})
