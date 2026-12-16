import * as T from 'three'

// Kralja Petra I 109. Local x follows the 77.47 m platform edge of
// OSM way 397304220. The positive z side faces the apron of 397484970.
// Storey heights, signage, finishes and vehicles are artistic estimates.
const {sin,cos,PI,hypot,abs}=Math
const X=-440.31,Z=88.51,A=Math.atan2(-59.97,49.05)
const C=cos(A),S=sin(A)
const yard=(x,z)=>[X+C*x+S*z,Z-S*x+C*z]
const white=0xe8e5d8,wall=0xc7bca4,cement=0xaaa9a2,clay=0x975745
const dark=0x141b20,rubber=0x222327,blue=0x234264,steel=0x818789
const zinc=0xb1b8b8,iron=0x414947,black=0x101316,ochre=0xd9a33f
const bay=i=>5.8+i*7.78
const columns=Array.from({length:11},(_,i)=>.98+i*7.56)
const benches=[10.1,33.1,49.9,70.6]
const coaches=[
  {x:bay(2),z:9.38,a:-.29,paint:0x245480,line:0xb29956},
  {x:bay(5),z:9.38,a:-.29,paint:0x963b36,line:0x393e49}
]
const bounds=(x,z,w,d,h,a=0)=>[...yard(x,z),w,d,h,A+a]
export const stationBlocks=[
  ...coaches.map(({x,z,a})=>bounds(x,z,2.53,11.68,3.58,a)),
  ...columns.map(x=>bounds(x,2.39,.28,.31,4.37)),
  ...benches.map(x=>bounds(x,.81,2.63,.62,.96))
]

