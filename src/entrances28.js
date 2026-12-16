// Four bytes per primary door in town27 order, then sparse secondary doors.
// A record is the facade number (1-based), clear width in centimetres,
// and the position along the original surveyed edge in units of 1/65535.
// Door coordinates stay on the same edge as the physical wall at any scale.
import bytes from '../data/entrances28.bin'
import {sides27} from './breach27.js'

const read=i=>bytes[i]|bytes[i+1]<<8
const count=read(0),extra=new Map(),cache=new WeakMap(),none=Object.freeze([])
for(let i=2+4*count;i+6<=bytes.length;i+=6)extra.set(read(i),i+2)

export function entrances28(a){
 // An annex or a recessed upper floor shares the parcel ID, but its
 // polygon is different. Only the original street footprint has doors.
 if(!a||a.kind||!Number.isInteger(a.id)||a.id<0||a.id>=count||
   a.index!=null||a.slot!=null&&a.slot!==a.id||!a.f)return none
 const at=2+4*a.id
 if(!bytes[at])return none
 const previous=cache.get(a)
 if(previous)return previous
 const edges=sides27(a)
 function decode(i){
   const edge=edges[bytes[i]-1]
   const {u,v,nx,nz}=edge,t=read(i+2)*edge.len/65535
   return {x:edge.x+t*u,z:edge.z+t*v,u,v,nx,nz,width:bytes[i+1]/100,edge,t}
 }
 const doors=[decode(at)]
 const spare=extra.get(a.id)
 if(spare)doors.push(decode(spare))
 cache.set(a,doors)
 return doors
}

export function entrance28(a){
 return entrances28(a)[0]||null
}
