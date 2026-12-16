import * as T from 'three'
import {ground} from './layout.js'
import {clamp,wrap} from './simulation.js'
const {sin,cos,PI,abs,hypot}=Math
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const smooth=(a,b,x)=>{let k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)}

// Separate the sprung body from the camera pivot. Follow the path of
// travel during oversteer and keep the apex visible through tight bends.
export function chaseRig(){
 const arm=new T.Vector3(),probe=new T.Vector3()
 let dist=0,bank=0,speed=0,yaw=0,load=0,lead=0,last=null,x=0,z=0,loft=0,rear,mode
 let sway=0,accel=0
 return function(cam,g,dt,t,h,reset){
   const c=g.driving,back=!!g.held.KeyC,a=c.angle,cs=cos(a),sn=sin(a)
   const phone=g.touchAim&&!g.disaster
   const cut=reset||c!==last||hypot(x-c.x,z-c.z)>5||!dt
   const ease=(v,w,f)=>cut?w:v+(w-v)*(1-Math.exp(-f*dt))
   const m=reduced?0:1
   const v=hypot(c.speed,c.side)
   speed=ease(speed,v,3.1)
   const k=smooth(1,27,speed)
   // The camera cradle trails the chassis through a corner. The pitch and
   // lateral components settle independently of the faster suspension.
   const rollIn=smooth(1.8,9,v)
   sway=ease(sway,clamp((c.sway||0)*.026,-.35,.35)*rollIn,4.7)
   accel=ease(accel,clamp((c.surge||0)*.061,-.67,.51)*rollIn,5.6)
   load=ease(load,c.pitch*12,6)
   bank=ease(bank,clamp(c.yawRate*.019+c.roll*.14-sway*.023,-.039,.039),5.6)
   lead=ease(lead,clamp(c.yawRate*.63+(c.steer||0)*.84*rollIn,-.92,.92),6.3)
   const path=a-clamp(c.drift,-.45,.45)*(phone?.34:.64)*smooth(2,9,c.speed)
   yaw=cut?a:yaw+wrap(path-yaw)*(1-Math.exp(-dt*((phone?10.8:6.3)+abs(c.yawRate)*2.2)))
   if(g.t>g.lookTime&&v>(phone?.28:1)&&!(g.disaster&&(g.held.fire||g.held.KeyQ))){
     const r=Math.exp(-dt*(phone?5.8:3.6))
     g.orbit*=r;g.orbitY*=r
   }
   const angle=yaw+(back?PI:0)+g.orbit,sa=sin(angle),ca=cos(angle)
   const direct=back||abs(g.orbit)>.25
   const road=c.travel||0
   const texture=(sin(road*1.4)+.47*sin(road*2.16))*(.003+.014*c.loose)*k*m
   const slope=ground(c.x-sn*6,c.z-cs*6)-h
   if(g.viewMode===1){
     cam.position.set(c.x-sn*1.05,h+1.246+c.heave*.38+c.pitch*.74+texture,c.z-cs*1.05)
     cam.rotation.set(-.096+.16*slope+.52*c.pitch-g.orbitY*.33,a+clamp(g.orbit,-1.45,1.45)-lead*.05,.34*c.roll*m,'YXZ')
     if(back){cam.position.x+=sn*3.15;cam.position.z+=cs*3.15;cam.position.y+=.31;cam.rotation.y+=PI}
     cam.fov=70+9*k*m
   }else{
     const span=5.59+.87*k+(.19*load+.24*accel)*m
     const height=1.21-.15*k+.26*(back?1:0)
     const arc=direct?0:sway*m*(phone?.55:1)
     arm.set(sa*span+ca*arc,1.24+k*.95+(g.disaster?0:g.orbitY*3.52)-.2*load*m-slope*.6,ca*span-sa*arc)
     if(phone)arm.y+=.52*(1-smooth(4,14,speed))
     const max=arm.length()
     arm.normalize()
     let clear=max
     for(const dx of [0,-.25,.25]){
       probe.set(c.x+ca*dx,height,c.z-sa*dx)
       clear=Math.min(clear,g.ray(probe,arm,max+.27,c.body)-.27)
     }
     clear=Math.max(.12,clear)
     dist=back!==rear||mode!==g.viewMode?clear:Math.min(clear,ease(dist,clear,5.5))
     const lift=smooth(4.7,1.5,dist)*2.62
     loft=Math.max(lift,ease(loft,lift,6))
     cam.position.set(c.x,height+h,c.z).addScaledVector(arm,dist)
     cam.position.y=Math.max(ground(cam.position.x,cam.position.z)+.49,cam.position.y+loft+texture+c.heave*.22)
     const ahead=direct?0:lead*smooth(4,12,v)
     cam.lookAt(c.x-sa*3.65+ca*ahead,h+1.11+slope*.54-.09*load*m,c.z-ca*3.65-sa*ahead)
     cam.fov=54.8+13.4*k*m+Math.max(0,4-dist)*3+clamp(v-speed,-3,3)*.28*m+Math.max(0,1.25-cam.aspect)*20
     cam.rotateZ(m*(direct?0:bank)*(phone?.56:1))
   }
   if(g.disaster){
     // Give the arcade sight continuous vertical control, including targets
     // above the roof, without pushing the chase camera beneath the street.
     const steady=g.viewMode===1?.027:.064
     cam.rotation.reorder('YXZ')
     cam.rotation.x=clamp(-steady-g.orbitY*.94,-1.11,1.31)
     cam.rotation.y=angle
   }
   x=c.x;z=c.z;last=c;mode=g.viewMode;rear=back
   return yaw
 }
}

