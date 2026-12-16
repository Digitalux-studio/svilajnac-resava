'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const contents=`
 export {createStructures} from './src/destruction26.js'
 export {droneSpace} from './src/droneSpace.js'
 export {blocks} from './src/collision.js'
 export {fleet,data,ground} from './src/layout.js'
 export {createMatch} from './src/arenaRules.js'
 export {cityWear27} from './src/cityWear27.js'
 export {debris27,rand27} from './src/masonry27.js'
 export {statueRuins27} from './src/statueRuins27.js'
 export {ruins26} from './src/ruins26.js'
 export {Scene,Group,BufferGeometry,BufferAttribute,Mesh,Vector3} from 'three'`
const js=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents},bundle:true,
  write:false,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary'}})
new Function('module','require','exports',js.outputFiles[0].text)(pkg,require,pkg.exports)
const {createStructures,droneSpace,blocks,data,ground,createMatch,fleet,cityWear27,debris27,rand27,statueRuins27,
  ruins26,Scene,Group,BufferGeometry,BufferAttribute,Mesh,Vector3}=pkg.exports
const air=droneSpace({solids:{grid:blocks()}})
const find=(city,key)=>city.items[city.lookup.get(key)]
const hit=(c,a,point={x:a.l,y:a.h*.62,z:a.z})=>c.damage({item:a,point},6)
const finish=(c,a,p)=>{for(let i=0;i<3&&c.hp[a.id];i++)hit(c,a,p)}

test('A full city of contacts preserves normalized XYZ, fits a room with 30 players and recovers from a lost delta',()=>{
 const room=createMatch({air,long:true,cars:fleet,players:Array.from({length:30},(_,id)=>({id,team:id%2}))})
 const c=room.structures,peer=createStructures(),late=createStructures()
 const rand=rand27(3)
 for(let i=0;i<32;i++){
   const a=c.items[i],p={x:a.x,y:a.h*.36,z:a.t}
   hit(c,a,p)
 }
 assert(peer.restore(c.packet(1)))
 const a=find(c,'prestige')
 hit(c,a,{x:a.l,y:2,z:a.z})
 const gap=c.packet(2)
 assert.equal(gap[3].length,4)
 hit(c,a,{x:a.r,y:7.1,z:a.z})
 const next=c.packet(3)
 assert.equal(peer.restore(next),false)
 assert(peer.missing)
 for(const m of [gap.slice(0,3).concat('xxxxxx'),next.slice(0,3).concat('!!!!')]){
   assert.equal(peer.restore(m),false)
   assert.equal(peer.hp[a.id],100)
 }
 assert(peer.restore(c.packet(4,true)))
 assert.deepEqual(peer.point(a),c.point(a))
 assert(Math.abs(peer.point(a).x-a.r)<.14)
 assert(Math.abs(peer.point(a).y-7.1)<.19)
 // Descending order intentionally differs from the dense ID order.
 for(let i=c.items.length-1;i>=0;i--){
   const o=c.items[i]
   finish(c,o,{x:o.l+o.w*rand(),z:o.t+o.d*rand(),y:rand()*o.h})
 }
 const full=c.packet(5,true)
 assert.equal(full[2][0],'!')
 assert(late.restore(full)&&peer.restore(full))
 for(const o of c.items){
   assert.deepEqual(peer.point(o),c.point(o))
   assert.deepEqual(late.point(o),c.point(o))
 }
 const m=room.snapshot()
 m.props=full
 m.fx=Array.from({length:48},(_,i)=>[1,-3842.83,10.17,-2211.76,-3118.41,10.12,2348.68,6,3,i])
 m.orbs=Array.from({length:60},(_,i)=>[3445+i,1,-3842.83,10.17,-2211.76,-.34,-.39,-.87])
 assert(Buffer.byteLength(JSON.stringify(m))<=65536)
 assert.deepEqual(c.packet(6),[c.revision,c.revision,''])
})
test('Batched segment clipping agrees with every original visibility sample before and after changes in one of two rooms',()=>{
 const a=createStructures(),b=createStructures()
 const one=air.withDamage(a),two=air.withDamage(b),rand=rand27(1198)
 const [l,t,r,z]=data.bounds
 function compare(view,x,y,dx,dz){
   const far={x:x+dx,z:y+dz},n=Math.ceil(Math.hypot(dx,dz)/.3)
   let ok=true
   for(let i=1;i<n;i++)if(!view.clearPulse(x+(far.x-x)*i/n,y+(far.z-y)*i/n)){ok=false;break}
   assert.equal(view.clearPath({x,z:y},far,n),ok)
 }
 for(let i=0;i<8100;i++){
   const p=a.items[Math.floor(rand()*a.items.length)]
   if(i%4===0)finish(a,p)
   const x=p.x+rand()*47-23,y=p.z+rand()*47-23
   const dx=i%9?rand()*84-42:0,dz=i%13?rand()*97-48:0
   compare(one,x,y,dx,dz)
   compare(two,x,y,dx,dz)
 }
 for(const x of [l,l+1.5,r-1.41,r])for(const y of [t,t+3,z-1.5,z])compare(one,x,y,2,3)
 assert.equal(b.layoutRevision,0)
})
test('Footing, burnt shell and deterministic masonry survive a new view and a fresh guest',()=>{
 const c=createStructures(),peer=createStructures(),house=find(c,'prestige')
 const car=find(c,'tractor')
 assert.equal(c.lift(house.x,house.z),0)
 finish(c,house);finish(c,car)
 assert(c.lift(house.x,house.z)>.43)
 assert.equal(c.lift(house.r+2,house.z),0)
 assert(!c.blocked(house.x,house.z))
 assert(c.blocked(car.x,car.z))
 assert(peer.restore(c.snapshot()))
 const at=(x,z)=>.01*x+.05*z
 const parts=debris27(house,c.point(house),at,statueRuins27,207)
 assert(parts.length>=105&&parts.length<=207)
 assert.deepEqual(parts,debris27(house,peer.point(house),at,statueRuins27,207))
 const other=debris27(house,{x:house.r,y:2,z:house.z},at,statueRuins27,207)
 assert.notDeepEqual(parts,other)
 for(const p of [...parts,...other]){
   assert(p.w>0&&p.h>0&&p.d>0)
   assert(Object.values(p).every(Number.isFinite))
 }
})
test('The impact side moves first. Original architectural sections and transforms restore byte-for-byte after an interrupted fall',()=>{
 const exercise=side=>{
   const root=new Scene(),group=new Group(),c=createStructures(),a=find(c,'prestige')
   const v=new Float32Array([-6,6,0,-6,7,0,-5,7,0,5,6,0,6,7,0,6,6,0])
   const pristine=v.slice(),g=new BufferGeometry()
   g.setAttribute('position',new BufferAttribute(v,3))
   g.userData.joints27=new Uint32Array([9,18])
   group.position.set(a.x,0,a.z);group.userData.owner27=a.key
   group.add(new Mesh(g));root.add(group);root.updateMatrixWorld(true)
   const state={p:{x:a.x,z:a.z+18},disaster:{structures:c}}
   const wear=cityWear27(root)
   wear.update(state,0)
   finish(c,a,{x:a.x+side*5.6,y:6.32,z:a.z})
   wear.update(state,.31)
   const left=Math.abs(v[1]-pristine[1]),right=Math.abs(v[10]-pristine[10])
   assert(side>0?right>left:left>right)
   const tip=new Vector3(0,1,0).applyQuaternion(group.quaternion)
   assert(tip.x*side>0)
   state.disaster=null;wear.update(state,0)
   assert.deepEqual(v,pristine)
   assert.deepEqual(group.position.toArray(),[a.x,0,a.z])
   assert.deepEqual(group.quaternion.toArray(),[0,0,0,1])
 }
 exercise(-1);exercise(1)
})
test('One transition produces one audio cue. Fire follows the corrected vehicle and does not replay a blast on a late join',()=>{
 const c=createStructures(),scene=new Scene(),draw=ruins26(scene),audio=[]
 const car={x:9,z:2,angle:.65,damage:0}
 const state={p:{x:0,z:0},cars:[car],disaster:{structures:c},play:name=>audio.push(name)}
 const step=t=>draw(state,t,false)
 step(.03)
 car.damage=1
 step(.03);step(.29)
 const effects=scene.getObjectByName('Prašina i dim')
 function count(type){
   const a=effects.instanceMatrix.array
   let n=0
   for(let i=0;i<effects.count;i++)if(a[16*i+8]===type)n++
   return n
 }
 assert(count(2)>0&&count(3)>0&&count(4)>0)
 step(5)
 assert.equal(count(2),0)
 assert(count(1)>0&&count(3)>0)
 car.x=12
 step(.1)
 const shade=scene.getObjectByName('Sena')
 assert.equal(shade.instanceMatrix.array[12],12)
 finish(c,find(c,'mary'));step(.1)
 finish(c,find(c,'prestige'));step(.1)
 for(let i=0;i<65;i++)step(.091)
 assert.deepEqual(audio,['wreck27','stone27','collapse27'])
 const next=createStructures()
 next.restore(c.snapshot());state.disaster={structures:next}
 step(.1)
 assert.equal(count(2),0)
 assert.equal(audio.length,3)
 state.disaster=null;step(.1)
 assert.equal(shade.parent.visible,false)
})
test('Street quads stay rigid at every intermediate pose and disintegrate from the actual contact',()=>{
 const c=createStructures(),root=new Scene(),a=find(c,397685200)
 const initial=new Float32Array([-4,4,0,-2,4,0,-2,6,0,-4,6,0,2,4,0,4,4,0,4,6,0,2,6,0])
 const g=new BufferGeometry(),v=initial.slice()
 g.setAttribute('position',new BufferAttribute(v,3))
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
 g.userData.panels27=true;g.userData.lots27=[a.key,v.length]
 const mesh=new Mesh(g)
 mesh.position.set(a.x,ground(a.x,a.z),a.z);root.add(mesh);root.updateMatrixWorld(true)
 const wear=cityWear27(root),s={p:{x:a.x,z:a.z+10},disaster:{structures:c}}
 wear.update(s,0)
 finish(c,a,{x:a.x-3,z:a.z,y:4.4})
 const length=(v,i,j)=>Math.hypot(v[i]-v[j],v[i+1]-v[j+1],v[i+2]-v[j+2])
 for(let i=0;i<23;i++){
   wear.update(s,.039)
   for(const k of [0,12])for(const span of [3,6,9])assert(Math.abs(length(v,k,k+span)-length(initial,k,k+span))<1e-5)
   if(i===2)assert.notEqual(v[0],initial[0])
   if(i===2)assert.deepEqual(v.slice(12),initial.slice(12))
   if(i===9)assert(v[1]<v[13]&&v[1]<initial[1])
 }
 s.disaster=null;wear.update(s,0)
 assert.deepEqual(v,initial)
})
test('Distant chips are a strict subset, a burning car rebounds once and keeps the same wreck on return',()=>{
 const city=createStructures(),a=find(city,397685200)
 const make=n=>debris27(a,city.point(a),()=>0,statueRuins27,n)
 const full=new Set(make(207).map(o=>JSON.stringify(o)))
 for(const n of [49,107]){
   const partial=make(n)
   assert.equal(partial.length,n)
   for(const p of partial)assert(full.has(JSON.stringify(p)))
 }
 const scene=new Scene(),draw=ruins26(scene),car={x:3,z:0,angle:.3,damage:0}
 const state={p:{x:0,z:0},cars:[car],disaster:{structures:city}}
 const step=t=>draw(state,t,false)
 step(.02);car.damage=1;step(.016);step(.26)
 const m=scene.getObjectByName('Šut i školjke vozila')
 const snapshot=()=>m.instanceMatrix.array.slice(0,m.count*16)
 const air=snapshot()
 assert(draw.fire.power>.5&&draw.light.z>.8)
 assert(m.geometry.attributes.break27.array.subarray(0,m.count).some(x=>x<-.1))
 step(.29)
 assert(air[13]>snapshot()[13]+.35)
 step(3)
 const final=snapshot()
 assert(final.every(Number.isFinite))
 assert.notDeepEqual(air,final)
 state.p.x=188;step(.02);assert.equal(draw.light.z,0);assert.equal(draw.fire.power,0)
 state.p.x=0;step(.02);assert.deepEqual(snapshot(),final)
})
