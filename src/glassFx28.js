// A local, short-lived effect. The host and the persistent window state
// never depend on this pool or the frame rate of a nearby observer.
import * as T from 'three'
import {ground} from './layout.js'
const {abs,min,max,hypot,atan2,cos,sin,sqrt,PI}=Math
const sectors=12,limit=4*3*sectors,step=1/120
const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1)
const randomFor=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

// A 4 mm pane with a thin, polished bevel. The two faces and the catch
// lights on all six bevels share a material and the city's current sky.
function chip(){
 const pos=[],colors=[]
 const points=[[-1/3,-1/3],[2/3,-1/3],[-1/3,2/3]]
 function vertex(i,side,rim){
   const [x,y]=points[i],k=side?.91:1
   pos.push(x*k,y*k,side*.002)
   if(rim)colors.push(1.26,1.74,1.79,.88)
   else colors.push(.31,.67,.76,.43)
 }
 for(const side of [1,-1]){
   const order=side>0?[0,1,2]:[0,2,1]
   for(const i of order)vertex(i,side,false)
   for(let i=0;i<3;i++){
     const a=order[i],b=order[(i+1)%3]
     vertex(a,0,true);vertex(b,0,true);vertex(b,side,true)
     vertex(a,0,true);vertex(b,side,true);vertex(a,side,true)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.computeVertexNormals()
 return geo
}

export function glassFx28(scene){
 const pool=[],rot=new T.Quaternion(),normal=new T.Vector3(),mat=new T.Matrix4()
 let cursor=0,pending=0,last=-Infinity,ctx,done=false
 // Register the hidden material before the city's async shader warmup.
 // Flat normals come from the transformed triangles, including the shear
 // needed to match each irregular edge of the fracture.
 const material=new T.MeshStandardMaterial({roughness:.113,metalness:.28,
   vertexColors:true,flatShading:true,transparent:true,depthWrite:false})
 const batch=new T.InstancedMesh(chip(),material,limit)
 batch.name='glassFx28'
 batch.count=0;batch.visible=false;batch.renderOrder=8
 batch.frustumCulled=false;batch.matrixAutoUpdate=false
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(batch)
 // Use the existing unlocked mixer and its noise bed. The sharp initial
 // split is followed by short, inharmonic rings and scattering chips.
 function chime(g,pane,seed){
   const audio=g?.audio28,c=audio?.ctx
   if(!c||c.state!=='running'||audio.muted||!audio.fx||!audio.master)return
   if(ctx!==c){ctx=c;last=-Infinity}
   if(c.currentTime-last<.075)return
   const p=g.p,x=p?pane.x-p.x:0,z=p?pane.z-p.z:0,angle=p?.angle||0
   const d=hypot(x,z,(pane.low+pane.high)*.5-(g.walk28?.inside?.height||0)-1.6)
   if(d>46)return
   last=c.currentTime
   const gain=1/(1+(d/9)**1.55),pan=(x*cos(angle)-z*sin(angle))*.82/max(d,1)
   const rng=randomFor(seed^0x7c95094)
   const pitch=.9+.2*rng()
   function play(type,a,b,time,level,start){
     audio.fx(type,a*pitch,b*pitch,time,gain*level,start,pan,audio.master,.0017)
   }
   play('noise',6600,2600,.09,.36,0)
   play('sine',1370,1280,.13,.074,.001)
   play('sine',3230,3125,.19,.049,.009)
   play('noise',8200,3800,.24,.21,.026)
   for(let i=0;i<5;i++){
     const hz=2190+rng()*3720
     play('sine',hz,hz*.995,.097+rng()*.099,.039-i*.004,.047+i*.049+rng()*.031)
   }
 }
 function crack(g,pane,seed=0){
   if(done||!pane)return
   const {x,z,nx,nz,u,v,width,low,high}=pane
   const {uy=0,ny=0,vx=0,vy=1,vz=0}=pane
   const height=pane.height??(high-low)
   if(!Number.isFinite(x+z+nx+nz+u+v+width+low+high+uy+ny+vx+vy+vz+height)||width<.04||height<.04||
      abs(u*u+v*v+uy*uy-1)>.02||abs(nx*nx+nz*nz+ny*ny-1)>.02||abs(u*nx+v*nz+uy*ny)>.02)return
   const rand=randomFor(seed|0),yaw=-atan2(v,u)
   const w=width*.46,h=height*.45,cy=pane.y??(low+high)*.5,base=ground(x,z)
   const centre=[w*(rand()-.5)*.53,h*(rand()-.5)*.53]
   const rim=[],inner=[]
   // Tile the lost area from one shared fracture origin. Adjacent shards
   // start with exactly the same edge before their trajectories diverge.
   for(let i=0;i<sectors;i++){
     const side=(i/3)|0,t=i%3?-1+(i%3+rand()*.58-.29)*2/3:-1
     const k=.91+.09*rand(),s=.22+.31*rand()
     const a=w*k*(side===0?t:side===1?1:side===2?-t:-1)
     const b=h*k*(side===0?-1:side===1?t:side===2?1:-t)
     rim.push([a,b]);inner.push([centre[0]+(a-centre[0])*s,centre[1]+(b-centre[1])*s])
   }
   function release(a,b,c){
     const piece=pool[cursor]??={q:new T.Quaternion(),axis:new T.Vector3()}
     cursor=(cursor+1)%limit
     const dx=(a[0]+b[0]+c[0])/3,dy=(a[1]+b[1]+c[1])/3
     const px=x+dx*u+dy*vx+nx*.027,pz=z+dx*v+dy*vz+nz*.027
     const sx=(dx-centre[0])/w,sy=(dy-centre[1])/h
     const radial=max(.17,1-.75*hypot(sx,sy))
     const along=sx*1.66+(rand()-.5)*.83,out=.65+radial*2.24+rand()*1.33
     Object.assign(piece,{x:px,z:pz,y:base+cy+dx*uy+dy*vy+ny*.027,
       vx:along*u+nx*out,vz:along*v+nz*out,vy:sy*1.35+rand()*2-.28+ny*out,
       ax:b[0]-a[0],ay:b[1]-a[1],bx:c[0]-a[0],by:c[1]-a[1],
       rate:5+rand()*14,angle:rand()*PI*2,bounce:.18+rand()*.17,
       contacts:0,rest:false,life:min(3.85,sqrt(max(0,cy+dy)/4.905)+1.1+rand()*.37)})
     if(pane.roof){
       mat.set(u,vx,nx,0,uy,vy,ny,0,v,vz,nz,0,0,0,0,1)
       piece.q.setFromRotationMatrix(mat)
     }else piece.q.setFromAxisAngle(up,yaw)
     piece.axis.set(rand()-.5,rand()-.5,rand()-.5).normalize()
   }
   for(let i=0;i<sectors;i++){
     const j=(i+1)%sectors
     release(centre,inner[i],inner[j])
     release(inner[i],rim[i],rim[j])
     release(inner[i],rim[j],inner[j])
   }
   draw()
   chime(g,pane,seed)
 }
 // The two edges of the fragment in its rotating plane, followed by
 // the thickness axis. The origin of each instance is its centroid.
 function transform(p){
   mat.makeRotationFromQuaternion(p.q)
   const e=mat.elements
   for(let i=0;i<3;i++){
     const u=e[i],v=e[i+4]
     e[i]=u*p.ax+v*p.ay;e[i+4]=u*p.bx+v*p.by
   }
   mat.setPosition(p.x,p.y,p.z)
   return e
 }
 function advance(p){
   p.life-=step
   if(p.rest||p.life<=0)return
   p.x+=p.vx*step;p.z+=p.vz*step
   p.y+=(p.vy-4.905*step)*step;p.vy-=9.81*step
   p.q.multiply(rot.setFromAxisAngle(p.axis,p.rate*step))
   const floor=ground(p.x,p.z)+.035
   if(p.y-floor>1.1)return
   const e=transform(p)
   const bottom=(e[1]+e[5])/3-min(0,e[1],e[5])+.002
   if(p.y>floor+bottom)return
   p.y=floor+bottom
   if(p.vy>=0)return
   p.vy*=-p.bounce;p.vx*=.52;p.vz*=.52;p.rate*=-.53
   if(++p.contacts<3&&p.vy>.56)return
   // The last bounce ends flat against the local pavement slope.
   const x=p.x,z=p.z,r=.12
   normal.set(ground(x-r,z)-ground(x+r,z),2*r,ground(x,z-r)-ground(x,z+r)).normalize()
   p.q.setFromUnitVectors(forward,normal).multiply(rot.setFromAxisAngle(forward,p.angle))
   p.rest=true;p.y=floor+.003;p.life=min(p.life,.32+p.bounce)
 }
 function draw(){
   let n=0
   for(const p of pool)if(p.life>.008){
     transform(p)
     if(p.life<.16){
       const f=p.life/.16,k=f*f*(3-2*f)
       for(let j=0;j<11;j++)mat.elements[j]*=k
     }
     batch.setMatrixAt(n++,mat)
   }
   batch.count=n;batch.visible=n>0
   if(n){
     const a=batch.instanceMatrix
     a.clearUpdateRanges();a.addUpdateRange(0,n*16);a.needsUpdate=true
   }else pending=0
 }
 function tick(dt){
   if(!batch.visible||!(dt>0)||!Number.isFinite(dt))return
   if(dt>=4){clear();return}
   pending+=dt
   if(pending+1e-10<step)return
   while(pending+1e-10>=step){
     for(const p of pool)if(p.life>0)advance(p)
     pending-=step
   }
   draw()
 }
 function clear(){
   batch.count=0;batch.visible=false
   for(const p of pool)p.life=0
   pending=cursor=0;last=-Infinity;ctx=undefined
 }
 function dispose(){
   if(done)return
   clear();done=true;pool.length=0
   scene.remove(batch)
   batch.dispose();batch.geometry.dispose();batch.material.dispose()
 }
 return {crack,tick,clear,dispose}
}
