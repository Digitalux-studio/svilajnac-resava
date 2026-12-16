import {dem,elevation} from './elevation.js'
// Approximate grading for rigid public structures. Preserve the slope
// between sites and blend the edge of each plot into the terrain grid.
// V27 preserves these pads and their interpolating neighbours in the source
// data. Apply this pass once, before the renderer and simulation sample it.
export function gradeLots(data){
 const [ox,oz,nx,nz,step,cm]=dem
 const pads=[
    [0,0,42,44],[-57,119,18,24],[14,273,19,19],[69,460,28,26],
    [-350,267,84,104],[-412,117,70,54],[-400,645,41,37],
    [553,311,64,72],[-836,194,23,17],
    [135,925,22,23],[457,1282,44,43],[-1645,625,35,31],[-2048,702,44,46],
    [857,-3177,43,32],[873,-3402,37,31]
 ]
 const ground=pads.map(([x,z])=>Math.round(elevation(x,z)*100))
 pads.forEach(([x,z,w,h],j)=>{
   for(let v=Math.max(0,Math.floor((z-h-60-oz)/step));v<nz&&oz+step*v<z+h+60;v++)
   for(let u=Math.max(0,Math.floor((x-w-60-ox)/step));u<nx&&ox+step*u<x+w+60;u++){
     const dx=Math.max(0,Math.abs(ox+u*step-x)-w),dz=Math.max(0,Math.abs(oz+v*step-z)-h)
     const a=Math.min(1,Math.hypot(dx,dz)/55),t=a*a*(3-2*a),k=u+nx*v
     cm[k]=Math.round(ground[j]+t*(cm[k]-ground[j]))
   }
 })
 data.dem=dem
}
