// Planar arcade car, SI units, fixed simulation step. +side, +steer and
// +yawRate point towards the driver's right. The map uses the opposite yaw.
import {nearby,ground} from './layout.js'
import {pedal27,touchBrake27,rack27,lock27} from './touchDrive27.js'

const {min,max,abs,hypot,sin,cos,tan,atan,atan2,exp,sign,sqrt}=Math
const clamp=(v,lo,hi)=>max(lo,min(hi,v))
const unit=v=>clamp(v,0,1)
const approach=(v,target,by)=>v+clamp(target-v,-by,by)

// Ratios expressed as road speed (m/s) at upshift. Deliberate hysteresis
// when dropping a gear prevents hunting around the shift points.
const up=[0,9.4,16.4,23.6,30,39]
const pull=[0,10.2,8.7,7.15,5.65,4.5]
// power, effective wheelbase (m), cornering grip, chassis compliance
const tunes=[
  [1,2.56,1,1],[.95,2.65,.98,1.1],[.89,2.48,1.01,.97],
  [1.04,2.59,1.04,.91],[.91,2.75,.96,1.16],[1.06,2.67,.99,.95]
]
// Kerb mass in kg, CoG height, front static load, track width in metres.
// The timed event retains its recorded pace and steering calibration.
const loads=[
  [1380,.504,.536,1.62],[1510,.545,.562,1.61],[1580,.594,.582,1.62],
  [1305,.462,.505,1.64],[1460,.522,.563,1.61],[1350,.475,.49,1.64]
]

export function park(c,index=c.tune){
  Object.assign(c,{
    tune:index??0,speed:0,side:0,turn:0,steer:0,yawRate:0,slip:0,drift:0,
    gear:1,rpm:850,shift:0,throttle:0,brakePressure:0,handbrake:0,brake:false,
    pitch:0,roll:0,heave:0,pitchRate:0,rollRate:0,heaveRate:0,
    loose:0,impact:0,wait:0,roadList:null,roadX:0,roadZ:0,
    surge:0,sway:0,travel:0,frontLoad:0,sideLoad:0,demand:0
  })
}

// Sample only local road segments. Cache the grid query until the car has
// moved 12 m. Min across overlapping widths keeps crossroads continuous.
export function surface(c){
  const {x,z}=c
  if(!c.roadList||hypot(x-c.roadX,z-c.roadZ)>12){
    c.roadX=x;c.roadZ=z
    const roads=nearby(x,z,25)
    // The map cells are 128 m wide. Keep just the roads reachable in
    // this cache interval, including the full width of the soft edge.
    let count=0
    for(const r of roads){
      const pad=14+r[4]*.5
      if(x<min(r[0],r[2])-pad||x>max(r[0],r[2])+pad||
         z<min(r[1],r[3])-pad||z>max(r[1],r[3])+pad)continue
      roads[count++]=r
    }
    roads.length=count
    c.roadList=roads
  }
  let loose=1
  for(const r of c.roadList){
    const dx=r[2]-r[0],dz=r[3]-r[1],u=x-r[0],v=z-r[1]
    const k=unit((dx*u+dz*v)/(r[11]*r[11]))
    const edge=hypot(u-k*dx,v-k*dz)-r[4]*.5
    loose=min(loose,max(r[6]===4?.28:0,unit((edge+.45)*.58)))
    if(!loose)break
  }
  return loose
}

// Use the same terrain height field as the visible car. Suppress the
// pull of gravity near a standstill to act like an automatic hill hold.
export function grade(c){
  if(!c.speed)return 0
  const x=sin(c.angle)*1.3,z=cos(c.angle)*1.3
  return clamp((ground(c.x-x,c.z-z)-ground(c.x+x,c.z+z))/2.6,-.18,.18)
}

