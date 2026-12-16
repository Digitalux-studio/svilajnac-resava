// Run the actual touch handlers, fixed-step car simulation and camera in
// Node. Pointer capture is stubbed. Screen layout still needs a browser.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const source=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:[
  "export {Walk28} from './src/walk28.js'",
  "export {Game,initPhysics,clamp} from './src/simulation.js'",
  "export {blocks} from './src/collision.js'",
  "export {ground} from './src/layout.js'",
  "export {park,powertrain,tires} from './src/drive5.js'",
  "export {pad27,stickDrive27,mobileDrive27} from './src/touchDrive27.js'",
  "export {chaseRig} from './src/chase5.js'",
  "export {PerspectiveCamera} from 'three'"
 ].join('\n')},
 bundle:true,platform:'node',format:'cjs',target:'node20',write:false,loader:{'.bin':'binary'}
}).outputFiles[0]
new Function('module','require','matchMedia',source.text)(pkg,require,()=>({matches:false}))
const {Game,initPhysics,blocks,clamp,ground,park,powertrain,tires,pad27,stickDrive27,mobileDrive27,chaseRig,PerspectiveCamera}=pkg.exports
const dt=1/60,near=(v,target,margin=.00001)=>assert.ok(Math.abs(v-target)<margin,v+' vs '+target)
let grid
before(async()=>{await initPhysics();grid=blocks()})

function pads(g,width=134){
 const keys=[],handlers={}
 function control(key){
  let id=null
  const classes=new Set()
  return {hidden:false,dataset:{key},firstElementChild:{style:{}},classList:{
   add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)
  },setAttribute(k,v){this[k]=v},
  setPointerCapture:k=>{id=k},hasPointerCapture:k=>k===id,releasePointerCapture:()=>{id=null},
  getBoundingClientRect:()=>({left:203,top:141,width,height:width})}
 }
 const stick=control(),jump=control('Space'),status=control(),enter=control('KeyE'),hudState={}
 const hud={querySelectorAll:()=>keys}
 keys.push(jump,enter)
 const elements={stick,pads:{append:(...xs)=>keys.push(...xs)},pauseBtn:control(),hud,status}
 const window={addEventListener:(k,f)=>handlers[k]=f}
 class Observer{constructor(cb){handlers.refresh=cb}observe(){}}
 if(g.driving)status.classList.add('driving')
 const main=fs.readFileSync(path.join(__dirname,'src/main.js'),'utf8')
 const i=main.indexOf("const stick=$('stick')"),a=main.lastIndexOf('if(touch){',i)
 const b=main.indexOf("screen.addEventListener('webglcontextlost'",i)
 assert.ok(0<=a&&a<i&&i<b)
 const bind=new Function('deps','const {g,window,$,document,MutationObserver,key,clamp,pad27,stickDrive27}=deps;'+
   'let lastInput,room,menu,drag; const touch=true,story={},hudState=deps.hudState,view={walkRooms:{channel:hudState}};\n'+main.slice(a,b))
 g.walk28??=new pkg.exports.Walk28(g)
 bind({g,window,hudState,$:k=>elements[k],document:{createElement:()=>control()},MutationObserver:Observer,
   key:(k,v)=>g.held[k]=v,clamp,pad27,stickDrive27})
 const event=(pointerId,dx=0,dy=0)=>({pointerId,button:0,clientX:203+width/2+dx,clientY:141+width/2+dy,preventDefault(){}})
 return {stick,jump,brake:keys.find(k=>k.dataset.key==='KeyS'),event,status,hud,handlers,enter,hudState,lamp:keys.find(k=>k.dataset.key==='light27'),tv:keys.find(k=>k.dataset.key==='KeyT')}
}

