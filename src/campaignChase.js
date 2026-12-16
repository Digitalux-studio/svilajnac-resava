import {carOnFootway17} from './footways17.js'
import {obstacles,validSurface} from './traffic12.js'
import {streetsTo,entries,aimAt} from './pursuitRoad27.js'
import {leaveCar,followOnFoot} from './pursuitFoot27.js'

const {hypot,atan2,cos,sin,min,max,abs,sqrt}=Math
const d=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const rotation=yaw=>({x:0,y:sin(yaw*.5),z:0,w:cos(yaw*.5)})
const origin=(x,z)=>({x,y:.715,z})
const clamp=(v,k)=>min(k,max(-k,v))

export function pursuitHint(c){
 const status=c.gap<100?(c.onFoot?'Peške':'Potera')+' · '+Math.ceil(c.gap)+' m':'Potraga'
 return '★'.repeat(c.level)+' '+status+' · '+Math.ceil(c.seconds)+' s'
}

// Vehicles on parallel lanes can pass. The four separating axes also
// cover unstreamed traffic whose Rapier body has not been created yet.
function touches(x,z,s,k,o){
 const u=x-o.x,v=z-o.z
 if(abs(u)>5||abs(v)>5)return false
 const a=o.angle??o.yaw,t=sin(a),l=cos(a)
 const dot=abs(s*t+k*l),cross=abs(s*l-k*t)
 const w=.965*(1+dot)+2.15*cross,h=2.15*(1+dot)+.965*cross
 return abs(k*u-s*v)<w&&abs(l*u-t*v)<w&&abs(s*u+k*v)<h&&abs(t*u+l*v)<h
}
function free(c,g,u,x,z,yaw,preview=false){
 const s=sin(yaw),k=cos(yaw)
 if(!validSurface(x,z,true,true)||validSurface(x,z,false)||carOnFootway17(x,z,yaw)||!c.clear(x,z,.95)||
    !c.clear(x+s*1.2,z+k*1.2,.96)||!c.clear(x-s*1.2,z-k*1.2,.96))return false
 if(!preview&&!g.driving&&hypot(x-g.p.x,z-g.p.z)<3.15)return false
 if(c.officer&&hypot(x-c.officer.x,z-c.officer.z)<3.15)return false
 for(const car of c.fleet)if(car!==u&&(!preview||car!==g.driving)&&touches(x,z,s,k,car))return false
 if(g.traffic)for(const car of g.traffic)if(touches(x,z,s,k,car))return false
 return preview||!u.body||!g.world.intersectionWithShape(origin(x,z),rotation(yaw),u.body.shape,undefined,undefined,u.body)
}
// Look ahead for parked cars and curb obstructions before reaching their
// corners. Steer along the nearest clear strip of the existing carriageway.
function passingLane(c,g,u){
 const path=u.path,end=min(path.length-.2,7+u.speed*.45)
 let best=0,score=-Infinity
 for(const shift of [0,-.85,-1.7,-2.65,-3.8,.85]){
   let t=1.2
   for(;t<end;t+=1.72){
     const p=aimAt(path,t,shift)
     if(!free(c,g,u,p.x,p.z,p.yaw,true))break
   }
   const f=t-.18*abs(shift)-.16*abs(shift-(u.shift||0))
   if(f>score){score=f;best=shift}
   if(t>=end)break
 }
 return best
}
function patrol(){
 return {body:null,speed:0,stall:0,wheel:0,alpha:0,planAt:0,get angle(){return this.yaw}}
}
function dispatch(c,g,u){
 for(const spot of entries(c.tree,g,u!==c)){
   const {x,z,yaw}=spot
   if(u!==c&&d(c,spot)<18||!free(c,g,u,x,z,yaw))continue
   const body=g.solids.add(x,z,1.84,4.22,1.43,yaw)
   if(g.world.intersectionWithShape(origin(x,z),rotation(yaw),body.shape,undefined,undefined,body)){
     g.solids.remove(body)
     continue
   }
   Object.assign(u,{body,x,z,yaw,speed:5.4,alpha:0})
   c.fleet.push(u)
   c.units.push(u)
   return true
 }
 return false
}

function plan(c,g){
 const radius=c.body?min(1650,max(94,d(c,g.p)*2+48,c.backup?d(c.backup,g.p)*2+48:0)):96
 c.tree=streetsTo(g,radius)
 c.focus={x:g.p.x,z:g.p.z,car:g.driving}
 c.nextPlan=.48
 for(const u of c.units)u.planAt=0
}
export function beginPursuit(g,level,seconds){
 const space=obstacles()
 space.init(g.solids.grid)
 const c=Object.assign(patrol(),{level,seconds,caught:0,clear:space.clear,age:0,
    fleet:[...g.cars],units:[],retry:.65,reinforce:0,
    stop(){
      for(const u of this.units){
        if(u.body)g.solids.remove(u.body)
        u.body=null
      }
      this.units.length=0
      this.fleet.length=g.cars.length
    }})
 plan(c,g)
 dispatch(c,g,c)
 c.gap=c.body?d(c,g.p):Infinity
 return c
}

