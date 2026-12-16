'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {min,max,ceil,abs,hypot,sin,cos}=Math
const mod={exports:{}}
const js=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {town27,inside27} from './src/cityIndex27.js'
 export {profile27} from './src/floorPlan27.js'
 export {entrances28} from './src/entrances28.js'
 export {stairs28,stairAt28,stairCorners28} from './src/stairs28.js'
 export {stairMesh28} from './src/stairMesh28.js'
 ${process.env.ALL_STAIRS28==='1'?`
 export {layout28} from './src/interior28.js'
 export {buildRoom27} from './src/roomShell27.js'
 export {furnish27} from './src/roomProps27.js'
 export {plateau14} from './src/elevation.js'
 export {ground} from './src/layout.js'
 `:''}
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',js)(mod,mod.exports,require)
const {town27,inside27,profile27,entrances28,stairs28,stairAt28,stairCorners28,stairMesh28}=mod.exports
const buildings=town27().items.filter(a=>!a.kind&&profile27(a).floors>1)
const point=(r,x,t)=>[r.x+r.u*x-r.v*(t-r.b),r.z+r.v*x+r.u*(t-r.b)]

test('Each upper wing has a stair with a clear approach inside both footprints',t=>{
 let links=0,straight=0
 for(const a of town27().items){
   const flights=stairs28(a)
   if(a.kind||profile27(a).floors===1){assert.equal(flights.length,0);continue}
   const {tops,floors}=profile27(a)
   const volumes=f=>a.layers?a.layers.filter(p=>p.index===f):[a]
   const doors=entrances28(a)
   assert(doors.length>0)
   for(let f=1;f<floors;f++)for(const [w] of volumes(f).entries()){
     const links=flights.filter(s=>s.floor===f-1&&s.upperWing===w)
     assert.equal(links.length,a.key===-6652?2:1,String(a.key))
   }
   for(const s of flights){
     links++
     straight+=+s.straight
     assert.equal(s.lo,tops[s.floor]+(s.floor?.021:0))
     assert.equal(s.hi,tops[s.floor+1]+.021)
     const rise=(s.hi-s.lo)/s.n/(s.straight?1:2),going=s.run/(s.n-1)
     assert(rise>=.137&&rise<=.19&&going>=.22&&going<=.36)
     assert(2*rise+going>.58&&2*rise+going<.68)
     for(const o of [volumes(s.floor)[s.wing],volumes(s.floor+1)[s.upperWing]]){
       const ring=stairCorners28(s.clear,.33)
       for(let i=0;i<4;i++){
         const [x,z]=ring[i],[u,v]=ring[(i+1)%4]
         for(let j=0;j<12;j++)assert(inside27(o.f,x+(u-x)*j/12,z+(v-z)*j/12),String(a.key))
       }
     }
     if(s.above){
       const next=flights.find(q=>q.floor===s.floor+1&&q.wing===s.upperWing&&q.below)
       assert.deepEqual(next.well,s.well)
       assert.equal(next.side,s.side)
     }
   }
   for(const d of doors)for(const t of [.5,1,1.5]){
     assert.equal(stairAt28(flights,0,d.x-t*d.nx,d.z-t*d.nz,.215,.105),null)
   }
 }
 assert.equal(buildings.length,2512)
 assert.equal(links,2693)
 t.diagnostic(buildings.length+' buildings, '+links+' connections, '+straight+' straight')
})

