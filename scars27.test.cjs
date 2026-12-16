'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {buildSync}=require('esbuild')
const src=path.join(__dirname,'src')
const contents=fs.readFileSync(path.join(src,'buildings.js'),'utf8')+[
 '\nexport {T,Batch,buildOne}',
 "export {scars27} from './scars27.js'",
 "export {scarLost27} from './impact26.js'",
 "export {createStructures} from './destruction26.js'",
 "export {opening27,void27} from './breach27.js'",
 "export {cutMesh27} from './cutMesh27.js'",
 "export {cityWear27} from './cityWear27.js'",
 "export {town27} from './cityIndex27.js'",
 "export {fitGround20} from './ground20.js'",
 "export {ground,nearest,outside,pairs,data} from './layout.js'"
].join('\n')
const {outputFiles}=buildSync({stdin:{resolveDir:src,contents},platform:'node',target:'node22',format:'cjs',
 bundle:true,write:false,loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {T,Batch,buildOne,scars27,cityWear27,town27,fitGround20,ground,nearest,outside,pairs,data,facadeEdges}=mod.exports
const {sin,cos,hypot,abs}=Math
const {opening27,void27,cutMesh27}=mod.exports

test('Surface marks disappear inside a doorway and on its rim, and survive on the intact return',()=>{
 const {createStructures,scarLost27}=mod.exports,city=createStructures()
 const a=city.items[city.lookup.get(397685200)],id=a.id
 const p={id,x:342.035,z:675.705,y:1.51,r:.14}
 const q={id,x:344.785,z:677.418,y:4.18,r:.14}
 const side={id,x:338.99,z:673.78,y:2.44,r:.14}
 assert(!scarLost27(city,p))
 city.damage({item:a,point:p},6)
 assert(scarLost27(city,p))
 assert(!scarLost27(city,q))
 const plan=city.holes.get(id)
 const rim={...p}
 for(let t=0;t<2.7;t+=.035){
   rim.x=p.x+t*.847;rim.z=p.z+t*.532
   if(!void27(plan,rim.x,rim.y,rim.z))break
 }
 assert(!void27(plan,rim.x,rim.y,rim.z)&&scarLost27(city,rim))
 city.damage({item:a,point:q},6)
 assert(scarLost27(city,p)&&scarLost27(city,q)&&!scarLost27(city,side))
 city.damage({item:a,point:side},6)
 assert(scarLost27(city,side))
 assert(!scarLost27(city,{...side,id:undefined}))
})

function room(items){
 const hp=new Uint8Array(items.length).fill(100)
 const changed=new Set(),points=new Map()
 const lookup=new Map(items.map(p=>[p.key,p.id]))
 let revision=0
 return {hp,items,lookup,point:a=>points.get(a),get revision(){return revision},
   set(a,h,p){points.set(a,p);hp[a.id]=h;changed.add(a.id);revision++},
   changesAfter(stamp,visit){if(revision!==stamp)changed.forEach(visit);return revision}}
}
const overlay=scene=>scene.children.find(o=>o.geometry?.attributes.scar)
function inspect(mesh,check){
 assert(mesh?.visible)
 const {position,scar}=mesh.geometry.attributes,n=mesh.geometry.drawRange.count
 assert(n>0&&n%3===0&&n<=128*3*12)
 assert(position.data===scar.data)
 for(let i=0;i<n;i++){
   const p=new T.Vector3().fromBufferAttribute(position,i)
   assert(Number.isFinite(p.x+p.y+p.z))
   assert(abs(scar.getX(i))<=1.00001&&abs(scar.getY(i))<=1.00001)
   if(check)check(p,scar.getZ(i))
 }
 return n
}
test('the clipped faces leave a real opening clear and stay on the correct lot',()=>{
 const scene=new T.Scene(),step=scars27(scene)
 const a={id:0,key:48,kind:0},city=room([a]),observer={x:0,z:8}
 const hit={x:-.47,y:1.65,z:0},p=[],idx=[]
 function quad(l,r,z){
   const i=p.length/3
   p.push(l,0,z,r,0,z,r,4,z,l,4,z)
   idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 quad(-1,1,.041)
 quad(-7,-.45,.025)
 quad(.45,7,.025)
 quad(-7,7,-.75)
 quad(-1,1,.015)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
 const node=new T.Mesh(g,new T.MeshBasicMaterial())
 const wear={bindings:new Map([[48,new Set([{node,start:12,end:48}])]])}
 scene.add(node)
 const original=g.attributes.position.array.slice(),material=node.material
 city.set(a,61,hit);step(city,wear,observer,.02)
 assert.equal(overlay(scene),undefined)
 city.set(a,60,hit);step(city,wear,observer,.02)
 const mark=overlay(scene)
 const n=inspect(mark,p=>{assert(abs(p.z-.025)<1e-6);assert(abs(p.x)>.44999)})
 const position=mark.geometry.attributes.position
 for(let i=0;i<n;i+=3){
   const x=[0,1,2].map(j=>position.getX(i+j))
   assert(x.every(t=>t<0)||x.every(t=>t>0))
 }
 assert.equal(node.material,material)
 assert.deepEqual(g.attributes.position.array,original)
 const version=position.data.version
 step(city,wear,observer,7)
 assert.equal(position.data.version,version)
 assert(mark.material.uniforms.seconds27.value>7)
 city.set(a,0,hit);step(city,wear,observer,.015)
 assert(!mark.visible)
 assert.equal(mark.geometry.drawRange.count,0)
})

test('a nested transformed wall follows visibility, changed draw range and a new stream',()=>{
 const scene=new T.Scene(),step=scars27(scene),parent=new T.Group(),root=new T.Group()
 const a={id:0,key:'hall',kind:0},city=room([a]),p={x:9,y:2,z:30}
 const node=new T.Mesh(new T.PlaneGeometry(7,5),new T.MeshBasicMaterial())
 root.add(node);parent.add(root);scene.add(parent)
 parent.position.set(p.x,ground(p.x,p.z)+p.y,p.z);parent.rotation.y=.68
 const set=new Set([{node:root}]),wear={bindings:new Map([[a.key,set]])}
 city.set(a,51,p);step(city,wear,p,.01)
 const mark=overlay(scene)
 inspect(mark,v=>assert(abs(parent.worldToLocal(v).z)<.00001))
 parent.visible=false;step(city,wear,p,.01)
 assert(!mark.visible)
 parent.visible=true;step(city,wear,p,.01)
 inspect(mark)
 node.geometry.setDrawRange(0,0);step(city,wear,p,.01)
 assert(!mark.visible)
 node.geometry.setDrawRange(0,6);step(city,wear,p,.01)
 inspect(mark)
 set.clear();step(city,wear,p,.01)
 assert(!mark.visible)
 root.position.z=.48;set.add({node:root});step(city,wear,p,8)
 inspect(mark,(v,t)=>{assert(abs(parent.worldToLocal(v).z-.48)<.00001);assert(t<.1)})
 step(null,wear,p,.015)
 assert(!mark.visible)
})

test('the nearest twelve sites share a fixed draw with one projection per update',()=>{
 const scene=new T.Scene(),step=scars27(scene),observer={x:0,z:3}
 const items=Array.from({length:25},(_,id)=>({id,kind:id===24?2:0,key:'lot'+id}))
 const city=room(items),bindings=new Map()
 for(const a of items){
   const node=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial())
   const x=a.kind?0:a.id*2,p={x,y:1.7,z:0}
   node.position.set(x,ground(x,0)+1.7,0)
   scene.add(node)
   bindings.set(a.key,new Set([{node}]))
   city.set(a,43,p)
 }
 for(let i=0;i<14;i++){
   step(city,{bindings},observer,.02)
   const mark=overlay(scene)
   assert.equal(mark.material.forceSinglePass,true)
   assert.equal(mark.material.depthWrite,false)
   const born=new Set()
   inspect(mark,(p,t)=>{born.add(t);assert(p.x<24)})
   assert.equal(born.size,1)
   const reach=[]
   inspect(mark,p=>reach.push(p.x))
   assert(Math.max(...reach)<2*Math.min(12,i+1))
   assert(Math.max(...reach)>2*Math.min(12,i+1)-1.35)
 }
 assert.equal(scene.children.length,items.length+1)
 const saved=overlay(scene).geometry.attributes.position.data
 assert(saved.array.byteLength<=132000)
 step(city,{bindings},{x:248,z:0},.1)
 assert(!overlay(scene).visible)
 step(city,{bindings},observer,7)
 inspect(overlay(scene),(p,t)=>assert(t<.1))
 assert.equal(overlay(scene).geometry.attributes.position.data,saved)
})

test('a real residential wall is projected at all three levels without stale marks',()=>{
 const {items,lookup}=town27(),a=items[lookup.get(397685200)]
 const city=room(items),scene=new T.Scene(),step=scars27(scene)
 const wear=cityWear27(scene),observer={x:355.63,z:656.084}
 const [id,x,z,poly,kind,floors,front,name]=data.buildings.find(v=>v[0]===a.key)
 const b={id,x,z,kind,poly:pairs(poly),floors,front,name},edge=facadeEdges(b)[2]
 const hit={x:(edge.a[0]+edge.b[0])/2,z:(edge.a[1]+edge.b[1])/2,y:1.65}
 const sim={disaster:{structures:city},p:observer}
 const atlas={rects:new Proxy({},{get:()=>[0,0,1,1]}),signName:()=>'sign0'}
 const lot={nearest,outside}
 wear.update(sim,.02)
 city.set(a,42,hit)
 for(const lod of [0,1,2]){
   const streams=Array.from({length:[1,3,4][lod]},()=>new Batch(new T.MeshBasicMaterial()))
   const [wall,tile=wall,panes=wall,trim=wall]=streams
   buildOne({atlas,lod,wall,tile,panes,trim,lot,setback:new WeakMap()},b)
   const root=new T.Group()
   for(const s of streams){
     s.ranges27.push(id,s.p.length)
     s.finish(root,lod)
   }
   for(const _ of fitGround20(root)){}
   scene.add(root);root.traverse(wear.track)
   wear.update(sim,.02);step(city,wear,observer,.02)
   let centre=Infinity
   inspect(overlay(scene),v=>{
     centre=Math.min(centre,hypot(v.x-hit.x,v.z-hit.z,v.y-ground(hit.x,hit.z)-hit.y))
     assert(hypot(v.x-hit.x,v.z-hit.z)<3.1)
   })
   assert(centre<2.5)
   root.traverse(wear.detach);scene.remove(root)
   step(city,wear,observer,.02)
   assert(!overlay(scene).visible)
   for(const m of root.children)m.geometry.dispose()
   for(const s of streams)s.m.dispose()
 }
})

test('only visible opaque material groups receive a mark and floors stay clear',()=>{
 const scene=new T.Scene(),step=scars27(scene),observer={x:0,z:3}
 const a={id:0,key:27,kind:0},city=room([a])
 const g=new T.PlaneGeometry(4,4).toNonIndexed()
 g.clearGroups();g.addGroup(0,3,0);g.addGroup(3,3,1)
 const left=new T.MeshBasicMaterial(),right=new T.MeshBasicMaterial({alphaTest:.4})
 const node=new T.Mesh(g,[left,right])
 node.position.set(0,ground(0,0)+1.75,0)
 const parent=new T.Group()
 const floor=new T.Mesh(new T.PlaneGeometry(7,7),new T.MeshBasicMaterial())
 floor.rotation.x=-Math.PI*.5
 floor.position.y=ground(0,0)+1.6
 parent.add(node,floor);scene.add(parent)
 const wear={bindings:new Map([[27,new Set([{node:parent}])]])}
 city.set(a,48,{x:0,y:1.75,z:0});step(city,wear,observer,.02)
 const mesh=overlay(scene),half=inspect(mesh,p=>{
   assert(abs(p.z)<.00001)
   assert(p.x-p.y+node.position.y<.00001)
 })
 left.visible=false;step(city,wear,observer,.02)
 assert(!mesh.visible)
 right.alphaTest=0;step(city,wear,observer,.02)
 inspect(mesh,p=>{
   assert(abs(p.z)<.00001)
   assert(p.x-p.y+node.position.y>-.00001)
 })
 left.visible=true;step(city,wear,observer,.02)
 assert(inspect(mesh)>half)
 g.setDrawRange(0,3);step(city,wear,observer,.02)
 assert.equal(inspect(mesh),half)
 left.colorWrite=false;step(city,wear,observer,.02)
 assert(!mesh.visible)
})

test('breach masks follow all twelve steps across levels and the ages survive resorting',()=>{
 const a={id:0,key:'retained',kind:0,h:8,bottom:0,f:[-7,-4,7,-4,7,0,-7,0]}
 const scene=new T.Scene(),step=scars27(scene),city=room([a]),observer={x:-5,z:5}
 const wall=new T.Mesh(new T.PlaneGeometry(14,8,12,7),new T.MeshBasicMaterial())
 wall.position.y=ground(0,0)+4
 const pane=new T.Mesh(new T.PlaneGeometry(14,8),new T.MeshBasicMaterial())
 pane.geometry.setAttribute('interior',new T.Uint8BufferAttribute([1,1,1,1],1))
 pane.position.z=.105
 const back=new T.Mesh(new T.PlaneGeometry(14,8),new T.MeshBasicMaterial())
 back.position.z=-.94
 wall.add(pane,back)
 const root=new T.Group()
 // The hotel has more than the 28k projection budget in its original
 // wall mesh alone. Unrelated earlier triangles must not starve its cut.
 const wing=new T.Mesh(new T.PlaneGeometry(14,8,190,80),wall.material)
 wing.position.x=22
 root.add(wing,wall)
 scene.add(root)
 const part={node:root},wear={bindings:new Map([[a.key,new Set([part])]])}
 const low={x:-1.9,y:1.51,z:0},high={x:1.7,y:4.26,z:0}
 function change(p,previous){
   part.cut?.dispose()
   const plan=opening27(a,p,previous)
   city.holes=new Map([[a.id,plan]])
   city.set(a,previous?28:64,p)
   part.cut=cutMesh27(part,plan)
   for(let i=0;i<2;i++)step(city,wear,observer,.01)
   return plan
 }
 function review(plan){
   const mark=overlay(scene),{position,scar}=mark.geometry.attributes
   const {info27,edges27}=mark.material.uniforms
   const info=info27.value,edges=edges27.value,slots=new Map()
   const n=inspect(mark,p=>assert(p.z>-.0001&&p.z<.106,'rear wall'))
   assert(n>128*3,'unused triangle slots should be available to the nearest cut')
   assert(position.data.array.byteLength<=132000)
   let panes=0
   for(let j=0;j<n;j+=3){
     const code=scar.getW(j),slot=Math.floor(code)
     for(const v of [1,2])assert.equal(scar.getW(j+v),code)
     if(code!==slot)panes++
     const mid=new T.Vector3()
     for(let k=j;k<j+3;k++)mid.add(new T.Vector3().fromBufferAttribute(position,k))
     mid.divideScalar(3)
     const owner=plan.cuts.find(c=>abs(c.x+scar.getX(j)*info[4*slot]-position.getX(j))<.001)
     assert(owner)
     const y=position.getY(j)-ground(owner.x,owner.z)-owner.y
     assert(abs(y-scar.getY(j)*info[4*slot])<.001)
     // The post-cut triangle, including the glass stream, must belong
     // to a retained surface, independent of which mark is nearer.
     for(const c of plan.cuts)
       assert(!void27({cuts:[c]},mid.x,mid.y-ground(c.x,c.z),mid.z))
     slots.set(slot,{owner,born:scar.getZ(j)})
   }
   assert(panes>0&&panes<n/3)
   assert.equal(slots.size,plan.cuts.length)
   for(const [slot,{owner:c,born}] of slots){
     assert(abs(born-(c===plan.cuts[0] ? .01 : 3.03))<.001)
     const [radius,base,height]=info.subarray(slot*4,slot*4+3)
     assert(radius>c.w+1.5)
     assert(abs(base+c.y-c.low)<.0001)
     assert(abs(height*12+c.low-c.high)<.0001)
     for(let i=0;i<12;i++){
       const y=c.y+base+(i+.5)*height
       const l=c.x+edges[24*slot+i*2],r=c.x+edges[24*slot+i*2+1]
       const inside=x=>void27({cuts:[c]},x,y,0)
       assert(!inside(l-.002)&&inside(l+.002)&&inside(r-.002)&&!inside(r+.002))
     }
   }
   return slots.get(0).owner
 }
 const first=change(low)
 assert.equal(review(first),first.cuts[0])
 step(city,wear,observer,3)
 const two=change(high,low)
 assert.equal(review(two),two.cuts[0])
 observer.x=5;step(city,wear,observer,.01)
 assert.equal(review(two),two.cuts[1])
 part.cut.dispose()
 city.holes.clear();city.set(a,0,high);step(city,wear,observer,.01)
 assert(!overlay(scene).visible)
})

test('busy street • dense cuts share the original vertex budget and all twelve profile slots',()=>{
 const scene=new T.Scene(),step=scars27(scene),observer={x:0,z:4},bindings=new Map()
 const items=Array.from({length:13},(_,id)=>{
   const x=(id-6)*8
   return {id,x,kind:0,key:id,h:6,bottom:0,f:[x-4,-4,x+4,-4,x+4,0,x-4,0]}
 })
 const city=room(items)
 city.holes=new Map()
 for(const a of items){
   const p={x:a.x,z:0,y:1.5}
   const plan=opening27(a,p),node=new T.Mesh(new T.PlaneGeometry(8,6,20,16),new T.MeshBasicMaterial())
   node.position.set(a.x,ground(a.x,0)+3,0)
   scene.add(node)
   const part={node}
   part.cut=cutMesh27(part,plan)
   city.holes.set(a.id,plan)
   city.set(a,64,p)
   bindings.set(a.key,new Set([part]))
 }
 for(let i=0;i<12;i++)step(city,{bindings},observer,.01)
 const mark=overlay(scene),{scar}=mark.geometry.attributes
 const count=inspect(mark),counts=Array(12).fill(0)
 assert.equal(count,128*3*12)
 for(let i=0;i<count;i++)counts[scar.getW(i)]++
 assert(counts.every(n=>n===128*3))
 const version=scar.data.version
 for(let i=0;i<40;i++)step(city,{bindings},observer,.01)
 assert.equal(scar.data.version,version)
 observer.x=-42
 step(city,{bindings},observer,.01)
 assert(inspect(mark)<=128*3*12)
 assert.equal(mark.geometry.attributes.scar.data,scar.data)
})
