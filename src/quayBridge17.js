import * as T from 'three'
import {parkBuilder15} from './parkBuilder15.js'
import {plateau14} from './elevation.js'
import {spans,reach17,flow17} from './reach17.js'

// Use the same endpoints as the walk mask. Widths here are the physical
// handrail offsets, including the sidewalks on the two highway bridges.
const types=[
 ['milosaMost17','Kneza Miloša · noseća konstrukcija',5.52],
 ['jugMost17','Hajduk Veljkova · noseća konstrukcija',5.37],
 ['bus17','Pešački most kod autobuske stanice',2.52],
 ['parkMost17','Uski pešački most kod parka',1.006]
]
const white=0xe3dfd2,stone=0xc8c3b6,soffit=0xb4b2a8,
 silver=0xcdd2cf,zinc=0x9aa5a6,iron=0x4c5c60,steel=0x67777e
const wood=[0xb98754,0xc79b68,0xbb8e5d,0xc39966,0xc69660,0xcfa678,0xb78f61]
const bridges=spans.map(([ax,az,bx,bz],i)=>{
 const [k,label,w]=types[i],len=Math.hypot(bx-ax,bz-az),c=(bx-ax)/len,s=(bz-az)/len
 const x=(ax+bx)*.5,z=(az+bz)*.5
 const W=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
 return {k,label,x,z,W,w,len,angle:Math.atan2(-s,c),road:i<2,narrow:i===3}
})
export const quayBridgeBlocks17=[]
for(const {road,W,w,len,angle} of bridges)if(!road){
 for(const side of [-1,1])quayBridgeBlocks17.push([...W(0,side*w),len-.08,.094,1.27,angle])
}

