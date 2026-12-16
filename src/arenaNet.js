import {Peer} from 'peerjs'

// PeerJS Cloud brokers the connection. Player names, game state and inputs
// only go over the encrypted data channel, never in the peer ID or metadata.
// Keep the room code reachable by cached clients, but never allocate them
// a seat. v3 adds room transitions and authoritative stair heights.
const PREFIX='resava-d1-', LABEL='disaster-v3'
const incompatible=JSON.stringify({t:'room',version:LABEL,error:'Različite verzije igre. Osvežite igru na oba uređaja.'})
const SYMBOLS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>SYMBOLS[b&31]).join('')
// The largest recovery frame can include two breaches on every standing lot.
const MAX_PLAYERS=30, STATE_LIMIT=131072, INPUT_LIMIT=4096, HOLD=24000
const timeout='Nema odgovora servisa za sobe. Proveri vezu pa pokušaj ponovo.'
const missing='Soba nije dostupna. Proverite kod i vratite igru u prvi plan na oba telefona.'
const encoder=new TextEncoder()
const valid=m=>m!==null&&typeof m==='object'&&!Array.isArray(m)&&typeof m.t==='string'&&m.t.length>0&&m.t.length<=32
const fits=(s,n)=>typeof s==='string'&&s.length<=n&&(s.length<=n/3||encoder.encode(s).length<=n)

// PeerJS Cloud handles signaling. Use independent STUN hosts to discover
// routes between phones, even when local candidates aren't advertised.
const stun=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]

