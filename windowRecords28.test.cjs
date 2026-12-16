'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const bake=require('./makeWindows28.cjs')
const {abs,min,max,hypot,round}=Math
const binary=fs.readFileSync(path.join(__dirname,'data','windows28.bin'))
const source=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {town27} from './src/cityIndex27.js'
 export {profile27} from './src/floorPlan27.js'
 export {windowRecords28,roofWindows28} from './src/windowRecords28.js'
`},bundle:true,platform:'node',target:'node20',format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
const pkg={exports:{}}
new Function('module','exports','require',source)(pkg,pkg.exports,require)
const {town27,profile27,windowRecords28:panels,roofWindows28:skylights}=pkg.exports
const {items,lookup}=town27(),get=key=>items[lookup.get(key)]
const all=process.env.ALL_WINDOWS28==='1'

test('Window IDs survive cache eviction and belong to real storeys and wings of their main parcel',t=>{
 const hero=get(397685200),first=panels(hero)
 assert.equal(first.length,24)
 assert.equal(first,panels(hero))
 let buildings=0,total=0,peak=0,attic=0,roof=0
 for(const a of items){
   const list=panels(a)
   for(const part of [...a.layers||[],...a.annexes||[]])assert.equal(panels(part).length+skylights(part).length,0)
   const lights=skylights(a)
   assert.equal(lights,skylights(a))
   if(a.kind)assert.equal(list.length+lights.length,0)
   for(const p of lights){
     const {x,y,z,nx,ny,nz,ux,uy,uz,corners,width,height}=p
     assert.deepEqual(p.center,{x,y,z})
     assert.equal(corners.length,4)
     assert(abs(hypot(nx,ny,nz)-1)<1e-10&&abs(hypot(ux,uy,uz)-1)<1e-10)
     assert(abs(nx*ux+ny*uy+nz*uz)<1e-10&&ny>.707&&nz*ux-nx*uz>0)
     assert(width>0&&height>0&&y>0)
     roof++
   }
   if(!list.length)continue
   const {floors,tops}=profile27(a)
   buildings++;total+=list.length;peak=max(peak,list.length)
   const seen=new Set()
   for(const p of list){
     const {x,z,nx,nz,low,high,width,floor,wing}=p
     assert(abs(hypot(nx,nz)-1)<1e-10)
     assert(Number.isFinite(x+z+width+low+high)&&width>0&&high>low)
     assert(floor>=0&&floor<floors)
     assert(wing>=0&&wing<(a.layers?a.layers.filter(v=>v.index===floor).length:1))
     if(low>=tops.at(-1)){assert.equal(floor,floors-1);attic++}
     const id=[x,z,low,high,width].map(v=>round(v*100)).join('/')
     assert(!seen.has(id),'duplicate '+a.key+' '+id)
     seen.add(id)
   }
 }
 assert.deepEqual([buildings,total,peak,roof],[6767,128313,502,273])
 assert(attic>1500)
 assert(binary.length<400000)
 assert.deepEqual(panels(hero),first)
 t.diagnostic(total+' source panels across '+buildings+' buildings, '+attic+' above occupied ceilings, '+binary.length+' bytes')
})

test('Count the actual custom glazing once, including painted panes and shared owners, excluding vehicles and fridges',()=>{
 for(const [key,n] of [[397317276,224],[397298367,226],[397308934,141],[397369133,43],[397304220,91],
     [397300819,91],['kiosk',2],[397317285,53],[397317286,56],[397316542,348],[-10634,18],
     [1082292215,3],[398033592,20],[1097238028,30],[1097238029,0],['pump4',4],
     [-4425,24],[-4796,6],['prestige',332],['dome',218],['church',19],['museum',191],
     ['coach0',0],['coach1',0],['tractor',0]]){
   assert.equal(panels(get(key)).length,n,'parcel '+key)
 }
 assert.equal(panels(get(397369133)).filter(p=>p.width===1.53&&abs(p.high-p.low-1.78)<.011).length,14)
 assert.equal(panels(get(-4425)).filter(p=>p.floor===1).length,7)
 assert(panels(get(397317286)).every(p=>p.low>.3&&p.high<3.5))
 assert.equal(new Set(panels(get(397317276)).filter(p=>p.floor===1).map(p=>p.wing)).size,3)
 assert.equal(panels(get(-8089)).filter(p=>p.width<.22).length,36)
 const mol=panels(get(1097238028)).slice(0,9)
 assert(mol.every(p=>p.width===2.04&&p.nz>.999&&p.nx>.031&&p.nx<.033))
 for(let j=1;j<mol.length;j++)assert(abs(hypot(mol[j].x-mol[j-1].x,mol[j].z-mol[j-1].z)-2.16)<.011)
 const nis=panels(get(1082292215))
 for(const [i,x,z,width] of [[0,-819.18,193.92,5.12],[1,-819.18,202.16,6.88],[2,-816.63,191.44,5.10]]){
   assert(hypot(nis[i].x-x,nis[i].z-z)<.001&&abs(nis[i].width-width)<.001)
 }
})

// Inspect the finished high-detail UV and position buffers independently
// from the offline recorder. Sloped roof lights and glass balcony rails
// must not become extra vertical windows on the wall below.
test('Real LOD 2 panels map to the baked centres, dimensions and elevations before terrain fitting',t=>{
 const m=bake.model(),atlas=m.makeAtlas(),arch=m.createArchitecture({nearest:m.nearest,outside:m.outside})
 const keys=new Map()
 for(const [name,r] of Object.entries(atlas.rects)){
   if(/^(?:w|glass|casement|display)\d+$/.test(name))keys.set(r.map(v=>round(v*65535)).join('/'),name)
 }
 let count=0,peak=0,roof=0,rails=0,checked=0
 const custom=bake.customSites(m)
 const sample=new Set([397685200,397311039,397367011,397313714,397312693,-8089,397299564,1067912452,380407103,1097238028])
 for(const [id,x,z,f,kind,floors,front,name] of m.data.buildings){
   if(custom.has(id)||!all&&!sample.has(id))continue
   checked++
   const list=panels(get(id)),lights=skylights(get(id))
   const mesh=arch.build([{id,x,z,poly:m.pairs(f),kind,floors,front,name,shops:m.byBuilding.get(id)}],2)
   const g=mesh.children.find(o=>o.geometry.attributes.interior)?.geometry
   const p=g?.attributes.position,raw=g?.attributes.uv.array,ii=g?.index.array
   let j=id===1097238028?9:0,l=0
   for(let i=0;ii&&i+5<ii.length;i+=3){
     const u=ii[i],v=ii[i+2]
     if(ii[i+3]!==u||ii[i+4]!==v)continue
     const tile=keys.get([raw[2*u],raw[2*u+1],raw[2*v],raw[2*v+1]].join('/'))
     i+=3
     if(!tile)continue
     const low=min(p.getY(u),p.getY(u+1),p.getY(v),p.getY(u+3))
     const high=max(p.getY(u),p.getY(u+1),p.getY(v),p.getY(u+3))
     if(tile==='glass3'&&(id===397312693||id===397313714)&&abs(high-low-.408)<.001){rails++;continue}
     if(abs(g.attributes.normal.getY(u))>.707){
       assert.equal(tile,'glass0')
       const b=lights[l++],vs=[]
       assert(b,'missing roof light '+id)
       for(let k=0;k<4;k++){
         const point=new m.T.Vector3().fromBufferAttribute(p,u+k)
         assert.deepEqual(b.corners[k],point.toArray())
         vs.push(point)
       }
       const [A,B,C,D]=vs
       const centre=A.clone().add(B).add(C).add(D).multiplyScalar(.25)
       const U=B.clone().sub(A).add(C).sub(D).multiplyScalar(.5)
       const H=D.clone().sub(A).add(C).sub(B).multiplyScalar(.5)
       const N=U.clone().cross(H).normalize()
       assert(centre.distanceTo(b)<1e-8&&abs(U.length()-b.width)<1e-8)
       assert(N.distanceTo({x:b.nx,y:b.ny,z:b.nz})<1e-8)
       assert(abs(N.cross(U.normalize()).dot(H)-b.height)<1e-8)
       roof++;continue
     }
     const b=list[j++]
     let x=0,z=0
     for(let k=u;k<u+4;k++){x+=p.getX(k)*.25;z+=p.getZ(k)*.25}
     const w=hypot(p.getX(u+1)-p.getX(u),p.getZ(u+1)-p.getZ(u))
     assert(b,'missing '+id+'/'+j)
     const error=hypot(b.x-x,b.z-z)
     assert(error<.0076&&abs(low-b.low)<.0051&&abs(high-b.high)<.0051&&abs(w-b.width)<.0056,
       'UV '+tile+' at '+id+'/'+j)
     peak=max(peak,error);count++
   }
   assert.equal(l,lights.length,'unowned extra skylight '+id)
   if(!m.byBuilding.has(id))assert.equal(list.length,j,'unowned extra pane '+id)
   for(const o of mesh.children)o.geometry.dispose()
 }
 assert.equal(rails,120)
 assert(roof>0)
 if(all)assert.deepEqual([checked,count,roof],[9192,124722,273])
 t.diagnostic(count+' LOD 2 wall quads and '+roof+' roof lights checked, '+rails+' rails excluded, peak centre displacement '+peak.toFixed(5)+' m')
})

if(all)test('Every shipped window reproduces from the source geometry with stable order',t=>{
 const data=bake.collect(bake.model())
 assert(binary.equals(bake.pack(data)),'rebuild with node makeWindows28.cjs')
 let peak=0,maxY=0,maxWidth=0
 for(const a of items){
   const list=panels(a),original=data.records[a.id]
   assert.equal(list.length,original.length)
   for(let i=0;i<list.length;i++){
     const b=list[i],p=original[i]
     assert.equal(b.floor,p.floor)
     assert.equal(b.wing,p.wing)
     assert(hypot(b.nx-p.nx,b.nz-p.nz)<.000048)
     peak=max(peak,hypot(b.x-p.x,b.z-p.z))
     maxY=max(maxY,abs(b.low-p.low),abs(b.high-p.high))
     maxWidth=max(maxWidth,abs(b.width-p.width))
   }
 }
 assert(peak<.007072&&maxY<.005001&&maxWidth<.005001)
 t.diagnostic('Maximum error in metres for centre, height and width '+[peak,maxY,maxWidth].map(v=>v.toFixed(6)).join(', '))
})
