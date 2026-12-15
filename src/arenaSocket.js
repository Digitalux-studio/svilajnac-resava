// Invitations select a room, never a server URL. Keep resume keys in memory.
export function arenaSocket({event,online=false}){
 const version=online?'resava-online-1':document.body.dataset.release
 const url=new URL('/match',online?'https://svilajnac-resava-online.onrender.com':location.href)
 url.protocol=url.protocol==='https:'?'wss:':'ws:'
 const label=online?'serverom':'mini-serverom'
 const offline=online?'Javni server ne odgovara. Pokušaj ponovo ili napravi P2P sobu.':'Mini-server ne odgovara. Proveri adresu i da li je server pokrenut.'
 let ws,request,ticket,active,retry,pulse,last,deadline,attempts,opening,slow
 function write(msg){
   if(ws?.readyState!==1||ws.bufferedAmount>65536||msg.t==='move'&&ws.bufferedAmount>8192)return false
   try{ws.send(JSON.stringify(msg));return true}catch{return false}
 }
 function close(intentional=true){
   const old=ws
   if(intentional&&ticket)write({t:'leave'})
   ws=null;ticket=request=null
   clearTimeout(retry);clearTimeout(slow);clearInterval(pulse)
   active?.abort();active=null
   old?.close()
 }
 function fail(message){
   close(false)
   event('error',0,message)
 }
 function retryLater(socket){
   if(!active||ws!==socket)return
   ws=null
   socket?.close()
   if(!ticket){
     if(!online||performance.now()>=opening)return fail(offline)
     // The free service can sleep. A retry cannot create a duplicate match
     // if the first socket never made it through HTTP Upgrade.
     if(socket.sentHello)return fail(offline)
     retry=setTimeout(dial,3500)
     return
   }
   if(!attempts){
     deadline=performance.now()+24000
     event('warn',0,'Obnavljam vezu sa '+label+'…')
   }
   if(performance.now()>=deadline)return fail('Veza sa '+label+' je prekinuta. Proveri mrežu i vrati se u lobi.')
   retry=setTimeout(dial,Math.min(2200,300*2**Math.min(attempts++,3)))
 }
 function dial(){
   if(!active||ws)return
   clearTimeout(retry)
   last=performance.now()
   let conn
   try{conn=ws=new WebSocket(url)}catch{return fail('Pregledač ne može da otvori vezu sa '+label+'.')}
   conn.onclose=()=>retryLater(conn)
   conn.onopen=()=>{
     if(ws!==conn)return
     last=performance.now()
     conn.sentHello=write({...(ticket||request),version})
     if(!conn.sentHello)retryLater(conn)
   }
   conn.onmessage=({data})=>{
     if(ws!==conn)return
     let msg
     if(typeof data==='string'&&data.length<=65536)try{msg=JSON.parse(data)}catch{}
     if(!msg||typeof msg.t!=='string')return fail('Server je poslao neispravne podatke.')
     last=performance.now()
     if(msg.t==='error')return fail(typeof msg.message==='string'?msg.message:'Soba nije dostupna.')
     if(msg.t==='pong')return
     if(msg.t==='room'||msg.t==='start'){
       if(typeof msg.token!=='string'||!/^[\w-]{32}$/.test(msg.token)||
          ticket&&(ticket.code!==msg.code||ticket.token!==msg.token))return fail('Povratak u sobu nije uspeo.')
       ticket={t:'resume',code:msg.code,token:msg.token}
       delete msg.token
       clearTimeout(slow)
       if(attempts)event('restored',0,'Ponovo si povezan sa '+label+'.')
       attempts=0
     }
     if(!ticket)return fail('Server nije potvrdio mesto u sobi.')
     if(msg.t==='over')close(false)
     event('data',0,msg)
   }
 }
 function begin(data){
   close()
   active=new AbortController()
   const {signal}=active
   request=data;attempts=0
   opening=performance.now()+(online?100000:11000)
   if(online)slow=setTimeout(()=>{
     if(active&&!ticket)event('warn',0,'Server se pokreće. Posle pauze to može potrajati oko minut. Ostavi igru otvorenu.')
   },4500)
   function check(){
     if(!active)return
     if(!ticket&&performance.now()>=opening)return fail(offline)
     if(attempts&&performance.now()>=deadline)return fail('Veza je istekla. Vrati se u lobi.')
     if(!ws)return
     if(!ticket&&online&&ws.readyState===0)return
     if(performance.now()-last>(attempts?4500:10500))return retryLater(ws)
     if(ticket&&!attempts&&performance.now()-last>3000)write({t:'ping'})
   }
   function resume(){
     if(document.hidden)return
     if(!ws)dial()
     else check()
   }
   document.addEventListener('visibilitychange',resume,{signal})
   window.addEventListener('online',resume,{signal})
   window.addEventListener('pageshow',resume,{signal})
   pulse=setInterval(check,1500)
   dial()
 }
 return {begin,close,send:(id,msg)=>id===0&&!!ticket&&!attempts&&write(msg)}
}
