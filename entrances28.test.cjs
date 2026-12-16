'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {data,ground,outside} from './src/layout.js'
  export {town27,inside27} from './src/cityIndex27.js'
  export {profile27} from './src/floorPlan27.js'
  export {sides27} from './src/breach27.js'
  export {entrance28,entrances28} from './src/entrances28.js'
  export {layout28} from './src/interior28.js'
  export {cutMesh27} from './src/cutMesh27.js'
  export {reveal28} from './src/reveal28.js'
  export {exterior28} from './src/walkDisplay28.js'
  export {glassView28} from './src/glassView28.js'
  export {panes28,windows28} from './src/glazing28.js'
  export {createRail} from './src/landmarks.js'
  export {createSchools13} from './src/schools13.js'
  export * as T from 'three'
  export {blocks} from './src/collision.js'
  export {initPhysics,Game} from './src/simulation.js'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {town27,inside27,profile27,sides27,entrance28,entrances28,blocks,initPhysics,Game,data,outside,ground}=pkg.exports
const {min,max,hypot,abs,atan2,floor}=Math
const {items,lookup}=town27(),get=key=>items[lookup.get(key)]
const position=(d,t,s=0)=>({x:d.x+d.nx*t+d.u*s,z:d.z+d.nz*t+d.v*s})

const all=process.env.ALL_ROOMS28==='1'
const records='data/entrances28.bin'
const pairs=new Set([-6652,-6777,397315568,-3557])

test('Doors land on the surveyed ground-floor edge with a clear approach from both sides',t=>{
 const [west,north,east,south]=data.bounds
 let count=0,total=0,maxRise=0
 for(const a of items){
   const enabled=!a.kind&&!profile27(a).prefab&&!profile27(a).open
   const doors=entrances28(a)
   assert.equal(doors.length,enabled?(pairs.has(a.key)?2:1):0,'count '+a.key)
   assert.equal(entrance28(a),doors[0]||null)
   for(const volume of a.annexes||[])assert.equal(entrance28(volume),null)
   for(const floor of a.layers||[])assert.equal(entrance28(floor),null)
   if(!enabled)continue
   count++
   const edges=sides27(a)
   for(const d of doors){
     total++
     assert(edges.some(e=>e.x===d.edge.x&&e.z===d.edge.z&&e.u===d.u&&e.v===d.v))
     assert(d.width>=1.06&&d.width<=1.44)
     assert(Math.min(d.t,d.edge.len-d.t)>=d.width/2+.204)
     assert(abs(hypot(d.u,d.v)-1)<1e-8&&abs(d.nx*d.u+d.nz*d.v)<1e-8)
     assert(abs(d.x-d.edge.x-d.t*d.u)<1e-8&&abs(d.z-d.edge.z-d.t*d.v)<1e-8)
     assert(d.x>west+1.46&&d.x<east-1.46&&d.z>north+1.46&&d.z<south-1.46,'bounds '+a.key)
     const q=position(d,1),p=position(d,-1)
     assert(outside(q.x,q.z)&&!inside27(a.f,q.x,q.z)&&inside27(a.f,p.x,p.z),'axis '+a.key)
     maxRise=max(maxRise,abs(ground(q.x,q.z)-ground(a.x,a.z)-.105))
   }
 }
 assert.equal(count,9218)
 assert.equal(total,9222)
 assert(maxRise<.60)
 assert(fs.statSync(records).size<37000)
 t.diagnostic(count+' buildings, '+total+' walk-in doors, '+maxRise.toFixed(3)+' m peak difference at 1 m')
})

test('Vračarska 14 opens towards the street and the two detached wings have independent entrances',()=>{
 const main=entrance28(get(397685200))
 assert(hypot(main.x-347.885,main.z-666.455)<.001&&main.nx>.5&&main.nz<-.8)
 for(const key of [-6652,-6777]){
   const a=get(key),f=a.f
   const part=key===-6652?f.slice(4,14):[...f.slice(20),f[0],f[1]]
   entrances28(a).forEach((d,i)=>{
     const p=position(d,-1)
     assert.equal(inside27(part,p.x,p.z),!!i)
   })
 }
})

test('The station, museum and Prestige open on the authored door bays clear of columns and planters',()=>{
 for(const [key,x,z] of [[397304220,-414.783,119.720],['museum',-338.693,342.005],['prestige',7.184,-21.136]]){
   const d=entrance28(get(key))
   assert(hypot(d.x-x,d.z-z)<.002,'bay '+key)
   const a=get(key)
   for(const b of a.annexes||[])if(b.bottom<1.9)for(let i=0;i<=30;i++){
     const q=position(d,i*.1)
     assert(!inside27(b.f,q.x,q.z,.42),'column '+key)
   }
 }
})

