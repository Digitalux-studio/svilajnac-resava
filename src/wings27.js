// Station and school frames are the local axes of the authored meshes.
// A floor can have several disjoint rings. Preserve the survey vertices
// wherever the upper wall continues directly above the ground-floor wall.
const {cos,sin,hypot}=Math
function frame(x,z,angle,sx=1,sz=1){
  const c=cos(angle),s=sin(angle)
  return (u,v)=>[x+c*u*sx+s*v*sz,z-s*u*sx+c*v*sz]
}
function rectangle(p,u,v,w,d){
  const l=u-w/2,r=u+w/2,b=v-d/2,t=v+d/2
  return [...p(l,b),...p(r,b),...p(r,t),...p(l,t)]
}
function length(f,k){
  return hypot(f[k+2]-f[k],f[k+3]-f[k+1])
}

function zmaj(a,i){
  const {x,z,f}=a,p=frame(x,z,-.736)
  // schools13.js. The returns behind the foyer are the inner faces of
  // the classroom bars, inset by half of the 0.452 / 0.46 m wall allowance.
  const north=f.slice(32,40),east=f.slice(20,26)
  const end=[...p(-8.9,1.634),...p(4.16,1.634)]
  if(i===2){
    // The long eastern elevation steps down 37.66 m from corner 12.
    const t=37.66/length(f,24)
    const cut=[f[24]+(f[26]-f[24])*t,f[25]+(f[27]-f[25])*t]
    return [[...north,...end],[...east,...cut,...p(19.915,.481)]]
  }
  // The double-height gym and the low connectors have no extra rooms.
  return [
    [...north,...f.slice(40,44),...p(-41.639,2.64),...p(-9.481,2.64),...end],
    [...east,...f.slice(26,32),...p(19.915,-15.916),...p(19.915,.481)],
    [...f.slice(8,18),...p(-12.32,6.631)]
  ]
}

function mansards(a){
  const {x,z,f}=a,p=frame(x,z,a.a,length(f,0)/32,length(f,2)/12)
  // createDome scales the whole model to its frontage. Sample the hip
  // at the ceiling, inside the sloping tiles on both sides. The enclosed
  // drum ends behind the projecting, open semicircular balcony.
  const t=(3.047-.219)/(3.314-.219)
  const w=2*(6.376+(5.384-6.376)*t),d=2*(6.541+(5.338-6.541)*t)
  return [rectangle(p,-10.076,0,w,d),rectangle(p,10.076,0,w,d),
    rectangle(p,0,(3.0895-6)/2,6.526,3.0895+6)]
}

export function wings27(a,i){
  if(!i)return
  const {key,x,z,f}=a
  if(key===397317276&&(i===1||i===2))return zmaj(a,i)
  if((key===397298367&&(i===1||i===2))||(key===397299564&&i===1)){
    // The agricultural school's glass wing and the gymnasium's porch
    // both join the upper wall directly from vertex 2 to vertex 5.
    return [[...f.slice(0,6),...f.slice(10)]]
  }
  if(key===397308359&&(i===1||i===2)){
    // Topoljar's hip and rear facade use 7–10, above the dining hall.
    return [f.slice(14,22)]
  }
  if(key===1067912452&&i===1){
    // buildInn projects the junction of the dining wing onto edge 5.
    const u=f[0]-f[10],v=f[1]-f[11]
    const t=((f[6]-f[10])*u+(f[7]-f[11])*v)/(u*u+v*v)
    return [[...f.slice(0,6),f[10]+t*u,f[11]+t*v]]
  }
  if(key===397369133&&i===1){
    // createRail is placed at (-400,645) relative to the parcel centre
    // (-404.23,641.44). The hall and upper porch have independent roofs.
    const p=frame(x+4.23,z+3.56,2.377)
    return [rectangle(p,-4.11,-3.83,14.7,-12.11),rectangle(p,12.94,3.9,9.35,-5.3)]
  }
  if(key===-4425&&i===1){
    // fuel4.js. The DMB motel covers the right 62% of the shop.
    const w=length(f,0),d=length(f,2),upper=w*.62
    return [rectangle(frame(x,z,a.a),(w-upper)*.5-.148,-.81,upper,d-1.85)]
  }
  if(key==='dome'&&i===3)return mansards(a)
}
