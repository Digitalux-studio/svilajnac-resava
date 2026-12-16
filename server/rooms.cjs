'use strict'

const {randomBytes}=require('node:crypto')
const {performance}=require('node:perf_hooks')

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode=()=>Array.from(randomBytes(8),b=>alphabet[b&31]).join('')
const validName=name=>typeof name==='string'&&name.length<=18&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(name)
const unavailable='Soba nije dostupna. Proveri kod i adresu servera.'
const failed='Server nije mogao da nastavi partiju. Napravite novu sobu.'
const graceMs=25000, lobbyIdleMs=20*60*1000

// Each instance owns one match. Socket ownership is separate from the slot so
// a short network change need not replace the player's character with a bot.
function createRooms({createMatch,air,cars,version,roomCode,onEnd}){
  const clients=new Set()
  let room=null,stopped=false,nextSweep=0

  function detach(c){
    clients.delete(c)
    const p=c.player
    c.player=null
    if(p?.client===c){
      p.client=null
      p.until=performance.now()+graceMs
    }
  }
  function disconnect(c,message='',hard=false){
    detach(c)
    if(hard||c.ws.readyState!==1)return c.ws.terminate()
    if(message)c.ws.send(JSON.stringify({t:'error',message}))
    c.ws.close(message?1008:1000)
  }
  function end(message){
    const old=room
    room=null
    if(!old)return
    for(const p of old.players.values())if(p.client)disconnect(p.client,message)
    onEnd?.()
  }
  function send(c,raw,replaceable=false){
    if(!c)return
    const ws=c.ws
    if(ws.readyState!==1||ws.bufferedAmount>262144)return disconnect(c,'',true)
    if(replaceable&&ws.bufferedAmount>32768)return
    ws.send(raw)
  }
  function announce(one){
    const {code,long,players,match}=room
    // Never serialize the internal player object. Each recipient gets only
    // their own resume credential, even when the roster is broadcast.
    const roster=Array.from(players.values(),({id,name,team})=>({id,name,team}))
    for(const p of one?[one]:players.values())if(p.client){
      send(p.client,JSON.stringify({t:match?'start':'room',id:p.id,code,long,players:roster,token:p.token}))
    }
  }
  function remove(p){
    if(!room||room.players.get(p.id)!==p)return
    room.players.delete(p.id)
    if(!room.players.size)return end()
    if(room.match){
      room.match.leave(p.id)
    }else if(!p.id){
      end('Domaćin je zatvorio sobu.')
    }else announce()
  }
  function count(team){
    let n=0
    for(const p of room.players.values())if(p.team===team)n++
    return n
  }
  function handshake(c,m,now){
    if(m.version!==version)return disconnect(c,'Verzije igre i servera se razlikuju. Osveži igru na adresi servera.')
    if(m.t==='resume'){
      if(!room||m.code!==room.code)return disconnect(c,unavailable)
      const p=Array.from(room.players.values()).find(p=>p.token===m.token)
      if(!p||(!p.client&&p.until<=now))return disconnect(c,'Isteklo je vreme za povratak. Uđi u novu sobu.')
      // A new network may be usable before the old socket times out.
      if(p.client)disconnect(p.client,'Veza je nastavljena na drugom uređaju.')
      p.client=c
      c.player=p
      announce(p)
      if(room.latest){
        // Resume may skip any number of deltas. Send one direct baseline
        // without advancing the room sequence for the other players.
        const city=room.match?.structures
        if(city){
          const latest=JSON.parse(room.latest)
          latest.props=city.snapshot()
          send(c,JSON.stringify(latest))
        }else send(c,room.latest)
      }
      return
    }
    if(!validName(m.name))return disconnect(c,'Unesi ispravan nadimak do 18 znakova.')
    if(m.t==='host'&&typeof m.long==='boolean'){
      if(room)return disconnect(c,'Server već ima sobu. Pridruži se pomoću koda ili sačekaj kraj partije.')
      room={code:roomCode??newCode(),long:m.long,players:new Map(),changed:now,match:null,latest:null}
    }else if(m.t==='join'){
      if(!room||m.code!==room.code)return disconnect(c,unavailable)
      if(room.match)return disconnect(c,'Partija je već počela. Sačekaj sledeću sobu.')
      if(room.players.size>=30)return disconnect(c,'Soba je puna.')
    }else return disconnect(c,'Neispravan zahtev za sobu.')
    let id=0
    while(room.players.has(id))id++
    const team=count(0)<=count(1)?0:1
    const p={id,name:m.name,team,token:randomBytes(24).toString('base64url'),client:c}
    c.player=p
    room.players.set(id,p)
    room.changed=now
    announce()
  }
  function publish(){
    const snap=room.match.snapshot()
    room.latest=JSON.stringify(snap)
    for(const p of room.players.values())send(p.client,room.latest,snap.t==='snap')
    if(snap.t==='over')end()
  }
  function receive(c,m,now){
    const p=c.player
    if(!p)return handshake(c,m,now)
    // Web browsers handle protocol pings internally, so the lobby also
    // checks that it can still receive application data from this server.
    if(m.t==='ping'){
      if(now>=c.pongAt){
        c.pongAt=now+1000
        send(c,'{"t":"pong"}')
      }
      return
    }
    if(m.t==='leave'){
      disconnect(c)
      return remove(p)
    }
    if(room.match){
      if(m.t==='move')room.match.input(p.id,m)
      return
    }
    if(m.t==='team'&&(m.team===0||m.team===1)&&p.team!==m.team&&count(m.team)<15){
      // Permit quick corrections, but bound sustained roster broadcasts.
      if(c.teamAt>now+300)return
      c.teamAt=Math.max(now,c.teamAt)+150
      p.team=m.team
      room.changed=now
      announce()
    }else if(m.t==='start'&&p.id===0){
      const players=Array.from(room.players.values(),({id,team})=>({id,team}))
      room.match=createMatch({long:room.long,players,air,cars})
      room.previous=now
      room.half=false
      announce()
      publish()
    }
  }
  function accept(ws,{hello}={}){
    const now=performance.now()
    const c={ws,joined:now,alive:now,ping:now,pongAt:0,credit:90,paid:now,teamAt:0,player:null}
    ws.on('error',()=>{if(clients.has(c))disconnect(c,'',true)})
    if(stopped||clients.size>=64)return disconnect(c,'Server je zauzet. Pokušaj ponovo.')
    clients.add(c)
    ws.once('close',()=>detach(c))
    ws.on('pong',()=>{c.alive=performance.now()})
    ws.on('message',(raw,binary)=>{
      if(!clients.has(c))return
      const now=performance.now()
      // A player normally sends 20 inputs/sec. Allow short bursts after stalls.
      c.credit=Math.min(90,c.credit+(now-c.paid)*.045)-1
      c.paid=now
      if(c.credit<0)return disconnect(c,'Previše poruka. Pokušaj ponovo.')
      if(binary||raw.length>4096)return disconnect(c,'Neispravna poruka.')
      let m
      try{m=JSON.parse(raw.toString())}catch{}
      if(!m||typeof m.t!=='string'||m.t.length>32)return disconnect(c,'Neispravna poruka.')
      try{receive(c,m,now)}catch{end(failed)}
    })
    // The public listener already consumed the first frame to route this socket.
    if(hello)receive(c,hello,now)
  }
  function sweep(now){
    for(const c of clients){
      if(!c.player&&now-c.joined>10000)disconnect(c,'Isteklo je vreme za prijavu.')
      else if(now-c.alive>25000||c.ws.readyState!==1)disconnect(c,'',true)
      else if(now-c.ping>=8000){c.ping=now;c.ws.ping()}
    }
    if(!room)return
    if(!room.match&&now-room.changed>=lobbyIdleMs)return end('Soba je zatvorena zbog neaktivnosti.')
    for(const p of room.players.values())if(!p.client&&p.until<=now)remove(p)
  }
  const timer=setInterval(()=>{
    const now=performance.now()
    try{
      if(now>=nextSweep){nextSweep=now+1000;sweep(now)}
      if(!room?.match)return
      room.match.step((now-room.previous)/1000)
      room.previous=now
      room.half=!room.half
      if(!room.half)publish()
    }catch{end(failed)}
  },50)
  timer.unref()
  function close(){
    if(stopped)return
    stopped=true
    clearInterval(timer)
    end('Server je ugašen.')
    for(const c of clients)disconnect(c,'Server je ugašen.')
  }
  return {accept,close}
}

module.exports={createRooms,newCode}
