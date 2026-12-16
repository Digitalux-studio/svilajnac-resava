// Fixed-step traffic for free driving and walking. Only moving actors in a
// short radius need physics bodies. Their lifecycle follows the game clock.
import {data,nearby,nodes,size} from './layout.js'
import {onFootway17} from './footways17.js'
import {MathUtils} from 'three'
const {min,max,cos,sin,hypot,floor,abs,atan2,exp,sqrt,PI}=Math
const {clamp,smoothstep:smooth,lerp}=MathUtils
const sq=x=>x*x
const length2=(p,q)=>sq(p.x-q.x)+sq(p.z-q.z)
const mix32=seed=>{
  let n=seed|0
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
const rand=n=>mix32(n)/4294967296
const carCount=[4,8,12],distanceDrive=[100,138,174]
export {mix32,rand,length2,validSurface,obstacles}
// The same non-overlapping tile polygons drive the road, paving and sidewalk
// rendering. Coordinates in each ring are stored as local centimetres.
function inside(ring,x,z){
  let yes=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const a=ring[i+1],b=ring[j+1]
    if((a>z)!==(b>z) && x<(ring[j]-ring[i])*(z-a)/(b-a)+ring[i])yes=!yes
  }
  return yes
}
function insideLayer(polygons,x,z){
  if(!polygons)return false
  outer:for(const p of polygons){
    if(!inside(p[0],x,z))continue
    for(let i=1;i<p.length;i++)if(inside(p[i],x,z))continue outer
    return true
  }
  return false
}
function validSurface(x,z,road,gravel=false){
  const i=floor(x/size),j=floor(z/size),tile=data.tiles[i+','+j]
  if(!tile)return false
  const X=(x-i*size)*100,Z=(z-j*size)*100
  if(road)return insideLayer(tile[1],X,Z)||gravel&&insideLayer(tile[4],X,Z)
  return insideLayer(tile[2],X,Z)||insideLayer(tile[17],X,Z)||insideLayer(tile[3],X,Z)
}

// Restrict the obstacle lookup to nearby physics tiles. The secondary
// index is lazy, bounded, and independent of the rendering frustum.
function obstacles(){
  const cells=new Map(),span=12
  let grid
  function init(map){if(grid!==map){grid=map;cells.clear()}}
  function clear(x,z,margin=.312,damage=null){
    if(!grid)return true
    const u=floor(x/span),v=floor(z/span),id=u*8192+v
    let list=cells.get(id)
    if(!list){
      list=[]
      const a=(u+.5)*span,b=(v+.5)*span
      const tx=floor(a/size),tz=floor(b/size)
      for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++){
        const items=grid.get(i+','+j)
        if(!items)continue
        for(const h of items){
          const r=span/2+1.4+.5*(h.w+h.d)
          if(abs(a-h.x)<=r&&abs(b-h.z)<=r)list.push({h,c:cos(h.a),s:sin(h.a)})
        }
      }
      if(cells.size>900)cells.delete(cells.keys().next().value)
      cells.set(id,list)
    }
    for(const {h,c,s} of list){
      if(damage&&h.owner!==undefined){
        // Match the physics grid on sector reload. Cleared lots open up,
        // but both ends of a patrol car still need to clear a wreck.
        const id=damage.lookup.get(h.owner)
        if(damage.hp[id]===0&&damage.items[id].kind!==2)continue
      }
      const dx=x-h.x,dz=z-h.z
      if(abs(dx*c-dz*s)<h.w*.5+margin&&abs(dx*s+dz*c)<h.d*.5+margin)return false
    }
    return true
  }
  return {init,clear}
}


