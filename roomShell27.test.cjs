'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const pkg={exports:{}}
const bundle=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:[
  "export {createStructures} from './src/destruction26.js'",
  "export {opening27,sides27,wallParts27,wallBlocked27,partitionGone27,roomTrace27,void27} from './src/breach27.js'",
  "export {profile27,floorPlan27,rackSafe27} from './src/floorPlan27.js'",
  "export {ground} from './src/layout.js'",
  "export {inside27} from './src/cityIndex27.js'",
  "export {buildRoom27,interiorDisplay27} from './src/roomShell27.js'",
  "export {furnish27} from './src/roomProps27.js'",
  "export {Scene,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three'"
 ].join('\n')},
 bundle:true,platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary','.jpg':'empty','.png':'empty','.webp':'empty'},write:false
}).outputFiles[0]
new Function('module','require',bundle.text)(pkg,require)
const {createStructures,opening27,sides27,wallParts27,wallBlocked27,partitionGone27,roomTrace27,void27,profile27,floorPlan27,rackSafe27,
 ground,inside27,buildRoom27,interiorDisplay27,furnish27,Scene,Mesh,MeshBasicMaterial,
 DoubleSide,Raycaster,Vector3}=pkg.exports
const longest=edges=>edges.reduce((a,b)=>a.len>=b.len?a:b)
const at=(e,y=1.5,d=0,s=e.len/2)=>({x:e.x+e.u*s+e.nx*d,y,z:e.z+e.v*s+e.nz*d})
const doorAt=(e,s=0,d=0)=>({x:e.x+e.u*(e.len/2+s)-e.v*d,z:e.z+e.v*(e.len/2+s)+e.u*d})

const exhaustive=process.env.ALL_ROOMS27==='1'
const itemFor=(c,key)=>c.items[c.lookup.get(key)]
function damage(c,a,e=longest(sides27(a))){
 c.damage({item:a,point:at(e)},6)
 const plan=c.holes.get(a.id)
 assert(plan,'No opening on '+a.key)
 c.holes.delete(a.id) // One independent contact per lot. Keep memory bounded.
 return plan
}

function passage(plan){
 const {item:a,rooms:r}=plan
 for(const d of r.doors){
  assert(d.len>.82,'Door too narrow on '+a.key)
  for(const j of [-.5,.5]){
   const p=doorAt(d,j*d.len)
   assert(inside27(a.f,p.x,p.z),'Outside jamb on '+a.key)
  }
  // Sweep the same route used by both collision and walking. A clear
  // centre alone misses angled exterior walls and cabinets behind a door.
  for(let i=-4;i<=4;i++){
   const p=doorAt(d,0,i*.115)
   if(!inside27(a.f,p.x,p.z)||wallBlocked27(plan,p.x,p.z,.38))
     assert.fail('Blocked passage on '+a.key+' at '+JSON.stringify(p))
  }
 }
}

test('All enclosed lots have a stable layout, safe lamps, walkable doors and actual ground-floor solids',t=>{
 const c=createStructures(),open=[],prefab=[],empty={}
 let enclosed=0,doors=0,before=0,after=0
 for(const a of c.items)if(!a.kind){
  const plan=damage(c,a),r=plan.rooms,p=r.profile
  if(p.open||p.prefab){
   if(p.open)open.push(a.key)
   else prefab.push(a.key)
   assert.equal(r.solids.length,0)
   continue
  }
  enclosed++
  const n=r.sites.length+r.islands.length
  assert(n>0,'No layout on '+a.key)
  assert(r.lamps.length>0,'No lamp on '+a.key)
  for(const [x,z] of r.lamps)assert(inside27(a.f,x,z),'Lamp outside '+a.key)
  for(const site of r.sites)assert(inside27(a.f,site.cx,site.cz),'Furniture outside '+a.key)
  assert.equal(p.tops.length,p.floors+1)
  assert(p.tops.every((v,i)=>Number.isFinite(v)&&(!i||v>p.tops[i-1])))
  const q=at(longest(r.edges))
  assert(void27(plan,q.x,q.y,q.z)&&!wallBlocked27(plan,q.x,q.z,.34),'Blocked opening on '+a.key)
  let live=0
  for(const s of r.solids){
   if(s.furnishing)live++
   if(!(s.w>0&&s.h>0&&s.d>0&&s.base>=0&&s.top<=p.tops[1]&&Number.isFinite(s.a)
     &&inside27(a.f,s.x,s.z)&&wallBlocked27(plan,s.x,s.z,0)))
     assert.fail('Invalid collision volume on '+a.key)
  }
  assert(live>=r.slots.length&&live<=n,'Furnishing count on '+a.key)
  // The first opening can remove every floor prop in a tiny shed.
  // At least one shelf must still fit safely on a surviving wall.
  if(!live){
   empty[p.kind]=(empty[p.kind]||0)+1
   const lo=p.tops[0],hi=p.tops[1]-(p.floors===1?.115:.152)
   assert(hi-lo>=2.34&&r.racks.some(q=>rackSafe27(q,plan.cuts,lo,hi)),'Bare room on '+a.key)
  }
  before+=n;after+=live
  doors+=r.doors.length
  passage(plan)
 }
 assert.equal(enclosed,9218)
 assert.deepEqual(prefab,[1082292215])
 assert.equal(open.length,4)
 assert(doors>30000&&after>0&&after<before)
 t.diagnostic(JSON.stringify({enclosed,open,prefab,doors,before,after,noFloorFurniture:empty}))
})

