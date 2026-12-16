// Rebuild after makeEntrances28.cjs. Search in the editor, not on the phone.
// The same quantised shaft is used all the way up a block. In the eight
// stepped buildings a shaft must fit the actual outlines of ALL its floors.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {scan}=require('./roomGraph28.cjs')
const {sin,cos,atan2,abs,hypot,min,max,round,PI}=Math
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {roomSection28,layout28} from './src/interior28.js'
  export {stairAt28,flight28} from './src/stairs28.js'
  export {touches27} from './src/roomTour27.js'
  export {town27,inside27} from './src/cityIndex27.js'
  export {sides27} from './src/breach27.js'
  export {profile27,floorPlan27} from './src/floorPlan27.js'
  export {entrances28} from './src/entrances28.js'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {town27,inside27,sides27,profile27,floorPlan27,entrances28}=pkg.exports
const records=[],failures=[],stats={}
const note=key=>{stats[key]=(stats[key]||0)+1}
const clamp=(v,l,h)=>max(l,min(h,v))
const yaw=(x,z)=>round(atan2(z,x)*32768/PI)&65535
const basis=i=>[cos(i*(PI/32768)),sin(i*(PI/32768))]
// Explicit wing connections for the few split volumes. For the town dome,
// the central stair reaches the mansard and two extra flights serve the
// separate returns. In -6652 the two lobes touch at a gap under half a metre.
function stacks(a,n){
 if(a.key===-6652)return [{wing:[0,0]},{wing:[0,0],lobe:1}]
 if(a.key===397317276)return [{wing:[0,0,0]},{wing:[0,1,1]},{wing:[0,2]}]
 if(a.key===397369133)return [{wing:[0,0]},{wing:[0,1]}]
 if(a.key==='dome')return [{wing:[0,0,0,2]},{wing:[0,0],floor:2},{wing:[0,1],floor:2}]
 return [{wing:Array(n).fill(0)}]
}
function shell(a,i,wing,lobe){
 if(a.key===-6652)return {...a,f:lobe?a.f.slice(4,14):a.f.slice(0,6).concat(a.f.slice(12))}
 return a.layers?a.layers.filter(p=>p.index===i)[wing]:a
}
// Separating axes for a segment and an oriented reservation. Testing just
// the four corners misses an inward return in a concave footprint.
function overlaps(b,e,pad=0){
 const dx=e.x-b.x,dz=e.z-b.z
 const x=dx*b.u+dz*b.v,z=dz*b.u-dx*b.v
 const sx=e.u*b.u+e.v*b.v,sz=e.v*b.u-e.u*b.v
 const hx=b.a+pad,hz=b.b+pad
 return abs(x+sx*e.len*.5)<hx+abs(sx)*e.len*.5&&
        abs(z+sz*e.len*.5)<hz+abs(sz)*e.len*.5&&
        abs(x*sz-z*sx)<hx*abs(sz)+hz*abs(sx)
}
// Two overlapping storeys do not guarantee access to a side room.
// Retry *only* the problem stacks. Every candidate uses the packed
// binary transform, original partitions and actual furnishing bounds.
function inspectStack(a,p,encode){
 const m=pkg.exports,plan=m.layout28(a)
 const {base28,doors28,cuts,apertures28}=plan
 const trial={item:a,profile:p,base28,doors28,cuts,apertures28,flights:[]}
 function inspect(candidate,pitch,pad=0,early=true){
   const bytes=encode(candidate),data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
   trial.flights=[]
   for(let i=0;i<bytes.length;i+=16)trial.flights.push(m.flight28(a,p,i,bytes,data))
   if(early)for(const s of trial.flights){
     const rise=(s.hi-s.lo)/s.n/(s.straight?1:2),depth=s.run/(s.n-1)
     if(rise<.137||rise>.19||depth<.22||depth>.36||2*rise+depth<=.58||2*rise+depth>=.68)return
   }
   for(const d of trial.doors28)for(const t of [.5,1,1.5])
     if(m.stairAt28(trial.flights,0,d.x-d.nx*t,d.z-d.nz*t,.215,.105)!==null&&early)return
   let sites=0,doors=0,windows=0,islands=0,wall=0
   for(let f=0;f<p.floors;f++){
     const part=m.roomSection28(trial,a,f,0,null),r=part.rooms
     part.radius+=pad
     if(early&&scan(m,trial,part,f,pitch).fails)return
     sites+=r.sites.length;doors+=r.doors.length
     windows+=part.shadeCount28;islands+=r.islands.length
     for(const wallPart of r.partitions)wall+=wallPart.len
   }
   return {sites,doors,windows,islands,wall}
 }
 return inspect
}
function chooseFit(inspect,prior,choices){
 const old=inspect(prior,.067,0,false)
 const seen=new Set()
 for(const q of choices){
   const move=hypot(q.well.x-prior.well.x,q.well.z-prior.well.z)
   q.price=q.rank*1.86+move+(q.i===prior.i?0:1.48)+(prior.side===q.side?0:.2)+q.score*.063
 }
 choices.sort((a,b)=>a.price-b.price)
 let best=prior,price=Infinity,trials=0
 for(const q of choices){
   if(q.price>price+.85||trials>=370)break
   const key=[q.rank,q.i,q.well.x,q.well.z].join('/')
   if(seen.has(key))continue
   seen.add(key);trials++
   if(!inspect(q,.145))continue
   const next=inspect(q,.067)
   if(!next||next.sites<old.sites||next.windows<old.windows)continue
   let cost=q.price+max(0,old.doors-next.doors)*1.1+max(0,old.wall-next.wall)*.21+
       max(0,old.islands-next.islands)*.78
   if(cost>=price)continue
   if(!inspect(q,.102,.018))cost+=1.2
   if(cost>=price||!inspect(q,.047))continue
   best=q;price=cost
 }
 if(best!==prior)note('refitted')
 return best
}
function place(a,p,stack,placed,prior){
 const candidates=prior?[]:null
 const {wing,floor=0,lobe=0}=stack
 const doors=entrances28(a),door=doors[lobe]||doors[0]
 assert(door,'Regenerate entrance records before stairs for '+a.key)
 const layers=wing.map((w,i)=>shell(a,floor+i,w,lobe))
 const shapes=layers.filter((v,i)=>layers.findIndex(q=>q.f===v.f)===i)
 const unit=shapes.map(v=>({v,edges:sides27(v)}))
 const outline=unit.flatMap(p=>p.edges)
 const walls=unit.map(({v,edges})=>floorPlan27(v,edges)).flatMap(r=>r.partitions)
 const edges=outline.slice().sort((x,y)=>y.len-x.len)
 const hub=doors.map(d=>({x:d.x,z:d.z,u:-d.nx,v:-d.nz,len:1.5,pad:min(.7,d.width*.48)}))
 const e=edges[0]
 const main=yaw(e.u,e.v)
 const n=wing.length-1
 const h=(i)=>p.tops[floor+i]+(floor+i?.021:0)
 const rise=max(...wing.slice(1).map((_,i)=>h(i+1)-h(i)))
 const publicRoom=p.kind!=='house'&&p.kind!=='old'&&p.kind!=='civic'&&p.kind!=='shop'
 const narrow=max(...edges.map(q=>q.x*e.v-q.z*e.u))-min(...edges.map(q=>q.x*e.v-q.z*e.u))<4.95
 const options=[]
 // All option dimensions are centimetres. Width is the half-width of
 // the hole: one complete lane in a U stair, half a lane when straight.
 function option(width,tread,turn,apron,straight=false){
   const steps=round(rise/(straight?.178:.356))
   options.push({width,run:(steps-1)*tread,turn,apron,straight})
 }
 if(publicRoom)option(136,29,138,141)
 if(narrow&&n===1)option(59,26,0,105,true)
 option(113,27,113,118)
 option(102,26,104,108)
 if(n===1)option(57,25,0,99,true)
 option(93,24,92,98)
 option(86,23,87,87)
 if(n===1)option(50,23,0,87,true)
 if(n===1)option(52,22,0,82,true)
 option(84,21,83,82)
 let best=null
 for(const [rank,model] of options.entries()){
   const {width,turn,apron,run,straight}=model
   const w=width*.01,pad=apron*.01,b=(run+turn)*.005,depth=b+(straight?pad:pad*.5)
   function consider(i,x,z,hero=false){
     const [u,v]=basis(i)
     x=a.x+round((x-a.x)*200)/200
     z=a.z+round((z-a.z)*200)/200
     const well={x,z,u,v,a:w,b}
     const clear={x:x+v*(depth-b)*(straight?0:1),z:z-u*(depth-b)*(straight?0:1),u,v,a:w,b:depth}
     if(hub.some(d=>overlaps(well,d,d.pad)))return
     for(const old of placed){
       const dx=old.x-clear.x,dz=old.z-clear.z
       const dot=abs(u*old.u+v*old.v),cross=abs(u*old.v-v*old.u)
       if(abs(dx*u+dz*v)<w+old.a*dot+old.b*cross+.48&&abs(dz*u-dx*v)<depth+old.b*dot+old.a*cross+.48)return
     }
     for(const o of unit)if(o.edges.some(e=>overlaps(clear,e,.342))||!inside27(o.v.f,x,z))return
     const dx=door.x-x,dz=door.z-z
     const from=dx*u+dz*v,t=dz*u-dx*v+b
     const dv=door.nz*u-door.nx*v
     const side=from>0?1:-1,centre=straight?0:w*.5*side
     // Prefer an entrance-facing opening with a short, direct approach.
     // Prefer corners to removing dividers halfway along a corridor.
     const len=hypot(from-centre,t+pad*.56)
     const wrong=max(0,t+pad*.28)
     let score=min(len,30)*.56+wrong*2.41+dv*.77+abs(from-centre)*.16
     const ax=x+u*centre+(b+pad*.56)*v,az=z+v*centre-(b+pad*.56)*u
     const hx=door.x-door.nx*.84,hz=door.z-door.nz*.84
     const d=max(.001,hypot(ax-hx,az-hz)),path={x:hx,z:hz,u:(ax-hx)/d,v:(az-hz)/d,len:d}
     if(overlaps(well,path,.31))score+=22
     for(const e of walls)if(overlaps(clear,e,.18))score+=.74
     for(const e of outline)if(overlaps({x:(hx+ax)*.5,z:(hz+az)*.5,u:path.u,v:path.v,a:d*.5,b:.32},e))score+=3
     let near=0
     for(const e of outline)if(overlaps(clear,e,.65))near++
     score-=min(2,near)*1.2
     if(candidates||!best||score<best.score||hero){
       const q={...model,well,clear,score,i,side:hero?-1:side,rank}
       if(candidates)candidates.push(q)
       if(!best||score<best.score||hero)best=q
     }
   }
   // Vračarska 14 opens straight onto the lower run, with a clear lobby
   // between the threshold and the first step and a view to the rooms.
   if(a.key===397685200){
     const i=yaw(-door.nz,door.nx),[u,v]=basis(i)
     const x=door.x+w*.5*u-door.nx*(b+2.3),z=door.z+w*.5*v-door.nz*(b+2.3)
     consider(i,x,z,true)
     if(best)break
   }
   if(prior){
     const {x,z,u,v}=prior.well
     for(const dx of [0,-.15,.15,-.30,.30,-.46,.46,-.65,.65,-.84,.84,-1.13,1.13])
       for(const dz of [0,-.16,.16,-.31,.31,-.54,.54,-.71,.71])
         consider(prior.i,x+u*dx-v*dz,z+v*dx+u*dz)
   }
   const dirs=[main]
   for(const e of edges){
     const k=yaw(e.u,e.v)
     if(dirs.every(j=>abs(sin((k-j)*PI/16384))>.074)&&e.len>1.56)dirs.push(k)
   }
   for(const dir of dirs)for(let k=0;k<4;k++){
     const i=(dir+k*16384)&65535,[u,v]=basis(i)
     let xl=-Infinity,xh=Infinity,zl=-Infinity,zh=Infinity
     for(const {edges} of unit){
       const xs=edges.map(e=>(e.x-a.x)*u+(e.z-a.z)*v)
       const zs=edges.map(e=>(e.z-a.z)*u-(e.x-a.x)*v)
       xl=max(xl,min(...xs)+w+.36);xh=min(xh,max(...xs)-w-.36)
       zl=max(zl,min(...zs)+depth+.36);zh=min(zh,max(...zs)-depth-.36)
     }
     if(xl>xh||zl>zh)continue
     const dx=(door.x-a.x)*u+(door.z-a.z)*v,dz=(door.z-a.z)*u-(door.x-a.x)*v
     function steps(l,h,f,g){
       return [...new Set([l,h,l+.17,h-.17,l+.7,h-.7,(l+h)/2,l+(h-l)*.28,l+(h-l)*.72,f,g].map(n=>clamp(n,l,h)))]
     }
     const xs=steps(xl,xh,dx-w*.5,dx+w*.5),zs=steps(zl,zh,dz+depth+1.05,dz+depth+1.9)
     for(const x of xs)for(const z of zs){
       const t=z+(straight?0:pad*.5)
       consider(i,a.x+x*u-t*v,a.z+x*v+t*u)
     }
   }
   if(prior?rank>=5:best)break
 }
 if(!best){failures.push([a.key,wing]);return}
 function encode(q){
  const {well,side,straight}=q,bytes=Buffer.alloc(n*16)
  for(let j=0;j<n;j++){
   // One 16-byte record per adjacent floor pair. IDs stay sorted, so a
   // browser can binary-search a nearby building without parsing the city.
   const r=bytes.subarray(j*16,j*16+16)
   r.writeUInt16LE(a.id)
   r[2]=floor+j
   r[3]=(straight?1:0)|(side>0?2:0)|(j+1<n?4:0)|(j?8:0)|(lobe<<4)
   r[4]=wing[j]|(wing[j+1]<<4)
   r[5]=q.width;r[6]=q.turn;r[7]=q.apron
   r.writeUInt16LE(q.run,8)
   r.writeInt16LE(round((well.x-a.x)*200),10)
   r.writeInt16LE(round((well.z-a.z)*200),12)
   r.writeUInt16LE(q.i,14)
  }
  return bytes
 }
 // Keep the entrance-facing showcase, detached buildings and bespoke
 // parts of stepped civic buildings in their authored configurations.
 if(!a.layers&&a.key!==-6652&&a.key!==397685200){
   const inspect=inspectStack(a,p,encode)
   if(prior)best=chooseFit(inspect,prior,candidates)
   else if(!inspect(best,.067)||!inspect(best,.13))return place(a,p,stack,placed,best)
 }
 note('option '+best.rank);note(best.straight?'straight':'switchback')
 placed.push(best.clear)
 records.push(encode(best))
}
for(const a of town27().items){
 if(a.id&&a.id%2000===0)console.log('checked',a.id,'buildings')
 if(a.kind)continue
 const p=profile27(a)
 if(p.floors<2)continue
 const placed=[]
 for(const stack of stacks(a,p.floors))place(a,p,stack,placed)
}
const packed=Buffer.concat(records)
console.log({stairs:packed.length/16,stats,failures})
assert.equal(failures.length,0)
const path=require('node:path').join(__dirname,'data/stairs28.bin')
if(process.argv.includes('--check')){
 assert.ok(packed.equals(fs.readFileSync(path)),'Stale stairs28.bin. Rebuild the stairs and room openings.')
}else fs.writeFileSync(path,packed)
