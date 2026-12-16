// Optional full route test. Run separately with node --test storyRoute27.test.cjs.
// Node only. Canvas/texture uploads are stubbed. The actual Rapier world,
// game clock, street graph, store collisions and story saves stay active.
'use strict'
const assert=require('node:assert/strict')
const {test,before,after}=require('node:test')
const mod={exports:{}}
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {Story} from './src/campaign.js'
    export {Game,initPhysics} from './src/simulation.js'
    export {blocks} from './src/collision.js'
    export {frontAt,directory} from './src/retail.js'
    export {Visit,interiors} from './src/rooms.js'
    export {Navigation} from './src/map.js'
    export {mapRoute,pedestrianIndex} from './src/walk-route.js'
    export {keyAt,route} from './src/layout.js'
    export {employee} from './src/cast27.js'
    export {chapter,meeting,summary} from './src/story27.js'
    export {cases,lastCase} from './src/story27Cases.js'
    export {TextureLoader,Texture} from 'three'
  `},
  bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
  loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}
})
new Function('module','require',bundle.outputFiles[0].text)(mod,require)
const {Story,Game,initPhysics,blocks,frontAt,directory,Visit,interiors,Navigation,mapRoute,
  pedestrianIndex,keyAt,route,employee,chapter,meeting,summary,cases,lastCase,TextureLoader,Texture}=mod.exports
const spots=directory.filter(entry=>interiors.has(entry.id))
const dt=1/60,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const xy=({x,z})=>({x,z})
const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
const canvas=()=>{
  const c={},pixels=(w,h)=>({data:new Uint8ClampedArray(4*w*h)})
  const ctx=new Proxy({canvas:c,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
    measureText:s=>({width:s.length*6})},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
  c.getContext=()=>ctx
  return c
}
let grid
const loadTexture=TextureLoader.prototype.load,doc=global.document,path=global.Path2D
before(async()=>{
  TextureLoader.prototype.load=()=>new Texture()
  global.document={createElement:canvas}
  global.Path2D=class {}
  await initPhysics()
  grid=blocks()
})
after(()=>{
  TextureLoader.prototype.load=loadTexture
  if(doc===undefined)delete global.document
  else global.document=doc
  if(path===undefined)delete global.Path2D
  else global.Path2D=path
})

function resume(store=new Map()){
  const g=new Game(grid,()=>{})
  g.reset('walk')
  const s=g.story=new Story(k=>store.get(k),(k,v)=>store.set(k,v),()=>{})
  assert(s.resume(g))
  return {g,s,p:s.profile,store}
}

test('306 directed walks between home, 15 shops and two clues clear the real player capsule',t=>{
  const {g}=resume()
  t.after(()=>g.world.free())
  const goals=[xy(g.p),...spots,...cases.flatMap(c=>c.steps).map(s=>s.point).filter(Boolean)]
  const tiles=new Map(),index=pedestrianIndex(grid),nav=new Navigation(grid)
  let walks=0
  for(const from of goals)for(const to of goals){
    if(from===to)continue
    const path=mapRoute(from,to,false,index,g.cars)
    nav.clear()
    nav.update(from,to,false,g.cars)
    assert.deepEqual(nav.path,path.map(xy),'HUD and atlas agree')
    assert.equal(path[0],from)
    assert.equal(path.at(-1),to)
    walks++
    // Batch the independent shape casts by physics tile. Split long links
    // to keep both ends inside the same 3x3 streamed neighbourhood.
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)/64)
      for(let j=0;j<n;j++){
        const dx=(b.x-a.x)/n,dz=(b.z-a.z)/n,x=a.x+dx*j,z=a.z+dz*j
        const key=keyAt(x+dx/2,z+dz/2)
        if(!tiles.has(key))tiles.set(key,new Map())
        tiles.get(key).set([x,z,dx,dz].join(','),{x,z,dx,dz})
      }
    }
  }
  assert.equal(walks,306)
  let casts=0
  for(const tile of tiles.values())for(const {x,z,dx,dz} of tile.values()){
    if(g.solids.sync(x+dx/2,z+dz/2))g.world.step()
    const hit=g.world.castShape({x,y:.86,z},{x:0,y:0,z:0,w:1},{x:dx,y:0,z:dz},g.human.shape,
      .036,1,true,undefined,undefined,g.human)
    assert.ok(!hit,`blocked from ${x},${z} to ${x+dx},${z+dz}`)
    casts++
  }
  t.diagnostic(walks+' paths, '+casts+' distinct Rapier capsule sweeps')
})

test('the walking HUD keeps a route while stationary, corrects a detour and leaves driving unchanged',t=>{
  const {g}=resume(),nav=new Navigation(grid),to=spots[0]
  t.after(()=>g.world.free())
  let plans=0
  const repair=nav.index.repair
  nav.index.repair=(...args)=>{plans++;return repair(...args)}
  for(let i=0;i<10000;i++)nav.update(g.p,to,false,g.cars)
  assert.equal(plans,1)
  nav.update({x:g.p.x+10,z:g.p.z+10},to,false,g.cars)
  assert.equal(plans,2)
  nav.update(g.p,to,true,g.cars)
  assert.deepEqual(nav.path,route(g.p,to,true).map(xy))
  assert.equal(plans,2)
  assert.deepEqual(nav.update(g.p,null,false,g.cars),[])
  assert.deepEqual(mapRoute(g.p,to,true,nav.index,g.cars),route(g.p,to,true))
})

// Steering uses the real analogue input, never Game.visit or a position
// assignment. The independent spawn checks isolate static collisions. The
// full story run also includes moving traffic and the 60 Hz HUD update.
function street(g,path,nav){
  const p=g.p,goal=path.at(-1),start=g.meters
  let detours=0
  function step(stick){
    const keys=stick?{walk21:stick}:{}
    if(nav){
      g.held=keys
      g.tick(dt)
      g.story.tick(g,dt)
      nav.update(g.p,goal,false,g.cars)
    }else{
      g.t+=dt
      g.walk(dt,keys)
      g.solids.sync(p.x,p.z)
      g.world.step()
    }
  }
  for(let i=1;i<path.length;i++){
    const target=path[i],limit=1000+Math.ceil(dist(p,target)*15)
    let stuck=0,ticks=0
    while(dist(p,target)>.049){
      const d=dist(p,target),angle=heading(p,target)
      step({heading:angle,strength:d<.16?Math.min(.8,d/dt/3.85):1})
      stuck=dist(p,target)>d-.001?stuck+1:0
      if(stuck===12&&g.traffic?.some(c=>dist(c,p)<4)){
        // Step aside for a car and wait. A stopped vehicle may occupy an
        // intermediate waypoint, never skip the actual shop or street clue.
        const turn=(Math.floor(ticks/72)%2===0?1:-1)*Math.PI*.58
        for(let k=0;k<72;k++)step(k<28?{heading:angle+turn,strength:1}:null)
        stuck=0;ticks+=72
        if(i<path.length-1&&dist(p,target)<6&&g.traffic.some(c=>dist(c,target)<4))break
        // On a jammed crossing the stopped queue can extend beyond the
        // target. Plan a short walk around these cars as a player would.
        // This is a private snapshot, never passed to the in-game HUD.
        if(nav&&detours<8){
          const cars=g.traffic.map(c=>({x:c.x,z:c.z,angle:c.yaw}))
          const bypass=pedestrianIndex(grid).repair([xy(p),target],g.cars.concat(cars))
          if(bypass.length>2){
            path.splice(i,0,...bypass.slice(1,-1))
            detours++;i--
            break
          }
        }
      }
      assert.ok(stuck<480&&++ticks<=limit,`stuck near ${p.x},${p.z} en route to ${goal.title}`)
    }
  }
  g.walk(dt,{})
  assert.ok(dist(p,goal)<.05)
  if(goal.unit){
    p.angle=heading(p,goal.unit)
    assert.equal(frontAt(p)?.id,goal.id)
  }
  return g.meters-start
}

test('all 15 doors can be reached on foot from a fresh campaign spawn',t=>{
  const index=pedestrianIndex(grid)
  let metres=0
  assert.equal(spots.length,15)
  for(const to of spots){
    const {g}=resume()
    try{metres+=street(g,mapRoute(xy(g.p),to,false,index,g.cars))}
    finally{g.world.free()}
  }
  t.diagnostic(Math.round(metres)+' m across 15 walks from home')
})

// Find a route around display islands. Visit.tick, including its collision
// detector, must then actually carry the customer to the chosen point.
function inside(room,target){
  const p=room.pos,q=[xy(p)],seen=new Set()
  let best=q[0]
  for(let i=0;i<q.length;i++){
    const a=q[i]
    if(dist(a,target)<dist(best,target))best=a
    if(dist(best,target)<.16)break
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=a.x+.14*u,z=a.z+.14*v,k=1024*Math.round(x/.14)+Math.round(z/.14)
      if(!seen.has(k)&&room.free(x,z)){q.push({x,z,prev:a});seen.add(k)}
    }
  }
  const path=[]
  for(let a=best;a.prev;a=a.prev)path.push(a)
  for(const to of path.reverse())for(let i=0;i<9&&dist(p,to)>.019;i++){
    room.tick(dt,{walk21:{strength:Math.min(1,dist(p,to)/dt/2.35),heading:heading(p,to)}})
  }
  return dist(p,target)
}

test('Druga smena • play all 18 clues in order, resume after each decision and return to Tuđi dug',t=>{
  let state=resume(),metres=0,plans=0
  t.after(()=>state.g.world.free())
  const visited=new Set(),nav=new Navigation(grid)
  const repair=nav.index.repair
  nav.index.repair=(...args)=>{plans++;return repair(...args)}
  assert(state.s.action(state.g))
  const job=state.g.destination.title
  assert.equal(state.p.step,1)
  for(const file of [...cases,lastCase]){
    assert(state.s.followShift(state.g))
    assert.equal(state.p.shift.track,file.key)
    for(const part of file.steps){
      const {g,s,p,store}=state,goal=g.destination,key=part.options[0].key
      assert.equal(chapter(p).step,part)
      nav.update(g.p,goal,false,g.cars)
      assert.ok(nav.path.length>1,goal.title)
      metres+=street(g,nav.path.slice(0,-1).concat(goal),nav)
      let result
      if(part.id){
        const room=new Visit(frontAt(g.p),()=>{})
        try{
          room.greet()
          assert.equal(room.staff,employee(part.id))
          assert.ok(inside(room,{x:room.counter[0],z:room.counter[1]})<.9,part.id)
          assert.ok(room.ready&&!room.atDoor)
          room.greet()
          const dialog=meeting(p,part.id)
          assert.ok(dialog.line&&dialog.options.some(o=>o.key===key&&!o.blocked))
          result=s.decide(g,key,room)
          assert.ok(result,key)
          assert.ok(!s.decide(g,key,room))
          visited.add(part.id)
          inside(room,{x:0,z:-.45})
          assert(room.atDoor)
        }finally{room.dispose()}
        g.p.angle=goal.unit.a+Math.PI
      }else result=s.action(g)
      assert.equal(result.key,key)
      if(key==='stubs'){assert.equal(result.extra,2400);assert(p.shift.fast)}
      assert(s.saveGame(g))
      const expected=JSON.parse(store.get('tudjiDug1')),next=g.destination?.title
      s.reset()
      state=resume(store)
      g.world.free()
      assert.deepEqual(state.p.shift,expected.shift)
      assert.equal(state.p.cash,expected.cash)
      assert.equal(state.p.outfit,expected.outfit)
      assert.equal(state.g.destination?.title,next)
      assert.ok(dist(state.g.p,expected.position)<.02)
      assert.equal(state.p.step,1)
    }
  }
  assert.equal(visited.size,15)
  assert.equal(state.p.shift.log.length,18)
  assert(summary(state.p).finished)
  assert(!state.s.followShift(state.g))
  assert.equal(state.g.destination.title,job)
  assert.ok(plans<36,'avoid continuous replanning')
  t.diagnostic(Math.round(metres)+' m with traffic, '+plans+' plans for 18 clues and 18 save/resume cycles')
})
