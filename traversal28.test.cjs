'use strict'
// node --test traversal28.test.cjs   (ALL_ROOMS28=1 includes every entrance)
const test=require('node:test')
const assert=require('node:assert/strict')
const {ceil,abs,hypot,max}=Math
const mod={exports:{}}
const js=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {town27,inside27} from './src/cityIndex27.js'
 export {profile27} from './src/floorPlan27.js'
 export {createStructures} from './src/destruction26.js'
 export {buildRoom27} from './src/roomShell27.js'
 export {ground} from './src/layout.js'
 export {Box3,Triangle,Vector3} from 'three'
 export {layout28} from './src/interior28.js'
 export {footStep28,passage28} from './src/passage28.js'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',js)(mod,mod.exports,require)
const {town27,inside27,profile27,createStructures,layout28,footStep28,passage28}=mod.exports

// Find a route on this floor only. Use an axis aligned to the longest
// facade, refine narrow passages and test each edge, not only grid nodes.
// This cannot "find" a way through furniture, an atrium or the street.
function route(plan,state,start,goal){
 const {floor,wing}=state,part=plan.sections(floor)[wing],poly=part.volume.f
 function ok(x,z){
   if(!inside27(poly,x,z))return false
   const s=footStep28(plan,state,x,z)
   return s&&!s.onStair&&s.floor===floor&&s.wing===wing
 }
 function pass(x,z,X,Z){
   const n=max(1,ceil(hypot(X-x,Z-z)/.056))
   for(let j=1;j<n;j++)if(!ok(x+(X-x)*(j/n),z+(Z-z)*(j/n)))return false
   return ok(X,Z)
 }
 const {x,z}=start
 if(hypot(goal.x-x,goal.z-z)<27&&pass(x,z,goal.x,goal.z))return [start,goal]
 const {u,v}=part.rooms.edges.reduce((a,b)=>a.len>b.len?a:b)
 let wx=0,wz=0
 for(let i=0;i<poly.length;i+=2){
   const dx=poly[i]-x,dz=poly[i+1]-z
   wx=max(wx,abs(dx*u+dz*v));wz=max(wz,abs(dz*u-dx*v))
 }
 for(const pitch of [.216,.096,.051]){
   const w=ceil(wx/pitch)+2,h=ceil(wz/pitch)+2,n=2*w+1,len=n*(2*h+1)
   const prev=new Int32Array(len),queue=new Int32Array(len)
   const root=h*n+w,a=pitch*u,b=pitch*v
   const X=k=>x+(k%n-w)*a-(Math.floor(k/n)-h)*b
   const Z=k=>z+(k%n-w)*b+(Math.floor(k/n)-h)*a
   let tail=1
   queue[0]=root;prev[root]=root
   for(let head=0;head<tail;head++){
     const k=queue[head],xx=X(k),zz=Z(k)
     if((goal.x-xx)**2+(goal.z-zz)**2<(pitch*1.9)**2&&pass(xx,zz,goal.x,goal.z)){
       const path=[goal]
       for(let j=k;j!==root;j=prev[j])path.push({x:X(j),z:Z(j)})
       path.push(start)
       return path.reverse()
     }
     for(const j of [k+1,k-1,k+n,k-n]){
       if(prev[j])continue
       const xj=X(j),zj=Z(j)
       if(!ok(xj,zj)){prev[j]=-1;continue}
       if(!pass(xx,zz,xj,zj))continue
       prev[j]=k;queue[tail++]=j
     }
   }
 }
 throw Error('blocked path, floor '+floor+', wing '+wing+' from '+xy(start)+' to '+xy(goal))
}

const xy=p=>p.x.toFixed(3)+','+p.z.toFixed(3)
const doorPoint=(d,t)=>({x:d.x+t*d.nx,z:d.z+t*d.nz})

// Carry the real state returned by passage28 across the entire tour,
// including the return to the street. Never seed a floor or teleport.
function roundTrip(plan,structures,doorIndex,coverage){
 const a=plan.item,d=plan.doors28[doorIndex],outside=doorPoint(d,1.15)
 const detached=a.key===-6652||a.key===-6777
 let pos=outside,state=null
 function advance(q,expectOutside=false){
   const next=passage28(structures,a,pos,q,state,0,plan)
   if(next===false||expectOutside!==(next===null))
     throw Error('blocked '+xy(pos)+' to '+xy(q)+' from '+JSON.stringify(state))
   if(q.y!==undefined&&abs(next.height-q.y)>1e-5)
     throw Error('height at '+xy(q)+', expected '+q.y+' got '+next.height)
   coverage.metres+=hypot(q.x-pos.x,q.z-pos.z)
   pos=q;state=next
 }
 function check(floor,wing){
   if(state?.id!==a.id||state.floor!==floor||state.wing!==wing||state.onStair)
     throw Error('expected floor '+floor+', wing '+wing+' at '+xy(pos)+' got '+JSON.stringify(state))
 }
 function along(path,back,floor,wing){
   for(let j=1;j<path.length;j++){
     advance(path[back?path.length-1-j:j])
     if(floor!==undefined)check(floor,wing)
   }
 }
 function visit(floor,wing){
   check(floor,wing)
   const part=plan.sections(floor)[wing]
   coverage.sections.add(part)
   for(const s of part.going){
     // Each detached half has its own door, even though this parcel
     // is encoded as a single footprint in the city index.
     if(detached&&s.lobe!==doorIndex)continue
     const approach=route(plan,state,pos,s.start)
     along(approach,false,floor,wing)
     along(s.path,false)
     visit(floor+1,s.upperWing)
     along(s.path,true)
     check(floor,wing)
     coverage.flights.add(s)
     along(approach,true,floor,wing)
   }
   if(!detached)for(const other of part.entries){
     if(other===d)continue
     const path=route(plan,state,pos,doorPoint(other,-.79))
     along(path,false,floor,wing)
     advance(doorPoint(other,1.15),true)
     advance(path.at(-1));check(floor,wing)
     along(path,true,floor,wing)
     coverage.courtyards++
   }
 }
 advance(doorPoint(d,-.79))
 visit(0,0)
 advance(outside,true)
 coverage.doors++
}

