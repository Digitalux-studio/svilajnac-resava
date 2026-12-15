import {Peer,util} from 'peerjs'

// PeerJS Cloud brokers the connection. Player names, game state and inputs
// only go over the encrypted data channel, never in the peer ID or metadata.
const PREFIX='resava-d1-', LABEL='disaster-v1'
const SYMBOLS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>SYMBOLS[b&31]).join('')
const MAX_PLAYERS=30, STATE_LIMIT=65536, INPUT_LIMIT=4096
const timeout='Veza nije uspostavljena. Proveri internet i pokušaj ponovo.'
const missing='Lobi nije pronađen. Proveri kod i da li je domaćin na vezi.'
const encoder=new TextEncoder()
const valid=m=>m!==null&&typeof m==='object'&&!Array.isArray(m)&&typeof m.t==='string'&&m.t.length>0&&m.t.length<=32
const fits=(s,n)=>typeof s==='string'&&s.length<=n&&(s.length<=n/3||encoder.encode(s).length<=n)

// Use the public PeerJS ICE endpoints included with the pinned client.
// Exclude unrelated STUN providers from its defaults.
const relay=util.defaultConfig.iceServers.filter(s=>[].concat(s.urls).every(url=>/^turn:.*\.turn\.peerjs\.com:3478$/.test(url)))
const iceServers=[...relay.map(s=>({urls:[].concat(s.urls).map(url=>url.replace(/^turn:/,'stun:'))})),...relay]

export function arenaNet({event}){
 let peer=null,hosting=false,opening,reconnect
 const links=new Map()
 function close(){
   const prev=peer
   peer=null
   clearTimeout(opening);clearTimeout(reconnect)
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
   if(!hosting)close()
   if(link.open)event('leave',id)
   else if(!hosting)event('error',0,timeout)
 }
 function track(id,c){
   const link={c,open:false,timer:0}
   links.set(id,link)
   const active=()=>links.get(id)===link
   const lost=()=>{if(active())drop(id)}
   link.timer=setTimeout(lost,18000)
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
 function begin(host,code){
   close()
   hosting=host
   if(!host&&!/^[A-Z2-9]{8}$/.test(code))return fail('Unesi kod lobija od osam znakova.')
   if(typeof RTCPeerConnection!=='function')return fail('Ovaj pregledač ne podržava WebRTC. Probaj noviji pregledač.')
   let p
   try{
     if(host)code=random(8)
     p=peer=new Peer(PREFIX+(host?code:'g-'+random(20)),{
       secure:true,debug:0,config:{iceServers},referrerPolicy:'no-referrer'
     })
   }catch{return fail('Pregledač ne može da otvori mrežnu vezu.')}
   let ready=false,tries=0
   const active=()=>peer===p
   opening=setTimeout(()=>{if(active())fail(timeout)},18000)
   p.on('connection',c=>active()?accept(c):c.close())
   p.on('call',call=>call.close())
   p.on('open',()=>{
     if(!active())return
     clearTimeout(opening);clearTimeout(reconnect);tries=0
     if(ready)return
     ready=true
     if(host)return event('ready',0,code)
     try{
       // The built-in JSON codec rejects packets >= 16,300 bytes. Frame
       // JSON as a single ordered string instead, with a bound before parse.
       const c=p.connect(PREFIX+code,{label:LABEL,reliable:true,serialization:'raw'})
       if(!c)return fail(missing)
       track(0,c)
     }catch{fail(timeout)}
   })
   p.on('disconnected',()=>{
     if(!active())return
     if(!ready)return fail(timeout)
     if(!tries)event('warn',0,'Prekinuta je veza sa servisom za lobi. Obnavljam vezu…')
     clearTimeout(reconnect)
     reconnect=setTimeout(()=>{
       if(!active()||!p.disconnected)return
       try{p.reconnect()}catch{fail(timeout)}
     },Math.min(15000,1000*2**Math.min(tries++,4)))
   })
   p.on('error',error=>{
     if(!active())return
     if(error.type==='peer-unavailable'){
       if(!host&&!links.get(0)?.open)fail(missing)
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
