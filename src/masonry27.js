import * as T from 'three'
import {inside27} from './cityIndex27.js'
import {pile27} from './pile27.js'
import {heapCache27} from './heapCache27.js'
import chips from '../data/chips27.bin'
import {finish27} from './finish27.js'

const {sin,cos,atan2,sqrt,hypot,abs,min,max,floor,PI}=Math
const tau=PI*2
const plasters=[0xe4c6a0,0xcbb6a0,0xc4aba0,0xefe4c7,0xb89c8d,0xe3be8d,0xd7bb89,0xdbcdaf]
const sites={kiosk:0x343939,dinoGate:0x907360,pump4:0x92989c}
const ash=0x50433d,brick=0x9d513a,terracotta=0xb1583f,rebar=0x614338
const stone=[0x9b897d,0x6f615a,0xcebbaa,0x827468,0x594c46,0x9b9388,0xb2a696]
const pick=(a,t)=>a[floor(t*a.length)]
export function rand27(seed){
 let k=seed|0
 return ()=>{
   k=(Math.imul(k,1664525)+1013904223)>>>0
   return k/4294967296
 }
}
function property(a,hit,at,part,rand,budget){
 const {f,h,id,key}=a
 const finish=finish27(a)
 const plaster=finish?.color??sites[key]??plasters[id&7]
 const wall=finish?.brick?brick:h>9?stone[5]:brick
 const tile=finish?.roof==='clay'?terracotta:finish?.roof==='metal'?0x6c7881:0xa79f94
 const edges=[]
 let perimeter=0
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
   const dx=f[i]-f[j],dz=f[i+1]-f[j+1],length=hypot(dx,dz)
   if(length<.21)continue
   const u=dx/length,v=dz/length
   edges.push({x:f[j],z:f[j+1],u,v,length,angle:atan2(-v,u),start:perimeter})
   perimeter+=length
 }
 if(!edges.length)return
 // Interrupted exterior walls follow the original footprint and turn with it.
 // Split lengths along a perimeter budget so long industrial halls stay cheap.
 const n=min(26,max(4,Math.round(perimeter/1.9)))
 const scale=min(1.35,.43+h*.067)
 const span=perimeter/n
 let edge=0
 for(let i=0;i<n;i++){
   const u=(i+.31)*span
   while(edge+1<edges.length&&u>=edges[edge+1].start)edge++
   const e=edges[edge],k=min(e.length-.05,max(.05,u-e.start))
   const length=min(4.3,span*.91,max(.41,min(k,e.length-k)*1.92))
   const x=e.x+e.u*k,z=e.z+e.v*k
   const sign=inside27(f,x-e.v*.13,z+e.u*.13)?1:-1
   const nx=-e.v*sign,nz=e.u*sign
   const d=hypot(x-hit.x,z-hit.z)
   const away=min(1,d/(min(8,perimeter*.12)+1.35))
   const y=at(x,z),high=.09+away*scale*(.22+rand()**1.42*1.61)
   const a0=e.angle+(rand()-.5)*.11,lean=(.08+rand()*.25)*sign
   const add=(u,Y,v,w,b,t,col,rx=lean,rz=0)=>part(x+u*e.u+v*nx,y+Y,z+u*e.v+v*nz,w,b,t,col,rx,a0,rz)
   add(0,high*.43,.17,length,high,.39,rand()<.34?wall:plaster,lean,(rand()-.5)*.185)
   if(high<.61)continue
   add(-.19*length,high*.92,.24,length*.55,.24+rand()*.33,.34,wall,lean*.6,(rand()-.5)*.45)
   if(i%4===0&&high>.81&&length>.87){
     // A bent window opening. Two jambs and a torn lintel, still attached.
     add(.14*length,high+.04,.15,.81*length,.074,.28,0x60524c)
     add(-.235*length,high+.52,.15,.096,1.07,.21,ash,.08,.17)
     add(.52*length,high+.34,.18,.095,.76,.2,ash,.12,-.07)
     add(.105*length,high+.9,.21,.8*length,.081,.21,0x98795b,.09,-.23)
   }else{
     add(.3*length,high+.13,.25,.043,.74,.046,rebar,.32,.18)
     add(.22*length,high+.071,.23,.042,.56,.044,rebar,.16,-.22)
   }
 }
 // Fractured floors, roof tiles, window panes and exposed rafters. Shape,
 // height, colors and the opening in the wall are all parcel-specific.
 const area=max(2,a.w*a.d),size=min(3.61,max(.36,sqrt(area)*.119))
 for(let i=0;i<budget*4;i++){
   const x=a.l+rand()*a.w,z=a.t+rand()*a.d
   if(!inside27(f,x,z))continue
   const y=at(x,z)+pile27(a,x,z),r=rand()
   const angle=a.a+(rand()-.5)*.9+(i%2)*PI/2
   if(i%9===0&&size>.71){
     const length=size*(.55+rand()*.8)
     const tint=tile
     const tilt=(rand()-.5)*.58
     if(!part(x,y+.16,z,length,.24,min(2.54,size*.61),tint,.04,angle,tilt))break
     part(x,y+.31,z,length*.92,.085,.116,h>9?rebar:0x624032,.05,angle,tilt)
     part(x+.11,y+.32,z+.15,.058,.089,size*.67,ash,.1,angle,.15)
     continue
   }
   const L=min(1.72,size)*(.12+r*.71)
   const dy=(.21+rand()*.49)*L
   const tint=rand()<.55?pick(stone,rand()):pick([brick,plaster,wall,0x637072,tile,ash,plaster],rand())
   if(!part(x,y+dy*.33,z,L*(.75+rand()*.87),dy,L*(.34+rand()*.61),
     tint,(rand()-.5)*.91,rand()*tau,(rand()-.5)*.84))break
 }
}

