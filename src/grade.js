import {resavaGLSL,directTone} from './film12.js'
import * as T from 'three'
import {wetShader} from './wet6.js'
import {indirect} from './indirect.js'
export function makeGrade(renderer){
 const gl=renderer.getContext()
 const msaa=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.includes(4)?4:0
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const vp=new T.Matrix4(),prev=new T.Matrix4(),prevPosition=new T.Vector3()
 let following=null
 const u={cinema:{value:true},travel:{value:0},portrait:{value:0},upView:{value:new T.Vector3()},cone:{value:new T.Vector2()},reproject:{value:new T.Matrix4()},shutter:{value:0},softLight:{value:null},tanFov:{value:1},src:{value:null},zbuf:{value:null},inv:{value:new T.Vector2(1,1)},proj:{value:new T.Vector2()},sun:{value:new T.Vector3()},timeTint:{value:0},expVal:{value:1},large:{value:0}}
 const composite=high=>new T.ShaderMaterial({defines:{LARGE_VIEW:high?1:0},uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
 ${resavaGLSL}
 uniform bool cinema;
 uniform sampler2D src,zbuf,softLight;uniform vec2 inv,proj;uniform vec3 sun;
 uniform float travel,portrait,timeTint,expVal,shutter;
 const float large=float(LARGE_VIEW);
 uniform mat4 reproject;
 vec3 rgb(vec2 d){return max(vec3(0.),texture2D(src,st+inv*d).rgb);}
 float lum(vec3 c){return dot(c,vec3(.213,.715,.072));}
 float zAt(vec2 v){return proj.x/(1.-texture2D(zbuf,v).r*proj.y);}
 ${wetShader}
 float surround(vec2 d,float z){
   float a=zAt(st+d),b=zAt(st-d);
   float c=min(z*.14,1.7);
   float curv=max(0.,(2.*z-a-b)*.5);
   float inside=1.-smoothstep(c,c*2.4,abs(z-a)+abs(z-b));
   return smoothstep(.014,c*.6,curv)*inside;
 }
 vec3 film(vec3 c){
  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;
  c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 }
 void main(){
  vec2 q=st-.5;
  float z=zAt(st);
  vec4 pixel=texture2D(src,st);
  vec3 c=max(pixel.rgb,vec3(0.)),a=rgb(vec2(-1.,0.)),b=rgb(vec2(1.,0.)),r=rgb(vec2(0.,1.)),s=rgb(vec2(0.,-1.));
  float y=lum(c),l=lum(a),h=lum(b),t=lum(r),j=lum(s);
  float low=min(min(min(l,h),min(t,j)),y),high=max(max(max(l,h),max(t,j)),y);
  float edge=high-low;
  vec3 around=(a+b+r+s)*.25;
  if(edge>max(.045,.19*high)){
    vec2 dir=vec2(t-j,l-h);
    dir=.77*dir/(max(abs(dir.x),abs(dir.y))+.001);
    vec3 filt=(rgb(dir)+rgb(-dir))*.5;
    c=mix(c,mix(around,filt,.79),.46);
  }else c=max(c+.265*(c-around),vec3(0.));
  if(large>.5){
    vec2 h2=inv*1.61;
    vec4 p1=texture2D(softLight,st+h2),p2=texture2D(softLight,st-h2),p3=texture2D(softLight,st+vec2(h2.x,-h2.y)),p4=texture2D(softLight,st+vec2(-h2.x,h2.y));
    float vis=.125*(p1.a+p2.a+p3.a+p4.a)+.5*texture2D(softLight,st).a;
    vec3 glow=p1.rgb+p2.rgb+p3.rgb+p4.rgb;
    vec2 h3=inv*6.;
    glow+=texture2D(softLight,st+h3).rgb+texture2D(softLight,st-h3).rgb+texture2D(softLight,st+vec2(h3.x,-h3.y)).rgb+texture2D(softLight,st+vec2(-h3.x,h3.y)).rgb;
    if(z<50.)c*=vec3(vis*vis,vis*vis,vis)*.61+.39*vis;
    c+=glow*(.013+.008*timeTint);
  }else if(z<39.){
    float rad=clamp(107./max(z,.1),2.5,22.);
    // Retain the contact shadow footprint as the render resolution changes.
    vec2 d=inv*(rad/(720.*inv.y));
    float ax=surround(vec2(d.x,0.),z)+surround(vec2(0.,d.y),z);
    // At road speed retain four depth taps. Blend continuously as the car
    // slows, recovering both diagonal pairs before reaching walking pace.
    float ao=2.*ax;
    if(travel<1.)ao=mix(ax+surround(d*.68,z)+surround(vec2(d.x,-d.y)*.68,z),ao,travel);
    c*=1.-.125*min(ao,3.5);
    vec3 halo=around*4.;
    if(travel<1.)halo=mix(rgb(vec2(-3.,-2.))+rgb(vec2(1.,3.))+rgb(vec2(3.,-1.))+rgb(vec2(-2.,2.)),halo,travel);
    halo=max(vec3(0.),halo-vec3(3.));
    c+=min(halo,vec3(9.))*.009;
  }
  c=puddle(c,z,pixel.a-1.);
  // Reproject distant scenery with camera motion. Protect the silhouette of
  // the player car and limit the exposure to avoid smearing at low FPS.
  if(large>.5 && shutter>0. && dot(q,q)>.04 && z<240.){
    vec4 last=reproject*vec4(st*2.-1.,texture2D(zbuf,st).r*2.-1.,1.);
    vec2 velocity=.5*(last.xy/max(.01,last.w)+1.)-st;
    vec2 shutterUV=velocity*min(shutter,.017/max(length(velocity),.001));
    vec2 slope=shutterUV*smoothstep(.2,.38,length(q));
    if(dot(slope,slope)>inv.x*inv.x){
      vec3 sum=c;
      float weight=1.;
      for(int i=1;i<=4;i++){
        vec2 coord=st+slope*(float(i)*.25);
        float w=1.-smoothstep(.28,.77,abs(zAt(coord)-z)/z);
        sum+=texture2D(src,coord).rgb*w;
        weight+=w;
      }
      c=mix(c,sum/weight,.78);
    }
  }
  
  // CoC in pixels, based on view depth. Stays off in traffic, in the
  // compact renderer and on the overhead camera. Reject foreground samples
  // so the backdrop never bleeds through a shoulder or a bird.
  if(portrait>.01&&z>4.5){
    float coc=min(1.85,portrait*2.45*smoothstep(4.5,24.,z));
    if(large<.5){
      // Reuse the four filtered colour taps above. A contrast guard at
      // silhouettes avoids coating near shoulders with background colour.
      float w=smoothstep(.27,1.34,coc)*(1.-smoothstep(.19,.62,edge));
      c=mix(c,around,.68*w);
    }else if(coc>.22){
      vec2 ring=inv*(.9*coc);
      vec3 blur=c;float n=1.;
      vec2 dir=vec2(.92388,.38268);
      for(int j=0;j<6;j++){
        vec2 at=st+ring*dir;
        float w=smoothstep(3.9,7.,zAt(at));
        blur+=texture2D(src,at).rgb*w;n+=w;
        dir=mat2(.5,.866025,-.866025,.5)*dir;
      }
      c=mix(c,blur/n,.735*min(1.,coc));
    }
  }
  vec2 df=(st-sun.xy)*vec2(inv.y/inv.x,1.);
  float glare=0.;
  if(sun.z>0.)glare=exp(-4.48*length(df))*sun.z;
  if(sun.z>.01){
    vec2 uv=clamp(sun.xy,.001,.999);
    float visibility=smoothstep(.9998,.99997,texture2D(zbuf,uv).r);
    glare*=mix(.052,1.,visibility);
    if(large>.5&&length(uv-sun.xy)<.08){
      // Only uncovered sky scatters direct sunlight into the lens.
      float openSky=0.;
      for(int i=1;i<=9;i++){
        float d=float(i)*.11;
        float zRay=texture2D(zbuf,mix(st,uv,d)).r;
        openSky+=smoothstep(.99984,1.,zRay)*(.086+.027*d);
      }
      float rad=length(df);
      glare*=.62+.57*openSky;
      glare+=sun.z*(.22*openSky*openSky*exp(-2.52*rad)+.33*visibility*exp(-45.*abs(df.y)-5.*abs(df.x)));
    }
  }
  c+=vec3(.66,.425,.238)*glare;
  // Local contrast outside specular highlights. Keep skin and the shaded
  // sides of vehicles readable at sunset.
  float roll=1.-smoothstep(.43,1.31,lum(c));
  c*=vec3(1.)+roll*vec3(.063,.071,.09);
  c=max(vec3(0.),c+.084*(c-around)*roll*(1.-smoothstep(.12,.36,edge)));
  vec3 f=film(c*(expVal/.60));
  float yy=lum(f);
  float shade=1.-smoothstep(.035,.53,yy);
  f=mix(vec3(yy),f,1.016-.065*shade);
  f*=mix(vec3(1.035,1.009,.984),vec3(.912,.976,1.043),shade);
  f=mix(f*f*vec3(.98,1.02,1.06),f,.881);
  f+=vec3(.001,.0025,.005)*(1.-yy);
  f*=1.-.28*dot(q,q);
  f*=vec3(1.,1.,.992)+timeTint*vec3(.005,-.008,.012);
  gl_FragColor=vec4(clamp(f,0.,1.),1.);
  #include <colorspace_fragment>
  if(cinema)gl_FragColor.rgb=resavaLook(gl_FragColor.rgb);
 }`})
 // Specialize the existing pass. Medium never uses high-only depth
 // reprojection, scatter or the indirect buffer. Keep one uniform set.
 const mat=composite(false),largeMat=composite(true)
 // One full-screen triangle keeps the neighbourhood filters off a shared diagonal.
 const tri=new T.BufferGeometry()
 tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
 const quad=new T.Mesh(tri,mat)
 quad.frustumCulled=false
 const size=new T.Vector2(),dir=new T.Vector3(),view=new T.Vector3()
 const indirectMat=indirect(u)
 let rt,soft
 function release(){
   if(!rt)return
   rt.dispose();rt=null;soft?.dispose();soft=null;u.softLight.value=null
   u.src.value=u.zbuf.value=null
 }
 function target(level){
   if(!level||!hdr){release();return null}
   renderer.getDrawingBufferSize(size)
   const w=size.x,h=size.y,samples=level===2?msaa:0
   if(rt&&rt.samples!==samples)release()
   if(!rt){
      rt=new T.WebGLRenderTarget(w,h,{samples,type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
      u.src.value=rt.texture;u.zbuf.value=rt.depthTexture
   }
   if(rt.width!==w||rt.height!==h)rt.setSize(w,h)
   return rt
 }
 function render(scene,cam,level,sky,car=null,dt=0,mode=0){
   u.travel.value=car&&mode<2?T.MathUtils.smoothstep(Math.abs(car.speed),level===1?6:10,level===1?17:23):0
   u.shutter.value=0
   if(!reduce&&level===2&&car&&mode<2){
     vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     if(following===car&&dt>.003&&dt<.095&&prevPosition.distanceToSquared(cam.position)<12){
       u.reproject.value.copy(vp).invert().premultiply(prev)
       u.shutter.value=Math.min(1,Math.max(0,(Math.abs(car.speed)-8)/13))*.012/dt
     }
     prevPosition.copy(cam.position);prev.copy(vp);following=car
   }else following=null
   if(!target(level)){renderer.clear();renderer.render(scene,cam);return}
   const w=size.x,h=size.y
   u.proj.value.set(cam.near,1-cam.near/cam.far)
   u.inv.value.set(1/w,1/h)
   u.upView.value.setFromMatrixColumn(cam.matrixWorldInverse,1)
   u.cone.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   dir.copy(sky.sunlight.position).sub(sky.sunlight.target.position).normalize()
   const dot=cam.getWorldDirection(view).dot(dir)
   dir.add(cam.position).project(cam)
   u.sun.value.set(dir.x*.5+.5,dir.y*.5+.5,Math.max(0,dot)**4*(sky.index===2?.28:sky.index===1?.82:.48))
   u.expVal.value=renderer.toneMappingExposure;u.timeTint.value=sky.index===2?1:0
   renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam)
   // Start the HDR pass on the GPU before recording post-processing. Do not wait for a fence.
   if(level===1&&car)gl.flush()
   if(level===2){
     const x=Math.ceil(w/2),y=Math.ceil(h/2)
     if(!soft)soft=new T.WebGLRenderTarget(x,y,{depthBuffer:false})
     soft.setSize(x,y);u.tanFov.value=Math.tan(cam.fov*Math.PI/360)
     quad.material=indirectMat;renderer.setRenderTarget(soft);renderer.render(quad,ortho);quad.material=largeMat
     u.softLight.value=soft.texture
   }else if(soft){soft.dispose();soft=null;u.softLight.value=null}
   quad.material=level===2?largeMat:mat
   renderer.setRenderTarget(null);renderer.render(quad,ortho)
 }
 async function warm(scene,camera,level=1){
   const before=renderer.getRenderTarget()
   try{
     // Use the actual HDR or direct render target and its colour space.
     // Include materials on landmarks outside the initial view frustum.
     renderer.setRenderTarget(target(level))
     // Queue shader links together before the first draw queries uniforms.
     const tasks=[renderer.compileAsync(scene,camera)]
     if(rt){
       renderer.setRenderTarget(null)
       quad.material=level===2?largeMat:mat
       tasks.push(renderer.compileAsync(quad,ortho))
     }
     await Promise.all(tasks)
   }finally{renderer.setRenderTarget(before)}
 }
 // Link against the real format. Some WebGL drivers finish material
 // setup only on the first draw. Use three vertices and a tiny viewport
 // to initialize the programs, texture uploads and instanced attributes.
 function prepareFX(roots,scene,camera,level){
   const before=renderer.getRenderTarget(),oldTest=renderer.getScissorTest()
   const scissor=renderer.getScissor(new T.Vector4()),saved=[],ranges=new Map()
   const available=target(level)
   try{
     for(const child of roots)child.traverse(o=>{
       if(!o.isGroup&&!o.isMesh)return
       saved.push([o,o.visible,o.count,o.frustumCulled])
       o.visible=true
       if(!o.isMesh)return
       o.frustumCulled=false
       if(o.isInstancedMesh)o.count=1
       const geometry=o.geometry
       if(geometry&&!ranges.has(geometry)){
         ranges.set(geometry,{...geometry.drawRange})
         geometry.setDrawRange(0,3)
       }
     })
     if(available)prime(scene,camera)
     else{
       renderer.setScissor(0,0,2,2);renderer.setScissorTest(true)
       renderer.render(scene,camera)
     }
   }finally{
     for(const [o,visible,count,cull] of saved){
       o.visible=visible;o.frustumCulled=cull
       if(o.isInstancedMesh)o.count=count
     }
     for(const [geo,r] of ranges)geo.setDrawRange(r.start,r.count)
     renderer.setScissor(scissor);renderer.setScissorTest(oldTest)
     renderer.setRenderTarget(before)
   }
 }
 // Render the south view once under the loader, also on a tiny viewport.
 function primeMara(scene,camera){
   if(!rt)return
   const cam=camera.clone()
   cam.position.set(-6.5,2.45,.94);cam.lookAt(13,2.2,86)
   cam.aspect=2.05;cam.fov=88;cam.far=285;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   prime(scene,cam)
 }
 function prime(scene,cam){
   if(!rt)return false
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate
   const v=rt.viewport.clone(),s=rt.scissor.clone(),cut=rt.scissorTest
   try{
     rt.viewport.set(0,0,56,28);rt.scissor.set(0,0,56,28);rt.scissorTest=true
     renderer.shadowMap.needsUpdate=false
     renderer.setRenderTarget(rt);renderer.clear()
     renderer.render(scene,cam)
     return true
   }finally{
     rt.viewport.copy(v);rt.scissor.copy(s);rt.scissorTest=cut
     renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=shadows
   }
 }
 function setFilm(enabled){u.cinema.value=enabled;renderer.toneMapping=directTone(enabled)}
 setFilm(true)
 return {render,release,warm,prime,primeMara,prepareFX,setFilm,get film(){return u.cinema.value},setFocus(strength){u.portrait.value=strength}}
}
