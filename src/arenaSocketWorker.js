import {socketSession} from './arenaSocket.js'

// Keep timers and resume credentials here while WebGL compiles on the page.
// Snapshots are complete states. Bound the render queue to one in flight
// and one newest replacement, while room/start/over stay ordered and prompt.
let socket,inFlight=false,latest=null,closed=false
function flush(){
 if(inFlight||!latest||closed)return
 inFlight=true
 self.postMessage(latest)
 latest=null
}
function event(type,id,data){
 if(closed)return
 const packet={type,id,data}
 if(type==='data'&&data.t==='snap'){
   latest=packet
   flush()
   return
 }
 if(type==='error'||type==='data'&&data.t==='over')latest=null
 self.postMessage(packet)
}
self.onmessage=({data:m})=>{
 if(closed)return
 switch(m.type){
   case 'open':
     if(socket)return
     socket=socketSession({event,online:m.online,release:m.release,origin:m.origin})
     socket.begin(m.request)
     break
   case 'wake':self.dispatchEvent(new Event('wake'));break
   case 'send':socket?.send(0,m.data);break
   case 'ack':inFlight=false;flush();break
   case 'close':
     closed=true
     socket?.close()
     latest=null
     setTimeout(()=>self.close(),100)
 }
}
self.postMessage({type:'ready'})
