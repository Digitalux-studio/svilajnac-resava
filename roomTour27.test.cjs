'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const pkg={exports:{}}
const bundle=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {ground} from './src/layout.js'
  export {town27,inside27,queries27} from './src/cityIndex27.js'
  export {profile27,contents27,floorPlan27} from './src/floorPlan27.js'
  export {sides27,wallParts27,wallBlocked27,opening27} from './src/breach27.js'
  export {frontRoom27,visitSpace27} from './src/roomTour27.js'
  export {Gallery27} from './src/roomGallery27.js'
`},bundle:true,write:false,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}})
new Function('module','require','exports',bundle.outputFiles[0].text)(pkg,require,pkg.exports)
const {ground,town27,inside27,queries27,profile27,contents27,floorPlan27,sides27,frontRoom27,visitSpace27}=pkg.exports
const {Gallery27,wallParts27,wallBlocked27,opening27}=pkg.exports
const {atan2,hypot,cos,sin,abs,PI}=Math
const city=town27(),item=key=>city.items[city.lookup.get(key)]
const eligible=a=>!a.kind&&!profile27(a).open&&!profile27(a).prefab
const detached=a=>a.key===-6652||a.key===-6777
const almost=(a,b,e=1e-6)=>assert(abs(a-b)<e,a+' differs from '+b)

function approach(a){
  for(const e of sides27(a).sort((p,q)=>q.len-p.len)){
    for(const t of [.5,.2,.8,.36,.64])for(const d of [1.38,.67,.38]){
      const x=e.x+t*e.len*e.u,z=e.z+t*e.len*e.v
      const p={x:x+d*e.nx,z:z+d*e.nz,angle:atan2(e.nx,e.nz)}
      const hit=frontRoom27(p)
      if(hit?.a===a&&hypot(hit.point.x-x,hit.point.z-z)<.001)return {p,d,hit}
    }
  }
}

test('Only a visible, facing facade within range is selectable, including a narrow shed',()=>{
  assert.equal(frontRoom27({x:NaN,z:0,angle:0}),null)
  assert.equal(frontRoom27({x:9000,z:9000,angle:0}),null)
  for(const key of [397685200,-10712,-2991,397317276,397308359,397369133,-4425,'church','dome','kiosk']){
    const a=item(key),{p,d,hit}=approach(a)
    almost(hypot(p.x-hit.point.x,p.z-hit.point.z),d)
    assert.equal(frontRoom27(p,d-.01),null)
    assert.equal(frontRoom27(p,d+.01).a,a)
    assert.notEqual(frontRoom27({...p,angle:p.angle+PI},d+.01)?.a,a)
    assert(hit.edge.nx*sin(p.angle)+hit.edge.nz*cos(p.angle)>.99)
  }
  const {trace}=queries27(new Uint8Array(city.items.length).fill(1),city)
  for(const key of [397313711,398033592,1082292215,1097238029,'dinoGate','coach0','mary']){
    const a=item(key)
    assert.equal(visitSpace27(a),null)
    assert.equal(approach(a),undefined)
    const e=sides27(a)[0],p={x:e.x+e.u*e.len*.5+e.nx*.5,z:e.z+e.v*e.len*.5+e.nz*.5,y:1.55,angle:atan2(e.nx,e.nz)}
    if(trace(p,{x:-e.nx,z:-e.nz},4.7)?.item===a)assert.equal(frontRoom27(p),null)
  }
})

test('Touch heading is independent of camera drag. Keyboard travel is normalized and slides remain bounded',()=>{
  const a=item(397685200),from=approach(a).hit.point
  const s=visitSpace27(a,0,0,from),p=s.pos
  const init={...p}
  assert.equal(s.tick(0,{KeyW:true}),0)
  assert.equal(s.tick(.04,{}),0)
  almost(s.tick(.1,{KeyW:true}),.168)
  almost(p.x,init.x-.168*sin(init.angle))
  almost(p.z,init.z-.168*cos(init.angle))
  p.angle+=1.1
  const previous={...p}
  almost(s.tick(.1,{walk21:{heading:init.angle,strength:.5}}),.1175)
  almost(p.x,previous.x-.1175*sin(init.angle))
  almost(p.angle,previous.angle)
  Object.assign(p,init)
  almost(s.tick(.02,{KeyW:true,KeyD:true}),.0336)
  let moved=0
  for(let i=0;i<320;i++){
    const d=s.tick(.19,{KeyW:true,KeyD:i%2,ArrowLeft:i%5===0,ShiftLeft:true,ArrowUp:true})
    assert(d<=.19*2.35+.00001)
    moved+=d
    assert(s.free(p.x,p.z)&&inside27(a.f,p.x,p.z))
    assert(abs(p.y-init.y)<=.01401)
  }
  assert(moved>5)
  almost(p.pitch,1.26)
  assert(!s.free(a.f[0],a.f[1]))
})

test('A bed extends past a TV unit. Replacing a desk on the next storey also frees its former footprint',()=>{
  const a=item(380402587),low=visitSpace27(a),high=visitSpace27(a,1)
  for(const [index,bottom,top,open] of [[2,'tv','bed',true],[8,'desk','tv',false]]){
    const q=low.rooms.sites[index],x=q.x+q.nx*1.01,z=q.z+q.nz*1.01
    assert.equal(contents27(low.rooms,index,0),bottom)
    assert.equal(contents27(high.rooms,index,1),top)
    assert.equal(low.free(x,z),open)
    assert.equal(high.free(x,z),!open)
  }
})

test('Walk from the facade through narrow bends, clear of the same ground floor furniture in Disaster',()=>{
  // A visible facade point, then two points on opposite sides of the choke.
  const routes=[
    [-1059,3303.0453,547.4539,3302.682,547.087,3304.298,545.253],
    [-2873,866.5323,575.9483,867.884,575.336,864.616,575.044],
    [-4213,923.4123,492.2691,923.974,493.396,921.466,492.884],
    [-8025,454.608,1801.0047,453.266,1798.844,453.554,1795.956],
    [397316209,40.9262,-.4741,41.616,-1.145,43.467,-2.588],
    [-9369,108.4239,-791.294,109.664,-791.613,112.156,-790.167]
  ]
  for(const [key,x,z,x1,z1,x2,z2] of routes){
    const a=item(key),first=visitSpace27(a,0,0,{x,z})
    const plan={walls:wallParts27(a,[]),rooms:first.rooms}
    const opened=opening27(a,{x,z,y:1.5})
    assert.deepEqual(opened.rooms.sites,first.rooms.sites)
    for(let i=0;i<first.floors;i++){
      const s=i?visitSpace27(a,i,0,{x:x1,z:z1}):first,p=s.pos
      function walkTo(tx,tz){
        const d=hypot(tx-p.x,tz-p.z),n=Math.ceil(d/.037)
        p.angle=atan2(p.x-tx,p.z-tz)
        for(let j=0;j<n;j++){
          almost(s.tick(d/n/1.68,{KeyW:true}),d/n)
          assert(s.free(p.x,p.z),key)
          if(!i)assert(!wallBlocked27(plan,p.x,p.z,.38)&&!wallBlocked27(opened,p.x,p.z,.38),key)
        }
        almost(p.x,tx);almost(p.z,tz)
      }
      walkTo(x1,z1)
      walkTo(x2,z2)
    }
  }
})

test('A wardrobe upstairs no longer closes the turn between two apartment doors',()=>{
  const a=item(397315566),s=visitSpace27(a,1,0,{x:1.495,z:99.3}),p=s.pos
  const door=s.rooms.doors[12]
  for(const [x,z] of [[1.495,99.3],[1.9,100.935],[door.x+door.u*door.len/2,door.z+door.v*door.len/2]]){
    const d=hypot(p.x-x,p.z-z)
    const heading=atan2(p.x-x,p.z-z)
    almost(s.tick(d/2.35,{walk21:{heading,strength:1}}),d)
    almost(p.x,x);almost(p.z,z)
  }
})

test('Gallery cycles through both separated lobes and returns without changing the rendered envelope',()=>{
  for(const [key,sequence] of [[-6652,['0-0','0-1','1-0','1-1']],[-6777,['0-0','0-1']]]){
    const a=item(key),sounds=[],g=new Gallery27(approach(a).hit,x=>sounds.push(x))
    try{
      let previous
      for(const stop of sequence){
        const s=g.space
        assert.equal(g.key,stop)
        assert.equal(s.wings,2);assert.equal(s.volume,a)
        assert(s.free(s.pos.x,s.pos.z))
        if(previous){
          assert(!s.free(previous.pos.x,previous.pos.z))
          assert(!previous.free(s.pos.x,s.pos.z))
        }
        assert(s.tick(.5,{KeyW:true})>.62)
        previous=s
        g.action()
      }
      assert.equal(g.key,sequence[0])
      assert.deepEqual(sounds,sequence.map(()=>'bell'))
    }finally{g.dispose()}
  }
})

function traverse(a,i,j,from,deep=false){
  const s=visitSpace27(a,i,j,from),label=[a.key,i,j].join('/')
  assert(s,label)
  const p=s.pos,profile=s.rooms.profile
  const layers=a.layers?.filter(b=>b.index===i)||[a]
  assert.equal(s.floor,i);assert.equal(s.floors,profile.floors)
  assert.equal(s.wing,j);assert.equal(s.wings,detached(a)?2:layers.length)
  assert.equal(s.volume,layers[detached(a)?0:j])
  if(deep){
    const volume=i?s.volume:a
    assert.deepEqual(s.rooms,floorPlan27(volume,sides27(volume),[]))
  }
  const floor=ground(a.x,a.z)+(i?profile.tops[i]+.021:.105)
  assert(p.y-floor>=1.5&&p.y-floor<1.6,label)
  assert(s.free(p.x,p.z)&&inside27(s.volume.f,p.x,p.z),label)
  assert(s.tick(.5,{KeyW:true})>.62,label)
  for(let k=0;k<8;k++){
    p.angle+=.253*PI
    const d=s.tick(.39,{KeyW:true,ShiftLeft:true})
    assert(d<=.39*2.35+.00001&&s.free(p.x,p.z)&&inside27(s.volume.f,p.x,p.z),label)
  }
  let walked=0
  for(const e of s.rooms.doors){
    // Walk the actual 92 cm centreline reserved by floorPlan27, frame to frame.
    const x=e.x+e.len*e.u*.5,z=e.z+e.len*e.v*.5
    if(detached(a)&&!s.free(x,z,0))continue
    p.x=x-e.v*.46;p.z=z+e.u*.46;p.angle=atan2(-e.v,e.u)
    assert(s.free(p.x,p.z),label)
    almost(s.tick(.92/1.68,{KeyW:true}),.92,.0001)
    almost(p.x,x+e.v*.46);almost(p.z,z-e.u*.46)
    walked++
  }
  return walked
}

test('Independent stepped wings reuse the uncut renderer layout and absolute ground height',()=>{
  for(const key of [-10712,-2991,-3720,397685200,397299564,397298367,397317276,397369133,397308359,1067912452,'dome',-4425]){
    const a=item(key),point=approach(a).hit.point
    for(let i=0;i<profile27(a).floors;i++){
      const count=a.layers?.filter(q=>q.index===i).length||1
      for(let j=0;j<count;j++)traverse(a,i,j,point,true)
    }
  }
  const a=item(397317276),last=visitSpace27(a,2,1)
  const next=visitSpace27(a,1,2,last.pos)
  assert.equal(next.wings,3)
  assert(next.free(next.pos.x,next.pos.z))
  assert(inside27(next.volume.f,next.pos.x,next.pos.z))
})

if(process.env.ALL_ROOMS27==='1')test('Every eligible building, storey, wing and doorway in the shipped city',t=>{
  let buildings=0,sections=0,doors=0
  for(const a of city.items){
    if(!eligible(a))continue
    const gate=approach(a)
    assert(gate,'facade '+a.key)
    buildings++
    for(let i=0;i<profile27(a).floors;i++){
      const n=detached(a)?2:a.layers?.filter(v=>v.index===i).length||1
      for(let j=0;j<n;j++){
        doors+=traverse(a,i,j,gate.hit.point)
        sections++
      }
    }
  }
  assert.equal(buildings,9218)
  assert.equal(sections,11913)
  assert.equal(doors,57485)
  t.diagnostic([buildings+' buildings',sections+' inspection stops',doors+' door traversals'].join(', '))
})