const bothSides=new MeshBasicMaterial({side:DoubleSide})
function hits(g,p,d,max){
 const origin=new Vector3(p.x,p.y,p.z),dir=new Vector3(d.x,d.y,d.z)
 return new Raycaster(origin,dir,0,max).intersectObject(new Mesh(g,bothSides),false)
}
function finite(array,key){
 for(let i=0;i<array.length;i++)if(!Number.isFinite(array[i]))assert.fail('Non-finite room data on '+key)
}
function validateGeometry(plan,g){
 const {item:a,rooms:r}=plan,{profile:p}=r
 const {position,paint27:paint,tone27:tone}=g.attributes,index=g.getIndex()
 assert(g.isBufferGeometry&&position.count>0&&index.count>0&&index.count%3===0)
 assert.equal(paint.count,position.count)
 assert.equal(tone.count,position.count)
 assert.equal(paint.itemSize,4)
 assert.equal(tone.itemSize,4)
 assert(paint.normalized)
 finite(position.array,a.key);finite(tone.array,a.key)
 for(let i=0;i<index.count;i++)if(index.array[i]>=position.count)assert.fail('Invalid triangle on '+a.key)
 const {shade,storeys,furnished}=g.userData
 assert(shade.map.isDataTexture&&storeys.length)
 assert.equal(shade.grid.z,storeys.length)
 const {width,height,data}=shade.map.image
 assert(width>0&&height>0&&height%storeys.length===0&&data.length===width*height*4)
 if(p.prefab)return
 if(storeys.includes(0))assert(furnished>=r.solids.filter(s=>s.furnishing).length,'Missing furniture on '+a.key)
 if(!plan.earlier)assert(furnished>0,'Bare interior on '+a.key)
 let fixture=false
 for(let i=3;i<paint.array.length;i+=4)if(paint.array[i]===6){fixture=true;break}
 assert(fixture,'No lit fixture on '+a.key)
 const base=ground(a.x,a.z),stride=data.length/storeys.length
 for(const [i,f] of storeys.entries()){
  let lit=false
  for(let j=i*stride+1;j<(i+1)*stride;j+=4)if(data[j]){lit=true;break}
  assert(lit,'Unlit floor '+f+' on '+a.key)
  const y=p.tops[f]+(f?.021:0)
  // A triangle must support the lamp's point, including on concave wings.
  for(const section of plan.sections(f)){
   const lamps=section.rooms.lamps
   assert(lamps.length,'Missing fixture on '+a.key+' floor '+f)
   for(const [x,z] of exhaustive&&a.layers?lamps:[lamps[0]]){
    const elevation=ground(x,z),at=y+elevation
    const floor=hits(g,{x,y:at+.075,z},{x:0,y:-1,z:0},.15)
    // The separate gallery remains level. Street rooms retain a level slab
    // within the 4 cm dead band and follow the tessellated terrain on hills.
    assert(floor.some(q=>{
      const k=q.face.a*4,material=paint.array[k+3]
      const rgb=paint.array[k]*65536+paint.array[k+1]*256+paint.array[k+2]
      const slab=material===10&&rgb===0xb0855e||material===2&&rgb===0x948b7c||material===9&&rgb===0xb5a795
      return slab&&Math.abs(q.point.y-at)<.041
    }),'Missing local slab '+f+' on '+a.key+' at '+[x,z,at])
   }
  }
 }
}