// Right-hand lane offset, valid directions, continuous turns and forward
// route choice. Exclude pedestrian ways, dirt tracks and private driveways.
function lane(r,back){
  if(r[6]!==2&&r[6]!==3||r[4]<5.2||back&&r[8])return null
  const start=nodes[r[back?10:9]],end=nodes[r[back?9:10]]
  const len=r[11],dx=(end.x-start.x)/len,dz=(end.z-start.z)/len
  // Keep the passing lane free on wide one-way roads and roundabouts.
  const offset=min(2.45,r[4]*.31,r[4]*.5-1.12)
  return {r,start,end,len,dx,dz,x:-dz*offset,z:dx*offset}
}
// Some approaches meet the tangent of a one-way ring at an obtuse angle.
// Reject U-turns, but keep a legal merge when there is no gentler route.
const oneWayRings=new Set(data.roads.filter(([,w,k,f,,,one])=>
  one&&k===3&&f.length>=10&&f[0]===f.at(-2)&&f[1]===f.at(-1)).map(r=>r[5]))
function nextLane(L,seed){
  let winner=null,best=-6
  let merge=null
  const node=L.end
  for(const [next,r] of node.edges){
    if(nodes[next]===L.start||r===L.r)continue
    const newLane=lane(r,nodes[r[10]]===node)
    if(!newLane)continue
    const dot=L.dx*newLane.dx+L.dz*newLane.dz
    if(dot<-.379){
      if(dot>-.85&&r[8]&&oneWayRings.has(r[12]))merge=newLane
      continue
    }
    const sameStreet=L.r[12]===r[12]||L.r[5]&&L.r[5]===r[5]
    const rank=dot*.96+(sameStreet ? .45 : 0)+rand(next+seed)*.71+.162*r[6]
    if(rank>best){best=rank;winner=newLane}
  }
  return winner||merge
}
function lanePosition(o){
  const {lane:L,prev,next,distance}=o
  // Blend both road tangents across the junction. Offset corrections
  // ease to zero derivative at each end, including changing lane widths.
  const first=distance<L.len*.5,A=first?prev:L,B=first?L:next
  const radius=A&&B?min(5.87,A.len*.5,B.len*.5):0
  const s=first?distance:distance-L.len
  let dx=L.dx,dz=L.dz
  if(abs(s)<radius){
    const t=.5*(s/radius+1),f=smooth(t,0,1),df=3*t*(1-t)/radius
    o.x=A.end.x-radius*(1-t)**2*A.dx+radius*t*t*B.dx+lerp(A.x,B.x,f)
    o.z=A.end.z-radius*(1-t)**2*A.dz+radius*t*t*B.dz+lerp(A.z,B.z,f)
    dx=lerp(A.dx,B.dx,t)+(B.x-A.x)*df
    dz=lerp(A.dz,B.dz,t)+(B.z-A.z)*df
  }else{
    o.x=L.start.x+L.dx*distance+L.x
    o.z=L.start.z+L.dz*distance+L.z
  }
  const fwd=1/(hypot(dx,dz)||1)
  o.dx=dx*fwd;o.dz=dz*fwd
  o.yaw=atan2(-dx,-dz)
}
// Signed gap of two oriented bodies on their four separating axes.
// Vehicles in adjacent lanes stay visible while passing each other.
function gapBetween(a,b){
  const x=b.x-a.x,z=b.z-a.z
  if(x*x+z*z>34)return 2
  const bx=b.dx??-sin(b.angle),bz=b.dz??-cos(b.angle)
  const dot=abs(a.dx*bx+a.dz*bz),cross=abs(a.dx*bz-a.dz*bx)
  const w=.937*(1+dot)+2.095*cross,l=2.095*(1+dot)+.937*cross
  return max(abs(x*a.dz-z*a.dx)-w,abs(x*bz-z*bx)-w,
    abs(x*a.dx+z*a.dz)-l,abs(x*bx+z*bz)-l)
}
function ahead(o,p,width){
  const x=p.x-o.x,z=p.z-o.z,front=x*o.dx+z*o.dz
  return front>0&&front<21&&abs(o.dx*z-o.dz*x)<width?front:99
}
function carClear(o,space){
  return !onFootway17(o.x,o.z,o.yaw,.94,2.11)&&space.clear(o.x,o.z,.939)&&space.clear(o.x+o.dx*1.16,o.z+o.dz*1.16,.951)
    &&space.clear(o.x-o.dx*1.16,o.z-o.dz*1.16,.951)
}
// Preview a move before committing the route cursor. If a lane ends at
// a parked car or a tight junction the driver waits at the last clear pose.
const future={}
function previewLane(o,d){
  future.distance=o.distance+d
  future.lane=o.lane;future.prev=o.prev;future.next=o.next;future.seed=o.seed
  while(future.distance>=future.lane.len){
    if(!future.next)return false
    future.distance-=future.lane.len
    future.prev=future.lane;future.lane=future.next;future.next=nextLane(future.lane,++future.seed)
  }
  lanePosition(future)
  return true
}
function shiftLane(f,n){
  f.x-=f.dz*n;f.z+=f.dx*n
}
function pedestrianContact(f,p){
  if(length2(f,p)>=9)return false
  const x=p.x-f.x,z=p.z-f.z
  return abs(x*f.dx+z*f.dz)<2.46&&abs(x*f.dz-z*f.dx)<1.29
}
function canMove(f,fleet,traffic,o,space,p,driving){
  if(!carClear(f,space)||!driving&&pedestrianContact(f,p))return false
  for(const b of fleet)if(gapBetween(f,b)<.02||b.officer&&pedestrianContact(f,b.officer))return false
  for(const b of traffic)if(b!==o&&gapBetween(f,b)<.02)return false
  return true
}
// Estimate lateral separation at the meeting point in the driver's frame.
// Ease towards the right shoulder on a tight pass, not across the centre
// line. The physical clearance check below takes precedence over steering.
function passingRoom(o,c){
  if(!c||length2(o,c)>1764)return 0
  const x=c.x-o.x,z=c.z-o.z,front=x*o.dx+z*o.dz
  const dx=-sin(c.angle),dz=-cos(c.angle)
  const dot=o.dx*dx+o.dz*dz,cross=o.dx*dz-o.dz*dx
  const closing=o.speed-c.speed*dot+(c.side||0)*cross
  const t=clamp(front/(abs(closing)<.1?.1:closing),0,1.08)
  if(abs(front-t*closing)>6.4)return 0
  const side=o.dx*z-o.dz*x+o.shift
  const approach=side+(c.speed*cross+(c.side||0)*dot)*t
  if(side>3.3||max(side,approach)<-3.54)return 0
  const shoulder=max(0,.5*o.lane.r[4]-hypot(o.lane.x,o.lane.z)-.97)
  const margin=2.21+1.1*abs(cross)
  return clamp(margin+max(side,approach),0,shoulder)
}
// An approaching car can be well outside the lane but enter it within a
// second. Yield before the meeting point and let crossing traffic clear.
function crossing(o,c){
  if(!c||length2(o,c)>sq(32)||abs(c.speed)<.8)return false
  const x=c.x-o.x,z=c.z-o.z
  if(x*o.dx+z*o.dz<0)return false
  const dx=-sin(c.angle),dz=-cos(c.angle),vx=dx*c.speed-dz*c.side,vz=dz*c.speed+dx*c.side
  const lateral=vz*o.dx-vx*o.dz
  if(abs(lateral)<.43*abs(c.speed)||lateral*(z*o.dx-x*o.dz)>0)return false
  const speed=max(o.speed,.8*o.cruise),u=vx-speed*o.dx,v=vz-speed*o.dz
  const t=clamp(-(u*x+v*z)/(u*u+v*v),0,2.1)
  return sq(x+u*t)+sq(z+v*t)<sq(5.85)
}
function driverStep(o,p,fleet,traffic,dt,space,check,driving){
  if(o.retiring)return
  const L=o.lane,N=o.next
  let target=o.cruise*(L.r[6]===3?1:.814)
  let gap=driving?99:ahead(o,p,1.62)
  for(const car of fleet){
    gap=min(gap,ahead(o,car,2.04))
    if(car.officer)gap=min(gap,ahead(o,car.officer,1.62))
  }
  for(const other of traffic){
    if(other===o)continue
    const d=ahead(o,other,1.985)
    if(d>=gap)continue
    const dot=other.dx*o.dx+other.dz*o.dz
    if(dot>.4||o.id>other.id||other.speed<.3)gap=d
  }
  if(gap<21)target=min(target,max(0,(gap-5.4)*.945))
  const remaining=L.len-o.distance
  if(!N&&remaining<18)target=min(target,max(0,remaining-5.8))
  else if(N&&remaining<14){
    const turn=1-L.dx*N.dx-L.dz*N.dz
    target=min(target,5.1+remaining*.44+max(0,.88-turn)*8)
  }
  if(check){
    const reach=1.24+.074*sq(o.speed)
    o.blocked=!previewLane(o,reach)||!carClear(future,space)||!validSurface(future.x,future.z,true)
  }
  if(o.blocked||crossing(o,driving))target=0
  o.speed+=clamp(target-o.speed,-dt*8.4,dt*2.88)
  const step=dt*o.speed,room=!N&&remaining<18?max(0,.5*L.r[4]-hypot(L.x,L.z)-1.04):passingRoom(o,driving)
  let shift=o.shift+clamp(room-o.shift,-min(step*.23,dt*1.05),min(step*.31,dt*2.54))
  let ok=false
  if(previewLane(o,step)){
    shiftLane(future,shift)
    ok=canMove(future,fleet,traffic,o,space,p,driving)
    if(!ok&&shift!==o.shift){
      shiftLane(future,o.shift-shift)
      shift=o.shift
      ok=canMove(future,fleet,traffic,o,space,p,driving)
    }
  }
  if(ok){
    const f=future
    o.shift=shift;o.x=f.x;o.z=f.z;o.dx=f.dx;o.dz=f.dz;o.yaw=f.yaw
    o.distance=f.distance;o.seed=f.seed;o.prev=f.prev;o.lane=f.lane;o.next=f.next
    o.wheel=(o.wheel-step/(o.style===2?.345:.311))%(PI*2)
  }else o.speed=0
  o.stalled=o.speed<.55?o.stalled+dt:0
  if(o.stalled>5.87&&length2(o,p)>sq(63))o.retiring=true
}



