import * as T from 'three'
import {parkBuilder15,world,solid} from './parkBuilder15.js'
import {campusFrame16 as school,campusPoint16 as P,local16,shore16,lawn16} from './campusSite16.js'
import {plateau14} from './elevation.js'
const {sin,cos,PI,hypot,atan2}=Math
const steel=0x293034,wood=0x975732,oak=0xb97748,stone=0xe0dfd8,edge=0x999891
const place=(u,v,a=0)=>[...P(u,v),school[2]+a]
const [X,Z]=lawn16
// Backrests face away from the centre. The axial gaps give access to both sides.
const seats=[],bins=[],lamps=[]
for(const sign of [-1,1]){
 for(const a of [-.68,0,.68]){
   const t=a+(sign<0?PI:0)
   seats.push(place(X+sin(t)*4.46,Z+cos(t)*4.46,t))
 }
}
seats.push(place(28.43,22.1,PI/2),place(29.63,-11.1,PI/2))
for(const u of [-16.7,-12.4,-8.7,9.23,13.1,17.05,21.17])seats.push(place(u,u<0?-28.89:-18.84,0))
for(const [u,v,a] of [[35.33,-31,1],[35.7,-54,1],[43.38,-41,-1],[44.5,-10,-1],[44.7,2,-1],[41.94,-68,-1]])seats.push(place(u,v,a*PI/2))
for(const [u,v] of [[35.99,16.44],[29.39,10.48],[26,10.8],[27,-14.8],[12,-19.2],[-8.16,-28.8],[35.43,-32.66],[43.68,-39.37],[44.3,-12.2],[35.6,-52.3],[42.2,-66.27]])bins.push(place(u,v))
for(const [u,v,twin] of [[X,Z,1],[29.63,-7.2,0],[35.38,-14,0],[35.2,-28.8,1],[35.14,-44.47,0],[34.63,-61.15,0],[35.4,3,0],[44.59,8.1,0],[43.93,-9,0],[43.5,-26.4,0],[43.13,-43.2,0],[42.44,-59.35,0],[42,-72,0]])lamps.push([place(u,v),twin])
const flagPoles=[place(29.3,16.15),place(29.3,11.18)]
const bust=place(25.96,20.98,PI/2)
export const campusBlocks16=[
 ...seats.map(p=>solid(p,0,.025,1.89,.55,.89)),
 ...bins.map(p=>solid(p,0,0,.4,.4,.88)),
 ...lamps.map(([p])=>solid(p,0,0,.153,.153,4)),
 ...flagPoles.map(p=>solid(p,0,0,.132,.132,5.6)),
 solid(bust,0,0,.61,.61,1.96),solid(school,X,Z,1.82,1.82,.18),
 solid(school,-4.12,-7.55,.065,10.97,1.21),
 solid(school,-6,-7.55,.065,10.97,1.21),
 solid(school,4.47,-2.03,.07,3.34,1.37)
]
// Two complementary paving patterns. Repeated in local metres across the
// entire plaza, so joints line up on the circle and the straight approaches.
function pavers(brick){
 const n=512,texels=new Uint8Array(n*n*4)
 let seed=1113
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
   const h=brick?16:256,w=brick?32:256,Y=Math.floor(y/h),u=x+(brick?(Y%2)*16:0),U=Math.floor(u/w)
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const p=u%w,q=y%h,line=Math.min(p,q,w-1-p,h-1-q),grain=seed/4294967296
   const v=brick?178+17*sin(17*Y+7*U)+8*sin(4*U+Y):190+6*cos(U+Y*3)+5*cos(x*PI/64)*sin(y*PI/128)
   const a=(v+(grain-.5)*(brick?41:31))*(line<1?(p===0||q===0?.60:.93):1)
   texels[i]=a+3;texels[i+1]=a;texels[i+2]=a-(brick?2:8);texels[i+3]=255
 }
 const t=new T.DataTexture(texels,n,n)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
 return t
}
function paving16(root){
 for(let brick of [false,true]){
  const pos=[],ids=[],uv=[]
  const p=(u,v,h)=>[u,v,h]
  function fan(...points){
    const j=pos.length/3
    for(const [u,v,h] of points){
     const [x,z]=P(u,v),m=brick?4.8:5.84
     pos.push(x,plateau14(x,z)+h,z);uv.push(u/m,v/m)
    }
    for(let i=2;i<points.length;i++)ids.push(j,j+i,j+i-1)
  }
  function rect(a,b,c,d,h){
   const n=Math.ceil((c-a)/2),m=Math.ceil((d-b)/2)
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const x=a+(c-a)*i/n,y=b+(d-b)*j/m,w=(c-a)/n,t=(d-b)/m
     fan(p(x,y,h),p(x+w,y,h),p(x+w,y+t,h),p(x,y+t,h))
   }
  }
  function way(A,B,w,h){
   const [x,z]=A,dx=B[0]-x,dz=B[1]-z,l=hypot(dx,dz),n=Math.ceil(l/1.14)
   const point=(i,s)=>p(x+dx*i/n-s*dz*w/l/2,z+dz*i/n+s*dx*w/l/2,h)
   for(let i=0;i<n;i++)fan(point(i,-1),point(i+1,-1),point(i+1,1),point(i,1))
  }
  if(!brick){
   rect(-6.25,-18.01,6.28,.01,.101)
   rect(-6.25,-29.48,24.54,-17.81,.106)
   rect(-20,-29.46,-6.22,-27.78,.106)
   rect(24.5,-23.54,37.2,-19.75,.11)
   const pts=shore16.map(p=>local16(...p))
   way(pts[0],pts[1],2.56,.107);way(pts[1],pts[2],2.56,.108)
   way([22.8,-35.95],[24.23,-35.98],2.37,.112)
   // The access ramp ends level with the apron, with no last step.
   fan(p(-6.06,-13,.104),p(-4.11,-13,.104),p(-4.11,-2.02,.636),p(-6.06,-2.02,.636))
   rect(-6.06,-2.02,-4.11,0,.636)
   rect(4.04,-1.98,4.55,0,.639)
  }else{
   const arc=(a,r)=>p(X+r*cos(a),Z+r*sin(a),.123)
   for(let i=0;i<72;i++)fan(p(X,Z,.123),arc(i*PI/36,5.05),arc((i+1)*PI/36,5.05))
   rect(24.31,Z-1.55,38.57,Z+1.55,.114)
   rect(24.25,Z-2.05,26.27,Z+4.55,.116)
   rect(26.65,-19.78,29.07,11.62,.112)
   rect(25.21,14.51,27.34,24.12,.113)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ids);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:pavers(brick),roughness:.91,side:T.DoubleSide}))
  mesh.name=brick?'Kružni plato · sivi behaton':'Ulazni plato i školska rampa'
  mesh.receiveShadow=true;root.add(mesh)
 }
}

