// Free-walk inspection. World-space positions and the same uncut floor
// plan as the room renderer. Nothing here changes the street simulation.
import {ground} from './layout.js'
import {town27,queries27,inside27} from './cityIndex27.js'
import {sides27} from './breach27.js'
import {profile27,floorPlan27,contents27,glazing27,sizes27} from './floorPlan27.js'
import {furnish27} from './roomProps27.js'

const {abs,min,max,cos,sin,hypot,atan2,PI}=Math
const clamp=(x,l,h)=>max(l,min(x,h))
let query,last
export function frontRoom27(p,range=4.7){
  if(!p||!Number.isFinite(p.x+p.z+p.angle+range)||range<=0)return null
  if(!query){
    const city=town27()
    query=queries27(new Uint8Array(city.items.length).fill(1),city)
  }
  // The first visible surface wins. Never look through a nearer building,
  // a parked coach, or an annex in search of an eligible house behind it.
  const x=-sin(p.angle),z=-cos(p.angle)
  const hit=query.trace({x:p.x,z:p.z,y:1.55},{x,z},range+.00001)
  if(!hit||hit.item.kind)return null
  const a=hit.item
  if(last?.a!==a){
    const type=profile27(a)
    last={a,edges:type.open||type.prefab?[]:sides27(a)}
  }
  const point={x:p.x+x*hit.distance,z:p.z+z*hit.distance}
  let edge,best=.025
  for(const e of last.edges){
    const facing=-x*e.nx-z*e.nz
    if(facing<=best)continue
    const u=point.x-e.x,v=point.z-e.z,t=u*e.u+v*e.v
    if(t<-.001||t>e.len+.001||abs(u*e.nx+v*e.nz)>.001)continue
    edge=e;best=facing
  }
  return edge?{a,point,edge}:null
}

// Combine a bay's authored furniture into one horizontal box. Retain its
// nominal footprint, including protruding chairs, worktop edges and handles.
// Extra décor above the visitor's head does not close an otherwise open aisle.
function furnishing(s,kind,seed,scale,glass,box){
  const [depth,width]=sizes27[kind]
  let left=-width/2,right=width/2,back=0,front=depth
  furnish27(kind,seed,(x,y,z,w,h,d,color,mat,yaw=0,pitch=0,roll=0)=>{
    if((y-h/2)*scale>1.85)return
    let u=w/2,v=d/2
    if(yaw||pitch||roll){
      const a=abs(cos(roll)),b=abs(sin(roll))
      const rx=(a*w+b*h)/2,rz=abs(cos(pitch))*v+abs(sin(pitch))*(a*h+b*w)/2
      u=abs(cos(yaw))*rx+abs(sin(yaw))*rz
      v=abs(cos(yaw))*rz+abs(sin(yaw))*rx
    }
    left=min(left,x-u);right=max(right,x+u);front=max(front,z+v);back=min(back,z-v)
  },!glass,(s.fromWall?.096:.0345)/scale)
  const u=(left+right)*scale/2,v=(front+back)*scale/2
  box(s.x+s.u*u+s.nx*v,s.z+s.v*u+s.nz*v,s,(right-left)*scale,(front-back)*scale)
  if(glass)box(s.x+.03*s.nx,s.z+.03*s.nz,s,1.21*scale+.56,.26)
}

export function obstacles27(r,i,lo,hi,wallParts){
  const blocks=[],height=hi-lo
  function box(x,z,{u,v},w,d){
    const a=w/2,b=d/2
    blocks.push({x,z,u,v,a,b,rx:abs(u)*a+abs(v)*b,rz:abs(v)*a+abs(u)*b})
  }
  // Exterior plaster stands 239 mm inside the survey edge, with trim
  // another 30 mm into the room. Include both jambs but leave doors open.
  if(wallParts){
    // A walk-in floor uses the actual strips, including the gaps all the
    // way through an entrance and any broken exterior wall.
    for(const {base,top,edge:e,from,to} of wallParts){
      if(base>=lo+1.705||top<=lo+.036)continue
      const t=(from+to)*.5
      box(e.x+e.u*t-e.nx*.095,e.z+e.v*t-e.nz*.095,e,to-from+.004,.354)
    }
  }else for(const e of r.edges){
    box(e.x+e.u*e.len/2-e.nx*.135,e.z+e.v*e.len/2-e.nz*.135,e,e.len+.004,.27)
  }
  for(const e of r.partitions)box(e.x+e.u*e.len/2,e.z+e.v*e.len/2,e,e.len+.012,.20)
  for(const e of r.doors)for(const t of [0,e.len])box(e.x+e.u*t,e.z+e.v*t,e,.17,.23)
  for(const s of r.islands)box(s.x,s.z,s,.985,.65)
  const {sites,bay}=r.glazing28||glazing27(r,i,lo,hi)
  if(bay)box(bay.x+.365*bay.nx,bay.z+.365*bay.nz,bay,1.77,.26)
  for(const s of r.sites){
    const kind=contents27(r,s.index,i),scale=min(s.scale,(height-.056)/2.56)
    furnishing(s,kind,r.seed+17*i+103*s.index,scale,sites.has(s),box)
  }
  return blocks
}