test('one continuous touch carries across a threshold and stairs with no floor button',()=>{
 const g={p:{angle:0,x:0,z:1.08},held:{}}
 const {stick,event,enter,hudState,handlers,lamp,tv}=pads(g)
 assert.equal(enter['aria-label'],'Radnja')
 assert.ok(lamp.hidden&&tv.hidden)
 stick.onpointerdown(event(7,0,-56))
 assert.equal(g.held.walk21.strength,1)
 // The ramp already owns movement while the street controls are still
 // visible. Exercise the real boundary getter on both sides of the sill.
 g.walk28.plan={item:{f:[-3,-4,3,-4,3,0,-3,0]}}
 g.walk28.distance=1.08
 g.walk28.inside={floor:0}
 handlers.refresh()
 assert.ok(lamp.hidden&&tv.hidden)
 assert.ok(stick.hasPointerCapture(7))
 g.p.z=-.27;g.walk28.distance=.27
 for(const floor of [0,1,0]){
   g.walk28.inside={floor}
   hudState.available=floor===1
   handlers.refresh()
   assert.ok(stick.hasPointerCapture(7))
   assert.equal(g.held.walk21.strength,1)
   assert.equal(enter.dataset.label,'Radnja')
   assert.equal(lamp.hidden,false)
   assert.equal(tv.hidden,floor===0)
   assert.equal(g.held.KeyE,undefined)
 }
 g.p.z=.18
 handlers.refresh()
 assert.ok(lamp.hidden&&tv.hidden)
 assert.ok(stick.hasPointerCapture(7))
 g.walk28.inside=null;handlers.refresh()
 assert.ok(lamp.hidden&&tv.hidden)
 assert.ok(stick.hasPointerCapture(7))
 stick.onpointerup(event(7))
 assert.equal(g.held.walk21,null)
})

test('phone controls preserve walking, capture one finger per control and release on interruption',()=>{
 const g={p:{angle:.7},held:{},touchAim:true}
 const {stick,jump,brake,event,status,hud,handlers}=pads(g)
 assert.equal(brake.hidden,true)
 stick.onpointerdown(event(1,10,-15))
 const angle=.7-Math.atan2(10,15)
 near(g.held.walk21.heading,angle)
 near(g.held.walk21.strength,(Math.hypot(10,15)/(134*.275)-.14)/.86)
 g.p.angle+=1;stick.onpointermove(event(1,10,-15))
 near(g.held.walk21.heading,angle)
 g.driving={};status.classList.add('driving');handlers.refresh()
 assert.equal(g.held.walk21,null)
 assert.equal(jump.hidden,true);assert.equal(brake.hidden,false)
 assert.equal(brake.textContent,'Koči')
 stick.onpointerdown(event(1,0,-55))
 stick.onpointerdown(event(2,10,55));stick.onpointermove(event(2,10,55));stick.onpointerup(event(2))
 assert.equal(g.touchDrive21.throttle,1)
 brake.onpointerdown(event(2))
 assert.deepEqual(g.touchDrive21,{steer:0,throttle:0,reverse:0,brake:1})
 stick.onpointermove(event(1,-50,-45));assert.equal(g.touchDrive21.steer,-1)
 brake.onpointercancel(event(2))
 assert.ok(g.touchDrive21.throttle>.95)
 brake.onpointerdown(event(2));stick.onlostpointercapture(event(1))
 assert.equal(g.touchDrive21.brake,1)
 assert.equal(g.touchDrive21.steer,0)
 brake.onpointerup(event(2));assert.equal(g.touchDrive21,null)
 for(const cancel of [handlers.blur,handlers.orientationchange,()=>{hud.hidden=true;handlers.refresh()}]){
  brake.onpointerdown(event(2));stick.onpointerdown(event(1,0,55));cancel()
  assert.equal(stick.hasPointerCapture(1),false);assert.equal(brake.hasPointerCapture(2),false)
  assert.equal(g.touchDrive21,null)
 }
 hud.hidden=false;g.driving=null;status.classList.remove('driving');handlers.refresh()
 assert.equal(brake.hidden,true);assert.equal(jump.hidden,false)
 jump.onpointerdown(event(1));assert.equal(g.held.Space,true)
 jump.onpointerup(event(1));assert.equal(g.held.Space,false)
})

