'use strict'
const {test,before}=require('node:test')
const assert=require('node:assert/strict')
const {build}=require('esbuild')
const fs=require('node:fs')
const {abs,hypot,min,max}=Math
let site
before(async()=>{
  // Exercise the same modules as the app without writing any release assets.
  // An optional candidate file can be checked before replacing the shipped DEM.
  const grid=process.env.SVILAJNAC_TEST_DEM
  const plugins=grid?[{name:'candidate',setup(b){
    b.onLoad({filter:/[\\/]relief\.bin$/},()=>({contents:fs.readFileSync(grid),loader:'binary'}))
  }}]:[]
  const src=['elevation','layout','resava14','reach17','drape6','drive5','campusSite16','quaySite17']
  const result=await build({
    stdin:{resolveDir:__dirname,contents:src.map(name=>"export * from './src/"+name+".js'").join('\n')},
    platform:'node',target:'node22',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary'},plugins
  })
  const mod={exports:{}}
  new Function('module','require',result.outputFiles[0].text)(mod,require)
  site=mod.exports
})
function close(actual,expected,epsilon=1e-8){
  assert(Math.abs(actual-expected)<epsilon,actual+' vs '+expected)
}
test('Atlas, roads and ground use one centimetre grid and the same triangle diagonal',()=>{
  const {base14,dem,datum,data,ground,elevation}=site
  assert.equal(dem,data.dem)
  assert.equal(ground,elevation)
  assert.deepEqual(dem.slice(0,5),[-4352,-4480,569,457,16])
  assert.equal(datum,101.51)
  assert.equal(ground(0,0),0)
  const [west,north,w,h,step,cm]=dem
  assert.equal(cm.length,w*h)
  let err=0,low=Infinity,high=-Infinity
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=west+i*step,z=north+j*step,k=i+j*w
    const y=base14(x,z)
    low=min(low,y);high=max(high,y)
    err=max(err,abs(y-cm[k]/100))
    if(i+1===w||j+1===h)continue
    const ends=cm[k]+cm[k+w+1]
    err=max(err,abs(base14(x+12,z+4)-(ends+2*cm[k+1])/400),
      abs(base14(x+4,z+12)-(ends+2*cm[k+w])/400),abs(base14(x+8,z+8)-ends/200))
  }
  assert(err<1e-9)
  assert(low+datum>89&&low+datum<95)
  assert(high+datum>236&&high+datum<244)
  assert.equal(base14(-1e6,-1e6),base14(west,north))
  assert.equal(base14(1e6,1e6),base14(west+(w-1)*step,north+(h-1)*step))
})
test('School, hotel drive, bridge deck and quay retain their authored heights',()=>{
  const {ground,plateau14,here14,deck14,bed14,station17,flow17,base14}=site
  close(plateau14(-260.37,399.16)-ground(-295.33,476.67),1.5,.08)
  const agroRoad=ground(-175.66,545.88)
  close(ground(-202.5,588.07),agroRoad,.0001)
  close(ground(-167.6,594.81),agroRoad,.0001)
  close(ground(-130,459)-ground(-155.82,543.85),4,.1)
  for(let d=7;d<=47;d++)close(ground(-155.82+d*.263,543.85-d*.9648),-.29+(d-7)*.1,.03)
  for(let s=-20;s<=20;s+=.5)close(ground(...here14(s,0)),deck14(s))
  close(deck14(0)-bed14(...here14(0,0),0),10)
  for(let r=-400;r<=400;r+=8){
    const [x,z]=station17(r)
    close(bed14(x,z,base14(x,z)),flow17(r)-.44,.001)
  }
})
test('The school, quay and stair paths join the bridge without crossing its railings',()=>{
  const {route,data,ground,bridgeBlocks14,gate16,north16,walks17,here14,rampLength14,rampSide14}=site
  const path=id=>data.roads.find(r=>r[5]===id)[3]
  assert.deepEqual(path(1455497350),walks17[0][0])
  assert.deepEqual(path(1473738958).slice(4),north16.flat())
  assert.deepEqual(path(1455497350).slice(-2),north16.at(-5))
  const len=rampLength14(1)
  assert.deepEqual(north16.at(-4),here14(20+len,rampSide14(1,len)))
  const stops=[gate16,[-175.53,349.99],[-118.03,312.44],[-172.08,371.06]]
  const rails=bridgeBlocks14.map(([x,z,w,d,,a])=>[x,z,w/2,d/2,Math.cos(a),Math.sin(a)])
  for(const a of stops)for(const b of stops){
    if(a===b)continue
    const steps=route({x:a[0],z:a[1]},{x:b[0],z:b[1]},false)
    assert(steps.length>1)
    let last=ground(...a)
    for(let i=1;i<steps.length;i++){
      const {x,z}=steps[i-1],dx=steps[i].x-x,dz=steps[i].z-z
      const n=Math.ceil(hypot(dx,dz)/.05)
      for(let j=1;j<=n;j++){
        const u=x+dx*j/n,v=z+dz*j/n,y=ground(u,v)
        assert(abs(y-last)<.1,'step off the ramp at '+[u,v])
        last=y
        for(const [X,Z,w,d,c,s] of rails){
          const p=abs((u-X)*c-(v-Z)*s)-w,q=abs((u-X)*s+(v-Z)*c)-d
          if(p<.34&&q<.34)assert(hypot(max(0,p),max(0,q))>.34,'rail at '+[u,v])
        }
      }
    }
  }
})
test('The short descent at the far end of Aleja follows the walking surface',()=>{
  const {drape,ground}=site
  let count=0,worst=0
  for(let x=-288;x<-240;x+=16)for(let z=464;z<512;z+=16){
    const points=[x,0,z,x+16,0,z,x+16,0,z+16,x,0,z+16]
    const {faces}=drape(points,[2,2,2,2],[0,1,2,0,2,3],[])
    for(let i=0;i<faces.length;i+=3){
      const mean=k=>(points[faces[i]*3+k]+points[faces[i+1]*3+k]+points[faces[i+2]*3+k])/3
      const u=mean(0),v=mean(2)
      if(u< -283||u> -250||v<465||v>498)continue
      count++
      worst=max(worst,abs(mean(1)-ground(u,v)))
    }
  }
  assert(count>0&&worst<.1,'height error on the school descent '+worst)
})
test('Named hill streets keep their climbs without a full hillside bank across the car',()=>{
  const {ground,grade,data}=site
  const names=new Map()
  let count=0,maxPaved=0
  for(const [name,,kind,path] of data.roads){
    for(let j=2;j<path.length;j+=2){
      const a=path[j-2],b=path[j-1],dx=path[j]-a,dz=path[j+1]-b
      const d=hypot(dx,dz)
      if(d<.05)continue
      const u=dx/d,v=dz/d,n=Math.ceil(d/4)
      for(let i=0;i<=n;i++){
        const x=a+dx*i/n,z=b+dz*i/n,h=ground(x,z)
        assert(Number.isFinite(h));count++
        if(!name||kind===4)continue
        const g=names.get(name)||{lo:Infinity,hi:-Infinity,rise:0,bank:0}
        const slope=(ground(x+1.3*u,z+1.3*v)-ground(x-1.3*u,z-1.3*v))/2.6
        close(grade({x,z,speed:5,angle:Math.atan2(-u,-v)}),max(-.18,min(.18,slope)))
        if(kind===2||kind===3)maxPaved=max(maxPaved,abs(slope))
        g.lo=min(g.lo,h);g.hi=max(g.hi,h)
        g.rise=max(g.rise,abs(ground(x+16*u,z+16*v)-ground(x-16*u,z-16*v))/.32)
        g.bank=max(g.bank,abs(ground(x+v,z-u)-ground(x-v,z+u))*50)
        names.set(name,g)
      }
    }
  }
  assert(count>80000&&names.size>=125)
  assert(maxPaved<.18)
  // Conditions describe broad sampled landforms and leave room to refine the fit.
  for(const [name,lo,hi,rise,bank] of [
    ['Kopaonička',61,65,14,8],['Homoljska',62,67,10,8],
    ['Fruškogorska',62,67,14,8],['Vodice',90,95,14,12],
    ['Bulinjak',23,28,15,12],['Pavla Garaševića',30,35,12,10],
    ['Radomira Bisića',1.6,2.8,.65,2.5]
  ]){
    const g=names.get(name)
    assert(g&&g.hi-g.lo>lo&&g.hi-g.lo<hi,name+' height span')
    assert(g.rise>rise&&g.bank<bank,name+' longitudinal grade and crossfall')
  }
})
test('Asphalt lifted by the renderer agrees with vehicle height inside every cut face',()=>{
  const {data,drape,ground}=site
  let facesTested=0
  for(const [,,,path,,id] of data.roads){
    if(![647517459,647517488,647517484,497216246].includes(id))continue
    for(let j=2;j<path.length;j+=2){
      const a=path[j-2],b=path[j-1],x=path[j],z=path[j+1]
      const len=hypot(x-a,z-b)
      if(len<.05)continue
      const u=(z-b)*2.5/len,v=(a-x)*2.5/len
      const pos=[a-u,0,b-v,x-u,0,z-v,x+u,0,z+v,a+u,0,b+v]
      const {faces}=drape(pos,[1,1,1,1],[0,1,2,0,2,3],[])
      for(let i=0;i<faces.length;i+=3){
        const sum=q=>(pos[faces[i]*3+q]+pos[faces[i+1]*3+q]+pos[faces[i+2]*3+q])/3
        close(sum(1),ground(sum(0),sum(2)),1e-6);facesTested++
      }
    }
  }
  assert(facesTested>400)
})
