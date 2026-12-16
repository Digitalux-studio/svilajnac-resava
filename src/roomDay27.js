import * as T from 'three'

const {min,max,hypot}=Math

// Oblique orthographic projection. The near plane starts just past the
// glass, so a real curtain, crossbar or wardrobe interrupts the beam.
// Only the interior mesh is submitted, once per selected pane on entry.
export function paneLight27(w,sun){
 const {nx,nz}=w,ux=-nz,uz=nx
 const facing=nx*sun.x+nz*sun.z
 const direct=facing>.143&&sun.y>.023
 const across=direct?(ux*sun.x+uz*sun.z)/facing:.132
 const up=direct?sun.y/facing:1.11
 const reach=min(10,max(1.8,4.25/up))
 const mx=2/w.w,my=2/w.h,mz=2/reach
 const proj=new T.Matrix4().set(
    (ux-nx*across)*mx,0,(uz-nz*across)*mx,0,
    -nx*up*my,my,-nz*up*my,0,
    -nx*mz,0,-nz*mz,-1-.011*mz,
    0,0,0,1
 ).multiply(new T.Matrix4().makeTranslation(-w.x,-w.y,-w.z))
 const dir=direct?sun.clone():new T.Vector3(nx+ux*across,up,nz+uz*across).normalize()
 return {w,proj,dir,direct,facing}
}

export const windowShader27=`
 uniform sampler2D penumbra27;
 uniform mat4 beamA27,beamB27;
 uniform vec4 rayA27,rayB27;
 uniform vec3 daylight27;
 uniform float pixel27;
 float blockers27(vec2 q,float z,vec2 d){
   float a=texture2D(penumbra27,q).r;
   float b=texture2D(penumbra27,q+vec2(d.x, d.y)).r;
   float c=texture2D(penumbra27,q+vec2(-d.x,-d.y)).r;
   float e=texture2D(penumbra27,q+vec2(d.x,-d.y)).r;
   float f=texture2D(penumbra27,q+vec2(-d.x,d.y)).r;
   vec4 ok=smoothstep(vec4(z-.0019),vec4(z),vec4(b,c,e,f));
   return .28*step(z,a)+dot(ok,vec4(.18));
 }
 vec3 throwLight27(mat4 m,vec4 r,vec3 n,float tile){
   if(r.w==0.)return vec3(0.);
   vec3 uvw=(m*vec4(p,1.)).xyz*.5+.5;
   vec2 rim=min(uvw.xy,1.-uvw.xy);
   float inner=min(rim.x,rim.y);
   if(inner<=.001||uvw.z<0.||uvw.z>1.)return vec3(0.);
   float slope=dot(n,r.xyz);
   float pad=.006+uvw.z*.032;
   float disk=min(pixel27*(.82+4.*uvw.z),.86*inner);
   vec2 uv=vec2(uvw.x*.5+tile,uvw.y);
   float bias=.00154+.00283*(1.-abs(slope));
   float v=blockers27(uv,uvw.z-bias,vec2(.5,1.)*disk);
   float strength=abs(r.w)*v*smoothstep(.001,pad,inner);
   vec3 tint=r.w>0.?daylight27:vec3(.274,.345,.428);
   return tint*strength*(.054+max(0.,slope));
 }
`
export function windowLights27(mat){
 const beamA27={value:new T.Matrix4()},beamB27={value:new T.Matrix4()}
 const rayA27={value:new T.Vector4(0,0,0,0)},rayB27={value:new T.Vector4(0,0,0,0)}
 const daylight27={value:new T.Color()},penumbra27={value:null},pixel27={value:0}
 Object.assign(mat.uniforms,{beamA27,beamB27,rayA27,rayB27,daylight27,penumbra27,pixel27})
 const caster=new T.ShaderMaterial({
   side:T.DoubleSide,colorWrite:false,
   uniforms:{beam:{value:beamA27.value}},
   vertexShader:'uniform mat4 beam;void main(){gl_Position=beam*vec4(position,1.);}',
   fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
 })
 let cached=-1,rt
 const sun=new T.Vector3()
 function bake(view,scene,mesh,eye,restore){
   const size=view.level===2?384:256
   if(cached===mesh.geometry.id&&cachedSky===view.atmo.index&&rt?.height===size&&rt.depthTexture.version===mapVersion)return
   const windows=mesh.geometry.userData.windows
   rayA27.value.w=rayB27.value.w=0
   if(!windows.length)return
   restore?.()
   const light=view.atmo.sunlight
   if(view.atmo.direction)sun.copy(view.atmo.direction)
   else sun.subVectors(light.position,light.target.position).normalize()
   if(!(sun.y>0))return
   const panes=windows.map(w=>{
     const lamp=paneLight27(w,sun)
     const d=hypot(w.x-eye.position.x,w.z-eye.position.z)
     lamp.score=(.76+max(0,lamp.facing))*(lamp.direct?1.75:1)/(1+.105*d)
     return lamp
   }).sort((a,b)=>b.score-a.score)
   if(!rt){
     const depthTexture=new T.DepthTexture(size*2,size,T.UnsignedIntType)
     rt=new T.WebGLRenderTarget(size*2,size,{depthTexture,format:T.RedFormat})
   }else if(rt.height!==size)rt.setSize(size*2,size)
   pixel27.value=1/size
   daylight27.value.copy(light.color).multiplyScalar(light.intensity*.91)
   const r=view.renderer,old=r.getRenderTarget(),material=scene.overrideMaterial,auto=r.autoClear
   try{
     r.autoClear=false
     scene.overrideMaterial=caster
     rt.viewport.set(0,0,size*2,size)
     r.setRenderTarget(rt);r.clear()
     for(let i=0;i<min(2,panes.length);i++){
       const {proj,dir,direct}=panes[i]
       ;(i?beamB27:beamA27).value.copy(proj)
       ;(i?rayB27:rayA27).value.set(dir.x,dir.y,dir.z,direct?1:-1)
       caster.uniforms.beam.value=proj
       caster.uniformsNeedUpdate=true
       rt.viewport.set(size*i,0,size,size)
       r.setRenderTarget(rt)
       r.render(scene,eye)
     }
     penumbra27.value=rt.depthTexture
     cached=mesh.geometry.id;cachedSky=view.atmo.index;mapVersion=rt.depthTexture.version
   }finally{
     scene.overrideMaterial=material
     r.setRenderTarget(old);r.autoClear=auto
   }
 }
 let cachedSky=-1,mapVersion=-1
 const reset=()=>{cached=-1}
 return {bake,reset,dispose(){caster.dispose();rt?.dispose()}}
}
