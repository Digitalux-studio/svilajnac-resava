import * as T from 'three'
import {town27} from './cityIndex27.js'
import {profile27,usage27} from './floorPlan27.js'
import {wallParts27} from './breach27.js'
import {buildRoom27} from './roomShell27.js'
import {roomPaint27} from './roomPaint27.js'
import {windowLights27} from './roomDay27.js'
import {Channel27} from './channel27.js'
import {furnish27} from './roomProps27.js'
import {visitSpace27} from './roomTour27.js'

const names={
 house:'Kuća',apartment:'Stan',school:'Škola',dorm:'Dom učenika',shop:'Lokal',
 hotel:'Hotelska soba',lobby:'Recepcija',clinic:'Ambulanta',industrial:'Radionica',
 culture:'Dom kulture',post:'Pošta',office:'Kancelarija',shed:'Ostava',station:'Stanica',
 museum:'Izložbena sala',pool:'Bazen',sport:'Hala sportova',nave:'Crkva'
}
const {min,max,sin,cos,abs}=Math
export function shopRoom27(e){
 const unit=e?.unit
 if(!unit)return null
 const city=town27(),a=city.items[city.lookup.get(unit.building)]
 if(!a||a.kind)return null
 const p=profile27(a)
 if(p.open||p.prefab)return null
 return {a,point:{x:unit.x,z:unit.z},name:unit.name}
}

