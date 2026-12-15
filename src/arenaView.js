// Online-only presentation. No simulation state is stored on network objects.
import * as T from 'three'
import {createDrone} from './models.js'
import {ground} from './layout.js'
import {rise} from './promenade.js'

const {sin,cos,PI,min,max}=Math
const zonesMax=12, fleetMax=20, segments=96
const surface=(x,z)=>ground(x,z)+rise(x,z)

// A single small atlas for both sets of letters keeps the badges readable
// over bright paving. All labels share one depth-tested billboard draw.
function badges(root){
  const atlas=document.createElement('canvas')
  atlas.width=512;atlas.height=768
  const ctx=atlas.getContext('2d')
  ctx.lineJoin='round';ctx.textAlign='center';ctx.font='900 68px Barlow, Arial, sans-serif'
  for(let team=0;team<2;team++)for(let id=0;id<zonesMax;id++){
    ctx.setTransform(1,0,0,1,128*(id%4),128*(team*3+Math.floor(id/4)))
    const shape=team?[8,12,120,12,110,79,64,118,18,79]:[14,10,114,10,114,78,94,101,64,117,34,101,14,78]
    ctx.beginPath()
    ctx.moveTo(shape[0],shape[1])
    for(let i=2;i<shape.length;i+=2)ctx.lineTo(shape[i],shape[i+1])
    ctx.closePath()
    ctx.fillStyle=team?'#351913':'#08253c';ctx.fill()
    ctx.lineWidth=8;ctx.strokeStyle=team?'#ff7129':'#31e2ff';ctx.stroke()
    ctx.fillStyle='white';ctx.fillText(String.fromCharCode(65+id),64,81)
  }
  const map=new T.CanvasTexture(atlas)
  map.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry(),indices=[]
  const xyz=new T.BufferAttribute(new Float32Array(zonesMax*12),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(zonesMax*8),2).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<zonesMax*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setIndex(indices)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,alphaTest:.02,fog:false}))
  m.name='Oznake A–L';m.frustumCulled=false;m.renderOrder=2;root.add(m)
  const corner=new T.Vector3(),bounds=new T.Sphere()
  return (zones,cam,frustum)=>{
    let count=0
    for(const {id,x,z,owner} of zones){
      const d=Math.hypot(cam.position.x-x,cam.position.z-z)
      if(d>185||count>=zonesMax)continue
      const size=.39+d*.015
      bounds.center.set(x,surface(x,z)+2.82+size,z)
      bounds.radius=size*1.42
      if(!frustum.intersectsSphere(bounds))continue
      for(let j=0;j<4;j++){
        const u=j===1||j===2?1:0,v=j>1?1:0,k=count*4+j
        corner.set((2*u-1)*size,(2*v-1)*size,0).applyQuaternion(cam.quaternion).add(bounds.center)
        xyz.setXYZ(k,corner.x,corner.y,corner.z)
        uv.setXY(k,(id%4+u)/4,1-(owner*3+Math.floor(id/4)+1-v)/6)
      }
      count++
    }
    geo.setDrawRange(0,count*6)
    if(count)xyz.needsUpdate=uv.needsUpdate=true
  }
}

