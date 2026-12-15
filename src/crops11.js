// Crop placement is an interpretation of the local ESA and OSM land mask,
// never a survey of the species planted by individual farms.
import * as T from 'three'
import {ground} from './layout.js'
import {fieldCodes12,cropUniforms12} from './crop12.js'
import {bend12,nearCrops12} from './crop12-bend.js'
import illustration from '../assets/crops11.webp'

const codes=fieldCodes12,W=1104,H=880
if(codes.length!==W*H)throw Error('Neispravan raspored useva')
const axes=Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)])
export function paintCrops(channels){
  // G stores forest coverage only off cropland. Reuse the otherwise empty
  // channel on cultivated cells for row bearing and crop. No new land sampler.
  if(channels.length!==codes.length*4)throw Error('Neusklađeni rasteri')
  for(let i=0;i<codes.length;i++){
    channels[4*i]=codes[i]?255:0
    if(codes[i]){
      const code=codes[i]-1
      channels[4*i+1]=(code&31)+1+((code>>5)&1)*211
      channels[4*i+2]=code>63?192:0
    }
  }
}
export const fieldSurface=`
        float field=smoothstep(.163,.918,landUse.r);
        float woods=max(0.,landUse.g-landUse.r)*outlying;
        float ease=1.-smoothstep(.14,.704,landUse.a);
        al*=mix(vec3(1.),mix(vec3(.84,1.075,.89),vec3(1.45,1.05,.92),ease),outlying);
        if(field>.001){
          vec2 ij=(p+vec2(4224.,4352.))*.125;
          vec2 addr=clamp(ij,vec2(0.),vec2(1103.,879.));
          vec2 code11=floor(texelFetch(habitat,ivec2(addr),0).gb*255.+.5);
          float first11=step(200.,code11.x);
          float family11=first11+2.*step(128.,code11.y);
          float az11=(code11.x-1.-211.*first11)*.09817477;
          vec2 axis11=vec2(cos(az11),sin(az11));
          float pitch11=family11==3.?4.4:(family11==2.?.282:family11==1.?.76:.7);
          float row11=dot(p,axis11)/pitch11;
          float across11=dot(p,vec2(-axis11.y,axis11.x));
          float track11=abs(fract(row11/13.)-.5);
          float dist11=length(cameraPosition-land);
          float fade11=1.-smoothstep(12.*pitch11,97.*pitch11,dist11);
          float trench11=abs(fract(row11)-.5);
          float furrow11=(.45-smoothstep(.153,.361,trench11))*fade11;
          float grain11=.43+.59*grassPatch+.339*thin;
          vec2 edge11=smoothstep(vec2(.29,.21),vec2(.709,.624),landUse.gb/max(.12,landUse.r));
          vec3 leaves11=mix(vec3(.079,.142,.018),vec3(.206,.197,.041),edge11.x);
          vec3 grainField11=mix(vec3(.431,.274,.074),vec3(.089,.117,.037),edge11.x);
          vec3 plant11=mix(leaves11,grainField11,edge11.y);
          if(family11==3.){
            vec2 q11=abs(fract(vec2(row11,across11*.25))-.5);
            float shadow11=smoothstep(.19,.427,length(q11));
            plant11*=mix(vec3(.42,.53,.28),vec3(1.35,1.35,1.26),shadow11);
          }
          float wheel11=smoothstep(.438,.49,track11)*(1.-smoothstep(69.,224.,dist11))*(1.-step(2.5,family11));
          vec3 crop11=plant11*grain11*(1.+.29*furrow11);
          crop11*=.86+clamp(straw.g*.59+color.g*.38,.035,.42);
          crop11=mix(crop11,straw,.22*wheel11+.046*ease);
          crop11*=.87+.17*grassPatch;
          // Dark twin wheel ruts remain visible between the fallen stalks.
          if(area12.z>.5&&family11<2.5){
            vec2 treadUV=(p-area12.xy)/64.;
            float distance12=max(abs(treadUV.x-.5),abs(treadUV.y-.5));
            if(distance12<.5){
              vec2 crushed=texture2D(tread12,treadUV).ba*(1.-smoothstep(.43,.5,distance12));
              crop11=mix(crop11,mix(straw*.81,plant11,.39),crushed.x*.86);
              crop11=mix(crop11,straw*vec3(.36,.285,.225),crushed.y*.91);
              level-=crushed.y*.24;
            }
          }
          al=mix(al,crop11,field);
        }
        landUse.b=max(0.,landUse.b-landUse.r);
        al*=mix(vec3(1.),vec3(.43,.56,.44),woods);
`

