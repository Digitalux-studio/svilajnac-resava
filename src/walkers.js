import * as T from 'three'
import {rise} from './promenade.js'
import {ground} from './layout.js'

import {peopleBatches} from "./peopleMeshes.js"
import {cycleLength} from './peopleRig.js'

const neutral=new T.Color(0xffffff)

// Coverage dithering avoids sorting every passing body panel or jacket.
// Instanced attributes are private to this batch, never added to parked cars.
export function instancePool(scene,source,material,count,name,shadow=false){
  const geo=source.clone(),mat=material.clone()
  const fade=new T.InstancedBufferAttribute(new Float32Array(count),1)
  fade.setUsage(T.DynamicDrawUsage);geo.setAttribute('lifeOpacity',fade)
  const wheel=material.userData.lifeWheel?new T.InstancedBufferAttribute(new Float32Array(count),1):null
  if(wheel)geo.setAttribute('lifeWheel',wheel.setUsage(T.DynamicDrawUsage))
  mat.customProgramCacheKey=()=>'life:'+material.customProgramCacheKey()
  mat.onBeforeCompile=(shader,renderer)=>{
    material.onBeforeCompile(shader,renderer)
    shader.vertexShader='attribute float lifeOpacity; varying float vLifeOpacity;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLifeOpacity=lifeOpacity;')
    shader.fragmentShader='varying float vLifeOpacity;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      if(vLifeOpacity<.999){
        float level=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(level>vLifeOpacity)discard;
      }
    `)
  }
  const m=new T.InstancedMesh(geo,mat,count)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.setColorAt(0,neutral)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.name=name;m.count=0;m.visible=false;m.receiveShadow=shadow;m.castShadow=false;m.frustumCulled=false
  scene.add(m)
  return {
    mesh:m,
    begin(){m.count=0;m.visible=false},
    put(matrix,tint,amount=1,angle=0){
      if(m.count>=count||amount<=.001)return
      const i=m.count++
      m.setMatrixAt(i,matrix);m.setColorAt(i,tint||neutral);fade.setX(i,amount)
      if(wheel)wheel.setX(i,angle)
    },
    flush(){
      if(!m.count)return
      m.visible=true
      m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,m.count*3)
      fade.clearUpdateRanges();fade.addUpdateRange(0,m.count)
      if(wheel){wheel.clearUpdateRanges();wheel.addUpdateRange(0,m.count);wheel.needsUpdate=true}
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=fade.needsUpdate=true
    }
  }
}
export function makeWalkers(scene){
  const people=peopleBatches(scene)
  return (time,actors,quality=1)=>{
    people.start()
    for(const slot of actors)if(slot.alpha>.002){
      const y=ground(slot.x,slot.z)+.09+rise(slot.x,slot.z)
      people.emit(slot,y,time,quality)
    }
    people.finish()
  }
}

export function makeHero(scene){
  const hero=peopleBatches(scene,true)
  const actor={id:89,look:0,x:0,z:0,yaw:0,alpha:1,d:0,travel:0,motion:0,run:0,lift:0,
    turn:0,accel:0,land:0,altitude:0,glance:0,pitch:0,speed:0,phase:0,hero:true}
  const {clamp,smoothstep,lerp}=T.MathUtils
  let previous,contact=1
  return (time,avatar)=>{
    hero.start()
    if(avatar&&avatar.alpha>.001){
      if(actor.outfit!==avatar.outfit){
        actor.outfit=avatar.outfit
        actor.uniform12=null
        if(avatar.outfit){
          const c=new T.Color(avatar.outfit.color)
          actor.uniform12=new Float32Array([.17,.154,.14,0, .18+c.r*4.6,.18+c.g*3.9,.18+c.b*3.2,0, .38,.37,.42,0,1.32,1.29,1.21,0,.952,.935,.924,.51])
        }
      }
      const dx=actor.x-avatar.x,dz=actor.z-avatar.z,distance=Math.hypot(dx,dz)
      const dt=previous==null||distance>1.9?0:clamp(time-previous,0,.16)
      const speed=Math.abs(avatar.speed||0),altitude=avatar.lift||0
      const yaw=avatar.angle+Math.PI,turn=yaw-actor.yaw
      const angularSpeed=dt?Math.atan2(Math.sin(turn),Math.cos(turn))/dt:0
      const blend=dt?1-Math.exp(-dt*12):1
      const board=clamp(avatar.board||0,0,1),outside=1-smoothstep(board,0,.22)
      actor.board=board
      actor.side=avatar.side===1?1:-1
      actor.turn=lerp(actor.turn,clamp(angularSpeed*.265,-1,1)*outside,blend)
      actor.accel=lerp(actor.accel,dt?clamp((speed-actor.speed)/dt*.081,-1,1)*outside:0,blend)
      actor.glance=lerp(actor.glance,clamp(avatar.look||0,-1.04,1.04)*outside,blend)
      actor.pitch=lerp(actor.pitch,clamp(-(avatar.pitch||0),-.61,.65)*outside,blend)
      if(avatar.swing>=0&&avatar.swing<.35){
        const push=Math.sin(avatar.swing/.35*Math.PI)
        actor.turn+=.59*push;actor.accel+=.55*push
      }
      if(!dt||board)contact=1
      else if(actor.altitude>.001&&altitude<=.001)contact=0
      else contact+=dt
      actor.land=smoothstep(contact,0,.085)*(1-smoothstep(contact,.085,.32))
      actor.x=avatar.x;actor.z=avatar.z
      actor.yaw=yaw
      actor.alpha=avatar.alpha
      actor.speed=speed
      actor.motion=smoothstep(speed,.02,1.16)*outside
      actor.run=smoothstep(speed,1.51,5.49)*outside
      actor.altitude=altitude
      actor.lift=smoothstep(altitude,0,.71)
      // Actual travel keeps the stance foot fixed against the sidewalk.
      // Turn in place with small steps, then spring through the landing.
      const arc=dt*Math.min(Math.abs(angularSpeed),7)*.264
      const step=avatar.distance??(distance>.0001?Math.min(distance,8*dt):dt*speed)
      actor.phase=((dt?actor.phase:0)+(step+arc*(1-actor.motion))*(1-.93*actor.lift)*outside/
        cycleLength(hero.rig,actor.id,actor.run,1.012))%1
      hero.emit(actor,avatar.y,time,2)
    }
    hero.finish()
    previous=avatar&&avatar.alpha>.001?time:undefined
  }
}
