// The periodic four-channel flow field is baked once by bake27.py.
// One instanced pass combines dust, rolling smoke, sparks and emissive fire.
import * as T from 'three'
import baked from '../data/flow27.bin'
const {sin,cos,min,max,PI,floor}=Math
const random=n=>{const y=sin(n*12.718)*13183.881;return y-floor(y)}
const smooth=T.MathUtils.smoothstep
export function flow27(){
 const tex=new T.DataTexture(baked,128,128)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

// The rubble keeps world-space aggregate grain across adjacent faces, even
// on non-uniformly scaled shards. No second mesh or per-fragment light.
export function rubbleMaterial27(flow,time){
 const m=new T.MeshStandardMaterial({roughness:.94,metalness:.05,flatShading:true})
 m.onBeforeCompile=s=>{
   s.uniforms.flow27={value:flow}
   s.uniforms.time27=time
   s.vertexShader='attribute float break27; varying vec3 grit27; varying vec2 grain27;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     // Fragment seed is independent of the current slot in the batch.
     if(break27>.5){
       float corner=dot(sign(position),vec3(1.,7.,13.))+47.*break27;
       vec3 edge=fract(sin(corner*vec3(1.71,2.43,3.06))*437.17);
       vec3 chip=1.11-.69*edge*edge;
       chip.y=position.y<.0?mix(1.,chip.y,.27):chip.y;
       transformed*=chip;
     }
     grit27=(instanceMatrix*vec4(transformed,1.)).xyz;
     grain27=vec2(clamp(position.y+.48,0.,1.),break27);
   `)
   s.fragmentShader='uniform sampler2D flow27; uniform float time27; varying vec3 grit27; varying vec2 grain27;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Dominant projection keeps aggregate round even on vertical faces.
     vec3 face27=abs(cross(dFdx(grit27),dFdy(grit27)));
     vec2 uv27=face27.y>max(face27.x,face27.z)?grit27.xz:face27.x>face27.z?grit27.zy:grit27.xy;
     vec4 earth27=texture2D(flow27,uv27*.58);
     vec4 flecks27=texture2D(flow27,mat2(1.71,2.14,-2.14,1.71)*uv27);
     float stone27=step(.5,grain27.y);
     float ash27=smoothstep(.12,.72,.67*earth27.y+.33*flecks27.r);
     float crack27=1.-smoothstep(.04,.14,earth27.b+.12*(flecks27.g-.5));
     float dust27=stone27*(.14+.31*ash27);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.184,.157),dust27);
     diffuseColor.rgb*=(.46+.54*grain27.x)*(.66+.49*earth27.a+.26*flecks27.a+.26*(flecks27.y-.5));
     diffuseColor.rgb*=1.-stone27*(.22+.36*crack27+.26*(1.-ash27));
   `).replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     // Reflected fire on charred panels, without dynamic point lights.
     float glow27=max(-grain27.y,0.);
     float flit27=time27*7.4+grit27.x+grit27.y*3.1+grit27.z;
     totalEmissiveRadiance+=vec3(.46,.068,.004)*glow27*(.77+.16*sin(flit27)+.14*sin(flit27*2.21));
   `)
 }
 return m
}

function hotMaterial(flow){
 return new T.ShaderMaterial({
   uniforms:{flow:{value:flow},time27:{value:0}},
   depthWrite:false,transparent:true,
   vertexShader:`
   varying vec2 st;
   varying vec4 params;
   varying vec3 paint;
   void main(){
     vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     center.xy+=mat2(instanceMatrix)*position.xy;
     gl_Position=projectionMatrix*center;
     st=uv;
     params=vec4(instanceMatrix[2].xyz,instanceMatrix[0].z);
     paint=instanceColor;
   }`,
   fragmentShader:`
   uniform sampler2D flow;
   uniform float time27;
   varying vec2 st;
   varying vec4 params;
   varying vec3 paint;
   vec3 flame(float t){
     vec3 red=vec3(1.65,.055,.004);
     vec3 orange=vec3(3.65,.68,.025);
     vec3 white=vec3(5.10,3.57,1.12);
     return mix(mix(red,orange,smoothstep(.10,.52,t)),white,smoothstep(.52,.91,t));
   }
   void main(){
     vec2 p=st*2.-1.;
     float type=params.x,age=params.y,alpha=params.z,seed=params.w;
     float r2=dot(p,p);
     if(r2>1.) discard;
     float t=time27+seed;
     vec3 tint=paint;
     if(type>3.5){
       // Short, stretched embers and a soft, additive-looking flash.
       float f=1.-sqrt(r2);
       alpha*=f*f*(type>4.5?1.0:2.3);
       tint*=1.2+f*2.;
     }else{
       vec2 fuv=st*.67+vec2(seed*.41,seed*.89-t*(type>2.5?.66:.139));
       vec4 n=texture2D(flow,fuv);
       vec2 eddies=(n.rg-.5)*vec2(.24,.21);
       vec4 q=texture2D(flow,st*.87+eddies+vec2(seed+sin(t)*.043,-t*.32));
       float cloud=.51*n.r+.33*q.g+.16*n.b;
       if(type<1.5){
         // Occluded, uneven lobes with a broken edge and a sunlit upper rim.
         float surface=1.-sqrt(r2)+.7*(cloud-.5);
         alpha*=smoothstep(.018,.46,surface)*(.55+.55*q.g);
         tint*=.64+.54*cloud+.23*p.y+.34*q.b;
       }else if(type<2.5){
         // Rapidly cooling fireball, with pockets of soot between lobes.
         float hot=1.21-sqrt(r2)*.86+(cloud-.5)*1.6-age*.97;
         alpha*=smoothstep(.025,.35,1.-sqrt(r2)+.62*(n.g-.5));
         tint=mix(paint*(.53+.72*q.b),flame(hot),smoothstep(.02,.30,hot));
       }else{
         // Individual tongues of flame narrow towards their tips.
         p.x+=eddies.x*(1.2+st.y*1.8)+.14*sin(t*5.+st.y*6.2)*st.y;
         float width=(1.-st.y)*.69+.085;
         float hot=1.22-abs(p.x)/width-st.y*.91+1.13*(cloud-.45)+.26*(q.b-.38);
         tint=flame(hot);
         alpha*=smoothstep(-.08,.33,hot)*smoothstep(.0,.2,st.y)*(1.-smoothstep(.65,.99,st.y));
       }
       alpha*=1.-smoothstep(.7,1.,r2);
     }
     if(alpha<.007)discard;
     gl_FragColor=vec4(tint,min(1.,alpha));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 })
}

