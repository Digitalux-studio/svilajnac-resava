import * as T from 'three'
// Half-resolution view-space ambient occlusion plus prefiltered highlights.
// The first three channels store light in a compressed range. Alpha stores
// contact visibility. The input depth texture remains at full resolution.
export function indirect(uniforms){
 return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 uniform sampler2D src,zbuf;
 uniform vec2 inv,proj;
 uniform float tanFov;
 vec3 unproject(vec2 p){
   float z=proj.x/(1.-texture2D(zbuf,p).x*proj.y);
   return vec3((p*2.-1.)*vec2(inv.y/inv.x,1.)*tanFov,-1.)*z;
 }
 vec3 side(vec2 offset,vec3 p){
   vec3 a=unproject(st+offset)-p;
   vec3 b=p-unproject(st-offset);
   return abs(a.z)<abs(b.z)?a:b;
 }
 vec3 light(vec2 v){
   vec3 c=texture2D(src,v).rgb;
   float y=dot(c,vec3(.24,.66,.1));
   return c*smoothstep(.67,2.1,y)/(1.+y*.36);
 }
 void main(){
  vec3 p=unproject(st);
  float vis=1.;
  if(-p.z<50.){
   vec3 norm=normalize(cross(side(vec2(inv.x,0.),p),side(vec2(0.,inv.y),p)));
   float range=min(.86,.33-p.z*.043);
   float radius=clamp(range/(-p.z*tanFov*2.),.005,.105);
   float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318;
   vec2 rot=vec2(cos(phase),sin(phase));
   float occ=0.;
   for(int j=0;j<12;j++){
     rot=mat2(-.73737,.67549,-.67549,-.73737)*rot;
     float t=(float(j)+.55)/12.;
     vec2 uv=st+rot*vec2(inv.x/inv.y,1.)*(radius*t*t+inv.y*1.6);
     vec3 v=unproject(uv)-p;
     float d=length(v);
     float w=max(0.,1.-d/range);
     occ+=clamp((dot(norm,v)-.004)/(d+.0002)-.12,0.,1.)*w;
   }
   vis=clamp(1.-occ*.198*(1.-smoothstep(24.,50.,-p.z)),.39,1.);
  }
  vec2 h=inv*1.55;
  vec3 bloom=light(st+h)+light(st-h)+light(st+vec2(h.x,-h.y))+light(st-vec2(h.x,-h.y));
  gl_FragColor=vec4(bloom*.09375,vis);
 }`})
}
