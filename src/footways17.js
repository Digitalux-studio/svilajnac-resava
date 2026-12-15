// Restrictions for motor vehicles only. Build the strips from the same path
// axes as the map after the bridge, campus and park geometry have settled.
// Paths that meet a driveway are trimmed at the road edge. Nothing is added
// to the pedestrian, camera or world collider lists.
import {walks17} from './quaySite17.js'
const {abs,min,max,sin,cos,hypot,floor,sqrt}=Math
const reserved=new Set([
  356037356,356037357,356037360,397298545,1473738958, // bridge and Aleja
  397366060,397367294,397367296,397367297,397367298,1512893022,1512893023,-150001, // park
  1523986231,1523986232,1523986233,1523986234,-160001,-160002,-160003, // school
  1455497349,1455497350,1455497351,397302433,397302434,397303159,397303160 // quay
])
const grid=new Map(),span=40,range=16
function index(q){
 const X=abs(q.dx)*q.len+abs(q.dz)*q.w+range,Z=abs(q.dz)*q.len+abs(q.dx)*q.w+range
 for(let i=floor((q.x-X)/span);i<=floor((q.x+X)/span);i++){
  for(let j=floor((q.z-Z)/span);j<=floor((q.z+Z)/span);j++){
   const k=i*2048+j
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(q)
  }
 }
}
export function prepareFootways17(network,roads){
 grid.clear()
 const motor=roads.filter(([x,z,u,v])=>max(x,u)>-788&&min(x,u)<228&&max(z,v)>-198&&min(z,v)<909)
 for(const r of network)if(r[6]===4&&reserved.has(r[12]))strip(r[0],r[1],r[2],r[3],r[4],r[12])
 // Also cover the worn paths on the outer banks and the final turn around
 // the school ramp. Most paved sections coincide with the mapped routes.
 for(const [points,width,earth] of walks17){
  for(let j=2;j<points.length;j+=2){
    const a=points[j-2],b=points[j-1],c=points[j],d=points[j+1]
    if(!earth&&network.some(r=>r[6]===4&&r[0]===a&&r[1]===b&&r[2]===c&&r[3]===d))continue
    strip(a,b,c,d,width,0)
  }
 }
 function strip(x,z,u,v,width,id){
  const length=hypot(u-x,v-z)
  if(length<.01)return
  const dx=(u-x)/length,dz=(v-z)/length
  // Inward edges meet in the planted median between the two school lanes.
  const inset=id===356037360||id===1473738958?1.9:0
  const w=width/2+inset,X=x-dz*inset,Z=z+dx*inset
  const near=motor.filter(([a,b,c,d,r])=>{
    const pad=r/2+w+1
    return max(a,c)+pad>=min(X,X+dx*length)&&min(a,c)-pad<=max(X,X+dx*length)&&
           max(b,d)+pad>=min(Z,Z+dz*length)&&min(b,d)-pad<=max(Z,Z+dz*length)
  })
  // Keep the full width of every motor road, even at a skew intersection.
  // Check across the width as well as along the strip to avoid reserving
  // a piece of road, or leaving a car-length gap in front of the sidewalk.
  const across=Math.ceil(w*2/.75)
  function clear(t){
   for(const r of near){
    const a=X+dx*t-r[0],b=Z+dz*t-r[1],c=r[2]-r[0],d=r[3]-r[1]
    for(let i=0;i<=across;i++){
     const y=w*(2*i/across-1),A=a-dz*y,B=b+dx*y
     const f=max(0,min(1,(A*c+B*d)/(r[11]*r[11])))
     if((A-c*f)**2+(B-d*f)**2<(r[4]/2+.35)**2)return false
    }
   }
   return true
  }
  const add=(a,b)=>{
    if(b-a<.01)return
    const t=(a+b)/2
    index({x:X+dx*t,z:Z+dz*t,dx,dz,len:(b-a)/2+.08,w,id})
  }
  if(!near.length){add(0,length);return}
  const n=Math.ceil(length/.5)
  let start=clear(0)?0:-1
  for(let i=1;i<=n;i++){
    const t=i*length/n
    if(clear(t)){if(start<0)start=t}
    else if(start>=0){add(start,(i-1)*length/n);start=-1}
  }
  if(start>=0)add(start,length)
 }
}
function local(x,z){
 if(x< -750||x>198||z< -166||z>872)return
 return grid.get(floor(x/span)*2048+floor(z/span))
}
// Continuous 2D box/box sweep. Each separating axis limits the time interval
// in which the moving car can overlap a strip. Also works while reversing,
// in a sideways skid or during the static clearance check before a turn.
function sweep(x,z,angle,mx,mz,last,w,h){
 const strips=local(x,z)
 if(!strips)return Infinity
 let hit=Infinity
 const c=cos(angle),s=sin(angle)
 for(const q of strips){
   const a=x-q.x,b=z-q.z,dx=q.dx,dz=q.dz
   const l=abs(c*dx-s*dz),r=abs(s*dx+c*dz)
   let enter=0,exit=min(last,hit)
   for(let i=0;i<4;i++){
     const ax=i===0?dx:i===1?-dz:i===2?c:s
     const az=i===0?dz:i===1?dx:i===2?-s:c
     const d=a*ax+b*az,v=mx*ax+mz*az
     const e=i===0?q.len+w*l+h*r:i===1?q.w+w*r+h*l:i===2?w+q.len*l+q.w*r:h+q.len*r+q.w*l
     if(abs(v)<1e-9){
       if(abs(d)>e){exit=-1;break}
     }else{
       const t=-d/v,dt=e/abs(v)
       enter=max(enter,t-dt);exit=min(exit,t+dt)
       if(enter>exit)break
     }
   }
   if(enter<=exit)hit=enter
 }
 return hit
}
export function onFootway17(x,z,angle=0,w=0,h=0){
 return sweep(x,z,angle,0,0,0,w,h)===0
}
export const carOnFootway17=(x,z,a)=>onFootway17(x,z,a,.92,1.99)
// Use the displacement after the physics slide. Slow to a stop at the edge
// without generating a false collision, damage, or an obstacle for walkers.
export function limitDrive17(c,m,dt){
 if(!local(c.x,c.z))return false
 const step=hypot(m.x,m.z)
 if(step<1e-8)return false
 const speed=step/dt,look=max(1,min(12/step,speed/(18*dt)))
 const t=sweep(c.x,c.z,c.angle,m.x,m.z,look,.92,1.99)
 if(!Number.isFinite(t))return false
 const room=max(0,t*step-.025)
 const factor=min(1,room/step,sqrt(18*room)/speed)
 if(factor>=1)return false
 m.x*=factor;m.z*=factor
 c.speed*=factor;c.side*=factor;c.yawRate*=factor
 c.brake=true;c.brakePressure=1;c.throttle=0
 return true
}
