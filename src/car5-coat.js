import * as T from 'three'
import {opticalSheet} from './car5-optics.js'

// A small, hand-built cylindrical reflection card. Its skyline, shop windows,
// wires and trees modulate the scene HDR light. It costs one texture fetch,
// not six extra scene renders. The horizon scrolls with the car in world space.
let atlas
function skyline(){
  if(atlas)return atlas
  const canvas=document.createElement('canvas')
  const w=canvas.width=1024,h=canvas.height=1024,c=canvas.getContext('2d')
  let seed=97
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
  function box(x,y,u,v,col){c.fillStyle=col;c.fillRect(x,y,u,v)}
  function line(x,y,u,v,col,thickness=1){
    c.lineWidth=thickness;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function gradient(y0,y1,stops){
    const g=c.createLinearGradient(0,y0,0,y1)
    stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col))
    return g
  }
  box(0,0,w,h,gradient(0,300,['#7194be','#b5d0e7','#f2f4f6','#ffffff']))
  box(0,294,w,206,gradient(294,500,['#929496','#454951','#2b3039','#101012']))
  // Blue hour sky and moving bands of clouds are also provided by scene.environment.
  for(let i=0;i<6;i++){
    const x=i*181-11,v=113+rand()*120
    for(let j=0;j<11;j++){
      const y=95+rand()*155
      box(x+rand()*35,y,v,2+rand()*3,'#ffffff54')
    }
  }
  const color=['#657486','#b1977c','#7d8290','#978b89','#aaa69d','#72707a']
  let x=-12
  while(x<w){
    const width=26+Math.floor(rand()*99),height=37+Math.floor(rand()*90),y=308-height
    const sun=rand(),rows=1+Math.floor(height/38),cols=2+Math.floor(width/18)
    const f=color[Math.floor(rand()*color.length)]
    box(x,y,width,height,f)
    box(x-1,y-4,width+2,8,'#101821')
    box(x,y+3,width,4,'#15182b87')
    box(x+width*.77,y,width*.23,height,'#1010189f')
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const X=x+2+(i+.1)*width/cols,Y=y+9+j*(height-13)/rows,S=width/cols*.65
      const H=(height-13)/rows*(j===rows-1?.85:.61)
      box(X,Y,S,H,'#16202a')
      box(X+1,Y+2,S-2,H-3,rand()<.09?'#e5f6ff':rand()<.35?'#718494':'#273242')
      box(X+S*.5,Y,1.5,H,'#26232a')
      box(X-1,Y+H,S+2,1,'#d1c8bf')
    }
    box(x,291,width,7,rand()<.35?'#942822':'#0b141c')
    box(x+1,292,width*.78,1,'#fff5cd')
    box(x,307,width,6,'#181719')
    box(x,314,width,1,'#d1cac4')
    if(sun<.4)box(x,y,width,height,'#080b1cac')
    if(sun>.72){
      for(let i=0;i<4;i++)box(x,y+6+i*5,width,2,'#f7f6db94')
    }
    x+=width+(rand()<.15?56:1)
  }
  for(let i=0;i<16;i++){
    const x=rand()*w,y=144+rand()*99,r=18+rand()*40
    line(x,305,x-4,y,'#273027',2.7)
    for(let j=0;j<130;j++){
      const a=rand()*Math.PI*2,d=r*Math.sqrt(rand())
      c.fillStyle=rand()>.8?'#475447d8':'#0c1720ed'
      c.beginPath();c.arc(x+d*Math.cos(a),y+d*Math.sin(a),1+rand()*6,0,Math.PI*2);c.fill()
    }
  }
  for(let x=0;x<w;x+=256){
    const y=148+rand()*57
    line(x,309,x,y,'#101926',2)
    line(x,y,x+30,y-10,'#1a2332',1.8)
    box(x+24,y-13,11,4,'#28333e')
    for(const offset of [0,6,35]){
      c.lineWidth=offset===0?1.4:.7;c.strokeStyle='#30343bac'
      c.beginPath();c.moveTo(x,170-offset);c.quadraticCurveTo(x+114,212-offset,x+256,170-offset);c.stroke()
    }
  }
  // The road-facing dead band below the card holds ten tiny plate labels.
  const plates=['182-LV','091-SS','376-ND','061-ST','035-KR','414-BT','252-AC','180-RS','235-PV','029-MZ']
  for(let i=0;i<plates.length;i++){
    const a=(i%5)*204,b=430+Math.floor(i/5)*42
    box(a,b,204,42,'#11171c')
    box(a+2,b+2,200,38,'#e5e5e2');box(a+2,b+2,19,38,'#1d4177')
    box(a+61,b+9,11,17,'#a51325')
    c.font='bold 32px Arial';c.textAlign='center'
    c.fillStyle='#181a1f';c.fillText('SV',41+a,32+b,36)
    c.fillText(plates[i],137+a,32+b,120)
  }
  opticalSheet(c)
  atlas=new T.CanvasTexture(canvas)
  atlas.wrapS=T.RepeatWrapping
  atlas.colorSpace=T.SRGBColorSpace
  return atlas
}

