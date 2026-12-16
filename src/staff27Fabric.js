import {Color,Vector3} from 'three'

// The garment is patterned in rest space, before the arms bend. The
// existing fibre map and the vertex cavity shading show through the dye.
// Each shop shares one shader. Only its dyes, cut and eye origin change.
const apron=0,polo=1,lapel=2,overshirt=3
// Adult base, portrait, stature, build, glasses, complexion, stubble/age,
// hair multipliers, cut, cloth, facing, stitching. Row = cast27 look.
const designs=[
 [7, 7,1.059,.969,1,1.02,0,   [.65,.52,.43],  lapel,     0x273d40,0xf3e6cc,0xd4a754],
 [4, 4,1.023,1.03,0,.91,.41,  [1.3,.85,.56],  apron,     0xe8ddc7,0x1b3f39,0xc39a55],
 [1,17,1.026,1.09,1,.95,1.51, [1.4,1.2,1.09], apron,     0xf1e6cd,0x924237,0xf1d797],
 [0,16,1.048,.967,1,.98,.12,  [.64,.55,.59],  overshirt, 0x363743,0x23212a,0xe03b84],
 [5,13,1.081,1,   0,.89,0,    [.65,.56,.46],  lapel,     0xa91a33,0xf5f2ee,0xfbd4cc],
 [6,22,1.019,1.01,0,1.02,.18, [2.1,1.46,.95], polo,      0x153a50,0x0e2537,0xb5da4c],
 [1, 1,1.086,1.01,0,.84,0,    [.67,.59,.48],  polo,      0x235287,0x1b304a,0x95d6fc],
 [2,10,1.005,.989,0,.86,1.29, [1.1,1.02,.97], overshirt, 0x643431,0x392924,0xe0bc91],
 [3,19,1.079,1.04,0,.98,0,    [1.7,1.15,.81], lapel,     0x363041,0xd9a791,0xc99e60],
 [4,12,1.054,1.07,1,.97,.27,  [1.04,.93,.84], polo,      0x154d98,0x112e59,0xf7c640],
 [7,15,1.04, 1.06,0,1.08,1.27,[1.6,1.26,.96], polo,      0x362f2d,0x212125,0xef822b],
 [0, 8,.987,1.02, 0,.83,.05,  [1.83,1.26,.8], polo,      0x263f76,0x182844,0xf2dfb0],
 [5,21,1.055,.931,1,.96,0,    [2.1,1.04,.67], lapel,     0x2c222f,0xb77283,0xe7bca7],
 [6,14,1.031,1.05,1,.93,.55,  [.57,.51,.46],  apron,     0xf8e7df,0x723640,0xeab2a3],
 [3,11,1.107,.978,0,.93,0,    [.54,.43,.38],  overshirt, 0x4c5e50,0x364635,0xe6cba6]
]

export function workwear({look,name}){
 const [model,portrait,scale,width,frames,tone,age,hair,cut,cloth,facing,trim]=designs[look]
 const dye=new Float32Array([...hair,frames, 1,1,1,0, .56,.57,.62,0, .68,.63,.61,0,
   tone,tone**1.37,tone**1.62,age])
 return {model,portrait,name,scale,width,dye,fabric,tailor(shader,eye){
   shader.uniforms.workPattern={value:new Vector3(cut,eye.y,eye.z)}
   shader.uniforms.workCloth={value:new Color(cloth)}
   shader.uniforms.workFacing={value:new Color(facing)}
   shader.uniforms.workTrim={value:new Color(trim)}
   shader.fragmentShader='uniform vec3 workPattern,workCloth,workFacing,workTrim;\n'+shader.fragmentShader
 }}
}

