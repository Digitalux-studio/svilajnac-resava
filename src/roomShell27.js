import {parquet28} from './floorFinish28.js'
import {windowDress28,rackDress28} from './windowDress28.js'
import {bead28,bar28} from './glazing28.js'
import {stairCorners28} from './stairs28.js'
import {stairMesh28} from './stairMesh28.js'
import {sample14} from './resava14.js'
import {plateau14} from './elevation.js'
import {drape} from './drape6.js'
import * as T from 'three'
import {ground} from './layout.js'
import {sizes27,rackSafe27,islandSafe27,occupied27,contents27,usage27,glazing27} from './floorPlan27.js'
import {partitionGone27,gap27} from './breach27.js'
import {island27,pendant27} from './roomDecor27.js'
import {roomShapes27} from './roomShapes27.js'
import {roomShade27} from './roomShade27.js'
import {roomPaint27} from './roomPaint27.js'
import {finish27} from './finish27.js'
import {splinters27} from './splinters27.js'

const {min,max,abs,hypot}=Math
const walls=[0xe6d8c4,0xd5dfd4,0xe6dfcf,0xcbd3cd,0xe9dfc8,0xd5dbe1,0xd5d0bf]
const wood=[0x875138,0x704931,0x9d7754,0x6b4129,0xac774a]
const masonry=[0x813f2b,0x87472e,0xae5b38,0x894532,0x5e4234]
const quad=[0,1,2,0,2,3]
const cube=[0,2,3,0,3,1, 4,5,7,4,7,6, 0,4,6,0,6,2, 1,3,7,1,7,5, 0,1,5,0,5,4, 2,6,7,2,7,3]
const euler=new T.Euler(),rot=new T.Matrix4()
const plain={x:0,z:0,u:1,v:0,nx:0,nz:1}
const offset=(e,t,y,d)=>[e.x+e.u*t+e.nx*d,y,e.z+e.v*t+e.nz*d]
// A build borrows temporary arrays. Three copies only the written prefixes,
// so a live geometry never references storage used by a later build.
// Retain at most 1.75 MiB total, not one scratch set per building.
let spareRoom27
const emptyPage27=new Float32Array(0)
function roomPage27(n){
 // One temporary allocation per page: 12 + 4 + 16 + 24 bytes per vertex.
 const buffer=new ArrayBuffer(56*n)
 return {positions:new Float32Array(buffer,0,n*3),paint:new Uint8Array(buffer,n*12,n*4),
   tone:new Float32Array(buffer,n*16,n*4),faces:new Uint32Array(buffer,n*32,n*6)}
}
function takeRoom27(){
 const p=spareRoom27
 spareRoom27=null
 return p||roomPage27(2048)
}
function growRoom27(a,n){
 const next=new a.constructor(n)
 next.set(a)
 return next
}
function radiusSq27(pos,start,end,{x,y,z},rr){
 for(let j=start;j<end;j+=3){
   const u=x-pos[j],v=y-pos[j+1],w=z-pos[j+2]
   rr=max(rr,u*u+v*v+w*w)
 }
 return rr
}
// Keep the disposal listener out of the builder's closure.
const releaseLight27=map=>()=>map.dispose()

// Disaster shares the terrain mesh with the street. The separate gallery
// has no terrain below its room and keeps the original level floor.
function roomGrade27(a,edges,cuts,base){
 // The school steps outside are walkable but do not continue through the wall.
 const sample=a.key===397317276?plateau14:ground
 const tilted=(x,z)=>abs(sample(x,z)-base)>.04
 for(const c of cuts){
   if(tilted(c.x,c.z))return sample
   const e=c.edge
   if(e)for(const d of [.72,1.5,2.5])if(tilted(c.x-e.nx*d,c.z-e.nz*d))return sample
 }
 for(const e of edges)if(tilted(e.x,e.z)||tilted(e.x+.5*e.len*e.u,e.z+.5*e.len*e.v))return sample
}

// On the 16 m grid this is the terrain's own triangular subdivision.
// Only the hand-graded river district needs intermediate height samples.
function slabFaces27(p,tris,grade){
 const xyz=[]
 for(const pt of p)xyz.push(pt.x,0,pt.y)
 const {faces}=drape(xyz,new Array(p.length).fill(0),tris.flat(),[])
 for(let j=p.length*3;j<xyz.length;j+=3)p.push(new T.Vector2(xyz[j],xyz[j+2]))
 if(!p.some(v=>sample14(v.x,v.y)))return faces
 const result=[],levels=p.map(v=>grade(v.x,v.y))
 function refine(a,b,c,depth){
   if(depth<8)for(let j=0;j<3;j++){
     const u=p[a],v=p[b]
     const x=(u.x+v.x)*.5,z=(u.y+v.y)*.5,h=grade(x,z)
     if(abs(h-(levels[a]+levels[b])*.5)>.011){
       const k=p.length
       p.push(new T.Vector2(x,z));levels.push(h)
       refine(a,k,c,depth+1);refine(k,b,c,depth+1)
       return
     }
     const tmp=a;a=b;b=c;c=tmp
   }
   result.push(a,b,c)
 }
 for(let j=0;j<faces.length;j+=3)refine(faces[j],faces[j+1],faces[j+2],0)
 return result
}

// Keep a sloping bay inside the 27 cm inner plaster and skirting.
// Shrink around the wall mount only for a narrow return of the footprint.
function clearBay27(site,w,d,edges){
 let factor=1,front=false
 for(const e of edges){
   if(e===site.anchor)continue
   const x=site.x-e.x-e.u*e.len*.5+e.nx*.135,z=site.z-e.z-e.v*e.len*.5+e.nz*.135
   const u=Math.abs(e.u*site.u+e.v*site.v),v=Math.abs(e.u*site.v-e.v*site.u)
   const W=e.len*.5+.005,D=.14
   function intersects(k){
     const h=w*.5*k,t=d*.5*k,s=front?d-t:t,X=x+site.nx*s,Z=z+site.nz*s
     return abs(X*e.u+Z*e.v)<W+u*h+v*t&&abs(X*e.v-Z*e.u)<D+v*h+u*t&&
       abs(X*site.u+Z*site.v)<h+u*W+v*D&&abs(X*site.v-Z*site.u)<t+v*W+u*D
   }
   if(!intersects(factor))continue
   if(intersects(.4))front=true
   let low=.4,high=factor
   for(let j=0;j<9;j++){
     const k=(low+high)*.5
     if(intersects(k))high=k
     else low=k
   }
   factor=low
 }
 return {factor,shift:front?d*(1-factor):0}
}

