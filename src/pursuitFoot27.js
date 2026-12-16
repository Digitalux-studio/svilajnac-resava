// The officer exits on a clear side of a stopped car. Resolve the last
// metres on foot, including square furniture and the turn into the arcade.
import {pedestrianIndex,localPath} from './walk-route.js'
const {sin,cos,max,min,hypot}=Math
const d=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function walkTo(c,g,a,to){
 const index=c.index??=pedestrianIndex(g.solids.grid)
 const from={x:a.x,z:a.z}
 // Reuse the pavement planner and its swept capsule checks. No separate
 // collision map or route through the planted beds inside the promenade.
 const cars=c.fleet.slice()
 if(g.traffic)for(const o of g.traffic)if(o.speed<2.5&&d(o,a)<20)cars.push({x:o.x,z:o.z,angle:o.yaw})
 return index.repair(localPath(from,to)||[from,to],cars).slice(1)
}
export function leaveCar(c,g){
 if(c.officer||c.speed>1.4||g.driving)return
 const side=(g.p.x-c.x)*cos(c.yaw)-(g.p.z-c.z)*sin(c.yaw)>0?1:-1
 for(const s of [side,-side]){
   const x=c.x+s*1.63*cos(c.yaw),z=c.z-s*1.63*sin(c.yaw)
   if(!c.clear(x,z,.37)||!g.canExitAt(x,z)||hypot(x-g.p.x,z-g.p.z)<1.15)continue
   c.officer={x,z,door:{x,z},yaw:c.yaw+Math.PI,alpha:0,travel:0,phase:0,speed:0,side:s,plan:0}
   c.speed=0
   break
 }
}

export function followOnFoot(c,g,dt){
 const a=c.officer,back=!!g.driving,goal=back?a.door:g.p,gap=d(a,goal)
 const inside=back&&gap<.49
 a.alpha=min(1,max(0,a.alpha+(inside?-dt:dt)*2.6))
 if(!a.alpha&&inside){
   c.officer=null;c.planAt=0;c.stall=0
   return
 }
 a.board=1-a.alpha
 a.plan-=dt
 if(a.plan<=0||a.back!==back){
   if(a.back!==back||!a.target||d(a.target,goal)>1.7||gap>1.95&&(!a.path.length||a.still>.42)){
     a.target={x:goal.x,z:goal.z}
     a.path=walkTo(c,g,a,a.target)
     a.back=back
   }
   a.plan=.46
 }
 while(a.path.length&&d(a,a.path[0])<.055)a.path.shift()
 const p=a.path[0],dist=p?d(a,p):0
 const step=min(dist,dt*min(4.95+.47*c.level,max(0,(gap-(back?.1:1.72))*2.5)))
 let speed=0
 if(a.alpha>.82&&step>.0001&&!inside){
   const x=a.x+(p.x-a.x)*step/dist,z=a.z+(p.z-a.z)*step/dist
   if(g.canExitAt(x,z)){
     a.x=x;a.z=z
     speed=step/dt
     a.travel+=step
     a.phase+=step/(1.39+min(1,speed/5.3)*1.62)
   }
 }
 a.still=speed<.1?(a.still||0)+dt:0
 a.speed=speed
 a.motion=min(1,speed/1.35)
 a.run=min(1,max(0,(speed-1.45)/3.7))
 const look=speed?p:goal,yaw=Math.atan2(look.x-a.x,look.z-a.z)-a.yaw
 a.yaw+=max(-dt*8,min(dt*8,Math.atan2(sin(yaw),cos(yaw))))
 a.d=d(a,g.p)
}
