import {station17,flow17,width17,start17,end17,mix17} from './reach17.js'
import * as T from 'three'
import {here14,deck14,mouth14,rampSide14,rampLength14,stepHeight14 as rise,stepRun14 as run} from './resava14.js'
import {plateau14} from './elevation.js'
import {shared} from './graphics.js'

const {sin,cos,PI,min,max,abs,hypot}=Math
const steel=0x56646a,rail=0xd6d8ce,foot=0x929389,wall=0xb6b2a6,rim=0xd4cfc0,tar=0x595654
function vertex(s,v,y){const [x,z]=here14(s,v);return [x,y,z]}
function seeded(n){return ()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296}
function grain(){
 const rnd=seeded(1229),w=256,p=new Uint8Array(w*w*4)
 for(let i=0;i<p.length;i+=4){
   const chip=rnd()
   p[i]=chip>.987?244:chip<.035?18:89+rnd()*85
   p[i+1]=rnd()*255;p[i+2]=rnd()*255;p[i+3]=255
 }
 const m=new T.DataTexture(p,w,w)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter
 m.generateMipmaps=true;m.needsUpdate=true
 return m
}
function streets(m){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.81})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{aggregate:{value:m},wet14:shared.wet,dusk14:shared.twilight})
  shader.vertexShader='varying vec3 loc14;varying float use14;attribute float grade14;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc14=position;use14=grade14;')
  shader.fragmentShader='uniform sampler2D aggregate; uniform float wet14,dusk14;varying vec3 loc14; varying float use14;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 joint=mat2(-.639784,.768554,.768554,.639784)*(loc14.xz-vec2(-152.525,348.69));
    vec2 tc=joint+loc14.y*vec2(.38,.79);
    vec3 speck=texture2D(aggregate,tc*.295).rgb;
    float f=texture2D(aggregate,tc*.0087).r;
    diffuseColor.rgb*=.76+speck.r*.46;
    if(use14>.5&&use14<1.5){
      float d=abs(joint.y+1.25);
      float strip=smoothstep(.042,.069,d);
      float grain=texture2D(aggregate,tc*.027).g;
      float jointLine=1.-smoothstep(.017,.035,abs(abs(joint.x)-19.77));
      diffuseColor.rgb*=.58+speck.r*.74+.23*grain+.25*(f-.5);
      diffuseColor.rgb*=1.-.38*wet14;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.61,.53),.61*(1.-strip)*smoothstep(.06,.51,grain));
      diffuseColor.rgb*=1.-.73*jointLine;
      diffuseColor.rgb*=mix(.41,1.,smoothstep(0.,.59,4.15-abs(joint.y)));
    }else if(use14>1.5&&use14<2.5){
      float stain=texture2D(aggregate,joint*.026+vec2(0.,.009)*loc14.y).g;
      diffuseColor.rgb*=.55+.37*stain+.44*f;
    }else if(use14>2.5&&use14<3.5){
      vec2 seg=joint/vec2(.48,.24);
      seg.x+=mod(floor(seg.y),2.)*.5;
      vec2 ed=abs(fract(seg)-.5);
      float n=smoothstep(.447,.499,max(ed.x,ed.y));
      diffuseColor.rgb*=(1.-n*.48)*(.64+.16*speck.r+.4*texture2D(aggregate,(floor(seg)+.5)/256.).r);
    }`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(use14>.5 && use14<1.5)roughnessFactor=.82-wet14*.47;')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(use14>3.5)totalEmissiveRadiance+=vec3(1.,.83,.55)*dusk14*2.7;')
 }
 return mat
}
export function createBridge14(){
 const root=new T.Group(),tex=grain()
 root.userData={k:'most14',x:-152.525,z:348.69,radius:58}
 const pos=[],col=[],use=[],batches=[[],[],[]],C=new T.Color()
 let tier=0
 function face(a,b,c,d,color,t=0,lo=1,hi=1){
   const n=pos.length/3;C.set(color)
   for(const p of [a,b,c,d]){
     const f=p===a||p===b?lo:hi
     pos.push(...p);col.push(C.r*f,C.g*f,C.b*f);use.push(t)
   }
   batches[tier].push(n,n+1,n+2,n,n+2,n+3)
 }
 // Skew a rectangular cross-section along a pair of stations.
 function bar(a,b,w,h,color,t=0){
   const [s,v,y]=a,[S,V,Y]=b
   const l=hypot(S-s,V-v),u=l?(V-v)/l:0,q=l?-(S-s)/l:1
   const p=(end,i,j)=>vertex((end?S:s)+u*i*w*.5,(end?V:v)+q*i*w*.5,(end?Y:y)+h*j)
   const A=p(0,-1,0),B=p(0,1,0),D=p(0,-1,1),F=p(0,1,1)
   const E=p(1,-1,0),G=p(1,1,0),H=p(1,-1,1),I=p(1,1,1)
   // Thin uprights retain their full silhouette from both banks at
   // medium range. Restore the 29 mm returns only at walking distance.
   const rod=tier===1&&w<.04
   if(rod)tier=2
   face(A,B,F,D,color,t,.54,.98);face(E,G,I,H,color,t,.54,.98)
   if(rod)tier=1
   face(A,E,H,D,color,t,.62,1);face(B,G,I,F,color,t,.62,1)
   if(rod)tier=2
   face(D,F,I,H,color,t);face(A,B,G,E,color,t,.45,.45)
   if(rod)tier=1
 }
 const block=(s,v,y,l,w,h,c,t)=>bar([s-l/2,v,y],[s+l/2,v,y],w,h,c,t)
 const stretch=(v,y,w,h,c,t)=>bar([-20,v,deck14(-20)+y],[20,v,deck14(20)+y],w,h,c,t)
 stretch(0,-.66,8.5,.575,wall,2)
 stretch(0,-.086,8.23,.086,tar,1)
 for(let v of [-3.52,-1.19,1.19,3.52])stretch(v,-1.29,.46,.66,0x8a857a,2)
 for(let s of [-19.78,-13.33,6.14,19.78]){
   const ya=deck14(s)-1.22
   block(s,0,ya-.86,1.28,8.22,.9,0xb5b2a7,2)
   for(let v of [-2.61,2.61])block(s,v,-8.88,1.13,1.42,ya+8.21,0xaaa89d,2)
   if(abs(s)>18)block(s,0,-8.96,1.04,8.43,ya+8.47,0x827b70,2)
 }
 for(const d of [-1,1]){
   const y=deck14(d*20),low=mouth14(d),L=rampLength14(d)
   const start=-2.75,end=rampSide14(d,L)
   bar([20*d,start,y-.21],[(20+L)*d,end,low-.21],3,.21,tar,1)
   bar([20*d,start,y-1.95],[(20+L)*d,end,low-1.95],3,1.745,wall,2)
   for(let i=0;i<8;i++){
     const s=d*(20+(i+.5)*run),h=y-rise*i
     block(s,1.5,low-.38,run,5.5,h-low+.38,0xb4ada0,2)
     block(s,1.5,h-.047,run+.009,5.51,.052,0xc7bbaa,2)
     block(s+d*(run/2-.035),1.5,h+.006,.046,5.51,.006,0x53514a)
   }
   block(d*24.4,1.5,low-.175,2.88,5.5,.187,0xcfcac0,3)
   // Taper the landing into the paving instead of a raised step across the footpath.
   const side=(a,b,thin=false)=>{
     const [s,v,y]=a,[S,V,Y]=b,len=hypot(s-S,v-V),n=Math.ceil(len/2.14)
     const at=(r,h)=>[s+(S-s)*r,v+(V-v)*r,y+(Y-y)*r+h]
     bar(at(0,1.011),at(1,1.011),.082,.06,thin?0xbec5c4:0x747d81)
     if(!thin){
       bar(at(0,.08),at(1,.08),.091,.085,rail)
       bar(at(0,-.13),at(1,-.13),.156,.214,foot,2)
     }
     for(let j=0;j<=n;j++){
       const [s,v,h]=at(j/n,0)
       block(s,v,h,.075,.08,1.02,rail)
       block(s,v,h,.152,.163,.056,steel)
     }
     if(thin)return
     tier=1
     for(let j=0,m=Math.ceil(len/.164);j<m;j++){
       const [s,v,h]=at((j+.5)/m,0)
       block(s,v,h+.16,.029,.034,.855,rail)
     }
     tier=0
   }
   side([-20,d*4.165,deck14(-20)],[20,d*4.165,deck14(20)])
   for(let v of [-1.454,1.454])side([20*d,start+v,y],[(20+L)*d,end+v,low])
   for(let v of [1.55,4.12]){
     side([20*d,v,y],[d*(20+8*run),v,low],true)
     block(23.15*d,v,low+1.011,.46,.082,.06,0xbdc1be)
   }
   tier=1
   for(let j=0;j<20;j++){
     const s=2*j-19
     block(s,4.185*d,deck14(s)-.039,.095,.245,1.065,0xa6ada7)
     block(s,4.261*d,deck14(s)-.69,1.99,.08,.65,0xb7b7af,2)
   }
   tier=0
 }
 for(let s of [-17.4,-8.7,0,8.7,17.4]){
   const y=deck14(s),v=-1.25
   block(s,v,y,.39,.39,.084,steel)
   block(s,v,y+.06,.163,.154,4.56,0x434b51)
   for(let d of [-1,1]){
     bar([s,v,y+4.45],[s,v+d*.67,y+4.636],.081,.084,steel)
     block(s,v+d*.81,y+4.675,.26,.69,.108,0x394247)
     block(s,v+d*.81,y+4.658,.205,.574,.021,0xf8f4d9,4)
   }
 }

 const geo=new T.BufferGeometry()
 for(const [k,values,stride] of [['position',pos,3],['color',col,3],['grade14',use,1]])geo.setAttribute(k,new T.Float32BufferAttribute(values,stride))
 let n=0;geo.userData.stops=batches.map(b=>n+=b.length)
 geo.setIndex(batches.flat());geo.computeVertexNormals();geo.computeBoundingSphere()
 const mesh=new T.Mesh(geo,streets(tex))
 mesh.name='Aleja · stepeništa, rampe i čelična ograda';mesh.receiveShadow=mesh.castShadow=true
 root.add(mesh,river(tex))
 root.updateMatrixWorld(true)
 return root
}
function river(map){
 const pos=[],uv=[],ids=[]
 for(let r=start17,i=0;r<=end17;r+=1,i++){
   const m=mix17(r),width=6.3*(1-m)+width17(r)*m
   for(const side of [-1,1]){
     const [x,z]=station17(r,side*width)
     pos.push(x,(plateau14(x,z)-2.339)*(1-m)+flow17(r)*m,z)
     uv.push(side,r)
   }
   const a=i*2
   if(i)ids.push(a-2,a,a-1,a,a+1,a-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ids);geo.computeVertexNormals();geo.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.31,metalness:.12,color:0x405d52,envMapIntensity:.42})
 mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{resavaClock:shared.clock,riverDetail: {value:map}})
   sh.vertexShader='varying vec2 current14;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncurrent14=uv;')
   sh.fragmentShader='uniform sampler2D riverDetail; uniform float resavaClock; varying vec2 current14;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     // Positive UV translation carries the surface downstream toward the Morava.
     float r=current14.y;
     float t=resavaClock*.008;
     vec2 w=current14*vec2(.033,.0085);
     vec2 n14=texture2D(riverDetail,w+vec2(0.,t)).gb-.5;
     vec2 q14=texture2D(riverDetail,w.yx*2.47+vec2(t*1.6,.22)).gb-.5;
     float a17=abs(current14.x);
     float side=smoothstep(.40,1.,a17+.055*n14.x);
     float shade17=min(min(abs(r-2.)-2.8,abs(r-176.)),min(abs(r+284.)-1.5,min(abs(r+880.),abs(r-540.))-4.5));
     float shadow=mix(.43,1.,smoothstep(.31,2.8,shade17));
     float s17=texture2D(riverDetail,w*.056+.003*n14).r;
     vec2 ripple17=texture2D(riverDetail,vec2(w.x*4.6,w.y*12.4+9.*t)+.002*q14).gb-.5;
     float fine17=dot(ripple17,vec2(.65,.48));
     float glints17=smoothstep(.33,.53,fine17+.17*q14.x);
     float wake17=1.-smoothstep(0.,.82,abs(r+36.55-1.35*current14.x+.33*n14.y));
     float shallows17=smoothstep(.5,.96,a17+.18*q14.x);
     vec3 openWater=mix(vec3(.042,.068,.061),vec3(.103,.14,.154),s17);
     vec3 bankWater=mix(vec3(.081,.091,.044),vec3(.18,.16,.112),s17);
     diffuseColor.rgb=mix(openWater,bankWater,side)*shadow*(1.+n14.x*.17+fine17*.42);
     diffuseColor.rgb+=shadow*vec3(.25,.27,.26)*glints17*(.55+.6*shallows17+1.55*wake17);
     float riffle17=1.-smoothstep(0.,2.48,abs(r+36.6-1.8*current14.x+q14.y));
     float foam17=smoothstep(.24,.57,n14.x+.33*q14.y);
     diffuseColor.rgb+=vec3(.398,.418,.392)*foam17*(riffle17+.58*smoothstep(.884,1.,a17+.15*q14.x));`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec2 ripple=n14*.059+q14*.051+ripple17*.21;
       normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y));`)
 }
 const obj=new T.Mesh(geo,mat);obj.receiveShadow=true;obj.name='Resava · uski tok';return obj
}