function checkBuildings(t,all){
 const c=createStructures(),profiles={},props=new Set(),shapes={concave:0,sloped:0,multiLevel:0}
 let checked=0,triangles=0,groups=0,wallGroups=0
 function furnish(kind,seed,put,...args){
  let pieces=0
  furnish27(kind,seed,(...values)=>{pieces++;put(...values)},...args)
  assert(pieces>0,'No geometry for '+kind)
  props.add(kind)
 }
 for(const a of c.items)if(!a.kind){
  const p=profile27(a)
  if(p.open)continue
  if(!all&&profiles[p.kind]&&!p.prefab&&![397685200,380402587,-8976,-7553,'prestige','kiosk'].includes(a.key))continue
  const plan=damage(c,a),r=plan.rooms
  if(all){
   // Check without damage too. Missing partition parts can mask a bad door.
   passage({item:a,walls:wallParts27(a,[]),rooms:floorPlan27(a,r.edges)})
  }
  const turns=r.edges.map((e,i)=>{
   const q=r.edges[(i+1)%r.edges.length]
   return e.u*q.v-e.v*q.u
  })
  if(turns.some(v=>v>.02)&&turns.some(v=>v<-.02))shapes.concave++
  const heights=r.edges.map(e=>ground(e.x,e.z))
  if(Math.max(...heights)-Math.min(...heights)>1)shapes.sloped++
  if(p.floors>1)shapes.multiLevel++
  const g=buildRoom27(plan,furnish)
  try{
   assert(g.userData.storeys.includes(0))
   validateGeometry(plan,g)
   checked++
   profiles[p.kind]=(profiles[p.kind]||0)+1
   triangles+=g.getIndex().count/3
   groups+=g.userData.furnished
   if(g.userData.storeys.length===1)wallGroups+=g.userData.furnished-r.solids.filter(s=>s.furnishing).length
  }finally{g.dispose()}
 }
 assert(Object.values(shapes).every(Boolean))
 assert(Object.keys(profiles).length>=18&&props.size>=18)
 if(all)assert.equal(checked,9219)
 t.diagnostic(JSON.stringify({checked,profiles,shapes,props:[...props].sort(),triangles,groups,wallGroups}))
}

test('Three builds real furnished shells for houses, shops, public buildings, halls and sheds',t=>checkBuildings(t,false))
if(exhaustive)
 test('Every enclosed building builds a valid interior and leaves intact passages open',t=>checkBuildings(t,true))

test('Setbacks and separate upper wings keep their own floors and doorways',t=>{
 let buildings=0,levels=0,wings=0,doors=0,lamps=0,doorRays=0
 for(const a of createStructures().items)if(a.layers){
  const p=profile27(a),base=ground(a.x,a.z)
  buildings++
  for(let i=1;i<p.floors;i++){
   const volumes=a.layers.filter(q=>q.index===i)
   const e=longest(sides27(volumes[0])),plan=opening27(a,at(e,p.tops[i]+1.62))
   const g=buildRoom27(plan,furnish27),sections=plan.sections(i)
   try{
    assert(g.userData.storeys.includes(i))
    assert.equal(sections.length,volumes.length)
    assert.equal(g.userData.wings,g.userData.storeys.reduce((n,f)=>n+plan.sections(f).length,0))
    validateGeometry(plan,g)
    levels++;wings+=sections.length
    for(const {rooms:r} of sections){
     assert(r.sites.length>0)
     lamps+=r.lamps.length
     for(const [index,d] of r.doors.entries()){
      const origin={...doorAt(d,0,-.38),y:p.tops[i]+1.51},dir={x:-d.v,y:0,z:d.u}
      assert.equal(roomTrace27(plan,origin,dir,.76,inside27),undefined)
      if(exhaustive||index===0){
       origin.y+=ground(origin.x,origin.z)
       assert.equal(hits(g,origin,dir,.76).length,0,'Obstruction on '+a.key+' level '+i)
       doorRays++
      }
      doors++
     }
    }
   }finally{g.dispose()}
  }
 }
 assert(buildings>0&&wings>levels&&doors>0)
 t.diagnostic(JSON.stringify({buildings,levels,wings,doors,doorRays,lamps}))
})


