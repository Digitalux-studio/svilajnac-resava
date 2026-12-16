// CPU checks on the shipped maps and generated Three geometry. No browser,
// network or release files required. Canvas drawing is deliberately stubbed.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const bundle=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {data,fleet,nearest,outside,pairs} from './src/layout.js'
   export {blocks} from './src/collision.js'
   export {town27,queries27,inside27} from './src/cityIndex27.js'
   export {directory,byBuilding} from './src/retail.js'
   export {terrainTile} from './src/terrain.js'
   export {createPrestige} from './src/landmarks.js'
   export {createArchitecture} from './src/buildings.js'
   export {TextureLoader,Texture,Raycaster,Vector3,MeshBasicMaterial,DoubleSide} from 'three'
 `},
 bundle:true,platform:'node',target:'node20',format:'cjs',write:false,
 loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}
}).outputFiles[0]
new Function('module','require','exports',bundle.text)(pkg,require,pkg.exports)
const {data,fleet,nearest,outside,pairs,blocks,town27,queries27,inside27}=pkg.exports
const {directory,byBuilding,terrainTile,createPrestige,createArchitecture}=pkg.exports
const {TextureLoader,Texture,Raycaster,Vector3,MeshBasicMaterial,DoubleSide}=pkg.exports
TextureLoader.prototype.load=()=>new Texture()

test('Prestige terrace shares one parcel and leaves the door and navigation points clear',()=>{
 const [x,z,w,d,a]=data.landmarks.prestige
 const root=createPrestige(w,d)
 let triangles=0
 for(const {geometry:g} of root.children){
   triangles+=g.index.count/3
   for(const b of Object.values(g.attributes))assert(b.array.every(Number.isFinite))
 }
 assert(root.children.length<=11&&triangles<=63000)
 const town=town27(),id=town.lookup.get('prestige')
 const hp=new Uint8Array(town.items.length).fill(100)
 const query=queries27(hp,town),annexes=town.items[id].annexes
 const solids=Array.from(blocks().values()).flat().filter(b=>b.owner==='prestige')
 assert.equal(annexes.length,8)
 assert.equal(solids.length,annexes.length+1)
 const ray=new Raycaster(),down=new Vector3(0,-1,0)
 const tile=terrainTile(0,-1,new MeshBasicMaterial({side:DoubleSide}),1)
 for(const b of annexes){
   const solid=solids.find(s=>Math.hypot(s.x-b.x,s.z-b.z)<1e-6)
   assert(solid&&solid.h===b.h&&solid.a===b.a&&query.blocked(b.x,b.z))
   for(let i=0;i<b.f.length;i+=2){
     const u=b.f[i],v=b.f[i+1],road=nearest(u,v,r=>r[6]!==4)
     assert(road.d-road.r[4]/2>2,'terrace intrudes on traffic')
     ray.set(new Vector3(u,2,v),down)
     const hit=ray.intersectObject(tile,false)[0]
     assert(hit&&Math.abs(hit.point.y-.075)<.005,'furnishing off the paved area')
   }
   for(const p of fleet)assert(!inside27(b.f,p.x,p.z,3))
 }
 const store=directory.find(q=>q.id==='prestiz-4001138348')
 assert(!query.blocked(store.x,store.z,.43))
 assert(!query.blocked(store.eye[0],store.eye[1],.43))
 for(let u=-3.88;u<-1.69;u+=.12)for(let v=.6;v<=6;v+=.12){
   const right=u*w/31,front=(v+6.5)*d/13
   assert(!query.blocked(x+right*Math.cos(a)+front*Math.sin(a),
      z-right*Math.sin(a)+front*Math.cos(a),.42),'double door blocked')
 }
 hp[id]=0
 for(const b of annexes)assert(!query.blocked(b.x,b.z))
})

function canvas(){
 const c={}
 const pixels=(w,h)=>({data:new Uint8ClampedArray(4*w*h)})
 const ctx=new Proxy({canvas:c,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
   measureText:s=>({width:s.length*4})},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
 c.getContext=()=>ctx
 return c
}

test('Storefront glazing remains in front of the backing panel on narrow pavements',t=>{
 global.document={createElement:canvas};global.Path2D=class {}
 t.after(()=>{delete global.document;delete global.Path2D})
 const arch=createArchitecture({outside,nearest})
 const p=new Vector3(),q=new Vector3(),direction=new Vector3(),origin=new Vector3(),ray=new Raycaster()
 let displays=0,doors=0,west=0
 // Include standalone variants as well as parcels placed by the tile loader.
 for(const [id,x,z,points,kind,floors,front,name] of data.buildings){
   if(!['old','civic','shop','apartment'].includes(kind))continue
   const b={id,x,z,poly:pairs(points),kind,floors,front,name,shops:byBuilding.get(id)}
   const scene=arch.build([b],2)
   scene.updateMatrixWorld()
   const glass=scene.children.find(m=>m.geometry.attributes.interior)
   if(!glass)continue
   const {index,attributes:{position}}=glass.geometry
   for(let i=0;i<index.count;i+=3){
     const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
     const low=position.getY(a),high=position.getY(c)
     if(low!==position.getY(b))continue
     // Match the bottom edge of each street-level door or display quad.
     if(Math.abs(low-.125)<.0001&&Math.abs(high-2.855)<.0001)doors++
     else if(Math.abs(low-.306)<.0001&&Math.abs(high-2.842)<.0001)displays++
     else continue
     if(id===397316213)west++
     p.fromBufferAttribute(position,a);q.fromBufferAttribute(position,b)
     direction.set(p.z-q.z,0,q.x-p.x).normalize()
     origin.copy(p).lerp(q,.5).addScaledVector(direction,.66)
     direction.negate()
     for(const height of [1.30,2.11]){
       origin.y=height
       ray.set(origin,direction);ray.far=.70
       const first=ray.intersectObjects(scene.children,false)[0]
       assert(first?.object===glass,'covered glass on parcel '+id+' at '+height+' m')
     }
   }
   for(const part of scene.children)part.geometry.dispose()
 }
 assert(west>=12&&displays>700&&doors>350,'incomplete street sample')
 console.log('Near-detail storefronts including alternate models', {displays,doors,west})
})
