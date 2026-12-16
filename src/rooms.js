import * as T from 'three'
import {cafeRoom} from './cafe-room.js'
import {bakeryRoom} from './bakery-room.js'
import {goldRoom} from './gold-room.js'
import {additions} from './room4.js'
import {employee} from './cast27.js'
import {openCounter} from './staff27.js'

const {PI,sin,cos,abs,hypot,min,max,atan2}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
export const interiors=new Map([
 ['ex-caffe',[7.2,8.6,cafeRoom,'kafić']],
 ['milanovic-kriva-43',[5.4,6.4,bakeryRoom,'pekaru']],
 ['braca-ilic-kriva',[4.6,5.8,goldRoom,'zlataru']],
 ...additions
])

// Bake the shop's static props once, including their tint. The budget is
// per finish / texture rather than per croissant, chair leg or chain link.
function combine(scene){
 const batches=new Map(),src=[],geometries=new Set(),mats=new Set()
 scene.updateMatrixWorld(true)
 scene.traverseVisible(o=>{
   const m=o.material,g=o.geometry
   if(!o.isMesh||o.isInstancedMesh||Array.isArray(m)||!m.color||!g.attributes.normal||!g.attributes.position||m.isShaderMaterial)return
   const k=[m.type,m.roughness,m.metalness,m.opacity,m.transparent,m.side,m.depthWrite,m.depthTest,m.blending,m.flatShading,m.emissive?.getHex(),m.emissiveIntensity,m.toneMapped,m.alphaTest,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,o.renderOrder,...['map','normalMap','bumpMap','alphaMap','roughnessMap','metalnessMap','emissiveMap','aoMap','envMap'].map(f=>m[f]?.id)].join('/')
   if(!batches.has(k))batches.set(k,[])
   batches.get(k).push(o)
   src.push(o);geometries.add(g);mats.add(m)
 })
 const point=new T.Vector3(),normal=new T.Matrix3(),tint=new T.Color()
 for(const list of batches.values()){
   let n=0,k=0
   for(const o of list){
     n+=o.geometry.attributes.position.count
     k+=o.geometry.index?.count||o.geometry.attributes.position.count
   }
   const g=new T.BufferGeometry()
   const pos=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),ids=n>65534?new Uint32Array(k):new Uint16Array(k)
   let first=0,base=0
   for(const o of list){
     const geo=o.geometry,mat=o.material,m=o.matrixWorld,a=geo.attributes,N=a.position.count,I=geo.index
     normal.getNormalMatrix(m)
     for(let i=0;i<N;i++){
       const j=i+first
       point.fromBufferAttribute(a.position,i).applyMatrix4(m).toArray(pos,j*3)
       point.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(norm,j*3)
       tint.copy(mat.color)
       if(mat.vertexColors&&a.color){tint.r*=a.color.getX(i);tint.g*=a.color.getY(i);tint.b*=a.color.getZ(i)}
       tint.toArray(col,j*3)
       if(a.uv){uv[j*2]=a.uv.getX(i);uv[j*2+1]=a.uv.getY(i)}
     }
     const rev=m.determinant()<0
     for(let i=0,end=I?I.count:N;i<end;i++){
       const idx=rev?i+[1,-1,0][i%3]:i
       ids[base++]=first+(I?I.getX(idx):idx)
     }
     first+=N
   }
   for(const [name,b,d] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3]])g.setAttribute(name,new T.BufferAttribute(b,d))
   g.setIndex(new T.BufferAttribute(ids,1))
   const m=list[0].material.clone()
   m.color.set(0xffffff);m.vertexColors=true
   const mesh=new T.Mesh(g,m)
   mesh.renderOrder=list[0].renderOrder
   scene.add(mesh)
 }
 for(const o of src)o.removeFromParent()
 for(const g of geometries)g.dispose()
 for(const m of mats)m.dispose()
}

