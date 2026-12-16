import {arenaLobby} from './arenaLobby.js'
import {createMatch,field,kits,sides,canEquip,letter,driveBudget} from './arenaRules.js'
import {droneSpace} from './droneSpace.js'
import {aimRay,sceneImpact,span,cellCost} from './combatPulse.js'
import {ORION,syncOrbs} from './orion27.js'
import {createStructures} from './destruction26.js'
import {readFloors28,readPorches28} from './onlineFloors28.js'
import {nearHinge28} from './occupancy28.js'
import {park} from './drive5.js'

const {hypot,max,min,sin,cos,round}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const fixed=x=>round(x*1000)/1000
const stamp=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const title=z=>letter(z.id)+' · '+z.name
const shape=(a,n,k)=>Array.isArray(a)&&a.length===n&&a.every(v=>Array.isArray(v)&&v.length>=k&&v.length<=k+4&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e6))
function valid(m,s){
 return Number.isInteger(m.seq)&&m.seq>s.seq&&Number.isInteger(m.left)&&m.left>=0&&m.left<=1800&&
   [null,-1,0,1].includes(m.winner)&&Array.isArray(m.kills)&&m.kills.length===2&&m.kills.every(Number.isInteger)&&
   shape(m.p,30,17)&&m.p.every(v=>Number.isInteger(v[0])&&v[0]>=0&&v[0]<60&&Number.isInteger(v[9])&&kits[v[9]]&&[0,1].includes(v[14])&&Math.abs(v[1])+Math.abs(v[2])<10000)&&
   shape(m.d,20,5)&&shape(m.z,s.zones.length,4)&&m.z.every(z=>[0,1].includes(z[0]))&&
   (!m.orbs||m.orbs.length<=60&&shape(m.orbs,m.orbs.length,8)&&m.orbs.every(v=>[0,1].includes(v[1])))&&
   shape(m.c,s.fleet.length,5)&&Array.isArray(m.fx)&&m.fx.length<=48&&shape(m.fx,m.fx.length,7)&&m.fx.every(v=>[0,1].includes(v[0]))
}
function differentLevel(inside,room){
 if(!inside||!room)return !!inside!==!!room
 if(inside.id!==room.id||Math.abs(inside.height-room.height)>1.45)return true
 // On a landing, prediction may cross the half-flight before the next
 // network frame. Once off the stairs the wing must also match.
 return !inside.onStair&&!room.onStair&&(inside.floor!==room.floor||inside.wing!==room.wing)
}
function relocate(g,x,z,yaw,room){
 if(g.driving)park(g.driving)
 g.driving=null;g.touchDrive21=null;g.onFootSpeed=g.lift=g.jump=g.roll=g.orbit=g.orbitY=0
 Object.assign(g.p,{x,z,angle:yaw,y:1.68+(room?.height||0),pitch:0})
 g.human.setEnabled(true);g.solids.sync(x,z)
 if(room)g.walk28?.restore(room)
 else g.walk28?.reset()
 g.syncPlayer();g.world.step();g.emit('travel',g.p)
}
export function arena({g,start,solo,notice,paused}){
 let s,match,timer,previous,heard,lastShot,chosen,requestUntil
 const lobby=(window.resavaParty?.attach||arenaLobby)({solo,begin,receive,leavePlayer:id=>match?.leave(id),fail,notice})
 const hud=document.getElementById('hud'),radar=hud.querySelector('#radar button')
 const ribbon=document.createElement('div')
 ribbon.id='channels23';ribbon.hidden=true;hud.append(ribbon)
 const radarLabel=radar.getAttribute('aria-label')
 function stop(){
   clearInterval(timer);match=null;s=null;lobby.leave()
   ribbon.hidden=true;hud.classList.remove('fallen23')
   radar.setAttribute('aria-label',radarLabel)
 }
 function fail(reason){
   if(!s||g.finished)return
   clearInterval(timer);s.result='Veza je prekinuta';s.summary=reason
   g.finish(false)
 }
 function begin({id,players,long,dedicated=false}){
   start()
   const air=droneSpace(g),zones=field(long,air)
   const team=players.find(v=>v.id===id).team
   const units=[]
   s=g.disaster={online:true,dedicated,id,team,long,p:g.p,zones,air,seq:0,life:0,kit:0,shield:40,dead:0,kills:[0,0],
     left:long?1800:900,goal:null,focus:-1,vehicles:[],units,actors:units,targets:[],bolts:[],kitName:kits[0][0],
     structures:null,
     fleet:g.cars.map(c=>({driver:-1,x:c.x,z:c.z})),clear:stop,tick,select,cycle,
     available:i=>s.fleet[i].driver<0&&s.fleet[i].damage<1,waiting:true}
   s.remote=new Map()
   g.foes=Array.from({length:20},(_,i)=>({i,team:i%2,drone:true,life:0,burn:0,y:5,x:0,z:0}))
   radar.setAttribute('aria-label','Sledeća zona')
   ribbon.replaceChildren(...zones.map(z=>{
     const marker=document.createElement('span')
     marker.textContent=letter(z.id);marker.title=z.name
     return marker
   }))
   ribbon.hidden=false
   if(!id&&!dedicated)match=createMatch({long,players,air,cars:g.cars})
   previous=heard=performance.now();lastShot=chosen=null;requestUntil=0
   if(match)publish()
   if(!s)return
   timer=setInterval(network,50)
   notice(sides[team]+'  ·  '+(long?'Cela frekvencija':'Prvi prenos')+'  ·  Zauzmi sve zone',4)
 }
 function send(){
   if(!s.life||g.finished||!g.hp)return
   const p=g.p,i=g.cars.indexOf(g.driving)
   const active=!paused()&&!document.hidden
   const hold=!!(active&&s.authority&&(g.held.fire||g.held.KeyQ))
   let fire=lastShot
   if(hold&&!fire)fire=direction()
   if(!fire)s.assist=false
   const reload=!!(s.authority&&g.reload>0&&!s.charging&&!s.reloadSent)
   if(reload)s.reloadSent=true
   if(!g.reload)s.reloadSent=false
   const m={t:'move',life:s.life,x:fixed(p.x),z:fixed(p.z),y:fixed(p.y),a:fixed(p.angle),
     c:i,k:chosen??s.kit,active,fire,hold,reload}
   const walk=g.walk28,entry=walk?.focus
   const building=walk?.inside?.id??walk?.hint??(entry?.door&&nearHinge28(entry.door,p)?entry.item.id:null)
   if(i<0&&building!=null)m.b=building
   if(s.repairCity||s.structures?.missing)m.repairCity=true
   // A driver can step out between a collision and this 20 Hz send.
   // Send the final contact with the release, never on the next entry.
   for(let j=0;j<g.cars.length;j++){
     const car=g.cars[j],hit=car.collision27
     if(!hit)continue
     if(j===i)Object.assign(m,hit)
     else if(i<0)Object.assign(m,hit,{exitCar:j})
     car.collision27=null
   }
   lastShot=null
   if(match)match.input(0,m)
   else lobby.send(0,m)
 }
 function network(){
   if(!s||g.finished)return
   const now=performance.now()
   if(!match&&now-heard>38000){
     lobby.leave()
     fail((s.dedicated?'Server':'Domaćin')+' ne odgovara. Vrati se u lobi.')
     return
   }
   send()
   if(match){
     match.step((now-previous)/1000);previous=now
     s.half=!s.half
     if(!s.half)publish()
   }
 }
 function publish(){
   const m=match.snapshot()
   lobby.broadcast(m,match.structures.snapshot)
   consume(m)
 }
 function receive(id,m){
   if(!s||g.finished)return
   if(match){if(id>0&&id<30&&m.t==='move')match.input(id,m)}
   else if(id===0){
     if(m.t==='start')s.resuming=true
     else if(valid(m,s))consume(m)
     // A fast reconnect can repeat the last player frame with newer glass.
     // Restore only the city, without replaying that frame's effects.
     else if(s.resuming&&m.t==='snap'&&m.seq===s.seq&&s.structures&&Array.isArray(m.props))restoreCity(m.props)
   }
 }
 function restoreCity(props,first=false){
   s.repairCity=!s.structures.restore(props,first||!!s.resuming||!!s.repairCity)
   s.resuming=false
   if(!s.repairCity)g.syncStructures(s.structures)
 }
 function consume(m){
   const me=m.p.find(v=>v[0]===s.id)
   if(!me)return
   const rooms=readFloors28(m)
   if(rooms===false)return
   const porches=readPorches28(m,rooms)
   if(porches===false)return
   heard=performance.now();s.seq=m.seq;s.left=m.left;s.kills=m.kills;s.waiting=false
   const first=!s.life
   if(Array.isArray(m.props)){
     if(!s.structures){
       s.structures=createStructures()
       s.air=s.air.withDamage(s.structures)
     }
     // Rebuild earlier damage silently when joining an active room.
     restoreCity(m.props,first)
     // Rejoining combines the last player frame with a fresh city image.
     // A floor may have disappeared in between those two snapshots.
     if(rooms)for(const [seat,id] of m.rooms28){
       if(!s.structures.hp[id])rooms[seat]=undefined
     }
   }else s.repairCity=true
   for(const z of s.zones){
     const [owner,progress,both,hp]=m.z[z.id]
     if(owner!==z.owner){
       notice((owner===s.team?'Preuzeto  ·  ':'Izgubljeno  ·  ')+title(z))
       if(owner===s.team){g.play('checkpoint');if(s.focus===z.id)s.focus=-1}
     }
     Object.assign(z,{owner,progress:progress/100,attacker:progress?1-owner:-1,contested:!!both,hp})
   }
   for(const [i,d] of g.foes.entries()){
     const [x,z,y,life,cycle]=m.d[i]
     if(!first&&!life&&d.life)g.emit('burst',d)
     if(life<d.life)d.burn=.15
     if(d.cycle!==cycle)s.air.place(d,x,z)
     Object.assign(d,{tx:x,tz:z,y,life,cycle})
   }
   s.units.length=0
   for(const [id,x,z,yaw,hp,shield,car,life,,kit,,,flash,immune,team] of m.p){
     if(id===s.id)continue
     let u=s.remote.get(id)
     if(!u){u={id,team,x,z};s.remote.set(id,u)}
     const speed=min(9,hypot(x-u.x,z-u.z)*8)
     const room=rooms?.[id]
     const approach=porches?.[id]
     const porch28=approach!=null&&s.structures?.hp[approach]?approach:null
     const ty=1.28+(room?.height??s.structures?.lift(x,z)??0)
     if(u.life!==life||!hp||distance(u,{x,z})>9||Math.abs(u.y-ty)>1.45){u.x=x;u.z=z;u.y=ty}
     if(!room)u.y=ty
     Object.assign(u,{tx:x,tz:z,ty,room28:room,porch28,yaw,hp,shield,kit,immune,speed,life,flash,driving:car>=0})
     s.structures?.occupants?.set(u,hp?room:null,null,porch28)
     s.units.push(u)
   }
   if(s.remote.size!==s.units.length)for(const [id,u] of s.remote)if(!s.units.includes(u)){
     s.structures?.occupants?.set(u,null)
     s.remote.delete(id)
   }
   s.targets=s.units.concat(g.foes)
   const [,x,z,yaw,hp,shield,car,life,dead,kit,points,tags]=me
   const room=rooms?.[s.id]
   const kills=me[15],deaths=me[16]
   hud.classList.toggle('fallen23',!hp)
   if(s.life!==life){
     relocate(g,x,z,yaw,room);g.charge=12;g.cool=g.reload=0;g.tap=false
     s.life=life;s.fired=0;s.pressed=false;s.mismatch=null;chosen=null;lastShot=null
     if(!first)notice('Ponovo u igri  ·  Štit je obnovljen')
   }else if(!hp&&g.hp){
     s.mismatch=null;relocate(g,x,z,yaw,room);g.emit('burst',g.p)
   }else if(!hp&&g.walk28?.inside&&!room&&!s.structures?.hp[g.walk28.inside.id]){
     // The regular movement controller is paused during a respawn.
     relocate(g,x,z,yaw)
   }else if(hp){
     // Short grace period for a seat request in flight. Repair a denied claim
     // or a stale movement estimate without rewinding every normal network step.
     const local=g.cars.indexOf(g.driving)
     // Allow for centimetre rounding at the room's travel limit. A seat
     // change gets its own grace period even after a stalled position.
     const inside=g.walk28?.inside
     // An intact lot remains solid to traffic. Use the authoritative floor
     // instead of that outdoor obstruction test for people on the stairs.
     const wrongFloor=car<0&&((m.correct28&(1<<s.id))||differentLevel(inside,room)||
       !inside&&!room&&s.structures?.blocked(g.p.x,g.p.z,0))
     if(local!==car||distance(g.p,{x,z})>(car<0?6:driveBudget-.01)||wrongFloor){
       if(!s.mismatch||s.mismatch.local!==local||s.mismatch.car!==car)s.mismatch={local,car,at:heard}
       if(heard-s.mismatch.at>470){
         relocate(g,x,z,yaw,room)
         // Enter copies the vehicle pose to the player. Restore both the
         // vehicle and its collider first or stale prediction wins forever.
         const c=g.cars[car],row=m.c[car]
         if(c&&row?.[3]===s.id&&row[4]<1){
           if(local!==car)park(c)
           c.x=row[0];c.z=row[1];c.angle=row[2];c.collision27=null
           g.place(c);g.enter(c)
         }
         s.mismatch=null
       }
     }else s.mismatch=null
   }
   if(!hp)s.structures?.occupants?.set(g.p,null)
   else if(porches?.[s.id]!=null&&!g.walk28?.focus&&!g.driving)g.walk28?.update()
   if(hp+shield<g.hp+s.shield){g.emit('hurt');g.play('hurt')}
   if(tags>g.hits)g.emit('tag')
   g.hits=tags;g.score=points;g.hp=hp
   // Old rooms send only the first 17 fields. New rooms confirm energy and
   // cadence on the same clock for the host and all guests.
   s.authority=me.length>=20
   if(s.authority){
     const [charge,recharge,accepted]=me.slice(17,20)
     if(accepted>s.fired){
       g.fired+=accepted-s.fired;g.kick=1;g.play('pulse')
     }
     if(!s.charging&&recharge>0&&!g.reload)g.play('charge')
     s.fired=accepted;s.charging=recharge>0
     g.charge=charge;g.reload=recharge/1000
   }
   Object.assign(s,{dead,shield,kit,kitName:kits[kit][0],killsMe:kills,deaths})
   if(chosen===kit||heard>requestUntil)chosen=null
   for(const [i,c] of g.cars.entries()){
     const [x,z,a,driver,damage,...dents]=m.c[i],f=s.fleet[i]
     if(c!==g.driving&&driver!==s.id&&(driver<0||distance(c,{x,z})>10||driver!==f.driver)&&(c.x!==x||c.z!==z||c.angle!==a)){
       if(f.driver!==driver)park(c)
       c.angle=a;c.x=x;c.z=z;g.place(c)
     }
     if(!first&&damage>=1&&f.damage<1&&distance(g.p,c)<95)g.emit('burst',{x,y:1,z})
     if(damage!==f.damage||c.damage!==damage){c.damage=damage;c.dents=dents.length?dents:null}
     Object.assign(f,{driver,damage,x,z,a})
   }
   syncOrbs(s,m.orbs)
   for(const [team,x0,y0,z0,x1,y1,z1,tool,kind] of m.fx){
     const a={x:x0,y:y0,z:z0},b={x:x1,y:y1,z:z1}
     if(tool!==ORION&&s.bolts.length<56)s.bolts.push({team,a,b,t:.133})
     if(tool===5||tool===ORION)g.emit('burst',b)
     if(kind!==-1||!kits[tool]||distance(g.p,a)>90)continue
     const len=hypot(x1-x0,y1-y0,z1-z0)
     if(!len||len>=span(tool)-.02)continue
     sceneImpact(g,a,{x:(x1-x0)/len,y:(y1-y0)/len,z:(z1-z0)/len},len,tool,team)
   }
   const blue=s.zones.filter(z=>!z.owner).length
   s.count=blue+' – '+(s.zones.length-blue)
   objective()
   for(const z of s.zones){
     const marker=ribbon.children[z.id]
     const style=(z.owner?'orange':'blue')+(z.contested||z.progress?' busy':'')+(s.goal===z?' tracked':'')
     if(marker.className!==style)marker.className=style
   }
   if(m.t==='over'){
     clearInterval(timer)
     s.result=m.winner===-1?'Nerešeno':sides[m.winner]+' pobeđuje'
     s.summary=(m.reason==='all'?'Sve zone povezane':'Vreme je isteklo')+'  ·  Zone '+s.count+'  ·  Isključenja '+m.kills.join(' – ')+'  ·  Tvoj učinak '+kills+' / '+deaths
     g.finish(m.winner===s.team)
   }
 }
 function objective(){
   let goal=null,near=null,base=false
   for(const z of s.zones){
     const d=distance(z,g.p)
     if(d<=z.radius){
       near=z
       if(z.owner===s.team&&!z.contested&&z.hp)base=true
     }
     if(z.owner!==s.team&&(!goal||d<distance(goal,g.p)))goal=z
   }
   s.goal=s.zones[s.focus]||goal;s.near=near;s.base=base&&!g.driving&&g.hp>0
 }
 function cycle(){
   if(!s)return
   s.focus=((s.goal?.id??-1)+1)%s.zones.length
   objective();notice(title(s.goal)+'  ·  '+sides[s.goal.owner])
 }
 function select(i){
   if(!s||!g.hp||i!=null&&!kits[i])return
   if(!canEquip({...g.p,hp:g.hp,team:s.team,car:g.cars.indexOf(g.driving)},s.zones)){
     notice('Oprema je dostupna peške u zoni tvog tima');return
   }
   chosen=i??((chosen??s.kit)+1)%kits.length;requestUntil=performance.now()+900
   notice(kits[chosen][0]+'   ·   '+(chosen+1)+' / '+kits.length,1.3)
 }
 function direction(){
   const {d}=aimRay(g,s,true)
   return [d.x,d.y,d.z].map(fixed)
 }
 function tick(dt,pulse){
   const f=1-Math.exp(-dt*19)
   if(s.orbs)for(const a of s.orbs){
     a.x+=(a.tx-a.x)*f;a.y+=(a.ty-a.y)*f;a.z+=(a.tz-a.z)*f
   }
   for(let i=0;i<s.fleet.length;i++){
     const to=s.fleet[i],c=g.cars[i]
     if(to.driver<0||to.driver===s.id||c===g.driving)continue
     c.x+=(to.x-c.x)*f;c.z+=(to.z-c.z)*f
     const a=to.a-c.angle
     c.angle+=Math.atan2(sin(a),cos(a))*f
     g.place(c)
   }
   for(const u of s.units){u.x+=(u.tx-u.x)*f;u.z+=(u.tz-u.z)*f;u.y+=(u.ty-u.y)*f}
   for(const d of g.foes)if(d.life){
     d.burn=max(0,d.burn-dt)
     s.air.move(d,(d.tx-d.x)*f,(d.tz-d.z)*f)
   }
   for(let i=s.bolts.length-1;i>=0;i--)if((s.bolts[i].t-=dt)<=0)s.bolts.splice(i,1)
   if(!g.hp||s.waiting)return
   if(s.authority){
     // Emit the press immediately, refresh the held direction in send().
     // A stalled client cannot continue indefinitely without fresh input.
     if(!pulse){s.pressed=false;s.assist=false;return}
     if(!s.pressed){
       s.pressed=true
       lastShot=direction()
       send()
     }
     return
   }
   if(!pulse||g.cool>0||g.reload||lastShot)return
   lastShot=direction()
   g.kick=1;g.cool=kits[s.kit][1];g.fired++;g.play('pulse')
   const cost=cellCost(s.kit)
   g.charge=max(0,g.charge-cost)
   if(g.charge<cost)g.load()
   send()
 }
 return lobby
}

export function onlineHUD(s,word,touch){
 const z=s.near,team=sides[s.team],goal=s.goal
 word('stage',team+'  ·  '+stamp(s.left)+'  ·  Zone '+(s.count||''))
 word('task',s.waiting?'Povezivanje…':s.dead?'Povratak za '+s.dead+' s':z?title(z):goal?title(goal):'Sve zone')
 const action=z?.contested?'Sporna zona':z?.progress?(z.owner===s.team?'Odbrani ':'Preuzimanje ')+round(z.progress*100)+'%':
    z&&!z.hp?'Relej van mreže':s.base?(touch?'V menja opremu':'1–7 oprema'):goal?sides[goal.owner]:''
 word('sub',s.dead?'Isključenja  '+s.kills.join(' – '):kits[s.kit][0]+'  ·  '+action)
 word('arenaReturn',s.dead?'Povratak za '+s.dead+' s':'')
 word('score','◈ '+s.shield+'  ·  '+(s.killsMe||0)+' / '+(s.deaths||0))
}