// A circle against oriented rectangles. The contact normal is requested
// only when sliding. Diagonal walls and round corners need no grid axes.
export function touches27(blocks,x,z,r,normal){
  for(let i=0;i<blocks.length;i++){
    const p=blocks[i],dx=x-p.x,dz=z-p.z
    if(abs(dx)>=p.rx+r||abs(dz)>=p.rz+r)continue
    const a=dx*p.u+dz*p.v,b=dz*p.u-dx*p.v
    const u=a-clamp(a,-p.a,p.a),v=b-clamp(b,-p.b,p.b)
    if(u*u+v*v>=r*r)continue
    if(normal){
      const d=hypot(u,v)||1
      normal.x=(u*p.u-v*p.v)/d;normal.z=(u*p.v+v*p.u)/d
    }
    return true
  }
  return false
}

function entrance(edges,from){
  let best=Infinity,q
  for(const e of edges){
    const t=from?clamp((from.x-e.x)*e.u+(from.z-e.z)*e.v,0,e.len):e.len/2
    const x=e.x+e.u*t,z=e.z+e.v*t
    const d=from?(from.x-x)**2+(from.z-z)**2:-e.len
    if(d<best){q={x,z,e,t};best=d}
  }
  return q
}

// Start near the chosen facade with an open step and a view into the
// room. A previous position is preferred when switching between storeys.
function start(r,from,free,radius){
  const {x,z,e,t}=entrance(r.edges,from),choices=[]
  const a=from?.x??x,b=from?.z??z
  function candidate(u,v){
    if(!free(u,v))return
    const distance=hypot(u-a,v-b)
    const bonus=free(u,v,radius+.33)?.69:free(u,v,radius+.14)?.37:0
    const score=bonus-distance*.62
    if(choices.length===5&&choices[4].score>=score)return
    if(choices.some(q=>(q.x-u)**2+(q.z-v)**2<.19**2))return
    choices.push({x:u,z:v,score})
    choices.sort((p,q)=>q.score-p.score)
    if(choices.length>5)choices.pop()
  }
  if(from)candidate(a,b)
  const depths=radius<.20?[radius+.316,.81,1.43,2.14]:[.81,1.43,2.14]
  for(const step of [0,-.71,.71,-1.5,1.5,-2.4,2.4])for(const d of depths){
    const s=clamp(t+step,0,e.len)
    candidate(e.x+s*e.u-e.nx*d,e.z+s*e.v-e.nz*d)
  }
  for(const [u,v] of r.lamps)candidate(u,v)
  for(const p of r.doors){
    for(const s of [-.54,.54])candidate(p.x+p.u*p.len*.5-p.v*s,p.z+p.v*p.len*.5+p.u*s)
  }
  if(!choices.length){
    // Slender outbuildings sometimes have only a small pocket of space
    // between two workbenches. Sample in their own axes, not world north.
    const major=r.edges.reduce((a,b)=>a.len>b.len?a:b)
    let l=Infinity,h=-Infinity,n=Infinity,m=-Infinity
    for(const p of r.edges){
      const u=(p.x-major.x)*major.u+(p.z-major.z)*major.v
      const v=(p.z-major.z)*major.u-(p.x-major.x)*major.v
      l=min(l,u);h=max(h,u);n=min(n,v);m=max(m,v)
    }
    for(let i=1;i<36;i++)for(let j=1;j<24;j++){
      const u=l+(h-l)*i/36,v=n+(m-n)*j/24
      candidate(major.x+major.u*u-major.v*v,major.z+major.v*u+major.u*v)
    }
  }
  let best=-Infinity,pos
  const aim=Number.isFinite(from?.angle)?from.angle:atan2(e.nx,e.nz)
  for(const q of choices){
    const arc=[]
    for(let i=0;i<16;i++){
      const angle=aim+i*PI/8,u=-sin(angle),v=-cos(angle)
      let reach=0
      for(const d of [.21,.47,.65,.8,1.19,1.69,2.28,3.12,4.26]){
        if(!free(q.x+u*d,q.z+v*d))break
        reach=d
      }
      arc.push(reach)
    }
    for(let i=0;i<16;i++){
      const reach=arc[i],angle=aim+(i>8?i-16:i)*PI/8
      const score=q.score+1.4*min(1,reach)+.32*reach+.15*(arc[(i+2)%16]+arc[(i+14)%16])+.47*cos(angle-aim)
      if(score>best){
        pos={x:q.x,z:q.z,angle,pitch:reach<1.69?-.205:-.13}
        best=score
      }
    }
  }
  return pos
}

