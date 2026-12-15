// Run from the game root with node --test. Use the production movement,
// physics and persistence paths; pedestrian placement is deterministic.
const test=require('node:test'),assert=require('node:assert/strict')
const root=process.cwd(),local=require('node:module').createRequire(root+'/package.json')
const bundle=local('esbuild').buildSync({
  stdin:{resolveDir:root,contents:`
    export {Game,initPhysics} from './src/simulation.js'
    export {Story} from './src/campaign.js'
    export {blocks} from './src/collision.js'
    export {encounter,nearbyLoot,poseEncounter} from './src/encounter26.js'
  `},bundle:true,target:'node20',platform:'node',format:'cjs',write:false,loader:{'.bin':'binary'}
}).outputFiles[0]
const mod={exports:{}}
new Function('module','require','exports',bundle.text)(mod,local,mod.exports)
const {Game,initPhysics,Story,blocks,encounter,nearbyLoot,poseEncounter}=mod.exports
let map
test.before(async()=>{await initPhysics();map=blocks()})
function setup(t,store=new Map()){
  const g=new Game(map,()=>{})
  t.after(()=>g.world.free())
  const s=g.story=new Story(k=>store.get(k),(k,v)=>store.set(k,v),()=>{})
  g.reset('walk')
  s.resume(g)
  assert(s.active&&s.near(g,'home'))
  const point=(d,id=5)=>({
    x:g.p.x-Math.sin(g.p.angle)*d,z:g.p.z-Math.cos(g.p.angle)*d,
    id,track:{id,speed:1.26},alpha:1,yaw:1.3,motion:1,speed:1.26
  })
  const advance=seconds=>{
    for(let i=0;i<Math.round(seconds*60);i++){
      g.tick(1/60)
      s.tick(g,1/60)
    }
  }
  return {g,s,store,point,advance}
}
test('Story excludes children, seated people, hidden extras and recurring cast, and checks actual colliders',t=>{
  const {g,s,point}=setup(t)
  g.neighbors=[{...point(1),child:true},{...point(1),seated:true},{...point(1),alpha:.05},{...point(1),track:null}]
  assert.equal(encounter(g,'brawl'),false)
  assert.equal(s.wanted,0)
  const person=point(1.95)
  g.neighbors=[person]
  const mid=point(1)
  const wall=g.solids.add(mid.x,mid.z,.4,.4,2.6)
  g.world.step()
  assert.equal(encounter(g,'attack'),false)
  assert.equal(g.encounters26.size,0)
  g.solids.remove(wall)
  g.world.step()
  assert.equal(encounter(g,'brawl'),true)
  assert.equal(s.wanted,1)
  s.abort(g)
  assert.equal(encounter(g,'attack'),false)
  assert.equal(nearbyLoot(g),null)
})
test('Story encounter, response, single payout, manual save, reload and checkpoint progression',t=>{
  const {g,s,point,advance,store}=setup(t)
  s.bank(g,'deposit',250)
  const {cash,stash}=s.profile
  const person=point(1.5)
  g.neighbors=[person]
  assert(encounter(g,'brawl'))
  assert.equal(encounter(g,'brawl'),false,'held input cannot bypass cooldown')
  assert.equal(g.encounters26.get(person.id).count,1)
  poseEncounter(g,person)
  assert(person.hit26>=0)
  assert.equal(nearbyLoot(g),null)
  advance(.5)
  assert(encounter(g,'brawl'))
  const down=nearbyLoot(g)
  assert(down&&!down.dead)
  advance(.5)
  poseEncounter(g,person)
  assert(person.down26>0&&person.motion===0&&person.alpha>0)
  assert(encounter(g,'take'))
  const paid=s.profile.cash
  assert(paid>cash)
  assert.equal(s.profile.stash,stash)
  assert.equal(nearbyLoot(g),null)
  assert(!encounter(g,'take'))
  assert.equal(s.profile.cash,paid)
  assert.equal(s.wanted,3)
  assert(!s.bank(g,'withdraw'))
  s.action(g)
  assert.equal(s.profile.step,0,'wanted status blocks an ordinary mission action')
  advance(1)
  assert(s.saveGame(g))
  const {g:again,s:restored,advance:wait}=setup(t,store)
  assert.equal(restored.profile.cash,paid)
  assert.equal(restored.profile.stash,stash)
  assert.equal(restored.profile.step,0)
  assert.equal(restored.wanted,3)
  assert(Math.abs(restored.pursuit.seconds-s.pursuit.seconds)<.01)
  assert.equal(nearbyLoot(again),null)
  assert(!encounter(again,'take'))
  wait(40)
  assert.equal(restored.wanted,0)
  assert.equal(restored.profile.stash,stash)
  restored.action(again)
  assert.equal(restored.profile.step,1)
  assert.equal(again.destination,restored.job)
  assert.equal(JSON.parse(store.get('tudjiDug1')).step,1)
})
test('Story terminal encounter stays down; expired money is inaccessible; reset clears encounter state',t=>{
  const {g,s,point,advance}=setup(t)
  const person=point(1.4)
  g.neighbors=[person]
  assert(encounter(g,'attack'))
  advance(.6)
  assert(encounter(g,'attack'))
  assert.equal(g.encounters26.get(person.id).dead,true)
  assert(nearbyLoot(g))
  advance(23)
  const cash=s.profile.cash
  assert.equal(nearbyLoot(g),null)
  assert(!encounter(g,'take'))
  assert.equal(s.profile.cash,cash)
  poseEncounter(g,person)
  assert.equal(person.alpha,0)
  assert(!encounter(g,'attack'))
  s.reset()
  g.reset('walk')
  assert.equal(g.encounters26,null)
  assert.equal(nearbyLoot(g),null)
})
test('nearer pedestrian behind the avatar never wins selection over a visible one ahead',t=>{
  const {g,point}=setup(t)
  const front=point(1.8,13),behind=point(-1,6)
  g.neighbors=[front,behind]
  assert(encounter(g,'brawl'))
  assert.equal(g.encounters26.has(front.id),true)
  assert.equal(g.encounters26.has(behind.id),false)
})
test('nonfatal encounter releases walker back to its normal track speed',t=>{
  const {g,point}=setup(t)
  const a=point(1.2)
  g.neighbors=[a]
  assert(encounter(g,'brawl'))
  g.t+=.5
  assert(encounter(g,'brawl'))
  poseEncounter(g,a)
  assert.equal(a.speed,0)
  g.t+=30
  poseEncounter(g,a)
  assert.equal(a.speed,a.track.speed)
  assert.equal(a.down26,-1)
  assert(!g.encounters26.has(a.id))
})
