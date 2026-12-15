// Geometry shared by the live foliage renderer and the offline impostor bake.
const {sin,cos,PI,hypot,floor,max,min}=Math
const TAU=PI*2, turn=2.399963229728653
export function rand(seed) {
  let x=seed^0x82084021
  return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}
}
const offset=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s]
const dir=(a,y=0)=>[cos(a),y,sin(a)]
const norm=v=>{
  const k=1/(hypot(...v)||1)
  return [v[0]*k,v[1]*k,v[2]*k]
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const interpolate=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

function stream() {return {pos:[],nor:[],lum:[],uv:[],idx:[]}}
function vertex(out,v,n,u,t,lum) {
  out.pos.push(...v)
  out.nor.push(...n)
  out.uv.push(u,t)
  out.lum.push(lum)
}
function finalize(mesh) {
  return {
    pos:new Float32Array(mesh.pos),nor:new Float32Array(mesh.nor),
    uv:new Float32Array(mesh.uv),lum:new Float32Array(mesh.lum),
    idx:new Uint16Array(mesh.idx)
  }
}

// Continuous, tapered polygon rings follow the spine of each branch.
// All lengths are relative to the mature height of the tree.
function limb(out,path,radii,segments) {
  const first=out.lum.length
  let uvY=0
  const around=min(1.55,max(.24,TAU*radii[0]*7))
  let side=[0,0,1]
  for(let k=0;k<path.length;k++){
    const c=path[k],a=path[max(0,k-1)],b=path[min(path.length-1,k+1)]
    const tangent=norm(offset(b,a,-1))
    let right=cross(tangent,side)
    if(hypot(...right)<.061)right=cross(tangent,[1,0,0])
    right=norm(right)
    side=norm(cross(right,tangent))
    const forward=cross(tangent,right)
    if(k)uvY+=hypot(...offset(c,a,-1))*6.8
    for(let j=0;j<=segments;j++){
      const theta=j*TAU/segments
      const normal=offset(offset([0,0,0],right,cos(theta)),forward,sin(theta))
      const rough=1+.068*sin(theta*3+k*.45)+.036*sin(theta*5+k*.37)
      const v=offset(c,normal,radii[k]*rough)
      // Mossy shade at the roots, occluded bark inside the crown.
      const lum=(.45+min(.47,max(0,c[1]*3.6))-.55*max(0,c[1]-.21))*(.94+.06*sin(theta*3+k*.48))
      vertex(out,v,normal,around*j/segments,uvY,lum)
      if(k>0 && j>0){
        const n=first+k*(segments+1)+j
        out.idx.push(n-segments-2,n-segments-1,n,n-segments-2,n,n-1)
      }
    }
  }
}

// Atlas padding in 512th parts. Retain a safe border outside the leaf
// coverage, but avoid shading empty strips (especially on narrow poplars).
const cropL=[16,30,33,96,20,35,10,2,0,29,78,10]
const cropR=[16,15,18,82,18,6,0,0,6,8,58,6]
const cropT=[0,2,6,0,8,10,100,76,2,20,0,20]
// A card has bent normals that point away from the centre of the crown.
// Close sprays get a shallow V-fold for a less planar outline at oblique angles.
function spray(out,index,origin,axis,width,height,roll,shade,curve=0,mirror=false) {
  const up=norm(axis)
  const side=norm(cross(up,Math.abs(up[1])>.96?[0,0,1]:[0,1,0]))
  const normal=cross(side,up)
  const right=offset(offset([0,0,0],side,cos(roll)),normal,sin(roll))
  const forward=cross(right,up)
  const p=out.lum.length
  const u=(index%4)*.25,v=.75-floor(index/4)*.25
  const tip=1-cropT[index]/512
  const top=offset(origin,up,height*tip)
  const primary=norm([up[0]*.63,up[1]*.57+.54,up[2]*.63])
  const columns=curve?2:1
  for(let j=0;j<=columns;j++){
    const margin=(mirror?cropR[index]:cropL[index])/512
    const t=(j===0?margin:j===columns?1-(mirror?cropL[index]:cropR[index])/512:.5),f=t-.5
    const uvx=u+.002+(mirror?1-t:t)*.246
    const point=offset(origin,right,f*width)
    const upper=offset(offset(top,right,f*width),forward,height*curve*(1-2*Math.abs(f))*tip)
    const n=norm(offset(primary,right,f*1.26))
    vertex(out,point,n,uvx,v+.002,shade*.68)
    vertex(out,upper,n,uvx,v+.002+.246*tip,shade*(.68+.32*tip))
    if(j) {
      const i=p+j*2
      out.idx.push(i-2,i,i+1,i-2,i+1,i-1)
    }
  }
}

function trunkFor(wood,rnd,k,close) {
  const fir=k===2,pop=k===1
  const size=(fir?.0147:pop?.014:.019)*(.91+rnd()*.26)
  const lean=fir?.023:pop?.048:.142
  const tx=(rnd()-.5)*lean,tz=(rnd()-.5)*lean
  const drift=(rnd()-.5)*(fir?.011:.048)
  const at=y=>[tx*y+drift*sin(y*7),y,tz*y-drift*.76*sin(y*11)]
  const end=fir?.995:pop?.933:.852
  if(close){
    limb(wood,[-.025,.017,.083,.205,.383,.535,.697,end].map(at),[size*1.74,size*1.27,size,size*.93,size*.79,size*.55,size*.31,.0012],pop||fir?7:8)
    // Buttress roots follow the bends of the trunk. The tips are buried,
    // so the ground intersection follows the grade of the terrain.
    for(let i=0;i<4;i++){
      const a=TAU*i/4+rnd()*.57,d=dir(a)
      const top=at(.049+rnd()*.038),base=offset(at(.012),d,size*.96)
      limb(wood,[top,base,offset(at(-.016),dir(a+.24),size*(2.21+rnd()*1.45))],[size*.45,size*.65,.0036],3)
    }
  } else {
    const p=at(-.021),base=at(.304),middle=at(.596),peak=at(end)
    limb(wood,[p,base,middle,peak],[size*1.31,size*1.02,size*.56,.0018],3)
    // A coarse trunk is linear between rings. Never attach a branch to
    // the invisible high-detail spline floating beside that segment.
    return y=>y<.304?interpolate(p,base,(y+.021)/.325):
      y<.596?interpolate(base,middle,(y-.304)/.292):interpolate(middle,peak,(y-.596)/(end-.596))
  }
  return at
}

function broadleaf(wood,leaves,rnd,pop,close,variant) {
  // Draw the scaffold before any LOD-specific work. A given street tree
  // keeps its leader, lean, branch lengths and viewing gaps across cells.
  const phase=rnd()*TAU,height=pop?.188:.241+rnd()*.118
  const kind=variant%3, n=pop?15:kind===1?10:9
  const seeds=Array.from({length:n+1},()=>floor(rnd()*2147483647))
  const at=trunkFor(wood,rnd,pop?1:0,close)
  // An open side reaches for light. The other forks stay shorter.
  // This crown asymmetry is shared by all distances, including the bake.
  const habit=pop?1:[1.15,.84,1.04,1,.77,1.22][variant%6]
  for(let j=0;j<n;j++){
    const r=rand(seeds[j])
    const t=j/(n-1),angle=phase+j*turn+r()*.53
    const base=height+t*(pop?.55:.36)
    const lightSide=cos(angle-phase-.73)
    const length=pop?.059-t*.021:(.168-.061*t)*habit*(.81+.36*r()+lightSide*.18)
    const rise=pop?.116:.11+.053*r()+.029*t
    const foot=at(base)
    const bend=angle-.49+r()*.65
    const knee=offset(at(base+rise*(.29+.22*r())),dir(bend),length*.52)
    const tip=offset(at(base+rise),dir(angle),length)
    const lum=.63+.28*t+.11*r()
    const direction=pop?1.81+r():.025+1.04*t+.43*r()-.19*lightSide
    if(!pop&&(close||j<3)||close&&pop&&j%2===0){
      const radius=pop?.0043:.0092-t*.0044
      if(close)limb(wood,[foot,knee,tip],[radius,radius*.72,radius*.33],pop||j>2?3:4)
      else limb(wood,[foot,tip],[radius,.0018],3)
    }
    const pick=()=>pop?3:r()<.76?kind:floor(r()*3)
    const twigs=pop?2:3
    for(let branch=0;branch<twigs;branch++){
      const a=angle+(branch-(twigs-1)*.5)*(pop?1.05:.98)+.25*(r()-.5)
      const stem=branch===1?tip:interpolate(knee,tip,.48+.22*r())
      const fork=pop?stem:offset(stem,dir(a,-.34+r()*.88),.038+.034*r())
      if(close&&!pop&&branch===1)limb(wood,[stem,fork],[.0032,.00067],3)
      const tilt=direction+(r()-.57)*.72
      const axis=dir(a,tilt)
      const h=(pop?.176:.211)*(.84+.38*r())*(1-t*.15)
      const w=h*(pop?.93:1.09),roll=TAU*r()
      const light=lum*(.84+r()*.31)*(1+.091*lightSide)
      // Consume both texture choices at every level. The next twig must
      // leave the same fork in the same direction at the next LOD.
      const tex=pick(),other=pick()
      if(close){
        spray(leaves,tex,stem,axis,w,h+(pop?0:.04),roll,light,branch===1||j%3===1?.151:0,true)
        spray(leaves,other,branch===1?fork:stem,dir(a-.29,tilt+.21),w*.96,h*.97,roll+PI*.49,light*.94)
      }else{
        const start=interpolate(foot,stem,pop?(branch?.23:.51):(branch===1?.08:.56))
        const tip=offset(stem,norm(axis),h+(pop?0:branch===1?.042:.036))
        const direction=offset(tip,start,-1)
        spray(leaves,pop?10:8+((branch+j)&1),start,direction,w*(pop?1.43:1.405),
          hypot(...direction)*(pop?.98:.982),roll,light*.94,0,branch===1)
      }
    }
    if(!close){
      if(!pop&&j%4===0)spray(leaves,9,foot,dir(angle-.32,1.4),.296,.278,j*1.71,lum*.77)
      continue
    }
    if(!pop){
      const heading=dir(angle+.31,r()+.38),roll=PI*r()
      spray(leaves,pick(),knee,heading,.247,.212,roll,lum*.83)
      spray(leaves,pick(),knee,dir(angle-.27,r()+.46),.233,.226,roll+PI*.51,lum*.71)
      // The skirt hangs down at uneven heights along the crown edge.
      if(j<6)spray(leaves,pick(),tip,dir(angle+.6,-.77+.52*r()),.146,.163+r()*.051,roll+1.28,lum*.86,.09)
    }
    if(j%(pop?2:3)===0){
      const h=pop?.222:.237
      spray(leaves,pick(),foot,dir(angle,1.39+r()),h,h,r()*PI,lum*.78)
      spray(leaves,pick(),foot,dir(angle+.38,1.12+r()),h,h,r()*PI,.65)
    }
  }
  const countTop=close?7:3,level=pop?.814:.711,top=rand(seeds[n])
  for(let j=0;j<countTop;j++){
    const a=j*turn+phase,t=j/countTop,v=dir(a,1.34+t*3.3)
    const h=(pop?.184:.267)*(1-.221*t)
    const index=close?(pop?3:kind):(pop?10:8+j%2)
    spray(leaves,index,at(level+t*(pop?.068:.095)),v,h,h,j*1.29,.91+top()*.16,close&&j<3?.12:0)
  }
}

function fir(wood,leaves,rnd,close) {
  const phase=rnd()*TAU,span=.198+rnd()*.055
  const variant=rnd(),seed=floor(rnd()*2147483647)
  const at=trunkFor(wood,rnd,2,close)
  // Keep the whorls on the same side and height at each distance.
  // Half-drooping needles at the longest lower boughs, upright short tips.
  const rings=10
  for(let j=0;j<rings;j++){
    const t=j/rings,y=.173+.765*t,r=rand(seed+j*1173)
    const radius=span*(1-.85*t)*(.92+.12*r())
    const count=close?5:3
    for(let k=0;k<count;k++){
      const heading=phase+j*turn+[0,2,-2,1,-1][k]*TAU/5+.38*r()
      const tilt=-.19+t*.76+(.5-r())*.32
      const axis=dir(heading,tilt)
      const origin=at(y+.032*r())
      const h=radius*(.9+r()*.19)*(close?1:1.066),w=h*(close?.94:1.251)
      const lum=.679+.31*t+.11*r(),idx=close?5:11
      const roll=(r()-.5)*.88
      const fork=offset(origin,norm(axis),h*(.26+.17*r()))
      const l=h*(.5+.28*r()),a=heading+(r()-.5)*.61
      spray(leaves,idx,origin,axis,w,h,roll,lum,close&&(k+j)%3===0?.114:0,k%2===0)
      const droop=dir(a,tilt-.47-.21*variant)
      if(close){
        spray(leaves,idx,fork,droop,l*.98,l,roll+1.46,lum*.86,0,true)
        if((j+k)%2===0)spray(leaves,idx,origin,dir(a+.31,tilt+.41),w*.9,h*.91,roll+1.44,lum*.87)
      }else if((j+k)%2!==0&&j<9)spray(leaves,idx,origin,droop,w*.94,h*.96,roll+1.46,lum*.89,0,true)
    }
  }
  // Central, upward needles keep the stem behind the whorls.
  for(let j=0;j<6;j++){
    const t=j/6,w=.322-.214*t
    const origin=at(.126+.73*t)
    for(let k=0;k<2;k++)spray(leaves,11,origin,dir(turn*j+k*PI,4.7),w,min(.31,.193+w*.32),j*turn+PI*k*.5,.55+t*.29)
  }
  for(let i=0;i<3;i++)spray(leaves,close?5:11,at(.835),dir(i*turn,4.6),.116,.179,i*2.16,.97)
}

function understory(leaves,rnd,k,lod,variant) {
  if(k===4){
    // Distinct tufts with interleaved seed heads. Limit blossom sprays to
    // a minority of near plants; each clump still has plain side blades.
    const count=lod===2?3:2
    for(let i=0;i<count;i++){
      const a=i*turn+rnd()*.45,offset=.15+rnd()*.35
      const axis=dir(a,3.12+rnd()*4.23)
      const bloom=i===0&&variant<3&&lod===2
      const origin=[cos(a)*offset,-.13,sin(a)*offset]
      spray(leaves,bloom?6:7,origin,axis,1.42+rnd()*.52,bloom?1.24:.76+rnd()*.41,
        i*PI/count,.80+.23*rnd(),lod===2&&i===0?.128:0,i%2===1)
    }
    return
  }
  const count=lod===2?12:6,phase=rnd()*TAU
  const spread=[.91,1.19,1.01,.78][variant%4]
  for(let i=0;i<count;i++){
    const angle=i*turn+phase,t=i/count
    const up=dir(angle,.41+t*2.28+(rnd()-.55)*.52)
    const h=(lod===2?.54:.631)+.32*t+rnd()*.18
    const f=(1-t)*(lod===2?.25:.094)*spread
    const origin=[cos(angle)*f,-.124+t*.17,sin(angle)*f]
    if(lod===1&&i<2){
      spray(leaves,8+i,[0,-.25,0],[0,1,0],1.25,1.1,phase+i*PI*.5,.57)
      continue
    }
    const texture=lod===2?((variant===2||variant===3)&&i%4===1?4:1):8+i%2
    const yaw=rnd()*PI
    spray(leaves,texture,origin,up,h*(lod===2?1.14:1.41),h,yaw,.61+.38*t,0,i%2===1)
    if(lod===2&&i>0&&i%2===0)spray(leaves,variant===3&&i>7?4:0,origin,up,h,h*.97,yaw+PI*.51,.67+.22*t)
  }
  // Denser short, dark stems where adjacent shrubs meet the soil.
  if(lod===2)for(let i=0;i<2;i++){
    spray(leaves,8+i,[0,-.19,0],[0,1,0],1.09,.83,phase+i*PI*.5,.53)
  }
  if(lod===2&&variant===2){
    // Light meadow fringe under selected free-standing shrubs.
    for(let j=0;j<3;j++){
      const a=phase+j*turn,b=dir(a)
      spray(leaves,j?7:6,[b[0]*.46,-.044,b[2]*.46],dir(a,4.1),.63,.55,j*.94,.96,.07)
    }
  }
}

// The bottom 2048 x 512 strip of the atlas contains sixteen 256 px trees
// rendered from their *own* near variants. Margins include low mip levels.
// Quads store base-relative dimensions, expanded by the far vertex shader.
export const impostorWidths=[1.024,.64,.638,2.47]
export const impostorKinds=[6,4,4,2]
export const impostorScale=1.14,impostorBottom=-.061
function silhouette(out,k,variant){
  const tile=[0,6,10,14][k]+variant%impostorKinds[k]
  const u=(tile%8)/8,v=(1-floor(tile/8))/8
  const r=impostorWidths[k]*[.47,.478,.469,.5][k],y=impostorBottom
  for(let i=0;i<4;i++){
    const top=i>1
    vertex(out,[i%2?r:-r,top?y+impostorScale:y,0],[0,1,0],
      u+(i%2?.12109375:.00390625),v+(top?.12109375:.00390625),top?1:.695)
  }
  out.idx.push(0,1,2,2,1,3)
}
export function model(k,lod,variant) {
  const local=rand(15431*(k+1)+variant*45032)
  const wood=stream(),leaves=stream()
  if(lod===0&&k!==4)silhouette(leaves,k,variant)
  else if(k===3||k===4)understory(leaves,local,k,lod,variant)
  else if(k===2)fir(wood,leaves,local,lod===2)
  else broadleaf(wood,leaves,local,k===1,lod===2,variant)
  return [finalize(wood),finalize(leaves)]
}