function fountain(a,at,part,rand){
 const radius=a.key==='jet'?1.78:4.61
 for(let j=0;j<24;j++){
   const t=j*PI/12,r=radius*(.91+.08*rand()),x=a.x+sin(t)*r,z=a.z+cos(t)*r
   part(x,at(x,z)+.085,z,.234*r,.22+rand()*.18,.36,j%4?0xc1b7a6:0x73695e,(rand()-.5)*.44,t,rand()*.31)
 }
}

// Always retain the same large wall sections and roof slabs. A more
// distant observer sees fewer small pieces of the very same collapse.
export function select27(full,budget){
 if(full.length<=budget)return full
 const coarse=[],detail=[]
 for(const p of full){
   if(p.grain&&p.w*p.h*p.d>.14)coarse.push(p)
   else detail.push(p)
 }
 if(coarse.length>=budget)return coarse.slice(0,budget)
 return coarse.concat(detail.slice(0,budget-coarse.length))
}
export function debris27(a,hit,at,statue,budget){
 if(!a.kind&&budget<207)return select27(debris27(a,hit,at,statue,207),budget)
 const chunks=[],rand=rand27(Math.imul(a.id+3,1729)+floor((hit.x+hit.z)*51))
 function part(x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
   if(chunks.length>=budget)return false
   const phase=rand(),dist=hypot(x-hit.x,z-hit.z)
   const stone=a.kind===1
   const local=dist<min(4.79,1.8+a.h*.18)
   const lift=local?.22+max(.16,hit.y)*(.56+.67*rand()):min(14,a.h)*(.19+.71*rand())
   const high=max(y+.09,at(x,z)+lift)
   const delay=(local?.009+phase*.16:.23+phase*.49+min(.34,dist*.016))*(stone?.65:1)
   const fall=min(1.56,sqrt((high-y)/8.4)+.19)
   const mix=local?.78+rand()*.2:rand()*.078
   const lateral=(rand()-.5)*(stone?1.7:2.8)
   const grain=a.kind!==2&&min(w,h,d)>.112&&(!stone||max(w,h,d)<.58)?1+phase:0
   chunks.push({x,y,z,w,h,d,color,rx,ry,rz,high,delay,fall,grain,
     ox:x+(hit.x-x)*mix,oz:z+(hit.z-z)*mix,spin:(phase-.5)*5.9,
     sx:lateral,sz:(rand()-.5)*2.1,arc:local?1.6*rand()+.69:.51*rand()})
   return true
 }
 if(a.kind===1){
   if(!statue(a,part,at,hit))fountain(a,at,part,rand)
   const r=min(3.82,1.01+a.h*.23)
   for(let i=0;i<35;i++){
     const angle=rand()*tau,s=rand()*r+.43,x=a.x+sin(angle)*s,z=a.z+cos(angle)*s
     const w=.12+.38*rand()
     part(x,at(x,z)+.1*w,z,w*1.2,w*.76,w*.79,a.key==='kolo'?0xefe9de:pick(stone,rand()),rand(),rand()*6.28,rand())
   }
 }else if(!a.kind){
   if(a.annexes?.length){
     // Give the collapsed portico, forecourt and detached wings a share.
     const f=a.annexes
     for(let i=0;i<floor(budget*.17);i++){
       const b=f[i%f.length],u=rand()-.5,v=rand()-.5
       const x=b.x+u*min(b.w,b.d),z=b.z+v*min(b.w,b.d)
       if(inside27(a.f,x,z)||!inside27(b.f,x,z))continue
       part(x,at(x,z)+.14,z,.33+rand()*min(3,b.w),.3,.26+rand()*.9,pick(stone,rand()),.25,b.a,.13)
     }
   }
   property(a,hit,at,part,rand,budget)
 }else{
   for(let i=0;i<12;i++){
     const t=i*tau/12,s=1.45+rand()*1.64,x=a.x+sin(t)*s,z=a.z+cos(t)*s
     part(x,at(x,z)+.066,z,.12+rand()*.28,.12,.15,i%3?0x383032:0x766660,.18,rand()*tau,.19)
   }
 }
 return chunks
}

