'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const compiled=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {data,fleet} from './src/layout.js'
 export {blocks} from './src/collision.js'
 export {createStructures} from './src/destruction26.js'
 export {orion27} from './src/orion27.js'
 export {createMatch} from './src/arenaRules.js'
 export {droneSpace} from './src/droneSpace.js'
 export {initPhysics,Game} from './src/simulation.js'
 export {edgeMara27,bedsMara27,oldMara27} from './src/trg27.js'
 export {size,ground} from './src/layout.js'
 export {cityWear27} from './src/cityWear27.js'
 export {impactDamage12} from './src/damage12.js'
 export {Scene,BoxGeometry,BufferAttribute,Mesh,Group} from 'three'
 `},bundle:true,write:false,format:'cjs',platform:'node',target:'node20',loader:{'.bin':'binary'}})
new Function('module','require','exports',compiled.outputFiles[0].text)(pkg,require,pkg.exports)
const {createStructures,blocks,data,orion27,createMatch,droneSpace,initPhysics,Game,cityWear27,impactDamage12}=pkg.exports
const grid=blocks(),air=droneSpace({solids:{grid}})
const damage=(c,key,k=6)=>c.damage({item:c.items[c.lookup.get(key)]},k)
const drop=(c,key)=>{damage(c,key);damage(c,key);if(c.intact(key))damage(c,key)}
const players=[{id:0,team:0}]
test('All city IDs are stable across rooms. Every registered parcel, landmark, bus and parked car can fall independently',()=>{
 const a=createStructures(),b=createStructures()
 assert.equal(a.items,b.items)
 assert.notEqual(a.hp,b.hp)
 assert.equal(a.lookup.size,a.items.length)
 for(const [id] of data.buildings)assert(a.lookup.has(id))
 for(const [i] of data.parked.entries())assert.equal(a.items[a.lookup.get('parked'+i)].kind,2)
 for(const key of ['mary','stevan','kolo','memorial','bust','fountain','jet','coach0','coach1','kiosk','dinoGate','pump4'])assert(a.lookup.has(key))
 const tagged=new Set()
 for(const rows of grid.values())for(const o of rows){
   if(o.owner===undefined)continue
   assert.ok(a.lookup.has(o.owner),'Unknown collider owner '+o.owner)
   tagged.add(o.owner)
 }
 assert.deepEqual(a.items.filter(o=>!tagged.has(o.key)).map(o=>o.key),['fountain'],'flat fountain stays traversable')
 for(const o of a.items){
   assert.equal(a.hp[o.id],100)
   assert.equal(o.id,a.lookup.get(o.key))
   drop(a,o.key)
   assert.equal(a.hp[o.id],0)
   assert.equal(b.hp[o.id],100)
   assert.equal(a.layoutRevision,o.id+1)
   assert(!damage(a,o.key))
 }
 assert.equal(a.fallen.length,a.items.length)
 assert.equal(b.layoutRevision,0)
 assert(a.snapshot()[2].length<12000)
 assert(b.restore(a.snapshot()))
 assert.deepEqual(a.hp,b.hp)
 assert.equal(b.layoutRevision,b.items.length)
})
test('Delta gaps recover from an explicit or periodic baseline, with bounded city payloads and monotone state',()=>{
 const a=createStructures(),b=createStructures(),guest=createStructures()
 assert(b.restore(a.packet(1)))
 for(const o of a.items.slice(0,24))damage(a,o.key,0)
 assert(b.restore(a.packet(2)))
 damage(a,'kolo')
 const lost=a.packet(3)
 damage(a,'stevan')
 const delta=a.packet(4)
 assert.equal(delta[2].length,4)
 assert.equal(b.restore(delta),false)
 assert.equal(b.missing,true)
 assert.equal(guest.restore(delta),false)
 const full=a.packet(5,true)
 assert.equal(full[1],0)
 assert(b.restore(full)&&guest.restore(full))
 assert(!b.missing&&!guest.missing)
 assert.equal(b.restore(lost),false)
 assert.deepEqual(a.hp,b.hp)
 for(let i=6;i<30;i++)assert.equal(JSON.stringify(a.packet(i)).length<14,true)
 assert.deepEqual(a.packet(30),a.snapshot())
 const r=b.revision
 for(const msg of [[r+1,r,'----'],[r+1,0,'!'],[r+1,r,'abc.'],[r+1,-3,'AAAA'],[r+1,r,{}],[Infinity,r,'AAAA']])assert.equal(b.restore(msg),false)
 assert.equal(b.revision,r)
 assert.deepEqual(a.hp,b.hp)
 let ids=[]
 const cursor=b.changesAfter(-1,id=>ids.push(id))
 assert.equal(ids.length,b.changed.size)
 ids=[]
 damage(a,'bust')
 assert(b.restore(a.packet(31)))
 b.changesAfter(cursor,id=>ids.push(id))
 assert.deepEqual(ids,[a.lookup.get('bust')])
})
test('A shared roof is above its drive. Annexes fall with the corresponding parcel only',()=>{
 const c=createStructures(),d={x:0,y:1,z:0}
 const o={x:-831.34,y:1.1,z:196.72}
 const roof=c.trace(o,d,11)
 assert.equal(roof.item.key,1082292215)
 assert(Math.abs(roof.distance-3.46)<.01)
 assert(!c.blocked(o.x,o.z,.15))
 drop(c,1082292215)
 assert.equal(c.trace(o,d,11),null)
 assert(!c.blocked(o.x,o.z,.15))
 assert.equal(c.layoutRevision,1)
 const museum=c.items[c.lookup.get('museum')]
 const wing=museum.annexes[0]
 assert(c.blocked(wing.x,wing.z))
 drop(c,'museum')
 assert(!c.blocked(wing.x,wing.z))
 assert(c.intact('dinoGate'))
})
test('Orion flight, contact and adjacent scenery use the host clock. No through-wall pulse or leaked scene on reset',()=>{
 const m=createMatch({players,air,cars:[],fill:false}),u=m.people.get(0),client=createStructures()
 for(const v of m.drones)v.next=100
 Object.assign(u,{x:0,z:10,kit:6})
 const input={x:0,z:10,y:1.55,a:0,c:-1,active:true,life:u.life,fire:[0,0,-1],k:6}
 const id=m.structures.lookup.get('mary')
 m.input(0,input)
 assert.equal(u.charge,6)
 m.step(.04)
 const f=m.snapshot()
 assert.equal(f.orbs.length,1)
 assert.equal(f.orbs[0].length,8)
 assert(f.orbs[0][4]<10&&f.orbs[0][4]>7)
 assert.equal(m.structures.hp[id],100)
 m.step(.22)
 const impact=m.snapshot()
 assert.equal(impact.orbs,undefined)
 assert.equal(impact.fx[0][7],6)
 assert.equal(m.structures.hp[id],13)
 assert(client.restore(impact.props))
 assert.equal(client.hp[id],13)
 m.input(0,input)
 assert.equal(u.pulses,1)
 m.step(1.4);m.input(0,input);m.step(.25)
 assert(client.restore(m.snapshot().props))
 assert.equal(client.hp[id],0)
 assert.equal(u.charge,0)
 assert.equal(u.pulses,2)
 assert.equal(createStructures().hp[id],100)
 const c=createStructures(),enemy={x:0,z:-2.8},d={x:0,y:0,z:-1}
 let hits=0,burst=0
 const orbs=orion27(c,(_,visit)=>visit(enemy,0,.61,1.55),()=>hits++,()=>burst++)
 orbs.launch({x:0,y:1.55,z:9},d,{team:1})
 orbs.step(.25)
 assert.equal(hits,0)
 assert.equal(burst,1)
 assert.equal(c.hp[id],13)
})
test('All vehicles, parked and drivable, receive physical contacts and share their states after a reconnect',async t=>{
 const city=createStructures(),park=city.items[city.lookup.get('parked0')]
 // A driver reports a contact, never a claimed health value. The room only
 // accepts a neighbouring car or parcel and applies a single impact per tick.
 const a={x:park.x+Math.cos(park.a)*1.99,z:park.z-Math.sin(park.a)*1.99,angle:park.a}
 const cars=[a,{...a,x:a.x-2.15}]
 const m=createMatch({players,air,cars,fill:false}),u=m.people.get(0)
 Object.assign(u,{x:a.x,z:a.z})
 const input={x:a.x,z:a.z,a:a.angle,c:0,life:u.life,active:true,y:1.38,impact:.67,lot:park.id,other:-1}
 m.input(0,input)
 const first=m.snapshot()
 assert(first.c[0][4]>.65)
 const client=createStructures()
 assert(client.restore(first.props))
 assert.equal(client.hp[park.id],35)
 m.input(0,input)
 assert.equal(m.structures.hp[park.id],35)
 assert(!m.structures.contact(city.lookup.get('mary'),a,.6))
 m.step(.36);m.input(0,{...input,impact:.39})
 const second=m.snapshot()
 assert.equal(second.c[0][4],1)
 assert.equal(second.c[0][3],-1)
 assert(client.restore(second.props))
 assert.equal(client.hp[park.id],0)
 const m2=createMatch({players,air,cars,fill:false})
 Object.assign(m2.people.get(0),{x:a.x,z:a.z})
 m2.input(0,{...input,other:1})
 assert(m2.fleet[1].damage>.6)
 assert.equal(m2.structures.hp[park.id],100)
 await initPhysics()
 const g=new Game(grid,()=>{})
 t.after(()=>g.world.free())
 g.reset('disaster')
 const c=g.driving
 assert(c)
 impactDamage12({disaster:{online:true,structures:g.disaster.structures},cars:g.cars,
   solids:g.solids,t:1,controller:{numComputedCollisions:()=>1,computedCollision:()=>({collider:g.cars[1].body})}},c,18,.03,.13)
 assert.equal(c.damage,0)
 assert.equal(c.collision27.other,1)
 assert(c.collision27.impact>0)
 c.damage=1
 g.leaveWreck()
 assert(!g.driving&&g.hp>0)
 assert.notEqual(g.nearCar,c)
 g.enter(c)
 assert(!g.driving)
 for(const mode of ['free','walk','home','disaster']){
   g.reset(mode)
   assert(g.cars.every(c=>!c.damage&&!c.collision27))
   assert.equal(!!g.driving,mode==='free'||mode==='disaster')
   assert.equal(!!g.disaster,mode==='disaster')
   assert.equal(g.solids.fallen,0)
 }
})
test('Streamed vertex batches change only their owned ranges. Late arrivals, LOD replacement and mode exit restore exact arrays',()=>{
 const {Scene,BoxGeometry,BufferAttribute,Mesh,Group}=pkg.exports
 const root=new Scene(),wear=cityWear27(root),g={p:{x:0,z:1},disaster:{structures:createStructures()}}
 const c=g.disaster.structures
 const make=()=>{
   const geom=new BoxGeometry()
   const color=new BufferAttribute(new Float32Array(72).fill(.75),3)
   geom.setAttribute('color',color)
   geom.userData.lots27=['mary',36,'stevan',72]
   const mesh=new Mesh(geom)
   root.add(mesh);mesh.updateMatrixWorld()
   return mesh
 }
 const first=make(),input=first.geometry.attributes,original=input.position.array.slice()
 const plaza=new Group()
 plaza.position.set(3,5,2);plaza.userData.owner27='mary';root.add(plaza)
 wear.update(g,.02)
 damage(c,'mary',0);wear.update(g,.1)
 assert(input.color.array[0]<.75)
 assert.equal(input.color.array[36],.75)
 assert.deepEqual(input.position.array,original)
 drop(c,'mary');wear.update(g,.2)
 assert.equal(wear.moving.size,1)
 assert(plaza.visible&&plaza.scale.y<1)
 wear.update(g,1)
 assert(!plaza.visible)
 assert.deepEqual(input.position.array.slice(36),original.slice(36))
 assert(input.position.array.slice(0,36).every(x=>x===0))
 wear.detach(first);root.remove(first)
 const next=make()
 wear.track(next)
 assert(next.geometry.attributes.position.array.slice(0,36).every(x=>x===0))
 assert.deepEqual(next.geometry.attributes.position.array.slice(36),original.slice(36))
 g.disaster=null;wear.update(g,.02)
 assert(plaza.visible&&plaza.scale.y===1&&plaza.position.y===5)
 assert.deepEqual(next.geometry.attributes.position.array,original)
 assert(next.geometry.attributes.color.array.every(x=>x===.75))
 assert.equal(wear.modified.size,0)
})
test('Planted islands use the existing lawn contours and two shared foliage batches',()=>{
 const {edgeMara27,bedsMara27,oldMara27,size,ground}=pkg.exports
 let edges=0,plants=[]
 edgeMara27(data,size,(x,z,u,v,w,k,h)=>{
   assert(Math.abs(x)<14&&Math.abs(z)<11)
   assert(!(x===0&&u===0||z===0&&v===0))
   assert.equal(k,11)
   edges++
 })
 assert(edges>=36&&edges<80)
 bedsMara27(()=>({plants}),ground)
 assert.equal(plants.filter(p=>p.style==='round').length,4)
 assert(plants.length<=data.plants.filter(([x,z,h,k])=>oldMara27(x,z,h,k)).length)
 assert(plants.every(p=>Number.isFinite(p.x+p.y+p.z+p.h+p.width)&&Math.hypot(p.x,p.z)>3.2))
})
