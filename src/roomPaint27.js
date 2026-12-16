import * as T from 'three'
import {flow27} from './fire27.js'
import {windowShader27} from './roomDay27.js'
import {channelLight27,channelFace27} from './channel27.js'

// One material shared by all opened rooms. Furniture, worn plaster,
// parquet and porous brick use the same interleaved colour/material IDs.
export function roomPaint27(lit=false){
 const mat=new T.ShaderMaterial({
   fog:true,side:T.DoubleSide,
   uniforms:{
     ...T.UniformsUtils.clone(T.UniformsLib.fog),grain27:{value:flow27()},
     shadeMap27:{value:null},roomBounds:{value:new T.Vector4(0,0,1,1)},grid27:{value:new T.Vector3(1,0,1)},
     lamps27:{value:1},street27:{value:null},portal27:{value:new T.Vector3(0,0,-1)},
     failure27:{value:new T.Vector4(0,0,0,0)},slab27:{value:new T.Vector4()},
     screen27:{value:new T.Vector4(0,0,0,0)},feed27:{value:null},
     doorA:{value:new T.Vector4()},doorB:{value:new T.Vector4()},clock27:{value:0}
   },
   vertexShader:`
     #include <fog_pars_vertex>
     attribute vec4 paint27;
     attribute vec4 tone27;
     uniform vec4 failure27;
     uniform vec4 slab27;
     varying vec4 paint;
     varying vec3 p;
     varying vec4 shade;
     void main(){
       vec4 world=modelMatrix*vec4(position,1.);
       p=world.xyz;
       if(failure27.w>0.){
         // The floor closest to the broken support gives first. Keep
         // surface coordinates in their original space during the fall.
         vec3 d=p-failure27.xyz;
         float lag=min(.356,.041*length(d.xz)+.017*abs(d.y));
         float u=clamp((failure27.w-lag)/(1.-lag),0.,1.);
         float weight=clamp((p.y-slab27.z)/slab27.w,0.,1.);
         world.xz+=slab27.xy*u*weight*(1.37-.51*u);
         world.y-=(slab27.w+1.19)*u*u*(1.06+.071*tone27.w);
       }
       vec4 mvPosition=viewMatrix*world;
       paint=paint27;
       shade=tone27;
       gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
     }`,
   fragmentShader:`
     #include <fog_pars_fragment>
     uniform sampler2D grain27,shadeMap27,street27;
     uniform float lamps27;
     uniform vec3 portal27;
     uniform vec4 roomBounds;
     uniform vec3 grid27;
     uniform vec4 doorA,doorB;
     uniform float clock27;
     ${lit?'uniform sampler2D feed27; uniform vec4 screen27;':''}
     varying vec4 paint;
     varying vec3 p;
     varying vec4 shade;
     ${lit?windowShader27:''}
     float hash27(vec2 v){
       vec3 a=fract(v.xyx*vec3(.1031,.11369,.13787));
       a+=dot(a,a.yzx+19.19);
       return fract((a.x+a.y)*a.z);
     }
     float joint(vec2 tile){
       vec2 edge=min(fract(tile),1.-fract(tile));
       vec2 aa=fwidth(tile)*.7;
       vec2 t=smoothstep(vec2(.006),vec2(.035)+aa,edge);
       return 1.-min(t.x,t.y);
     }
     vec3 illumination(vec4 door,vec3 n){
       vec3 v=door.xyz-p;
       float d2=dot(v,v);
       float cone=.28+.72*max(0.,dot(normalize(v),n));
       float flare=1.-smoothstep(.07,1.9,clock27-door.w);
       float flux=(.88+.09*sin(clock27*13.+v.x)+.03*sin(clock27*29.3+v.z*2.5));
       return (vec3(.93,.90,.84)+vec3(4.85,1.17,.25)*flare*flux)*cone/(1.+.25*d2);
     }
     void main(){
       vec3 n=normalize(cross(dFdx(p),dFdy(p)));
       vec3 an=abs(n);
       vec2 uv=an.y>max(an.x,an.z)?p.xz:an.x>an.z?p.zy:p.xy;
       float tag=floor(paint.a*255.+.5);
       float id=tag>=32.?14.:tag;
       vec4 big=texture2D(grain27,uv*.316);
       vec4 fine=texture2D(grain27,uv*2.03);
       float fleck=.46*big.r+.54*fine.a;
       vec3 albedo=pow(max(paint.rgb,vec3(.004)),vec3(2.2));
       vec2 roomUV=clamp((p.xz-roomBounds.xy)*roomBounds.zw,.008,.992);
       vec4 atlas=texture2D(shadeMap27,vec2(roomUV.x,(roomUV.y+shade.w)/grid27.z));
       float lamp=atlas.g*(.3+.47*smoothstep(.28,.96,shade.z)+.17*max(n.y,0.));
       float wallAO=1.-.41*(1.-smoothstep(0.,.165,min(shade.z,1.-shade.z)))*(1.-an.y);
       float contact=1.-atlas.r*.89*(1.-smoothstep(0.,.26,shade.z));
       vec3 light=vec3(.095,.103,.118)+max(n.y,0.)*vec3(.038,.034,.026);
       light+=vec3(.216,.153,.096)*shade.y+vec3(.86,.59,.34)*lamp;
       light*=.234+.766*lamps27;
       light+=vec3(.24,.292,.35)*atlas.a*(.69+.31*max(0.,n.y));
       light+=illumination(doorA,n)+illumination(doorB,n);
       ${lit?'light+=throwLight27(beamA27,rayA27,n,0.)+throwLight27(beamB27,rayB27,n,.5);':''}
       ${lit?channelLight27:''}
       float grain=.78+.42*fleck;
       float gloss=0.;
       if(id==1.||id==10.){
         if(id==10.)uv=mat2(grid27.x,-grid27.y,grid27.y,grid27.x)*uv;
         vec2 tile=uv*(id==1.?vec2(.56,6.8):vec2(.96,6.4));
         tile.x+=hash27(vec2(floor(tile.y),1.));
         vec4 wood=texture2D(grain27,vec2(uv.x*.19,uv.y*4.3)+.037*big.rb);
         grain=(.63+.34*wood.a+.54*wood.g)*(.68+.52*hash27(floor(tile)));
         if(id==10.)grain*=.87-.26*joint(tile);
         gloss=.024;
       }else if(id==2.||id==9.){
         grain=.5+.58*fine.a+.54*big.r+.09*big.g;
         grain*=1.-.52*(1.-smoothstep(.026,.108,big.b));
         if(id==9.)grain*=1.-.62*joint(uv*1.51);
       }else if(id==3.||id==5.){
         float r=abs(dot(normalize(cameraPosition-p),n));
         gloss=.041+.38*pow(1.-r,3.);
         if(id==5.)gloss+=.15*smoothstep(.39,.69,fine.b);
       }else if(id==4.){
         grain=.76+.42*fine.g+.08*big.a;
       }else if(id==8.){
         vec2 cell=uv*vec2(3.37,7.68);
         cell.x+=mod(floor(cell.y),2.)*.5;
         grain=(.67+.53*hash27(floor(cell)))*(.31+.69*big.a+.57*fine.g);
         albedo=mix(albedo,vec3(.43,.33,.25),.65*joint(cell));
       }else if(id==11.){
         grain*=1.-.3*joint(uv*1.12);
       }else if(id==12.){
         vec2 cell=uv*4.;
         grain*=1.-.37*joint(cell);
         gloss=.023;
       }else if(id==13.){
         vec2 q=uv*vec2(3.,5.);
         grain*=.52+.49*abs(sin(q.x+q.y)*sin(q.x-q.y));
       }else if(id==16.){
         vec2 weave=uv*vec2(8.,17.);
         float weft=abs(fract(weave.x+.5*floor(weave.y))-.5);
         grain*=.72+.32*smoothstep(.12,.41,weft)+.06*big.a;
       }else if(id==14.){
         grain=mix(1.27,.83,step(.84,fract(p.y*11.76)));
       }else if(id==15.){
         grain=.24+.53*fine.a+.34*big.g;
       }
       if(id==17.){
         vec2 q=paint.rg;
         float seed=paint.b*76.;
         if(paint.b>.66){
           // Flat print on warm paper. Offset the two inks very slightly.
           vec2 v=(q-.5)*vec2(1.,1.38);
           vec3 rust=paint.b>.831?vec3(.54,.14,.058):vec3(.84,.49,.054);
           vec3 ink=paint.b>.831?vec3(.016,.097,.099):vec3(.099,.056,.103);
           albedo=vec3(.82,.711,.551);
           float x=.104*sin(seed);
           albedo=mix(albedo,rust,1.-smoothstep(.248,.254,length(v-vec2(x,.246))));
           vec2 arch=vec2(v.x+x,max(0.,v.y+.21));
           float band=abs(fract(length(arch)*12.)-.5);
           float k=smoothstep(.11,.189,band)*(1.-smoothstep(.34,.35,length(arch)));
           albedo=mix(albedo,ink,k);
           if(v.y<-.57)albedo=mix(albedo,rust,.78);
         }else{
           float day=step(.17,paint.b),river=step(.336,paint.b);
           vec3 mist=mix(vec3(.88,.51,.21),vec3(.73,.87,.91),day);
           vec3 zenith=mix(vec3(.087,.135,.246),vec3(.023,.28,.434),day);
           float glow=smoothstep(.061,.096,length(q-vec2(.5+.26*cos(seed),.67)));
           vec3 sky=mix(mist,zenith,q.y+.17*sin(seed));
           albedo=mix(vec3(1.,.94,.68),sky,glow);
           float lake=step(q.y,.363)*river;
           float v=mix(q.y,.731-q.y+.032*(fine.a-.5),lake);
           for(int i=0;i<4;i++){
             float j=float(i),u=q.x*6.+seed+j*1.87;
             float y=.5-.107*j+.11*sin(u)+.077*cos(u*1.71)+.014*sin(u*9.1);
             if(i==3)y+=river*.245*abs(sin(q.x*2.7));
             vec3 hill=mix(mix(vec3(.271,.183,.153),vec3(.13,.261,.273),day),vec3(.026,.053,.05),j*.306);
             hill+=vec3(.14,.094,.024)*smoothstep(.39,.92,fine.g)*step(2.,j);
             albedo=mix(albedo,hill,1.-smoothstep(y-.007,y+.006,v));
           }
           albedo=mix(albedo,vec3(.064,.216,.285)+sin(q.y*120.)*.022,lake*.72);
         }
         grain*=.83+.21*big.g+.15*fine.a;
       }
       vec3 result=albedo*grain*light*shade.x;
       result+=vec3(1.,.89,.67)*gloss*shade.x*(.5+fleck);
       if(id==6.)result+=albedo*vec3(1.55,1.19,.88)*lamps27;
       if(id==14.)result+=albedo*grain*.42;
       ${lit?channelFace27:''}
       float soot=atlas.b*(.28+.69*big.a+.33*fine.g);
       float charred=smoothstep(.26,.99,soot);
       float pale=smoothstep(.065,.73,soot)*(1.-charred);
       if(id!=6.){
         result=mix(result,vec3(.114,.096,.078)*(.26+fleck),.39*pale);
         result*=mix(vec3(1.),vec3(.22,.172,.15),charred)*contact*wallAO;
       }
       if(tag>=32.&&tag==portal27.z){
         vec3 street=texture2D(street27,gl_FragCoord.xy*portal27.xy).rgb;
         float rim=pow(1.-abs(dot(n,normalize(cameraPosition-p))),4.);
         result=mix(street*vec3(.84,.91,.972),result,.108+.396*rim+.042*fine.r);
       }
       gl_FragColor=vec4(result,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       #include <fog_fragment>
     }`
 })
 return mat
}
