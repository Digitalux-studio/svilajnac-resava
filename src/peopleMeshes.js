import * as T from 'three'
import {gunzipSync} from 'fflate'
import bin from '../assets/people.bin'
import atlas from '../assets/people.webp'
import {bindRig,animateRig,handMorph,jointCount,fitSoles} from './peopleRig.js'
import {performancePose,handSockets} from './peopleGestures.js'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {fitSling} from './peopleSling.js'
import {sculptPerson} from './peopleAnatomy.js'
import {applyPortraits,portraitMap,identity,irisTone,eyesColor} from './peoplePortrait.js'
import {fitCap} from './peopleCap.js'
import {fabric,surfaceCommon,surfaceColor,surfaceNormal} from './peopleSurface.js'

import {shared} from './graphics.js'
import {softShadows,shadowColumns} from './peopleShadow.js'
import {reactionPose} from './reaction26.js'
const columns=jointCount*4+6+shadowColumns,close=[3.8,6,8],medium=[11,17,23]
// One entry per outfit. These are linear dye multipliers, not sRGB.
const colors=[
  // Hair tone, jacket, trousers, shoes.
  [1,1,1,        1,1,1,        1,1,1,       1,1,1],
  [1.06,.92,.76, .91,.72,.34,   .75,.81,.86, .98,.89,.84],
  [.64,.51,.43,   .85,.81,.79,   .8,.88,.76,  1,1,1],
  [1.12,.83,.75,  1.33,.74,.82,  .68,.71,.88, 1,1,1],
  [1,1,1,         .98,.9,.84,    .54,.61,.65, 1,1,1],
  [1.93,1,.88,    .56,1.47,2.41, .92,.77,.8,  .69,.52,.49],
  [.49,.58,.74,   .91,1,1.53,    .81,.95,1.29, .4,.43,.54],
  [.83,.69,.63,   .68,1.19,1.21, .64,.56,.52, .88,.8,.77],
  [1.89,.99,.63,  2.47,.69,.41,  .96,.84,.78, .44,.44,.51],
  [2.59,1.47,.94, .74,.12,.074,  .85,.69,.53, .54,.55,.59],
  [2.11,1.86,1.55,1.54,.66,.58,  .53,.51,.47, 1,1,1],
  [3.1,1.32,.77,  .58,1.31,1.42, 1.89,1.04,.75,1,1,1],
  [2,1.38,.97,    .11,.25,.34,   1.13,.91,.73, .65,.62,.53],
  [.85,.77,.64,   .97,1.35,1.14, .52,.54,.6,  .4,.44,.51],
  [1.24,.86,.64,  1.5,1.23,1.09, 1.5,1.23,1.09,.71,.57,.52],
  [.28,.151,.081, 2.01,1.55,1.21, .68,.67,.59, 1,1,1],
  [.6,.54,.49,    1.55,1.63,1.39, .54,.51,.49, .84,.86,.95],
  [.54,.5,.47,    .059,.24,.285,  1.46,1.12,.86,1,1,1],
  [1,1.14,1.29,   .31,.55,.85,    .93,.71,.65,1.3,1.1,1],
  [1.53,1.17,.98, .73,.74,1.52,   .45,.39,.39,.65,.61,.58],
  [.52,.49,.47,    .29,.14,.115,   .46,.52,.56, 1,1,1],
  [3.33,1.94,.98, 1.35,.84,.49,   1,1,1,       1,1,1],
  [.61,.39,.31,   .5,.95,1.53,    .53,.74,1.2, .26,.26,.26],
  [.107,.068,.045,.49,.37,.56,    .84,.89,.93, 1,1,1],
  [.17,.154,.14,  .53,.91,1.72,   .38,.37,.42, 1.32,1.29,1.21]
]
const spectacles=new Set([1,6,8,10,13,15,20,22])
const whiskers=[.42,0,.19,0,.09,0,0,0,.11,0,.65,0,.55,0,.18,0,.2,0,.28,0,.22,0,.36,0,.51]
const wardrobe=colors.map((tones,i)=>{
  const row=new Float32Array(20)
  for(let j=0;j<4;j++)row.set(tones.slice(3*j,3*j+3),4*j)
  // The 24 recurring residents have stable undertones, even when a
  // different outfit reuses a base body and the same skin atlas.
  const tone=[.89,.962,.769,1.062,.931,.915,.871,1.029,
    1.081,.768,.974,.83,.785,1.072,1.013,.831,.781,1.014,
    1.096,.987,1.046,.847,1.091,.966,.952][i]
  row.set([tone,tone**1.37,tone**1.62,whiskers[i]],16)
  row[3]=spectacles.has(i)?1:0
  return row
})
// Reuse the two casual meshes with sneakers. One skinning program and the
// same LOD instances serve adults and children, even when standing together.
const kids=wardrobe.map((adult,i)=>{
  const row=adult.slice()
  row[3]=row[19]=0
  const dye=[
    [.046,.36,.42],[.78,.166,.093],[.82,.39,.035],[.22,.161,.486],
    [.115,.263,.639],[.551,.067,.186],[.093,.346,.167],[.41,.165,.054]
  ][i%8]
  row.set(dye,4)
  row.set([.77,.78,.85],8)
  row.set([.86,.89,.94],12)
  return row
})
// Older neighbours have their own colour grade, glasses and a greying
// hairline. face.a above 1 selects years of weathering in the skin shader.
function mature(look,age,coat,trousers,glasses){
  const row=wardrobe[look].slice()
  row.set([1,1,1,+glasses]);row.set(coat,4);row.set(trousers,8);row[19]=1+age
  return row
}
const radomir=mature(2,.93,[1.98,2.08,1.74],[.73,.65,.54],true)
const dusan=mature(2,.713,[.71,1.36,2.45],[.79,.64,.56],false)
const vuk=mature(6,.365,[1.41,1.39,1.43],[.92,.91,.89],true)
function readModels(){
  const data=gunzipSync(bin)
  let cursor=data.indexOf(10)+1
  const metadata=JSON.parse(new TextDecoder().decode(data.subarray(0,cursor-1)))
  function take(type,n){
    const start=cursor
    cursor+=n*type.BYTES_PER_ELEMENT
    return new type(data.buffer.slice(data.byteOffset+start,data.byteOffset+cursor))
  }
  const result=metadata.map(({sole,pivots,n,indices})=>{
    const raw=take(Int16Array,3*n)
    const position=Float32Array.from(raw,v=>v/30000)
    const attributes={
      position:new T.BufferAttribute(position,3),
      uv:new T.BufferAttribute(take(Uint16Array,n*2),2,true),
      normal:new T.BufferAttribute(take(Int8Array,n*3),3,true),
      role:new T.BufferAttribute(take(Uint8Array,n*2),2),
      boneId:new T.BufferAttribute(take(Uint8Array,n*4),4),
      boneWt:new T.BufferAttribute(take(Uint8Array,n*4),4,true)
    }
    return {rig:bindRig(pivots,sole),lods:indices.map(size=>{
      const g=new T.BufferGeometry()
      for(let k in attributes)g.setAttribute(k,attributes[k])
      g.setIndex(new T.BufferAttribute(take(Uint16Array,size),1))
      return g
    })}
  })
  result.forEach(sculptPerson)
  fitSling(result[8].lods[0])
  fitCap(result[1]);fitCap(result[4])
  for(const {rig,lods} of result){
    fitSoles(rig,lods[0].attributes)
    const grip=handMorph(rig,lods[0].attributes)
    for(const g of lods)g.setAttribute('grip',grip)
  }
  applyPortraits(result)
  return result
}
let sharedAtlas
function shaderMaterial(poses,employee){
  const map=sharedAtlas??=new T.TextureLoader().load(atlas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshStandardMaterial({map,roughness:.78,metalness:0,side:T.DoubleSide})
  if(employee)material.customProgramCacheKey=()=>'shop-workwear-27'
  material.onBeforeCompile=shader=>{
    shader.uniforms.characterPoses={value:poses}
    shader.uniforms.portraitField={value:portraitMap()}
    shader.uniforms.fibre={value:fabric()}
    shader.uniforms.crowdDusk=employee?{value:0}:shared.twilight
    shader.vertexShader=`
      uniform highp sampler2D characterPoses;
      attribute vec2 presence;
      attribute vec4 boneId,boneWt;
      attribute vec3 grip;
      attribute vec2 role;
      varying vec4 vSurface, vLocal;
      varying float vOpacity;
      mat4 fetchBone(float id){
        ivec2 at=ivec2(int(id)*4,int(presence.x));
        return mat4(texelFetch(characterPoses,at,0),
          texelFetch(characterPoses,at+ivec2(1,0),0),
          texelFetch(characterPoses,at+ivec2(2,0),0),
          texelFetch(characterPoses,at+ivec2(3,0),0));
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat4 skin=boneWt.x*fetchBone(boneId.x);
      if (boneWt.y>0.) skin+=boneWt.y*fetchBone(boneId.y);
      if (boneWt.z>0.) skin+=boneWt.z*fetchBone(boneId.z);
      if (boneWt.w>0.) skin+=boneWt.w*fetchBone(boneId.w);
      vec4 act=texelFetch(characterPoses,ivec2(${jointCount*4+5},int(presence.x)),0);
      if(act.w>0.&&role.x==9.){
        float shirt=(1.-smoothstep(.118,.155,abs(position.x)))*smoothstep(.043,.108,position.z)
          *(1.-smoothstep(.05,.128,abs(position.y-.354)));
        vec3 panel=normalize(vec3(5.36*position.x,.086,1.));
        objectNormal=normalize(mix(objectNormal,panel,shirt*.843));
      }
      vec3 feature=vec3(position.x,position.y-texelFetch(characterPoses,ivec2(${jointCount*4+1},int(presence.x)),0).a,position.z-texelFetch(characterPoses,ivec2(${jointCount*4+2},int(presence.x)),0).a);
      if(act.w>0.&&(role.x==0.||role.x==8.)&&feature.y>-.131){
        // Soften the cheekbone planes, keeping the mouth and eyes sharp.
        float x=abs(feature.x);
        float cheek=smoothstep(.014,.031,x)*(1.-smoothstep(.059,.076,x));
        float midface=smoothstep(-.045,.001,feature.z)*(1.-smoothstep(.019,.055,abs(feature.y+.047)));
        vec3 rounded=normalize(vec3(12.7*feature.x,5.6*(feature.y+.028),.82));
        objectNormal=normalize(mix(objectNormal,rounded,.54*midface*cheek));
        objectNormal.z+=.18*midface*(1.-smoothstep(.013,.021,x));
      }
      objectNormal=mat3(skin)*objectNormal;
    `).replace('#include <begin_vertex>',`
      int zone=int(role.x);
      vec4 tones=texelFetch(characterPoses,ivec2(${jointCount*4},int(presence.x)),0);
      vec3 localPose=position;
      // A shared morph key, encoded only on head vertices, transforms
      // the eyes, lashes, skin, hair and glasses together in bind space.
      if(feature.y>-.178){
        float variant=mod(abs(tones.w)-1.,3.)-1.;
        localPose+=grip*(.0001*variant*(act.w>0.?.47:1.));
      }
      vec4 face=texelFetch(characterPoses,ivec2(${jointCount*4+4},int(presence.x)),0);
      if(zone==0&&feature.y<=-.178)localPose+=grip*.001*(position.x>0.?act.x:texelFetch(characterPoses,ivec2(${jointCount*4+3},int(presence.x)),0).a);
      if(zone==0&&(boneId.x==11.||boneId.x==18.)){
        float sleeve=1.-smoothstep(.215,.281,abs(position.x));
        localPose-=normal*.013*sleeve;
      }
      // Procedural smile, cheek lift and brow response in bind-space metres.
      // Move the matching brow cards with the skin on all LODs.
      if((zone==8||zone==6||zone==0)&&feature.y>-.139&&feature.z>-.043){
        vec3 p=feature;
        float x=abs(p.x);
        float lips=p.y+(zone==8?.070:.062);
        float mouth=1.-smoothstep(.18,1.,length(vec2((x-.024)*37.,lips*42.)));
        float cheek=1.-smoothstep(.2,1.,length(vec2((x-.041)*31.,(p.y+.034)*37.)));
        float brow=1.-smoothstep(.36,1.,length(vec2((x-.03)*28.,(p.y-.019)*65.)));
        float corner=mouth*(.32+.68*smoothstep(.006,.024,x));
        float tuck=cheek*smoothstep(.018,.036,x);
        localPose.y+=act.y*(corner*.0069+cheek*.0037)+act.z*brow*.0044*(1.+.126*sign(p.x));
        localPose.x+=sign(p.x)*act.y*mouth*.0042;
        localPose.z+=act.y*(tuck*.0031-corner*.0021);
        float age=max(0.,face.a-1.);
        localPose.y-=age*(.0036*cheek+.0019*brow+.0015*mouth);
        localPose.z+=age*(.0021*cheek-.0023*mouth);
      }
      if(act.w>0.) {
        // Scale about the eye line. Leave the mouth and ears full,
        // taper the jaw gradually and reduce the bridge of the nose.
        if(feature.y>-.193){
          float x=abs(feature.x),y=feature.y;
          float neck=smoothstep(-.193,-.115,y);
          float front=smoothstep(-.068,.006,feature.z);
          float jaw=neck*(1.-smoothstep(-.111,-.027,y));
          float pad=1.-smoothstep(.008,.052,abs(y+.047));
          float side=smoothstep(.013,.041,x);
          float button=(1.-smoothstep(.008,.021,x))*(1.-smoothstep(.008,.031,abs(y+.028)));
          localPose.x*=1.-jaw*(.017+.059*side)+.016*pad;
          localPose.y+=neck*max(0.,-y-.006)*.121;
          localPose.z+=front*(.0046*side*pad-.007*jaw-.0051*button);
          vec2 socket=vec2(x-.03,y);
          float magnify=.161*(1.-smoothstep(.013,.032,length(socket)))*front;
          localPose.xy+=socket*vec2(sign(feature.x),1.)*magnify;
          localPose.y+=front*(1.-smoothstep(.018,.041,x))*smoothstep(.005,.014,y)*
            (1.-smoothstep(.017,.034,y))*.0019;
        }
        if(zone==9||zone==10){
          float body=1.-smoothstep(.154,.213,abs(position.x));
          float waist=1.-smoothstep(.034,.198,abs(position.y-.209));
          localPose.x*=1.+(zone==9?.179:.053)*body*waist;
          localPose.z*=1.+.031*body*waist;
          localPose.z-=.012*body*(1.-smoothstep(.016,.066,abs(position.y-.353)))*smoothstep(.049,.132,position.z);
          // Taper the adult shoulder width while keeping the sleeve
          // openings aligned with the underlying upper arm.
          localPose+=.005*normal;
        }
        if(zone==9||zone==10||zone==0){
          float shoulder=smoothstep(.089,.193,abs(position.x))*(1.-smoothstep(.226,.337,abs(position.x)));
          localPose.x*=1.-.051*shoulder;
        }
        if(zone==3){
          float loose=.209*smoothstep(.117,.385,-position.y)*(1.-smoothstep(.641,.74,-position.y));
          float centre=.103-.096*position.y;
          localPose.x*=1.-.082*smoothstep(-.392,-.029,position.y);
          localPose.x+=sign(position.x)*loose*(abs(position.x)-centre);
          localPose.z+=loose*(position.z-.015);
        }
      }
      if(zone==1&&face.a>1.){
        float age=face.a-1.;
        float recede=age*smoothstep(-.048,.026,feature.z)*(1.-smoothstep(.017,.093,feature.y));
        localPose.y+=recede*(.019+.163*abs(feature.x));
        localPose.z-=.014*recede;
        localPose.x*=1.-.071*age;
      }
      vec3 transformed=(skin*vec4(localPose,1.)).xyz;
      int slot=(zone==0||zone==8)?4:((zone>=9)?1:zone-1);

      if (zone==7 && tones.w<0.) transformed=vec3(0.);
      if (zone>=18 && act.w<.99) transformed=vec3(0.);
      vLocal=vec4(feature,face.a-act.w);
      vec3 dye=vec3(1.);
      if(slot==4)dye=face.rgb;
      else if(slot==0)dye=tones.rgb;
      else if(slot<4&&zone!=11&&(zone<13||zone>=18))
        dye=texelFetch(characterPoses,ivec2(${jointCount*4}+slot,int(presence.x)),0).rgb;
      ${irisTone}
      float cavity=role.y/255.;
      if(zone==1){
        // Hair cannot share a triangle with skin. Store a smooth boundary
        // weight beside a constant grey-hair bucket, with no new varying.
        vLocal.w=cavity+2.*floor(.5+8.*max(0.,face.a-1.));
        cavity=.89;
      }
      if(act.w>0.&&zone==9)cavity=mix(cavity,.94,.66);
      vSurface=vec4(dye*cavity,role.x);
      vOpacity=presence.y;
    `)
    shader.fragmentShader=surfaceCommon+'uniform float crowdDusk; varying vec4 vSurface,vLocal; varying float vOpacity;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // Perspective interpolation can return e.g. 1.9999999 for a
        // constant garment index. Quantise the material id once so the
        // original atlas cannot leak through clothing, eyes or frames.
        vec4 vTone=vec4(vSurface.rgb,floor(vSurface.a+.5));
        if (vTone.w==1. && diffuseColor.a < .32) discard;
        if (vTone.w==6.) {
          if(diffuseColor.a<.41)discard;
          float brow=smoothstep(.008,.014,vLocal.y);
          float fleck=vViewPosition.z<3.45?texture2D(fibre,vec2(vLocal.x-1.4*vLocal.y,vLocal.y)*9.).g:.5;
          vec3 shade=vec3(.032,.017,.011)+.18*diffuseColor.rgb;
          if(vLocal.w<0.)shade+=vec3(.127,.071,.044);
          else shade+=vec3(.124,.116,.101)*max(0.,vLocal.w-1.);
          float margin=(1.-smoothstep(.39,.87,diffuseColor.a))+.25*(1.-brow);
          shade=mix(vec3(.054,.031,.022)+.065*diffuseColor.rgb,shade,max(.24,brow));
          shade+=brow*vec3(.018,.011,.007);
          diffuseColor.rgb=shade*(.61+.84*fleck)+vec3(.129,.064,.033)*margin;
        }
        ${eyesColor}
        if(vOpacity<.999){
          float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(grain>vOpacity)discard;
        }
        if(vTone.w==7.) diffuseColor.rgb=vec3(.017,.013,.012);
        if(vTone.w==8. && vLocal.w>0.) {
          vec3 p=vLocal.xyz;
          float x=abs(p.x);
          float edge=-.069+.049*smoothstep(.022,.068,x);
          float lateral=smoothstep(-.063,-.023,p.z)*(1.-smoothstep(.058,.074,x));
          float jaw=1.-smoothstep(edge-.019,edge+.01,p.y);
          float upperLip=(1.-smoothstep(.019,.032,x))*(1.-smoothstep(-.057,-.043,p.y));
          float lips=smoothstep(.82,1.69,length(vec2(x/.026,(p.y+.066)/.011)));
          vec4 bristle=vViewPosition.z<3.45?texture2D(fibre,mat2(1.,-.27,.37,1.)*p.xy*9.3):vec4(.5);
          float grain=bristle.r-.5;
          float age=max(0.,vLocal.w-1.);
          float growth=vLocal.w>1. ? .14+.47*age : vLocal.w;
          float density=.93+.72*grain+.41*(bristle.g-.5);
          float beard=clamp(lateral*max(jaw,.77*upperLip)*lips*density*growth,0.,.87);
          vec3 hair=mix(vec3(.038,.027,.023),vec3(.317,.291,.264)*(1.+.89*grain),age);
          diffuseColor.rgb=mix(diffuseColor.rgb,hair,beard);
        }
        if(vLocal.w<0. && (vTone.w==0.||vTone.w==8.) && vLocal.y>-.14) {
          float warm=1.-smoothstep(.013,.046,length(vec2(abs(vLocal.x)-.042,vLocal.y+.038)));
          float face=smoothstep(-.038,.009,vLocal.z);
          float lips=1.-smoothstep(.82,1.4,length(vec2(vLocal.x/.026,(vLocal.y+.063)/.014)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.655,.382,.253),.18*face*(1.-lips));
          diffuseColor.rgb*=1.+face*(warm*vec3(.106,-.069,-.087)+lips*vec3(.036,-.064,-.049));

          if(vLocal.w<-.99)diffuseColor.rgb*=1.-.31*face*smoothstep(-.018,.036,vLocal.y);
        }
        if(vTone.w==9. || vTone.w==10.) {
          // Raglan cotton, with the cuffs and hem picked out in contrasting rib.
          float dark=vTone.w==9.? .228: .84;
          float bands=vTone.w==9.? smoothstep(.006,.009,abs(vLocal.y+.51)) : 1.;
          diffuseColor.rgb=vec3(dark*mix(.66,1.,bands));
          if(vLocal.w<0.) {
            // Contrast sleeve bands, chest stripe, stitched round crest.
            float d=abs(vLocal.y+.291);
            float chest=1.-smoothstep(.142,.203,abs(vLocal.x));
            float hem=thread(abs(vLocal.x)-.244,.009);
            float stripe=chest*(1.-smoothstep(.013,.017,d));
            vec2 q=vLocal.xy-vec2(.072,-.291);
            float badge=(1.-smoothstep(.022,.024,length(q)))*step(-.079,vLocal.z);
            float emblem=thread(length(q)-.018,.002)+thread(abs(q.x)-.008+.79*q.y,.002);
            diffuseColor.rgb=vec3(.73+.23*stripe-.49*hem-.18*chest*thread(d-.022,.002));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.081+.813*emblem),badge);
          }
        }
        if(vTone.w==11.) diffuseColor.rgb=vec3(.67,.675,.68)*(.87+.12*diffuseColor.r);
        if(vTone.w==12.) {
          float denim=dot(diffuseColor.rgb,vec3(.22,.68,.1));
          diffuseColor.rgb=vec3(denim);
        }
        ${surfaceColor}
        if(zone!=5.)diffuseColor.rgb*=vTone.rgb;
        ${employee?employee.fabric:''}
        diffuseColor.a=1.;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(vTone.w==0. || vTone.w==8.) roughnessFactor=.64-.153*shine;
        if(zone==1.) roughnessFactor=.673-.172*shine;
        if(zone==16.) roughnessFactor=.29;
        if(zone==17.) roughnessFactor=.49;
        if(vTone.w==7.) roughnessFactor=.29;
        if(vTone.w==5.) roughnessFactor=.271;
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${surfaceNormal}
      `).replace('#include <opaque_fragment>',`
        // A soft sky reflection along the weave and hair line. In the
        // building shadows a warm bounce from the pavement lifts skin.
        if(zone>=12. || zone==1. || zone==8. || zone==0. || zone==3. || zone==2.){
          vec3 luma=vec3(.213,.715,.072);
          float lit=dot(outgoingLight,luma)/max(dot(diffuseColor.rgb,luma),.008);
          float shade=1.-smoothstep(.2,.88,lit);
          float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
          float sky=clamp(.66+.35*normal.y-.19*normal.x,.18,1.);
          float soft=1.-.56*crowdDusk;
          float rim=edge*edge*edge*sky*soft;
          if(zone>=12.||zone==3.||zone==2.){
            outgoingLight+=diffuseColor.rgb*shade*sky*.43*soft;
            outgoingLight+=vec3(.068,.078,.105)*rim;
          }else if(vTone.w==1.){
            outgoingLight+=vec3(.069,.063,.059)*rim*(1.+shine);
            float sheen=1.-smoothstep(.062,.488,abs(normal.y-.613+.132*normal.x));
            float anisotropy=.014+.015*shine;
            outgoingLight+=vec3(.91,.942,1.)*sheen*anisotropy*soft;
            outgoingLight+=diffuseColor.rgb*.16*shade*sky*soft;
          }else{
            outgoingLight+=vec3(1.,.77,.68)*diffuseColor.rgb*shade*sky*.27*soft;
            // Broad warm wrap where direct illumination would otherwise
            // turn the far cheek and chin grey. Ears admit a little light.
            outgoingLight+=vec3(.115,.046,.027)*rim;
            outgoingLight+=diffuseColor.rgb*vec3(.137,.062,.033)*soft*shade*(1.-.64*sky);
            if(vLocal.y>-.144){
              float ear=smoothstep(.067,.086,abs(vLocal.x))*(1.-smoothstep(.013,.057,abs(vLocal.y+.017)));
              float warmth=clamp(.42+.51*normal.y,.021,.887);
              outgoingLight+=vec3(.092,.056,.047)*diffuseColor.rgb*warmth*soft;
              outgoingLight+=vec3(.089,.024,.014)*ear*soft;
            }
          }
        }
        #include <opaque_fragment>
      `)
    if(employee)employee.tailor(shader,sharedModels[employee.model].rig.p[6])
  }
  return material
}
let sharedModels
const grade={x:0,z:0}
function pavement(x,z){return ground(x,z)+rise(x,z)}
function groundTilt(slot){
  if(slot.inside28||slot.seated||slot.board||slot.d>12)return null
  const {x,z,yaw}=slot
  const a=.25*Math.cos(yaw),b=.25*Math.sin(yaw)
  grade.x=2*(pavement(x+a,z-b)-pavement(x-a,z+b))
  grade.z=2*(pavement(x+b,z+a)-pavement(x-b,z-a))
  return grade
}
export function peopleBatches(scene,hero=false,employee=null,stairs=false){
  const single=hero||!!employee,capacity=single?1:32
  const pixels=new Float32Array(columns*capacity*4)
  const poses=new T.DataTexture(pixels,columns,capacity,T.RGBAFormat,T.FloatType)
  const material=shaderMaterial(poses,employee)
  const shadows=softShadows(scene,poses,columns,hero,!!employee,stairs)
  sharedModels??=readModels()
  const models=(single?[sharedModels[hero?8:employee.model]]:sharedModels.slice(0,8)).map(model=>({...model}))
  const batches=[]
  for(const model of models)model.meshes=model.lods.slice(0,single?1:3).map((base,lod)=>{
    // Vertex/index streams stay shared across scenes. Per-frame instance
    // attributes and the dynamic bounds belong to just this crowd.
    const geometry=new T.BufferGeometry()
    for(const k in base.attributes)geometry.setAttribute(k,base.attributes[k])
    geometry.setIndex(base.index)
    // The packed spectacles form a contiguous suffix before the optional
    // cap. Exclude their triangles when nobody in this batch wears them.
    const body=geometry.userData
    body.glassesEnd=Math.min(base.index.count,base.drawRange.count)
    body.baseCount=body.glassesEnd
    while(body.baseCount>0&&base.attributes.role.getX(base.index.getX(body.baseCount-1))===7)
      body.baseCount-=3
    geometry.setAttribute('presence',new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage))
    const m=new T.InstancedMesh(geometry,material,capacity)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.name=employee?'Za pultom · '+employee.name:(hero?'Igrač · ':'Prolaznici · ')+(lod+1)
    m.count=0;m.visible=false;m.receiveShadow=true;m.castShadow=false
    m.boundingSphere=new T.Sphere()
    batches.push(m);scene.add(m)
    return m
  })
  const transform=new T.Object3D()
  const bound=new T.Sphere(new T.Vector3(),1.22)
  let row
  return {
    rig:models[0].rig,
    dispose(){
      // The city owns the atlas and shared base streams. Release just
      // this visit's VAO, instance attributes, pose texture and material.
      shadows.dispose()
      for(const mesh of batches){
        const g=mesh.geometry
        mesh.removeFromParent()
        mesh.dispose()
        g.setIndex(null)
        for(const key in g.attributes)if(key!=='presence')g.deleteAttribute(key)
        g.dispose()
      }
      material.dispose();poses.dispose()
    },
    start(){
      for(const mesh of batches){
        mesh.count=0;mesh.visible=false
        mesh.geometry.drawRange.count=mesh.geometry.userData.baseCount
      }
      shadows.start()
      row=0
    },
    emit(slot,y,time,q){
      if(row>=capacity)return
      const look=slot.look??slot.id%24,child=!hero&&slot.child
      const senior=!hero&&!child&&(slot.action==='feed'&&look===14?radomir:
        slot.action==='photo'?(look===2?dusan:look===6?vuk:null):null)
      const model=models[child?(look%2?1:4):senior===radomir?2:look%models.length]
      const lod=single||slot.d<close[q]?0:slot.d<medium[q]?1:2
      const mesh=model.meshes[lod],index=mesh.count++
      const capped=child&&look%4<2
      const colors=slot.uniform12||senior||(child?kids:wardrobe)[hero?24:look%24]
      if(capped)mesh.geometry.drawRange.count=Infinity
      else if(colors[3])mesh.geometry.drawRange.count=Math.max(mesh.geometry.drawRange.count,mesh.geometry.userData.glassesEnd)
      const scale=employee?employee.scale:hero?1.012:child?(look%2?.746:.689)+.013*(look%4):senior===radomir?.966:.971+(look%2?.033:0)+.011*((look*3+2)%7)
      const offset=row*columns*4
      transform.position.set(slot.x,y,slot.z)
      transform.rotation.y=slot.yaw
      transform.scale.set(scale*(employee?employee.width:child?.945:.973+.016*(look%5)),scale,scale)
      if(slot.step28)slot.step28.scaleX=transform.scale.x
      transform.updateMatrix()
      mesh.setMatrixAt(index,transform.matrix)
      bound.center.set(slot.x,y+.87,slot.z)
      bound.radius=slot.down26>=0?2.05:1.22
      if(index===0)mesh.boundingSphere.copy(bound)
      else mesh.boundingSphere.union(bound)
      mesh.geometry.attributes.presence.setXY(index,row,slot.alpha)
      const grip=Math.min(1,.225+.118*(slot.motion||0)+.61*(slot.run||0)+
        .204*(slot.board||0)+.064*Math.sin(time*1.91+slot.id))
      const act=performancePose(slot,time,scale,grip)
      const pose=animateRig(model.rig,slot,time,scale,pixels,offset,act,employee?null:groundTilt(slot))
      if(slot.down26>=0||slot.hit26>=0&&slot.hit26<.51)reactionPose(slot,model.rig,pose,pixels,offset)
      if(slot.action&&!employee)handSockets(slot,model.rig,pose,transform.matrix)
      if(slot.pose12)slot.pose12(model.rig,pose,transform.matrix)
      shadows.emit(model.rig,pose,transform.matrix,slot,row,q)
      const dyeOffset=offset+jointCount*16
      pixels.set(colors,dyeOffset)
      pixels[dyeOffset+3]=identity(hero?24:look%24,colors[3])
      pixels[dyeOffset+7]=model.rig.p[6].y
      pixels[dyeOffset+11]=model.rig.p[6].z
      pixels[dyeOffset+15]=act.right.grip
      pixels[dyeOffset+20]=act.left.grip
      pixels[dyeOffset+21]=act.smile
      pixels[dyeOffset+22]=act.brow
      pixels[dyeOffset+23]=child?(capped?1:.5):0
      row++
    },
    finish(){
      shadows.finish()
      if(row)poses.needsUpdate=true
      for(let mesh of batches)if(mesh.count){
        mesh.visible=true
        const presence=mesh.geometry.attributes.presence
        presence.clearUpdateRanges();presence.addUpdateRange(0,mesh.count*2)
        mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
        mesh.instanceMatrix.needsUpdate=presence.needsUpdate=true
      }
    }
  }
}
