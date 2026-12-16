import * as T from 'three'

// A single 512 × 256 sheet shared by all near panes. Two rows of 128px
// cells: three far walls and a side wall, three sets of foreground objects
// and a parquet. Empty foreground pixels genuinely reveal the wall behind.
export function windowRooms27(){
  const sheet=document.createElement('canvas')
  sheet.width=512;sheet.height=256
  const g=sheet.getContext('2d',{willReadFrequently:true})
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const fade=(top,bottom,y,h)=>{
    const k=g.createLinearGradient(0,y,0,y+h)
    k.addColorStop(0,top);k.addColorStop(1,bottom)
    return k
  }
  const oval=(c,x,y,w,h,a=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
  }
  const soft=(x,y,w,h,r)=>{
    g.beginPath()
    if(g.roundRect)g.roundRect(x,y,w,h,r)
    else g.rect(x,y,w,h)
    g.fill()
  }
  const gloss=(lo,mid,hi,x,w)=>{
    const k=g.createLinearGradient(x,0,x+w,0)
    k.addColorStop(0,lo);k.addColorStop(.33,mid);k.addColorStop(1,hi)
    return k
  }
  function shade(x,y,w,h){
    g.beginPath();g.moveTo(x-w*.32,y);g.lineTo(x+w*.32,y)
    g.lineTo(x+w*.5,y+h);g.lineTo(x-w*.5,y+h);g.closePath()
    g.fillStyle=gloss('#795238','#d8a064','#74381d',x-w*.5,w);g.fill()
    oval('#663722',x,y+h,w*.5,1.1);oval('#f3cf99',x,y+h,w*.426,.7)
    oval('#eab57b',x,y,w*.32,.54)
  }
  function painting(x,y,w,h){
    fill('#2a231d',x,y,w,h)
    fill('#ceb68e',x+1,y+1,w-2,h-2)
    fill(fade('#7196a0','#e1c79f',y,h),x+3,y+3,w-6,h-6)
    g.beginPath();g.moveTo(x+3,y+h-4)
    for(let j=0;j<=8;j++)g.lineTo(x+3+j*(w-6)/8,y+h*(.47+.16*Math.sin(j*2)))
    g.lineTo(x+w-3,y+h-4);g.fillStyle='#344e50';g.fill()
  }
  function books(x,y,w,count){
    fill(gloss('#4d3423','#a47750','#452e23',x,w),x,y,w,count*16+3)
    fill('#221d1a',x+2,y+2,w-4,count*16)
    for(let j=0;j<count;j++){
      const b=y+16*j+16
      for(let k=0;k*3<w-7;k++){
        const high=8+(13*j+11*k)%6
        fill(['#616c7b','#b47953','#ad9a77','#9d5541','#54837b'][(k+j)%5],x+3+3*k,b-high,2.6,high)
        fill('#ded0a35e',x+3+3*k,b-high+2,2.4,1)
        fill('#140a083f',x+5+3*k,b-high,.85,high)
      }
      fill(fade('#11080677','#16060900',b-14,6),x+2,b-14,w-4,6)
      fill('#8f603f',x,b,w,1.8);fill('#b1876c',x,b,w,.67)
    }
  }
  function plant(x,y){
    for(let i=0;i<16;i++){
      const a=2.399*i,dx=12*Math.sin(a),dy=-18+9*Math.cos(a)
      g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy)
      g.strokeStyle='#34442d';g.stroke()
      oval(['#435337','#203e32','#839447','#426449'][i%4],x+dx,y+dy,5.3,2.4,Math.sin(a))
    }
    fill(gloss('#793d28','#bf7358','#633121',x-6,12),x-6,y,12,9)
    fill('#42231c8e',x-6,y,12,2.7)
    fill(gloss('#9e5a3b','#e39e74','#965439',x-7,14),x-7,y-1,14,2)
  }
  for(let i=0;i<8;i++){
    g.save();g.translate(i%4*128,i<4?0:128)
    g.beginPath();g.rect(0,0,128,128);g.clip()
    if(i<4){
      fill(fade(['#bda67c','#b2b1a2','#c2a894','#9d8a70'][i],'#665043',0,120),0,0,128,128)
      fill('#30231f',0,122,128,6)
      fill('#ddd6b8',0,2,128,2)
      if(i===3){
        fill('#654732',70,24,43,104)
        fill('#483827',73,27,37,101)
        for(let j=0;j<2;j++)fill('#785a40',76,30+j*47,31,41)
        fill('#d5a765',78,75,5,2)
        painting(18,37,30,26)
      }else{
        const x=[49,23,67][i]
        fill('#4e392e',x-4,23,53,65)
        fill('#d1bea4',x-3,24,51,63)
        fill(fade('#87adc3','#e0daba',27,54),x,27,45,56)
        fill('#635849',x+21,27,2,57);fill('#635849',x,44,45,2)
        fill('#b79c75',x-5,87,55,3)
        for(const side of [0,1]){
          const a=x+(side?40:-5)
          for(let j=0;j<10;j++)fill(j%3===0?'#a6967eac':'#e9dfcc9f',a+j,20,1,79)
        }
        if(i===0)books(8,40,32,5)
        if(i===1){painting(81,39,35,28);books(77,87,46,2)}
        if(i===2){painting(13,36,39,33);books(3,85,55,2);plant(82,77)}
      }
      for(const side of [0,1]){
        const x=128*side,k=g.createLinearGradient(x,0,x+(side?-1:1)*23,0)
        k.addColorStop(0,'#1413138e');k.addColorStop(1,'#17151400')
        fill(k,0,0,128,128)
      }
      fill(fade('#241b177f','#22161300',0,28),0,0,128,28)
    }else if(i===4){
      fill('#422c1d',15,86,69,42)
      for(let j=0;j<3;j++){
        const y=89+j*13
        fill(fade('#915b32','#633e27',y,11),18,y,63,11)
        for(let k=0;k<8;k++)fill('#2c120f38',19+17*Math.sin(2*j+k)**2,y+k*1.3,24+15*Math.cos(k)**2,.61)
        fill('#ba8c53',18,y,63,.62)
        fill('#281a13',45,y+5,8,2)
        fill('#c59b5d',45,y+5,8,.8)
      }
      fill(fade('#c89059','#704025',84,3),13,84,73,3);plant(59,75)
      fill('#452f24',90,0,1,44)
      shade(90,38,20,8)
    }else if(i===5){
      for(const x of [47,63])fill('#33251e',x,70,2,54)
      for(let j=0;j<2;j++)fill('#673d2c',47,71+j*7,18,5)
      fill('#422e22',46,94,20,4)
      fill(fade('#332319','#684730',89,16),65,89,46,39)
      fill(fade('#bc8d58','#77503a',86,4),63,86,51,4)
      fill('#d5b383',63,86,51,.63)
      plant(84,77)
      fill('#33271e',38,0,1.3,44)
      shade(39,36,24,12)
    }else if(i===6){
      books(81,36,43,6)
      fill('#4c352a',46,58,1.6,68)
      shade(47,47,23,15)
      fill(fade('#89463b','#522b20',78,27),0,78,71,50)
      for(let j=0;j<2;j++){
        const x=1+j*34
        g.fillStyle=gloss('#542c27','#9a5145','#71332a',x,33)
        soft(x,76+j,33,26,3)
        fill('#37232275',x+1,98,31,1)
      }
      fill(fade('#c17b5c','#6f3528',102,9),0,102,72,11)
      g.save();g.translate(55,91);g.rotate(-.19)
      g.fillStyle=gloss('#908365','#dec09a','#9f835f',-10,20)
      soft(-10,-10,20,20,3)
      for(let k=-7;k<9;k+=5)fill('#69594993',k,-9,1,18)
      g.restore()
      g.fillStyle=gloss('#5d3028','#a15541','#783b31',65,13)
      soft(65,92,13,39,5)
    }else{
      for(let j=0;j<16;j++)for(let k=-1;k<5;k++){
        const x=32*k+(j%2)*16
        fill('#3a3026',x,j*8,32,8)
        fill(['#935831','#734734','#a36a3e','#764b37'][(k+5+3*j)%4],x,j*8,31.6,7.2)
      }
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// All four vertices share an atlas cell and a room code. Choose the
// arrangement here, before rasterization. Flat interpolation preserves
// integer cell indices without adding any per-pane attributes.
export const roomVertex27=`
flat out vec4 vRoom27;
vec4 windowType27(vec2 uv,float code,vec3 ray) {
  // The exact fade ends at 17 m. The 7 m margin is wider than the
  // largest diagonal on these cells, so both triangles fade together.
  if(code<.001||dot(ray,ray)>576.)return vec4(0.);
  vec2 px=vec2(uv.x,1.-uv.y)*vec2(2048.,3584.);
  bool square=px.y>=2304.&&px.y<2560.;
  bool classic=px.y<320.||(px.y<640.&&px.x<1024.);
  if(!(classic||square))return vec4(0.);
  float cell=floor(px.x/256.)+(square?12.:floor(px.y/320.)*8.);
  float seed=floor(code*255.+.5);
  float flip=mod(floor(seed/9.)+cell,2.)*2.-1.;
  float decor=mod(seed+cell,3.);
  float furniture=mod(floor(seed/3.)+floor(cell*.5),3.);
  float front=.83+.112*mod(cell+seed,4.);
  return vec4(decor,furniture,front,flip*(square?.414:.366));
}
`

// Only w0..w19 contain the atlas interiorRoom painting. Replace the view
// behind those panes, never the glass, joinery or emissive coverage.
export const paneRooms27=`
uniform sampler2D roomSheet27;
flat in vec4 vRoom27;

// The colour and alpha represent the same surface at each distance. Use
// an explicit mip inside divergent branches, with a two-texel bleed guard.
vec4 roomTex27(float slot,float row,vec2 uv,float mip) {
  vec2 p=vec2(slot,row)+(.02+.96*clamp(uv,vec2(0.),vec2(1.)));
  return textureLod(roomSheet27,p*vec2(.25,.5),mip);
}

vec3 roomView27(vec4 pane, vec2 uv, vec3 ray, vec3 n, vec3 tint, float facing) {
  float r2=dot(ray,ray);
  if(r2>=289.||facing<=.075||abs(n.y)>.95)return pane.rgb;

  // In the square family the original artist put one more blue-grey
  // wash over the glass before adding the curtains. Undo its coverage
  // analytically, keeping every foreground texel at its original UV.
  bool square=abs(vRoom27.w)>.39;
  vec2 paneUV=vec2(fract(uv.x*8.),1.-fract((1.-uv.y)*(square?14.:11.2)));
  float wash=square?.302+.376*max(.95703125-paneUV.y,0.):0.;
  float clearAlpha=.24+.76*wash;
  float cover=(pane.a-clearAlpha)/(1.-clearAlpha);
  float light=(1.-smoothstep(.016,.279,cover))*(1.-smoothstep(25.,289.,r2));
  float z=-dot(ray,n);
  if(light<=.001||z<=.001)return pane.rgb;
  light*=smoothstep(.075,.335,facing);

  // Project from the glass into a 3.6 x 2.8 m room, in wall-local axes.
  // Keep one axis convention on every azimuth, including tilted casements.
  vec3 right=normalize(vec3(n.z,0.,-n.x));
  vec2 slope=vec2(dot(ray,right)*sign(vRoom27.w),dot(ray,cross(n,right)))/(z*vec2(3.6,2.8));
  vec2 origin=(paneUV-.5)*vec2(vRoom27.w,.535)+vec2(.5,.557);
  vec2 exitZ=abs(step(vec2(0.),slope)-origin)/max(abs(slope),vec2(.00001));
  float depth=2.27+.16*vRoom27.x;
  float t=min(depth,min(exitZ.x,exitZ.y));
  vec2 p=origin+slope*t;
  float mip=clamp(.5*log2(max(1.,r2*.054)),0.,1.75);
  vec3 backdrop;
  if(t>=depth){
    backdrop=roomTex27(vRoom27.x,1.,p,mip).rgb;
  }else if(exitZ.x<exitZ.y){
    backdrop=roomTex27(3.,1.,vec2(t/depth,p.y),mip).rgb*(.57+.23*p.x);
  }else if(slope.y<0.){
    backdrop=roomTex27(3.,0.,vec2(p.x,t/depth),mip).rgb*.53;
  }else{
    backdrop=vec3(.279,.24,.186)*(.43+.45*t/depth);
  }
  // Foreground cut-outs sit at a different, shallower physical depth.
  // They vanish at the box sides rather than gliding across the wall.
  float front=vRoom27.z;
  if(t>front){
    vec4 obj=roomTex27(vRoom27.y,0.,origin+slope*front,mip);
    backdrop=mix(backdrop,obj.rgb,obj.a);
  }
  float shade=.82+.18*smoothstep(.0,.4,paneUV.y);
  vec3 interior=(backdrop*(.34-.219*wash)*shade+vec3(.009,.013,.017))*tint;
  return mix(pane.rgb,interior,light*.96);
}
`