// Pedals rise progressively. Opposite input first stops the car, then
// holds it briefly before engaging the opposite direction.
export function powertrain(c,k,dt,wet,terrain,slope=0,touch=null){
  const [power,base,corner]=tunes[c.tune]
  const [mass,height,front,track]=loads[c.tune],race=c.raceTune
  const w=k.KeyW||k.ArrowUp,s=k.KeyS||k.ArrowDown
  // On touch the brake button only stops the car. A backward stick
  // gesture requests reverse via the normal stop-then-shift sequence.
  const demand=touch?pedal27(touch,c.speed):+!!w-+!!s
  const brakeInput=touch?touchBrake27(touch,demand,c.speed):+(!!w&&!!s)
  const request=brakeInput?0:sign(demand)
  const v=abs(c.speed),rev=c.gear<0
  const change=request!==0&&rev!==(request<0)
  const stopping=brakeInput>0||request*c.speed<-.18||(change&&v>.18)
  if(stopping&&change)c.wait=.17
  else c.wait=max(0,c.wait-dt)
  const pedal=!!(stopping||change&&c.wait>0)
  const parking=!!k.Space
  const active=request&&!pedal&&(!parking||v>3)
  c.handbrake=approach(c.handbrake,+parking,dt*(parking?12:6.8))
  c.brakePressure=approach(c.brakePressure,brakeInput||+pedal,dt*(pedal?6.9:10))
  c.throttle=approach(c.throttle,active?abs(demand):0,dt*(active?7.5:11))
  c.brake=pedal||parking||max(c.brakePressure,c.handbrake)>.12
  c.loose=approach(c.loose,terrain,dt*5)
  c.impact=max(0,c.impact-3.7*dt)
  // Sample the previous fixed tick, so input frequency and rendering don't
  // change the weight transfer. Positive sway means a left turn.
  c.frontLoad=clamp(front-c.surge*height/(base*9.81),.27,.8)
  c.sideLoad=clamp(abs(c.sway)*height/(track*9.81),0,.39)
  const grip=race?corner*(wet?.91:1)*(1-.38*c.loose):
    corner*(wet?.847:1)*(1-.49*c.loose)*(1-.49*c.sideLoad*c.sideLoad)

  c.shift=max(0,c.shift-dt)
  if(change&&!pedal){
    c.gear=request
    c.shift=0
  }else if(!rev&&!c.shift){
    if(c.gear<5&&v>up[c.gear]){c.gear++;c.shift=.134}
    else if(c.gear>1&&v<up[c.gear-1]*.81){c.gear--;c.shift=.089}
  }
  const forward=c.gear>0
  const load=v/(forward?up[c.gear]:10)
  const rpm=max(850+1150*c.throttle,load*6460+550*c.throttle*c.handbrake)
  c.rpm+=clamp(rpm-c.rpm,850-c.rpm,7000-c.rpm)*(1-exp(-dt*19))
  const torque=forward?pull[c.gear]*power:7.9
  const traction=(1-.42*c.loose)*(wet?.96:1)*(1-.7*c.handbrake)
  // Smooth clutch re-engagement and modest torque rise through mid range.
  // Keep the first ratio responsive at low speed for parking manoeuvres.
  const clutch=race?(c.shift?.27:1):1-.73*unit(c.shift*14)
  const weight=race?1:(.58+.42*1380/mass)
  const powerBand=race?1:weight*(.738+.127*sin(Math.PI*unit(load)))
  const thrust=torque*traction*clutch*(1-unit((load-1)*9))*powerBand
  const rolling=.56+v*v*(.0024+.008*c.loose)+c.loose*1.55
  const engine=(1-c.throttle)*min(2.1,.23*v)
  const brake=race?max(17*c.brakePressure,(15.4-6.7*c.throttle*unit((v-3)/4))*c.handbrake):
    max(10.3*c.brakePressure*(1-.54*abs(c.frontLoad-.68)),
      (10.5-4.8*c.throttle*unit((v-3)/4))*c.handbrake)
  const available=race?Infinity:10.95*grip*sqrt(max(.44,1-(c.sway*.052)**2))
  const push=pedal?0:min(available,c.throttle*thrust)*(forward?1:-1)
  const gravity=9.81*slope*unit(v*.5)
  c.speed=approach(c.speed+(push-gravity)*dt,0,dt*min(rolling+engine+brake*grip,available+rolling))
  c.demand=unit((abs(push)+engine+brake*grip)/(11*grip))

  // Shaft lag + a bicycle steering rack with speed-sensitive steering lock.
  // Keep small corrections easy at speed while preserving tight parking turns.
  const key=touch?clamp(touch.steer||0,-1,1):+!!(k.KeyD||k.ArrowRight)-+!!(k.KeyA||k.ArrowLeft)
  const crossing=key*c.turn<0
  c.turn=touch?rack27(c.turn,key,v,dt):approach(c.turn,key,dt*(crossing?9:key?5.05:7.8))
  const lateralMax=race?20.8:15.7*(1-.16*c.demand*c.demand)
  const limit=atan(lateralMax*grip*base/(v*v+11))
  const lock=touch?lock27(v,limit,race):min(.568,limit)
  c.steer=c.turn*(.61+.39*abs(c.turn))*lock
  const flick=c.handbrake*unit((v-2)/5)
  const balance=race?1:1+unit(v/9)*clamp((c.frontLoad-front)*.55,-.09,.08)
  const aim=c.speed*tan(c.steer)/base*(1+flick*(race?1.08:1.77))*balance
  // Ease into countersteer when the rear swings out. With the handbrake
  // held this supports a broad slide instead of an abrupt sideways stop.
  const assist=unit((abs(c.drift)-.29)*2.18)*unit(v*.25)
  const rate=clamp(aim,-2.67,2.67)*(1-.88*assist)+1.58*assist*sign(c.side*c.speed)
  const response=(race?13-5*flick:(11.7-4.2*flick-1.5*unit(v/18))*weight)*(crossing?1.48:1)
  c.yawRate+=(rate-c.yawRate)*(1-exp(-dt*response*(touch&&!key?1.52:1)))
  if(v<.25)c.yawRate*=v*4
  return grip
}

