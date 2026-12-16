// Keep all materials, vertices and the original index order. An indoor
// wall can hide a piece of furniture only if the same wall covers every
// corner of its padded bounding box. Never skip the wall itself.
import * as T from 'three'
import {hidden28,portalView28} from './portalView28.js'
const {min,max}=Math
const corners=new Float64Array(24)
function covered(box,eye,walls){
 let k=0
 for(let i=0;i<8;i++){
   corners[k++]=(i&1?box.max:box.min).x
   corners[k++]=(i&2?box.max:box.min).y
   corners[k++]=(i&4?box.max:box.min).z
 }
 return hidden28(corners,eye,walls)
}
export function roomRange28(){
 const frustum=new T.Frustum(),clip=new T.Matrix4(),lens=portalView28()
 let geo,source,groups,shown,proposed
 // Upload only the index prefix. A small shift in pose without a new
 // visibility set doesn't dirty a single vertex or lighting texture.
 function upload(end){
   const i=geo.index
   geo.setDrawRange(0,end)
   i.clearUpdateRanges()
   if(end){i.addUpdateRange(0,end);i.needsUpdate=true}
   state.uploads++
 }
 function full(){
   if(!geo||!state.omitted)return
   if(source){geo.index.array.set(source);upload(source.length)}
   else geo.setDrawRange(0,geo.index.count)
   shown.fill(1);state.omitted=0
 }
 function setup(g){
   full()
   geo=g;source=null;groups=g?.userData.clusters28
   if(!groups)return
   shown=new Uint8Array(groups.length).fill(1)
   proposed=new Uint8Array(groups.length)
   g.index.setUsage(T.DynamicDrawUsage)
 }
 function fit(cam,ports,inside,gates){
   if(!groups||groups.length<2)return
   if(!state.enabled){full();return}
   const eye=cam.position,allow=ports&&state.occlude
   const outside=allow&&!inside&&ports.exterior
   if(outside)lens.begin(cam,ports.exterior,[],gates)
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   let keep=0,first=Infinity,last=0,changed=false,more=false
   for(let k=0;k<groups.length;k++){
     const q=groups[k],b=q.box
     let show=frustum.intersectsBox(b)
     if(show&&allow&&(q.detail||q.sash28)){
       const frame=q.sash28
       // Never cull a visible outside reveal. A rear frame seen only
       // through another room is subject to the same tests as furniture.
       if(outside&&(!frame||(eye.x-frame.x)*frame.nx+(eye.z-frame.z)*frame.nz<-.52)){
         show=!lens.closed&&(!lens.active||lens.box(b))
       }
       if(show&&(inside||outside&&ports.walls.length<16)&&ports.walls.length)show=!covered(b,eye,ports.walls)
     }
     if(show){keep+=q.end-q.start;first=min(first,q.start);last=max(last,q.end)}
     proposed[k]=+show
     if(proposed[k]!==shown[k]){changed=true;if(show)more=true}
   }
   if(outside)lens.end()
   if(!changed)return
   const n=geo.index.count
   if(!more&&n-state.omitted-keep<Math.max(960,n*.082))return
   if(n-keep<Math.max(960,n*.082)){full();return}
   if(!source&&(!keep||last-first===keep)){
     geo.setDrawRange(keep?first:0,keep)
   }else{
     source??=geo.index.array.slice()
     let out=0,start=-1,end
     for(let k=0;k<=groups.length;k++){
       if(proposed[k]===1){
         if(start<0)start=groups[k].start
         end=groups[k].end
       }else if(start>=0){
         geo.index.array.set(source.subarray(start,end),out)
         out+=end-start;start=-1
       }
     }
     upload(out)
   }
   shown.set(proposed)
   state.omitted=n-keep
 }
 const state={enabled:true,occlude:true,setup,fit,full,omitted:0,uploads:0}
 return state
}
