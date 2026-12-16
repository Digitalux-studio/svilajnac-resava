// Rebuild with node makeEntrances28.cjs from the repository root. The
// browser and the match server only read the final aligned door records.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {min,max,abs,hypot,cos,sin,floor,round,ceil}=Math
const dst='data/entrances28.bin'
function model(){
 const code=require('esbuild').buildSync({stdin:{contents:`
   export {town27,inside27} from './src/cityIndex27.js'
   export {sides27} from './src/breach27.js'
   export {design,postWidth} from './src/shopstyle.js'
   export {interiors} from './src/rooms.js'
   export {profile27} from './src/floorPlan27.js'
   export {data,ground,nearest,outside,fleet,pairs,network} from './src/layout.js'
   export {blocks} from './src/collision.js'
   export {facadeEdges} from './src/buildings.js'
   export {identified} from './src/residential6.js'
 `,resolveDir:__dirname},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
 const pkg={exports:{}}
 new Function('module','exports','require',code)(pkg,pkg.exports,require)
 return pkg.exports
}
const m=model()
const cell=(x,z)=>x*65536+z
const index=new Map()
function add({owner,x,z,w,d,a}){
 const u=cos(a),v=-sin(a)
 const rx=(abs(u)*w+abs(v)*d)*.5,rz=(abs(v)*w+abs(u)*d)*.5
 const o={owner,x,z,u,v,w:w/2,d:d/2,rx,rz}
 for(let i=floor((x-rx)/8);i<=floor((x+rx)/8);i++)
 for(let j=floor((z-rz)/8);j<=floor((z+rz)/8);j++){
   const k=cell(i,j)
   if(!index.has(k))index.set(k,[])
   index.get(k).push(o)
 }
}
for(const row of m.blocks().values())for(const b of row)add(b)
for(const c of m.fleet)add({x:c.x,z:c.z,w:1.84,d:3.98,a:c.angle})
function hit(x,z,r,key){
 for(let i=floor((x-r)/8);i<=floor((x+r)/8);i++)
 for(let j=floor((z-r)/8);j<=floor((z+r)/8);j++){
   const row=index.get(cell(i,j))
   if(!row)continue
   for(const b of row){
     if(b.owner===key)continue
     const dx=x-b.x,dz=z-b.z
     if(abs(dx)>b.rx+r||abs(dz)>b.rz+r)continue
     const l=max(0,abs(dx*b.u+dz*b.v)-b.w),s=max(0,abs(dx*b.v-dz*b.u)-b.d)
     if(l*l+s*s<r*r)return true
   }
 }
 return false
}

// Verify a continuous pedestrian connection, never just an unoccupied point.
// Swept centres are <=.14 m apart. Radius sqrt(.376² + .07²) = .3825;
// checking .385 leaves room for the street controller even at corners.
const roads=new Map()
for(const r of m.network){
 const [x,z,X,Z,w]=r
 const dx=X-x,dz=Z-z,d2=dx*dx+dz*dz
 const pad=min(2.5,.46*w)
 for(let i=floor((min(x,X)-pad)/8);i<=floor((max(x,X)+pad)/8);i++)
 for(let j=floor((min(z,Z)-pad)/8);j<=floor((max(z,Z)+pad)/8);j++){
   const k=cell(i,j)
   if(!roads.has(k))roads.set(k,[])
   roads.get(k).push({x,z,dx,dz,d2,pad2:pad*pad,r})
 }
}
function onRoad(x,z){
 const row=roads.get(cell(floor(x/8),floor(z/8)))
 if(!row)return false
 for(const o of row){
   const dx=x-o.x,dz=z-o.z
   const t=min(1,max(0,(dx*o.dx+dz*o.dz)/o.d2))
   if((dx-t*o.dx)**2+(dz-t*o.dz)**2<o.pad2)return o.r
 }
 return false
}
function pathFrom(sx,sz,goal){
 const step=.275,cap=340000
 const n=goal?{...goal,d:hypot(goal.x-sx,goal.z-sz)}:m.nearest(sx,sz)
 const arrive=(x,z)=>goal?(x-n.x)**2+(z-n.z)**2<.0169:onRoad(x,z)
 if(hit(sx,sz,.385,null))return false
 const f=ceil(n.d/.14)
 for(let i=0;i<=f;i++){
   const t=i/(f||1)
   const x=sx+(n.x-sx)*t,z=sz+(n.z-sz)*t
   if(hit(x,z,.385,null))break
   if(arrive(x,z))return true
 }
 const reached=new Set(),queue=[]
 let time=0
 function enqueue(i,j,g,parent){
   const key=i*65536+j
   if(reached.has(key))return
   const x=sx+i*step,z=sz+j*step
   if(hit(x,z,.385,null)){reached.add(key);return}
   if(parent){
     const pieces=ceil(step*((i!==parent.i&&j!==parent.j)?Math.SQRT2:1)/.14)
     for(let k=1;k<pieces;k++)if(hit(x+(parent.x-x)*k/pieces,z+(parent.z-z)*k/pieces,.385,null))return
   }
   const score=hypot(n.x-x,n.z-z)+g*.42
   const p={i,j,x,z,g,score}
   reached.add(key)
   let a=queue.length
   while(a>0){
     const before=(a-1)>>1
     if(queue[before].score<=score)break
     queue[a]=queue[before];a=before
   }
   queue[a]=p
 }
 function pop(){
   const a=queue[0],end=queue.pop()
   if(queue.length){
     let i=0
     while(true){
       const left=i*2+1
       if(left>=queue.length)break
       const child=left+1<queue.length&&queue[left+1].score<queue[left].score?left+1:left
       if(queue[child].score>=end.score)break
       queue[i]=queue[child];i=child
     }
     queue[i]=end
   }
   return a
 }
 enqueue(0,0,0)
 while(queue.length){
   if(++time>cap)return false
   const p=pop(),{x,z,i,j,g}=p
   if(arrive(x,z))return true
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)if(u||v)enqueue(i+u,j+v,g+step*(u&&v?Math.SQRT2:1),p)
 }
 return false
}

function distance(e,x,z){
 const t=max(0,min(e.len,(x-e.x)*e.u+(z-e.z)*e.v))
 return hypot(x-e.x-t*e.u,z-e.z-t*e.v)
}
// Use the same bay, winding and asymmetrical door as the street mesh.
// Survey edges may be split at nearly collinear vertices, so project the
// chosen bay back onto the *original* footprint before cutting the wall.
const centralBay=new Set(['mara-restoran','studio-milanovic-line','drink-store-8812729162','biser'])
function facade(a,profile){
 const result=[]
 if(profile.stores?.length)for(const s of profile.stores){
   // The sign centre and the shop door are often several metres apart.
   const o=m.design(s),w=s.w,{key}=o
   const two=o.vib||o.retail||w>9.8||w>5.9&&key%5===3
   const centre=o.vib||o.arch||o.lilly||o.retail||w>9||o.star||o.planet||o.fresh||w>=4.25&&key%3===2||centralBay.has(s.id)
   const offset=centre?0:(key%2?-1:1)*(w-2*m.postWidth(s)-min(two?1.89:1.02,w*.53))*.5
   const nx=sin(s.a),nz=cos(s.a)
   result.push({x:s.x+nz*offset,z:s.z-nx*offset,nx,nz,score:m.interiors.has(s.id)?136:s.generic?32:81})
 }
 const edges=m.facadeEdges({poly:m.pairs(a.f)})
 const rank=e=>(e.nx*sin(a.a)+e.nz*cos(a.a)+.34)*min(1,e.len/4.6)*(.9+min(.32,e.len*.012))
 let main=edges.reduce((p,e)=>rank(e)>rank(p)?e:p)
 const side=profile.kind==='house'&&m.identified[a.key]?.windows
 if(side){
   let best=-Infinity
   const i=edges.indexOf(main)
   for(const j of [(i+1)%edges.length,(i+edges.length-1)%edges.length]){
     const e=edges[j]
     if(e.len<2.26)continue
     let score=min(e.len,10)
     for(const d of [1.1,1.9,3.1,4.7]){
       const [x,,z]=e.p(e.len*.5,0,d)
       if(!m.outside(x,z))break
       score+=9
     }
     if(score>best){best=score;main=e}
   }
 }
 const {len,nx,nz}=main
 function anchor(t,score){
   const [x,,z]=main.p(t,0)
   result.push({x,z,nx,nz,score})
 }
 const {kind}=profile
 if(kind==='house'&&!profile.stores){
   let h=2166136261
   for(const s of String(a.key))h=Math.imul(h^s.charCodeAt(0),16777619)
   const v=(h>>>0)%6
   const n=max(1,min(12,round((len-.319)/[3.67,3.48,3.84,4.07,3.4,3.88][v])))
   const i=side?floor(n*.5):v===0?0:v===3?n-1:floor((n-1)*.5)
   const l=min(.45,len*.05)
   anchor(l+(i+.5)*(len-2*l)/n,61)
 }else if(kind==='apartment'){
   const n=max(1,min(27,round((len-.13)/3.25)))
   const l=len<5?.124:.265
   anchor(l+(floor(n*.48)+.5)*(len-2*l)/n,49)
 }else if((kind==='old'||kind==='shop')&&!profile.stores){
   const n=max(1,min(8,round(len/8.45)))
   for(let i=0;i<n;i++)anchor(.18+(i+.5)*(len-.36)/n,43)
 }else anchor(len*.5,profile.stores?7:25)
 return result
}
// Two very narrow necks divide these houses into disconnected wings.
// Two sheds are in enclosed back yards with no route to a street unless
// the neighbouring through-building also has its rear door.
const secondary=new Map([[397315568,2],[-3557,2]])
const yard=new Map([[398043440,397315568],[-3840,-3557]])
const approach=({x,z,nx,nz})=>({x:x+nx,z:z+nz})
function select(a,wing,endpoint){
 const profile=m.profile27(a)
 const edges=m.sides27(a)
 const targets=facade(a,profile)
 const road=m.nearest(a.x,a.z)
 const toward={x:road.x-a.x,z:road.z-a.z}
 const near=max(.1,road.d)
 const f=a.f
 const detached=a.key===-6652?f.slice(4,14):a.key===-6777?[...f.slice(20),f[0],f[1]]:null
 const base=m.ground(a.x,a.z)
 const goal=profile.kind==='shed'?1.18:profile.kind==='house'?1.32:1.44
 const candidates=[]
 const [l,t0,r,b]=m.data.bounds
 function probe(i,t,bonus=0){
   const e=edges[i],{u,v,nx,nz}=e
   const tick=round(t*65535/e.len)
   t=tick*e.len/65535
   const width=floor(100*min(goal,2*(min(t,e.len-t)-.205))+.0001)
   if(width<(profile.kind==='shed'?106:118))return
   const x=e.x+u*t,z=e.z+v*t
   if(x<l+1.47||z<t0+1.47||x>r-1.47||z>b-1.47)return
   const ix=x-nx,iz=z-nz
   if(!m.inside27(f,ix,iz)||detached&&m.inside27(detached,ix,iz)!==!!wing)return
   if(!m.outside(x+nx,z+nz))return
   // Reserve a continuous capsule, with a margin beyond the player
   // and the Rapier controller offset, both sides of the threshold.
   for(let j=-10;j<=12;j+=2)if(hit(x+nx*j*.1,z+nz*j*.1,.403,a.key))return
   for(const b of edges)if(b!==e){
      if(distance(b,ix,iz)<.598||distance(b,x-.53*nx,z-.53*nz)<.598||distance(b,x,z)<.55)return
   }
   for(const b of a.annexes||[])if(b.bottom<1.9){
     for(let j=-2;j<=2;j++)if(m.inside27(b.f,x+j*.5*nx,z+j*.5*nz,.42))return
   }
   let clear=1.2
   for(const d of [1.25,1.55,1.85,2.2,2.55,2.95,3.35,3.75,4.15,4.55,4.95,5.35,5.75,6.15]){
     if(hit(x+d*nx,z+d*nz,.48,a.key))break
     clear=d
   }
   const street=(nx*toward.x+nz*toward.z)/near
   const alignment=nx*sin(a.a)+nz*cos(a.a)
   const grade=abs(m.ground(x+nx*.9,z+nz*.9)-base-.105)
   const offset=abs(t/e.len-.5)
   const score=bonus+street*13+alignment*10+clear*2.6+(width/100-goal)*71-min(117,grade*24+max(0,grade-.28)*206)-offset*2+min(10,e.len)*.21
   candidates.push({i,tick,width,x,z,nx,nz,score,bonus,clear,grade})
 }
 // Entrances authored directly in terminal(),
 // createMuseum() and createPrestige() are off-centre. The centre of
 // the same facade would land on a portico column or flower planter.
 if(!wing){
   if(a.key===397304220)probe(0,1.68+12*3.22,260)
   if(a.key==='museum'||a.key==='prestige'){
     const [x,z,w,d,yaw]=m.data.landmarks[a.key]
     const local=a.key==='museum'?7.208*57.55/46.846:-w/11
     const nx=sin(yaw),nz=cos(yaw)
     targets.push({x:x+nz*local+nx*d*.5,z:z-nx*local+nz*d*.5,nx,nz,score:260})
   }
 }
 for(let i=0;i<edges.length;i++){
   if(wing&&secondary.has(a.key)&&secondary.get(a.key)!==i)continue
   const e=edges[i]
   if(e.len<1.47)continue
   for(const q of targets){
     if(e.nx*q.nx+e.nz*q.nz<.92||distance(e,q.x,q.z)>.9)continue
     const t=(q.x-e.x)*e.u+(q.z-e.z)*e.v
     probe(i,t,q.score)
   }
   for(const s of [.5,.28,.72,.15,.85,.395,.605])probe(i,e.len*s)
 }
 if(!candidates.length)for(let i=0;i<edges.length;i++)for(let t=.74;t<edges[i].len-.73;t+=.065)probe(i,t)
 candidates.sort((a,b)=>b.score-a.score)
 if(wing&&secondary.has(a.key))return candidates[0]
 for(const d of candidates)if(pathFrom(d.x+d.nx,d.z+d.nz,endpoint))return d
 return null
}
function make(){
 const {items}=m.town27()
 const count=1+items.findLastIndex(a=>!a.kind)
 const extra=items.filter(a=>a.key===-6652||a.key===-6777||secondary.has(a.key))
 const goals=new Map()
 const out=Buffer.alloc(2+4*count+6*extra.length)
 out.writeUInt16LE(count)
 const missing=[],stats={total:0,aligned:0,short:0,narrow:0,hill:0}
 function write(a,pos,wing=0){
   const b=select(a,wing,goals.get(yard.get(a.key)))
   if(!b){missing.push([a.key,a.id,m.profile27(a).kind,wing]);return}
   if(wing&&secondary.has(a.key))goals.set(a.key,approach(b))
   stats.total++
   if(b.bonus)stats.aligned++
   if(b.clear<1.5)stats.short++
   if(b.width<118)stats.narrow++
   if(b.grade>.25)stats.hill++
   out[pos]=b.i+1
   out[pos+1]=b.width
   out.writeUInt16LE(b.tick,pos+2)
 }
 extra.forEach((a,i)=>{
   const pos=2+4*count+6*i
   out.writeUInt16LE(a.id,pos)
   write(a,pos+2,1)
 })
 for(const a of items)if(!a.kind){
   const p=m.profile27(a)
   if(!p.open&&!p.prefab)write(a,2+a.id*4)
 }
 console.log(stats,missing.length,'unmapped',missing.slice(0,25))
 assert.equal(missing.length,0)
 return out
}
if(require.main===module){
 const bytes=Buffer.from(make())
 if(process.argv.includes('--check'))assert(bytes.equals(fs.readFileSync(dst)),'Stale entrances28.bin. Rebuild doors, stairs and openings.')
 else fs.writeFileSync(dst,bytes)
}
module.exports={make}