function spawnCars(state,g,radius,count,initial){
  const p=g.p,cars=state.cars
  if(cars.length>=count)return
  const all=new Set(nearby(p.x,p.z,radius+9))
  const starts=[]
  for(const r of all){
    if((r[6]!==2&&r[6]!==3)||r[4]<5.2||r[11]<5.2)continue
    const x=(r[0]+r[2])*.5,z=(r[1]+r[3])*.5
    if(hypot(x-p.x,z-p.z)>radius+r[11]*.5)continue
    const seed=mix32(r[9]+state.round*12007)
    const n=min(5,Math.ceil(r[11]/48))
    for(let j=0;j<n;j++){
      const f=(j+.17+rand(seed+j)*.66)/n
      const X=lerp(r[0],r[2],f),Z=lerp(r[1],r[3],f)
      const d=hypot(X-p.x,Z-p.z)
      if(d>radius+3||d<radius*(initial ? .14 : .675))continue
      const inReverse=(p.x-X)*(r[2]-r[0])+(p.z-Z)*(r[3]-r[1])<0
      const back=!r[8]&&rand(seed+j+857)<.77?inReverse:!r[8]&&rand(seed+j+87)<.5
      const inbound=back===inReverse
      const rank=d*(.441+.523*rand(seed+41+j))+(inbound?0:27)+(r[6]===3?0:11)
      starts.push({r,f,back,rank})
    }
  }
  starts.sort((a,b)=>a.rank-b.rank)
  for(const item of starts){
    if(cars.length>=count)break
    const {r,back,f}=item,L=lane(r,back)
    if(!L)continue
    const id=state.created,seed=mix32(11+id*613),speed=7.966+3.272*rand(seed+7)
    const o={lane:L,distance:(back?1-f:f)*L.len,seed,id,prev:null,next:nextLane(L,seed),speed,cruise:speed,
      alpha:initial?1:0,stalled:0,retiring:false,shift:0,wheel:0,damage:0,dents:null,style:mix32(id+2)%4,color:mix32(id+867)%12}
    lanePosition(o)
    if(!o.next||onFootway17(o.x,o.z,o.yaw,.94,2.11)||!validSurface(o.x,o.z,true)||!state.space.clear(o.x,o.z,1.08)||
      !state.space.clear(o.x+o.dx*1.2,o.z+o.dz*1.2,.98)||!state.space.clear(o.x-o.dx*1.2,o.z-o.dz*1.2,.98))continue
    if(cars.some(c=>length2(o,c)<sq(13.5))||
       streetFleet(g).some(c=>length2(o,c)<sq(6.6)||c.officer&&length2(o,c.officer)<sq(6.6)))continue
    cars.push(o);state.created++
  }
}