// Both peers prove knowledge of a random per-seat key. Only the original
// encrypted channel gets the key. Every reconnect uses two fresh nonces.
async function proofs(key,guest,host){
 const k=await crypto.subtle.importKey('raw',encoder.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return Promise.all(['host','guest'].map(async role=>{
   const bytes=await crypto.subtle.sign('HMAC',k,encoder.encode(role+guest+host))
   return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
 }))
}
function control(c,raw){
 if(!c?.open||c.dataChannel?.readyState!=='open')return false
 try{c.send(raw);return true}catch{return false}
}

// PeerJS raw forwards a single string unchanged. Some negotiated SCTP
// ceilings are smaller than a dense city frame. Only split host state,
// and only over the ordered reliable channel verified in track().
function state(c,raw){
 const limit=c.peerConnection?.sctp?.maxMessageSize||16384
 if(fits(raw,limit))return control(c,raw)
 const stride=Math.floor((limit-6)/(/[^\x00-\x7f]/.test(raw)?3:1))
 if(stride<2||Math.ceil(raw.length/(stride-1))>64)return false
 for(let i=0;i<raw.length;){
   let end=Math.min(i+stride,raw.length)
   if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--
   const tag=end===raw.length?'!last:':'!part:'
   if(!control(c,tag+raw.slice(i,end)))return false
   i=end
 }
 return true
}

export function arenaNet({event}){
 let peer=null,hosting=false,opening,reconnect,redial,session,retry
 // A reservation is not a live link. Anonymous recovery offers have no
 // player ID and must never see even a single broadcast before verification.
 const links=new Map(),held=new Map(),offers=new Set()
 function release(id){
   const seat=held.get(id)
   if(!seat)return
   clearTimeout(seat.timer)
   held.delete(id)
   return seat
 }
 function goodbye(link){
   // Allow the ordered channel to flush before PeerJS closes the connection.
   if(link.open&&link.seat&&control(link.c,'!bye')){
     setTimeout(()=>link.c.close(),250)
     return true
   }
   link.c.close()
   return false
 }
 function close(){
   const prev=peer
   peer=null
   session?.abort();session=null;retry=null
   clearTimeout(opening);clearTimeout(reconnect);clearTimeout(redial)
   const all=[...links.values(),...offers]
   links.clear();offers.clear()
   for(const id of held.keys())release(id)
   let flushing=false
   for(const link of all){
     clearTimeout(link.timer)
     if(goodbye(link))flushing=true
   }
   if(flushing)setTimeout(()=>prev?.destroy(),300)
   else prev?.destroy()
 }
 function fail(text){
   close()
   event('error',0,text)
 }
 function drop(id,notify=true){
   const link=links.get(id),seat=release(id)
   if(link){
     links.delete(id)
     clearTimeout(link.timer)
     if(notify)goodbye(link)
     else link.c.close()
   }
   if(link?.open||seat){
     if(!hosting)close()
     event('leave',id)
   }else if(link&&!hosting)retry?.()
 }
 function reserve(id,link){
   const seat=link.seat
   seat.until=Date.now()+HOLD
   held.set(id,seat)
   seat.timer=setTimeout(()=>{if(held.get(id)===seat)drop(id,false)},HOLD)
   if(!hosting){
     event('warn',0,'Veza je prekinuta. Čuvam mesto i vraćam te u partiju…')
     retry?.()
   }
 }
 function track(id,c,returning=false){
   const link={c,open:false,timer:0}
   if(id===null)offers.add(link)
   else links.set(id,link)
   const active=()=>id===null?offers.has(link):links.get(id)===link
   function lost(){
     if(!active())return
     clearTimeout(link.timer)
     if(id===null){offers.delete(link);c.close();return}
     if(!link.open){
       links.delete(id)
       c.close()
       if(!hosting)retry?.()
       return
     }
     if(!link.seat)return drop(id,false)
     links.delete(id)
     c.close()
     reserve(id,link)
   }
   function sendControl(raw){
     if(!control(c,raw))lost()
   }
   // Old and new transports can overlap if only one phone detected the
   // interruption. A verified replacement supersedes the old one atomically.
   function current(slot){
     const saved=held.get(slot)
     if(saved)return Date.now()<saved.until?saved:null
     const online=links.get(slot)
     return online?.open?online.seat:null
   }
   let stage='new',nonce,expected,target,partial='',parts=0
   async function authenticate(raw){
     if(typeof raw!=='string'||raw.length>110)return lost()
     if(hosting&&stage==='new'){
       const m=/^!return:([1-9]|[12][0-9]):([A-HJ-NP-Z2-9]{24})$/.exec(raw)
       if(!m)return lost()
       target=current(Number(m[1]))
       if(!target)return lost()
       stage='signing'
       const challenge=random(24)
       const [answer,proof]=await proofs(target.key,m[2],challenge)
       if(!active())return
       expected='!guest:'+proof;stage='verify'
       return sendControl('!host:'+challenge+':'+answer)
     }
     if(!hosting&&stage==='asking'){
       const m=/^!host:([A-HJ-NP-Z2-9]{24}):([0-9a-f]{64})$/.exec(raw)
       if(!m)return lost()
       stage='signing'
       const [answer,proof]=await proofs(target.key,nonce,m[1])
       if(!active())return
       if(answer!==m[2])return lost()
       expected='!ok';stage='verify'
       return sendControl('!guest:'+proof)
     }
     if(stage!=='verify'||raw!==expected)return lost()
     if(hosting){
       if(current(target.slot)!==target)return lost()
       id=target.slot
       const old=links.get(id)
       offers.delete(link)
       links.set(id,link)
       if(old){clearTimeout(old.timer);old.c.close()}
     }else if(current(0)!==target)return lost()
     release(id)
     clearTimeout(link.timer);link.timer=0
     link.seat={key:target.key,slot:target.slot}
     link.open=true
     if(hosting)sendControl('!ok')
     if(active())event('resumed',id)
   }
   link.timer=setTimeout(lost,returning?6500:hosting?26000:15500)
   c.on('error',lost)
   c.on('close',lost)
   c.on('iceStateChanged',state=>{
     if(!active()||!link.open)return
     if(state==='disconnected'){
       clearTimeout(link.timer)
       link.timer=setTimeout(lost,link.seat?3000:12000)
       if(!hosting)event('warn',0,'Veza sa domaćinom je nestabilna. Pokušavam ponovo…')
     }else if(state==='connected'||state==='completed'){
       if(link.timer&&!hosting)event('restored',0,'Direktna veza je obnovljena.')
       clearTimeout(link.timer);link.timer=0
     }else if(state==='failed'||state==='closed')lost()
   })
   c.on('open',()=>{
     if(!active()||link.open)return
     if(!c.dataChannel?.ordered||c.dataChannel.maxRetransmits!=null||c.dataChannel.maxPacketLifeTime!=null)return lost()
     if(!hosting)clearTimeout(redial)
     if(returning){
       if(hosting)return
       target=current(0)
       if(!target)return lost()
       stage='asking';nonce=random(24)
       return sendControl('!return:'+target.slot+':'+nonce)
     }
     clearTimeout(link.timer);link.timer=0
     if(hosting&&c.metadata?.recovery===1&&crypto.subtle){
       link.seat={key:random(32),slot:id}
       if(!control(c,'!seat:'+id+':'+link.seat.key))return lost()
     }
     link.open=true
     if(active())event('connect',id)
   })
   c.on('data',raw=>{
     if(!active())return
     if(returning&&!link.open)return void authenticate(raw).catch(lost)
     if(!link.open)return
     if(raw==='!bye')return drop(id,false)
     if(!hosting&&raw==='!full')return fail('Lobi je pun. Pokušaj kada se oslobodi mesto.')
     if(!fits(raw,hosting?INPUT_LIMIT:STATE_LIMIT))return drop(id)
     if(!hosting&&(raw.startsWith('!part:')||raw.startsWith('!last:'))){
       const last=raw.startsWith('!last:')
       if((last&&!parts)||raw.length===6||++parts>64||partial.length+raw.length-6>STATE_LIMIT)return drop(id)
       partial+=raw.slice(6)
       if(!last)return
       raw=partial;partial='';parts=0
       if(!fits(raw,STATE_LIMIT))return drop(id)
     }else if(parts)return drop(id)
     if(!hosting&&!link.seat&&crypto.subtle){
       const m=/^!seat:([1-9]|[12][0-9]):([A-HJ-NP-Z2-9]{32})$/.exec(raw)
       if(m){link.seat={slot:Number(m[1]),key:m[2]};return}
     }
     let msg
     try{msg=JSON.parse(raw)}catch{return drop(id)}
     if(!valid(msg))return drop(id)
     event('data',id,msg)
   })
 }
 function accept(c){
   if(!hosting||!c.reliable||c.serialization!=='raw'||typeof c.peer!=='string'||!c.peer.startsWith(PREFIX+'g-')){
     c.close();return
   }
   if(offers.size>=MAX_PLAYERS){c.close();return}
   // The old room validator displays its built-in version warning if the
   // reply contains no roster. Do this before both hello and recovery.
   if(c.label==='disaster-v1'||c.label==='disaster-v2')return refuse(c,incompatible)
   if(c.label!==LABEL){c.close();return}
   if(c.metadata?.recovery===2)return track(null,c,true)
   let id=1
   while(links.has(id)||held.has(id))id++
   if(id<MAX_PLAYERS)return track(id,c)
   refuse(c,'!full')
 }
 function refuse(c,raw){
   // A pending connection also occupies a slot. Don't leak over-capacity
   // offers that never actually open.
   const offer={c}
   offers.add(offer)
   function finish(){
     if(!offers.delete(offer))return
     clearTimeout(offer.timer)
     c.close()
   }
   offer.timer=setTimeout(finish,5000)
   c.on('close',finish)
   c.on('error',finish)
   c.on('open',()=>{if(offers.has(offer)){control(c,raw);setTimeout(finish,300)}})
 }
 function begin(host,code){
   close()
   hosting=host
   if(!host&&!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return fail('Unesi kod lobija od osam znakova.')
   if(typeof RTCPeerConnection!=='function')return fail('Ovaj pregledač ne podržava WebRTC. Probaj noviji pregledač.')
   session=new AbortController()
   const {signal}=session
   const config={iceServers:stun}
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
     if(p.disconnected||p.open===false){attemptPending=true;return}
     attemptPending=false;attempts++
     try{
       // Send one ordered JSON string per data message. The built-in JSON
       // serializer has a smaller per-message size limit.
       const returning=held.has(0)
       const metadata=crypto.subtle?{recovery:returning?2:1}:undefined
       const c=p.connect(PREFIX+code,{label:LABEL,reliable:true,serialization:'raw',metadata})
       if(!c)return retry(true)
       track(0,c,returning)
     }catch{retry()}
   }
   retry=(notFound=false)=>{
     if(!active()||host||links.get(0)?.open)return
     const link=links.get(0)
     if(link){links.delete(0);clearTimeout(link.timer);link.c.close()}
     clearTimeout(redial)
     if(held.has(0)){
       redial=setTimeout(dial,Math.min(2000,attempts*350))
       return
     }
     if((attempts>=2&&!notFound)||attempts>=3){
       if(notFound)return fail(missing)
       return fail('Direktna veza nije prošla. Osvežite igru na oba uređaja i proverite da imate istu verziju. Ako koristite Wi-Fi za goste, probajte glavnu mrežu.')
     }
     event('warn',0,notFound?'Čekam da se domaćin vrati u sobu…':'Ponavljam povezivanje. Ostavite igru otvorenu na oba telefona.')
     redial=setTimeout(dial,notFound?attempts*2400:850)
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
     try{p.reconnect()}catch{
       if(!links.size&&!held.size)fail(timeout)
       else reconnect=setTimeout(resume,2000)
     }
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
     // PeerJS can briefly retain an ID while the old signaling socket dies.
     // Established channels still work. Its disconnected event drives retries.
     if(error.type==='unavailable-id'){
       if(ready&&(links.size||held.size))return
       return fail('Kod je već zauzet. Napravi novi lobi.')
     }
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
   return hosting?state(link.c,raw):control(link.c,raw)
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
