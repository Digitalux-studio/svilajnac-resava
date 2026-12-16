'use strict'
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {buildSync}=require('esbuild')
const {min,max,abs,floor,hypot}=Math
let app
before(async()=>{
  // Compile the production generators in memory and expose their private
  // batch entry to the tests. No DOM, texture fetches or game build.
  const src=path.join(__dirname,'src')
  const contents=fs.readFileSync(path.join(src,'buildings.js'),'utf8')+[
    '\nexport {T,buildOne,Batch,canopy}',
    "export {data,network,foot,nearest,outside,pairs,ground,size} from './layout.js'",
    "export {shops,byBuilding} from './retail.js'",
    "export {homeNumbers} from './plates.js'",
    "export {paveStreets} from './streets6.js'",
    "export {fitGround20} from './ground20.js'",
    "export {Game,initPhysics} from './simulation.js'",
    "export {blocks} from './collision.js'",
    "export {createStructures} from './destruction26.js'",
    "export {validSurface} from './traffic12.js'",
    "export {terrainTile} from './terrain.js'"
  ].join('\n')
  const {outputFiles}=buildSync({stdin:{contents,resolveDir:src},bundle:true,write:false,
    platform:'node',target:'node22',format:'cjs',loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
  const mod={exports:{}}
  new Function('module','require',outputFiles[0].text)(mod,require)
  app=mod.exports
  await app.initPhysics()
})

test('all 137 tour cameras are on the corresponding street and every outlet has a parcel',()=>{
  const tour=require('./src/street-tour.json')
  const {data,network,foot,ground,homeNumbers,shops}=app
  assert.equal(tour.length,137)
  assert.equal(new Set(tour.map(t=>t.name)).size,137)
  for(const {name,eye} of tour){
    const [x,z]=eye
    const nearest=min(...network.filter(r=>r[5]===name).map(r=>foot(x,z,r).d))
    assert.ok(nearest<.01,name+' misses street by '+nearest+' m')
    assert.ok(eye.every(Number.isFinite)&&Number.isFinite(ground(x,z)),name)
  }
  const ids=new Set(data.buildings.map(b=>b[0]))
  assert.equal(ids.size,9215)
  assert.equal(shops.length,304)
  for(const shop of shops)assert.ok(ids.has(shop.building),shop.id)
  const assigned=homeNumbers(data.buildings)
  assert.equal(assigned.size,3341)
  const pins=[...assigned.values()].flat()
  assert.equal(pins.length,3606)
  assert.equal(new Set(pins).size,pins.length)
})

// Convex clipping in X,Z retains a vertical wall even when its plan area is
// zero. The third coordinate, when supplied, is height in the terrain frame.
const side=([x,z],[a,b],[u,v])=>(a-x)*(v-z)-(b-z)*(u-x)
function clip(poly,evaluate){
  if(!poly.length)return []
  const out=[]
  let a=poly.at(-1),d=evaluate(a)
  for(const b of poly){
    const f=evaluate(b)
    if((d<0)!==(f<0))out.push(a.map((v,k)=>v+(b[k]-v)*d/(d-f)))
    if(f>=0)out.push(b)
    a=b;d=f
  }
  return out
}
function intersection(p,t,margin=0){
  const sign=Math.sign(side(...t))
  if(!sign)return []
  for(let j=0;j<3&&p.length;j++){
    const a=t[j],b=t[(j+1)%3],offset=margin*hypot(a[0]-b[0],a[1]-b[1])
    p=clip(p,q=>sign*side(a,b,q)-offset)
  }
  return p
}
function triangles(rings){
  const {ShapeUtils,Vector2}=app.T
  const loops=rings.map(loop=>loop.map(([x,z])=>new Vector2(x,z)))
  const indices=ShapeUtils.triangulateShape(loops[0],loops.slice(1))
  const points=loops.flat().map(v=>[v.x,v.y])
  return indices.map(t=>t.map(i=>points[i]))
}
function bounds(points){
  const x=points.map(p=>p[0]),z=points.map(p=>p[1])
  return [min(...x),min(...z),max(...x),max(...z)]
}
function cells([x,z,u,v],visit){
  for(let i=floor(x/16);i<=floor(u/16);i++)for(let j=floor(z/16);j<=floor(v/16);j++)visit(i*8192+j)
}
const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1]
test('all footprints stay off street asphalt, sidewalks, walking paths and the fitted shop aprons',()=>{
  const {data,size,pairs,paveStreets}=app
  const grid=new Map(),areas=new Map(),layers=[1,2,3,18]
  for(const [id,,,flat] of data.buildings){
    const poly=pairs(flat),box=bounds(poly),lot={id,box,faces:triangles([poly])}
    assert.ok(lot.faces.length,'empty footprint '+id)
    cells(box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(lot)})
  }
  function inspect(layer,rings){
    const box=bounds(rings[0]),near=new Set()
    cells(box,key=>{for(const lot of grid.get(key)||[])if(overlap(box,lot.box))near.add(lot)})
    if(!near.size)return
    for(const t of triangles(rings)){
      const tb=bounds(t)
      for(const {id,box,faces} of near){
        if(!overlap(box,tb))continue
        for(const f of faces){
          const part=intersection(f,t)
          for(let j=2;j<part.length;j++){
            const area=abs(side(part[0],part[j-1],part[j]))*.5
            if(area>0)areas.set(id+'/'+layer,(areas.get(id+'/'+layer)||0)+area)
          }
        }
      }
    }
  }
  for(const [key,tile] of Object.entries(data.tiles)){
    const [i,j]=key.split(',').map(Number)
    for(const k of layers)for(const rings of tile[k]||[]){
      inspect(k,rings.map(loop=>pairs(loop).map(([x,z])=>[x*.01+i*size,z*.01+j*size])))
    }
    paveStreets(i,j,(...a)=>{if(layers.includes(a[9]))inspect(a[9],[pairs(a.slice(0,8))])})
  }
  // These three unused outlines are replaced by service stations and a
  // separate public model in world.js. Guard against a new ordinary hit.
  const omitted=new Set([...require('./src/pump-lots.json'),397475612])
  const significant=[...areas].filter(([,a])=>a>.0005)
  assert.deepEqual(significant.filter(([k])=>!omitted.has(Number(k.split('/')[0]))),[])
  assert.deepEqual(significant.map(v=>v[0]).sort(),['1097238029/1','397475612/3','397659707/1'])
})