test('Only the 17 hand-modelled interiors lose old plinths, with reversible mesh edits',()=>{
 const {T,layout28,cutMesh27,reveal28}=pkg.exports
 const special=new Set([397369133,397317276,'museum','prestige','dome','church',397304220,
   -10634,397316542,397298367,684416619,1387813188,-4425,-4796,397659707,1387813937,'pump4'])
 const material=new T.MeshBasicMaterial()
 for(const a of items){
   if(!special.has(a.key)){
     const untouched=[]
     reveal28({item:a},untouched)
     assert.equal(untouched.length,0)
     continue
   }
   const cuts=[],plan=layout28(a),door=entrance28(a)
   reveal28(plan,cuts)
   const vertices=[],original=[]
   function plate(d,h){
     for(const [t,s] of [[d-.1,-.11],[d+.1,-.11],[d,.11]]){
       const {x,z}=position(door,t,s)
       vertices.push(x,ground(a.x,a.z)+h,z)
       original.push(original.length)
     }
   }
   plate(-.93,.47)
   plate(1.1,.47)
   plate(-.93,plan.profile.height+.15)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setIndex(original.slice())
   const node=new T.Mesh(geo,material)
   const mask=cutMesh27({node},{cuts})
   assert(mask,'missing trim '+a.key)
   assert.deepEqual([...geo.index.array],[0,0,0,...original.slice(3)],'outside or roof '+a.key)
   mask.dispose()
   assert.deepEqual([...geo.index.array],original,'restore '+a.key)
   assert.equal(node.children.length,0)
   geo.dispose()
   special.delete(a.key)
 }
 material.dispose()
 assert.equal(special.size,0)
})

test('Rail and school visits replace the original glass once, preserve adjacent walls and clear the threshold and old plinth',t=>{
 const {T,layout28,exterior28,cutMesh27,glassView28,createRail,createSchools13,panes28,windows28}=pkg.exports
 const rail=createRail(),school=createSchools13().children[0]
 rail.position.set(-400,ground(-400,645)+.005,645)
 rail.rotation.y=2.377
 for(const [key,node] of [[397369133,rail],[397317276,school]]){
   const a=get(key),plan=layout28(a),d=plan.doors28[0],original=[]
   node.updateMatrixWorld(true)
   node.traverse(o=>{
     if(!o.isMesh)return
     const g=o.geometry
     original.push([g,g.index.array.slice(),g.attributes.position.array.slice()])
   })
   const cast=(p,v,len)=>new T.Raycaster(p,v,0,len).intersectObject(node)
   const corner=()=>cast(rail.localToWorld(new T.Vector3(2.987,1.42,-3.969)),new T.Vector3(0,-1,0),1.3)
   if(node===rail)assert(corner().length,'original hall plinth at the stair return')
   const frame=node===rail?rail:new T.Object3D()
   if(node===school){frame.position.set(a.x,ground(a.x,a.z),a.z);frame.rotation.y=-.736}
   frame.updateMatrixWorld(true)
   function ray(x,y,z,s,t,far){
     const p=frame.localToWorld(new T.Vector3(x,y,z))
     const dir=new T.Vector3(s,0,t).transformDirection(frame.matrixWorld)
     return new T.Raycaster(p,dir,0,far)
   }
   // Start in front of a real source pane. The approach must stay clear
   // through the old facade, with only the live sheet at the new rebate.
   const glassMaterial=node.children.find(m=>m.name.endsWith(node===rail?'/ glass':'· stakla'))?.material
   const probe=node===rail?ray(26,2.15,9,0,-1,2.68):ray(-47,5.08,-8,1,0,5.13)
   const oldDepth=node===rail?2.521:4.931,newDepth=node===rail?2.356:5.048
   assert(probe.intersectObject(node).some(h=>h.object.material===glassMaterial&&abs(h.distance-oldDepth)<.025))
   const front=exterior28(plan),mask=cutMesh27({node},front)
   assert(mask)
   const glass=glassView28(new T.Scene())
   glass.step({p:a},.016,false,front,new Map())
   assert.equal(probe.intersectObject(node).length,0,'stale wall or glass at '+key)
   const sheets=probe.intersectObject(glass.mesh)
   assert.equal(sheets.length,1,'one new pane at '+key)
   assert(abs(sheets[0].distance-newDepth)<.025,'window depth '+key)
   // Check the first visible surface from both sides, including the upper
   // station arches that share the lower wing's horizontal bounds.
   const panes=panes28(a),frames=windows28(a)
   let checked=0
   for(const p of panes){
     if(!all&&node===school&&p.slot%19)continue
     const frame=frames[p.frame],height=ground(frame.x,frame.z)+(p.low+p.high)*.5
     for(const side of [-1,1]){
       const n=new T.Vector3(p.nx*side,0,p.nz*side)
       const start=new T.Vector3(p.x,height,p.z).addScaledVector(n,.495)
       const sight=new T.Raycaster(start,n.negate(),0,.55)
       const hit=sight.intersectObject(glass.mesh)[0]
       const label=[key,p.slot,side].join('/')
       assert(hit,'missing pane '+label)
       sight.far=hit.distance
       assert.equal(sight.intersectObject(node).length,0,'obstructed pane '+label)
       checked++
     }
   }
   assert(checked>40)
   t.diagnostic(key+' open sight lines to replacement glass '+checked)
   for(const h of [.22,1.64,plan.doorTop-.15]){
     const p=new T.Vector3(d.x+d.nx,ground(d.x,d.z)+h,d.z+d.nz)
     assert.equal(cast(p,new T.Vector3(-d.nx,0,-d.nz),2).length,0,'door '+key)
   }
   // Check the masonry immediately beside the new pane as well as both
   // ends of the low wings and the exposed classroom returns.
   function skin(x,y,z,s,t,minDepth,maxDepth){
     const r=ray(x,y,z,s,t,maxDepth)
     assert(r.intersectObject(node).some(h=>h.distance>=minDepth&&h.object.material!==glassMaterial),
       'missing wall at '+[key,x,y,z])
     assert.equal(r.intersectObject(glass.mesh).length,0,'glass over wall at '+[key,x,y,z])
   }
   if(node===rail){
     assert.equal(corner().length,0,'old plinth in the stair sight line')
     skin(27.5,2.15,9,0,-1,2.33,2.39)
     skin(27.5,2.4,-7,0,1,2.89,2.99)
     skin(-31,2.3,3,1,0,3.69,3.79)
     skin(40,2.15,1,-1,0,1.97,2.07)
   }else{
     skin(-47,5.08,-6.5,1,0,5.19,5.24)
     skin(-18,5.08,12,1,0,5.46,5.6)
     skin(33,8.96,-3,0,1,3.30,3.42)
   }
   glass.dispose()
   mask.dispose()
   for(const [g,index,pos] of original){
     assert.deepEqual(g.index.array,index)
     assert.deepEqual(g.attributes.position.array,pos)
   }
   node.traverse(o=>assert(!o.userData.cut27))
 }
})

