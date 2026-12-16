import {resavaGLSL} from './film12.js'
import * as T from 'three'
import {elevation} from './elevation.js'
import {gunzipSync} from 'fflate'
import hills from '../data/hills.bin'
import day from '../assets/day.webp'
import gold from '../assets/gold.webp'
import dusk from '../assets/dusk.webp'
import d0 from '../assets/day.bin'
import d1 from '../assets/gold.bin'
import d2 from '../assets/dusk.bin'
const setups=[
 {map:day,bin:d0,h:.82,az:1.36,tint:0xfff1de,env:.425,intensity:4.02,hemi:.916,horizon:0xc3d9f1,expo:.942},
 {map:gold,bin:d1,h:.39,az:-1.14,tint:0xffd8aa,env:.471,intensity:4.38,hemi:.88,horizon:0xffddbf,expo:1.01},
 {map:dusk,bin:d2,h:.218,az:1.98,tint:0xff8952,env:.24,intensity:2.41,hemi:.47,horizon:0xcfb4c8,expo:1.16}
]
export const shared={sun:{value:new T.Vector3(0,1,0)},carLight:{value:new T.Vector4(9000,9000,0,1)},fireLight27:{value:new T.Vector4()},stopLight:{value:0},wet:{value:.6},clock:{value:0},twilight:{value:0}}
export function makeShadow(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#100d10f2');g.addColorStop(.52,'#12111adc');g.addColorStop(.88,'#1a152439');g.addColorStop(1,'#19182900')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const geo=new T.PlaneGeometry(1,1),mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 return (w,d)=>{const m=new T.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.y=.048;return m}
}
// Stable 16-tap PCF for the sun. The usual screen-pixel rotation crawls
// across masonry during a drive. Keep a rotated square in shadow space,
// aligned to the same texels as the moving shadow camera. Only the bundled
// Three instance is touched. A different shader layout uses its own filter.
function stableSun(){
 const id='shadowmap_pars_fragment',s=T.ShaderChunk[id]
 const k=s.indexOf('float getShadow( sampler2DShadow')
 if(k<0)return
 const a=s.indexOf('float phi = interleavedGradientNoise',k)
 const b=s.indexOf(') * 0.2;',a)
 if(a<k||b<a||b-a>1400||!s.slice(a,b).includes('vogelDiskSample( 4, 5, phi )'))return
 T.ShaderChunk[id]=s.slice(0,a)+`
   vec2 a0=radius*vec2(.60,.20),a1=radius*vec2(-.20,.60);
   shadow=.25*(texture(shadowMap,shadowCoord.xyz+vec3(a0,0.))+
               texture(shadowMap,shadowCoord.xyz-vec3(a0,0.))+
               texture(shadowMap,shadowCoord.xyz+vec3(a1,0.))+
               texture(shadowMap,shadowCoord.xyz-vec3(a1,0.)));`+s.slice(b+8)
}
stableSun()
export function atmosphere(scene,renderer,initial=0){
 const sunlight=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xcfe4ff,0xd4b397)
 scene.add(sunlight,sunlight.target,ambient)
 const fog=scene.fog=new T.FogExp2(0xd4deeb,.0043)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 const pmrem=new T.PMREMGenerator(renderer)
 const loader=new T.TextureLoader()
 // Keep the terrain elevations untouched. Pack a seamless treeline into
 // the previously blank alpha channel of the same ridge samples. The
 // contour is fixed in world azimuth and costs no additional sky lookup.
 const crest=new Uint8Array(1024),ridgeBytes=gunzipSync(hills)
 let rng=174209
 const next=()=>((rng=Math.imul(1664525,rng)+1013904223)>>>0)/4294967296
 for(let i=0;i<296;i++){
   const center=next()*1024,radius=1.4+next()*4.9
   const cluster=.6+.17*Math.sin(center*Math.PI*18/1024)+.17*Math.cos(center*Math.PI*58/1024)
   const height=cluster*(96+next()*182)
   for(let j=Math.ceil(center-radius);j<center+radius;j++){
     const x=(j-center)/radius,k=j&1023
     crest[k]=Math.max(crest[k],height*Math.sqrt(1-x*x))
   }
 }
 for(let i=3;i<ridgeBytes.length;i+=4)ridgeBytes[i]=crest[(i>>2)&1023]
 const ridges=new T.DataTexture(ridgeBytes,1024,99,T.RGBAFormat)
 ridges.wrapS=T.RepeatWrapping;ridges.minFilter=ridges.magFilter=T.LinearFilter;ridges.needsUpdate=true
 const mat=new T.ShaderMaterial({uniforms:{cinema:{value:true},ridges:{value:ridges},skyTex:{value:null},fogTint:{value:new T.Color()},spin:{value:0},sunDir:{value:new T.Vector3()}},side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
 vertexShader:`varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z=gl_Position.w;}`,
 fragmentShader:`${resavaGLSL}
 uniform bool cinema;uniform sampler2D skyTex,ridges;uniform vec3 fogTint,sunDir;uniform float spin;varying vec3 vDir;
 void main(){
  vec3 d=normalize(vDir);
  vec2 p=vec2(atan(d.z,d.x)*.159154943+.5+spin,asin(clamp(d.y,-1.,1.))*.318309886+.5);
  vec3 sky=texture2D(skyTex,p).rgb;
  float s=max(0.,dot(d,sunDir));
  sky=max(vec3(0.),sky*vec3(.80,.93,1.11)-vec3(.028,.022,.007));
  sky+=vec3(1.,.69,.38)*(.22*pow(s,24.)+.37*pow(s,510.)+5.*pow(s,7100.));
  sky=mix(fogTint,sky,smoothstep(-.018,.1,d.y));
  if(d.y<.217&&d.y>-.24){
    float azimuth=p.x-spin;
    vec2 origin=clamp(cameraPosition.xz/1024.+5.,vec2(0.),vec2(9.999,7.999));
    vec2 grid=floor(origin);
    vec2 place=vec2(azimuth,(grid.x+fract(origin.x)+11.*grid.y+.5)/99.);
    vec4 profile=mix(texture2D(ridges,place),texture2D(ridges,place+vec2(0.,11./99.)),fract(origin.y));
    vec3 top=profile.rgb*.22;
    top-=cameraPosition.y*vec3(.00079,.00026,.000105);
    float az=azimuth*6.2831853;
    float edge=sin(az*677.)*.00073+sin(az*373.)*.00092;
    top+=vec3(.011,.005,.0017)*profile.a+edge*vec3(1.,-.42,.26);
    vec3 softness=vec3(.00145,.0022,.0031);
    vec3 band=1.-smoothstep(top-softness,top+softness,vec3(d.y));
    float blend=smoothstep(-.035,.008,d.y);
    vec3 haze=fogTint*vec3(.32,.40,.47);
    sky=mix(sky,haze,blend*(.173*band.z+.202*band.y));
    sky=mix(sky,fogTint*vec3(.25,.344,.336),blend*band.x*(.276+.116*profile.a));
  }
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
  // Sky bypasses the tone mapper. The linear HDR target is graded later.
  if(linearToOutputTexel(vec4(.25)).r>.4&&cinema)gl_FragColor.rgb=resavaLook(gl_FragColor.rgb);
 }`})
 const dome=new T.Mesh(new T.SphereGeometry(90,36,18),mat)
 dome.renderOrder=10;dome.frustumCulled=false;scene.add(dome)
 let skyMap,env,sun=new T.Vector3(),q=-1,serial=0,at=-1,ticks=0
 sunlight.castShadow=true;sunlight.shadow.bias=-.00028;sunlight.shadow.normalBias=.038;sunlight.shadow.radius=1.84
 function setFilm(on){
   mat.uniforms.cinema.value=on
   fog.density=(on?[.0061,.00352,.00322]:[.0061,.0041,.0034])[q]
 }
 function quality(level){
  if(level===q)return
  q=level
  let px=[768,1536,2560][q],r=[30,50,70][q]
  sunlight.shadow.mapSize.set(px,px)
  if(sunlight.shadow.map){sunlight.shadow.map.dispose();sunlight.shadow.map=null}
  Object.assign(sunlight.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:1,far:290})
  sunlight.shadow.camera.updateProjectionMatrix()
  setFilm(mat.uniforms.cinema.value);renderer.shadowMap.needsUpdate=true
 }
 async function sky(idx){
  const mine=++serial,v=setups[idx]
  // Installed web builds fetch just the selected sky at startup. The
  // standalone edition already holds the compressed bytes in memory.
  const data=typeof v.bin==='string'?fetch(v.bin).then(async r=>{
    if(!r.ok)throw Error('Ne mogu da učitam osvetljenje')
    return new Uint8Array(await r.arrayBuffer())
  }):v.bin
  const [tex,bin]=await Promise.all([loader.loadAsync(v.map),data])
  if(mine!==serial){tex.dispose();return}
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  skyMap?.dispose();skyMap=tex;mat.uniforms.skyTex.value=tex
  const bytes=gunzipSync(bin),src=new T.DataTexture(new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.length/2),512,256,T.RGBAFormat,T.HalfFloatType)
  src.colorSpace=T.LinearSRGBColorSpace;src.mapping=T.EquirectangularReflectionMapping;src.flipY=true;src.minFilter=src.magFilter=T.LinearFilter;src.needsUpdate=true
  env?.dispose();env=pmrem.fromEquirectangular(src);scene.environment=env.texture;src.dispose()
  const angle=v.az-.62832
  mat.uniforms.spin.value=-angle/(Math.PI*2);scene.environmentRotation.y=angle
  scene.environmentIntensity=v.env;renderer.toneMappingExposure=v.expo
  sun.set(Math.cos(v.az)*Math.cos(v.h),Math.sin(v.h),Math.sin(v.az)*Math.cos(v.h))
  shared.sun.value.copy(sun);mat.uniforms.sunDir.value.copy(sun);mat.uniforms.fogTint.value.setHex(v.horizon)
  shared.twilight.value=idx===2?1:0
  fog.color.setHex(v.horizon);ambient.intensity=v.hemi;sunlight.color.setHex(v.tint);sunlight.intensity=v.intensity
  renderer.shadowMap.needsUpdate=true;at=idx
 }
 const side=new T.Vector3(),vertical=new T.Vector3()
 function update(cam,force,time,velocity=0){
  shared.clock.value=time;dome.position.copy(cam.position)
  const step=[8,6,4][q]+Math.min(1,Math.abs(velocity)/23)*[3,6,5][q],px=cam.position.x,pz=cam.position.z,py=elevation(px,pz)
  if(force||renderer.shadowMap.needsUpdate||Math.hypot(sunlight.target.position.x-px,sunlight.target.position.z-pz)>step){
    // Align projected shadows to the same world texels across camera moves.
    const focus=sunlight.target.position.set(px,py,pz)
    const texel=2*sunlight.shadow.camera.right/sunlight.shadow.mapSize.x
    side.set(sun.z,0,-sun.x).normalize()
    vertical.crossVectors(sun,side)
    const snap=axis=>{
      const d=axis.dot(focus)
      focus.addScaledVector(axis,Math.round(d/texel)*texel-d)
    }
    snap(side);snap(vertical)
    sunlight.position.copy(sunlight.target.position).addScaledVector(sun,145)
    renderer.shadowMap.needsUpdate=true
  }
 }
 quality(1)
 return {update,quality,sky,setFilm,ready:sky(initial),sunlight,dome,direction:sun,get index(){return at}}
}
