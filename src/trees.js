import * as T from 'three'
import {model,rand} from './flora8-botany.js'
import {prune27,shorten27} from './pruning27.js'
import leavesUrl from '../assets/flora10-canopy.webp'
import barkUrl from '../assets/tree_bark_diff.webp'
import barkNormalUrl from '../assets/tree_bark_nor_gl.webp'

// Bark and normal map: https://polyhaven.com/a/tree_bark_03, Rob Tuytel (CC0).
// Original sprays, grass, blossoms and impostors baked by flora10-bake.cjs.
// The close, medium and distant levels share the same 2048² atlas. Tree
// geometry is cached at unit height, two combined meshes per planted cell.

const {sin,cos,round,min,max,floor}=Math,TAU=2*Math.PI

function setup(time) {
  const loader=new T.TextureLoader(),jobs=[]
  function texture(url,color,repeat){
    let tex
    jobs.push(new Promise(resolve=>{tex=loader.load(url,resolve,undefined,()=>resolve(null))}))
    if(color)tex.colorSpace=T.SRGBColorSpace
    if(repeat){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,8)}
    // Cards already fade before becoming edge-on. Trilinear filtering
    // is sufficient there. Preserve anisotropy on cylindrical bark.
    tex.anisotropy=repeat?4:1
    return tex
  }
  const leaves=texture(leavesUrl,true),bark=texture(barkUrl,true,true),grain=texture(barkNormalUrl,false,true)
  const wood=[
    null,
    new T.MeshLambertMaterial({vertexColors:true,map:bark}),
    new T.MeshStandardMaterial({vertexColors:true,map:bark,normalMap:grain,normalScale:new T.Vector2(.64,.64),roughness:.92})
  ]
  const foliage=[0,1,2].map(lod=>{
    const m=new T.MeshLambertMaterial({
      map:leaves,vertexColors:true,side:T.DoubleSide,
      alphaTest:[.36,.34,.40][lod],transparent:false
    })
    m.shadowSide=T.DoubleSide
    m.forceSinglePass=true
    m.customProgramCacheKey=()=> 'resava-flora27-'+lod
    m.onBeforeCompile=shader=>{
      // Smooth crown normals approximate leaf scattering. The backside of a
      // card belongs to the same volume, so it must not abruptly turn black.
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.131,.119,.095);')
      if(lod===0){
        // Unit templates are packed around their ground pivot. Rotate about
        // world Y per vertex so the outline and trunk never turn edge-on.
        // The same batch also works in the reflected and orthographic views.
        shader.vertexShader=shader.vertexShader
          .replace('#include <common>','#include <common>\nattribute vec4 spread;')
          .replace('#include <beginnormal_vertex>',`
            vec3 viewRay = isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z) :
                            normalize(cameraPosition - position);
            vec2 front = dot(viewRay.xz,viewRay.xz)>.000001 ? normalize(viewRay.xz) : vec2(0.,1.);
            vec3 across = vec3(front.y,0.,-front.x);
            // A steep overhead camera still sees a crown, not a line.
            float tilt = .46 * smoothstep(.4,.95,viewRay.y);
            vec3 rise = vec3(-front.x*tilt,sqrt(1.-tilt*tilt),-front.y*tilt);
            vec3 objectNormal = normalize(across * sign(spread.x) * .94 +
                vec3(front.x*.26, .67 + .49 * sign(spread.y),front.y*.26));
          `)
          .replace('#include <begin_vertex>',`
            vec3 leafOffset = (across*spread.x + rise*spread.y)*(1./256.);
            // Symmetric projection keeps the baked trunk on its root, even
            // when the camera rotates around a facade or tilts overhead.
            float wallLimit = spread.z < -32767. ?
              length(leafOffset.xz)*256./max(1.,spread.w) : abs(dot(leafOffset.xz,spread.zw))/4096.;
            leafOffset.xz/=max(1.,wallLimit);
            vec3 transformed = position + leafOffset;
          `)
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          `
            // A UV flag selects the exact inverse of the raised canopy
            // profile. This keeps long clear stems on pruned street trees.
            vec2 crownUv=vMapUv;
            if(crownUv.y>.5){
              float row=floor(crownUv.y*8.)*.125+.00390625;
              float h=(crownUv.y-row)*9.728-.061;
              float source=h<.5342?h/1.669375:(h-.315)/.685;
              crownUv.y=row-.5+clamp((source+.061)/1.14,0.,1.)*.1171875;
            }
          ` + T.ShaderChunk.map_fragment.replace('vMapUv )','crownUv, -.32 )'))
          .replace('#include <color_fragment>',`
            // Bark was baked warm brown, foliage yellow-green. Keep wood
            // neutral even under purple-leaved ornamental canopies.
            float barkMask=smoothstep(.012,.048,sampledDiffuseColor.r-sampledDiffuseColor.g);
            diffuseColor.rgb*=mix(vColor.rgb,vec3(.71,.66,.6),barkMask);
          `)
      }
      {
        // Thin leaves transmit warm light when looking toward the sun. Use
        // the shadowed direct-light term so shade stays cool under a tree.
        const lighting=T.ShaderChunk.lights_lambert_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;', `
          float through = saturate(-dot(geometryViewDir,directLight.direction));
          float transmission = (1.-dotNL) * (.145+.66*through*through);
          // Soft waxy lift along leaf edges. It is evaluated only on
          // fragments which pass the opacity cutout, with no extra reads.
          float rim = 1.-abs(dot(geometryViewDir,geometryNormal));
          float wax = (rim*rim)*dotNL;
          vec3 irradiance = directLight.color * (vec3(dotNL)+vec3(1.24,1.12,.66)*transmission+vec3(.22,.19,.28)*wax);
        `)
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',lighting)
      }
      if(lod){
        // Fade edge-on slivers before mip filtering turns them into solid
        // diagonal strips. The normal used by lighting stays independent.
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',[
          'vec3 faceN=cross(dFdx(vViewPosition),dFdy(vViewPosition));',
          'float facing=abs(dot(faceN,vViewPosition))*inversesqrt(max(1e-23,dot(faceN,faceN)*dot(vViewPosition,vViewPosition)));',
          'diffuseColor.a*=smoothstep(.16,.47,facing);',
          '#include <alphatest_fragment>'
        ].join('\n'))
      }
      shader.uniforms.breezeTime=time
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nuniform float breezeTime;')
      if(!lod){
        // The distant impostor pivots about its base, including in mirrors.
        shader.vertexShader=shader.vertexShader.replace('#include <morphtarget_vertex>',`
          float gust=sin(dot(position.xz,vec2(.29,.13))-breezeTime*1.63);
          transformed.xz+=vec2(1.,.39)*max(0.,spread.y)*(.000036*gust);
          #include <morphtarget_vertex>
        `)
        return
      }
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',[
          '#include <begin_vertex>',
          'float tip=clamp((fract(uv.y*4.)-.008)*1.017,0.,1.);',
          'float meadow=step(.50,uv.y)*step(uv.y,.75)*step(.50,uv.x);',
          'float gust=sin(dot(position.xz,vec2(.29,.13))-breezeTime*1.63);',
          lod===2?'float ripple=sin(dot(position,vec3(1.74,.71,-.86))-breezeTime*3.68);':'float ripple=0.;',
          'float lift=(.044*gust+.022*ripple)*tip+.055*gust*(1.-meadow);',
          'transformed.xz+=vec2(lift,lift*.39+.017*tip*ripple);',
          'transformed.y+=tip*(.012*ripple-.186*abs(lift));'
        ].join('\n'))
    }
    return m
  })
  return {ready:Promise.all(jobs),wood,foliage}
}

const variants=[6,4,4,4,8]
const burgundy=[[.81,.146,.773],[.695,.139,.734],[.87,.174,.62]]
const hues=[
  [[.64,.81,.74],[.84,.86,.68],[.51,.74,.8],[.91,.86,.62],[.81,.71,.64],[.64,.79,.7]],
  [[.79,.93,.88],[.86,.86,.7],[.64,.79,.76]],
  [[.6,.61,.64],[.72,.73,.7],[.56,.68,.8]],
  [[.48,.68,.53],[.92,.88,.59],[.68,.81,.66],[.55,.73,.73]],
  [[.97,1,.91],[1,.94,.76],[.92,.99,.92]]
]
// One quad per tree instead of crossed strips. Per-vertex expansion is
// stored as signed 1/256 m units, followed by the packed wall clearance.
// A full tile still binds a single texture and makes a single draw call.
function distant(group,items,material){
  const n=items.length
  if(!n)return
  const position=new Float32Array(n*12),color=new Uint8Array(n*12)
  const spread=new Int16Array(n*16),uv=new Uint16Array(n*8)
  const index=new (n>16383?Uint32Array:Uint16Array)(n*6)
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i=0;i<n;i++){
    const {x,y,z,height,width,hue,c,parts,rounded,cuts}=items[i]
    const {pos,uv:tex,lum}=parts[1]
    const half=width*pos[3]
    x0=min(x0,x-half);x1=max(x1,x+half)
    y0=min(y0,y+height*pos[1]);y1=max(y1,y+height*pos[7])
    z0=min(z0,z-half);z1=max(z1,z+half)
    let nx=0,nz=0
    if(cuts?.length===1&&cuts[0].d>.13){
      const p=cuts[0]
      nx=round(4096*p.x/p.d);nz=round(4096*p.z/p.d)
    }else if(cuts?.length){
      // In a narrow courtyard, bound all rotations by the closest edge.
      nx=-32768;nz=32767
      for(const p of cuts)nz=min(nz,floor(p.d*256))
    }
    for(let j=0;j<4;j++){
      const o=(i*4+j)*3,t=(i*4+j)*2,l=lum[j]*255
      position[o]=x
      position[o+1]=y
      position[o+2]=z
      spread[2*t]=round((j%2?half:-half)*256)
      spread[2*t+1]=round(height*pos[3*j+1]*256)
      spread[2*t+2]=nx
      spread[2*t+3]=nz
      const u=j^(c<0?1:0)
      uv[t]=round(tex[2*u]*65535)
      uv[t+1]=round((tex[2*u+1]+(rounded?.5:0))*65535)
      for(let a=0;a<3;a++)color[o+a]=min(255,hue[a]*l)
    }
    for(let j=0;j<6;j++)index[i*6+j]=i*4+parts[1].idx[j]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('spread',new T.BufferAttribute(spread,4))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  g.setAttribute('color',new T.BufferAttribute(color,3,true))
  g.setIndex(new T.BufferAttribute(index,1))
  // The CPU only sees pivots. Include all possible horizontal rotations
  // in the culling volume, without padding every tile by a full tree height.
  const center=new T.Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5)
  let radius2=0,margin=0
  for(let i=0;i<n;i++){
    const {x,y,z}=items[i],dx=x-center.x,dz=z-center.z,dy=y-center.y
    const half=spread[i*16+4]/256,lean=spread[i*16+9]*(.46/256)
    const reach=Math.sqrt(half*half+lean*lean)
    const radial=Math.sqrt(dx*dx+dz*dz)+reach
    // Include the overhead tilt and the largest possible lateral gust.
    margin=max(margin,reach-Math.abs(half)+Math.abs(spread[i*16+9])*.000036)
    const low=dy+spread[i*16+1]/256,high=dy+spread[i*16+9]/256
    radius2=max(radius2,radial*radial+max(low*low,high*high))
  }
  g.boundingSphere=new T.Sphere(center,Math.sqrt(radius2)+.28)
  g.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)).expandByScalar(margin+.02)
  g.userData.worldBounds=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Krošnje'
  group.add(mesh)
}

// Quantisation, material variation and crown occlusion are shared by every
// tree of a given species and variant. Do this once at unit scale, away
// from the inner loop which places geometry in each streamed cell.
function prepare(part,channel,kind){
  const {pos,lum,nor,uv:src}=part
  const uv=new Uint16Array(src.length)
  const tone=new Float32Array(pos.length)
  const prune=new Float32Array(lum.length)
  const n=new Float32Array(nor.length)
  let radius2=0,low=Infinity,high=-Infinity
  for(let j=0;j<lum.length;j++){
    const o=j*3,t=j*2
    const x=pos[o],y=pos[o+1],z=pos[o+2],r2=x*x+z*z
    radius2=max(radius2,r2);low=min(low,y);high=max(high,y)
    prune[j]=.315*min(1,y/.32)+.685*y
    n[o]=127*nor[o];n[o+1]=127*nor[o+1];n[o+2]=127*nor[o+2]
    uv[t]=round(src[t]*(channel?65535:32767.5))
    uv[t+1]=round(src[t+1]*(channel?65535:8191.875))
    const brightness=lum[j]*255
    if(channel){
      // Shaded inner needles and downward-facing leaves are cool.
      // Tips on the outside receive more sky and have warmer new growth.
      const bloom=src[t]>.5&&src[t]<.75&&src[t+1]>.5&&src[t+1]<.75
      const radial=min(1,Math.sqrt(r2)*(kind===1?8.1:kind===2?5.9:3.61))
      const exposure=kind<3?min(1,.55*radial+.46*y+.09*nor[o+1]):.57
      const light=brightness*(.72+.54*exposure)
      tone[o]=bloom?-brightness:light*(.77+.39*exposure)
      tone[o+1]=bloom?brightness:light*(.96+.082*exposure)
      tone[o+2]=bloom?brightness*.96:light*(1.22-.39*exposure)
    }else{
      const moss=max(0,1-max(0,y)*5.1)*(.65+nor[o+2]*.28)
      tone[o]=brightness*(1-.34*moss)
      tone[o+1]=brightness*(1+.112*moss)
      tone[o+2]=brightness*(1-.32*moss)
    }
  }
  return {pos,uv,nor:n,lum:tone,idx:part.idx,prune,radius:Math.sqrt(radius2),low,high}
}

function bake(group,items,channel,material,lod) {
  let count=0,tri=0
  for(const item of items){
    const template=item.parts[channel]
    count+=template.prune.length
    tri+=template.idx.length
  }
  if(!count)return
  const position=new Float32Array(3*count)
  const normal=new Int8Array(3*count)
  const color=new Uint8ClampedArray(3*count)
  const uv=new Uint16Array(2*count)
  const index=new (count>65535?Uint32Array:Uint16Array)(tri)
  let vertex=0,idx=0
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(const item of items){
    const {x,y,z,height,width,c,s,hue,wood,cuts}=item
    const {pos,nor,uv:tex,lum,idx:indices,prune,radius,low,high}=item.parts[channel]
    const size=prune.length
    if(!size)continue
    const X=c*width,Z=s*width
    y0=min(y0,y+height*low*(item.rounded&&low<0?1.67:1))
    y1=max(y1,y+height*(item.rounded?.315+.685*high:high))
    const tint=channel?hue:wood
    const r=tint[0],g=tint[1],b=tint[2],base=vertex
    uv.set(tex,vertex*2)
    for(let j=0,o=0,k=vertex*3;j<size;j++,o+=3,k+=3){
      const u=X*pos[o]-Z*pos[o+2],v=Z*pos[o]+X*pos[o+2]
      const scale=cuts?shorten27(cuts,u,v):1
      position[k]=x+scale*u
      position[k+1]=y+height*(item.rounded?prune[j]:pos[o+1])
      position[k+2]=z+scale*v
      x0=min(x0,position[k]);x1=max(x1,position[k])
      z0=min(z0,position[k+2]);z1=max(z1,position[k+2])
      normal[k]=round(nor[o]*c-nor[o+2]*s)
      normal[k+1]=round(nor[o+1])
      normal[k+2]=round(nor[o]*s+nor[o+2]*c)
      if(lum[o]<0){
        color[k]=-lum[o];color[k+1]=lum[o+1];color[k+2]=lum[o+2]
      }else{
        color[k]=r*lum[o];color[k+1]=g*lum[o+1];color[k+2]=b*lum[o+2]
      }
    }
    vertex+=size
    for(let j=0;j<indices.length;j++)index[idx++]=base+indices[j]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(color.buffer),3,true))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  g.setIndex(new T.BufferAttribute(index,1))
  // Cached plant extents skip all interior meshes. The few plants on
  // the boundary tighten the sphere against their actual outermost
  // vertices, preventing overdraw from the sectors beside the camera.
  const center=new T.Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5)
  let radius2=0,cursor=0
  for(const item of items){
    const {x,y,z,height,width,rounded}=item
    const {prune,radius,low,high}=item.parts[channel]
    if(!prune.length)continue
    const dx=x-center.x,dy=y-center.y,dz=z-center.z
    const rr=Math.sqrt(dx*dx+dz*dz)+radius*width
    const floor=dy+height*low*(rounded&&low<0?1.67:1)
    const top=dy+height*(rounded?.315+.685*high:high)
    const end=cursor+3*prune.length
    if(rr*rr+max(floor*floor,top*top)>radius2){
      for(let j=cursor;j<end;j+=3){
        const a=position[j]-center.x,b=position[j+1]-center.y,c=position[j+2]-center.z
        radius2=max(radius2,a*a+b*b+c*c)
      }
    }
    cursor=end
  }
  g.boundingSphere=new T.Sphere(center,Math.sqrt(radius2)+(channel?.16:.001))
  // Only the baked trees have world-space vertices. Allow room for maximum
  // shader wind displacement and for quantisation at the sector boundary.
  g.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)).expandByScalar(channel?.18:.01)
  g.userData.worldBounds=true
  const mesh=new T.Mesh(g,material)
  mesh.castShadow=lod===2
  mesh.receiveShadow=true
  mesh.name=channel?'Krošnje':'Stabla'
  group.add(mesh)
}

/** Inputs are world-space ground positions in metres and mature plant height.
 * k = 0 broadleaf, 1 poplar, 2 fir, 3 shrub, 4 grasses.
 * style = round, burgundy or burgundy-round for decorative planting.
 * The caller owns the returned geometry only. The material and three GPU textures are shared. */
export function createVegetation(time={value:0}){
  const mats=setup(time),cache=new Map()
  function build(plants,detail=2){
    const group=new T.Group(),lod=detail>=2?2:detail===1?1:0
    const items=[]
    for(const p of plants){
      if(!(p.h>0)||!Number.isFinite(p.h)||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue
      if(p.y!==undefined&&!Number.isFinite(p.y))continue
      const k=p.k>=0&&p.k<=4?p.k|0:0
      if(!lod&&(k===4||k===3&&p.h<1.2))continue
      let seed=Number(p.seed)
      if(!Number.isFinite(seed))seed=Math.imul(round(p.x*10),67169)^round(p.z*10)
      const random=rand(Math.imul(seed|0,2543)^0x78ced57a)
      const variant=floor(random()*variants[k])
      // Perimeter screen trees are seen as a continuous line behind the pool fence.
      const detail=p.screen&&lod===2?1:lod
      const key=detail*100+k*10+variant
      let parts=cache.get(key)
      if(!parts){
        parts=model(k,detail,variant)
        if(lod)parts=parts.map((part,channel)=>prepare(part,channel,k))
        cache.set(key,parts)
      }
      const angle=TAU*random(),height=p.h
      const rounded=p.style==='round'||p.style==='burgundy-round'
      const width=p.width??height*(rounded?1.12:.843+.299*random())
      const palette=p.style==='burgundy'||p.style==='burgundy-round'?burgundy:hues[k]
      const hue=p.hue??palette[floor(palette.length*random())]
      const v=.54+random()*.26
      const item={parts,rounded,x:p.x,y:p.y||0,z:p.z,height,width,c:cos(angle),s:sin(angle),hue,wood:[v,v*.94,v*.9],cuts:undefined}
      prune27(item,lod,k===4)
      items.push(item)
    }
    if(lod){
      bake(group,items,0,mats.wood[lod],lod)
      bake(group,items,1,mats.foliage[lod],lod)
    }else distant(group,items,mats.foliage[0])
    return group
  }
  return {ready:mats.ready,build}
}
