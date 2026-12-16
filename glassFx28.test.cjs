'use strict'
// Real Three.js geometry and Sound.fx scheduling, no renderer or audio device.
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {glassFx28} from './src/glassFx28.js'
 export {Sound} from './src/sound.js'
 export {ground} from './src/layout.js'
 export {Scene,Matrix4,Vector3,FrontSide,DynamicDrawUsage} from 'three'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {glassFx28,Scene,Matrix4,Vector3,ground,Sound,FrontSide,DynamicDrawUsage}=pkg.exports
const pane=Object.freeze({x:-150,z:173,nx:.6,nz:-.8,u:.8,v:.6,width:1.21,low:.81,high:2.04})
const {abs,min,max}=Math
function make(){
 const scene=new Scene(),fx=glassFx28(scene)
 const batch=scene.children[0]
 assert.ok(!batch.visible&&!batch.count)
 fx.crack(null,null)
 fx.crack(null,{...pane,width:NaN})
 fx.crack(null,{...pane,high:pane.low})
 assert.ok(!batch.visible&&!batch.count)
 fx.crack(null,pane,60)
 return {scene,fx,batch}
}
const matrix=(b,i)=>{const m=new Matrix4();b.getMatrixAt(i,m);return m}
const poses=b=>b.instanceMatrix.array.slice(0,b.count*16)

test('Four fractured panes share one bounded stream with transparent faces and polished edges',()=>{
 const {scene,fx,batch:b}=make()
 assert.equal(b.count,36)
 assert.ok(b.isInstancedMesh&&b.visible&&!b.castShadow)
 assert.equal(b.geometry.groups.length,0)
 assert.ok(b.material.isMeshStandardMaterial&&b.material.flatShading&&b.material.vertexColors)
 assert.ok(b.material.transparent&&!b.material.depthWrite&&b.material.roughness<.2)
 assert.equal(b.material.side,FrontSide)
 const {position,color}=b.geometry.attributes
 assert.equal(color.itemSize,4)
 assert.equal(color.count,position.count)
 assert.ok(color.getW(0)<.5&&color.getW(4)>.8&&color.getY(4)>1)
 const attribute=b.instanceMatrix,geo=b.geometry,mat=b.material
 assert.equal(attribute.usage,DynamicDrawUsage)
 const base=ground(pane.x,pane.z)
 let high=-Infinity,low=Infinity,area=0
 for(let j=0;j<b.count;j++){
   const m=matrix(b,j)
   assert.ok(m.determinant()>0)
   area+=m.determinant()*.5
   for(let i=0;i<position.count;i++){
     const pt=new Vector3().fromBufferAttribute(position,i).applyMatrix4(m)
     const dx=pt.x-pane.x,dz=pt.z-pane.z
     const d=dx*pane.nx+dz*pane.nz
     high=max(high,d);low=min(low,d)
     assert.ok(abs(dx*pane.u+dz*pane.v)<pane.width*.5)
     assert.ok(pt.y-base>pane.low&&pt.y-base<pane.high)
   }
 }
 assert.ok(abs(high-low-.004)<.0001)
 assert.ok(area>.56*pane.width*(pane.high-pane.low)&&area<pane.width*(pane.high-pane.low))
 for(let j=0;j<42;j++)fx.crack(null,{...pane,z:pane.z+j*.1},j)
 assert.equal(scene.children.length,1)
 assert.equal(b.count,144)
 assert.equal(b.instanceMatrix,attribute)
 assert.equal(b.geometry,geo)
 assert.equal(b.material,mat)
 assert.ok(b.count*position.count/3<=2048)
 assert.ok(attribute.array.byteLength<=9216)
 assert.deepEqual(attribute.updateRanges,[{start:0,count:b.count*16}])
 fx.clear()
 assert.ok(!b.visible&&!b.count)
 const version=attribute.version
 fx.tick(1)
 assert.equal(attribute.version,version)
 fx.crack(null,pane,77)
 assert.equal(b.count,36)
 let disposed=0
 for(const resource of [geo,mat,b])resource.addEventListener('dispose',()=>disposed++)
 fx.dispose();fx.dispose();fx.crack(null,pane,60);fx.tick(.1)
 assert.equal(disposed,3)
 assert.equal(scene.children.length,0)
})