const RGB=new Map()
function color(c){
  if(Array.isArray(c))return c
  if(!RGB.has(c))RGB.set(c,new T.Color(c).toArray())
  return RGB.get(c)
}
function shade(c,n){return color(c).map(v=>v*n)}
function canvas(w,h){
  if(typeof document==='undefined')return null
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
function texture(c,repeat=false){
  if(!c)return null
  const tex=new T.CanvasTexture(c)
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
function aggregate(){
  const c=canvas(256,256)
  if(!c)return null
  let seed=915
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const ctx=c.getContext('2d'),data=ctx.createImageData(256,256)
  for(let i=0;i<data.data.length;i+=4){
    const v=217+38*rnd()
    data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v;data.data[i+3]=255
  }
  ctx.putImageData(data,0,0)
  for(let i=0;i<500;i++){
    ctx.fillStyle='rgba(48,41,29,'+(.022+.069*rnd())+')'
    ctx.fillRect(257*rnd(),256*rnd(),.4+rnd()*1.3,1+rnd()**3*51)
  }
  return texture(c,true)
}

// One generated sign sheet. All lettering and artwork is drawn locally.
function signage(){
  const c=canvas(1024,1024)
  if(!c)return null
  const p=c.getContext('2d')
  function rect(x,y,w,h,fill){p.fillStyle=fill;p.fillRect(x,y,w,h)}
  function word(str,x,y,w,h,fill,font='Arial'){
    p.fillStyle=fill;p.font='bold '+h+'px '+font
    p.textBaseline='middle';p.textAlign='center'
    p.fillText(str,x,y,w)
  }
  const navy='#183450',sand='#ece7d9',orange='#fab344'
  rect(0,0,1024,1024,navy)
  rect(2,2,1020,105,'#29435c')
  word('АУТОБУСКА СТАНИЦА',512,55,980,80,sand)
  rect(3,114,1018,122,sand)
  word('С В И Л А Ј Н А Ц',512,180,967,105,navy)
  for(let i=0;i<10;i++){
    const u=102*i
    rect(u+3,242,97,132,sand)
    rect(u+6,245,91,126,'#204973')
    word('ПЕРОН',u+51,265,78,18,sand)
    word(String(i+1),u+51,326,78,90,'white')
  }
  const destinations=['БЕОГРАД','ЈАГОДИНА']
  for(let i=0;i<2;i++){
    const y=380+i*91
    rect(0,y,598,88,'#181917')
    word(destinations[i],298,y+46,565,76,'#ffa334','Consolas')
    for(let j=0;j<88;j+=4)rect(0,y+j,598,.8,'rgba(0,0,0,.43)')
    rect(604,y,418,88,sand)
    rect(608,y+2,42,84,'#144081')
    word('SRB',628,y+67,32,15,'white')
    word(i?'SV   202-RS':'SV   114-AS',837,y+47,346,62,'#171b23')
    rect(747,y+27,16,22,'#b73536')
  }
  rect(0,566,437,70,'#1f4c70')
  word('БИЛЕТАРНИЦА',218,604,406,53,sand)
  rect(441,566,418,70,'#1f4c70')
  word('ЧЕКАОНИЦА',650,604,378,53,sand)
  rect(0,644,403,376,sand)
  rect(6,650,391,42,navy)
  word('ПОЛАСЦИ   /   POLASCI',199,673,374,28,sand)
  const board=['Београд','Деспотовац','Јагодина','Марковац','Велика Плана','Медвеђа','Београд','Ћуприја','Јагодина','Ресавица']
  board.forEach((name,i)=>{
    const y=714+i*31
    if(i%2===0)rect(6,y-15,391,31,'#d5d5cb')
    word(name,124,y,213,19,navy)
    word((6+i).toString().padStart(2,'0')+':'+['10','35','20','00'][i%4],289,y,79,20,navy)
    word(String(i%8+1),363,y,30,19,navy)
  })
  rect(412,643,610,144,'#263646')
  rect(412,796,610,92,'#264960')
  word('УЛАЗ   /   ENTRANCE',717,845,559,57,'#f5f5e8')
  rect(416,897,610,121,'#e8dcc3')
  word('КАФЕ    •    ПЕКАРА',715,959,540,59,'#743c32')
  // Station clock.
  rect(860,572,15,33,'white')
  p.save();p.translate(942,607);p.scale(.84,.84)
  p.beginPath();p.arc(0,0,52,0,PI*2);p.fillStyle=sand;p.fill()
  for(let i=0;i<12;i++){rect(-2,-48,4,9,navy);p.rotate(PI/6)}
  p.rotate(-1.04);rect(-2,-29,5,31,navy);p.rotate(2.15);rect(-1,-39,3,43,navy)
  p.restore()
  rect(864,666,145,113,'#263646')
  word('109',937,723,139,71,sand)
  // Keep the operator's mark clear of the street number.
  rect(413,657,445,126,'#263646')
  word('Р Е С А В А',632,703,416,68,sand)
  word('С В И Л А Ј Н А Ц',632,758,347,28,orange)
  return texture(c)
}
function contactMap(){
  const c=canvas(128,128)
  if(!c)return null
  const p=c.getContext('2d'),data=p.createImageData(128,128)
  for(let i=0;i<128*128;i++){
    const r=(abs((i%128-63.5)/64)**5+abs(((i>>7)-63.5)/64)**5)**.2
    data.data[i*4+3]=202*(1-T.MathUtils.smoothstep(r,.43,.997))
  }
  p.putImageData(data,0,0)
  return texture(c)
}

// Accumulate indexed geometry directly into the five station batches.
let frame=null
function localPoint([x,y,z]){
  if(!frame)return [x,y,z]
  return [frame.x+x*frame.c+z*frame.s,y,frame.z-x*frame.s+z*frame.c]
}
function batch(scale=0,solid=null){
  const pos=[],rgb=[],uv=[],idx=[],lots27=[]
  function face(a,b,c,d,tint,rect=null,upper=null){
    rect=rect||solid
    const start=pos.length/3
    const w=scale?hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/scale:1
    const h=scale?hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2])/scale:1
    const u=rect?rect[0]/1024:0,v=rect?1-(rect[1]+rect[3])/1024:0
    const U=rect?u+rect[2]/1024:w,V=rect?v+rect[3]/1024:h
    const low=color(tint),high=upper?color(upper):low
    pos.push(...localPoint(a),...localPoint(b),...localPoint(c),...localPoint(d))
    rgb.push(...low,...low,...high,...high)
    uv.push(u,v,U,v,U,V,u,V)
    idx.push(start,start+1,start+2,start,start+2,start+3)
  }
  function box(x,y,z,w,h,d,tint){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z+d/2,r=z-d/2
    const F=[a,l,f],G=[b,l,f],H=[b,t,f],I=[a,t,f],J=[a,l,r],K=[b,l,r],L=[b,t,r],M=[a,t,r]
    face(F,G,H,I,tint);face(K,J,M,L,tint)
    face(J,F,I,M,tint);face(G,K,L,H,tint)
    face(I,H,L,M,tint);face(J,K,G,F,tint)
  }
  function plate(x,y,z,w,h,tint,angle=0,rect=null,upper=null){
    const u=cos(angle)*w/2,v=-sin(angle)*w/2
    face([x-u,y-h/2,z-v],[x+u,y-h/2,z+v],[x+u,y+h/2,z+v],[x-u,y+h/2,z-v],tint,rect,upper)
  }
  function floor(x,y,z,w,d,tint,angle=0){
    const pt=(a,b)=>[x+cos(angle)*a+sin(angle)*b,y,z+cos(angle)*b-sin(angle)*a]
    face(pt(-w/2,d/2),pt(w/2,d/2),pt(w/2,-d/2),pt(-w/2,-d/2),tint)
  }
  function finish(group,mat,name,cast=true){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx);geo.userData.lots27=lots27;geo.computeVertexNormals()
    geo.rotateY(A);geo.translate(X,0,Z);geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=cast;mesh.receiveShadow=!mat.transparent;mesh.name=name
    group.add(mesh)
  }
  return {box,face,plate,floor,finish,stamp:key=>lots27.push(key,pos.length)}
}