function entrance(scene,width,style){
 const dark=new T.MeshStandardMaterial({color:0x28282b,roughness:.51,metalness:.57})
 const metal=new T.MeshStandardMaterial({color:style===1?0xbed2d4:0xba925a,roughness:.29,metalness:.83})
 const plaster=new T.MeshStandardMaterial({color:style===1?0xc7bfb3:0x47352a,roughness:.75})
 const pane=new T.MeshBasicMaterial({color:0xb0cacc,opacity:.088,transparent:true,depthWrite:false})
 const cube=new T.BoxGeometry()
 function bar(m,x,y,w,h,d=.102,z=0){
   const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o)
 }
 bar(plaster,0,2.992,width,.464,.28)
 bar(dark,0,2.728,width,.125,.18);bar(metal,0,2.688,width,.014,.187)
 bar(dark,0,2.299,width,.067)
 bar(dark,0,.032,width,.064)
 for(const s of [-1,1]){
   const span=width/2-.568,x=s*(.568+span*.5)
   bar(dark,s*(width/2-.033),1.36,.096,2.72,.174)
   bar(dark,s*.563,1.36,.077,2.72,.148)
   bar(dark,s*.487,1.146,.071,2.241,.117)
   bar(dark,x,.14,span,.28,.196)
   bar(metal,x,.265,span,.017,.208)
   if(span>2.12)bar(dark,x,1.497,.048,2.41)
   bar(metal,s*.525,1.145,.013,2.236,.157)
 }
 bar(dark,0,.119,1,.129,.122)
 bar(dark,0,2.213,1,.079,.122)
 bar(pane,0,1.36,width,2.72,.009)
 bar(metal,-.391,1.153,.034,.63,.032,-.153)
 for(let d of [-1,1])bar(metal,-.391,1.153+d*.268,.029,.026,.15,-.083)
 for(let d of [.36,1.99])bar(metal,.515,d,.028,.118,.028,-.071)
 const sign=document.createElement('canvas');sign.width=384;sign.height=100
 const c=sign.getContext('2d');c.fillStyle='#116147';c.fillRect(0,0,384,100)
 c.fillStyle='#f4f8f1';c.font='700 64px Arial';c.textAlign='center';c.fillText('↓  ИЗЛАЗ',192,73)
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace
 const o=new T.Mesh(new T.PlaneGeometry(.52,.135),new T.MeshBasicMaterial({map,toneMapped:false}))
 o.rotation.y=PI;o.position.set(0,2.49,-.08);scene.add(o)
}

