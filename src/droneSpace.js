import {data} from './layout.js'

// The moving Rapier window omits distant buildings. Keep this index independent
// of streaming and altitude, shared by every drone for the lifetime of the map.
const spaces=new WeakMap()
const {cos,sin,floor,ceil,hypot,min,max}=Math
const cell=24,step=.5,pad=1.4
const key=(i,j)=>i*65536+j
export function droneSpace(g){
 const grid=g.solids.grid
 if(spaces.has(grid))return spaces.get(grid)
 const tiles=new Map(),boxes=new WeakMap()
 const [west,north,east,south]=data.bounds
 const diagonal=hypot(east-west,south-north)
 function polygon(f){
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=0;i<f.length;i+=2){
     l=min(l,f[i]-pad);r=max(r,f[i]+pad)
     t=min(t,f[i+1]-pad);b=max(b,f[i+1]+pad)
   }
   return {l,r,t,b,f}
 }
 function index(shape,{l,r,t,b}=shape){
   for(let i=floor(l/cell);i<=floor(r/cell);i++)for(let j=floor(t/cell);j<=floor(b/cell);j++){
     const k=key(i,j)
     if(!tiles.has(k))tiles.set(k,[])
     tiles.get(k).push(shape)
   }
 }
 // Fill the whole polygon even where the walkable interior has only wall colliders.
 for(const building of data.buildings)index(polygon(building[3]))
 // Custom buildings and extensions can sit outside the mapped footprints.
 // Keep references and only materialize corners near an active drone.
 for(const list of grid.values())for(const box of list){
   const {x,z,w,d,h}=box
   if(h<2.5||max(w,d)<.5)continue
   const radius=(w+d)/2+pad
   index(box,{l:x-radius,r:x+radius,t:z-radius,b:z+radius})
 }
 function corners(box){
   const cached=boxes.get(box)
   if(cached)return cached
   const {x,z,w,d,a=0}=box
   const u=cos(a)*w/2,v=-sin(a)*w/2,s=sin(a)*d/2,q=cos(a)*d/2
   const shape=polygon([x-u-s,z-v-q,x+u-s,z+v-q,x+u+s,z+v+q,x-u+s,z-v+q])
   boxes.set(box,shape)
   return shape
 }

 // Retain the nearest surface vector for sliding, without allocating per query.
 let nx=0,nz=0
 function clear(x,z,margin=pad){
   nx=nz=0
   if(!(x>=west+pad&&x<=east-pad&&z>=north+pad&&z<=south-pad))return false
   const list=tiles.get(key(floor(x/cell),floor(z/cell)))
   if(!list)return true
   for(const item of list){
     const {l,r,t,b,f}=item.f?item:corners(item)
     if(x<l||x>r||z<t||z>b)continue
     let inside=false,nearest=margin*margin
     for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
       const ax=f[j],az=f[j+1],dx=f[i]-ax,dz=f[i+1]-az
       if((az>z)!==(f[i+1]>z)&&x<ax+dx*(z-az)/dz)inside=!inside
       const k=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
       const rx=x-ax-dx*k,rz=z-az-dz*k,dist=rx*rx+rz*rz
       if(dist<nearest){nearest=dist;nx=rx;nz=rz}
     }
     if(inside||nearest<margin*margin)return false
   }
   return true
 }
 function place(u,x,z){
   if(!Number.isFinite(x+z))return false
   x=max(west+pad,min(east-pad,x));z=max(north+pad,min(south-pad,z))
   if(clear(x,z)){u.x=x;u.z=z;return true}
   for(let r=1.5;r<=192;r+=1.5){
     const count=min(64,ceil(r*4))
     for(let i=0;i<count;i++){
       const a=(i+.5)*Math.PI*2/count,px=x+r*cos(a),pz=z+r*sin(a)
       if(clear(px,pz)){u.x=px;u.z=pz;return true}
     }
   }
   return false
 }
 function move(u,dx,dz){
   if(!Number.isFinite(dx+dz))return false
   if(!clear(u.x,u.z))return place(u,u.x,u.z)
   const length=hypot(dx,dz)
   if(!length||length>diagonal)return false
   // Every point of each substep is at most 25 cm from a checked position.
   // The remaining 1.15 m margin covers the rotor tips, even at a sharp corner.
   const n=ceil(length/step),x=u.x,z=u.z
   dx/=n;dz/=n
   for(let i=0;i<n;i++){
     let px=u.x+dx,pz=u.z+dz
     if(!clear(px,pz)){
       const dot=dx*nx+dz*nz
       if(dot>=0)break
       const k=dot/(nx*nx+nz*nz)
       px-=k*nx;pz-=k*nz
       if(!clear(px,pz))break
     }
     u.x=px;u.z=pz
   }
   return u.x!==x||u.z!==z
 }
 // Navigation clearance belongs to drones. Reuse the index for visual
 // occlusion without artificially widening every facade by 1.4 metres.
 const air={place,move,clear,clearPulse:(x,z)=>clear(x,z,.18)}
 spaces.set(grid,air)
 return air
}