// A short, interruptible transition. The simulation owns both endpoints,
// including a safe exit on the passenger side when the driver side is blocked.
export function boarding(g,c,p,inward,model,cam){
 const s=sin(c.angle),r=cos(c.angle),dx=p.x-c.x,dz=p.z-c.z
 const local=dx*r-dz*s,side=local>0?1:-1
 if(Math.abs(local)<.6||Math.abs(dx*s+dz*r)>1.95||!model.userData.door)return null
 const start=cam.position.clone(),q=cam.quaternion.clone(),fov=cam.fov
 const ang=p.angle,at=new T.Vector3(),out=new T.Quaternion()
 let age=0
 const end=()=>{model.userData.door(0,side)}
 return {end,car:c,get seated(){return inward?age>.655:age<.285},step(dt,time,shoulder){
   age+=dt
   if(age>=.94){end();return true}
   const f=age/.94,phase=inward?f:1-f
   const t=smooth(.19,.82,phase),height=ground(c.x,c.z)
   const x=side*(1.55-t**1.46*1.185),z=.109+.085*sin(PI*t)
   const door=smooth(.0,.3,f)*(1-smooth(.7,1,f))
   model.userData.door(door,side)
   const stride=smooth(0,.23,phase),enterAngle=c.angle+side*1.39
   shoulder.board(time,{
     x:p.x+(c.x+r*x+s*z-p.x)*stride,y:height+.067,z:p.z+(c.z-s*x+r*z-p.z)*stride,
     angle:ang+wrap(enterAngle-ang)*stride-side*1.39*t,
     speed:(1-stride)*.8,alpha:1-smooth(.78,1,t),lift:0,board:t,side
   })
   // Hold a three-quarter view through the middle of the door animation.
   const mid=new T.Vector3(side*3.16*r+s*3.99,1.38,3.99*r-side*3.16*s)
   const len=mid.length()
   mid.normalize();at.set(c.x,1.04,c.z)
   const gap=g.ray(at,mid,len+.2,c.body)-.2
   const factor=smooth(0,.32,f)*(1-smooth(.66,1,f))
   const dest=cam.position.clone();out.copy(cam.quaternion)
   const vf=cam.fov
   cam.position.copy(at).addScaledVector(mid,Math.max(1,gap))
   cam.position.y+=height+Math.max(0,3-gap)
   cam.lookAt(c.x+side*.61*r,1.04+height,c.z-side*.61*s)
   cam.position.lerpVectors(start,cam.position.clone(),smooth(0,.32,f)).lerp(dest,smooth(.66,1,f))
   cam.quaternion.slerpQuaternions(q,cam.quaternion.clone(),smooth(0,.32,f)).slerp(out,smooth(.66,1,f))
   cam.fov=(fov+(vf-fov)*f)*(1-factor)+46*factor
   return false
 }}
}
