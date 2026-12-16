// Separate arcade rules. The ordinary town keeps its own traffic, cast and story.
import R from '@dimforge/rapier3d-compat'
import {nearby} from './layout.js'
import {droneSpace} from './droneSpace.js'
import {obstacles,rand} from './traffic12.js'
import {applyDamage12} from './damage12.js'
import {kits,aimRay,cellCost,span,splash,sceneImpact} from './combatPulse.js'
import {createStructures} from './destruction26.js'
import {orion27,ORION} from './orion27.js'
const {cos,sin,hypot,atan2,abs,min,max}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const xyz=(x,y,z)=>({x,y,z})
const orient=(a)=>({x:0,y:sin(a/2),z:0,w:cos(a/2)})
const eye=o=>xyz(o.x,o.y||1.33,o.z)
const member=(id,vehicle)=>({id,team:id%2,vehicle,hp:0,x:1e4,z:1e4,flash:0,speed:0,respawn:0,yaw:0})
export function startDisaster(g){
 const units=Array.from({length:14},(_,i)=>member(i,false))
 const vehicles=Array.from({length:8},(_,i)=>member(i+14,true))
 const actors=[...vehicles,...units],space=obstacles()
 space.init(g.solids.grid)
 const structures=createStructures(),air=droneSpace(g).withDamage(structures),clear=space.clear
 space.clear=(x,z,m)=>clear(x,z,m,structures)
 const s=g.disaster={p:g.p,seed:15,units,vehicles,actors,space,air,bolts:[],wave:1,limit:120,drops:0,
   structures,kit:0,kitName:kits[0][0],select(i=(s.kit+1)%kits.length){
     if(!Number.isInteger(i)||!kits[i])return
     s.kit=i;s.kitName=kits[i][0]
     g.info(s.kitName+'   ·   '+(i+1)+' / '+kits.length)
   },
   clear(){for(const v of vehicles)if(v.body)g.world.removeCollider(v.body,false)}}
 s.orion=orion27(structures,(_,visit)=>{
   for(const v of s.targets){
     if((!v.team&&!v.vehicle)||v.disabled||(v.drone?v.life:v.hp)<=0)continue
     visit(v,v.vehicle?3:v.drone?1:0,v.vehicle?1.63:v.drone?1.04:.67,v.y)
   }
   for(const c of g.cars)if(c!==g.driving&&c.damage<1)visit(c,3,1.52,.94)
 },(a,v,k,f)=>{
   if(k===3&&!v.vehicle)applyDamage12(v,kits[ORION][2]*f*kits[ORION][4]/220,a.x,a.z)
   else affect(g,v,ORION,f,a)
 },(a,hit)=>{
   g.emit('burst',a)
   if(!hit)sceneImpact(g,a.start,a.d,span(ORION)-a.remaining,ORION,0)
 })
 s.orbs=s.orion.flying
 replenish(g,true)
 deploy(g)
 g.world.step()
}
// Use road tangents, curb offsets and the physics obstruction grid instead of
// scattering the patrols through the roofs, river and private yards.
function replenish(g,first){
 const s=g.disaster,p=g.p,slots=[],walk=[],a=p.angle
 if(!first&&!s.actors.some(u=>!u.disabled&&u.respawn<=g.t&&(u.hp<=0||distance(p,u)>=165))){
   s.next=g.t+.65
   return
 }
 for(const r of new Set(nearby(p.x,p.z,153))){
   if(r[6]===4||r[11]<3)continue
   const dx=(r[2]-r[0])/r[11],dz=(r[3]-r[1])/r[11]
   const count=max(1,Math.floor(r[11]/7))
   for(let j=0;j<count;j++)for(const side of [-1,1]){
     const mid=(j+.5)*r[11],yaw=atan2(-dx*side,-dz*side)
     for(const car of [false,true]){
       if(car&&(r[6]<2||r[4]<5.3||r[11]<6))continue
       const off=side*(r[4]/2+(car?-1.25:.48))
       const x=r[0]+mid*dx-dz*off,z=r[1]+mid*dz+dx*off
       const d=hypot(x-p.x,z-p.z)
       const forward=-(x-p.x)*sin(a)-(z-p.z)*cos(a)
       if(d<(first?(car?15:8):forward>0?58:33)||d>147)continue
       if(!s.space.clear(x,z,car?1.32:.38)||s.structures.blocked(x,z))continue
       if(car&&(!s.space.clear(x+dx*1.62,z+dz*1.62,1.18)||!s.space.clear(x-dx*1.62,z-dz*1.62,1.18)))continue
       ;(car?slots:walk).push({x,z,yaw,rank:d-.41*forward,dx,dz,advance:max(0,(side>0?r[11]-mid:mid)-2.9),room:max(0,min(mid,r[11]-mid)-(car?2.85:.45))})
     }
   }
 }
 for(const list of [walk,slots])list.sort((a,b)=>a.rank-b.rank)
 for(const u of s.actors){
   if(u.disabled||u.hp>0&&distance(p,u)<165||u.respawn>g.t)continue
   const car=u.vehicle
   const slot=(car?slots:walk).find(l=>!s.actors.some(o=>o!==u&&(o.hp>0||o.body)&&distance(o,l)<(o.vehicle?(car?12:4):car?4:4.8))&&!g.cars.some(o=>distance(l,o)<4.7))
   if(!slot)continue
   if(u.body)g.world.removeCollider(u.body,false)
   Object.assign(u,slot,{disabled:false,target:null,cx:slot.x,cz:slot.z,base:slot.yaw,speed:0,damage:0,dents:null,
     hp:car?9:3,shield:0,life:(u.life||0)+1,y:car?1.74:1.28,wait:.95+rand(u.id*17+43)*2.6,cycle:0,flash:0})
   if(car){
     const h=u.team?2.14:1.9
     u.body=g.world.createCollider(R.ColliderDesc.cuboid(u.team?1.09:1.04,h/2,u.team?2.55:2.31)
       .setTranslation(u.x,h/2,u.z).setRotation(orient(u.yaw)))
   }
 }
 s.next=g.t+1.15
}
function deploy(g){
 const s=g.disaster,p=g.p
 for(let i=g.foes.length;i<s.wave+1;i++){
   const a=p.angle+(.32+i*.12)*(i%2?1:-1)
   const u={y:6+i,i,id:i+25,life:4,burn:0,wait:2.55+i,team:1,drone:true}
   if(!placeDrone(s,u,p.x-24*sin(a),p.z-24*cos(a)))break
   g.foes.push(u)
 }
}
function placeDrone(s,u,x,z){
 for(let i=0;i<12;i++){
   if(!s.air.place(u,x+i*sin(i*2.4),z+i*cos(i*2.4)))return false
   if(!s.structures.blocked(u.x,u.z,.86))return true
 }
 return false
}
function beam(s,a,b,team){
 if(s.bolts.length<56)s.bolts.push({a,b,team,t:.133})
}
function hurt(g,o){
 if(g.t-g.lastHurt<.72)return
 g.lastHurt=g.t
 g.hp=max(0,g.hp-(g.driving?4:5))
 if(g.driving)applyDamage12(g.driving,.013,o.x,o.z)
 g.emit('hurt');g.play('hurt')
}
function down(g,u){
 const s=g.disaster
 if(u.drone){u.life=0;u.respawn=g.t+8;g.emit('burst',eye(u))}
 else if(u.vehicle){
   // A disabled patrol remains solid and visible until the player leaves.
   u.disabled=true;u.speed=0;u.hp=1;u.damage=1;g.emit('burst',eye(u))
 }else u.respawn=g.t+9
}
function affect(g,hit,kit,scale,dest){
 const s=g.disaster,[,,power,electric,hull]=kits[kit]
 const award=!!hit.team
 if(award){g.hits++;g.score+=10;g.emit('tag')}
 const amount=power*scale
 if(hit.vehicle)applyDamage12(hit,amount*hull/220,dest.x,dest.z)
 if(hit.drone){hit.burn=.12;hit.life=max(0,hit.life-amount*electric/21)}
 else hit.hp=max(0,hit.hp-amount*(hit.vehicle?hull:1)/27)
 if(hit.vehicle&&hit.damage>=1)hit.hp=0
 if((hit.drone?hit.life:hit.hp)<=0){
   down(g,hit)
   if(award){
     g.score+=hit.vehicle?140:hit.drone?100:60;s.drops++;g.play('checkpoint')
     g.hp=min(100,g.hp+6)
   }
 }
}
function shoot(g){
 const p=g.p,s=g.disaster,kit=s.kit,cost=cellCost(kit)
 if(g.charge<cost){g.load();return}
 const [,delay,power,,hull]=kits[kit],range=span(kit)
 const {o,d}=aimRay(g,s,false),ignore=g.driving?.body||g.human
 g.charge-=cost;g.cool=delay;g.kick=1;g.fired++;g.play('pulse')
 if(g.charge<cost)g.load()
 if(kit===ORION){
   s.orion.launch(o,d,{team:0})
   return
 }
 const block=g.propHit28?g.propHit28(o,d,range,ignore):g.world.castRay(new R.Ray(o,d),range,true,undefined,undefined,ignore)
 let len=block?.timeOfImpact??range,hit=null
 if(d.y<0)len=min(len,-o.y/d.y)
 const owner=block&&g.solids?.handles?.get(block.collider.handle)
 let structure=s.structures.trace(o,d,len,.135)
 if(owner!==undefined&&structure?.pane28==null){
   const index=s.structures.lookup.get(owner)
   if(index!=null&&s.structures.hp[index]&&(!structure||structure.distance>=len-.135))
     structure={item:s.structures.items[index],distance:len}
 }
 if(structure)len=structure.distance
 for(const u of s.targets){
   if((!u.team&&!u.vehicle)||u.disabled||(u.drone?u.life:u.hp)<=0)continue
   const x=u.x-o.x,y=u.y-o.y,z=u.z-o.z
   const t=x*d.x+y*d.y+z*d.z
   if(t<.01||t>len+(u.vehicle?2.9:0))continue
   const r=(u.drone?1.04:u.vehicle?1.33:.66)+(kit===4?.42:min(.6,t*(g.driving?.025:.016)))
   const dy=max(0,abs(y-d.y*t)-(u.drone?0:.47))
   if((x-d.x*t)**2+(z-d.z*t)**2+dy*dy>r*r)continue
   if(u.vehicle&&block?.collider.handle!==u.body.handle)continue
   hit=u;len=min(len,t)
 }
 const dest=xyz(o.x+d.x*len,o.y+d.y*len,o.z+d.z*len)
 const origin=g.driving?xyz(p.x,1.61,p.z):xyz(p.x+cos(p.angle)*.2,p.y-.18,p.z-sin(p.angle)*.2)
 beam(s,origin,dest,0)
 if(hit)affect(g,hit,kit,1,dest)
 else if(structure){
   s.structures.damage({item:structure.item,point:dest,pane28:structure.pane28},kit)
   if(structure.pane28==null)sceneImpact(g,o,d,len,kit,0)
 }else if(block&&block.timeOfImpact===len){
   const car=g.cars.find(c=>c.body.handle===block.collider.handle)
   if(car){
     if(car.damage<1){
       applyDamage12(car,power*hull/220,dest.x,dest.z)
       if(car.damage>=1)g.emit('burst',dest)
     }
   }else sceneImpact(g,o,d,len,kit,0)
 }else if(len<range)sceneImpact(g,o,d,len,kit,0)
 if(kit===5){
   g.emit('burst',dest)
   for(const v of s.targets){
     if(v===hit||(!v.team&&!v.vehicle)||v.disabled||(v.drone?v.life:v.hp)<=0)continue
     const r=hypot(v.x-dest.x,v.z-dest.z,v.y-dest.y)
     if(r<splash&&clearShot(g,o,v)&&clearShot(g,dest,v))affect(g,v,kit,.88-.5*r/splash,dest)
   }
 }
}
function clearShot(g,a,b){
 const origin=eye(a),x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=hypot(x,y,z)||1
 const city=g.disaster?.structures
 const query=g.sight28&&(city?.occupants.count||city?.glass?.size)?g.sight28:g.ray
 return query.call(g,origin,xyz(x/l,y/l,z/l),l,a.body||g.human)>=l-(b.vehicle?2.81:b===g.p&&g.driving?2.38:.52)
}
function volley(g,a,b){
 const s=g.disaster
 if(!clearShot(g,a,b))return false
 // Pulse colour and shape belong to the firing team. A short warning flash
 // on drones and a global grace window keep overlapping attacks readable.
 const miss=rand(++s.seed*631+a.id*7)<(b===g.p?.5+min(.35,abs(g.driving?.speed||0)*.016):.32)
 const dest=eye(b)
 if(miss)dest.y+=1.9
 beam(s,eye(a),dest,a.team);a.flash=1
 if(miss)return true
 if(b===g.p)hurt(g,a)
 else if(b.drone){b.burn=.12;if(--b.life<=0)down(g,b)}
 else if(--b.hp<=0)down(g,b)
 return true
}
// Armoured columns move into position on their road segment. Brake for
// pedestrians and occupied lanes, then hold at the intersection. Never
// transport a disabled vehicle away while it is still near the player.
function advancePatrol(g,u,dt){
 const s=g.disaster
 if(u.damage||u.advance<.05||u.id%4<2){u.speed=0;return}
 const dx=-sin(u.yaw),dz=-cos(u.yaw),stop=3.1+u.speed*.46
 const x=u.x+dx*stop,z=u.z+dz*stop
 const blocked=!s.space.clear(x,z,1.23)||s.structures.blocked(x,z)||g.cars.some(c=>hypot(c.x-x,c.z-z)<3.85)||
   (!g.driving&&hypot(g.p.x-x,g.p.z-z)<2.3)||s.actors.some(v=>v!==u&&v.hp>0&&hypot(v.x-x,v.z-z)<(v.vehicle?3.9:1.85))
 const goal=blocked?0:min(4.8,Math.sqrt(u.advance*4))
 u.speed=blocked?0:min(goal,u.speed+dt*1.68)
 if(!u.speed)return
 const step=min(u.advance,u.speed*dt)
 u.x+=step*dx;u.z+=step*dz;u.advance-=step
 u.body.setTranslation(xyz(u.x,u.team?1.07:.95,u.z))
}
function stepPatrol(g,u,dt){
 const s=g.disaster,p=g.p
 if(u.hp<=0||u.disabled)return
 if(u.damage>=1){u.disabled=true;u.speed=0;return}
 u.wait-=dt;u.flash=max(0,u.flash-dt*6.5)
 const d=distance(u,p)
 if(d>112)return
 if(s.structures.layoutRevision)u.y=(u.vehicle?1.74:1.28)+s.structures.lift(u.x,u.z)
 if(u.vehicle)advancePatrol(g,u,dt)
 else{
   // Short patrol on the actual curb, never a straight line through houses.
   const phase=g.t*.86+u.id*2.6,offset=sin(phase)*min(2.35,u.room)
   const dx=u.cx+offset*u.dx-u.x,dz=u.cz+offset*u.dz-u.z
   const step=hypot(dx,dz),k=step>.0001?min(1,dt*2.15/step):0
   // The curb target can be clear on the far side of a wreck. Check
   // the actual next foot position as the patrol catches up to it.
   const x=u.x+dx*k,z=u.z+dz*k
   const free=hypot(x-p.x,z-p.z)>(g.driving?2.35:.72)&&s.space.clear(x,z,.34)&&!s.structures.blocked(x,z)
     &&!s.vehicles.some(c=>hypot(x-c.x,z-c.z)<3.1)
   u.speed=free&&k?min(2.15,step/dt):0
   if(free){u.x=x;u.z=z}
   const target=u.target
   const a=target&&u.wait>1?atan2(u.x-target.x,u.z-target.z):atan2(-u.dx*cos(phase),-u.dz*cos(phase))
   u.yaw+=atan2(sin(a-u.yaw),cos(a-u.yaw))*min(1,dt*7)
 }
 if(u.wait>0)return
 u.wait=.43+u.id%3*.063
 let best=u.vehicle?57:43,b=null
 if(u.team&&d<best&&(u.id%4===1||d<14)&&clearShot(g,u,p)){b=p;best=d*.47}
 for(const v of s.targets){
   if(v.drone&&u.id!==2&&u.id!==16)continue
   if(u.team===v.team||v.disabled||(v.drone?v.life:v.hp)<=0)continue
   const dd=distance(v,u)
   if(dd<best&&clearShot(g,u,v)){best=dd;b=v}
 }
 if(!b&&u.team&&d<best)b=p
 if(b&&volley(g,u,b)){
   u.target=b;u.wait=1.97+rand(s.seed*47)*1.8+(u.vehicle?.95:0)
 }
}
function stepDrone(g,u,dt){
 const s=g.disaster,p=g.p
 if(u.life<=0){
   if(g.t<u.respawn)return
   const a=p.angle+.72*sin(g.t+u.i)
   if(!placeDrone(s,u,p.x-39*sin(a),p.z-39*cos(a))){u.respawn=g.t+.5;return}
   Object.assign(u,{y:12,life:4,wait:2.1})
 }
 const a=p.angle+.95*sin(g.t*.49+u.i*2.1)+u.i*.46-.55
 const r=9+u.i*2.2,dx=p.x-sin(a)*r-u.x,dz=p.z-cos(a)*r-u.z
 const d=hypot(dx,dz),speed=min(d*1.9,9+min(32,d*.66)),k=dt*speed/(d||1)
 const h=3.85+u.i*.77+.49*sin(g.t*1.9+u.i)
 u.y+=(h-u.y)*dt*2
 const x=u.x,z=u.z
 s.air.move(u,dx*k,dz*k)
 if(s.structures.blocked(u.x,u.z,.86)){
   const nextX=u.x
   u.x=x
   if(s.structures.blocked(u.x,u.z,.86)||!s.air.clear(u.x,u.z)){
     u.z=z
     if(!s.structures.blocked(nextX,z,.86)&&s.air.clear(nextX,z))u.x=nextX
   }
 }
 u.wait-=dt;u.burn=max(0,u.burn-dt)
 if(u.wait<0){
   u.wait=.46
   if(distance(u,p)<36&&volley(g,u,p))u.wait=3.5+.35*u.i-.3*s.wave
 }
}
export function stepDisaster(g,dt,fire){
 const s=g.disaster
 if(g.t>=s.next)replenish(g,false)
 if(g.t>=s.wave*40&&s.wave<3){
   s.wave++;deploy(g);g.hp=min(100,g.hp+22)
   g.play('ready');g.info('Talas '+s.wave+' / 3  ·  Obnovljen štit')
 }
 for(let i=s.bolts.length-1;i>=0;i--)if((s.bolts[i].t-=dt)<=0)s.bolts.splice(i,1)
 if(!s.targets||s.targets.length!==s.actors.length+g.foes.length)s.targets=s.actors.concat(g.foes)
 if(!fire)s.assist=false
 if(fire&&g.cool<=0&&!g.reload)shoot(g)
 s.orion.step(dt)
 for(const u of s.actors)stepPatrol(g,u,dt)
 for(const u of g.foes)stepDrone(g,u,dt)
 if(!g.hp)g.finish(false)
 else if(g.t+1e-6>=s.limit){g.score+=Math.round(5*g.hp);g.finish(true)}
}
