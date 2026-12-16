import * as T from 'three'
import {createDisasterModels} from './disasterModels12.js'
import {createArenaView} from './arenaView.js'
import {ground} from './layout.js'
import {hitWeight} from './reaction26.js'
const V=T.Vector3,mat=new T.Matrix4(),q=new T.Quaternion(),a=new V(),b=new V(),y=new V(0,1,0),scale=new V()
const colors=[new T.Color(0x61f8ff).multiplyScalar(2),new T.Color(0xff4a13).multiplyScalar(2.4)]
// A shield and an inverted open triangle are legible with or without colour.
// They use the scene depth buffer, so the buildings still occlude them.
function icon(team){
 const shape=new T.Shape(),path=team?[-1,.7,1,.7,0,-1]:[-.9,1,.9,1,.8,-.35,0,-1,-.8,-.35]
 shape.moveTo(path[0],path[1]);for(let i=2;i<path.length;i+=2)shape.lineTo(path[i],path[i+1])
 shape.closePath()
 const hole=new T.Path()
 for(let i=path.length-2;i>=0;i-=2)hole[i===path.length-2?'moveTo':'lineTo'](path[i]*.47,path[i+1]*.47)
 shape.holes.push(hole)
 return new T.ShapeGeometry(shape)
}
export function disasterFX(scene,shadow){
 const models=createDisasterModels(scene),root=new T.Group()
 scene.add(root)
 function batch(geo,color,count){
   const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}),count)
   m.frustumCulled=false;m.count=0;root.add(m);return m
 }
 const line=batch(new T.CylinderGeometry(.72,1,1,5),0xffffff,56)
 line.setColorAt(0,colors[0])
 const orb=batch(new T.IcosahedronGeometry(1,1),0xffffff,60)
 const trail=batch(new T.CylinderGeometry(.88,.03,1,8),0xffffff,60)
 trail.setColorAt(0,colors[0])
 trail.material.transparent=true;trail.material.opacity=.72
 trail.material.blending=T.AdditiveBlending;trail.material.depthWrite=false
 const markers=[0,1].map(t=>batch(icon(t),colors[t],48))
 const frustum=new T.Frustum(),bounds=new T.Sphere(new V(),.6)
 let arena
 const aim={o:new V(),d:new V(),car:null}
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 let lastState,lastLife,lastHealth,hitAt,downAt
 function response(g,s,cam,t){
   const total=g.hp+(s.shield||0)
   if(s!==lastState||s.life!==lastLife){
     hitAt=downAt=-Infinity
     lastState=s;lastLife=s.life
   }else if(total<lastHealth){
     hitAt=t
     if(!g.hp)downAt=t
   }
   lastHealth=total
   if(g.driving||reduced?.matches)return
   const stagger=hitWeight(t-hitAt)
   const fall=!g.hp?T.MathUtils.smoothstep(t-downAt,.034,.69):0
   if(!(stagger||fall))return
   // Presentation only, after sampling the real aim. The movement camera
   // rebuilds its transform each frame, including on the first respawn tick.
   cam.position.y-=Math.max(0,g.p.y-(g.walk28?.inside?.height||0)-.41)*fall
   cam.rotateZ(.027*stagger+.31*fall)
   cam.rotateX(.018*stagger-.09*fall)
   cam.updateMatrixWorld()
 }
 function place(m,pos,rotation,size){m.setMatrixAt(m.count++,mat.compose(pos,rotation,size))}
 return function(g,cam,t,dt,quality,menu=false){
   const s=menu?null:g.disaster
   if(s?.online){
     arena??=createArenaView(scene,colors,shadow)
     frustum.setFromProjectionMatrix(mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
     arena.update(s,g.foes,cam,t,frustum,quality)
   }else arena?.hide()
   models.update(s,t,dt,quality,s?.online?frustum:null,g.p)
   root.visible=!!s
   if(!s)return
   aim.o.copy(cam.position);aim.o.y-=ground(cam.position.x,cam.position.z)
   cam.getWorldDirection(aim.d);aim.car=g.driving;s.aim=aim
   response(g,s,cam,t)
   if(s.orbs?.length||orb.count){
     orb.count=trail.count=0
     for(const v of s.orbs||[]){
       a.set(v.x,ground(v.x,v.z)+v.y,v.z)
       if(a.distanceToSquared(cam.position)<.27)continue
       b.set(v.d.x,v.d.y,v.d.z).normalize()
       q.setFromUnitVectors(y,b)
       const r=.149+.022*Math.sin(t*31+v.id)
       place(orb,a,q,scale.set(r,r*1.28,r))
       trail.setColorAt(trail.count,colors[v.team])
       const len=Math.min(2.07,a.distanceTo(cam.position)*.68)
       place(trail,a.addScaledVector(b,-len*.5),q,scale.set(.177,len,.177))
     }
     if(trail.count)trail.instanceColor.needsUpdate=true
   }
   line.count=markers[0].count=markers[1].count=0
   for(const u of s.targets||s.actors||s.units){
     const drone=u.drone||(u.hp===undefined&&u.life!==undefined)
     if((drone?u.life:u.hp)<=0||u.disabled||u.driving)continue
     const d=Math.hypot(g.p.x-u.x,g.p.z-u.z)
     if(d>65)continue
     const h=drone?u.y+.8:u.room28?u.y+.94:(s.structures?.lift(u.x,u.z)||0)+(u.vehicle?2.92:2.22)
     a.set(u.x,ground(u.x,u.z)+h,u.z)
     bounds.center.copy(a)
     if(s.online&&!frustum.intersectsSphere(bounds))continue
     place(markers[u.team],a,cam.quaternion,scale.setScalar(Math.min(.39,.102+d*.0059)))
   }
   for(const l of s.bolts||[]){
     if(line.count>=line.instanceMatrix.count)break
     a.set(l.a.x,l.a.y+ground(l.a.x,l.a.z),l.a.z)
     b.set(l.b.x,l.b.y+ground(l.b.x,l.b.z),l.b.z)
     // Stop a pulse before the lens and keep near misses from crossing
     // the near plane. The on-screen hit flash is independent of the beam.
     const span=a.distanceTo(b)
     if(span<.5)continue
     if(b.distanceToSquared(cam.position)<.8)b.lerp(a,Math.min(.7,1.5/span))
     if(a.distanceToSquared(cam.position)<.12)a.lerp(b,Math.min(.45,.4/span))
     const len=a.distanceTo(b),w=(.011+.024*l.t/.133)*Math.min(1.8,.91+len*.013)
     if(!len)continue
     a.lerp(b,.5);q.setFromUnitVectors(y,b.sub(a).normalize())
     line.setColorAt(line.count,colors[l.team])
     place(line,a,q,scale.set(w,len,w))
   }
   if(line.instanceColor)line.instanceColor.needsUpdate=true
   root.children.forEach(m=>{if(m.count)m.instanceMatrix.needsUpdate=true})
 }
}
