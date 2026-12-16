'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const bundle=buildSync({
  stdin:{resolveDir:__dirname,contents:[
    "export {makeQuarter} from './src/carsija.js'",
    "export {seats,bands,lamps,fittings} from './src/promenade.js'",
    "export {elevation} from './src/elevation.js'"
  ].join('\n')},
  bundle:true,write:false,format:'cjs',platform:'node',target:'node20',
  loader:{'.bin':'binary','.webp':'empty'}
})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,require)
const {makeQuarter,seats,bands,lamps,fittings,elevation}=mod.exports
const fixed=JSON.stringify({seats,bands,lamps,fittings})
const blocks=[[0,76],[76,139],[139,249]].map(range=>makeQuarter(...range))
const paving=blocks.map(g=>g.children.find(m=>m.geometry.attributes.uv).geometry)

test('Čaršija • same batches, materials and physical footprints, below previous triangle count',()=>{
  let triangles=0
  for(const g of blocks){
    assert.equal(g.children.length,4)
    assert.equal(g.children.filter(m=>m.castShadow).length,2)
    for(const mesh of g.children){
      const {attributes,index}=mesh.geometry
      assert.equal(mesh.position.y,.09)
      const n=attributes.position.count
      assert.ok(n<65536)
      for(const a of Object.values(attributes)){
        assert.equal(a.count,n)
        assert.ok(a.array.every(Number.isFinite))
      }
      assert.ok(index.array.every(i=>i<n))
      triangles+=index.count/3
    }
  }
  assert.equal(new Set(blocks.flatMap(g=>g.children.map(m=>m.material))).size,4)
  assert.ok(triangles<75008,`${triangles} triangles`)
  assert.equal(JSON.stringify({seats,bands,lamps,fittings}),fixed)
})

test('Čaršija • each strip and inspection cover stays above the actual relief after world settling',()=>{
  let sum=0
  for(const {attributes:{position:p,uv},index} of paving){
    const vertex=i=>{
      const k=index.array[i],x=p.getX(k),z=p.getZ(k)
      return {x,z,y:elevation(x,z)+p.getY(k),v:uv.getY(k)}
    }
    for(let i=0;i<index.count;i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
      const area=((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z))/2
      assert.ok(area>0,'upward winding')
      // Each dark strip has three courses. Solid inspection plates carry
      // constant UVs. The octagonal borders have four courses.
      if(Math.max(a.v,b.v,c.v)===3)sum+=area
      for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++){
        const at=f=>(a[f]*j+b[f]*k+c[f]*(5-j-k))*.2
        const gap=at('y')-elevation(at('x'),at('z'))
        assert.ok(gap>.003&&gap<.017,`clearance ${gap} at ${at('x')}, ${at('z')}`)
      }
    }
  }
  const expected=bands.reduce((area,[x,z,u,v,w])=>area+w*Math.hypot(x-u,z-v),0)
  assert.ok(Math.abs(sum-expected)<.001,'no missing or doubled longitudinal stone courses')
})

test('Čaršija • each first-phase octagon has one continuous border and lighting above the soil',()=>{
  const oct=seats.filter(([,z,o])=>o&&z<139)
  const {position:p,uv}=paving[1].attributes
  const lights=blocks[1].children.find(m=>m.material.emissive.getHex()!==0).geometry.attributes.position
  for(const [x,z] of oct){
    const dist=(a,i)=>Math.hypot(a.getX(i)-x,a.getZ(i)-z)
    const mitres=new Map()
    for(let i=0;i<p.count;i++)if(uv.getY(i)===4&&dist(p,i)<2){
      const key=p.getX(i)+','+p.getZ(i)
      mitres.set(key,1+(mitres.get(key)||0))
    }
    assert.equal(mitres.size,8)
    for(const n of mitres.values())assert.equal(n,2)
    let lit=0
    for(let i=0;i<lights.count;i++)if(dist(lights,i)<1.1&&lights.getY(i)>.993)lit++
    assert.ok(lit>=8*4)
  }
  assert.equal(oct.length,4)
})