function asphaltNear(box){
  const {T,terrainTile,size}=app
  const result=[],mat=new T.MeshBasicMaterial()
  for(let i=floor((box[0]-6)/size);i<=floor((box[2]+6)/size);i++)
  for(let j=floor((box[1]-6)/size);j<=floor((box[3]+6)/size);j++){
    const g=terrainTile(i,j,mat,false).geometry
    const p=g.attributes.position.array,f=g.index.array,s=g.attributes.surface.array
    for(let q=0;q<f.length;q+=3)if(s[f[q]]===1){
      const t=[f[q],f[q+1],f[q+2]].map(k=>[p[k*3],p[k*3+2],p[k*3+1]])
      const [a,b,c]=t,d=side(a,b,c)
      if(abs(d)<1e-10)continue
      const y=v=>(side(b,c,v)*a[2]+side(c,a,v)*b[2]+side(a,b,v)*c[2])/d
      result.push({box:bounds(t),t,y})
    }
    g.dispose()
  }
  mat.dispose()
  return result
}
const atlas={rects:new Proxy({},{get:()=>[0,0,1,1]}),signName:()=>'sign0'}
test('the Hilandarska balcony, hospital stairs and Požarevački entrance clear the actual asphalt at every detail',()=>{
  const {T,buildOne,Batch,data,byBuilding,pairs,nearest,outside,fitGround20}=app
  for(const target of [397319812,397367005,-2362]){
    const [id,x,z,flat,kind,floors,front,name]=data.buildings.find(b=>b[0]===target)
    const b={id,x,z,kind,poly:pairs(flat),floors,front,name,shops:byBuilding.get(id)}
    const roads=asphaltNear(bounds(b.poly))
    assert.ok(roads.length,'road triangles missing near '+id)
    for(const lod of [0,1,2]){
      const batches=Array.from({length:[1,3,4][lod]},()=>new Batch(new T.MeshBasicMaterial()))
      const [wall,tile=wall,panes=wall,trim=wall]=batches
      buildOne({atlas,lod,wall,tile,panes,trim,lot:{nearest,outside},setback:new WeakMap()},b)
      const root=new T.Group()
      for(const batch of batches)batch.finish(root,lod)
      for(const _ of fitGround20(root)){}
      assert.ok(root.children.length)
      for(const {geometry:g} of root.children){
        const p=g.attributes.position.array,idx=g.index.array
        for(let i=0;i<idx.length;i+=3){
          const f=[idx[i],idx[i+1],idx[i+2]].map(k=>[p[k*3],p[k*3+2],p[k*3+1]])
          const box=bounds(f)
          for(const road of roads){
            if(!overlap(box,road.box))continue
            const common=intersection(f,road.t,.00001)
            if(!common.length)continue
            const height=common.map(v=>v[2]-road.y(v))
            assert.ok(min(...height)>2.10||max(...height)<.02,
              'asphalt hit at '+id+' LOD '+lod+' near '+common[0])
          }
        }
        g.dispose()
      }
      for(const batch of batches)batch.m.dispose()
    }
  }
})

