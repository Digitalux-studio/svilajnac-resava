'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const {buildSync}=require('esbuild')
const {outputFiles}=buildSync({stdin:{resolveDir:__dirname,contents:[
 "export {heaps27} from './src/masonry27.js'",
 "export {heapCache27} from './src/heapCache27.js'",
 "export {town27} from './src/cityIndex27.js'",
 "export {ground} from './src/layout.js'",
 "export {rise} from './src/promenade.js'",
 "export {Group,BufferAttribute} from 'three'"
].join('\n')},platform:'node',target:'node22',format:'cjs',
 bundle:true,write:false,loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {town27,heaps27,heapCache27,Group,BufferAttribute,ground,rise}=mod.exports
const {items}=town27()
const distance=a=>(a.x+561.74)**2+(a.z+356.64)**2
const close=items.slice().sort((a,b)=>distance(a)-distance(b)||a.id-b.id)
function list(items){
 return items.map((a,i)=>[a,i<7?0:i<16?1:2,-100])
}
function fixture(){
 let calls=0
 const batch=heaps27(new Group(),null,(x,z)=>{calls++;return ground(x,z)+rise(x,z)+.066})
 const geo=batch.mesh.geometry,attrs=Object.values(geo.attributes)
 function render(rows){
   calls=0
   batch.begin(rows.filter(([a])=>!a.kind).length)
   for(const r of rows)batch.add(...r)
   batch.end()
   const n=geo.drawRange.count,h=crypto.createHash('sha256')
   assert(n<=28080)
   assert.equal(batch.mesh.visible,n>0)
   for(const attr of attrs){
     assert.equal(attr.count,28080)
     h.update(Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.itemSize*n*4))
   }
   return {calls,n,hash:h.digest('hex')}
 }
 return {render,attrs,uploaded:()=>attrs.forEach(a=>a.clearUpdateRanges())}
}
test('Vojvode Mišića matches the original heap, including colours and the full fall clock',()=>{
 const f=fixture()
 // Captured from the uncached generator, in attribute creation order.
 for(const [n,expected] of [[10,'3c6e6f716c5d4e78612cdd231a28d1f3669552a485e0eee442b15fc8157aa1d8'],
   [42,'6ca505818d04fa1095217281c40702bc374bbdf4df979b040718f0fd2454e53b']]){
   const rows=list(close.slice(0,n)),first=f.render(rows)
   assert.equal(first.hash,expected)
   assert(first.calls>0)
   f.uploaded()
   const version=f.attrs.map(a=>a.version)
   assert.deepEqual(f.render(rows),{...first,calls:0})
   assert.deepEqual(f.attrs.map(a=>a.version),version)
   assert(f.attrs.every(a=>a.updateRanges.length===0))
   assert.equal(f.render([]).n,0)
   assert.deepEqual(f.render(rows),{...first,calls:0})
 }
})
test('tier switches, gravel quotas, skipped vehicles and changed times exactly match fresh builds',()=>{
 const cached=fixture(),buildings=close.filter(a=>a.kind===0)
 const steps=[10,14,16,17,27,34,42,38,17,16,11,22]
 for(const [i,n] of steps.entries()){
   const offset=i%7
   const rows=list([...buildings.slice(offset,n),...buildings.slice(0,offset)])
   rows[0][2]=.016+i*.247
   rows.splice(3,0,[close.find(a=>a.kind===2),0,2])
   if(i%2)rows.at(-1)[1]=2
   const reference=fixture().render(rows),actual=cached.render(rows)
   assert.equal(actual.n,reference.n)
   assert.equal(actual.hash,reference.hash)
   for(const attr of cached.attrs)assert(attr.updateRanges.length<=1)
 }
})
test('a single activation only dirties its own geometry and pending writes accumulate safely',()=>{
 const f=fixture(),buildings=close.filter(a=>!a.kind),rows=list(buildings.slice(0,15))
 const first=f.render(rows)
 f.uploaded()
 rows[10][2]=.85
 const second=f.render(rows)
 assert.notEqual(second.hash,first.hash)
 assert.equal(second.n,first.n)
 assert(second.calls>0&&second.calls<first.calls*.25)
 for(const attr of f.attrs){
   assert.equal(attr.updateRanges.length,1)
   const {start,count}=attr.updateRanges[0]
   assert(start>0&&count>0&&start+count<second.n*attr.itemSize)
 }
 const old=f.attrs[0].updateRanges[0]
 rows[8][2]=1.02
 const third=f.render(rows)
 assert.equal(third.hash,fixture().render(rows).hash)
 const now=f.attrs[0].updateRanges[0]
 assert(now.start<old.start&&now.start+now.count>=old.start+old.count)
})
test('retained heap data never exceeds two extra vertex buffers and recent entries survive eviction',()=>{
 const limit=72,attrs=[3,3,3,2].map(n=>new BufferAttribute(new Float32Array(limit*n),n))
 const cache=heapCache27(limit,attrs),item={}
 for(let i=0;i<40;i++){
   cache.begin()
   cache.remember(i,item,-100,0,limit)
   cache.end()
   assert.equal(cache.retained,Math.min(2,i+1)*limit)
   if(i>1)assert.equal(cache.get(i-2,item,-100),null)
 }
 assert(cache.get(38,item,-100))
 cache.begin()
 cache.remember(40,item,-100,0,limit)
 cache.end()
 assert.equal(cache.get(39,item,-100),null)
 assert(cache.get(38,item,-100))
 assert.equal(cache.get(38,item,1),null)
 assert.equal(cache.get(38,{},-100),null)
})
