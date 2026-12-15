import {Peer} from 'peerjs'

// PeerJS Cloud brokers the connection. Player names, game state and inputs
// only go over the encrypted data channel, never in the peer ID or metadata.
const PREFIX='resava-d1-', LABEL='disaster-v1'
const SYMBOLS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>SYMBOLS[b&31]).join('')
const MAX_PLAYERS=30, STATE_LIMIT=65536, INPUT_LIMIT=4096
const timeout='Nema odgovora servisa za sobe. Proveri vezu pa pokušaj ponovo.'
const missing='Soba nije dostupna. Proverite kod i vratite igru u prvi plan na oba telefona.'
const encoder=new TextEncoder()
const valid=m=>m!==null&&typeof m==='object'&&!Array.isArray(m)&&typeof m.t==='string'&&m.t.length>0&&m.t.length<=32
const fits=(s,n)=>typeof s==='string'&&s.length<=n&&(s.length<=n/3||encoder.encode(s).length<=n)

// PeerJS Cloud still handles signaling, but its old TURN hosts were retired.
// Keep direct connections working independently of the optional relay.
const stun=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.relay.metered.ca:80'}]
async function configuration(signal){
 if(location.protocol!=='https:')return stun
 const controller=new AbortController(),cancel=()=>controller.abort()
 const timer=setTimeout(cancel,5200)
 signal.addEventListener('abort',cancel,{once:true})
 try{
   const res=await fetch('/api/ice',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
     referrerPolicy:'origin',signal:controller.signal,headers:{'X-Resava-Game':'disaster'}})
   if(!res.ok)return stun
   const {iceServers}=await res.json()
   if(!Array.isArray(iceServers))return stun
   const turn=iceServers.filter(s=>typeof s?.username==='string'&&typeof s.credential==='string'&&
     typeof s.urls==='string'&&/^turns?:[\w.-]+:\d+(?:\?transport=(tcp|udp))?$/i.test(s.urls))
   return [...stun,...turn.slice(0,6)]
 }catch{return stun}
 finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}

