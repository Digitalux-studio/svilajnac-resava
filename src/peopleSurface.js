// Shared mipmapped detail, repeatable at multiple scales. R is grain, G is
// directional fibre, B is dyed slub, A is a tight twill. 85 KiB with mips.
import * as T from 'three'
let swatch
export function fabric(){
  if(swatch)return swatch
  const n=128,pixels=new Uint8Array(n*n*4)
  let seed=7391
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const threads=Float32Array.from({length:n},random)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=(j*n+i)*4,x=i*Math.PI/64,y=j*Math.PI/64
    const grain=random()-.5
    pixels[p]=128+252*grain
    pixels[p+1]=Math.max(0,Math.min(255,36+144*threads[i]+
      31*threads[(i>>2)*4]+15*Math.sin(7*y+x)+36*grain))
    pixels[p+2]=128+58*Math.sin(2*x+.65*Math.sin(3*y))+36*Math.sin(4*y-x)+
      19*Math.sin(7*x+5*y)+21*grain
    pixels[p+3]=128+52*Math.sin(37*x+27*y)+28*Math.sin(46*y-31*x)+82*grain
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
  return swatch=tex
}

export const surfaceCommon=`
  uniform sampler2D fibre;
  uniform sampler2D portraitField;
  float thread(float d,float radius){
    float w=max(.00048,.68*fwidth(d));
    return 1.-smoothstep(max(0.,radius-w),radius+w,abs(d));
  }
`

