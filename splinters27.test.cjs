'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const pkg={exports:{}}
const bundled=require('esbuild').buildSync({
 stdin:{resolveDir:__dirname,contents:`
   export {town27,inside27} from './src/cityIndex27.js'
   export {opening27,sides27} from './src/breach27.js'
   export {profile27,usage27} from './src/floorPlan27.js'
   export {splinters27} from './src/splinters27.js'
   export {buildRoom27} from './src/roomShell27.js'
   export {furnish27} from './src/roomProps27.js'
   export {ground} from './src/layout.js'`},
 bundle:true,platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'},write:false
}).outputFiles[0]
new Function('module','require',bundled.text)(pkg,require)
const {town27,inside27,opening27,sides27,profile27,usage27,splinters27,buildRoom27,furnish27,ground}=pkg.exports
const town=town27(),building=key=>town.items[town.lookup.get(key)]
const along=(e,y,t=0)=>({x:e.x+e.u*(e.len*.5+t),z:e.z+e.v*(e.len*.5+t),y})
const longest=a=>sides27(a).sort((p,q)=>q.len-p.len)[0]

function fragments(plan,i=0,section=0){
 const {rooms,volume}=plan.sections(i)[section]
 const p=plan.rooms.profile,base=157
 const lo=p.tops[i]+(i?.021:0),hi=p.tops[i+1]-(i===p.floors-1?.115:.152)
 const home=['house','apartment','hotel','lobby','dorm'].includes(usage27(p,i))
 const points=[],index=[2,0,1]
 const count=splinters27(plan,rooms,i,lo,hi,home,(...v)=>points.push(v),index,base)
 assert.equal(count*3,index.length-3)
 assert.deepEqual(index.slice(0,3),[2,0,1])
 return {lo,points,index:index.slice(3).map(k=>k-base),count,volume}
}