test('Gravity, tumbling, outward motion, bounce and rest agree at 30, 60 and 120 Hz',()=>{
 const {fx,batch:b}=make()
 const first=matrix(b,0).elements
 fx.tick(.1)
 const next=matrix(b,0).elements
 fx.tick(.1)
 const third=matrix(b,0).elements
 assert.ok(abs(third[13]-2*next[13]+first[13]+.0981)<1e-5)
 assert.ok((third[12]-first[12])*pane.nx+(third[14]-first[14])*pane.nz>.15)
 assert.ok(abs(first[9]-third[9])>.01)
 const trajectory=[]
 for(const hz of [30,60,120]){
   fx.clear();fx.crack(null,pane,60)
   for(let i=0;i<hz*.7;i++)fx.tick(1/hz)
   trajectory.push(poses(b))
 }
 assert.deepEqual(trajectory[0],trajectory[1]);assert.deepEqual(trajectory[1],trajectory[2])
 fx.clear();fx.crack(null,pane,876);fx.tick(.7)
 assert.notDeepEqual(poses(b),trajectory[0])
 fx.clear();fx.crack(null,pane,876)
 let rested=0,bounced=false
 const previous=new Float64Array(b.count)
 for(let frame=0;frame<120;frame++){
   fx.tick(1/60)
   for(let j=0;j<b.count;j++){
     const m=matrix(b,j),e=m.elements
     assert.ok(e.every(Number.isFinite)&&m.determinant()>0)
     const y=e[13]-ground(e[12],e[14])
     assert.ok(y+min(0,e[1],e[5])-(e[1]+e[5])/3>=.02)
     if(frame===55&&y<.05&&abs(e[9])>.95)rested++
     if(frame>15&&frame<49&&previous[j]<.25&&y>previous[j]+.01)bounced=true
     previous[j]=y
   }
 }
 assert.ok(bounced&&rested>1)
 assert.ok(!b.visible&&!b.count)
 fx.crack(null,{...pane,low:17,high:18.2},444)
 fx.tick(.7)
 assert.ok(matrix(b,1).elements[13]>ground(pane.x,pane.z)+11)
 fx.tick(4)
 assert.ok(!b.visible&&!b.count)
 fx.dispose()
})

test('The existing audio mixer gates, pans and attenuates a short noise and ringing sequence',()=>{
 const {fx}=make(),voices=[],pans=[],levels=[]
 function param(){
   return {setValueAtTime(){},linearRampToValueAtTime(v){if(v>0)levels.push(v)},exponentialRampToValueAtTime(){}}
 }
 const node=props=>({connect(to){this.to=to},...props})
 const source=()=>node({frequency:param(),start(t){this.at=t;voices.push(this)},stop(t){this.until=t}})
 const ctx={currentTime:1,state:'running',createBufferSource:source,createOscillator:source,
   createBiquadFilter:()=>node({frequency:param(),Q:{}}),createGain:()=>node({gain:param()}),
   createStereoPanner(){const n=node({pan:{}});pans.push(n);return n}}
 const audio=new Sound()
 Object.assign(audio,{ctx,master:{},noise:{}})
 const g={p:{x:pane.x-3,z:pane.z,angle:0},audio28:audio}
 audio.muted=true;fx.crack(g,pane,5)
 audio.muted=false;ctx.state='suspended';fx.crack(g,pane,6)
 assert.equal(voices.length,0)
 ctx.state='running'
 for(let i=0;i<8;i++)fx.crack(g,pane,i)
 assert.equal(voices.length,9)
 assert.equal(voices.filter(v=>v.buffer===audio.noise).length,2)
 assert.ok(voices.every(v=>v.at>=1&&v.until>v.at&&v.until<1.5))
 assert.ok(pans.every(n=>n.pan.value>0&&n.to===audio.master))
 const near=max(...levels)
 levels.length=0
 ctx.currentTime+=.2;g.p.x=pane.x+24;fx.crack(g,pane,0)
 assert.equal(voices.length,18)
 assert.ok(max(...levels)<near*.25&&pans.at(-1).pan.value<0)
 ctx.currentTime+=.2;g.p.x=pane.x+51;fx.crack(g,pane,2)
 assert.equal(voices.length,18)
 fx.dispose()
})