export function drop27(chunks,age,part){
 for(const p of chunks){
   if(age<p.delay)continue
   const dt=age-p.delay
   if(dt>=p.fall+.32){
     part(p.x,p.y,p.z,p.w,p.h,p.d,p.color,p.rx,p.ry,p.rz,p.grain)
     continue
   }
   const stage=min(1,dt/p.fall),back=1-stage,arc=stage*back*4
   const bounce=max(0,dt-p.fall)
   const offset=(p.high-p.y)*(1-stage*stage)+p.arc*arc+bounce*(1.46-bounce*4.56)
   part(p.x+(p.ox-p.x)*back+p.sx*arc,p.y+offset,p.z+(p.oz-p.z)*back+p.sz*arc,
     p.w,p.h,p.d,p.color,p.rx+p.spin*back,p.ry+back*1.89,p.rz-p.spin*back*.51,p.grain)
 }
}

// One bounded mesh underneath the chunks, tessellated along the original
// footprint. The GPU grows it as sections fall, no CPU rebuild while moving.
export function heaps27(root,flow,at){
 // Reserve the far foundations even if the nearest seven piles are huge.
 const limit=28080,geometry=new T.BufferGeometry()
 function attr(name,size){
   const a=new T.BufferAttribute(new Float32Array(limit*size),size)
   a.setUsage(T.DynamicDrawUsage)
   geometry.setAttribute(name,a)
   return a
 }
 const p=attr('position',3),n=attr('normal',3),c=attr('color',3),start=attr('fall27',2)
 const progress={value:0}
 const rock=new T.DataTexture(chips,256,256,T.RGFormat)
 rock.wrapS=rock.wrapT=T.RepeatWrapping
 rock.magFilter=T.LinearFilter;rock.minFilter=T.LinearMipmapLinearFilter
 rock.generateMipmaps=true;rock.needsUpdate=true
 const m=new T.MeshStandardMaterial({roughness:.99,vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
   s.uniforms.clock27=progress;s.uniforms.flow27={value:flow};s.uniforms.rock27={value:rock}
   s.vertexShader='uniform float clock27;attribute vec2 fall27;varying vec2 grain27;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     transformed.y+=fall27.x*smoothstep(.23,1.03,clock27-fall27.y);
     grain27=position.xz*.22;
   `)
   s.fragmentShader='uniform sampler2D flow27;uniform sampler2D rock27;varying vec2 grain27;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec4 grit=texture2D(flow27,grain27*.71);
     vec2 stoneA=texture2D(rock27,grain27).rg;
     vec2 stoneB=texture2D(rock27,mat2(.59,.92,-.92,.59)*grain27*1.76).rg;
     vec2 chip=mix(stoneA,stoneB,smoothstep(.25,.71,grit.r));
     vec3 pigment=mix(vec3(.73,.88,.99),vec3(1.12,1.,.91),smoothstep(.24,.59,chip.g));
     pigment=mix(pigment,vec3(1.93,.81,.47),smoothstep(.68,.95,chip.g));
     float ao=.62+.55*grit.y+.25*grit.a;
     diffuseColor.rgb*=pigment*pow(chip.x*2.22,1.56)*ao;
   `)
 }
 const mesh=new T.Mesh(geometry,m)
 mesh.name='Ležište ruševina';mesh.frustumCulled=false;mesh.receiveShadow=true
 mesh.visible=false;geometry.setDrawRange(0,0)
 root.add(mesh)
 const tint=new T.Color(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3()
 const moundColor=new T.Color(0x93837a),edgeColor=new T.Color(0x6c5a50)
 const chipColors=[0xc0b6aa,0x665951,0xd8beaa,0x9e5441,0x605856].map(rgb=>new T.Color(rgb))
 const chipCorners=[-1,1,1,1,.78,-1,-.96,-.7,.07,.4,-.47,-.24]
 const chipFaces=[0,1,4,1,2,4,2,5,4,2,3,5,3,0,5,0,4,5]
 const corners=Array.from({length:6},()=>[0,0,0])
 const cache=heapCache27(limit,[p,n,c,start])
 let cursor=0,gravel=0,gravelCap=830,budgets
 const full=[1728,768,303],dense=[1152,480,183]
 function begin(number=0){
   cache.begin()
   cursor=gravel=0
   budgets=number>16?dense:full
   const near=min(number,7),mid=min(9,number-near)
   const reserved=near*(budgets[0]+432)+mid*(budgets[1]+198)+(number-near-mid)*budgets[2]
   gravelCap=max(0,min(830,floor((limit-reserved)/18)))
 }
 function add(a,tier,born){
   if(a.kind||cursor>=limit-3)return
   // A lot has three mesh levels and a separate gravel stream. Leave
   // room for both budget profiles when the number of nearby lots changes.
   const base=a.id*8+(budgets===dense?1:0),key=base+2*tier
   const room=min(limit-cursor,budgets[tier]+(tier===0?432:tier===1?198:0))
   let slab=cache.get(key,a,born)
   if(slab&&slab.room===room)cursor+=cache.copy(slab,cursor)
   else{
     const from=cursor,draws=foundation(a,tier,born)
     slab=cache.remember(key,a,born,from,cursor)
     slab.draws=draws;slab.room=room
   }
   if(tier!==0||gravel>=gravelCap)return
   const count=min(gravelCap-gravel,floor(38+a.w*a.d*.59),336)
   let stones=cache.get(base+6,a,born)
   if(stones&&stones.request>=count&&stones.draws===slab.draws){
     // Each accepted stone costs 18 vertices. A narrow or concave lot
     // can reject some of the original 2*count attempts. Keep that exact
     // prefix, even when the preceding lot now takes a different share.
     let n=min(count,stones.count/18,floor((limit-cursor)/18))
     while(n>0&&stones.attempt[n-1]>=count*2)n--
     cursor+=cache.copy(stones,cursor,n*18)
     gravel+=n
   }else{
     const from=cursor,attempt=new Uint16Array(count)
     scatter(a,born,count,slab.draws,attempt)
     stones=cache.remember(base+6,a,born,from,cursor)
     stones.request=min(count,floor((limit-from)/18))
     stones.draws=slab.draws
     stones.attempt=attempt
   }
 }
 function foundation(a,tier,born){
   const rand=rand27(a.id*431+7)
   const raw=[]
   for(let i=0;i<a.f.length;i+=2)raw.push(new T.Vector2(a.f[i],a.f[i+1]))
   const triangles=T.ShapeUtils.triangulateShape(raw,[])
   const budget=budgets[tier]
   const cap=min(limit,cursor+budget)
   // Neighbouring triangles have identical endpoints. Reuse the midpoint
   // on each shared edge without quantizing the coordinates of the lot.
   let serial=0
   const height=(u,v)=>[u,at(u,v)+.044,v,pile27(a,u,v),serial++]
   const edges=new Map()
   const mid=(u,v)=>{
     const key=min(u[4],v[4])*65536+max(u[4],v[4])
     let point=edges.get(key)
     if(!point){
       point=height((u[0]+v[0])*.5,(u[2]+v[2])*.5)
       edges.set(key,point)
     }
     return point
   }
   const vertex=(v,color)=>{
     p.setXYZ(cursor,v[0],v[1],v[2])
     start.setXY(cursor,v[3],born)
     c.setXYZ(cursor,color.r,color.g,color.b)
     n.setXYZ(cursor,va.x,va.y,va.z)
     cursor++
   }
   function triangle(A,B,C,depth){
     if(cursor+3>cap)return
     if(depth){
       const u=mid(A,B),v=mid(B,C),w=mid(C,A)
       triangle(A,u,w,depth-1);triangle(u,B,v,depth-1);triangle(w,v,C,depth-1);triangle(u,v,w,depth-1)
     }else{
       va.set(A[0],A[1]+A[3],A[2])
       vb.set(B[0],B[1]+B[3],B[2]).sub(va)
       vc.set(C[0],C[1]+C[3],C[2]).sub(va)
       va.crossVectors(vb,vc).normalize()
       const col=tint.copy(moundColor).multiplyScalar(.93+rand()*.09)
       vertex(A,col);vertex(B,col);vertex(C,col)
     }
   }
   const depth=max(0,min(tier===0?4:3,floor(Math.log(max(1,(cap-cursor)/(3*triangles.length)))/Math.log(4))))
   const from=cursor
   const points=raw.map(q=>height(q.x,q.y))
   for(const [u,v,w] of triangles)triangle(points[u],points[w],points[v],depth)
   const draws=(cursor-from)/3
   // A dark broken skirt joins the raised heap to a sloping lawn or
   // pavement. Use the same fall clock, material and draw call as the pile.
   if(tier!==2){
     const count=tier?33:72,skirt=rand27(a.id*277+11)
     let length=0
     for(let i=0;i<raw.length;i++)length+=raw[i].distanceTo(raw[(i+1)%raw.length])
     const cuts=min(count,max(raw.length,Math.ceil(length*.96)))
     const contact=(x,z)=>{
       const r=(.31+skirt()*.69)/max(1,hypot(x-a.x,z-a.z))
       const u=x+(x-a.x)*r,v=z+(z-a.z)*r
       return [[x,at(x,z)-.15,z,.195],[u,at(u,v)-.29,v,.14+skirt()*.14]]
     }
     let prev=contact(raw[0].x,raw[0].y),first=prev,last=0
     function border(A,B,C){
       va.set(A[0],A[1]+A[3],A[2])
       vb.set(B[0],B[1]+B[3],B[2]).sub(va)
       vc.set(C[0],C[1]+C[3],C[2]).sub(va)
       va.crossVectors(vb,vc).normalize()
       const col=tint.copy(edgeColor).multiplyScalar(.67+skirt()*.36)
       vertex(A,col);vertex(B,col);vertex(C,col)
     }
     let rest=length
     for(let i=0;i<raw.length&&last<cuts;i++){
       const A=raw[i],B=raw[(i+1)%raw.length],len=A.distanceTo(B)
       const free=cuts-last,edges=raw.length-i
       const n=max(1,min(free-edges+1,Math.round(len/max(.001,rest)*free)))
       for(let j=1;j<=n;j++){
         const next=i===raw.length-1&&j===n?first:contact(A.x+(B.x-A.x)*j/n,A.y+(B.y-A.y)*j/n)
         border(prev[0],prev[1],next[0]);border(prev[1],next[1],next[0])
         prev=next;last++
       }
       rest-=len
     }
   }
   return draws
 }
 function scatter(a,born,count,draws,attempt){
   // Preserve the original seed sequence. Each foundation triangle
   // consumed one random colour, the skirt has its own generator.
   const rand=rand27(a.id*431+7)
   for(let i=0;i<draws;i++)rand()
   let remaining=count
   const cAttr=c
   for(let i=0;i<count*2&&cursor+18<=limit&&gravel<gravelCap;i++){
     const x=a.l+rand()*a.w,z=a.t+rand()*a.d
     if(!inside27(a.f,x,z))continue
     if(--remaining<0)break
     attempt[count-remaining-1]=i
     gravel++
     const r=.052+rand()**2*.281
     const angle=rand()*tau,w=r*(.64+rand()*.49),h=r*(.52+rand()*.65),d=.73*r
     const c=cos(angle),s=sin(angle),y=at(x,z)+.056+pile27(a,x,z)
     const base=y-h*.29,seed=rand(),col=pick(chipColors,seed)
     for(let j=0;j<6;j++){
       const u=w*chipCorners[j*2],v=d*chipCorners[j*2+1],pt=corners[j]
       pt[0]=x+c*u+s*v;pt[1]=base+(j>=4?h*(j===4?.91:1.11):0);pt[2]=z-s*u+c*v
     }
     for(let j=0;j<chipFaces.length;j+=3){
       const A=corners[chipFaces[j]],B=corners[chipFaces[j+1]],C=corners[chipFaces[j+2]]
       va.fromArray(A);vb.fromArray(B).sub(va);vc.fromArray(C).sub(va);va.crossVectors(vb,vc).normalize()
       for(let k=j;k<j+3;k++){
         const v=corners[chipFaces[k]]
         p.setXYZ(cursor,v[0],v[1]-h-.19,v[2])
         cAttr.setXYZ(cursor,col.r,col.g,col.b)
         n.setXYZ(cursor,va.x,va.y,va.z)
         start.setXY(cursor,h+.19,born+.39+.37*seed)
         cursor++
       }
     }
   }
 }
 function end(){
   mesh.visible=cursor>0
   geometry.setDrawRange(0,cursor)
   cache.end()
 }
 return {begin,add,end,progress,mesh}
}
