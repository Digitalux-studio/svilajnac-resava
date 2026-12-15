import {island18} from './petra18.js'
import {rise,people,promenades} from './promenade.js'
import * as T from 'three'
import {data,ground,nearby} from './layout.js'
import {makeWalkers,instancePool} from './walkers.js'
import {createParkedCar} from './models.js'
import {trafficDents12} from './damageView12.js'

const {min,max,cos,sin,hypot,floor,abs,atan2,exp,sqrt,PI}=Math
const {clamp,smoothstep:smooth,lerp}=T.MathUtils
const sq=x=>x*x
import {mix32,rand,length2,validSurface,obstacles,createTraffic} from './traffic12.js'
const paint=[0xb5b7b2,0x464e53,0x76221b,0x21436b,0xc4b79e,0x284644,0xc8cecf,0x22262c,0x7f898f,0xd2d0c8,0x71363b,0x345775].map(c=>new T.Color(c))
const tint=new T.Color(0xffffff)
import {localize} from './neighbors8.js'
import {createLiving} from './living8.js'
import {poseEncounter} from './encounter26.js'
const pedCount=[3,6,8],distanceWalk=[54,74,92]

// Build short continuous promenades along real footways and road edges.
// Invalid spans (side streets, the fountain, fences, building entrances)
// split a route, so a walker never cuts across the road between segments.
function promenadeIndex(space){
  const ways=new Map(),compiled=new Map()
  for(const r of data.roads)if(r[2]>=2){
    if(!ways.has(r[5]))ways.set(r[5],[])
    ways.get(r[5]).push(r)
  }
  function trace(r,sign,serial,out){
    const [,width,kind,c,bridge,osmid]=r
    const pedestrian=kind===4
    let points=[],dist=0,number=0
    const base=mix32(osmid+(serial+2)*91771+sign*57891)
    function close(){
      if(dist>=5.4){
        const id=mix32(base+number*11)
        const center=points[points.length>>1]
        const speed=1.044+.346*rand(id+1)
        out.push({points,dist,id,speed,phase:rand(id+9)*75,x:center.x,z:center.z,
          bias:pedestrian?1:1.57,turn:11+rand(id+3)*19})
      }
      number++;points=[];dist=0
    }
    for(let i=2;i<c.length;i+=2){
      const x=c[i-2],z=c[i-1],dx=c[i]-x,dz=c[i+1]-z
      const len=hypot(dx,dz)
      if(len<.1)continue
      const n=Math.ceil(len/.632),centre=hypot(x,z-160)<660
      const offset=pedestrian?min(.39,width*.098):.5*width+(bridge ? .789 : kind===3 ? (centre?1.07:.595) : (centre ? .684 : .36))
      for(let j=0;j<=n;j++){
        const t=j/n,X=x+t*dx-sign*offset*dz/len,Z=z+t*dz+sign*offset*dx/len
        if(island18(X,Z)||!validSurface(X,Z,false)||!space.clear(X,Z,.379)||sq(X+55.43)+sq(Z-109.34)<30.8){
          if(points.length)close()
          continue
        }
        if(points.length){
          const last=points[points.length-1],step=hypot(X-last.x,Z-last.z)
          if(step<.045)continue
          if(step>1.1||dist>31+17*rand(base+number)||!space.clear((X+last.x)*.5,(Z+last.z)*.5,.348))close()
          else dist+=step
        }
        points.push({x:X,z:Z,s:dist})
      }
    }
    if(points.length)close()
  }
  let extra
  function get(p,radius){
    const ids=new Set(),result=[]
    for(const r of nearby(p.x,p.z,radius+41)){
      if(r[6]<2||ids.has(r[12]))continue
      ids.add(r[12])
      let tracks=compiled.get(r[12])
      if(!tracks){
        tracks=[]
        const lines=ways.get(r[12])||[]
        lines.forEach((line,i)=>{
          if(line[2]===4)trace(line,rand(line[5])>.5?1:-1,i,tracks)
          else for(const sign of [-1,1])trace(line,sign,i,tracks)
        })
        if(compiled.size>=132)compiled.delete(compiled.keys().next().value)
        compiled.set(r[12],tracks)
      }
      for(const track of tracks){
        const d=length2(track,p)
        if(d<sq(radius+track.dist*.5))result.push({track,rank:d*track.bias*(.74+rand(track.id)*.56)})
      }
    }
    if(p.z> -45&&p.z<302&&p.x> -164&&p.x<48){
      if(!extra){
        extra=[]
        promenades.forEach((f,i)=>trace(['',0,4,f,0,819154+i],0,i,extra))
      }
      for(const track of extra){
        const d=length2(track,p)
        if(d<sq(radius+track.dist*.5))result.push({track,rank:d*(.5+rand(track.id)*.64)})
      }
    }
    return result
  }
  return get
}
function walkStep(actor,time){
  const {track}=actor
  const {points,dist,speed,phase,turn}=track
  const span=min(dist,4.6+rand(actor.id)*6.3),start=(dist-span)*.5
  const ramp=.63,duration=span/speed+ramp,half=duration+turn
  const age=time+phase,k=floor(age/half),back=k%2!==0,t=age-half*k
  const covered=t<ramp?speed*t*t/(2*ramp):t<duration-ramp?(t-.5*ramp)*speed:
    span-speed*sq(max(0,duration-t))/(2*ramp)
  const s=start+(back?span-covered:covered)
  actor.action=t>duration+.34&&t<half-.91?actor.job:null
  actor.beat=(max(0,t-duration-.34)/(actor.job==='photo'?6.3:5.53))%1
  let lo=0,hi=points.length-1
  while(hi-lo>1){const j=(lo+hi)>>1;if(points[j].s>s)hi=j;else lo=j}
  const a=points[lo],b=points[hi],f=(s-a.s)/(b.s-a.s)
  actor.x=lerp(a.x,b.x,f);actor.z=lerp(a.z,b.z,f)
  actor.motion=smooth(t,0,ramp)*(1-smooth(t,duration-ramp,duration))
  actor.travel=k*dist+covered
  const prev=points[max(0,lo-1)],next=points[min(points.length-1,hi+1)]
  const dx=lerp(b.x-prev.x,next.x-a.x,f),dz=lerp(b.z-prev.z,next.z-a.z,f)
  actor.yaw=atan2(dx,dz)+(back?PI:0)+PI*(.48*smooth(t,duration+.12,duration+.71)+.52*smooth(t,half-1.1,half-.23))
}

