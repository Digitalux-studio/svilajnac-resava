import {startDisaster,stepDisaster} from './disaster12.js'
import {createTraffic} from './traffic12.js'
import {carOnFootway17,limitDrive17} from './footways17.js'
import {impactDamage12,resetDamage12} from './damage12.js'
import {cinema,visits} from './neighbors8.js'
import {NearbySolids} from './collision.js'
import {stepSurface28} from './floorFinish28.js'
import {Walk28} from './walk28.js'
import {park,surface,grade,powertrain,tires,contact} from './drive5.js'
import {mobileDrive27,touchStart27} from './touchDrive27.js'
import {outside,dropOff,nearby,nearest,foot,ground,data} from './layout.js'
import R from '@dimforge/rapier3d-compat'
import {tasks,fleet,race,roads,nearLine} from './layout.js'
export const initPhysics=()=>R.init()
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angleTo=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const {sin,cos,PI}=Math,xyz=(x,y,z)=>({x,y,z}),rot=a=>({x:0,y:sin(a*.5),z:0,w:cos(a*.5)})
const closest=(a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b)
export class Game {
 constructor(blocks,emit){
   this.emit=emit
   this.trafficModel=createTraffic(true);this.trafficQuality=1
   this.wet=true
   this.world=new R.World(xyz(0,0,0))
   this.controller=this.world.createCharacterController(.036)
   this.controller.setSlideEnabled(true)
   const add=(x,z,w,d,h,a=0,base=0)=>this.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,base+h/2,z).setRotation(rot(a)))
   this.screenBody=add(cinema.x,cinema.z,cinema.w+.12,.12,cinema.y+cinema.h/2,cinema.yaw)
   this.screenBody.setEnabled(false)
   this.solids=new NearbySolids(blocks,add,c=>this.world.removeCollider(c,false))
   this.solids.sync(0,12)
   // Coarse street colliders include filled-in houses. Keep them for
   // movement and the camera. Game effects use the precise facade, door,
   // room and glazing query for every lot that has its own geometry.
   this.prop28=c=>{
     const key=this.solids.handles.get(c.handle)
     if(key===undefined)return true
     const world=this.disaster?.structures
     return world?.items[world.lookup.get(key)]?.kind!==0
   }
   this.cars=fleet.map(s=>({...s,body:add(s.x,s.z,1.84,3.98,1.43,s.angle)}))
   this.human=this.world.createCollider(R.ColliderDesc.capsule(.49,.34).setTranslation(0,.86,0))
   this.walk28=new Walk28(this)
   this.world.step()
   this.reset('home')
 }
 reset(mode,arrival){
   this.walk28.reset()
   this.touchDrive21=null
   this.encounters26=null
   this.encounterAt26=0;this.swing26=-1
   this.syncStructures(null)
   this.disaster?.clear();this.disaster=null
   this.trafficModel.reset(this);this.traffic=null
   this.walkNoticeAt=-10
   resetDamage12(this)
   this.projectionPreview=false
   this.screenUp=false;this.screenBody.setEnabled(false)
   this.solids.sync(0,12)
   this.destination=null;this.trail=[];this.meters=0;this.viewMode=0;this.orbit=0;this.orbitY=0;this.lookTime=0;this.mode=mode;this.t=0;this.phase=0;this.driving=null;this.p={x:-6.5,z:12.22,y:1.68,angle:2.74,pitch:-.045}
   this.onFootSpeed=0;this.onFootAngle=0
   this.jumpBuffered=false;this.neighbors=null;this.strolling=mode==='walk';this.slowWalk=false
   if(this.strolling){
     this.mode='free'
     Object.assign(this.p,{x:-24.21,z:29.95,angle:2.946,pitch:.032})
     this.solids.sync(this.p.x,this.p.z)
   }
   if(mode==='home')Object.assign(this.p,{x:-53.1,z:99})
   this.score=0;this.fired=0;this.hits=0;this.charge=12;this.hp=100;this.streak=0
   this.cool=this.reload=this.lastHurt=this.interact=this.lastCrash=this.useWait=0;this.foot=0;this.steps=0
   this.finished=false;this.foes=[];this.orbs=[];this.sprint=false;this.zoom=false;this.sway=0
   this.jump=this.lift=this.kick=this.roll=0;this.held={};this.tap=false;this.danger=0;this.recallAt=-10
   this.cars.forEach((c,i)=>{
      Object.assign(c,fleet[i]);park(c,i);c.raceTune=mode==='race';this.place(c)
   })
   if(mode==='race'||mode==='free'||mode==='disaster'){
     const c=this.cars[0],start=touchStart27(this)
     if(start)Object.assign(c,start)
     this.place(c);this.enter(c)
   }else{this.human.setEnabled(true);this.syncPlayer()}
   this.world.step()
   if(mode==='mission')this.deploy()
   if(mode==='disaster'){
     if(arrival?.eye)this.placeVisitor(arrival)
     startDisaster(this)
   }
 }
 get target(){
   if(this.disaster?.online)return this.disaster.goal
   if(this.mode==='free')return this.destination
   if(this.mode==='race'){const p=race[Math.min(this.phase,race.length-1)];return {x:p[0],z:p[1]}}
   if(this.mode==='mission')return tasks[Math.min(this.phase,tasks.length-1)]
   return null
 }
 get nearCar(){return !this.walk28.inside&&this.cars.find((c,i)=>dist(c,this.p)<3.9&&(!this.disaster||c.damage<1)&&(!this.disaster?.online||this.disaster.available(i)))}
 syncStructures(structures){
   this.solids.setDamage(structures)
 }
 get living(){return this.foes.filter(d=>d.life>0)}
 syncPlayer(){
   this.human.setTranslation(xyz(this.p.x,.86+this.lift+this.walk28.height,this.p.z))
 }
 place(c){
   c.body.setTranslation(xyz(c.x,.715,c.z));c.body.setRotation(rot(c.angle))
 }
 play(name){this.emit('sound',name)}
 info(text){this.emit('notice',text)}
 enter(c){
   if(this.disaster&&c.damage>=1)return
   this.walk28.reset()
   this.touchDrive21=null
   this.roll=c.roll
   this.orbit=this.orbitY=0;this.driving=c;this.human.setEnabled(false)
   this.p.x=c.x;this.p.z=c.z;this.p.angle=c.angle;this.p.pitch=0
   this.onFootSpeed=0;this.lift=this.jump=0;this.zoom=false;this.sway=0;this.play('enter')
 }
 canExitAt(x,z){
   // Thin wall colliders leave the inside of intact buildings empty.
   // In a changing city the live parcel index replaces the static map.
   const city=this.disaster?.structures
   if(city?city.blocked(x,z,.38):!outside(x,z))return false
   return !this.world.intersectionWithShape(xyz(x,.86,z),rot(0),this.human.shape)
 }
 useCar(){
   if(this.mode==='race'){this.info('Trka je u toku');return}
   if(this.walk28.inside)return
   const c=this.driving
   if(!c){
      if(this.nearCar)this.enter(this.nearCar)
      else this.info('Priđi vozilu označenom na mapi')
   }else{
      if(Math.hypot(c.speed,c.side)>6){this.info('Uspori da izađeš iz auta');return}
      for(const sign of [-1,1,0]){
        const d=sign===0?3.1:0
        for(let k of [1,-1]){
          let x=c.x+sign*1.72*cos(c.angle)+k*d*sin(c.angle),z=c.z-sign*1.72*sin(c.angle)+k*d*cos(c.angle)
          if(!this.canExitAt(x,z))continue
          this.driving=null;this.touchDrive21=null;park(c);this.roll=0
          this.p.x=x;this.p.z=z;this.p.y=1.68;this.p.angle=this.target?angleTo(this.p,this.target):c.angle
          // Keep the first-person camera and aim on the same slight down-angle.
          // An exactly horizontal exit can clip the foreground on mobile WebGL.
          this.p.pitch=this.disaster?-.04:0
          this.human.setEnabled(true);this.syncPlayer();this.world.step();this.play('exit');return
        }
      }
      this.info('Pomeri auto na širi prostor')
   }
 }
 leaveWreck(){
   const c=this.driving
   if(!c||c.damage<1)return
   park(c)
   this.emit('burst',{x:c.x,y:1,z:c.z})
   this.useCar()
   if(this.driving){
     // A tight corner can block both doors and the normal rear exit.
     for(let i=0;i<72;i++){
       const r=3.25+Math.floor(i/12)*.69,a=c.angle+i*PI/6
       const x=c.x+r*sin(a),z=c.z+r*cos(a)
       if(!this.canExitAt(x,z))continue
       this.driving=null;this.touchDrive21=null;this.roll=0
       Object.assign(this.p,{x,z,y:1.68,pitch:-.04})
       this.human.setEnabled(true);this.syncPlayer();this.world.step()
       break
     }
   }
   if(this.driving){this.hp=0;this.finish(false);return}
   this.info('Vozilo je uništeno · Nastavi peške')
 }
 recall(){
   if(this.t-this.recallAt<2)return
   let c=this.driving||this.cars.reduce((a,b)=>dist(a,this.p)<dist(b,this.p)?a:b)
   let options=[]
   for(let r of nearby(this.p.x,this.p.z,250)){
     if(r[6]===4)continue
     let [x,z,u,v]=r,dx=u-x,dz=v-z,l=Math.hypot(dx,dz)
     for(let s=Math.min(l*.5,2);s<l;s+=3){
       let a=x+s*dx/l,b=z+s*dz/l,d=Math.hypot(a-this.p.x,b-this.p.z)
       if(!this.driving&&d<3.3)continue
       let angle=Math.atan2(-dx,-dz)
       if(Math.abs(wrap(angle-this.p.angle))>PI/2)angle+=PI
       options.push({x:a,z:b,d,angle})
     }
   }
   if(!options.length){
     let f=nearest(this.p.x,this.p.z,r=>r[6]!==4)
     options.push({...f,angle:Math.atan2(f.r[0]-f.r[2],f.r[1]-f.r[3])})
   }
   options.sort((a,b)=>a.d-b.d)
   // Retry the same launch lane near Mara. If traffic occupies it, the
   // usual collision checks below fall through to another valid place.
   const start=touchStart27(this)
   if(start&&this.driving===this.cars[0]&&dist(this.p,start)<11.5&&Math.cos(this.p.angle-start.angle)>0)options.unshift(start)
   for(const o of options){
     if(carOnFootway17(o.x,o.z,o.angle))continue
     if(this.solids.sync(o.x,o.z))this.world.step()
     if(!outside(o.x,o.z)||this.world.intersectionWithShape(xyz(o.x,.715,o.z),rot(o.angle),c.body.shape,undefined,undefined,c.body))continue
     c.x=o.x;c.z=o.z;c.angle=o.angle;park(c);this.place(c)
     if(this.driving)this.enter(c)
     this.world.step()
     if(this.mode==='race')this.t+=3
     this.recallAt=this.t
     this.info(this.driving?'Auto je vraćen na ulicu'+(this.mode==='race'?'  +3 s':''):'Auto je na ulici  ·  '+Math.round(o.d)+' m')
     return
   }
   this.solids.sync(this.p.x,this.p.z)
   this.info('Nema slobodnog mesta u blizini')
 }
 visit(site){
   this.projectionPreview=false
   if(this.mode!=='free'||!site?.eye)return false
   return this.placeVisitor(site)
 }
 placeVisitor(site){
   let [cx,cz,ax,az,h]=site.eye
   if(this.solids.sync(cx,cz))this.world.step()
   const door=site.gate28
   if(door){
     // Sweep from this door outwards. A clear patch on the far side of
     // a fence is not a valid place to start the on-foot demonstration.
     const {x,z,nx,nz}=door,range=Math.hypot(cx-x,cz-z)
     const from=xyz(x+.67*nx,.86,z+.67*nz)
     const hit=this.world.castShape(from,rot(0),xyz(nx,0,nz),this.human.shape,
       .062,range-.67,true,undefined,undefined,this.human)
     let depth=hit?Math.max(1.16,.67+hit.time_of_impact-.085):range
     while(depth>1.16&&!outside(x+nx*depth,z+nz*depth))depth=Math.max(1.16,depth-.35)
     cx=x+nx*depth;cz=z+nz*depth
     h=1.68-.073*depth
   }
   const angles=site.unit?[0,1,2,3,4,5]:[0,.65,1.3,2.6,4.9,7.5]
   for(const r of angles){
     const n=r?16:1
     for(let i=0;i<n;i++){
       let x=cx+sin(i*2*PI/n)*r,z=cz+cos(i*2*PI/n)*r
       if(site.unit){
         const {a,w}=site.unit
         const d=Math.max(1.21,Math.hypot(cx-ax,cz-az)-r*.95)
         const offset=(i%2?-1:1)*Math.ceil(i*.5)*Math.min(.33,w/17)
         x=ax+d*sin(a)+offset*cos(a);z=az+d*cos(a)-offset*sin(a)
         if(!outside((x+ax)/2,(z+az)/2))continue
         const v=Math.hypot(x-ax,z-az)
         if(this.ray(xyz(x,1.53,z),xyz((ax-x)/v,0,(az-z)/v),v,this.human)<v-.39)continue
       }
       if(!outside(x,z)||this.world.intersectionWithShape(xyz(x,.86,z),rot(0),this.human.shape,undefined,undefined,this.human))continue
       if(this.driving){park(this.driving);this.roll=0}
       this.walk28.reset()
       this.onFootSpeed=0;this.driving=null;this.touchDrive21=null;this.human.setEnabled(true)
       this.destination=null;this.viewMode=this.jump=this.lift=this.sway=this.orbit=this.orbitY=0
       const pitch=Math.atan2(h-1.68+ground(ax,az)-ground(x,z),Math.hypot(x-ax,z-az))
       Object.assign(this.p,{x,z,y:1.68,angle:Math.atan2(x-ax,z-az),pitch})
       this.syncPlayer();this.world.step();this.emit('travel',site)
       return true
     }
   }
   this.solids.sync(this.p.x,this.p.z);this.world.step()
   return false
 }
 travel(dest){
   if(this.mode!=='free')return false
   if(!this.driving&&dest.eye)return this.visit(dest)
   const options=[],car=this.driving
   const anchor=car?dropOff(dest):dest
   for(const r of new Set(nearby(anchor.x,anchor.z,165))){
     if(r[6]===4&&car)continue
     const f=foot(anchor.x,anchor.z,r),l=r[11]
     for(const plus of [0,4.5,-4.5,9,-9]){
       const t=clamp(f.t+plus/l,0,1)
       const x=r[0]+t*(r[2]-r[0]),z=r[1]+t*(r[3]-r[1])
       options.push({x,z,angle:Math.atan2(r[0]-r[2],r[1]-r[3]),d:Math.hypot(anchor.x-x,anchor.z-z)+(r[6]===0?8:0)})
     }
   }
   if(!options.length){
     const f=nearest(dest.x,dest.z,r=>!car||r[6]!==4)
     options.push({...f,angle:Math.atan2(f.r[0]-f.r[2],f.r[1]-f.r[3])})
   }
   for(let o of options.sort((a,b)=>a.d-b.d)){
     if(car&&carOnFootway17(o.x,o.z,o.angle))continue
     if(this.solids.sync(o.x,o.z))this.world.step()
     const shape=car?car.body:this.human
     if(!outside(o.x,o.z)||this.world.intersectionWithShape(xyz(o.x,car?.715:.86,o.z),rot(o.angle),shape.shape,undefined,undefined,shape))continue
     if(car){
       if(Math.abs(wrap(angleTo(o,dest)-o.angle))>PI/2)o.angle+=PI
       Object.assign(car,{x:o.x,z:o.z,angle:o.angle});park(car);this.place(car);this.enter(car)
     }else{
       this.walk28.reset()
       this.jump=this.lift=0;Object.assign(this.p,{x:o.x,z:o.z,y:1.68,angle:angleTo(o,dist(o,dest)<1&&Math.hypot(dest.x+47.86,dest.z-313.86)<.1?{x:-50.4,z:318.4}:dest),pitch:0});this.syncPlayer()
     }
     this.orbit=this.orbitY=0
     this.world.step();this.destination=dist(this.p,dest)>12?dest:null;this.emit('travel',dest);this.info(dest.title);return true
   }
   this.solids.sync(this.p.x,this.p.z)
   this.world.step()
   return false
 }
 deploy(){
   const t=this.target
   this.orbs=[];this.interact=0
   this.foes=(t.bots||[]).map(([x,z],i)=>({x,z,y:2.7+i*.26,ax:x,az:z,i,life:this.phase===2?4:3,burn:0,wait:1.6+i*.68}))
   if(this.phase===3){
     this.trail=[{x:this.p.x,z:this.p.z}]
     this.foes=[0,1].map(i=>({x:this.p.x,z:this.p.z,y:5,i,life:4,burn:0,wait:3.9+i*1.8,follow:0}))
   }
 }
 load(){
   if(this.reload||this.charge===12||this.driving&&!this.disaster)return
   this.reload=1.25;this.play('charge')
 }
 walk(dt,k){
   const p=this.p,walk=this.walk28
   walk.update()
   p.angle+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*dt*2.26
   p.pitch=clamp(p.pitch+((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*dt*1.7,-1.24,1.26)
   const stick=k.walk21,heading=stick?.heading??p.angle
   const a=stick?1:+!!k.KeyW-+!!k.KeyS,b=stick?0:+!!k.KeyD-+!!k.KeyA
   this.zoom=!!k.zoom;this.sprint=(stick?stick.strength>.8:!!k.ShiftLeft)&&!this.zoom&&!!a
   const easy=this.slowWalk&&!this.sprint&&this.mode==='free'
   const indoor=walk.inside,stairs=indoor?.onStair
   const wanted=(easy?1.48:stairs?(this.sprint?2.48:1.84):indoor?(this.sprint?3.56:this.zoom?1.37:2.32):this.zoom?2.4:this.sprint?7.1:3.85)*(stick?.strength??1)*(stick?.pace??1)
   // Build up stride from the previous resolved step. Keep an immediate
   // stop at a shop door, even while the pose blends to idle.
   const paced=this.mode==='free'&&this.viewMode===1&&!indoor
   const speed=(paced?closest(this.onFootSpeed,wanted,dt*(wanted>this.onFootSpeed?25:32)):wanted)/Math.max(1,Math.hypot(a,b))
   if(!stairs&&(k.Space||this.jumpBuffered)&&this.lift<.001&&this.jump<=0){this.jump=5.45;k.Space=false}
   this.jumpBuffered=false
   this.jump-=dt*14
   let dx=(-sin(heading)*a+cos(heading)*b)*speed*dt,dz=(-cos(heading)*a-sin(heading)*b)*speed*dt
   // Slide along a nearby person instead of passing through a torso.
   // Never force a stationary player through a wall or shift the camera on arrival.
   if(!indoor&&this.mode==='free'&&this.neighbors&&(dx||dz))for(const o of this.neighbors){
     if(o.d>1.4||o.alpha<.35||o.seated)continue
     const u=p.x-o.x,v=p.z-o.z,d=Math.hypot(u,v),r=o.child?.58:.68
     if(d<.001||d>r+.16)continue
     const approach=(dx*u+dz*v)/d
     if(approach<0&&d+approach<r){
       const k=(Math.min(0,d-r)-Math.min(0,d+approach-r))/d
       dx+=k*u;dz+=k*v
     }
   }
   const dy=Math.max(-this.lift,this.jump*dt)
   let m=walk.move(dx,dz,dy)
   if(!m){
     this.controller.computeColliderMovement(this.human,xyz(dx,dy,dz))
     m=this.controller.computedMovement()
   }else if(dy>0&&m.y<dy-1e-5)this.jump=0
   p.x+=m.x;p.z+=m.z;this.lift=Math.max(0,this.lift+m.y)
   if(this.jump<0&&m.y>dt*this.jump+.0002)this.jump=0
   this.syncPlayer()
   const moved=Math.hypot(m.x,m.z)
   this.onFootSpeed=Math.min(moved/dt,7.15)||0
   if(moved>.0001)this.onFootAngle=Math.atan2(-m.x,-m.z)
   this.sway=closest(this.sway,moved>.001?(easy?.55:1):0,dt*6)
   const climbing=walk.inside?.onStair,stride=climbing?.53:easy||walk.inside?.791:1.95
   this.foot+=moved*(walk.inside?Math.PI/stride:easy?3.97:this.sprint?1.32:1.68)
   this.meters+=moved;this.steps+=moved
   if(this.steps>stride&&this.lift<.04){this.steps=0;this.play(stepSurface28(walk))}
   p.y=1.68+this.lift+walk.height+(climbing?.009:walk.inside?.016:.038)*this.sway*sin(this.foot*2)
   if(this.mode==='mission'&&(k.fire||this.tap||k.KeyQ)&&this.cool<=0&&!this.reload)this.pulse()
   this.tap=false
 }
 drive(dt,k){
   const c=this.driving,p=this.p
   const before=c.speed,grip=powertrain(c,k,dt,this.wet,surface(c),grade(c),mobileDrive27(this,k))
   if(this.disaster?.online&&c.damage>.35)c.speed*=Math.exp(-dt*(c.damage-.35)*.9)
   let delta=c.yawRate*dt
   const a=c.angle-delta
   if(delta&&!carOnFootway17(c.x,c.z,a)&&!this.world.intersectionWithShape(xyz(c.x,.715,c.z),rot(a),c.body.shape,undefined,undefined,c.body)){
     c.angle=a;c.body.setRotation(rot(a))
   }else if(delta){
     delta=c.yawRate=0
   }
   tires(c,delta,dt,grip,before)
   const dx=(-sin(c.angle)*c.speed+cos(c.angle)*c.side)*dt
   const dz=(-cos(c.angle)*c.speed-sin(c.angle)*c.side)*dt
   this.roll=c.roll
   if(!dx&&!dz){p.angle=c.angle;p.y=1.39;return}
   this.controller.computeColliderMovement(c.body,xyz(dx,0,dz))
   const m=this.controller.computedMovement()
   const impact=contact(c,dx-m.x,dz-m.z,dt)
   if(impact>1.75)impactDamage12(this,c,impact,dx-m.x,dz-m.z)
   if(impact>4.4&&this.t>this.lastCrash+.55){
     this.play('crash');this.emit('shake',.06+.16*c.impact);this.lastCrash=this.t
   }
   if(limitDrive17(c,m,dt)&&this.t-this.walkNoticeAt>5){
     this.walkNoticeAt=this.t
     this.info('Pešačka zona  ·  Izađi iz auta za nastavak šetnje')
   }
   c.x+=m.x;c.z+=m.z
   this.meters+=Math.hypot(m.x,m.z);this.place(c);p.x=c.x;p.z=c.z;p.angle=c.angle;p.y=1.39
 }
 propHit28(p,dir,limit,ignore=this.human){
   return this.world.castRay(new R.Ray(p,dir),limit,true,undefined,undefined,ignore,undefined,this.prop28)
 }
 sight28(p,dir,limit,ignore=this.human){
   const city=this.disaster?.structures
   if(!city)return this.ray(p,dir,limit,ignore)
   const stop=this.propHit28(p,dir,limit,ignore)?.timeOfImpact??limit
   return city.trace(p,dir,stop)?.distance??stop
 }
 // Movement, travel encounters and the camera keep their street query.
 ray(p,dir,max,ignore=this.human){
   return this.world.castRay(new R.Ray(p,dir),max,true,undefined,undefined,ignore)?.timeOfImpact??max
 }
 pulse(){
   const p=this.p,d=xyz(-sin(p.angle)*cos(p.pitch),sin(p.pitch),-cos(p.angle)*cos(p.pitch))
   let l=this.ray(p,d,88),hit=null
   if(d.y<0)l=Math.min(l,-p.y/d.y)
   for(const bot of this.living){
     const x=bot.x-p.x,y=bot.y-p.y,z=bot.z-p.z
     const t=x*d.x+y*d.y+z*d.z
     if(t<=0||t>l)continue
     if(x*x+y*y+z*z-t*t<(.79+Math.min(.4,t*.019))**2){l=t;hit=bot}
   }
   const end=xyz(p.x+d.x*l,p.y+d.y*l,p.z+d.z*l)
   this.emit('beam',{end,hit:!!hit});this.charge--;this.cool=.148;this.kick=1;this.fired++;this.play('pulse')
   if(hit){
     hit.life--;hit.burn=.1;this.hits++
     if(hit.life<=0){this.score+=120;this.play('down');this.emit('burst',hit)}
     else {this.score+=25;this.play('hit')}
   }
   if(!this.charge)this.load()
 }
 combat(dt){
   const p=this.p,goal=this.target,foes=this.living
   this.danger=0
   if(this.phase===3){
     if(dist(goal,p)<10){this.finish(true);return}
     if(dist(this.trail.at(-1),p)>.9)this.trail.push({x:p.x,z:p.z})
   }
   for(const d of foes){
     const t=this.t*1.13+d.i*1.68
     d.burn=Math.max(0,d.burn-dt)
     if(this.phase===3){
       // Pursuers follow the player's previous turns rather than crossing city blocks.
       const lag=7+d.i*5,limit=Math.max(0,this.trail.length-lag-1)
       if(d.follow<limit){
         const dest=this.trail[d.follow+1],l=dist(dest,d),f=Math.min(1,dt*(10.8+d.i*.35)/(l||.001))
         d.x+=(dest.x-d.x)*f;d.z+=(dest.z-d.z)*f
         if(f===1)d.follow++
       }
       d.y=3.55+d.i*.94+.32*sin(t)
     }else{
       d.x=d.ax+sin(t)*1.55;d.z=d.az+cos(t*.9)*1.2;d.y=2.76+sin(t*1.41)*.52+d.i*.19
     }
     const l=dist(d,p)
     if(l>29)continue
     const v=xyz(p.x-d.x,p.y-d.y,p.z-d.z),len=Math.hypot(v.x,v.y,v.z)
     v.x/=len;v.y/=len;v.z/=len
     const ray=this.world.castRay(new R.Ray(d,v),len,true,undefined,undefined,this.human,undefined,c=>c!==this.driving?.body)
     if(ray&&ray.timeOfImpact<len-.1)continue
     this.danger=Math.max(this.danger,1-l/36)
     d.wait-=dt
     if(d.wait<=0){
       d.wait=3.35-this.phase*.27+Math.random()*.65
       this.orbs.push({...xyz(d.x,d.y,d.z),vx:v.x*14,vy:v.y*14,vz:v.z*14,ttl:2.55})
     }
   }
   this.orbs=this.orbs.filter(o=>{
     o.ttl-=dt
     const l=14*dt
     if(this.ray(o,xyz(o.vx/14,o.vy/14,o.vz/14),l,this.driving?.body||this.human)<l)return false
     o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt
     if(dist(o,p)<(this.driving?1.56:.75)&&Math.abs(p.y-o.y)<1.1){
       this.hp=Math.max(0,this.hp-(this.driving?5:9));this.lastHurt=this.t;this.play('hurt');this.emit('hurt')
       if(!this.hp)this.finish(false)
       return false
     }
     return o.ttl>0&&o.y>0
   })
   if(this.t-this.lastHurt>6&&this.danger<.15)this.hp=Math.min(100,this.hp+dt*6)
   if(this.phase<3&&!foes.length&&dist(p,goal)<3.65&&!this.driving&&this.held.KeyE){
     this.interact+=dt
     if(this.interact>=1.15){
       this.phase++;this.hp=Math.min(100,this.hp+33);this.score+=350;this.charge=12;this.reload=0
       this.play('interact');this.deploy();this.info(this.phase===3?'Potera! Vrati se na trg ili isključi pratioce.':'Veza prekinuta  ·  '+this.target.title)
     }
   }else this.interact=0
 }
 finish(ok){
   if(this.finished)return
   this.finished=true;this.play(ok?'win':'fail');this.emit('finish',ok)
 }
 tick(dt){
   if(this.finished)return
   if(this.disaster)this.syncStructures(this.disaster.structures)
   const projecting=!!(this.mode==='free'&&(this.projectionPreview||this.story?.screen)&&dist(this.p,visits[3])<32)
   if(projecting!==this.screenUp){
     this.screenBody.setEnabled(projecting);this.screenUp=projecting
     this.world.step()
   }
   this.t+=dt;this.cool-=dt;this.kick=Math.max(0,this.kick-dt*8.2)
   if(this.reload>0){this.reload=Math.max(0,this.reload-dt);if(!this.reload){this.charge=12;this.play('ready')}}
   const pulse=this.disaster&&(this.tap||this.held.fire||this.held.KeyQ)
   if(this.disaster?.online&&(!this.hp||this.disaster.waiting)){this.disaster.tick(dt,false);this.tap=false;return}
   if(this.driving)this.drive(dt,this.held);else this.walk(dt,this.held)
   this.solids.sync(this.p.x,this.p.z)
   if(this.mode==='free')this.traffic=this.trafficModel.update(this.t,dt,this,this.trafficQuality)
   this.world.step()
   if(this.disaster){
     if(this.disaster.online)this.disaster.tick(dt,pulse)
     else{
       stepDisaster(this,dt,pulse)
       if(!this.finished&&this.driving?.damage>=1)this.leaveWreck()
     }
     this.tap=false
   }
   else if(this.mode==='mission')this.combat(dt)
   if(this.mode==='free'&&this.destination&&!this.destination.story&&!this.destination.photo&&dist(this.p,this.destination)<(this.destination.unit?3.6:7)){this.info('Na odredištu  ·  '+this.destination.title);this.destination=null;this.play('checkpoint')}
   if(this.mode==='race'&&dist(this.p,this.target)<9.25){
     this.phase++;this.play('checkpoint')
     if(this.phase===race.length)this.finish(true)
   }
 }
}