function make({k,label,x,z,W,w,len,road,narrow},surface){
 const {root,quad,level,finish}=parkBuilder15(label,{k,x,z,radius:30})
 const E=len*.5,outer=w+(road?.18:.089)
 // Work in bridge-local metres. The DEM's grade bends very slightly
 // along the timber walkway. It is sampled on both sides of the deck.
 function p(u,v,h){
  const [X,Z]=W(u,v)
  return [X,plateau14(X,Z)+h,Z]
 }
 function sides(A,B,col,t=4){
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad([A[i],A[j],B[j],B[i]],col,t,i===0?.68:.78)
  }
 }
 function section(a,b,l,r,h){
  return [p(a,l,h),p(a,r,h),p(b,r,h),p(b,l,h)]
 }
 function box(a,b,l,r,lo,hi,color,t=4,bottom=false){
   const top=section(a,b,l,r,hi),base=section(a,b,l,r,lo)
   sides(base,top,color,t)
   quad(top,color,t)
   if(bottom)quad(base.reverse(),color,t,.63,.66)
 }
 // Continuous fascia, underdeck and two to four longitudinal girders.
 // Both banks are draped below. The road skin shares the street shader.
 const underside=road?-.46:narrow?-.144:-.242
 const beam=underside-(road?.73:narrow?.35:.55)
 const rim=road?-.045:.083
 const count=Math.ceil(len/2.3)
 const beams=road?[-.77,-.26,.26,.77]:narrow?[-.68,.68]:[-.76,0,.76]
 for(let j=0;j<count;j++){
   const a=-E+len*j/count,b=-E+len*(j+1)/count
   const top=section(a,b,-outer,outer,rim),base=section(a,b,-outer,outer,underside)
   quad(top,road?white:0x5e452f,road?2:1)
   quad([...base].reverse(),soffit,2,.65,.76)
   for(const i of [1,3])quad([base[i],base[(i+1)%4],top[(i+1)%4],top[i]],narrow?steel:white,2)
   if(!j||j===count-1){
     const i=j?2:0
     quad([base[i],base[i+1],top[i+1],top[i]],stone,2)
   }
   for(const ratio of beams){
     const v=ratio*w,d=road?.32:narrow?.082:.167
     const bot=section(a,b,v-d,v+d,beam),head=section(a,b,v-d,v+d,underside)
     for(const i of [1,3])quad([bot[i],bot[(i+1)%4],head[(i+1)%4],head[i]],narrow?iron:stone,2,.67,.86)
     quad(bot.reverse(),narrow?iron:soffit,2)
     level(1)
     if(narrow)box(a,b,v-.121,v+.121,beam-.042,beam+.009,steel)
     level(0)
   }
 }
 // Place twin bents symmetrically about the actual river, not the
 // midpoint of the mapped crossing. Keep the stream visible between them.
 const mid=reach17(x,z)
 const shift=(u)=>{
  const {d,sign}=reach17(...W(u,0))
  return d*sign
 }
 const center=-mid.d*mid.sign*2/(shift(1)-shift(-1))
 const water=flow17(mid.r)
 const baseY=water-1.05
 for(const side of [-1,1]){
   const start=center+side*(road?5.78:5.35)
   const span=road?1.32:narrow?.56:1.12
   // Concrete pile caps cast below the riverbed.
   const width=w*(road?.88:.95)
   const cap=beam-(road?.58:narrow?.24:.39)
   box(start-span,start+span,-width,width,cap,beam,stone,2,true)
   const foot=(a,b,l,r,y)=>section(a,b,l,r,0).map(([X,,Z])=>[X,y,Z])
   const pad=foot(start-.94,start+.94,-width*.88,width*.88,water+.23)
   sides(foot(start-.94,start+.94,-width*.88,width*.88,baseY),pad,soffit,2)
   quad(pad,stone,2)
   for(const t of [-1,1]){
     const v=t*width*.64,h=road?.48:narrow?.18:.27
     const a=foot(start-h,start+h,v-h,v+h,water+.21)
     if(!road&&!narrow){
       // Forked angled supports under the wide timber walkway.
       for(const sign of [-1,1]){
         const u=start+sign*.81
         sides(a,section(u-h,u+h,v-h,v+h,cap),stone,2)
       }
     }else{
       const top=h*1.14
       sides(a,section(start-top,start+top,v-top,v+top,cap),stone,2)
     }
   }
   level(1)
   box(start-span-.04,start+span+.04,-width-.05,width+.05,cap+.03,cap+.098,white,2)
   level(2)
   for(const r of beams){
     const v=r*w
     box(start-.26,start+.26,v-.26,v+.26,beam-.09,beam+.058,iron)
   }
   level(0)
 }
 if(!road){
   // Light, cross-laid timber. Individual planks share one baked atlas
   // material with the frame, even at the nearest detail level.
   const n=Math.round(len/.189),pitch=len/n,y=.117
   for(let i=0;i<n;i++){
     const a=-E+i*pitch,b=a+pitch
     const col=wood[(i*43+Math.floor(i*.792))%wood.length]
     const y0=y-.027*Math.max(0,1-i/4),y1=y-.027*Math.max(0,1-(n-i-1)/4)
     const s=-outer+.013,t=outer-.013
     const A=p(a+.007,s,y0),B=p(a+.007,t,y0),C=p(b,t,y1),D=p(b,s,y1)
     quad([A,B,C,D],col,1,.86,1)
     level(1)
     quad([p(a,s,y0),p(a,t,y0),B,A],0x796046)
     level(0)
     quad([p(a+.007,t,rim),p(b,t,rim),C,B],col,1,.59,.86)
     quad([p(b,s,rim),p(a+.007,s,rim),A,D],col,1,.59,.86)
   }
   const bays=Math.ceil((len-.2)/2.11),step=(len-.2)/bays
   for(const side of [-1,1]){
     const z=side*w
     for(let j=0;j<=bays;j++){
       const a=.1-E+j*step,b=a+step
       level(0)
       box(a-.038,a+.038,z-.04,z+.04,.097,1.237,zinc)
       level(1)
       box(a-.078,a+.078,z-.081,z+.081,.113,.181,steel)
       if(j===bays)break
       level(0)
       box(a,b,z-.045,z+.045,1.214,1.284,silver,4,true)
       box(a,b,z-.026,z+.026,.248,.293,zinc)
       level(1)
       box(a,b,z-.024,z+.024,1.093,1.127,silver)
       const bars=Math.ceil(step/.145)
       for(let i=1;i<bars;i++){
         const u=a+i*step/bars
         quad([p(u-.013,z,.289),p(u+.013,z,.289),p(u+.013,z,1.102),p(u-.013,z,1.102)],zinc)
         level(2)
         quad([p(u,z-.013,.289),p(u,z+.013,.289),p(u,z+.013,1.102),p(u,z-.013,1.102)],silver)
         level(1)
       }
     }
   }
 }
 finish(label,true)
 if(road){
   const geometry=new T.BufferGeometry(),position=[],kinds=[],index=[]
   const lane=k==='milosaMost17'?3.9:3.75
   function patch(kind,points){
     const n=kinds.length
     for(const q of points){position.push(...q);kinds.push(kind)}
     index.push(n,n+1,n+2,n,n+2,n+3)
   }
   const lot=Math.ceil(len/.96),step=len/lot
   for(let i=0;i<lot;i++){
     const a=-E+i*step,b=a+step
     patch(1,section(a,b,-lane,lane,.003))
     for(const sign of [-1,1]){
       const v=lane*sign,r=outer*sign,lip=v+.16*sign
       patch(3,section(a,b,Math.min(lip,r),Math.max(lip,r),.1))
       patch(11,section(a,b,Math.min(v,lip),Math.max(v,lip),.106))
       for(const [offset,lo,hi] of [[r,rim,.1],[v,.003,.106],[lip,.1,.106]]){
          patch(11,[p(a,offset,lo),p(b,offset,lo),p(b,offset,hi),p(a,offset,hi)])
       }
       // Match the painted edge strips on the wider Kneza Miloša road.
       if(lane>3.8){
         const y=(lane-.36)*sign
         patch(10,section(a,b,y-.06,y+.06,.018))
       }
     }
   }
   for(let a=-E;a<E;a+=8.8)patch(10,section(a,Math.min(E,a+3.8),-.0695,.0695,.021))
   for(const u of [-E,E]){
     for(const [v,r,h] of [[-lane,lane,.003],[-outer,-lane-.16,.1],[lane+.16,outer,.1],[-lane-.16,-lane,.106],[lane,lane+.16,.106]]){
       patch(11,[p(u,v,rim),p(u,r,rim),p(u,r,h),p(u,v,h)])
     }
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
   geometry.setAttribute('surface',new T.Float32BufferAttribute(kinds,1))
   geometry.setAttribute('stamp',new T.BufferAttribute(new Int16Array(kinds.length*2),2,true))
   geometry.setAttribute('shore14',new T.BufferAttribute(new Uint8Array(kinds.length),1,true))
   geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere()
   geometry.userData.stops=[index.length,index.length,index.length]
   const roadway=new T.Mesh(geometry,surface||new T.MeshStandardMaterial({color:0x645f59,side:T.DoubleSide}))
   roadway.name=label+' · kolovoz i trotoari'
   roadway.receiveShadow=true;roadway.renderOrder=4
   root.add(roadway)
 }
 root.updateMatrixWorld(true)
 return root
}
export const createQuayBridges17=surface=>bridges.map(bridge=>make(bridge,surface))