const fabric=`
 if(zone==2.||zone==9.||zone==10.){
   vec3 q=vLocal.xyz+vec3(0.,workPattern.yz);
   float x=abs(q.x);
   float y=q.y+.078*x;
   float front=smoothstep(.012,.071,q.z)*(1.-smoothstep(.151,.192,x));
   float weave=clamp(.56+dot(diffuseColor.rgb,vec3(.21,.59,.2)),.57,1.25);
   vec3 cloth=workCloth;
   float stitch=0.;
   float brass=0.;
   if(workPattern.x<.5){
     // Tapered bib, folded canvas edges, divided pocket and brass snaps.
     float edge=x-(.091+.167*(.403-y));
     float strap=thread(x-.073+.118*(y-.405),.014)*smoothstep(.39,.407,y);
     float bib=(1.-smoothstep(-.003,.003,edge))*(1.-smoothstep(.398,.405,y));
     float tie=thread(y-.151,.019);
     float seam=min(abs(y-.396),abs(edge+.006));
     float pouch=thread(x,.085)*thread(y-.224,.049);
     cloth=mix(cloth,workFacing*(1.+.118*pouch),max(tie,front*max(bib,strap)));
     stitch=front*(bib*thread(seam,.0014)+pouch*thread(y-.269,.0018)+
       pouch*thread(q.x+.018,.0013)+strap*thread(x-.066+.118*(y-.405),.0013));
     brass=front*thread(length(vec2(x-.074,y-.386)),.006);
     bump+=front*(.0019*bib+.0008*pouch+.0013*strap);
   }else if(workPattern.x<1.5){
     // A contrast collar, sleeve bands, folded placket and two buttons.
     float collar=y-.426-.86*x;
     float rib=thread(collar,.023)*front;
     float cuff=smoothstep(.194,.242,x)*thread(x+.044*y-.26,.019);
     float strip=thread(x,.018)*thread(y-.395,.046)*front;
     cloth=mix(cloth,workFacing,max(max(cuff,rib),.67*strip));
     stitch=max(cuff*thread(x+.044*y-.273,.0045),rib*thread(collar+.015,.004));
     brass=strip*thread(x,.004)*max(thread(y-.389,.004),thread(y-.364,.004));
     bump+=.0016*rib+.0012*strip;
   }else if(workPattern.x<2.5){
     // Pressed lapels about the lighter inner blouse.
     float edge=x-.306*(y-.209);
     float lapel=thread(edge-.02,.02)*front*smoothstep(.19,.29,y);
     float inside=(1.-smoothstep(-.002,.002,edge))*front;
     cloth=mix(cloth*(1.+.32*lapel),workFacing,inside);
     stitch=lapel*thread(edge-.034,.0014);
     brass=front*thread(length(vec2(q.x+.016,y-.186)),.0085);
     bump+=.0023*lapel-.0014*inside;
   }else{
     float flap=front*thread(x-.082,.043)*thread(y-.356,.018);
     float pocket=front*thread(x-.082,.043)*thread(y-.307,.052);
     float placket=front*thread(x,.017);
     float button=thread(x,.004)*thread(mod(y+.014,.078)-.039,.004);
     cloth=mix(cloth,workFacing,.58*max(flap,max(.52*pocket,placket)));
     stitch=flap*thread(y-.343,.0016)+placket*thread(x-.014,.0013);
     brass=front*(button+flap*thread(x-.082,.004)*thread(y-.355,.004));
     bump+=.0018*flap+.001*pocket+.0013*placket;
   }
   // Small enamel employee pin. Its contrast stripe matches the store.
   vec2 pin=q.xy-vec2(.092,.335);
   float clip=front*thread(pin.x,.033)*thread(pin.y,.012);
   cloth=mix(cloth,workTrim,clamp(.68*stitch+brass,0.,1.));
   cloth=mix(cloth,mix(vec3(.77,.738,.664),workTrim,thread(pin.x+.024,.009)),clip);
   cloth*=1.-.59*clip*thread(pin.y-.001,.002)*thread(pin.x-.006,.016);
   bump+=.0012*(clip+brass)+.00047*stitch;
   diffuseColor.rgb=cloth*weave*vTone.rgb;
 }
`
