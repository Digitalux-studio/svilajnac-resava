import {solid,world} from './parkBuilder15.js'

// Local axes of playground 1454995229. The park path ends at (2.16, -4.76).
const play=[-37.2,420.5,-.724]
const {PI,sin,cos}=Math
const sides=[-1,1],frames=[-7.43,7.16],seat=.91,leg=2.13,height=2.92
const slide=[...world(play,-1.36,.01),play[2]+.285]
const benches=[[-12.15,1,-PI/2],[12.06,1.35,PI/2],[6.46,-5.56,PI]]
const blue=0x246693,gold=0xf1b233,red=0xc74229,teal=0x24645c
const steel=0xb7bdb8,iron=0x384140,rubber=0x242c2f,wood=0x966138

export const playBlocks15=[
 ...frames.flatMap(x=>sides.flatMap(s=>[
   solid(play,x+s*leg,.14,.18,2.58,1.85),
   solid(play,x+s*seat,.14,.61,.34,1.6)
 ])),
 solid(slide,0,.75,1.04,1.02,2.55),
 solid(slide,0,1.95,.91,1.48,1.43),
 solid(slide,0,-1.39,.83,3.38,1.22),
 ...benches.map(([x,z,a])=>solid(play,x,z,1.91,.58,.89,a))
]

