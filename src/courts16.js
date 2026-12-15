import * as T from 'three'
import {parkBuilder15,solid} from './parkBuilder15.js'
import {courtPoint16 as W,courtSite16 as origin} from './courtSite16.js'
import {surface16} from './courtSurface16.js'

const {PI,cos,sin}=Math
const white=0xf6f6ef,aluminium=0xa0a9ac,steel=0x555e63,black=0x232829,green=0x295641,
 wood=0x75452a,slats=0x855138,iron=0x343d3c,red=0xc0212c,wine=0x90313c
const H=.111
const lights=[-13.72,13.72].flatMap(x=>[-11.85,22.46,40.38].map(z=>[x,z]))
const goals=[[-19.865,-1],[19.865,1]]
const hoops=[[-14.15,-1],[14.75,1]]
const gyms=[-10.9,-8.1,-5.1,-2.6,.05]
const turfX=-42.6
const doors=[[-11.37,20.1],[11.37,20.1]]
const courts=[30.82,51.56]
const barriers=[
 // A divider isolates the ball games. The lanes on either side stay open.
 [0,21.98,23.38,.095,4.7],
 // Open entrances to both green practice courts alongside the school.
 [26.95,27,.12,10,4.15],[26.95,37.1,.12,4.9,4.15],
 [50.25,30.82,.12,17.3,4.15],[38.6,22,23.4,.12,4.15],[38.6,39.52,23.4,.12,4.15],
 [26.95,47.4,.12,6.63,4.15],[26.95,56.2,.12,5.55,4.15],
 [49.7,51.53,.12,14.42,4.15],[38.33,44.05,22.8,.12,4.15],[38.33,58.83,22.8,.12,4.15]
]
// Steps face +u, towards the pitch from the river bank. Leave an aisle
// alongside the timber boards and clearance to the curving quay wall.
const standX=-57.7,bleachers=[26.1,36.8,47.5]
const screen=(u,v,w,d,h)=>solid(origin,u,v,w,d,h)
export const courtBlocks16=[
 ...lights.map(([u,v])=>screen(u,v,.37,.37,9.6)),
 ...hoops.map(([u,s])=>screen(u+s*.27,32.3,1.13,1.5,2.62)),
 ...goals.map(([v,s])=>screen(0,v+.57*s,3.16,1.23,2.1)),
 ...barriers.map(p=>screen(...p)),
 ...courts.flatMap(v=>[screen(38.42,v,.115,11.14,2.34)]),
 screen(turfX-11.55,32,.15,42.9,2.1),
 ...doors.map(([y,p])=>screen(turfX+11.55,32+y,.15,p,2.1)),
 ...[-1,1].flatMap(s=>[screen(turfX,32+s*21.42,23.1,.13,2.34),screen(turfX,32+s*20.85,3.14,1.1,2.12)]),
 ...bleachers.map(v=>screen(standX,v,4.06,9.72,2.92)),
 ...gyms.map(v=>screen(-25.3,v,1.78,1.65,1.65))
]

// All ball nets share an alpha-tested mesh. Mipmaps remove the wire at long range.
function netting(root){
 let p=[],uv=[],col=[],idx=[]
 function mesh(points,w,d,c,step=.12){
   const a=p.length/3,tint=new T.Color(c)
   for(let i=0;i<4;i++){
     p.push(...points[i]);uv.push(i===0||i===3?0:w/step,i<2?0:d/step)
     col.push(tint.r,tint.g,tint.b)
   }
   idx.push(a,a+1,a+2,a,a+2,a+3)
 }
 function finish(){
   const geo=new T.BufferGeometry()
   for(const [key,array,n] of [['position',p,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
   geo.userData.stops=[idx.length,idx.length,idx.length]
   const pixels=new Uint8Array(32*32*4)
   for(let i=0;i<1024;i++)pixels.set([255,255,255,i%32<2||i<64?255:0],i*4)
   const tex=new T.DataTexture(pixels,32,32)
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.235}))
   m.name='Mreže golova, pregrada i zelene ograde';root.add(m)
 }
 return {mesh,finish}
}

