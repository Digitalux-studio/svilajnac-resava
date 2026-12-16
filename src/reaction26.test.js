// Run from the project root with node --test src/reaction26.test.js.
const assert=require('node:assert/strict')
const test=require('node:test')
const memory=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export * from './reaction26.js'
   export {bindRig,animateRig,jointCount} from './peopleRig.js'
   export {createPulse} from './models.js'
   export {ruins26} from './ruins26.js'
   export {createStructures} from './destruction26.js'
   export {createDisasterModels} from './disasterModels12.js'
   export {Group,TextureLoader,Texture,PerspectiveCamera} from 'three'
 `},
 loader:{'.bin':'binary','.webp':'empty','.jpg':'empty','.png':'empty'},
 bundle:true,write:false,platform:'node',format:'cjs',target:'node20'
}).outputFiles[0]
const mod={exports:{}}
new Function('module','require','exports',memory.text)(mod,require,mod.exports)
const {bindRig,animateRig,reactionPose,reactionFade,trackReaction,jointCount,createPulse}=mod.exports
const {Group,TextureLoader,Texture,PerspectiveCamera,ruins26,createStructures,createDisasterModels}=mod.exports
const raw=require('fflate').gunzipSync(require('node:fs').readFileSync(require.resolve('../assets/people.bin')))
const rigs=JSON.parse(new TextDecoder().decode(raw.subarray(0,raw.indexOf(10)))).slice(0,8)
const pixels=new Float32Array(jointCount*16)

test('Seat reuse, a shield hit, fall, fade, new life and late join',()=>{
 const slot={},u={id:7,hp:100,shield:12,life:1,x:3,z:0,yaw:.1}
 assert(trackReaction(slot,u,1))
 assert.equal(slot.down26,-1)
 u.shield=0;assert(trackReaction(slot,u,1.09))
 assert.equal(slot.hit26,0)
 u.hp=0;assert(trackReaction(slot,u,2))
 assert.equal(slot.down26,0)
 assert(!trackReaction({},u,2))
 u.x=55;assert(trackReaction(slot,u,2.7))
 assert.equal(slot.restX,3)
 assert(trackReaction(slot,u,5.6))
 assert(slot.alpha>0&&slot.alpha<1)
 assert(!trackReaction(slot,u,6.1))
 u.life++;u.hp=100
 assert(trackReaction(slot,u,22))
 assert.equal(slot.alpha,1)
 assert.equal(slot.down26,-1)
 assert.equal(reactionFade(4),0)
})

test('Actual town rigs retain their limb lengths while falling and hit poses recover',()=>{
 const pos=(r,p,i)=>r.p[i].clone().applyMatrix4(p[i])
 for(const {pivots,sole} of rigs)for(const id of [2,7]){
   const rig=bindRig(pivots,sole),slot={id,action:'pulse12',motion:.67,run:.42,phase:.32}
   const rest=animateRig(rig,slot,2,1,pixels,0)
   const start=pos(rig,rest,4)
   slot.hit26=.11
   reactionPose(slot,rig,rest,pixels,0)
   assert(pos(rig,rest,4).distanceTo(start)>.045)
   slot.hit26=.65
   reactionPose(slot,rig,animateRig(rig,slot,2,1,pixels,0),pixels,0)
   assert(pos(rig,rest,4).distanceTo(start)<1e-6)
   let end
   for(const t of [0,.063,.19,.25,.31,.54,.68,.75,.8,1.08,1.68,3.9]){
     slot.down26=t
     const p=animateRig(rig,slot,2,1,pixels,0)
     reactionPose(slot,rig,p,pixels,0)
     assert(pixels.every(Number.isFinite))
     for(const i of [8,9,11,12,15,16,18,19]){
       const len=pos(rig,p,i).distanceTo(pos(rig,p,i+1))
       assert(Math.abs(len-rig.p[i].distanceTo(rig.p[i+1]))<.00001)
     }
     if(t>=1.68){
       const head=pos(rig,p,4)
       assert(head.y>.085&&head.y<.33)
       if(end)assert(end.distanceTo(head)<.001)
       end=head
     }
   }
 }
})

test('All six first-person models have distinct meshes with finite vertices and bounded reuse',()=>{
 const group=createPulse()
 const distinct=new Set()
 for(let repeat=0;repeat<3;repeat++)for(const kit of [0,1,2,3,4,5,-1]){
   group.userData.update(.32,.6,kit,.52)
   const active=group.children.filter(c=>c.visible)
   assert.equal(active.length,1)
   if(kit!==-1)distinct.add(active[0].children[0].geometry)
   assert(group.userData.tip.toArray().every(Number.isFinite))
   active[0].traverse(m=>{
     if(!m.isMesh)return
     const p=m.geometry.attributes.position
     assert(p.count>0&&p.array.every(Number.isFinite))
     assert(m.geometry.attributes.color.array.every(Number.isFinite))
     assert(m.geometry.attributes.normal.array.every(Number.isFinite))
   })
 }
 assert.equal(group.children.length,6)
 assert.equal(distinct.size,6)
})

function visibleBatches(scene){
 const result=new Map()
 scene.traverseVisible(m=>{
   if(!m.isMesh||!m.count)return
   if(!m.isInstancedMesh){
     assert.equal(m.name,'Ležište ruševina')
     assert(m.geometry.drawRange.count>0&&m.geometry.drawRange.count<=28080)
     for(const a of Object.values(m.geometry.attributes))assert(a.array.subarray(0,m.geometry.drawRange.count*a.itemSize).every(Number.isFinite))
     result.set(m.name,m)
     return
   }
   assert(m.count<=m.instanceMatrix.count)
   assert(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))
   if(m.instanceColor)assert(m.instanceColor.array.subarray(0,m.count*3).every(Number.isFinite))
   result.set(m.name,m)
 })
 return result
}

test('Local falls keep character slots and remove equipment until respawn',t=>{
 // Texture loading is the only DOM dependency. These assertions inspect
 // the actual instance streams, with no renderer or separate server.
 t.mock.method(TextureLoader.prototype,'load',()=>new Texture())
 const scene=new Group(),models=createDisasterModels(scene)
 // The warmup list is captured before the first simulation frame.
 for(const name of ['Signal 0','Signal 1']){
   const burst=scene.getObjectByName(name)
   assert(burst?.isInstancedMesh)
   assert.equal(burst.count,0)
   assert.equal(burst.parent.visible,false)
 }
 const units=Array.from({length:29},(_,id)=>({
   id,team:id%2,hp:100,shield:40,yaw:1,x:2+id,z:2,kit:id%6,life:1,flash:0
 }))
 const s={units,vehicles:[],online:true,p:{x:12,z:2}}
 const frame=t=>{models.update(s,t,.033,1,null,s.p);return visibleBatches(scene)}
 assert.equal(frame(0).get('Prsluk 0').count,15)
 for(const u of units)u.hp=0
 const down=frame(.1)
 assert.equal(down.get('Prsluk 1').count,14)
 assert(![...down.keys()].some(key=>key.startsWith('Polje')))
 assert(frame(.57).has('Vizir 0'))
 assert.equal(frame(4.35).size,0)
 for(const u of units){u.life++;u.hp=100}
 assert.equal(frame(21).get('Prsluk 1').count,14)
})

test('Existing city shares bounded rubble, which matches on late join and survives tile changes',()=>{
 const scene=new Group(),draw=ruins26(scene),structures=createStructures()
 const g={p:{x:0,z:11},cars:[{x:6,z:-11,damage:0,angle:0}],disaster:{structures}}
 const frame=dt=>{draw(g,dt,false);return visibleBatches(scene)}
 assert.equal(frame(.01).size,0,'no additional set pieces')
 g.cars[0].damage=1
 const intact=frame(.01)
 assert(intact.get('Prašina i dim').count>=30,'fresh vehicle has flames, sparks and smoke')
 const item=structures.items[structures.lookup.get('mary')]
 structures.damage({item},5);structures.damage({item},5)
 frame(.01)
 assert(frame(.4).get('Prašina i dim').count>5)
 const key='Šut i školjke vozila'
 for(const a of structures.items)for(let i=0;i<3;i++)structures.damage({item:a},5)
 assert.equal(structures.fallen.length,structures.items.length)
 for(let i=0;i<80;i++){
   const visible=frame(.061)
   assert(visible.size<=5)
   for(const m of visible.values())if(m.isInstancedMesh)assert(m.count<=m.instanceMatrix.count)
 }
 const settled=frame(.05)
 assert(!settled.has('Paviljon')&&settled.has(key))
 const rubble=settled.get(key).instanceMatrix.array.slice(0,settled.get(key).count*16)
 assert(rubble.length&&rubble.every(Number.isFinite))
 draw(g,0,true)
 assert.equal(visibleBatches(scene).size,0)
 g.disaster.structures=createStructures()
 assert(g.disaster.structures.restore(structures.snapshot()))
 assert.deepEqual(frame(.16).get(key).instanceMatrix.array.slice(0,rubble.length),rubble)
 g.p.x=30000
 assert.equal(frame(.1).size,0)
 g.p.x=0
 assert.deepEqual(frame(.16).get(key).instanceMatrix.array.slice(0,rubble.length),rubble)
 g.disaster=null
 assert.equal(frame(.02).size,0)
})
