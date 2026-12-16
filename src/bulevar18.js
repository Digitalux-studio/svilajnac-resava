import {ground} from './layout.js'
import {parkBuilder15} from './parkBuilder15.js'
import {signs18} from './plantSign18.js'
import {yield18,rings18,divider18,point18,poles18,step18} from './petra18.js'
const {sin,cos,hypot,atan2,max,min,ceil,PI}=Math
const chalk=0xe0ddd1,steel=0x67696a,iron=0x384047
const bank=(x,z,h)=>[x,ground(x,z)+h,z]
const pick=(p,u,v,h)=>bank(...step18(p,u,v),h)
const rnd=i=>Math.abs(sin(12.768*i+43.65)*43403)%1
function streetlight(B,p,ring=false){
 const {at,slab,bar,level}=B
 at([p.x,p.z,p.a]);level(0)
 const H=ring?10.8:8.85
 bar([0,0,0],[0,H,0],ring?.133:.091,steel,7)
 for(let i=0;i<(ring?4:2);i++){
   at([p.x,p.z,p.a+i*PI/2])
   if(!ring&&i===1)at([p.x,p.z,p.a+PI])
   level(0);bar([0,H-.18,0],[0,H+.054,1.7],.048,iron,4)
   slab(0,1.66,H,.286,.78,.1,0x41484b)
   level(1);slab(0,1.68,H-.045,.245,.69,.05,0xfbf1cf)
 }
 level(2);bar([0,.06,0],[0,.92,0],.124,0x737579,8)
 slab(0,0,.1,.36,.36,.13,0xaaa597,2)
}
// Face normals point towards traffic. Put the grey backs just behind the signs.
function refuge(B,F,p,sign){
 const {at,bar,level,slab}=B
 const [x,z]=step18(p,0,0),a=p.a+PI/2+(sign<0?PI:0)
 at([x,z,a]);level(0)
 bar([0,.12,0],[0,1.78,0],.036,iron)
 slab(0,0,.51,.235,.064,1.12,iron)
 level(1)
 for(let j=0;j<3;j++)slab(0,.035,.58+j*.34,.235,.015,.17,0xffb411)
 F.panel(x+.056*sin(a),z+.056*cos(a),a,1.59,.64,.64,8)
 level(2)
 for(let j=0;j<14;j++){
   let v=2*PI*j/14,w=2*PI*(j+1)/14
   B.quad([B.point(0,1.91,.043),B.point(.31*cos(v),1.91+.31*sin(v),.043),B.point(.31*cos(w),1.91+.31*sin(w),.043)],0x697072)
 }
}
function divider(B,F,start,end){
 const {quad,level}=B
 const n=ceil((end-start)/2.55)
 const edge=(s,side)=>{
   let p=point18(s)
   const w=min(.76,max(.4,(p.w-6.63)*.5))+max(0,14-s)*.075
   return (v,h)=>pick(p,0,side*(w+v),h)
 }
 for(let j=0;j<n;j++){
   let s=start+j*(end-start)/n,t=start+(j+1)*(end-start)/n
   const A=edge(s,1),C=edge(s,-1),D=edge(t,-1),E=edge(t,1)
   level(0)
   quad([A(-.113,.127),E(-.113,.127),D(-.113,.127),C(-.113,.127)],0xb09c86,2)
   for(let [a,b] of [[A,E],[D,C]]){
     quad([a(0,.158),b(0,.158),b(-.114,.158),a(-.114,.158)],chalk,2)
     quad([a(0,-.05),b(0,-.05),b(0,.158),a(0,.158)],0xcac7b8,2,.62,1)
     level(1);quad([a(-.114,.158),b(-.114,.158),b(-.114,.085),a(-.114,.085)],0xa0998c)
     level(0)
   }
   for(const [ok,a,b]of [[!j,C,A],[j===n-1,E,D]])if(ok)quad([a(0,0),b(0,0),b(0,.159),a(0,.159)],chalk,2)
 }
 for(let s=start+1.52;s<end-1.1;s+=1.63+.44*rnd(s)){
   if(poles18.some(p=>Math.abs(p.s-s)<.62))continue
   const p=point18(s),u=rnd(s*7),w=.59+.26*u
   F.bush(p.x,p.z,.126,w,.39+.33*u,rnd(s)<.21?3:Math.floor(3*rnd(s*5)),p.a+.46)
   level(2)
   quad([pick(p,-.28,.16,.134),pick(p,.28,.18,.134),pick(p,.31,-.16,.134),pick(p,-.22,-.17,.134)],0x82634b,3)
 }
 if(end-start>10){
   refuge(B,F,point18(start+.71),-1);refuge(B,F,point18(end-.71),1)
 }
}
// Low guard posts on the Topoljar lawn and ironwork on the clinic side.
function perimeter(B,start,end,d,rails){
 const {at,slab,bar,level}=B
 const n=ceil((end-start)/2.45)
 for(let j=0;j<=n;j++){
   const s=start+j*(end-start)/n,p=point18(s),[x,z]=step18(p,0,d)
   at([x,z,p.a]);level(0)
   if(rails)slab(0,0,-.04,.07,.07,1.58,iron)
   else slab(0,0,-.05,.216,.23,.62,0xbab7ab,2)
   if(j===n)break
   const [u,v]=step18(point18(s+(end-start)/n),0,d),len=hypot(u-x,v-z),dy=ground(u,v)-ground(x,z),a=atan2(z-v,u-x)
   at([x,z,a])
   if(!rails){
     bar([0,.47,0],[len,dy+.47,0],.045,0x544638,5);continue
   }
   for(let h of [.18,1.35])bar([0,h,0],[len,h+dy,0],.033,iron,4)
   level(1)
   for(let k=1;k<15;k++){
     const b=len*k/15,h=dy*k/15
     B.quad([B.point(b-.015,.166+h,0),B.point(b+.015,.166+h,0),B.point(b+.015,1.434+h,0),B.point(b-.015,1.434+h,0)],0x404843)
   }
 }
}
function strip(which,ranges){
 const first=ranges[0][0],last=ranges.at(-1)[1],c=point18((first+last)/2)
 const B=parkBuilder15('Kralja Petra I · '+(which+1),{k:'avenija'+which+'v18',x:c.x,z:c.z,radius:(last-first)/2+15})
 const F=signs18(B.root)
 for(let [a,b] of ranges)divider(B,F,a,b)
 for(let p of poles18)if(p.s>=first&&p.s<=last)streetlight(B,p)
 for(let j=1;j<poles18.length;j++){
   let l=poles18[j-1],r=poles18[j]
   if(l.s<first||l.s>last||r.s-l.s>61)continue
   const y=ground(l.x,l.z)+8.07,u=ground(r.x,r.z)+8.07
   const tie=t=>[l.x+t*(r.x-l.x),y+(u-y)*t-.82*sin(PI*t),l.z+t*(r.z-l.z)]
   B.level(2)
   for(let k=0;k<7;k++){
     let a=tie(k/7),b=tie((k+1)/7)
     B.quad([a,b,[b[0],b[1]+.026,b[2]],[a[0],a[1]+.026,a[2]]],0x333332)
   }
 }
 if(which===0)service(B,F)
 if(which===3){
   B.section27(397308934)
   balconies(B)
   B.section27()
 }
 if(which===3)perimeter(B,693,786,-10.95,false)
 if(which===5){
   perimeter(B,1034,1087,-11.45,true)
   perimeter(B,1035,1055,11.65,true)
 }
 B.finish('Razdelni pojas, ograde i osvetljenje',true);F.finish()
 return B.root
}

