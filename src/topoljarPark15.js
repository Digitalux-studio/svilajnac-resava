import {walkways15,avenueEdge16} from './parkGround15.js'
import {parkBuilder15,solid} from './parkBuilder15.js'
import {monumentSite15 as memorial,playgroundSite15 as play} from './topoljarSite15.js'

const {cos,sin,PI}=Math
const cream=0xf5f2ed,shadow=0x9e988e,iron=0x2e3835,oak=0x634026,green=0x285e49,blue=0x255a96,red=0xb64731,yellow=0xf5bf35,white=0xffffff
const seats=[[-4.55,-2.47],[-4.55,2.12],[5.02,-1.9],[5.02,1.13]].map(([x,z])=>[x,z,PI/2])
const towers=[-6.8,-4.45,-2.1,.25]
const parkSeats=[[-10.55,.59,-PI/2],[2.3,-4.12,PI],[8.03,-4.06,PI]]
const lamps=[-3.5,3.5]

export const topParkBlocks15=[
 solid(memorial,0,0,1.17,1.24,6.34),
 solid(memorial,-.79,-4.08,7.56,.8,2.95),
 solid(memorial,-.73,-3.41,.94,.57,.39),
 ...lamps.map(x=>solid(memorial,x,3.63,.24,.24,3.62)),
 ...seats.map(([x,z,r])=>solid(memorial,x,z,2.46,.55,.54,r)),
 ...parkSeats.map(([x,z,r])=>solid(play,x,z,1.86,.55,.94,r)),
 solid(play,-3.26,1,8.52,1.43,3.4),
 ...[-8.14,1.59].map(x=>solid(play,x,1,1.37,.89,1.42)),
 ...[-6.8,-2.1].map(x=>solid(play,x,-1.3,.74,3.47,1.26)),
 solid(play,7.7,1,1.94,1.94,2.06)
]

