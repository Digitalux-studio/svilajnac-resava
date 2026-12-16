'use strict'
// Set ALL_ROOMS28=1 for the full town. Normally cover all edited rooms,
// split wings, tight stairwells and a sample of untouched small buildings.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {scan,roomModule}=require('./roomGraph28.cjs')
const edits=require('./data/roomAccess28.json')
const m=roomModule(),{items,lookup}=m.town27()
const all=process.env.ALL_ROOMS28==='1'
const selected=new Set(Object.keys(edits).map(id=>id>>8))
const extra=[397685200,-6652,-6777,397317276,397369133,'dome','prestige',
  397308933,397315568,-3557,-4425,-2285,-7700,-8255,-10712]
for(const key of extra)selected.add(lookup.get(key))

test('Keep the original entrance-facing flight and both furnished floors at Vračarska 14',()=>{
 const a=items[lookup.get(397685200)],p=m.layout28(a)
 const bytes=fs.readFileSync(require.resolve('./data/stairs28.bin'))
 const records=[]
 for(let i=0;i<bytes.length;i+=16){
   if(bytes.readUInt16LE(i)===a.id)records.push(bytes.subarray(i,i+16).toString('hex'))
 }
 assert.deepEqual(records,['9901000000717176d80005013bffd716'])
 for(const f of [0,1]){
   assert.equal(m.access28(a.id,f,0),undefined)
   const r=p.sections(f)[0].rooms
   assert.deepEqual([r.sites.length,r.islands.length,r.doors.length,r.partitions.length],[7,3,3,6+f])
 }
})

test('Keep furnishings, curtain clearance and indexed facade openings when correcting a room',t=>{
 let fixed=0,sites=0,shades=0,windows=0
 for(const [id,ops] of Object.entries(edits)){
   const a=items[id>>8],f=(id>>4)&15,wing=id&15,p=m.layout28(a)
   assert.deepEqual(m.access28(a.id,f,wing),ops)
   const corrected=p.sections(f)[wing]
   const before=m.roomSection28(p,corrected.volume,f,wing,null)
   assert.ok(scan(m,p,before,f,.067).fails,'Redundant correction at '+[a.key,f,wing])
   const r=corrected.rooms,was=before.rooms
   assert.deepEqual(r.sites.map(s=>s.index),was.sites.map(s=>s.index))
   assert.deepEqual(r.islands,was.islands)
   assert.ok(Number.isInteger(corrected.shadeCount28))
   assert.equal(corrected.shadeCount28,before.shadeCount28)
   assert.deepEqual(corrected.windowCuts,before.windowCuts)
   for(const q of corrected.windowCuts){
     assert.equal(q.frame28.floor,f)
     assert.equal(q.frame28.wing,wing)
     assert.equal(q.removed28,false)
   }
   shades+=corrected.shadeCount28;windows+=corrected.windowCuts.length
   for(const s of r.sites){
     assert.equal(m.contents27(r,s.index,f),m.contents27(was,s.index,f))
     if(!s.fromWall)assert.ok(r.partitions.includes(s.anchor),'Detached furnishing '+[id,s.index])
     assert.ok(s.scale>0&&s.scale<=r.catalog28[s.index].scale)
   }
   fixed++;sites+=r.sites.length
 }
 assert.ok(fixed&&shades&&windows)
 t.diagnostic(fixed+' edited sections, '+sites+' furnishings, '+shades+' shade locations, '+windows+' windows retained')
})

// The flood fill proposes a path. Replay its edges with the same capsule,
// step subdivisions and wing rules as the host. Mark each verified branch
// once, because paths leading to different doors share long corridors.
function replay(g){
 const {plan,part,f,crossings,landings,links,idx,grid,parent,px,pz}=g
 const state={id:plan.item.id,floor:f,wing:part.wing,height:part.lo,onStair:false}
 const host=plan.damage?{holes:new Map([[plan.item.id,plan.damage]])}:null
 function pass(a,b){
   const s=m.passage28(host,plan.item,a,b,state,0,plan)
   return s&&s.floor===f&&s.wing===part.wing&&!s.onStair&&s.height===part.lo
 }
 const cell=k=>({x:px(k),z:pz(k)})
 function trace(q){
   const i=idx(q.x,q.z)
   let k=i
   if(grid[k]!==1||!pass(q,cell(k))){
     const step=links.find(d=>grid[i+d]===1&&pass(q,cell(i+d)))
     if(!step)return false
     k+=step
   }
   while(parent[k]>0){
     const next=k-links[parent[k]-1]
     if(!pass(cell(k),cell(next)))return false
     parent[k]*=-1
     k=next
   }
   return true
 }
 for(const q of landings)if(!trace(q))return 'landing'
 for(const s of part.going)if(!trace(s.start))return 'stair'
 for(const {d,x,z} of crossings){
   const left={x:x+.39*d.v,z:z-.39*d.u},right={x:x-.39*d.v,z:z+.39*d.u}
   if(!trace({x,z})||!pass(left,right)||!pass(right,left))return 'door '+[x,z]
 }
}