// A separate room scene lets the street renderer remain asleep whenever the
// storefront is off camera. Only the currently visited room owns GPU memory.
export class Visit{
 constructor(entry,play){
   this.entry=entry
   const [w,d,build]=interiors.get(entry.id)
   this.w=w;this.d=d;this.play=play
   this.eye=new T.PerspectiveCamera(70,1,.036,32)
   this.outside=new T.PerspectiveCamera(70,1,.05,630)
   this.scene=new T.Scene()
   this.walls=[]
   this.pos={x:0,z:-1.22,y:1.59,angle:0,pitch:-.084}
   this.step=0;this.t=0
   this.conversation=null
   this.scene.environmentIntensity=.35
   const sun=new T.DirectionalLight(0xfff3db,1.73)
   sun.position.set(2,4,6-d*.5)
   sun.target.position.set(0,0,-d*.5)
   this.scene.add(sun,sun.target,new T.HemisphereLight(0xfff3db,0xbda991,1.47))
   entrance(this.scene,w,[...interiors.keys()].indexOf(entry.id))
   const info=build({scene:this.scene,block:(x,z,width,depth)=>this.walls.push([x-width/2,z-depth/2,x+width/2,z+depth/2])})
   this.focus=info.focus;this.item=info.item
   combine(this.scene)
   this.staff=employee(entry.id)
   // A moving rig must remain outside the static furniture batches.
   const host=this.host=openCounter(this.scene,this.staff)
   this.counter=host.counter
   this.walls.push([host.x-.38,host.z-.27,host.x+.38,host.z+.31])
   this.pos.angle=atan2(-info.focus[0],-1.22-info.focus[1])*.44+atan2(-host.x,-1.22-host.z)*.56
   host.tick(this.pos,0,this.t,this.ready)
   this.bounds=new T.Box3(new T.Vector3(-w*.5,.024,0),new T.Vector3(w*.5,2.742,.06))
   this.frustum=new T.Frustum();this.matrix=new T.Matrix4()
   this.plane=new T.Plane();this.dir=new T.Vector3();this.origin=new T.Vector3()
   this.clip=new T.Vector4();this.far=new T.Vector4()
 }
 get atDoor(){return this.pos.z>-.81&&abs(this.pos.x)<.89}
 get ready(){
   const {x,z}=this.pos
   return hypot(x-this.focus[0],z-this.focus[1])<2.08||
     hypot(x-this.counter[0],z-this.counter[1])<1.41||
     hypot(x-this.host.x,z-this.host.z)<1.67
 }
 greet(){this.host.greet()}
 free(x,z){
   const r=.203
   if(abs(x)>this.w*.5-r||z>-.26||z<r-this.d)return false
   for(const [x1,z1,x2,z2] of this.walls){
     if((x-clamp(x,x1,x2))**2+(z-clamp(z,z1,z2))**2<r*r)return false
   }
   return true
 }
 tick(dt,k){
   const p=this.pos
   this.t+=dt
   p.angle+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*dt*2.04
   p.pitch=clamp(p.pitch+((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*dt*1.54,-1.24,1.26)
   const stick=k.walk21,heading=stick?.heading??p.angle
   const f=stick?1:+!!k.KeyW-+!!k.KeyS,r=stick?0:+!!k.KeyD-+!!k.KeyA
   const stride=(stick?2.35*stick.strength:k.ShiftLeft?2.35:1.68)*dt/max(1,hypot(f,r))
   const x=p.x+(r*cos(heading)-f*sin(heading))*stride,z=p.z-(r*sin(heading)+f*cos(heading))*stride
   const X=p.x,Z=p.z
   if(this.free(x,p.z))p.x=x
   if(this.free(p.x,z))p.z=z
   let n=this.step
   this.step+=hypot(X-p.x,Z-p.z)
   if(Math.floor(n/.85)<Math.floor(this.step/.85))this.play('step')
   p.y=1.595+sin(this.step*7.4)*.017
   this.host.tick(p,dt,this.t,this.ready)
 }
 // Oblique projection clips the back of the street facade against the window
 // plane. This is the live street, viewed with the shop's heading and parallax.
 outsideView(view,time,dt){
   const a=this.entry.unit,cs=cos(a.a),sn=sin(a.a),cam=this.outside,p=this.eye.position
   cam.position.set(a.x+p.x*cs+p.z*sn,p.y+a.y,a.z-p.x*sn+p.z*cs)
   cam.rotation.set(this.eye.rotation.x,this.eye.rotation.y+a.a,0,'YXZ')
   cam.aspect=this.eye.aspect;cam.fov=this.eye.fov
   const crop=this.eye.view
   if(crop?.enabled)cam.setViewOffset(crop.fullWidth,crop.fullHeight,crop.offsetX,crop.offsetY,crop.width,crop.height)
   else if(cam.view?.enabled)cam.clearViewOffset()
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   this.plane.setFromNormalAndCoplanarPoint(this.dir.set(sn,0,cs),this.origin.set(a.x+.49*sn,0,a.z+.49*cs)).applyMatrix4(cam.matrixWorldInverse)
   const c=this.clip.set(...this.plane.normal.toArray(),this.plane.constant)
   const v=this.far.set(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
   const d=c.dot(v)
   if(d<=.0001)return
   c.multiplyScalar(2/d)
   const m=cam.projectionMatrix.elements
   m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   view.atmo.update(cam,false,time)
   view.life(time,dt,view.game,view.level)
   const aShown=view.arrows.visible,rShown=view.ring.visible
   view.arrows.visible=view.ring.visible=false
   view.renderer.render(view.scene,cam)
   view.arrows.visible=aShown;view.ring.visible=rShown
 }
 frameEye(aspect,zoom){
   const cam=this.eye,dialog=this.conversation
   const p=dialog?this.host.viewpoint(this.pos):this.pos
   cam.aspect=aspect
   cam.position.set(p.x,p.y,p.z)
   if(dialog){
     // Leave the player's location untouched. The off-centre projection
     // puts the face beside the dialogue or above the mobile sheet.
     if(!cam.view?.enabled)this.host.tick(p,0,this.t,true,true)
     const target=this.host.eyeLine,dx=target.x-p.x,dy=target.y-p.y,dz=target.z-p.z
     const portrait=dialog.portraitFraming,compact=dialog.compact
     const x=portrait?.5:compact?.211:.267,y=portrait?.156:.351
     const span=portrait?2.12:max(1.18,.94/aspect)
     cam.rotation.set(atan2(dy,hypot(dx,dz)),atan2(-dx,-dz),0,'YXZ')
     cam.fov=clamp(360/PI*atan2(span*.5,hypot(dx,dy,dz)),8,80)
     cam.setViewOffset(aspect,1,(.5-x)*aspect,.5-y,aspect,1)
   }else{
     if(cam.view?.enabled)cam.clearViewOffset()
     cam.fov=zoom?46:70
     cam.rotation.set(p.pitch,p.angle,0,'YXZ')
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 draw(view,time,dt,k){
   const cam=this.eye,r=view.renderer
   this.scene.environment=view.scene.environment
   this.frameEye(view.camera.aspect,k.zoom)
   this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   this.frustum.setFromProjectionMatrix(this.matrix)
   const exposure=r.toneMappingExposure
   r.info.reset();r.setRenderTarget(null);r.clear()
   if(this.frustum.intersectsBox(this.bounds)){
     this.outsideView(view,time,dt)
     r.clearDepth()
   }
   r.toneMappingExposure=1.15
   r.render(this.scene,cam)
   r.toneMappingExposure=exposure
 }
 dispose(){
   this.host.dispose()
   const resources=new Set()
   this.scene.traverse(o=>{
     if(o.geometry)resources.add(o.geometry)
     if(o.material)for(const m of [o.material].flat()){
       resources.add(m)
       for(const field of Object.values(m))if(field?.isTexture&&field!==this.scene.environment)resources.add(field)
     }
   })
   for(const obj of resources)obj.dispose()
   this.scene.clear();this.scene.environment=null
 }
}