// One draw for the entire playing field. Only changes to a zone's location
// cause terrain samples. Capture progress rewrites just that arc's colours.
function perimeter(root,colors){
  const geo=new T.BufferGeometry(),vertices=zonesMax*segments*4
  const xyz=new T.BufferAttribute(new Float32Array(vertices*3),3)
  const rgb=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
  const indices=[]
  for(let i=0;i<vertices;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);geo.setIndex(indices)
  const ink=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide,
    transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  ink.forceSinglePass=true
  const mesh=new T.Mesh(geo,ink)
  mesh.name='Granice zona';mesh.frustumCulled=false
  root.add(mesh)
  const layout=[]
  function vertex(i,x,z,r,a){
    const px=x+sin(a)*r,pz=z-cos(a)*r
    xyz.setXYZ(i,px,surface(px,pz)+.135,pz)
  }
  return zones=>{
    const count=min(zonesMax,zones.length)
    geo.setDrawRange(0,count*segments*6)
    for(let i=0;i<count;i++){
      const {x,z,radius,owner,progress}=zones[i]
      // Snapshots only need to carry the owner in a two-sided round.
      const attacker=progress>0?1-owner:-1
      const prev=layout[i]??={},offset=i*segments*4
      if(prev.x!==x||prev.z!==z||prev.r!==radius){
        prev.x=x;prev.z=z;prev.r=radius
        for(let j=0;j<segments;j++){
          const v=offset+j*4,step=2*PI/segments,start=j*step,end=start+step*.89
          const width=j%12===0?.63:j%3===0?.29:.17
          vertex(v,x,z,radius,start)
          vertex(v+1,x,z,radius,end)
          vertex(v+2,x,z,radius-width,end)
          vertex(v+3,x,z,radius-width,start)
        }
        xyz.needsUpdate=true
      }
      const arc=attacker===0||attacker===1?Math.round(segments*progress):0
      if(prev.owner===owner&&prev.arc===arc&&prev.attacker===attacker)continue
      prev.owner=owner;prev.arc=arc;prev.attacker=attacker
      for(let j=0;j<segments;j++){
        const c=colors[j<arc?attacker:owner]
        for(let k=0;k<4;k++)rgb.setXYZ(offset+j*4+k,c.r,c.g,c.b)
      }
      rgb.addUpdateRange(offset*3,segments*12)
      rgb.needsUpdate=true
    }
  }
}

