import * as T from 'three'
import {ground} from './layout.js'
const {min,max,abs,sin,cos,hypot}=Math
// Two capped buffers, no particle objects or texture loads during driving.
export function roadFX(scene){
 const group=new T.Group(),count=304,cap=52
 scene.add(group)
 const road=new T.BufferGeometry(),dust=new T.BufferGeometry()
 const attr=(g,n,m,k)=>{
   const a=new T.BufferAttribute(new Float32Array(m*k),k).setUsage(T.DynamicDrawUsage)
   g.setAttribute(n,a);return a
 }
 const pts=attr(road,'position',count*8,3),info=attr(road,'tread',count*8,3)
 const idx=[]
 for(let i=0;i<count*8;i+=4)idx.push(i,i+2,i+1,i+1,i+2,i+3)
 road.setIndex(idx)
 const clock={value:0}
 const decal=new T.Mesh(road,new T.ShaderMaterial({
   uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:`attribute vec3 tread;uniform float clock;varying vec2 v;
   void main(){
     v=vec2(tread.x,tread.y*(1.-smoothstep(9.,17.,clock-tread.z)));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 v;
   void main(){
    float shoulder=1.-smoothstep(.78,1.,abs(v.x));
    float tyre=.77+.23*smoothstep(-.75,.5,cos(v.x*16.));
    gl_FragColor=vec4(.031,.024,.025,shoulder*tyre*v.y);
    #include <colorspace_fragment>
   }`
 }))
 decal.material.forceSinglePass=true
 const center=attr(dust,'position',cap,3),puff=attr(dust,'puff',cap,4)
 const gust=attr(dust,'gust',cap,3)
 const clouds=new T.Points(dust,new T.ShaderMaterial({
   uniforms:{clock},transparent:true,depthWrite:false,
   vertexShader:`uniform float clock;attribute vec4 puff;attribute vec3 gust;varying vec3 v;
   void main(){
     float age=clamp((clock-puff.x)/mix(.87,.59,gust.z),0.,1.);
     vec3 drift=vec3(gust.x,.44+.34*puff.w+.16*gust.z,gust.y);
     vec3 at=position+drift*age;
     at.y-=.46*gust.z*age*age;
     vec4 cam=modelViewMatrix*vec4(at,1.);
     gl_Position=projectionMatrix*cam;
     v=vec3((1.-age)*(1.-age)*puff.y,puff.w,puff.z);
     gl_PointSize=clamp((140.+age*(775.-290.*gust.z))/max(.01,-cam.z),1.,210.);
   }`,
   fragmentShader:`varying vec3 v;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      float n=.82+.18*sin(19.*p.x+v.z*6.)*sin(p.y*13.-p.x*7.);
      gl_FragColor=vec4(mix(vec3(.67,.72,.76),vec3(.49,.34,.215),v.y),v.x*n*pow(max(0.,1.-r),2.));
      #include <colorspace_fragment>
    }`
 }))
 for(let m of [decal,clouds]){m.frustumCulled=false;group.add(m);m.visible=false}
 let cursor=0,k=0,last=null,x=0,z=0,a=0,f=0,until=0,wake=0,next=0
 function reset(){
   cursor=k=0;last=null;until=wake=next=0
   info.array.fill(0);puff.array.fill(0);info.needsUpdate=puff.needsUpdate=true
   clouds.visible=decal.visible=false
 }
 function update(c,dt,t,wet,q){
   clock.value=t;clouds.visible=t<wake;decal.visible=t<until
   if(!c){last=null;return}
   if(!dt)return
   const d=hypot(x-c.x,z-c.z),speed=hypot(c.speed,c.side)
   const heat=min(1,max(0,c.slip-.12)*1.45+c.handbrake*.87)*min(1,speed/4)
   const sn=sin(c.angle),cs=cos(c.angle)
   if(last===c&&d<4.9&&d>.033&&(heat>0||f>0)){
     for(let side of [-1,1])for(let n=0;n<4;n++){
       const start=n<2,u=side*.829+(n%2-.5)*.239
       const sx=start?sin(a):sn,cx=start?cos(a):cs
       const X=(start?x:c.x)+sx*1.274+cx*u,Z=(start?z:c.z)+cx*1.274-sx*u
       const i=cursor*8+(side>0?4:0)+n
       pts.setXYZ(i,X,ground(X,Z)+.036,Z)
       info.setXYZ(i,(n%2)*2-1,(start?f:heat)*(.73-wet*.12),t)
     }
     cursor=(cursor+1)%count
     pts.needsUpdate=info.needsUpdate=decal.visible=true;until=t+17
   }
   const dirt=c.loose*min(1,speed/14)
   const spray=wet*min(1,max(0,(speed-6)/20))*(1-c.loose)
   const cloud=max(heat*(.38-.25*wet),dirt*.31,spray*.22)
   if(cloud>.035&&t>=next){
     for(let side of [-1,1]){
       const random=sin(t*57+side),lateral=side*(.57+.26*spray)+random*.16+c.side*.039
       const trail=(.18+spray*.84+heat*.18)*Math.sign(c.speed)
       center.setXYZ(k,c.x+sn*1.53+cs*side*.829,ground(c.x,c.z)+.147,c.z+cs*1.53-sn*side*.829)
       puff.setXYZW(k,t,cloud,random,dirt)
       gust.setXYZ(k,cs*lateral+sn*trail,-sn*lateral+cs*trail,spray)
       k=(k+1)%cap
     }
     next=t+[.105,.055,.036][q]
     center.needsUpdate=puff.needsUpdate=gust.needsUpdate=clouds.visible=true;wake=t+.9
   }
   if(last!==c||d>.033||speed<.1){x=c.x;z=c.z;a=c.angle;f=heat;last=c}
 }
 return {update,reset,group}
}
