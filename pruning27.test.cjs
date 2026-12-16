'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const source=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {TextureLoader,Texture} from 'three'
  export {createVegetation} from './src/trees.js'
  export {data,ground,nearest} from './src/layout.js'
  export {town27,inside27} from './src/cityIndex27.js'
`},bundle:true,write:false,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary','.webp':'empty'}})
new Function('module','require','exports',source.outputFiles[0].text)(pkg,require,pkg.exports)
const {TextureLoader,Texture,createVegetation,data,ground,nearest,town27,inside27}=pkg.exports
TextureLoader.prototype.load=(_,done)=>{const t=new Texture();done(t);return t}
const trees=createVegetation(),town=town27()
const wall=id=>town.items[town.lookup.get(id)].f
const plant=seed=>{
  const [x,z,h,k,style]=data.plants[seed]
  return {seed,x,y:ground(x,z),z,h,k,style}
}
const cases=[[7355,397685200],[1545,398400092],[556,-10141],[7264,398400563],
  [843,-10828,-1228],[4502,'museum'],[81747,'kiosk'],[81728,397308359]]

test('Tree, conifer, shrub, cramped courtyard and landmark vertices stay outside even at peak wind',()=>{
  const samples=cases.map(([seed])=>plant(seed))
  assert.deepEqual([samples[0].x,samples[0].z],[350.47,675.3])
  for(const lod of [1,2]){
    const batch=trees.build(samples,lod)
    assert.equal(batch.children.length,2)
    let count=0
    for(const [seed,...ids] of cases)for(const obj of trees.build([plant(seed)],lod).children){
      const pos=obj.geometry.attributes.position
      count+=pos.count
      for(const id of ids)for(let i=0;i<pos.count;i++){
        assert(!inside27(wall(id),pos.getX(i),pos.getZ(i),.139),'seed '+seed+' in '+id)
      }
    }
    assert.equal(batch.children.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0),count)
  }
})

test('Free side of 397685200 stays full width. Bark, height, colours and UVs survive streaming',()=>{
  const p=plant(7355),model=trees.build([p],2),again=trees.build([p],2)
  const free=trees.build([{...p,x:6000,z:6000}],2)
  let unchanged=0,trimmed=0
  for(const [i,obj] of model.children.entries()){
    const {attributes:a,index}=obj.geometry,b=free.children[i].geometry
    assert.deepEqual(a.position.array,again.children[i].geometry.attributes.position.array)
    assert.deepEqual(index.array,b.index.array)
    for(const key of ['uv','color','normal'])assert.deepEqual(a[key].array,b.attributes[key].array)
    const pos=b.attributes.position
    for(let k=0;k<pos.count;k++){
      assert.equal(a.position.getY(k),pos.getY(k))
      const x=pos.getX(k)-6000,z=pos.getZ(k)-6000
      const u=a.position.getX(k)-p.x,v=a.position.getZ(k)-p.z
      assert(Math.hypot(u,v)<=Math.hypot(x,z)+.001)
      if(Math.hypot(x-u,z-v)>.002)trimmed++
      else if(Math.hypot(x,z)>1.5)unchanged++
    }
  }
  assert(unchanged>50&&trimmed>100)
})

test('One distant batch keeps the rotating, leaning cards clear of the same walls',()=>{
  const group=trees.build(cases.map(([seed])=>plant(seed)),0)
  assert.equal(group.children.length,1)
  const {position,spread}=group.children[0].geometry.attributes
  assert.equal(spread.count,4*cases.length)
  assert.equal(spread.itemSize,4)
  for(let i=0;i<spread.count;i++){
    const [seed,...keys]=cases[Math.floor(i/4)],p=plant(seed)
    assert(Math.hypot(position.getX(i)-p.x,position.getZ(i)-p.z)<.001)
    const x=spread.getX(i)/256,y=spread.getY(i)/256,a=spread.getZ(i),b=spread.getW(i)
    for(let j=0;j<48;j++)for(const tilt of [0,.46]){
      const c=Math.cos(Math.PI*j/24),s=Math.sin(Math.PI*j/24)
      const u=x*c-y*tilt*s,v=-x*s-y*tilt*c
      const scale=Math.max(1,a===-32768?Math.hypot(u,v)*256/Math.max(1,b):Math.abs(u*a+v*b)/4096)
      for(const id of keys)assert(!inside27(wall(id),p.x+u/scale,p.z+v/scale,.0108*p.h))
    }
  }
})

test('Hotel root on unmapped lawn stays clear of paving. Jittered grass returns outdoors',()=>{
  const p=plant(81728),f=wall(397308359)
  assert(!inside27(f,p.x,p.z,1.1))
  assert(nearest(p.x,p.z).d>9)
  const tile=data.tiles['-2,3']
  for(const k of [1,2,3])for(const [edge] of tile[k])assert(!inside27(edge,(p.x+256)*100,(p.z-384)*100,45))
  const tuft={...p,x:-176.9,z:451.82,h:.31,k:4}
  assert(inside27(f,tuft.x,tuft.z))
  const group=trees.build([tuft],2)
  assert.equal(group.children.length,1)
  const pos=group.children[0].geometry.attributes.position
  for(let i=0;i<pos.count;i++)assert(!inside27(f,pos.getX(i),pos.getZ(i),.1))
})