test('Mara, real touch events at 30/60 Hz drive the same straight Rapier path with thumb drift and stop without reversing',t=>{
 const g=new Game(grid,()=>{});t.after(()=>g.world.free())
 g.touchAim=true
 const states=[]
 for(const [w,freq] of [[134,30],[134,60],[152.1,30],[184,60]]){
  g.reset('free')
  const c=g.driving,{x,z,angle}=c
  const {stick,brake,event}=pads(g,w)
  stick.onpointerdown(event(1))
  for(let i=0;i<80;i++){
   if(i%(60/freq)===0)stick.onpointermove(event(1,10*Math.cos(i*.1),-w*.36))
   g.tick(dt)
  }
  const side=(c.x-x)*Math.cos(angle)-(c.z-z)*Math.sin(angle)
  near(c.angle,angle);near(side,0,.001)
  assert.ok(c.speed>7&&g.meters>4)
  states.push([c.x,c.z,c.speed])
  brake.onpointerdown(event(2))
  for(let i=0;i<120;i++){g.tick(dt);assert.ok(c.speed>=0)}
  assert.equal(c.speed,0);assert.equal(c.throttle,0);assert.equal(c.gear,1)
  stick.onpointerup(event(1));brake.onpointerup(event(2))
  assert.equal(g.touchDrive21,null)
 }
 for(const state of states)assert.deepEqual(state,states[0])
})

function track(tune=0,wet=false,speed=0,race=false){
 const c={angle:0};park(c,tune);c.speed=speed;c.raceTune=race
 const g={touchAim:true}
 function step(x,y,n=1,brake=false){
  g.touchDrive21=x==null?null:stickDrive27({},x,y,brake)
  for(let i=0;i<n;i++){
   const before=c.speed,grip=powertrain(c,{},dt,wet,0,0,mobileDrive27(g,{}))
   const delta=c.yawRate*dt;c.angle-=delta;tires(c,delta,dt,grip,before)
  }
 }
 return {c,step}
}

test('all six models hold the parking pace, release to a stop and delay the shift into reverse',()=>{
 for(const wet of [false,true])for(let car=0;car<6;car++){
  const {step,c}=track(car,wet)
  for(const y of [0,-.18,.24])step(1,y,45)
  assert.equal(c.speed,0);assert.equal(c.travel,0);assert.equal(c.gear,1)
  step(0,-.33,135)
  assert.ok(c.speed>.72&&c.speed<1.1,'light forward '+c.speed)
  const distance=c.travel
  step(null,null,30)
  assert.equal(c.speed,0);assert.ok(c.travel-distance<.2)
  step(0,-1,35)
  assert.ok(c.speed>2)
  step(0,1,3)
  assert.ok(c.speed>0&&c.brake&&c.gear>0)
  let held=0
  for(let i=0;i<150;i++){step(0,1);if(!c.speed)held++}
  assert.ok(held>=5,'pause before reverse '+held)
  assert.equal(c.gear,-1);assert.ok(c.speed<-5&&c.speed>-6.5)
  step(0,1,90,true);assert.equal(c.speed,0)
  step(0,.5,120);assert.ok(c.speed<-.65&&c.speed>-1.15)
  step(null,null,45);assert.equal(c.speed,0)
 }
})