export function createTopoljarPark15(){
 const {root,section27,at,point,slab,bar,paving,floorPoint,curb,quad,finish,level}=parkBuilder15(
  'Park Topoljar · spomenik i dečje igralište',{x:-198,z:483,radius:68,k:'topPark15'}
 )
 // A continuous apron connects the school, hotel and playground paths.
 at(memorial)
 const left=-5.3,back=-6.4,width=10.9,depth=10.7
 for(let u=0;u<6;u++)for(let v=0;v<6;v++)paving(left+width*u/6,back+depth*v/6,width/6,depth/6,.135,0xf2f2ec)
 for(const x of [left,left+width])curb(x,back,0,depth,.135)
 for(const z of [back,back+depth])curb(left,z,width,0,.135)
 level(1)
 for(const x of [left,left+width-.12])paving(x,back,.12,depth,.14,shadow,2)
 for(const z of [back,back+depth-.12])paving(left+.12,z,width-.24,.12,.14,shadow,2)
 // Ground is worn unevenly around ladders, slides and the carousel.
 at(play)
 level(0)
 let rng=6501
 const rnd=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
 const wear=(x,z,w,d)=>{
   const n=24
   const edge=Array.from({length:n},(_,i)=>{
     const a=i*2*PI/n,r=.84+rnd()*.16
     return [x+w*cos(a)*r,z+d*sin(a)*r]
   })
   const u=floorPoint(x,z,.029)
   for(let i=0;i<n;i++){
     const a=edge[i],b=edge[(i+1)%n]
     const p=floorPoint(...a,.025),q=floorPoint(...b,.025)
     quad([p,q,u],0xdcc9ac,3,.77,.98)
     level(2)
     const fringe=([X,Z])=>floorPoint(X+(X-x)*.13,Z+(Z-z)*.13,.003)
     quad([fringe(a),fringe(b),q,p],0xb4b392,3,.51,.94)
     level(0)
   }
 }
 wear(-3.25,1,6.52,1.5)
 for(const x of [-6.8,-2.1])wear(x,-2.12,1.12,2.27)
 wear(7.7,1,1.79,1.72)
 // Align the slopes with the park. Extend the surface into short overlaps at bends.
 for(const way of walkways15)for(let i=1;i<way.length;i++){
   const [x,z]=way[i-1],[u,v]=way[i]
   const length=Math.hypot(x-u,z-v),count=Math.ceil(length/1.04),w=length/count
   at([x,z,-Math.atan2(v-z,u-x)])
   const h=.116+.002*(i%3)
   if(i===1&&way===walkways15[0]){
     // Fit the first course to the oblique edge. Height starts flush with the lane.
     const [A,B]=avenueEdge16
     const start=t=>{
       const X=A[0]+t*(B[0]-A[0]),Z=A[1]+t*(B[1]-A[1])
       return [X,floorPoint(0,0,0)[1]+.075,Z]
     }
     const end=t=>floorPoint(w+.004,(.5-t)*1.986,h)
     level(0)
     for(let k=0;k<3;k++)quad([start(k/3),start((k+1)/3),end((k+1)/3),end(k/3)],0xebe5d8,2,.99)
     for(let t of [0,1]){
       const a=start(t),b=end(t)
       quad([[a[0],a[1]-.116,a[2]],[b[0],b[1]-.15,b[2]],b,a],0x968a79)
     }
   }
   for(let j=i===1&&way===walkways15[0]?1:0;j<count;j++){
     const p=j*w
     level(0)
     for(let k=0;k<3;k++)paving(p,-.993+k*.662,w+.005,.662,h,0xbcb5a7,2)
     for(const s of [-1,1])curb(p,s*.993,w,0,h)
     level(1)
     for(let k=0;k<3;k++)paving(p+.007,-.959+k*.641,w-.011,.631,h+.008,(k+j)%3?0xece6d8:0xe4ddd1,2)
   }
   if(i>1){
     level(0)
     paving(-.64,-.88,1.38,1.76,h+.017,0xded7cc,2)
   }
 }
 finish('Topoljar · pločnik i zemlja uz igralište',false)

 // Reuse the V14 silhouette. The rear wing faces away from the school.
 section27('memorial');at(memorial)
 function pillar(x,z,sections){
   const ring=([y,dx,w,d])=>[[x+dx-w/2,z-d/2],[x+dx+w/2,z-d/2],[x+dx+w/2,z+d/2],[x+dx-w/2,z+d/2]].map(([u,v])=>point(u,y,v))
   let a=ring(sections[0])
   for(let j=1;j<sections.length;j++){
     const b=ring(sections[j])
     for(let i=0;i<4;i++)quad([a[i],a[(i+1)%4],b[(i+1)%4],b[i]],cream,2,.89)
     a=b
   }
   quad(a,cream,2)
 }
 slab(0,0,.093,1.17,1.24,.12,shadow,2)
 pillar(0,0,[[.15,0,1.05,1.12],[2.41,0,.62,.77],[3.85,0,.75,.75],[4.92,0,1.1,.68]])
 for(const s of [-1,1])pillar(0,0,[[4.91,s*.275,.55,.68],[6.28,s*.336,.18,.34],[6.34,s*.338,.105,.27]])
 at(memorial,-.75,-4.08)
 pillar(-2.97,0,[[.07,0,.87,.73],[2.89,-.32,1.3,.65]])
 pillar(.95,0,[[.07,0,4.96,.77],[2.41,.1,5.36,.69]])
 const wing=(x,v)=>point(x,2.61-.074*x,v)
 for(const s of [-1,1]){
   const z=.346*s
   quad([point(-3.74,.99,z),point(3.65,.99,z),wing(3.65,z),wing(-3.74,z)],cream,2)
 }
 for(const x of [-3.74,3.65])quad([point(x,.99,-.346),point(x,.99,.346),wing(x,.346),wing(x,-.346)],cream,2)
 quad([wing(-3.74,-.346),wing(3.65,-.346),wing(3.65,.346),wing(-3.74,.346)],cream,2)
 slab(-2,0,.98,1.2,.66,1.2,cream,2)
 slab(.02,.68,.105,.93,.56,.09,shadow,2)
 slab(.02,.68,.193,.84,.51,.025,white,2,.18)
 level(1)
 for(let i=0;i<7;i++)slab(.02,.534+.048*i,.363-i*.01694,i===6?.26:.63,.015,.005,0x636464)
 section27()
 for(const [x,z,r] of seats){
   at(memorial,x,z,r)
   level(0)
   slab(0,0,.08,2.42,.53,.42,cream,2)
   slab(0,0,.5,2.46,.55,.054,0x655342,1)
   level(2)
   for(const side of [-1,1])slab(0,.088*side,.553,2.46,.01,.003,iron)
 }
 for(const x of lamps){
   at(memorial,x,3.63)
   level(0)
   bar([0,.08,0],[0,3.34,0],.047,iron,8)
   slab(0,0,.08,.24,.19,.39,iron)
   slab(0,0,3.22,.14,.14,.094,iron)
   const ring=(a,b)=>point(.18*cos(a)*cos(b),3.44+.18*sin(b),.18*sin(a)*cos(b))
   for(let j=0;j<5;j++)for(let i=0;i<8;i++){
     const a=2*PI*i/8,b=j*PI/5-PI*.5
     quad([ring(a,b),ring(a+PI/4,b),ring(a+PI/4,b+PI/5),ring(a,b+PI/5)],white)
   }
 }

 // Four linked climbing towers under pitched timber roofs.
 for(const [i,x] of towers.entries()){
   at(play,x,1)
   for(let s of [-1,1]){
     for(let t of [-1,1]){
       level(0)
       slab(.634*t,.634*s,-.044,.092,.092,3.38,green,1)
       level(2)
       slab(.634*t,.634*s,-.03,.164,.164,.164,shadow,2)
       for(const y of [1.34,2.4])slab(.634*t,.634*s,y,.111,.111,.08,iron)
     }
     const sign=s>0?0:PI
     at(play,x,1,sign)
     level(0)
     slab(0,.412,3.279,1.59,.84,.086,0x946a50,1,.61)
     level(1)
     bar([-.798,3.32,.84],[.798,3.32,.84],.049,oak)
     for(let j=-3;j<=3;j++)bar([.212*j,3.97,0],[.212*j,3.368,.84],.009,0x514035,4)
     at(play,x,1)
   }
   level(0)
   slab(0,0,1.445,1.34,1.32,.13,oak,1)
   slab(0,0,3.895,1.57,.084,.07,green)
   for(let s of [-1,1]){
     if(s<0&&(i===0||i===2))continue
     level(0)
     bar([-.66,2.45,.63*s],[.66,2.45,.63*s],.046,blue)
     level(1)
     for(let j=-4;j<5;j++)bar([j*.136,1.55,.63*s],[j*.136,2.4,.63*s],.022,blue)
   }
   if(i===1){
     // Short blue crawl tube between the centre towers, with raised collars.
     const ring=(x,j,r)=>point(x,2.045+r*cos(PI*j/8),r*sin(PI*j/8))
     level(0)
     for(let j=0;j<16;j++){
       quad([ring(.61,j,.506),ring(1.74,j,.506),ring(1.74,j+1,.506),ring(.61,j+1,.506)],0x2c78c0)
     }
     level(1)
     for(const x of [.65,1.175,1.69])for(let j=0;j<16;j++){
       quad([ring(x-.023,j,.523),ring(x+.023,j,.523),ring(x+.023,j+1,.523),ring(x-.023,j+1,.523)],0x244875)
     }
   }else if(i<3){
     level(0)
     slab(1.17,0,1.44,1.03,1.11,.13,green)
     for(const s of [-1,1]){
       level(0)
       bar([.64,2.42,s*.55],[1.73,2.42,s*.55],.046,blue)
       level(1)
       for(let j=0;j<6;j++)bar([.74+j*.17,1.51,s*.55],[.74+j*.17,2.43,s*.55],.019,blue)
     }
   }
   if(i===0||i===2){
     const slide=(j,s,rise)=>point(.342*s,1.552-.701*(1-cos(PI*j/12))+rise,-.56-j*.287)
     for(let j=0;j<12;j++){
       level(0)
       quad([slide(j,-1,0),slide(j,1,0),slide(j+1,1,0),slide(j+1,-1,0)],i?0x3381bf:0x407c63)
       for(const s of [-1,1]){
         level(0)
         quad([slide(j,s,0),slide(j,s,.134),slide(j+1,s,.134),slide(j+1,s,0)],i?blue:green)
         level(2)
         quad([slide(j,s,.134),slide(j,s*1.14,.134),slide(j+1,s*1.14,.134),slide(j+1,s,.134)],i?0x388bc6:0x69a586)
       }
     }
     level(1)
     for(const s of [-1,1]){
       bar([s*.275,.011,-3.47],[s*.275,.26,-3.47],.032,iron)
       bar([s*.392,2.174,-.64],[s*.342,1.53,-1.24],.036,i?blue:green)
     }
   }
   if(i===0||i===3){
     const s=i===0?-1:1
     level(0)
     for(let t of [-1,1])bar([2.02*s,0,.4*t],[.655*s,1.85,.4*t],.036,i?green:red)
     for(let j=1;j<10;j++)bar([(2.02-j*.144)*s,.172*j,-.42],[(2.02-j*.144)*s,.172*j,.42],.03,i?red:green)
   }
 }

 // Carousel and painted benches.
 at(play,7.7,1)
 level(0)
 bar([0,.02,0],[0,2.06,0],.054,0x725831,8)
 slab(0,0,.203,.94,.94,.099,yellow)
 for(let i=0;i<4;i++){
   at(play,7.7,1,i*PI/2)
   const paint=i%2?blue:yellow
   level(0)
   slab(0,.51,.397,.53,.33,.054,paint)
   slab(0,.661,.43,.53,.044,.25,paint)
   for(let s of [-1,1])bar([s*.2,.211,.3],[s*.2,.41,.5],.023,paint)
   const arc=t=>[0,1.12-.92*cos(t),.944*sin(t)]
   for(let j=0;j<13;j++)bar(arc(j*PI/13),arc((j+1)*PI/13),.029,blue)
   for(let j=0;j<4;j++){
     const p=t=>[.924*sin(t),1.03,.924*cos(t)]
     bar(p(j*PI/8),p((j+1)*PI/8),.018,blue)
   }
 }
 for(let [x,z,r] of parkSeats){
   at(play,x,z,r)
   level(0)
   for(let s of [-1,1]){
     slab(.68*s,0,-.03,.056,.38,.48,iron)
     bar([.68*s,.35,.16],[.68*s,.92,.26],.032,iron)
   }
   for(let i=-1;i<=1;i++)slab(0,.143*i,.44,1.88,.133,.048,i?blue:red,1)
   for(let i=0;i<2;i++)slab(0,.177+.025*i,.62+i*.15,1.88,.044,.137,i?red:blue,1)
   level(2)
   for(let s of [-1,1])for(let i=0;i<2;i++)slab(.68*s,.152+.025*i,.68+i*.15,.026,.034,.025,iron)
 }
 finish('Topoljar · spomenik sa dva vrha, četiri kule, tobogani i vrteška',true)
 root.updateMatrixWorld(true)
 return root
}
