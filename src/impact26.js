import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {ruins26} from './ruins26.js'

// A single ring of surface marks. Do not add a mesh, material or timer per hit.
function scarTexture(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d')
 const fill=ctx.createRadialGradient(48,48,1,48,48,47)
 for(const [r,color] of [[0,'#070808'],[.26,'#1c1612'],[.32,'#a8a098'],[.44,'#453832df'],[.57,'#302f2a7a'],[1,'#08090a00']])fill.addColorStop(r,color)
 ctx.fillStyle=fill;ctx.fillRect(0,0,96,96)
 ctx.strokeStyle='#211813d0';ctx.lineWidth=1.7
 for(let i=0;i<7;i++){
   ctx.save();ctx.translate(48,48);ctx.rotate(i*2.4)
   ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(18,i%2*6-3);ctx.lineTo(23,i%3*4-3);ctx.lineTo(30+i*2,1);ctx.stroke();ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function impactDisplay(scene){
 const collapse=ruins26(scene),limit=96,records=[],pose=new T.Object3D(),axis=new T.Vector3(0,0,1)
 let batch,owner,index=0
 function mark(g,p){
   if(!g.disaster||!Number.isFinite(p.x+p.y+p.z+p.dx+p.dy+p.dz)||Math.hypot(p.x-g.p.x,p.z-g.p.z)>70)return
   if(!batch){
     batch=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:scarTexture(),transparent:true,depthWrite:false,
       polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),limit)
     batch.count=0;batch.frustumCulled=false;batch.renderOrder=2;scene.add(batch)
   }
   if(owner!==g.disaster){owner=g.disaster;records.length=batch.count=index=0}
   const d=new T.Vector3(p.dx,p.dy,p.dz).normalize(),o=new T.Vector3(p.x,p.y,p.z).addScaledVector(d,-.84)
   const ray=new R.Ray(o,d)
   const face=g.world.castRayAndGetNormal(ray,1.45,false,undefined,undefined,g.driving?.body||g.human)
   let pt,normal,object
   if(face&&Math.abs(face.timeOfImpact-.84)<.61){
     if(g.cars.some(c=>c.body.handle===face.collider.handle)||g.disaster.vehicles.some(v=>v.body?.handle===face.collider.handle))return
     pt=ray.pointAt(face.timeOfImpact);normal=face.normal
     for(const [i,b] of g.bodies26||[])if(b.handle===face.collider.handle)object=g.disaster.structures.items[i]
   }else if(p.y<.2){pt={x:p.x,y:.079,z:p.z};normal={x:0,y:1,z:0}}
   else return
   pose.position.set(pt.x,pt.y+ground(pt.x,pt.z)+(object||pt.y<.2?rise(pt.x,pt.z):0),pt.z).addScaledVector(normal,.028)
   pose.quaternion.setFromUnitVectors(axis,normal);pose.rotateZ(index*2.39)
   pose.scale.setScalar(p.kit===5?.78:.265+.02*(index%4));pose.updateMatrix()
   batch.setMatrixAt(index,pose.matrix);records[index]=object
   index=(index+1)%limit
   batch.count=records.length;batch.instanceMatrix.needsUpdate=true
 }
 function update(g,dt,menu,camera){
   collapse(g,dt,menu,camera)
   if(!batch)return
   if(owner!==g.disaster){records.length=batch.count=index=0;owner=null}
   batch.visible=!menu&&batch.count>0
   for(let i=0;i<records.length;i++)if(records[i]?.hp===0){
     records[i]=null;batch.setMatrixAt(i,pose.matrix.makeScale(0,0,0));batch.instanceMatrix.needsUpdate=true
   }
 }
 return {mark,update}
}
