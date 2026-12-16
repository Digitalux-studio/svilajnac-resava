import {grade14,walk14} from './resava14.js'
// V27. Ho & Hengl, OpenGeoHub GEDTM30 v1.2 (CC BY 4.0), checked against
// Mapzen N44E021. See IZVORI.md. Filtering, road crossfalls and footprint
// adjustments are baked into the same 16 m GTM6 grid, at real vertical scale.
import {gunzipSync} from 'fflate'
import bytes from '../data/relief.bin'

function unpack(compressed){
  const a=gunzipSync(compressed),v=new DataView(a.buffer,a.byteOffset,a.length)
  const x=v.getInt16(4,true),z=v.getInt16(6,true)
  const w=v.getUint16(8,true),h=v.getUint16(10,true),step=v.getUint16(12,true)
  if(v.getUint32(0)!==0x47544d36||a.length!==16+2*w*h||w<2||h<2||!step)
    throw new Error('Neispravan zapis visina')
  const cm=new Int16Array(w*h)
  for(let j=0,k=0;j<h;j++){
    let value=0
    for(let i=0;i<w;i++,k++) cm[k]=(value+=v.getInt16(16+k*2,true))
  }
  return [[x,z,w,h,step,cm],v.getUint16(14,true)/100]
}

// Origin, dimensions, spacing, mutable row-major centimetres. The same array
// must be sampled by the renderer, local foundation pass, map and simulation.
export const [dem,datum]=unpack(bytes)
const [left,top,w,h,step,cm]=dem
const {max,min}=Math
export function base14(x,z){
  const u=max(0,min(w-1,((x||0)-left)/step)),v=max(0,min(h-1,((z||0)-top)/step))
  const i=min(w-2,u|0),j=min(h-2,v|0),a=u-i,b=v-j,k=i+j*w
  // Triangles share the diagonal from (0,0) to (1,1). Clamp outside the grid.
  return (a>=b ? (1-a)*cm[k]+(a-b)*cm[k+1]+b*cm[k+w+1]
               : (1-b)*cm[k]+(b-a)*cm[k+w]+a*cm[k+w+1])*.01
}

export function plateau14(x,z){return grade14(x,z,base14(x,z))}
export function elevation(x,z){return walk14(x,z,plateau14(x,z))}
