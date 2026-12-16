'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const bundle=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {Vector3,ShapeUtils,Vector2,Texture,TextureLoader} from 'three'
  export {data,ground,pairs,nearest,outside} from './src/layout.js'
  export {town27,inside27} from './src/cityIndex27.js'
  export {wings27} from './src/wings27.js'
  export {createDome,createRail} from './src/landmarks.js'
  export {createSchools13} from './src/schools13.js'
  export {createTopoljar13} from './src/topoljar13.js'
  export {createFuelDistrict,fuelPlans} from './src/fuel4.js'
  export {createArchitecture} from './src/buildings.js'
`},bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
 loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
// Stub canvas painting only. All vertex data comes from the shipped models.
function canvas(){
  const c={},pixels=(w,h)=>({data:new Uint8ClampedArray(4*w*h)})
  const ctx=new Proxy({canvas:c,createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
    measureText:s=>({width:s.length*4})},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})
  c.getContext=()=>ctx
  return c
}
new Function('module','require','exports','document','Path2D',bundle.outputFiles[0].text)(
  pkg,require,pkg.exports,{createElement:canvas},class {})
const {data,ground,pairs,nearest,outside,town27,inside27,wings27,Vector3,Vector2,ShapeUtils,TextureLoader,Texture}=pkg.exports
const {createSchools13,createDome,createRail,createTopoljar13,createFuelDistrict,fuelPlans,createArchitecture}=pkg.exports
TextureLoader.prototype.load=(_,ready)=>{const t=new Texture();ready?.(t);return t}
const city=town27(),item=key=>city.items[city.lookup.get(key)]
const area=f=>ShapeUtils.area(pairs(f).map(p=>new Vector2(...p)))
const cases=[
 [397298367,1,1,2315.143],[397298367,2,1,2315.143],[397299564,1,1,540.427],
 [397317276,1,3,3062.801],[397317276,2,2,1182.499],
 [397308359,1,1,607.626],[397308359,2,1,607.626],
 [397369133,1,2,227.572],[1067912452,1,1,353.026],[-4425,1,1,309.522],['dome',3,3,257]
]
test('Only eleven elevated storeys across eight buildings change shape. Rings preserve winding and triangulate',()=>{
  const changed=new Set(cases.map(([key,i])=>key+'/'+i))
  for(const a of city.items)for(let i=0;i<=5;i++){
    if(!changed.has(a.key+'/'+i))assert.equal(wings27(a,i),undefined)
  }
  for(const [key,i,n,total] of cases){
    const a=item(key),copy=a.f.slice(),rings=wings27(a,i)
    assert.equal(rings.length,n)
    assert.deepEqual(a.f,copy)
    assert(Math.abs(rings.reduce((sum,r)=>sum+Math.abs(area(r)),0)-total)<.01)
    const below=wings27(a,i-1)||[a.f]
    for(const f of rings){
      assert(f.every(Number.isFinite))
      assert(area(f)*area(a.f)>0)
      const points=pairs(f).map(p=>new Vector2(...p))
      const triangles=ShapeUtils.triangulateShape(points,[])
      assert.equal(triangles.length,points.length-2)
      for(const tri of triangles){
        const p=tri.reduce((p,i)=>p.add(points[i]),new Vector2()).multiplyScalar(1/3)
        assert(below.some(r=>inside27(r,p.x,p.y)))
        assert.equal(rings.filter(r=>inside27(r,p.x,p.y)).length,1)
      }
    }
  }
})

// Intersect each real Three triangle with a horizontal inspection plane.
function section(root,h){
  const lines=[]
  root.updateMatrixWorld(true)
  root.traverse(m=>{
    if(!m.isMesh)return
    const {index,attributes:{position}}=m.geometry
    const vs=Array.from({length:position.count},(_,j)=>new Vector3().fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld))
    const v=i=>vs[index?index.getX(i):i]
    for(let k=0;k<(index?.count??vs.length);k+=3){
      const a=v(k),b=v(k+1),c=v(k+2)
      if((a.y>h)===(b.y>h)&&(a.y>h)===(c.y>h))continue
      const cross=(p,q)=>p.clone().lerp(q,(h-p.y)/(q.y-p.y))
      const p=(a.y>h)!==(b.y>h)?cross(a,b):cross(a,c)
      const q=(b.y>h)!==(c.y>h)?cross(b,c):cross(c,a)
      const x=q.x-p.x,z=q.z-p.z
      lines.push({p,x,z,len:x*x+z*z||1})
    }
  })
  return lines
}

function check(key,i,model,h,tolerance){
  const lines=section(model,h)
  for(const f of wings27(item(key),i)){
    for(let j=0,k=f.length-2;j<f.length;k=j,j+=2){
      const u=f[j]-f[k],v=f[j+1]-f[k+1],n=Math.ceil(Math.hypot(u,v)/.25)
      for(let s=0;s<n;s++){
        const a=f[k]+u*s/n,b=f[k+1]+v*s/n
        const ok=lines.some(({p,x,z,len})=>{
          const dx=a-p.x,dz=b-p.z,t=Math.max(0,Math.min(1,(x*dx+z*dz)/len))
          return (dx-t*x)**2+(dz-t*z)**2<tolerance*tolerance
        })
        assert(ok,'unsupported edge at '+[key,i,a,b])
      }
    }
  }
}

test('Corresponding Three walls support every classroom wing and both Topoljar levels',()=>{
  const [school,agro]=createSchools13().children
  for(const [key,model,tol] of [[397298367,agro,.002],[397317276,school,.4],[397308359,createTopoljar13(),.032]]){
    const {x,z}=item(key),base=ground(x,z)
    check(key,1,model,base+6.2,tol)
    check(key,2,model,base+10.2,tol)
  }
})

test('Two railway volumes, three separate mansards/drum volumes and the shifted DMB upper floor match the models',()=>{
  const rail=createRail()
  rail.position.set(-400,0,645);rail.rotation.y=2.377
  check(397369133,1,rail,6.2,.002)
  const [x,z,w,d,a]=data.landmarks.dome,dome=createDome(w,d)
  dome.position.set(x,0,z);dome.rotation.y=a
  check('dome',3,dome,12.818,.042)
  const pump=createFuelDistrict({roadMap:new Texture(),goodsImage:Promise.resolve(canvas())})
    .stops[fuelPlans.findIndex(p=>p.lots[0]===-4425)]
  check(-4425,1,pump.model,ground(pump.x,pump.z)+6.2,.002)
})

test('The regular architecture builder also steps the grammar school porch and dining room down',()=>{
  const arch=createArchitecture({nearest,outside})
  for(const id of [397299564,1067912452]){
    const [,x,z,f,kind,floors,front,name]=data.buildings.find(b=>b[0]===id)
    for(const lod of [0,1,2]){
      const model=arch.build([{id,x,z,poly:pairs(f),kind,floors,front,name}],lod)
      check(id,1,model,6.2,.002)
    }
  }
})