// Four shallow discs keep the same readable outline at medium distances.
// Bake them into a single inexpensive instance alongside the coloured hull.
function distantDrone(rotors){
  const points=[],tints=[]
  function part(geo,tint){
    const p=geo.attributes.position
    for(let i=0;i<(geo.index?.count||p.count);i++){
      const j=geo.index?geo.index.getX(i):i
      points.push(p.getX(j),p.getY(j),p.getZ(j))
      tints.push(tint,tint,tint)
    }
    geo.dispose()
  }
  part(new T.IcosahedronGeometry(1).scale(.34,.21,.46),.81)
  for(const {position:{x,y,z}} of rotors){
    part(new T.CylinderGeometry(.224,.21,.07,6).translate(x,y,z),.07)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  return geo
}

export function createArenaView(scene,colors,shadow){
  const root=new T.Group(),pool=[]
  root.name='Disaster · mreža';scene.add(root)
  const rings=perimeter(root,colors),labels=badges(root)
  function batch(name,geo,material,capacity){
    const m=new T.InstancedMesh(geo,material,capacity)
    m.name=name;m.frustumCulled=false;m.count=0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(m);pool.push(m)
    return m
  }
  const matrix=new T.Matrix4(),pose=new T.Matrix4(),local=new T.Matrix4(),euler=new T.Euler()
  const sphere=new T.Sphere(),ink=new T.MeshBasicMaterial({toneMapped:false})
  function emit(m,transform,color){
    if(color)m.setColorAt(m.count,color)
    m.setMatrixAt(m.count++,transform)
  }
  function solid(m,x,y,z,w,h,d,color){
    emit(m,matrix.makeScale(w,h,d).setPosition(x,y,z),color)
  }

  // Share the detailed body with solo play. Its authored paint and lamps
  // contain red vertex colours, so only these two materials use team tints.
  const [hull,trim,steel,lens,...rotors]=createDrone().children
  const body=batch('Sova · telo',hull.geometry,hull.material,fleetMax)
  const metal=batch('Sova · metal',steel.geometry,steel.material,fleetMax)
  const shell=batch('Sova · tim',trim.geometry,new T.MeshStandardMaterial({metalness:.27,roughness:.32,side:T.DoubleSide}),fleetMax)
  const lights=batch('Sova · svetla',lens.geometry,ink,fleetMax)
  const blades=batch('Sova · rotori',rotors[0].geometry,rotors[0].material,fleetMax*4)
  const silhouette=batch('Sova · daljina',distantDrone(rotors),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),fleetMax)
  const paint=[new T.Color(0x117ac4),new T.Color(0xec571a)]
  const shade=shadow?.(2.3,2)
  const contact=shade&&batch('Sova · senka',shade.geometry,shade.material,fleetMax)
  const flash=new T.Color(3,3,3)
  function drone(d,cam,t,frustum,quality){
    const {x,z,team}=d
    const dx=x-cam.position.x,dz=z-cam.position.z,dist2=dx*dx+dz*dz
    if(dist2>180*180)return
    const floor=ground(x,z),y=floor+d.y
    sphere.center.set(x,y,z);sphere.radius=.95
    if(!frustum.intersectsSphere(sphere))return
    const glow=d.burn>0?flash:colors[team]
    const detail=quality===2?55:quality===1?36:26
    const phase=t+d.i
    pose.makeRotationFromEuler(euler.set(.08*sin(t),d.yaw??Math.atan2(dx,dz),.15*sin(t*2+d.i),'YXZ')).setPosition(x,y,z)
    if(dist2>detail*detail){
      emit(silhouette,pose,glow)
      return
    }
    emit(body,pose);emit(metal,pose);emit(shell,pose,paint[team]);emit(lights,pose,glow)
    for(let i=0;i<4;i++){
      local.makeRotationY(phase*(i===1||i===2?-25.6:25.6)+i*.87).setPosition(rotors[i].position)
      emit(blades,matrix.multiplyMatrices(pose,local))
    }
    if(contact){
      matrix.makeRotationX(-PI/2).scale(shade.scale).setPosition(x,floor+.066,z)
      emit(contact,matrix)
    }
  }

  // Each relay is a metal plinth with five reversible status bands and a
  // floating faceted crystal. The plinth stays in place when power drops.
  const dark=new T.MeshStandardMaterial({color:0x263541,roughness:.44,metalness:.4})
  const plinth=batch('Relej · oslonac',new T.CylinderGeometry(.86,1,1,8),dark,zonesMax*3)
  const bands=batch('Relej · stanje',new T.CylinderGeometry(1,1,1,8),ink,zonesMax*6)
  const crystals=batch('Relej · kristal',new T.OctahedronGeometry(1),ink,zonesMax)
  const idle=new T.Color(0x3d4854),failing=new T.Color(0xf22c16)
  function relay(zone,t,frustum){
    const {x,z,owner,hp,id}=zone
    const y=surface(x,z)+.11
    sphere.center.set(x,y+1.1,z);sphere.radius=1.7
    if(!frustum.intersectsSphere(sphere))return
    const active=hp>0,lit=min(5,max(0,Math.ceil(hp/20)))
    const color=active?colors[owner]:idle
    solid(plinth,x,y+.08,z,.65,.2,.65)
    solid(bands,x,y+.2,z,.54,.045,.54,color)
    solid(plinth,x,y+.28,z,.5,.13,.5)
    if(!active)return
    solid(plinth,x,y+.86,z,.212,1.08,.212)
    for(let i=0;i<5;i++){
      const tint=i>=lit?idle:hp<=20?failing:color
      solid(bands,x,y+.49+i*.196,z,.258,.102,.258,tint)
    }
    const height=y+1.86+.055*sin(t*2+id)
    local.makeScale(.31,.39,.31)
    matrix.makeRotationY(t+id).multiply(local).setPosition(x,height,z)
    emit(crystals,matrix,color)
  }
  return {
    hide(){root.visible=false},
    update(state,foes,cam,time,frustum,quality){
      root.visible=true
      for(const m of pool)m.count=0
      rings(state.zones)
      labels(state.zones,cam,frustum)
      for(let i=0;i<min(zonesMax,state.zones.length);i++)relay(state.zones[i],time,frustum)
      for(let i=0;i<min(fleetMax,foes.length);i++){
        const d=foes[i]
        if(d?.life>0&&!d.disabled)drone(d,cam,time,frustum,quality)
      }
      for(const m of pool){
        m.visible=m.count>0
        if(!m.visible)continue
        m.instanceMatrix.clearUpdateRanges()
        m.instanceMatrix.addUpdateRange(0,m.count*16)
        m.instanceMatrix.needsUpdate=true
        if(m.instanceColor)m.instanceColor.needsUpdate=true
      }
    }
  }
}
