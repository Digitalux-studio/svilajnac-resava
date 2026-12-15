// Run with node --test campaign.test.cjs. Use the game's map, physics and save API.
// These tests move between known checkpoints; they do not auto-drive the route.
const test=require('node:test'),assert=require('node:assert/strict')
const source=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
   export {Story,visits} from './src/campaign.js'
   export {Game,initPhysics} from './src/simulation.js'
   export {route} from './src/layout.js'
   export {blocks} from './src/collision.js'
   export {frontAt} from './src/retail.js'
   export {campaignPatrol} from './src/campaignPatrol.js'
   export {Scene} from 'three'
  `},
  loader:{'.bin':'binary'},bundle:true,write:false,platform:'node',target:'node20',format:'cjs'
}).outputFiles[0]
const mod={exports:{}}
new Function('module','require','exports',source.text)(mod,require,mod.exports)
const {Game,initPhysics,Story,blocks,frontAt,route}=mod.exports
let map
test.before(async()=>{await initPhysics();map=blocks()})
function make(t,store=new Map(),limited=false){
 const events=[]
 const game=new Game(map,(event,value)=>events.push([event,value]))
 t.after(()=>game.world.free())
 game.reset('walk')
 const s=game.story=new Story(k=>store.get(k),(k,v)=>{if(!limited)store.set(k,v)},()=>{})
 // The title menu attaches Story before it calls reset('walk').
 s.resume(game)
 const jump=target=>{
   assert(game.visit({eye:[target.x,target.z,target.x+1,target.z+2,1.7]}))
   game.destination=target
   s.tick(game,1/60)
 }
 const wait=seconds=>{
   for(let i=0;i<seconds*60;i++){game.t+=1/60;s.tick(game,1/60);game.world.step()}
 }
 return {game,s,store,events,jump,wait}
}
test('start, home, store, clothing and persistent stash after reload',t=>{
 const {game:g,s,jump,events,store}=make(t)
 assert(s.active&&s.near(g,'home')&&s.saving)
 s.action(g)
 assert.equal(s.profile.step,1)
 assert(!s.wear(g,1))
 assert(!s.bank(g,'deposit',-3))
 assert(s.earn(g,2400));assert(!s.earn(g,Infinity))
 assert(s.bank(g,'deposit',800))
 assert.deepEqual([s.profile.cash,s.profile.stash],[2200,800])
 assert(s.route(g,'home'));s.action(g)
 assert(events.some(x=>x[0]==='campaignHome'))
 assert(s.route(g,'shop'));jump(s.shop);s.action(g)
 assert(events.some(x=>x[0]==='campaignShop'))
 assert.equal(frontAt(g.p).id,s.shop.id)
 assert(!s.bank(g,'withdraw'))
 assert(!s.wear(g,4))
 assert(s.wear(g,1));assert(s.wear(g,1))
 assert.equal(s.profile.cash,1000)
 assert.deepEqual(s.profile.owned,[0,1])
 s.abort(g)
 assert(!s.active)
 const {game:g2,s:s2,jump:jump2}=make(t,store)
 assert(s2.active&&s2.near(g2,'shop'))
 assert.equal(s2.profile.step,1)
 assert.equal(s2.profile.outfit,1)
 assert.equal(s2.profile.stash,800)
 jump2(s2.home)
 assert(s2.bank(g2,'withdraw'));assert.equal(s2.profile.cash,1800)
 assert(s2.wear(g2,0));assert(s2.wear(g2,1))
 assert.equal(s2.profile.cash,1800)
})
test('finale choices and payouts require progress, proximity and cannot be repeated',t=>{
 const {game:g,s,jump,wait,store}=make(t)
 assert(!s.choose(g,'deal'))
 s.action(g)
 assert(route(g.p,s.job,false).length>2)
 s.action(g);assert.equal(s.profile.step,1)
 jump(s.job);s.action(g);assert.equal(s.profile.cash,2200)
 jump(s.job);assert(s.job.car)
 const car=g.nearCar
 assert(car)
 g.enter(car);s.tick(g,1/60)
 assert(s.job.gate&&s.wanted===2&&s.pursuit.body)
 const before=s.pursuit.x
 wait(1);assert.notEqual(s.pursuit.x,before)
 for(let k=0;k<3;k++){
   const job=s.job
   assert(route(g.p,job,true).length>2)
   Object.assign(car,{x:job.x,z:job.z})
   g.place(car);g.enter(car);s.tick(g,1/60)
 }
 assert.equal(s.profile.step,6)
 assert.equal(s.profile.cash,4400)
 wait(32);assert.equal(s.wanted,0)
 jump(s.job);s.action(g);jump(s.job);s.action(g)
 assert(!s.canChoose&&!s.choose(g,'deal'))
 jump(s.job);assert(s.canChoose)
 assert(!s.choose(g,'invalid'))
 const copy=new Map(store)
 for(const which of ['truth','deal']){
   const {game,wait:advance,s:story,jump:visit,store:saved}=make(t,new Map(copy))
   visit(story.job)
   assert(story.choose(game,which))
   assert.equal(story.profile.choice,which)
   assert.equal(story.wanted,which==='deal'?2:0)
   visit(story.job)
   advance(32);story.action(game)
   assert(story.finished&&story.ending)
   const payout=story.profile.cash
   assert.equal(payout,which==='deal'?14600:9400)
   story.action(game);assert.equal(story.profile.cash,payout)
   assert(!story.choose(game,'truth'))
   const resumed=make(t,new Map(saved))
   assert(resumed.s.finished&&resumed.s.ending===story.ending)
 }
})
test('a stopped car can incur a fine, the stash is protected and the patrol despawns',t=>{
 const {game:g,s,wait}=make(t)
 assert(s.earn(g,1400));assert(s.bank(g,'deposit',1000))
 g.enter(g.cars[4]);s.offense(g,1)
 assert(s.pursuit.body)
 const count=g.world.colliders.len()
 wait(13)
 assert.equal(s.wanted,0)
 assert.equal(g.world.colliders.len(),count-1)
 assert.equal(s.profile.cash,350);assert.equal(s.profile.stash,1000)
 s.offense(g,3)
 const seconds=s.pursuit.seconds
 assert(!s.bank(g,'withdraw'))
 wait(1)
 assert(s.pursuit.seconds<seconds)
 s.reset()
 assert.equal(g.world.colliders.len(),count-1)
})
test('malformed slot, denied storage, checkpoint recovery and existing neighbourhood mode',t=>{
 const {game:g,s,store}=make(t,new Map([['tudjiDug1','[]']]))
 s.action(g);assert.equal(s.profile.step,1)
 store.set('tudjiDug1','{"step":')
 const restored=make(t,store)
 assert.equal(restored.s.profile.step,1)
 const denied=make(t,new Map(),true)
 denied.s.action(denied.game)
 assert(!denied.s.saving&&!denied.s.hasSave)
 assert.match(denied.s.subtitle,/Čuvanje/)
 s.reset();assert(!s.active)
 assert(s.next(g,0));assert.equal(s.idx,0)
 assert(!s.earn(g,1000))
})
test('patrol, marker and single-batch props follow the objective and hide outside story mode',()=>{
 const scene=new mod.exports.Scene(),render=mod.exports.campaignPatrol(scene)
 const actor={mode:'free',story:{active:true},p:{x:-443.3,z:113}}
 for(const prop of ['case','recorder','note','case']){
   actor.destination={...actor.p,prop,story:true}
   render(actor,3)
   assert.equal(scene.children.filter(o=>o.visible&&o.isInstancedMesh).length,1)
 }
 assert.equal(scene.children.length,4)
 actor.story.pursuit={x:-417,z:155,yaw:1,body:true}
 render(actor,3)
 assert(scene.children.some(o=>o.visible&&o.isGroup))
 actor.story.active=false
 render(actor,4)
 assert(!scene.children.some(o=>o.visible))
})
test('street cash remains visible until collected, expired or outside story mode',()=>{
 const scene=new mod.exports.Scene(),render=mod.exports.campaignPatrol(scene)
 const a={x:-216,z:-6,id:13,down:1}
 const g={mode:'free',story:{active:true},p:a,t:7,encounters26:new Map([[13,a]])}
 render(g,7)
 const notes=scene.children.find(o=>o.isInstancedMesh)
 assert(notes.visible&&notes.count===2)
 a.taken=true;render(g,8);assert(!notes.visible)
 a.taken=false;g.t=23;render(g,23);assert(!notes.visible)
 g.t=9;g.story.active=false;render(g,9);assert(!notes.visible)
})
