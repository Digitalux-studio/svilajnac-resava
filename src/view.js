import {walkDisplay28} from './walkDisplay28.js'
import {size21} from './display21.js'
import {disasterFX} from './disasterFx12.js'
import {campaignPatrol} from './campaignPatrol.js'
import {makeWalkers} from './walkers.js'
import {impactDisplay} from './impact26.js'
import {scars27} from './scars27.js'
import {updateCrops12} from './crop12.js'
import {syncDamage12} from './damageView12.js'
import {createSwifts} from './skyBirds8.js'
import {chaseRig,boarding} from './chase5.js'
import {roadFX} from './roadFx5.js'
import {rise} from './promenade.js'
import * as T from 'three'
import {shoulder} from './shoulder.js'
import {makeGrade} from './grade.js'
import {atmosphere,makeShadow,shared} from './graphics.js'
import {createCar,createDrone,createPulse,createParkedCar} from './models.js'
import {city} from './world.js'
import {race,ground,route,course,nearest} from './layout.js'
import {createLife} from './life.js'
import {clamp,wrap,angleTo,dist} from './simulation.js'
const {sin,cos,PI}=Math,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sphere=new T.IcosahedronGeometry(1,1)
const unlit=color=>new T.MeshBasicMaterial({color})
const ring=new T.TorusGeometry(1,.024,6,56)
export class View{
 constructor(canvas,initialSun=0,profile='balanced'){
   this.profile=profile
   this.canvas=canvas
   const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:matchMedia('(pointer:coarse)').matches?'default':'high-performance',alpha:false})
   renderer.autoClear=false;renderer.info.autoReset=false
   const scene=this.scene=new T.Scene(),camera=this.camera=new T.PerspectiveCamera(68,1,.11,800)
   // The world origin never moves. Updating its identity matrix would
   // force every static block to multiply world matrices on each frame.
   scene.matrixAutoUpdate=false
   this.atmo=atmosphere(scene,renderer,initialSun);this.grade=makeGrade(renderer)
   this.city=city(scene);this.life=createLife(scene);this.swifts=createSwifts(scene);this.ready=Promise.all([this.city.ready,this.atmo.ready])
   this.walkRooms=walkDisplay28(scene,this.city.probe28,this.city.wear)
   this.level=1;this.wet=.31
   const arrowGeo=new T.BufferGeometry(),coords=[]
   for(const s of [-1,1]){
     const pt=[[0,0,-.46],[s*.66,0,.14],[s*.66,0,.39],[0,0,-.15]]
     for(let i of [0,1,2,0,2,3])coords.push(...pt[i])
   }
   arrowGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
   this.arrows=new T.InstancedMesh(arrowGeo,new T.MeshBasicMaterial({color:0xffbf24,transparent:true,opacity:.87,depthWrite:false,side:T.DoubleSide,toneMapped:false}),15)
   this.arrows.frustumCulled=false;this.arrows.count=0;this.scene.add(this.arrows);this.arrow=new T.Object3D()
   const shadow=this.shadow=makeShadow()
   this.shoulder=shoulder(scene,shadow)
   this.marks=impactDisplay(scene);this.scars27=scars27(scene)
   this.patrol26=campaignPatrol(scene,makeWalkers)
   this.hands=new T.Scene();this.hcam=new T.PerspectiveCamera(68,1,.035,6)
   const sun=new T.DirectionalLight(0xffe2b5,2.42);sun.position.set(-2,5,2.1)
   this.pulse=createPulse();this.hands.add(sun,new T.HemisphereLight(0xf6fbff,0xf3e4dc,1.9),this.pulse)
   this.bots=Array.from({length:5},()=>{
     const body=createDrone(),shade=shadow(2.3,2),glow=new T.Mesh(sphere,unlit(0xff532c))
     body.traverse(obj=>obj.castShadow=false);scene.add(body,shade,glow);return {body,shade,glow}
   })
   this.orbs=Array.from({length:15},()=>{
     const core=new T.Mesh(sphere,unlit(0xffdb76));core.scale.setScalar(.154)
     const halo=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xff3b19,transparent:true,opacity:.65}));halo.scale.setScalar(1.79)
     core.add(halo);scene.add(core);return core
   })
   this.ring=new T.Mesh(ring,unlit(0xffbe28));this.ring.rotation.x=PI/2
   const pillar=new T.Mesh(new T.CylinderGeometry(.06,.06,3,8),unlit(0xffce34))
   this.point=new T.Group();this.point.add(pillar);pillar.position.y=1.52
   for(let i=0;i<3;i++){
     const r=new T.Mesh(ring,unlit(0xffc72a));r.rotation.x=PI/2;r.position.y=.3+i*.2;r.scale.setScalar(.52-i*.08);this.point.add(r)
   }
   scene.add(this.ring,this.point)
   // Poles and a striped crossbar make the next timed gate visible from the previous turn.
   const gate=this.gate=new T.Group(),gold=unlit(0xffc126),white=unlit(0xfff6de),ink=unlit(0x182230)
   const bar=(x,y,w,h,m)=>{let b=new T.Mesh(new T.BoxGeometry(w,h,.16),m);b.position.set(x,y,0);gate.add(b)}
   for(const side of [-1,1]){
     bar(5.35*side,2.7,.145,5.4,gold)
     bar(5.35*side,.47,.41,.94,ink)
     for(let j=0;j<3;j++)bar(5.35*side,.22+j*.26,.43,.12,gold)
   }
   bar(0,5.48,10.88,.31,gold)
   for(let i=-8;i<=8;i++)for(let j=0;j<2;j++)bar(.27*i,5.77+.27*j,.27,.27,(i+j)%2?ink:white)
   scene.add(gate)
   this.trails=roadFX(scene);this.rig=chaseRig()
   this.spark=[];this.shake=0;this.chase=0;this.prevDrive=null;this.quality=1;this.resize()
 }
 // compileAsync links programs but does not draw instanced streams or
 // upload their attributes. Exercise real draws under the loading screen
 // with both basins and the town hall. Its flags, sign atlas and buffers
 // first appear together on the fast approach via Svetog Save. Keep the car
 // camera, local ground tiles and simulation untouched.
 primeCenter(){
   const points=this.city.places.filter(p=>p.k==='fountain'||p.k==='jet'||p.k==='town')
   if(points.length!==3)return
   const root=points[0].model.parent
   const {scene,renderer:r}=this,states=[]
   const keep=(o,v)=>{states.push([o,o.visible]);o.visible=v}
   const cam=this.camera.clone()
   cam.fov=70;cam.aspect=1.7;cam.position.set(-257,162,392)
   cam.lookAt(13,1,279);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   const shadows=r.shadowMap.needsUpdate
   try{
     for(const obj of scene.children)if(obj!==root&&!obj.isLight&&obj!==this.atmo.sunlight.target)keep(obj,false)
     for(const obj of root.children)keep(obj,points.some(t=>t.model===obj))
     r.shadowMap.needsUpdate=false
     if(!this.grade.prime(scene,cam))this.grade.render(scene,cam,this.level,this.atmo)
   }finally{
     for(const [obj,show] of states)obj.visible=show
     r.shadowMap.needsUpdate=shadows
   }
 }
 init(g){
    this.game=g
    // Center ambient traffic and culling on the car in the title shot.
    // The placeholder player for this shot is still in the pedestrian zone.
    this.titleGame={mode:'home',p:{x:.25,z:12.2},cars:g.cars,solids:g.solids}
    this.simpleCars=g.cars.map((c,i)=>{
      const car=createParkedCar(c.color,i,true);this.scene.add(car);return car
    })
    this.carShadows=[]
    this.cars=g.cars.map((c,i)=>{
      const m=createCar(c.color,i),shade=this.shadow(3.45,5.97);m.traverse(obj=>obj.castShadow=false)
      this.carShadows.push(shade);this.scene.add(m,shade);return m
    })
 }
 resize(){
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
   this.camera.aspect=this.hcam.aspect=w/h
   this.hcam.updateProjectionMatrix()
   this.camera.updateProjectionMatrix()
   const [width,height]=size21(w,h,devicePixelRatio,this.profile,this.quality)
   // Avoid resetting a ready swapchain on a browser toolbar or duplicate resize event.
   if(this.canvas.width!==width || this.canvas.height!==height){
     this.renderer.setDrawingBufferSize(width,height,1)
   }
 }
 setFilm(on){this.grade.setFilm(on);this.atmo.setFilm(on)}
 setLevel(level,profile=this.profile){
   this.profile=profile;this.level=level;this.atmo.quality(level);this.quality=1;this.resize()
 }
 navigation(time){
   const g=this.game,path=this.map?.routeLine,a=this.arrows,p=g.p
   a.count=0
   if(!path?.length||!g.target||(!g.driving&&!(g.mode==='free'&&g.target.unit)))return
   const walk=!g.driving
   this.arrow.scale.setScalar(walk?.42:1)
   let phase=walk?1.24+time*.94%2.6:3+time*3%5
   for(let i=1;i<path.length&&a.count<15;i++){
     const f=path[i-1],t=path[i],l=dist(f,t)
     if(!l||l<.05)continue
     while(phase<l&&a.count<15){
       const x=f.x+(t.x-f.x)*phase/l,z=f.z+(t.z-f.z)*phase/l
       if(Math.hypot(x-p.x,z-p.z)>(walk?32:98)){a.instanceMatrix.needsUpdate=true;return}
       this.arrow.position.set(x,ground(x,z)+(walk?.136+rise(x,z):.155),z)
       this.arrow.rotation.y=angleTo(f,t)
       this.arrow.updateMatrix();a.setMatrixAt(a.count++,this.arrow.matrix);phase+=walk?2.6:5
     }
     phase-=l
   }
   a.instanceMatrix.needsUpdate=true
 }
 effect(type,d){
   if(type==='shake')this.shake=d
   if(type==='hurt')this.shake=.14
   if(type==='beam'){
      const b=v(d.end.x,d.end.y+ground(d.end.x,d.end.z),d.end.z),a=this.pulse.userData.tip.clone().applyMatrix4(this.pulse.matrixWorld).applyMatrix4(this.camera.matrixWorld)
      const direction=b.clone().sub(a),l=direction.length()
      const ray=new T.Mesh(new T.CylinderGeometry(.019,.007,l,5),new T.MeshBasicMaterial({color:0x43faff,transparent:true,opacity:.84}))
      ray.position.copy(a).lerp(b,.5);ray.quaternion.setFromUnitVectors(v(0,1,0),direction.normalize())
      this.scene.add(ray);this.spark.push({m:ray,t:.073,beam:true})
      if(l<87)this.particles(d.end,d.hit?0xffad42:0x89f5ff,7)
   }
   if(type==='burst')this.particles(d,0xff783c,29)
 }
 particles(o,c,count){
   for(let i=0;i<count;i++){
     const m=new T.Mesh(sphere,unlit(i%4?c:0xfffbc8))
     m.scale.setScalar((count>20?.11:.058)*(.7+Math.random()))
     m.position.set(o.x,o.y+ground(o.x,o.z),o.z);this.scene.add(m)
     this.spark.push({m,t:.25+Math.random()*.42,s:v(Math.random()*8-4,Math.random()*6-1,Math.random()*8-4)})
   }
 }
 cancelDoor(){this.door?.end();this.door=null}
 switchCar(){
   const g=this.game,last=g.driving,p={...g.p}
   this.cancelDoor()
   g.useCar()
   if(last===g.driving)return
   g.viewMode=last&&g.mode==='free'?1:0
   if(g.mode==='free'){
     const car=last||g.driving
     this.door=boarding(g,car,last?g.p:p,!last,this.cars[g.cars.indexOf(car)],this.camera)
   }
 }
 clear(){this.trails.reset();this.prevDrive=null;this.cancelDoor();for(const s of this.spark){this.scene.remove(s.m);s.m.material.dispose();if(s.beam)s.m.geometry.dispose()}this.spark=[]}
 update(dt,time,menu,prepareOnly=false){
   const g=this.game,p=g.p,car=g.driving,cam=this.camera,scene=this.scene
   updateCrops12(g,dt,time,this.level)
   const title=menu&&p.z===99
   const observer=title?this.titleGame:g
   const sudden=this.lastPose12!==observer.p||Math.hypot(observer.p.x-this.lastX12,observer.p.z-this.lastZ12)>29||this.forceCity12
   this.lastPose12=observer.p;this.lastX12=observer.p.x;this.lastZ12=observer.p.z;this.forceCity12=false
   const rebuilt=this.city.update(observer.p.x,observer.p.z,time,this.level,!!sudden,car)
   const visiting=this.walkRooms.step(g,dt,time,menu,sudden)
   this.city.wear.update(g,dt,this.marks.shards,visiting,this.walkRooms.faces)
   this.scars27(g.disaster?.structures,this.city.wear,observer.p,dt)
   this.swifts(time,observer.p,this.level)
   this.hands.environment=scene.environment;this.hands.environmentIntensity=scene.environmentIntensity
   const rubble=g.disaster?.structures
   const grade=rubble?.layoutRevision?(x,z)=>ground(x,z)+rubble.lift(x,z):ground
   const indoor=g.walk28?.inside
   const y=indoor?ground(p.x,p.z):grade(p.x,p.z);shared.wet.value=this.wet
   const litCar=car||(menu?g.cars[0]:null)
   if(litCar){
     shared.carLight.value.set(litCar.x,litCar.z,-sin(litCar.angle),-cos(litCar.angle))
     shared.stopLight.value=litCar.brake?1:0
   }else shared.carLight.value.set(9000,9000,0,1)
   this.navigation(time)
   for(let i=0;i<this.cars.length;i++){
     const hero=this.cars[i],simple=this.simpleCars[i],c=g.cars[i],len=dist(c,observer.p)
     if(!menu&&g.disaster&&c.damage>=1){
       this.carShadows[i].visible=hero.visible=simple.visible=false
       continue
     }
     hero.visible=c===car||i===0&&menu||len<[8,11,19][this.level]
     simple.visible=!hero.visible&&len<[67,90,117][this.level]
     this.carShadows[i].visible=hero.visible
     if(!hero.visible&&!simple.visible)continue
     const m=hero.visible?hero:simple
     const ca=cos(c.angle),sa=sin(c.angle),pitch=Math.atan((grade(c.x-sa,c.z-ca)-grade(c.x+sa,c.z+ca))*.5)
     m.position.set(c.x,grade(c.x,c.z)+.045+(c.heave||0),c.z)
     m.rotation.set(pitch+(c.pitch||0),c.angle,(c.roll||0)+Math.atan((grade(c.x+ca,c.z-sa)-grade(c.x-ca,c.z+sa))*.5),'YXZ')
     if(hero.visible){
       const shade=this.carShadows[i]
       shade.position.set(c.x,grade(c.x,c.z)+.059,c.z)
       shade.rotation.set(pitch-PI/2,c.angle,0,'YXZ')
     }
     m.userData.update?.(c.speed,c.turn,c.brake,dt,c,this.door?.car===c?this.door.seated:c===car)
   }
   syncDamage12(this,g)
   for(let i=0;i<5;i++){
     const {body,shade,glow}=this.bots[i],d=g.foes[i]
     // The online fleet has its own shared, team-coloured instance buffers.
     const show=!menu&&!g.disaster?.online&&d?.life>0
     body.visible=shade.visible=!!show;glow.visible=false
     if(!show)continue
     if(menu){
       const x=i===0?2.6:-3.3,z=i===0?8.25:4.2
       body.position.set(x+.24*sin(time*.46),i===0?4.16+.13*sin(time*1.4):4.35+.27*cos(time),z)
       body.rotation.set(-.15,PI+.5+.19*sin(time*.65+i),.14*cos(time*.75+i),'YXZ')
     }else{
       body.position.set(d.x,d.y+ground(d.x,d.z),d.z);body.rotation.set(sin(time)*.08,angleTo(d,p),.17*sin(time*2+i),'YXZ')
       if(d.burn>0||d.wait<.65){
         glow.visible=true;glow.position.copy(body.position);glow.scale.setScalar(g.disaster?(d.burn>0?.185:.126):d.burn>0?.45:.24+.06*sin(time*28))
       }
     }
     shade.position.set(body.position.x,ground(d.x,d.z)+.066,body.position.z);body.userData.update(time+i)
   }
   this.orbs.forEach((m,i)=>{const o=g.orbs[i];m.visible=!!o;if(o)m.position.set(o.x,o.y+ground(o.x,o.z),o.z)})
   this.gate.visible=g.mode==='race'
   if(this.gate.visible){
     const prev=race[g.phase-1]||[0,15],goal=g.target
     this.gate.position.set(goal.x,ground(goal.x,goal.z),goal.z);this.gate.scale.x=.76
     this.gate.rotation.y=Math.atan2(goal.x-prev[0],goal.z-prev[1])
     this.gate.scale.y=1+.016*sin(4*time)
   }
   this.trails.update(car,dt,time,this.wet,this.level)
   this.ring.visible=!!g.target;this.point.visible=g.mode==='mission'&&g.phase<3
   if(g.target){
     const goal=g.target
     this.ring.position.set(goal.x,ground(goal.x,goal.z)+rise(goal.x,goal.z)+.135,goal.z);this.ring.scale.setScalar((g.mode==='race'?6:g.phase===3?5:goal.unit?1.1:2.4)+sin(time*4)*.08)
     this.point.position.set(goal.x,ground(goal.x,goal.z)+.12,goal.z)
   }
   this.spark=this.spark.filter(s=>{
     s.t-=dt
     if(s.t<=0){scene.remove(s.m);s.m.material.dispose();if(s.beam)s.m.geometry.dispose();return false}
     if(s.beam)s.m.material.opacity=s.t*11
     else {s.m.position.addScaledVector(s.s,dt);s.s.y-=dt*10;s.m.scale.multiplyScalar(1-dt*2.15)}
     return true
   })
   this.shake=Math.max(0,this.shake-dt*.9)
   if(menu){
     const tall=cam.aspect<1.12
     if(title){
       const t=sin(time*.19)
       cam.fov=tall?68:Math.max(41,Math.min(60,79/cam.aspect))
       cam.position.set(-4.9+.28*t,1.016+.085*t,15.75+.19*t)
       cam.lookAt(tall?.25:1.85,tall?1.3:1.65,tall?12.2:7.39)
     }else{
     cam.fov=tall?65:Math.max(48,Math.min(60,48*1.84/cam.aspect))
     cam.position.set(-51.94+.24*cos(time*.16),ground(-52,99)+1.377+.052*sin(time*.23),98.86+.245*sin(time*.16))
     cam.lookAt(tall?-61.12:-55.05,ground(-58,126)+(tall?3.44:3.17),125.6)}
   }else if(car){
     this.chase=this.rig(cam,g,dt,time,y,this.prevDrive!==car)
   }else{
     cam.position.set(p.x,p.y+y+(indoor?0:rise(p.x,p.z)),p.z);const step=(g.zoom?.055:indoor?.onStair?.47:indoor?.71:1)*g.sway*(g.lift>.02?0:1),s=step*cos(g.foot)
     cam.position.x+=.029*s*cos(p.angle);cam.position.z-=.029*s*sin(p.angle)
     cam.rotation.set(p.pitch+.0021*step*sin(g.foot*2),p.angle,.006*s,'YXZ')
     const wanted=g.zoom?44:g.sprint?75:64
     cam.fov=this.prevDrive||dt===0?wanted:cam.fov+(wanted-cam.fov)*(1-Math.exp(-dt*12))
     const m=this.pulse,reload=sin(PI*g.reload/1.25)
     m.position.set(0.036+.013*g.sway*cos(g.foot)-(g.zoom?.07:0),-.045+.01*g.sway*sin(g.foot*2)-.195*reload-.053*+g.sprint,.06*g.kick)
     m.rotation.set(.047*g.kick+.21*reload,-.15*reload,.38*reload);m.scale.x=clamp(cam.aspect/1.32,.54,1)
     m.userData.update(time,g.charge/12,g.disaster?.kit??-1,g.kick)
   }
   if(!menu&&!car&&!indoor&&g.mode==='free'&&g.viewMode!==0)this.shoulder.step(cam,g,dt,time)
   else if(menu&&cam.aspect>1.12&&p.z===99)this.shoulder.title(time)
   else if(!this.door)this.shoulder.hide(time)
   if(this.door&&this.door.step(dt,time,this.shoulder))this.door=null
   if(!menu&&!indoor&&g.viewMode===2&&g.mode==='free'){
     const a=(car?this.chase+g.orbit:p.angle),height=car?56+g.orbitY*28:55-p.pitch*25
     cam.position.set(p.x+sin(a)*height*.6,y+height,p.z+cos(a)*height*.6)
     cam.lookAt(p.x,y+1,p.z);cam.fov=62
   }
   this.prevDrive=car
   if(this.shake>0){cam.position.y+=this.shake*.28*sin(time*67);cam.rotateZ(this.shake*.053*cos(time*48))}
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   if(g.disaster&&!this.battle){
     const first=scene.children.length
     this.battle=disasterFX(scene,this.shadow)
     this.marks.prime();this.scars27.prime();this.city.wear.prime()
     this.fxPrograms27=scene.children.slice(first)
   }
   if(g.disaster&&this.fxTarget27!==!!this.level){
     this.grade.prepareFX(this.fxPrograms27,scene,cam,this.level)
     this.fxTarget27=!!this.level
   }
   this.battle?.(g,cam,time,dt,this.level,menu)
   this.life(time,dt,observer,this.level,this.externalCamera?null:cam)
   this.patrol26(g,time)
   this.marks.update(g,dt,menu,cam,this.city.wear.rooms?.live)
   shared.fireLight27.value.copy(this.marks.light)
   if(scene.userData.filmChanged){this.renderer.shadowMap.needsUpdate=true;scene.userData.filmChanged=false}
   this.atmo.update(cam,rebuilt||this.prevMenu!==menu||this.prevPhase!==g.phase,time,car?.speed);this.prevPhase=g.phase
   if(visiting||this.walkRooms.guests.faces.size)this.walkRooms.bake(this)
   this.prevMenu=menu
   const focus=!menu&&!car&&g.mode==='free'&&g.viewMode!==2&&this.focusAllowed!==false?g.portrait||0:0
   this.focus=T.MathUtils.lerp(this.focus||0,focus,1-Math.exp(-dt*5.6))
   this.grade.setFocus(this.focusAllowed!==false&&!menu&&!car&&g.mode==='free'&&g.viewMode!==2?this.focus:0)
   const r=this.renderer
   // Only Disaster needs this extra pass. Upload the hand display and link its
   // direct-to-screen materials once on entry, before composing the car view.
   // The first F exit can then reuse them. City play pays no warmup cost.
   if(g.disaster&&car&&!this.primed12){
      r.clearDepth();r.render(this.hands,this.hcam)
      this.primed12=true
   }
   if(prepareOnly)return this.grade.warm(scene,cam,this.level)
   r.info.reset()
   this.walkRooms.gates.cull(cam)
   if(visiting)this.walkRooms.range.fit(cam,visiting.ports,indoor,this.walkRooms.gates)
   // Only restrict the main eye. Shadow, reflection and warming passes
   // must always see the complete city, even behind the player.
   if(indoor&&visiting?.ports&&!this.externalCamera&&!r.shadowMap.needsUpdate&&
      (indoor.floor||indoor.onStair||indoor.height>.098&&g.walk28.distance>.92)){
     const lens=this.city.lens28
     lens.begin(cam,visiting.ports,this.city.exteriors28,this.walkRooms.gates)
     try{this.grade.render(scene,cam,this.level,this.atmo,car,dt,g.viewMode)}
     finally{lens.end()}
   }else this.grade.render(scene,cam,this.level,this.atmo,car,dt,g.viewMode)
   if(!menu&&!car&&(g.mode==='mission'||g.disaster)&&(!g.disaster?.online||g.hp)){r.clearDepth();r.render(this.hands,this.hcam)}
 }
}
