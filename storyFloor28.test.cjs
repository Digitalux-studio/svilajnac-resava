const test=require('node:test'),assert=require('node:assert/strict')
const code=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {Story} from './src/campaign.js'
   export {Game,initPhysics} from './src/simulation.js'
   export {blocks} from './src/collision.js'
   export {outside} from './src/layout.js'
   export {town27} from './src/cityIndex27.js'
   export {layout28} from './src/interior28.js'
   export {footStep28} from './src/passage28.js'
 `},loader:{'.bin':'binary'},bundle:true,write:false,platform:'node',target:'node20',format:'cjs'
}).outputFiles[0].text
const pkg={exports:{}}
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {Game,Story,blocks,initPhysics,outside,town27,layout28,footStep28}=pkg.exports
const slot='tudjiDug1',store=new Map(),read=()=>JSON.parse(store.get(slot))
const load=()=>new Story(k=>store.get(k),(k,v)=>store.set(k,v),()=>{})
let g
test.before(async()=>{
 await initPhysics()
 g=new Game(blocks(),event=>{if(event==='travel')g.story?.cancel(g)})
})
test.after(()=>g.world.free())
test.beforeEach(()=>{
 store.clear()
 g.reset('walk')
 g.story=load()
 assert(g.story.resume(g))
 g.story.action(g)
 assert.equal(g.story.profile.step,1)
})
function start(key=397685200,select=()=>true){
 const city=town27(),plan=layout28(city.items[city.lookup.get(key)])
 const s=plan.flights.find(select),{x,z}=s.start
 const state=footStep28(plan,{floor:s.floor,wing:s.wing,height:s.lo},x,z)
 assert(state&&!state.onStair)
 Object.assign(g.p,{x,z,y:1.68+state.height,angle:1.12,pitch:-.31})
 g.walk28.restore(state)
 g.syncPlayer()
 return s
}
function walkTo(p){
 for(let i=0;i<400;i++){
   const x=g.p.x-p.x,z=g.p.z-p.z,d=Math.hypot(x,z)
   if(d<1e-6)return
   g.p.angle=Math.atan2(x,z)
   g.walk(Math.min(1/60,d/(g.walk28.inside.onStair?1.84:2.32)),{KeyW:true})
 }
 assert.fail('The continued walk did not reach the next landing')
}
function checkpoint(how='reload'){
 const state={...g.walk28.inside},pose={...g.p}
 assert(g.story.saveGame(g))
 assert.deepEqual(g.p,pose)
 assert.deepEqual(g.walk28.inside,state)
 assert.equal(read().position.room28.key,town27().items[state.id].key)
 assert.equal(store.get(slot),store.get(slot+'.bak'))
 g.story.reset()
 g.reset('home')
 if(how==='backup')store.set(slot,'{')
 if(how!=='menu')g.story=load()
 g.reset('walk')
 assert(g.story.resume(g))
 assert.deepEqual(g.walk28.inside,state)
 assert.equal(g.walk28.plan.item.id,state.id)
 assert.deepEqual(g.p,{...pose,y:1.68+state.height})
 assert.equal(g.story.profile.step,1)
 assert.equal(g.destination,g.story.job)
 const body=g.human.translation()
 assert(Math.hypot(body.x-pose.x,body.z-pose.z,body.y-.86-state.height)<.0001)
 g.walk(1/60,{})
 assert.deepEqual(g.walk28.inside,state)
 assert.equal(g.p.y,1.68+state.height)
}
test('continue at lower, turning and upper landings, then walk back down',()=>{
 const s=start()
 assert(!s.straight)
 checkpoint('menu')
 for(const p of s.path.slice(1,4))walkTo(p)
 assert(g.walk28.inside.onStair)
 assert.equal(g.walk28.height,s.mid)
 checkpoint('backup')
 for(const p of s.path.slice(4))walkTo(p)
 assert.equal(g.walk28.inside.floor,1)
 checkpoint()
 for(const p of s.path.slice(0,-1).reverse())walkTo(p)
 assert.equal(g.walk28.inside.floor,0)
 assert.equal(g.walk28.height,s.lo)
})
test('visibility and page-hide saves during a pause leave the current walk untouched',()=>{
 const s=start()
 for(const p of s.path.slice(1,4))walkTo(p)
 const state={...g.walk28.inside},eye={...g.p},body=g.human.translation()
 // No simulation step runs between the two save callbacks while paused.
 assert(g.story.saveGame(g))
 const first=store.get(slot)
 assert(g.story.saveGame(g))
 assert.equal(store.get(slot),first)
 assert.deepEqual(g.human.translation(),body)
 assert.deepEqual(g.p,eye)
 assert.deepEqual(g.walk28.inside,state)
 for(const p of s.path.slice(4))walkTo(p)
 assert.equal(g.walk28.height,s.hi)
 assert.equal(g.story.profile.step,1)
})
test('restore a straight stair mid-stride and a separate second-storey wing',()=>{
 const s=start(397315559)
 assert(s.straight)
 const [,a,b]=s.path
 walkTo(a)
 walkTo({x:a.x*.3+b.x*.7,z:a.z*.3+b.z*.7})
 assert(g.walk28.inside.onStair)
 checkpoint()
 walkTo(b);walkTo(s.end)
 assert.equal(g.walk28.height,s.hi)
 const upper=start(397317276,s=>s.floor===1&&s.upperWing===1)
 for(const p of upper.path.slice(1))walkTo(p)
 assert.equal(g.walk28.inside.floor,2)
 assert.equal(g.walk28.inside.wing,1)
 checkpoint()
})
function expectStreet(){
 g.story=load()
 assert(g.story.resume(g))
 assert.equal(g.story.profile.step,1)
 assert.equal(g.story.profile.cash,600)
 assert.equal(g.walk28.inside,null)
 assert.equal(g.p.y,1.68)
 assert(outside(g.p.x,g.p.z))
 assert(!g.world.intersectionWithShape(g.human.translation(),g.human.rotation(),g.human.shape,undefined,undefined,g.human))
 assert(!('room28' in read().position))
}
test('legacy street and car saves keep their original format',()=>{
 const original=read().position
 assert.deepEqual(Object.keys(original),['x','z','angle','car'])
 g.reset('walk')
 expectStreet()
 assert.equal(g.p.x,original.x)
 assert.equal(g.p.z,original.z)
 g.enter(g.cars[0])
 assert(g.story.saveGame(g))
 assert(read().position.car)
 g.reset('walk')
 expectStreet()
 assert(!g.driving)
})
test('invalid room, rail, wrong altitude or a car on the saved spot returns safely to the street',()=>{
 const s=start()
 assert(g.story.saveGame(g))
 const original=store.get(slot)
 for(const change of [{key:'missing'},{floor:10000},{wing:-1},{wing:18},{height:null},{height:s.lo+.08},'rail','car']){
   const data=JSON.parse(original)
   g.reset('walk')
   if(change==='rail')Object.assign(data.position,{x:s.well.x,z:s.well.z})
   else if(change==='car'){
     const c=g.cars[0]
     Object.assign(c,{x:s.start.x,z:s.start.z});g.place(c);g.world.step()
   }else Object.assign(data.position.room28,change)
   store.set(slot,JSON.stringify(data))
   expectStreet()
   assert(Math.hypot(g.p.x-s.start.x,g.p.z-s.start.z)<25)
 }
})