test('Both faces of a damaged house agree with collision, the doorway, lintel and the next storey',()=>{
 const c=createStructures(),a=itemFor(c,397685200),e=sides27(a)[0]
 const plan=damage(c,a,e),{rooms:r}=plan,g=buildRoom27(plan,furnish27)
 const world=p=>({...p,y:p.y+ground(p.x,p.z)})
 try{
  for(const sign of [1,-1]){
   const dir={x:-e.nx*sign,y:0,z:-e.nz*sign}
   const ray=s=>hits(g,world(at(e,1.5,.55*sign,s)),dir,1.1)
   assert.equal(ray(e.len/2).length,0)
   assert(ray(2.31).length>0)
   const d=r.doors.find(d=>!partitionGone27(plan,d,0))
   const cross={x:-d.v*sign,y:0,z:d.u*sign}
   const from=y=>({...doorAt(d,0,-.38*sign),y})
   const check=y=>roomTrace27(plan,from(y),cross,.76,inside27)
   const lit=y=>hits(g,world(from(y)),cross,.76)
   assert.equal(check(1.5),undefined)
   assert.equal(lit(1.5).length,0)
   assert(check(2.48)&&lit(2.48).length>0)
   const slab=r.profile.tops[1]
   const above={...doorAt(d),y:slab+.4*sign}
   const vertical=roomTrace27(plan,above,{x:0,y:-sign,z:0},.8,inside27)
   assert(Math.abs(vertical.distance-.4)<.002&&vertical.normal.y===sign)
  }
 }finally{g.dispose()}
 const upper=at(e,r.profile.tops[1]+1.75)
 const both=opening27(a,upper,plan.point),two=buildRoom27(both,furnish27)
 try{
  assert.deepEqual(two.userData.storeys,[0,1])
  assert(two.userData.furnished>g.userData.furnished)
  assert.deepEqual(both.rooms.sites,r.sites)
  validateGeometry(both,two)
 }finally{two.dispose()}
})

test('Interior streaming reuses detail in the transition band, binds each atlas and releases old shells',()=>{
 const c=createStructures(),scene=new Scene(),display=interiorDisplay27(scene,furnish27)
 const a=itemFor(c,380402587),plan=damage(c,a),other=damage(c,itemFor(c,'prestige'))
 const market=damage(c,itemFor(c,397313711))
 const current=()=>display.live.get(a.key),retired=[]
 function watch(m){
  let mesh=0,atlas=0
  m.geometry.addEventListener('dispose',()=>mesh++)
  m.geometry.userData.shade.map.addEventListener('dispose',()=>atlas++)
  retired.push(()=>{assert.equal(mesh,1);assert.equal(atlas,1);assert.equal(m.parent,null)})
  return m
 }
 function verify(m){
  m.onBeforeRender()
  const u=m.material.uniforms,shade=m.geometry.userData.shade
  assert.equal(u.shadeMap27.value,shade.map)
  assert(u.grid27.value.equals(shade.grid)&&u.roomBounds.value.equals(shade.bounds))
  m.userData.plan.cuts.forEach((cut,i)=>{
   const v=u[i?'doorB':'doorA'].value
   assert.equal(v.x,cut.x);assert.equal(v.z,cut.z)
   assert(Math.abs(v.y-ground(cut.x,cut.z)-cut.y)<.001)
  })
 }
 const step=(metres,p=plan)=>display.step(new Map([[p,metres**2],[market,3],[other,21]]),.1)
 step(5)
 assert.equal(display.live.size,2)
 const near=watch(current()),second=watch(display.live.get(other.item.key))
 assert.equal(near.material,second.material)
 verify(near);verify(second);verify(near)
 step(50);assert.equal(current(),near)
 step(65)
 const far=watch(current())
 assert(far.userData.coarse&&far.geometry.getIndex().count<near.geometry.getIndex().count)
 assert.equal(far.userData.born,near.userData.born)
 step(50);assert.equal(current(),far)
 step(38)
 const back=watch(current())
 assert(!back.userData.coarse&&back!==near)
 assert.equal(back.userData.born,near.userData.born)
 const upper=at(longest(plan.rooms.edges),plan.rooms.profile.tops[1]+1.75)
 step(4,opening27(a,upper,plan.point))
 const next=watch(current())
 assert(next.userData.born>near.userData.born)
 assert.deepEqual(next.geometry.userData.storeys,[0,1])
 verify(next)
 display.step(new Map(),.1)
 assert.equal(display.live.size,0)
 for(const check of retired)check()
 near.material.dispose()
})