// A walkable, undamaged version of the same interior used in Disaster.
// Keep the outdoor player and car parked outside. There is one mesh and
// one light atlas in memory for the visited room or upper wing.
export class Gallery27{
 constructor(front,play,feedback){
   this.gallery=true
   this.front=front
   this.play=play
   this.t=this.distance=0
   this.light=1
   this.dark=new Set()
   this.eye=new T.PerspectiveCamera(70,1,.036,245)
   this.outside=new T.PerspectiveCamera(70,1,.045,780)
   this.scene=new T.Scene()
   this.plane=new T.Plane();this.dir=new T.Vector3();this.origin=new T.Vector3()
   this.clip=new T.Vector4();this.far=new T.Vector4()
   this.mat=roomPaint27(true)
   this.daylight=windowLights27(this.mat)
   this.channel=new Channel27(this.mat.uniforms,feedback)
   this.mat.uniforms.doorA.value.set(0,-10000,0,-12)
   this.mat.uniforms.doorB.value.set(0,-10000,0,-12)
   this.load(0,0,front.point)
 }
 load(floor,wing,from){
   const a=this.front.a
   const visit=visitSpace27(a,floor,wing,from)
   if(!visit)return false
   const {rooms,volume,pos,floors,wings}=visit
   const plan={item:a,visit,rooms,cuts:[],point:pos,sections:()=>[{volume,rooms,walls:wallParts27(volume,[])}]}
   const geometry=buildRoom27(plan,furnish27)
   const {shade}=geometry.userData
   if(this.mesh)this.mesh.geometry.dispose()
   else{this.mesh=new T.Mesh(geometry,this.mat);this.scene.add(this.mesh)}
   this.mesh.geometry=geometry
   this.channel.load(geometry.userData.screens)
   const u=this.mat.uniforms
   u.roomBounds.value.copy(shade.bounds)
   u.grid27.value.copy(shade.grid)
   u.shadeMap27.value=shade.map
   this.space=visit;this.pos=pos
   this.key=floor+'-'+wing
   this.light=this.dark.has(this.key)?0:1
   u.lamps27.value=this.light
   this.title=floor===0&&this.front.name||names[usage27(rooms.profile,floor)]||'Prostorija'
   this.address=(floor?floor+'. sprat':'Prizemlje')+(wings>1?'  ·  Krilo '+(wing+1)+' / '+wings:'')
   this.next=wing+1<wings?[floor,wing+1]:floors>1||wings>1?[(floor+1)%floors,0]:null
   this.label=!this.next?'Svetlo':this.next[1]?'Sledeće krilo':!this.next[0]?'Prizemlje':this.next[0]+'. sprat'
   this.portal=-1
   return true
 }
 action(){
   if(!this.next)return this.switchLight()
   if(this.load(this.next[0],this.next[1],this.pos))this.play('bell')
 }
 switchLight(){
   this.light=1-this.light
   if(this.light)this.dark.delete(this.key)
   else this.dark.add(this.key)
   this.play('select')
 }
 tick(dt,held){
   this.t+=dt
   const step=this.space.tick(dt,held)
   this.distance+=step||0
   if(this.distance>.818){this.distance%=.818;this.play('step')}
 }
 // Only the closest visible window gets a street pass. Project the live
 // street through that pane, clipping the near face and its lettering.
 window(view,time,dt){
   const p=this.pos,windows=this.mesh.geometry.userData.windows
   const fx=-sin(p.angle),fz=-cos(p.angle)
   const u=this.mat.uniforms
   u.portal27.value.z=-1
   let active=-1,best=0
   for(let i=0;i<windows.length;i++){
     const w=windows[i],x=w.x-p.x,z=w.z-p.z,d2=x*x+z*z
     if(d2>8.5**2||d2<.004)continue
     const d=Math.sqrt(d2),f=fx*x+fz*z
     if(f<.27*d-.44||x*w.nx+z*w.nz<.019)continue
     if(abs(p.pitch-Math.atan2(w.y-p.y,d))>1.12)continue
     const score=(f/d+.19)/(1+d*.27)+(i===this.portal?.094:0)
     if(score<best)continue
     let blocked=false
     for(const e of this.space.rooms.partitions){
       const det=x*e.v-z*e.u
       if(abs(det)<1e-7)continue
       const l=e.x-p.x,m=e.z-p.z,t=(l*e.v-m*e.u)/det,a=(l*z-m*x)/det
       if(t>0&&t<1&&a>=0&&a<=e.len){blocked=true;break}
     }
     if(!blocked){active=i;best=score}
   }
   this.portal=active
   if(active<0)return
   const w=windows[active],cam=this.outside
   cam.position.copy(this.eye.position);cam.rotation.copy(this.eye.rotation)
   cam.aspect=this.eye.aspect;cam.fov=this.eye.fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   this.plane.setFromNormalAndCoplanarPoint(this.dir.set(w.nx,0,w.nz),this.origin.set(w.x+w.nx*.91,0,w.z+w.nz*.91)).applyMatrix4(cam.matrixWorldInverse)
   const c=this.clip.set(this.plane.normal.x,this.plane.normal.y,this.plane.normal.z,this.plane.constant)
   this.far.set(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
   const d=c.dot(this.far)
   if(d<=.0001)return
   c.multiplyScalar(2/d)
   const m=cam.projectionMatrix.elements
   m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   const r=view.renderer,width=r.domElement.width,height=r.domElement.height
   const ratio=min(.8,(view.level===2?1060:664)/max(width,height))
   const rw=max(2,Math.round(width*ratio)),rh=max(2,Math.round(height*ratio))
   if(!this.target)this.target=new T.WebGLRenderTarget(rw,rh)
   if(this.target.width!==rw||this.target.height!==rh)this.target.setSize(rw,rh)
   const showArrow=view.arrows.visible,showRing=view.ring.visible
   const old=r.getRenderTarget()
   try{
     view.arrows.visible=view.ring.visible=false
     view.atmo.update(cam,false,time)
     view.life(time,dt,view.game,view.level)
     r.setRenderTarget(this.target);r.clear();r.render(view.scene,cam)
     u.street27.value=this.target.texture
     u.portal27.value.set(1/width,1/height,32+active)
   }finally{
     r.setRenderTarget(old)
     view.arrows.visible=showArrow;view.ring.visible=showRing
   }
 }
 draw(view,time,dt,k){
   const p=this.pos,r=view.renderer,cam=this.eye
   cam.position.set(p.x,p.y,p.z)
   cam.rotation.set(p.pitch,p.angle,0,'YXZ')
   cam.aspect=view.camera.aspect
   cam.fov=k.zoom?43:70
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   r.info.reset()
   this.window(view,time,dt)
   this.daylight.bake(view,this.scene,this.mesh,cam)
   this.channel.tick(p,this.t)
   const lamp=this.mat.uniforms.lamps27
   lamp.value+=((this.light?.98:0)-lamp.value)*(1-Math.exp(-dt*14))
   const exposure=r.toneMappingExposure
   r.setRenderTarget(null);r.clear()
   r.toneMappingExposure=1.16
   r.render(this.scene,cam)
   r.toneMappingExposure=exposure
 }
 dispose(){
   this.daylight.dispose()
   this.channel.stop()
   this.target?.dispose()
   this.mesh?.geometry.dispose()
   this.mat.uniforms.grain27.value.dispose()
   this.mat.dispose()
   this.scene.clear()
 }
}