function stand(g,d){
 const q=position(d,1.16)
 assert(g.visit({eye:[q.x,q.z,d.x,d.z,1.53]}))
 assert(hypot(q.x-g.p.x,q.z-g.p.z)<.001)
}
function go(g,point,touch){
 const p=g.p
 for(let i=0;i<1000;i++){
   const dx=point.x-p.x,dz=point.z-p.z,d=hypot(dx,dz)
   if(d<.017)return
   const heading=atan2(-dx,-dz)
   p.angle=heading
   const t=min(1/30,d/3.85)
   g.walk(t,touch?{walk21:{heading,strength:.83}}:{KeyW:true})
   g.world.step()
 }
 throw Error('Blocked on '+[point.x,point.z]+' at '+[p.x,p.z,g.walk28.inside?.id])
}
test('Walk through the two courtyard buildings, enter the shed and return by touch',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{})
 g.reset('walk')
 try{
   for(const [key,shed] of [[397315568,398043440],[-3557,-3840]]){
     const a=get(key),b=get(shed)
     const [entry,back]=entrances28(a),front=entrance28(b)
     const route=[
        position(entry,1.16),position(entry,-1),
        ...(key===397315568?[{x:8.3322,z:58.3113}]:[]),
        position(back,-1),position(back,1),
        ...(key===-3557?[{x:-433.33074,z:-414.08797}]:[]),
        position(front,1),position(front,-1)
     ]
     stand(g,entry)
     for(const q of route)go(g,q,false)
     assert.equal(g.walk28.inside?.id,b.id)
     for(const q of route.reverse())go(g,q,true)
     assert.equal(g.walk28.inside,null)
   }
 }finally{g.world.free()}
})

test('On foot, walk a metre inside each entrance and return to the street',async t=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{})
 const sample=[-10712,-2991,397685200,-2984,-6258,397317276,397308359,397369133,397312906,
   'museum','prestige',397304220,
   398473928,-4425,'church','town','dome','kiosk','pump4',...pairs].map(get)
 const stream=(all?items.filter(a=>!a.kind):sample)
   .sort((a,b)=>floor(a.x/128)-floor(b.x/128)||floor(a.z/128)-floor(b.z/128))
 const forward={KeyW:true},back={KeyS:true}
 let count=0
 g.reset('walk')
 try{
   for(const a of stream)for(const d of entrances28(a)){
     stand(g,d)
     const gap=()=>(g.p.x-d.x)*d.nx+(g.p.z-d.z)*d.nz
     for(let i=0;i<90&&gap()>-1;i++)g.walk(1/30,forward)
     assert(gap()<=-1&&g.walk28.inside?.id===a.id,'in '+a.key)
     for(let i=0;i<90&&gap()<1.05;i++)g.walk(1/30,back)
     assert(gap()>=1.05&&!g.walk28.inside,'out '+a.key)
     count++
   }
   assert.equal(count,all?9222:sample.length+pairs.size)
   t.diagnostic(count+' actual street, room and street transitions')
 }finally{g.world.free()}
})

// Optional, because rebuilding the offline road search adds a few seconds.
if(all)test('The offline approach and courtyard search reproduces the shipped door table',()=>{
 const {make}=require('./makeEntrances28.cjs')
 assert(fs.readFileSync(records).equals(make()),'rebuild data/entrances28.bin and then run makeStairs28.cjs')
})
