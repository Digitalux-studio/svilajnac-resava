'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const source=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export * as T from 'three'
 export {prepareCut28,cutMesh27} from './src/cutMesh27.js'
 export {cut28,layout28} from './src/interior28.js'
 export {exterior28} from './src/walkDisplay28.js'
 export {panel28,panelCut28} from './src/panelPlane28.js'
 export {roofWindows28} from './src/windowRecords28.js'
 export {createPrestige} from './src/landmarks.js'
 export {town27} from './src/cityIndex27.js'
 export {data,ground} from './src/layout.js'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
const pkg={exports:{}}
// A stepped clock makes cancellation deterministic even on very fast
// hosts. The final model test uses the real clock and reports its timings.
let ticks=0,realtime=false
new Function('module','exports','require','performance',source)(pkg,pkg.exports,require,
 {now:()=>realtime?performance.now():(ticks+=.14)})
const {T,prepareCut28,cutMesh27,cut28,layout28,exterior28,createPrestige,town27,data,ground}=pkg.exports

function facade(){
 const node=new T.Group(),material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.72})
 const indexed=new T.PlaneGeometry(24,12)
 indexed.setAttribute('paint',new T.Uint8BufferAttribute(new Uint8Array(16).fill(237),4,true))
 indexed.addGroup(0,3,0);indexed.addGroup(3,3,1)
 const near=new T.Mesh(indexed,[material,material]),far=new T.Mesh(indexed.toNonIndexed(),material)
 near.position.y=far.position.y=ground(0,0)+6
 far.position.z=-.15
 node.add(near,far)
 const cuts=[]
 for(let i=0;i<16;i++)for(let j=0;j<6;j++){
   const x=(i-7.5)*1.45,y=2*j+.44+ground(0,0)-ground(x,0)
   cuts.push(cut28({x,z:0,u:1,v:0,a:.48,b:.3},y,y+1.12))
 }
 return {node,near,far,plan:{cuts,ports:null}}
}
function digest(root){
 const hash=createHash('sha256')
 root.traverse(node=>{
   const g=node.geometry
   if(!g)return
   if(g.index)hash.update(g.index.array)
   for(const a of Object.values(g.attributes))hash.update(a.array)
   hash.update(JSON.stringify([g.drawRange,g.groups,node.visible]))
 })
 return hash.digest('hex')
}
function finish(it,inspect){
 let steps=0
 for(;;){
   const r=it.next()
   inspect?.()
   if(r.done)return {result:r.value,steps}
   steps++
 }
}

test('Cancel at a checkpoint or dispose a finished preview without changing or uploading either source',()=>{
 const {node,near,far,plan}=facade(),initial=digest(node)
 let added=0
 for(const p of [near,far])p.addEventListener('childadded',()=>added++)
 function intact(){
   assert.equal(added,0)
   assert.equal(near.geometry.index.version,0)
   assert.equal(far.geometry.attributes.position.version,0)
   assert.equal(digest(node),initial)
 }
 const done=finish(prepareCut28({node},plan),intact)
 assert(done.steps>10,'a single large wall must itself be interruptible')
 assert.equal(done.result.patches.length,2)
 let released=0
 for(const p of done.result.patches){
   assert.equal(p.child.parent,null)
   p.mask(true);p.lod();p.follow()
   assert(!p.child.visible)
   p.child.geometry.addEventListener('dispose',()=>released++)
 }
 done.result.lod();done.result.before();done.result.follow()
 done.result.dispose();done.result.dispose();done.result.activate()
 assert.equal(released,2)
 intact()
 const job=prepareCut28({node},plan)
 for(let i=0;i<Math.floor(done.steps*.7);i++)assert(!job.next().done)
 assert(job.return().done)
 intact()
})