test('Follow every stair in both directions, including stacked flights, without a discontinuity',t=>{
 let traversals=0,positions=0
 for(const a of buildings){
   const flights=stairs28(a)
   for(const s of flights){
     const r=s.well
     for(const sign of [-1,1]){
       assert.equal(stairAt28(flights,s.floor,...point(r,sign*r.a,s.run*.5)),false)
     }
     if(!s.straight)assert.equal(stairAt28(flights,s.floor,...point(r,0,s.run*.71)),false)
     assert.equal(stairAt28(flights,s.floor,...point(r,s.straight?0:s.side*r.a*.5,s.run*.81),.215,s.lo),false)
     for(const reverse of [false,true]){
       const path=reverse?s.path.slice().reverse():s.path
       let floor=s.floor+(reverse?1:0),y=path[0].y,changes=0
       for(let k=1;k<path.length;k++){
         const from=path[k-1],to=path[k]
         const dx=to.x-from.x,dz=to.z-from.z,n=ceil(hypot(dx,dz)/.06)
         for(let j=1;j<=n;j++){
           const x=from.x+j*dx/n,z=from.z+j*dz/n
           const state=stairAt28(flights,floor,x,z,.34,y)
           const height=state?state.y:floor===s.floor?s.lo:s.hi
           const expected=from.y+(to.y-from.y)*j/n
           if(state===false||state&&state.s!==s||abs(height-expected)>1e-6||abs(height-y)>.057)
             assert.fail('Stair discontinuity '+[a.key,s.floor,x,z,height,expected])
           if(state&&state.floor!==floor){floor=state.floor;changes++}
           y=height
           positions++
         }
       }
       assert.equal(floor,s.floor+(reverse?0:1))
       assert.equal(changes,1)
       traversals++
     }
   }
 }
 t.diagnostic(traversals+' traversals, '+positions+' steps with 34 cm radius')
})

// All boxes share a yaw. In this frame the remaining axes are the two
// pitched rectangles in YZ. A post, sleeve or bracket must touch a support.
function touches(a,b){
 const e=.0002
 if(abs(a.x-b.x)>a.w+b.w+e)return false
 const y=a.y-b.y,z=a.z-b.z
 const c=abs(a.c*b.c+a.s*b.s),s=abs(a.s*b.c-a.c*b.s)
 return abs(y*a.c+z*a.s)<=a.h+b.h*c+b.d*s+e && abs(z*a.c-y*a.s)<=a.d+b.h*s+b.d*c+e &&
        abs(y*b.c+z*b.s)<=b.h+a.h*c+a.d*s+e && abs(z*b.c-y*b.s)<=b.d+a.h*s+a.d*c+e
}

test('Treads, landings and handrails align with the collision model in both detail tiers',t=>{
 const seen=new Set()
 let peak=0,boxes=0
 for(const a of buildings)for(const s of stairs28(a)){
   const r=s.well
   const key=[s.n,s.straight,s.side,s.run,s.turn,s.hi-s.lo,r.a,s.above,s.below,s.seed%3,s.type].join('/')
   if(seen.has(key))continue
   seen.add(key)
   for(const coarse of [true,false]){
     const all=[]
     stairMesh28(s,p=>{
       const dx=p.x-r.x,dz=p.z-r.z,x=dx*r.u+dz*r.v,z=dz*r.u-dx*r.v+r.b
       const q={x,y:p.y,z,w:p.w*.5,h:p.h*.5,d:p.d*.5,c:cos(p.pitch),s:sin(p.pitch)}
       assert(Number.isFinite(x+q.y+z+q.w+q.h+q.d+p.color+p.mat+p.pitch+p.yaw))
       assert(q.w>0&&q.h>0&&q.d>0&&abs(cos(p.yaw)-r.u)<1e-7&&abs(sin(p.yaw)+r.v)<1e-7)
       assert(abs(x)+q.w<r.a+.075&&abs(z-r.b)+abs(q.s)*q.h+abs(q.c)*q.d<r.b+.075)
       all.push(q)
     },coarse)
     peak=max(peak,all.length)
     boxes+=all.length
     const flats=all.filter(q=>q.w>.25&&q.d>.06&&!q.s)
     for(const dir of s.straight?[1]:[1,-1])for(let j=0;j<s.n-1;j++){
       const x=s.straight?0:dir*s.side*r.a*.5
       const d=(j+.5)*s.run/(s.n-1),z=dir>0?d:s.run-d
       const y=(dir>0?s.lo:s.mid)+(s.hi-s.lo)/(s.straight?1:2)*(j+1)/s.n
       assert(flats.some(q=>abs(x-q.x)<q.w&&abs(z-q.z)<q.d&&abs(q.y+q.h-y)<.003))
     }
     const remaining=new Set(all),todo=all.filter(p=>p.y-s.lo<.02||abs(p.y-(s.hi-.086))<1e-5)
     for(const p of todo)remaining.delete(p)
     while(todo.length){
       const p=todo.pop()
       for(const q of remaining)if(touches(p,q)){remaining.delete(q);todo.push(q)}
     }
     assert.equal(remaining.size,0,'Detached element at '+a.key)
   }
 }
 t.diagnostic(seen.size+' distinct layouts, '+boxes+' checked boxes, peak '+peak*12+' triangles')
})

