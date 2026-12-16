'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const bundle=require('esbuild').buildSync({
  stdin:{resolveDir:__dirname,contents:`
    export {data,ground,sites} from './src/layout.js'
    export {terrainTile} from './src/terrain.js'
    export {createFurniture} from './src/furniture.js'
    export {blocks} from './src/collision.js'
    export {initPhysics,Game} from './src/simulation.js'
  `},
  bundle:true,write:false,platform:'node',target:'node22',format:'cjs',
  loader:{'.bin':'binary','.png':'empty','.jpg':'empty','.webp':'empty'}
})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,require)
const {data,ground,sites,terrainTile,createFurniture,blocks,initPhysics,Game}=mod.exports
const [x,z,,,u,v]=data.roads.find(r=>r[5]===146454581)[3]
const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
const at=(s,w)=>[x+s*dx-w*dz,z+s*dz+w*dx]
const project=(X,Z)=>[(X-x)*dx+(Z-z)*dz,(Z-z)*dx-(X-x)*dz]

test('Morava • četiri raspona na istoj osi u oba nivoa prikaza, boje i slobodan profil',()=>{
  for(const detail of [false,true]){
    const posts=[]
    let triangles=0
    for(const i of [-28,-27]){
      const geo=terrainTile(i,8,undefined,detail).geometry
      const {position,surface,normal,stamp,shore14}=geo.attributes
      for(const a of [surface,normal,stamp,shore14])assert.equal(a.count,position.count)
      const vertices=[]
      for(let n=0;n<position.count;n++){
        if(surface.getX(n)!==25)continue
        const X=position.getX(n),Z=position.getZ(n),[s,w]=project(X,Z)
        const h=position.getY(n)-ground(X,Z)
        vertices[n]={w,h}
        if(Math.abs(h+.1)<.001)posts.push(s)
        assert.ok(stamp.getX(n)>0&&stamp.getY(n)>0&&shore14.getX(n)>0)
        assert.ok(Math.hypot(normal.getX(n),normal.getY(n),normal.getZ(n))>.99)
      }
      const idx=geo.index.array
      for(let n=0;n<idx.length;n+=3){
        const tri=[vertices[idx[n]],vertices[idx[n+1]],vertices[idx[n+2]]]
        if(!tri.some(Boolean))continue
        assert.ok(tri.every(Boolean))
        assert.ok(tri.every(p=>p.h<-.09)||tri.every(p=>p.h>=5)||
          tri.every(p=>p.w>4.7)||tri.every(p=>p.w<-4.7),'Radni prostor iznad puta i oba trotoara')
        triangles++
      }
      geo.dispose()
    }
    const edges=posts.sort((a,b)=>a-b).filter((s,i,v)=>!i||s-v[i-1]>.01)
    assert.equal(edges.length,16)
    for(const [i,span] of [61.5,61.5,61.5,59.6].entries()){
      const [a,b,c,d]=edges.slice(i*4)
      assert.ok(Math.abs((c+d-a-b)/2-span)<.001)
    }
    assert.ok(triangles<(detail?7200:2000),triangles+' trouglova')
  }
  const props=data.props.filter(([X,Z,,k])=>{
    const [s,w]=project(X,Z)
    return k==='rail'&&s>0&&s<length&&Math.abs(w)<6
  }).map(([x,z,a,k,w,name])=>({x,z,a,k,w,name,y:ground(x,z)+.05,seed:1}))
  assert.equal(props.length,4)
  assert.equal(createFurniture().build(props).children.length,0,'Stare ograde nisu udvojene')
})

test('Morava • automobil i oba pešačka prolaza celom dužinom mosta u Rapieru',async()=>{
  await initPhysics()
  const g=new Game(blocks(),()=>{})
  try{
    g.reset('walk')
    assert.ok(g.visit(sites.find(s=>s.name==='Velika Morava')))
    g.human.setEnabled(false)
    g.world.step()
    const a=Math.atan2(-dx,-dz)/2,rot={x:0,y:Math.sin(a),z:0,w:Math.cos(a)}
    const steps=Math.ceil(length/.2)
    for(const side of [-3.96,0,3.96]){
      const shape=side?g.human.shape:g.cars[0].body.shape
      for(let j=0;j<=steps;j++){
        const [x,z]=at(j*length/steps,side)
        if(g.solids.sync(x,z))g.world.step()
        assert.ok(!g.world.intersectionWithShape({x,y:side?.86:.715,z},rot,shape),'Prepreka kod '+x+', '+z)
      }
    }
  }finally{g.world.free()}
})
