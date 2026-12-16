// A stair adds treads, stringers and rails to the room's vertex buffers.
// All dimensions are metres relative to the building datum, Euler YXZ.
// No separate meshes, materials, lights or draw calls per tread.
import {timberStair28} from './floorFinish28.js'
const {atan,atan2,hypot,abs,ceil,min}=Math
const oak=[0xbe8855,0xc79462,0xac7448,0xb37e52,0xbc8154]
const frames=[0x594438,0x353938,0x705140,0x493c32]
const styles=[0xb3a082,0x8c694d,0x758177,0x877973,0x9a6e47]
const brass=[0xc79756,0xae8e51,0xd6ae75,0x997241]
export function stairMesh28(s,emitBox,coarse=false){
 const r=s.well,{u,v,a}=r,{lo,hi,mid,run,turn,straight,n,seed}=s
 const L=2*r.b,yaw=atan2(-v,u)
 const wood=timberStair28(s.type)
 const rail=wood?frames[seed%4]:0x364446
 const cap=wood?0x996037:0x99a5a5,metal=wood?0x46423c:0x536163
 const trim=wood?0x6b402b:0x778080,plaster=wood?0xd4bfa0:0xc6c6bf
 const tread=wood?oak[seed%5]:0xb1ada2,treadMat=wood?1:2
 const stripe=wood?0xe1b87c:0x665e4b,side=s.side
 const lane=straight?0:side*a*.5,width=straight?2*a:a
 const edge=a-.043,front=.043,back=L-.043
 const panel=wood?styles[seed%5]:0x738a8d,handle=wood?brass[seed%4]:0xabb1b4
 function box(x,y,t,w,h,d,color,mat=0,pitch=0){
  // X = (u,v), Z = (-v,u). A positive rise along +Z has negative pitch.
  emitBox({x:r.x+x*u-(t-r.b)*v,z:r.z+x*v+(t-r.b)*u,y,w,h,d,color,mat,yaw,pitch,roll:0})
 }
 function guard(x0,t0,y0,x1,t1,y1,skipPosts=0){
  const across=t0===t1,length=across?abs(x1-x0):abs(t1-t0)
  const parts=ceil(length/(coarse?1.36:.72))
  const len=hypot(length,y1-y0)+.008
  const angle=across?0:-atan((y1-y0)/(t1-t0))
  function span(thick,ht,offset,c,mat){
    box((x0+x1)*.5,(y0+y1)*.5+offset,(t0+t1)*.5,
        across?len:thick,ht,across?thick:len,c,mat,angle)
  }
  // Reuse the post where the inclined rail meets a level guard.
  for(let i=skipPosts&1;i<=parts-(skipPosts>>1);i++){
    const f=i/parts,x=x0+(x1-x0)*f,t=t0+(t1-t0)*f,y=y0+(y1-y0)*f
    const w=i===0||i===parts?.05:.029
    box(x,y+.461,t,w,.954,w,rail,3)
    if(!coarse&&w>.04)box(x,y+.021,t,.068,.057,.068,wood?0x85603a:metal,3)
  }
  span(.071,.061,.944,cap,wood?1:3)
  if(!coarse){
    span(.021,.023,.386,metal,3)
    span(.021,.023,.632,metal,3)
  }
 }
 function incline(center,dir,low,high){
   const rise=(high-low)/n,going=run/(n-1)
   const pos=d=>dir>0?d:run-d
   const treadWidth=width-.092
   const th=high-low,slant=-dir*atan2(th,run),span=hypot(run,th)
   // The support must clear the last nosing at the steepest pitch. If its
   // upper face follows the foot ramp directly it cuts through the treads.
   const drop=rise+.061,soffit=.117
   // The lowest pair of flights stands on a solid plinth. Continuing
   // flights have a suspended inclined soffit so people below keep headroom.
   for(let j=0;j<n;j++){
     const z=pos(j*going),y=low+rise*(j+1),last=j===n-1
     const d=last?.037:going
     const base=s.below?low+th*j/(n-1)-drop-.011:lo
     const depth=s.below&&!coarse?.04:d
     const top=y-(coarse&&!last?0:last?.019:.039)
     box(center,(top+base)*.5,z+dir*(last?-.5:.5)*depth,treadWidth-.018,top-base,depth,
       coarse&&!last?tread:plaster,coarse&&!last?treadMat:0)
     if(last||coarse)continue
     const finish=wood?oak[(seed+3*j+(dir>0?1:0))%5]:tread
     box(center,y-.021,pos((j+.5)*going-.01),treadWidth,.042,going+.023,finish,treadMat)
     box(center,y-.017,z-dir*.026,treadWidth+.002,.024,.01,trim,wood?1:3)
     box(center,y+.001,z+dir*.021,treadWidth-.063,.002,.022,stripe,wood?1:3)
     if(j%3===1){
       const x=center+dir*(treadWidth*.5-.133)
       box(x,y-.099,z-dir*.007,.128,.047,.017,metal,3)
       box(x,y-.103,z-dir*.017,.098,.021,.005,wood?0xffce81:0xffead2,6)
     }
   }
   const m=(high+low)*.5
   if(s.below)box(center,m-drop-.5*soffit*span/run,run*.5,width-.105,soffit,span,wood?0x836143:0x989688,treadMat,slant)
   for(const sign of [-1,1]){
     const x=center+sign*(width*.5-.043)
     if(s.below)box(x,m-.181,run*.5,.068,.281,span-.055,trim,treadMat,slant)
     box(x,m+.022,run*.5,.078,.224,span-.052,trim,wood?1:3,slant)
     guard(x,pos(dir>0?front:0),low,x,pos(dir>0&&!straight?run:run-front),high)
   }
 }
 incline(lane,1,lo,straight?hi:mid)
 if(!straight){
   incline(-lane,-1,mid,hi)
   const z=run+turn*.5
   box(0,mid-.116,z,2*a-.015,.157,turn-.009,plaster,2)
   box(0,mid-.022,z,2*a-.024,.044,turn,tread,wood?10:9)
   box(0,mid-.124,run+.042,2*a-.031,.171,.08,trim,wood?1:3)
   box(0,mid+.944,run,.09,.06,.068,cap,wood?1:3)
   guard(-edge,back,mid,edge,back,mid)
   for(const sign of [-1,1])guard(sign*edge,run,mid,sign*edge,back,mid,3)
   if(!s.below)box(0,lo+(mid-lo-.156)*.5,z,2*a-.109,mid-lo-.156,turn-.004,plaster)
 }
 // Deck fascias seal the slab edges. Only the topmost storey closes the
 // other half; on intermediate storeys it is the start of the next flight.
 const rim=hi-.086
 for(const sign of [-1,1]){
    box(sign*(a-.033),rim,L*.5,.096,.187,L+.032,trim,wood?1:3)
    if(!s.above)guard(sign*edge,front,hi,sign*edge,back,hi,3)
 }
 box(0,rim,.032,2*a-.16,.19,.096,trim,wood?1:3)
 box(0,rim,L-.032,2*a-.16,.19,.096,trim,wood?1:3)
 if(!s.above){
   if(straight)guard(-edge,front,hi,edge,front,hi)
   else{
     guard(side*edge,front,hi,-side*.043,front,hi,2)
     guard(-edge,back,hi,edge,back,hi)
   }
 }
 if(s.below)return
 // The rectangular volume under the return becomes a panelled, built-in
 // cupboard complete with a recessed toe kick and an overhead compartment.
 if(!straight){
   const x=-lane,h=hi-lo-.187,w=a-.086
   box(x,lo+h*.5,.037,w,h,.064,trim,wood?1:3)
   const lower=min(2.09,h-.22)
   function pair(y,height,high){
     for(const sign of [-1,1]){
       const px=x+sign*w*.248
       box(px,y,-.006,w*.478,height,.032,panel,wood?1:2)
       if(!coarse){
         box(px,y,-.023,w*.478-.088,height-.105,.008,wood?0xb08761:0x869b9d,wood?1:2)
         const cy=high?y-height*.5+.117:lo+1.045
         box(x+sign*.056,cy,-.048,.021,high?.084:.179,.042,handle,3)
       }
     }
   }
   pair(lo+.073+lower*.5,lower,false)
   pair(lo+lower+.09+(h-lower-.119)*.5,h-lower-.119,true)
   box(x,lo+.046,.013,w,.083,.053,trim,treadMat)
 }
 if(coarse)return
 // Recessed side drawers, or small doors below a public stair's return.
 // They stay within the skirting so a narrow aisle is still fully usable.
 const bank=straight?1:-side,t=straight?run-1.43:run*.46
 const bankWidth=min(1.52,run*.64)
 const height=wood&&seed%3!==0?.81:1.31
 box(bank*(a-.044),lo+.127+height*.5,t,.035,height,bankWidth,trim,treadMat)
 const rows=height>1?1:3,hh=height/rows
 for(const sign of [-1,1]){
   const z=t+sign*bankWidth*.248
   for(let j=0;j<rows;j++){
     const y=lo+.127+(j+.5)*hh
     box(bank*(a-.019),y,z,.023,hh-.015,bankWidth*.476,panel,treadMat)
     box(bank*(a+.003),rows>1?y+.031:y+.095,rows>1?z:t+sign*.071,
         .037,rows>1?.022:.197,rows>1?.184:.028,handle,3)
   }
 }
 box(bank*(a-.018),lo+height+.141,t,.069,.033,bankWidth+.052,trim,treadMat)
 for(const sign of [-1,1])box(sign*edge,lo+.054,L*.5,.031,.102,L-.033,trim,treadMat)
 box(0,lo+.053,L-.046,2*a-.058,.102,.037,trim,treadMat)
}