function terminal({stone,enamel,panes,sign,shadeFloor}){
  const box=stone.box,metal=enamel.box,tag=(x,y,z,w,h,r,a=0)=>sign.plate(x,y,z,w,h,0xffffff,a,r)
  const label=[8,8,1008,93],title=[10,119,1004,111]
  // Setbacks are measured along the orthogonal edges of the OSM footprint.
  const wings=[
    [0,12.66,8.27,4.45],[12.66,23.63,24.05,5.52],
    [23.63,29.92,19.76,4.87],[29.92,45.25,25.23,7.36],
    [45.25,58.72,33.05,7.36],[58.72,75.03,25.77,5.53],
    [75.03,77.48,7.48,4.45]
  ]
  for(const [l,r,d,h] of wings){
    const w=r-l,x=(l+r)/2
    box(x,h/2,-d/2,w,h,d,wall)
    box(x,.223,-d/2,w+.026,.455,d+.026,cement)
    box(x,h-.12,-d/2,w+.06,.26,d+.06,cement)
    metal(x,h+.059,-d/2,w+.21,.121,d+.19,iron)
    for(let j=l+.5;j<r;j+=1.52)enamel.floor(j,h+.13,-d*.5,.026,d-.09,steel)
    for(const y of h>7?[1.94,5.34]:[1.94]){
      for(let u=l+1.38;u<r-.64;u+=2.39){
        if(y<2&&r>73&&u>68)continue
        const n=Math.floor(u*1.63+y)
        enamel.plate(u,y,-d-.02,1.81,1.819,white,PI)
        panes.plate(u,y,-d-.032,1.66,1.68,n%5===3?0x313c42:0x1d2932,PI,null,n%5===3?0x726658:0x485663)
        if(n%7===2){
          const depth=n%2===1 ? .41 : .82
          for(let j=0;j<5;j++)enamel.plate(u,y+.79-depth*j/5,-d-.047,1.66,.145,steel,PI)
        }
        enamel.plate(u,y,-d-.054,.082,1.7,white,PI)
        enamel.plate(u,y+.43,-d-.056,1.68,.067,white,PI)
        metal(u,y-.887,-d-.077,1.78,.102,.2,cement)
      }
    }
    if(h>7){
      box(x,5.56,.077,w-.08,2.12,.19,clay)
      for(let u=l+1.23;u<r-.7;u+=2.31){
        panes.plate(u,5.71,.193,1.81,1.57,0x233241,0,null,0x486479)
        enamel.plate(u,5.71,.207,.096,1.58,white)
        enamel.plate(u,6.06,.209,1.81,.07,white)
        metal(u,4.89,.198,1.93,.088,.21,cement)
      }
      for(const sx of [-1,1]){
        const a=x+sx*w*.24
        metal(a,h+.51,-d*.61,2.74,.8,1.71,steel)
        metal(a,h+.92,-d*.61,2.92,.107,1.8,cement)
        for(let o=0;o<6;o++)enamel.plate(a,h+.261+o*.096,-d*.61+.86,2.41,.035,iron)
      }
    }
  }
  // Rainwater pipes, louvres and service doors on the office wings.
  for(const [x,d,h] of [[.34,8.27,4.45],[23.29,24.05,5.52],[30.22,25.23,7.36],[58.33,33.05,7.36],[74.72,25.77,5.53]]){
    metal(x,h*.5,-d-.116,.122,h-.19,.124,steel)
    for(let y=.65;y<h;y+=2.31)metal(x,y,-d-.116,.19,.049,.163,iron)
  }
  for(const [x,z,s] of [[12.66,-16.41,-1],[45.25,-29.2,-1],[58.72,-29.55,1],[0,-4,-1]]){
    const a=s*PI/2
    for(let i=0;i<2;i++){
      const u=z-1.27+2.67*i
      enamel.plate(x+s*.025,2.31,u,2.34,2.07,white,a)
      panes.plate(x+s*.041,2.31,u,2.18,1.89,0x1c2732,a,null,0x41535d)
      enamel.plate(x+s*.055,2.31,u,.087,1.91,zinc,a)
      enamel.plate(x+s*.055,2.68,u,2.2,.096,zinc,a)
      metal(x+s*.1,1.25,u,.23,.112,2.37,cement)
    }
    if(x>40){
      metal(x+s*.237,5.31,z,.458,.93,1.47,zinc)
      for(let i=0;i<8;i++)enamel.plate(x+s*.477,5.032+i*.083,z,1.174,.043,iron,a)
    }
  }
  for(let i=0;i<2;i++){
    const x=69.68+i*2.62
    box(x,1.699,-25.88,2.64,3.409,.17,iron)
    enamel.plate(x,1.669,-25.981,2.27,3.23,steel,PI)
    for(let j=0;j<24;j++)enamel.plate(x,.17+j*.132,-25.994,2.26,.023,iron,PI)
    metal(x,3.416,-26.023,2.622,.235,.293,zinc)
  }
  // The approach from Kralja Petra sees the long eastern shopfront.
  for(let i=0;i<7;i++){
    const z=-9.12-i*2.48
    const door=i===2||i===3
    if(door){
      panes.plate(75.076,1.744,z,2.31,3.27,0x19232a,PI/2,null,0x49585d)
      enamel.plate(75.11,1.48,z,.101,2.96,steel,PI/2)
      for(const s of [-1,1]){
        metal(75.173,1.282,z+s*.19,.075,.531,.032,zinc)
        enamel.plate(75.108,.213,z+s*.61,1.024,.18,steel,PI/2)
      }
    }else{
      panes.plate(75.085,2.02,z,2.31,2.81,0x263039,PI/2,null,i>4?0x5d5950:0x435667)
      metal(75.099,.56,z,.24,.16,2.46,clay)
      box(75.089,.296,z,.143,.561,2.468,wall)
      if(i===1||i===4)tag(75.107,1.73,z,1.15,1.18,[3,647,398,370],PI/2)
      if(i===6)tag(75.107,1.83,z,2.06,.5,[419,905,599,108],PI/2)
    }
    metal(75.091,1.823,z-1.212,.19,3.41,.148,steel)
    enamel.plate(75.129,2.62,z,2.31,.088,zinc,PI/2)
  }
  box(75.798,.069,-16.75,1.806,.136,17.48,cement)
  box(76.996,.036,-15.327,1.01,.079,5.65,cement)
  metal(75.934,3.315,-15.319,2.264,.211,5.714,steel)
  metal(77.104,3.3,-15.319,.138,.482,5.722,blue)
  tag(77.181,3.298,-15.319,3.97,.416,[418,805,595,77],PI/2)
  for(const s of [-1,1]){
    const z=-15.32+s*2.47
    enamel.face([75.04,4.121,z],[77.027,3.39,z],[76.89,3.39,z],[75.04,4.026,z],iron)
  }
  shadeFloor.floor(75.595,.142,-16.918,2.831,18.057,black)
  box(75.32,4.697,-16.56,.66,1.066,17.6,blue)
  tag(75.666,4.697,-16.56,13.2,1.003,label,PI/2)
  metal(75.335,4.202,-16.56,.721,.057,17.62,ochre)
  box(77.54,3.79,-3.72,.19,.91,7.43,clay)
  tag(77.643,3.79,-3.72,6.88,.823,title,PI/2)
  tag(77.512,2.366,-7.192,.461,.36,[872,667,134,111],PI/2)
  panes.plate(77.493,1.92,-3.73,6.67,2.61,0x25303b,PI/2,null,0x5f6663)
  for(let i=0;i<5;i++)metal(77.525,1.92,-.68-1.55*i,.099,2.7,.087,white)
  metal(51.97,3.654,-33.137,11.011,1.222,.195,blue)
  tag(51.97,3.654,-33.25,10.82,1.08,title,PI)
  for(const u of [12.63,29.88,45.23,58.69,74.98])metal(u,2.23,.14,.133,4.46,.147,steel)
  box(38.73,.065,1.72,77.89,.13,3.63,cement)
  box(38.73,.081,3.47,77.86,.163,.19,white)
  stone.floor(38.73,.137,3.18,77.84,.116,ochre)
  for(let i=0;i<34;i++)stone.floor(.33+i*2.31,.139,1.68,.025,3.35,0x5c605d)
  // Glazed lobby, waiting room, ticket desks and a small café.
  for(let i=0;i<24;i++){
    const x=1.68+i*3.22,door=i===6||i===12||i===16||i===21
    const tint=i%5===2?0x364d57:i%5===4?0x414b4b:0x2b3b44
    box(x,1.99,.057,3.19,3.74,.123,i<3||i>19?clay:iron)
    panes.plate(x,door?1.735:1.908,.13,2.91,door?3.12:2.73,0x151d22,0,null,tint)
    enamel.plate(x,2.797,.153,2.94,.065,steel)
    enamel.plate(x,1.88,.153,.083,2.99,steel)
    if(door){
      for(const s of [-1,1])metal(x+s*.147,1.37,.198,.029,.57,.065,zinc)
      tag(x,3.582,.158,2.89,.404,[417,800,598,81])
    }else{
      box(x,.348,.147,2.99,.404,.197,cement)
      if(i===4||i===10||i===17)tag(x-.658,1.97,.167,1.157,1.179,[3,647,398,370])
      if(i>=7&&i<=9){
        box(x,1.138,.268,2.86,.147,.362,cement)
        tag(x,3.584,.16,2.86,.415,[4,569,429,63])
        enamel.plate(x-.718,1.482,.166,.789,.542,iron)
        panes.plate(x-.718,1.481,.175,.728,.481,0x101514)
        enamel.plate(x+.665,1.804,.162,.435,.635,white)
        for(let line=0;line<5;line++)enamel.plate(x+.66,1.965-.063*line,.171,.306,.016,iron)
      }
      if(i===13)tag(x,3.584,.16,2.87,.42,[447,572,407,59])
      if(i===1||i===22)tag(x,3.584,.16,2.87,.495,[420,902,599,108])
    }
  }
  // Shallow reinforced concrete canopy with blue enamel fascia.
  box(38.735,4.312,1.8,78.37,.27,4.35,wall)
  metal(38.735,4.36,4.013,78.39,.59,.144,blue)
  metal(38.735,4.644,4.005,78.42,.084,.21,zinc)
  metal(38.735,4.126,4.091,78.36,.073,.047,ochre)
  for(let i=0;i<columns.length;i++){
    const x=columns[i]
    box(x,2.059,2.39,.281,4.14,.31,cement)
    box(x,.459,2.39,.37,.641,.398,iron)
    box(x,3.93,1.89,.34,.52,4.091,wall)
    shadeFloor.floor(x,.145,2.39,1.21,1.19,black)
    if(i===10)continue
    const center=x+3.78
    metal(center,4.11,1.426,2.11,.114,.29,steel)
    sign.floor(center,4.042,1.426,1.96,.179,0xffddac)
    metal(center,3.685,3.45,.05,.91,.051,iron)
    metal(center,3.196,3.45,.77,1,.086,blue)
    for(const s of [-1,1])tag(center,3.196,3.45+s*.051,.73,.955,[i*102+4,243,95,129],s>0?0:PI)
  }
  metal(40.13,5.371,3.405,25.5,1.47,.212,blue)
  tag(34.59,5.37,3.527,13.56,1.26,label)
  tag(47.26,5.37,3.527,10.36,1.24,title)
  for(let i=0;i<6;i++)metal(27.8+i*4.93,4.59,3.43,.105,.49,.129,iron)
  metal(54.062,5.326,3.42,1.52,1.53,.191,blue)
  tag(54.062,5.326,3.522,1.47,1.47,[893,558,98,98])
  for(const x of benches){
    for(const s of [-1,1])metal(x+s*.98,.3,.807,.112,.425,.524,iron)
    for(let i=0;i<3;i++)box(x,.531,.643+i*.179,2.58,.072,.14,clay)
    for(let i=0;i<2;i++)box(x,.731+i*.165,.533,2.58,.134,.088,clay)
  }
  // Stop bars and angled loading lanes leave the service aisle open.
  for(let i=0;i<7;i++){
    const x=bay(i)
    stone.floor(x+1.64,.025,3.87,3.57,.138,ochre)
    for(const s of [-1,1])stone.floor(x+s*1.92,.022,9.35,.119,11.54,ochre,-.29)
  }
  shadeFloor.floor(38.76,.143,.437,80.83,6.06,black)
}