function drive(c,g,u,dt){
 u.alpha=min(1,u.alpha+dt*1.68)
 if(u.officer)return
 u.planAt-=dt
 if(u.planAt<=0){
   u.path=c.tree.start(u)
   if(u.path)u.shift=passingLane(c,g,u)
   u.planAt=.18
 }
 const gap=d(g.p,u),path=u.path
 let speed=0
 if(path&&gap>(g.driving?4.85:5.9)){
   const next=aimAt(path,2.55+u.speed*.56,u.shift)
   const heading=atan2(u.x-next.x,u.z-next.z)-u.yaw
   const turn=atan2(sin(heading),cos(heading))
   const angle=clamp(turn,dt*min(2.55,1.7+u.speed*.15))
   const pace=next.r[6]===3?17.4:next.r[6]===2?15.6:11.3
   const room=min(path.length-.88,gap-(g.driving?5.2:7.4))
   const target=min(pace+c.level*3.5,sqrt(16*max(0,room)),max(0,room*1.4),4+23*max(0,cos(turn))**4)
   const v=max(0,u.speed+min(5.1*dt,max(-10.3*dt,target-u.speed)))
   const yaw=u.yaw+angle
   const travel=min(v*dt,d(u,next))*max(0,cos(turn))
   const x=u.x-travel*sin(yaw),z=u.z-travel*cos(yaw)
   if(free(c,g,u,x,z,yaw)){
     u.x=x;u.z=z;u.yaw=yaw
     speed=travel/dt
     u.wheel=(u.wheel-travel/.311)%(2*Math.PI)
     u.body.setTranslation(origin(x,z));u.body.setRotation(rotation(yaw))
   }else if(u.speed<1&&free(c,g,u,u.x,u.z,yaw)){
     u.yaw=yaw
     u.body.setRotation(rotation(yaw))
   }
 }
 u.stall=speed<.29?u.stall+dt:0
 u.speed=speed
 if(u===c&&!g.driving&&u.stall>.32&&gap<120)leaveCar(c,g)
}

function contact(g,p,ignore,range){
 const gap=d(p,g.p)
 if(gap>=range)return false
 if(gap<.02)return true
 const direction={x:(g.p.x-p.x)/gap,y:0,z:(g.p.z-p.z)/gap}
 return g.ray({x:p.x,y:1.56,z:p.z},direction,gap,ignore)>=gap-.46
}
function follow(c,g,dt){
 c.age+=dt
 c.nextPlan-=dt
 if(c.focus.car!==g.driving||c.nextPlan<=0&&(d(c.focus,g.p)>1.55||!c.body))plan(c,g)
 c.retry-=dt
 if(!c.body&&c.retry<=0){dispatch(c,g,c);c.retry=.72}
 c.reinforce-=dt
 const delayed=c.officer?g.driving&&d(c,g.p)>20:c.stall>1.86&&d(c,g.p)>13
 if(c.body&&!c.backup&&(delayed||c.level>1&&c.age>(c.level===3?2.35:4.8))&&c.reinforce<=0&&d(c,g.p)<125){
   const backup=patrol()
   if(dispatch(c,g,backup))c.backup=backup
   c.reinforce=1.5
 }
 for(const u of c.units)drive(c,g,u,dt)
 if(c.officer)followOnFoot(c,g,dt)
 c.gap=Infinity
 c.onFoot=false
 const slow=abs(g.driving?.speed??g.onFootSpeed??0)<2.7
 let close=false
 for(const u of c.units){
   const gap=d(u,g.p)
   if(gap<c.gap)c.gap=gap
   if(g.driving&&!u.officer&&slow&&u.speed<3.9&&contact(g,u,u.body,10.95))close=true
 }
 if(c.officer&&!g.driving){
   c.gap=d(c.officer,g.p)
   c.onFoot=true
   if(slow&&c.officer.alpha>.89&&contact(g,c.officer,g.human,3.65))close=true
 }
 c.caught=close?c.caught+dt:max(0,c.caught-dt*1.65)
}

export function followPursuit(c,g,dt){
 c.seconds=max(0,c.seconds-dt)
 // Normal play runs at 60 Hz. Bound each swept step even on a slow frame.
 let left=min(dt,.15)
 while(c.seconds&&c.caught<5&&left>.000001){
   const step=min(left,1/60)
   follow(c,g,step)
   left-=step
 }
 if(c.caught>=5||!c.seconds){
   c.stop()
   return c.caught>=5?'caught':'escaped'
 }
}