test('An in-flight room stays private until the exact authoritative hit, including the earlier contact',()=>{
 let calls=0
 const c=createStructures(),a=itemFor(c,397685200),e=sides27(a)[0]
 const display=interiorDisplay27(new Scene(),(...args)=>{calls++;furnish27(...args)})
 for(const pos of [.25,.75]){
   const orb={...at(e,1.45,2,e.len*pos),d:{x:-e.nx,y:0,z:-e.nz}}
   const before=c.hp[a.id],visible=display.live.get(a.key)
   const plan=c.preview(orb)
   assert.equal(plan.item,a)
   calls=0
   display.prepare(c,[orb],orb,0)
   assert.equal(calls,0)
   display.prepare(c,[orb],orb,Infinity)
   const predicted=calls
   assert(predicted>0)
   assert.equal(display.live.get(a.key),visible)
   assert.equal(c.hp[a.id],before)
   assert.equal(c.holes.get(a.id)?.code||0,plan.previous)
   c.damage({item:a,point:at(e,1.45,0,e.len*pos)},6)
   const confirmed=c.holes.get(a.id)
   display.step(new Map([[confirmed,4]]),.016)
   assert.equal(calls,predicted)
   const rendered=display.live.get(a.key)
   assert.equal(rendered.userData.plan,confirmed)
   const direct=buildRoom27(confirmed,furnish27)
   for(const k of ['position','paint27','tone27'])assert.deepEqual(rendered.geometry.attributes[k].array,direct.attributes[k].array)
   assert.deepEqual(rendered.geometry.index.array,direct.index.array)
   direct.dispose()
 }
 display.step(new Map(),.1)
})

test('Displaced, stale, coarse and cancelled predictions cannot reopen a wall or replace a different hit',()=>{
 for(const mode of ['miss','stale','coarse','cancel','history']){
   const c=createStructures(),a=itemFor(c,397685200),e=sides27(a)[0]
   let calls=0
   const display=interiorDisplay27(new Scene(),(...args)=>{calls++;furnish27(...args)})
   // The centre now has an actual pane. Predict a breach on solid wall.
   const orb={...at(e,1.4,2,e.len*.45),d:{x:-e.nx,y:0,z:-e.nz}}
   assert.equal(c.preview({...orb,...at(e,1.4,2)}),undefined)
   assert(c.preview(orb))
   display.prepare(c,[orb],orb,Infinity)
   assert(calls>0)
   if(mode==='stale'){
     display.step(new Map(),.25)
     display.prepare(c,[],orb)
   }
   if(mode==='cancel')display.cancel()
   if(mode==='history')c.damage({item:a,point:at(e,1.4,0,e.len*.1)},6)
   calls=0
   c.damage({item:a,point:at(e,mode==='miss'?2.7:1.4,0,e.len*.45)},6)
   const plan=c.holes.get(a.id)
   display.step(new Map([[plan,mode==='coarse'?66**2:4]]),.016)
   const mesh=display.live.get(a.key)
   assert.equal(mesh.userData.plan,plan)
   assert(calls>0||mesh.userData.coarse)
   assert.equal(mesh.userData.coarse,mode==='coarse')
   display.step(new Map(),.1)
 }
})