export function createCourts16(){
 const [x,z]=W(-1.5,15)
 const {root,at,point,slab,bar,paving,floorPoint,quad,finish,level}=parkBuilder15(
   'OŠ Jovan Jovanović Zmaj · sportski tereni',{k:'courts16',x,z,radius:76})
 root.add(surface16())
 const nets=netting(root)
 const post=(u,v,y,height,d,c)=>slab(u,v,y,d,d,height,c)
 const net=(p,q,r,s,w,h,c=white,d)=>nets.mesh([point(...p),point(...q),point(...r),point(...s)],w,h,c,d)
 const concrete=0xc3bfb2
 // Floodlights, ribbed galvanized shoes and rectangular heads in a horizontal row.
 for(const [u,v] of lights){
   at(origin,u,v)
   level(0)
   post(0,0,.04,.26,.39,concrete)
   bar([0,.22,0],[0,9.17,0],.081,aluminium)
   slab(0,0,9.07,.154,2.96,.095,steel)
   for(let i=-2;i<=2;i++){
     const sign=Math.sign(u)
     slab(0,i*.63,9.18,.31,.476,.32,steel)
     level(1)
     slab(-sign*.162,i*.63,9.187,.037,.43,.267,0xd4dcdb)
     level(2)
     slab(0,i*.63,9.1,.057,.056,.19,black)
     slab(-sign*.186,i*.63,9.2,.025,.386,.181,0xf7f7ec)
     level(0)
   }
   level(1)
   slab(0,0,.29,.34,.34,.05,steel)
   for(const s of [-1,1])for(const t of [-1,1]){
     quad([point(s*.13,.34,t*.13),point(0,.34,0),point(0,.96,0)],aluminium)
     level(2);post(s*.14,t*.14,.337,.04,.036,steel);level(1)
   }
 }
 function hoop(u,v){
   slab(u,v+.074,2.93,1.806,.087,1.05,white)
   level(1)
   for(const s of [-1,1]){
     slab(u+s*.875,v+.021,2.962,.041,.024,.98,iron)
     slab(u,v+.021,3.448+s*.489,1.787,.024,.035,iron)
     slab(u+.287*s,v+.021,3.198,.036,.031,.434,red)
     slab(u,v+.021,3.424+s*.214,.608,.031,.037,red)
   }
   slab(u,v-.088,3.122,.222,.206,.048,red)
   const edge=(a,depth=.0)=>[u+cos(a)*(.233-depth*.213),3.147-depth,v-.335+sin(a)*(.233-depth*.213)]
   for(let i=0;i<16;i++){
     const t=PI*i/8,k=PI/8
     bar(edge(t),edge(t+k),.019,red,4)
     level(2)
     for(const j of [-1,1])quad([point(...edge(t)),point(...edge(t+.051)),point(...edge(t+k*j+.041,.39)),point(...edge(t+k*j,.39))],white)
     level(1)
   }
 }
 // Mobile steel hoops with a triangulated boom, black wheels, lined boards and nets.
 for(const [u,s] of hoops){
   at(origin,u,32.3,-s*PI/2);level(0)
   slab(0,-.27,.245,1.54,1.11,.094,white)
   slab(0,-.64,.34,1.28,.35,.28,white)
   for(let sign of [-1,1]){
     bar([sign*.646,.313,-.6],[sign*.357,2.452,-.37],.055,white)
     bar([sign*.37,2.433,-.37],[sign*.39,3.63,1.24],.045,white)
     bar([sign*.37,2.431,-.37],[sign*.39,3.03,1.24],.043,white)
     level(1)
     bar([sign*.64,.32,.239],[sign*.36,2.425,-.37],.039,white)
     for(const w of [-.605,.117])bar([sign*.61,.191,w],[sign*.724,.191,w],.099,iron,7)
     for(let j=1;j<4;j++)bar([sign*.374,2.43+.15*j,-.37+.4*j],[sign*.374,2.43+.3*j,-.37+.4*j],.023,white)
     level(0)
   }
   // In this local frame +v points towards play. Reverse the board, rim towards centre.
   at(origin,u,32.3,s*PI/2)
   hoop(0,-1.246)
 }
 // White mesh and alternating stripes on the handball goals.
 function goal(stripes){
   level(0)
   for(let sign of [-1,1]){
     const u=1.536*sign
     post(u,0,H,2.09,.085,white)
     bar([u,.145,0],[u,.145,1.11],.03,aluminium)
     bar([u,2.157,0],[u,2.157,.79],.03,aluminium)
     bar([u,2.157,.79],[u,.145,1.11],.029,aluminium)
     net([u,.143,0],[u,.143,1.11],[u,2.148,.79],[u,2.148,0],1.09,2)
     if(stripes){
       level(1)
       for(let j=0;j<5;j++)post(u,0,.157+j*.42,.208,.091,red)
       level(0)
     }
   }
   slab(0,0,2.108,3.15,.09,.095,white)
   slab(0,1.11,.117,3.12,.081,.076,aluminium)
   if(stripes){
     level(1)
     for(let j=-3;j<=3;j++)slab(.418*j,0,2.105,.208,.098,.103,red)
   }
   net([-1.53,.148,1.11],[1.53,.148,1.11],[1.53,2.15,.79],[-1.53,2.15,.79],3.08,2.04)
   net([-1.53,2.15,.79],[1.53,2.15,.79],[1.53,2.15,0],[-1.53,2.15,0],3.08,.81)
 }
 for(const [v,s] of goals){at(origin,0,v,s<0?PI:0);goal(true)}

 // Dark mesh ball stop between the courts. Green welded panels enclose the two practice areas.
 for(const [u,v,w,d,h] of barriers){
   const span=Math.max(w,d),n=Math.ceil(span/3.3),divider=u===0
   at(origin,u,v,w<d?PI/2:0)
   level(0)
   const color=divider?iron:green
   for(let i=0;i<=n;i++)post(span*(i/n-.5),0,.07,h,.074,color)
   const side=span*.5
   slab(0,0,h+.06,span,.045,.056,color)
   level(1);slab(0,0,.178,span,.05,.055,color)
   net([-side,.178,0],[side,.178,0],[side,h+.077,0],[-side,h+.077,0],span,h,color,divider?.133:.115)
 }
 for(const v of courts){
   at(origin,38.42,v)
   level(0)
   for(let s of [-1,1])bar([0,.07,s*5.49],[0,2.57,s*5.49],.056,green)
   slab(0,0,2.431,.038,10.97,.076,white)
   level(1);slab(0,0,1.456,.027,10.92,.035,white)
   net([0,1.47,-5.38],[0,1.47,5.38],[0,2.432,5.38],[0,2.432,-5.38],10.76,.98,iron,.092)
 }
 // Futsal cage. Horizontal timber boards, two open gates and stepped gable ends.
 function boards(u,w,h){
   const count=Math.round(h/.215)
   level(0)
   const n=Math.ceil(w/2.75)
   for(let i=0;i<=n;i++)post(u+w*(i/n-.5),0,.11,h+.09,.103,iron)
   for(let i=0;i<count;i++){
      const y=.132+i*h/count,t=h/count-.032
      const pts=(z)=>[point(u-w*.5,y,z),point(u+w*.5,y,z),point(u+w*.5,y+t,z),point(u-w*.5,y+t,z)]
      quad(pts(.01),i%3===1?slats:wood,1,.64)
      level(2)
      quad([point(u-w*.5,y+t,-.044),point(u+w*.5,y+t,-.044),point(u+w*.5,y+t,.044),point(u-w*.5,y+t,.044)],slats,1)
      level(0)
   }
   slab(u,0,h+.11,w,.124,.036,black)
 }
 for(const s of [-1,1]){
   at(origin,turfX,32+s*20.25,s<0?PI:0)
   goal(false)
   at(origin,turfX,32+s*21.42,s<0?PI:0)
   for(const t of [-1,1]){
     boards(3.31*t,3.46,2.59)
     boards(6.53*t,2.96,2.17)
     boards(9.78*t,3.51,1.3)
   }
   for(let j=0;j<9;j++){
     const y=2.269+j*.212,b=5.04-.377*j
     quad([point(-b,y,0),point(b,y,0),point(b,y+.184,0),point(-b,y+.184,0)],wood,1,.67)
   }
   for(const t of [-1,1]){post(t*1.569,0,.1,3.83,.107,black);bar([t*4.96,2.61,0],[t*1.56,4.048,0],.053,black)}
   hoop(0,-.107)
 }
 at(origin,turfX-11.55,32,PI/2)
 boards(0,42.88,1.31)
 for(const [v,length] of doors){
   at(origin,turfX+11.55,32+v,PI/2)
   boards(0,length,1.31)
 }
 // A short paved approach meets the central opening in the timber wall.
 // Follow the excavated grade one course at a time, flush at either end.
 at(origin);level(0)
 const edge=v=>-22.7-.84*(v-14.73)/(38.83-14.73)
 const toGate=(t,v)=>floorPoint(edge(v)*(1-t)-30.88*t,v,.111+.006*t)
 for(let i=0;i<12;i++)for(let j=0;j<4;j++){
   const a=i/12,b=(i+1)/12,v=30.8+.6*j
   quad([toGate(a,v),toGate(b,v),toGate(b,v+.6),toGate(a,v+.6)],j===0||j===3?0xa6a69f:0xd5d1c6,0)
 }
 // Base each block on the playing surface datum. Extend the footings
 // down into the slope, keeping the adjacent riverside path unchanged.
 for(const v of bleachers){
   at(origin,turfX,v)
   const offset=standX-turfX
   for(let i=0;i<5;i++){
     const x=offset+1.616-i*.8,h=.565+i*.333
     level(0)
     slab(x,0,-.72,.808,9.72,h+.72,concrete,2)
     slab(x+.157,0,h,.487,9.72,.078,slats,1)
     level(1)
     for(const k of [-1,1])slab(x+.167+.074*k,0,h+.078,.017,9.725,.007,iron)
   }
   for(const s of [-1,1]){
      level(1)
      bar([offset+1.8,1.348,s*4.8],[offset-1.866,2.878,s*4.8],.038,steel)
      for(const i of [0,2,4])post(offset+1.638-.812*i,s*4.8,.08,1.312+.33*i,.057,steel)
   }
   level(0)
   slab(offset-1.894,0,2.882,.072,9.7,.064,iron)
   level(1)
   for(let j=-3;j<=3;j++)post(offset-1.894,1.6*j,1.94,.962,.053,iron)
 }
 // Compact outdoor gym with burgundy steel equipment and timber seats.
 const trim=0xb97d50
 at(origin)
 level(0)
 for(let i=0;i<8;i++)for(let j=0;j<3;j++)paving(-26.93+j*1.08,-12.6+i*1.786,1.08,1.786,.121,0xc6b399,0)
 for(const [i,v] of gyms.entries()){
   at(origin,-25.3,v)
   level(0)
   const tube=(x1,y1,z1,x2,y2,z2,r=.038,c=wine)=>bar([x1,y1,z1],[x2,y2,z2],r,c,5)
   if(i===0){
     for(let s of [-1,1])tube(0,.028,s*.701,0,2.174,s*.701,.06)
     for(let j=0;j<7;j++)tube(0,.472+.28*j,-.701,0,.472+.28*j,.701)
   }else if(i===1||i===4){
     for(let s of [-1,1]){
       const x=s*.295
       tube(x,.026,-.587,x,i===1?.41:.68,.587,.045)
       tube(x,0,.575,x,1.12,.575,.046)
       tube(x-.119,1.09,.55,x+.119,1.09,.55)
     }
     for(let j=0;j<7;j++)slab(0,-.52+.15*j,.22+.038*j,.72,.129,.071,trim,1)
   }else{
     tube(0,.045,0,0,1.87,0,.068)
     for(let s of [-1,1]){
       tube(0,1.76,0,.59*s,1.76,0,.054)
       tube(.59*s,1.76,0,.455*s,.93,0)
       tube(.455*s,.93,-.267,.455*s,.93,.267,.028,iron)
       tube(0,.286,0,.683*s,.286,0,.044)
       tube(.683*s,.286,0,.683*s,.538,0)
       slab(.683*s,0,.512,.374,.365,.054,trim,1)
       if(i===3)slab(.836*s,0,.522,.041,.39,.4,wine)
     }
   }
 }
 finish('Koševi, rasveta, golovi, tribine, ograde i vežbalište',true)
 nets.finish()
 root.updateMatrixWorld(true)
 return root
}
