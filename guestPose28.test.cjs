// Reconstruct the skinned shoes from the actual pose texture. A correctly
// interpolated root alone cannot prove that a toe clears a stair nosing.
'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {town27} from './src/cityIndex27.js'
  export {stairs28} from './src/stairs28.js'
  export {stairMesh28} from './src/stairMesh28.js'
  export {ground} from './src/layout.js'
  export {peopleBatches} from './src/peopleMeshes.js'
  export {createDisasterModels} from './src/disasterModels12.js'
  export {Group,TextureLoader,Texture,Vector3,Matrix4} from 'three'
`},platform:'node',target:'node20',format:'cjs',bundle:true,write:false,
  loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,pkg.exports,require)
const {town27,stairs28,stairMesh28,ground,peopleBatches,createDisasterModels,
  Group,TextureLoader,Texture,Vector3,Matrix4}=pkg.exports
TextureLoader.prototype.load=()=>new Texture()
const {items,lookup}=town27()
const {abs,min,max,PI,hypot}=Math
const person=id=>({id,team:id%2,hp:100,life:1,kit:0,speed:1.84})
const body=m=>m.name.startsWith('Prolaznici')&&m.visible&&m.count
const shadow=m=>m.name==='Senke prolaznika'
const world=new Matrix4(),source=new Vector3(),joint=new Vector3(),skin=new Vector3()
const bones=Array.from({length:22},()=>new Matrix4())

// Sample the actual horizontal boards and half-landing, in the same
// ground-relative coordinates as a received player position. A platform
// at the top wins over the tiny overhang of the preceding board.
function surface(s){
  const r=s.well,boards=[]
  stairMesh28(s,e=>{
    if(abs(e.h-.042)>1e-6&&abs(e.h-.044)>1e-6)return
    const x=e.x-r.x,z=e.z-r.z
    boards.push({a:x*r.u+z*r.v,b:z*r.u-x*r.v+r.b,w:e.w/2,d:e.d/2,y:e.y+e.h/2})
  })
  assert.equal(boards.length,(s.n-1)*(s.straight?1:2)+(s.straight?0:1))
  return (x,z)=>{
    x-=r.x;z-=r.z
    const a=x*r.u+z*r.v,b=z*r.u-x*r.v+r.b
    if(s.straight&&b>=s.run||!s.straight&&b<=0&&s.side*a<0)return s.hi
    let y=s.lo
    for(const t of boards)if(abs(a-t.a)<=t.w&&abs(b-t.b)<=t.d)y=max(y,t.y)
    return y
  }
}

function shoes(mesh){
  const {position,role,boneId,boneWt}=mesh.geometry.attributes,points=[]
  for(let i=0;i<position.count;i++){
    if(role.getX(i)!==4)continue
    const weights=[]
    for(let j=0;j<4;j++){
      const w=boneWt.getComponent(i,j)
      if(w)weights.push({transform:bones[boneId.getComponent(i,j)],w})
    }
    points.push({v:new Vector3().fromBufferAttribute(position,i),weights})
  }
  assert.ok(points.length>500)
  return (image,level,base)=>{
    mesh.getMatrixAt(0,world)
    const row=mesh.geometry.attributes.presence.getX(0)*4*image.width
    for(let i=0;i<bones.length;i++)bones[i].fromArray(image.data,row+i*16)
    let gap=Infinity
    for(const {v,weights} of points){
      skin.set(0,0,0)
      for(const {transform,w} of weights)skin.addScaledVector(source.copy(v).applyMatrix4(transform),w)
      skin.applyMatrix4(world)
      gap=min(gap,skin.y-base-level(skin.x,skin.z))
    }
    return gap
  }
}

function* routes(t){
  // ALL_POSES28=1 tests the steepest example of each stair geometry.
  // Keep the regular suite short by retaining its known regression cases.
  if(process.env.ALL_POSES28==='1'){
    const groups=new Map()
    let flights=0
    for(const a of items)for(const s of stairs28(a)){
      const key=[s.straight,s.run,s.n,s.turn,s.well.a,s.apron,s.side].join('/')
      const previous=groups.get(key)?.s
      if(!previous||previous.hi-previous.lo<s.hi-s.lo)groups.set(key,{a,s})
      flights++
    }
    t.diagnostic(JSON.stringify({flights,geometries:groups.size}))
    for(const {a,s} of groups.values())for(const [speed,pause] of [[2.48],[1.84],[1.84,true],[.49]]){
      yield {a,s,speed,pause}
    }
    return
  }
  for(const [key,floor,speed,pause] of [[397685200,0,1.84],[397315559,0,1.84],
      [397685200,0,2.48],[397315559,0,.49],[1562777468,2,2.48],
      // A short top landing, a slow turn beside the central guard
      // and a resumed turn can expose different parts of the shadow.
      [397316209,2,2.48],[397317277,0,.49],[397366994,1,1.84,true],
      [397315559,0,1.84,true],[397685200,0,1.84,true]]){
    const a=items[lookup.get(key)],s=stairs28(a).find(v=>v.floor===floor)
    yield {a,s,speed,pause}
  }
}

test('Guests plant their shoes and split one shadow across straight, turning and stacked stairs',t=>{
  const scene=new Group(),draw=createDisasterModels(scene),all=[]
  scene.traverse(m=>all.push(m))
  assert.equal(all.filter(shadow).length,1)
  const shade=all.find(shadow),image=shade.material.uniforms.characters.value.image
  let frames=0,largestGap=0,largestDrop=0,maxPlanes=0,shadowError=0
  for(const {a,s,speed,pause} of routes(t)){
    const level=surface(s)
    for(const id of [0,1,2])for(const dir of [1,-1]){
      const u=person(id),state={units:[u],online:true,vehicles:[],p:{}}
      const route=dir===1?s.path:s.path.slice().reverse()
      let solve,time=0,lastY
      for(let i=1;i<route.length;i++){
        const p=route[i-1],q=route[i],dx=q.x-p.x,dz=q.z-p.z
        const n=Math.ceil(hypot(dx,dz)*60/speed)
        let hold=0
        for(let j=i===1?-11:1;j<=n;){
          const k=max(0,j)/n,y=p.y+k*(q.y-p.y)
          Object.assign(u,{x:p.x+dx*k,z:p.z+dz*k,y:y+1.28,yaw:Math.atan2(dx,dz)-PI,speed,
            room28:{id:a.id,floor:s.floor+Number(y>=s.mid),height:y,onStair:y>s.lo&&y<s.hi}})
          Object.assign(state.p,{x:u.x+1.2,z:u.z})
          if(hold)u.speed=0
          draw.update(state,time+=1/60,1/60,2)
          if(j<=0){j++;continue}
          if(pause&&j%21===2&&hold<14)hold++
          else {hold=0;j++}
          solve??=shoes(all.find(body))
          const base=ground(u.x,u.z),gap=solve(image,level,base)
          const pelvis=joint.set(0,0,0).applyMatrix4(bones[0]).applyMatrix4(world).y
          largestGap=max(largestGap,abs(gap))
          if(lastY!=null)largestDrop=max(largestDrop,abs(pelvis-lastY))
          lastY=pelvis
          assert.ok(shade.count>0&&shade.count<=12)
          maxPlanes=max(maxPlanes,shade.count)
          for(let h=0;h<shade.count;h++){
            shade.getMatrixAt(h,world)
            const m=world.elements
            shadowError=max(shadowError,abs(m[13]-base-level(m[12],m[14])-.004))
          }
          frames++
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({frames,largestGap,largestDrop,maxPlanes,shadowError}))
  assert.ok(shadowError<.001)
  assert.ok(largestGap<.006)
  assert.ok(largestDrop<.046)
  assert.ok(maxPlanes>=4)
})

test('A full online crowd shares the shadow draw and updates only its occupied instance ranges',()=>{
  const scene=new Group(),draw=createDisasterModels(scene)
  const a=items[lookup.get(397685200)],s=stairs28(a)[0],p=s.path[1],q=s.path[2]
  const units=Array.from({length:30},(_,id)=>{
    const f=.34+id/100,y=s.lo+(s.mid-s.lo)*f
    return {...person(id),x:p.x+f*(q.x-p.x),z:p.z+f*(q.z-p.z),y:y+1.28,
      yaw:Math.atan2(q.x-p.x,q.z-p.z)-PI,room28:{id:a.id,floor:0,height:y,onStair:true}}
  })
  const state={units,online:true,vehicles:[],p}
  draw.update(state,1,1/60,0)
  const all=[]
  scene.traverse(m=>all.push(m))
  const shade=all.find(shadow),rows=shade.geometry.attributes.castRow
  assert.equal(all.filter(shadow).length,1)
  assert.equal(all.filter(body).reduce((n,m)=>n+m.count,0),30)
  const count=new Array(30).fill(0)
  for(let i=0;i<shade.count;i++)count[rows.getX(i)]++
  assert.ok(count.every(n=>n>=2&&n<=12))
  assert.equal(rows.updateRanges[0].count,shade.count*4)
  assert.equal(shade.instanceMatrix.updateRanges[0].count,shade.count*16)
  // Leaving the house must clear every stair strip, even for a reused seat.
  state.units=[{...units[0],room28:null,y:1.28}]
  draw.update(state,1.02,1/60,0)
  assert.equal(shade.count,1)
  assert.equal(rows.getZ(0),1)
  assert.equal(rows.getW(0),0)
  assert.equal(shade.instanceMatrix.updateRanges[0].count,16)
})

test('Street walkers keep the same pose and shadow with stair rendering enabled or disabled',()=>{
  function sample(enabled){
    const scene=new Group(),crowd=peopleBatches(scene,false,null,enabled)
    const slot={id:2,look:4,x:348,z:671,d:1,alpha:1,motion:.9,phase:.34,run:.28,yaw:.5}
    crowd.start()
    crowd.emit(slot,ground(slot.x,slot.z),1,2)
    crowd.finish()
    const shade=scene.children.find(shadow)
    assert.equal(shade.count,1)
    return [shade.material.uniforms.characters.value.image.data,
      shade.instanceMatrix.array.slice(0,16),shade.geometry.attributes.castRow.array.slice(0,2)]
  }
  assert.deepEqual(sample(false),sample(true))
})