export const surfaceColor=`
  vec3 body=vLocal.xyz+vec3(0.,.705,.133);
  float zone=vTone.w;
  float bump=0.;
  float shine=0.;
  // Sub-pixel pores, fibres and normal perturbations disappear gradually
  // before the geometry LOD change. Avoid their reads on distant crowds.
  float textureFade=1.-smoothstep(1.77,3.45,vViewPosition.z);
  if(zone==1.){
    vec3 p=vLocal.xyz;
    // MSAA pixel centres may extrapolate outside an edge triangle. Use
    // the midpoint of the unused interval between two encoded buckets.
    float age=floor(.5*vLocal.w+.25)*.125;
    float fringe=clamp(vLocal.w-16.*age,0.,1.);
    float pigment=dot(diffuseColor.rgb,vec3(.25,.56,.19));
    float copper=smoothstep(.051,.173,diffuseColor.r-diffuseColor.g);
    vec3 hair=mix(diffuseColor.rgb,vec3(pigment),.243+.47*copper)*vec3(.949,.974,.991);
    float temple=smoothstep(.038,.08,abs(p.x))*(1.-smoothstep(.025,.082,p.y));
    float shade=.92+.16*smoothstep(.002,.087,p.y);
    float flow=0.;
    float silver=clamp(age*(.187+age*.787+.69*temple),0.,1.);
    if(vViewPosition.z<5.7){
      // Taper the strand widths over an entire lock. The low-frequency
      // curl remains visible when individual hair shafts are sub-pixel.
      float a=atan(p.x,.091+p.z);
      float bend=.079*sin(18.*p.y+1.79*a+6.*p.z);
      vec2 q=vec2(a*.78-.51*p.z+bend+.021*sin(33.*p.y+3.*a),p.y*3.);
      vec4 locks=texture2D(fibre,q);
      vec4 fine=texture2D(fibre,q*2.93+vec2(.011*(locks.b-.5),.006));
      float grain=(fine.g-.5)*textureFade;
      // Resolve the transition as a tint instead of cutting tiny holes
      // in the silhouette, especially around distant hair cards.
      fringe*=1.+.52*grain;
      flow=.57*(locks.b-.5)+1.19*(locks.g-.5)+1.43*grain;
      flow*=1.-smoothstep(3.7,5.7,vViewPosition.z);
      silver=clamp(silver+age*(1.51*grain+.81*(locks.g-.5)),0.,1.);
      shade+=.092*(locks.b-.5)+.058*(fine.r-.5);
      bump=flow*.000348;
      shine=min(.68,flow);
    }
    vec3 pale=vec3(.73,.734,.725)*(.203+.84*pigment);
    diffuseColor.rgb=mix(hair,pale,silver)*max(.159,shade+flow);
    diffuseColor.rgb+=vec3(.008,.006,.005)*(.667+flow)+vec3(.036,.015,.009)*fringe*fringe;
  }
  if(zone==0.||zone==8.){
    vec3 p=vLocal.xyz;
    vec4 pores=textureFade>0.?texture2D(fibre,vec2(p.x+.41*p.z,p.y+.19*p.z)*19.):vec4(.5);
    // Two frequencies of skin detail. Keep the tonal variation in the
    // low mips, fading the sharper relief at normal gameplay distances.
    float depth=textureFade*(1.-smoothstep(.0003,.0031,fwidth(p.y)));
    diffuseColor.rgb*=vec3(.915,.853,.856)*(.993+.101*(pores.r-.5)+.078*(pores.b-.5));
    bump=(pores.r-.5)*.000079*depth;
    if(zone==0.&&abs(p.x)>.219&&textureFade>0.){
      float x=abs(p.x);
      float wrist=1.-smoothstep(.004,.048,abs(x-.486));
      float crook=1.-smoothstep(.012,.064,abs(x-.354));
      float knuckle=smoothstep(.513,.553,x);
      float knuckles=wrist+.63*crook+knuckle;
      diffuseColor.rgb*=1.+knuckles*vec3(.021,-.052,-.067);
      float fold=thread(x-.478-.142*(body.z-.19),.0024)*wrist;
      diffuseColor.rgb*=1.-.163*fold;
      bump-=.00056*fold;
    }
    if((zone==8.||p.y>-.13)&&p.z>-.071){
      float x=abs(p.x);
      float front=smoothstep(-.064,.001,p.z);
      float age=max(0.,vLocal.w-1.);
      float child=vLocal.w<0.?1.:0.;
      // A single trilinear read replaces repeated analytic layers for the
      // bridge, tear troughs, orbital folds, philtrum, lips and age lines.
      // The neutral border at the jaw prevents seams in the distant mips.
      vec2 portraitUv=(p.xy+vec2(.096,.12))*vec2(2.6041667,4.6296296);
      if(zone==8.)portraitUv.x+=.5;
      vec4 tissue=texture2D(portraitField,portraitUv);
      float expression=.86*age*tissue.a;
      float relief=(tissue.b-.502)*.00191-.00064*expression;
      float shade=tissue.r*1.328125-1.-.391*expression;
      float blush=(tissue.g-.502)*2.03;
      float strength=front*(1.-.54*child);
      diffuseColor.rgb*=1.+strength*(vec3(.137,-.124,-.163)*blush+shade);
      bump+=strength*(relief+.000221*age*(pores.g-.5));
      float cupid=p.y+(zone==8.?.07:.061);
      float lips=1.-smoothstep(.62,1.14,length(vec2(x/.026,cupid/.01)));
      float bridge=1.-smoothstep(.24,1.1,length(vec2(x/.014,(p.y+.026)/.039)));
      float cheeks=1.-smoothstep(.11,1.18,length(vec2((x-.041)/.026,(p.y+.029)/.023)));
      float brow=1.-smoothstep(.008,.032,abs(p.y-.033));
      shine=front*(.79*bridge+.31*cheeks+.83*lips+.23*brow-.119*age);
      if(depth>0.&&front>0.){
        vec2 q=p.xy+vec2(.149*p.z,.073*p.z);
        vec4 spot=texture2D(fibre,q*3.91);
        float sprinkle=texture2D(fibre,q*1.87).r;
        float freckles=smoothstep(.693,.963,spot.r)*(.283+.717*smoothstep(.431,.782,sprinkle));
        float mottling=freckles*(cheeks+.53*bridge)*(.498+.531*age+.641*child);
        float blood=spot.b-.5;
        diffuseColor.rgb*=1.+depth*front*(vec3(.087,.027,.009)*blood-
          vec3(.214,.368,.427)*mottling+.091*age*(pores.r-.5));
        bump+=depth*front*(.000081*blood-.000083*mottling);
      }
      diffuseColor.rgb*=.915+.085*(1.-smoothstep(.048,.089,p.y));
    }
  }
  if(zone==2.||zone==3.||zone>=9.){
    vec2 loom=vec2(body.x+.61*body.z,body.y+.22*body.z);
    vec4 detail=textureFade>0.?texture2D(fibre,loom*6.8):vec4(.5);
    float nap=detail.a-.5;
    float fleck=textureFade>0.?(texture2D(fibre,loom*2.14).b-.5)*textureFade:0.;
    diffuseColor.rgb*=1.+.43*nap+.144*(detail.r-.5)+.14*fleck;
    bump=.00048*nap+.00021*(detail.r-.5);
    if((zone==2.||zone==9.||zone==10.)&&textureFade>0.){
      float x=abs(body.x);
      float armpit=1.-smoothstep(.011,.121,abs(x-.188));
      float upper=armpit*(1.-smoothstep(.018,.106,abs(body.y-.349)));
      float waist=1.-smoothstep(.017,.15,abs(body.y-.142));
      float y=body.y+.24*body.z+.074*x;
      float ripple=sin(123.*y+31.*x+1.7*fleck)*(.73+.27*sin(37.*x));
      float pleat=(.77*waist+.54*upper)*ripple;
      diffuseColor.rgb*=1.-.173*upper*textureFade+.108*pleat*textureFade;
      bump+=.00171*pleat;
    }
    if(zone==3.){
      float crease=sin(112.*body.y+30.*body.z+16.*body.x+4.*fleck);
      float pleat=(1.-smoothstep(.04,.19,abs(body.y+.414)))+.77*(1.-smoothstep(.023,.11,abs(body.y+.78)));
      bump+=.0011*pleat*crease;
      if(vLocal.w<0.){
        // Soft dark track pants. Follow the outer seam around the knee.
        float seam=.106-.099*body.y;
        float side=smoothstep(.01,.034,abs(body.x)-seam);
        float offset=body.z-.024-.018*sin(6.2*body.y+.19);
        float ribbon=side*(thread(offset,.007)+.58*thread(offset-.016,.0028));
        diffuseColor.rgb=vec3(.038,.057,.097)*(1.+.36*nap+.25*fleck);
        diffuseColor.rgb+=vec3(.56,.539,.491)*ribbon;
        bump+=.00071*ribbon;
      }
      diffuseColor.rgb*=1.+.091*pleat*crease;
    }
    if(zone==12.){
      // Fitted denim jacket with a worn yoke, bartacks and double-needle seams.
      float x=abs(body.x);
      float back=1.-smoothstep(-.094,-.017,body.z);
      float core=1.-smoothstep(.169,.208,x);
      float curve=.424-.38*x*x;
      float yoke=body.y-curve;
      float side=x-(.123+.11*(body.y-.19)+.006*sin(body.y*14.));
      float seam=min(abs(yoke),min(abs(side)+max(0.,body.y-curve),abs(body.y-.017)));
      float stitch=thread(seam-.0045,.00103)*(.73+.27*sin(835.*(x+body.y)));
      float border=back*core;
      diffuseColor.rgb*=vec3(.93,1.055,1.15)*(1.12+.31*fleck+.24*nap);
      diffuseColor.rgb*=1.+border*(.21*smoothstep(-.015,.016,yoke)-.45*thread(seam,.0027));
      diffuseColor.rgb+=vec3(.109,.091,.054)*stitch*border;
      float elbow=smoothstep(.269,.36,x)*(1.-smoothstep(.36,.48,x));
      float hem=core*(1.-smoothstep(.06,.18,body.y));
      float wrinkle=sin(body.y*86.+x*23.+body.z*33.+1.75*fleck);
      float fold=(elbow+.44*hem)*wrinkle;
      diffuseColor.rgb*=1.+fold*.18;
      bump+=.00184*fold+.0008*border*thread(seam-.003,.003);
      float sack=length(vec2(dot(body.xy-vec2(-.018,.297),vec2(.771,.637))/.2,
        dot(body.xy-vec2(-.018,.297),vec2(-.637,.771))/.112));
      diffuseColor.rgb*=1.-.48*back*(1.-smoothstep(.78,1.2,sack));
    }
    if(zone>=13.){
      vec2 q=vMapUv;
      float textureTone=1.+.45*nap+.251*(detail.r-.5)+.23*fleck;
      if(zone==13.){
        float edge=abs(q.x-.5);
        float line=thread(edge-.386,.017);
        diffuseColor.rgb=vec3(.017,.022,.025)*(.81+.31*textureTone);
        diffuseColor.rgb+=vec3(.066,.06,.051)*line*(.69+.31*sin(1326.*q.y));
        diffuseColor.rgb*=1.-.48*smoothstep(.43,.5,edge);
        float clasp=1.-smoothstep(.018,.019,abs(q.y-.463));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.133,.109),clasp*smoothstep(.012,.014,abs(q.y-.463)));
      }
      if(zone==14.||zone==15.){
        vec2 m=abs(q-.5);
        float seam=length(max(m-vec2(.315,.224),0.)*vec2(1.75,1.))-.255;
        float pipe=thread(seam+.029,.009);
        vec3 canvas=zone==14.?vec3(.019,.025,.027):vec3(.064,.081,.068);
        diffuseColor.rgb=canvas*textureTone*(1.-.35*smoothstep(-.06,.01,seam));
        diffuseColor.rgb+=vec3(.056,.044,.037)*pipe*(.57+.43*sin(293.*q.x+111.*q.y));
        if(zone==15.){
          float zip=thread(q.y-.874,.037)*(1.-smoothstep(.34,.415,m.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.009,.009),zip);
          diffuseColor.rgb+=vec3(.17,.162,.153)*zip*thread(q.y-.874,.012)*(.71+.29*sin(450.*q.x));
          vec2 tag=abs(q-vec2(.267,.38));
          float label=(1.-smoothstep(.101,.112,tag.x))*(1.-smoothstep(.131,.145,tag.y));
          float mark=thread(tag.y-.054+tag.x*.68,.015);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.363,.159,.066)*textureTone*(1.-mark*.67),label);
        }
      }
      if(zone==16.)diffuseColor.rgb=vec3(.254,.246,.22)*textureTone;
      if(zone==17.)diffuseColor.rgb=vec3(.325,.132,.036)*textureTone;
      if(zone==18.){
        float seam=thread(fract(q.x*6.)-.5,.011);
        float hem=thread(q.y-.041,.009);
        float panel=1.-smoothstep(.077,.09,abs(q.x-.5));
        vec2 xy=(q-vec2(.5,.233))*vec2(3.36,1.);
        float badge=1.-smoothstep(.101,.112,length(xy));
        float mark=thread(length(xy)-.087,.006)+thread(abs(xy.x)-.031+.66*xy.y,.011);
        diffuseColor.rgb=vec3(.51+.39*panel-.235*seam-.24*hem)*textureTone;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.053+.78*mark),badge*panel);
        bump+=.0009*(hem-seam);
      }
      if(zone==19.){
        float stitch=thread(q.y-.914,.012)*(.79+.21*sin(324.*q.x));
        diffuseColor.rgb=vec3(.21+.39*stitch)*textureTone;
      }
    }
  }
`

export const surfaceNormal=`
  // Camera-space surface gradient with no tangents or extra vertex streams.
  if(textureFade>0.){
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 ax=cross(sy,normal),ay=cross(normal,sx);
    float det=dot(sx,ax);
    vec3 slope=(ax*dFdx(bump)+ay*dFdy(bump))*sign(det)/max(.000000013,abs(det));
    normal=normalize(normal-textureFade*slope*min(1.,.265/max(length(slope),.001)));
  }
`