export function arenaNet({event}){
 let peer=null,hosting=false,opening,reconnect,redial,session,retry
 const links=new Map()
 function close(){
   const prev=peer
   peer=null
   session?.abort();session=null;retry=null
   clearTimeout(opening);clearTimeout(reconnect);clearTimeout(redial)
   for(const link of links.values())clearTimeout(link.timer)
   links.clear()
   prev?.destroy()
 }
 function fail(text){
   close()
   event('error',0,text)
 }
 function drop(id){
   const link=links.get(id)
   if(!link)return
   links.delete(id)
   clearTimeout(link.timer)
   link.c.close()
   if(link.open){
     if(!hosting)close()
     event('leave',id)
   }else if(!hosting)retry?.()
 }
 function track(id,c){
   const link={c,open:false,timer:0}
   links.set(id,link)
   const active=()=>links.get(id)===link
   const lost=()=>{if(active())drop(id)}
   link.timer=setTimeout(lost,hosting?26000:15500)
   c.on('error',lost)
   c.on('close',lost)
   c.on('iceStateChanged',state=>{
     if(!active()||!link.open)return
     if(state==='disconnected'){
       clearTimeout(link.timer)
       link.timer=setTimeout(lost,12000)
       if(!hosting)event('warn',0,'Veza sa domaćinom je nestabilna. Pokušavam ponovo…')
     }else if(state==='connected'||state==='completed')clearTimeout(link.timer)
   })
   c.on('open',()=>{
     if(!active())return
     if(!c.dataChannel.ordered||c.dataChannel.maxRetransmits!=null||c.dataChannel.maxPacketLifeTime!=null)return lost()
     if(!hosting)clearTimeout(redial)
     clearTimeout(link.timer)
     link.open=true
     event('connect',id)
   })
   c.on('data',raw=>{
     if(!active()||!link.open)return
     if(!hosting&&raw==='!full')return fail('Lobi je pun. Pokušaj kada se oslobodi mesto.')
     if(!fits(raw,hosting?INPUT_LIMIT:STATE_LIMIT))return lost()
     let msg
     try{msg=JSON.parse(raw)}catch{return lost()}
     if(!valid(msg))return lost()
     event('data',id,msg)
   })
 }
 function accept(c){
   if(!hosting||c.label!==LABEL||!c.reliable||c.serialization!=='raw'||!c.peer.startsWith(PREFIX+'g-')){
     c.close();return
   }
   let id=1
   while(links.has(id))id++
   if(id<MAX_PLAYERS)return track(id,c)
   // A pending connection also occupies a slot. Don't leak over-capacity
   // offers that never actually open.
   const timer=setTimeout(()=>c.close(),5000)
   c.on('close',()=>clearTimeout(timer))
   c.on('error',()=>c.close())
   c.on('open',()=>{c.send('!full');setTimeout(()=>c.close(),300)})
 }
 async function begin(host,code){
   close()
   hosting=host
   if(!host&&!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return fail('Unesi kod lobija od osam znakova.')
   if(typeof RTCPeerConnection!=='function')return fail('Ovaj pregledač ne podržava WebRTC. Probaj noviji pregledač.')
   session=new AbortController()
   const {signal}=session
   const config={iceServers:await configuration(signal)}
   if(signal.aborted)return
   let p
   try{
     if(host)code=random(8)
     p=peer=new Peer(PREFIX+(host?code:'g-'+random(20)),{
       secure:true,debug:0,config,referrerPolicy:'no-referrer'
     })
   }catch{return fail('Pregledač ne može da otvori mrežnu vezu.')}
   let ready=false,tries=0,attempts=0,attemptPending=false
   const active=()=>peer===p&&!signal.aborted
   opening=setTimeout(()=>{if(active())fail(timeout)},18000)
   p.on('connection',c=>active()?accept(c):c.close())
   p.on('call',call=>call.close())
   function dial(){
     if(!active()||host||links.has(0))return
     if(p.disconnected){attemptPending=true;return}
     attemptPending=false;attempts++
     try{
       // Send one ordered JSON string per data message. The built-in JSON
       // serializer has a smaller per-message size limit.
       const c=p.connect(PREFIX+code,{label:LABEL,reliable:true,serialization:'raw'})
       if(!c)return retry(true)
       track(0,c)
     }catch{retry()}
   }
   retry=(notFound=false)=>{
     if(!active()||host||links.get(0)?.open)return
     const link=links.get(0)
     if(link){links.delete(0);clearTimeout(link.timer);link.c.close()}
     clearTimeout(redial)
     if((attempts>=2&&!notFound)||attempts>=3){
       if(notFound)return fail(missing)
       return fail(config.iceServers.length>stun.length?
         'Telefoni se nisu povezali ni preko releja. Držite obe igre otvorene i pokušajte ponovo.':
         'Direktna veza nije prošla, a relej nije dostupan. Držite obe igre otvorene i proverite da li Wi-Fi dozvoljava povezivanje uređaja.')
     }
     event('warn',0,notFound?'Čekam da se domaćin vrati u sobu…':'Ponavljam povezivanje. Ostavite igru otvorenu na oba telefona.')
     redial=setTimeout(async()=>{
       if(!notFound&&config.iceServers.length===stun.length)config.iceServers=await configuration(signal)
       dial()
     },notFound?attempts*2400:850)
   }
   p.on('open',()=>{
     if(!active())return
     clearTimeout(opening);clearTimeout(reconnect);tries=0
     if(ready){
       event('restored',0,'Veza sa servisom za sobe je obnovljena.')
       if(attemptPending)dial()
       return
     }
     ready=true
     if(host)return event('ready',0,code)
     dial()
   })
   function resume(){
     if(!active()||document.hidden||!ready||p.destroyed||!p.disconnected)return
     clearTimeout(reconnect)
     try{p.reconnect()}catch{if(!links.size)fail(timeout)}
   }
   document.addEventListener('visibilitychange',resume,{signal})
   window.addEventListener('online',resume,{signal})
   window.addEventListener('pageshow',resume,{signal})
   p.on('disconnected',()=>{
     if(!active())return
     if(!ready)return fail(timeout)
     if(!tries)event('warn',0,'Prekinuta je veza sa servisom za lobi. Obnavljam vezu…')
     clearTimeout(reconnect)
     if(!host&&!links.get(0)?.open&&tries>4)return fail(timeout)
     reconnect=setTimeout(resume,Math.min(12000,1000*2**Math.min(tries++,4)))
   })
   p.on('error',error=>{
     if(!active())return
     if(error.type==='peer-unavailable'){
       if(!host&&!links.get(0)?.open)retry(true)
       return
     }
     if(error.type==='unavailable-id')return fail('Kod je već zauzet. Napravi novi lobi.')
     if(error.type==='browser-incompatible')return fail('Pregledač ne podržava mrežnu igru.')
     // A single ICE failure must not tear down the other players.
     if(ready&&error.type==='webrtc')return
     if(ready&&['network','socket-error','socket-closed','server-error','disconnected'].includes(error.type))return
     fail('Servis za lobi nije dostupan. Pokušaj ponovo.')
   })
   p.on('close',()=>{if(active())fail('Veza sa servisom za lobi je prekinuta.')})
 }
 function encode(msg){
   if(!valid(msg))return null
   let raw
   try{raw=JSON.stringify(msg)}catch{return null}
   return fits(raw,hosting?STATE_LIMIT:INPUT_LIMIT)?raw:null
 }
 function write(link,raw,snapshot){
   if(!link?.open||!link.c.open||!raw)return false
   const dc=link.c.dataChannel
   if(!dc||dc.readyState!=='open')return false
   // Backpressure is per guest. A slow phone skips old snapshots without
   // making other players wait. Keep capacity for reliable lobby messages.
   if(dc.bufferedAmount>262144||link.c.bufferSize>0)return false
   if(snapshot&&dc.bufferedAmount>32768)return false
   link.c.send(raw)
   return true
 }
 return {
   host:()=>begin(true),
   join:code=>begin(false,String(code??'').trim().toUpperCase()),
   send:(id,msg)=>write(links.get(id),encode(msg),msg?.t==='snap'),
   broadcast(msg){
     const raw=encode(msg)
     if(raw)for(const link of links.values())write(link,raw,msg.t==='snap')
   },
   drop,close
 }
}