// All equipment is written into the existing park's indexed buffers.
export function cityPlay15({at,slab,bar,quad,point,level,floorPoint,paving}){
 // Slightly worn patches under the seats, with a chamfered edge against the lawn.
 function sand(w,d){
   const h=.031
   for(let i=0;i<4;i++){
     const z=-d+i*d/2
     const run=(i===0||i===3)?.49:0
     const a=i===0?run:0,b=i===3?run:0
     quad([floorPoint(a-w,z,h),floorPoint(w-a,z,h),floorPoint(w-b,z+d/2,h),floorPoint(b-w,z+d/2,h)],0xfff7eb,3,.97,.99)
   }
   level(1)
   for(let s of sides){
     const patch=(a,b)=>floorPoint(s*seat+.59*a,.15+1.32*b,.039)
     for(let j=0;j<8;j++){
       const p=i=>patch(cos(i*PI/4),sin(i*PI/4))
       quad([p(j),p(j+1),patch(0,0)],0xdeceb5,3,1,.81)
     }
   }
   level(0)
 }
 at(play)
 level(0)
 for(let n=0;n<3;n++)paving(1.38,-4.82+n*1.43,1.54,1.43,.053,0xd6cfbe)
 // Suspensions are continuous in every LOD, with small alternating link
 // profiles and clamp plates added only for a close approach.
 function chain(x,s){
   const a=x+s*.263,b=x+s*.359,low=.71,high=height-.121
   bar([a,low,0],[b,high,0],.011,0x4d5250,5)
   for(const t of sides)bar([a,low,0],[x+s*.248,.523,t*.118],.01,steel,4)
   level(1)
   bar([b-.048,height,0],[b+.048,height,0],.112,iron,8)
   slab(b,0,height-.161,.059,.101,.103,steel)
   bar([a,.647,0],[a,.748,0],.021,iron)
   level(2)
   for(let i=0;i<38;i++){
     const p=(r,k)=>{
       const t=(i+r)/38
       return point(a+(b-a)*t+(i%2?0:k),low+(high-low)*t,i%2?k:0)
     }
     quad([p(.06,-.014),p(.06,.014),p(.83,.014),p(.83,-.014)],steel,4,.63,1.15)
   }
   level(0)
 }
 for(const x of frames){
   at(play,x,.14)
   sand(2.61,3.99)
   bar([-2.36,height,0],[2.36,height,0],.092,gold,10)
   for(const s of sides){
     const X=s*leg
     for(const k of sides){
       const foot=k*1.232
       bar([X,.012,foot],[X,height,0],.073,blue,8)
       level(1)
       bar([X,0,foot],[X,.16,.945*foot],.093,iron,8)
       bar([X,2.54,.13*foot],[X,height,0],.09,red,8)
       level(0)
     }
     bar([X,1.03,-.79],[X,1.03,.79],.044,blue)
     bar([X,2.24,-.29],[X,2.24,.29],.041,blue)
     bar([X,2.24,0],[X-s*.56,height,0],.036,red)
     slab(X,0,height-.115,.231,.228,.213,red)
     slab(2.35*s,0,height-.089,.041,.172,.178,iron)
     const u=s*seat
     slab(u,0,.464,.519,.245,.061,rubber)
     for(const k of sides){
       chain(u,k)
       level(1)
       slab(u+.246*k,0,.481,.05,.257,.073,steel)
       level(0)
     }
     level(2)
     for(let i=1;i<7;i++)slab(u+(i-3.5)*.066,0,.524,.012,.218,.005,iron)
     level(0)
   }
 }

 at(slide)
 // A single stainless chute. Rounded in plan at the shoulders, with a
 // low horizontal runout and raised, rolled edges all the way down.
 for(let j=0;j<4;j++)paving(-1.04,-4+j*1.81,2.08,1.81,.028,0xf6efdc,3)
 const chute=(i,s,dx,dy)=>{
   const t=i/15,m=.5-.5*cos(PI*Math.min(t*1.11,1))
   return point(s*(.338+.038*m+dx),1.79-m*1.48+dy,.35-t*3.44)
 }
 for(let i=0;i<15;i++){
   const section=(u,v,color)=>quad([chute(i,...u),chute(i,...v),chute(i+1,...v),chute(i+1,...u)],color,4,.91,1)
   section([-1,0,0],[1,0,0],0xc7ced1)
   for(const s of sides){
     section([s,0,0],[s,.025,.173],red)
     section([s,.025,.173],[s,.076,.173],0xf96c35)
     section([s,.076,.173],[s,.069,-.062],red)
     level(1)
     section([s,.069,-.062],[s,0,0],iron)
     level(0)
   }
 }
 for(const i of [0,15])for(const s of sides)quad([chute(i,s,0,0),chute(i,s,.025,.173),chute(i,s,.076,.173),chute(i,s,.069,-.062)],red)
 slab(0,.8,1.676,1.05,1.02,.115,wood,1)
 for(const s of sides){
   for(const z of [.36,1.21])bar([s*.475,0,z],[s*.475,2.69,z],.054,teal,8)
   bar([s*.475,2.67,.36],[s*.475,2.67,1.21],.056,gold,8)
   bar([s*.282,.021,-2.77],[s*.282,.31,-2.77],.043,teal)
   const u=.407*s
   bar([u,.02,2.72],[u,1.76,1.25],.047,teal)
   bar([u,.19,2.56],[u,.9,2.56],.035,blue)
   bar([u,.9,2.56],[s*.475,2.67,1.21],.037,blue,8)
   bar([u,.774,2.08],[u,1.524,2.08],.029,blue)
   bar([s*.475,2.67,.36],[s*.39,2.63,.13],.042,gold)
   bar([s*.39,2.63,.13],[s*.39,1.93,.052],.042,gold)
   level(1)
   for(let i=1;i<=4;i++)bar([s*.475,1.78,.36+.17*i],[s*.475,2.67,.36+.17*i],.026,teal)
   level(2)
   for(let z of [.36,1.21])slab(s*.475,z,2.624,.118,.118,.09,red)
   level(0)
 }
 for(let i=1;i<9;i++){
   const z=2.72-i*.163,h=.195*i
   slab(0,z,h-.028,.839,.178,.053,wood,1)
   level(2)
   slab(0,z+.085,h-.015,.827,.016,.041,steel)
   level(0)
 }
 for(const [x,z,a] of benches){
   at(play,x,z,a)
   for(const s of sides){
     const u=.7*s
     slab(u,0,.355,.077,.548,.069,iron)
     bar([u,.032,.192],[u,.903,.32],.036,iron)
     bar([u,.01,-.224],[u,.392,-.163],.037,iron)
     level(1)
     bar([u,.384,-.15],[u,.646,-.179],.021,iron)
     bar([u,.646,-.179],[u,.646,.28],.024,iron)
     level(0)
   }
   for(let i=0;i<4;i++)slab(0,(i-1.5)*.12,.422,1.91,.11,.046,wood,1)
   for(let i=0;i<3;i++)slab(0,.237+i*.018,.531+i*.124,1.91,.049,.109,wood,1)
 }
}
