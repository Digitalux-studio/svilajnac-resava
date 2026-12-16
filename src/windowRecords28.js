// Storey elevations are relative to the building base, as in profile27.
// Entries are parcel-local centimetres. Only requested buildings allocate
// floating point panel records. Evict idle lots even though town27 is shared.
import compressed from '../data/windows28.bin'
import {inflateSync} from 'fflate'
import {sides27} from './breach27.js'
const bytes=inflateSync(compressed),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
const count=view.getUint16(0,true),start=i=>view.getUint32(2+4*i,true)
const base=2+4*(count+1),n=start(count),cache=new Map(),none=Object.freeze([])
function valid(a){
 return a&&!a.kind&&Number.isInteger(a.id)&&a.id>=0&&a.id<count&&
   a.index==null&&(a.slot==null||a.slot===a.id)&&a.f
}
// Sparse roof records are grouped by parcel after the wall columns.
// Keep the true trapezoid for cutting. U is the eave direction and N x U
// points up the roof. Width is measured halfway between eave and ridge.
const roofs=new Map()
for(let i=bytes.length-50;i>=base+14*n;i-=50)roofs.set(view.getUint16(i,true),i)
export function roofWindows28(a){
 if(!valid(a))return none
 let at=roofs.get(a.id)
 if(typeof at!=='number')return at??none
 const lights=[]
 while(at<bytes.length&&view.getUint16(at,true)===a.id){
   at+=2
   const point=()=>{at+=12;return [view.getFloat32(at-12,true),view.getFloat32(at-8,true),view.getFloat32(at-4,true)]}
   const corners=[point(),point(),point(),point()], [A,B,C,D]=corners
   const x=(A[0]+B[0]+C[0]+D[0])*.25,y=(A[1]+C[1])*.5,z=(A[2]+B[2]+C[2]+D[2])*.25
   const u=(B[0]-A[0]+C[0]-D[0])*.5,v=(B[2]-A[2]+C[2]-D[2])*.5
   const width=Math.hypot(u,v),ux=u/width,uz=v/width
   const dx=(D[0]-A[0]+C[0]-B[0])*.5,dz=(D[2]-A[2]+C[2]-B[2])*.5
   const rise=C[1]-A[1],run=uz*dx-ux*dz,height=Math.hypot(run,rise)
   lights.push({x,y,z,center:{x,y,z},corners,width,height,ux,uy:0,uz,
     nx:-uz*rise/height,ny:run/height,nz:ux*rise/height})
 }
 roofs.set(a.id,lights)
 return lights
}
function number(k,i){return (bytes[base+k*n+i]|bytes[base+(k+1)*n+i]<<8)<<16>>16}
export function windowRecords28(a){
 if(!valid(a))return none
 const previous=cache.get(a)
 if(previous)return previous
 const first=start(a.id),end=start(a.id+1)
 if(first===end)return none
 const panes=[],walls=sides27(a)
 for(let i=first;i<end;i++){
   const angle=number(4,i)*Math.PI/32768,level=bytes[base+12*n+i]
   const e=walls[bytes[base+13*n+i]],s=Math.sin(angle),c=Math.cos(angle)
   const t=number(0,i)*.01,d=number(2,i)*.01,low=number(8,i)
   panes.push({x:e.x+t*e.u+d*e.nx,z:e.z+t*e.v+d*e.nz,nx:e.nx*c+e.nz*s,nz:e.nz*c-e.nx*s,
     width:number(6,i)*.01,low:low*.01,high:(low+number(10,i))*.01,floor:level&15,wing:level>>4})
 }
 if(cache.size>=96)cache.delete(cache.keys().next().value)
 cache.set(a,panes)
 return panes
}