export function fire27(flow,batch){
 const material=hotMaterial(flow)
 const cloud=batch('Prašina i dim',new T.PlaneGeometry(),material,384)
 cloud.renderOrder=3
 const mat=new T.Matrix4(),color=new T.Color()
 let clock=0,camera,eye,forward,fireCount=0
 function begin(t,cam){
   cloud.count=fireCount=0
   clock=material.uniforms.time27.value=t
   camera=cam
   eye=cam?.position
   forward=cam?.matrixWorld?.elements
 }
 function puff(x,y,z,w,alpha,angle,tint,type=0,age=0,h=w,seed=0){
   if(alpha<.006||cloud.count>=cloud.instanceMatrix.count)return
   // Skip impostors behind the camera. A fixed budget bounds extreme rooms.
   if(forward&&eye&&(x-eye.x)*forward[8]+(y-eye.y)*forward[9]+(z-eye.z)*forward[10]>max(w,h)*.65)return
   const c=cos(angle),s=sin(angle)
   mat.set(c*w,-s*h,type,x, s*w,c*h,age,y, seed,0,alpha,z, 0,0,0,1)
   cloud.setColorAt(cloud.count,color.setHex(tint))
   cloud.setMatrixAt(cloud.count++,mat)
 }
 function blast(x,y,z,t,scale,seed,stone=false){
   if(t<0||t>=1.58)return
   const b=min(1,t*1.8),r=scale*(.24+1.25*(1-(1-b)**3))
   const fade=(1-smooth(t,.46,1.29))
   const count=stone?8:13
   if(t<1.3)for(let j=0;j<count;j++){
     const k=seed*37+j*19,u=random(k),a=2*PI*(j/count+u*.085)
     const f=j===0?0:.23+random(k+1)*.55
     const h=1.41*r*(.66+.6*random(k+2))
     const age=min(1,t*(.84+u*.46))
     puff(x+cos(a)*r*f+t*.41,y+(t*(1.7+u)+r*(u-.33)*.78),z+sin(a)*r*f,h,
       fade*(.98-.32*age),a+t*(u-.5)*3.1,stone?0x594638:0x34292a,2,age,h*(.88+t*.38),u*13)
   }
   if(t<.4)puff(x,y,z,scale*(2.4+5*b),1-smooth(t,.03,.4),0,0xffb53e,5)
   // Outward sparks with gravity and motion streaks projected in camera space.
   if(t<1.15)for(let j=0;j<(stone?13:25);j++){
     const k=seed*27+113*j,life=.29+random(k+1)*.83,u=t/life
     if(u>=1)continue
     const a=k*2.4,speed=scale*(1.03+random(k+2)*2.7),vx=cos(a)*speed,vz=sin(a)*speed,vy=1.2+random(k)*6.9
     const y1=y+vy*t-5.8*t*t
     if(y1<y-.82)continue
     const velocity=vy-11.6*t
     const angle=forward?Math.atan2(vx*forward[4]+velocity*forward[5]+vz*forward[6],vx*forward[0]+velocity*forward[1]+vz*forward[2]):a
     puff(x+vx*t,y1,z+vz*t,.15+.19*(1-u),1-u*u,angle,j%4?0xff8222:0xffd06a,4,0,.041)
   }
 }
 // Dust jets leave the open facade, hit the paving and curl upwards.
 function breach(c,base,t,id){
   const {x,y,z,edge:e}=c
   blast(x,y+base,z,t,1.15,id,true)
   if(t<.022||t>4.3)return
   for(let j=0;j<17;j++){
     const k=id*53+j*71,r=random(k),m=random(k+5)
     const f=(t-.028-r*.12)/(1.97+1.75*m)
     if(f<0||f>1)continue
     const push=(.34+2.94*m)*(1-(1-f)**6)
     const side=(r-.5)*(1.06+5.26*f)
     const drop=j%3?.34*(1-f):min(y-.146,4.1*f*f)
     const size=.33+(1.33+1.64*r)*(1-(1-f)**4)
     const angle=r*5.8+f*(m-.5)*6.3
     puff(x+e.nx*push+e.u*side+.68*f,base+y-drop+.094+f*f*(.71+2.12*r),z+e.nz*push+e.v*side,size,
       .76*smooth(f,0,.071)*(1-f)**1.5,angle,j%3?0xb6a08c:0x81695a,0,f,size*(.61+.49*m),k*.027)
   }
   if(t<3.31)for(let j=0;j<3;j++){
     const k=id*73+j*31,m=random(k),side=(m-.5)*c.w
     const heat=1-smooth(t,.61,3.31),h=(.51+.49*m+.119*sin(18*t+j))*(.4+.66*heat)
     const X=x+e.u*side-.33*e.nx,Z=z+e.v*side-.33*e.nz
     const Y=base+max(.103,c.low+.195)+.38*h
     puff(X,Y,Z,h*.57,.9*heat,.24*sin(t*6+m*3.5),0xf58636,3,0,h,m*21)
     if(j===1)puff(X,Y,Z,2.65,.3*heat,0xff861c,5)
   }
 }
 function burning(x,y,z,seed,age,k=1,far=false){
   if(++fireCount>13)return
   const close=!far&&fireCount<=6
   const n=close?10:4
   const early=1-smooth(age,1.3,7.8)
   // Cool to persistent small patches of fire after the initial detonation.
   const strength=.56+.41*early+.09*sin(seed+clock*4.4)
   for(let i=0;i<n;i++){
     const u=(clock*.228+seed*.753+i/n)%1
     const wave=sin(seed+i*4.721+u*4.8)
     const size=k*(1.06+3.19*u+.72*strength)
     puff(x+k*(u*u*2.1+.23*wave),y+(.36+4.47*u)*k,z+k*(.43*u+.27*wave),size,
       (.58+.22*early)*(1-smooth(u,.35,1))*smooth(u,0,.081),i+wave*.86,0x343034,1,u,size*1.13,i*.76+seed)
   }
   if(age<1.5)blast(x,y,z,age,1.84*k,seed)
   const flames=close?8:3
   for(let i=0;i<flames;i++){
     const u=random(seed*37+i*12),a=i*2.4+u
     const h=k*strength*(1.3+u*1.91+.36*sin(clock*9.+seed+i*7.3))
     const r=k*(.34+.36*random(i+seed))
     puff(x+cos(a)*r+.1,y+h*.32,z+sin(a)*r,h*.65+.45,.98,
       -.12+.14*sin(i+clock*4.2),0xff5b17,3,0,h,u*13.6)
   }
   puff(x,y+.46*k,z,3.9*k,.29*strength,0,0xff630e,5)
   if(close)for(let i=0;i<7;i++){
     const n=i*2.9+seed,u=(clock*(.52+.21*random(n))+i*.124+seed*.421)%1
     puff(x+k*(sin(n+u*1.2)*.51+u*u*.6),y+k*(.3+2.5*u),z+k*cos(n)*.55,.039,.96*(1-u*u),.15+.31*sin(n+u*3.),0xff972a,4,0,.13)
   }
 }
 return {cloud,begin,puff,blast,burning,breach}
}
