// Run from this directory with node makeWindows28.cjs. Window ownership
// comes from the same parcel keys as the live geometry, never a spatial
// nearest-neighbour guess. No renderer, photography or network is used.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {abs,min,max,hypot,round,floor,atan2,PI}=Math
const dst=path.join(__dirname,'data','windows28.bin')
function model(){
 const src=path.join(__dirname,'src')
 // Reuse the private high-detail builder without exporting a debug API in
 // the client. Drawing on canvas changes only textures, never mesh vertices.
 const contents=fs.readFileSync(path.join(src,'buildings.js'),'utf8')+`
  export {T,buildOne,makeAtlas,materials,Batch}
  export {town27} from './cityIndex27.js'
  export {sides27} from './breach27.js'
  export {profile27} from './floorPlan27.js'
  export {data,ground,pairs,nearest,outside} from './layout.js'
  export {byBuilding,shops} from './retail.js'
  export {default as pumps} from './pump-lots.json'
  export {createShopfronts} from './shopfront.js'
  export {createTopoljar13} from './topoljar13.js'
  export {schoolKeys13,createSchools13} from './schools13.js'
  export {postKeys14,createPost14} from './posta14.js'
  export {cultureKeys14,createCulture14} from './kultura14.js'
  export {createHitna18} from './hitna18.js'
  export {createNis18} from './nis18.js'
  export {createFuelDistrict} from './fuel4.js'
  export {createPools} from './pools.js'
  export {createBusStation} from './station.js'
  export {createDino13} from './dino13.js'
  export {shared} from './graphics.js'
  export * as L from './landmarks.js'`
 const bundle=require('esbuild').buildSync({stdin:{contents,resolveDir:src},bundle:true,platform:'node',
   target:'node20',format:'cjs',write:false,loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
 const pkg={exports:{}}
 function canvas(){
   const c={},pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
   const ctx=new Proxy({canvas:c,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
     measureText:s=>({width:s.length*4})},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
   c.getContext=()=>ctx
   return c
 }
 new Function('module','exports','require','document','Path2D',bundle.outputFiles[0].text)(pkg,pkg.exports,require,{createElement:canvas},class {})
 const {T}=pkg.exports
 T.TextureLoader.prototype.load=(_,ready)=>{const t=new T.Texture();ready?.(t);return t}
 T.ImageLoader.prototype.loadAsync=async()=>canvas()
 return pkg.exports
}

// world.js streams these parcels as complete landmarks. Their historical
// address entries do not also spawn a second shopfront batch.
function customSites(m){
 return new Set([1082292215,397367009,397475612,...m.cultureKeys14,...m.postKeys14,...m.schoolKeys13,
   397317285,397317286,-10634,397308359,...m.pumps,398033592,397369133,397304220,397316542])
}
// Send atlas faces directly to the recorder. Keep all construction,
// including random draws made by other features, at LOD 2.
function ordinary(m,emit){
 const {data,pairs,nearest,outside,byBuilding,buildOne}=m
 const custom=customSites(m),atlas=m.makeAtlas()
 const windows=new Map()
 for(const [name,rect] of Object.entries(atlas.rects)){
   if(/^(?:w|glass|display|casement)\d+$/.test(name))windows.set(rect,name)
 }
 const nullBatch={face(){}}
 let key
 const panes={face(a,b,c,d,color,uv){
   if(d&&windows.has(uv))emit(key,[a,b,c,d],windows.get(uv),false)
 }}
 const r={wall:nullBatch,trim:nullBatch,tile:nullBatch,panes,atlas,lod:2,lot:{nearest,outside},setback:new WeakMap()}
 for(const [id,x,z,points,kind,floors,front,name] of data.buildings){
   if(custom.has(id))continue
   key=id
   buildOne(r,{id,x,z,poly:pairs(points),kind,floors,front,name,shops:byBuilding.get(id)})
 }
}
// Read indexed planes, including Three's PlaneGeometry diagonal and
// per-tier index permutations. Shared batches carry parcel ends in floats.
function landmarks(m,emit){
 const {T,L,data,shops,ground}=m
 const vertex=new T.Vector3()
 function read(root,key,kind,select){
   root.updateMatrixWorld(true)
   root.traverse(o=>{
     if(!o.isMesh)return
     const g=o.geometry,ok=select(o,g.attributes)
     if(!ok)return
     const {position:p}=g.attributes,lots=g.userData.lots27,ii=g.index.array
     // The Dino galleries concatenate multiple LOD index lists. Only
     // the full-resolution range is authoritative for the window IDs.
     const {start,count}=g.drawRange,end=min(ii.length,start+count)
     for(let i=start;i+5<end;i+=3){
       const a=ii[i],b=ii[i+1],c=ii[i+2]
       const ids=new Set([a,b,c,ii[i+3],ii[i+4],ii[i+5]])
       if(ids.size!==4)continue
       i+=3
       let owner=key
       if(lots?.length){
         let j=0
         while(j<lots.length&&a*3>=lots[j+1])j+=2
         owner=lots[j]
       }
       if(owner==null||String(owner).startsWith('coach')||owner==='tractor')continue
       if(ok!==true&&!ok(a,owner))continue
       const points=Array.from(ids,id=>vertex.fromBufferAttribute(p,id).applyMatrix4(o.matrixWorld).toArray())
       // Both Dino galleries share the museum's origin. The east
       // gallery's parcel centre is up the slope from that origin.
       if(kind==='gallery')for(const p of points)p[1]-=o.matrixWorld.elements[13]
       emit(owner,points,kind,kind!=='gallery')
     }
   })
 }
 const atlas=(l,h)=>(o,{uv})=>i=>{
   const cell=floor(4*uv.getX(i))+4*floor(4*(1-uv.getY(i)))
   return cell>=l&&cell<=h
 }
 for(const [key,make,lift] of [['prestige',L.createPrestige,.005],['dome',L.createDome,.005],
     ['museum',L.createMuseum,.045],['church',L.createChurch,.046],['town',L.createTownHall,.044],
     [397369133,L.createRail,.005],[398033592,L.createStadium,.005]]){
   const [x,z,w,d,a]=key===397369133?[-400,645,65,11,2.377]:key===398033592?data.soccer[0]:data.landmarks[key]
   const model=make(w,d)
   model.position.set(x,ground(x,z)+lift,z);model.rotation.y=a
   read(model,key,'landmark',o=>/\/ (?:litGlass|glass)$/.test(o.name))
   if(key===397369133)read(model,key,'railBack',o=>o.name.endsWith('/ wall'))
 }
 read(m.createSchools13(),397317276,'school',o=>o.name.endsWith('· stakla'))
 read(m.createCulture14(),397300820,'culture',atlas(3,7))
 read(m.createTopoljar13(),397308359,'hotel',atlas(3,6))
 read(m.createPost14(),397300819,'post',atlas(3,6))
 read(m.createHitna18(),null,'clinic',(o,a)=>o.name.startsWith('Krovovi')&&atlas(0,11)(o,a))
 // The other glass planes in this shared draw belong to indoor fridges.
 read(m.createNis18(m.shared),1082292215,'nis',(o,a)=>o.name==='Staklo izloga'&&(i=>a.position.getX(i)<25))
 const bus=m.createBusStation()
 bus.position.y+=ground(-408,127)
 read(bus,397304220,'bus',o=>o.name==='Zastakljenje')
 const pool=m.createPools(),color=new T.Color()
 const panes=new Set([0x384d58,0x304451,0x537080,0x476271,0x354e58,0x435864])
 pool.position.y+=ground(-360,228)
 read(pool,null,'pool',(o,a)=>o.name==='Staklo i metal'&&(i=>panes.has(color.fromBufferAttribute(a.color,i).getHex())))
 const stores=m.createShopfronts(shops),custom=customSites(m)
 read(stores.build(shops.filter(s=>!custom.has(s.building)),2),null,'shop',(o,a)=>!!a.sizeM)
 for(const stop of m.createFuelDistrict({roadMap:new T.Texture(),goodsImage:stores.goodsImage}).stops){
   read(stop.model,null,'pump',o=>o.material.transparent&&o.material.opacity===.321)
   read(stop.model,null,'motel',(o,a)=>!o.material.transparent&&a.lit&&
     ((i,key)=>key===-4425||key===-4796))
 }
 read(m.createDino13(),null,'gallery',(o,a)=>a.surfaceType&&((i,key)=>key===397317285||key===397317286))
}

// Unlike flat map polygons, several schools have detached upstairs wings.
// Match a pane to the closest actual wall at the pane's centre height.
function collect(m){
 const {items,lookup}=m.town27()
 const records=items.map(()=>[]),roofs=[],plans=new Map()
 function emit(key,points,kind,world){
   const a=items[lookup.get(key)]
   if(!a||a.kind)return
   const [A,B,C]=points
   const u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2],s=C[0]-A[0],t=C[1]-A[1],q=C[2]-A[2]
   let nx=v*q-w*t,nz=u*t-v*s
   const len=hypot(nx,nz)
   if(len<1e-7||abs(w*s-u*q)>len){
     // roofLight follows both the eave and ridge. Keep its four corners
     // in mesh order rather than projecting the trapezoid onto a wall.
     if(!world&&kind==='glass0'&&w*s-u*q>len)roofs.push({id:a.id,points})
     return
   }
   nx/=len;nz/=len
   let x=0,z=0,low=Infinity,high=-Infinity,l=Infinity,r=-Infinity
   for(const [px,y,pz] of points){
     x+=px*.25;z+=pz*.25;low=min(low,y);high=max(high,y)
     const a=px*nz-pz*nx
     l=min(l,a);r=max(r,a)
   }
   const width=r-l
   if(width<.01||high-low<.01)return
   const height=high-low,near=(v,k)=>abs(v-k)<.001
   // The glass strips on these two curved balcony rails do not open into
   // a room. The windows behind the rails have their own atlas faces.
   if(kind==='glass3'&&(key===397312693||key===397313714)&&near(height,.408))return
   // In schools13 each glazed gallery has an underlay and individual panes.
   if(key===397298367&&kind==='school'&&near(height,2.783))return
   // A few authored windows are tinted cuboids in the masonry stream.
   // Select their outward face, omitting the back, edge and encasing frame.
   if(kind==='railBack'&&!(near(width,1.53)&&near(height,1.78)))return
   if(kind==='motel'&&!(key===-4425?near(width,1.695)&&near(height,1.654):near(width,.816)&&near(height,.3)))return
   if(kind==='gallery'&&!(near(height,key===397317285?2.67:3.08)&&width>.5))return
   let plan=plans.get(a)
   if(!plan){
     const {tops,floors}=m.profile27(a)
     plan={tops,floors,base:m.ground(a.x,a.z),walls:Array.from({length:floors},(_,i)=>
       (a.layers?a.layers.filter(v=>v.index===i):[a]).map(m.sides27))}
     plans.set(a,plan)
   }
   if(world){low-=plan.base;high-=plan.base}
   // Choose the storey with most unobstructed glass. For clerestories and
   // dormers above the highest inhabited ceiling retain the actual Y range.
   let level=plan.floors-1,wing=0,best=Infinity,alignment,opening=0
   for(let i=0;i<plan.floors;i++){
     const overlap=min(high,plan.tops[i+1]-.218)-max(low,plan.tops[i]+.124)
     if(overlap>opening){level=i;opening=overlap}
   }
   if(!opening)while(level&&plan.tops[level]>(low+high)*.5)level--
   const walls=plan.walls[level]
   for(let j=0;j<walls.length;j++)for(const e of walls[j]){
     const dx=x-e.x,dz=z-e.z,k=min(e.len,max(0,dx*e.u+dz*e.v))
     const dot=e.nx*nx+e.nz*nz
     const d=(dx-k*e.u)**2+(dz-k*e.v)**2+.1*(1-abs(dot))
     if(d<best){best=d;wing=j;alignment=dot}
   }
   if(alignment<0){
     if(kind==='railBack'||kind==='motel'||kind==='gallery')return
     nx=-nx;nz=-nz
   }
   records[a.id].push({x,z,nx,nz,width,low,high,floor:level,wing,kind})
 }
 ordinary(m,emit)
 landmarks(m,emit)
 // The authored Fresh Corner windows stand in front of six generic
 // panels. Reserve the actual shop windows first when fitting the faces.
 const store=records[lookup.get(1097238028)]
 store.sort((a,b)=>Number(b.kind==='pump')-Number(a.kind==='pump'))
 roofs.sort((a,b)=>a.id-b.id)
 return {items,records,roofs,sides27:m.sides27}
}
// Columnar byte streams keep repeated dimensions and axes together. One
// offset per parcel means a lookup never scans its neighbours' windows.
function pack({items,records,roofs,sides27}){
 const n=records.reduce((n,r)=>n+r.length,0),base=2+4*(items.length+1)
 // A sparse suffix keeps the original Float32 corner coordinates at the
 // same precision as the rendered roof, without burdening every parcel.
 const b=Buffer.alloc(base+14*n+50*roofs.length)
 b.writeUInt16LE(items.length)
 let i=0
 function put(k,value){
   assert(Number.isInteger(value)&&value>=-32768&&value<=32767)
   b[base+k*n+i]=value;b[base+(k+1)*n+i]=value>>8
 }
 for(const a of items){
   b.writeUInt32LE(i,2+4*a.id)
   if(!records[a.id].length)continue
   const walls=sides27(a)
   for(const p of records[a.id]){
     // Encode signed distances and rotation relative to a surveyed wall.
     // Keep the residuals, including any setback of a dormer or storefront.
     let anchor,t,d,angle,best=Infinity
     for(let j=0;j<walls.length;j++){
       const e=walls[j],x=p.x-e.x,z=p.z-e.z,h=x*e.u+z*e.v,v=x*e.nx+z*e.nz
       const dot=e.nx*p.nx+e.nz*p.nz
       const score=abs(v)+2*max(0,-h,h-e.len)+1-dot
       if(score>=best)continue
       best=score;anchor=j;t=h;d=v
       angle=atan2(p.nx*e.nz-e.nx*p.nz,dot)
     }
     assert(anchor>=0&&anchor<256)
     put(0,round(t*100));put(2,round(d*100))
     put(4,round(angle*32768/PI)<<16>>16)
     put(6,round(p.width*100));put(8,round(p.low*100));put(10,round(p.high*100)-round(p.low*100))
     assert(p.floor<16&&p.wing<16)
     b[base+12*n+i]=p.floor+16*p.wing;b[base+13*n+i]=anchor
     i++
   }
 }
 b.writeUInt32LE(n,base-4)
 let at=base+14*n
 for(const {id,points} of roofs){
   at=b.writeUInt16LE(id,at)
   for(const p of points)for(const v of p)at=b.writeFloatLE(v,at)
 }
 assert.equal(at,b.length)
 return Buffer.from(require('fflate').deflateSync(b,{level:9}))
}
function make(){return pack(collect(model()))}
if(require.main===module){
 const data=collect(model()),bytes=pack(data),counts=data.records.map(r=>r.length)
 if(process.argv.includes('--check'))assert(bytes.equals(fs.readFileSync(dst)),'Stale windows28.bin. Rebuild glass and pane offsets.')
 else fs.writeFileSync(dst,bytes)
 console.log(counts.filter(Boolean).length,'buildings,',counts.reduce((a,b)=>a+b,0),'panes,',
   max(...counts),'max,',data.roofs.length,'roof lights,',bytes.length,'bytes')
}
module.exports={model,customSites,ordinary,landmarks,collect,pack,make}