// During a story pursuit both approaching and newly streamed drivers
// account for the police cars. Keep the player's own garage unchanged.
const streetFleet=g=>g.story?.active&&g.story.pursuit?.fleet||g.cars||[]

function contacts(g,cars,bodies){
  for(const [o,b] of bodies)if(!cars.includes(o)||length2(o,g.p)>400){
    g.solids.remove(b);bodies.delete(o)
  }
  for(const o of cars){
    const body=bodies.get(o)
    if(!body&&length2(o,g.p)>256)continue
    if(!body)bodies.set(o,g.solids.add(o.x,o.z,1.87,4.21,1.43,o.yaw))
    else if(o.speed>0){
      body.setTranslation({x:o.x,y:.715,z:o.z})
      body.setRotation({x:0,y:sin(o.yaw*.5),z:0,w:cos(o.yaw*.5)})
    }
  }
}
export function createTraffic(solid=false){
  const space=obstacles(),state={cars:[],space,round:0,created:0},bodies=new Map()
  let lastX=0,lastZ=0,lastQuality=-1,nextRefresh=0,nextCheck=0,previousTime=-1
  function reset(g){
    previousTime=-1;state.cars.length=0;state.created=0;state.round=1;nextRefresh=0;nextCheck=0
    for(const b of bodies.values())g.solids.remove(b)
    bodies.clear()
  }
  function update(time,dt,g,q){
    const p=g.p,d=distanceDrive[q],moved=hypot(p.x-lastX,p.z-lastZ)
    const initial=previousTime<0||moved>105||time<previousTime
    if(initial)reset(g)
    previousTime=time
    space.init(g.solids?.grid)
    if(initial||moved>21||q!==lastQuality||time>=nextRefresh){
      state.round++
      lastX=p.x;lastZ=p.z;lastQuality=q;nextRefresh=time+.96
      if(state.cars.length>carCount[q]){
        state.cars.sort((a,b)=>length2(a,p)-length2(b,p))
        state.cars.length=carCount[q]
      }
      spawnCars(state,g,d,carCount[q],initial)
    }
    const cars=state.cars,fleet=streetFleet(g),check=time>=nextCheck
    if(check)nextCheck=time+.195
    const menu=g.mode==='home'
    for(const o of cars)driverStep(o,p,fleet,cars,dt,space,check,g.driving)
    for(let i=cars.length-1;i>=0;i--){
      const o=cars[i]
      const dist=sqrt(length2(o,p))
      // Only the streaming boundary and title staging use a fade. Preserve
      // the same opaque vehicle (and its shadow) through a close approach.
      const target=o.retiring?0:(1-smooth(dist,d*.882,d))*(menu?smooth(dist,11.7,16.4):1)
      o.alpha=initial?target:lerp(o.alpha,target,1-exp(-dt*(o.retiring?11.3:6.23)))
      if(dist>d+7||o.retiring&&o.alpha<.018)cars.splice(i,1)
    }
    if(solid)contacts(g,cars,bodies)
    return cars
  }
  function vehicleFor(collider){
    for(const [o,b] of bodies)if(b.handle===collider.handle)return o
  }
  return {update,reset,vehicleFor}
}