function carModels(scene){
  const groups=[]
  for(let i=0;i<4;i++){
    const body=createParkedCar(0xffffff,i)
    groups.push(body.children.map(m=>trafficDents12(instancePool(scene,m.geometry,m.material,16,'Gradski saobraćaj',true))))
  }
  const matrix=new T.Object3D()
  return cars=>{
    for(const group of groups)for(const batch of group)batch.begin()
    for(const o of cars){
      if(o.alpha<.004)continue
      const x=o.x,z=o.z,dx=o.dx,dz=o.dz
      const pitch=atan2(ground(x+dx*1.3,z+dz*1.3)-ground(x-dx*1.3,z-dz*1.3),2.6)
      const roll=atan2(ground(x-dz*.81,z+dx*.81)-ground(x+dz*.81,z-dx*.81),1.62)
      matrix.position.set(x,ground(x,z)+.025,z)
      matrix.rotation.set(pitch,o.yaw,roll,'YXZ');matrix.updateMatrix()
      const lanes=groups[o.style]
      lanes[0].dent(o.dents);lanes[1].dent(o.dents)
      lanes[0].put(matrix.matrix,paint[o.color],o.alpha)
      lanes[1].put(matrix.matrix,tint,o.alpha,o.wheel||0)
    }
    for(const group of groups)for(const batch of group)batch.flush()
  }
}
function groundShadows(scene){
  const pixels=new Uint8Array(32*32*4)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const h=hypot((x-15.5)/15.5,(y-15.5)/15.5)
    pixels[(x+y*32)*4+3]=floor(244*(1-smooth(h,.28,1)))
  }
  const texture=new T.DataTexture(pixels,32,32,T.RGBAFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.52})
  const geo=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const shadow=instancePool(scene,geo,mat,48,'Senke prolaznika i vozila')
  const transform=new T.Object3D()
  function place(o,vehicle){
    if(o.alpha<.011)return
    const {x,z}=o
    transform.position.set(x,ground(x,z)+(vehicle ? .042 : .106+rise(x,z)),z)
    if(vehicle){
      const pitch=atan2(ground(x+o.dx,z+o.dz)-ground(x-o.dx,z-o.dz),2)
      const roll=atan2(ground(x-o.dz,z+o.dx)-ground(x+o.dz,z-o.dx),2)
      transform.rotation.set(pitch,o.yaw,roll,'YXZ')
      transform.scale.set(3.12,1,5.745)
    }else{
      transform.rotation.set(0,o.yaw,0)
      transform.scale.set(.826,1,1.033)
    }
    transform.updateMatrix();shadow.put(transform.matrix,tint,o.alpha)
  }
  return (cars,actors)=>{
    shadow.begin()
    for(const car of cars)place(car,true)
    for(const actor of actors)place(actor,false)
    shadow.flush()
  }
}
function refreshActors(state,g,distance,limit){
  const p=g.p,list=state.getWalks(p,distance)
  const existing=new Map(state.walkers.map(o=>[o.id,o]))
  for(const item of list)if(existing.has(item.track.id))item.rank*=.718
  // Keep walking routes clear of the family, leash and delivery areas.
  // Retire a whole routine at selection time instead of hiding it mid-step.
  const selected=[]
  for(const item of list.sort((a,b)=>a.rank-b.rank)){
    const t=item.track
    if(t.conflict==null){
      const span=min(t.dist,4.6+rand(t.id)*6.3)
      t.conflict=t.points.some(v=>abs(v.s-t.dist*.5)<span*.5+.59&&(
        hypot(v.x+53.5,v.z-122)<5.1||hypot(v.x+5.8,v.z-8.2)<4||
        state.cast.some(a=>a!==state.cast[0]&&length2(v,a)<1.69)))
    }
    if(t.conflict)continue
    selected.push(item)
    if(selected.length===limit)break
  }
  const chosen=[],used=new Set()
  for(const {track} of selected)if(existing.has(track.id))used.add(existing.get(track.id).look)
  for(const {track} of selected){
    let actor=existing.get(track.id)
    if(!actor){
      let look=track.id%24
      for(let i=0;i<24&&used.has(look);i++)look=(look+5)%24
      used.add(look)
      actor=localize({track,id:track.id,look,alpha:0,speed:track.speed})
    }
    chosen.push(actor)
  }
  state.walkers=chosen
}
function sidestep(o,x,z,space){
  if(!validSurface(x,z,false)||!space.clear(x,z,.319))return false
  o.x=x;o.z=z
  return true
}
function avoidWalkers(actors,space,time,dt,initial,player){
  for(const a of actors){
    a.lastYaw=initial?undefined:a.yaw
    a.lastX=a.x;a.lastZ=a.z
    walkStep(a,time)
    a.vx=sin(a.yaw)*a.speed*a.motion;a.vz=cos(a.yaw)*a.speed*a.motion
    a.avoidX=0;a.avoidZ=0
    // Choose once which side to pass and hold that side until clear.
    // A moving person should not disappear when the player stops to look.
    if(player&&length2(a,player)<9){
      const u=player.x-a.x,v=player.z-a.z,x=sin(a.yaw),z=cos(a.yaw)
      const gap=u*x+v*z,cross=u*z-v*x
      const bias=(1-smooth(gap,.33,2.24))*smooth(gap,-1.39,-.24)*a.motion
      if(bias>.001&&abs(cross)<1.16){
        if(!a.pass)a.pass=abs(cross)>.095?(cross<0?1:-1):(a.id&1?1:-1)
        const m=a.pass*clamp(.987+a.pass*cross,0,1.04)*bias
        a.avoidX=m*z;a.avoidZ=-m*x
      }else a.pass=0
    }else a.pass=0
  }
  // Predict the closest approach and sidestep on the paved surface only.
  for(let i=0;i<actors.length;i++){
    const a=actors[i]
    for(let j=i+1;j<actors.length;j++){
      const b=actors[j]
      if(length2(a,b)>6.35)continue
      let x=a.vx-b.vx,z=a.vz-b.vz
      const speed=hypot(x,z)
      if(speed<.052)continue
      x/=speed;z/=speed
      const u=b.x-a.x,v=b.z-a.z,gap=u*x+v*z,cross=u*z-v*x
      if(abs(cross)>.93||gap<-.86)continue
      const bias=.5*(.93-abs(cross))*(1-smooth(gap,.31,1.39+speed*.24))*smooth(gap,-.86,-.05)
      const sign=cross>0?1:-1,dx=-sign*z*bias,dz=sign*x*bias
      a.avoidX+=dx;a.avoidZ+=dz
      b.avoidX-=dx;b.avoidZ-=dz
    }
  }
  const blend=initial?1:1-exp(-dt*8.41)
  for(const a of actors){
    const reach=a.pass?1.04:.55
    a.stepX=lerp(a.stepX||0,clamp(a.avoidX,-reach,reach),blend)
    a.stepZ=lerp(a.stepZ||0,clamp(a.avoidZ,-reach,reach),blend)
    if(abs(a.stepX)+abs(a.stepZ)>.006){
      const x=a.x,z=a.z
      for(let factor=1;factor>.2;factor*=.68){
        if(sidestep(a,x+factor*a.stepX,z+factor*a.stepZ,space))break
      }
    }
  }
  for(let i=0;i<actors.length;i++){
    const a=actors[i]
    for(let j=i+1;j<actors.length;j++){
      const b=actors[j],d2=length2(a,b)
      if(d2>.433)continue
      const dist=sqrt(d2)||.001,k=(.66-dist)/(2*dist)
      const x=(a.x-b.x)*k,z=(a.z-b.z)*k
      const moved=sidestep(a,a.x+x,a.z+z,space)
      const ok=sidestep(b,b.x-x*(moved?1:2),b.z-z*(moved?1:2),space)
      if(!ok&&moved)sidestep(a,a.x+x,a.z+z,space)
    }
  }
  for(const a of actors){
    if(a.lastYaw==null||dt<=0){a.turn=0;a.odometer=a.travel;continue}
    const dx=a.x-a.lastX,dz=a.z-a.lastZ,advance=hypot(dx,dz)
    const shift=atan2(dx*cos(a.yaw)-dz*sin(a.yaw),dx*sin(a.yaw)+dz*cos(a.yaw))
    const target=a.yaw+clamp(shift,-.62,.62)*smooth(advance/dt,.18,.72)*a.motion
    const diff=target-a.lastYaw,delta=atan2(sin(diff),cos(diff))*(1-exp(-dt*13.1))
    a.yaw=a.lastYaw+delta
    a.turn=lerp(a.turn||0,clamp(.315*delta/dt,-1,1),blend)
    a.odometer+=min(advance,dt*2.07)+abs(delta)*.264*(1-a.motion)
    a.travel=a.odometer
  }
}
function walkerStep(o,p,fleet,dt,radius,driving,menu,initial,time){
  const d=o.d=sqrt(length2(o,p))
  let alpha=(1-smooth(d,radius*.866,radius))*smooth(d,driving?3.35:.42,driving?6:.743)
  let glance=0,pitch=0
  if(!menu&&d<6.5){
    const angle=atan2(p.x-o.x,p.z-o.z)-o.yaw
    const relative=atan2(sin(angle),cos(angle))
    const beat=.53+.47*sin(time*(1.88+.038*(o.id%11))+o.id)
    const salience=(1-smooth(d,2.16,6.5))*(1-smooth(abs(relative),1.29,2.17))*
      (1-smooth(d,1.34,3.47)*smooth(beat,.47,.9))
    glance=clamp(relative,-.95,.95)*salience
    pitch=(driving?.143:o.seated?-.146:-.016)*salience
  }
  const damping=initial?1:1-exp(-dt*6.3)
  o.glance=lerp(o.glance||0,glance,damping)
  o.pitch=lerp(o.pitch||0,pitch,damping)
  if(menu)alpha*=smooth(d,8.17,10.95)
  for(const car of fleet){
    const dist2=length2(o,car)
    if(dist2>10.11)continue
    const dx=o.x-car.x,dz=o.z-car.z
    const u=abs(dx*cos(car.angle)-dz*sin(car.angle)),v=abs(dz*cos(car.angle)+dx*sin(car.angle))
    alpha*=smooth(max(u-1.054,v-2.117),.25,.92)
  }
  o.alpha=initial?alpha:lerp(o.alpha,alpha,1-exp(-dt*10.25))
  if(alpha===0&&d<(driving?3.3:.42))o.alpha=0
}
export function createLife(scene){
  const space=obstacles(),getWalks=promenadeIndex(space)
  const living=createLiving(scene),drawWalkers=makeWalkers(scene),drawTraffic=carModels(scene),drawShadows=groundShadows(scene)
  const demo=createTraffic(),state={walkers:[],cast:living.cast,space,getWalks}
  const customers=people.map((q,i)=>localize({...q,travel:0,id:7541+i,alpha:0,motion:0,seated:true}))
  let lastX=0,lastZ=0,lastQuality=-1,nextRefresh=0,on=false,previousTime=-1
  const view=new T.Frustum(),clip=new T.Matrix4(),ball=new T.Sphere(),pedestrians=[],vehicles=[]
  function update(time,deltaSeconds,g,quality=1,cam=null){
    const p=g.p,enabled=g.mode==='free'||g.mode==='home'
    if(!enabled){
      if(on){
        demo.reset(g);state.walkers=[]
        drawTraffic([]);drawWalkers(time,[]);drawShadows([],[]);living.props(time,null,[])
        on=false
      }
      return
    }
    const dt=clamp(deltaSeconds,0,.1),q=clamp(Math.round(quality),0,2)
    const moved=hypot(p.x-lastX,p.z-lastZ),initial=!on||moved>105||time<previousTime
    previousTime=time
    const range=distanceWalk[q]
    space.init(g.solids?.grid)
    if(initial){demo.reset(g);state.walkers=[]}
    if(initial||moved>21||q!==lastQuality||time>=nextRefresh){
      lastX=p.x;lastZ=p.z;lastQuality=q;nextRefresh=time+.96
      refreshActors(state,g,range,pedCount[q])
    }
    const menu=g.mode==='home',fleet=g.cars||[]
    g.trafficQuality=q
    const cars=(!menu&&g.traffic)||demo.update(time,dt,g,q)
    avoidWalkers(state.walkers,space,time,dt,initial,g.driving||menu?null:p)
    for(const o of state.walkers)walkerStep(o,p,fleet,dt,range,!!g.driving,menu,initial,time)
    const visible=living.pose(time,g,range,dt,initial)
    for(const a of visible){
      const glance=a.glance,pitch=a.pitch
      walkerStep(a,p,fleet,dt,range,!!g.driving,menu,initial,time)
      if(a.action!=='chat'&&a.action!=='wave'){a.glance=glance;a.pitch=pitch}
    }
    for(const a of state.walkers){
      if(g.encounters26||a.down26>=0||a.hit26>=0)poseEncounter(g,a)
      visible.push(a)
    }
    if(p.x> -154&&p.x<45&&p.z> -29&&p.z<280){
      let n=[3,5,8][q],reach=[23,33,42][q]
      for(const a of customers){
        if(abs(a.x-p.x)+abs(a.z-p.z)>reach*1.6)continue
        a.beat=(time/(5.31+.15*(a.id%7))+a.id*.865)%1
        a.action=a.job==='watch'?'watch':'chat'
        walkerStep(a,p,fleet,dt,reach,!!g.driving,false,initial,time)
        if(a.alpha>.001){visible.push(a);if(!--n)break}
      }
    }
    // State and dialogue always advance. Upload poses only for people
    // and vehicles that can contribute to this view, including their
    // contact shadows. Keep the cast's hand sockets live for props.
    let shown=visible,traffic=cars
    if(cam){
      view.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
      pedestrians.length=vehicles.length=0
      for(let a of visible){
        if(a.alpha<=.002)continue
        ball.center.set(a.x,ground(a.x,a.z)+.85,a.z);ball.radius=3.8
        if(a.action==='leash'||a.action==='feed'||a.action==='catch'||view.intersectsSphere(ball))pedestrians.push(a)
      }
      for(let c of cars){
        ball.center.set(c.x,ground(c.x,c.z)+.78,c.z);ball.radius=3.74
        if(view.intersectsSphere(ball))vehicles.push(c)
      }
      shown=pedestrians;traffic=vehicles
    }
    drawTraffic(traffic);drawWalkers(time,shown,q);drawShadows(traffic,shown);living.props(time,g,visible)
    g.neighbors=visible
    g.portrait=0
    if(!g.driving&&q>0&&!g.sprint&&g.mode==='free'){
      for(const a of visible)if(a.action&&!a.seated&&a.d<6.1){
        const dx=(a.x-p.x),dz=(a.z-p.z),facing=-(dx*sin(p.angle)+dz*cos(p.angle))/max(a.d,.01)
        const strength=(1-smooth(a.d,3.35,6.1))*smooth(facing,.38,.9)
        g.portrait=max(g.portrait,a.alpha*strength)
      }
      g.portrait*=1-smooth(g.onFootSpeed||0,1.78,3.83)
    }
    on=true
  }
  return update
}