// A horizontal timber riser stays inside the furniture collider. Its
// sides meet the sloping floor without tipping cupboards into walls.
function riser27(grade,e,w,d,center,lo,face,rug=0,edges,fit=1){
 const x=e.x+center*e.nx,z=e.z+center*e.nz
 const u=w*.5*e.u,v=w*.5*e.v,n=d*.5*e.nx,m=d*.5*e.nz
 const a=grade(x-u-n,z-v-m),b=grade(x+u-n,z+v-m)
 const c=grade(x+u+n,z+v+m),f=grade(x-u+n,z-v+m)
 const du=(b+c-a-f)*.5/w,dv=(f+c-a-b)*.5/d
 const low=min(a,b,c,f),high=max(a,b,c,f)
 if(fit===1&&du*du+dv*dv<=.045**2&&high-low<.10)return
 if(edges){
   const {factor:k,shift}=clearBay27(e,w+.004,d+.004,edges)
   if(k<1){
     const pad=riser27(grade,e,(w+.004)*k-.004,(d+.004)*k-.004,center*k+shift,lo,face,0,null,k)
     pad.shift=shift
     return pad
   }
 }
 const cap=max(high,grade(x,z),grade(x-u,z-v),grade(x+u,z+v),grade(x-n,z-m),grade(x+n,z+m))+.021
 const bottom=[],top=[]
 for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const X=x+s*u+t*n,Z=z+s*v+t*m
   bottom.push([X,lo-.084,Z])
   top.push([X,lo+cap+rug-grade(X,Z)+.002,Z])
 }
 for(let j=0;j<4;j++)face(bottom[j],bottom[(j+1)&3],top[(j+1)&3],top[j],0x604838,1)
 face(...top,0x907158,1)
 return {cap,lift:cap-low,fit}
}

// Only exceptionally tall items under a low ceiling need a smaller
// uniform scale. Preserve their back-wall anchor and their proportions.
function fitCabinet27(pos,start,end,site,riser,lo,hi){
 const y0=lo+riser.cap
 let top=0
 for(let j=start*3+1;j<end*3;j+=3)top=max(top,pos[j]-y0)
 const fit=(hi-lo-riser.lift-.034)/top
 if(fit>=1)return
 for(let j=start*3;j<end*3;j+=3){
   pos[j]=site.x+(pos[j]-site.x)*fit
   pos[j+1]=y0+(pos[j+1]-y0)*fit
   pos[j+2]=site.z+(pos[j+2]-site.z)*fit
 }
}

