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
 function polygon(f,owner){
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=0;i<f.length;i+=2){
     l=min(l,f[i]-pad);r=max(r,f[i]+pad)
     t=min(t,f[i+1]-pad);b=max(b,f[i+1]+pad)
   }
   return {l,r,t,b,f,owner,visit:0}
 }
 function index(shape,{l,r,t,b}=shape){
   for(let i=floor(l/cell);i<=floor(r/cell);i++)for(let j=floor(t/cell);j<=floor(b/cell);j++){
     const k=key(i,j)
     if(!tiles.has(k))tiles.set(k,[])
     tiles.get(k).push(shape)
   }
 }
 // Fill the whole polygon even where the walkable interior has only wall colliders.
 for(const building of data.buildings)index(polygon(building[3],building[0]))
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
   const shape=polygon([x-u-s,z-v-q,x+u-s,z+v-q,x+u+s,z+v+q,x-u+s,z-v+q],box.owner)
   boxes.set(box,shape)
   return shape
 }

 // Retain the nearest surface vector for sliding, without allocating per query.
 let nx=0,nz=0
 function touches(f,x,z,margin){
  let inside=false,nearest=margin*margin
  for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
    const ax=f[j],az=f[j+1],dx=f[i]-ax,dz=f[i+1]-az
    if((az>z)!==(f[i+1]>z)&&x<ax+dx*(z-az)/dz)inside=!inside
    const k=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
    const rx=x-ax-dx*k,rz=z-az-dz*k,dist=rx*rx+rz*rz
    if(dist<nearest){nearest=dist;nx=rx;nz=rz}
  }
  return inside||nearest<margin*margin
 }
 // Cache resolved box corners directly on each visited tile. Shared tiles are
 // read with a room-local damage mask so opening one room cannot change another.
 function shapeAt(list,i){
   const a=list[i]
   return a.f?a:(list[i]=corners(a))
 }
 // A mapped building has an exact 3-D shell in structures.trace.
 // Only navigation uses its filled polygon. Unowned garden walls, poles
 // and props without a 3-D shell still occlude at the original spacing.
 function omit(shape,damage,visibility){
   if(shape.owner===undefined||!damage)return false
   if(!damage.intact(shape.owner))return true
   return visibility&&damage.items?.[damage.lookup?.get(shape.owner)]?.kind===0
 }
 function clear(x,z,margin=pad,damage){
   nx=nz=0
   if(!(x>=west+pad&&x<=east-pad&&z>=north+pad&&z<=south-pad))return false
   const list=tiles.get(key(floor(x/cell),floor(z/cell)))
   if(!list)return true
   for(let i=0;i<list.length;i++){
     const a=shapeAt(list,i)
     if(x<a.l||x>a.r||z<a.t||z>a.b)continue
     if(omit(a,damage,margin===.18))continue
     if(touches(a.f,x,z,margin))return false
   }
   return true
 }
 let visit=0
 // Keep the exact 30 cm visibility samples. Clip their index range to each
 // candidate facade just once instead of looking up a whole tile per sample.
 function clearPath(a,b,n,damage){
   if(n<=1)return true
   const x=a.x,z=a.z,dx=b.x-x,dz=b.z-z
   const x0=min(x,b.x),x1=max(x,b.x),z0=min(z,b.z),z1=max(z,b.z)
   if(!(x0>=west+pad&&x1<=east-pad&&z0>=north+pad&&z1<=south-pad)){
     for(let i=1;i<n;i++)if(!clear(x+dx*i/n,z+dz*i/n,.18,damage))return false
     return true
   }
   const invX=dx?n/dx:0,invZ=dz?n/dz:0,inset=pad-.181
   visit++
   for(let u=floor(x0/cell);u<=floor(x1/cell);u++)
   for(let v=floor(z0/cell);v<=floor(z1/cell);v++){
     const list=tiles.get(key(u,v))
     if(!list)continue
     for(let j=0;j<list.length;j++){
       const s=shapeAt(list,j)
       if(s.visit===visit)continue
       s.visit=visit
       const l=s.l+inset,r=s.r-inset,t=s.t+inset,h=s.b-inset
       if(x1<l||x0>r||z1<t||z0>h)continue
       let lo=1,hi=n-1
       if(dx){lo=max(lo,ceil(((dx>0?l:r)-x)*invX));hi=min(hi,floor(((dx>0?r:l)-x)*invX))}
       if(dz){lo=max(lo,ceil(((dz>0?t:h)-z)*invZ));hi=min(hi,floor(((dz>0?h:t)-z)*invZ))}
       if(lo>hi||omit(s,damage,true))continue
       for(let i=lo;i<=hi;i++)if(touches(s.f,x+dx*i/n,z+dz*i/n,.18))return false
     }
   }
   return true
 }
 function place(u,x,z,damage){
   if(!Number.isFinite(x+z))return false
   x=max(west+pad,min(east-pad,x));z=max(north+pad,min(south-pad,z))
   if(clear(x,z,pad,damage)){u.x=x;u.z=z;return true}
   for(let r=1.5;r<=192;r+=1.5){
     const count=min(64,ceil(r*4))
     for(let i=0;i<count;i++){
       const a=(i+.5)*Math.PI*2/count,px=x+r*cos(a),pz=z+r*sin(a)
       if(clear(px,pz,pad,damage)){u.x=px;u.z=pz;return true}
     }
   }
   return false
 }
 function move(u,dx,dz,damage){
   if(!Number.isFinite(dx+dz))return false
   if(!clear(u.x,u.z,pad,damage))return place(u,u.x,u.z,damage)
   const length=hypot(dx,dz)
   if(!length||length>diagonal)return false
   // Every point of each substep is at most 25 cm from a checked position.
   // The remaining 1.15 m margin covers the rotor tips, even at a sharp corner.
   const n=ceil(length/step),x=u.x,z=u.z
   dx/=n;dz/=n
   for(let i=0;i<n;i++){
     let px=u.x+dx,pz=u.z+dz
     if(!clear(px,pz,pad,damage)){
       const dot=dx*nx+dz*nz
       if(dot>=0)break
       const k=dot/(nx*nx+nz*nz)
       px-=k*nx;pz-=k*nz
       if(!clear(px,pz,pad,damage))break
     }
     u.x=px;u.z=pz
   }
   return u.x!==x||u.z!==z
 }
 // Navigation clearance belongs to drones. Reuse the index for visual
 // occlusion without artificially widening every facade by 1.4 metres.
 function withDamage(damage){
   return {place:(u,x,z)=>place(u,x,z,damage),move:(u,x,z)=>move(u,x,z,damage),
     clear:(x,z)=>clear(x,z,pad,damage),clearPulse:(x,z)=>clear(x,z,.18,damage),
     clearPath:(a,b,n)=>clearPath(a,b,n,damage),withDamage}
 }
 const air=withDamage(null)
 spaces.set(grid,air)
 return air
}
