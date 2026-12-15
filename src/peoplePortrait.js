// Identity variation on the existing shared skeletons. See people10-bake.cjs.
// The full atlas and vertex keys are inflated once. Only the 2D material and
// the pre-existing vertex attributes remain live during play.
import * as T from 'three'
import {gunzipSync} from 'fflate'
import blob from '../assets/people12-skin.bin'
let portrait
export function applyPortraits(models){
  const bytes=gunzipSync(blob),size=768*432*4
  portrait=new T.DataTexture(bytes.slice(0,size),768,432)
  portrait.generateMipmaps=true
  portrait.magFilter=T.LinearFilter
  portrait.minFilter=T.LinearMipmapLinearFilter
  portrait.needsUpdate=true
  const signed=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length)
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  let cursor=size
  for(const [style,{lods}] of models.entries()){
    const {grip,role}=lods[0].attributes
    const n=view.getUint32(cursor,true)
    cursor+=4
    if(n>grip.count)throw Error('Nepodudaranje modela i maske za lica')
    for(let i=0;i<n;i++,cursor+=4){
      if(role.getX(i)===1){
        // Hair cards carry their distance to the fringe in the cavity byte.
        role.setY(i,bytes[cursor+3])
      }else if(bytes[cursor+3]){
        role.setY(i,Math.round(role.getY(i)*(1-bytes[cursor+3]/255)))
      }
      // Preserve hand data. The face key is measured in tenths of a mm.
      if(bytes[cursor]||bytes[cursor+1]||bytes[cursor+2])
        grip.setXYZ(i,signed[cursor],signed[cursor+1],signed[cursor+2])
    }
    // Retain the glasses suffix and optional cap after the body, so its
    // draw range still ends at the right index for every wardrobe.
    for(let lod=style===5?0:1;lod<3;lod++){
      const g=lods[lod],amount=view.getUint32(cursor,true)
      cursor+=4
      const hair=new Uint16Array(bytes.buffer,bytes.byteOffset+cursor,amount)
      cursor+=2*amount
      const old=g.index.array
      const stream=new Uint16Array(old.length+amount)
      stream.set(hair)
      const before=g.drawRange.count
      let write=amount
      for(let i=0;i<old.length;i+=3){
        if(role.getX(old[i])!==1){
          stream[write++]=old[i]
          stream[write++]=old[i+1]
          stream[write++]=old[i+2]
        }
        if(i+3===before)g.setDrawRange(0,write)
      }
      g.setIndex(new T.BufferAttribute(stream.slice(0,write),1))
    }
  }
  if(cursor!==bytes.length)throw Error('Format podataka za lica')
}
export const portraitMap=()=>portrait

// Signed packing in the existing spectacle flag. Neither the size of the
// bone texture nor the number of instance attributes and draw calls grows.
const eyes=[0,1,3,2, 4,0,1,3, 2,4,0,1, 1,2,4,0, 3,0,1,4, 2,3,0,1, 1]
const profiles=[1,1,0,2, 0,1,1,1, 0,2,2,1, 1,2,2,0, 2,0,1,0, 2,0,0,2, 1]
export function identity(i,frames){
  return (frames?1:-1)*(1+profiles[i]+3*eyes[i])
}
export const irisTone=`
  // Melanin varies independently of the hairstyle or the outfit dye.
  if(zone==5){
    float iris=floor((abs(tones.w)-1.)/3.);
    dye=iris<.5?vec3(.105,.045,.019):iris<1.5?vec3(.185,.103,.044):
         iris<2.5?vec3(.109,.138,.085):iris<3.5?vec3(.124,.185,.216):vec3(.171,.193,.157);
  }
`
export const eyesColor=`
  if(vTone.w==5. && vViewPosition.z<5.6){
    // Each triangular island in the source eye atlas has a separate
    // iris centre. The pupil follows the gaze bones, not the screen.
    vec2 px=vec2(mod(vMapUv.x*2048.-1411.,160.),(1.-vMapUv.y)*2048.-1571.);
    vec2 irisUv=(px-(px.x<77.?vec2(45.,92.):vec2(108.7,38.24)))*vec2(.0667,.0673);
    float radius=length(irisUv);
    float age=max(0.,vLocal.w-1.);
    float width=clamp(.51*fwidth(radius),.042,.37);
    float pupil=.388+.123*crowdDusk-.044*age;
    float radial=1.-smoothstep(1.-width,1.+width,radius);
    float upper=1.-smoothstep(-.004,.0048,vLocal.y);
    float behind=smoothstep(.49,1.7,radius);
    float detail=1.-smoothstep(.049,.33,width);
    vec2 strand=irisUv/max(.18,radius);
    // A low bias keeps the coarse iris structure without a crawling
    // single-pixel pattern at nose-to-camera distance.
    vec4 fibres=texture2D(fibre,.191*strand+irisUv*.021,-1.1);
    float spokes=(fibres.r-.5)*.91+(fibres.g-.5)*1.25+(fibres.b-.5)*1.174;
    vec3 iris=vTone.rgb*(.841+detail*.581*spokes);
    iris*=1.+.276*irisUv.y;
    float collar=1.-smoothstep(.027,.226,abs(radius-.535-.041*fibres.g));
    iris=mix(iris,vec3(.184,.084,.018),.48*collar);
    iris*=.25+.75*(1.-smoothstep(.763,1.,radius));
    iris=mix(vec3(.0018,.0023,.0035),iris,smoothstep(pupil-width,pupil+width,radius));
    vec3 sclera=mix(vec3(.365,.34,.316),vec3(.269,.183,.165),behind);
    sclera*=1.-.279*smoothstep(1.,2.36,radius);
    vec3 eye=mix(sclera,iris,radial)*(.31+.685*upper);
    // Soft upper reflection of sky and windows, with an asymmetric glint.
    // Reflection is constrained to the cornea and rolled off at distance.
    float veil=1.-smoothstep(-.42,.19,irisUv.y+.167*irisUv.x);
    vec2 glint=(irisUv-vec2(-.243,-.281))*vec2(1.,1.43);
    float core=1.-smoothstep(.031,.129+width*.62,length(glint));
    float windowLight=1.-smoothstep(.024,.232,length(irisUv-vec2(.375,-.355)));
    float sun=(1.-.77*crowdDusk)*radial;
    eye+=sun*(vec3(.017,.022,.036)*veil+vec3(1.24,1.28,1.31)*(.47+.53*detail)*(core+.161*windowLight));
    diffuseColor.rgb=mix(eye,diffuseColor.rgb,smoothstep(3.37,5.6,vViewPosition.z));
  }
`
