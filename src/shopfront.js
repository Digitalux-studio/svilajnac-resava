import * as T from 'three'
import {shared} from './graphics.js'
import {prepareSigns,postWidth} from './shopstyle.js'
import displayURL from '../assets/shop-display.webp'
import outsideURL from '../assets/shop6-streets.webp'
import addresses6 from './outlets.json'
import {extraDetails,decoratePane} from './shop6-details.js'
import {display19,portal19} from './shop19.js'
import depthURL from '../assets/shop4-depth.webp'

// Each streamed chunk has a single opaque trim batch and one glass batch.
// No per-shop update, planar capture, local light or transparent pass.
function trimMaterial(map){
  const m=new T.MeshLambertMaterial({map,vertexColors:true})
  m.name='Fasade lokala'
  m.onBeforeCompile=q=>{
    q.uniforms.dusk=shared.twilight
    q.uniforms.printRows={value:map.userData.printRows}
    q.vertexShader='attribute float lightGain, pigment; varying float glow; varying vec3 coating;\n'+q.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
       glow=lightGain;
       coating=pigment<0.?vec3(pigment):pow(mod(floor(pigment/vec3(65536.,256.,1.)),256.)/255.,vec3(2.2));`)
    q.fragmentShader='uniform float dusk,printRows; varying float glow; varying vec3 coating;\n'+q.fragmentShader.replace(
      '#include <color_fragment>',`
      if(coating.r<0.){
        diffuseColor.rgb*=vColor.rgb;
      }else{
        // Ink coverage is independent of the frame colour. Reconstruct the
        // bevel on close signs, falling back to filtered coverage at distance.
        vec3 marks=diffuseColor.rgb;
        float a=max(marks.r,max(marks.g,marks.b));
        float edge=sqrt(a);
        float fw=clamp(fwidth(edge)*.645,.102,.467);
        float stroke=smoothstep(.484-fw,.484+fw,edge);
        vec2 pix=fwidth(vMapUv)*2048.;
        float small=smoothstep(.76,1.86,max(pix.x,pix.y));
        stroke=mix(stroke,a,small);
        vec3 ink=marks.g>marks.r?vec3(.98,.675,.06):marks.b>marks.r?vec3(.94,.045,.261):vColor.rgb;
        float rim=clamp(dFdy(edge)*.67-dFdx(edge)*.19,-.24,.24)*(1.-small);
        float band=fract(vMapUv.y*printRows);
        float shine=max(0.,1.-abs(band-.765)*1.38);
        shine*=shine; shine*=shine;
        vec3 coat=coating*(.75+.236*smoothstep(.04,.49,band)+.107*shine)+vec3(.001+.006*shine);
        // Thin recessed edges keep letters readable against pale fasciae.
        float neck=(1.-small)*max(.0,4.*stroke*(1.-stroke));
        diffuseColor.rgb=mix(coat*(1.-.41*neck),ink*(1.+rim),stroke);
      }`
    ).replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance+=diffuseColor.rgb*glow*(.32+1.15*dusk);
       if(coating.r< -1.5||coating.r>=0.){
         // Soft sky / opposite roof line reflected in the lacquer or trim.
         vec3 ray=reflect(-normalize(vViewPosition),normal);
         float elevation=dot(ray,viewMatrix[1].xyz);
         float sky=smoothstep(-.11,.24,elevation);
         float gleam=max(0.,1.-abs(elevation-.143)*5.1);
         float finish=coating.r<0.?.036:.021;
         totalEmissiveRadiance+=vec3(.76,.88,1.)*(.108+sky*.67+gleam*gleam*.73)*finish*(1.-.66*dusk);
       }`)
  }
  m.customProgramCacheKey=()=>'svl-shops-metal-19'
  return m
}

