// Sparse, precomputed edits to a few otherwise unreachable side rooms.
// Never path-find in the game loop. The renderer and the host apply the
// same changes, even if a damaged wall or cabinet has already disappeared.
import changes from '../data/roomAccess28.json'
const {abs,min,max}=Math
export const access28=(id,floor,wing)=>changes[(id*16+floor)*16+wing]

function portion(e,a,b){
 return {...e,x:e.x+e.u*a,z:e.z+e.v*a,len:b-a,source28:e.source28||e}
}
// Open a passage in just the requested original partition. Short wall
// remnants are removed; a frame needs solid masonry on both sides.
function opening(base,r,index,cm,span,frame){
 const src=base.partitions[index]
 for(let i=r.partitions.length-1;i>=0;i--){
   const e=r.partitions[i]
   if((e.source28||e)!==src)continue
   const c=cm*.01-((e.x-src.x)*src.u+(e.z-src.z)*src.v)
   const l=max(0,c-span*.005),h=min(e.len,c+span*.005)
   if(h-l<.001)continue
   const parts=[]
   if(l>.26)parts.push(portion(e,0,l))
   if(e.len-h>.26)parts.push(portion(e,h,e.len))
   r.partitions.splice(i,1,...parts)
   if(frame&&parts.length===2&&h-l>1.06)r.doors.push(portion(e,l,h))
   // A cabinet beyond the new doorway keeps its original place and
   // accessories so long as the surviving wall still supports it.
   for(let j=r.sites.length-1;j>=0;j--){
     const s=r.sites[j]
     if(s.fromWall||s.anchor!==e)continue
     const t=(s.x-e.x)*e.u+(s.z-e.z)*e.v
     let replacement
     for(const p of parts){
       const start=(p.x-e.x)*e.u+(p.z-e.z)*e.v
       const l=max(start+.12,t-1.26*s.scale),h=min(start+p.len-.12,t+1.26*s.scale)
       if(h-l<1.33||replacement&&h-l<=2.52*replacement.scale)continue
       // Keep the smaller piece inside its original footprint, without
       // moving a neighbouring cabinet or exposing a back in mid-air.
       const scale=min(s.scale,(h-l)/2.52),shift=(l+h)*.5-t
       const x=s.x+shift*e.u,z=s.z+shift*e.v
       replacement={...s,x,z,scale,cx:x+s.nx*.61*scale,cz:z+s.nz*.61*scale,anchor:p}
     }
     if(replacement)r.sites[j]=replacement
     else r.sites.splice(j,1)
   }
 }
}
export function applyAccess28(base,r,edits){
 for(const [op,index,a,b] of edits){
   if(op===0){
     // A former door facing the side of a stair rail.
     const d=base.doors[index],i=r.doors.indexOf(d)
     if(i>=0){
       r.doors.splice(i,1)
       if(a)r.partitions.push(d)
     }
   }else if(op===1||op===2)opening(base,r,index,a,b,op===2)
   else if(op===3){
     const i=r.sites.findIndex(s=>s.index===index)
     if(i<0)continue
     const s=r.sites[i],scale=a*.01*s.scale
     r.sites[i]={...s,scale,cx:s.x+s.nx*.61*scale,cz:s.z+s.nz*.61*scale}
   }
 }
}