// Local shapes inside the two measured inscribed circles. At the entrance
// boulders alternate with clipped crowns. By the bridge the planting wraps
// staggered timber uprights and hanging pots.
function garden(index){
 const [x,z,r]=rings18[index]
 const B=parkBuilder15(index?'Vračar · kod stare Hitne':'Zapadni ulaz · kod NIS-a',{k:'krug'+index+'v18',x,z,radius:21})
 const {at,bar,slab,quad,level,point}=B,F=signs18(B.root)
 const radial=(a,w)=>[x+w*cos(a),z+w*sin(a)]
 const circle=(a,w,y)=>bank(...radial(a,w),y)
 const shrub=(a,w,size,h,k,j)=>F.bush(...radial(a,w),.151,size,h,k,j*.92)
 for(let j=0;j<64;j++){
   let a=j*PI/32,b=(j+1)*PI/32
   level(0)
   quad([circle(a,r,.171),circle(a,r-.186,.171),circle(b,r-.186,.171),circle(b,r,.171)],j%5?chalk:0xcfc9bb,2)
   quad([circle(a,r,-.024),circle(b,r,-.024),circle(b,r,.171),circle(a,r,.171)],chalk,2)
   for(let i=0;i<3;i++){
     let w=i*(r-.186)/3,q=(i+1)*(r-.186)/3
     quad([circle(a,q,.145),circle(a,w,.145),circle(b,w,.145),circle(b,q,.145)],0xb3b2ab,2)
   }
   level(1)
   if(j%2===0)quad([circle(a,r,.174),circle(a,r-.185,.174),circle(a+.004,r-.185,.174),circle(a+.004,r,.174)],0x847e77)
 }
 streetlight(B,{x,z,a:PI/4},true)
 function hedge(cx,cz,a,len,w,burgundy){
   at([x+cx,z+cz,a])
   level(0);slab(0,0,.125,len,w,.44,burgundy?0x6d3533:0x54643a,3)
   const n=ceil(len/.46)
   for(let i=0;i<n;i++){
     let d=len*((i+.5)/n-.5)
     F.bush(x+cx+d*cos(a),z+cz-d*sin(a),.139,w*1.12,.651+.11*rnd(i),burgundy?4:5,a+.37)
   }
 }
 if(!index){
   for(let i=0;i<32;i++){
     let a=-2.87+i*.069
     shrub(a,5.62,1.17,.79,4,i);shrub(a,4.89,.95,.78,4,i+1)
   }
   for(let i=0;i<7;i++){
     let a=-.3+.35*i,[u,v]=radial(a,5.09)
     if(i%2){
       at([u,v,0]);level(0);bar([0,.11,0],[0,1.13,0],.054,0x715338)
       F.bush(u,v,.789,1.52,1.38,3,a)
     }else shrub(a,5.1,2.28,1.39,3,i)
   }
   for(let j=0;j<27;j++)shrub(1.98+j*.042,5.4+.28*sin(j),.93,.59,j%3===0?6:3,j)
   for(let j=0;j<5;j++){
     const a=j*1.26+.27,[u,v]=radial(a,3.64+.39*cos(4*j))
     const rock=(i,w,h)=>bank(u+w*cos(i),v+w*.79*sin(i),h)
     for(let i=0;i<8;i++){
       const t=i*PI/4,l=t+.785398
       level(0)
       const lobe=t=>rock(t+.25,.5+.17*sin(t*3+j),.68+.17*cos(t+3*j))
       quad([rock(t,.67,.11),rock(l,.67,.11),lobe(l),lobe(t)],0xd7d0be,2,.43,.94)
       quad([lobe(t),lobe(l),rock(0,0,.81)],0xcac5b9,2)
     }
   }
 }else{
   hedge(-.32,2.88,-.12,10.91,1,true);hedge(.2,-3,-.16,10.04,1,true)
   hedge(-3.73,.42,-1.4,5.12,.78,true)
   for(let j=0;j<26;j++){
     const a=j*.24
     if(j%5!==0)shrub(a,5.12+.33*sin(j),1.69,.68,j%3===0?4:j%2?6:3,j)
   }
   for(let j=0;j<20;j++){
     const a=j*2.4,[u,v]=radial(a,1.1+1.56*rnd(j)),H=.93+rnd(j+84)*1.6
     at([u,v,a]);level(0);slab(0,0,.096,.155,.155,H,0xaa8a69,1)
     if(j%3===1){
       level(1);slab(0,0,H,.48,.48,.206,0x854537,1)
       F.bush(u,v,H+.068,.91,.5,1,a)
     }
   }
   for(let j=0;j<5;j++)shrub(j*1.33,3.35,1.55,1.32,7,j)
 }
 // Triangular yield and roundabout plates share each galvanized post.
 for(let [u,v,a]of yield18[index]){
   at([u,v,a]);level(0);bar([0,0,0],[0,3.12,0],.038,0x929899)
   for(let [h,size,id] of [[1.74,.654,9],[2.4,.846,10]]){
     F.panel(u+.052*sin(a),v+.052*cos(a),a,h,size,size,id)
     level(1)
     if(id===10)quad([point(-.404,h+.779,.04),point(.404,h+.779,.04),point(0,h+.082,.04)],0x6c7174)
     else for(let i=0;i<16;i++){
       const rim=t=>point(.308*cos(t),h+.328+.308*sin(t),.04)
       quad([point(0,h+.328,.04),rim(i*PI/8),rim((i+1)*PI/8)],0x737579)
     }
   }
 }
 // A black/white chevron faces each approach. The brown plate names the
 // museum in both languages when arriving from the road bridge.
 for(const a of (index?[.88,3.17,5.52]:[-1.55,.41,2.62])){
   let [u,v]=radial(a,5.99),rot=PI/2-a
   at([u,v,rot]);level(0)
   for(let k of [-1,1])bar([k*.69,.1,0],[k*.69,1.55,0],.037,steel)
   slab(0,0,1.042,1.95,.056,.606,0x626762)
   F.panel(u+.043*cos(a),v+.043*sin(a),rot,1.041,1.963,.616,14)
   if(index&&a===5.52){
     slab(0,0,.63,3.04,.068,.38,0x646563)
     F.panel(u+.05*cos(a),v+.05*sin(a),rot,.63,3.05,.38,16)
   }
 }
 level(2)
 for(let i=0;i<9;i++){
   let a=i*.701
   at([...radial(a,4.2),-a]);slab(0,0,.135,.33,.29,.062,0x56574e)
   slab(0,0,.193,.232,.184,.012,0xd8ccb2)
 }
 B.finish('Obod, šljunak i baštenski detalji',true);F.finish()
 return B.root
}
export function createBulevar18(){
 const ranges=[[0,3],[3,6],[6,8],[8,9],[9,10],[10,13]]
 return [garden(0),garden(1),...ranges.map(([a,b],i)=>strip(i,divider18.slice(a,b)))]
}