export function visitSpace27(a,floor=0,wing=0,from){
  if(!a||a.kind)return null
  const profile=profile27(a)
  if(profile.open||profile.prefab)return null
  const {floors,tops}=profile
  floor=clamp(floor|0,0,floors-1)
  const layers=a.layers?.filter(v=>v.index===floor)||[a]
  // Two surveyed footprints join at corners only 41 and 59 cm apart.
  // Keep the whole rendered plan, but offer a separate stop in each
  // lobe. A passable connecting corridor would cut through the facade.
  const f=a.f
  const detached=a.key===-6652?f.slice(4,14):a.key===-6777?[...f.slice(20),f[0],f[1]]:null
  const wings=detached?2:layers.length
  wing=clamp(wing|0,0,wings-1)
  const volume=layers[detached?0:wing],source=floor?volume:a
  const rooms=floorPlan27(source,sides27(source),[])
  const lo=floor?tops[floor]+.021:.105
  const hi=tops[floor+1]-(floor===floors-1?.115:.152)
  const eye=ground(a.x,a.z)+lo+min(1.595,hi-lo-.68)
  const blocks=obstacles27(rooms,floor,lo,hi)
  // Door approaches reserve 49 cm to the survey line. Allow for the
  // rendered inner leaf and skirting before choosing the camera radius.
  let radius=.215,pos,step=0
  if(profile.kind==='shed'){
    const e=rooms.edges.reduce((a,b)=>a.len>b.len?a:b)
    const width=rooms.edges.map(p=>(p.x-e.x)*e.v-(p.z-e.z)*e.u)
    if(max(...width)-min(...width)<1.85)radius=.145
  }
  const free=(x,z,pad=radius)=>inside27(volume.f,x,z)&&
    (!detached||inside27(detached,x,z)===!!wing)&&!touches27(blocks,x,z,pad)
  for(radius of [radius,.13,.085,.05]){
    pos=start(rooms,from,free,radius)
    if(pos)break
  }
  if(!pos)return null
  pos.y=eye
  const normal={x:0,z:0}
  function move(dx,dz){
    for(let pass=0;pass<3;pass++){
      if(free(pos.x+dx,pos.z+dz)){pos.x+=dx;pos.z+=dz;return}
      let lo=0,hi=1
      for(let i=0;i<8;i++){
        const t=(lo+hi)/2
        if(free(pos.x+t*dx,pos.z+t*dz))lo=t
        else hi=t
      }
      if(!touches27(blocks,pos.x+hi*dx,pos.z+hi*dz,radius,normal))return
      pos.x+=dx*lo;pos.z+=dz*lo
      const into=dx*normal.x+dz*normal.z
      dx=(dx-normal.x*into)*(1-lo);dz=(dz-normal.z*into)*(1-lo)
      if(dx*dx+dz*dz<1e-12)return
    }
  }
  function tick(dt,k={}){
    if(!(dt>0))return 0
    dt=min(1,dt)
    pos.angle+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*dt*2.04
    pos.pitch=clamp(pos.pitch+((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*dt*1.54,-1.24,1.26)
    // main.followTouch21 already eases the view and respects a concurrent drag.
    const stick=k.walk21,heading=stick?.heading??pos.angle
    const f=stick?1:+!!k.KeyW-+!!k.KeyS,r=stick?0:+!!k.KeyD-+!!k.KeyA
    if(!f&&!r)return 0
    const pace=stick?2.35*clamp(stick.strength,0,1):k.ShiftLeft?2.35:1.68
    const n=max(1,Math.ceil(pace*dt/min(.085,radius*.6)))
    const stride=pace*dt/(n*max(1,hypot(f,r)))
    const dx=(r*cos(heading)-f*sin(heading))*stride,dz=-(r*sin(heading)+f*cos(heading))*stride
    let walked=0
    for(let i=0;i<n;i++){
      const {x,z}=pos
      move(dx,dz)
      walked+=hypot(pos.x-x,pos.z-z)
    }
    step+=walked;pos.y=eye+.014*sin(step*7.4)
    return walked
  }
  return {volume,rooms,floor,wing,floors,wings,pos,free,tick}
}
