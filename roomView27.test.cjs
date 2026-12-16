'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const src=path.join(__dirname,'src'),pkg={exports:{}}
const contents=fs.readFileSync(path.join(src,'buildings.js'),'utf8')+`
export {T,makeAtlas,materials,Batch,label,buildOne}
export {opening27} from './breach27.js'
export {cutMesh27} from './cutMesh27.js'
export {data,ground,pairs,nearest,outside} from './layout.js'
export {byBuilding} from './retail.js'`
const bundle=require('esbuild').buildSync({stdin:{contents,resolveDir:src},bundle:true,platform:'node',
  target:'node20',format:'cjs',write:false,loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
// Exercise real coordinates, batches, material plugins and cut surfaces.
// Pixel comparisons use the separate WebGL render, not this canvas stub.
function canvas(){
 const c={},pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({canvas:c,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
   measureText:s=>({width:s.length*4})},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
 c.getContext=()=>ctx
 return c
}
new Function('module','require','document','Path2D',bundle.outputFiles[0].text)(pkg,require,{createElement:canvas},class {})
const {T,makeAtlas,materials,Batch,label,opening27,cutMesh27,ground}=pkg.exports
T.TextureLoader.prototype.load=(_,ready)=>{const t=new T.Texture();ready(t);return t}
const atlas=makeAtlas(),m=materials(atlas),high=m.high[2],mid=m.middle[2]
const point=(x,y,z)=>[x,y,z]
const shader=material=>{
 const base=T.ShaderLib[material.isMeshStandardMaterial?'standard':'lambert']
 const s={vertexShader:base.vertexShader,fragmentShader:base.fragmentShader,uniforms:{}}
 material.onBeforeCompile(s)
 return s
}
test('Only the twenty room cells land in the close-up mapping, with one shared small sheet',()=>{
 const a=shader(high),b=shader(high),c=shader(mid)
 assert.equal(high.map,mid.map)
 assert.equal(a.uniforms.streetProbe.value,b.uniforms.streetProbe.value)
 const tex=a.uniforms.roomSheet27.value
 assert.equal(tex,b.uniforms.roomSheet27.value)
 assert.deepEqual([tex.image.width,tex.image.height],[512,256])
 assert.equal(tex.colorSpace,T.SRGBColorSpace)
 assert.equal(c.uniforms.roomSheet27,undefined)
 assert.equal(c.uniforms.dusk,a.uniforms.dusk)
 assert.match(a.vertexShader,/windowType27\(vMapUv,/)
 assert.match(a.fragmentShader,/roomView27\(diffuseColor,/)
 assert(!c.fragmentShader.includes('roomView27'))
 assert(!c.vertexShader.includes('windowType27'))
 assert.equal(high.userData.rooms27.size,20)
 atlas.signName('Kućni broj')
 for(const [key,uv] of Object.entries(atlas.rects)){
   const home=high.userData.rooms27.has(uv)
   assert.equal(home,/^w\d+$/.test(key))
   for(const u of [uv[0],uv[2]])for(const v of [uv[1],uv[3]]){
     const x=2048*Math.round(65535*u)/65535,y=3584*(1-Math.round(65535*v)/65535)
     const mapped=y<320||(y<640&&x<1024)||(y>=2304&&y<2560)
     assert.equal(mapped,home,key)
     if(mapped)assert.equal('w'+(Math.floor(x/256)+(y>=2304?12:8*Math.floor(y/320))),key)
   }
 }
})

test('Neighbouring panes vary without changing the lit addresses, brightness, UVs or batch size',t=>{
 const close=new Batch(high),middle=new Batch(mid),codes=new Set()
 let lit=0,off=0
 for(const key of ['w1','w6','w12','w17','casement0','display2','d3','sign2']){
   const cell=atlas.rects[key],home=high.userData.rooms27.has(cell)
   const addresses=home||key==='casement0'
   for(let j=0;j<192;j++){
     const x=j*1.91-123,z=j%7-3+Math.floor(cell[1]*100),y=1.64+2.91*(j%3)
     const hash=Math.imul(Math.round(x-.69)*31+Math.round(z)*73+Math.round(y-.76)*127,0x9e3779b9)>>>0
     const old=addresses&&hash%100<36?31+((hash>>>8)%218):0
     for(const b of [close,middle])label(b,point,x,y,z,1.38,1.52,cell)
     assert.equal(middle.light,old)
     assert.equal(close.interior.slice(-4).every(v=>v===close.light),true)
     if(!home||old){
       assert.equal(close.light,old)
       if(old)lit++
     }else{
       assert(close.light>=1&&close.light<=18)
       codes.add(close.light);off++
     }
     assert.equal(close.light/255>=.11,!!old)
   }
 }
 assert.deepEqual(close.p,middle.p)
 assert.deepEqual(close.i,middle.i)
 assert.deepEqual(close.uv,middle.uv)
 assert.deepEqual(close.c,middle.c)
 assert.equal(codes.size,18)
 assert(lit>250&&off>400)
 const group=new T.Group()
 close.finish(group,2)
 assert.equal(group.children.length,1)
 const geo=group.children[0].geometry
 assert.equal(geo.groups.length,0)
 assert.deepEqual(Object.keys(geo.attributes).sort(),['color','interior','normal','position','uv'])
 assert.equal(geo.attributes.interior.array.byteLength,geo.attributes.position.count)
 geo.dispose()
 t.diagnostic(lit+' original lit panes, '+off+' unlit home panes, '+codes.size+' arrangements')
})

test('Clipping a window keeps its room identity constant on both triangles',t=>{
 const geo=new T.PlaneGeometry(1.39,1.62),node=new T.Mesh(geo,high)
 const code=new T.Uint8BufferAttribute([0,0,0,0],1,true)
 geo.setAttribute('interior',code)
 const a={id:7,key:7,f:[-5,0,5,0,5,-8,-5,-8],h:4}
 node.position.set(0,ground(0,0)+1.5,0)
 let n=0
 for(let v=1;v<=248;v++){
   if(v>18&&v<31)continue
   code.array.fill(v)
   for(const x of [1.06,1.22,1.38,1.54,1.70]){
     const plan=opening27(a,{x,y:1.281,z:0}),cut=cutMesh27({node},plan)
     try{
       const patch=cut.patches[0].child
       assert.equal(patch.material,high)
       const values=patch.geometry.attributes.interior.array
       assert(values.length>3&&values.every(q=>q===v),'Mixed room at code '+v+' and x='+x)
       n++
     }finally{cut.dispose()}
   }
 }
 assert.equal(node.children.length,0)
 geo.dispose()
 t.diagnostic(n+' clipped panes preserve their lighting and room arrangement')
})

// Also exercise the standalone generator on lots normally replaced by
// bespoke meshes, for a superset of the windows streamed in the street.
if(process.env.ALL_ROOMS27==='1')test('All generated bays fit the vertex fade margin, including storefront-adjacent panes',t=>{
 const {data,pairs,nearest,outside,byBuilding,buildOne}=pkg.exports
 const skip={face(){}},r={lot:{nearest,outside},setback:new WeakMap(),lod:2,atlas,trim:skip,tile:skip,wall:skip}
 let n=0,lit=0,longest=0,repeated=0,pairsChecked=0
 for(const [id,x,z,f,kind,floors,front,name] of data.buildings){
   const pane=r.panes=new Batch(high),seen=[]
   pane.face=function(a,b,c,d,color,uv,shade){
     if(!this.rooms27.has(uv))return
     Batch.prototype.face.call(this,a,b,c,d,color,uv,shade)
     const length=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])
     assert(d&&length<7&&this.light>0,String(id))
     longest=Math.max(longest,length)
     n++;if(this.light>=31)lit++
     for(const s of seen){
       if(uv!==s.uv||Math.abs(s.y-a[1])>.3||Math.hypot(s.x-a[0],s.z-a[2])>3.9)continue
       pairsChecked++
       if(this.light%18===s.code)repeated++
     }
     seen.push({x:a[0],y:a[1],z:a[2],uv,code:this.light%18})
   }
   buildOne(r,{id,x,z,poly:pairs(f),kind,floors,front,name,shops:byBuilding.get(id)})
 }
 assert(n>1e5&&lit/n>.32&&lit/n<.4)
 assert(pairsChecked>1e4&&repeated/pairsChecked<.12)
 t.diagnostic(n+' room panes, '+lit+' lit, longest diagonal '+longest.toFixed(3)+' m, '+repeated+'/'+pairsChecked+' same-cell neighbours repeat')
})

test('Disposing the shared material also releases the sheet',()=>{
 const sheet=shader(high).uniforms.roomSheet27.value
 let releases=0
 sheet.addEventListener('dispose',()=>releases++)
 high.dispose()
 assert.equal(releases,1)
})