function windowMaterial(goods,depthArt,streetArt){
  return new T.ShaderMaterial({
    name:'Izlozi · dubina prostorije', fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),goods:{value:goods},depthArt:{value:depthArt},streetArt:{value:streetArt},streetGain:{value:1},dusk:shared.twilight,sunDir:shared.sun},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec2 front;
      attribute vec2 sizeM;
      attribute vec4 layers;
      attribute vec4 section;
      varying vec3 toEye;
      varying vec2 st,roomSize,facing;
      varying vec4 params, store;
      void main(){
        st=uv; roomSize=sizeM; params=layers; facing=front; store=section;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        toEye=cameraPosition-p;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform sampler2D goods, depthArt, streetArt;
      uniform float streetGain;
      uniform float dusk;
      uniform vec3 sunDir;
      varying vec3 toEye;
      varying vec2 st,roomSize,facing;
      varying vec4 params, store;
      vec4 art(float index,vec2 coord){
        vec2 cell=vec2(mod(index,6.),5.-floor(index/6.));
        vec2 t=(cell+.012+.976*clamp(coord,0.,1.))/6.;
        return texture2D(goods,t,-.37);
      }
      vec4 stages(float index,vec2 st){
        vec2 cell=vec2(mod(index,4.),3.-floor(index/4.));
        vec2 t=(cell+.014+.972*clamp(st,0.,1.))*.25;
        vec4 color=texture2D(depthArt,t,-.31);
        vec2 band=smoothstep(vec2(-.001),vec2(.012),min(st,1.-st));
        color.a*=band.x*band.y;
        return color;
      }
      vec2 tile(vec2 p){return vec2(fract(p.x),clamp(p.y,0.,1.));}
      // Three variants of the dining room. Distances live on the wall hit
      // by the ray, so the arch and sconces continue across window joints.
      vec3 dining(float kind,vec2 uv,vec3 stock,float detail){
        bool lounge=kind==52.;
        bool rustic=kind==53.;
        float span=rustic?2.57:1.84;
        float u=abs(fract(uv.x/span)-.5)*span;
        float y=uv.y;
        vec3 wood=vec3(.168,.085,.046);
        vec3 wall=lounge?vec3(.231,.366,.389):rustic?vec3(.745,.344,.163):vec3(.652,.483,.298);
        // A plaster arch at Trajko. Dark timber panels under the windows.
        if(rustic){
          float edge=length(vec2(u,max(0.,y-1.77)));
          wall=mix(stock*.68,wall,smoothstep(.79,.827,edge));
          wall*=1.-.315*(1.-smoothstep(.012,.047,abs(edge-.865)));
        }else{
          float frame=smoothstep(.735,.763,u);
          if(!lounge)wall=mix(stock*.65,wall,frame);
          else wall*=.86+.32*smoothstep(1.,2.46,y);
          wall=mix(wall,wood,.63*frame);
        }
        float panel=smoothstep(.453,.49,abs(fract(uv.x*5.)-.5))*detail;
        wall=mix(wood*(1.-.45*panel),wall,smoothstep(.72,.77,y));
        if(abs(y-.784)<.028)wall=vec3(.382,.227,.11);
        // Brass wall light and the warm diffuse patch on the plaster.
        vec2 light=vec2((u-span*.5)*1.42,y-1.92);
        float falloff=max(0.,1.-dot(light,light)*2.3);
        float lampEdge=max(abs(light.x),abs(light.y)*.56);
        float shade=1.-smoothstep(.066,.096,lampEdge);
        wall*=.54+.46*smoothstep(.098,.118,lampEdge);
        wall+=vec3(1.,.657,.32)*(.36*falloff*falloff+2.38*shade);
        return wall;
      }
      void main(){
        // Rays in shop space hit the floor, ceiling, rear wall or foreground racks.
        vec3 eye=normalize(toEye);
        vec2 right=vec2(facing.y,-facing.x);
        float co=clamp(dot(eye.xz,facing),.03,1.);
        vec2 slope=-vec2(dot(eye.xz,right),eye.y)/co;
        float item=floor(params.x+.5);
        float rear=floor(params.y+.5);
        float k=params.z;
        vec2 localPos=st*roomSize;
        vec2 p=localPos+store.xy;
        vec2 footprint=fwidth(p);
        float closePane=1.-smoothstep(.012,.072,max(footprint.x,footprint.y));
        float dist=2.7+1.24*k;
        float h=roomSize.y+store.y+.35;
        vec2 travel=mix(p,vec2(store.z,h)-p,step(vec2(0.),slope))/max(abs(slope),vec2(.0001));
        float xn=travel.x,yn=travel.y;
        float rayDepth=min(dist,min(yn,xn));
        vec2 hit=p+slope*rayDepth;
        bool side=xn<dist;
        vec2 wall=tile(vec2((side?xn:hit.x)*.32+k,hit.y/h));
        if(rear==21.){
          // A single back door per office instead of a clipped or repeated
          // doorway in every pane. Side walls pick up the counter section.
          float u=side?.59+.36*xn/dist:.34+(hit.x-store.z*.43)/max(3.65,store.z*.65);
          wall.x=clamp(u,.036,.952);
          // The office cell contains a skirting shadow below the door.
          // Match the bottom of the door and cabinet to the tiled floor.
          wall.y=.091+.909*wall.y;
        }
        // 52-54 are procedural sets sharing the bar texture at 20, never
        // additional atlas coordinates or foreground display indices.
        vec3 room=art(rear>=52.?20.:rear,wall).rgb;
        // Continuously lit room across adjacent panes. A shop has a single
        // ceiling grid. Its tint, lamp shape and spacing belong to its use.
        bool shop=rear==18.||rear==19.||rear==21.;
        vec3 lampColor=shop?vec3(.99,1.,1.04):vec3(1.12,.882,.631);
        if(yn<min(xn,dist)){
          vec2 xy=vec2(hit.x,yn);
          vec2 grid=shop?vec2(.51,.65):vec2(.61,.57);
          vec2 bulb=abs(fract(xy*grid+vec2(.31*k,0.))-.5);
          float spot=dot(bulb,bulb);
          if(slope.y<0.){
            vec2 edge=abs(fract(xy*1.85)-.5);
            float seam=smoothstep(.464,.5,max(edge.x,edge.y))*closePane;
            room=mix(vec3(.224,.204,.176),vec3(.187,.211,.225),k)*(.86-.31*seam);
            room+=vec3(.12,.127,.13)*max(0.,.9-yn*.35);
            // Soft pools of light and the dark set-back under the front counter.
            room+=lampColor*(.080*max(0.,1.-spot*4.));
            room*=.61+.39*smoothstep(.0,.42,yn);
            float inset=min(dist-yn,min(hit.x,store.z-hit.x));
            room*=.48+.52*smoothstep(.0,.87,inset);
          }else{
            float fixture=shop?1.-smoothstep(.039,.070,max(bulb.x,bulb.y*.29)):1.-smoothstep(.0006,.004,spot);
            float halo=max(0.,1.-spot*8.);
            room=vec3(.12,.111,.108)+lampColor*(.13*halo*halo+2.6*mix(.009,fixture,closePane));
          }
          room*=vec3(.51,.5,.468);
        }else{
          if(rear>=52.)room=dining(rear,vec2(side?xn:hit.x,hit.y),room,closePane);
          // Non-repeating floor / ceiling reveals and light falloff across
          // the stock wall. No second depth buffer or reflection pass.
          float reveal=min(min(hit.y,h-hit.y),side?dist-xn:min(hit.x,store.z-hit.x));
          float enclosure=.61+.39*smoothstep(.0,.41,reveal);
          room*=vec3(.478,.468,.44)*enclosure*(side?.68:1.);
        }
        float depth=.23+.16*k;
        vec2 rack=(localPos+slope*depth)/roomSize;
        rack.x=.5+(rack.x-.5)*min(1.,1.22*roomSize.x/roomSize.y);
        if(store.w<0.)rack.x=1.-rack.x;
        if(item>=36.){
          float index=item-36.;
          vec2 pos=localPos+slope*depth;
          if(index<4.){
            // Two figures at different depths, with garment proportions
            // fixed in metres irrespective of the width of the bay.
            float dir=store.w>.5?-1.:1.;
            float dx=roomSize.x>1.39?min(.403,roomSize.x*.217)*dir:0.;
            if(roomSize.x>1.39){
              vec2 back=localPos+slope*(.684+.163*k);
              vec2 rel=vec2((back.x-roomSize.x*.5+dx)/.843+.5,back.y/1.961);
              vec4 other=stages(mod(index+1.+floor(k*2.),4.),rel);
              room=mix(room,other.rgb*vec3(.755,.72,.694),other.a);
            }
            vec2 nearFig=vec2((pos.x-roomSize.x*.5-dx)/.878+.5,pos.y/1.993);
            vec4 figure=stages(index,nearFig);
            room*=.55+.45*smoothstep(.0,.104,pos.y);
            room=mix(room,figure.rgb*vec3(1.09,1.,.92),figure.a);
          }else{
            float height=index==9.?2.253:index==10.?2.21:index==14.?2.294:2.56;
            float ratio=(index==9.||index==10.||index==14.)?2.648:2.114;
            vec2 uv=vec2((pos.x-roomSize.x*.5)/min(ratio,roomSize.x)+.5,pos.y/min(roomSize.y,height));
            if(index==15.)uv.y=pos.y/roomSize.y;
            vec4 stock=stages(index,uv);
            float edge=smoothstep(.0,.139,min(uv.x,1.-uv.x));
            float falloff=(.82+.18*edge)*(.71+.29*smoothstep(.0,.146,uv.y));
            room=mix(room,stock.rgb*vec3(.956,.92,.873)*falloff,stock.a);
          }
        }else if(item>=0.){
          vec4 stock=art(item,rack);
          vec2 visible=smoothstep(vec2(-.004),vec2(.008),min(rack,1.-rack));
          float falloff=.75+.25*smoothstep(0.,.32,min(rack.x,1.-rack.x));
          float shade=.65+.35*smoothstep(0.,.18,rack.y);
          vec3 bulb=mix(vec3(1.,.94,.84),vec3(.89,.94,1.),k);
          room=mix(room,stock.rgb*bulb*falloff*shade*1.134,stock.a*visible.x*visible.y);
          if(item==13.)room=stock.rgb*.56;
        }
        if(item< -1.5)room=room*.065+vec3(.006,.007,.011);
        // Individual lamp pools across a shop. Use continuous shop-space
        // coordinates, never the camera or a clock as the phase.
        float pool=fract((p.x+k*1.45)*.51)-.5;
        float lit=1.-smoothstep(.04,.48,abs(pool));
        float lamp=lit*smoothstep(.52,2.4,p.y);
        room*=mix(vec3(.733,.77,.789),vec3(1.232,1.123,1.009),dusk)*(.867+.27*lamp+.11*k);
        room+=vec3(.034,.025,.014)*lamp*lamp;
        vec2 outer=min(localPos,roomSize-localPos);
        float edgeDist=min(outer.x,outer.y);
        room*=.69+.31*smoothstep(0.,.135,edgeDist);
        if(abs(store.w)>1.5){
          // Satin privacy film fixed in metres across the dental practice.
          float strip=1.-smoothstep(.32,.335,abs(p.y-1.12));
          strip+=1.-smoothstep(.011,.019,abs(p.y-1.488));
          room=mix(room,vec3(.425,.55,.525)*(.88+.12*lit),strip*.86);
        }
        // One prefiltered, static look-out through each unit, baked in the game.
        // Project the reflected ray onto the street opposite. Same local space
        // across adjacent panes and both LODs, including the entrance.
        float idx=floor(params.w+.5);
        // The distant reflection bends slightly at the gasket. Keep the ray
        // in metres and the same atlas cell for glazing and the door.
        float gasket=1.-smoothstep(.0,.114,edgeDist);
        vec2 bow=(st-.5)*gasket*(.014+.014*k)*closePane;
        vec2 beam=slope+(p-vec2(store.z*.5,1.62))*.067+bow;
        vec2 radius=vec2(1.73617,.68);
        vec2 angle=beam/radius;
        vec2 centre=vec2(mod(idx,16.)*128.+64.,998.5-51.*floor(idx*.0625));
        vec2 streetUV=(centre+vec2(-60.,23.5)*clamp(angle,-1.,1.))/vec2(2048.,1024.);
        vec3 block=textureLod(streetArt,streetUV,0.).rgb;
        vec3 env=mix(vec3(.23,.204,.165),vec3(.313,.441,.576),smoothstep(-.1,.55,angle.y));
        float boundary=max(abs(angle.x),abs(angle.y));
        float fade=(1.-smoothstep(.82,1.045,boundary))*(1.-smoothstep(900.,5184.,dot(toEye,toEye)))*streetGain;
        // Fade subpixel features at oblique angles before the un-mipped
        // atlas aliases. Never sample a neighbouring shop's reflection.
        vec2 texelSpan=fwidth(slope+p*.067)*vec2(60.,23.5)/radius;
        fade*=1.-smoothstep(1.23,4.2,max(texelSpan.x,texelSpan.y));
        vec3 reflected=mix(env*.74,block,fade);
        reflected*=mix(vec3(.94,1.,1.017),vec3(.47,.4,.47),dusk);
        float f=1.-co;
        // Deeper blue at grazing incidence, brighter open-sky reflections
        // high in the glass, less spill onto the foot of the display.
        float fres=.185+.150*smoothstep(.44,2.32,p.y)+.56*f*f;
        if(item< -1.5)fres*=.67;
        // Foot of the glass and the transom are sheltered by the reveal.
        room*=.72+.28*smoothstep(.0,.36,min(outer.y,outer.x+.14));
        float thin=(1.-smoothstep(.012,.043,edgeDist))*closePane;
        float lip=smoothstep(.006,.022,edgeDist)*thin;
        vec3 glint=vec3(.003,.006,.008)*(.94-.4*dusk)+vec3(.072,.114,.122)*lip;
        // Broad reflection of the actual sun. The baked horizon shelters
        // glass facing a dark neighbour and the top reveal shades the sun.
        vec3 ray=vec3(facing.x,0.,facing.y)*(2.*co)-eye;
        float spec=smoothstep(.979,1.,dot(sunDir,ray));
        float sky=mix(.84,smoothstep(.058,.30,block.g),fade);
        glint+=vec3(1.,.832,.642)*spec*spec*sky*(.21-.11*dusk)*streetGain;
        vec3 tint=mix(room,reflected*vec3(.89,.971,1.07),fres)+glint;
        // The top sits in shadow under the soffit. The glass by the rubber
        // seal absorbs red light along the longer path at grazing angles.
        tint*=1.-vec3(.32,.19,.23)*(gasket*closePane+f*.36);
        tint*=.80+.20*smoothstep(.014,.244,roomSize.y-localPos.y);
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
}

const white=0xffffff, dark=0x272426, black=0x18191c, steel=0xaaa8a0, warm=0xffe1a7
const {abs,min,max,round,ceil,cos,sin,PI}=Math
function batch(glass=false){
  const pos=[],uv=[],index=[],data=glass?{front:[],sizeM:[],layers:[],section:[]}:{color:[],lightGain:[],pigment:[]}
  const lots27=[]
  let x,y,z,co,sn,width
  const color=new T.Color()
  function locate(s){
    x=s.x;y=s.y??.09;z=s.z;width=s.w
    co=cos(s.a);sn=sin(s.a)
  }
  function point(u,v,d){
    pos.push(x+u*co+d*sn,y+v,z-u*sn+d*co)
  }
  function face(a,b,c,d,tint,rect,light=0){
    const i=pos.length/3
    index.push(i,i+1,i+2,i,i+2,i+3)
    point(...a);point(...b);point(...c);point(...d)
    const [u,v,r,t]=rect
    uv.push(u,v,r,v,r,t,u,t)
    color.set(rect.ink??tint)
    for(let k=0;k<4;k++){
      data.color.push(color.r,color.g,color.b);data.lightGain.push(light);data.pigment.push(rect.base??-1)
    }
  }
  function pane(x0,y0,z0,w,h,product,back,seed,variant,flags=1){
    if(w<.01||h<.01)return
    const i=pos.length/3
    index.push(i,i+1,i+2,i,i+2,i+3)
    point(x0,y0,z0);point(x0+w,y0,z0);point(x0+w,y0+h,z0);point(x0,y0+h,z0)
    uv.push(0,0,1,0,1,1,0,1)
    for(let k=0;k<4;k++){
      data.front.push(sn,co);data.sizeM.push(w,h);data.layers.push(product,back,seed,variant)
      data.section.push(x0+width*.5,y0,width,flags)
    }
  }
  function end27(key){
    if(pos.length&&lots27[lots27.length-1]!==pos.length)lots27.push(key,pos.length)
  }
  function attach(group,material,cast){
    if(!index.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    for(const [key,list] of Object.entries(data))g.setAttribute(key,new T.Float32BufferAttribute(list,list.length*3/pos.length))
    g.setIndex(index);g.userData.lots27=lots27
    if(!glass)g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.name=material.name;mesh.castShadow=cast;mesh.receiveShadow=!glass
    group.add(mesh)
  }
  return {locate,face,pane,attach,end27}
}

// Side bays here face a cafe table or the adjacent wall. Keep the original
// opening width and place it in the clear central bay on both detail levels.
const centralBay=new Set(['mara-restoran','studio-milanovic-line','drink-store-8812729162','biser'])
function fixture(s,o,art,solid,glass,lod){
  const hi=lod>=2,w=s.w,h=s.h??3.45,left=-w*.5,right=w*.5
  if(!(w>.7&&h>1.6))return
  solid.locate(s);glass.locate(s)
  const {face}=solid
  const {base,frame,wall,key,name,arch,awning,closed,retail}=o
  const shade=o.food?0x513a2b:0x575353
  const signHeight=min(h*(o.fresh?.37:.27),o.fresh?1.23:arch?.52:o.vib?.81:retail?.107:o.lilly?.72:name?.58+(key%5)*.038:.4+(key%6)*.039)
  const top=h-signHeight
  const margin=postWidth(s)
  const fieldL=left+margin, fieldR=right-margin
  const sill=o.detail==='divine'?.086:o.food?.2+(key%3)*.10:o.vib?.075:retail?.105:o.g==='club'?.07:.1+.047*((key>>>3)%5)
  const joinery=retail||o.vib||o.g==='club'?.062:.051+(key%3)*.01
  const two=o.vib||retail||w>9.8||w>5.9&&key%5===3
  const doorWidth=min(two?1.89:1.02,w*.53)
  const range=fieldR-fieldL-doorWidth
  const center=o.vib||arch||o.lilly||retail||w>9||o.star||o.planet||o.fresh||w>=4.25&&key%3===2||centralBay.has(s.id)
  const door=center?0:(key%2?-range:range)/2
  const d0=door-doorWidth/2,d1=door+doorWidth/2
  const awningZ=o.fixedAwning?1.65:1.02+.12*(key%3)
  function plane(u,y,v,du,dy,col,tex=art.blank,gain=0){
    if(du<.001||dy<.001)return
    face([u,y,v],[u+du,y,v],[u+du,y+dy,v],[u,y+dy,v],col,tex,gain)
  }
  function box(u,y,v,du,dy,dv,col,tex=art.blank,gain=0,back=false,through=false){
    if(du<.001||dy<.001||dv<.001)return
    const r=u+du,t=y+dy,b=v+dv
    const p=[u,y,v],q=[r,y,v],j=[r,t,v],k=[u,t,v],a=[u,y,b],e=[r,y,b],f=[r,t,b],g=[u,t,b]
    face(a,e,f,g,col,tex,gain)
    face(p,a,g,k,col,art.blank)
    face(e,q,j,f,col,art.blank)
    if(!through){
      face(g,f,j,k,col,art.blank)
      face(p,q,e,a,col,art.blank)
    }
    if(back)face(q,p,k,j,col,art.blank)
  }
  // Full-height mullions run from a closed sill to the soffit. Their
  // horizontal caps are buried and never visible from the street.
  function upright(u,y,z,w,h,depth,color,tex=art.mullion){
    if(hi)box(u,y,z,w,h,depth,color,tex,0,false,true)
    else plane(u,y,z+depth,w,h,color,tex)
  }
  // Far meshes retain sill, glass, name and silhouette but no small fixtures.
  const beam=(u,y,v,du,dy,dv,col,tex=art.blank,gain=0)=>{
    if(hi)box(u,y,v,du,dy,dv,col,tex,gain)
    else plane(u,y,v+dv,du,dy,col,tex,gain)
  }
  function strip(u,y,z,len,height,color){
    if(hi)plane(u,y,z,len,height,color)
  }

  // Reveal, posts, kickplates and fascia.
  plane(left,0,.017,w,h,shade,art.stone)
  // A continuous stone riser seals the gap below a level doorway on a slope.
  plane(left,-.181,.129,w,.189,shade,art.sill)
  const cladding=o.finish==='metal'?art.panel:o.food&&key%3===2&&!arch?art.wood:retail||o.lilly?art.panel:art.stone
  for(let u of [left,fieldR]){
    beam(u,.007,.028,margin,h-.007,.15,wall,cladding)
    if(hi)box(u,.004,.031,margin,.1,.159,shade,art.sill)
  }
  const transom=retail||!name&&!awning&&key%3===1
  // Combine the underside moulding with the fascia in the middle ring.
  // Maintain coverage and all lettering, as well as the original film UVs.
  const seam=(!hi&&!o.local&&!transom) ? .054 : 0
  if(retail){
    const edge=0x2e3033
    beam(left,top,.051,w,signHeight,.172,edge,art.trim)
    if(hi){
      // Short black reveal directly under the glazed head. The tall projection
      // and main signs are shared with the retail park's upper wall.
      box(left,top+.012,.167,w,.074,.425,edge)
      plane(left,top+.067,.595,w,.017,steel,art.aluminium)
      const n=round(w/1.66)
      for(let j=0;j<n;j++){
        const x=left+w*(j+.5)/n
        face([x-.076,top+.008,.314],[x+.076,top+.008,.314],[x+.076,top+.008,.466],[x-.076,top+.008,.466],white,art.spot,.93)
      }
    }
  }else if(transom){
    const n=ceil(w/1.28)
    beam(fieldL,top,.05,fieldR-fieldL,signHeight,.11,retail?0x505051:frame)
    for(let i=0;i<n;i++){
      const step=(fieldR-fieldL)/n
      plane(fieldL+step*i+.035,top+.037,.166,step-.07,signHeight-.08,white,art.glaze)
    }
  }else{
    const color=name?base:awning?wall:key%3===0?base:wall
    const p=arch||o.star?wall:color
    beam(left+.012,top-seam,.025,w-.024,signHeight-.01+seam,.173,p,!name?key%2?art.panel:art.wood:arch?art.stone:art.trim,.035)
    if(o.fresh){
      beam(left,h-.118,.032,w,.114,.219,0xbb405c)
      for(const x of [left+.015,right-.17])beam(x,.004,.095,.155,h-.008,.159,0xc64262)
    }
    if(o.tag&&!o.planet){
      const shrink=o.vib?.956:o.star?.81:o.fresh?.865:.92
      const span=o.vib?w*.79:min(w-.3,max(2.16,signHeight*(o.name.length>16?10.1:o.name.length>10?7.7:6.2)))
      const centerSign=o.g==='club'&&w>15?w*.24:0
      const sy=top+signHeight*(1-shrink)/2
      if(hi){
        const dx=centerSign-span/2,dy=signHeight*shrink
        box(dx-.013,sy-.009,.193,span+.026,dy+.018,.035,base)
        plane(dx,sy-.012,.233,span,.013,steel,art.aluminium)
        plane(dx,sy+dy-.002,.234,span,.011,shade,art.aluminium)
      }
      plane(centerSign-span/2,sy,.232,span,signHeight*shrink,white,o.tag,arch?1.15:.65)
      if(o.lilly&&!o.local){
        for(const x of [left+.095,right-.095-signHeight*.88])plane(x,top+signHeight*.06,.219,signHeight*.88,signHeight*.88,white,art.cross,.5)
      }
      if(o.g==='club'&&w>15&&!o.planet)plane(-centerSign-span/2,top+signHeight*(1-shrink)/2,.201,span,signHeight*shrink,white,o.tag,.36)
    }
  }
  if(!seam)beam(left,top-.054,.036,w,.054,.185,arch?wall:frame)
  strip(left,top-.014,.224,w,.008,steel)
  if(hi){
    box(left+.005,h-.044,.035,w-.01,.044,.192,shade)
    if(!name&&!transom&&!awning){
      const n=ceil(w/1.75)
      for(let i=1;i<n;i++)plane(left+i*w/n,top,.201,.014,signHeight-.033,shade)
      plane(left,top+.077,.201,w,.025,shade)
    }
  }
  const roomPhase=(key%971)/971, reflected=o.streetIndex??0
  let serial=o.park?0:key%o.display.length
  function glazing(x0,x1){
    const width=x1-x0
    if(width<.08)return
    // A window must not change its number of bays or merchandise with LOD.
    const n=max(1,round(width/(arch?2.58:o.park?1.422:retail?1.83:o.g==='phones'?2.16:1.76+key%4*.13)))
    const dx=width/n
    for(let i=0;i<n;i++){
      const item=closed?13:o.display[serial++%o.display.length]
      const x=x0+i*dx
      // The sign mirrors the stock artwork, absolute value selects the film.
      const flags=(item!==34&&serial%2?-1:1)*(o.badge==='tooth'?2:1)
      glass.pane(x,sill,.109,dx,top-sill,item,o.room,roomPhase,reflected,flags)
      if(hi&&i>0){
        upright(x-joinery/2,sill,.103,joinery,top-sill,.052,frame)
        plane(x-joinery*.30,sill,.156,.007,top-sill,retail?0x747a80:steel)
      }
      if(!hi&&i>0)plane(x-joinery/2,sill,.155,joinery,top-sill,frame,art.mullion)
      if(o.local)decoratePane(o,art,plane,x,dx,sill,top,i,n)
      if(o.detail)display19({o,art,plane,face,box,x,dx,sill,top,i,n,item,hi,leftSide:x1===d0})
      // Exactly one plate, in the wider bay next to the entrance. The
      // door and sightline to the address plate remain clear at all LODs.
      const endBay=d0-fieldL>=fieldR-d1?x1===d0&&i===n-1:x0===d1&&i===0
      if(endBay&&dx>.66&&o.badge){
        const size=min(dx*.64,o.badge==='learner'?.49:o.badge==='tooth'?.421:.317)
        const u=x+(x1===d0?dx-size-.104:.104)
        const y=o.badge==='tooth'?1.122-size*.5:1.587-size*.5
        plane(u,y,.124,size,size,white,art[o.badge],.31)
      }
      if(!o.local&&name&&o.kind==='bakery'&&dx>.85){
        if(endBay)plane(x+.099,1.36,.125,.344,.344,white,art.bread,.19)
        if(hi)plane(x+.022,.954,.121,dx-.044,.031,white,art.gilt,.16)
      }
      if(!o.local&&name&&o.kind==='butcher'){
        plane(x+.022,sill+.03,.12,dx-.044,.358,base,art.trim,.12)
        if(hi)plane(x+.022,sill+.404,.121,dx-.044,.023,o.ink)
      }
      if(!o.local&&name&&o.kind==='bureau_de_change'&&o.style!=='exchange'&&endBay&&dx>.81){
        plane(x+.064,1.182,.126,.484,.483,white,art.fx,.25)
        plane(x+.035,sill,.118,dx-.07,.799,frame,art.panel)
        plane(x+.035,sill+.797,.124,dx-.07,.047,steel,art.aluminium)
      }
      if(o.badge==='scissors'||o.badge==='diamond'){
        plane(x+.015,sill+.085,.116,dx-.03,.036,white,art.gilt,.12)
      }
      if(o.badge==='learner'){
        plane(x+.022,.996,.116,dx-.044,.049,base,art.trim)
        plane(x+.022,1.049,.117,dx-.044,.016,o.ink,art.blank)
      }
      if(!hi&&!o.local)continue
      if(o.star&&!o.local&&i===0&&dx>.85&&(x0===d1||d1===fieldR)){
        const size=min(dx*.65,.94)
        plane(x+dx/2-size/2,top*.593-size/2,.157,size,size,white,art.star,.12)
      }
      if(o.planet){
        if((i===1||i===n-2)&&i%3!==0)plane(x+dx*.5-.29,.265,.123,.58,.58,white,art.orbit,.18)
        plane(x+.022,top-.327,.123,dx-.044,.018,0x9d884d)
        plane(x+.022,top-.083,.123,dx-.044,.014,0xddcca1)
      }
      if(o.lilly&&!o.local&&dx>.65){
        plane(x+.033,sill+.02,.116,dx-.066,.69,white,art.lilly,.16)
      }
      if(retail||o.g==='phones'||o.kind==='bank'){
        const level=retail?.952:1.05
        plane(x+.008,level,.117,dx-.016,retail?.081:.042,base,art.blank,.24)
        plane(x+.008,level+(retail?.09:.061),.117,dx-.016,.017,white)
      }
      if(o.park){
        box(x,2.634,.109,dx,.062,.045,frame)
        plane(x,2.691,.155,dx,.007,0x8c8b8b)
        if(i===0&&o.rx){
          const size=min(.363,dx*.38)
          plane(x+dx/2-size/2,2.115,.119,size,size,white,art.cross,.5)
        }
      }else if(o.gallery){
        plane(x+dx-.328,1.749,.123,.251,.251,white,art.petals,.104)
      }
      if(o.style==='exchange'&&dx>1.15&&hi){
        // A counter hatch with a small rate board, omitting made-up rates.
        box(x,.046,.119,dx,.884,.043,0x777372,art.panel)
        box(x,.924,.093,dx,.064,.184,steel,art.aluminium)
        const ux=x+.647
        box(x+.074,1.177,.124,.514,.548,.032,black)
        plane(x+.084,1.189,.159,.494,.523,white,art.fx,.276)
        for(let t=0;t<2;t++)box(ux+t*.694,.963,.115,.035,.549,.068,steel,art.mullion)
        box(ux,1.472,.113,.71,.042,.073,steel,art.aluminium)
        box(ux+.141,.941,.207,.412,.033,.125,0x828483,art.aluminium)
      }
      if(item===13||o.lilly||!name||dx<.8)continue
      if(i===0&&(x0===fieldL||d0===fieldL)){
        const ad=o.g==='phones'?art.phone:o.g==='pharmacy'?art.poster:o.g==='cafe'||o.g==='food'?art.menu:null
        if(ad&&!o.coffee&&!retail&&item<36)plane(x+dx*.137,1.25,.121,.393,.535,white,ad,.23)
      }
    }
    beam(x0,.002,.03,width,sill,.131,wall,art.sill)
    if(hi){
      // Fold the sill cap towards the street with a visible drip edge.
      // Five quads, like the old box. The arris catches sky highlights.
      const line=(y,v)=>[[x0,sill+y,v],[x1,sill+y,v]]
      const [a,b]=line(-.04,.146),[c,d]=line(-.04,.199)
      const [e,f]=line(-.001,.199),[g,j]=line(.01,.146)
      face(c,d,f,e,frame,art.trim)
      face(e,f,j,g,frame,art.aluminium)
      face(a,c,e,g,frame,art.blank)
      face(d,b,j,f,frame,art.blank)
      face(a,b,d,c,shade,art.blank)
      plane(x0,sill+.018,.117,width,.02,black)
      if(!arch&&!retail&&((key>>>3)%4===1&&o.g!=='shoes'&&o.g!=='style'||o.g==='club'||o.vib))box(x0,top-.42,.107,width,.045,.044,frame)
      if(!arch&&o.g==='club')box(x0,1.11,.108,width,.036,.043,frame)
    }
  }
  glazing(fieldL,d0)
  glazing(d1,fieldR)
  glass.pane(d0,.03,.071,doorWidth,top-.03,closed?13:o.g==='club'?-2:-1,o.room,roomPhase,reflected)
  const doorTop=min(top-.054,2.235)
  for(let x of [d0,d1]){
    upright(x-.041,0,.037,.082,top,.129,frame)
    strip(x-.03,.15,.17,.008,top-.22,retail?0x747a80:steel)
  }
  if(hi){
    if(retail){
      box(d0,2.634,.109,doorWidth,.062,.045,frame)
      box(d0,2.212,.089,doorWidth,.172,.148,frame,art.trim)
      plane(door-.19,2.238,.239,.38,.059,black,art.cat)
      plane(door-.027,2.258,.242,.019,.011,0x8debc0,art.blank,1.664)
      for(let t of [-1,1]){
        plane(door+t*.447-.369,1.041,.078,.738,.11,base,art.blank,.132)
        if(o.tag)plane(door+t*.447-.207,1.053,.081,.414,.087,white,o.tag,.287)
      }
    }
    box(d0,.006,.036,doorWidth,.075,.149,steel,art.aluminium)
    box(d0,doorTop-.048,.059,doorWidth,.049,.082,frame)
    if(two)upright(door-.029,.069,.065,.058,doorTop-.066,.075,frame,art.blank)
    for(let k=0;k<(two?2:1);k++){
      const x=two?door+(k?.12:-.12):key%2?d1-.149:d0+.117
      for(let y of [.89,1.35])box(x,y,.078,.028,.025,.11,steel)
      box(x-.004,.856,.172,.038,.56,.033,steel,art.mullion,.06,true)
      strip(x,.877,.209,.008,.51,white)
    }
    const labelX=two?door+.31:d0+doorWidth*.39
    if(name){
      plane(labelX,1.35,.084,.173,.242,white,art.tags,.14)
      plane(labelX,1.289,.084,.173,.051,white,art.cards,.14)
    }
    plane(d0+.02,.075,.09,doorWidth-.04,.078,frame,art.trim)
    plane(d0+.023,.155,.087,doorWidth-.046,.009,steel,art.aluminium)
    if(o.detail)portal19({o,art,plane,box,d0,d1,door,top,fieldL,fieldR})
    for(let x of [fieldL,fieldR]){
      upright(x-joinery/2,sill,.092,joinery,top-sill,.062,frame,art.blank)
      strip(x-joinery*.37,sill,.156,.005,top-sill,steel)
    }
    // Downlights and a thin concealed LED strip beneath the sign.
    const lamps=min(8,max(1,round(w/2.03)))
    for(let i=0;i<lamps;i++)plane(left+w*(i+.5)/lamps-.083,top-.06,.222,.166,.021,warm,art.blank,1.95)
    plane(fieldL,top-.094,.119,fieldR-fieldL,.009,0xffe7ba,art.blank,.655)
    if((o.kind==='atm'||/^aik ?bank/i.test(name))&&w>4.5){
      const x=d0-fieldL>1.36?fieldL+.13:fieldR-1.13
      box(x,0,.122,1.01,top-.096,.109,wall,art.panel)
      box(x+.074,.32,.231,.862,1.41,.071,base,art.trim)
      box(x+.106,.838,.301,.798,.641,.027,0x81888a)
      plane(x+.115,.862,.329,.78,.592,white,art.atm,.39)
      box(x+.055,1.685,.221,.897,.085,.18,base)
      plane(x+.182,1.67,.37,.646,.012,0xe3f5f7,art.blank,.85)
    }
    if(o.coffee&&w>4.05){
      // Shallow chalkboard and a brass frame within the shop's wall reveal.
      const x=d0-fieldL>.85?fieldL+.09:fieldR-.62
      const brass=0x9a7142
      box(x,.404,.138,.53,.75,.067,brass,art.wood)
      plane(x+.027,.431,.21,.476,.696,white,art.menu,.11)
      for(let x0 of [x+.016,x+.47])box(x0,.006,.162,.04,.424,.045,0x755038)
      box(x-.015,1.153,.128,.56,.03,.131,brass)
      for(let u of [left+margin*.5,right-margin*.5]){
        box(u-.029,2.094,.132,.058,.206,.111,0x493a2a)
        box(u-.052,2.11,.242,.104,.184,.103,brass)
        plane(u-.038,2.129,.347,.076,.144,0xffd992,art.blank,1.88)
        box(u-.074,2.294,.214,.148,.032,.152,0x433934)
      }
    }
  }

  // The corner bakery has two round display windows and a central arched opening.
  if(arch){
    const cy=top*.56, band=0x9f4c2c
    for(let side of [-1,1]){
      const x0=side===-1?fieldL:d1+.13, x1=side===-1?d0-.13:fieldR, xc=(x0+x1)/2
      const radius=min(.83,(x1-x0)*.42)
      const n=hi?24:12
      const pt=(angle,r,z)=>[xc+cos(angle)*r,cy+sin(angle)*r,z]
      const outside=angle=>pt(angle,min((x1-x0)*.5/max(.0001,abs(cos(angle))),(sin(angle)<0?cy:top-cy)/max(.0001,abs(sin(angle)))),.193)
      const cuts=Array.from({length:n+1},(_,i)=>i*2*PI/n)
      for(let u of [x0,x1])for(let y of [0,top])cuts.push((Math.atan2(y-cy,u-xc)+2*PI)%(2*PI))
      cuts.sort((a,b)=>a-b)
      for(let i=0;i<cuts.length-1;i++){
        const a=cuts[i],b=cuts[i+1]
        face(pt(a,radius,.193),outside(a),outside(b),pt(b,radius,.193),wall,art.plaster)
        face(pt(a,radius,.228),pt(a,radius+.102,.228),pt(b,radius+.102,.228),pt(b,radius,.228),i%3?0x80533d:0x6e4536,art.trim)
        face(pt(a,radius,.113),pt(a,radius,.228),pt(b,radius,.228),pt(b,radius,.113),0x524036,art.blank)
      }
      box(xc-radius,cy-.056,.142,radius*2,.103,.082,band)
      box(x0,.016,.188,x1-x0,.37,.024,0xa69483,art.brick)
      box(x0,.378,.197,x1-x0,.036,.036,shade)
    }
    const r=doorWidth/2+.02
    const sy=doorTop-r+.07
    for(let i=0;i<14;i++){
      const a=i*PI/14,b=(i+1)*PI/14
      const archPoint=(a,r,d)=>[door+r*cos(a),sy+r*sin(a),d]
      face(archPoint(a,r,.228),archPoint(a,r+.125,.228),archPoint(b,r+.125,.228),archPoint(b,r,.228),i%3?0x6e4536:0x82573d,art.trim)
      face(archPoint(a,r+.10,.193),[door+(r+.10)*cos(a),top,.193],[door+(r+.10)*cos(b),top,.193],archPoint(b,r+.10,.193),wall,art.plaster)
    }
    for(let x of [d0-.124,d1+.004])box(x,.02,.147,.122,sy,.08,0x75513d,art.brick)
  }
  if(awning){
    const dx=w-.16,x=left+.08,r=x+dx
    const z0=.19,z1=awningZ,low=o.fixedAwning?2.46:max(2.33,top-.29),rear=o.fixedAwning?h-.138:name?top-.01:h-.12
    const tex=o.local==='resava'?art.stripes:o.fixedAwning||o.detail==='trajko'?art.canvas:key%4===2?art.stripes:key%3===0?art.canvasLight:art.canvas
    const cloth=tex===art.stripes&&o.local!=='resava'?0xf4efe2:o.cloth
    const a=[x,low,z1],b=[r,low,z1],c=[r,rear,z0],d=[x,rear,z0]
    face(a,b,c,d,cloth,tex)
    face(b,a,d,c,cloth,tex,.035)
    if(hi||o.fixedAwning){
      const n=hi?max(2,round(dx/.35)):1
      for(let i=0;i<n;i++){
        const xa=x+dx*i/n,xb=x+dx*(i+1)/n
        const v=low-(o.fixedAwning?.218:.122)
        const sag=o.fixedAwning?0:.039
        const xm=(xa+xb)/2
        face([xa,v,z1],[xm,v-sag,z1],[xm,low,z1],[xa,low,z1],cloth,tex)
        face([xm,v-sag,z1],[xb,v,z1],[xb,low,z1],[xm,low,z1],cloth,tex)
      }
      for(let u of [x+.031,r-.056])box(u,low-.055,.145,.029,.034,z1-.159,dark)
      box(x+.017,low-.064,z1-.067,dx-.034,.048,.035,steel)
      if(o.fixedAwning&&o.tag){
        if(o.gallery){
          plane(x,low-.314,z1+.004,dx,.319,0xffcd38,art.canvas)
          plane(-1.104,low-.309,z1+.006,2.208,.309,white,o.tag,.45)
          for(let t of [-1,1])plane(t*1.347-.135,low-.281,z1+.007,.269,.269,white,art.petals,.33)
        }else if(o.local!=='second')for(let t of [.25,.75])plane(x+dx*t-.61,low-.21,z1+.005,1.22,.204,white,o.tag,.6)
      }
      // Side cheeks close the gap above the horizontal outrigger.
      face([x,low,z0],[x,low,z1],[x,rear,z0],[x,rear,z0],cloth,art.canvas)
      face([r,low,z1],[r,low,z0],[r,rear,z0],[r,rear,z0],cloth,art.canvas)
    }else plane(x,low-.134,z1,dx,.135,cloth,tex)
  }
  if(o.local)extraDetails({s,o,plane,beam,box,face,art,left,right,w,h,fieldL,fieldR,top,door,d0,d1,hi})
  if(o.blade&&hi){
    const u=key%2?fieldL+.07:fieldR-.18,z=.31,y=2.286
    const dx=.091,dy=min(.63,h-y-.08),d=o.rx?dy:.84
    if(dy>.16){
      box(u,y+.117,.127,dx,.034,.27,dark)
      box(u,y+dy-.131,.127,dx,.036,.27,dark)
      box(u,y,z,dx,dy,d,base,art.blank,.05,true)
      const m=o.detail==='san'?o.tag:o.rx?art.cross:o.food?art.menu:o.g==='phones'?art.phone:o.tag
      const label=o.detail==='san'?.237:o.rx?dy:o.food||o.g==='phones'?.47:.233
      for(let side of [-1,1]){
        const x=u+(side===1?dx+.003:-.003)
        const za=side===1?z+d:z,zb=side===1?z:z+d
        const v=y+(dy-label)*.5
        face([x,v,za],[x,v,zb],[x,v+label,zb],[x,v+label,za],white,m,o.rx?1.1:.38)
      }
    }
  }
}

export function createShopfronts(allShops){
  const {styles,map,art}=prepareSigns(allShops)
  const streetArt=new T.Texture()
  addresses6.forEach((entry,index)=>{const o=styles.get(entry.id);if(o)o.streetIndex=index})
  const goods=new T.Texture(),depthArt=new T.Texture()
  const load=(texture,url,name)=>{
    texture.colorSpace=T.SRGBColorSpace;texture.name=name;texture.anisotropy=4
    return new T.ImageLoader().loadAsync(url).then(img=>{texture.image=img;texture.needsUpdate=true;return img})
  }
  const goodsImage=load(goods,displayURL,'Svilajnac · prostorije i roba')
  const ready=Promise.all([goodsImage,load(depthArt,depthURL,'Svilajnac · oprema i modeli'),load(streetArt,outsideURL,'Svilajnac · naspramna strana ulice')])
  streetArt.generateMipmaps=false;streetArt.minFilter=T.LinearFilter;streetArt.anisotropy=1
  const trim=trimMaterial(map),glazing=windowMaterial(goods,depthArt,streetArt)
  function* batches20(shops,lod){
    const group=new T.Group()
    group.name='Lokali'
    if(!shops?.length||!lod)return group
    const solid=batch(),glass=batch(true)
    // Keep the order of faces and the two shared meshes. Give the
    // streaming budget a chance to pause before a whole shopping block
    // has been decorated. Never expose a partially glazed storefront.
    let count=0
    for(const s of shops){
      const opt=styles.get(s.id)
      if(!opt)continue
      fixture(s,opt,art,solid,glass,lod)
      solid.end27(s.building);glass.end27(s.building)
      if(++count===(lod===2?4:7)){count=0;yield}
    }
    if(count>1)yield
    solid.attach(group,trim,lod===2);glass.attach(group,glazing,false)
    return group
  }
  function build(shops,lod){
    const iter=batches20(shops,lod)
    for(;;){const v=iter.next();if(v.done)return v.value}
  }
  return {ready,build,batches20,goodsImage}
}