test('Interleaved previews preserve source order, groups, attributes and exact restoration across LOD and damage',()=>{
 const {node,near,far,plan}=facade(),original=digest(node)
 const baseline=cutMesh27({node},plan),expected=digest(node)
 assert.notEqual(expected,original)
 baseline.dispose()
 assert.equal(digest(node),original)
 const a=prepareCut28({node:near},plan),b=prepareCut28({node:far},plan)
 let l,r
 do{
   if(!l?.done)l=a.next()
   if(!r?.done)r=b.next()
   assert.equal(digest(node),original)
 }while(!l.done||!r.done)
 const ma=l.value,mb=r.value
 ma.activate();mb.activate();ma.activate()
 assert.equal(digest(node),expected)
 const patch=ma.patches[0].child,geo=patch.geometry
 assert.equal(patch.material,near.material)
 assert.equal(geo.groups.length,2)
 assert(geo.attributes.paint.normalized&&geo.attributes.paint.array.every(v=>v===237))
 // The two original triangles straddle 96 distinct window openings.
 const cast=(x,y)=>new T.Raycaster(new T.Vector3(x,ground(0,0)+y,1),new T.Vector3(0,0,-1),0,2).intersectObject(node)
 for(const cut of plan.cuts)assert.equal(cast(cut.x,cut.y+ground(cut.x,0)-ground(0,0)).length,0)
 assert(cast(0,1).length>=2)
 near.geometry.setDrawRange(3,3);ma.lod()
 assert.deepEqual(geo.drawRange,{start:geo.groups[1].start,count:geo.groups[1].count})
 ma.before();mb.before()
 assert(near.geometry.index.array[0]!==near.geometry.index.array[1])
 ma.follow();mb.follow()
 assert.equal(near.geometry.index.array[0],near.geometry.index.array[1])
 ma.dispose();mb.dispose()
 near.geometry.setDrawRange(0,Infinity)
 assert.equal(digest(node),original)
 assert.equal(finish(prepareCut28({node},{cuts:[]})).result,null)
})

test('An angled skylight removes only the selected lot of a sorted batch and leaves the surrounding roof intact',()=>{
 const {panel28,panelCut28,roofWindows28}=pkg.exports
 const lot=town27().items.find(a=>roofWindows28(a).length)
 const p=panel28(roofWindows28(lot)[0],true)
 const base=ground(p.x,p.z),centre=new T.Vector3(p.x,p.y,p.z),n=new T.Vector3(p.nx,p.ny,p.nz)
 const corners=p.corners.map(v=>new T.Vector3(...v).sub(centre).multiplyScalar(1.6).add(centre))
 const g=new T.BufferGeometry()
 const points=[...corners.map(v=>v.clone().addScalar(5)),...corners]
 g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(v=>v.toArray()),3))
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);g.userData.panels27=true
 const node=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
 node.position.y=base
 const initial=digest(node),index=g.index.array.slice()
 const {plan}=facade()
 plan.cuts.push(panelCut28(p))
 const {result}=finish(prepareCut28({node,start:12,end:24},plan))
 assert.equal(digest(node),initial)
 function cast(position){
   const eye=position.clone().addScaledVector(n,1)
   eye.y+=base
   return new T.Raycaster(eye,n.clone().negate(),0,2).intersectObject(node)
 }
 assert(cast(centre).length)
 result.activate()
 assert.deepEqual(g.index.array.slice(0,6),index.slice(0,6))
 assert.equal(cast(centre).length,0)
 for(const v of corners)assert(cast(centre.clone().lerp(v,.81)).length)
 result.dispose()
 assert.equal(digest(node),initial)
})

test('Prestige produces the same facade in small steps and in the synchronous path',t=>{
 realtime=true
 try{
   const [x,z,w,d,a]=data.landmarks.prestige,node=createPrestige(w,d),town=town27()
   node.position.set(x,ground(x,z)+.005,z);node.rotation.y=a
   const plan=exterior28(layout28(town.items[town.lookup.get('prestige')]))
   const original=digest(node),sync=cutMesh27({node},plan),expected=digest(node)
   sync.dispose()
   assert.equal(digest(node),original)
   const job=prepareCut28({node},plan),times=[]
   let q
   do{
     const start=performance.now()
     q=job.next()
     times.push(performance.now()-start)
   }while(!q.done)
   assert(times.length>5)
   assert.equal(digest(node),original)
   const start=performance.now()
   q.value.activate()
   const activation=performance.now()-start
   assert.equal(digest(node),expected)
   q.value.dispose()
   assert.equal(digest(node),original)
   times.sort((a,b)=>a-b)
   const ms=p=>times[Math.floor((times.length-1)*p)].toFixed(2)
   t.diagnostic(times.length+' steps, median '+ms(.5)+' ms, p95 '+ms(.95)+' ms, max '+ms(1)+' ms, activation '+activation.toFixed(2)+' ms')
 }finally{realtime=false}
})