// Optional slower renderer audit. Trace vertical lines through the indexed
// triangle buffer, not the collision proxy. Three tracks across the walking
// route expose an uncut slab, a low lamp, or a tread left over open air.
if(process.env.ALL_STAIRS28==='1')test('Full-detail rooms leave headroom and support across every stair',t=>{
 const {layout28,buildRoom27,furnish27,plateau14,ground}=mod.exports
 let probes=0,triangles=0,overhead=Infinity
 for(const a of buildings){
   const p=layout28(a),geom=buildRoom27(p,furnish27,false)
   const idx=geom.index.array,pos=geom.attributes.position.array
   const grade=a.key===397317276?plateau14:ground
   triangles+=idx.length/3
   for(const s of p.flights){
     const samples=[],r=s.well
     let left=Infinity,near=Infinity,right=-Infinity,far=-Infinity
     for(let j=1;j<s.path.length;j++){
       const f=s.path[j-1],end=s.path[j]
       const dx=end.x-f.x,dz=end.z-f.z,dy=end.y-f.y
       const n=ceil(hypot(dx,dz)/.12)
       const across=abs(dx*r.u+dz*r.v)>abs(dx*r.v-dz*r.u)
       for(let i=0;i<n;i++)for(const off of [-.154,0,.154]){
         const x=f.x+(i+.507)*dx/n+off*(across?-r.v:r.u)
         const z=f.z+(i+.507)*dz/n+off*(across?r.u:r.v)
         const y=f.y+(i+.507)*dy/n+grade(x,z)
         samples.push({x,z,y,lo:-Infinity,hi:Infinity})
         left=min(left,x);near=min(near,z);right=max(right,x);far=max(far,z)
       }
     }
     for(let i=0;i<idx.length;i+=3){
       const ai=idx[i]*3,bi=idx[i+1]*3,ci=idx[i+2]*3
       const ax=pos[ai],bx=pos[bi],cx=pos[ci]
       const l=min(ax,bx,cx),h=max(ax,bx,cx)
       if(l>right||h<left)continue
       const az=pos[ai+2],bz=pos[bi+2],cz=pos[ci+2]
       const f=min(az,bz,cz),b=max(az,bz,cz)
       if(f>far||b<near)continue
       const ay=pos[ai+1],by=pos[bi+1],cy=pos[ci+1]
       const u=bx-ax,v=bz-az,m=cx-ax,n=cz-az,det=u*n-v*m
       if(abs(det)<1e-12)continue
       for(const q of samples){
         if(q.x<l||q.x>h||q.z<f||q.z>b)continue
         const x=q.x-ax,z=q.z-az,aa=(x*n-z*m)/det,bb=(z*u-x*v)/det
         if(aa<-.00001||bb<-.00001||aa+bb>1.00001)continue
         const dy=ay+(by-ay)*aa+(cy-ay)*bb-q.y
         if(dy<.25)q.lo=max(q.lo,dy)
         else q.hi=min(q.hi,dy)
       }
     }
     probes+=samples.length
     for(const q of samples){
       overhead=min(overhead,q.hi)
       if(abs(q.lo)>.22||q.hi<1.89)
         assert.fail('Stair geometry '+a.key+' floor '+s.floor+' '+JSON.stringify(q))
     }
   }
   geom.dispose()
 }
 t.diagnostic(probes+' samples, '+triangles+' room triangles, min headroom '+overhead.toFixed(3)+'m')
})