// Regression cases from the street geometry. The contact is quantized
// by the normal city API, just as for a late join or a local player.
test('Uphill and downhill entries align the local floor, cut lining and both directions of travel',t=>{
 const c=createStructures()
 let edges=0,rays=0
 for(const [key,index,fraction] of [
   [397308932,0,.2],[-1869,8,.8],[-4228,5,.8],[-3819,2,.8],
   [397317277,1,.5],[-1661,0,.5],[397317276,16,.5]
 ]){
   const a=itemFor(c,key),e=sides27(a)[index],distance=e.len*fraction
   c.damage({item:a,point:at(e,1.5,0,distance)},6)
   const plan=c.holes.get(a.id),cut=plan.cuts[0],elevation=ground(cut.x,cut.z)
   const g=buildRoom27(plan,furnish27)
   try{
     const {position,paint27}=g.attributes
     for(const depth of key===-1661?[.72,1.5,2.5,3.5]:[.72]){
       const p=at(e,0,-depth,distance)
       const local=ground(p.x,p.z),floor=local+plan.rooms.profile.tops[0]
       if(key===-1661&&depth===3.5){
         const center=ground(a.x,a.z)
         assert(Math.abs(elevation-center)<.04&&Math.abs(local-center)>.19)
       }
       const support=hits(g,{...p,y:floor+.08},{x:0,y:-1,z:0},.16)
       assert(support.some(h=>{
         const k=4*h.face.a,tag=paint27.array[k+3]
         const rgb=(paint27.array[k]<<16)|(paint27.array[k+1]<<8)|paint27.array[k+2]
         return Math.abs(h.point.y-floor)<.03&&(
           tag===10&&rgb===0xb0855e||tag===2&&rgb===0x948b7c||tag===9&&rgb===0xb5a795)
       }),'No local floor '+key+' at '+depth)
     }
     for(const sign of [-1,1]){
       const p=at(e,elevation+1.68,.55*sign,distance)
       const d={x:-e.nx*sign,y:0,z:-e.nz*sign}
       assert.equal(hits(g,p,d,1.1).length,0,'Eye hits lining at '+key)
       rays++
     }
     for(const side of [-.42,0,.42])for(const d of [.45,.23,0,-.24,-.46]){
       const p=at(e,0,d,distance+side)
       assert(!wallBlocked27(plan,p.x,p.z,.376),'Blocked entry at '+key)
     }
     const row=cut.rows.find(v=>v.base<1.68&&v.top>=1.68)
     let count=0
     // Test the leaf itself. A ragged trim triangle can conceal a hole
     // whose aperture was cut at the wrong elevation on a steep return.
     for(const segment of plan.walls){
       if(Math.abs(segment.base-row.base)>.001||Math.abs(segment.top-row.top)>.001)continue
       if(Math.hypot(segment.edge.x-e.x,segment.edge.z-e.z)>.001)continue
       const s=segment.from>.02?segment.from:segment.to
       if(s<.02||s>e.len-.02)continue
       const p=at(e,0,-.239,s)
       let low=false,high=false
       for(let j=0;j<position.count;j++){
         if(paint27.array[4*j+3]!==0)continue
         if(Math.abs(position.getX(j)-p.x)>.001||Math.abs(position.getZ(j)-p.z)>.001)continue
         const h=position.getY(j)-elevation
         if(Math.abs(h-row.base)<.002)low=true
         if(Math.abs(h-row.top)<.002)high=true
       }
       assert(low&&high,'Misaligned inner leaf on '+key+' at '+s)
       count++
     }
     assert(count>0,'No measurable aperture edge on '+key)
     edges+=count
   }finally{g.dispose()}
 }
 t.diagnostic(JSON.stringify({rays,edges}))
})
test('A sloping storage bay gets a level support while the isolated visit remains flat',()=>{
 const c=createStructures(),a=itemFor(c,-3819),edges=sides27(a),r=floorPlan27(a,edges)
 const atSite=r.sites[0]
 const far=edges.map(e=>at(e)).sort((p,q)=>Math.hypot(q.x-atSite.x,q.z-atSite.z)-Math.hypot(p.x-atSite.x,p.z-atSite.z))[0]
 c.damage({item:a,point:far},6)
 const plan=c.holes.get(a.id),g=buildRoom27(plan,furnish27)
 try{
  const {position,paint27}=g.attributes
  const caps=[]
  for(let i=0;i<position.count;i++){
   const k=4*i,paint=paint27.array
   if(paint[k]===0x90&&paint[k+1]===0x71&&paint[k+2]===0x58&&paint[k+3]===1)caps.push(i)
  }
  assert(caps.length>=4&&caps.length%4===0)
  let slope=0
  for(let i=0;i<caps.length;i+=4){
   const v=caps.slice(i,i+4),y=v.map(j=>position.getY(j)),h=v.map(j=>ground(position.getX(j),position.getZ(j)))
   assert(Math.max(...y)-Math.min(...y)<.0002)
   slope=Math.max(slope,Math.max(...h)-Math.min(...h))
   const solids=plan.rooms.solids.filter(q=>q.furnishing)
   assert(solids.some(q=>v.every(j=>{
     const x=position.getX(j)-q.x,z=position.getZ(j)-q.z
     return Math.abs(q.edge.u*x+q.edge.v*z)<=q.w*.5+.001&&Math.abs(q.edge.v*x-q.edge.u*z)<=q.d*.5+.001
   })),'Riser extends beyond existing furniture')
  }
  assert(slope>.2)
 }finally{g.dispose()}
 const visit={item:a,visit:{floor:0},rooms:r,cuts:[],point:a,sections:()=>[{volume:a,rooms:r,walls:wallParts27(a,[])}]}
 const gallery=buildRoom27(visit,furnish27)
 try{
   const level=ground(a.x,a.z)+r.profile.tops[0]
   for(let i=0;i<edges.length;i++)assert(Math.abs(gallery.attributes.position.getY(i)-level)<.0001)
 }finally{gallery.dispose()}
})
