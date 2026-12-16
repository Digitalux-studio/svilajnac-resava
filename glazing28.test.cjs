'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {items,hero:a,get,windows28,panes28,paneAt28,windowRecords28,roofWindows28,otherGlass28,replaced28,
 panelHit28,entrances28,layout28,passage28,createStructures,createMatch,droneSpace,blocks,
 Game,initPhysics,walkDisplay28,glassView28,exterior28,T}=require('./walkFixture28.cjs')
const all=process.env.ALL_WINDOWS28==='1'
const plan=layout28(a),height=plan.profile.tops[1]+.021
const frame=plan.sections(1)[0].windowCuts.find(q=>q.frame28.count===2&&q.x<345&&q.z<665).frame28
const [left,right]=panes28(a).slice(frame.first,frame.first+2)
const at=(p,t,y=(p.high+p.low)*.5)=>({x:p.x+p.nx*t,y:y+(p.ny||0)*t,z:p.z+p.nz*t})
const dir=(q,k=1)=>({x:k*q.nx,y:k*(q.ny||0),z:k*q.nz})
const upstairs=()=>({id:a.id,floor:1,wing:0,height,onStair:false})
const centre=(w,sign=1)=>[at(w,.42*sign),dir(w,-sign),.84]
const actors=[{id:0,team:0},{id:1,team:1}]
const ray=(p,q)=>{
 const v=[q.x-p.x,q.y-p.y,q.z-p.z],n=Math.hypot(...v)
 return v.map(x=>x/n)
}
test('all exterior sources map to a physical window, an existing frame or a replaced entrance',t=>{
 const city=createStructures()
 let lots=0,sources=0,notches=0,paired=0,count=0,roofs=0,hidden=0,checked=0
 for(const b of items){
   if(b.kind||!all&&b.id%83&&![a.key,'church','museum',397317276,397369133,'dome',1082292215,398033592,1097238028].includes(b.key))continue
   const records=windowRecords28(b),skylights=roofWindows28(b)
   const frames=windows28(b),panes=panes28(b),other=otherGlass28(b)
   if(entrances28(b).length){assert(panes.length>0,String(b.key));lots++}
   const mapped=new Set()
   // Records and fitted glass have independent LRU lifetimes.
   const mark=r=>JSON.stringify(r)
   for(const q of frames)if(q.model)mapped.add(mark(q.model))
   for(const old of replaced28(b)){
     assert(!mapped.has(mark(old.model)))
     if(old.door){assert(entrances28(b).includes(old.door));notches++}
     else {assert(frames.includes(old.frame));paired++}
     mapped.add(mark(old.model))
   }
   for(const model of records)assert(mapped.has(mark(model)),String(b.key))
   for(const model of skylights)assert(mapped.has(mark(model)),String(b.key))
   sources+=records.length;roofs+=skylights.length
   for(const pane of panes){
     const h=pane.y??(pane.low+pane.high)*.5
     assert(Number.isFinite(h+pane.x+pane.z+pane.width)&&pane.width>.04)
     assert.equal(panes[pane.slot],pane)
     if(!pane.panel28)assert.equal(paneAt28(b,pane.x,h,pane.z),pane.slot)
     else {
       const hit=panelHit28(b,other,at(pane,.025,h),dir(pane,-1),.05,city.glass)
       assert.equal(hit?.pane28,pane.slot,'projected pane '+b.key+' / '+pane.slot)
     }
     count++
     const before=checked
     for(const s of [-1,1]){
       const hit=city.trace(at(pane,.029*s,h),dir(pane,-s),.058)
       // Touching parcels can share the exact same wall. The nearer
       // neighbour still blocks a ray and cannot be made transparent.
       if(hit&&hit.item!==b&&hit.distance<=.02901){hidden++;continue}
       assert.equal(hit?.item,b,'surface '+b.key+' / '+pane.slot)
       assert.equal(hit.pane28,pane.slot,'pane '+b.key+' / '+pane.slot)
       checked++
     }
     assert(checked>before,'inaccessible from both sides '+b.key+' / '+pane.slot)
   }
 }
 assert.equal(checked+hidden,2*count)
 if(all){assert.equal(lots,9218);assert.equal(roofs,273);assert(count>160000&&sources>128000)}
 t.diagnostic(JSON.stringify({lots,sources,paired,notches,count,roofs,checked,hidden}))
})
test('broken glass leaves no collision surface in the pane plane, even on a roof or a shared wall',t=>{
 const city=createStructures()
 let count=0,clear=0,neighbor=0
 for(const b of items){
   if(b.kind||!all&&b.id%83&&![a.key,'museum',397301336,397304905,397317276,397369133,'dome',1082292215,398033592].includes(b.key))continue
   for(const pane of panes28(b)){
     city.glass.break(b.id,pane.slot,true)
     assert(city.glass.has(b.id,pane.slot))
     count++
     // Sample the pane itself. A deeper test may correctly strike a
     // partition, a window seat, or the far side of a projecting frame.
     for(const s of [-1,1]){
       const hit=city.trace(at(pane,.003*s,pane.y??(pane.low+pane.high)*.5),dir(pane,-s),.006)
       if(!hit){clear++;continue}
       assert.notEqual(hit.item.id,b.id,'residual glass '+b.key+' / '+pane.slot)
       neighbor++
     }
   }
 }
 assert.equal(city.glass.size,count)
 if(all)assert.equal(count,174810)
 assert.equal(clear+neighbor,2*count)
 t.diagnostic(count+' broken panes, '+clear+' open centre traces, '+neighbor+' adjacent parcel surfaces')
})
test('a party wall keeps its far face after the near glass breaks, independent of grid order',()=>{
 const city=createStructures(),first=get(397301336),second=get(397304905)
 const p=panes28(first)[243],q=panes28(second)[12]
 const h=(p.low+p.high)*.5
 const run=sign=>city.trace(at(p,-.029*sign,h),dir(p,sign),.058)
 for(const [sign,item,slot] of [[1,first,p.slot],[-1,second,q.slot]]){
   const hit=run(sign)
   assert.equal(hit.item,item)
   assert.equal(hit.pane28,slot)
 }
 const hit=run(1)
 city.damage({...hit,point:p},0)
 assert(city.glass.has(first.id,p.slot))
 assert(!city.glass.has(second.id,q.slot))
 for(const sign of [1,-1]){
   const far=run(sign)
   assert.equal(far?.item,second)
   assert.equal(far.pane28,q.slot)
 }
 const bare=panes28(first)[238],edge=city.trace(at(bare,-.029),dir(bare),.058)
 assert.equal(edge?.item,first)
 assert.equal(edge.pane28,bare.slot)
 city.damage({...edge,point:bare},0)
 const wall=city.trace(at(bare,-.029),dir(bare),.058)
 assert.equal(wall?.item,second)
 assert.equal(wall.pane28,undefined)
})
test('one leaf breaks from either side, not the sill, centre bar or structure',()=>{
 for(const s of [1,-1]){
   const c=createStructures(),p=at(left,-1.61,height+1.68)
   c.occupants.set(p,upstairs(),plan)
   const hit=c.trace(...centre(left,s))
   assert.equal(hit.item,a);assert.equal(hit.pane28,left.slot)
   assert.equal(c.damage({...hit,point:left},0),false)
   assert.equal(c.hp[a.id],100)
   assert.equal(c.glass.size,1)
   assert.equal(c.holes.has(a.id),false)
   for(const sign of [-1,1]){
     assert.equal(c.trace(...centre(left,sign)),null)
     assert.equal(c.trace(...centre(right,sign)).pane28,right.slot)
     const bar=c.trace(...centre(frame,sign))
     assert.equal(bar.item,a);assert.equal(bar.pane28,undefined)
     const sill=c.trace(at(left,.37*sign,left.low-.2),dir(left,-sign),.75)
     assert.equal(sill.item,a);assert.equal(sill.pane28,undefined)
   }
   assert.equal(passage28(c,a,p,at(left,.7),upstairs(),.005,plan),false)
   const guest=createStructures()
   assert(guest.restore(c.snapshot(),true))
   assert(guest.glass.has(a.id,left.slot))
   assert(!guest.glass.has(a.id,right.slot))
   assert.equal(guest.trace(...centre(left)),null)
   assert.equal(createStructures().trace(...centre(left)).pane28,left.slot)
 }
})
test('Rapier street hull stays intact for movement while an indoor game effect reaches the street',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{})
 try{
   const door=plan.doors28[0],approach=at(door,2,1.68)
   g.reset('disaster',{eye:[approach.x,approach.z,door.x,door.z,1.68]})
   assert(!g.driving)
   const city=g.disaster.structures,p=g.p
   Object.assign(p,at(left,-1.61,height+1.68),{angle:Math.atan2(-left.nx,-left.nz),pitch:0})
   g.walk28.restore(upstairs());g.solids.sync(p.x,p.z);g.syncPlayer();g.world.step()
   g.touchAim=false
   const v=dir(left)
   assert.equal(city.occupants.count,1)
   assert(Math.abs(g.sight28(p,v,2.9)-1.61)<.01)
   const raw=g.ray(p,v,2.9)
   assert(raw<2)
   g.tap=true;g.tick(1/60)
   assert.equal(g.fired,1)
   assert(city.glass.has(a.id,left.slot))
   assert.equal(g.sight28(p,v,2.9),2.9)
   assert.equal(g.ray(p,v,2.9),raw)
   assert(city.blocked(p.x,p.z))
   assert(!g.disaster.air.clear(p.x,p.z))
   assert.equal(g.walk28.inside.floor,1)
 }finally{g.world.free()}
})
test('real room rules exchange events across a broken upper window, with the same floor and no damage to the house',()=>{
 const air=droneSpace({solids:{grid:blocks()}})
 const m=createMatch({players:actors,air,cars:[],fill:false}),city=m.structures
 const [local,peer]=m.people.values()
 Object.assign(local,at(left,-1.61,1.68+height),{room28:upstairs(),immune:0})
 Object.assign(peer,at(left,10,1.68),{immune:0})
 const send=(u,v)=>m.input(u.id,{t:'move',life:u.life,a:0,c:-1,x:u.x,y:u.y,z:u.z,b:u.room28?.id,active:true,fire:v?ray(u,v):undefined})
 send(local);send(peer)
 assert(!local.correct28&&!peer.correct28)
 assert.equal(city.occupants.count,1)
 const start=peer.shield
 send(local,peer)
 const first=m.snapshot()
 assert.equal(first.fx.at(-1)[8],-2)
 assert(city.glass.has(a.id,left.slot))
 assert.equal(peer.shield,start)
 assert.equal(city.hp[a.id],100)
 m.step(.27);send(local,peer)
 assert(peer.shield<start)
 const remaining=local.shield
 m.step(.27);send(peer,local)
 assert(local.shield<remaining)
 assert.equal(local.room28.floor,1)
 assert.equal(city.glass.size,1)
 assert.equal(city.hp[a.id],100)
 assert(!local.correct28)
})
test('one transparent batch covers the active house and a visitor and restores clean state between rooms',()=>{
 const scene=new T.Scene(),view=glassView28(scene),city=createStructures()
 const g={p:at(left,-1),disaster:{structures:city}},v=exterior28(plan),guests=new Map()
 const draw=()=>view.step(g,1/60,false,v,guests)
 draw()
 const buf=view.mesh.geometry.attributes.position.data
 assert.equal(view.count,panes28(a).length)
 assert.equal(view.mesh.geometry.drawRange.count,view.count*6)
 assert(view.mesh.material.transparent&&view.mesh.material.forceSinglePass)
 const rev=buf.version
 draw();assert.equal(buf.version,rev)
 city.glass.break(a.id,left.slot,true)
 draw();assert(buf.version>rev)
 assert.equal(scene.children.filter(q=>q.visible).length,1,'silent history')
 const versions=buf.version
 draw();assert.equal(buf.version,versions)
 const outside=exterior28(layout28(get(397317276)))
 guests.set(outside.item.id,outside)
 draw();assert.equal(view.count,panes28(a).length+panes28(outside.item).length)
 g.disaster=null;guests.clear();draw()
 assert.equal(view.count,panes28(a).length)
 view.step(g,0,true,null,guests)
 assert.equal(view.count,0);assert.equal(view.mesh.visible,false)
 view.dispose();assert.equal(scene.children.length,0)
})
test('the light in a hinged entrance rotates with the leaf, breaks alone and never replaces the door collision',async()=>{
 await initPhysics()
 const scene=new T.Scene(),r=walkDisplay28(scene),c=createStructures()
 const d=entrances28(a)[0],pane=panes28(a).find(q=>q.door28===d)
 assert(pane)
 const g=new Game(blocks(),()=>{})
 try{
   g.reset('walk')
   const angle=Math.atan2(d.nx,d.nz)
   Object.assign(g.p,at(d,4.35,1.68),{angle})
   g.mode='disaster';g.disaster={online:true,actors:[],structures:c}
   const draw=()=>r.step(g,1/60,g.t,false,true)
   draw()
   const buf=r.glass.mesh.geometry.attributes.position.data,original=buf.array.slice()
   const matrix=new T.Matrix4(),v=new T.Vector3(),ray=new T.Raycaster()
   const glassIndex=original.findIndex((v,k)=>k%36===7&&v===3)-7
   assert(glassIndex>=0)
   const hit=c.trace(...centre(pane))
   assert.equal(hit.pane28,pane.slot)
   assert.equal(c.trace(at(d,.31,1.12),dir(d,-1),.63).pane28,undefined)
   const check=()=>{
     let ix=-1
     for(let i=0;i<r.gates.leaves.count;i++){
       r.gates.leaves.getMatrixAt(i,matrix)
       v.set(.5,0,0).applyMatrix4(matrix)
       if(Math.hypot(v.x-d.x,v.z-d.z)<1.7){ix=i;break}
     }
     assert(ix>=0)
     const centre=new T.Vector3()
     for(let j=0;j<4;j++){
       const corner=new T.Vector3().fromArray(buf.array,glassIndex+j*9)
       centre.addScaledVector(corner,.25)
       const expected=new T.Vector3(j&1?.7535:.2325,j&2?.841:.561,0).applyMatrix4(matrix)
       assert(expected.distanceTo(corner)<.00018)
     }
     const normal=new T.Vector3(0,0,1).transformDirection(matrix)
     ray.set(centre.addScaledVector(normal,.26),normal.negate());ray.far=.52
     assert.equal(ray.intersectObject(r.gates.leaves).length,0,'no timber in the glass opening')
   }
   check()
   buf.clearUpdateRanges()
   Object.assign(g.p,at(d,2.8,1.68))
   draw()
   assert(r.gates.amount>0&&r.gates.amount<1)
   assert.deepEqual(buf.updateRanges,[{start:glassIndex,count:36}])
   check()
   for(let i=0;i<buf.array.length;i++)if(i<glassIndex||i>=glassIndex+36)assert.equal(buf.array[i],original[i])
   // The swept doorway is open for another visitor as well.
   assert.equal(c.trace(...centre(pane)),null)
   // Cast through the actual rendered leaf at several intermediate
   // angles as well as fully open. Nothing hinges on frame rate.
   let bent
   for(const metres of [3.42,3.25,3,2.8,2.34,1.71]){
     Object.assign(g.p,at(d,metres,1.68))
     draw();check()
     const pos=buf.array,x=(pos[glassIndex]+pos[glassIndex+9])*.5,z=(pos[glassIndex+2]+pos[glassIndex+11])*.5
     bent={...pane,x,z,nx:pos[glassIndex+5],nz:pos[glassIndex+6]}
     for(const sign of [1,-1]){
       const crossed=c.trace(...centre(bent,sign))
       assert.equal(crossed?.pane28,pane.slot,'rotated '+metres+' / '+sign)
       assert(Math.abs(crossed.distance-.42)<.0002)
     }
   }
   assert.equal(r.gates.amount,1)
   Object.assign(g.p,at(d,4.35,1.68))
   for(let i=0;i<90;i++)draw()
   check()
   assert.equal(r.gates.amount,0)
   assert.equal(c.trace(...centre(pane)).pane28,pane.slot)
   c.damage({...hit,point:pane},0)
   draw()
   assert.equal(buf.array[glassIndex+7],1)
   assert.equal(c.hp[a.id],100)
   assert.equal(c.trace(...centre(pane)),null)
   assert.equal(c.trace(at(d,.31,1.12),dir(d,-1),.63).item,a)
   assert.equal(c.glass.size,1)
   Object.assign(g.p,at(d,1.71,1.68))
   draw();check()
   for(const sign of [1,-1])assert.equal(c.trace(...centre(bent,sign)),null)
   assert.equal(c.trace(at(bent,.18,1.03),dir(bent,-1),.36).item,a)
 }finally{g.world.free()}
})
test('the intact and broken street substitutes stay inside the same timber rebate',()=>{
 const pane=panes28(a).find(w=>w.door28),c=createStructures()
 const view=glassView28(new T.Scene()),guests=new Map()
 const g={p:at(pane,20),disaster:{structures:c}}
 const gates={local:[{id:a.id,door:pane.door28,backing:pane}]}
 const check=mode=>{
   view.step(g,1/60,false,null,guests,gates)
   assert.equal(view.count,1)
   const pos=view.mesh.geometry.attributes.position.data.array
   assert.equal(pos[7],mode)
   for(let j=0;j<4;j++){
     const depth=(pos[j*9]-pane.x)*pane.nx+(pos[j*9+2]-pane.z)*pane.nz
     assert(depth>.08&&depth<.114)
   }
   return pos.slice(0,3)
 }
 const light=check(4)
 c.glass.break(a.id,pane.slot,true)
 assert.deepEqual(check(2),light)
 view.dispose()
})
test('a broken light cannot float across a later structural opening when the player walks away',()=>{
 for(const pane of [panes28(a).find(w=>w.door28),panes28(a)[0]]){
   const c=createStructures(),view=glassView28(new T.Scene())
   const g={p:at(pane,5),disaster:{structures:c}}
   c.glass.break(a.id,pane.slot,true)
   const draw=front=>view.step(g,1/60,false,front,new Map())
   draw(null)
   assert.equal(view.count,1)
   c.damage({item:a,point:at(pane,0)},5)
   assert(c.hp[a.id]>0)
   draw(null)
   assert.equal(view.count,0)
   const face=exterior28(layout28(a,c.holes.get(a.id)))
   assert(face.cuts.find(q=>q.frame28?.first===pane.slot).removed28)
   draw(face);draw(null)
   assert.equal(view.count,0)
   view.dispose()
 }
})
test('before first network frame the house is visible even though the city state has not arrived',async()=>{
 await initPhysics()
 const g=new Game(blocks(),()=>{}),w=walkDisplay28(new T.Scene())
 try{
   g.reset('walk')
   const door=plan.doors28[0],p=at(door,2,1.68)
   g.visit({eye:[p.x,p.z,door.x,door.z,1.68]})
   g.mode='online';g.disaster={online:true,actors:[],structures:null}
   w.step(g,.02,g.t,false,true)
   assert.equal(w.plan?.item,a)
   assert(w.glass.count>0)
   g.disaster.structures=createStructures()
   w.step(g,.02,g.t,false,true)
   assert.equal(w.guests.faces.size,0)
 }finally{g.world.free()}
})