// Rotate velocity into the new chassis frame without rotating world momentum.
// Side force has a limited impulse. Releasing the handbrake restores rear
// grip gradually so the player can countersteer before the car straightens.
export function tires(c,delta,dt,grip,initialSpeed){
  const f=c.speed*cos(delta)+c.side*sin(delta)
  const r=c.side*cos(delta)-c.speed*sin(delta)
  const slide=c.handbrake*unit((hypot(f,r)-1.1)/4)
  // Longitudinal demand consumes part of the available lateral force.
  // A small reserve keeps steering available under hard braking.
  const budget=sqrt(max(.47,1-.68*c.demand*c.demand))
  const limit=c.raceTune?(24.8-17.6*slide+slide*abs(sin(c.drift))*8)*grip:
    ((17.2-12.6*slide)*budget+slide*abs(sin(c.drift))*7.6)*grip
  const damping=c.raceTune?(19-15.6*slide)*grip:(16.9-14.4*slide)*grip*budget
  const force=clamp(r*(1-exp(-damping*dt))/dt,-limit,limit)
  c.side=r-force*dt
  if(abs(c.side)<.001)c.side=0
  c.speed=f
  c.drift=atan2(c.side,max(.9,abs(f)))
  c.slip=unit(max((abs(c.drift)-.09)*2.4,slide*.77,
    c.brakePressure*(1.44-grip)*.82)*unit((hypot(f,c.side)-2)*.18))

  // Damped body motion affects visual suspension only. Collision dimensions
  // stay fixed. Small spatial ripples are deterministic, including replays.
  const compliance=tunes[c.tune][3]
  const catchUp=1-exp(-dt*17)
  c.surge+=(clamp((f-initialSpeed)/dt,-14,11)-c.surge)*catchUp
  c.sway+=(clamp(force,-15,15)-c.sway)*catchUp
  // Excite the two axles independently. Distance, not wall clock time,
  // determines which bump a wheel crosses. At rest suspension always settles.
  c.travel+=dt*f
  const rough=(.002+c.loose*.021)*unit(abs(f)*.22)
  const nose=rough*(sin(c.travel*1.31)+.51*sin(c.travel*2.03))
  const rear=c.travel-tunes[c.tune][1]
  const tail=rough*(sin(rear*1.31)+.51*sin(rear*2.03))
  const lateral=clamp(-c.sway*.0046*compliance,-.062,.062)
  const pitch=clamp(c.surge*.0043*compliance+(nose-tail)*.39,-.05,.04)
  const bump=(nose+tail)*.5-.004*c.sideLoad
  const spring=1/compliance
  c.pitchRate+=((pitch-c.pitch)*157*spring-15.8*c.pitchRate)*dt
  c.rollRate+=((lateral-c.roll)*117*spring-14*c.rollRate)*dt
  c.heaveRate+=((bump-c.heave)*243*spring-18*c.heaveRate)*dt
  c.pitch+=c.pitchRate*dt;c.roll+=c.rollRate*dt;c.heave+=c.heaveRate*dt
}

// Rapier sweeps the actual box, including sliding. Remove only the blocked
// component of its velocity, with a small rebound on a hard impact.
export function contact(c,dx,dz,dt){
  const hit=hypot(dx,dz)/dt
  if(hit<.02)return 0
  const s=sin(c.angle),a=cos(c.angle)
  const nx=dx/(dt*hit),nz=dz/(dt*hit)
  const forward=-nx*s-nz*a,right=nx*a-nz*s
  // A collision near the end of the sweep can block very little of this
  // frame's displacement but still needs the full normal velocity removed.
  const block=max(0,c.speed*forward+c.side*right)
  const elastic=unit((block-2)*.22)*.135
  c.speed-=forward*block*(1+elastic)
  c.side-=right*block*(1+elastic)
  if(block>1.4){
    const strength=unit(block*.078)
    c.impact=max(c.impact,strength)
    c.yawRate*=1-strength*.7
    c.pitchRate-=forward*strength*.68
    c.rollRate-=right*strength*.6
    c.heaveRate+=strength*.32
  }
  return block
}
