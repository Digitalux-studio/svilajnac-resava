// Only the game shipped by the mini-server uses this transport. A pasted URL
// can never redirect a socket or a private resume key to a different origin.
export function arenaSocket({event}){
 const version=document.body.dataset.release
 const url=new URL('/match',location.href)
 url.protocol=location.protocol==='https:'?'wss:':'ws:'
 let ws,request,ticket,active,retry,pulse,last,deadline,attempts
 function write(msg){
   if(ws?.readyState!==1||ws.bufferedAmount>65536||msg.t==='move'&&ws.bufferedAmount>8192)return false
   try{ws.send(JSON.stringify(msg));return true}catch{return false}
 }
 function close(intentional=true){
   const old=ws
   if(intentional&&ticket)write({t:'leave'})
   ws=null;ticket=request=null
   clearTimeout(retry);clearInterval(pulse)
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
   if(!ticket)return fail('Mini-server ne odgovara. Proveri adresu i da li je server pokrenut.')
   if(!attempts){
     deadline=performance.now()+24000
     event('warn',0,'Obnavljam vezu sa mini-serverom…')
   }
   if(performance.now()>=deadline)return fail('Veza sa mini-serverom je prekinuta. Proveri mrežu i vrati se u lobi.')
   retry=setTimeout(dial,Math.min(2200,300*2**Math.min(attempts++,3)))
 }
 function dial(){
   if(!active||ws)return
   clearTimeout(retry)
   last=performance.now()
   let conn
   try{conn=ws=new WebSocket(url)}catch{return fail('Pregledač ne može da otvori vezu sa mini-serverom.')}
   conn.onclose=()=>retryLater(conn)
   conn.onopen=()=>{
     if(ws===conn&&!write({...(ticket||request),version}))retryLater(conn)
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
       if(attempts)event('restored',0,'Ponovo si povezan sa mini-serverom.')
       attempts=0
     }
     if(!ticket)return fail('Mini-server nije potvrdio mesto u sobi.')
     if(msg.t==='over')close(false)
     event('data',0,msg)
   }
 }
 function begin(data){
   close()
   active=new AbortController()
   const {signal}=active
   request=data;attempts=0
   function check(){
     if(!active)return
     if(attempts&&performance.now()>=deadline)return fail('Veza je istekla. Vrati se u lobi.')
     if(!ws)return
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
