'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const source=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {town27,inside27} from './src/cityIndex27.js'
   export {finish27} from './src/finish27.js'
   export {farRuins27} from './src/farRuins27.js'
 `},
 bundle:true,write:false,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary'}
}).outputFiles[0]
new Function('module','require','exports',source.text)(pkg,require,pkg.exports)
const {town27,inside27,finish27,farRuins27}=pkg.exports
const {items,lookup}=town27(),{sin,cos,hypot}=Math
function draw(a,limit,base=0){
 const parts=[]
 const count=farRuins27(a,base,(...args)=>parts.push(args),limit)
 assert.equal(count,parts.length)
 return parts
}

test('Each fallen parcel gets a grounded silhouette with the original finish and a bounded footprint',()=>{
 let total=0,courtyards=0
 const base=3.875
 for(const a of items){
   const pieces=draw(a,30,base),face=finish27(a)
   if(!inside27(a.f,a.x,a.z))courtyards++
   assert.equal(pieces.length,a.kind?12:10)
   if(face)assert.equal(pieces[0][6],face.color)
   for(const [i,p] of pieces.entries()){
     total++
     assert.equal(p.length,11)
     assert(p.every(Number.isFinite))
     const [x,y,z,w,h,d,hex,rx,ry,rz,grain]=p
     assert(w>0&&h>0&&d>0&&Number.isInteger(hex)&&hex>=0&&hex<=0xffffff)
     assert(a.kind===2?grain===0:grain>=1&&grain<2)
     assert(inside27(a.f,x,z))
     if(!i)assert(y>base&&y-h/2<=base&&y+h/2<base+2)
     // The renderer composes local roll, pitch and then world yaw (YXZ).
     for(const u of [-w/2,w/2])for(const v of [-d/2,d/2])for(const r of [-h/2,h/2]){
       const A=u*cos(rz)-r*sin(rz),B=u*sin(rz)+r*cos(rz)
       const Y=B*cos(rx)-v*sin(rx)+y,V=B*sin(rx)+v*cos(rx)
       const X=x+A*cos(ry)+V*sin(ry),Z=z-A*sin(ry)+V*cos(ry)
       if(Y<base-.75||Y>base+3.5||!inside27(a.f,X,Z))assert.fail(a.key+' piece '+i+' escaped its lot')
     }
   }
 }
 assert(courtyards>0)
 console.log({parcels:items.length,courtyards,parts:total,corners:8*total})
})

test('Changing the budget only adds detail and keeps original car, bus, tractor and plinth axes',()=>{
 const keys=['coach0','coach1','parked115','parked484','tractor','mary','stevan','kolo','memorial','bust','fountain','jet','prestige','town','dome','church','museum',397684392,397301809]
 for(const key of keys){
   const a=items[lookup.get(key)],full=draw(a,12)
   if(a.kind)assert.equal(full[0][8],a.a)
   if(a.kind===2)assert.equal(full[0][5],.93*hypot(a.f[4]-a.f[2],a.f[5]-a.f[3]))
   for(const n of [-1,0,.9,1,2,3,4,5,6,7,8,9,10,11.9,12])
     assert.deepEqual(draw(a,n),full.slice(0,Math.max(0,Math.floor(n))))
   assert.deepEqual(draw({...a},12),full)
 }
})

test('The dense 240 m sample retains all outer silhouettes after reserving 42 close plots',()=>{
 const distance=a=>hypot(a.x+487.40255441285416,a.z+337.559823961211)
 const group=items.filter(a=>distance(a)<240).sort((a,b)=>distance(a)-distance(b))
 let used=0
 for(const a of group.slice(42)){
   const budget=a.kind?5:3
   const pieces=draw(a,budget)
   assert.equal(pieces.length,budget)
   used+=pieces.length
 }
 assert(group.length>=460&&used<=1440)
 console.log({parcels:group.length,outer:group.length-42,used})
})
