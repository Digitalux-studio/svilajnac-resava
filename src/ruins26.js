// A parcel keeps its ID and a compact contact point for the whole round.
// Only a bounded view of the closest remains is materialized on the GPU.
import * as T from 'three'
import {ground,data} from './layout.js'
import {rise} from './promenade.js'
import {inside27} from './cityIndex27.js'
import {fire27,flow27,rubbleMaterial27} from './fire27.js'
import {debris27,select27,drop27,heaps27} from './masonry27.js'
import {statueRuins27} from './statueRuins27.js'
import {shards27} from './shards27.js'
import {wreck27} from './wreck27.js'
import {farRuins27} from './farRuins27.js'

const {PI,sin,cos,sqrt,abs,max,min,floor}=Math
const noise=n=>{const v=sin(73.119*n+11.92)*6712.531;return v-floor(v)}
const ramp=T.MathUtils.smoothstep
const surface=(x,z)=>ground(x,z)+rise(x,z)+.066
// The distant ring shares the same buffers. The maximum density of
// static sites in a 240 m circle is below 470 even at total destruction.
const maxLots=42,farBudget=1440,chunkLimit=5720+farBudget
const vehicleY=a=>typeof a.key==='string'&&a.key.startsWith('parked')?
 ground(a.x,a.z)+.068+(data.parked[+a.key.slice(6)]?.[3]||0):surface(a.x,a.z)
// Distort the eight corners once and retain flat normals. Turning and
// rescaling the same fractured block costs no additional batch per stone.
function chipped(){
 const g=new T.BoxGeometry(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const n=+(x>0)+2*(y>0)+4*(z>0)
   p.setXYZ(i,x*(.82+noise(n+21)*.24),y*(.84+noise(n+41)*.25),z*(.85+noise(n+61)*.2))
 }
 g.computeVertexNormals()
 return g
}

function contactMaterial(){
 const n=32,rgba=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   const x=abs((i%n+.5)/n-.5),y=abs((floor(i/n)+.5)/n-.5)
   rgba[i*4+3]=(1-ramp(x**4+y**4,.009,.061))*159
 }
 const map=new T.DataTexture(rgba,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
}