// Every connected piece needs a contact on the floor. On a broken drawer
// only the pull sits higher. Follow its supports down to the drawer face.
function onSurface(a,b,c,q){
 const cross=(p,r,s)=>(r[0]-p[0])*(s[2]-p[2])-(r[2]-p[2])*(s[0]-p[0])
 const sides=[cross(a,b,q),cross(b,c,q),cross(c,a,q)]
 return sides.every(x=>x>=-1e-8)||sides.every(x=>x<=1e-8)
}
function verifySupport({lo,points:p,index}){
 const edges=p.map(()=>[]),caps=[]
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   edges[a].push(b);edges[b].push(c);edges[c].push(a)
   if(p[a][1]===p[b][1]&&p[b][1]===p[c][1])caps.push([a,b,c])
 }
 const anchored=new Set()
 p.forEach((v,i)=>{if(v[1]===lo)anchored.add(i)})
 for(const k of anchored){
   for(const j of edges[k])anchored.add(j)
   for(const [a,b,c] of caps)if(k===a)for(const [j,q] of p.entries()){
     if(anchored.has(j)||Math.abs(q[1]-p[a][1])>1e-7)continue
     if(onSurface(p[a],p[b],p[c],q))anchored.add(j)
   }
 }
 assert.equal(anchored.size,p.length)
}
function validate(plan,f){
 const {points,index,volume,lo}=f
 const active=plan.cuts.filter(c=>c.high>lo)
 assert(index.every(j=>Number.isInteger(j)&&j>=0&&j<points.length))
 assert(f.count<=960*active.length)
 for(const [x,y,z,c,id,k] of points){
   assert(Number.isFinite(x+y+z+k)&&y>=lo&&y<=lo+.13&&k>0&&k<=1)
   assert(Number.isInteger(c)&&c>=0&&c<=0xffffff)
   assert([1,2,3,5].includes(id))
   assert(inside27(volume.f,Math.fround(x),Math.fround(z)),String(plan.item.key))
   assert(active.some(c=>(c.x-x)**2+(c.z-z)**2<4.65**2))
 }
 // Test the same precision as the interleaved renderer streams.
 const p=points.map(v=>v.slice(0,3).map(Math.fround))
 for(let k=0;k<index.length;k+=3){
   const a=p[index[k]],b=p[index[k+1]],c=p[index[k+2]]
   const u=b[0]-a[0],v=b[2]-a[2],w=b[1]-a[1],x=c[0]-a[0],y=c[2]-a[2],z=c[1]-a[1]
   assert(Math.abs(u*y-v*x)+Math.abs(v*z-w*y)+Math.abs(w*x-u*z)>1e-10)
   assert(inside27(volume.f,(a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3))
 }
}

test('Retained floors • deterministic rubble, separate storeys, stable first opening and supported fittings',()=>{
 const a=building(397685200),edge=sides27(a)[1]
 const first=along(edge,1.51),next=along(edge,4.14,3.24)
 const plan=opening27(a,first),both=opening27(a,next,first)
 const plain=fragments(plan)
 assert(plain.count>120)
 assert.deepEqual(plain,fragments(plan))
 assert.equal(fragments(plan,1).count,0)
 assert.deepEqual(new Set(plain.points.map(p=>p[4])),new Set([1,2,3,5]))
 const again=fragments(both)
 assert.deepEqual(again.points.slice(0,plain.points.length),plain.points)
 assert.deepEqual(again.index.slice(0,plain.index.length),plain.index)
 for(const f of [plain,again,fragments(both,1)]){
   assert(f.count>0);validate(both,f);verifySupport(f)
 }
 const clean={cuts:[],rooms:plan.rooms,sections:plan.sections.bind(plan)}
 assert.equal(fragments(clean).count,0)
})

test('Retained floors • actual room geometry includes the scatter in its own draw, omitted in coarse LOD',()=>{
 for(const [key,face,y,shift,level] of [[397685200,1,1.51,0,0],[397312914,2,2,0,0],['prestige',3,4.9,6,1]]){
   const a=building(key),plan=opening27(a,along(sides27(a)[face],y,shift)),f=fragments(plan,level)
   validate(plan,f);verifySupport(f)
   assert(f.points.length>120)
   // The Vračarska floor follows its slope. The two other fixtures stay flat.
   const base=ground(a.x,a.z),height=key===397685200?ground:()=>base
   if(key===397685200)assert(Math.abs(height(f.points[0][0],f.points[0][2])-base)>.03)
   for(const coarse of [false,true]){
     const g=buildRoom27(plan,furnish27,coarse)
     try{
       const pos=g.attributes.position.array
       const [x,y,z]=f.points[0]
       let at=-1
       for(let i=0;i<pos.length;i+=3)if(pos[i]===Math.fround(x)&&pos[i+1]===Math.fround(y+height(x,z))&&pos[i+2]===Math.fround(z)){at=i;break}
       assert.equal(at>=0,!coarse)
       assert.equal(g.groups.length,0)
       if(!coarse)for(const [i,[x,y,z,c,id]] of f.points.entries()){
         assert.equal(pos[at+3*i],Math.fround(x))
         assert.equal(pos[at+3*i+1],Math.fround(y+height(x,z)))
         assert.equal(pos[at+3*i+2],Math.fround(z))
         assert.equal(g.attributes.paint27.array[(at/3+i)*4+3],id)
       }
     }finally{g.dispose()}
   }
 }
})

test('Retained floors • clipped corner openings respect both sills and keep fragments inside',t=>{
 const all=process.env.ALL_ROOMS27==='1'
 let n=0,vertices=0,inset=Infinity
 for(const a of all?town.items:[397316207,397316209,-798,-9369,397685200,397312914].map(building)){
   if(a.kind)continue
   const p=profile27(a)
   if(p.open||p.prefab)continue
   const edges=sides27(a)
   let edge,score=Infinity
   for(const [i,e] of edges.entries()){
     const prev=edges[(i+edges.length-1)%edges.length]
     const dot=e.u*prev.u+e.v*prev.v
     if(dot<score){score=dot;edge=e}
   }
   const q=along(edge,1.55,-edge.len*.5+Math.min(edge.len*.225,.049))
   const plan=opening27(a,q,a.id%2?q:undefined),f=fragments(plan)
   assert(f.count>0,String(a.key))
   validate(plan,f)
   if(!all)verifySupport(f)
   n++;vertices+=f.points.length
   for(const point of f.points){
     const x=Math.fround(point[0]),z=Math.fround(point[2])
     for(const w of edges){
       const s=Math.max(0,Math.min(w.len,(x-w.x)*w.u+(z-w.z)*w.v))
       inset=Math.min(inset,(x-w.x-s*w.u)**2+(z-w.z-s*w.v)**2)
     }
   }
 }
 assert(inset>.04**2&&n>=6)
 t.diagnostic(n+' corners, '+vertices+' vertices, min clearance '+Math.round(1000*Math.sqrt(inset))+' mm')
})

test('Retained floors • local scatter stays on concave footprints, narrow sheds and independent upper wings',t=>{
 const all=process.env.ALL_ROOMS27==='1'
 let n=0,pieces=0,max=0,layers=0
 for(const a of town.items){
   if(a.kind||!all&&!a.layers&&a.id%151!==0)continue
   const profile=profile27(a)
   if(profile.open||profile.prefab)continue
   for(const v of [a,...(a.layers||[]).filter(v=>v.index>0)]){
     const level=v===a?0:v.index
     const point=along(longest(v),profile.tops[level]+1.44)
     const plan=opening27(a,point)
     if(level)layers++
     let total=0
     for(let s=0;s<plan.sections(level).length;s++){
       const f=fragments(plan,level,s)
       validate(plan,f)
       if(!f.count)continue
       total+=f.count;n++;pieces+=f.count;max=Math.max(f.count,max)
     }
     assert(total>0,String(a.key))
   }
 }
 assert(n>40&&layers>0&&pieces/n<625)
 t.diagnostic(n+' active plates, mean '+Math.round(pieces/n)+' triangles, peak '+max)
})
