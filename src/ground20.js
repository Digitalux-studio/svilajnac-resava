// The terrain of a facade is sampled only after building the batch. An entire
// inner-city quadrant can have >40k vertices. Slice it before it is made visible.
// Maintain Three's original AABB midpoint and maximum distance for exact culling.
import {Vector3,Sphere,Box3} from 'three'
import {elevation} from './elevation.js'
export function* fitGround20(root,slice=3072){
 const queue=[]
 root.traverse(o=>{if(o.geometry?.attributes.position)queue.push(o.geometry)})
 let credit=slice
 for(const geo of queue){
   const a=geo.attributes.position.array
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
   let lastX=NaN,lastZ=NaN,lastY=0,prevX=NaN,prevZ=NaN,prevY=0
   for(let k=0;k<a.length;k+=3){
     const x=a[k],z=a[k+2]
     // Most wall faces are vertical. Adjacent vertices share the same x/z.
     if(x!==lastX||z!==lastZ){
       const y=(x===prevX&&z===prevZ)?prevY:elevation(x,z)
       prevX=lastX;prevZ=lastZ;prevY=lastY;lastX=x;lastZ=z;lastY=y
     }
     a[k+1]+=lastY
     const y=a[k+1]
     x0=Math.min(x,x0);x1=Math.max(x,x1)
     y0=Math.min(y,y0);y1=Math.max(y,y1)
     z0=Math.min(z,z0);z1=Math.max(z,z1)
     if(--credit===0){credit=slice;yield}
   }
   const center=new Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5)
   let rr=0
   for(let k=0;k<a.length;k+=3){
     const x=a[k]-center.x,y=a[k+1]-center.y,z=a[k+2]-center.z
     rr=Math.max(rr,x*x+y*y+z*z)
   }
   geo.boundingSphere=new Sphere(center,Math.sqrt(rr))
   // Keep the exact extents already measured above. No second vertex scan.
   geo.boundingBox=new Box3(new Vector3(x0,y0,z0),new Vector3(x1,y1,z1)).expandByScalar(.01)
   geo.userData.worldBounds=true
 }
 return root
}