test('Reach every room, stair landing and both sides of each interior doorway',t=>{
 let buildings=0,sections=0,doors=0,flights=0,cells=0,refined=0
 const errors=[]
 for(const a of items){
   if(a.kind||!all&&!selected.has(a.id)&&a.id%173)continue
   const plan=m.layout28(a)
   if(!plan)continue
   buildings++
   for(let f=0;f<plan.profile.floors;f++)for(const part of plan.sections(f)){
     let reason
     // Refine near diagonal corners where two legal centres might have
     // a blocked midpoint, or the first grid misses a narrow turn.
     for(const pitch of [.067,.047,.035]){
       const g=scan(m,plan,part,f,pitch,true)
       cells+=g.n
       reason=g.fails?[g.isolated.length+' islands',g.doorErrors.length+' doors',g.misplaced+' landings'].join(', '):replay(g)
       if(!reason)break
       refined++
     }
     if(reason)errors.push([a.key,f,part.wing,reason].join(' / '))
     sections++;doors+=part.rooms.doors.length;flights+=part.going.length
   }
 }
 t.diagnostic([buildings+' buildings',sections+' sections',doors+' doors',flights+' flights',
   cells+' cell samples',refined+' refinements'].join(', '))
 assert.equal(errors.length,0,errors.slice(0,20).join('\n'))
 if(all){
   assert.deepEqual([buildings,sections,flights,doors],[9218,11910,2693,54600])
 }
})

test('A lost wall or cabinet cannot reassign another room’s doorway or furnishings',t=>{
 let openings=0
 for(const [id,ops] of Object.entries(edits)){
   const a=items[id>>8],f=(id>>4)&15,wing=id&15,p=m.layout28(a)
   const good=p.sections(f)[wing],base=p.base28.get(good.volume)
   const saved=new Map(good.rooms.sites.map(s=>[s.index,s]))
   for(const [op,index,cm] of ops){
     const e=op===3?base.sites[index]:op===0?base.doors[index]:base.partitions[index]
     const offset=op===3?0:op===0?e.len*.5:cm*.01
     const q={x:e.x+offset*e.u,z:e.z+offset*e.v,y:good.lo+1.1}
     const damage=m.opening27(a,q),changed=m.layout28(a,damage)
     const part=changed.sections(f)[wing],r=part.rooms
     for(const s of r.sites){
       const old=saved.get(s.index)
       assert.ok(old,'Unexpected furnishing after damage '+[a.key,f,wing,s.index])
       assert.deepEqual([s.x,s.z,s.scale],[old.x,old.z,old.scale])
       assert.equal(m.contents27(r,s.index,f),m.contents27(good.rooms,s.index,f))
       if(!s.fromWall)assert.ok(r.partitions.includes(s.anchor))
     }
     assert.ok(r.doors.every(d=>good.rooms.doors.some(b=>b.x===d.x&&b.z===d.z&&b.len===d.len)))
     assert.ok(!r.doors.some(d=>Math.hypot(d.x-q.x,d.z-q.z)<.2))
     let reason
     for(const pitch of [.067,.047,.035]){
       const g=scan(m,changed,part,f,pitch,true)
       reason=g.misplaced||g.doorErrors.length||replay(g)
       if(!reason)break
     }
     assert.ok(!reason,'Damaged room '+[a.key,f,wing,reason])
     openings++
   }
 }
 t.diagnostic(openings+' local breaches across '+Object.keys(edits).length+' edited floor sections')
})