// The inside faces are real triangles. Only opened floors are submitted.
// Positions, tints and local light weights for one building share one draw.
export function buildRoom27(plan,furnish,coarse=false){
 return assemble27(plan,furnish,coarse,false).next().value
}
export function* assemble27(plan,furnish,coarse,slice){
 const scratch=takeRoom27()
 // A visitor may turn away halfway through a speculative build. A
 // generator return must put the staging arrays back, just like success.
 try{return yield* assembleRoom27(plan,furnish,coarse,slice,scratch)}
 finally{if(!spareRoom27)spareRoom27=scratch}
}
function* assembleRoom27(plan,furnish,coarse,slice,scratch){
 const {rooms:main,item:a,cuts}=plan,{profile,seed}=main
 if(slice)yield
 let r=main,edges,loop,triangles
 const levels=profile.tops
 const windows=[],screens=[]
 let {positions,paint,tone,faces}=scratch
 let count=0,written=0,firstFace=0,firstVertex=0
 // Close large batches only between clusters. A cabinet or a slab stays
 // contiguous for fitting. Triangle offsets always address the final mesh.
 const pages=[]
 let vertexStart=0,faceStart=0
 function seal(){
   pages.push({positions,paint,tone,faces,vertexStart,faceStart,
     vertices:count-vertexStart,indices:written-faceStart})
   vertexStart=count;faceStart=written
   positions=emptyPage27 // defer the next allocation until a vertex actually arrives
 }
 // Natural construction boundaries give tight bounds for furniture,
 // landings and partitions without another pass over the finished mesh.
 const clusters=plan.walk28?[]:null
 const bounds=clusters&&new T.Box3()
 // Cut long furnishings at primitive boundaries. A tray, a book or a
 // baluster has a much smaller view through a window than the entire
 // wall. Delay the bounds until all feet have been fitted to the floor.
 const detailSpan=clusters&&(a.r-a.l>42||a.b-a.t>42||profile.floors>4)?972:288
 const splits=[]
 let baseIndex=0
 function bound(end,limit,detail,sash28){
   let l=Infinity,b=Infinity,n=Infinity,r=-Infinity,t=-Infinity,f=-Infinity
   for(let j=3*(firstVertex-vertexStart);j<3*(limit-vertexStart);j+=3){
     const x=positions[j],y=positions[j+1],z=positions[j+2]
     l=min(l,x);b=min(b,y);n=min(n,z)
     r=max(r,x);t=max(t,y);f=max(f,z)
   }
   const box=new T.Box3(new T.Vector3(l,b,n),new T.Vector3(r,t,f))
   bounds.union(box)
   box.expandByScalar(.044)
   clusters.push({box,detail,sash28,start:firstFace,end})
   firstFace=end;firstVertex=limit
 }
 function cluster(detail=false,sash28=null){
   if(!clusters||written===firstFace)return
   if(detail&&clusters.length<384){
     for(let i=0;i<splits.length;i+=2)bound(splits[i],splits[i+1],true,null)
   }
   splits.length=0;baseIndex=written
   bound(written,count,detail,sash28)
   if(count-vertexStart>=24576||written-faceStart>=147456)seal()
 }
 function growVertices(){
   const used=count-vertexStart,n=used<32768?used*2:used*1.5
   if(!used){
     ;({positions,paint,tone,faces}=roomPage27(32768))
     return
   }
   positions=growRoom27(positions,3*n)
   paint=growRoom27(paint,4*n)
   tone=growRoom27(tone,4*n)
   if(!pages.length&&n<=32768){
     scratch.positions=positions;scratch.paint=paint;scratch.tone=tone
   }
 }
 function append(k,tri){
   const offset=written-faceStart
   if(offset+tri.length>faces.length){
     faces=growRoom27(faces,max(offset+tri.length,faces.length*(faces.length<196608?2:1.5)))
     if(!pages.length&&faces.length<=196608)scratch.faces=faces
   }
   for(let j=0;j<tri.length;j++)faces[offset+j]=k+tri[j]
   written+=tri.length
 }
 // Keep the small variable-size appends in splinters27 unchanged.
 const indices={get length(){return written},push(...tri){append(0,tri)}}
 const base=ground(a.x,a.z)
 const grade=!plan.visit&&!profile.prefab&&roomGrade27(a,main.edges,cuts,base)
 const under=(x,z)=>grade?grade(x,z):base
 let riser
 // A cut's twelve horizontal bands use the same elevation as cutMesh27.
 // Blend back to the local slab under the sill and at the ceiling.
 const frames=!plan.visit&&cuts.length&&(grade||a.key===397317276)?
   cuts.map(c=>({x:c.x,z:c.z,y:ground(c.x,c.z),r:(c.w*1.45+.52)**2})):null
 let sillY=null,lining=false,ceiling=0,lastX,lastZ,lastH,prevX,prevZ,prevH
 function skinHeight(x,y,z){
   if(sillY!==null)return sillY
   if(!grade&&!lining)return base
   if(x!==lastX||z!==lastZ){
     const h=x===prevX&&z===prevZ?prevH:under(x,z)
     prevX=lastX;prevZ=lastZ;prevH=lastH
     lastX=x;lastZ=z;lastH=h
   }
   if(!lining)return lastH
   let near=Infinity,delta=0
   for(const c of frames){
     const d=(x-c.x)**2+(z-c.z)**2
     if(d<near&&d<c.r){near=d;delta=c.y-lastH}
   }
   if(!delta)return lastH
   return lastH+delta*max(0,min(1,min(y-loY,ceiling-y)/max(.36,abs(delta)+.08)))
 }
 const exposed=new Set(plan.visit?[plan.visit.floor]:[])
 if(plan.walk28)for(let f=0;f<profile.floors;f++)exposed.add(f)
 for(const cut of cuts){
   for(let i=0;i<profile.floors;i++)if(cut.low<levels[i+1]&&cut.high>levels[i])exposed.add(i)
   if(cut.high>=profile.height)exposed.add(profile.floors-1)
 }
 const plates=[]
 // Access only drawing data. Spreading a section also evaluates its lazy
 // collision getter, building obstacles for every floor before first sight.
 for(const i of exposed){
   const sections=plan.sections(i)
   if(slice&&i)yield
   for(const section of sections){
     const {rooms,going,coming,entries,windowCuts}=section
     plates.push({i,rooms,going,coming,entries,windowCuts,walls:profile.prefab?null:section.walls})
     if(slice)yield
   }
 }
 const shade=roomShade27(a.extent||a,exposed,coarse)
 if(slice)yield
 let state=seed,decor=0,loY=0,invH=1,band=-1
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const tint=finish27(a)?.color||0xcdbaa3
 let warm=.64,ao=1,wall,trim
 function vertex(x,y,z,c,kind,k=1){
   const local=count-vertexStart
   if(local*3>=positions.length)growVertices()
   const p=local*3,j=local*4
   count++
   positions[p]=x;positions[p+1]=y+(riser&&kind!==13&&kind!==16?riser.cap:skinHeight(x,y,z));positions[p+2]=z
   paint[j]=c>>16&255;paint[j+1]=c>>8&255;paint[j+2]=c&255;paint[j+3]=kind
   tone[j]=max(.06,min(1,ao*k));tone[j+1]=warm
   tone[j+2]=max(0,min(1,(y-loY)*invH));tone[j+3]=max(0,band)
 }
 function face(a,b,c,d,col,id=0){
   const k=count
   vertex(a[0],a[1],a[2],col,id);vertex(b[0],b[1],b[2],col,id)
   vertex(c[0],c[1],c[2],col,id);vertex(d[0],d[1],d[2],col,id)
   append(k,quad)
 }
 // Local X runs along a wall, local Z points into the room.
 function box(e,x,y,z,w,h,d,col,id=0,yaw=0,pitch=0,roll=0,shape){
   if(w<=.001||h<=.001||d<=.001)return
   if(clusters&&written-baseIndex>=detailSpan){
     splits.push(written,count);baseIndex=written
   }
   const k=count
   const m=yaw||pitch||roll?rot.makeRotationFromEuler(euler.set(pitch,yaw,roll,'YXZ')).elements:null
   const mesh=shape&&roomShapes27[shape]
   // Plain boxes account for most trim, shelves and window frames. Each
   // upright shares its two horizontal coordinates. Keep cube index order.
   if(!mesh&&!m&&id!==18){
     const left=x-w*.5,right=x+w*.5,b=h*.5
     const x0=e.x+e.u*left,z0=e.z+e.v*left,x1=e.x+e.u*right,z1=e.z+e.v*right
     const lo=.89-.22*b/h,hi=.89+.22*b/h
     for(let side=-1;side<=1;side+=2){
       const q=z+side*.5*d,a=e.nx*q,c=e.nz*q
       vertex(x0+a,y-b,z0+c,col,id,lo)
       vertex(x1+a,y-b,z1+c,col,id,lo)
       vertex(x0+a,y+b,z0+c,col,id,hi)
       vertex(x1+a,y+b,z1+c,col,id,hi)
     }
     append(k,cube)
     return
   }
   const n=mesh?mesh.points.length:8
   const forward=e.u*e.nz-e.v*e.nx>0?1:-1
   for(let i=0;i<n;i++){
     const pt=mesh?.points[i]
     const l=pt?pt[0]*w:(i&1?.5:-.5)*w,b=pt?pt[1]*h:(i&2?.5:-.5)*h,q=pt?pt[2]*d:(i&4?.5:-.5)*d
     const u=m?m[0]*l+m[4]*b+m[8]*q:l
     const v=m?m[1]*l+m[5]*b+m[9]*q:b
     const n=m?m[2]*l+m[6]*b+m[10]*q:q
     const tint=id===18?(Math.round((.5+forward*l/w)*255)<<16)|(Math.round((.5+b/h)*255)<<8)|(w/h<1.5?255:0):col
     vertex(e.x+e.u*(x+u)+e.nx*(z+n),y+v,e.z+e.v*(x+u)+e.nz*(z+n),tint,id,.89+.22*b/h)
   }
   append(k,mesh?.tri||cube)
 }
 const loops=new Map()
 function prepare(r,openings){
   if(openings?.length){
     const outer=r.edges.map(e=>new T.Vector2(e.x,e.z))
     const holes=openings.map(s=>stairCorners28(s.well).map(([x,z])=>new T.Vector2(x,z)))
     const tris=T.ShapeUtils.triangulateShape(outer,holes),p=outer.concat(...holes)
     return [p,grade?slabFaces27(p,tris,grade):tris]
   }
   if(!loops.has(r)){
     const p=r.edges.map(e=>new T.Vector2(e.x,e.z))
     const tris=T.ShapeUtils.triangulateShape(p,[])
     loops.set(r,[p,grade?slabFaces27(p,tris,grade):tris])
   }
   return loops.get(r)
 }
 function slab(y,col,id,brightness){
   const k=count
   for(const q of loop)vertex(q.x,y,q.y,col,id,brightness)
   if(grade)append(k,triangles)
   else for(const [a,b,c] of triangles)indices.push(k+a,k+b,k+c)
 }
 function wallEdge(e){return {...e,nx:-e.nx,nz:-e.nz}}
 function divider(e,lo,hi,serial){
   const p={...e,nx:-e.v,nz:e.u},len=e.len
   const middle=len*.5
   shade.shadow(e,0,len)
   box(p,middle,(hi+lo)/2,0,len+.004,hi-lo,.137,wall)
   if(coarse)return
   box(p,middle,lo+.064,0,len+.004,.125,.161,trim,1)
   box(p,middle,hi-.067,0,len+.012,.119,.179,0xe8dcc6)
   // Paintings, switches and a low border catch the light in the next room.
   if(len>1.32&&!r.sites.some(s=>s.anchor===e)){
     // Use the original wall number. A missing partition must not shuffle
     // the pictures, clock, or switches in the other rooms.
     let style=Math.imul(seed^Math.imul(1091,serial+1)^Math.round(lo*317),0x45d9f3b)
     style=Math.imul((style>>>16)^style,0x45d9f3b)>>>0
     const motif=style%16
     const y=lo+min(1.57,(hi-lo)*.61)
     if(motif<6){
       const w=min(motif>=4?.62:1.05,len*.57),h=w*(motif>=4?1.38:.63+((style>>>8)%23)*.01)
       box(p,middle,y,0,w,h,.185,style&64?0x4a382e:0x293031,1)
       box(p,middle,y,0,w-.042,h-.042,.194,0xe9d9b5)
       for(const sign of [-1,1]){
         const variation=1+motif*42+(((style>>>16)+(sign+1)*11)%41)
         const k=count
         for(let j=0;j<4;j++){
           const sx=j&1,sy=j>>1
           const tint=(sx*255<<16)|(sy*255<<8)|variation
           vertex(...offset(p,middle+sign*(sx-.5)*w*.861,y+(sy-.5)*h*.807,.099*sign),tint,17)
         }
         indices.push(k,k+1,k+3,k,k+3,k+2)
       }
     }else if(motif===6||motif===7){
       const h=min(hi-.338,y+.261)
       box(p,middle,h,0,.407,.218,.407,0x403935,3,0,Math.PI/2,0,'dial')
       box(p,middle,h,0,.369,.226,.369,0xf2e9ce,0,0,Math.PI/2,0,'dial')
       const minute=(style>>>8)%60,hour=(style>>>16)%12
       for(const side of [-1,1]){
         for(let j=0;j<12;j++){
           const a=j*Math.PI/6
           box(p,middle+.151*Math.sin(a),h+.151*Math.cos(a),side*.115,.009,j%3?.018:.034,.005,0x312f2b,0,0,0,-a)
         }
         for(const [time,w,l] of [[minute/60,.009,.132],[hour/12+minute/720,.014,.091]]){
           const a=time*Math.PI*2*side
           box(p,middle+.5*l*Math.sin(a),h+.5*l*Math.cos(a),side*.119,w,l,.006,0x3a3033,0,0,0,-a)
         }
         box(p,middle,h,side*.124,.021,.021,.012,0xa86b35,3)
       }
     }
     if(style&32){
       box(p,.164,lo+1.19,0,.079,.104,.165,0xf7ebd7,3)
       box(p,.164,lo+1.192,0,.047,.058,.179,0xfffcf2,0)
     }
   }
 }
 function doorway(e,lo,hi){
   const p={...e,nx:-e.v,nz:e.u},top=min(hi-.12,lo+2.18),c=e.len*.5
   box(p,c,(hi+top)/2,0,e.len+.011,hi-top,.137,wall)
   for(const x of [0,e.len])box(p,x,(lo+top)*.5,0,.091,top-lo,.217,trim,1)
   box(p,c,top,0,e.len+.112,.113,.222,trim,1)
   box(p,c,lo+.012,0,e.len,.024,.22,0x7e6b51,3)
   if(!coarse){
     for(const d of [-.104,.104]){
       box(p,c,top+.71*(hi-top),d,e.len+.06,.035,.031,0xe1d9c8)
       for(const x of [-.068,e.len+.068])box(p,x,(lo+top)*.5,d,.033,top-lo+.06,.017,0xc4a37a,1)
     }
   }
 }
 // A single long wall on sloping land can float above the triangulated
 // floor. Split its plaster and mouldings on the same grade. A recessed
 // backing closes T-junctions at the window strips and concave returns.
 function plaster28(e,a,b,bottom,top,lo,hi){
   const t0=bottom<=lo+.03,t1=top>=hi-.018
   const y0=t0?min(lo-.061,bottom):bottom
   const y1=t1?max(hi+.062,top):top
   const n=grade?max(1,Math.ceil((b-a)/1.28)):1
   for(let j=0;j<n;j++){
     const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n
     const span=v-u,c=.5*(u+v)
     face(offset(e,u,y0,.239),offset(e,v,y0,.239),offset(e,v,y1,.239),offset(e,u,y1,.239),wall)
     const l=u-.012,r=v+.012,lip=grade?.031:.009
     face(offset(e,l,y0-lip,.228),offset(e,r,y0-lip,.228),
          offset(e,r,y1+lip,.228),offset(e,l,y1+lip,.228),wall)
     if(t0&&top>lo+.129)box(e,c,lo+.046,.253,span+.001,.14,.033,trim,1)
     if(t1&&bottom<hi-.087)box(e,c,hi-.037,.258,span+.001,.096,.042,0xe3d6bd)
   }
   for(const t of [a,b])if(t<.002||t>e.len-.002){
     face(offset(e,t,y0,.239),offset(e,t,y0,.001),
       offset(e,t,y1,.001),offset(e,t,y1,.239),wall)
   }
 }
 // A reveal is shared by every pane in its frame. Low-detail distant
 // geometry stays in the street batch, while a nearby visitor can see
 // the same jamb, sill and outside light from either side of the glass.
 function casement(w,curtain,large){
   const e={x:w.x,z:w.z,u:w.u,v:w.v,nx:-w.nx,nz:-w.nz}
   const span=w.width,l=-span*.5,r=span*.5,b=w.low,h=w.high,y=(h+b)*.5,ht=h-b
   const wood=trim||0x9b7c62
   const sash=large?0xadb5b4:0xe9e5d8
   const d=.028
   // Each board extends from the outer render to the painted inner leaf.
   const a=ground(w.x,w.z)
   sillY=a
   for(const x of [l,r])box(e,x,y,.081,bead28*2,ht+.069,.374,sash)
   for(const top of [b,h])box(e,0,top,.081,span-.018,bead28*2,.376,sash)
   const step=(span-2*bead28+bar28)/w.count
   for(let i=1;i<w.count;i++)box(e,l+bead28+i*step-bar28*.5,y,d,bar28,ht-.054,.134,sash)
   if(!large&&span>.51&&ht>.44){
     for(const x of [l,r])box(e,x,y,.258,.084,ht+.127,.034,wood,1)
     box(e,0,h+.024,.259,span+.087,.063,.032,wood,1)
     box(e,0,b-.042,.133,span+.15,.053,.413,0xc6b5a2,2)
     box(e,r-.014,y-.103,.283,.018,.137,.039,0x635b50,3)
     box(e,r-.014,y-.052,.304,.025,.103,.022,0xecd9b1,3)
   }
   if(curtain){
     // Folded cloth in a thin strip. It catches daylight but never covers
     // the clear middle of a window or occupies a stair approach.
     const fabric=[0xac977e,0x8e9682,0x966e52,0x6b7c75][(seed+w.first)&3]
     box(e,0,h+.092,.333,span+.313,.028,.032,0x6e513d,3)
     for(const side of [-1,1]){
       for(let i=0;i<7;i++){
         const pt=(j,q)=>offset(e,side*(r+.115-j*.031+(q?.005:.035)),q?h+.078:b-.077+(j%3)*.013,.34+(j%2?.041:0))
         face(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),i%2?fabric:0xe8d8bb,4)
       }
     }
   }
   sillY=null
   windows.push({x:e.x,y:y+a,z:e.z,nx:w.nx,nz:w.nz,w:span,h:ht})
   shade.window(e.x,e.z)
 }
 function windowBack(e,c,y,span,ht){
   box(e,c,y,.275,span+.14,ht+.14,.067,0x614b3b,1)
   const index=windows.length
   windows.push({x:e.x+c*e.u+e.nx*.348,y:y+under(e.x+c*e.u+e.nx*.348,e.z+c*e.v+e.nz*.348),z:e.z+c*e.v+e.nz*.348,nx:-e.nx,nz:-e.nz,w:span,h:ht})
   shade.window(e.x+e.u*c,e.z+e.v*c)
   box(e,c,y,.324,span,ht,.047,0x91a4a8,32+index)
   box(e,c,y,.358,.052,ht,.058,0xe7ded0)
   box(e,c,y+.25,.357,span,.038,.057,0xece8dc)
   box(e,c,y-ht*.5,.369,span+.17,.071,.237,0xcdb286,2)
   box(e,c,y+ht*.5+.116,.369,span+.63,.042,.049,0x695847,3)
   const fabric=[0xc5b08e,0xa19c86,0x8b6955,0x6d807a][(seed+Math.round(loY*317))%4]
   for(const sign of [-1,1]){
     for(let i=0;i<4;i++){
       const x=c+sign*(span*.5+.118-.071*i)
       const side=sign*(i%2?.052:-.014)
       box(e,x,y+.041,.413+(i%2)*.026,.103,ht+.155,.071,i%2?fabric:0xd7c8a5,4,side,0,side*.24,'soft')
     }
     box(e,c+sign*(span*.5+.197),y+ht*.5+.116,.369,.066,.071,.062,0x8c693c,3,0,0,0,'round')
   }
 }
 for(const {i,rooms,walls:parts,going,coming,entries,windowCuts} of plates){
   if(profile.prefab){
     let batch=count
     if(windowCuts)for(const q of windowCuts)if(!q.removed28){
       casement(q.frame28,false,true)
       if(slice&&count-batch>715){batch=count;yield}
     }
     continue
   }
   r=rooms;edges=r.edges
   ;[loop,triangles]=prepare(r,coming)
   if(slice&&grade)yield
   const bottom=levels[i],lo=i?bottom+.021:bottom
   const hi=levels[i+1]-(i===profile.floors-1?.115:.152)
   loY=lo;invH=1/(hi-lo)
   band=Array.from(exposed).indexOf(i)
   shade.level(i)
   for(const cut of cuts)if(cut.low<hi&&cut.high>lo)shade.smoke(cut.x,cut.z,cut.w)
   state=seed+i*941
   const level=usage27(profile,i)
   const residential=parquet28(level)
   const util=['industrial','shed','pool','station'].includes(level)
   warm=.38+((seed+i*3)%11)*.073;ao=1
   wall=walls[(seed+i*11)%walls.length]
   trim=wood[(seed+i*7)%wood.length]
   slab(lo,residential?0xb0855e:util?0x948b7c:0xb5a795,residential?10:util?2:9,.94)
   if(coming?.length||going?.length){
     ;[loop,triangles]=prepare(r,going)
     if(slice&&grade)yield
   }
   slab(hi,util?0xa69f8e:0xebe4d7,residential?0:11,1)
   if(plan.walk28){
     for(const d of entries){
       shade.window(d.x,d.z)
       const e=wallEdge(d.edge),c=d.t,h=plan.doorTop,w=d.width
       const span=w+.335
       box(e,c,lo-.018,-.127,span,.049,.36,0x928978,2)
       box(e,c,lo-.062,-.415,span+.092,.042,.33,0x988e7f,2)
       box(e,c,lo-.004,-.30,span+.022,.031,.054,0xc2b6a4,2)
       box(e,c,lo-.044,-.571,span+.105,.028,.046,0xcabeac,2)
       box(e,c,lo+.017,.12,w,.026,.243,0x907656,3)
       if(!cuts.some(k=>k.low<h&&hypot(k.x-d.x,k.z-d.z)<k.w+.4)){
         for(const s of [-1,1]){
           box(e,c+s*(w*.5+.017),(lo+h)/2,.066,.068,h-lo+.012,.45,trim,1)
           box(e,c+s*(w*.5+.037),(lo+h)/2,.253,.118,h-lo+.081,.077,trim,1)
           box(e,c+s*(w*.5+.074),(lo+h)/2,.298,.017,h-lo+.07,.021,0xd7bb8b,1)
         }
         box(e,c,h+.02,.059,w+.12,.064,.47,trim,1)
         box(e,c,h+.031,.265,w+.19,.105,.093,trim,1)
       }
     }
     cluster()
     if(slice)yield
     for(const s of going){
       stairMesh28(s,({x,y,z,w,h,d,color,mat,yaw,pitch,roll})=>box(plain,x,y,z,w,h,d,color,mat,yaw,pitch,roll),coarse)
       shade.shade27(s.well.x,s.well.z,s.well.u,s.well.v,s.well.a*2,s.well.b*2)
       shade.lamp(s.start.x,s.start.z)
       cluster(true)
       if(slice)yield
     }
     for(const s of coming)shade.lamp(s.end.x,s.end.z)
   }
   let batch=count
   for(let j=0;j<r.partitions.length;j++){
     const p=r.partitions[j]
     if(!partitionGone27(plan,p,i)){divider(p,lo,hi,j);cluster(true)}
     if(slice&&count-batch>640){batch=count;yield}
   }
   for(const p of r.doors)if(!partitionGone27(plan,p,i)){
     doorway(p,lo,hi)
     if(slice&&count-batch>640){batch=count;yield}
   }
   let li=0
   for(const [x,z] of r.lamps){
     shade.lamp(x,z)
     pendant27(box,plain,x,z,hi,residential,(seed+i+li++*37)>>>0,coarse)
     if(slice&&count-batch>640){batch=count;yield}
   }
   cluster(true)
   let mounted=0
   if(slice)yield
   if(!coarse)for(const original of r.racks){
     if(!rackSafe27(original,cuts,lo,hi)||hi-lo<2.34)continue
     const mount=rackDress28(original,windowCuts,lo,hi,util||!r.slots.length)
     if(!mount)continue
     const {rack,tall,y}=mount
     const w=rack.width,k=mounted+seed+i
     const c=util?0x625344:trim
     if(tall){
       box(rack,0,y,.125,w,.047,.273,c,1)
       for(const end of [-1,1])box(rack,w*end*.386,y-.106,.07,.041,.214,.166,0x494138,3)
       for(let j=0;j<5;j++){
         const h=.122+((j+k)%4)*.057
         const x=((j+.5)/5-.5)*w
         const color=[0xc1a174,0x435965,0x8b5241,0x948c6b,0x603e2d][(k+j)%5]
         box(rack,x,y+h/2+.025,.126,.153*w,h,.151,color,1,0,0,0,j&1?'cylinder':undefined)
         box(rack,x,y+h+.034,.126,.157*w,.023,.154,0x857366,3,0,0,0,j&1?'cylinder':undefined)
       }
     }else{
       box(rack,0,y,.049,w*.49,.198,.137,0xe3dac3,0,0,0,0,'soft')
       box(rack,0,y-.04,.119,w*.38,.049,.011,0x555660,3)
     }
     decor++
     cluster(true)
     if(++mounted===(tall?2:1))break
   }
   for(const s of r.islands)if(islandSafe27(s,cuts,lo,hi)){
     if(grade)riser=riser27(grade,s,.966,.616,0,lo,face,residential&&!coarse?.018:0)
     island27(box,shade,s,level,lo,residential,coarse,seed+i*347,trim)
     riser=undefined
     cluster(true)
     decor++
     if(slice)yield
   }
   const glazing=coarse?null:r.glazing28||glazing27(r,i,lo,hi,cuts)
   for(const site of r.sites){
     if(slice&&count-batch>640){batch=count;yield}
     if(!occupied27(site,cuts,lo,hi))continue
     if(coarse&&hypot(site.x-plan.point.x,site.z-plan.point.z)>11.5)continue
     const kind=contents27(r,site.index,i)
     let s=min(site.scale,(hi-lo-.056)/2.56)
     if(grade){
       const [d,w]=sizes27[kind]
       riser=riser27(grade,site,w*s-.004,d*s-.004,d*s*.5,lo,face,0,edges)
       if(riser)s*=riser.fit
     }
     const first=count
     const col=wood[(seed+site.index)%wood.length]
     ao=.97
     const put=(x,y,z,w,h,d,c,id,yaw,pitch,roll,shape)=>{
       if((plan.visit||plan.walk28)&&kind==='tv'&&id===5&&w>.65&&h>.5){
         const [X,Y,Z]=offset(site,x*s,lo+y*s,(z+d*.5)*s)
         screens.push({floor:i,x:X,y:Y+(plan.walk28?under(X,Z):base),z:Z,nx:site.nx,nz:site.nz,width:w*s})
         id=18
       }
       box(site,x*s,lo+y*s,z*s+(riser?.shift||0),w*s,h*s,d*s,c,id,yaw,pitch,roll,shape)
     }
     shade.shade27(site.x+site.nx*.474*s,site.z+site.nz*.474*s,site.u,site.v,2.06*s,.9*s)
     const glass=glazing?.sites.has(site)
     const dress=windowDress28(site,windowCuts,lo,s)
     if(furnish&&!coarse)furnish(kind,seed+17*i+103*site.index,put,!glass,(site.fromWall?.096:.0345)/s,dress)
     else{
       const tall=['bookcase','wardrobe','shop','workshop'].includes(kind)
       const height=tall?Math.min(1.82,dress?.sill??1.82):.71
       put(0,height*.5,.34,2.03,height,.62,col,1)
       put(0,height,.34,2.11,.072,.69,0xcdb799,2)
       for(const x of [-.56,.56])put(x,height*.51,.668,.824,height*.79,.04,0xa38968,1)
     }
     if(riser&&2.56*s+riser.lift+.034>hi-lo)fitCabinet27(positions,first-vertexStart,count-vertexStart,site,riser,lo,hi)
     riser=undefined
     cluster(true)
     if(glass&&!plan.walk28)
       windowBack({...site,x:site.x-site.nx*.335,z:site.z-site.nz*.335},0,lo+1.684,1.21*s,1.178)
     cluster()
     decor++
   }
   ao=1
   if(windowCuts){
     let clothed=0
     const large=windowCuts.length>30||level==='industrial'||level==='school'
     for(const q of windowCuts){
       if(q.removed28)continue
       const w=q.frame28
       const fabric=residential&&w.width>.92&&w.high<=hi-.1&&clothed<3&&
         (glazing?.bay&&hypot(w.x-glazing.bay.x,w.z-glazing.bay.z)<1.18||w.first%3===0)
       if(fabric)clothed++
       casement(w,fabric,large)
       cluster(false,w)
       if(slice&&count-batch>715){batch=count;yield}
     }
   }else if(glazing?.bay)windowBack(glazing.bay,0,lo+1.59,1.21,1.13)
   // Each storey has a solid coloured inner leaf. Its openings follow the
   // clipped outer face exactly, even around a concave return or a corner.
   lining=!!frames;ceiling=hi
   for(const w of parts){
     if(slice&&count-batch>640){batch=count;yield}
     const y0=max(w.base,lo-.018),y1=min(w.top,hi+.019)
     if(y1-y0<.002)continue
     const e=wallEdge(w.edge),u=w.from,v=w.to
     if(y0<=lo+.03&&y1>lo+.129)shade.shadow(e,u,v,.42,.24,181)
     if(plan.walk28){plaster28(e,u,v,y0,y1,lo,hi);continue}
     face(offset(e,u,y0,.239),offset(e,v,y0,.239),offset(e,v,y1,.239),offset(e,u,y1,.239),wall)
     if(y0<=lo+.03&&y1>lo+.129)box(e,(u+v)*.5,lo+.057,.253,v-u,.115,.033,trim,1)
     if(y1>=hi-.01&&y0<hi-.087)box(e,(u+v)*.5,hi-.042,.258,v-u,.083,.042,0xe3d6bd)
   }
   lining=false
   cluster()
   if(!coarse&&cuts.length)splinters27(plan,r,i,lo,hi,residential,vertex,indices,count)
   cluster()
   if(slice)yield
 }
 // Exposed header and staggered stretcher courses. Mortar, chipped plaster,
 // torn frames and tiny brick faces are geometry, even from the inside.
 for(const {i,rooms} of plates){
   band=Array.from(exposed).indexOf(i)
   loY=levels[i];invH=1/(levels[i+1]-loY)
   lining=!!frames;ceiling=levels[i+1]-(i===profile.floors-1?.115:.152)
   // The inner wall already combines damage and street doors. Use those
   // same openings for the masonry so a torn edge cannot fill a doorway.
   const doors=!i&&plan.walk28&&cuts.length&&plan.apertures28.slice(cuts.length)
   for(const cut of cuts)for(const ext of rooms.edges){
     if(slice)yield
     const e=wallEdge(ext)
     const gaps=doors&&doors.map(d=>gap27(e,d.rows[0])).filter(Boolean)
     const overDoor=(a,b,y,pad)=>gaps&&y<plan.doorTop&&
       gaps.some(([l,h])=>min(a,b)<h+pad&&max(a,b)>l-pad)
     let previous
     for(const row of cut.rows){
       const gap=gap27(e,row)
       if(!gap)continue
       const [u,v]=gap,bottom=max(row.base,i?levels[i]:.081),top=min(row.top,levels[i+1])
       if(top<=bottom)continue
       const h=top-bottom
       ao=.79;warm=.44
       for(const side of [-1,1]){
         const x=side<0?u:v
         if(x<.025||x>e.len-.025)continue
         // Include the connector to the previous row and the longest
         // exposed brick or tie, not just the nominal rim of the cut.
         if(overDoor(x,previous?.[side<0?0:1]??x,bottom-.23,.44))continue
         if(cuts.length>1&&cuts.some(c=>c!==cut&&c.rows.some(q=>{
           if(q.top<bottom||q.base>top)return false
           const p=gap27(e,q);return p&&p[0]+.04<x&&p[1]-.04>x
         })))continue
         const y=(top+bottom)/2
         ao=.69
         box(e,x+side*.095,y,.118,.247,h+.012,.316,0x685246,15)
         if(previous)box(e,(x+previous[side<0?0:1])*.5,bottom,.12,abs(x-previous[side<0?0:1])+.039,.061,.333,0x756358,2)
         const n=coarse?1:2
         for(let j=0;j<n;j++){
           const yp=bottom+h*(j+.5)/n,pitch=(random()-.5)*.24
           const depth=.16+random()*.217,width=.172+random()*.219
           const col=masonry[floorIndex(masonry.length*random())]
           box(e,x+side*(width*.5-.025-random()*.067),yp,.114,width,h/n*.91,depth,col,8,pitch,0,(random()-.5)*.21)
           const faceWidth=.086+random()*.253
           box(e,x+side*faceWidth*.35,yp,-.035,faceWidth,h/n*.88,.071,random()>.82?tint:0x564237,15,pitch*.35,0,(random()-.5)*.31)
           if(!coarse&&random()>.32)box(e,x+side*.024,yp+.031,-.072,.114,.072,.083,0xb9a18a,2,random()*.6,random()-.5,random()-.5)
         }
         if(!coarse&&random()>.78)box(e,x-side*.117,y,.07,.458,.018,.018,0x50362a,3,(random()-.5)*.53,.009,(random()-.5)*.41)
       }
       if(!previous&&bottom<=.12)box(e,(u+v)*.5,.039,.128,v-u+.029,.122,.276,0x66513e,2)
       if(!previous&&bottom>.12&&row===cut.rows[0]&&!overDoor(u,v,bottom-.1,.05))box(e,(u+v)*.5,bottom,.121,v-u+.07,.076,.336,0x745a46,2)
       if((row===cut.rows.at(-1)||top>=profile.height-.01)&&!overDoor(u,v,top-.51,.12)){
         box(e,(u+v)*.5,top,.109,v-u+.081,.138,.369,0x6d5b4e,2)
         if(!coarse){
           const len=min(.88,(v-u)*.76)
           box(e,u+len*.55,top-.049,.04,len,.065,.091,0x42352c,3,-.202,.18,-.156)
           box(e,v-.16,top-.216,.07,.023,.511,.022,0x643827,3,.7,-.22,-.19)
         }
       }
       for(let i=1;i<levels.length-1;i++){
         const y=levels[i]-.07
         if(y>=bottom&&y<top)box(e,(u+v)*.5,y,.29,v-u+.017,.157,.61,0x8d8176,2)
       }
       previous=gap
     }
   }
 }
 cluster()
 if(slice)yield
 const g=new T.BufferGeometry()
 if(count>vertexStart)seal()
 // Match Three's primitive-restart rule, including the 65535 boundary.
 let Index=T.Uint16BufferAttribute
 if(count>65535){
   search:for(let p=pages.length-1;p>=0;p--){
     const {faces,indices}=pages[p]
     for(let j=indices-1;j>=0;j--)if(faces[j]>=65535){Index=T.Uint32BufferAttribute;break search}
   }
 }
 const xyz=new T.Float32BufferAttribute(count*3,3),color=new T.Uint8BufferAttribute(count*4,4,true)
 if(slice&&count>32768)yield
 const light=new T.Float32BufferAttribute(count*4,4),index=new Index(written,1)
 if(slice&&count>32768)yield
 for(const p of pages){
   xyz.array.set(p.positions.subarray(0,p.vertices*3),p.vertexStart*3)
   color.array.set(p.paint.subarray(0,p.vertices*4),p.vertexStart*4)
   if(slice&&p.vertices>8192)yield
   light.array.set(p.tone.subarray(0,p.vertices*4),p.vertexStart*4)
   if(slice&&p.vertices>8192)yield
   index.array.set(p.faces.subarray(0,p.indices),p.faceStart)
   if(slice&&p.indices>49152)yield
 }
 g.setAttribute('position',xyz)
 g.setAttribute('paint27',color)
 g.setAttribute('tone27',light)
 g.setIndex(index)
 if(clusters&&!bounds.isEmpty()){
   // The unpadded cluster bounds already cover each final position. Match
   // Three's exact center and furthest vertex without reading it twice.
   const sphere=g.boundingSphere=new T.Sphere()
   bounds.getCenter(sphere.center)
   let rr=0
   for(let start=0;start<count*3;start+=49152){
     if(slice&&start)yield
     rr=radiusSq27(xyz.array,start,min(count*3,start+49152),sphere.center,rr)
   }
   sphere.radius=Math.sqrt(rr)
 }else g.computeBoundingSphere()
 const long=main.edges.reduce((p,q)=>p.len>q.len?p:q)
 g.userData.shade={map:shade.map,bounds:shade.bounds,grid:new T.Vector3(long.u,long.v,shade.n)}
 g.addEventListener('dispose',releaseLight27(shade.map))
 if(clusters)g.userData.clusters28=clusters
 g.userData.windows=windows
 g.userData.screens=screens
 g.userData.wings=plates.length;g.userData.furnished=decor;g.userData.storeys=Array.from(exposed)
 return g
}
const floorIndex=Math.floor

