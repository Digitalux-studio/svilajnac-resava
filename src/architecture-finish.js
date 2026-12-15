// Offline, toroidally filtered surface arrays. The three layers can share one
// filtered lookup with no tile bleeding or UV wrapping tricks. See research/materials11.py.
import * as T from 'three'
import {gunzipSync} from 'fflate'
import packed from '../assets/materials11.bin'

import mineralPacked from '../assets/mineral19.bin'
import {shared as climate} from './graphics.js'
let shared
function materials(){
  if(shared)return shared
  const src=gunzipSync(packed),end=3*512*512*4
  if(src.length!==end+256*256*4)throw Error('Neispravni materijali fasada')
  const walls=new T.DataArrayTexture(src.subarray(0,end),512,512,3)
  const weather=new T.DataTexture(src.subarray(end),256,256)
  const grains=gunzipSync(mineralPacked)
  if(grains.length!==256*256*4)throw Error('Neispravna mikrostruktura')
  const aggregate=new T.DataTexture(grains,256,256)
  for(const image of [weather,walls,aggregate]){
    image.wrapS=image.wrapT=T.RepeatWrapping
    image.generateMipmaps=true
    image.magFilter=T.LinearFilter
    image.minFilter=T.LinearMipmapLinearFilter
    image.anisotropy=2
    image.needsUpdate=true
  }
  return shared={weather,walls,aggregate}
}