test('low shop lintels retain the awning and clear the raised promenade',()=>{
  const {canopy}=app
  const low=[]
  const stream={face(){}}
  for(const id of [397312905,397312906,397312907,825784740]){
    const p=(x,y,z)=>{if(z>1)low.push(y);return [x,y,z]}
    canopy({trim:stream,panes:stream,atlas},p,0,4,2.395,0,0x494949,id)
    assert.ok(low.length>8)
    assert.ok(min(...low)>.12+2.10,'low awning at '+id)
    low.length=0
  }
})

// Walk the whole narrow section, including the turn and the terrain seam.
// The path is fixed in world coordinates so moving the plot cannot move the
// test with it. Sample the walking capsule all the way out to both shoulders.
function walkKerb(t,path){
  const {Game,blocks,createStructures,validSurface,outside}=app
  const g=new Game(blocks(),()=>{}),city=createStructures()
  t.after(()=>g.world.free())
  for(const route of [path,path.toReversed()]){
    g.reset('free')
    g.driving=null
    g.human.setEnabled(true)
    g.held={KeyW:true}
    ;[g.p.x,g.p.z]=route[0]
    g.solids.sync(g.p.x,g.p.z)
    g.syncPlayer()
    g.world.step()
    for(let i=1;i<route.length;i++){
      const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z
      const length=hypot(dx,dz),steps=Math.ceil(length/.046)
      g.p.angle=Math.atan2(-dx,-dz)
      for(let f=1;f<=steps;f++){
        g.tick(length/(3.85*steps))
        const {x:u,z:v}=g.p
        assert.ok(hypot(u-x-f*dx/steps,v-z-f*dz/steps)<.002,'walk diverted at '+[u,v])
        assert.equal(g.controller.numComputedCollisions(),0)
        assert.equal(city.blocked(u,v,.34),false)
        for(const offset of [0,-.34,.34]){
          const a=u+offset*dz/length,b=v-offset*dx/length
          assert.ok(outside(a,b)&&validSurface(a,b,false),'off the pavement at '+[a,b])
        }
      }
    }
  }
}
test('27. marta 397316213 keeps four shops in the arcade and a walkable return on both sides',t=>{
  const {data,foot,byBuilding}=app
  const p=data.buildings.find(b=>b[0]===397316213)[3],edge=p.slice(24,28)
  assert.ok(abs(foot(-69.7624,18.5971,edge).d-1.003)<.001)
  const bays=byBuilding.get(397316213)
  assert.equal(bays.length,4)
  for(const s of bays){
    assert.ok(foot(s.x,s.z,edge).d<.001)
    assert.ok(abs(s.a-Math.atan2(edge[1]-edge[3],edge[2]-edge[0]))<.00001)
    for(const end of [-s.w/2,s.w/2])assert.ok(foot(s.x+end*Math.cos(s.a),s.z-end*Math.sin(s.a),edge).d<.001)
  }
  walkKerb(t,[[-72.26664,10.29551],[-70.52732,14.98888],[-69.43937,18.31559],
    [-69.1701,18.64646],[-68.75038,18.7119],[-63.85665,17.68649]])
})
test('Dositejeva 397299564 keeps a continuous walking lane across the school and tile boundary',t=>{
  const {data,foot}=app
  const p=data.buildings.find(b=>b[0]===397299564)[3]
  assert.ok(abs(foot(-46.2339,256.0034,p.slice(12,16)).d-.943)<.001)
  walkKerb(t,[[-39.89492,250.80676],[-53.04305,262.77064]])
})
