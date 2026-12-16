import {parkBuilder15,solid,world} from './parkBuilder15.js'
import {square15 as center,pavingY15} from './parkGround15.js'
import {cityPlay15,playBlocks15} from './play15.js'
import {kolo15} from './kolo15.js'
const {cos,sin,PI,atan2,hypot}=Math
const steel=0x283435,wood=0x704831,stone=0xd5cfbe
const tables=[0,1,2,3].map(i=>[i%2?-3.56:3.56,i>1?-3.56:3.56,(i===1||i===2)?PI/2:0])
const lamps=[[-5.4,5.4],[5.4,-5.4],[-5.4,-5.4],[5.4,5.4]]
export const parkBlocks15=[
 solid(center,0,0,1.54,1.39,3.13),
 ...lamps.map(([x,z])=>solid(center,x,z,.23,.23,3.56)),
 ...tables.flatMap(([x,z,a])=>{
    const origin=[...world(center,x,z),center[2]+a]
    return [solid(origin,0,0,1.86,.86,.8),...[-1,1].map(s=>solid(origin,0,s*.98,2.04,.48,.93))]
 }),
 ...playBlocks15
]
export function plantPark15(cell,elevation){
 let seed=124888
 function plant(x,z,h,k,style){
   cell(x,z).plants.push({x,z,y:elevation(x,z),h,k,style,seed:seed++,screen:true})
 }
 for(const [x,z,a] of [[-89.04,362.75,1],[-103.42,343.32,3.8],[-72.25,416.15,.75],[-88.48,404.82,3.48],[-59.58,386.05,1.78],[-55.68,422.62,.27],[-94.32,343.73,5.12]]){
   for(let j=0;j<13;j++){
     const b=a+.54*j,r=.35+.76*(.5+.5*cos(17*j))
     plant(x+r*cos(b),z+r*sin(b),.16+.31*(.5+.5*sin(57*j)),4)
   }
   plant(x+.65*cos(a),z+.65*sin(a),.72,3,'round')
 }
}

const borders=[[-109.59,321.73,-134.6,344.82],[-134.6,344.82,-100.91,398.4],[-100.91,398.4,-71.34,421.35],[-71.34,421.35,-22.56,439.41],[-100.91,398.4,-66.86,368.81],[-66.86,368.81,-44.8,349.64],[-66.86,368.81,-109.59,321.73],[-66.86,368.81,-17.71,422.92],[-26.88,412.83,-32.43,418.37]]
export function createPark15(){
 const b=parkBuilder15('Resavski park · Omladinsko kolo',{x:-61,z:384,radius:65,k:'park15'})
 const {root,at,point,slab,bar,paving,curb,quad,level,finish}=b
 // Paths of pale stone, with a double border on the raised crossing.
 for(const [i,[x,z,X,Z]] of borders.entries()){
   const dx=X-x,dz=Z-z,len=hypot(dx,dz),start=i===1?.7:i===5||i===6||i===7?6.48:.04,end=i===4?6.52:.1
   at([x,z,-atan2(dz,dx)])
   const n=Math.ceil((len-start-end)/1.1),w=(len-start-end)/n
   for(let j=0;j<n;j++){
     const xx=start+w*j,lift=.098+.0031*(i%4)
     level(0)
     paving(xx,-1.03,w,2.06,lift,0xa09b90,2)
     for(const sign of [-1,1])curb(xx,sign*1.022,w,0,lift)
     level(1)
     for(let p=0;p<3;p++)paving(xx+.0051,-.974+p*.65,w-.01,.639,lift+.007,(p+j)%3?0xe3e0d9:0xd7d2c7,2)
   }
 }
 at(center)
 level(0)
 slab(0,0,-.37,13.08,13.08,.214,0xc5bcab,2)
 slab(0,0,-.159,12.46,12.46,.147,0x91897c,2)
 // Staggered surface tones and thin joints, square inner tiles and darker rim.
 for(let i=0;i<18;i++)for(let j=0;j<18;j++){
    const u=i*.69-6.21,v=j*.69-6.21
    const color=[0xe5e0d6,0xd9d7d0,0xddd9cf,0xe3ded4][(i*3+j*11+i*j)%4]
    const edge=Math.min(i,j,17-i,17-j)===0
    const p=(a,b)=>point(u+a,0,v+b)
    quad([p(0,0),p(.683,0),p(.683,.683),p(0,.683)],edge?0xb8b1a1:color,2,.98,1)
 }
 level(1)
 for(const s of [-1,1])for(let n=-6;n<6;n++){
   const t=s*6.38
   slab(n*1.032+.516,t,-.161,1.024,.286,.013,stone,2)
   slab(t,n*1.032+.516,-.161,.286,1.024,.013,stone,2)
 }
 finish('Resavski park · plato i prilazi',false)
 b.section27('kolo');at(center)
 slab(0,0,-.016,1.55,1.39,.036,0x222427)
 slab(0,0,.02,1.484,1.342,.766,0x302b2b,2)
 slab(0,0,.786,1.506,1.368,.03,0x2a292f)
 slab(0,0,.816,1.375,1.29,.009,0x3f3e40)
 kolo15(root,center,pavingY15+.823).userData.owner27='kolo'
 b.section27()
 // Four groups, with two facing benches per table and clear axes between them.
 for(const [x,z,r] of tables){
   at(center,x,z,r);level(0)
   for(const s of [-1,1]){
      slab(.648*s,0,0,.136,.65,.093,steel)
      slab(.648*s,0,.08,.078,.49,.64,steel)
   }
   for(let i=-2;i<=2;i++)slab(0,.167*i,.707,1.86,.16,.064,wood,1)
   for(let side of [-1,1]){
     at(center,x,z,r+(side===1?0:PI))
     level(0)
     for(let s of [-1,1]){
       slab(.75*s,.98,0,.068,.39,.42,steel)
       slab(.75*s,.98,.393,.08,.49,.045,steel)
       bar([.75*s,0,1.13],[.75*s,.905,1.308],.035,steel)
     }
     for(let i=-1;i<=1;i++)slab(0,.968+i*.144,.438,2.015,.136,.043,wood,1)
     for(let j=0;j<3;j++)slab(0,1.175+.024*j,.562+.122*j,2,.046,.112,wood,1)
     level(2)
     for(const s of [-1,1]){
       const x=.841*s
       bar([x,.436,.828],[x,.64,.854],.022,steel)
       bar([x,.637,.858],[x,.65,1.236],.025,steel)
       for(let i=0;i<2;i++)bar([x,.393,.82+i*.275],[x,.484,.82+i*.275],.012,steel)
     }
   }
 }
 for(const [x,z] of lamps){
   at(center,x,z)
   level(0)
   bar([0,0,0],[0,3.18,0],.043,steel,8)
   bar([0,0,0],[0,.41,0],.083,steel,8)
   bar([0,3.11,0],[0,3.18,0],.109,steel,8)
   const ring=(a,b)=>point(.185*cos(a)*cos(b),3.33+.185*sin(b),.185*sin(a)*cos(b))
   for(let j=0;j<6;j++)for(let i=0;i<10;i++){
     const a=2*PI*i/10,b=(j-3)*PI/6
     quad([ring(a,b),ring(a+PI/5,b),ring(a+PI/5,b+PI/6),ring(a,b+PI/6)],0xfffcf0)
   }
 }
 finish('Postament, klupe, stolovi i kuglaste svetiljke',true)
 cityPlay15(b)
 finish('Dečji kutak · tobogan i dve dvosedne ljuljaške',true)
 root.updateMatrixWorld(true)
 return root
}
