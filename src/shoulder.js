import * as T from 'three'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {makeHero} from './walkers.js'
import {clamp,wrap} from './simulation.js'

// Keep the player body aligned to the resolved displacement. Sweep a small
// camera volume through the same Rapier scene used by the player controller.
export function shoulder(scene,shadow){
 const body=makeHero(scene),shade=shadow(.75,.58)
 shade.material=shade.material.clone();shade.material.opacity=.5
 scene.add(shade)
 const at=new T.Vector3(),arm=new T.Vector3(),probe=new T.Vector3(),ax=new T.Vector3()
 let last=false,dist=0,turn=0,speed=0,bank=0,zoom=0,lift=0,pan=0,steer=0
 const follow=(a,b,h,t)=>a+(b-a)*(1-Math.exp(-h*t))
 function hide(time){
   last=false;bank=0;shade.visible=false;body(time,null)
 }
 function step(cam,g,dt,time){
   const p=g.p,level=ground(p.x,p.z)+rise(p.x,p.z)
   const air=g.viewMode===2
   const sn=Math.sin(p.angle),cs=Math.cos(p.angle)
   let alpha=1
   speed=last?follow(speed,g.onFootSpeed||0,17,dt):0
   const heading=speed>.38&&g.onFootSpeed>.1?g.onFootAngle:p.angle
   turn=last?turn+wrap(heading-turn)*(1-Math.exp(-dt*(speed>.38?16:7))):p.angle
   bank=follow(bank,(+!!g.held.KeyD-+!!g.held.KeyA)*Math.min(1,speed*.3),7,dt)
   if(!air){
     zoom=last?follow(zoom,+!!g.zoom,11,dt):+!!g.zoom
     pan=last?follow(pan,clamp(wrap(p.angle-steer)/Math.max(.008,dt),-2,2),6,dt):0
     steer=p.angle
     lift=last?follow(lift,g.lift,10,dt):g.lift
     const lean=.63-.105*zoom+pan*.056
     const pitch=clamp(p.pitch,-1.01,.93)-.125
     const range=1.96*zoom+(1-zoom)*(3.35+.143*speed)
     const k=Math.cos(pitch)*range
     at.set(p.x,1.54+.44*g.lift+.56*lift,p.z)
     arm.set(sn*k+cs*lean,-Math.sin(pitch)*range,cs*k-sn*lean)
     const max=arm.length()
     arm.normalize()
     let clear=max
     for(let dx of [0,-.18,.18]){
       probe.copy(at)
       probe.x+=cs*dx;probe.z-=sn*dx
       clear=Math.min(clear,g.ray(probe,arm,max+.16)-.16)
     }
     clear=Math.max(.065,clear)
     dist=!last||!dt?clear:Math.min(clear,follow(dist,clear,6,dt))
     cam.position.copy(at).addScaledVector(arm,dist)
     const floor=ground(cam.position.x,cam.position.z)+rise(cam.position.x,cam.position.z)
     cam.position.y=Math.max(cam.position.y+level,floor+.36)
     alpha=dist>1.52?1:0
     const gaze=dist/range
     ax.set(p.x+cs*lean*gaze-sn*5,level+1.29+.34*g.lift+.66*lift+Math.tan(pitch)*5,p.z-sn*lean*gaze-cs*5)
     cam.lookAt(ax);cam.rotateZ((-.015*bank+.005*pan)*(1-zoom))
     if(!alpha){cam.position.set(p.x,level+p.y,p.z);cam.rotation.set(p.pitch,p.angle,0,'YXZ')}
     const target=g.zoom?44:58+speed*1.3
     cam.fov=last&&dt?follow(cam.fov,target,10,dt):target
   }
   const outfit=g.story?.active&&g.story.profile.outfit?g.story.outfits[g.story.profile.outfit]:null
   body(time,{x:p.x,y:level+.067+g.lift,z:p.z,speed,angle:turn,alpha,lift:g.lift,look:wrap(p.angle-turn),pitch:p.pitch,outfit,swing:g.t-g.swing26})
   shade.position.set(p.x,level+.107,p.z)
   shade.visible=alpha>.64&&g.lift<.52
   last=!air
 }
 function title(time){
   last=false;shade.visible=true;shade.position.set(-.59,.046,13.75)
   body(time,{x:-.59,y:.048,z:13.75,speed:0,angle:2.25+.033*Math.sin(time*.57),alpha:1,lift:0})
 }
 function board(t,pose){
   shade.visible=pose.board<.6
   shade.position.set(pose.x,pose.y+.035,pose.z)
   body(t,pose)
 }
 return {step,hide,title,board}
}
