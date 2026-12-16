'use strict'
// The complete census is CPU-only. Set ALL_ROOMS28=1 to include every lot.
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {town27} from './src/cityIndex27.js'
 export {layout28} from './src/interior28.js'
 export {contents27,sizes27,usage27} from './src/floorPlan27.js'
 export {windowDress28,rackDress28} from './src/windowDress28.js'
 export {buildRoom27} from './src/roomShell27.js'
 export {furnish27} from './src/roomProps27.js'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {town27,layout28,contents27,sizes27,usage27,windowDress28,rackDress28,buildRoom27,furnish27}=pkg.exports
const {items,lookup}=town27(),hero=items[lookup.get(397685200)]
const {min,max,abs,cos,sin}=Math
const all=process.env.ALL_ROOMS28==='1'

// Axis-aligned envelopes of the YXZ model parts in the local bay.
function bounds(x,y,z,w,h,d,color,mat,yaw,pitch,roll){
 const a=(abs(cos(roll))*w+abs(sin(roll))*h)*.5
 const b=(abs(cos(roll))*h+abs(sin(roll))*w)*.5
 const c=abs(cos(pitch))*d*.5+abs(sin(pitch))*b
 const X=abs(cos(yaw))*a+abs(sin(yaw))*c
 const Y=abs(cos(pitch))*b+abs(sin(pitch))*d*.5
 const Z=abs(sin(yaw))*a+abs(cos(yaw))*c
 return {l:x-X,r:x+X,b:y-Y,t:y+Y,n:z-Z,f:z+Z}
}
function supported(boxes,wallGap,key){
 const set=new Set(),eps=.0001
 for(const b of boxes)if(b.b<=eps||b.n<=-wallGap+eps)set.add(b)
 for(const a of set)for(const b of boxes){
   if(!set.has(b)&&b.l<=a.r+eps&&b.r>=a.l-eps&&b.b<=a.t+eps&&
      b.t>=a.b-eps&&b.n<=a.f+eps&&b.f>=a.n-eps)set.add(b)
 }
 if(set.size!==boxes.length)assert.fail('Unsupported part at '+key+' '+JSON.stringify(boxes.filter(b=>!set.has(b)).slice(0,2)))
}

test('Vračarska 14 retains the landscape, mirror and sink beside its original windows',()=>{
 const plan=layout28(hero),r=plan.sections(1)[0].rooms
 const initial=plan.sections(1)[0].blocks
 const pieces=new Map()
 const geometry=buildRoom27(plan,(kind,seed,put,wall,gap,dress)=>{
   const list=[]
   pieces.set(seed,list)
   return furnish27(kind,seed,(...p)=>{list.push(p);put(...p)},wall,gap,dress)
 })
 geometry.dispose()
 const bay=i=>pieces.get(r.seed+17+103*i)
 const art=bay(2).find(p=>p[1]===1.69&&p[7]===1)
 assert.ok(art&&art[3]>.8&&art[0]<-.58)
 const mirror=bay(1).find(p=>p[6]===0x99b1b3)
 assert.ok(mirror&&mirror[0]<-.61&&mirror[3]>.41)
 assert.ok(bay(4).some(p=>p[6]===0x606c70))
 assert.ok(bay(4).some(p=>p[1]===1.844))
 assert.ok(bay(4).some(p=>p[1]===.95&&p[3]===.438))
 assert.ok(bay(6).some(p=>p[1]===.406&&p[3]>1.95))
 assert.equal(plan.sections(1)[0].blocks,initial)
})

test('Framed art stays on masonry across mirrored bays and damage, including a fully glazed wall',()=>{
 const site={x:12,z:5.335,u:1,v:0,nx:0,nz:1,fromWall:true}
 const shift=[{frame28:{x:12.24,z:5,nx:0,nz:-1,width:1.13,low:1.13,high:2.33}}]
 const full=[{frame28:{...shift[0].frame28,x:12,width:2.83}}]
 assert.equal(windowDress28({...site,fromWall:false},shift,0,1),undefined)
 for(let seed=0;seed<16;seed++){
   const list=cuts=>{
     const values=[]
     furnish27('sofa',seed,(...p)=>values.push(p),true,.096,windowDress28(site,cuts,0,1))
     return values
   }
   const moved=list(shift),art=moved.find(p=>p[1]===1.69&&p[7]===1)
   assert.ok(art&&art[0]+art[3]*.5<-.4)
   assert.deepEqual(moved,list([{...shift[0],removed28:true}]))
   assert.deepEqual(list(full),list([]).slice(0,-13))
 }
})

