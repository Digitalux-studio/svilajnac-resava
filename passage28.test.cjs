'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {entrances28,layout28,createStructures,Game,blocks,initPhysics,items,get,hero,door,point,
  mapRoute,pedestrianIndex,passage28,footStep28,steerStair28,entranceView28,pinEntrance28,address28,roomAudio28,stepSurface28}=require('./walkFixture28.cjs')
const {sin,cos,abs,hypot,atan2}=Math
const all=process.env.ALL_ROOMS28==='1'
const dt=1/60
const sample=[397685200,397369133,'museum','church','prestige',397304220,397317276,397308359,397315568,-6652,-6777,-3557,-8538,-7710,-10681,-2984,-6258,398473928,-4425]
const stream=(all?items.filter(a=>!a.kind):sample.map(get))
 .sort((a,b)=>Math.floor(a.x/128)-Math.floor(b.x/128)||Math.floor(a.z/128)-Math.floor(b.z/128))
let g
test.before(async()=>{await initPhysics();g=new Game(blocks(),()=>{})})
test.after(()=>g?.world.free())
test('a map address resolves only to a real game entrance and keeps the source pin untouched',()=>{
 const addresses=require('./src/addresses.json')
 let n=0
 for(const row of addresses){
   const pin=Object.freeze({...row,number:true})
   const item=address28(pin)
   if(!item)continue
   n++
   const d=entrances28(item)[0]
   assert(d)
   assert(entranceView28(item).gate28===d)
 }
 assert.equal(n,3637)
 assert.equal(address28({number:true,x:hero.x,z:hero.z,osmid:hero.key}),hero)
 assert.equal(address28({number:true,x:99999,z:99999}),undefined)
})
test('map picking uses the actual wing, preserves the selected point and rejects open ground',()=>{
 let n=0
 for(const a of [hero,get(-6652),get(-6777),get(397317276)]){
   for(const d of entrances28(a)){
     const here=Object.freeze({x:d.x-.29*d.nx,z:d.z-.29*d.nz})
     const p=pinEntrance28(here)
     assert.equal(p?.entry28,a)
     assert.equal(p.origin28,here)
     assert.equal(p.door28,d)
     assert(Math.abs(hypot(p.x-d.x,p.z-d.z)-1.08)<.00001)
     const site=entranceView28(p.entry28,undefined,p.door28)
     assert.equal(site.gate28,d)
     assert.deepEqual(site.eye,p.eye)
     n++
   }
 }
 assert(n>=6)
 assert.equal(pinEntrance28({x:98000,z:-80000}),undefined)
 assert.equal(pinEntrance28({x:NaN,z:0}),undefined)
 assert.equal(entranceView28(hero,undefined,entrances28(get(-6652))[1]).gate28,entrances28(hero)[0])
})
test('a clear porch stays direct, while a parked car forces a walk around it',()=>{
 const index=pedestrianIndex(blocks())
 const from=point(door,8.94),to=pinEntrance28(point(door,-.75))
 assert.deepEqual(mapRoute(from,to,false,index,[]),[from,to])
 const car={...point(door,5.12),angle:atan2(door.nx,door.nz)}
 const path=mapRoute(from,to,false,index,[car])
 assert(!index.clear(from,to))
 assert(path.length>2)
 for(let i=1;i<path.length;i++)assert(index.clear(path[i-1],path[i]))
 assert.deepEqual(mapRoute(from,to,false,index,[]),[from,to])
})
test('street arrival sweeps the actual capsule towards the road and a held W takes it through the requested door',t=>{
 g.reset('walk')
 let n=0,long=0
 const held={KeyW:true}
 for(const a of stream)for(const d of entrances28(a)){
   const q=point(d,8.94)
   assert(g.visit({eye:[q.x,q.z,d.x,d.z,1.49],gate28:d}))
   const depth=()=>(g.p.x-d.x)*d.nx+(g.p.z-d.z)*d.nz
   assert(depth()>=1.15&&depth()<8.95,String(a.key))
   if(depth()>8.9)long++
   for(let i=0;i<210&&depth()>-.72;i++)g.walk(dt,held)
   assert(depth()<-.71&&g.walk28.inside?.id===a.id,'blocked at '+a.key)
   assert.equal(g.walk28.inside.floor,0)
   n++
 }
 if(all)assert.equal(n,9222)
 t.diagnostic(n+' walk-ins, '+long+' from a full 8.94 metres')
})
test('walls, decks and railings cannot be bypassed by a forged floor or a diagonal leap',()=>{
 const plan=layout28(hero),s=plan.flights[0]
 assert.equal(passage28(null,hero,point(door,1.2,1.5),point(door,-1.1,1.5)),false)
 assert.equal(passage28(null,hero,point(door,1.2),point(door,-1.1),null,.5),false)
 assert.equal(passage28(null,hero,point(door,1.2),{x:NaN,z:2}),false)
 const start=passage28(null,hero,point(door,1.2),point(door,-1.1))
 assert.equal(start.id,hero.id)
 assert.equal(start.floor,0)
 assert.equal(footStep28(plan,{...start,height:s.hi},s.start.x,s.start.z),false)
 const p=s.path[1],q=s.path[6]
 const n=1.15/s.run
 const at=(p,k)=>({x:p.x+(k.x-p.x)*n,z:p.z+(k.z-p.z)*n})
 const a=at(p,s.path[2]),b=at(q,s.path[5])
 const climb=passage28(null,hero,s.start,a,start)
 assert(climb.onStair)
 assert.equal(passage28(null,hero,a,b,climb),false)
})
test('one uninterrupted physical gesture reaches the upper landing in solo Disaster and free walk',()=>{
 for(const mode of ['walk','disaster']){
   const site=entranceView28(hero)
   g.reset(mode,site)
   if(mode==='walk')assert(g.visit(site))
   const w={raw:g.p.angle,heading:g.p.angle,strength:1}
   let highest=0,mid=0,inside=false
   for(let i=0;i<550;i++){
     steerStair28(g,w,false)
     const x=g.p.x,y=g.p.y,z=g.p.z
     g.walk(dt,{walk21:w})
     assert(hypot(g.p.x-x,g.p.z-z)<.122)
     assert(abs(g.p.y-y)<.13)
     const f=g.walk28.inside
     if(!f)continue
     inside=true
     if(f.onStair)mid++
     highest=Math.max(highest,f.height)
     if(f.floor===1&&!f.onStair)break
   }
   assert(inside&&mid>80&&highest>3)
   assert.equal(g.walk28.inside.floor,1)
   const end={...g.p}
   g.useCar();assert(!g.driving)
   for(let i=0;i<60;i++)g.walk(dt,{})
   assert(hypot(end.x-g.p.x,end.z-g.p.z)<.0001)
   assert.equal(g.walk28.inside.height,highest)
   assert(abs(g.human.translation().y-highest-.86)<.001)
   if(mode==='disaster'){
     const city=g.disaster.structures
     assert.equal(city.occupants.count,1)
     for(let i=0;i<3;i++)city.damage({item:hero,point:{...door,y:1.34}},6)
     assert.equal(city.hp[hero.id],0)
     g.walk(dt,{})
     assert.equal(g.walk28.inside,null)
     assert(g.lift>highest-.06&&g.lift<=highest)
     assert.equal(city.occupants.count,0)
     for(let i=0;i<110;i++)g.walk(dt,{})
     assert(g.lift<.06)
   }
 }
 g.reset('walk')
 assert(!g.walk28.inside&&!g.walk28.plan)
})
test('stair steering on both landings keeps a continuous altitude, respects aim and yields to the thumb',t=>{
 let total=0
 g.reset('walk')
 for(const a of stream){
   const plan=layout28(a)
   if(!plan)continue
   for(const s of plan.flights)for(const up of [true,false]){
     const [p,q]=up?s.path:s.path.slice().reverse()
     const yaw=atan2(p.x-q.x,p.z-q.z)+(up?.17:-.17)
     const stick={raw:yaw,heading:yaw,strength:.97}
     Object.assign(g.p,{x:p.x,z:p.z,y:1.68+p.y,angle:yaw})
     g.jump=g.lift=0
     g.walk28.restore({id:a.id,height:p.y,wing:up?s.wing:s.upperWing,floor:up?s.floor:s.floor+1,onStair:false})
     const key={walk21:stick}
     const target=up?s.hi:s.lo
     let ok=false
     for(let i=0;i<850;i++){
       const y=g.walk28.height
       steerStair28(g,stick,false)
       g.walk(dt,key)
       assert(abs(g.walk28.height-y)<.113,'rise '+a.key)
       if(!g.walk28.inside?.onStair&&abs(g.walk28.height-target)<.01){ok=true;break}
     }
     assert(ok,a.key+' / '+s.floor+' '+(up?'up':'down'))
     steerStair28(g,stick,true)
     assert.equal(stick.curve,null)
     assert.equal(stick.pace,1)
     assert.equal(stick.look,null)
     total++
   }
 }
 if(all)assert.equal(total,5386)
 t.diagnostic(total+' guided paths with deliberate thumb drift')
})
test('a match keeps its own doorway and stair opening when a second visitor joins or leaves',()=>{
 const a=createStructures(),b=createStructures(),plan=layout28(hero),s=plan.flights[0]
 const p={...point(door,-1.1),y:1.59,hp:100},q={...p}
 const state={id:hero.id,floor:0}
 const ray=city=>city.trace(p,{x:door.nx,y:0,z:door.nz},1.93)
 assert.equal(ray(a)?.item,hero)
 a.occupants.set(p,state,plan);a.occupants.set(q,state)
 assert(!ray(a))
 assert.equal(ray(b)?.item,hero)
 a.occupants.set(p,null)
 assert(!ray(a))
 a.occupants.set(q,{...state,floor:1})
 assert.equal(ray(a)?.item,hero)
 const stair=s.path[3]
 assert(!a.trace({...stair,y:s.hi-.35},{x:0,y:1,z:0},.75))
 const lower=point(door,-1.1)
 assert(a.trace({...lower,y:s.hi-.35},{x:0,y:1,z:0},.75))
 a.occupants.set(q,null)
 assert.equal(a.occupants.count,0)
})
test('a thumb just beyond a shared landing follows its own floor, even at 1 mm',()=>{
 g.reset('walk')
 for(const key of [397308933,'prestige',397311029]){
   const a=get(key),plan=layout28(a)
   for(const s of plan.flights){
     if(s.straight||!s.floor)continue
     const from=s.path[1],to=s.path[2],yaw=atan2(from.x-to.x,from.z-to.z)
     for(const d of [.001,.005,.012,.025]){
       const x=from.x-sin(yaw)*d,z=from.z-cos(yaw)*d
       const base={id:a.id,floor:s.floor,wing:s.wing,height:s.lo,onStair:false}
       const pos=footStep28(plan,base,x,z)
       assert(pos.onStair)
       Object.assign(g.p,{x,z})
       g.walk28.restore(pos)
       const stick={raw:yaw,heading:yaw,strength:.9}
       steerStair28(g,stick,false)
       assert.equal(stick.curve?.s.floor,s.floor,key+' on floor '+s.floor)
       assert(stick.curve.up)
     }
   }
 }
})
test('threshold, stair and landing sounds follow the floor and reuse prepared PCM',()=>{
 const bank=roomAudio28(),voices=[],out={}
 let busy=0
 while(!bank.prepare()){assert(++busy<300)}
 const ctx={
   createBuffer:(channels,n,sampleRate)=>{
     assert.equal(channels,1)
     const data=new Float32Array(n)
     return {sampleRate,data,getChannelData:()=>data}
   },
   createBufferSource:()=>({playbackRate:{},connect(to){assert.equal(to,out)},start(){voices.push(this)}})
 }
 assert.equal(bank.play('step',ctx,out),false)
 const plan=layout28(hero)
 const walk={plan,inside:null}
 assert.equal(stepSurface28(walk),'step')
 walk.inside={floor:0,height:.105,onStair:false}
 assert.equal(stepSurface28(walk),'oakStep28')
 walk.inside.onStair=true
 assert.equal(stepSurface28(walk),'stairStep28')
 walk.plan=layout28(get(397317276))
 assert.equal(stepSurface28(walk),'stoneStep28')
 for(const name of ['latch28','stairStep28','oakStep28','stoneStep28','close28']){
   assert(bank.play(name,ctx,out))
   const {buffer}=voices.at(-1),pcm=buffer.data
   assert.equal(buffer.sampleRate,22050)
   assert(pcm[0]===0&&pcm.at(-1)===0)
   let peak=0,sum=0
   for(const v of pcm){peak=Math.max(peak,Math.abs(v));sum+=v*v}
   assert(peak<.8&&peak>.012&&sum>.02)
   assert(bank.play(name,ctx,out))
   assert.equal(voices.at(-1).buffer,buffer)
 }
 assert.equal(new Set(voices.map(v=>v.buffer)).size,5)
})
