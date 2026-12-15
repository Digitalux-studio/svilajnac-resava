import {route,nearest} from './layout.js'
import {carOnFootway17} from './footways17.js'
import {obstacles} from './traffic12.js'

const {hypot,atan2,cos,sin,min,max,abs}=Math
const d=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const road=r=>r[6]!==4&&r[4]>3.45
const rotation=yaw=>({x:0,y:sin(yaw*.5),z:0,w:cos(yaw*.5)})
const origin=(x,z)=>({x,y:.715,z})

function free(c,g,x,z,yaw){
 if(carOnFootway17(x,z,yaw)||!c.clear(x,z,1))return false
 // Stop before overlapping another car or the walking player.
 if(hypot(x-g.p.x,z-g.p.z)<(g.driving?4.92:3.41))return false
 for(const list of [g.cars,g.traffic])if(list)for(const other of list)if(hypot(x-other.x,z-other.z)<4.33)return false
 if(c.body&&g.world.intersectionWithShape(origin(x,z),rotation(yaw),c.body.shape,undefined,undefined,c.body))return false
 return true
}
function dispatch(c,g){
 const p=g.p,a=g.driving?.angle??p.angle
 // Start along a street behind the player. Do not spawn in a garden or
 // drive through the last walking link returned by the route planner.
 for(const offset of [0,1.2,-1.2,2.4,-2.4,3.14]){
   const spot=nearest(p.x+sin(a+offset)*39,p.z+cos(a+offset)*39,road)
   if(!spot||d(spot,p)<22||d(spot,p)>82)continue
   const path=route(spot,p,true)
   if(path.length<4)continue
   const to=path.find(pt=>d(pt,spot)>1)
   if(!to)continue
   const yaw=atan2(spot.x-to.x,spot.z-to.z)
   if(!free(c,g,spot.x,spot.z,yaw))continue
   const body=g.solids.add(spot.x,spot.z,1.81,4.06,1.42,yaw)
   if(g.world.intersectionWithShape(origin(spot.x,spot.z),rotation(yaw),body.shape,undefined,undefined,body)){
     g.solids.remove(body)
     continue
   }
   Object.assign(c,{body,x:spot.x,z:spot.z,yaw,speed:5})
   break
 }
}
export function beginPursuit(g,level,seconds){
 const space=obstacles()
 space.init(g.solids.grid)
 const state={level,seconds,caught:0,clear:space.clear,planAt:0,path:[],index:0,speed:0,
    stop(){if(this.body)g.solids.remove(this.body);this.body=null}}
 dispatch(state,g)
 return state
}
export function followPursuit(c,g,dt){
 c.seconds=max(0,c.seconds-dt)
 const gap=c.body?d(c,g.p):Infinity
 const stopped=abs(g.driving?.speed??g.onFootSpeed??0)<2.7
 const visible=gap>0&&gap<11&&stopped&&g.ray({x:c.x,y:1.61,z:c.z},
    {x:(g.p.x-c.x)/gap,y:0,z:(g.p.z-c.z)/gap},gap,c.body)>=gap-.5
 if(visible)c.caught+=dt
 else c.caught=max(0,c.caught-dt*1.65)
 if(c.caught>=5||!c.seconds){
   c.stop()
   return c.caught>=5?'caught':'escaped'
 }
 if(!c.body||gap>155)return
 // Re-route on the road graph only a few times per second. At a pedestrian
 // target the last legal road node is the end of the pursuit.
 c.planAt-=dt
 if(c.planAt<=0){
   c.planAt=.58
   c.path=route(c,g.p,true)
   c.index=1
 }
 while(c.index<c.path.length-1&&d(c,c.path[c.index])<.7)c.index++
 if(c.index>=c.path.length-1||gap<4.6){c.speed=0;return}
 const next=c.path[c.index],heading=atan2(c.x-next.x,c.z-next.z)
 const turn=atan2(sin(heading-c.yaw),cos(heading-c.yaw))
 const yaw=c.yaw+max(-dt*3.8,min(dt*3.8,turn))
 const target=min(8+c.level*2.35,gap*.94,4+9*max(0,cos(turn)))
 c.speed+=max(-9*dt,min(4.8*dt,target-c.speed))
 const travel=min(c.speed*dt,d(c,next))*max(0,cos(turn))
 const x=c.x-travel*sin(yaw),z=c.z-travel*cos(yaw)
 if(!free(c,g,x,z,yaw)){c.speed=0;return}
 c.x=x;c.z=z;c.yaw=yaw
 c.body.setTranslation(origin(x,z));c.body.setRotation(rotation(yaw))
}
