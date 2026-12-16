import {ShapeUtils,Vector2} from 'three'
import {data,ground,pairs} from './layout.js'
import {byBuilding} from './retail.js'
import {facadeEdges} from './buildings.js'
import {parkBuilder15} from './parkBuilder15.js'
import {axis} from './reach17.js'

// Heights of the first slab in buildings.js' seeded block plans, in metres.
// Keep the existing entrances, street elevations and ground-floor windows.
const plinth=[3.167803,3.228585,3.341963,3.138421]
const walls=[0xf4d698,0xf5debb,0xe9cf97,0xf4e1b7]
const clay=[0xb76958,0xc47c61,0xc28364,0xb57061]
const glass=[0x435568,0x637682,0x405467,0x374554,0x768589,0x465461,0x384853]
const frame=0xf2efe5,metal=0x575f65,cap=0x73808b
const {hypot,round,max,min,PI,sin,cos}=Math
const onSite=(x,h,z)=>[x,h+ground(x,z),z]

export function createResavaFlats17(){
 const {root,quad,finish,level,section27}=parkBuilder15('Resava · stanovi na obali',{k:'flats17',x:-180,z:225,radius:77})
 for(const [id,x,z,flat,,floors] of data.buildings){
   const k=id-397301333
   if(k<0||k>=plinth.length)continue
   section27(id)
   // buildOne uses the taller 4.285 m base in buildings with assigned shops.
   const edges=facadeEdges({poly:pairs(flat)}),base=plinth[k]+(byBuilding.get(id)?.length?4.285-3.28:0),H=base+(floors-1)*3.07
   // The blocks lie outside the near-bank sampling grid. Find their axis
   // direction once, then select both offset wings of the first block.
   const d=([a,b])=>(a-x)**2+(b-z)**2
   const [u,v]=axis.reduce((a,b)=>d(a)<d(b)?a:b)
   const faces=e=>e.nx*(u-x)+e.nz*(v-z)>.84*hypot(u-x,v-z)
   const pitch=k===0?2.98:k===3?2.44:2.7
   // Mitred eaves and upper breaks share the footprint's reentrant corners.
   const ring=(r,h)=>edges.map(({a,nx,nz},i)=>{
     const prev=edges[(i+edges.length-1)%edges.length],s=r/(1+nx*prev.nx+nz*prev.nz)
     return onSite(a[0]+s*(nx+prev.nx),H+h,a[1]+s*(nz+prev.nz))
   })
   level(0)
   const soffit=ring(-.06,-.225),lower=ring(.53,-.225),eave=ring(.53,.03),top=ring(-1.44,pitch)
   const roof=0x434d58
   for(const ids of ShapeUtils.triangulateShape(top.map(([a,,b])=>new Vector2(a,b)),[]))
     quad(ids.map(j=>top[j]),0x555c62,2)
   for(const [i,e] of edges.entries()){
     const j=(i+1)%edges.length
     level(0)
     quad([soffit[i],soffit[j],lower[j],lower[i]],0xd2c7b9,2,.68,.8)
     quad([lower[i],lower[j],eave[j],eave[i]],0xddd8c9,2,.61)
     quad([eave[i],eave[j],top[j],top[i]],roof,2,.67)
     if(!faces(e))continue
     const p=(a,b,c)=>onSite(...e.p(a,b,c))
     const pane=(x,y,z,w,h,t,style=4,lo=.91,hi=1)=>quad([
       p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y+h,z),p(x-w/2,y+h,z)
     ],t,style,lo,hi)
     const side=(x,y,z,w,h,t)=>quad([p(x,y,z),p(x,y,z+w),p(x,y+h,z+w),p(x,y+h,z)],t,2,.62,.88)
     const board=(x,y,z,w,depth,t,shade=.88)=>quad([
       p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y,z+depth),p(x-w/2,y,z+depth)
     ],t,4,shade,shade)
     // Steep standing-seam metal roof with projecting triangular dormers.
     const n=max(1,round((e.len-1.5)/5.75)),stride=(e.len-1.5)/n
     level(1)
     for(let a=1.7;a<e.len-1.7;a+=.71){
       quad([p(a,H+.04,.565),p(a+.047,H+.04,.565),p(a+.047,H+pitch,-1.387),p(a,H+pitch,-1.387)],cap)
     }
     for(let b=0;b<n;b++){
       const cx=.75+(b+.5)*stride,y=H+.295,w=min(1.91,stride*.367),h=pitch-.57
       const front=(s,up,d)=>p(cx+s*w,y+up*h,d)
       level(0)
       for(const s of [-1,1]){
         quad([front(s,0,.48),front(0,1,.48),front(0,1,-1.38)],0x5e6b78,2)
         quad([front(s*1.025,-.025,.56),front(0,1.04,.56),front(0,.963,.56),front(s*.94,-.025,.56)],frame)
       }
       quad([front(-1,0,.467),front(1,0,.467),front(0,1,.467)],0x273341)
       pane(cx,y-.111,.554,w*2.14,.145,frame)
       level(1)
       for(let a=-3;a<=3;a++){
         const half=.123,t=1-Math.abs(a)*.25
         const L=a*.25-half,R=a*.25+half
         quad([front(L,.05,.51),front(R,.05,.51),front(R,.93-Math.abs(R),.51),front(L,.93-Math.abs(L),.51)],glass[(b+a+k+7)%glass.length])
         pane(cx+a*w*.25,y,.542,.047,h*max(.1,t-.042),frame)
       }
       pane(cx,y+h*.285,.554,w*1.42,.045,frame)
     }
     // The terrace block already has balconies at bays 1, 2, 7 and 9.
     // Its clear central bays take the new loggias, leaving those intact.
     const bays=round((e.len-.496)/(k===3?3.054:3.482)),span=(e.len-.572)/bays
     const groups=k===3?[[3,5],[5,7]]:bays<5?[[0,bays]]:[[0,3],[3,bays]]
     for(const [l,r] of groups){
       const left=.286+l*span+.15,right=.286+r*span-.15
       const width=right-left,c=(left+right)/2,zf=k===0?1.64:1.48
       level(0)
       pane(c,base-.07,.159,width,H-base-.15,walls[k],2,.8,1)
       for(const s of [-1,1])side(c+s*width/2,base-.065,-.035,.198,H-base-.16,walls[k])
       // Separate concrete slabs and a brown-red underside, visible from the quay.
       for(let f=1;f<floors;f++){
         const y=base+(f-1)*3.07,z=zf-.09
         level(0)
         board(c,y-.176,-.02,width,zf+.02,clay[k],.68)
         board(c,y+.11,-.02,width,zf+.02,0xd1c4ad)
         pane(c,y-.176,zf,width,.286,clay[k],2,.7)
         for(const s of [-1,1])side(c+s*width/2,y-.176,-.02,zf+.02,.286,clay[k])
         pane(c,y+.092,zf+.023,width,.058,0xe6dfd0)
         // Handrail and low metal skirt remain visible at all distances.
         pane(c,y+.148,z,width,.235,0x7e8585)
         pane(c,y+1.14,z,width,.074,metal)
         for(const s of [-1,1]){
           const end=c+s*(width*.5-.039)
           side(end,y+.13,.163,z-.163,.914,0xd0bca9)
           side(end,y+1.04,.17,z-.17,.14,metal)
         }
         level(1)
         const posts=Math.ceil(width/.87)
         for(let a=0;a<=posts;a++)pane(left+a*width/posts,y+.16,z+.031,.049,1.045,metal)
         for(let a=0;a<3;a++)pane(c,y+.535+a*.205,z,width,.038,metal)
         board(c,y+1.215,z-.066,width,.121,0xb6babe)
         level(2)
         for(let a=1;a<posts*3;a++)if(a%3)pane(left+a*width/(posts*3),y+.363,z+.015,.026,.784,metal)
         for(let b=l;b<r;b++){
           const seed=k*47+b*11+f*7+i*3,dir=(b+k)%2===0?1:-1
           const x=.286+(b+.5)*span,size=min(span-.6,2.42),door=x-dir*(size*.5-.477)
           const pair=x+dir*.417
           level(0)
           pane(x,y+.882,.215,size,1.625,frame)
           pane(door,y+.11,.218,.876,.774,frame)
           pane(door,y+.19,.245,.756,2.233,glass[seed%7],4,.56,1)
           pane(pair,y+.97,.245,size-.99,1.453,glass[(seed+1)%7],4,.45,1.08)
           level(1)
           pane(pair,y+.97,.278,.052,1.453,frame)
           pane(door,y+.822,.278,.77,.068,frame)
           if(seed%5<2){
             const shade=.26+.146*(seed%8)
             pane(pair,y+2.426-shade,.31,size-.954,shade,seed%2?0xb5ae9f:0xf1ece1,2,.74,.96)
             pane(pair,y+2.406-shade,.326,size-.95,.04,metal)
           }
           if(seed%5===0||seed%11===1){
             // Compressor casing, recessed fan and grille.
             const v=pair+dir*.11,Y=y+.352
             pane(v,Y,.672,.805,.53,0xeceae2)
             board(v,Y+.53,.163,.805,.509,0xf9f6ea)
             for(const sideX of [-.402,.402])side(v+sideX,Y,.163,.509,.53,0xe4ded0)
             level(2)
             const ring=a=>p(v-.095+.201*cos(a),Y+.27+.201*sin(a),.704)
             for(let t=0;t<10;t++)quad([ring(t*PI/5),ring((t+1)*PI/5),p(v-.095,Y+.27,.704)],metal)
             for(let t=0;t<5;t++)pane(v-.095,Y+.112+t*.071,.723,.396,.021,0xdddcd7)
             pane(v+.259,Y+.393,.705,.127,.044,0x506b8f)
           }
         }
       }
     }
   }
 }
 finish('Potkrovlja i lođe prema Resavi',true)
 return root
}

