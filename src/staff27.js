import {MathUtils,Vector3} from 'three'
import {peopleBatches} from './peopleMeshes.js'
import {workwear} from './staff27Fabric.js'

const {atan2,hypot,sin,cos,exp}=Math
const {smoothstep,clamp}=MathUtils

// Coordinates in each Visit's local metres. The first point is the
// employee's heel line and the second is the customer edge of the till.
// An optional third point is a clear spot to film the conversation
// where a display island or a trolley rail occupies the normal mark.
const stations={
 'braca-ilic-kriva':       [ .25,-4.81, .25,-3.64],
 'ex-caffe':               [ .26,-7.31, .26,-6.03],
 'milanovic-kriva-43':     [1.41,-4.85,1.41,-3.42,1.44,-3.11],
 'tehnomedia-14201040887': [ .04,-9.10, .04,-7.86],
 'mts':                    [ .03,-4.97, .03,-3.78],
 'yettel-13056315016':     [-.03,-6.84,-.03,-5.71],
 'planeta-sport':          [1.66,-7.77,1.66,-6.57],
 'metro-obuca':            [-.01,-7.77,-.01,-6.67],
 'opposite':               [ .02,-7.89, .02,-6.68],
 'lidl-1434005096':        [-1.76,-5.21,-1.99,-3.42,-1.98,-2.48],
 'gomex-1159124521':       [2.42,-5.47,1.56,-4.47,1.35,-4.01],
 'aman-plus':              [-2.01,-5.48,-1.54,-4.59,-1.26,-4.19],
 'alexandar-cosmetics':    [-.06,-7.41,-.06,-6.27],
 'bonbon':                 [ .66,-5.10, .66,-3.80],
 'matis-13618725395':      [2.24,-8.82,2.24,-7.66]
}

export function openCounter(scene,staff){
 const [x,z,cx,cz,mx=cx,mz=cz+.44]=stations[staff.id],outfit=workwear(staff)
 const mark=new Vector3(mx,1.595,mz)
 const batch=peopleBatches(scene,false,outfit)
 const yaw=.61*atan2(-x,-1.22-z),sn=sin(yaw),cs=cos(yaw)
 const eyeLine=new Vector3()
 const slot={id:250+staff.look,x,z,yaw,d:0,look:outfit.portrait,action:'serve',style:staff.look,
   alpha:1,uniform12:outfit.dye,contact:new Vector3(),interest:0,hello:8,reply:8,
   pose12(rig,pose,world){
     eyeLine.copy(rig.p[6]).applyMatrix4(pose[4]).applyMatrix4(world)
   }}
 let nearby=false,first=true
 return {
   x,z,eyeLine,counter:[cx,cz],
   viewpoint(p){
     // Shoppers may trigger service next to an island or behind the
     // counter. Keep their position if already facing the clerk from
     // the till. Otherwise film from the customer side for this shot.
     return hypot(p.x-mx,p.z-mz)<.55&&p.z-z>1.04?p:mark
   },
   greet(){
     // Held or rapidly repeated input mustn't pin the wrist mid-lift.
     if(slot.reply>1.64)slot.reply=0
   },
   tick(p,dt,time,ready,conversation=false){
     const dx=p.x-x,dz=p.z-z,d=hypot(dx,dz)
     slot.contact.set((cs*dx-sn*dz)/outfit.width,p.y,sn*dx+cs*dz).multiplyScalar(1/outfit.scale)
     const inFront=slot.contact.z>0
     if(!nearby&&(ready||d<2.7)&&inFront){nearby=true;slot.hello=0}
     if(!ready&&d>3.24)nearby=false
     slot.hello+=dt;slot.reply+=dt
     // The dialogue pauses simulation. Hold the welcoming pose during
     // this cutaway, then continue the same gesture on return to play.
     slot.conversation=conversation
     if(conversation){slot.reply=.755;slot.hello=1.4}
     const far=smoothstep(d,2.3,7.4),away=smoothstep(sin(time*.83+slot.id),.74,.98)
     const attention=inFront?(time<1.15||nearby||slot.reply<2.1?1:1-far*(.13+.83*away)):0
     const follow=first||conversation?1:1-exp(-7*dt)
     slot.interest+=follow*(attention-slot.interest)
     const eye=batch.rig.p[6],height=batch.rig.length+batch.rig.foot-.018+eye.y
     const glance=clamp(atan2(slot.contact.x,slot.contact.z),-1.16,1.16)
     const pitch=clamp(atan2(height-slot.contact.y,d/outfit.scale),-.29,.32)
     const watch=slot.interest
     slot.glance=(slot.glance||0)*(1-follow)+follow*(watch*glance+.19*(1-watch))
     slot.pitch=(slot.pitch||0)*(1-follow)+follow*(watch*pitch+.42*(1-watch))
     first=false
     batch.start();batch.emit(slot,0,time,2);batch.finish()
   },
   dispose:batch.dispose
 }
}