export function plasterFinish(masonry,terra){
  const {weather,walls,aggregate}=materials()
  terra.customProgramCacheKey=()=>'svilajnac roof 19'
  terra.onBeforeCompile=shader=>{
    shader.uniforms.dust={value:weather}
    shader.uniforms.rainFilm19=climate.wet
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D dust; uniform float rainFilm19;')
      .replace('#include <map_fragment>',`
        vec3 clay=texture2D(map,vMapUv).rgb;
        vec4 dustMask=texture2D(dust,vMapUv*vec2(.257,.364));
        float glaze=dot(clay,vec3(.24,.64,.12));
        float lichen=smoothstep(.602,.866,dustMask.a*.43+dustMask.r*.69+.17*dustMask.b-.12*glaze);
        float soot=smoothstep(.425,.819,dustMask.r*.42+dustMask.g*.37+dustMask.b*.39);
        vec3 kiln=vec3(1.064,.966,.902)+vec3(-.129,.068,.22)*dustMask.b;
        clay=mix(clay*kiln,vec3(.694,.712,.471)*glaze,lichen*.47);
        // Fired clay absorbs rain unevenly. Keep lichen matte and light.
        float film19=rainFilm19*smoothstep(.16,.82,dustMask.g*.47+dustMask.a*.57+.17)*(1.-.77*lichen);
        diffuseColor.rgb*=clay*(1.071-.192*soot-.046*lichen-.162*film19);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=clamp(.807-.141*glaze+.134*soot+.092*lichen-.29*film19,.38,.955);
      `)
  }

  // Reuse Three's tangent basis and UV setup for the custom normal mapping.
  // The stock normal sample is replaced by the XY of the same texel as the albedo.
  masonry.map=masonry.normalMap=weather
  masonry.customProgramCacheKey=()=>'svilajnac masonry 19'
  masonry.onBeforeCompile=shader=>{
    shader.uniforms.layers11={value:walls}
    shader.uniforms.grain19={value:aggregate}
    shader.uniforms.rainFilm19=climate.wet
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 patina; varying vec4 vPatina;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPatina=patina;')
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform highp sampler2DArray layers11; uniform sampler2D grain19; uniform float rainFilm19; varying vec4 vPatina;')
      .replace('#include <map_fragment>',`
        float kind=floor(vPatina.z*255.+.5);
        float wear=vPatina.x;
        float seed=vPatina.w;
        float y=vMapUv.y*3.64;
        float rise=vPatina.y*32.-y;
        // Texture gradients fade out the microrelief before it can alias.
        vec2 uv19=vMapUv*vec2(4.53,4.21)+vec2(seed*.83,seed*1.46);
        vec2 dx19=dFdx(uv19),dy19=dFdy(uv19);
        float grainWeight19=1.-smoothstep(.00018,.0023,max(dot(dx19,dx19),dot(dy19,dy19)));
        // Exposed hollow block, old ceramic cladding, and split limestone.
        float layer=kind==2.?2.:(kind==1.||kind==3.?1.:0.);
        vec2 coord11=vMapUv*(kind==3.?vec2(1.45,1.85):vec2(1.));
        coord11.x+=seed*.817;
        vec4 surface11=texture(layers11,vec3(coord11,layer));
        vec2 slope11=(surface11.rg-.5)*2.;
        float mineral=surface11.b*1.6;
        float rough11=.896;
        vec3 colour11=diffuseColor.rgb;
        if(vPatina.y>.001){
          vec4 veil=texture2D(map,vMapUv*vec2(.367,.314)+seed*vec2(.713,.427));
          float moisture=1.-smoothstep(.021,.32+.96*veil.r,y);
          float rain=(1.-smoothstep(.04,.53+1.69*veil.r,rise));
          float streak=smoothstep(.42,.82,veil.g+.11*veil.r);
          float dirt=wear*(.23*veil.r+.32*streak*(.21+moisture+rain)+.092*veil.a);
          float loss=.72*veil.b+veil.r*.26+veil.a*.11+.165*moisture+.143*wear;
          float salt=smoothstep(.741,.891,loss)*wear*(moisture+.31*rain);
          float moss=smoothstep(.47,.81,veil.r*.38+veil.a*.68)*wear*moisture;
          float fading=1.023-dirt-.119*wear*moisture;
          rough11-=.108*moisture+.061*streak*rain;
          if(layer==1.){
            float joint=surface11.a;
            vec3 grout=vec3(.263,.237,.211)*(.818+.386*veil.r);
            vec3 oxide=vec3(1.063,.925,.865)+vec3(-.057,.36,.54)*(mineral-.8);
            vec3 fired=colour11*(kind==3.?vec3(1.):oxide);
            colour11=mix(grout,fired,joint);
            rough11-=joint*(kind==3.?.297:.069);
          }else if(layer==2.){
            float cut=surface11.a;
            colour11*=mix(vec3(.574,.543,.514),vec3(1.05,1.02,.974)+
                            vec3(.15,.12,.061)*(veil.a-.5),cut);
            rough11-=cut*.169;
          }else{
            // Suppress repeating fissures on fresh lime plaster. A second,
            // incommensurate scale controls their visibility on long walls.
            float chipped=smoothstep(.215,.73,veil.b+.18*veil.a)*wear;
            mineral*=1.+(.172-.662*chipped)*surface11.a;
            slope11*=1.-.74*surface11.a*(1.-chipped);
            if(kind==4.){
              float u=vMapUv.x*9.;
              float flute=(1.-smoothstep(.06,.136,abs(fract(u)-.5)))*(1.-smoothstep(.05,.52,fwidth(u)));
              mineral=mix(.99,mineral,.23)*(1.-.41*flute);
              slope11*=.19;
              rough11=.608+.104*veil.a;
            }else if(kind==5.){
              float v=vMapUv.y*18.;
              float joint=(1.-smoothstep(.015,.106,fract(v)))*(1.-smoothstep(.02,.35,fwidth(v)));
              mineral*=.906+.23*veil.g-.41*joint;
              rough11=.726+.174*veil.b;
            }else if(kind==6.){
              // Exposed brick follows the same courses as unfinished houses.
              float flake=smoothstep(.774,.847,loss+.036*surface11.a);
              float rim=smoothstep(.725,.787,loss)*(1.-flake);
              vec4 under=texture(layers11,vec3(coord11,1.));
              vec3 base=mix(vec3(.21,.195,.176),vec3(.412,.162,.103),under.a);
              colour11=mix(mix(colour11,vec3(.449,.387,.311),rim*.72),base,flake);
              slope11=mix(slope11,(under.rg-.5)*2.,flake);
              mineral=mix(mineral,1.6*under.b,flake)*(1.-.12*rim);
            }
          }
          colour11*=vec3(fading,fading+.029*dirt,fading-.124*dirt);
          colour11*=1.-moss*vec3(.257,.189,.326);
          colour11+=vec3(.305,.285,.232)*salt;
          // The asymmetric and stable irregularities are in the wall's own UVs.
          // Only facade fragments close enough to resolve aggregate need this fetch.
          if(grainWeight19>.001){
            vec4 chip=textureGrad(grain19,uv19,dx19,dy19);
            float relief19=grainWeight19*(kind==4.?.19:(kind==3.?.38:.77+.45*wear));
            slope11+=(chip.rg-.5)*relief19*.59;
            mineral*=1.+(chip.b-.48)*relief19*.85;
            rough11=clamp(rough11+(chip.a-.5)*.19*grainWeight19,.36,.98);
          }
          float damp19=rainFilm19*(.17+.5*moisture+.32*streak+.07*veil.a);
          colour11*=1.-damp19*vec3(.224,.201,.178);
          rough11=max(.33,rough11-.23*damp19);
          // Thin contact band under the eave and dirt splash at ground level.
          mineral*=1.-.18*(1.-smoothstep(.012,.10+.09*veil.g,rise))-.17*(1.-smoothstep(.0,.18,y));
          mineral*=.84+.16*smoothstep(0.,.20+.18*seed,rise);
        }
        diffuseColor.rgb=colour11*max(.16,mineral);
      `)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough11;')
      .replace('#include <normal_fragment_maps>',`
        normal=normalize(tbn*vec3(slope11,1.));
      `)
  }
}
