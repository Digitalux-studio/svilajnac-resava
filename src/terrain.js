import {poles18,rings18,divider18,step18,point18} from './petra18.js'
import {paintCrops,fieldSurface,addCrops} from './crops11.js'
import {edgeMara27} from './trg27.js'
import {cropUniforms12} from './crop12.js'
import {layRail11,railSurface11} from './rail11.js'
import {morava27} from './morava27.js'
import {paveStreets} from './streets6.js'
import {drapeSteps} from './drape6.js'
import * as T from 'three'
import {size,data,ground,keyAt,along,network,nearby,indexSegment,foot} from './layout.js'
import {shared} from './graphics.js'
import {road27} from './beacon27.js'
import {gunzipSync} from 'fflate'
import {lamps,shade} from './promenade.js'
import shade12 from '../assets/shade12.bin'
import classes from '../data/land.bin'
import albedo from '../assets/road.webp'
import roadNR from '../assets/roadNR.webp'
import stone from '../assets/paving.webp'
import stoneNR from '../assets/pavingNR.webp'
import clay from '../assets/dirt.webp'
import grass from '../assets/grass.webp'
import concrete from '../assets/slabs12.png'
const {floor,max,min,sqrt,hypot,cos,sin}=Math
// This small, single-channel map extends contact under planted areas past
// the shadow camera. It shares the existing 21 m update and plant lists.
// A world-locked 1.5 m grid avoids crawling or shifting in parked views.
function canopyShade(){
 const n=256,step=1.5,span=n*step
 const cells=new Uint8Array(n*n)
 const texture=new T.DataTexture(cells,n,n,T.RedFormat)
 texture.minFilter=texture.magFilter=T.LinearFilter
 const origin=new T.Vector2()
 function stamp(x,z,r,darkness){
   const u=(x-origin.x)/step-.5,v=(z-origin.y)/step-.5
   const radius=max(1.15,r/step),inv=1/(radius*radius)
   const x0=max(0,Math.ceil(u-radius)),x1=min(n-1,floor(u+radius))
   const z0=max(0,Math.ceil(v-radius)),z1=min(n-1,floor(v+radius))
   for(let b=z0;b<=z1;b++){
     const center=1-(b-v)*(b-v)*inv
     for(let a=x0;a<=x1;a++){
       const t=center-(a-u)*(a-u)*inv
       if(t<=0)continue
       const k=n*b+a
       cells[k]=max(cells[k],darkness*t*(2-t))
     }
   }
 }
 let tiles=[],lastSun=new T.Vector3(Infinity,0,0)
 function refresh(x,z,objects){
   tiles=objects
   origin.set(Math.round(x/step)*step-span/2,Math.round(z/step)*step-span/2)
   update()
 }
 function update(){
   const sun=lastSun.copy(shared.sun.value)
   const travel=min(1.6,.57/max(.28,sun.y))
   const dx=-sun.x*travel,dz=-sun.z*travel
   cells.fill(0)
   for(const tile of tiles)for(const tree of tile.plants){
     if(tree.k>=3||tree.h<2.5)continue
     const px=tree.x,pz=tree.z,h=min(17,tree.h)
     const r=h*(tree.k===0?.45:.3)
     stamp(px,pz,.62*r,124)
     stamp(px+dx*h*.54,pz+dz*h*.54,.79*r,88)
     stamp(px+dx*h,pz+dz*h,r,137)
   }
   texture.needsUpdate=true
 }
 // If the sky preset changes at rest, only the first terrain draw
 // rebuilds the map. Ordinary frames perform a vector comparison.
 function sync(){if(!lastSun.equals(shared.sun.value))update()}
 return {texture,origin,refresh,sync}
}
export function createSurface(){
 const loader=new T.TextureLoader(),requests=[]
 function read(src,linear=false){
   let res
   requests.push(new Promise(ok=>res=ok))
   const tex=loader.load(src,res,undefined,()=>res())
   tex.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
   return {value:tex}
 }
 const aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=512
 const ao=new T.CanvasTexture(aoCanvas);ao.flipY=false;ao.generateMipmaps=false;ao.minFilter=T.LinearFilter
 const ctx=aoCanvas.getContext('2d'),aopos=new T.Vector2(NaN,NaN)
 // A continuously filtered ground mixing map. Geographic data is only used
 // here to weight the original local materials; streets, buildings and parks win.
 const landMask=gunzipSync(classes)
 const channels=new Uint8Array(landMask.length*4)
 for(let i=0;i<landMask.length;i++){
   const cat=(landMask[i]>>5)*10
   channels[4*i]=cat===40?255:0
   channels[4*i+1]=cat===10||cat===20?255:cat===70?160:0
   channels[4*i+2]=cat===50?174:cat===60?255:0
   channels[4*i+3]=(landMask[i]&31)*8
 }
 paintCrops(channels)
 const cover=new T.DataTexture(channels,1104,880,T.RGBAFormat)
 cover.magFilter=cover.minFilter=T.LinearFilter;cover.needsUpdate=true
 const grove=canopyShade()
 const textures={groveMask:{value:grove.texture},groveOffset:{value:grove.origin},habitat:{value:cover},tar:read(albedo),pave:read(stone),nr:read(roadNR,true),nr2:read(stoneNR,true),dirt:read(clay),lawn:read(grass),walk:read(concrete,true),occlusion:{value:ao},region:{value:new T.Vector3(0,0,1/208)}}
 const mat=new T.MeshStandardMaterial({roughness:.91,metalness:.01,side:T.DoubleSide})
 mat.onBeforeRender=grove.sync
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,textures,shared,cropUniforms12,{beacon27:road27})
  s.vertexShader='attribute float shore14; varying float bank14; attribute float surface; attribute vec2 stamp; varying vec2 decal; varying vec3 land; varying float kind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbank14=shore14;land=position; kind=surface; decal=stamp;')
  s.fragmentShader=`uniform sampler2D tar,pave,nr,nr2,dirt,lawn,walk,occlusion,habitat,groveMask;
    uniform vec3 region;uniform vec2 groveOffset;
    uniform sampler2D tread12;uniform vec3 area12;
    uniform float clock,wet,twilight,stopLight;
    uniform vec4 carLight,fireLight27,beacon27[2];varying vec2 decal;
    varying float bank14; varying vec3 land; varying float kind;
    float phash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float fieldnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(phash(i),phash(i+vec2(1,0)),f.x),mix(phash(i+vec2(0,1)),phash(i+vec2(1)),f.x),f.y);}
    `+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=land.xz; float k=floor(kind+.5);vec2 uv2=vec2(p.x,-p.y);
    vec3 detail=vec3(.5,.5,.96);float damp=0.;float level=0.;
    float stripe=0.;vec3 al=vec3(.25);vec2 normalXZ=vec2(0.);
    float shade=0.;float poolLight=0.;
    if(k==1.||k==9.){
      vec2 st=uv2*.211;
      detail=texture2D(nr,st).rgb;vec3 aggregate=texture2D(tar,st).rgb;
      float grain12=fieldnoise(p*.69);
      float noise=fieldnoise(p*.14)+.37*grain12+.09*fieldnoise(p*1.98);
      float dirt=texture2D(tar,vec2(st.x+st.y,st.y-st.x)*.23).r;
      float pool=smoothstep(.55,1.03,noise+dirt-.19);
      // Rough pores split the specular lobe at the edge of each puddle.
      float pores=smoothstep(.09,.37,aggregate.r);
      damp=wet*(.23+.77*pool)*(.99-.37*pores);
      al=aggregate*(k==1.?.63:.71)*(.72+dirt*1.1)*(1.-damp*.56);
      normalXZ=(detail.rg-.5)*(1.02-damp*.71);
      float patchiness=fieldnoise(mat2(.21,.11,-.11,.21)*p);
      float distanceFade=1.-smoothstep(17.,56.,length(cameraPosition-land));
      float crack=1.-smoothstep(.001,.006+.18*length(fwidth(p)),abs(noise*.71+patchiness*.29-.532));
      float seal=crack*distanceFade*smoothstep(.45,.72,patchiness);
      // Cooler, smoother, recently sealed patches spanning the mottled surface.
      // Reuse the same two octave fields for diffuse, normal and roughness.
      float repair12=smoothstep(.771,.829,patchiness+.104*grain12);
      al*=mix(vec3(.879,.908,.955),vec3(1.158,1.104,1.018),patchiness)*(1.-.62*seal);
      al*=1.-vec3(.242,.207,.161)*repair12;
      normalXZ*=1.-.65*seal-.21*repair12;
      level=mix(.83+.17*detail.b-.103*repair12-.117*seal,.09,damp);
    }else if(k==2.||k==3.){
      vec2 st=uv2*(k==2.?.334:.53);
      // Six-by-six slabs have their own relief, not the interlock's ridges.
      // RG are slopes and B stores twice the linear green channel.
      vec3 tile;
      if(k==2.){detail=texture2D(nr2,st).rgb;tile=texture2D(pave,st).rgb;}
      else{detail=texture2D(walk,st).rgb;tile=detail.b*vec3(.602,.5,.399);}
      damp=wet*(.25+.38*fieldnoise(p*.22));
      normalXZ=(detail.rg-.5)*(k==2.?.73:.56);
      al=tile*vec3(1.53,1.61,1.68)*(.9+.19*fieldnoise(p*.32))*(1.-.3*damp);
      if(k==2.&&length(p)<19.){vec2 cell=abs(fract(mat2(.98,.198,-.198,.98)*p*.84)-.5);al*=.97-.7*(1.-smoothstep(.045,.057,max(cell.x,cell.y)));}
      level=.84-.58*damp;
    }else if(k==18.){
      // Banded warm concrete blocks with contrasting brick courses and sanded joints.
      vec2 local=p.y<95.?mat2(.981,.194,-.194,.981)*p:mat2(.671,-.742,.742,.671)*p;
      vec2 blocks=local/vec2(.203,.295);
      float stripe=step(.885,fract(blocks.y/10.));
      blocks.x+=mod(floor(blocks.y),2.)*.5;
      vec2 c=fract(blocks)-.5;
      float aa=clamp(length(fwidth(p))*2.55,.003,.42);
      float gap=smoothstep(.477-aa,.502+aa,max(abs(c.x),abs(c.y)))*(1.-smoothstep(.12,.42,aa));
      float variation=phash(floor(blocks));
      vec3 slab=texture2D(walk,uv2*.53).rgb;
      vec3 dust=slab.b*vec3(.602,.5,.399);
      al=mix(vec3(.455,.411,.345),vec3(.402,.233,.187),stripe)*(.83+.20*variation)*(.74+dust*.85);
      al*=1.-.61*gap;
      damp=wet*(.23+.47*fieldnoise(p*.28));
      al*=1.-.33*damp;
      normalXZ=(slab.rg-.5)*.082+.33*c*gap;
      level=.83-damp*.62;
    }else if(k==19.){
      float grain=fieldnoise(p*.98);
      al=mix(texture2D(dirt,uv2*.69).rgb*vec3(3.6,2.94,2.37),texture2D(lawn,uv2*.46).rgb*vec3(.94,1.16,.72),smoothstep(.14,.73,grain));
      level=.94;
    }else if(k==17.){
      // Staggered limestone pavers, with filtered joints at road level.
      mat2 alongWalk=p.y<90.?mat2(.984,-.179,.179,.984):mat2(.899,-.438,.438,.899);
      vec2 grid=alongWalk*p/vec2(.32,.205);
      grid.x+=floor(grid.y)*.5;
      vec2 cell=abs(fract(grid)-.5);
      float tint=phash(floor(grid));
      float wear=fieldnoise(p*.483);
      float aa=clamp(length(fwidth(p))*2.7,.004,.48);
      float groove=smoothstep(.489-aa,.496+aa,max(cell.x,cell.y))*(1.-smoothstep(.04,.35,aa));
      vec2 st=uv2*.36;
      detail=texture2D(walk,st).rgb;
      vec3 grain=detail.b*vec3(.602,.5,.399);
      al=mix(vec3(.552,.482,.397),vec3(.349,.328,.314),tint)*(.82+.33*wear)*(.82+.68*grain);
      
      // Granular mortar, porous slab edges and pale limestone inclusions.
      // Resolve microdetail by footprint so grazing views stay stable.
      float proximity=1.-smoothstep(5.,26.,length(land-cameraPosition));
      vec3 pore=texture2D(tar,mat2(.87,-.49,.49,.87)*uv2*.96).rgb;
      float salt=smoothstep(.12,.34,pore.g);
      float pit=clamp((.081-pore.g)*8.,0.,.47);
      float border=max(cell.x,cell.y);
      float lip=smoothstep(.435-aa,.491+aa,border)*proximity;
      al*=mix(vec3(.893,.92,.94),vec3(1.075,1.052,1.03),wear);
      al*=1.-(.54+.2*wear)*groove-.093*lip+proximity*(.101*salt-.47*pit);
      al*=1.-.18*smoothstep(.72,.93,wear+.15*grain.r);
      
      damp=wet*(.37+.51*fieldnoise(p*.35)+.12*wear);
      al*=1.-.25*damp;
      normalXZ=(detail.rg-.5)*.11+(.36*groove+.134*lip)*(fract(grid)-.5);
      level=clamp(.76-.49*damp+.125*(tint-.5)+.16*groove+.13*pit,.21,.96);
    }else if(k==4.){
      al=texture2D(dirt,uv2*.31).rgb*vec3(3.1,3.32,3.25);level=.97;
    }else if(k==7.){
      vec2 wave=uv2*vec2(.13,.28);
      vec2 a=texture2D(nr,wave+clock*.024).rg-.5,b=texture2D(nr2,wave.yx*.64-clock*.014).rg-.5;
      normalXZ=.48*a+.37*b;
      al=vec3(.018,.117,.122)*(1.+normalXZ.x);
      level=.105;
    }else if(k==10.){
      float wear=texture2D(tar,uv2*.52).r;
      al=vec3(.87,.85,.74)*(.47+.53*smoothstep(.08,.21,wear));
      level=.74-wet*.28;damp=wet*.32;
    }else if(k==11.){
      detail=texture2D(walk,uv2*.75).rgb;
      al=detail.b*vec3(.8127,.675,.539);normalXZ=(detail.rg-.5)*.21;level=.89;
    }else if(k==14.){
      float r=length(decal),f=clamp(fwidth(r),.01,.13);
      if(r>1.)discard;
      vec2 m=abs(fract(mat2(.71,-.71,.71,.71)*decal*6.8)-.5);
      float fillet=smoothstep(.06,.14,min(m.x,m.y))*.065;
      float outer=smoothstep(.78,.78+f,r);
      float groove=1.-smoothstep(.016,.016+f,abs(r-.85));
      float iron=mix(.067+fillet,.17,outer)*(1.-.72*groove)*(1.-smoothstep(.945,1.,r)*.78);
      al=vec3(.91,.88,.86)*iron;level=.43;
    }else if(k==15.||k==16.){
      vec2 q=abs(decal);
      float inside=1.-smoothstep(.82,.94,max(q.x,q.y));
      float phase=decal.y*(k==16.?33.:5.2);
      float t=smoothstep(.2,.35,abs(fract(phase)-.5));
      float slot=1.-inside*(1.-t)*step(.069,q.x);
      al=vec3(.162,.161,.157)*mix(.12,slot,1.-smoothstep(.87,1.,max(q.x,q.y)));level=.54;
    }
    ${railSurface11}
    else if(k==25.){
      // Weathered steel and masonry use the spare decal/shore channels.
      float grain=texture2D(tar,(uv2+land.y*vec2(.26,.94))*.53).r;
      al=vec3(decal,bank14)*(.84+grain*1.25);
      level=.66-.24*wet;
    }
    else{
      vec3 color=texture2D(lawn,uv2*.249).rgb;
      float grassPatch=fieldnoise(p*.06)*.73+.23*fieldnoise(p*.43);
      vec3 straw=texture2D(dirt,uv2*.31).rgb*vec3(3.24,3.11,2.75);
      float thin=fieldnoise(p*.17)+.32*fieldnoise(p*1.28);
      al=color*mix(vec3(.49,.88,.42),vec3(1.23,1.28,.92),grassPatch);
      al=mix(al,straw,.44*smoothstep(.83,1.22,thin));
      normalXZ=(texture2D(nr,uv2*.27).rg-.5)*.31;
      level=.975;
      if(k==0.||k==6.){
        vec4 landUse=texture2D(habitat,(p+vec2(4224.,4352.)+vec2(grassPatch-.5,0.)*2.6)/vec2(8832.,7040.));
        float outlying=smoothstep(375.,785.,length(p-vec2(0.,170.)));
        ${fieldSurface}
        float rough=landUse.b*smoothstep(262.,747.,length(p-vec2(0.,170.)))*(.16+.51*grassPatch);
        al=mix(al,texture2D(dirt,uv2*.25).rgb*vec3(3.5,3.64,3.68),rough);
      }
      if(k==5.)al*=vec3(.5,1.15,1.25);
      if(k==8.)al*=mix(vec3(.32,.55,.52),vec3(.96,.92,.98),smoothstep(.2,.83,fieldnoise(p*.12)));
    }
    if(bank14>.01&&k!=25.){
      if(k==7.&&bank14>.6)k=0.;
      damp*=1.-bank14;
      vec2 edge=vec2(.74*p.x+.67*p.y,.74*p.y-.67*p.x+land.y*.41);
      vec3 sod=texture2D(lawn,p*.285).rgb;
      float grass=fieldnoise(p*.33)*.74+.26*fieldnoise(p*1.94);
      vec3 straw=texture2D(dirt,p*.255).rgb*vec3(3.16,2.76,1.8);
      vec3 meadow=mix(sod*vec3(.68,1.01,.38),straw,smoothstep(.35,.83,grass+.07*land.y+.23));
      float chisel=fieldnoise(edge*2.9)+.42*fieldnoise(edge*8.);
      float blocks=texture2D(walk,edge*.69+.15*chisel).b*(.42+.93*chisel);
      vec3 stone=mix(vec3(.094,.087,.067),vec3(.433,.397,.319),blocks)*(.8+.5*grass);
      stone*=.62+.68*smoothstep(.12,.8,fieldnoise(edge*16.));
      // Lime riprap follows the toe of both banks, leaving turf high on the levee.
      float height17=land.y-.0015*dot(p-vec2(-150.,345.),vec2(.83,.91));
      float edge17=smoothstep(-7.5,-6.12,height17+grass*.77);
      float bloom17=smoothstep(.53,.64,fieldnoise(p*.49))*smoothstep(.85,.975,fieldnoise(p*10.8));
      meadow=mix(meadow*vec3(.75,1.13,.87),vec3(.87,.65,.088),.62*bloom17);
      vec3 bank=mix(stone*1.24,meadow,edge17);
      al=mix(al,bank*mix(.52,1.,smoothstep(-8.,-.5,height17)),bank14);
      level=.94;normalXZ=(texture2D(nr,edge*.52).rg-.5)*.37;
    }
    vec2 aoUV=(p-region.xy)*region.z;vec2 aoDist=abs(p-cameraPosition.xz);
    float falloff=1.-smoothstep(62.,80.,max(aoDist.x,aoDist.y));
    vec2 aoRead=texture2D(occlusion,aoUV).rg;
    shade=(1.-aoRead.g)*falloff;
    poolLight=max(0.,aoRead.g-aoRead.r)*falloff;
    // Soft overlap between shadow maps and ground contact. The outer
    // fade finishes inside the retained planting zone even before refresh.
    float groundD2=dot(p-cameraPosition.xz,p-cameraPosition.xz);
    if(groundD2>1296.&&groundD2<21904.&&k!=7.){
      float treeShade=texture2D(groveMask,(p-groveOffset)/384.).r;
      float weight=smoothstep(1296.,6610.,groundD2)*(1.-smoothstep(13225.,21904.,groundD2));
      shade=max(shade,treeShade*weight);
    }
    if(k==25.)shade=0.;
    diffuseColor.rgb=al*(1.-.86*shade);
    `).replace('#include <roughnessmap_fragment>','float roughnessFactor=level;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=k==7.?.24:damp*.11;')
     .replace('#include <normal_fragment_maps>',`normal=normalize(normal+mat3(viewMatrix)*vec3(normalXZ.x,0.,-normalXZ.y));`)
     .replace('#include <opaque_fragment>',`
        if(twilight>.01){
          vec3 glow=vec3(1.,.56,.25)*poolLight;
          vec2 delta=p-carLight.xy;
          float depth=dot(delta,carLight.zw);
          float across=abs(dot(delta,vec2(carLight.w,-carLight.z)));
          float beam=1.-smoothstep(.16,1.1,abs(across-.68)/max(.06,depth*.39));
          glow+=vec3(.68,.81,1.)*beam*smoothstep(1.82,4.9,depth)*(1.-smoothstep(4.,21.,depth));
          outgoingLight+=twilight*(glow*(.078+al*.81))*(1.-shade);
        }
        // Strongest nearby fire, including a broken streak on wet ground.
        // The existing terrain pass uses one extra uniform, no shadow map.
        if(fireLight27.z>.001){
          vec2 toFire=p-fireLight27.xy;
          float d2=dot(toFire,toFire)*fireLight27.w;
          if(d2<2.25){
            float spread=max(0.,1.-d2);
            vec2 viewer=cameraPosition.xz-fireLight27.xy;
            viewer*=inversesqrt(max(.01,dot(viewer,viewer)));
            float along=dot(viewer,toFire);
            float across=abs(dot(vec2(-viewer.y,viewer.x),toFire)+normalXZ.x*.65);
            float streak=smoothstep(.21,1.58,along)*(1.-smoothstep(0.,.67+.185*along,across));
            float shine=spread*spread*(.14+.42*al.r)+damp*.68*streak*(1.-smoothstep(.69,2.24,d2));
            outgoingLight+=vec3(1.,.19,.019)*shine*fireLight27.z;
          }
        }
        // The patrol light on the road is part of the existing wet-ground
        // pass. No local point lights, shadow maps or extra render targets.
        if(beacon27[0].z+beacon27[1].z>.001){
          for(int i=0;i<2;i++){
            vec4 bar=beacon27[i];
            vec2 delta=p-bar.xy;
            float d2=dot(delta,delta);
            if(bar.z>.001&&d2<119.){
              vec2 look=cameraPosition.xz-bar.xy;
              float fall=dot(look,look);
              look*=inversesqrt(max(.001,fall));
              float t=dot(delta,look);
              float s=abs(dot(delta,vec2(-look.y,look.x))+normalXZ.x*1.52);
              float strip=smoothstep(1.2,2.9,t)*(1.-smoothstep(3.6,10.9,t))*
                (1.-smoothstep(.06,.24+t*.118,s));
              float pool=max(0.,1.-d2/37.);
              vec3 color=mix(vec3(1.38,.026,.009),vec3(.019,.185,1.75),bar.w);
              outgoingLight+=color*bar.z*(pool*pool*(.038+.115*al.r)+
                damp*strip*(.19+.24*(1.-smoothstep(4.,15.,cameraPosition.y-land.y))));
            }
          }
        }
        vec2 tail=p-carLight.xy;
        float back=-dot(tail,carLight.zw);
        if(abs(back)<2.54){
          float across=abs(dot(tail,vec2(carLight.w,-carLight.z)));
          vec2 contact=vec2(across-.775,abs(back)-1.31);
          outgoingLight*=.24+.76*smoothstep(.02,.334,length(contact*vec2(1.,.71)));
          outgoingLight*=1.-.48*(1.-smoothstep(.53,1.31,across))*(1.-smoothstep(1.1,2.53,abs(back)));
        }
        if(back>1.8&&back<6.4){
          float spread=abs(dot(tail,vec2(carLight.w,-carLight.z)));
          float glow=max(0.,1.-(back-2.)*.23)*smoothstep(1.82,2.28,back)*(1.-smoothstep(.02,.48+.08*back,abs(spread-.69)));
          outgoingLight+=vec3(1.,.048,.005)*glow*glow*(.055+.255*stopLight+.125*twilight)*(.24+wet);
        }
        #include <opaque_fragment>
        float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.45);
        float reflection=k==7.?.21+.31*fres:(.115+.72*fres)*damp*(1.-shade);
        gl_FragColor.a=1.+reflection;`)
 }
 function ambient(x,z,objects){
   if(hypot(x-aopos.x-104,z-aopos.y-104)<21)return
   grove.refresh(x,z,objects)
   aopos.set(Math.round(x*512/208)*208/512-104,Math.round(z*512/208)*208/512-104)

   // Only sample one RG pair in the terrain shader. Central driving and
   // walking share a fixed map instead of uploading 1 MiB canvas snapshots.
   if(center&&Math.abs(x+52)<306&&Math.abs(z-104)<306){
     textures.occlusion.value=center
     textures.region.value.set(-468,-312,1/832)
     return
   }
   textures.region.value.set(aopos.x,aopos.y,1/208)
   textures.occlusion.value=ao
   paint(ctx,aopos,objects,512,208)
   ao.needsUpdate=true
 }
 let center=null
 function prime(){
   // Python baked central ambient visibility and night lights. Reuse the
   // original 8 MiB sampler. No canvas upload or per-object frame work.
   const delta=gunzipSync(shade12),size=2048*2048,rg=new Uint8Array(size*2)
   if(delta.length!==size*2)throw new Error('Neispravna mapa senki')
   for(let row=0;row<size;row+=2048){
     let green=0,light=0
     for(let i=row;i<row+2048;i++){
       green=(green+delta[i])&255;light=(light+delta[size+i])&255
       rg[2*i]=green-light;rg[2*i+1]=green
     }
   }
   center=new T.DataTexture(rg,2048,2048,T.RGFormat)
   center.minFilter=center.magFilter=T.LinearFilter;center.needsUpdate=true
 }
 function paint(ctx,aopos,objects,pixels,span){
   const scale=pixels/span
   ctx.resetTransform();ctx.fillStyle='#fff';ctx.fillRect(0,0,pixels,pixels)
   ctx.scale(scale,scale);ctx.translate(-aopos.x,-aopos.y)
   ctx.lineJoin='round'
   const path=new Path2D()
   function poly(p){path.moveTo(...p[0]);for(let i=1;i<p.length;i++)path.lineTo(...p[i]);path.closePath()}
   function rect(x,z,w,d,a){poly([[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>[x+i*w*.5*cos(a)+j*d*.5*sin(a),z-i*w*.5*sin(a)+j*d*.5*cos(a)]))}
   for(const [k,v] of Object.entries(data.landmarks))if(k!=='fountain'&&k!=='fuel')rect(...v)
   for(const row of shade)rect(...row)
   for(let o of objects){
    for(let b of o.b)poly(b.poly)
    for(let p of o.car)rect(p.x,p.z,1.63,3.81,p.a)
    for(let f of o.props)if(f.k==='wall'||f.k==='rail')rect(f.x,f.z,f.w,.19,f.a)
   }
   for(let [width,alpha] of [[6,.065],[3,.14],[1.4,.24],[.5,.35]]){
      ctx.strokeStyle='rgba(12,12,12,'+alpha+')';ctx.lineWidth=width;ctx.stroke(path)
   }
   ctx.fillStyle='#202020';ctx.fill(path)
   for(let o of objects)for(let p of o.plants){
     if(p.k===4)continue
     const r=min(4,p.h*.45)
     if(p.x+r<aopos.x||p.z+r<aopos.y||p.x-r>aopos.x+span||p.z-r>aopos.y+span)continue
     ctx.fillStyle='rgba(0,0,0,.14)'
     ctx.beginPath();ctx.arc(p.x,p.z,r,0,6.29);ctx.fill()
     ctx.fillStyle='rgba(0,0,0,.31)';ctx.beginPath();ctx.arc(p.x,p.z,r*.39,0,6.29);ctx.fill()
   }
   // Green stores local occlusion, green minus red stores street light intensity.
   // Outside downtown the smaller moving texture follows the player.
   ctx.globalCompositeOperation='multiply'
   for(const o of [...objects,{props:lightPosts}])for(const p of o.props){
     if(p.k!=='lamp'&&p.k!=='lantern'&&!p.arm&&p.k!=='canopy')continue
     const tall=p.k==='lamp',r=tall?10.2:p.k==='canopy'?14:6.8
     let x=p.x+((tall?1.74:(p.arm||0)*1.38)*sin(p.a||0)),z=p.z+((tall?1.74:(p.arm||0)*1.38)*cos(p.a||0))
     if(x<aopos.x-r||x>aopos.x+span+r||z<aopos.y-r||z>aopos.y+span+r)continue
     let grad=ctx.createRadialGradient(x,z,0,x,z,r)
     grad.addColorStop(0,'#09ffff');grad.addColorStop(.38,'#6fffff');grad.addColorStop(1,'#ffffff')
     ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,r*2,r*2)
   }
   ctx.globalCompositeOperation='source-over'

 }
 return {ready:Promise.all(requests),material:mat,ambient,prime,roadMap:textures.tar.value}
}
const lightPosts=[...lamps,...rings18,...poles18.flatMap(p=>[step18(p,0,-2.3),step18(p,0,2.3)])].map(([x,z])=>({x,z,k:'lantern'}))
const ink=new Map()
function stroke(x,z,u,v,w,kind=10,h=.018){
 let len=hypot(u-x,v-z);if(len<.04)return
 const n=Math.ceil(len/17)
 for(let j=0;j<n;j++){
  const a=j/n,b=(j+1)/n,key=keyAt(x+(u-x)*(a+b)/2,z+(v-z)*(a+b)/2)
  if(!ink.has(key))ink.set(key,[])
  ink.get(key).push([x+(u-x)*a,z+(v-z)*a,x+(u-x)*b,z+(v-z)*b,w,kind,h])
 }
}
const offset=(x,z,a,l,d)=>[x+sin(a)*l+cos(a)*d,z+cos(a)*l-sin(a)*d]
function line(x,z,a,d,l,u,w,k,h){stroke(...offset(x,z,a,l,d),...offset(x,z,a,u,d),w,k,h)}
// Keep paint in the draped terrain batch, skipping side-road gaps.
for(const [a,b]of divider18){
 for(let i=a+1.55;i<b-2.7;i+=7.65){
   const p=point18(i),q=point18(Math.min(i+3.45,b-.96))
   for(let d of [-.5,.5])stroke(...step18(p,0,p.w*d),...step18(q,0,q.w*d),.122,10,.017)
 }
 for(let sign of [-1,1]){
   let s=sign>0?b-11:a+11
   if(b-a<34)continue
   let p=point18(s)
   for(let v of [2.33,5.37]){
     const tip=step18(p,sign*1.94,v*sign)
     stroke(...step18(p,-sign*1.91,v*sign),...tip,.16,10,.018)
     for(let side of [-1,1])stroke(...tip,...step18(p,sign*.95,v*sign+side*.39),.185,10,.019)
   }
 }
}
for(const f of data.curb)along(f,(x,z,u,v)=>stroke(x,z,u,v,.16,11,.092))
edgeMara27(data,size,stroke)
for(const [x,z,a,w] of data.zebra){
 let n=floor((w-1)/.87)
 for(let i=0;i<=n;i++)line(x,z,a,.87*(i-n*.5),-1.55,1.55,.405,10,.027)
}
for(const [name,w,k,f,bridge,id,one] of data.roads){
 if(k!==3||one||w<6.4||id===146626217)continue
 let phase=0
 along(f,(x,z,u,v)=>{
  const a=Math.atan2(u-x,v-z),len=hypot(u-x,v-z)
  if(len<.1)return
  if(w>7.55&&hypot(x,z)>280)for(let side of [-1,1])line(x,z,a,side*(w/2-.36),0,len,.12,10,.011)
  for(let l=-phase;l<len;l+=8.8){
    if(l+3.8<=0)continue
    line(x,z,a,0,max(0,l),min(len,l+3.8),.139,10,.015)
  }
  phase=(phase+len)%8.8
 })
}
// Small ironwork, flush with the street surface. Remains part of the tile draw.
for(const [name,w,k,f,bridge,id] of data.roads){

 if(k<2||k===4||w<4.1||bridge||!name)continue
 let phase=(id%37)+.3
 along(f,(x,z,u,v)=>{
   let l=hypot(u-x,v-z),a=Math.atan2(u-x,v-z)
   for(let d=phase;d<l;d+=37.25){
     if(d<.48||d>l-.48)continue
     let b=(Math.round(d+id)%2?1:-1)
     line(x,z,a,b*.86,d-.373,d+.373,.746,14,.009)
     if(w>5)line(x,z,a,b*(w*.5-.35),d-.335,d+.335,.413,15,.012)
   }
   phase=(phase-l%37.25+37.25)%37.25
 })
}
for(const [x,z,w,d,a] of data.soccer.slice(2)){
 for(const s of [-1,1]){
   line(x,z,a,w/2*s,-d/2,d/2,.15,10,.025)
   line(x,z,a+Math.PI/2,d/2*s,-w/2,w/2,.15,10,.025)
 }
 line(x,z,a+Math.PI/2,0,-w/2,w/2,.14,10,.025)
}
export function terrainTile(i,j,mat,detail){
 const steps=terrainTileSteps(i,j,mat,detail)
 let s=steps.next();while(!s.done)s=steps.next()
 return s.value
}
export function* terrainTileSteps(i,j,mat,detail){
 const x=i*size,z=j*size,key=i+','+j
 const pos=[],attr=[],idx=[],stamps=[]
 function quad(x1,z1,x2,z2,x3,z3,x4,z4,h,k){
   let n=attr.length
   pos.push(x1,h,z1,x2,h,z2,x3,h,z3,x4,h,z4)
   if(k>=14&&k<=16)stamps.push(n)
   attr.push(k,k,k,k)
   idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 const tile=data.tiles[key]
 if(tile){
  for(const [key,polys] of Object.entries(tile)){
    const k=+key
    const lift=k===7?-2.35:k===17?.09:k===2||k===3?.075:0
    for(let poly of polys){
      const base=attr.length,loops=[],step=k===8?3:2
      for(const ring of poly){
        let loop=[]
        for(let p=0;p<ring.length;p+=step){
          let px=x+ring[p]*.01,pz=z+ring[p+1]*.01
          pos.push(px,lift+(k===8?(ring[p+2]-100)*.0235:0),pz)
          attr.push(k)
          loop.push(new T.Vector2(px,pz))
        }
        loops.push(loop)
      }
      for(const t of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)))idx.push(base+t[0],base+t[2],base+t[1])
    }
  }
 }else{
  let step=x>=1024?32:128
  for(let u=x;u<x+128;u+=step)for(let v=z;v<z+128;v+=step)quad(u,v,u,v+step,u+step,v+step,u+step,v,0,0)
 }
 for(let [a,b,c,d,w,k,h] of ink.get(key)||[]){
   if(!detail&&k!==13)continue
   let len=hypot(c-a,d-b),dx=(d-b)*.5*w/len,dz=(a-c)*.5*w/len
   quad(a-dx,b-dz,c-dx,d-dz,c+dx,d+dz,a+dx,b+dz,h,k)
   if(k===11){
     for(let s of [-1,1]){
       let n=attr.length
       let X=a+s*dx,Z=b+s*dz,U=c+s*dx,V=d+s*dz,H=h,J=h
       pos.push(X,H,Z,U,J,V,U,J-.13,V,X,H-.13,Z);attr.push(k,k,k,k)
       idx.push(n,n+1,n+2,n,n+2,n+3)
     }
   }
 }
 const geo=new T.BufferGeometry()
 paveStreets(i,j,quad)
 layRail11(key,detail,pos,attr,idx,stamps)
 yield
 const draped=yield* drapeSteps(pos,attr,idx,stamps)
 if(j===8&&(i===-28||i===-27))yield* morava27(i,detail,ground,pos,attr,draped)
 const {faces,decal,shore}=draped
 yield
 geo.setAttribute('shore14',new T.BufferAttribute(shore,1,true))
 geo.setAttribute('stamp',new T.BufferAttribute(decal,2,true))
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('surface',new T.Float32BufferAttribute(attr,1))
 geo.setIndex(faces)
 if(attr.length>3500)yield
 geo.computeVertexNormals();geo.computeBoundingSphere()
 const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.renderOrder=4
 if(detail){yield;addCrops(m,i,j)}
 return m
}
