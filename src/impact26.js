import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {ruins26} from './ruins26.js'

// Small contact marks belong to the physical surface that received them.
// A row of a breach is a convex prism. Reject the whole decal if its
// bounding sphere reaches the removed volume, including a nicked corner.
export function scarLost27(city,record){
 const {id,x,y,z,r}=record
 if(id==null||!city)return false
 if(!city.hp[id])return true
 const opening=city.holes.get(id)
 if(!opening)return false
 for(const cut of opening.cuts){
   if(y+r<cut.low||y-r>cut.high||Math.abs(x-cut.x)>2.7+r||Math.abs(z-cut.z)>2.7+r)continue
   for(const row of cut.rows){
     if(y+r<row.base||y-r>row.top)continue
     let overlap=true
     for(const [u,v,w] of row.planes)if(x*u+z*v>w+r*Math.hypot(u,v)){overlap=false;break}
     if(overlap)return true
   }
 }
 return false
}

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
 let batch,owner,index=0,revision=-1,alive=0
 function clear(){
   records.length=batch.count=index=alive=0
   revision=-1
 }
 function init(){
   if(!batch){
     batch=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:scarTexture(),transparent:true,depthWrite:false,
       polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),limit)
     batch.count=0;batch.frustumCulled=false;batch.renderOrder=2;scene.add(batch)
   }
 }
 function prime(){
   collapse.prime();init()
 }
 function mark(g,p){
   if(!g.disaster||!Number.isFinite(p.x+p.y+p.z+p.dx+p.dy+p.dz)||Math.hypot(p.x-g.p.x,p.z-g.p.z)>70)return
   init()
   if(owner!==g.disaster){owner=g.disaster;clear()}
   const d=new T.Vector3(p.dx,p.dy,p.dz).normalize(),o=new T.Vector3(p.x,p.y,p.z).addScaledVector(d,-.84)
   const ray=new R.Ray(o,d)
   const face=g.world.castRayAndGetNormal(ray,1.45,false,undefined,undefined,g.driving?.body||g.human)
   let pt,normal,object
   if(face&&Math.abs(face.timeOfImpact-.84)<.61){
     if(g.cars.some(c=>c.body.handle===face.collider.handle)||g.disaster.vehicles.some(v=>v.body?.handle===face.collider.handle))return
     pt=ray.pointAt(face.timeOfImpact);normal=face.normal
     object=g.solids.handles.get(face.collider.handle)
   }else if(p.y<.2){pt={x:p.x,y:.079,z:p.z};normal={x:0,y:1,z:0}}
   else return
   const city=owner.structures,id=city?.lookup.get(object)
   // Large scars on registered architecture already use clipped, textured
   // triangles. A second billboard here used to hover in the doorway.
   if(id!=null&&p.kit===6)return
   const size=p.kit===6?1.46:p.kit===5?.78:.265+.02*(index%4)
   const record={id,x:pt.x,y:pt.y,z:pt.z,r:size*.53}
   if(scarLost27(city,record))return
   pose.position.set(pt.x,pt.y+ground(pt.x,pt.z)+(object||pt.y<.2?rise(pt.x,pt.z):0),pt.z).addScaledVector(normal,.028)
   pose.quaternion.setFromUnitVectors(axis,normal);pose.rotateZ(index*2.39)
   pose.scale.setScalar(size);pose.updateMatrix()
   if(!records[index])alive++
   batch.setMatrixAt(index,pose.matrix);records[index]=record
   index=(index+1)%limit
   batch.count=records.length;batch.instanceMatrix.needsUpdate=true
 }
 function update(g,dt,menu,camera,rooms){
   collapse(g,dt,menu,camera,rooms)
   if(!batch)return
   if(owner&&owner!==g.disaster){clear();owner=null}
   const city=owner?.structures
   if(city&&city.revision!==revision){
     revision=city.revision
     for(let i=0;i<records.length;i++)if(records[i]&&scarLost27(city,records[i])){
       records[i]=null;alive--;batch.setMatrixAt(i,pose.matrix.makeScale(0,0,0));batch.instanceMatrix.needsUpdate=true
     }
   }
   batch.visible=!menu&&alive>0
 }
 return {mark,update,prime,fire:collapse.fire,light:collapse.light,shards:collapse.shards}
}
