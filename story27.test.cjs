// Node-only checks use the production game, entrance selection and patrol.
// visit() positions the exterior avatar. Room readiness is supplied explicitly
// so these tests require neither WebGL nor a fake browser.
const test=require('node:test'),assert=require('node:assert/strict')
const source=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {Story} from './src/campaign.js'
   export {Game,initPhysics} from './src/simulation.js'
   export {blocks} from './src/collision.js'
   export {frontAt,directory} from './src/retail.js'
   export {interiors} from './src/rooms.js'
   export {route} from './src/layout.js'
   export * as cast from './src/cast27.js'
   export * from './src/story27.js'
   export {decision,withheld,readNight,jobs} from './src/story27Night.js'
   export {showDecision,showFile} from './src/story27View.js'
   export {cases,lastCase,deliveryTime} from './src/story27Cases.js'
 `},
 bundle:true,platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary','.webp':'empty'},write:false
}).outputFiles[0]
const mod={exports:{}}
new Function('module','require','exports',source.text)(mod,require,mod.exports)
const {Game,initPhysics,Story,blocks,frontAt,directory,interiors,route,cast,
 cases,lastCase,deliveryTime,journal,chapter,summary,meeting,newShift,readShift,
 settle,settlePursuit,shiftEnding}=mod.exports
const {decision,withheld,readNight,jobs,showDecision,showFile}=mod.exports
let map
test.before(async()=>{await initPhysics();map=blocks()})

function world(t,store=new Map()){
 const game=new Game(map,()=>{})
 t.after(()=>game.world.free())
 game.reset('walk')
 const s=game.story=new Story(k=>store.get(k),(k,v)=>store.set(k,v),()=>{})
 assert(s.resume(game))
 const p=s.profile
 function enter(id){
   const entry=directory.find(e=>e.id===id)
   assert(game.visit(entry),'visit '+id)
   assert.equal(frontAt(game.p)?.id,id)
   return {ready:true,atDoor:false,entry}
 }
 function meet(id,key){
   const room=enter(id)
   const available=meeting(p,id).options.find(o=>o.key===key&&!o.blocked)
   assert(available,'available '+key)
   const result=s.decide(game,key,room)
   assert(result,'accept '+key)
   const before=JSON.stringify(p)
   assert(!s.decide(game,key,room),'duplicate '+key)
   assert.equal(JSON.stringify(p),before)
   assert.deepEqual(readShift(JSON.parse(store.get('tudjiDug1')).shift),p.shift)
   return result
 }
 function outside(key){
   const goal=game.destination
   assert(goal.prop&&goal.story)
   assert(game.visit({eye:[goal.x,goal.z,goal.x+2,goal.z+1,1.7]}))
   game.destination=goal
   const result=s.action(game)
   assert.equal(result.key,key)
   assert(!s.decide(game,key))
 }
 return {g:game,s,p,store,enter,meet,outside}
}

test('the 15 walk-in shops have distinct speakers and real routes to the correct storefront',t=>{
 const {s,g,p,enter}=world(t)
 const speakers=cases.flatMap(f=>f.steps.map(step=>step.id).filter(Boolean))
 assert.equal(speakers.length,15)
 assert.deepEqual(new Set(speakers),new Set(interiors.keys()))
 assert.equal(new Set(speakers.map(id=>cast.employee(id).name)).size,speakers.length)
 assert.equal(new Set(speakers.map(id=>cast.employee(id).look)).size,speakers.length)
 for(const id of speakers){
   const person=cast.employee(id)
   assert(person.greeting&&person.question&&person.answer&&person.role)
   assert(meeting(p,id).line.length>10)
   const entry=enter(id).entry
   assert(route(s.home,entry,false).length>1,'walking route to '+id)
 }
 for(const r of journal(p).filter(r=>!r.locked)){
   assert(s.trackCase(g,r.key))
   assert.equal(g.destination.id,r.step.id)
 }
 assert(!s.trackCase(g,lastCase.key))
 assert(!s.trackCase(g,'no-such-case'))
})

test('Druga smena shortcut resumes a pinned clue or an unfinished negotiation without advancing the main job',t=>{
 const {g,s,meet,p,store}=world(t)
 assert(s.action(g))
 const firstJob=s.job
 assert(s.followShift(g))
 assert.equal(g.destination.id,cast.gold)
 assert(s.trackCase(g,'run'))
 assert(s.followShift(g))
 assert.equal(g.destination.id,cast.apple)
 meet(cast.apple,'steady')
 assert(s.route(g,'job'))
 assert.equal(g.destination.title,firstJob.title)
 assert(s.saveGame(g))
 const back=world(t,store)
 assert(back.s.followShift(back.g))
 assert.equal(back.g.destination.id,cast.lemon)
 assert.equal(back.p.shift.track,'run')
 assert.equal(back.p.step,p.step)
 assert.equal(back.p.cash,p.cash)
 assert.equal(back.s.job.title,firstJob.title)
 back.s.abort(back.g)
 assert(!back.s.followShift(back.g))
})

test('story, correct counter and on-foot proximity are required, free exploration cannot earn cash',t=>{
 const {g,s,p,enter}=world(t)
 const room=enter(cast.gold)
 assert(!s.decide(g,'refuse'))
 assert(!s.decide(g,'refuse',{...room,ready:false}))
 assert(!s.decide(g,'refuse',{...room,atDoor:true}))
 assert(!s.decide(g,'tickets',room))
 assert(!s.decide(g,'inherit',room))
 enter(cast.coffee)
 assert(!s.decide(g,'refuse',room))
 enter(cast.gold)
 s.abort(g)
 assert(!s.decide(g,'refuse',room))
 assert(!s.payDebt(g))
 assert(!s.trackCase(g,'ring'))
 assert.deepEqual(p.shift,newShift())
 assert.equal(p.cash,600)
})

test('staged robbery pursues the player, persists through reload, awards one escape bonus and records the debt payment',t=>{
 const {g,s,meet,store,p}=world(t)
 assert(s.bank(g,'deposit',300))
 meet(cast.gold,'play')
 assert.equal(s.wanted,2)
 assert(s.pursuit.body,'a patrol vehicle spawned near the gold shop')
 assert.equal(p.shift.debt,1200)
 assert.equal(p.cash,2500)
 assert(!s.payDebt(g))
 assert(!s.decide(g,'report'))
 assert.equal(g.destination.prop,'note')
 const b=world(t,store)
 assert.equal(b.s.wanted,2)
 assert.equal(b.p.shift.box,'pending')
 assert.equal(b.g.destination.prop,'note')
 // A single long step expires this pursuit before a new interception.
 b.s.tick(b.g,31)
 assert.equal(b.s.wanted,0)
 assert.equal(b.p.shift.box,'safe')
 assert.equal(b.p.cash,3300)
 b.s.tick(b.g,1)
 assert.equal(b.p.cash,3300)
 assert(b.s.payDebt(b.g))
 assert.equal(b.p.cash,2100)
 assert.equal(b.p.stash,300)
 assert(!b.s.payDebt(b.g))
 assert(!b.s.decide(b.g,'report'),'not at the fountain')
 b.outside('report')
 assert.equal(b.g.destination.id,cast.coffee)
 b.meet(cast.coffee,'witness')
 b.meet(cast.bread,'grandma')
 assert.equal(summary(b.p).allies,1)
 assert.equal(b.g.destination,b.s.job)
 const c=world(t,store)
 assert.equal(c.p.shift.debt,0)
 assert.equal(c.p.cash,2800)
 assert(!c.s.trackCase(c.g,'ring'))
 assert.equal(c.p.step,0)
})

test('the alternate path can lose the box, get a fine, answer incorrectly and continue without a special outfit',t=>{
 const {g,s,p,enter,meet,outside}=world(t)
 meet(cast.gold,'play')
 // Use the real pursuit resolution path with an interception in progress.
 s.pursuit.caught=5.1
 s.tick(g,1/60)
 assert.equal(s.wanted,0)
 assert.equal(p.shift.box,'lost')
 assert.equal(p.cash,2150)
 assert.equal(p.shift.debt,1200)
 outside('report')
 meet(cast.coffee,'hush')
 assert.equal(s.wanted,1)
 s.tick(g,25)
 meet(cast.bread,'receipt')
 s.tick(g,35)
 meet(cast.phone,'source')
 s.tick(g,25)
 outside('recording')
 const cash=p.cash
 meet(cast.desk,'whistle')
 assert.equal(p.cash,cash)
 meet(cast.sound,'edit')
 s.tick(g,35)
 meet(cast.sport,'civil')
 const room=enter(cast.shoes)
 assert(!s.decide(g,'tickets',room))
 meet(cast.shoes,'rumor')
 meet(cast.bags,'bookie')
 s.tick(g,25)
 meet(cast.apple,'steady')
 const debt=p.shift.debt
 meet(cast.lemon,'favor')
 assert.equal(p.shift.debt,debt-1800)
 meet(cast.orange,'broker')
 s.tick(g,35)
 meet(cast.cake,'copy')
 meet(cast.makeup,'protect')
 meet(cast.wood,'auction')
 s.tick(g,25)
 assert.equal(summary(p).allies,0)
 assert.equal(g.destination.id,cast.gold)
 assert(meeting(p,cast.gold).options[0].blocked)
 meet(cast.gold,'inherit')
 assert.equal(s.wanted,3)
 assert.equal(summary(p).finished,true)
 assert.equal(p.step,0)
})

test('five interleaved investigations, public testimony and both main epilogues survive a save',t=>{
 const {g,s,p,meet,outside,store}=world(t)
 assert(s.action(g))
 meet(cast.gold,'refuse')
 meet(cast.phone,'listen')
 assert.equal(g.destination.prop,'recorder')
 assert(s.trackCase(g,'ring'))
 outside('report')
 assert(s.trackCase(g,'tape'))
 outside('recording')
 meet(cast.desk,'spoon')
 meet(cast.sound,'uncut')
 meet(cast.sport,'rust')
 assert(p.owned.includes(1)&&p.outfit===1)
 meet(cast.shoes,'tickets')
 meet(cast.bags,'team')
 assert(p.owned.includes(3)&&p.outfit===3)
 meet(cast.cake,'photo')
 meet(cast.makeup,'name')
 meet(cast.wood,'seat')
 meet(cast.coffee,'witness')
 meet(cast.bread,'grandma')
 meet(cast.apple,'express')
 assert(s.route(g,'job'))
 assert.equal(p.step,1)
 s.tick(g,42)
 assert.equal(p.shift.clock,deliveryTime-42)
 assert(s.trackCase(g,'run'))
 const b=world(t,store)
 assert.equal(b.p.shift.clock,deliveryTime-42)
 assert.equal(b.g.destination.id,cast.lemon)
 const cash=b.p.cash
 b.meet(cast.lemon,'stubs')
 assert.equal(b.p.cash,cash+2400)
 assert.equal(b.p.shift.clock,0)
 assert(b.p.shift.fast)
 b.meet(cast.orange,'orchard')
 assert.equal(summary(b.p).allies,5)
 assert.equal(summary(b.p).complete,5)
 assert.equal(b.p.shift.track,lastCase.key)
 b.meet(cast.gold,'release')
 assert.equal(b.p.step,1)
 assert.equal(b.g.destination,b.s.job)
 for(const id of interiors.keys()){
   const revisit=meeting(b.p,id)
   assert.equal(revisit.options.length,0)
   assert(revisit.line.length>20)
   assert(!revisit.history.some(h=>h.reply===revisit.line))
 }
 const changes=world(t,new Map([['tudjiDug1',JSON.stringify({...b.p,step:6})]]))
 assert.match(changes.s.job.brief,/Ognjen/)
 for(const match of [/ostavi na miru/,/Nađa je donela knjigu/]){
   const goal=changes.s.job
   assert(changes.g.visit({eye:[goal.x,goal.z,goal.x+2,goal.z+3,1.6]}))
   assert(changes.s.action(changes.g))
   assert.match(changes.s.job.brief,match)
 }
 for(const choice of ['truth','deal']){
   const end={...b.p,step:10,choice}
   const resumed=world(t,new Map([['tudjiDug1',JSON.stringify(end)]]))
   assert(resumed.s.finished)
   assert.equal(summary(resumed.p).finished,true)
   assert(resumed.s.ending.endsWith(shiftEnding(end)))
   assert(shiftEnding(end).length>50)
 }
})

test('late delivery remains playable and existing V26 save and backup survive extension errors',t=>{
 const {p,store,s,g,meet}=world(t)
 s.action(g);s.earn(g,3500);s.bank(g,'deposit',700)
 const old={...p};delete old.shift
 const a=world(t,new Map([['tudjiDug1',JSON.stringify(old)]]))
 assert.equal(a.p.step,1)
 assert.equal(a.p.stash,700)
 assert.equal(a.p.cash,3400)
 assert.deepEqual(a.p.shift,newShift())
 meet(cast.apple,'express')
 s.tick(g,deliveryTime+1)
 assert.equal(p.shift.clock,0)
 const before=p.cash
 meet(cast.lemon,'stubs')
 assert.equal(p.cash,before)
 assert(!p.shift.fast)
 assert.equal(g.destination.id,cast.orange)
 const tampered=JSON.parse(store.get('tudjiDug1'))
 tampered.shift.log.push('inherit')
 store.set('tudjiDug1',JSON.stringify(tampered))
 const b=world(t,store)
 assert.deepEqual(b.p.shift,p.shift)
 assert.equal(b.p.step,p.step)
 assert.equal(b.p.cash,before)
 assert.equal(b.p.stash,p.stash)
 assert(!readShift({...p.shift,log:['play','refuse']}))
 assert(!readShift({...p.shift,log:['__proto__']}))
 assert(!readShift({...p.shift,clock:100}))
})

test('all legal case choice combinations can be consumed once and never corrupt the ledger',()=>{
 let leaves=0
 const fresh=()=>({shift:newShift(),outfit:0,owned:[0],cash:600,stash:0})
 function explore(file,p,at=0){
   if(at===file.steps.length){leaves++;return}
   const step=file.steps[at]
   for(const o of step.options){
     const q=structuredClone(p),result=settle(q,o.key,step.id)
     if(!result)continue
     assert(!settle(q,o.key,step.id))
     assert.deepEqual(readShift(q.shift),q.shift)
     settlePursuit(q,false)
     explore(file,q,at+1)
   }
 }
 for(const file of cases)explore(file,fresh())
 assert.equal(leaves,8+8+6+4+8)
 const profile=fresh()
 for(const file of cases)for(const step of file.steps){
   assert(settle(profile,step.options[0].key,step.id))
 }
 for(const decision of lastCase.steps[0].options){
   const q=structuredClone(profile)
   assert(settle(q,decision.key,cast.gold))
   assert(summary(q).finished)
   assert.deepEqual(readShift(q.shift),q.shift)
 }
 const debt=fresh()
 for(const file of cases)for(const step of file.steps){
   const option=step.id===cast.gold?step.options[1]:step.options[0]
   assert(settle(debt,option.key,step.id))
   settlePursuit(debt,false)
 }
 assert(summary(debt).debt)
 assert(!settle(debt,'release',cast.gold),'the personal balance blocks the public ending')
 assert(settle(debt,'leave',cast.gold))
 assert.equal(summary(debt).debt,0)
 assert.deepEqual(readShift(debt.shift),debt.shift)
})

function atJob({g,s}){
 const {x,z}=s.job
 assert(g.visit({eye:[x,z,x+1,z+2,1.7]}))
 g.destination=s.job
 s.tick(g,1/60)
}
function checkpoint(t,step,cash,night){
 const raw={version:1,step,cash,stash:700,choice:'',owned:[0],outfit:0,wanted:0,seconds:0,night}
 return world(t,new Map([['tudjiDug1',JSON.stringify(raw)]]))
}

test('Tuđi dug • four committed decisions, the black envelope and both outcomes across the old bridge',t=>{
 const a=world(t),{g,s,p}=a
 assert(s.action(g))
 assert(!s.choose(g,'advance'))
 atJob(a)
 assert(s.canChoose&&s.atDecision(g))
 assert(!s.choose(g,'send'))
 assert(s.choose(g,'advance'))
 assert(!s.choose(g,'advance'))
 assert.equal(p.cash,4600)
 atJob(a)
 const car=g.nearCar
 g.enter(car);s.tick(g,1/60)
 assert.equal(s.wanted,3)
 for(let k=0;k<3;k++){
   const gate=s.job
   Object.assign(car,{x:gate.x,z:gate.z})
   g.place(car);g.enter(car);s.tick(g,1/60)
 }
 assert.equal(p.cash,6800)
 atJob(a);assert(!s.choose(g,'guard'))
 s.tick(g,39)
 assert(s.choose(g,'guard'))
 atJob(a);assert(s.choose(g,'send'))
 assert.equal(p.cash,6200)
 atJob(a)
 assert.deepEqual(decision(p).picks.map(o=>o.value),[0,5200,2000])
 const copy=new Map(a.store)
 assert(s.choose(g,'bridge'))
 assert.equal(s.wanted,3)
 assert.equal(p.cash,6200)
 assert.equal(p.night.road,'pending')
 for(const driving of [false,true]){
   const path=route(g.p,s.job,driving)
   assert(path.length>150)
   assert.equal(path.at(-1).x,s.job.x)
   assert.equal(path.at(-1).z,s.job.z)
 }
 for(const [caught,expected] of [[false,8200],[true,5550]]){
   const b=world(t,new Map(a.store))
   assert.equal(b.s.wanted,3)
   assert.equal(b.p.night.road,'pending')
   if(caught)b.s.pursuit.caught=5.1
   b.s.tick(b.g,caught?.02:39)
   assert.equal(b.p.night.road,caught?'caught':'escaped')
   atJob(b)
   assert(b.s.action(b.g))
   assert.equal(b.p.cash,expected)
   assert(b.s.finished)
   b.s.action(b.g)
   assert.equal(b.p.cash,expected)
   const c=world(t,b.store)
   assert.equal(c.s.ending,b.s.ending)
   assert.match(c.s.ending,caught?/organizator/:/bravu podruma/)
   assert.deepEqual(c.p.night,b.p.night)
 }
 for(const [key,expected] of [['truth',6200],['deal',11400]]){
   const b=world(t,new Map(copy))
   atJob(b);assert(b.s.choose(b.g,key))
   b.s.tick(b.g,39);atJob(b);assert(b.s.action(b.g))
   assert.equal(b.p.cash,expected)
   assert.equal(withheld(b.p),3200)
 }
})

test('Tuđi dug • a paid betrayal blocks the bridge until Ognjen helps, without spending money from home',t=>{
 const a=checkpoint(t,6,100),{s,g,p,meet,outside}=a
 atJob(a)
 assert(s.choose(g,'sell'))
 assert.equal(p.cash,2900)
 assert.equal(s.wanted,1)
 s.tick(g,23)
 atJob(a);assert(s.choose(g,'send'))
 atJob(a)
 assert(!s.choose(g,'bridge'))
 assert.match(decision(p).picks[2].blocked,/Ognjen/)
 meet(cast.phone,'source');s.tick(g,24)
 outside('recording');meet(cast.desk,'spoon')
 const before=p.cash
 const r=meet(cast.sound,'uncut')
 assert.equal(r.payout,0)
 assert.equal(s.wanted,1)
 assert.equal(p.cash,before)
 assert.match(meeting(p,cast.sound).line,/Sara/)
 s.tick(g,24)
 atJob(a);assert(s.choose(g,'bridge'))
 const b=checkpoint(t,7,599)
 atJob(b)
 assert.match(decision(b.p).picks[1].blocked,/još 1 RSD/)
 assert(!b.s.choose(b.g,'send'))
 assert.equal(b.p.stash,700)
 assert(b.s.choose(b.g,'keep'))
 assert.equal(b.p.cash,2399)
 assert(!decision(b.p).picks[0].blocked)
 assert(decision(b.p).picks[2].blocked)
})

test('Tuđi dug • legacy and malformed optional decisions, public testimony and employee consequences',t=>{
 const old=checkpoint(t,8,1250)
 assert.deepEqual(old.p.night,{})
 assert(!old.s.canChoose)
 atJob(old)
 assert(!old.s.choose(old.g,'bridge'))
 for(const file of [...cases,lastCase])for(const step of file.steps){
   assert(settle(old.p,step.options[0].key,step.id))
 }
 assert(old.s.choose(old.g,'bridge'),'Druga smena funded a ticket for the returning V26 player')
 const a=world(t),{g,s,meet,p,outside}=a
 meet(cast.gold,'refuse')
 outside('report')
 meet(cast.coffee,'hush');s.tick(g,25)
 const r=meet(cast.bread,'grandma')
 assert.equal(r.payout,0)
 assert.equal(s.wanted,1)
 assert.equal(chapter(p,'ring').history.at(-1).reply,r.reply)
 assert.match(meeting(p,cast.bread).line,/nije pojavio/)
 assert.match(meeting(p,cast.coffee).line,/ćuti|nisam video/)
 const valid=world(t,new Map(a.store))
 const bad=JSON.parse(a.store.get('tudjiDug1'))
 bad.night={fare:'send'}
 a.store.set('tudjiDug1',JSON.stringify(bad))
 const b=world(t,a.store)
 assert.deepEqual(b.p.night,valid.p.night)
 assert.deepEqual(b.p.shift,valid.p.shift)
 assert.equal(b.p.cash,valid.p.cash)
 assert.equal(readNight({road:'pending'},10,'bridge'),undefined)
 assert.equal(readNight({fare:'send'},7,''),undefined)
 assert.equal(readNight({envelope:'luck'},2,''),undefined)
})

// Exercise the real renderer's labels and disabled controls. This is a DOM
// structure check only. It does not require a browser or draw WebGL frames.
test('Tuđi dug • decision cards expose the cost, risk and lock reason without committing a choice',t=>{
 const doc=global.document
 class Element {
   constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent=''}
   append(c){this.children.push(c)}
   setAttribute(){}
   all(){return [this,...this.children.flatMap(c=>c.all())]}
 }
 global.document={createElement:tag=>new Element(tag)}
 t.after(()=>{if(doc)global.document=doc;else delete global.document})
 let count=0
 for(const step of [1,6,7,8]){
   const p={step,cash:599,stash:1e6,night:{},shift:newShift()}
   const story={profile:p,saving:true,total:10,job:jobs[step]}
   const container=new Element('section'),before=JSON.stringify(p)
   const [title]=showDecision(container,story)
   const model=decision(p),list=container.all().filter(e=>e.tag==='button')
   assert.equal(title,model.title)
   assert.deepEqual(list.map(b=>b.dataset.do),model.picks.map(o=>'pick-'+o.key))
   for(const [i,o] of model.picks.entries()){
     const b=list[i]
     assert.equal(b.disabled,!!o.blocked)
     assert.equal(b.children.at(-1).textContent,o.blocked||o.hint)
     const price=b.children[0].textContent
     if(o.heat&&!o.blocked)assert(price.includes('★'.repeat(o.heat)))
     if(o.value&&!o.blocked)assert(price.includes(Math.abs(o.value).toLocaleString('sr-Latn')))
     assert(o.label.length<=35)
     assert(o.hint.length<=64)
     count++
   }
   assert(model.line.length<=130)
   assert.equal(JSON.stringify(p),before)
 }
 assert.equal(count,9)
 const container=new Element('section')
 const p={step:10,choice:'bridge',cash:600,night:{envelope:'advance',voice:'guard',fare:'send',road:'caught'},shift:newShift()}
 showFile(container,{profile:p,saving:true,finished:true,job:{title:'Druga obala'}})
 const copy=container.all().map(n=>n.textContent).join(' ')
 assert.match(copy,/5.200 RSD/)
 assert.match(copy,/organizator/)
 assert.match(copy,/Luka/)
})