function coach({stone,enamel,panes,sign,shadeFloor},bus,id){
  const {x,z,a,paint,line}=bus
  frame={x,z,s:sin(a),c:cos(a)}
  const box=enamel.box
  const route=id?[3,474,589,81]:[3,383,589,81],plate=id?[606,473,412,85]:[606,382,412,85]
  const body=id?0xddd8ce:0xe5e5df
  // Rounded body rings, swept windscreen and recessed lower skirting.
  function section(y,w,front,back,r){
    const points=[]
    for(const [sx,sz,theta] of [[1,-1,-.5],[1,1,0],[-1,1,.5],[-1,-1,1]]){
      for(let i=0;i<=3;i++){
        const q=(theta+i/6)*PI
        points.push([sx*(w-r)+r*cos(q),y,(sz<0?front:back)-sz*r+r*sin(q)])
      }
    }
    return points
  }
  let prior=section(.278,1.175,-5.564,5.648,.23)
  stone.floor(0,.281,.018,2.35,11.14,black)
  function join(y,w,front,back,r,tint,batch=enamel,top=null){
    const row=section(y,w,front,back,r)
    for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length
      batch.face(prior[i],prior[j],row[j],row[i],tint,null,top)
    }
    prior=row
  }
  join(.36,1.253,-5.78,5.798,.194,dark)
  join(.57,1.264,-5.84,5.84,.175,paint)
  join(.91,1.264,-5.84,5.84,.175,shade(body,.87))
  join(1.06,1.264,-5.795,5.83,.2,body)
  join(1.925,1.264,-5.666,5.804,.218,body)
  join(2.011,1.265,-5.654,5.802,.225,dark)
  join(3.193,1.226,-5.488,5.758,.281,0x17222b,panes,0x334858)
  join(3.26,1.221,-5.465,5.73,.29,black)
  join(3.401,1.201,-5.412,5.67,.31,body)
  join(3.456,1.132,-5.331,5.601,.358,body)
  join(3.507,.932,-5.248,5.518,.381,body)
  for(let i=0;i<16;i+=2)enamel.face(prior[i],prior[(i+1)%16],prior[(i+2)%16],[0,3.507,.135],body)
  box(0,3.581,.44,1.653,.166,3.432,0xb9b7ac)
  box(0,3.671,.44,1.578,.046,3.317,body)
  for(let i=0;i<12;i++)enamel.floor(0,3.698,-.431+.146*i,1.174,.054,iron)
  for(const zp of [-3.17,3.77])box(0,3.553,zp,.853,.101,1.17,zinc)
  // Driver glazing and route display.
  panes.face([1.066,.96,-5.848],[-1.066,.96,-5.848],[-1.007,2.012,-5.664],[1.007,2.012,-5.664],0x11202a,null,0x2c434f)
  enamel.face([.997,2.746,-5.568],[-.997,2.746,-5.568],[-.933,3.19,-5.507],[.933,3.19,-5.507],black)
  sign.face([.846,2.812,-5.57],[-.846,2.812,-5.57],[-.846,3.118,-5.528],[.846,3.118,-5.528],0xffffff,route)
  if(id){
    enamel.face([-.027,1.004,-5.849],[.027,1.004,-5.849],[.027,2.77,-5.568],[-.027,2.77,-5.568],dark)
    for(let i=0;i<4;i++)enamel.plate(0,.705+i*.047,-5.856,.892,.02,iron,PI)
  }
  for(const sx of [-1,1]){
    const xp=sx*.492
    enamel.face([xp-.37,1.086,-5.84],[xp+.426,1.36,-5.784],[xp+.43,1.391,-5.78],[xp-.38,1.112,-5.838],black)
    box(sx*.802,.721,-5.85,.485,.206,.042,black)
    enamel.plate(sx*.777,.724,-5.874,.342,.135,0xd1dce3,PI)
    enamel.plate(sx*.997,.724,-5.874,.065,.143,0xe2892c,PI)
    box(sx*1.284,2.821,-5.416,.557,.078,.087,black)
    box(sx*1.538,2.619,-5.416,.069,.419,.079,black)
    box(sx*1.539,2.367,-5.419,.173,.467,.199,dark)
    panes.plate(sx*1.539,2.365,-5.313,.14,.416,0x778691)
    for(let j=0;j<4;j++)enamel.plate(sx*.366,.39+j*.066,-5.853,.218,.031,black,PI)
  }
  enamel.plate(0,.813,-5.845,1.019,.039,zinc,PI)
  sign.plate(0,.576,-5.864,.49,.111,0xffffff,PI,plate)
  // Rear hatch, grilles and running lights.
  box(0,1.235,5.827,1.699,1.227,.042,paint)
  for(let j=0;j<8;j++)enamel.plate(0,1.166+j*.078,5.857,1.475,.031,dark)
  sign.plate(0,.881,5.862,.506,.118,0xffffff,0,plate)
  sign.plate(0,2.52,5.807,1.558,.374,0xffffff,0,[418,660,433,120])
  for(const s of [-1,1]){
    box(s*.994,.989,5.844,.166,.757,.061,black)
    for(let j=0;j<3;j++)enamel.plate(s*.994,.79+.205*j,5.881,.128,.175,[0x8a1418,0xe09d4a,0xaf1420][j])
    const side=s*PI/2
    // Large coach windows with slim mullions and painted side panels.
    for(let j=0;j<8;j++){
      const start=-4.29+1.356*j
      enamel.face([s*1.268,2,start],[s*1.268,2,start+.074],[s*1.23,3.209,start+.074],[s*1.23,3.209,start],dark)
      enamel.plate(s*1.271,.518,start+.143,.104,.041,0xd68121,side)
      if(id===0&&j>0){
        // Gathered curtains behind the tinted side lights.
        for(const dir of [-1,1]){
          const u=start+(dir>0 ? .078 : -.006)
          panes.face([s*1.265,2.092,u],[s*1.265,2.092,u+dir*.056],
            [s*1.235,3.084,u+dir*(j%3===1 ? .27 : .16)],[s*1.235,3.084,u],0x252d33,null,0x51514e)
        }
      }
    }
    if(id===1){
      enamel.plate(s*1.273,1.893,.112,10.54,.039,line,side)
      for(let j=0;j<7;j++)enamel.plate(s*1.275,1.847,-4.69+1.512*j,.096,.05,ochre,side)
    }
    enamel.face([s*1.271,.38,-5.59],[s*1.271,.38,5.58],[s*1.271,1.65,5.58],[s*1.271,.865,-5.59],paint)
    enamel.face([s*1.273,.927,-5.59],[s*1.273,1.718,5.58],[s*1.273,1.866,5.58],[s*1.273,1.01,-5.59],line)
    for(let j=0;j<5;j++){
      const u=-2.47+1.209*j
      enamel.plate(s*1.279,1.063,u,.019,1.324,iron,side)
      if(j<4)enamel.plate(s*1.281,1.576,u+.541,.168,.042,dark,side)
    }
    sign.plate(s*1.286,.921,-.148,2.177,.524,0xffffff,side,[418,660,433,120])
    for(let j=0;j<9;j++)enamel.plate(s*1.281,.712+.077*j,4.943,1.043,.035,black,side)
    if(s===1){
      sign.face([1.264,2.284,-3.039],[1.264,2.284,-4.231],[1.255,2.52,-4.231],[1.255,2.52,-3.039],0xffffff,route)
      for(const u of [-4.884,1.92]){
        box(s*1.281,1.151,u,.029,1.559,1.04,dark)
        panes.plate(s*1.298,1.198,u,.929,1.322,0x18222b,side,null,0x405563)
        enamel.plate(s*1.305,1.14,u,.041,1.531,steel,side)
        enamel.plate(s*1.303,.427,u,.948,.059,zinc,side)
      }
    }else{
      panes.plate(-1.272,1.641,-4.847,1.235,.633,0x1a2635,side)
      enamel.plate(-1.278,1.641,-4.847,.032,.633,steel,side)
    }
    for(const zc of [-3.414,3.381]){
      const hub=(offset,radius,i,n)=>[s*offset,.492+radius*cos(i*2*PI/n),zc+radius*sin(i*2*PI/n)]
      function ring(x1,r1,x2,r2,material,n=16){
        for(let i=0;i<n;i++){
          if(r1>.55&&cos((i+.5)*2*PI/n)<-.48)continue
          enamel.face(hub(x1,r1,i,n),hub(x1,r1,i+1,n),hub(x2,r2,i+1,n),hub(x2,r2,i,n),material)
        }
      }
      ring(1.277,.608,1.283,.578,shade(paint,.69))
      ring(1.284,.585,1.285,.465,black)
      ring(1.044,.497,1.284,.497,rubber)
      ring(1.284,.497,1.324,.45,0x2a2a2a)
      ring(1.324,.45,1.333,.317,rubber)
      ring(1.333,.317,1.323,.276,zinc)
      ring(1.323,.276,1.316,.16,steel)
      ring(1.316,.16,1.36,.098,zinc)
      ring(1.36,.098,1.36,.003,steel)
      for(let i=0;i<8;i++){
        const [u,y,v]=hub(1.334,.227,i,8)
        enamel.plate(u,y,v,.061,.06,dark,side)
      }
      shadeFloor.floor(s*1.206,.029,zc,.806,1.41,black)
    }
  }
  shadeFloor.floor(0,.019,0,3.76,14.27,black)
  frame=null
}

export function createBusStation(){
  const group=new T.Group()
  group.name='Autobuska stanica Svilajnac'
  const parts={stone:batch(3.42),enamel:batch(),panes:batch(),sign:batch(0,[862,577,8,18]),shadeFloor:batch()}
  terminal(parts)
  for(const b of Object.values(parts))b.stamp(397304220)
  coaches.forEach((bus,i)=>{coach(parts,bus,i);for(const b of Object.values(parts))b.stamp('coach'+i)})
  const settings={vertexColors:true,side:T.DoubleSide}
  const pbr=(roughness,metalness,map=null)=>new T.MeshStandardMaterial({...settings,roughness,metalness,map})
  parts.stone.finish(group,pbr(.782,.043,aggregate()),'Čekaonica i peroni')
  parts.enamel.finish(group,pbr(.342,.317),'Konstrukcija i vozila')
  parts.panes.finish(group,pbr(.16,.42),'Zastakljenje')
  parts.sign.finish(group,new T.MeshBasicMaterial({...settings,map:signage()}),'Red vožnje i oznake',false)
  parts.shadeFloor.finish(group,new T.MeshBasicMaterial({map:contactMap(),transparent:true,opacity:.81,depthWrite:false}),'Senke',false)
  return group
}