// Each room is made once, on first sight, and is retired with its building.
// Far-away or undamaged buildings keep their ordinary window materials.
export function interiorDisplay27(scene,furnish){
 const mat=roomPaint27()
 const root=new T.Group(),live=new Map()
 root.name='Otvoreni stanovi'
 scene.add(root)
 const warm=new T.BufferGeometry()
 warm.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9),3))
 warm.setAttribute('paint27',new T.Uint8BufferAttribute(new Uint8Array(12),4,true))
 warm.setAttribute('tone27',new T.Float32BufferAttribute(new Float32Array(12),4))
 const dummy=new T.Mesh(warm,mat);dummy.visible=false;root.add(dummy)
 let clock=0
 // A single speculative CPU job. No partially built rooms, physics edits,
 // GPU resources or stale geometry are ever exposed to the scene.
 let pending
 const tried=new WeakMap()
 function cancel(){
   pending?.result?.dispose()
   pending?.iterator.return()
   pending=null
 }
 function advance(budget){
   const stop=performance.now()+budget
   do{
     const {value,done}=pending.iterator.next()
     if(done){pending.result=value;break}
   }while(performance.now()<stop)
 }
 function prepare(city,orbs,p,budget=1.35){
   if(pending){
     if(!city||pending.city!==city||city.hp[pending.plan.item.id]!==pending.hp)cancel()
     else if(orbs?.includes(pending.orb))pending.expires=clock+.16
     else if(clock>pending.expires)cancel()
   }
   if(!pending&&orbs?.length&&city?.preview){
     let best,near=42**2
     for(const o of orbs){
       const d=(p.x-o.x)**2+(p.z-o.z)**2
       if(d<near&&(tried.get(o)??-1)<=clock){best=o;near=d}
     }
     if(!best)return
     const plan=city.preview(best)
     tried.set(best,clock+(plan?1:.21))
     if(!plan||(plan.point.x-p.x)**2+(plan.point.z-p.z)**2>47**2||plan.rooms.profile.open)return
     pending={city,plan,hp:city.hp[plan.item.id],orb:best,expires:clock+.16,
       iterator:assemble27(plan,furnish,false,true)}
   }
   if(pending&&!pending.result)advance(budget)
 }
 function geometry(plan,coarse){
   if(pending?.plan.item===plan.item){
     const guess=pending.plan
     if(!coarse&&plan.code&&plan.code===guess.code&&plan.previous===guess.previous){
       if(!pending.result)advance(Infinity)
       const result=pending.result
       pending=null
       return result
     }
     cancel()
   }
   return buildRoom27(plan,furnish,coarse)
 }
 function remove(key){
   const m=live.get(key)
   m.removeFromParent();m.geometry.dispose();live.delete(key)
 }
 function put(plan,coarse,born){
   const a=plan.item,key=a.key
   if(plan.rooms.profile.open)return
   const old=live.get(key)
   if(old?.userData.plan===plan&&coarse===old.userData.coarse)return
   const stamp=old&&old.userData.plan===plan?old.userData.born:born?.get(plan)??clock
   if(old)remove(key)
   const m=new T.Mesh(geometry(plan,coarse),mat)
   const portals=plan.cuts.map((c,i)=>new T.Vector4(c.x,ground(c.x,c.z)+c.y,c.z,
     i===0&&plan.earlier?stamp-10:stamp))
   const dark=new T.Vector4(0,-1e5,0,-100)
   m.onBeforeRender=()=>{
     const atlas=m.geometry.userData.shade
     mat.uniforms.roomBounds.value.copy(atlas.bounds)
     mat.uniforms.grid27.value.copy(atlas.grid)
     mat.uniforms.shadeMap27.value=atlas.map
     mat.uniforms.doorA.value.copy(portals[0])
     mat.uniforms.doorB.value.copy(portals[1]||dark)
     mat.uniforms.clock27.value=clock
     const {falling,progress}=m.userData
     if(falling){
       const base=ground(a.x,a.z),dx=falling.x-a.x,dz=falling.z-a.z,n=max(.35,hypot(dx,dz))
       mat.uniforms.failure27.value.set(falling.x,base+falling.y,falling.z,progress)
       mat.uniforms.slab27.value.set(dx/n,dz/n,base,max(a.h,1))
       mat.uniforms.lamps27.value=progress<.104||progress>.151&&progress<.19?1:.041
     }else{
       mat.uniforms.failure27.value.w=0
       mat.uniforms.lamps27.value=1
     }
     mat.uniformsNeedUpdate=true
   }
   m.name='Enterijer '+key
   m.userData={plan,born:stamp,coarse}
   live.set(key,m);root.add(m)
 }
 function step(active,dt,born,time){
   clock=time??clock+max(0,dt||0)
   for(const [key,m] of live)if(!active.has(m.userData.plan))remove(key)
   for(const [plan,d] of active){
     const shown=live.get(plan.item.key)
     put(plan,d>(shown&&!shown.userData.coarse?54:47)**2,born)
   }
 }
 return {step,live,prepare,cancel}
}
