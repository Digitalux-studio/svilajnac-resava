'use strict'
// Run after makeStairs28.cjs. Work from the unedited sections every time,
// even when checking or rebuilding an existing roomAccess28.json.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {scan,roomModule}=require('./roomGraph28.cjs')
const m=roomModule()
const {items}=m.town27()
const {min,max,abs,round,ceil}=Math
const pitch=.067
const editsById={},failures=[],stats={}
let trials=0,sections=0,changed=0
const number=(k,d=1)=>stats[k]=(stats[k]||0)+d
const weight=g=>g.misplaced*50+g.doorErrors.length*2+g.isolated.reduce((a,q)=>a+1+min(q.area,20),0)
const metres=r=>r.partitions.reduce((s,q)=>s+q.len,0)
function candidates(scan,base,strict){
 const {part,point,isolated}=scan,r=part.rooms
 const choices=[],groups=new Set(isolated.map(q=>q.id))
 const connect=(g,h)=>g===1&&groups.has(h)||h===1&&groups.has(g)
 // A pair of standing centres either side of a narrow strip of wall
 // identifies a natural doorway. Prefer continuous wall on both sides.
 for(const e of r.partitions){
   const source=e.source28||e,k=base.partitions.indexOf(source)
   if(k<0)continue
   const offset=(e.x-source.x)*source.u+(e.z-source.z)*source.v
   const steps=max(1,ceil(e.len/.11))
   const opts=[]
   for(let j=0;j<=steps;j++){
     const c=e.len*j/steps
     if(e.len>.96&&(c<.39||e.len-c<.39))continue
     const x=e.x+e.u*c,z=e.z+e.v*c
     const left=t=>point(x-e.v*.463+e.u*t,z+e.u*.463+e.v*t)
     const right=t=>point(x+e.v*.463+e.u*t,z-e.u*.463+e.v*t)
     const a=left(0),b=right(0)
     const joined=connect(a,b)
     if(strict&&!joined)continue
     if(!strict&&!groups.has(a)&&!groups.has(b))continue
     const frame=min(c,e.len-c)>.89
     let cost=(frame?.93:1.48)+(joined?0:2.6)+.01*abs(e.len*.5-c)
     for(const u of [-.28,-.16,.16,.28])if(!connect(left(u),right(u)))cost+=.20
     const X=round((offset+c)*100)
     opts.push({cost,patch:[frame?2:1,k,X,114]})
   }
   opts.sort((a,b)=>a.cost-b.cost)
   let n=0,last=-10000
   for(const o of opts){
     if(abs(last-o.patch[2])<29)continue
     choices.push(o)
     if(++n>=3)break
     last=o.patch[2]
   }
 }
 if(!strict){
   for(const s of r.sites){
     for(const scale of [94,88,82,76,70,66]){
       choices.push({cost:1+(100-scale)*.047,patch:[3,s.index,scale]})
     }
   }
 }
 return choices.sort((a,b)=>a.cost-b.cost)
}
function solve(p,f,wing){
 const v=p.item.layers?p.item.layers.filter(v=>v.index===f)[wing]:p.item
 function check(edits){
   trials++
   const part=m.roomSection28(p,v,f,wing,edits)
   return scan(m,p,part,f,pitch)
 }
 let edits=[],initial=check(edits),g=initial
 if(!g.fails)return
 const base=p.base28.get(v)
 for(let pass=0;pass<7&&g.fails;pass++){
   const blocked=g.doorErrors.filter(q=>q.blocked&&base.doors.includes(q.d)).map(q=>[0,base.doors.indexOf(q.d),1])
   if(blocked.length){
     const next=check(edits.concat(blocked))
     if(!next.misplaced&&(weight(next)<weight(g)||next.doorErrors.length<g.doorErrors.length)){
       g=next
       edits.push(...blocked)
       continue
     }
   }
   let best
   const before=g.part.rooms,n=metres(before)
   for(const strict of [true,false]){
     const options=candidates(g,base,strict)
     for(const {cost,patch} of options){
       if(best&&!best.g.fails&&cost>best.cost)break
       if(edits.some(e=>e[0]===patch[0]&&e[1]===patch[1]&&e[2]===patch[2]))continue
       const nextEdits=edits.filter(e=>!(patch[0]===3&&e[0]===3&&e[1]===patch[1])).concat([patch])
       const h=check(nextEdits)
       if(h.misplaced||weight(h)>=weight(g)-.02||h.main<g.main-.4)continue
       const after=h.part.rooms
       // The solver reserves curtain and furniture space. Actual windows
       // come from the facade index independently of the partition edits.
       if(after.sites.length!==before.sites.length||h.part.shadeCount28!==g.part.shadeCount28)continue
       const price=cost+max(0,n-metres(after)-1.14)*.65
       const score=weight(h)*10+price
       if(!best||score<best.score)best={g:h,edits:nextEdits,cost:price,score}
     }
     if(best&&!best.g.fails&&best.cost<2.41)break
   }
   if(!best)break
   g=best.g;edits=best.edits
 }
 const id=(p.item.id*16+f)*16+wing
 if(g.fails)failures.push({key:p.item.key,f,wing,groups:g.isolated,doors:g.doorErrors.map(r=>[r.x,r.z,r.blocked]),misplaced:g.misplaced,edits})
 if(!edits.length)return
 assert.notEqual(p.item.key,397685200,'The Vračarska 14 layout must stay fixed')
 assert.equal(g.part.rooms.sites.length,initial.part.rooms.sites.length,'Lost furniture at '+p.item.key)
 assert.equal(g.part.rooms.islands.length,initial.part.rooms.islands.length,'Lost island at '+p.item.key)
 assert.equal(g.part.shadeCount28,initial.part.shadeCount28,'Lost shade clearance at '+p.item.key)
 assert.deepEqual(g.part.windowCuts,initial.part.windowCuts,'Changed facade openings at '+p.item.key)
 changed++;editsById[id]=edits
 for(const edit of edits)number('type'+edit[0])
 number('chairLoss',initial.part.rooms.sites.length-g.part.rooms.sites.length)
 number('islandLoss',initial.part.rooms.islands.length-g.part.rooms.islands.length)
 number('doorLoss',initial.part.rooms.doors.length-g.part.rooms.doors.length)
 number('partitionLoss',metres(initial.part.rooms)-metres(g.part.rooms))
 number('shadesLost',initial.part.shadeCount28-g.part.shadeCount28)
 number('windowsLost',initial.part.windowCuts.length-g.part.windowCuts.length)
 number('additionalArea',g.main-initial.main)
}
for(const a of items){
 if(a.kind)continue
 const p=m.layout28(a)
 if(!p)continue
 for(let f=0;f<p.profile.floors;f++){
   const n=a.layers?a.layers.filter(v=>v.index===f).length:1
   assert(n<=16&&f<16,'Room address overflow at '+a.key)
   for(let wing=0;wing<n;wing++){
     solve(p,f,wing)
     if(++sections%2500===0)console.log('checked',sections,'floor sections')
   }
 }
}
console.log({sections,trials,changed,stats,failed:failures.length})
if(failures.length)console.error(JSON.stringify(failures))
assert.equal(failures.length,0,'An inaccessible floor section remains')
const path=require('node:path').join(__dirname,'data/roomAccess28.json')
const text=JSON.stringify(editsById)+'\n'
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n'),text)
else fs.writeFileSync(path,text)