test('diagonal drive, sustained corners and quick steering recovery adapt to speed',()=>{
 for(const wet of [false,true])for(let car=0;car<6;car++){
  const low=track(car,wet,4),high=track(car,wet,25),mirror=track(car,wet,4)
  low.step(1,0,27);high.step(1,0,27);mirror.step(-1,0,27)
  near(low.c.angle,-mirror.c.angle);near(low.c.speed,mirror.c.speed)
  assert.ok(low.c.throttle>.14&&low.c.throttle<.35)
  assert.ok(low.c.angle<-.25&&high.c.angle>-.16&&high.c.angle<-.07)
  low.step(null,null,14);high.step(null,null,14)
  assert.ok(Math.abs(low.c.turn)<.01&&Math.abs(high.c.turn)<.01)
  assert.ok(Math.abs(high.c.yawRate)<.06)
  const v=low.c.speed;low.step(.72,-.72,32)
  assert.ok(low.c.speed>v+1.5&&low.c.throttle>.72)
 }
 const g={touchAim:true}
 for(const key of ['KeyA','KeyS','KeyW','KeyD','ArrowLeft','ArrowDown','ArrowUp','ArrowRight','Space']){
  assert.equal(mobileDrive27(g,{[key]:true}),null)
 }
 assert.equal(mobileDrive27({},{}),null)
})

test('touch chase reduces yaw lag, follows low-speed turns, respects held look and preserves arena view',()=>{
 function pan(touchAim,disaster=false){
  const c={x:0,z:12,angle:0};park(c,0);c.speed=6;c.yawRate=.72
  const cam=new PerspectiveCamera(),rig=chaseRig()
  const g={driving:c,held:{},touchAim,disaster,orbit:0,orbitY:0,t:0,lookTime:0,viewMode:0,ray:()=>Infinity}
  const frame=()=>{g.t+=dt;return rig(cam,g,dt,g.t,ground(c.x,c.z),false)}
  frame()
  let yaw
  for(let i=0;i<60;i++){c.angle-=c.yawRate*dt;yaw=frame()}
  const lag=Math.abs(yaw-c.angle),height=cam.position.y
  c.speed=.62;g.orbit=.65;g.lookTime=g.t+.55
  for(let i=0;i<30;i++)frame()
  assert.equal(g.orbit,.65)
  for(let i=0;i<36;i++)frame()
  return {height,lag,orbit:g.orbit}
 }
 const touch=pan(true),desk=pan(false)
 assert.ok(touch.lag<desk.lag*.7&&touch.height>desk.height+.38)
 assert.ok(touch.orbit<.04&&desk.orbit===.65)
 assert.deepEqual(pan(true,true),pan(false,true))
})


test('only mobile free drive starts in the right lane and recalls there when clear',t=>{
 const g=new Game(grid,()=>{});t.after(()=>g.world.free())
 const pose=({x,z,angle})=>({x,z,angle})
 const start=()=>pose(g.cars[0])
 g.reset('free');const base=start()
 g.touchAim=true
 for(const mode of ['race','walk','online','mission','home']){
  g.reset(mode);assert.deepEqual(start(),base)
 }
 g.story={active:true};g.reset('free');assert.deepEqual(start(),base)
 g.story=null;g.reset('free')
 const right=start()
 near(right.x,base.x);near(right.z,base.z-1.75)
 for(const q of [0,1,2]){
  g.trafficQuality=q
  for(const reset of [false,true]){
   g.reset('free')
   if(reset){
    g.touchDrive21=stickDrive27({},0,-1,false)
    for(let i=0;i<72;i++)g.tick(dt)
    assert.ok(g.meters>4)
    g.recall()
    assert.equal(g.touchDrive21,null);assert.equal(g.driving.speed,0)
   }
   assert.deepEqual(start(),right)
   g.touchDrive21=stickDrive27({},0,-1,false)
   const initial=g.meters
   for(let i=0;i<145;i++)g.tick(dt)
   assert.equal(g.driving.damage,0)
   assert.ok(g.meters-initial>18)
  }
 }
 g.reset('free')
 const c=g.driving,blocker=g.cars[1]
 c.x-=6;g.place(c);g.enter(c)
 Object.assign(blocker,right);g.place(blocker);g.world.step()
 g.recall()
 assert.equal(g.recallAt,g.t)
 assert.ok(Math.hypot(c.x-right.x,c.z-right.z)>2)
 assert.notEqual(c.x,right.x)
})
