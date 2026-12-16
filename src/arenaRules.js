import tour from './tour15.json'
import {botController} from './arenaBots.js'
import {applyDamage12} from './damage12.js'
import {kits,cellCost,span,splash} from './combatPulse.js'
import {createStructures} from './destruction26.js'
import {walkInput28,dropFloor28,resetFloor28,snapshotFloors28} from './onlineFloors28.js'
import {withinBounds28} from './bounds28.js'
import {orion27,ORION} from './orion27.js'
export {kits}
const {sin,cos,hypot,min,max,round,abs}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const q=x=>round(x*100)/100
const mm=x=>round(x*1000)/1000
export const sides=['Policija','Gerila']
// Maximum unacknowledged travel the room can accept from a driver.
export const driveBudget=24
const sites=[
 [0,0,'Mara'],[-57.9,127.26,'Stevan'],['posta','Pošta'],
 ['park','Gradski park'],['skolskiTrg','Školski trg'],['topPark','Topoljar'],
 ['kultura','Dom kulture'],['busMost','Most'],['bazen','Bazen'],
 ['dino','Prirodnjački centar'],['aleja','Aleja'],['kejPark','Kej']
]
export const letter=i=>String.fromCharCode(65+i)
export function field(long,air){
 return sites.slice(0,long?12:6).map(([key,z,name],id)=>{
   const pt=name?{x:key,z}:tour.find(t=>t.id===key)
   const a={id,name:name||z,owner:Math.floor(id/3)%2,attacker:-1,hp:100,
     radius:13,progress:0,contested:false,repair:0}
   if(!air.place(a,pt.x,pt.z))throw Error('Zona nije prohodna')
   return a
 })
}
export function canEquip(u,zones){
 return !!u.hp&&u.car<0&&zones.some(z=>z.owner===u.team&&z.hp>0&&!z.contested&&dist(z,u)<=z.radius)
}
export function createMatch({long,players,air,cars,fill=true}){
 const zones=field(long,air),people=new Map(),drones=[],effects=[]
 const structures=createStructures()
 let resync=false,nextSync=0
 if(air.withDamage)air=air.withDamage(structures)
 const fieldAir={
   clear:(x,z)=>air.clear(x,z)&&!structures.blocked(x,z),
   place(u,x,z,pad=.35){
     if(!air.place(u,x,z))return false
     if(!structures.blocked(u.x,u.z,pad))return true
     for(let i=1;i<80;i++){
       const radius=2+i*.3,px=x+sin(i*2.4)*radius,pz=z+cos(i*2.4)*radius
       if(air.clear(px,pz)&&!structures.blocked(px,pz,pad)){u.x=px;u.z=pz;return true}
     }
     return false
   },
   move(u,dx,dz,pad=.35){
     const {x,z}=u
     air.move(u,dx,dz)
     if(!structures.blocked(u.x,u.z,pad))return
     const nextX=u.x
     u.x=x
     if(!air.clear(x,u.z)||structures.blocked(x,u.z,pad)){
       u.z=z
       if(air.clear(nextX,z)&&!structures.blocked(nextX,z,pad))u.x=nextX
     }
   }
 }
 const kills=[0,0]
 const fleet=cars.map(({x,z,angle},i)=>({x,z,angle,driver:-1,damage:0,dents:null,i}))
 let now=0,winner=null,reason='',left=long?1800:900,seq=0
 const base=team=>zones[team?5:0]
 function spawn(u){
   const home=base(u.team)
   const z=home.owner===u.team?home:zones.find(z=>z.owner===u.team)||home
   const a=u.id*2.4+u.team*3,r=4+u.id%3*2
   fieldAir.place(u,z.x+sin(a)*r,z.z+cos(a)*r)
   structures.occupants.set(u,null)
   resetFloor28(u)
   Object.assign(u,{hp:100,shield:u.bot?12:40,car:-1,life:u.life+1,yaw:a,y:1.55,immune:now+3,
     last:now,respawn:0,next:now,charge:12,ready:0,travel:3,impact:0,switchAt:0,
     hold:null,pulses:0,hit:now,botGuard:0})
 }
 function addPlayer(id,team,bot=false){
   const u={id,team,bot,life:0,kit:0,points:0,tags:0,active:true,flash:0,kills:0,deaths:0}
   spawn(u);people.set(id,u)
 }
 for(const {id,team} of players)addPlayer(id,team)
 let botID=30
 if(fill)for(let team=0;team<2;team++){
   for(let i=players.filter(u=>u.team===team).length;i<15;i++)addPlayer(botID++,team,true)
 }
 const bots=fill?botController({people,air:fieldAir,zones,drones,fleet,open,input,structures}):null
 function resetDrone(d){
   const territory=zones.filter(z=>z.owner===d.team)
   const z=territory[d.i%max(1,territory.length)]||base(d.team)
   const a=d.i*2.4
   fieldAir.place(d,z.x+sin(a)*9,z.z+cos(a)*9,.86)
   Object.assign(d,{hp:65,home:z,cycle:d.cycle+1,next:now+2,respawn:0})
 }
 for(let i=0;i<20;i++){
   const d={i,team:i%2,cycle:0,y:4.7}
   resetDrone(d);drones.push(d)
 }
 const beam=(a,b,kind=-1)=>{if(effects.length<48)effects.push([a.team,q(a.x),q(a.y),q(a.z),q(b.x),q(b.y??1.2),q(b.z),a.kit??-1,kind,a.id??-1])}
 function dismount(u){
   if(u.car>=0)fleet[u.car].driver=-1
   u.car=-1
 }
 function hurt(u,loss,source){
   if(!u.hp||now<u.immune)return
   // Several bots often round a corner together. A short grace interval
   // against their overlapping pulses gives a human a chance to respond.
   if(!u.bot&&source?.bot&&loss<140){
     if(u.botGuard>now)return
     u.botGuard=now+.24
   }
   const absorbed=min(loss,u.shield)
   u.shield-=absorbed;u.hp=max(0,u.hp-loss+absorbed);u.hit=now
   if(!u.hp){
     u.respawn=now+20;u.deaths++;u.hold=null;dismount(u)
     if(source&&source.team!==u.team){
       kills[source.team]++
       if(source.kills!==undefined)source.kills++
     }
   }
 }
 function dent(c,amount,x,z,source,panel){
   applyDamage12(c,amount,x,z,panel)
   const driver=people.get(c.driver)
   if(driver){
     hurt(driver,round(amount*47),source)
     if(c.damage>=1){driver.immune=0;hurt(driver,180,source);dismount(driver)}
   }
 }
 // The host tests the path against the whole map, even outside its own
 // active physics window. Length and event rate are independent of clients.
 const clear=air.clearPulse??air.clear
 function open(a,b){
   const steps=Math.ceil(dist(a,b)/.3)
   if(air.clearPath){if(!air.clearPath(a,b,steps))return false}
   else for(let i=1;i<steps;i++)if(!clear(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false
   const x=b.x-a.x,y=(b.y??1.2)-(a.y??1.2),z=b.z-a.z,len=hypot(x,y,z)
   return len<.05||!structures.trace(a,{x:x/len,y:y/len,z:z/len},len)
 }
 const validDir=d=>Array.isArray(d)&&d.length===3&&d.every(Number.isFinite)&&abs(hypot(...d)-1)<=.02
 function candidates(u,visit){
   for(const v of people.values())if(u.team!==v.team&&v.hp&&v.car<0&&v.immune<=now)visit(v,0,.69,v.y-.35)
   for(const v of drones)if(u.team!==v.team&&v.hp)visit(v,1,1.04,v.y)
   for(const v of zones)if(u.team!==v.owner&&v.hp)visit(v,2,.74,1.2)
   for(const v of fleet)if(v.damage<1&&v.driver!==u.id&&people.get(v.driver)?.team!==u.team)visit(v,3,1.55,1)
 }
 function affect(u,v,k,amount,kit){
   const [,,,electric,hull]=kits[kit]
   u.tags++;u.points+=5
   if(k===0)hurt(v,round(amount),u)
   else if(k===3)dent(v,amount*hull/220,u.x,u.z,u)
   else{
     v.hp=max(0,v.hp-round(amount*electric))
     if(!v.hp){
       if(k===1)v.respawn=now+20
       else v.repair=now+18
     }
   }
   if(v.hp===0||v.damage>=1)u.points+=35
 }
 const orion=orion27(structures,candidates,
   (orb,v,k,f)=>affect(orb.source,v,k,kits[ORION][2]*f,ORION),
   (orb,hit)=>beam({...orb.start,team:orb.team,kit:ORION,id:orb.source.id},orb,hit?4:-1))
 function pulse(u,dir,continuous=false){
   if(u.next>now+1e-6||u.ready>now||!validDir(dir))return
   const length=hypot(...dir),dx=dir[0]/length,dy=dir[1]/length,dz=dir[2]/length
   const [,delay,power]=kits[u.kit]
   const cost=cellCost(u.kit)
   if(u.charge<cost){u.ready=now+1.25;return}
   // Preserve the fractional remainder of a room tick only for a continuous
   // hold. Never bank an idle interval, replay missed time, or stack bursts.
   u.next=(continuous&&now-u.next<=.055?u.next:now)+delay*(u.bot?1.45:1)
   u.flash=now+.14;u.immune=0;u.pulses++
   u.charge-=cost
   if(u.charge<cost)u.ready=now+1.25
   if(u.kit===ORION){orion.launch(u,{x:dx,y:dy,z:dz},u);return}
   let target,kind=-1,len=span(u.kit)
   if(dy<0)len=min(len,-u.y/dy)
   for(let t=.15;t<len;t+=.3)if(!clear(u.x+dx*t,u.z+dz*t)){len=t;break}
   const structure=structures.trace(u,{x:dx,y:dy,z:dz},len,.31)
   if(structure)len=structure.distance
   function check(v,k,r,y){
     const x=v.x-u.x,z=v.z-u.z,h=y-u.y
     const t=dx*x+dy*h+dz*z
     if(t<.05||t>len)return
     const extra=u.kit===4?.42:min(.57,t*.018)
     if(hypot(x-dx*t,z-dz*t,max(0,abs(h-dy*t)-(k===0?.65:.3)))>r+extra)return
     if(!open(u,v))return
     target=v;kind=k;len=t
   }
   candidates(u,check)
   const end={x:u.x+dx*len,y:u.y+dy*len,z:u.z+dz*len}
   if(!target&&structure){
     structures.damage({item:structure.item,point:end,pane28:structure.pane28},u.kit)
     if(structure.pane28!=null)kind=-2
   }
   beam(u,end,kind)
   const base=power*(1-.15*len/85)*(u.bot?.61:1)
   if(target)affect(u,target,kind,base,u.kit)
   if(u.kit===5)candidates(u,(v,k,r,y)=>{
     if(v===target)return
     const distance=hypot(v.x-end.x,v.z-end.z,y-end.y)
     if(distance<splash&&open(end,v)&&open(u,v))affect(u,v,k,base*(.88-.5*distance/splash),u.kit)
   })
 }
 function contact(u,c,m){
   if(c.driver!==u.id||c.damage>=1||!Number.isFinite(m.impact)||m.impact<=0||now<u.impact)return
   u.impact=now+.32
   const severity=min(.72,m.impact),other=Number.isInteger(m.other)?fleet[m.other]:null
   if(other&&other!==c&&other.damage<1&&dist(c,other)<5.1)dent(other,severity*.92,c.x,c.z,u)
   else if(Number.isInteger(m.lot))structures.contact(m.lot,c,severity)
   dent(c,severity,c.x-sin(c.angle),c.z-cos(c.angle),undefined,m.panel)
 }
 function input(id,m){
   const u=people.get(id)
   if(!m||!u||!u.hp||winner!==null||m.life!==u.life||![m.x,m.z,m.a,m.y].every(Number.isFinite)||
      abs(m.a)>1e5||!Number.isInteger(m.c)||m.c< -1||m.c>=fleet.length)return
   if(m.repairCity===true&&now>=nextSync){resync=true;nextSync=now+.45}
   const c=fleet[m.c],enter=m.c!==u.car
   // Resolve the driver's last contact at the confirmed vehicle position
   // even if it is still too early to complete the seat change.
   if(!c&&u.car>=0&&m.exitCar===u.car){
     contact(u,fleet[u.car],m)
     if(!u.hp)return
   }
   if(enter&&now<u.switchAt)return
   dropFloor28(structures,u)
   if(c&&enter&&(u.car!==-1||u.room28||c.driver!==-1||c.damage>=1||dist(u,c)>5||dist(m,c)>1.5))return
   if(!c&&enter&&dist(u,m)>4)return
   const limit=enter?5:u.travel
   const travel=dist(u,m)
   if(travel>limit||!withinBounds28(u,m))return
   let room=null
   if(!u.bot&&!c){
     room=walkInput28(structures,u,m,enter,travel)
     if(room===false){
       u.correct28=!!u.room28||m.b!=null
       return
     }
   }
   if(enter&&c){structures.occupants.set(u,null);resetFloor28(u)}
   else{u.room28=room;u.correct28=false}
   u.travel=enter?1:max(0,limit-travel)
   if(enter){dismount(u);u.car=m.c;if(c)c.driver=id;u.switchAt=now+.3}
   u.x=m.x;u.z=m.z;u.yaw=m.a;u.last=now
   u.y=u.room28?1.68+u.room28.height:min(3,max(1,m.y))+(structures.layoutRevision?structures.lift(m.x,m.z):0)
   u.active=m.active===true
   if(c){
     c.x=u.x;c.z=u.z;c.angle=m.a
     contact(u,c,m)
   }
   if(!u.active||!u.hp){u.hold=null;return}
   if(Number.isInteger(m.k)&&kits[m.k]&&u.kit!==m.k&&canEquip(u,zones))u.kit=m.k
   if(m.reload===true&&u.ready<=now&&u.charge<12)u.ready=now+1.25
   const held=!!u.hold
   u.hold=!u.bot&&m.hold===true&&validDir(m.fire)?m.fire:null
   if(m.fire&&!(held&&u.hold))pulse(u,m.fire)
 }
 function updateDrone(d,dt){
   if(!d.hp){if(d.respawn<=now)resetDrone(d);return}
   const a=d.i*2.4+now*.36
   d.y=4.8+sin(a*2)*.7
   if(d.home.owner!==d.team){
     let best
     for(const z of zones)if(z.owner===d.team&&(!best||dist(z,d)<dist(best,d)))best=z
     d.home=best||base(d.team)
   }
   const dx=d.home.x+sin(a)*11-d.x,dz=d.home.z+cos(a)*11-d.z
   const step=min(1,dt*7/max(.1,hypot(dx,dz)))
   fieldAir.move(d,dx*step,dz*step,.86)
   if(now<d.next)return
   d.next=now+.3
   let best
   for(const u of people.values())if(d.team!==u.team&&u.hp&&u.immune<=now&&dist(d,u)<16&&
        (!best||dist(d,u)<dist(d,best))&&open(d,u))best=u
   if(best){
     d.next=now+2.4+d.i%4*.25;beam(d,best)
     if(best.car>=0)dent(fleet[best.car],.028,d.x,d.z,d)
     else hurt(best,6,d)
   }
 }
 function step(dt){
   if(winner!==null)return
   now+=dt;left=max(0,left-dt)
   dt=min(.25,dt)
   for(const u of people.values()){
     dropFloor28(structures,u)
     if(!u.hp&&now>=u.respawn)spawn(u)
     if(u.hp&&u.hit+8<now)u.shield=min(u.bot?12:40,u.shield+6*dt)
     if(u.ready&&u.ready<=now){u.charge=12;u.ready=0}
     if(u.hold){
       if(!u.hp||!u.active||now-u.last>.22)u.hold=null
       else pulse(u,u.hold,true)
     }
     u.travel=min(u.car<0?6:driveBudget,u.travel+dt*(u.car<0?12:65))
   }
   bots?.(now,dt)
   orion.step(dt)
   for(const z of zones){
     if(!z.hp&&z.repair<=now)z.hp=100
     const present=[0,0]
     for(const u of people.values())if(u.active&&u.hp&&now-u.last<2&&dist(u,z)<=z.radius)present[u.team]++
     const foe=1-z.owner
     z.contested=!!(present[0]&&present[1])
     if(z.contested)continue
     if(present[foe]){
       z.attacker=foe
       z.progress+=dt/(z.hp?8:5)*min(1.6,1+.2*(present[foe]-1))
       if(z.progress>=1){
         z.owner=foe;z.progress=0;z.attacker=-1;z.hp=100
         for(const u of people.values())if(u.hp&&u.active&&now-u.last<2&&u.team===foe&&dist(u,z)<=z.radius)u.points+=100
       }
     }else{
       z.progress=max(0,z.progress-dt*.14)
       if(!z.progress)z.attacker=-1
     }
   }
   for(const d of drones)updateDrone(d,dt)
   const b=zones.filter(z=>z.owner===0).length
   if(!b||b===zones.length||!left){
     reason=left?'all':'time'
     const lead=2*b-zones.length||kills[0]-kills[1]
     winner=lead===0?-1:lead>0?0:1
   }
 }
 function leave(id){
   const u=people.get(id)
   if(!u||winner!==null)return
   structures.occupants.set(u,null)
   dismount(u);people.delete(id)
   if(fill){addPlayer(botID++,u.team,true);return}
   if(!Array.from(people.values()).some(p=>p.team===u.team)){winner=1-u.team;reason='leave'}
 }
 function snapshot(){
   const props=structures.packet(seq+1,resync||winner!==null)
   resync=false
   return snapshotFloors28(structures,people,{t:winner===null?'snap':'over',seq:++seq,elapsed:round(now*1000),left:Math.ceil(left),winner,reason,kills:[...kills],
     p:Array.from(people.values(),u=>[u.id,u.room28||u.porch28!=null?mm(u.x):q(u.x),u.room28||u.porch28!=null?mm(u.z):q(u.z),q(u.yaw),Math.ceil(u.hp),round(u.shield),u.car,u.life,
       max(0,Math.ceil(u.respawn-now)),u.kit,u.points,u.tags,+(u.flash>now),+(u.immune>now),u.team,u.kills,u.deaths,
       u.charge,max(0,round((u.ready-now)*1000)),u.pulses]),
     d:drones.map(d=>[q(d.x),q(d.z),q(d.y),d.hp,d.cycle]),
     z:zones.map(z=>[z.owner,round(z.progress*100),+z.contested,z.hp]),
     c:fleet.map(c=>[q(c.x),q(c.z),q(c.angle),c.driver,c.damage>=1?1:min(.99,q(c.damage)),...(c.dents||[]).map(q)]),
     props,orbs:orion.packet(),fx:effects.splice(0)})
 }
 return {step,input,leave,snapshot,people,zones,drones,fleet,structures}
}
