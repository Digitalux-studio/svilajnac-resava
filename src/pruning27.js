// Prune while streaming the tile, before packing the existing mesh. Share
// layout's index. Only a handful of landmarks use separate room footprints.
import {buildingGrid,data,size,ground} from './layout.js'
import {box27,inside27,kiosk27,nave27,shopBody} from './cityIndex27.js'

const {floor,min,max,sqrt}=Math
const walls=new Map(buildingGrid)
function add(f){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let i=0;i<f.length;i+=2){
    left=min(left,f[i]);right=max(right,f[i]);top=min(top,f[i+1]);bottom=max(bottom,f[i+1])
  }
  for(let u=floor(left/size);u<=floor(right/size);u++)
  for(let v=floor(top/size);v<=floor(bottom/size);v++){
    const key=u+','+v
    walls.set(key,[...walls.get(key)||[],{left,right,top,bottom,f}])
  }
}
for(const key of ['museum','prestige','town','dome','church']){
  const [x,z,w,d,a]=data.landmarks[key]
  add(key==='church'?nave27(x,z,a):box27(x,z,w,d,0,a))
}
for(const b of shopBody.values())add(box27(...b))
add(box27(...kiosk27))

// For a convex outline, one separating plane at the closest point suffices.
// Recessed courtyards and gaps between houses can require several. Cover
// each nearby edge, including its corners, by at least one plane.
function edges(item,f,r,pad,grass){
  const {x,z}=item
  let clips,first,nearest=Infinity
  for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
    const a=f[j]-x,b=f[j+1]-z,u=f[i]-x,v=f[i+1]-z,dx=u-a,dz=v-b
    const s=max(0,min(1,-(a*dx+b*dz)/(dx*dx+dz*dz||1)))
    const nx=a+s*dx,nz=b+s*dz,d2=nx*nx+nz*nz
    if(grass&&d2<nearest){nearest=d2;first={nx,nz}}
    if(d2>=r*r)continue
    clips??=[]
    clips.push({a,b,u,v,nx,nz,d2})
  }
  // Verge tufts jitter around their parent plant and can land indoors.
  // Return only these non-solid tufts to the nearest outdoor edge.
  const indoor=grass&&inside27(f,x,z)
  if(grass&&first&&(nearest<.21**2||indoor)){
    const d=sqrt(nearest)||.001
    const scale=1+(indoor?.32:-.32)/d
    item.x+=first.nx*scale;item.z+=first.nz*scale
    item.y=ground(item.x,item.z)
    return true
  }
  if(!clips)return
  const cuts=item.cuts??=[]
  clips.sort((a,b)=>a.d2-b.d2)
  next:for(const edge of clips){
    for(const {x,z,d} of cuts){
      if(x*edge.a+z*edge.b>=d+pad-.001&&x*edge.u+z*edge.v>=d+pad-.001)continue next
    }
    const n=sqrt(edge.d2)||.001
    cuts.push({x:edge.nx/n,z:edge.nz/n,d:max(.001,n-pad)})
  }
}

// Distant cards can lean by 46% of their height. Allow for that, vertex
// quantisation and the maximum wind in trees.js at each detail level.
export function prune27(item,lod,grass=false,attempt=0){
  const {x,z,height,width,parts}=item
  const pad=lod?.16:.03+height*.011
  const r=pad+(lod?width*max(parts[0].radius,parts[1].radius):Math.hypot(width*parts[1].pos[3],.46*height*parts[1].pos[7]))
  for(let u=floor((x-r)/size);u<=floor((x+r)/size);u++)
  for(let v=floor((z-r)/size);v<=floor((z+r)/size);v++){
    const nearby=walls.get(u+','+v)
    if(!nearby)continue
    for(const b of nearby){
      if(x<b.left-r||x>b.right+r||z<b.top-r||z>b.bottom+r)continue
      if(edges(item,b.f,r,pad,grass&&attempt<6)){
        item.cuts=undefined
        return prune27(item,lod,grass,attempt+1)
      }
    }
  }
}

// Keep the trunk and the unconstrained side intact. Gently compress only
// the outermost growth on each ray, without pushing it through another wall.
export function shorten27(cuts,x,z){
  let scale=1
  for(let i=0;i<cuts.length;i++){
    const p=cuts[i],t=p.x*x+p.z*z,begin=p.d*.79
    if(t>begin){
      const span=p.d-begin
      scale=min(scale,(p.d-span*span/(span+t-begin))/t)
    }
  }
  return scale
}
