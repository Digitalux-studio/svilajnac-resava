// Master plan shared by the renderer, collision volumes, ground lighting and routing.
// Distances are in metres from Mara Resavkinja. Furniture positions are photo estimates.
const {cos,sin,hypot,atan2,PI,min,max}=Math
export const lamps=[],fittings=[],seats=[],bands=[],terraces=[],posts=[],steps=[],shade=[]
function row(x,z,u,v,offset){
  const l=hypot(x-u,z-v),c=(u-x)/l,s=(z-v)/l
  return (m,n=0)=>[x+c*m+s*(n+offset),z-s*m+c*(n+offset)]
}
function band(a,b,w=.26){bands.push([...a,...b,w])}
function lamp(x,z,a){
  lamps.push([x,z,a])
  fittings.push([x,z,.19,.19,4.16])
}
function planter(x,z,oct,a,h=3.7){
  const w=oct?2.81:4.72,d=oct?2.81:3.78
  fittings.push([x,z,w,d,1.16,a])
  seats.push([x,z,oct,a,h])
  shade.push([x,z,w,d,a])
}
function terrace(x,z,a,colour){
  terraces.push([x,z,a,colour])
  fittings.push([x,z,2.12,1.9,1.01,a])
  shade.push([x,z,2.23,1.98,a])
}
function barrier(x,z,u,v){
  const n=Math.ceil(hypot(x-u,z-v)/1.48)
  for(let i=0;i<n;i++){
    const X=x+(u-x)*(i+.5)/n,Z=z+(v-z)*(i+.5)/n
    posts.push([X,Z]);fittings.push([X,Z,.146,.146,.781])
  }
}
function landing(x,z,u,v,depth,ramp=0){
  const w=hypot(x-u,z-v),a=atan2(z-v,u-x)
  steps.push({x,z,w,a,depth,ramp,c:cos(a),s:sin(a)})
}
export function rise(x,z){
  if(x< -85||x> -40||z<74||z>128)return 0
  let y=0
  for(const r of steps){
    const u=(x-r.x)*r.c-(z-r.z)*r.s,d=(x-r.x)*r.s+(z-r.z)*r.c
    if(u<0||u>r.w||d<0||d>r.depth+.92)continue
    let f=min(1,max(0,1-(d-r.depth)/.92))
    if(r.ramp)f*=min(1,max(0,(r.ramp===1?u:r.w-u)/4.21))
    y=max(f*.33,y)
  }
  return y
}
// Aligned to the three actual wall lines at the fountain.
landing(-82.42,92.5,-44.06,88.02,1.91,1)
landing(-44.06,88.02,-45.98,75.41,1.17,-1)
landing(-68.76,125.01,-71.49,99.12,1.3,1)

const north=row(-25.31,21,-37.35,86,0),alpha=.183
for(let side of [-1,1]){
 const edge=m=>north(m,side*3.81)
 band(edge(.3),edge(63))
 for(let m of [4,20,36,52])lamp(...edge(m),alpha+(side===1?0:PI))
}
band(north(63,-3.81),north(63,3.81))
band(north(.3,-3.81),north(.3,3.81))
for(let m of [29.7,47])planter(...north(m),false,alpha,m===47?4.3:3.94)
for(let m of [8.1,12.15,16.2])terrace(...north(m),alpha,0xe8d6af)
for(let m of [21,24.34])terrace(...north(m,-6.61),alpha,0x3b3935)
barrier(-34.31,20,-16.35,16.7)
planter(-40.9,81.3,true,.19,4.46)
planter(-42.2,88,true,.19,3.9)
planter(-41.66,105.7,true,.446,4.2)
planter(-44.7,112.3,true,.446,4.45)
for(let p of [[-37.25,93,.41],[-47.14,120.4,.43],[-48.7,128,.43],[-62,97,.13],[-66.17,104,1.65],[-65.15,116,1.65],[-64.02,135,1.65]])lamp(...p)
band([-38,96],[-53.25,128])
band([-36.45,102.5],[-49.56,130])
band([-38,96],[-44.7,92.81])
band([-49.56,130],[-53.25,128])
band([-63.6,101],[-60.4,131],.21)
const south=row(-55.41,138.38,-92.2,217.17,0),beta=.437
for(let side of [-1,1]){
 const edge=m=>south(m,side*3.03)
 band(edge(1.8),edge(87))
 for(let m of [12,28.5,45,61.5,78])lamp(...edge(m),beta+(side===1?0:PI))
}
for(let m of [1.8,87])band(south(m,-3.03),south(m,3.03))
for(let m of [21,49,81])planter(...south(m),true,beta,4.03)
for(let m of [36,39.47,66,69.48,72.96])terrace(...south(m),beta,m<46?0xcabb96:0x313d36)
barrier(-97.5,215.85,-87.02,227.26)

// Additional pavement walks, offset from planters and café furniture.
// The regular life system validates every sample against the wall index.
export const promenades=[
 [-19,21,-23.6,33,-25.4,44,-32,78,-35.3,90,-38.72,103],
 [-28.3,25,-30.8,38,-34,57,-36,66,-40,76,-43.3,82],
 [-42.5,73.8,-40.1,78,-36.5,86,-34.5,95,-39.9,109,-43,117,-48,130,-52.1,139],
 [-47.3,92.5,-63.13,94.4,-65.7,97.9,-66,108,-64,125,-62.49,136,-60,148,-60.34,156],
 [-40,98,-43.2,102,-47,104,-48.3,110,-48,123,-52,130,-54.2,138,-56,144],
 [-50,98,-59,99,-62.5,104,-62.5,114,-57,117,-47,118,-42.7,115],
 [-64,126,-62,119,-57,117,-51.7,118,-49.8,121,-50.1,126,-54.35,133,-56.4,144],
 [-62.8,142.3,-60.8,148,-61.5,154,-65,163.4,-72.6,179,-78.6,192,-89.36,214],
 [-53.1,143,-54.9,150,-60.21,161,-67.34,177.1,-72,187,-87.2,216.45,-90,222.1],
 [-92.4,217.4,-85.5,199.1,-80,190.45,-73.9,176,-70,166.53,-64.41,155.38]
]
export const people=[]
for(let j=0;j<terraces.length;j++){
 const [x,z,a]=terraces[j]
 if(j===2||j===7)continue
 for(const i of (j%3===1?[1,3]:[0,2])){
   const b=a+i*PI/2,look=(3*j+2*i+7)%24
   people.push({x:x+.837*sin(b),z:z+.837*cos(b),yaw:b+PI,look:look%5===0?look+1:look})
 }
}
for(let j=0;j<seats.length;j++){
 const [x,z,oct,a]=seats[j]
 if(j===0||j===4||j===8)continue
 const b=a+(oct?PI*(j%6)/4:PI/2),d=oct?1.257:2.128
 people.push({x:x+d*sin(b),z:z+d*cos(b),yaw:b,look:j%5===0?6:j})
}

export const cycles=[
 [-27.33,71.81,-1.728,0x893434],[-27.92,74.13,-1.69,0x424e44],
 [-66.56,130.55,1.68,0x44698f],[-65.85,133,1.676,0xcec6b6],
 [-77.96,182.1,1.138,0x343838],[-78.44,203.7,-2.03,0xc6ae87]
]
for(const [x,z,a] of cycles){
 fittings.push([x,z,1.74,.43,1.03,a]);shade.push([x,z,1.62,.19,a])
}