test('Wall-mounted objects clear the actual facade openings and retain floor collision bounds',t=>{
 const errors=[]
 let sections=0,sites=0,adjusted=0,oldParts=0,parts=0,racks=0,sole=0,checked=0
 for(const a of items){
   if(a.kind||!all&&a!==hero&&a.key!==398473223&&a.id%117)continue
   const plan=layout28(a)
   if(!plan)continue
   for(let floor=0;floor<plan.profile.floors;floor++)for(const part of plan.sections(floor)){
     const {rooms:r,lo,hi,windowCuts}=part
     sections++
     let mounted=0
     for(const original of r.racks){
       const utility=['industrial','shed','pool','station'].includes(usage27(r.profile,floor))
       const mount=rackDress28(original,windowCuts,lo,hi,!r.slots.length||utility)
       if(!mount)continue
       const {rack,y,tall}=mount
       const half=rack.width*(tall?.5:.245)
       for(const {frame28:w} of windowCuts){
         if(w.nx*rack.nx+w.nz*rack.nz>-.999)continue
         const dx=w.x-rack.x,dz=w.z-rack.z
         if(abs(dx*rack.nx+dz*rack.nz+.252)>.035)continue
         if(abs(dx*rack.u+dz*rack.v)<half+w.width*.5+.04&&
            y+(tall?.339:.1)>w.low-.05&&y-(tall?.213:.1)<w.high+.05)errors.push([a.key,floor,'rack'])
       }
       mounted++;racks++
     }
     if(!r.sites.length&&!r.islands.length&&r.racks.length){
       if(!mounted)errors.push([a.key,floor,'lost the last fixture'])
       sole++
     }
     for(const site of r.sites){
       sites++
       if(!site.fromWall)continue
       const s=min(site.scale,(hi-lo-.056)/2.56)
       const dress=windowDress28(site,windowCuts,lo,s)
       if(!dress)continue
       adjusted++
       const kind=contents27(r,site.index,floor),seed=r.seed+17*floor+103*site.index
       const key=[a.key,floor,part.wing,site.index,kind],gap=.096/s
       const wall=!r.glazing28.sites.has(site)
       const [depth,width]=sizes27[kind]
       let l=-width*.5,h=width*.5,front=depth
       oldParts+=furnish27(kind,seed,(...p)=>{
         if((p[1]-p[4]*.5)*s>1.85)return
         const b=bounds(...p)
         l=min(l,b.l);h=max(h,b.r);front=max(front,b.f)
       },wall,gap)
       const glass=[]
       for(const {frame28:w} of windowCuts){
         if(w.nx*site.nx+w.nz*site.nz>-.999)continue
         const dx=w.x-site.x,dz=w.z-site.z
         if(abs(dx*site.nx+dz*site.nz+.335)>.035)continue
         const c=(dx*site.u+dz*site.v)/s,r=(w.width*.5+.03)/s
         glass.push({l:c-r,r:c+r,b:(w.low-lo-.03)/s,t:(w.high-lo+.03)/s})
       }
       const boxes=[]
       parts+=furnish27(kind,seed,(...p)=>{
         const b=bounds(...p)
         boxes.push(b)
         if(!(p[3]>0&&p[4]>0&&p[5]>0)||!Number.isFinite(b.n+b.r+b.t))errors.push([...key,'invalid geometry'])
         if((p[1]-p[4]*.5)*s<=1.85&&(b.l<l-1e-5||b.r>h+1e-5||b.f>front+1e-5))errors.push([...key,'outside collider'])
         // A cup or TV standing on a counter may be visible in front
         // of low glazing. Wall attachments and tall backs need masonry.
         if(b.n<-.01||b.t>1.21&&b.n<.15){
           if(glass.some(q=>b.l<q.r&&b.r>q.l&&b.t>q.b&&b.b<q.t))errors.push([...key,'window obstruction'])
         }
       },wall,gap,dress)
       supported(boxes,gap,key);checked++
     }
   }
 }
 t.diagnostic([sections+' sections',sites+' sites',adjusted+' facade bays',racks+' wall shelves',
   sole+' rooms with a single fixture type',checked+' support checks',oldParts+' to '+parts+' components'].join(', '))
 assert.equal(errors.length,0,JSON.stringify(errors.slice(0,15)))
 if(all){
   assert.equal(sections,11910)
   assert.ok(parts<=oldParts*1.02)
 }
})