const material=new T.MeshLambertMaterial({
 map:typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(illustration),side:T.DoubleSide,alphaTest:.39,
 vertexColors:false,color:0xffffff
})
material.map.colorSpace=T.SRGBColorSpace
material.map.anisotropy=2
material.customProgramCacheKey=()=>'Svilajnac fields 12'
material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,cropUniforms12)
  s.vertexShader='attribute vec4 anchor11;attribute vec3 row11;varying float shade11;uniform vec4 walker12;uniform vec3 area12,wake12;uniform float air12;uniform sampler2D tread12;\n'+s.vertexShader
    .replace('#include <uv_vertex>',`#include <uv_vertex>
      float f11=mod(anchor11.w,4.);
      vMapUv=.5*(vec2(mod(f11,2.),1.-floor(f11*.5))+.006+.988*uv);
      shade11=row11.z;
    `)
    .replace('#include <begin_vertex>',bend12)
  // No expensive local shadow casts. Directional sunlight, fog and tone
  // mapping are shared with the rest of the scene.
  s.fragmentShader='varying float shade11;\n'+s.fragmentShader
    .replace('#include <color_fragment>','diffuseColor.rgb*=vec3(.56,.59,.49)*shade11;')
    .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
}
const corners=new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3)
const normals=new T.Float32BufferAttribute(Array(8).fill([0,1,0]).flat(),3)
const uv=new T.Float32BufferAttribute(Array(2).fill([0,0,1,0,1,1,0,1]).flat(),2)

export function addCrops(parent,i,j){
  if(i< -33||i>=36||j< -34||j>=21)return
  let count=0,orchards=false
  const x0=i*128,z0=j*128,base=(i+33)*16+(j+34)*16*W
  const points=[],dirs=[]
  let salt=12371+i*371+j*38457,minH=Infinity,maxH=-Infinity
  const rand=()=>((salt=(Math.imul(salt,1664525)+1013904223)>>>0)/4294967296)
  for(let v=0;v<16;v++)for(let u=0;u<16;u++){
    const code=codes[base+v*W+u]-1
    if(code<0)continue
    const [a,b]=axes[code&31],kind=code>>5
    const centerX=x0+u*8+4,centerZ=z0+v*8+4
    const across=kind===3?4.4:kind===1?2.28:kind===2?1.974:2.1
    const along=kind===3?4:kind===2?1.829:2.35
    const U=centerX*a+centerZ*b,V=centerZ*a-centerX*b
    for(let s=(Math.floor((U-5.66)/across)+.5)*across;s<U+5.66;s+=across){
      for(let t=(Math.floor((V-5.66)/along)+.5)*along;t<V+5.66;t+=along){
        const dx=(s-U)*a-(t-V)*b,dz=(s-U)*b+(t-V)*a
        if(dx< -4||dx>=4||dz< -4||dz>=4)continue
        const jitter=kind===3?.16:.62
        const x=centerX+Math.max(-3.995,Math.min(3.995,dx+(rand()-.5)*jitter))
        const z=centerZ+Math.max(-3.995,Math.min(3.995,dz+(rand()-.5)*jitter)),h=ground(x,z)
        if(kind===3)orchards=true
        const spin=(rand()-.5)*(kind===2?1.57:.93)
        const c=1-.5*spin*spin
        points.push(x,h,z,kind);dirs.push(a*c-b*spin,b*c+a*spin,.862+rand()*.286)
        minH=Math.min(minH,h);maxH=Math.max(maxH,h);count++
      }
    }
  }
  if(!count)return
  const geometry=new T.InstancedBufferGeometry()
  // Each streaming tile owns its buffers. Releasing an adjacent tile must
  // not retire the attribute objects on the active VAO.
  geometry.setAttribute('position',corners.clone())
  geometry.setAttribute('uv',uv.clone())
  geometry.setAttribute('normal',normals.clone())
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  geometry.setAttribute('anchor11',new T.InstancedBufferAttribute(new Float32Array(points),4))
  geometry.setAttribute('row11',new T.InstancedBufferAttribute(new Float32Array(dirs),3))
  geometry.instanceCount=count
  geometry.boundingSphere=new T.Sphere(new T.Vector3(x0+64,(minH+maxH)*.5+2,z0+64),Math.hypot(96,(maxH-minH)*.5+3))
  const mesh=new T.Mesh(geometry,material)
  mesh.matrixAutoUpdate=false;mesh.name='Njive';mesh.renderOrder=5
  // Avoid submitting thousands of collapsed instances on distant terrain
  // tiles. This cheap box test only runs for visible farm batches.
  const range2=orchards?144*144:65*65
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const dx=Math.max(0,Math.abs(camera.position.x-x0-64)-64)
    const dz=Math.max(0,Math.abs(camera.position.z-z0-64)-64)
    const dy=Math.max(0,minH-camera.position.y,camera.position.y-maxH)
    geometry.instanceCount=dx*dx+dz*dz+dy*dy<range2?count:0
  }
  parent.add(mesh)
  nearCrops12(parent,material,geometry,x0,z0)
}
