import {portalView28} from './portalView28.js'
import {cityWear27} from './cityWear27.js'
import {createPlaza18} from './plaza18.js'
import {createBulevar18} from './bulevar18.js'
import {createFront18} from './front18.js'
import {createHitna18} from './hitna18.js'
import {createNis18} from './nis18.js'
import {createResavaFlats17} from './resavaFlats17.js'
import {createQuay17} from './quay17.js'
import {createCourts16} from './courts16.js'
import {createFence16} from './fence16.js'
import {createCampus16} from './schoolYard16.js'
import {createTopoljarPark15} from './topoljarPark15.js'
import {createQuayBridges17} from './quayBridge17.js'
import {createBridge14} from './most14.js'
import {plantPark15,createPark15} from './park15.js'
import {createCulture14,cultureKeys14} from './kultura14.js'
import {createPost14,postKeys14} from './posta14.js'
import {createDino13} from './dino13.js'
import {createTopoljar13} from './topoljar13.js'
import {schoolKeys13,createSchools13} from './schools13.js'
const custom13=new Set([1082292215,397367009,397475612,...cultureKeys14,...postKeys14,...schoolKeys13,397317285,397317286,-10634,397308359])
import * as T from 'three'
import {avenues} from './avenues10.js'
import {gardens19} from './gardens19.js'
import {oldMara27,bedsMara27} from './trg27.js'
import {data,outside,size,keyAt,ground,pairs,network,nearest} from './layout.js'
import {blocks} from './collision.js'
import {terrainTileSteps,createSurface} from './terrain.js'
import {createPlates} from './plates.js'
import pumpLots from './pump-lots.json'
import {overhead} from './layout.js'
import {createFuelDistrict} from './fuel4.js'
import {makeQuarter,commercialDetails,streetCafe7} from './carsija.js'
import {seats} from './promenade.js'
import {createShopfronts} from './shopfront.js'
import {shops,byBuilding} from './retail.js'
import {createArchitecture} from './buildings.js'
import {createVegetation} from './trees.js'
import {createFurniture} from './furniture.js'
import {createParkedCar} from './models.js'
import {createPools,plantPoolGrounds} from './pools.js'
import {createBusStation} from './station.js'
import {entry,makePorta} from './porta9.js'
import * as L from './landmarks.js'
import {shared} from './graphics.js'
const {floor,max,min,sin,cos,hypot,abs}=Math
const rand=s=>{let x=Math.imul(0x3a2dd157,s+41);x=Math.imul(x^(x>>>16),0x33439ab3);return ((x^(x>>>16))>>>0)/4294967296}
const palette=[0xe1e1dc,0x2b333d,0x435164,0x9e3136,0xa5bbc9,0x5a6970,0x1c355e,0xd2c6af,0x657587,0xb4b2ae]
import {fitGround20} from './ground20.js'
// Sectors are baked in absolute world coordinates. Test both the original
// sphere and the tighter box against the actual pass (including sun shadow
// and shop window cameras). Do not reuse visibility from a previous pass.
function intersectsSector(frustum){
 const geo=this.geometry
 return frustum.intersectsSphere(geo.boundingSphere)&&frustum.intersectsBox(geo.boundingBox)&&
   (!this.lens28.active||this.lens28.box(geo.boundingBox))
}
function updateStaticSector(force){
 // A complete sector is immutable. Streaming replaces the whole subtree.
 if(force||this.matrixWorldNeedsUpdate)T.Group.prototype.updateMatrixWorld.call(this,true)
}
export function city(scene){
 const wear=cityWear27(scene),lens28=portalView28()
 const solids=blocks(),tiles=new Map(),loaded=new Map()
 function cell(x,z){
   const key=keyAt(x,z)
   if(!tiles.has(key))tiles.set(key,{b:[],plants:[],props:[],car:[],grass:[]})
   return tiles.get(key)
 }
 for(let [id,x,z,points,kind,floors,front,name] of data.buildings){
   if(custom13.has(id)||pumpLots.includes(id)||id===398033592||id===397369133||id===397304220||id===397316542)continue
   const lot=cell(x,z),poly=pairs(points)
   lot.b.push({id,x,z,poly,kind,floors,front,name,shops:byBuilding.get(id)})
 }
 data.props.forEach(([x,z,a,k,w,name],seed)=>k!=='removed'&&cell(x,z).props.push({x,y:ground(x,z)+.05,z,a,k,w,name,seed,lines:overhead[seed]?.[0]??2,arm:overhead[seed]?.[1]||0}))
 data.plants.forEach(([x,z,h,k,style],seed)=>{
   if(!h||oldMara27(x,z,h,k))return
   const rec=cell(x,z)
   rec.plants.push({x,y:ground(x,z)+(style?.08:0),z,h,k,seed,style})
   if(!style&&k!==3&&seed%2===0&&hypot(x,z)>28){
     for(let i=1;i<=2;i++){
       let u=x+rand(seed+i*31)*1.43-.72,v=z+rand(seed+i*62)*1.43-.72
       rec.plants.push({x:u,z:v,y:ground(u,v),h:.18+rand(i+seed)*.32,k:4,seed:seed*3+i})
     }
   }
 })
 data.verge.forEach(([x,z,a,h],seed)=>cell(x,z).grass.push({x,z,a,h,seed}))
 data.parked.forEach(([x,z,a,lift=0],seed)=>cell(x,z).car.push({x,y:ground(x,z)+.068+lift,z,a,seed}))
 for(const [x,z,oct,a,h] of seats)cell(x,z).plants.push({x,y:ground(x,z)+.87,z,k:1,h,seed:Math.floor(53*z)})
 bedsMara27(cell,ground)
 plantPoolGrounds(cell,ground)
 plantPark15(cell,ground)
 const planting=avenues(tiles,cell)
 gardens19(cell)
 const sg=new T.Group(),pg=new T.Group(),lg=new T.Group()
 sg.matrixAutoUpdate=pg.matrixAutoUpdate=lg.matrixAutoUpdate=false
 scene.add(sg,pg,lg)
 const shopfronts=createShopfronts(shops),arch=createArchitecture({outside,nearest}),trees=createVegetation(shared.clock),furn=createFurniture(),surface=createSurface()
 const plates=createPlates({data,ground,nearest,outside,shops})
 const places=[]
 for(const model of [createPlaza18(),...createBulevar18(),...createFront18(),createNis18(shared),createHitna18(),createBridge14(),...createQuayBridges17(surface.material),...createQuay17(),createResavaFlats17(),createPark15(),createTopoljarPark15(),createCourts16(),createFence16(),createCampus16(),createCulture14(),createPost14(),createTopoljar13(),createDino13(),...createSchools13().children]){
   const {x=-300,z=289,k='park13',radius=71}=model.userData
   // The Resava extends past the visibility radius of the school bridge.
   if(k==='most14')lg.add(model.children[1])
   model.updateMatrixWorld(true);lg.add(model)
   places.push({k,x,z,model,radius,extended:true})
 }
 const fuel=createFuelDistrict({roadMap:surface.roadMap,goodsImage:shopfronts.goodsImage})
 for(const stop of fuel.stops){places.push(stop);lg.add(stop.model);cell(stop.x,stop.z).props.push({x:stop.x,z:stop.z,k:'canopy',a:0})}
 const gate=makePorta(L.stonework,ground)
 lg.add(gate);places.push({k:'gate',model:gate,x:entry.x,z:entry.z})
 const builders={rail:L.createRail,mary:L.createMary,stevan:L.createStevan,museum:L.createMuseum,prestige:L.createPrestige,dome:L.createDome,church:L.createChurch,fountain:()=>L.createFountain(),fuel:L.createFuel,town:L.createTownHall,stadium:L.createStadium,jet:()=>L.createFountain(true)}
 const pts={rail:[-400,645,65,11,2.377],...data.landmarks,jet:[84.86,449.96,5,5,0],stadium:data.soccer[0]}
 for(const [k,[x,z,w,d,a]] of Object.entries(pts)){
   if(k==='fuel')continue
   const model=builders[k](w,d)
   model.position.set(x,ground(x,z)+({mary:.09,stevan:.09,fountain:.094,church:.046,museum:.045,town:.044,fuel:.01,jet:.036}[k]||.005),z)
   model.rotation.y=a;model.updateMatrixWorld(true);model.name=k
   model.traverse(o=>{if(o.isMesh){o.receiveShadow=true}})
   places.push({k,model,x,z})
   lg.add(model)
 }
 for(const [k,x,z,make] of [['pools',-360,228,createPools],['bus',-408,127,createBusStation]]){
   const model=make()
   model.position.y+=ground(x,z);model.name=k;model.updateMatrixWorld(true);lg.add(model);places.push({k,x,z,model})
 }
 for(let [x,z,lo,hi] of [[-34,43,0,76],[-53,110,76,139],[-71,184,139,249]]){
   let model=settle(makeQuarter(lo,hi))
   model.name='Čaršija '+lo;model.updateMatrixWorld(true)
   lg.add(model);places.push({k:'bazaar',x,z,model})
 }
 const localStreet=settle(commercialDetails())
 localStreet.name='Svetog Save / Ustanička'
 places.push({k:'victor',x:-118,z:133,model:localStreet})
 lg.add(localStreet)
 const cafe=settle(streetCafe7())
 cafe.name='Svetog Save · bašta'
 places.push({k:'biser',x:45,z:375,model:cafe})
 lg.add(cafe)
 // A reduction changes only the index count. Use the nearest edge of
 // the landmark, with separate enter and leave distances to avoid flicker.
 for(const place of places){
   wear.staticPlace(place)
   const pieces=[]
   place.model.traverse(o=>{if(o.geometry?.userData.stops)pieces.push(o.geometry)})
   place.parts=pieces
   if(!place.radius)place.radius=pts[place.k]?Math.hypot(pts[place.k][2],pts[place.k][3])*.5:24
 }
 function parked(list){
  const root=new T.Group()
  for(const c of list){
   const model=createParkedCar(palette[(c.seed*7+floor(rand(c.seed)*9))%palette.length],Math.imul(c.seed,11)>>>0)
   wear.car(model,c.seed)
   model.position.set(c.x,c.y,c.z);model.rotation.y=c.a
   model.updateMatrix();model.matrixAutoUpdate=false
   model.traverse(m=>{if(m.isMesh){m.userData.keep=true;m.receiveShadow=true;m.castShadow=true}})
   root.add(model)
  }
  return root
 }
 const active=new Map()
 let step20=''
 const trace20=typeof __TEST__!=='undefined'&&__TEST__
 // Removing an entire district used to also delete all its GL buffers in
 // the same frame. Detach now and give driver cleanup a separate time slice.
 // Shared (keep) meshes remain owned by their respective caches as before.
 const retired20=[]
 function release(o){
   if(!o)return
   o.removeFromParent()
   o.traverse(m=>{wear.detach(m);if(m.isMesh&&!m.userData.keep)retired20.push(m.geometry)})
 }
 function collect20(urgent){
   if(!retired20.length)return
   const limit=urgent?Infinity:performance.now()+.45
   do{
     retired20.pop().dispose()
   }while(retired20.length&&(urgent||retired20.length>96||performance.now()<limit))
 }
 // Buildings and planting use spatially stable 64 m batches in the inner
 // ring. Crossing a boundary replaces just the affected batch. No objects
 // are sampled against a stale player position while waiting in the queue.
 function settle(group){
   group.traverse(o=>{
     const p=o.geometry?.attributes.position
     if(!p)return
     const a=p.array
     for(let k=0;k<a.length;k+=3)a[k+1]+=ground(a[k],a[k+2])
     o.geometry.computeBoundingSphere()
   })
   return group
 }
 function pieces(cell){
   if(cell.sectors)return cell.sectors
   const result=Array.from({length:4},()=>({b:[],plants:[],props:[],car:[],grass:[]}))
   for(const name of ['b','plants','props','car','grass'])for(const o of cell[name]){
     const id=(floor(o.x/64)&1)+2*(floor(o.z/64)&1)
     result[id][name].push(o)
   }
   return cell.sectors=result
 }
 function* batch(info,level){
   const root=new T.Group()
   const {b,props,car}=info
   const plants=level===2?[...info.plants]:info.plants
   if(level===2)for(const {x,z,a,h,seed} of info.grass){
      const n=[5,9,14][q]
      for(let j=0;j<n;j++){
       const dir=seed*54+j,offset=(rand(dir)-.5)*6,spread=rand(dir+21)-.5
       let u=x+offset*cos(a)-spread*sin(a),v=z+offset*sin(a)+spread*cos(a)
       plants.push({x:u,y:ground(u,v),z:v,k:4,h:h*(.71+rand(dir+310)*.67),seed:dir})
      }
   }
   if(b.length){
     if(trace20)step20='build';const facades=yield* arch.stages(b,level)
     if(trace20)step20='ground';root.add(yield* fitGround20(facades))
     yield
   }
   if(plants.length){if(trace20)step20='plants';root.add(trees.build(plants,level));yield}
   if(b.length&&level===2){if(trace20)step20='signs';root.add(plates.build(b,level));yield}
   if(level>0){
     if(props.length){if(trace20)step20='props';root.add(furn.build(props,level));yield}
     if(car.length){if(trace20)step20='cars';root.add(parked(car));yield}
     const local=b.flatMap(obj=>obj.shops||[])
     if(local.length){
       if(trace20)step20='shop'
       root.add(yield* shopfronts.batches20(local,level))
       yield
     }
   }
   // Tile meshes are fixed in world space. Vegetation motion and window
   // light are shader uniforms. Static matrices only need composing once.
   root.traverse(o=>{
     if(o.matrixAutoUpdate){o.updateMatrix();o.matrixAutoUpdate=false}
     if(o.isMesh&&o.geometry.userData.worldBounds){
       o.lens28=lens28
       o.intersectsFrustum=intersectsSector
     }
   })
   root.updateMatrixWorld=updateStaticSector
   return root
 }
 const stats={terrain:0,full:0,sector:0,up:0,down:0,peakQueue:0,
   nearLateFrames:0,minPendingDistance:null,closestPending:null}
 function* build(request){
   const {i,j,id,d,sector}=request
   let mask=request.mask
   const old=loaded.get(id),cell=tiles.get(id)
   if(sector!==undefined){
     const flag=1<<sector
     const high=mask&flag
     const model=yield* batch(pieces(cell)[sector],high?2:1)
     if(trace20)step20='release';old.root.add(model);if(wear.active)model.traverse(wear.track);release(old.parts[sector]);old.parts[sector]=model
     old.mask=high?old.mask|flag:old.mask&~flag
     stats.sector++;if(high)stats.up++;else stats.down++
     return
   }
   const root=new T.Group(),groundDetail=d>0
   root.matrixAutoUpdate=false
   let mesh=old?.mesh
   if(old?.groundDetail!==groundDetail){
     if(trace20)step20='terrain';mesh=yield* terrainTileSteps(i,j,surface.material,groundDetail)
     yield
   }
   let parts
   if(cell){
     if(d===2){
       // A moving observer may change the requested quadrant while a
       // building is being assembled. Keep finished work on its siblings.
       const quadrants=pieces(cell)
       parts=new Array(4)
       let todo=15
       while(todo){
         // Finish the low quadrants first. The most recent prediction
         // then determines which expensive facades actually need detail.
         const available=(todo&~request.mask)||todo
         const bit=available&-available,k=31-Math.clz32(bit)
         mask=(mask&~bit)|(request.mask&bit)
         const next=yield* batch(quadrants[k],mask&bit?2:1)
         if(parts[k])release(parts[k])
         parts[k]=next
         todo=(todo&~bit)|(mask^request.mask)
       }
       root.add(...parts)
     }else root.add(yield* batch(cell,d))
   }
   if(trace20)step20='change';if(old?.mesh!==mesh){release(old?.mesh);sg.add(mesh);stats.terrain++}
   pg.add(root);if(wear.active)root.traverse(wear.track);release(old?.root)
   loaded.set(id,{root,d,mask,parts,mesh,groundDetail,i,j,x:cx,z:cz})
   stats.full++
 }
 const backdrop=new T.Mesh(new T.CircleGeometry(3100,64),new T.MeshBasicMaterial({color:0x748756}))
 backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-5;backdrop.renderOrder=5;scene.add(backdrop)
 let queue=[],cx=1e5,cz=1e5,q=-1,sun=-1,updated=0
 surface.prime(tiles)
 const ready=Promise.all([surface.ready,trees.ready,shopfronts.ready,fuel.ready,arch.ready,furn.ready])
 let lastx,lastz,lastHX=0,lastHZ=0
 let prevX,prevZ,prevTime,vx=0,vz=0,wasDriving=false
 function edgeSq(a,b,half){
   const dx=max(0,abs(a)-half),dz=max(0,abs(b)-half)
   return dx*dx+dz*dz
 }
 function recordBacklog(x,z){
   // Distances are to the physical footprint, not the centre, nor the
   // predicted path. Count a frame only after spending its upload budget.
   let nearest=Infinity
   for(let n=0;n<queue.length;n++){
     const o=queue[n]
     if(!o.up)continue
     const dx=(o.i+.5)*size-x,dz=(o.j+.5)*size-z
     if(o.up===16)nearest=min(nearest,edgeSq(dx,dz,64))
     else for(let k=0;k<4;k++)if(o.up&(1<<k))
       nearest=min(nearest,edgeSq(dx+(k&1?32:-32),dz+(k&2?32:-32),32))
   }
   stats.minPendingDistance=nearest===Infinity?null:Math.sqrt(nearest)
   if(nearest<=625)stats.nearLateFrames++
   if(nearest!==Infinity)stats.closestPending=min(stats.closestPending??Infinity,stats.minPendingDistance)
 }
 function update(x,z,time,quality,force=false,vehicle=null){
   const displacement=(x-cx)**2+(z-cz)**2,jump=displacement>137*137
   const elapsed=time-prevTime
   // A cinematic orbit can also run while the in-game clock is frozen.
   const dt=elapsed===0&&(x!==prevX||z!==prevZ)?1/24:elapsed
   // Dolly and free cameras have no vehicle. Estimate their velocity
   // from the observed position. Ignore time jumps, cuts and teleporting.
   if(!vehicle&&!wasDriving&&!jump&&!force&&dt>0&&dt<.26){
     const dx=(x-prevX)/dt,dz=(z-prevZ)/dt
     if(dx*dx+dz*dz<180*180){
       const gain=min(1,dt*9)
       vx+=(dx-vx)*gain;vz+=(dz-vz)*gain
     }else vx=vz=0
   }else if(force||jump||vehicle||wasDriving||dt<0||dt>=.26)vx=vz=0
   prevX=x;prevZ=z;prevTime=time;wasDriving=!!vehicle
   const rate=vehicle?0:Math.sqrt(vx*vx+vz*vz)
   const sp=vehicle?(vehicle.speed||0):max(0,rate-4)
   // Retain the original draw radii and shift budget, with additional
   // lead for fast motion. Reversing keeps the lookahead behind the car.
   const shift=vehicle&&quality===1?min(14,max(0,abs(sp)-9)):0
   const extent=[299,407,574][quality],mid=[99,146,197][quality]-shift,near=[57,75,99][quality]-shift
   const lead=sp===0?0:Math.sign(sp)*(min(60,abs(sp)*1.67+min(10,abs(sp)))+shift)
   const hx=vehicle?-sin(vehicle.angle||0)*lead:rate>4?vx*lead/rate:0
   const hz=vehicle?-cos(vehicle.angle||0)*lead:rate>4?vz*lead/rate:0
   // An approaching road segment gets its upgrades earlier. The retention
   // test uses the current position too, including in reverse and on U-turns.
   function distance(dx,dz){
     const t=min(1,max(0,(dx*hx+dz*hz)/(lead*lead+.01)))
     return Math.sqrt((dx-t*hx)**2+(dz-t*hz)**2)
   }
   if(force||q!==quality||displacement>6.5*6.5||(lastHX-hx)**2+(lastHZ-hz)**2>100){
    const previous=jump||force||q!==quality?null:queue
    cx=x;cz=z;q=quality;lastHX=hx;lastHZ=hz
    queue=[];active.clear()
    const margin=extent+max(29,abs(lead))
    for(let i=floor((x-margin)/size);i<=floor((x+margin)/size);i++)
    for(let j=floor((z-margin)/size);j<=floor((z+margin)/size);j++){
     const id=i+','+j,dx=(i+.5)*size-x,dz=(j+.5)*size-z,old=loaded.get(id)
     const here=edgeSq(dx,dz,64)
     const r=Math.sqrt(lead?min(here,edgeSq(dx-hx,dz-hz,64),edgeSq(dx-hx*.5,dz-hz*.5,64)):here)
     if(r>extent+(old?28:0))continue
     let d=r<mid+(old?.d>0?29:0)?1:0,mask=0,priority=Infinity
     if(r<near+(old?.d===2?38:0)&&tiles.has(id)){
       for(let k=0;k<4;k++){
         const a=dx+(k&1?32:-32),b=dz+(k&2?32:-32)
         const gap=edgeSq(a,b,32),along=distance(a,b),retained=old?.mask&(1<<k)
         // Diagonal corners of 64 m quadrants can be 45 m nearer than
         // their centres. Guard the pavement directly around the observer.
         if(along<near+(retained?22:0)||gap<(retained?40*40:32*32)){
           mask|=1<<k
           priority=min(priority,.6*along+.4*Math.sqrt(gap)-58)
         }
       }
       if(mask||old?.d===2)d=2
     }
     // Keep the already-built medium quadrants when exiting the inner
     // ring. On return only the sectors actually approaching the camera
     // need to be changed. Drop them normally at the outer boundary.
     if(old?.parts&&d>0) d=2
     active.set(id,d)
     if(!old||old.d!==d){
       // Bit 4 means the whole tile lacks at least medium detail.
       const up=!d?0:!old?.d?16:mask
       if(d!==2)priority=r+(old?.d>d?155:0)
       queue.push({id,i,j,d,r,mask,up,priority})
     }
     else if(d===2&&old.mask!==mask){
       for(let k=0;k<4;k++)if((old.mask^mask)&1<<k){
         const a=dx+(k&1?32:-32),b=dz+(k&2?32:-32)
         const up=mask&1<<k
         const rank=up ? .6*distance(a,b)+.4*Math.sqrt(edgeSq(a,b,32))-58 : distance(a,b)+79
         queue.push({id,i,j,d,r,mask,up,sector:k,priority:rank})
       }
     }
    }
    for(let [id,part] of loaded)if(!active.has(id)){
     release(part.mesh);release(part.root);loaded.delete(id)
    }
    // A replacement becomes visible only after every material and tree
    // is ready. Carry a matching partially assembled batch across replans.
    if(previous)for(const o of previous)if(o.iter){
      const index=queue.findIndex(t=>o.id===t.id&&o.d===t.d&&o.sector===t.sector&&
       (o.sector==null||!((o.mask^t.mask)&1<<o.sector)))
      // A closer replacement can preempt even a partially built tile.
      // Its generator is retained until its own priority rises again.
      if(index>=0)queue[index]=Object.assign(o,queue[index])
    }
    queue.sort((a,b)=>b.priority-a.priority)
    stats.peakQueue=max(stats.peakQueue,queue.length)
   }
   const start=performance.now()
   updated=0
   const urgent=jump||force,budget=abs(sp)>10?1.28:1.85
   while(queue.length){
    const item=queue[queue.length-1]
    if(!item.iter)item.iter=build(item)
    const t20=trace20?performance.now():0
    if(trace20)step20=item.stage20||'start'
    const finished20=item.iter.next().done
    if(trace20)item.stage20=step20
    if(trace20&&performance.now()-t20>2&&!(stats.slow20?.length>=512))(stats.slow20??=[]).push([step20,item.id,item.sector,item.d,Math.round((performance.now()-t20)*10)*.1,Math.round(x),Math.round(z)])
    if(finished20){
      queue.pop()
      // Farther replacements cannot touch the local shadow camera.
      if(item.d>0&&item.r<[46,69,92][quality])updated++
    }
    if(!urgent&&performance.now()-start>=budget)break
   }
   if(trace20)stats.retiringMax=Math.max(stats.retiringMax||0,retired20.length)
   collect20(urgent)
   if(trace20)stats.retiring=retired20.length
   recordBacklog(x,z)
   if(lastx===undefined||hypot(x-lastx,z-lastz)>21){
     const local=[]
     for(let i=floor((x-175)/size);i<=floor((x+175)/size);i++)
     for(let j=floor((z-175)/size);j<=floor((z+175)/size);j++)if(tiles.has(i+','+j))local.push(tiles.get(i+','+j))
     surface.ambient(x,z,local);lastx=x;lastz=z
   }
   backdrop.position.set(x,-19,z)
   for(let a of places){
     if(a.model.userData.gone27){a.model.visible=false;continue}
     const d=hypot(a.x-x,a.z-z)
     a.model.visible=d<([151,235,344][q]+(a.k==='most14'?235:a.extended?a.radius+26:a.k==='stadium'||a.k==='pools'?54:0)+(a.model.visible?25:0))
     if(a.model.visible&&a.parts.length){
       // Avoid drawing full campus details through adjacent landmarks.
       const gap=a.k.endsWith('18')?d*1.25-a.radius*1.19:a.k==='park15'||a.k==='topPark15'||a.k.endsWith('16')?d*1.52-a.radius*.87:a.k==='most14'?d*1.9-27:a.k==='park13'?d*1.95-41:a.k==='agro13'||a.k==='zmaj13'?d*1.63-a.radius*.74:d-a.radius
       const tier=gap>[100,124,181][q]+(a.tier===0?-9:0)?0:gap>[60,72,106][q]+(a.tier<2?-8:0)?1:2
       if(a.tier!==tier){
          for(let g of a.parts)g.setDrawRange(0,g.userData.stops[tier])
          a.model.userData.setTier15?.(tier)
          a.tier=tier
       }
     }
     if(a.model.visible&&a.model.userData.update)a.model.userData.update(time)
   }
   if(sun!==shared.twilight.value){
     sun=shared.twilight.value
     L.setLandmarkDusk?.(sun)
   }
   return !!updated
 }
 return {ready,update,stats,wear,probe28:arch.probe28,planting,lens28,exteriors28:[sg,pg,lg,backdrop],groundGroup:sg,blocks:solids,tiles,loaded,places,get pending(){return queue.length}}
}