export function createCampus16(){
 const {root,section27,at,point,quad,bar,slab,paving,level,finish}=parkBuilder15('Dvorište OŠ Jovan Jovanović Zmaj',{x:-223,z:397,k:'campus16',radius:85})
 paving16(root)
 const step=(x,z,dx,dz,r,h,c,n=6)=>bar([x,h,z],[dx,h,dz],r,c,n)
 const upright=(u,v,b,t,r,col)=>bar([u,b,v],[u,t,v],r,col,6)
 const disc=(r1,r2,h,col,n=32)=>{
  const p=(i,r)=>point(cos(i*PI*2/n)*r,h,sin(i*PI*2/n)*r)
  for(let i=0;i<n;i++)quad([p(i,r1),p(i,r2),p(i+1,r2),p(i+1,r1)],col,2)
 }
 // Stone edging, swept gravel and the slender ornamental bed between the two lanes.
 at(school)
 level(0)
 for(const [v,d] of [[-62,25],[-33,11],[-19,29]]){
  const a=42.63+(v+62)*.026
  at(place(a,v,-.026))
  for(let i=0;i<d;i+=1)paving(-.421,i,.842,1,.032,0x878586,3)
  level(1)
  for(const s of [-1,1])paving(.43*s-.04,0,.08,d,.046,0xb9afa3,2)
  level(0)
 }
 at(place(X,Z))
 disc(0,1.21,.136,0x646569);disc(1.21,1.33,.146,stone)
 disc(4.92,5.09,.14,0xb9b2a3,64)
 for(const s of [-1,1]){
   const ring=(i,r)=>point(r*sin(.077*i),.097,s*r*cos(.077*i))
   for(let i=-13;i<13;i++)quad([ring(i,5.04),ring(i,5.85),ring(i+1,5.85),ring(i+1,5.04)],0x736f69,3)
 }
 level(1)
 for(let i=0;i<35;i++){
   const a=i*2.4,r=.42+i*.019
   for(let j=0;j<4;j++){
    const x=r*sin(a),z=r*cos(a),b=j*1.571+i,h=.28+.17*Math.abs(sin(i+j))
    quad([point(x-.044,.137,z),point(x+.045,.137,z),point(x+.101*cos(b),h,z+.102*sin(b))],0x738357)
    if(j===0)quad([point(x,h-.07,z),point(x+.054,h-.07,z),point(x+.027,h+.034,z)],0x7b76a3)
   }
 }
 level(0)
 finish('Staze · bordure i ukrasne trave',false)
 for(const p of seats){
   at(p);level(0)
   for(let j=0;j<4;j++)slab(0,-.19+j*.121,.502,1.91,.109,.052,j===2?wood:oak,1)
   for(let j=0;j<3;j++)slab(0,.235+.027*j,.628+.128*j,1.917,.047,.114,j===1?oak:wood,1)
   for(const s of [-1,1]){
    level(0)
    const x=.719*s
    slab(x,0,.475,.045,.506,.04,steel)
    bar([x,.464,.174],[x,.972,.341],.025,steel,5)
    level(1)
    for(const k of [-1,1]){
     const q=i=>[x,.099+.386*sin(i*PI/10),k*(.069+.168*cos(i*PI/10))]
     for(let i=0;i<5;i++)bar(q(i),q(i+1),.022,steel,4)
    }
    level(2)
    for(let j=0;j<3;j++)slab(x,.203+.027*j,.67+.128*j,.024,.01,.024,0x665043)
   }
 }
 for(const p of bins){
   at(p);level(0)
   upright(0,0,.132,.794,.196,wood)
   upright(0,0,.10,.211,.211,steel);upright(0,0,.73,.79,.212,steel)
   for(const s of [-1,1])slab(.19*s,0,.086,.034,.042,.91,steel)
   upright(0,0,.933,.987,.242,steel)
   level(2)
   for(let j=0;j<12;j++)upright(.186*sin(j*PI/6),.186*cos(j*PI/6),.195,.755,.012,0x61331e)
 }
 for(const [p,twin] of lamps){
   at(p);level(0)
   upright(0,0,.046,4.09,.054,steel);upright(0,0,.046,.562,.088,steel)
   for(const s of twin?[-1,1]:[1]){
    slab(0,.21*s,4.043,.076,.47,.052,steel)
    slab(0,.542*s,4.021,.257,.468,.107,0x333d41)
    level(1);slab(0,.542*s,4.009,.216,.406,.019,0xe9ede8);level(0)
   }
 }
 // White ramp deck, short paneled cheek and dark steel handrails on both sides.
 at(school)
 for(const u of [-6,-4.12]){
    const t=(i,h)=>[u,.636-.533*i/10+h,-2.02-1.098*i]
    level(0)
    const c=(i,y)=>point(...t(i,y))
    quad([c(0,-.61),c(10,-.61),c(10,0),c(0,0)],0xb3afa5,2)
    for(const h of [.89,.71,.12])bar(t(0,h),t(10,h),.028,steel,6)
    for(let j=0;j<=10;j++)bar(t(j,0),t(j,.89),.024,steel,5)
    level(2)
    for(let j=1;j<70;j++)if(j%7)bar(t(j/7,.12),t(j/7,.72),.012,steel,4)
 }
 level(0)
 for(let i=0;i<2;i++){
   at(flagPoles[i]);upright(0,0,0,5.52,.037,steel)
   slab(0,0,.085,.17,.17,.24,steel)
   step(0,0,0,1.17,.024,5.44,steel)
   const offset=(v,h)=>.078*sin(v*4.5+h*.76+i)+.026*cos(13*v-h)+.046*(5.42-h)
   const F=(u,v,d=0)=>point(offset(u,v)+d,v,u)
   const stripe=[0xb52834,0x1a427e,0xf7f6ee]
   for(let j=0;j<12;j++)for(let k=0;k<5;k++){
     const t=j*.09,h=5.418-.52*k
     quad([F(t,h),F(t+.09,h),F(t+.09,h-.52),F(t,h-.52)],i?stripe[2-Math.floor(j/4)]:0x255597,2,.97)
   }
   level(1)
   for(let j=0;j<10;j++){
     const E=a=>F(.55+.239*cos(a),4.25+.205*sin(a),.026)
     quad([E(j*PI/5),E((j+1)*PI/5),F(.55,4.25,.085)],i?0xe5c283:0xeae6d7)
   }
   quad([F(.46,4.34,.105),F(.64,4.34,.105),F(.61,4.15,.105),F(.49,4.15,.105)],i?0x992a32:0xd8aa3d)
 }
 section27('bust');at(bust);level(0)
 slab(0,0,0,.718,.71,.15,edge,2)
 slab(0,0,.133,.502,.49,1.178,stone,2)
 slab(0,0,1.28,.551,.52,.07,edge,2)
 const stoneRing=([h,w,d,dz],i)=>point(w*cos(i*PI/7),h,d*sin(i*PI/7)+dz)
 const profile=[[1.34,.183,.14,0],[1.52,.376,.19,0],[1.61,.304,.174,.02],[1.71,.123,.121,.02],[1.75,.096,.143,.056],[1.82,.127,.155,.059],[1.96,.145,.174,.025],[2.05,.113,.129,.004],[2.11,.006,.01,0]]
 for(let j=1;j<profile.length;j++)for(let i=0;i<14;i++){
   const e=profile[j-1],o=profile[j]
   quad([stoneRing(e,i),stoneRing(e,i+1),stoneRing(o,i+1),stoneRing(o,i)],0x454740,2,.81)
 }
 level(2)
 for(const s of [-1,1]){
   bar([s*.179,1.45,.139],[0,1.689,.19],.039,0x343831,5)
   bar([s*.016,1.826,.198],[s*.096,1.796,.184],.024,0x48443b,5)
 }
 for(let j=0;j<3;j++)slab(0,.249,1.087-.051*j,j===1?.32:.18,.005,.016,steel)
 finish('Školsko dvorište · klupe, zastave, bista i rampa',true)
 root.updateMatrixWorld(true)
 return root
}