// Western bay of the auto centre, attached to the footprint behind the
// existing playable workshop entrance. The opposite end is left untouched.
function service(B,F){
 const {at,slab,quad,bar,level,point,paving}=B
 const owner=398052546
 B.section27(owner)
 const wall=[-795.89,155.36,-.519]
 at(wall)
 level(0)
 for(let j=0;j<6;j++){
   const u=j*4.36+2.18
   slab(u,0,.07,4.36,.42,6.82,0xe3e0ce,2)
   slab(u,.254,.105,3.95,.118,3.31,0x26303a,2)
   slab(u,.341,3.24,4.37,.54,.24,0xbcbeba)
   slab(u,.251,4.24,2.31,.091,1.24,0x678697)
   for(let k=0;k<9;k++){
     const arch=(a,r,z)=>point(u+r*cos(a),5.438+.86*r*sin(a),z)
     let a=PI*k/9,b=PI*(k+1)/9
     quad([point(u,5.43,.303),arch(a,1.153,.304),arch(b,1.153,.304)],0x6790a4)
     quad([arch(a,1.154,.317),arch(b,1.154,.317),arch(b,1.273,.317),arch(a,1.273,.317)],0xfff7ec)
   }
   if(j%2===0){
     for(let i=0;i<4;i++){
       const e=(t,h)=>point(u+3.1*cos(t),h,-2.25+3.05*sin(t))
       let a=i*.5*PI+.25*PI
       quad([e(a,6.64),e(a+PI*.5,6.64),point(u,9.52,-2.25)],0xb3633b,1,.74,1)
     }
   }
   level(1)
   for(let k of [-1,0,1]){
     slab(u+k*1.146,.336,4.16,.085,.114,k===0?2.28:1.34,chalk)
     slab(u+k*1.884,.398,.116,.128,.14,3.198,0x98a2a4)
   }
   slab(u,.352,5.416,2.4,.102,.069,chalk)
   slab(u,.422,.27,3.48,.045,1.47,0x4f6167)
   slab(u,.381,2.47,3.6,.048,.423,0x587884)
   level(2)
   for(let k=0;k<8;k++)slab(u,.46,k*.174+.35,3.49,.023,.021,0xadb2a9)
   for(let k of [-1,1]){
     slab(u+k*1.76,.431,.108,.114,.13,.692,0xdaab2a)
     bar([u+k*1.47,3.13,.43],[u+k*1.47,2.384,1.24],.04,0x5f6568)
   }
   level(0)
 }
 // Short return facing the NIS entrance, with a hip over the arched bay.
 at([-805.5,158.46,.312])
 slab(4.91,-3,4.36,9.94,6.52,2.419,0xe3dfce,2)
 quad([point(10.05,6.72,-6.64),point(10.05,6.72,.6),point(5,9.73,-3.02)],0xa95b3c,1)
 quad([point(-.2,6.72,-6.64),point(10.05,6.72,-6.64),point(5,9.73,-3.02)],0x9e5234,1)
 slab(4.88,.116,.045,10.01,.394,6.72,0xe9e5d9,2)
 for(let j of [2.37,7.27]){
   slab(j,.365,.19,4.36,.116,3.23,0x344553)
   slab(j,.381,4.21,2.76,.1,1.72,0x7799a7)
   for(let k of [-1,0,1])slab(j+1.34*k,.461,4.17,.103,.12,1.88,chalk)
   for(let m=0;m<9;m++){
     const arch=a=>point(j+1.38*cos(a),5.91+.68*sin(a),.46)
     quad([point(j,5.91,.44),arch(m*PI/9),arch((m+1)*PI/9)],0x7297a6)
   }
   for(let k of [-1,1])slab(j+k*2.16,.48,.097,.33,.33,3.27,0xb4b6b1,2)
 }
 quad([point(-.2,6.72,.6),point(10.05,6.72,.6),point(5,9.73,-3.02)],0xb8694a,1)
 quad([point(-.2,6.72,.6),point(-.2,6.72,-6.64),point(5,9.73,-3.02)],0xad5b3d,1)
 slab(4.9,.672,3.3,9.94,.7,.88,0x24262a)
 const [sx,,sz]=point(4.9,3.3,1.034)
 F.panel(sx,sz,.312,3.292,7.8,.91,19,0,1,owner)
 B.section27() // Keep the public paving and parking stripes.
 level(1)
 for(let i=0;i<9;i++)paving(i*1.07,.23,1.07,3.04,.078,0xb3b1a9,2)
 const apron=[[-808.6,158.2],[-805.5,158.46],[-795.89,155.36],[-772.71,168.61],[-775.9,178.6],[-806.9,166.1]]
 for(let j=0;j<apron.length;j++){
   quad([bank(-793,164.9,.073),bank(...apron[j],.073),bank(...apron[(j+1)%apron.length],.073)],0xb5b2aa,2)
 }
 at(wall)
 for(let j=0;j<5;j++)paving(4.36*j+.31,.35,.094,5,.086,0xe4dfcf)
 B.section27(owner)
 for(let j=0;j<6;j++){
   let u=2.18+j*4.36
   slab(u,-1.988,5.82,4.39,4.06,1.06,0xe3e0ce,2)
   slab(u,.294,6.705,4.39,.372,.19,0xc2b7a3)
 }
 at([-805.5,158.46,.312]);slab(4.9,.366,6.674,10.14,.45,.15,0xc4b49c)
 B.section27()
}
function balconies(B){
 const {at,slab,bar,level}=B
 at([-237.47,532.36,2.790])
 for(let j=0;j<3;j++){
   let h=3.33+j*2.77
   level(0)
   slab(22.43,.829,h,44.7,1.75,.183,0xd3cb9b,2)
   slab(22.43,1.662,h+.07,44.7,.179,.873,0xdcc376,2)
   level(1)
   bar([.1,h+1.173,1.64],[44.75,h+1.173,1.64],.034,0xe5e2c9,5)
   for(let k=0;k<14;k++){
     let x=.21+k*3.42
     slab(x,1.65,h+.797,.061,.075,.403,0xf7efd6)
     if(k%3===0)slab(x,.78,h,.124,1.51,2.79,0xe2debc,2)
     level(2)
     if(k<13&&(k+2*j)%4===0){
       slab(x+1.76,1.4,h+.81,1.43,.37,.28,0xb26b48,2)
       for(let t=0;t<5;t++)slab(x+1.22+t*.29,1.4,h+1.084,.309,.34,.1+.186*rnd(k+t),t%2===0?0x51752f:0x6c8533)
     }
     level(1)
   }
 }
 level(0)
 for(let k=0;k<13;k++)slab(.31+k*3.65,1.25,-.12,.18,.19,3.53,0xc3c5af)
 for(let k of [5.9,34.2]){
   slab(k,1.91,2.77,4.81,2.4,.1,0xaf4037,1,.38)
   slab(k,3.06,2.56,4.81,.128,.282,0xb02d25,1)
 }
}