const all=process.env.ALL_ROOMS28==='1'
// Vračarska 14, straight stairs, six storeys, former blocked approaches,
// courtyard passages, detached halves, stepped and overhanging wings.
const sample=new Set([397685200,397315559,397308933,397315568,-3557,-6652,-6777,
 397317276,397369133,'dome','prestige',397308359,-4425,1067912452,397298367,
 397299564,-2285,-7700,-8255,-10712])
function survey(t,structures){
 const errors=[]
 let buildings=0,sections=0,flights=0,metres=0,doors=0,courtyards=0
 for(const a of town27().items){
   if(a.kind||!all&&!sample.has(a.key))continue
   const profile=profile27(a)
   if(profile.open||profile.prefab)continue
   let plan=layout28(a)
   assert.ok(plan?.doors28.length,'no entrance to '+a.key)
   if(structures){
     const d=plan.doors28[0]
     const offset=d.t<d.edge.len*.5?Math.min(1.85,d.edge.len-d.t-.1):-Math.min(1.85,d.t-.1)
     structures.damage({item:a,point:{x:d.x+d.u*offset,z:d.z+d.v*offset,y:1.25}},6)
     assert.ok(structures.holes.has(a.id),'missing damage at '+a.key)
     plan=layout28(a,structures.holes.get(a.id))
     assert.ok(plan.cuts.length,'missing aperture at '+a.key)
   }
   const c={flights:new Set(),sections:new Set(),doors:0,metres:0,courtyards:0}
   for(let i=0;i<plan.doors28.length;i++){
     try{roundTrip(plan,structures,i,c)}
     catch(error){errors.push(a.key+' #'+i+' '+error.message)}
   }
   let count=0
   for(let f=0;f<plan.profile.floors;f++)count+=plan.sections(f).length
   if(c.sections.size!==count||c.flights.size!==plan.flights.length)
     errors.push(a.key+' missing sections '+(count-c.sections.size)+', stairs '+(plan.flights.length-c.flights.size))
   buildings++;doors+=c.doors;flights+=c.flights.size;sections+=c.sections.size
   metres+=c.metres;courtyards+=c.courtyards
 }
 t.diagnostic([buildings+' buildings',doors+' round trips',sections+' floor sections',flights+' flights',
  courtyards+' through passages',(metres/1000).toFixed(2)+' km'].join(', '))
 assert.equal(errors.length,0,errors.slice(0,30).join('\n'))
 assert.equal(courtyards,4)
 assert.equal(buildings,all?9218:sample.size)
 assert.equal(doors,all?9222:24)
 assert.equal(sections,all?11910:56)
 assert.equal(flights,all?2693:37)
}
test('Walk from each street entrance up every wing and back through the furnished rooms',t=>survey(t,null))
test('Disaster host accepts the full walk with damaged rooms',t=>survey(t,createStructures()))

// A breach beside a doorway used to put the broken edge across the
// passage even though collision and the inner wall both left a gap.
test('Broken brickwork respects street doors in both detail tiers',t=>{
 const {buildRoom27,ground,Box3,Triangle,Vector3}=mod.exports
 const gate=new Box3(new Vector3(-.36,.33,-.4),new Vector3(.36,1.90,.4))
 const tri=new Triangle()
 let checks=0
 for(const key of [397685200,380402580,380402592,-6652,397315568]){
   const {items,lookup}=town27(),a=items[lookup.get(key)]
   for(const d of layout28(a).doors28){
     const structures=createStructures()
     const side=d.t<d.edge.len*.5?1:-1,grade=ground(d.x,d.z)
     for(const [offset,y] of [[side*1.85,1.25],[-side*1.6,.42]]){
       const point={x:d.x+d.u*offset,z:d.z+d.v*offset,y}
       structures.damage({item:a,point},6)
       const plan=layout28(a,structures.holes.get(a.id))
       for(const coarse of [false,true]){
         const mesh=buildRoom27(plan,null,coarse)
         const idx=mesh.index.array,pos=mesh.attributes.position.array
         function local(v,i){
           const x=pos[i*3]-d.x,z=pos[i*3+2]-d.z
           v.set(x*d.u+z*d.v,pos[i*3+1]-grade,x*d.nx+z*d.nz)
         }
         for(let i=0;i<idx.length;i+=3){
           local(tri.a,idx[i]);local(tri.b,idx[i+1]);local(tri.c,idx[i+2])
           if(gate.intersectsTriangle(tri))assert.fail('Obstructed doorway '+key+' '+i+' '+JSON.stringify(tri))
         }
         mesh.dispose()
         checks++
       }
     }
   }
 }
 assert.equal(checks,28)
 t.diagnostic(checks+' doorway meshes with one or two overlapping cuts')
})
