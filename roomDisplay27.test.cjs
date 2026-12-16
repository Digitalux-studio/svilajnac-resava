'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const pkg={exports:{}}
new Function('module','require','exports',require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
  export {Gallery27} from './src/roomGallery27.js'
  export {frontRoom27} from './src/roomTour27.js'
  export {paneLight27} from './src/roomDay27.js'
  export {Channel27} from './src/channel27.js'
  export {Vector3,Color} from 'three'
 `},bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}
}).outputFiles[0].text)(pkg,require,pkg.exports)
const {Gallery27,frontRoom27,paneLight27,Channel27,Vector3,Color}=pkg.exports

function visit(){
 const p={x:339.9,z:679.14,angle:Math.atan2(339.9-342.035,679.14-675.705)}
 const front=frontRoom27(p)
 assert.equal(front.a.key,397685200)
 return new Gallery27(front,()=>{})
}

test('Projection from a rotated pane follows the daylight, including the sill and side jambs',()=>{
 for(let i=0;i<48;i++){
  const t=i*Math.PI/24,nx=Math.cos(t),nz=Math.sin(t)
  const centre=new Vector3(3268.4,4.81,-921.123)
  const w={x:centre.x,y:centre.y,z:centre.z,nx,nz,w:.88+.011*i,h:1.09}
  const sun=new Vector3(nx-.511*nz,.871,nz+.511*nx).normalize()
  const {proj,direct}=paneLight27(w,sun)
  assert(direct)
  for(const u of [-1,0,1])for(const v of [-1,1]){
   const q=centre.clone().add(new Vector3(-u*nz*w.w*.5,v*w.h*.5,u*nx*w.w*.5))
   const start=q.clone().applyMatrix4(proj)
   const end=q.addScaledVector(sun,-2).applyMatrix4(proj)
   assert(Math.abs(start.x-u)+Math.abs(start.y-v)<1e-8)
   assert(Math.abs(end.x-u)+Math.abs(end.y-v)<1e-8)
   assert(start.z<-1&&end.z>-1&&end.z<1)
  }
  assert.equal(paneLight27(w,sun.negate()).direct,false)
 }
})
test('Cached window shadows rebuild on floor, graphics and sky changes, then release both GPU passes',()=>{
 const room=visit(),v=room.daylight
 let renders=0,rt='initial',disposed=0
 const view={level:1,atmo:{index:0,direction:new Vector3(.26,.8,.38).normalize(),
   sunlight:{intensity:1,color:new Color(0xffeecc)}},
   renderer:{autoClear:true,setRenderTarget(t){rt=t},getRenderTarget(){return rt},clear(){},
     render(s){assert.equal(s.overrideMaterial.colorWrite,false);renders++}}}
 const draw=()=>v.bake(view,room.scene,room.mesh,room.eye)
 const u=room.mat.uniforms
 try{
   assert.equal(room.mesh.geometry.userData.storeys.length,1)
   draw();const count=renders
   assert.equal(count,2);assert.equal(rt,'initial')
   assert.equal(view.renderer.autoClear,true)
   assert.equal(room.scene.overrideMaterial,null)
   assert.equal(u.pixel27.value,1/256)
   assert(u.penumbra27.value.isDepthTexture)
   for(let i=0;i<100;i++)draw()
   assert.equal(renders,count)
   view.level=2;draw();assert.equal(renders,count*2);assert.equal(u.pixel27.value,1/384)
   view.atmo.index=2;draw();assert.equal(renders,count*3)
   v.reset();draw();assert.equal(renders,count*4)
   room.mesh.geometry.userData.shade.map.addEventListener('dispose',()=>disposed++)
   room.switchLight();assert.equal(room.light,0)
   room.action()
   assert.equal(room.light,1);assert.equal(room.space.floor,1);assert.equal(disposed,1)
   const upper=room.mesh.geometry,pts=upper.attributes.position.array.slice()
   assert(room.channel.available)
   let screens=0
   const p=upper.attributes.paint27
   for(let k=3;k<p.array.length;k+=4)if(p.array[k]===18)screens++
   assert(screens>=8);assert.equal(room.scene.children.length,1)
   draw();assert(renders>count*4)
   const other=visit()
   try{assert.deepEqual(pts,upper.attributes.position.array)}finally{other.dispose()}
   room.action();assert.equal(room.light,0)
   v.reset()
   view.renderer.render=()=>{throw Error('lost context')}
   assert.throws(draw,/lost context/)
   assert.equal(view.renderer.autoClear,true);assert.equal(rt,'initial');assert.equal(room.scene.overrideMaterial,null)
 }finally{room.dispose()}
 assert.equal(room.scene.children.length,0)
})
test('Switching floors while a programme is still opening cannot resurrect a decoder',async t=>{
 const seen=[]
 const u={screen27:{value:{w:0}},feed27:{value:null}}
 const tv=new Channel27(u,e=>seen.push(e))
 const saved=global.document
 let cancel
 global.document={querySelector:()=>({content:'/static/kanal27.mp4'}),createElement:()=>({pause(){},removeAttribute(){},load(){}})}
 t.mock.method(global,'fetch',(_,init)=>new Promise((resolve,reject)=>{
   cancel=init.signal
   cancel.addEventListener('abort',()=>reject(new Error('Abort')))
 }))
 try{
   tv.load([{x:0,y:0,z:0}])
   const pending=tv.toggle();assert(tv.active)
   tv.load([]);await pending
   assert(cancel.aborted&&!tv.active&&!tv.available)
   assert.equal(tv.video,null);assert.equal(tv.texture,null)
   assert.deepEqual(seen,[])
 }finally{
   tv.stop()
   if(saved===undefined)delete global.document
   else global.document=saved
 }
})
