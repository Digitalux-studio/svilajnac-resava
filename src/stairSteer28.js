// A held thumb can follow the bend of a real flight. The helper steers
// the same velocity used on the street. It never writes coordinates,
// advances the floor, or moves the player after the finger is lifted.
import {footStep28} from './passage28.js'
const {abs,atan2,sin,cos,min,max,PI}=Math
const wrap=a=>a-2*PI*Math.floor((a+PI)/(2*PI))
// Compensate for moderate thumb drift only when already walking straight
// through a nearby opening. A parallel walk along the pavement is untouched.
function threshold(g,w){
 const hand=g.walk28,d=hand.focus?.door
 if(!d||hand.distance>3.65||hand.inside?.floor||hand.inside?.onStair)return
 const x=g.p.x-d.x,z=g.p.z-d.z,depth=x*d.nx+z*d.nz,off=x*d.u+z*d.v
 if(abs(off)>min(1.07,d.width*.5+.28))return
 const dir=sin(w.heading)*d.nx+cos(w.heading)*d.nz
 if(abs(dir)<.925||depth*dir<-.34||depth< -1.84)return
 const toward=sin(w.heading)*d.u+cos(w.heading)*d.v
 if(abs(off-depth*toward/dir)>d.width*.5+.21)return
 const v=Math.sign(dir),lateral=max(-.38,min(.38,off/max(.38,abs(depth))))
 w.heading=atan2(d.nx*v+lateral*d.u,d.nz*v+lateral*d.v)
 w.offset=wrap(w.heading-w.raw)
 if(abs(depth)<1.36)w.pace=.80
}
// If a short upper landing ends at a wall, let the player see down
// the corridor as they arrive. Walk the last tread along its own axis.
function upperTurn(plan,s,heading){
 const state={id:plan.item.id,floor:s.floor+1,wing:s.upperWing,height:s.hi,onStair:false}
 const clear=a=>{
   const x=-sin(a),z=-cos(a)
   let v=state
   for(let n=1;n<=27;n++){
     v=footStep28(plan,v,s.end.x+x*n*.21,s.end.z+z*n*.21)
     if(!v||v.onStair)return (n-1)*.21
   }
   return 5.67
 }
 if(clear(heading)>1.47)return 0
 let best=1.84,turn=0
 for(const d of [-1.29,1.29,-1.56,1.56]){
   // The deeper view can be through a door into an adjoining room. Give
   // some weight to the free space either side of the chosen heading.
   const score=clear(heading+d)+clear(heading+d-.21)*.22+clear(heading+d+.21)*.22
   if(score>best){best=score;turn=d}
 }
 return turn
}
export function steerStair28(g,stick,freeLook){
 const hand=g.walk28,state=hand?.inside,p=g.p
 stick.pace=1;stick.pitch=stick.look=null
 if(!hand?.plan||freeLook||stick.strength<.12){
   stick.curve=null
   return
 }
 if(!stick.curve)threshold(g,stick)
 if(!state){stick.curve=null;return}
 let c=stick.curve
 if(c&&(c.item!==state.id||abs(wrap(stick.raw-c.raw))>.41)){
   stick.curve=null
   return
 }
 if(!c){
   if(!state.onStair)return
   const x=-sin(stick.heading),z=-cos(stick.heading)
   for(const s of hand.plan.flights){
     if(s.floor!==state.floor&&s.floor+1!==state.floor||state.height<s.lo-.01||state.height>s.hi+.01)continue
     const r=s.well,dx=p.x-r.x,dz=p.z-r.z
     const a=dx*r.u+dz*r.v,t=dz*r.u-dx*r.v+r.b
     if(abs(a)>r.a||t<0||t>2*r.b)continue
     // At the first millimetres past a stacked landing, two flights
     // share these coordinates. Select the lane on the actual storey.
     if(!s.straight&&t<s.run&&state.floor!==s.floor+(a*s.side>0?0:1))continue
     const dot=z*r.u-x*r.v
     if(abs(dot)<.74||!s.straight&&t>s.run+.10)continue
     const forward=dot>0?1:-1
     const up=s.straight?forward===1:a*s.side*forward>0
     const lane=up?s.side:-s.side
     c=stick.curve={s,up,lane,raw:stick.raw,item:state.id}
     break
   }
 }
 if(!c)return
 const {s,lane,up}=c,r=s.well,dx=p.x-r.x,dz=p.z-r.z
 const x=(dx*r.u+dz*r.v)*lane,z=dz*r.u-dx*r.v+r.b
 if(!state.onStair&&c.turn&&up&&state.floor===s.floor+1){
   const q=s.path.at(-2),t=(p.x-q.x)*(-sin(c.exit))+(p.z-q.z)*(-cos(c.exit))
   stick.look=c.exit+c.turn
   stick.pitch=-.125
   if(t>=.51*s.apron){
     stick.heading=stick.look
     stick.offset=wrap(stick.heading-stick.raw)
     stick.curve=null
   }
   return
 }
 if(!state.onStair||abs(x)>r.a||z<0||z>2*r.b){
   stick.curve=null
   return
 }
 const w=r.a*.5,k=s.run+s.turn*.5
 // Look slightly ahead of the current point on the stair centreline.
 // Round the two inside corners without clipping the central handrail.
 let ax,az
 if(s.straight){ax=-x;az=up?.57:-.57}
 else{
   const look=min(.42,s.turn*.4,w*.78)
   if(x>0&&k-z<w-x+.002||x<0&&k-z<x+w+.002){
     const shift=min(x+w,look)
     ax=-shift;az=k-z-(look-shift)
   }else if(x>0){
     const step=min(k-z,look)
     ax=w-x-(look-step);az=step
   }else{ax=-w-x;az=-look}
   if(k-z<.74)stick.pace=.54+.46*min(1,max(0,k-z-.3)/.44)
 }
 const next=atan2(-ax*lane*r.u+az*r.v,-ax*lane*r.v-az*r.u)
 stick.heading=next
 stick.offset=wrap(next-stick.raw)
 const left=s.straight?r.b*2-z:z
 if(up&&(s.straight||x<0)&&left<.86){
   if(c.turn==null){
     const q=s.path.at(-2)
     c.exit=atan2(q.x-s.end.x,q.z-s.end.z)
     c.turn=upperTurn(hand.plan,s,c.exit)
   }
   if(c.turn)stick.look=c.exit+c.turn*min(1,(.86-left)/.76)
 }
 const leaving=s.straight?up?2*r.b-z:z:x<0?z:Infinity
 const tilt=!s.straight&&z>s.run-.23?-.14:up?.105:-.41
 stick.pitch=tilt+(-.125-tilt)*max(0,min(1,(1.03-leaving)/.79))
}
