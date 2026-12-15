import tour from './tour15.json'
import {botController} from './arenaBots.js'
import {applyDamage12} from './damage12.js'
const {sin,cos,hypot,min,max,round,abs}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const q=x=>round(x*100)/100
export const sides=['Policija','Gerila']
// Fictional pulse tools share the arcade energy cell. The last two modifiers
// are multipliers for electronic targets and vehicle hulls, respectively.
export const kits=[
 ['P1 Iskra',.22,19,1,.7],['P2 Eho',.43,32,1.2,.85],
 ['R1 Talas',.15,13,1,.8],['R2 Spektar',.24,17,1.9,.85],
 ['R3 Orion',.32,21,.9,1.9],['R4 Pulsar',.54,41,1.1,1]
]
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
 const kills=[0,0]
 const fleet=cars.map(({x,z,angle},i)=>({x,z,angle,driver:-1,damage:0,dents:null,i}))
 let now=0,winner=null,reason='',left=long?1800:900,seq=0
 const base=team=>zones[team?5:0]
 function spawn(u){
   const home=base(u.team)
   const z=home.owner===u.team?home:zones.find(z=>z.owner===u.team)||home
   const a=u.id*2.4+u.team*3,r=4+u.id%3*2
   air.place(u,z.x+sin(a)*r,z.z+cos(a)*r)
   Object.assign(u,{hp:100,shield:40,car:-1,life:u.life+1,yaw:a,y:1.55,immune:now+3,
     last:now,respawn:0,next:now,charge:12,ready:0,travel:3,impact:0,switchAt:0})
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
 const bots=fill?botController({people,air,zones,drones,fleet,open,input}):null
 function resetDrone(d){
   const territory=zones.filter(z=>z.owner===d.team)
   const z=territory[d.i%max(1,territory.length)]||base(d.team)
   const a=d.i*2.4
   air.place(d,z.x+sin(a)*9,z.z+cos(a)*9)
   Object.assign(d,{hp:65,home:z,cycle:d.cycle+1,next:now+2,respawn:0})
 }
 for(let i=0;i<20;i++){
   const d={i,team:i%2,cycle:0,y:4.7}
   resetDrone(d);drones.push(d)
 }
 const beam=(a,b)=>{if(effects.length<48)effects.push([a.team,q(a.x),q(a.y),q(a.z),q(b.x),q(b.y??1.2),q(b.z)])}
 function dismount(u){
   if(u.car>=0)fleet[u.car].driver=-1
   u.car=-1
 }
 function hurt(u,loss,source){
   if(!u.hp||now<u.immune)return
   const absorbed=min(loss,u.shield)
   u.shield-=absorbed;u.hp=max(0,u.hp-loss+absorbed);u.hit=now
   if(!u.hp){
     u.respawn=now+20;u.deaths++;dismount(u)
     if(source&&source.team!==u.team){
       kills[source.team]++
       if(source.kills!==undefined)source.kills++
     }
   }
 }
 function dent(c,amount,x,z,source){
   applyDamage12(c,amount,x,z)
   const driver=people.get(c.driver)
   if(driver){
     hurt(driver,round(amount*47),source)
     if(c.damage>=1){driver.immune=0;hurt(driver,180,source);dismount(driver)}
   }
 }
 // The host tests the path against the whole map, even outside its own
 // active physics window. Length and event rate are independent of clients.
 function open(a,b){
   const steps=Math.ceil(dist(a,b))
   for(let i=1;i<steps;i++)if(!air.clear(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false
   return true
 }
 function pulse(u,dir){
   if(u.next>now||u.ready>now||!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite))return
   const [dx,dy,dz]=dir
   if(abs(hypot(dx,dy,dz)-1)>.02)return
   const [,delay,power,electric,hull]=kits[u.kit]
   u.next=now+delay;u.flash=now+.14;u.immune=0
   if(!--u.charge){u.ready=now+1.25;u.charge=12}
   let target,kind,len=85
   function check(v,k,r,y){
     const x=v.x-u.x,z=v.z-u.z,h=y-u.y
     const t=dx*x+dy*h+dz*z
     if(t<.05||t>len)return
     if(hypot(x-dx*t,z-dz*t,max(0,abs(h-dy*t)-(k===0?.65:.3)))>r+min(.46,t*.012))return
     if(!open(u,v))return
     target=v;kind=k;len=t
   }
   for(const v of people.values())if(u.team!==v.team&&v.hp&&v.car<0&&v.immune<=now)check(v,0,.6,v.y-.35)
   for(const v of drones)if(u.team!==v.team&&v.hp)check(v,1,.95,v.y)
   for(const v of zones)if(u.team!==v.owner&&v.hp)check(v,2,.74,1.2)
   for(const v of fleet)if(v.damage<1&&people.get(v.driver)?.team!==u.team)check(v,3,1.55,1)
   const end={x:u.x+dx*len,y:u.y+dy*len,z:u.z+dz*len}
   beam(u,end)
   if(!target)return
   u.tags++;u.points+=5
   const k=1-.3*len/85
   if(kind===0)hurt(target,round(power*k),u)
   else if(kind===3)dent(target,power*k*hull/275,u.x,u.z,u)
   else{
     target.hp=max(0,target.hp-round(power*k*electric))
     if(!target.hp){
       if(kind===1)target.respawn=now+20
       else target.repair=now+18
     }
   }
   if(target.hp===0||target.damage>=1)u.points+=35
 }
 function input(id,m){
   const u=people.get(id)
   if(!m||!u||!u.hp||winner!==null||m.life!==u.life||![m.x,m.z,m.a,m.y].every(Number.isFinite)||
      abs(m.a)>1e5||!Number.isInteger(m.c)||m.c< -1||m.c>=fleet.length)return
   const c=fleet[m.c],enter=m.c!==u.car
   if(enter&&now<u.switchAt)return
   if(c&&enter&&(u.car!==-1||c.driver!==-1||c.damage>=1||dist(u,c)>5||dist(m,c)>1.5))return
   if(!c&&enter&&dist(u,m)>4)return
   const limit=enter?5:u.travel
   const travel=dist(u,m)
   if(travel>limit||abs(m.x)>4000||abs(m.z)>4000)return
   u.travel=enter?1:max(0,limit-travel)
   if(enter){dismount(u);u.car=m.c;if(c)c.driver=id;u.switchAt=now+.3}
   u.x=m.x;u.z=m.z;u.yaw=m.a;u.y=min(3,max(1,m.y));u.last=now
   u.active=m.active===true
   if(c){
     c.x=u.x;c.z=u.z;c.angle=m.a
     if(Number.isFinite(m.impact)&&m.impact>0&&now>=u.impact){
       u.impact=now+.32
       dent(c,min(.72,m.impact),c.x-sin(c.angle),c.z-cos(c.angle))
     }
   }
   if(!u.active||!u.hp)return
   if(Number.isInteger(m.k)&&kits[m.k]&&u.kit!==m.k&&canEquip(u,zones))u.kit=m.k
   if(m.fire)pulse(u,m.fire)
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
   air.move(d,dx*step,dz*step)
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
     if(!u.hp&&now>=u.respawn)spawn(u)
     if(u.hp&&u.hit+8<now)u.shield=min(40,u.shield+6*dt)
     u.travel=min(u.car<0?6:24,u.travel+dt*(u.car<0?12:65))
   }
   bots?.(now,dt)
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
   dismount(u);people.delete(id)
   if(fill){addPlayer(botID++,u.team,true);return}
   if(!Array.from(people.values()).some(p=>p.team===u.team)){winner=1-u.team;reason='leave'}
 }
 function snapshot(){
   return {t:winner===null?'snap':'over',seq:++seq,left:Math.ceil(left),winner,reason,kills:[...kills],
     p:Array.from(people.values(),u=>[u.id,q(u.x),q(u.z),q(u.yaw),Math.ceil(u.hp),round(u.shield),u.car,u.life,
       max(0,Math.ceil(u.respawn-now)),u.kit,u.points,u.tags,+(u.flash>now),+(u.immune>now),u.team,u.kills,u.deaths]),
     d:drones.map(d=>[q(d.x),q(d.z),q(d.y),d.hp,d.cycle]),
     z:zones.map(z=>[z.owner,round(z.progress*100),+z.contested,z.hp]),
     c:fleet.map(c=>[q(c.x),q(c.z),q(c.angle),c.driver,q(c.damage),...(c.dents||[]).map(q)]),
     fx:effects.splice(0)}
 }
 return {step,input,leave,snapshot,people,zones,drones,fleet}
}