export function cityFinish(material,mode='paint'){
  if(typeof document==='undefined')return material
  const glass=mode==='glass',trim=mode==='trim',car=mode==='paint',light=mode==='simple'
  material.customProgramCacheKey=()=>mode+'-city10'
  material.onBeforeCompile=shader=>{
    shader.uniforms.cityCard={value:skyline()}
    const vs='varying vec4 vCarCity; varying vec3 coachPoint;\n'+(mode==='windows'||trim?'varying float carPart; varying vec2 vPlate;\n':glass?'varying vec2 footprint;\n':'')
    if(glass){
      shader.uniforms.travel=material.userData.travel
      shader.vertexShader='uniform vec3 travel;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        footprint=vec2(2.,max(0.,-uv.y-2.));
        if(uv.x>2.){
          footprint=vec2(uv.x-4.,uv.y);
          transformed.y+=dot(vec3(position.z,-position.x,-1.),travel);
        }
      `)
    }
    if(trim){
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        carPart=uv.y;vPlate=vec2(uv.x,uv.y+9.);`)
    }else if(mode==='windows'){
      // UV is free on the vertex-painted trim. A negative Y tags glass or
      // lamps, while Y > 1 gives the axle and radius of a rotating wheel.
      shader.vertexShader=`
        #ifdef USE_INSTANCING
          attribute float lifeWheel;
        #endif
      `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        carPart=uv.y;
        vPlate=vec2(uv.x,carPart< -7.?uv.y+9.:.5*(uv.y+7.));
        if(carPart>1.5){
          float radius=carPart-2.;
          vPlate=vec2(.25)+(position.yz-vec2(radius,uv.x))*(.24/radius);
        }
        #ifdef USE_INSTANCING
          mat2 rollWheel=mat2(1.);
          if(carPart>1.5){
            float a=lifeWheel;
            rollWheel=mat2(cos(a),sin(a),-sin(a),cos(a));
            objectNormal.yz=rollWheel*objectNormal.yz;
          }
        #endif
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          if(carPart>1.5){
            vec2 ax=vec2(carPart-2.,uv.x);
            transformed.yz=ax+rollWheel*(transformed.yz-ax);
          }
        #endif
      `)
    }
    shader.vertexShader=vs+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #ifdef USE_INSTANCING
        vCarCity = modelMatrix*instanceMatrix*vec4(transformed,1.);
      #else
        vCarCity = modelMatrix*vec4(transformed,1.);
      #endif
      coachPoint=position;
      vCarCity.w=smoothstep(1.78,1.91,position.z)*(1.-smoothstep(.558,.683,position.y));
    `)
    shader.fragmentShader='uniform sampler2D cityCard;\n'+vs+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 cityRay = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
      float rayNorm=max(0.03,length(cityRay.xz));
      vec2 perp = vec2(-cityRay.z,cityRay.x)/rayNorm;
      vec2 card=vec2(atan(cityRay.z,cityRay.x)*0.15915494+.5+.0075*dot(perp,vCarCity.xz-cameraPosition.xz)+.0065*dot(vCarCity.xz,vec2(.84,.63)), .402+cityRay.y*.66);
      card.y=.5+.5*clamp(card.y,.192,.989);
      // Each patch has the same tag on all its vertices, including
      // lamp borders. Select UVs first and derive one gradient per pixel.
      ${trim||mode==='windows'?`
        bool optics=carPart< -4.||carPart>1.5;
        card=optics?vPlate:card;
      `:''}
      vec2 gradX=dFdx(card),gradY=dFdy(card);
      gradX.x-=floor(gradX.x+.5);gradY.x-=floor(gradY.x+.5);
      vec3 source=textureGrad(cityCard,card,gradX*1.17,gradY*1.17).rgb;
      vec3 horizon=source;
      float skyFade=smoothstep(.36,.82,cityRay.y);
      horizon=mix(horizon,vec3(.36,.54,.74),skyFade);
      float fresnel=pow(1.-clamp(abs(dot(normal,geometryViewDir)),0.,1.),3.);
      #ifdef USE_ENVMAP
        float envLux=clamp(envMapIntensity*2.2,.32,1.);
      #else
        float envLux=.71;
      #endif
      vec3 sunColour=vec3(1.);
      #if NUM_DIR_LIGHTS > 0
        sunColour=mix(vec3(.68,.76,.91),min(vec3(1.),directionalLights[0].color*.3),.56);
      #endif
      vec3 reflectance=horizon*sunColour*envLux;
      ${glass?`
        // Laminated glass has a cool absorption band along the top.
        float shade=smoothstep(1.11,1.34,coachPoint.y);
        float privacy=smoothstep(.51,.72,coachPoint.z);
        vec3 skyGlint=vec3(.15,.28,.41)*smoothstep(.04,.91,cityRay.y);
        outgoingLight=outgoingLight*.31+reflectance*vec3(.34,.42,.46)*(.63+1.16*fresnel);
        outgoingLight+=skyGlint*envLux*(.13+.33*fresnel);
        outgoingLight*=1.-.69*shade-.12*privacy;
        diffuseColor.a=.47+.32*fresnel+.19*shade+.12*privacy;
        float grid=footprint.y*12.;
        float pixel=max(.001,fwidth(grid));
        float trace=abs(fract(grid)-.5);
        float wire=(1.-smoothstep(.004,.014+.55*pixel,trace))*(1.-smoothstep(.12,.49,pixel));
        outgoingLight=mix(outgoingLight,vec3(.16,.097,.069)*envLux,.46*wire);
        if(footprint.x<1.5){
          float core=1.-smoothstep(.02,.24,dot(footprint,footprint));
          float outer=1.-smoothstep(.04,1.,dot(footprint,footprint));
          diffuseColor.a=.43*core+.52*outer;
          outgoingLight=vec3(.0015,.0018,.0024);
        }
      `:trim?`
        outgoingLight=outgoingLight*.70+reflectance*(.115+.32*fresnel);
      `:car||light?`
        vec3 flake=diffuseColor.rgb;
        float lightness=dot(flake,vec3(.36,.50,.14));
        float edge=1.-clamp(dot(normal,geometryViewDir),0.,1.);
        vec3 pearl=mix(vec3(.51,.76,1.),vec3(1.,.82,.59),edge);
        float flank=smoothstep(.52,.86,abs(coachPoint.x));
        float sillShade=smoothstep(.12,.46,coachPoint.y);
        vec3 worldN=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        // Blue skylight on upward-facing shoulders. Ground bounce on the sill.
        float shoulder=smoothstep(.03,.54,worldN.y);
        outgoingLight=outgoingLight*(.64+.16*edge+.29*dot(horizon,vec3(.33)));
        outgoingLight+=reflectance*(.55*flake+vec3(.084+.42*fresnel))*(1.23-.68*lightness);
        outgoingLight+=pearl*flake*(.035+.18*edge*edge)*envLux;
        outgoingLight+=envLux*(vec3(.045,.083,.127)*shoulder*(.26+.61*edge)
          +flake*flank*(.11*shoulder+.045*(1.-sillShade)));
        // A cool beltline reflected in the curved side and the lower door
        // pressing; it photographs differently in profile and three-quarter.
        float belt=1.-abs(clamp(9.*(coachPoint.y-.666-.045*coachPoint.z),-1.,1.));
        outgoingLight+=envLux*flank*(.013+.025*edge)*belt*vec3(.76,.87,1.);
        outgoingLight*=.51+.49*sillShade;
        // Satin finish around the number-plate recess keeps the curved bumper
        // from throwing a second, white-yellow pair of 'lights' into the camera.
        vec3 cap=vec3(.081)+flake*1.06;
        vec3 rolled=outgoingLight*cap/(cap+.82*outgoingLight);
        outgoingLight=mix(outgoingLight,rolled,vCarCity.w*.997);
      `:`
        if(carPart<-.5&&carPart>-1.5){
          // Soft obscured cabin shapes below the glass reflections.
          float glassY=-(carPart+1.)*2.666667;
          vec2 seat=vec2(abs(abs(vPlate.x-.5)-.248),glassY);
          float cushion=1.-smoothstep(.055,.105,max(seat.x,.93*abs(seat.y-.454)));
          float back=1.-smoothstep(.085,.153,max(.86*seat.x,glassY-.199));
          float upper=1.-.52*smoothstep(.71,.98,glassY);
          vec3 cabin=vec3(.029,.034,.037)*(1.-.63*max(cushion,back))*upper;
          outgoingLight=outgoingLight*.52+reflectance*vec3(.128,.176,.209)*(.65+.88*fresnel)*upper+cabin*envLux;
        }
        if(carPart< -4.)outgoingLight=source*(.28+.72*envLux);
        else if(carPart>1.5)outgoingLight=source*(.12+.44*envLux)+outgoingLight*(.14+source*.18);
        else if(carPart<-1.5)outgoingLight+=diffuseColor.rgb*(carPart< -2.5?2.1:.56);
      `}
      ${trim||mode==='windows'?`
        if(carPart< -7.){
          // Prismatic lenses return more light than the lower grille.
          bool lamp=vPlate.y>.25;
          outgoingLight=source*(lamp?1.11:.79)+outgoingLight*(lamp?.16:.036);
        }
      `:''}
      #include <opaque_fragment>
    `)
  }
  return material
}

// Surface detail in wheel space follows rotation on both sides of the car.
// Fade the individual blocks before they become subpixel patterns.
export function tread(material){
  material.customProgramCacheKey=()=>'rubber-v8'
  material.onBeforeCompile=s=>{
    const prefix='varying vec3 tyrePoint;\n'
    s.vertexShader=prefix+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntyrePoint=position;')
    s.fragmentShader=prefix+s.fragmentShader.replace('#include <opaque_fragment>',`
      float r=length(tyrePoint.yz);
      float a=atan(tyrePoint.y,tyrePoint.z);
      float phase=a*10.504226;
      float width=abs(tyrePoint.x);
      float edge=max(fwidth(phase),.002);
      float mip=1.-smoothstep(.32,.7,edge);
      float slot=abs(fract(phase+width*5.+step(.061,width)*.34)-.5);
      float block=1.-smoothstep(.048,.058+edge,slot);
      float belt=1.-smoothstep(.002,.005+fwidth(width),abs(width-.017));
      float cut=mix(.29,.84,step(.061,width))*block;
      float treadInk=(.57*belt+cut)*mip*smoothstep(.316,.33,r);
      float wall=smoothstep(.115,.124,width)*(1.-smoothstep(.313,.326,r));
      float rib=.65+.35*cos(r*812.);
      float beads=(.42+.58*smoothstep(.12,.37,abs(fract(phase*.5)-.5)))*mip;
      vec3 rubber=mix(outgoingLight*.91+vec3(.003,.0038,.0048),vec3(.001,.0013,.0017),treadInk);
      outgoingLight=rubber+wall*vec3(.007,.008,.009)*(.3+beads*1.5+rib*mip);
      #include <opaque_fragment>
    `)
  }
  return material
}
