// Local geometry checks. No renderer, imported textures or browser.
'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const production=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {furnish27} from './src/roomProps27.js'
    export {roomShapes27} from './src/roomShapes27.js'
    export {OBB} from 'three/examples/jsm/math/OBB.js'
    export {Euler,Matrix4,Matrix3,Vector3,Quaternion} from 'three'
  `},
  bundle:true,write:false,platform:'node',format:'cjs',target:'node20'
})
const mod={exports:{}}
new Function('module','require',production.outputFiles[0].text)(mod,require)
const {furnish27,roomShapes27,OBB,Matrix3,Matrix4,Euler,Vector3,Quaternion}=mod.exports
const kinds=['sofa','tv','kitchen','table','bed','desk','wardrobe','shop','workshop','bookcase',
 'classroom','care','lockers','counter','display','pew','seats','bar','dining','bath']
function build(kind,seed,freeWall=true,gap=0){
 const list=[]
 const count=furnish27(kind,seed,(...part)=>list.push(part),freeWall,gap)
 assert.equal(count,list.length)
 return list
}
test('Wall bays • deterministic seeds, bounded cost and valid material indices',t=>{
 const finishes=new Set(),shapes=new Set()
 let max=0,sum=0,n=0,triangles=0,peak=0
 for(const kind of kinds){
   const variants=new Set()
   for(const seed of [...Array(32).keys(),-3,44444444,-2147483648,2147483647]){
     const items=build(kind,seed)
     assert.deepEqual(items,build(kind,seed))
     assert(items.length>=15&&items.length<=75)
     max=Math.max(max,items.length)
     sum+=items.length;n++
     variants.add(JSON.stringify(items))
     let cost=0
     for(const a of items){
       assert(a.length===11||a.length===12)
       assert(a.slice(0,11).every(Number.isFinite))
       if(a.length===12){
         assert(Object.hasOwn(roomShapes27,a[11]),'missing mesh '+a[11])
         shapes.add(a[11])
       }
       cost+=a[11]?roomShapes27[a[11]].tri.length/3:12
       assert(a[3]>0&&a[4]>0&&a[5]>0)
       assert(Number.isInteger(a[6])&&a[6]>=0&&a[6]<=0xffffff)
       assert(Number.isInteger(a[7])&&a[7]>=0&&a[7]<=7)
       finishes.add(a[7])
     }
     peak=Math.max(peak,cost);triangles+=cost
   }
   assert(variants.size>=4,kind)
 }
 assert.equal(finishes.size,8)
 assert.equal(shapes.size,5)
 assert(sum/n<=46&&triangles/n<=1200)
 assert.deepEqual(build('unknown',0),[])
 t.diagnostic('Mean '+(sum/n).toFixed(1)+' parts / '+Math.round(triangles/n)+' triangles, peaks '+max+' / '+peak)
})

test('Wall bays • YXZ corners fit the same slot along rotated walls, no detached parts or blocked windows',async t=>{
 const R=require('@dimforge/rapier3d-compat')
 await R.init()
 const e=1e-5,axes=[-1,1]
 const glazed=new Set(['sofa','tv','table','bed','desk','classroom','care','pew','seats','dining','bath'])
 let parts=0,hulls=0
 for(const kind of kinds)for(let seed=0;seed<96;seed++){
   const s=[1,.78,.58,.38][seed%4],side=seed%3
   const gap=side===0?0:side===1?.096:.0345
   const angle=seed<4?seed*Math.PI/2:8.33*seed,cs=Math.cos(angle),sn=Math.sin(angle)
   const facade=side!==1,items=build(kind,seed,facade,gap/s),placed=new Set()
   const detailed=seed<12
   const bounds=items.map(([x,y,z,w,h,d,,,yaw,pitch,roll,shape],id)=>{
     // Transform the wall basis used by roomShell27 independently of the
     // object's YXZ orientation. Test corners after world rotation/scale.
     const euler=new Euler(pitch,yaw+angle,roll,'YXZ')
     const rot=new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(euler))
     const half=new Vector3(w,h,d).multiplyScalar(.5*s)
     const center=new Vector3(s*(cs*x+sn*z),s*y,s*(-sn*x+cs*z))
     parts++
     for(const i of axes)for(const j of axes)for(const k of axes){
       const q=new Vector3(i,j,k).multiply(half).applyMatrix3(rot).add(center)
       const u=q.x*cs-q.z*sn,v=q.x*sn+q.z*cs
       assert(Math.abs(u)<=1.25*s+e&&q.y>=-e&&q.y<=2.56*s+e&&v>=-gap-e&&v<=1.20*s+e,kind+' '+seed+' #'+id)
       if(gradeWindow(kind,facade,u,q.y,s))assert(v>.153,'window clearance '+kind)
       if((!detailed||!shape)&&(q.y<=e||v<=-gap+e))placed.add(id)
     }
     const obb=new OBB(center,half.clone().addScalar(e),rot)
     if(!detailed)return {obb}
     // A round vessel or an angled wheel can float even when its box
     // touches the table or floor. Use actual scaled vertices for contact.
     let solid
     if(shape){
       hulls++
       const points=[]
       for(const [i,j,k] of roomShapes27[shape].points){
         const p=new Vector3(i*w*s,j*h*s,k*d*s)
         points.push(p.x,p.y,p.z)
         p.applyMatrix3(rot).add(center)
         if(p.y<=e||p.x*sn+p.z*cs<=-gap+e)placed.add(id)
       }
       solid=new R.ConvexPolyhedron(new Float32Array(points))
     }else solid=new R.Cuboid(half.x,half.y,half.z)
     return {obb,solid,center,rotation:new Quaternion().setFromEuler(euler)}
   })
   // Flood the contact graph from all wall fixtures, legs and plinths.
   for(const i of placed)for(let j=0;j<items.length;j++){
     const a=bounds[i],b=bounds[j]
     if(placed.has(j)||!a.obb.intersectsOBB(b.obb))continue
     if(!detailed||a.solid.contactShape(a.center,a.rotation,b.solid,b.center,b.rotation,.0003*s))placed.add(j)
   }
   assert.deepEqual([...items.keys()].filter(j=>!placed.has(j)),[],kind+' '+seed+' unsupported')
 }
 function gradeWindow(kind,free,u,y,s){
   return !free&&glazed.has(kind)&&y>=1.06&&Math.abs(u)<=.61*s+.09
 }
 t.diagnostic(parts+' oriented solids across '+(96*kinds.length)+' room layouts, including '+hulls+' hull contact checks')
})

test('Wall bays • adjacent straight panels have no overlapping visible faces',()=>{
 for(const kind of kinds)for(let seed=0;seed<16;seed++){
   const list=build(kind,seed).filter(v=>!v[8]&&!v[9]&&!v[10])
   for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){
     const a=list[i],b=list[j]
     for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
       // Only compare faces with matching normals. Opposite normals at a
       // joint are expected when two boxes are stacked on top of each other.
       const gap=Math.abs(a[axis]-b[axis]+side*(a[axis+3]-b[axis+3])/2)
       if(gap>.0005)continue
       const overlap=k=>Math.abs(a[k]-b[k])<(a[k+3]+b[k+3])/2-.001
       assert(!(overlap((axis+1)%3)&&overlap((axis+2)%3)),kind+' '+i+' / '+j)
     }
   }
 }
})
