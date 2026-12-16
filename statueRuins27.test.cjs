'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {abs,sin,cos,hypot}=Math
const source=[
 "export {statueRuins27} from './src/statueRuins27.js'",
 "export {town27} from './src/cityIndex27.js'",
 "export {ground} from './src/layout.js'",
 "export {rise} from './src/promenade.js'"
]
const {outputFiles}=buildSync({stdin:{contents:source.join('\n'),resolveDir:__dirname},
  platform:'node',target:'node22',format:'cjs',bundle:true,write:false,
  loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {statueRuins27,town27,ground,rise}=mod.exports
const {items,lookup}=town27()
const floor=(x,z)=>ground(x,z)+rise(x,z)+.066
// Local bounds include the rear Topoljar wall and the stone tablets and
// chain at Mara. They stop short of the park benches and nearby lamps.
const sizes={mary:[3.6,1.95,0x434747],stevan:[2.5,1.55,0x302f2d],
  kolo:[2.55,1.5,0xf9f9f7],memorial:[6.92,1.8,0xf5f2ed],bust:[1.49,.8,0xe0dfd8]}
function fragments(a,h,f=floor){
 const batch=[]
 assert.equal(statueRuins27(a,(...p)=>batch.push(p),f,h),true)
 return batch
}
for(const [key,[radius,high,finish]] of Object.entries(sizes))test(key+' uses fixed batches with settled, distinct fragments',()=>{
 const a=items[lookup.get(key)]
 const initial=fragments(a)
 assert.deepEqual(fragments(a),initial)
 assert.ok(initial.length>=22&&initial.length<=92,key+' '+initial.length)
 assert.ok(initial.some(p=>p[6]===finish))
 for(let i=0;i<12;i++){
   const hit={x:a.x+cos(i),z:a.z+sin(i),y:(i+1)*a.h/12}
   const parts=fragments(a,hit)
   assert.equal(parts.length,initial.length)
   assert.deepEqual(fragments(a,hit),parts)
   assert.notDeepEqual(initial,parts)
   const higher=fragments(a,hit,(x,z)=>floor(x,z)+12+x*.015-z*.03)
   let touching=0
   for(const [n,p] of parts.entries()){
     assert.equal(p.length,10)
     assert.ok(p.every(Number.isFinite))
     const [x,y,z,w,h,d,color,pitch,,roll]=p
     assert.ok(w>0&&h>0&&d>0)
     assert.ok(Number.isInteger(color)&&color>=0&&color<=0xffffff)
     assert.ok(hypot(x-a.x,z-a.z)<radius,key+' radius '+hypot(x-a.x,z-a.z))
     const lift=y-floor(x,z)
     const support=.5*(abs(cos(pitch))*(abs(sin(roll))*w+abs(cos(roll))*h)+abs(sin(pitch))*d)
     assert.ok(lift>.86*support&&lift+support<high,key+' height '+(lift+support))
     if(lift<=support+.015)touching++
     assert.ok(abs(higher[n][1]-y-12-x*.015+z*.03)<1e-8,key+' floating')
   }
   assert.ok(touching>=8,key+' floor contacts '+touching)
 }
})
test('fountains, parked objects and buildings stay with their own renderer',()=>{
 const unexpected=()=>assert.fail('unhandled parcel must emit nothing')
 for(const key of ['fountain','jet','prestige','coach0'])
   assert.equal(statueRuins27(items[lookup.get(key)],unexpected,unexpected),false)
 assert.equal(statueRuins27({key:'mary',kind:0},unexpected,unexpected),false)
})