const worn=c=>c.damage>=1||!!c.disabled
const isBus=a=>a.key==='coach0'||a.key==='coach1'
const heading=a=>a.a??a.angle??a.yaw??0
export function ruins26(scene){
 const shards=shards27(surface),started=new WeakSet()
 let nextRestore=0
 let root,blocks,shade,wheels,chips,contacts,fx,heaps,previous,stamp=0,clock=0,oldX,oldZ,count,dirty,previousCars
 const kick=new T.Matrix4(),axle=new T.Vector3(),pivot=new T.Vector3()
 let movingBody=false
 const elapsed={value:0},fire={power:0,x:0,z:0}
 const light=new T.Vector4(0,0,0,0)
 let lightScore=0,px,pz
 function glow(x,z,strength,radius){
   const d=(x-px)**2+(z-pz)**2,score=strength/(8+d)
   if(d<48**2&&score>lightScore){
     light.set(x,z,strength,1/(radius*radius))
     lightScore=score
   }
 }
 function flash(p,t){
   if(t<.93)glow(p.x,p.z,2.74*(1-ramp(t,.04,.93))/(1+.13*p.y*p.y),6.8)
 }
 function audible(c,d,age){
   if(d>24*24)return
   const power=(1-sqrt(d)/24)*(1-.36*ramp(age,.87,6.4))
   if(power>fire.power){fire.power=power;fire.x=c.x;fire.z=c.z}
 }
 let hotX,hotY,hotZ,hot=0
 const outskirts=new Map(),sectors=new Map()
 let grouped=0
 const near=[],far=[],times=new Map(),piecesById=new Map(),carTimes=[],carsAt=[],strikes=new Map()
 const frame=new T.Matrix4(),euler=new T.Euler(),scale=new T.Vector3(),paint=new T.Color()
 function batch(name,geometry,material,capacity,colors=true){
   const mesh=new T.InstancedMesh(geometry,material,capacity)
   mesh.name=name;mesh.count=0;mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   if(colors){
     mesh.setColorAt(0,paint)
     mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   }
   root.add(mesh)
   return mesh
 }
 function init(){
   root=new T.Group();root.name='Disaster · tragovi rušenja';scene.add(root)
   const flow=flow27(),finish=rubbleMaterial27(flow,elapsed)
   blocks=batch('Šut i školjke vozila',chipped(),finish,chunkLimit)
   wheels=batch('Felne',new T.CylinderGeometry(.5,.5,1,12),finish,(maxLots+24)*12)
   chips=batch('Komadi fasade · dinamika',chipped(),finish,2270)
   contacts=batch('Dodir krhotina sa tlom',new T.PlaneGeometry(1,1).rotateX(-PI/2),contactMaterial(),664,false)
   for(const m of [blocks,wheels,chips]){
     const energy=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count),1)
     m.geometry.setAttribute('break27',energy.setUsage(T.DynamicDrawUsage))
     m.receiveShadow=true
   }
   shade=batch('Sena',new T.PlaneGeometry(1,1).rotateX(-PI/2),contactMaterial(),maxLots+24,false)
   fx=fire27(flow,batch);heaps=heaps27(root,flow,surface)
 }
 function footprint(x,y,z,w,d,height,q){
   if(contacts.count>=contacts.instanceMatrix.count||height>.405)return
   const span=max(.06,1.33-height*2.71)
   frame.makeRotationFromQuaternion(q).scale(scale.set((w+.083)*span,1,(d+.077)*span))
     .setPosition(x,y+.052,z)
   contacts.setMatrixAt(contacts.count++,frame)
 }
 const clear=()=>{chips.count=contacts.count=0}
 function splinter(mat,c,k){
   if(chips.count>=chips.instanceMatrix.count)return
   chips.geometry.attributes.break27.setX(chips.count,k)
   chips.setColorAt(chips.count,paint.setHex(c))
   chips.setMatrixAt(chips.count++,mat)
 }
 function temp(x,y,z){
   if(!hot)return 0
   const d=((x-hotX)**2+(y-hotY)**2+(z-hotZ)**2)*hot
   return -(max(0,1-d*.32)**2)
 }
 function part(x,y,z,w,h,d,tint,rx=0,ry=0,rz=0,grain=0){
   if(blocks.count>=chunkLimit)return
   frame.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).scale(scale.set(w,h,d)).setPosition(x,y,z)
   if(movingBody)frame.premultiply(kick)
   blocks.geometry.attributes.break27.setX(blocks.count,grain||temp(x,y,z))
   blocks.setColorAt(blocks.count,paint.setHex(tint))
   blocks.setMatrixAt(blocks.count++,frame)
 }
 function wheel(x,y,z,a,w,r,lean=.056*r){
   frame.makeRotationFromEuler(euler.set(.04,a,PI*.5+lean,'YXZ')).setPosition(x,y,z)
   if(movingBody)frame.premultiply(kick)
   for(let i=0;i<2;i++){
     frame.scale(scale.set(i?.62:.56*w,i?1.11:.218*w,i?.62:.56*w))
     wheels.setColorAt(wheels.count,paint.setHex(i?0x544943:0x18171a))
     wheels.geometry.attributes.break27.setX(wheels.count,temp(x,y,z)*.27)
     wheels.setMatrixAt(wheels.count++,frame)
   }
 }
 function shadeAt(x,y,z,w,d,angle){
   frame.makeRotationY(angle).scale(scale.set(w,1,d)).setPosition(x,y+.009,z)
   shade.setMatrixAt(shade.count++,frame)
 }

 const engine=a=>a.key==='tractor'?-.55:isBus(a)?5.04:a.vehicle?(a.team?-1.96:-1.73):-1.39
 // Work in vehicle coordinates. All panels, glass and wheels inherit
 // the initial pitch and the smaller rebound before the shell settles.
 function recoil(a,y,t){
   movingBody=false
   if(t>=1.54)return
   if(shards.recoil(a,y,kick)){movingBody=true;return}
   if(t>=.74)return
   const angle=heading(a),dx=cos(angle),dz=-sin(angle)
   const h=t<.52?t*(.52-t)*6.4:(t-.52)*(.74-t)*5.83
   kick.makeRotationAxis(axle.set(dx,0,dz),h*(isBus(a)?.064:.35))
   pivot.set(a.x,y,a.z).applyMatrix4(kick)
   kick.setPosition(a.x-pivot.x,y-pivot.y+h*(isBus(a)?.32:1),a.z-pivot.z)
   movingBody=true
 }
 // A torn bonnet panel, a broken bumper strip, mirror glass and flakes
 // of paint follow individual arcs. Their endpoints are shared by all LODs.
 function scatter(a,y,t,id){
   const angle=heading(a),c=cos(angle),s=sin(angle),offset=engine(a)
   for(let i=0;i<12;i++){
     const seed=101*i+id*17,u=noise(seed),v=noise(seed+31),side=i%2?1:-1
     const stage=min(1,max(0,t-.041*i)/(.66+.53*u)),left=1-stage,h=4*stage*left
     const dx=side*(.55+(1.08+v*1.58)*stage)
     const dz=offset+(i%3?-1:1)*(1.03+u*2.07)*stage
     const x=a.x+dx*c+dz*s,z=a.z+dz*c-dx*s
     const w=i===0?.82:i===1?1.16:i===2?.24:.051+.27*u
     const d=i===0?.57:i===1?.083:i===2?.175:.043+.13*v
     const thick=i<2?.06:.026+.042*v
     const pitch=(u-.5)*.25+left*(5.1+v*4.8)
     const roll=(v-.5)*.14+side*left*3.35
     const tint=i===0?0x4a3936:i===1?0x645c53:i===2?0x6e7c81:i%4===0?0x88422e:i%3?0x352f30:0x5f5551
     const bottom=surface(x,z)+.028+thick*.4
     const Y=bottom+(y+.84-bottom)*left*left+(.53+2.29*u)*h
     part(x,Y,z,w,thick,d,tint,pitch,angle+u*2.79+left,roll,i<2?0:1+v)
   }
 }
 function wreck(a,base,age,id){
   const bus=isBus(a),large=!!a.vehicle,cargo=large&&!!a.team
   hotX=a.x+engine(a)*sin(heading(a));hotZ=a.z+engine(a)*cos(heading(a))
   hotY=base+(bus?1.65:large?1.28:1.04);hot=bus?.49:large?.73:1
   recoil(a,base,age)
   wreck27(a,base,part,wheel)
   movingBody=false;hot=0
   scatter(a,base,age,id)
   shadeAt(a.x,base,a.z,a.key==='tractor'?2:bus?3.45:cargo?3.0:large?2.8:2.5,a.key==='tractor'?3.7:bus?13.3:cargo?6.1:large?5.5:5.1,heading(a))
 }
 function burn(a,y,id,age,d){
   audible(a,d,age)
   const angle=heading(a),bus=isBus(a),truck=!!a.vehicle
   const off=engine(a)
   const x=a.x+off*sin(angle),z=a.z+off*cos(angle)
   glow(x,z,kLight(bus,truck,age,id),bus?5.4:truck?4.4:3.83)
   fx.burning(x,y+(a.key==='tractor'?.91:bus?1.4:truck?1.01:.79),z,(id*7.451)%19,age,bus?1.85:truck?1.33:1,d>37*37)
 }
 function kLight(bus,truck,t,id){
   const common=(.54+.36*(1-ramp(t,1.1,7.8))+.08*sin(clock*7+id)+.06*cos(clock*12.87-id))
   return (bus?1.5:truck?1.3:1)*common+2.1*(1-ramp(t,.08,.69))
 }
 function fall({a,base,chunks},age){
   if(a.kind===2){
     if(age>.105)wreck(a,base,age,a.id)
     return
   }else if(inside27(a.f,a.x,a.z))shadeAt(a.x,base,a.z,min(16,a.w),min(16,a.d),0)
   drop27(chunks,age,part)
 }
 function landslide({a,hit,chunks},age){
   if(age>4.28||a.kind===2)return
   const stone=!!a.kind,N=min(stone?19:32,chunks.length)
   for(let i=0;i<N;i++){
     const p=chunks[floor(i*chunks.length/N)],u=(age-.17-p.delay*.56)/3.39
     if(u<=0||u>=1)continue
     const r=(stone?.81:min(2.76,.71+a.h*.1))*(1.6+4.92*u)
     fx.puff(p.x+u*(2.17+p.sx),p.y+u*min(6,a.h*.48+1.49),p.z+u*p.sz,r,
       .87*(1-u*u)*ramp(u,0,.091),i+u*1.96,i%3?0xb6a08b:0xddceba,0,u,r*.91,i*1.37)
   }
   if(!stone&&age>.073&&age<2.91&&(px-a.x)**2+(pz-a.z)**2<65**2){
     const ux=hit.x-a.x,uz=hit.z-a.z,d=max(.01,sqrt(ux*ux+uz*uz))
     const size=min(2.2,.64+a.h*.076)
     for(let i=0;i<10;i++){
       const u=(age-.073-.28*noise(i+a.id))/2.58
       if(u<0||u>1)continue
       const k=noise(i*19+a.id),push=(.84+3*u+.91*k)*size/d
       const side=(i-4.5)*.68*size*(.51+u*2.94)/d
       const r=size*(1.26+5.89*u+1.19*k)
       const x=hit.x+ux*push+uz*side,z=hit.z+uz*push-ux*side
       fx.puff(x,surface(hit.x,hit.z)+.11+(1.17+k)*u*size,z,r,
         .79*(1-u*u)*ramp(u,0,.066),i+u*1.31,i%2?0x887971:0xb29f8d,0,u,r*(.72+.34*k),k*6.25)
     }
   }
   flash(hit,age)
   fx.blast(hit.x,hit.y+surface(hit.x,hit.z),hit.z,age,stone?1.58:2.41,a.id,true)
 }
 // Store only the settled ranges of a site. Advancing to the next
 // street is mostly copying contiguous typed arrays instead of rebuilding
 // rotations, colors, soot values and wheel matrices for thousands of parts.
 function stash(m,first){
   if(first===m.count)return null
   const copy=a=>a?.array.slice(first*a.itemSize,m.count*a.itemSize)
   return {n:m.count-first,pose:copy(m.instanceMatrix),color:copy(m.instanceColor),grain:copy(m.geometry.attributes.break27)}
 }
 function paste(m,range,n=range?.n||0){
   if(!n)return
   const copy=(a,arr)=>a.array.set(n===range.n?arr:arr.subarray(0,n*a.itemSize),m.count*a.itemSize)
   copy(m.instanceMatrix,range.pose)
   if(range.color)copy(m.instanceColor,range.color)
   if(range.grain)copy(m.geometry.attributes.break27,range.grain)
   m.count+=n
 }
 function settled(row){
   const rec=row.cached
   if(rec.block){
     paste(blocks,rec.block);paste(wheels,rec.tyre);paste(shade,rec.under)
   }else{
     const b=blocks.count,w=wheels.count,s=shade.count
     fall(row,Infinity)
     rec.block=stash(blocks,b);rec.tyre=stash(wheels,w);rec.under=stash(shade,s)
   }
 }
 function distant(a,limit){
   const rec=outskirts.get(a.id)
   if(rec&&rec.n>=limit){
     paste(blocks,rec,limit)
     return limit
   }
   const b=blocks.count
   const emitted=farRuins27(a,vehicleY(a),part,limit)
   if(emitted)outskirts.set(a.id,stash(blocks,b))
   return emitted
 }
 function updateNear(city,x,z){
   near.length=far.length=0
   // The journal is append-only for the round. Beyond 128 sites it is
   // worth using the coarse index instead of revisiting every fallen ID.
   if(city.fallen.length<=128){
     for(const a of city.fallen){
       const d=(x-a.x)**2+(z-a.z)**2
       if(d<240**2)near.push({a,d})
     }
   }else{
     while(grouped<city.fallen.length){
       const a=city.fallen[grouped++],key=floor(a.x/128)*4096+floor(a.z/128)
       let row=sectors.get(key)
       if(!row)sectors.set(key,row=[])
       row.push(a)
     }
     for(let u=floor((x-240)/128);u<=floor((x+240)/128);u++)
     for(let v=floor((z-240)/128);v<=floor((z+240)/128);v++){
       const row=sectors.get(u*4096+v)
       if(row)for(const a of row){
         const d=(x-a.x)**2+(z-a.z)**2
         if(d<240**2)near.push({a,d})
       }
     }
   }
   near.sort((a,b)=>a.d-b.d||a.a.id-b.a.id)
   let k=0
   while(k<near.length&&k<maxLots&&near[k].d<153**2)k++
   for(let i=k;i<near.length;i++)far.push(near[i])
   near.length=k
   // Reordering Map entries keeps the most recently seen sets. Cap the
   // two caches even when the entire simulation has been levelled.
   if(outskirts.size>850){
     const current=new Set(far.map(row=>row.a.id))
     for(const id of outskirts.keys())if(!current.has(id))outskirts.delete(id)
   }
   oldX=x;oldZ=z;count=city.fallen.length;dirty=true
   if(!near.length){if(heaps)heaps.mesh.visible=false;return}
   if(!root)init()
   let plots=0
   for(const row of near)if(!row.a.kind)plots++
   heaps.begin(plots)
   for(let i=0;i<near.length;i++){
     const row=near[i],{a,d}=row,hit=city.point(a)
     const tier=i<7&&d<47**2?0:i<16&&d<84**2?1:2
     const budget=a.kind===1?min(128,tier===2?79:128):a.kind===2?12:tier===0?207:tier===1?107:49
     let cached=piecesById.get(a.id)
     if(!cached){
       const full=a.kind===2?[]:debris27(a,hit,surface,statueRuins27,a.kind===1?128:207)
       cached={full}
     }else piecesById.delete(a.id)
     row.cached=cached
     piecesById.set(a.id,cached)
     if(cached.budget!==budget){
       cached.budget=budget;cached.block=null
       cached.chunks=a.kind?cached.full.slice(0,budget):select27(cached.full,budget)
     }
     row.hit=hit;row.base=vehicleY(a);row.chunks=cached.chunks
     heaps.add(a,tier,times.get(a.id)??-100)
   }
   heaps.end()
   for(const id of piecesById.keys()){
     if(piecesById.size<=72)break
     piecesById.delete(id)
   }
 }
 function upload(m,from=0){
   m.visible=m.count>0
   if(!m.visible||m.count<=from)return
   for(const attr of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.break27])if(attr){
     // An invisible prefix may have changed while the tab was suspended.
     const offset=attr.updateRanges.length?0:from
     attr.clearUpdateRanges();attr.addUpdateRange(offset*attr.itemSize,(m.count-offset)*attr.itemSize);attr.needsUpdate=true
   }
 }
 function impact(g,a,type){
   const d=(g.p.x-a.x)**2+(g.p.z-a.z)**2
   if(d>68**2)return
   g.play?.(type===2?'wreck27':type===1?'stone27':'collapse27')
   if(d<36**2)g.emit?.('shake',(.19+.074*(2-type))*(1-sqrt(d)/36))
 }
 let b0=0,w0=0,s0=0,rolling=0
 function update(g,dt,menu,camera,rooms){
   fire.power=lightScore=light.z=0
   const s=g.disaster,city=s?.structures
   const joining=previous!==city
   if(joining){
     previous=city;stamp=count=clock=rolling=0;oldX=oldZ=Infinity;previousCars=-1;dirty=true
     grouped=0;sectors.clear();outskirts.clear();shards.reset();nextRestore=0
     near.length=far.length=carTimes.length=carsAt.length=0;times.clear();piecesById.clear();strikes.clear()
     if(root){root.visible=false;heaps.mesh.visible=false}
     // Never replay historical explosions on a new device.
     if(city)stamp=city.changesAfter(-1,id=>{const row=city.holes?.get(id);if(row)started.add(row)})
   }
   if(!city||menu){
     if(root)root.visible=false
     return
   }
   clock+=max(0,dt||0)
   const {x,z}=g.p
   px=x;pz=z
   stamp=city.changesAfter(stamp,id=>{
     const a=city.items[id]
     const h=city.hp[id],plan=city.holes?.get(id)
     const silent=city.historical?.has(id)
     if(!h)shards.drop(id,silent?undefined:clock)
     if(silent){if(plan)started.add(plan);return}
     const p=plan?.point||city.point(a)
     const d=(p.x-x)**2+(p.z-z)**2
     if(d>=115**2)return
     if(h){
       if(plan){
         if(started.has(plan))return
         started.add(plan)
         if(d<52**2)shards.start(a,p,plan,clock)
         if(strikes.size<6||strikes.has(id))strikes.set(id,{at:clock,p,cut:plan.cuts.at(-1)})
         if(d<46**2)impact(g,p,1)
       }else if(h<=50&&strikes.size<6)strikes.set(id,{at:clock,p})
     }else{
       strikes.delete(id)
       if(times.size<10&&!times.has(id)){
         times.set(id,clock);impact(g,a,a.kind)
         if(d<64**2)shards.start(a,p,null,clock)
       }
     }
   })
   for(const [id,t] of times)if(clock-t>4.28){times.delete(id);dirty=true}
   for(const [id,u] of strikes)if(clock-u.at>(u.cut?4.3:1.41))strikes.delete(id)
   if(city.fallen.length&&(count!==city.fallen.length||(x-oldX)**2+(z-oldZ)**2>=10**2))updateNear(city,x,z)
   const heavy=s.vehicles||[],fleet=g.cars,total=fleet.length+heavy.length
   let cars=0,airborne=0
   for(let i=0;i<total;i++){
     const c=i<fleet.length?fleet[i]:heavy[i-fleet.length]
     if(!worn(c)){
       if(carTimes[i]!=null)shards.clearFleet(i)
       carTimes[i]=null;continue
     }
     if(carTimes[i]==null){
       carTimes[i]=joining?-100:clock
       if(!joining){
         impact(g,c,2)
         if((c.x-x)**2+(c.z-z)**2<51**2)shards.start(c,{x:c.x,y:1,z:c.z},null,clock,i)
       }
     }
     if((x-c.x)**2+(z-c.z)**2<166**2){
       cars|=1<<i
       if(clock-carTimes[i]<1.68)airborne|=1<<i
       const k=i*3,yaw=heading(c)
       if(carsAt[k]!==c.x||carsAt[k+1]!==c.z||carsAt[k+2]!==yaw){
         carsAt[k]=c.x;carsAt[k+1]=c.z;carsAt[k+2]=yaw;dirty=true
       }
     }
   }
   if((rooms?.size||near.length)&&clock>=nextRestore){
     nextRestore=clock+.043
     shards.restore(rooms,near,clock,x,z)
   }
   if(!near.length&&!far.length&&!cars&&!strikes.size&&!shards.size){if(root)root.visible=false;previousCars=-1;return}
   if(!root)init()
   root.visible=true
   elapsed.value=heaps.progress.value=clock
   const refresh=dirty||previousCars!==cars||airborne!==rolling
   rolling=airborne
   previousCars=cars;dirty=false
   fx.begin(clock,camera)
   if(shards.frame(clock,x,z,splinter,fx,footprint,clear)){
     upload(chips);upload(contacts)
   }
   if(refresh){
     // Settled geometry never needs to be resubmitted while a new wall falls.
     blocks.count=shade.count=wheels.count=0
     for(let i=0;i<total;i++){
       if(!((cars&~airborne)&(1<<i)))continue
       const c=i<fleet.length?fleet[i]:heavy[i-fleet.length]
       wreck(c,vehicleY(c)+city.lift(c.x,c.z),Infinity,i)
     }
     for(const row of near)if(!times.has(row.a.id))settled(row)
     // Distant shells cost one to twelve instanced pieces and contribute
     // no new draw calls. Reserve at least one silhouette for each site.
     let remaining=farBudget,weight=0
     for(const {a} of far)weight+=a.kind?5:3
     for(let i=0;i<far.length;i++){
       const {a}=far[i],cost=a.kind?5:3
       const share=min(remaining-(far.length-i-1),floor(remaining*cost/weight))
       remaining-=distant(a,min(a.kind?12:10,max(1,share)))
       weight-=cost
     }
     b0=blocks.count;w0=wheels.count;s0=shade.count
   }
   blocks.count=b0;shade.count=s0;wheels.count=w0
   for(const row of near){
     const t=times.get(row.a.id)
     if(t==null)continue
     fall(row,clock-t)
     landslide(row,clock-t)
   }
   if(times.size)for(const {a} of far){
     const t=times.get(a.id)
     if(t==null)continue
     const hit=city.point(a),age=clock-t
     if(a.kind===2)burn(a,vehicleY(a),a.id,age,(a.x-x)**2+(a.z-z)**2)
     else fx.blast(hit.x,hit.y+surface(hit.x,hit.z),hit.z,age,a.kind?1.58:2.41,a.id,true)
   }
   for(const [id,{at,p,cut}] of strikes){
     flash(p,clock-at)
     if(cut)fx.breach(cut,surface(p.x,p.z),clock-at,id)
     else fx.blast(p.x,p.y+surface(p.x,p.z),p.z,clock-at,1.36,id,true)
   }
   for(let i=0;i<total;i++){
     if(!(cars&(1<<i)))continue
     const c=i<fleet.length?fleet[i]:heavy[i-fleet.length]
     const d=(x-c.x)**2+(z-c.z)**2
     const base=vehicleY(c)+city.lift(c.x,c.z)
     if(airborne&(1<<i))wreck(c,base,clock-carTimes[i],i)
     if(d<96**2)burn(c,base,i,clock-carTimes[i],d)
   }
   for(const {a,d,base} of near)if(a.kind===2&&d<96**2)
     burn(a,base,a.id,clock-(times.get(a.id)??-100),d)
   if(refresh||times.size||airborne){
     upload(blocks,refresh?0:b0);upload(wheels,refresh?0:w0);upload(shade,refresh?0:s0)
   }
   upload(fx.cloud)
 }
 update.shards=shards
 update.light=light
 update.fire=fire
 update.prime=()=>{
   shards.prime()
   if(!root){init();root.visible=false}
 }
 return update
}
