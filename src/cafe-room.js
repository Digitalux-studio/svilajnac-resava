import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// An original walkable coffee room for the Kriva čaršija shop. All artwork,
// wood grain, fixtures and props are drawn here. Dimensions are in metres.
export function cafeRoom(kit){
  const {scene,block}=kit,{PI,min,max,cos,sin,abs,floor,sqrt}=Math
  const tau=PI*2
  let seed=216943
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=a=>a[floor(rand()*a.length)]
  const cache=new Map()
  function surface(color,roughness=.71,metalness=0,options={}){
    return new T.MeshStandardMaterial({color,roughness,metalness,...options})
  }
  function solid(color){
    if(typeof color!=='number')return color
    if(!cache.has(color))cache.set(color,surface(color))
    return cache.get(color)
  }
  function group(parent,x=0,y=0,z=0,a=0){
    const o=new T.Group()
    o.position.set(x,y,z);o.rotation.y=a;parent.add(o)
    return o
  }
  function mesh(parent,geo,m,x,y,z){
    const o=new T.Mesh(geo,solid(m));o.position.set(x,y,z);parent.add(o)
    return o
  }
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  function box(p,m,x,y,z,w,h,d){
    const o=mesh(p,cube,m,x,y,z)
    o.scale.set(w,h,d)
    return o
  }
  function roundBox(p,m,x,y,z,w,h,d,r=.02){
    return mesh(p,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z)
  }
  function card(p,m,x,y,z,w,h,rx=0,ry=0){
    const o=mesh(p,plane,m,x,y,z)
    o.scale.set(w,h,1);o.rotation.set(rx,ry,0);return o
  }
  const cylinders=new Map(),spheres=new Map()
  function cylinder(p,m,x,y,z,r,h,n=12,top=r){
    const key=n+'/'+top/r
    if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(top/r,1,1,n))
    const o=mesh(p,cylinders.get(key),m,x,y,z);o.scale.set(r,h,r);return o
  }
  function oval(p,m,x,y,z,a,b,c,n=12){
    if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,max(5,n/2)))
    const o=mesh(p,spheres.get(n),m,x,y,z);o.scale.set(a,b,c);return o
  }
  function torus(p,m,x,y,z,r,t,n=18,rx=PI/2,arc=tau){
    const o=mesh(p,new T.TorusGeometry(r,t,5,n,arc),m,x,y,z)
    o.rotation.x=rx;return o
  }
  function turn(p,m,x,y,z,profile,n=18){
    return mesh(p,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),n),m,x,y,z)
  }
  const up=new T.Vector3(0,1,0)
  function bar(p,m,a,b,r,n=8,top=r){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const o=cylinder(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),n,top)
    o.quaternion.setFromUnitVectors(up,v.normalize());return o
  }
  function bent(p,m,pts,r,n=12,sides=6){
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
    return mesh(p,new T.TubeGeometry(path,n,r,sides),m,0,0,0)
  }

  // The texture set is only allocated when the room is first visited.
  function canvas(w,h){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    return c.getContext('2d',{willReadFrequently:true})
  }
  function image(c){
    const tex=new T.CanvasTexture(c.canvas)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    return tex
  }
  function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function grad(c,x,y,u,v,...stops){
    const g=c.createLinearGradient(x,y,u,v)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
  }
  function ellipse(c,color,x,y,w,h,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill()
  }
  function path(c,color,points,line=0){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}
    else {c.closePath();c.fillStyle=color;c.fill()}
  }
  function text(c,s,x,y,w,font,color,align='center'){
    c.font=font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y,w)
  }
  const noise=new Float32Array(65536)
  for(let k=0;k<noise.length;k++)noise[k]=rand()+rand()-1
  function grain(c,strength){
    const {width:w,height:h}=c.canvas,im=c.getImageData(0,0,w,h)
    for(let i=0;i<im.data.length;i+=4){
      const n=noise[((i>>>2)+(i>>>11)*131)&65535]*strength
      im.data[i]+=n;im.data[i+1]+=n;im.data[i+2]+=n
    }
    c.putImageData(im,0,0)
  }
  function soft(c,color,x,y,w,h,alpha=1){
    c.save();c.translate(x,y);c.scale(w,h)
    const g=c.createRadialGradient(0,0,.03,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    c.globalAlpha=alpha;rect(c,g,-1,-1,2,2);c.restore()
  }
  function coat(c,roughness,metalness=0,bumpScale=0,extra={}){
    const map=image(c)
    return surface(0xffffff,roughness,metalness,{map,...(bumpScale?{bumpMap:map,bumpScale}:{}),...extra})
  }
  function woodgrain(){
    // A single raster pass instead of stroking thousands of tiny paths.
    const c=canvas(192,384),img=c.createImageData(192,384),p=img.data
    const fibres=new Float32Array(1024)
    for(let j=0;j<fibres.length;j++)fibres[j]=rand()*26-15+(j%11===3?-19:0)
    const waves=Array.from({length:6},(_,i)=>Float32Array.from({length:192},(_,x)=>{
      const phase=x*tau*[1,1,3,3,6,6][i]/192
      return i%2?cos(phase):sin(phase)
    }))
    const [s1,c1,s2,c2,s3,c3]=waves
    for(let y=0;y<384;y++){
      const soft=7*sin(y*.147)+4*sin(y*.072),b=y*2
      const a1=4.3*cos(y*.038),a2=4.3*sin(y*.038),a3=1.4*cos(y*.025),a4=1.4*sin(y*.025),a5=.48*cos(y*.011),a6=.48*sin(y*.011)
      for(let x=0;x<192;x++){
        const i=(y*192+x)*4
        const t=b+a1*s1[x]+a2*c1[x]+a3*s2[x]+a4*c2[x]+a5*s3[x]+a6*c3[x]
        const k=floor(t),w=t-k,j=(x+y*971)&65535
        const n=soft+fibres[k&1023]*(1-w)+fibres[(k+1)&1023]*w+noise[j]*18
        p[i]=121+n;p[i+1]=76+n*.779;p[i+2]=46+n*.612
        p[i+3]=255
      }
    }
    c.putImageData(img,0,0)
    return c
  }
  function limestone(){
    const c=canvas(512,512)
    rect(c,'#e4dacc',0,0,512,512)
    for(let j=0;j<166;j++)soft(c,pick(['#988473','#e8dfda','#fff8ec']),rand()*512,rand()*512,45,31,.11)
    for(let k=0;k<9;k++){
      let u=rand()*750-130,v=rand()*45-46
      const pts=[]
      for(let j=0;j<88;j++){pts.push(u,v);u+=rand()*22-8;v+=rand()*15}
      path(c,'#514c4512',pts,5);path(c,'#514c452e',pts,.72)
    }
    for(let j=0;j<1760;j++)ellipse(c,pick(['#72655422','#fffbee54']),rand()*512,rand()*512,.45+rand(),.59+rand()*.68)
    grain(c,23);return c
  }
  function plaster(){
    const c=canvas(512,512);rect(c,'#dcc9ab',0,0,512,512)
    for(let k=0;k<244;k++){
      const r=4+rand()*64
      soft(c,pick(['#b9a37d','#c3af8e','#e8dec9','#fef2dd']),rand()*512,rand()*512,r,r*1.24,.17)
    }
    grain(c,27);return c
  }
  function glaze(){
    const c=canvas(512,512)
    rect(c,'#716454',0,0,512,512)
    for(let i=0;i<16;i++)for(let j=0;j<4;j++){
      const x=i*32,y=j*128
      rect(c,pick(['#254b44','#224741','#29544a','#335d4f','#2a534c','#345851']),x+1,y+1,30,126)
      rect(c,grad(c,x,y,x+31,y,'#00000058','#fffbe613','#ffffff06','#ffffff00','#15191438'),x+1,y+1,31,126)
      rect(c,'#c8d99a3d',x+2,y+1,28,2)
      rect(c,'#17141147',x+30,y+2,1,122)
    }
    grain(c,14);return c
  }
  function weave(){
    const c=canvas(256,256)
    rect(c,'#f1e9dc',0,0,256,256)
    for(let k=0;k<256;k+=3){
      rect(c,'#6d533923',0,k,256,.884)
      rect(c,'#3a322414',k,0,1,256)
    }
    grain(c,37);return c
  }

  const wood=coat(woodgrain(),.49,0,.028),walnut=wood.clone()
  walnut.color.set(0x99786a)
  const stone=coat(limestone(),.33,.009,.012)
  const stucco=coat(plaster(),.92,0,.076)
  const tiles=coat(glaze(),.263,.092,.049)
  const fabric=coat(weave(),.94,0,.031)
  const velvet=fabric.clone(),cognac=fabric.clone()
  velvet.color.set(0x31584e);cognac.color.set(0xb45c37)
  const iron=surface(0x262421,.41,.52),gunmetal=surface(0x4b443d,.29,.74)
  const brass=surface(0xc7924d,.292,.741),aged=surface(0x825832,.437,.66)
  const silver=surface(0xc9cbc3,.224,.783),chrome=surface(0xb5b7b5,.145,.867)
  const ivory=surface(0xf7efdb,.254,.041),enamel=surface(0x204b44,.274,.113)
  const glass=surface(0xadc4bb,.16,.083,{transparent:true,opacity:.233,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const shine=surface(0xf2efe5,.18,.21),black=surface(0x221d18,.31,.101)
  const warm=surface(0xffecb9,.31,.03,{emissive:0xffbe6f,emissiveIntensity:2.42})
  const stripLight=new T.MeshBasicMaterial({color:0xffda91,toneMapped:false})
  const shadowCanvas=canvas(128,128)
  soft(shadowCanvas,'#150e0a',64,64,64,64,.76)
  const shadowMap=image(shadowCanvas)
  const shadeMat=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false,opacity:.883})
  function shade(p,x,y,z,w,d){
    const o=card(p,shadeMat,x,y+.0017,z,w,d,-PI/2)
    o.renderOrder=1
  }
  const glowCanvas=canvas(128,128)
  soft(glowCanvas,'#ffc065',64,64,64,64,.54)
  const halo=new T.MeshBasicMaterial({map:image(glowCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:.89})

  // Contact shading is drawn into the floor once. Furniture groups also
  // register individual feet, so a rotated chair still touches the floor.
  const parquet=canvas(1152,1280)
  function contact(p,x,z,w,d,alpha=.55){
    const position=p.localToWorld(new T.Vector3(x,0,z))
    soft(parquet,'#130906',(position.x+3.6)*160,(position.z+8.6)*1280/8.6,w*160,d*1280/8.6,alpha)
  }
  function floorPattern(){
    const c=parquet
    rect(c,'#422d1b',0,0,1152,1280)
    for(let i=0;i<10;i++)for(let j=-1;j<28;j++){
      const x=i*116,y=j*46,d=i%2===0?1:-1
      c.save();c.translate(x,y+(d<0?46:0))
      c.transform(1,d*.38,0,1,0,0)
      rect(c,pick(['#995b34','#bd8752','#a26b3e','#a77248','#b58152','#986341','#955d35','#a9683a']),.52,.58,114.96,45.05)
      rect(c,grad(c,0,0,0,46,'#16090333','#00000000','#efd7b619','#34180514'),.5,.5,115,45)
      rect(c,'#ffdfab61',1,1,114,.91)
      c.globalAlpha=.383
      c.drawImage(wood.map.image,0,rand()*222,192,152,1,1,114,44)
      c.restore()
    }
    // A border of small inlaid ceramic tiles runs along the service area.
    const edge=528
    for(let i=0;i<24;i++)for(let j=0;j<11;j++){
      const x=i*48,y=j*48
      rect(c,'#74634a',x,y,48,48)
      rect(c,pick(['#cec2a5','#d8c8aa','#c7b69b']),x+.81,y+.81,46.38,46.38)
      path(c,'#36453c',[x+24,y+5,x+32,y+24,x+24,y+43,x+16,y+24])
      path(c,'#36453c',[x+5,y+24,x+24,y+16,x+43,y+24,x+24,y+32])
      for(let a of [0,1])for(let b of [0,1]){
        const u=x+48*a,v=y+48*b
        path(c,'#6d4936',[u,v,u+(a?-12:12),v,u,v+(b?-12:12)])
      }
      ellipse(c,'#b7884e',x+24,y+24,4.5,4.5)
    }
    rect(c,'#47392c',0,edge,1152,17)
    for(let k of [2,12])rect(c,'#c6a154',0,edge+k,1152,2)
    rect(c,grad(c,0,0,0,1280,'#150c06bb','#1b0d0555','#45221225','#3818080f','#ffd29b0b'),0,0,1152,1280)
    for(let a of [0,1]){
      const x=a*1152
      rect(c,grad(c,x,0,x+(a?-326:326),0,'#180c05d0','#150c052a','#10070500'),0,0,1152,1280)
    }
    for(let j=0;j<4;j++){
      const x=[0,314,670,870][j],w=[228,183,152,248][j]
      path(c,'#ffe8b62d',[x,1267,x+w,1267,x+w-221,802,x-221,802])
      path(c,'#ffefc518',[x,1267,x+w,1267,x+w-263,714,x-263,714])
    }
    rect(c,grad(c,0,1278,0,1257,'#170a0680','#17080000'),0,1257,1152,23)
    grain(c,24)
  }
  floorPattern()
  const floorMat=coat(parquet,.492,.034,.033)
  card(scene,floorMat,0,0,-4.3,7.2,8.6,-PI/2)
  function roomShell(){
    card(scene,stucco,0,3.22,-4.3,7.21,8.61,PI/2)
    const sides=[[-3.6,-4.3,PI/2,8.6],[3.6,-4.3,-PI/2,8.6],[0,-8.6,0,7.2]]
    for(const [x,z,a,w] of sides){
      const p=group(scene,x,0,z,a)
      card(p,stucco,0,1.61,0,w,3.225)
      box(p,walnut,0,.56,.022,w,1.12,.041)
      const bays=Math.round(w/.649)
      for(let j=0;j<bays;j++){
        const u=(j+.5)*w/bays-w/2
        box(p,wood,u,.567,.046,w/bays-.082,.837,.033)
        for(let sign of [-1,1])box(p,walnut,u+sign*(w/bays-.076)*.5,.567,.074,.032,.893,.036)
      }
      for(let [h,y,d,m] of [[.137,.074,.113,walnut],[.021,.149,.111,aged],[.073,1.043,.097,walnut],[.066,1.11,.145,wood],[.009,1.135,.153,brass],[.096,3.012,.096,walnut],[.087,3.086,.188,wood],[.021,3.14,.194,aged],[.083,3.181,.223,walnut]])
        box(p,m,0,y,d/2,w,h,d)
      if(a!==0){
        // Soft light and shadow at the dado rail and the ceiling line.
        const c=canvas(64,256)
        rect(c,grad(c,0,0,0,256,'#20130a81','#35271a03','#20150b00','#37271e01','#412f1f11','#26140944'),0,0,64,256)
        const fade=new T.MeshBasicMaterial({map:image(c),transparent:true,depthWrite:false})
        card(p,fade,0,2.063,.003,w,1.881)
      }
    }
    for(let z of [-.36,-5.69,-8.25]){
      box(scene,walnut,0,3.116,z,7.2,.212,.161)
      box(scene,brass,0,3.012,z,7.06,.009,.103)
    }
    for(let x of [-1.516,1.516]){
      box(scene,wood,x,3.179,-3.01,.079,.079,5.34)
      box(scene,walnut,x,3.141,-3.01,.088,.023,5.34)
    }
    // Sunken ventilation grille and narrow slats.
    box(scene,0x564b3e,2.377,3.207,-7.648,.88,.038,.299)
    for(let j=-4;j<=4;j++)box(scene,0xb4aa9a,2.377,3.178,-7.648+j*.031,.882,.023,.011)
    for(let z of [-1.061,-3.358,-5.081])for(let x of [-1.251,1.251]){
      cylinder(scene,aged,x,3.204,z,.085,.043,16)
      cylinder(scene,warm,x,3.18,z,.065,.015,16)
    }
    // A stitched dark mat leaves the door swing clear.
    const mat=fabric.clone()
    mat.color.set(0x564b3e)
    box(scene,mat,0,.007,-.46,1.374,.014,.636)
    for(let k=-1;k<=1;k+=2)box(scene,0x927353,0,.015,-.46+k*.263,1.277,.003,.011)
  }
  roomShell()
  function pendant(x,z,y,r,metal=brass){
    cylinder(scene,iron,x,3.166,z,.078,.082)
    bar(scene,black,[x,3.151,z],[x,y+r*.681,z],.007,6)
    cylinder(scene,metal,x,y+r*.713,z,r*.204,r*.396)
    turn(scene,metal,x,y,z,[[.005,r*.702],[r*.31,r*.655],[r*.673,r*.533],[r*.911,r*.284],[r,r*.047],[r,0],[r*.96,-r*.017],[r*.889,r*.104],[r*.396,r*.371],[.007,r*.48]],24)
    torus(scene,aged,x,y,z,r,.009,24)
    oval(scene,warm,x,y-.027,z,r*.48,r*.436,r*.48,16)
    cylinder(scene,stripLight,x,y+.029,z,r*.907,.011,24)
  }
  function sconce(p,x,y,z){
    card(p,halo,x,y+.086,z,.827,1.31)
    cylinder(p,aged,x,y,z+.037,.088,.073,16).rotation.x=PI/2
    bar(p,brass,[x,y,z+.069],[x,y,z+.228],.019)
    cylinder(p,aged,x,y+.042,z+.224,.039,.183)
    oval(p,warm,x,y+.194,z+.224,.105,.117,.105,14)
    torus(p,brass,x,y+.111,z+.224,.084,.012)
    cylinder(p,brass,x,y+.316,z+.224,.027,.029)
  }
  function point(x,y,z,color,power,distance){
    const light=new T.PointLight(color,power,distance,1.8)
    light.position.set(x,y,z)
    scene.add(light)
  }
  point(-.341,2.517,-6.83,0xffc17e,5.8,4.15)
  point(.951,2.496,-2.814,0xffcf98,3.45,4.334)
  for(let x of [-2.542,-1.445,.514,1.427])pendant(x,-6.024,2.347,.219)
  for(let z of [-1.675,-4.136])pendant(2.314,z,2.053,.283,enamel)

  function signTexture(){
    const c=canvas(512,384)
    rect(c,'#163832',0,0,512,384)
    for(let j=0;j<90;j++)soft(c,'#010d0b',rand()*512,rand()*384,112,103,.071)
    soft(c,'#896436',256,146,246,217,.636)
    for(let k=0;k<2;k++){
      c.strokeStyle=k?'#9e7645':'#ffd28b';c.lineWidth=k?1.73:3
      c.strokeRect(14+k*8,14+k*8,484-k*16,356-k*16)
    }
    for(let x of [31,481])for(let y of [31,353]){
      ellipse(c,'#dfa357',x,y,9,9)
      ellipse(c,'#17231e',x,y,5,5)
    }
    c.shadowBlur=23;c.shadowColor='#ffad54'
    text(c,'EX',256,150,389,'bold 234px Georgia','#ffcc80')
    c.shadowBlur=7
    text(c,'EX',256,150,389,'bold 234px Georgia','#fff3c9')
    text(c,'C A F F E',256,283,291,'bold 43px Arial','#ffedc4')
    for(let x of [63,379])rect(c,'#ecc588',x,281,70,2.63)
    c.shadowBlur=0
    text(c,'С В И Л А Ј Н А Ц',256,329,304,'bold 19px Arial','#d2bc94')
    grain(c,13)
    return new T.MeshBasicMaterial({map:image(c),toneMapped:false})
  }
  function chalk(){
    const c=canvas(384,640)
    rect(c,'#202823',0,0,384,640)
    for(let j=0;j<163;j++)soft(c,'#d7d7ba',rand()*384,rand()*640,44,11,.048)
    const cream='#f4e4c7',tan='#e0b473'
    c.lineJoin='round';c.lineCap='round'
    text(c,'Kafa',192,81,280,'italic bold 74px Georgia',cream)
    for(let t of [1,-1]){
      c.save()
      c.translate(192,108);c.scale(t,1)
      path(c,tan,[96,-25,112,-58,148,-71,137,-32,101,-9],2)
      path(c,tan,[94,-6,128,-52],1.5);c.restore()
    }
    path(c,tan,[34,141,115,143,260,139,349,141],2.2)
    for(const [i,v] of ['Domaća kafa','Espreso','Espreso s mlekom','Kapučino','Kafe late','Topla čokolada','Čaj od nane'].entries()){
      const y=182+i*44
      ellipse(c,tan,41,y,3.5,3.5)
      text(c,v,57,y,282,'italic 29px Georgia',cream,'left')
    }
    path(c,tan,[34,486,185,484,346,487],1.7)
    for(let i=0;i<2;i++){
      c.save();c.translate(.6*i,-1*i)
      path(c,cream,[117,524,123,563,149,582,222,581,246,554,248,524],3)
      path(c,tan,[249,532,274,532,281,546,262,561,248,561],2)
      ellipse(c,cream,183,522,66,9)
      ellipse(c,'#6a4a3a',183,522,58,6)
      path(c,cream,[92,583,161,592,238,588,280,583],2);c.restore()
    }
    grain(c,31)
    return coat(c,.96)
  }

  // Original screen-printed travel scenes in the palette of the room.
  function prints(){
    const c=canvas(768,512),ink='#273d38',clay='#ab5134',amber='#daaa63'
    for(let i=0;i<3;i++){
      c.save();c.translate(i*256,0)
      rect(c,'#d9c8a7',0,0,256,512)
      c.beginPath();c.rect(13,14,230,484);c.clip()
      rect(c,[amber,'#abc2b4','#d39b77'][i],13,14,230,468)
      ellipse(c,'#f3d59c',i===0?80:163,120,72,72)
      for(let j=0;j<55;j++){
        const x=rand()*262
        rect(c,'#ffe2be46',x,41+rand()*193,10+rand()*73,rand()*3)
      }
      for(let j=0;j<4;j++){
        let p=[-40,376]
        for(let x=-40;x<=316;x+=24)p.push(x,214+j*34+29*sin(x*.02+i+j))
        p.push(319,390);path(c,['#b78761','#a16347','#7a5342','#43605a'][j],p)
      }
      function tree(x,y,h){
        rect(c,ink,x-1.5,y-h,3,h)
        ellipse(c,ink,x,y-h*.64,h*.103,h*.39)
        ellipse(c,'#41604b',x+h*.04,y-h*.62,h*.048,h*.319)
      }
      function facade(x,y,w,h,shade){
        rect(c,shade,x,y,w,h);rect(c,ink,x,y,w,3)
        path(c,clay,[x-6,y,x+6,y-22,x+w-8,y-22,x+w+4,y])
        for(let j=7;j<w-8;j+=13){
          rect(c,ink,x+j,y+10,7,16)
          rect(c,'#332c25',x+j-2,y+h-27,11,27)
        }
      }
      if(i===0){
        for(let j=0;j<6;j++)facade(-14+j*49,295+rand()*15,49,62,'#efce99')
        rect(c,'#e6c89c',93,125,73,213)
        rect(c,ink,100,139,58,3);rect(c,ink,100,208,58,2)
        ellipse(c,ink,129,172,16,16);ellipse(c,amber,129,172,12,12)
        path(c,ink,[129,162,129,172,137,176],2.4)
        path(c,ink,[91,126,99,114,104,79,119,69,129,34,138,69,155,79,159,114,169,126])
        rect(c,'#dfbb80',111,91,36,26)
        for(let x of [114,128,142])rect(c,ink,x,96,6,16)
        for(let j=0;j<9;j++)tree(9+j*32,383,57+rand()*126)
      }else if(i===1){
        path(c,'#82a297',[0,280,256,268,256,402,0,393])
        for(let j=0;j<64;j++)rect(c,j%2?'#abc5af':'#4c7768',rand()*230,296+rand()*92,rand()*44,2)
        rect(c,ink,0,245,256,17)
        for(let x=0;x<256;x+=15)rect(c,ink,x,223,2.1,27)
        rect(c,ink,0,225,256,3)
        for(let x=36;x<240;x+=83)rect(c,'#70573e',x,251,17,64)
        for(let x of [9,21,214,237])tree(x,268,138+rand()*61)
      }else{
        path(c,amber,[54,393,156,266,181,265,134,393])
        for(let j=0;j<4;j++)facade(-3+j*72,261+rand()*28,71,71,j%2?'#f2ce93':'#d2a578')
        for(let j=0;j<9;j++)tree(13+28*j,394,39+rand()*115)
        rect(c,ink,116,223,32,157)
        path(c,ink,[70,222,116,172,112,99,124,74,142,82,148,101,166,140,154,150,140,130,140,160,166,218])
        ellipse(c,ink,129,79,13,14)
        rect(c,'#5d4939',88,218,85,11)
        rect(c,'#5d4939',85,319,94,68)
      }
      rect(c,ink,13,384,230,123)
      text(c,['СВИЛАЈНАЦ','РЕСАВА','ЧАРШИЈА'][i],128,425,200,'bold 29px Georgia','#ead8b7')
      text(c,'П О М О Р А В Љ Е',128,462,166,'bold 12px Arial','#c9a269')
      c.restore()
    }
    grain(c,36)
    return coat(c,.89)
  }
  const art=prints()
  function brassFrames(p,x,y,z,w,h){
    box(p,walnut,x,y,z,w+.116,h+.117,.091)
    for(let k of [-1,1]){
      box(p,brass,x+(w*.5+.014)*k,y,z+.051,.017,h+.043,.016)
      box(p,brass,x,y+(h*.5+.014)*k,z+.051,w+.041,.017,.016)
    }
  }
  const wallL=group(scene,-3.6,0,-4.3,PI/2),wallR=group(scene,3.6,0,-4.3,-PI/2)
  for(let i=0;i<3;i++){
    const u=-3.112+i*1.677
    brassFrames(wallL,u,2.108,.061,.667,1.213)
    const geo=new T.PlaneGeometry(.679,1.221)
    const uv=geo.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setX(k,(i+.004+uv.getX(k)*.992)/3)
    mesh(wallL,geo,art,u,2.108,.112)
    pendant(-2.564,-1.188-i*1.677,1.952,.182,enamel)
    if(i<2)sconce(wallL,u+.841,1.88,.011)
  }
  for(let x of [-4.011,1.336]){
    box(wallL,walnut,x,2.021,.077,.09,1.91,.129)
    box(wallL,brass,x,2.02,.149,.013,1.897,.008)
  }

  const details=canvas(512,512)
  {
    const c=details
    rect(c,'#a66c34',0,0,256,256)
    for(let j=0;j<650;j++){
      const a=rand()*tau,r=125*sqrt(rand())
      ellipse(c,pick(['#ffd59675','#6b321979','#f7c98458']),128+r*cos(a),128+r*sin(a),1.61,1.25)
    }
    for(let j=0;j<10;j++){
      const w=85-j*7,y=185-j*12
      for(let k of [-1,1]){
        c.beginPath();c.moveTo(128,y+20)
        c.bezierCurveTo(128+k*w*.62,y+7,128+k*w*1.31,y-34,128+k*w*.69,y-45)
        c.bezierCurveTo(128+k*w*.49,y-27,128+k*w*.34,y-12,128,y+6)
        c.fillStyle='#f7e4c5';c.fill()
      }
    }
    ellipse(c,'#fdf1de',128,116,3.02,97)
    rect(c,'#ebe0c9',256,0,256,340)
    text(c,'РЕСАВА',384,39,215,'bold 44px Georgia','#23302f')
    rect(c,'#28362e',273,65,221,3)
    for(let x=275;x<498;x+=72)for(let i=0;i<36;i++){
      if(x<401&&i<18)continue
      rect(c,'#62584c',x,84+i*6.5,42+rand()*25,2)
    }
    rect(c,'#beb19b',274,85,137,99)
    for(let i=0;i<5;i++){
      const x=276+i*26,y=129+(i%2)*15
      path(c,'#746d5b',[x,y,x+15,y-14,x+28,y])
      rect(c,'#655d4d',x,y,24,40)
      rect(c,'#bab197',x+5,y+9,6,11)
    }
    text(c,'Крива чаршија',342,191,138,'bold 13px Georgia','#342f2c')
    rect(c,'#191f20',0,256,256,256)
    rect(c,'#2c413f',13,269,230,230)
    text(c,'EX CAFFE',128,299,184,'bold 25px Arial','#fceccf')
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=26+i*54,y=335+j*54
      rect(c,pick(['#795b39','#aa6348','#446854']),x,y,44,44)
      rect(c,'#f5e5bb',x+5,y+23,32,3)
    }
    rect(c,'#d5bd91',256,340,256,172)
    c.strokeStyle='#473c2e';c.lineWidth=4;c.strokeRect(269,352,230,149)
    text(c,'К А Ф А',384,391,176,'bold 27px Georgia','#43301d')
    for(let i=0;i<3;i++)ellipse(c,'#775031',352+i*32,438,14,23,-.32)
    rect(c,'#683d25',316,479,137,4)
    grain(c,14)
  }
  const printMat=coat(details,.68)
  function crop(g,x,y,w,h){
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/512,1-(y+(1-uv.getY(i))*h)/512)
    return g
  }
  function stamp(p,x,y,z,w,h,x0,y0,w0,h0,a=0){
    const o=mesh(p,crop(new T.PlaneGeometry(w,h),x0,y0,w0,h0),printMat,x,y,z)
    o.rotation.x=a;return o
  }
  const latte=crop(new T.CircleGeometry(.045,24),4,4,248,248)
  function espresso(p,x,y,z,scale=1,a=0,foam=false){
    const q=group(p,x,y,z,a);q.scale.setScalar(scale)
    shade(q,0,0,0,.24,.229)
    turn(q,ivory,0,0,0,[[0,.004],[.047,.004],[.079,.011],[.087,.019],[.085,.021],[.054,.012],[0,.009]],24)
    torus(q,brass,0,.021,0,.084,.00145,24)
    turn(q,ivory,0,.01,0,[[0,0],[.028,0],[.031,.007],[.044,.023],[.049,.057],[.05,.074],[.046,.076],[.044,.064],[.037,.03],[0,.029]],20)
    bent(q,ivory,[[.046,.072,0],[.069,.074,0],[.076,.05,0],[.063,.033,0],[.042,.036,0]],.006,8)
    if(foam)mesh(q,latte,printMat,0,.078,0).rotation.x=-PI/2
    else {
      cylinder(q,0x84461f,0,.075,0,.044,.006,18)
      cylinder(q,0x412314,0,.0784,0,.039,.003,16)
    }
    const spoon=group(q,0,.025,.061,-.21)
    box(spoon,silver,.026,0,0,.113,.0024,.008)
    oval(spoon,silver,-.048,.003,0,.021,.004,.012,10)
    return q
  }
  function water(p,x,y,z){
    shade(p,x,y,z,.112,.111)
    cylinder(p,glass,x,y+.068,z,.032,.131,14,.037)
    torus(p,shine,x,y+.135,z,.037,.0014,14)
    cylinder(p,glass,x,y+.044,z,.031,.078,14,.034)
    torus(p,glass,x,y+.083,z,.034,.0018,14)
    cylinder(p,glass,x,y+.006,z,.032,.01)
  }
  function sugar(p,x,y,z,a=0){
    const q=group(p,x,y,z,a)
    shade(q,0,0,0,.197,.152)
    box(q,wood,0,.034,0,.136,.062,.094)
    box(q,walnut,0,.063,0,.129,.012,.087)
    for(let i=0;i<5;i++){
      const stick=box(q,i%2?ivory:0xdeb57e,-.043+i*.019,.093,0,.016,.104,.014)
      stick.rotation.z=.21-i*.097
      box(q,0x7e4b2d,-.054+i*.024,.124,.009,.015,.003,.002)
    }
  }
  const leafColors=[0x1c492e,0x385928,0x476939,0x5b8042,0x557436]
  function plant(p,x,y,z,h,r,paint=0xb7724e,hanging=false){
    const q=group(p,x,y,z)
    shade(q,0,0,0,r*3.13,r*3.13)
    cylinder(q,paint,0,r*.639,0,r*.714,r*1.265,16,r)
    torus(q,paint,0,r*1.209,0,r,.041*r,18)
    cylinder(q,0x281e16,0,r*1.257,0,r*.941,r*.021,16)
    const cols=[],pos=[],uv=[],idx=[]
    function leaf(base,a,len,lift,width,col){
      const [x,y,z]=base
      const t=new T.Color(col),dx=sin(a),dz=cos(a)
      const n=h>1?8:5
      const start=pos.length/3
      for(let i=0;i<=n;i++){
        const f=i/n,arc=sin(f*PI),spread=width*(.006+arc**.811)*(1.172-.319*f)
        const elevation=y+lift*f+len*(.294*arc-.19*f**4)
        for(let side of [-1,0,1]){
          const lateral=side*spread
          pos.push(x+dx*len*f+dz*lateral,elevation+side*side*spread*.362,z+dz*len*f-dx*lateral)
          const light=(.51+.69*f)*(side===0?1.26:side===1?.782:1)
          cols.push(t.r*light,t.g*light,t.b*light)
          uv.push((side+1)*.5,f)
        }
        if(!i)continue
        const k=start+(i-1)*3
        idx.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4)
      }
    }
    const count=h>1?8:5
    for(let i=0;i<count;i++){
      const a=i*tau/count+rand()*.3,t=h*(.48+.499*rand()),len=(h>1?.107:.163)*h
      const start=[sin(a)*r*.412,r*1.21,cos(a)*r*.412]
      const end=[sin(a)*len,t,cos(a)*len]
      bar(q,0x5c5834,start,end,.004+h*.002,5)
      for(let j=0;j<6;j++){
        const f=.38+j*.119
        const base=start.map((v,k)=>v+(end[k]-v)*f)
        const size=h*(.121+rand()*.117)
        leaf(base,a+(j%2===0?1:-1)*(.6+rand()*.62),size,size*(rand()-.24),size*.301,pick(leafColors))
      }
    }
    if(hanging)for(let k=0;k<4;k++){
      let pt=[0,r*1.46,r*.66]
      for(let i=0;i<9;i++){
        const end=[(k-1.5)*.061+.087*sin(i*.51),r*1.45-i*.054,r+.047+i*.013]
        bar(q,0x334930,pt,end,.003,4)
        leaf(end,i%2?.9:-1.08,.079,-.054,.041,pick(leafColors))
        pt=end
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const foliage=surface(0xffffff,.768,0,{side:T.DoubleSide,vertexColors:true})
    mesh(q,g,foliage,0,0,0)
  }
  function flowers(p,x,y,z){
    shade(p,x,y,z,.148,.146)
    turn(p,enamel,x,y,z,[[.016,0],[.031,.019],[.039,.068],[.022,.119],[.017,.134],[.021,.142]],12)
    torus(p,brass,x,y+.134,z,.022,.0024,12)
    for(let i=0;i<5;i++){
      const a=tau*i/5,end=[x+sin(a)*.051,y+.231+rand()*.08,z+cos(a)*.051]
      bar(p,0x4a572a,[x,y+.13,z],end,.0021,4)
      for(let j=0;j<3;j++){
        const f=oval(p,i%2?0xdb875a:0xf0d3ad,end[0]+sin(j*2)*.011,end[1],end[2]+cos(j*2)*.011,.013,.021,.014,6)
        f.rotation.z=.32*j
      }
    }
  }

  function bentChair(x,z,a,high=false){
    const q=group(scene,x,0,z,a)
    const h=high?.744:.447,r=high?.174:.214,t=high?.299:.424
    contact(q,0,0,.414,.398,.557)
    contact(q,0,.266,.366,.466,.416)
    for(let i of [-1,1])for(let k of [-1,1]){
      const A=[i*r*.781,.016,k*r*.808],B=[i*r*.629,h-.048,k*r*.594]
      bar(q,walnut,A,B,.015,8,.024)
      cylinder(q,aged,A[0],.026,A[2],.017,.051,8)
      contact(q,A[0],A[2],.078,.076,.795)
    }
    cylinder(q,walnut,0,h-.052,0,r,.068,22)
    cylinder(q,high?cognac:velvet,0,h-.008,0,r-.006,.049,22,r-.013)
    torus(q,high?0x643728:0x24382d,0,h+.014,0,r-.016,.0046,22)
    torus(q,high?brass:wood,0,high?.268:.16,0,r*.952,.012,18)
    const arch=(rr,top,radius)=>{
      const pts=[[-rr,h-.039,-r*.397],[-rr*1.094,h+top*.64,-r*.772],[-rr*.829,h+top*.951,-r*.922],[0,h+top,-r*1.061],[rr*.829,h+top*.951,-r*.922],[rr*1.094,h+top*.64,-r*.772],[rr,h-.039,-r*.397]]
      bent(q,wood,pts,radius,19,7)
    }
    arch(r*.824,t,.0195);arch(r*.471,t*.768,.0115)
    block(x,z,r*2.04,r*2.061)
  }
  function stand(x,z,r,h,m){
    const p=group(scene,x,0,z)
    contact(p,0,0,r*1.527,r*1.392,.62)
    contact(p,-.149,-.341,r*1.35,r*1.48,.549)
    contact(p,0,0,.317,.316,.84)
    const base=min(.223,r*.62)
    turn(p,iron,0,0,0,[[0,.006],[base,.006],[base,.022],[.092,.057],[.061,.082],[.051,h-.129],[.154,h-.07]],19)
    cylinder(p,brass,0,.099,0,.062,.032,16)
    cylinder(p,brass,0,h-.143,0,.056,.053,16)
    cylinder(p,walnut,0,h-.056,0,r-.027,.052,32)
    cylinder(p,m,0,h-.019,0,r,.038,36)
    cylinder(p,aged,0,h-.034,0,r+.003,.009,36)
    torus(p,m,0,h-.005,0,r-.005,.006,32)
    block(x,z,2*r,2*r)
    return group(p,0,h,0)
  }
  function banquette(){
    const p=group(scene,-3.224,0,-2.867,PI/2)
    const w=4.969
    block(-3.224,-2.867,.749,w)
    box(p,walnut,0,.197,0,w,.323,.616)
    box(p,aged,0,.194,.321,w,.026,.019)
    box(p,walnut,0,.677,-.247,w,1.027,.143)
    box(p,velvet,0,.807,-.149,w,.748,.156)
    for(let i=0;i<29;i++){
      const x=(i-14)*w/29
      roundBox(p,velvet,x,.823,-.127,w/29-.004,.739,.187,.044)
      contact(p,x,.311,.35,.262,.33)
    }
    for(let i=0;i<3;i++){
      const x=(i-1)*w/3
      roundBox(p,velvet,x,.399,.082,w/3-.011,.163,.609,.057)
      box(p,0x1d3d32,x,.423,.384,w/3-.072,.012,.012)
    }
    box(p,walnut,0,1.218,-.165,w+.017,.066,.239)
    box(p,brass,0,1.193,-.032,w,.015,.031)
    for(let i of [-1,1])roundBox(p,wood,i*(w*.5-.022),.371,.04,.063,.563,.628,.012)
  }
  function tubChair(x,z,a){
    const p=group(scene,x,0,z,a)
    const r=.361,span=1.949
    contact(p,0,0,.591,.532,.748)
    contact(p,0,-.292,.537,.559,.493)
    for(let i of [-1,1])for(let j of [-1,1]){
      const bottom=[.229*i,.019,.211*j]
      bar(p,walnut,bottom,[.192*i,.324,.165*j],.021,8,.03)
      cylinder(p,aged,bottom[0],.03,bottom[2],.022,.051,9)
      contact(p,bottom[0],bottom[2],.08,.082,.78)
    }
    cylinder(p,wood,0,.287,0,.337,.092,24)
    cylinder(p,cognac,0,.37,.017,.312,.127,26)
    torus(p,0x965438,0,.421,.017,.304,.006,24)
    // The wraparound chair back falls away into the two arm rests.
    const points=[],uv=[],idx=[],trim=[]
    const steps=24
    const section=[[.326,.289],[.355,.303],[.362,.383],[.366,-.042],[.353,-.007],[.328,0],[.297,-.009],[.277,-.037],[.273,.367],[.286,.299],[.326,.289]]
    for(let i=0;i<=steps;i++){
      const t=2*i/steps-1,a=t*span,top=.868-.271*t*t
      const dx=sin(a),dz=-cos(a)
      trim.push([dx*.326,top+.002,dz*.326])
      for(let k=0;k<section.length;k++){
        const [radius,y]=section[k],j=points.length/3
        points.push(radius*dx,y<=0?top+y:y,radius*dz)
        uv.push(i/steps,k/(section.length-1))
        if(i&&k){
          const prev=j-section.length
          idx.push(prev-1,prev,j,j,j-1,prev-1)
        }
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.setIndex(idx);geom.computeVertexNormals()
    mesh(p,geom,cognac,0,0,0)
    bent(p,0x713c2b,trim,.0051,26,5)
    for(let k of [-1,1]){
      const end=roundBox(p,cognac,k*r*.842,.448,.124,.09,.298,.071,.031)
      end.rotation.y=k*.354
    }
    block(x,z,.711,.718)
  }
  banquette()
  for(let i=0;i<3;i++){
    const z=-1.188-i*1.677
    const p=stand(-2.456,z,.371,.746,stone)
    bentChair(-1.817,z+[-.064,.117,.097][i],[-1.424,-1.793,-1.385][i])
    if(i===0){
      espresso(p,.104,0,.078,.943,.21,true)
      water(p,-.067,0,.173);flowers(p,-.197,0,-.11)
    }else if(i===1){
      sugar(p,-.171,0,-.137,.09)
      espresso(p,.161,0,.069,1.03,-1.36)
      water(p,-.09,0,.102)
    }else{
      flowers(p,.038,0,-.217)
      espresso(p,-.142,0,.063,.921,.17)
      espresso(p,.138,0,-.068,1.108,-.28,true)
    }
  }
  for(let i=0;i<2;i++){
    const z=-1.648-i*2.449
    const p=stand(2.207,z,.388,.637,wood)
    tubChair(2.324,z+.791,PI+.278)
    tubChair(2.337,z-.733,-.297)
    if(i===0){
      stamp(p,-.075,.005,.03,.281,.373,259,2,249,335,-PI/2).rotateZ(-.227)
      espresso(p,.196,0,-.039,1.104,.651,true)
      flowers(p,.038,0,-.203)
    }else{
      sugar(p,.162,0,-.159)
      espresso(p,-.131,0,-.109,1.154,.241,true)
      espresso(p,.049,0,.132,.947,1.7)
      water(p,-.166,0,.093)
    }
  }
  for(let x of [-2.624,-1.803,-1.006])bentChair(x,-5.48,PI+(x+1.803)*.109,true)
  function floorPlant(x,z,h,r){
    contact(scene,x,z,r*2.03,r*2.21,.74)
    plant(scene,x,0,z,h,r,0xb6724a)
    block(x,z,r*1.947,r*1.947)
  }
  floorPlant(3.042,-5.601,1.861,.24)
  floorPlant(3.121,-.479,1.633,.233)

  function books(p,x,y,z,n){
    let pos=x
    for(let i=0;i<n;i++){
      const w=.026+rand()*.038,h=.168+rand()*.128
      box(p,pick([0x705340,0x2b4742,0x55332a,0x975e3a,0xa4997d]),pos+w/2,y+h/2,z,w,h,.161)
      box(p,0xd7bd81,pos+w/2,y+h*.771,z+.083,w*.828,.011,.004)
      if(i%3===0)box(p,0xb57941,pos+w/2,y+h*.138,z+.082,w*.828,.006,.004)
      pos+=w+.004
    }
  }
  function niche(p,x,width,index){
    const radius=width/2,y=1.982
    const arch=new T.Shape()
    arch.moveTo(-radius,1.11);arch.lineTo(radius,1.11);arch.lineTo(radius,y)
    arch.absarc(0,y,radius,0,PI,false);arch.closePath()
    mesh(p,new T.ShapeGeometry(arch,28),0x1d3933,x,0,.015)
    for(let k=-13;k<=13;k++){
      const u=k*width/28,top=y+sqrt(radius*radius-u*u)
      box(p,0x28443b,x+u,(top+1.16)*.5,.034,.022,top-1.16,.026)
    }
    for(let sign of [-1,1]){
      box(p,walnut,x+sign*radius,1.522,.093,.077,.932,.15)
      box(p,brass,x+sign*(radius-.061),1.55,.154,.021,.861,.02)
    }
    torus(p,wood,x,y,.098,radius,.049,34,0,PI)
    torus(p,brass,x,y,.156,radius-.061,.011,36,0,PI)
    for(let Y of [1.164,1.683,2.184]){
      const w=width-(Y>2?.116:0)
      box(p,wood,x,Y,.149,w,.054,.287)
      box(p,brass,x,Y,.297,w,.008,.012)
      if(Y>1.4){
        box(p,stripLight,x,Y-.028,.231,w-.117,.008,.018)
        card(p,halo,x,Y-.134,.065,w,.582)
      }
    }
    books(p,x-.677,1.195,.167,9);books(p,x+.163,1.71,.169,9)
    plant(p,x-.442,1.712,.179,.342,.109,enamel,index===0)
    plant(p,x+.391,2.212,.154,.33,.093,0xbb7e57,true)
    for(const [u,base,r] of [[.358,1.195,.116],[.532,1.195,.074],[-.217,2.211,.136],[-.421,2.211,.09]]){
      const m=base>2?ivory:aged
      turn(p,m,x+u,base,.152,[[0,0],[r*.596,0],[r,.931*r],[r*.992,1.42*r],[r*.444,1.991*r],[r*.423,2.42*r],[r*.363,2.415*r],[r*.358,2.13*r]],14)
    }
  }
  for(let x of [.199,2.648])niche(wallR,x,1.755,x>1?0:1)
  for(let x of [-1.007,1.404])sconce(wallR,x,1.794,.014)
  block(3.443,-2.781,.313,4.827)

  // Counter, credit terminal and the in-world pickup. The centre aisle
  // stays open from the vestibule to the saucer, even with a player radius.
  const top=1.078
  function barJoinery(){
    const x=-.761,w=4.872,z=-6.466
    block(-.901,-7.318,5.398,2.564)
    block(2.63,-7.41,1.979,2.38)
    for(let i=0;i<17;i++)contact(scene,-3.283+i*.399,-6.335,.613,.532,.67)
    box(scene,walnut,x,.515,z,w-.089,.939,.653)
    box(scene,0x162925,x,.532,-6.134,w-.108,.836,.049)
    for(let i=0;i<93;i++){
      const a=x+(i-46)*(w-.151)/93
      box(scene,i%5?enamel:0x315748,a,.545,-6.092,.036,.768,.049)
    }
    for(let i=0;i<6;i++){
      const a=x+(i-2.5)*(w-.151)/5
      box(scene,wood,a,.553,-6.079,.078,.884,.093)
      box(scene,aged,a,.547,-6.025,.014,.812,.019)
    }
    box(scene,walnut,x,.113,-6.117,w-.063,.168,.154)
    box(scene,aged,x,.177,-6.029,w-.061,.016,.012)
    box(scene,wood,x,.939,z,w+.047,.125,.778)
    box(scene,brass,x,.988,-6.065,w+.051,.018,.031)
    roundBox(scene,stone,x,1.037,z,w+.129,.082,.855,.016)
    box(scene,stripLight,x,.87,-6.065,w-.104,.008,.012)
    bar(scene,brass,[-3.045,.185,-5.891],[1.526,.185,-5.891],.019,12)
    for(let x of [-3.026,-1.89,-.76,.38,1.51]){
      bar(scene,aged,[x,.178,-6.125],[x,.188,-5.893],.014)
      cylinder(scene,aged,x,.099,-5.89,.016,.182)
      cylinder(scene,brass,x,.018,-5.89,.042,.028)
      contact(scene,x,-5.89,.113,.101,.777)
    }
    box(scene,walnut,1.45,.51,-7.65,.542,.99,1.725)
    box(scene,stone,1.45,1.044,-7.65,.603,.066,1.724)
    box(scene,wood,-.912,.481,-8.255,5.277,.945,.586)
    box(scene,stone,-.912,.953,-8.232,5.336,.07,.669)
    for(let i=0;i<10;i++){
      const a=-3.224+i*.517
      box(scene,walnut,a,.521,-7.949,.494,.78,.056)
      box(scene,brass,a,.719,-7.913,.201,.015,.021)
    }
    // Backlit emerald tiles with a dark walnut frame and brass reveal.
    for(let i=0;i<3;i++)card(scene,tiles,-2.69+i*1.79,1.995,-8.513,1.79,2.192)
    const left=-3.494,right=1.732,center=-.412
    for(let a of [left,-1.348,.531,right]){
      box(scene,walnut,a,1.995,-8.342,.077,2.182,.369)
      box(scene,aged,a,2.022,-8.144,.029,2.156,.024)
    }
    for(let [x,w] of [[-2.423,2.115],[1.131,1.117]]){
      for(let h of [1.603,2.097,2.608]){
        box(scene,wood,x,h,-8.32,w,.048,.33)
        box(scene,brass,x,h,-8.151,w,.017,.016)
        box(scene,stripLight,x,h-.031,-8.176,w-.031,.009,.028)
        card(scene,halo,x,h-.107,-8.505,w,.517)
      }
    }
    box(scene,walnut,-.91,2.968,-8.271,5.32,.187,.574)
    box(scene,brass,-.91,2.892,-7.976,5.328,.021,.03)
    box(scene,stripLight,-.91,2.865,-8.136,5.218,.016,.031)
    brassFrames(scene,center,2.226,-8.367,1.478,1.099)
    card(scene,signTexture(),center,2.226,-8.313,1.47,1.103)
    for(let x of [-3.13,-2.059,1.248])plant(scene,x,2.635,-8.228,.28,.092,aged,true)
    brassFrames(scene,2.637,1.967,-8.479,1.204,1.871)
    card(scene,chalk(),2.637,1.967,-8.422,1.2,1.87)
    bar(scene,aged,[2.637,2.952,-8.487],[2.637,2.964,-8.158],.023,9)
    bar(scene,brass,[2.148,2.966,-8.148],[3.124,2.966,-8.148],.049,12)
    box(scene,stripLight,2.636,2.917,-8.147,.927,.015,.054)
    card(scene,halo,2.637,2.641,-8.42,1.17,.547)
  }
  barJoinery()

  const bottleFinishes=[0x4b5b31,0x2b4332,0x603225,0x8f5020,0x322119,0x587369].map(c=>surface(c,.192,.078))
  function bottle(p,x,y,z,k){
    const h=.243+rand()*.109,r=.031+rand()*.013
    const dark=pick(bottleFinishes)
    const label=pick([0xd6c69d,0xc08851,0x693328,0xa9b19e,0xede4d0])
    turn(p,dark,x,y,z,[[r*.816,.003],[r,.017],[r,h*.63],[r*.444,h*.755],[r*.365,h*.986]],9)
    cylinder(p,label,x,y+h*.344,z,r+.001,h*.296,9)
    cylinder(p,k%3?brass:0xb06c41,x,y+h*.954,z,r*.469,h*.154,9)
    box(p,k%2?0x4d2f20:aged,x,y+h*.368,z+r,.026,.027,.005)
  }
  function displayStock(){
    for(let row=0;row<2;row++){
      for(let j=0;j<15;j++){
        const x=-3.31+j*.124+rand()*.034
        if(j===5||j===10)continue
        bottle(scene,x,1.63+row*.494,-8.282+rand()*.088,j)
      }
      for(let j=0;j<7;j++)bottle(scene,.736+j*.132,2.124-row*.494,-8.282,j)
    }
    for(let i=0;i<8;i++){
      const x=-3.25+i*.233
      box(scene,brass,x,1.556,-8.269,.019,.029,.268)
      if(i===7)break
      const a=x+.114
      cylinder(scene,shine,a,1.523,-8.218,.053,.006,12)
      cylinder(scene,silver,a,1.465,-8.218,.003,.111,6)
      turn(scene,glass,a,1.303,-8.218,[[.04,.004],[.047,.061],[.04,.089],[.01,.113]],11)
      torus(scene,shine,a,1.306,-8.218,.041,.0019,10)
    }
    for(let i=0;i<5;i++)bottle(scene,.685+i*.171,.99,-8.219,i)
    const z=-8.158
    box(scene,gunmetal,-2.36,.989,z,.864,.017,.421)
    box(scene,black,-2.36,.999,z,.788,.016,.369)
    bent(scene,chrome,[[-2.36,.988,z-.184],[-2.36,1.296,z-.171],[-2.36,1.354,z-.042],[-2.36,1.254,z+.069]],.0151)
    for(let k of [-1,1])cylinder(scene,silver,-2.36+k*.126,1.032,z-.169,.035,.093)
  }
  displayStock()
  function cupStack(p,x,y,z,n){
    for(let i=0;i<n;i++){
      cylinder(p,ivory,x,y+i*.028+.034,z,.046,.056,12,.033)
      bent(p,ivory,[[x+.036,y+.054+i*.028,z],[x+.061,y+.037+i*.028,z],[x+.044,y+.015+i*.028,z]],.0048,4,5)
    }
  }
  function machine(p){
    box(p,gunmetal,0,.038,0,.868,.076,.56)
    roundBox(p,enamel,0,.229,-.142,.81,.406,.24,.029)
    for(let sign of [-1,1]){
      const x=sign*.397
      roundBox(p,ivory,x,.232,0,.076,.451,.552,.026)
      box(p,brass,x,.276,.276,.041,.284,.014)
      oval(p,aged,x,.057,.196,.039,.022,.041,9)
    }
    box(p,chrome,0,.111,.109,.718,.034,.306)
    for(let i=0;i<17;i++)box(p,black,(i-8)*.04,.129,.111,.012,.004,.248)
    roundBox(p,silver,0,.39,.036,.811,.159,.458,.037)
    roundBox(p,enamel,0,.392,.271,.723,.104,.037,.013)
    for(let k of [-1,1]){
      const x=.172*k
      for(let i=0;i<4;i++)oval(p,i===1?warm:ivory,x+(i-1.5)*.042,.391,.293,.011,.011,.005,7)
      cylinder(p,gunmetal,x,.296,.117,.059,.086,12)
      cylinder(p,brass,x,.252,.117,.047,.023,12)
      cylinder(p,silver,x,.233,.117,.014,.031,8)
      bar(p,black,[x,.272,.148],[x+k*.035,.257,.337],.013,8,.021)
      cylinder(p,ivory,x,.17,.139,.032,.069,12,.043)
      bar(p,chrome,[.306*k,.317,.142],[.312*k,.187,.293],.0078)
      oval(p,black,.308*k,.311,.177,.022,.021,.037,9)
    }
    cylinder(p,brass,0,.391,.302,.051,.022,16).rotation.x=PI/2
    cylinder(p,ivory,0,.391,.315,.042,.006,16).rotation.x=PI/2
    bar(p,black,[0,.392,.318],[.019,.411,.319],.0028,5)
    for(let x of [-.228,-.107,.014,.168,.285])cupStack(p,x,.466,-.037,2)
    bar(p,chrome,[-.383,.507,.209],[.383,.507,.209],.007)
    for(let x of [-.38,.38])bar(p,silver,[x,.456,.211],[x,.507,.211],.009)
  }
  function grinder(p){
    cylinder(p,black,0,.013,0,.109,.025,16)
    cylinder(p,enamel,0,.177,-.047,.081,.293,16,.088)
    cylinder(p,brass,0,.309,-.047,.099,.028,16)
    cylinder(p,glass,0,.407,-.047,.067,.167,16,.126)
    cylinder(p,0x45271c,0,.379,-.047,.064,.127,15,.103)
    cylinder(p,black,0,.507,-.047,.132,.032,18)
    roundBox(p,silver,0,.246,.065,.134,.089,.08,.014)
    cylinder(p,gunmetal,0,.171,.068,.031,.095,12,.057)
  }
  const machineStand=group(scene,-.409,.991,-8.186)
  machine(machineStand)
  for(let x of [-1.134,-1.458])grinder(group(scene,x,.993,-8.156))
  const worktop=group(scene,0,top,0)
  espresso(worktop,.34,0,-6.219,1.19,.254,true)
  water(worktop,.126,0,-6.288)
  sugar(worktop,-.088,0,-6.329,.211)
  espresso(worktop,-1.077,0,-6.262,1.021,-.62)
  water(worktop,-1.291,0,-6.301)
  flowers(worktop,-2.497,0,-6.411)
  sugar(worktop,-1.978,0,-6.392)
  const order=group(worktop,1.058,0,-6.438,-.273)
  shade(order,0,0,0,.465,.334)
  roundBox(order,iron,0,.024,0,.303,.043,.217,.013)
  bar(order,black,[0,.036,0],[0,.193,.012],.027)
  const pos=group(order,0,.182,.014)
  pos.rotation.x=-.244
  roundBox(pos,black,0,0,0,.331,.214,.044,.013)
  stamp(pos,0,0,.024,.304,.186,5,260,246,246)
  for(let i=0;i<9;i++){
    const x=.286+(rand()-.5)*.097,z=-6.11+(rand()-.5)*.036
    oval(worktop,0xaa7038,x,.002,z,.002,.0015,.003,5)
  }
  for(let i=0;i<4;i++){
    const x=-1.678+i*.195
    shade(worktop,x,0,-6.657,.174,.174)
    cupStack(worktop,x,0,-6.657,2)
  }

  function pastryCabinet(){
    const p=group(scene,2.591,0,-6.819)
    box(p,walnut,0,.454,0,1.714,.859,.907)
    for(let i=0;i<3;i++){
      const x=(i-1)*.541
      box(p,wood,x,.431,.467,.479,.626,.038)
      box(p,brass,x,.656,.496,.17,.016,.027)
    }
    box(p,stone,0,.885,0,1.792,.068,.968)
    box(p,iron,0,.956,0,1.671,.076,.833)
    box(p,gunmetal,0,1.562,0,1.689,.068,.849)
    box(p,warm,0,1.521,.191,1.491,.018,.048)
    for(let i of [-1,1]){
      for(let k of [-1,1])box(p,brass,.812*i,1.257,.395*k,.021,.645,.029)
      box(p,glass,.817*i,1.256,0,.011,.592,.774)
    }
    box(p,glass,0,1.253,.394,1.614,.572,.009)
    box(p,wood,0,1.264,-.394,1.611,.572,.018)
    box(p,glass,0,1.237,0,1.634,.016,.744)
    box(p,aged,0,1.237,.363,1.633,.022,.021)
    for(let k=0;k<2;k++)for(let i=0;i<4;i++){
      const x=(i-1.5)*.381,y=k?1.246:.995
      cylinder(p,ivory,x,y+.012,.049,.163,.023,18)
      if(i%2===k){
        for(let j=0;j<5;j++){
          const a=tau*j/5,u=x+.09*sin(a),v=.049+.09*cos(a)
          cylinder(p,0x9b5a2e,u,y+.054,v,.032,.061,10,.048)
          oval(p,0xcd8652,u,y+.085,v,.048,.027,.047,8)
          oval(p,0x723c25,u+.008,y+.111,v+.007,.008,.008,.008,6)
        }
      }else{
        cylinder(p,i===1?0x66331f:0xbd8852,x,y+.076,.049,.134,.105,20)
        for(let j=0;j<3;j++)cylinder(p,j===2?0x692b1a:0xe0bd87,x,y+.048+j*.039,.049,.135,.012,20)
        for(let j=0;j<8;j++){
          const a=j*tau/8,u=x+sin(a)*.107,v=.049+cos(a)*.107
          oval(p,0xf3d5a2,u,y+.144,v,.02,.019,.019,7)
          oval(p,0x982821,u,y+.165,v,.013,.014,.013,6)
        }
      }
    }
    for(let j=0;j<2;j++){
      const a=group(p,.392+j*.189,1.596,-.052,(j-.5)*.245)
      box(a,0xbd8c58,0,.123,0,.153,.244,.097)
      box(a,walnut,0,.243,0,.167,.025,.107)
      stamp(a,0,.13,.05,.134,.096,262,344,245,159)
    }
    plant(p,-.621,1.596,-.061,.262,.078,enamel)
  }
  pastryCabinet()
  // Service corner, wall clock and the serving tray are visible from the
  // aisle at eye level. Small brass details share the existing finishes.
  function serviceCorner(){
    const p=wallL,x=3.094
    box(p,walnut,x,1.43,.045,.978,2.137,.093)
    box(p,wood,x,1.419,.118,.813,1.991,.081)
    for(let sign of [-1,1]){
      box(p,wood,x+sign*.466,1.272,.131,.054,2.476,.109)
      box(p,0x473424,x+sign*.246,1.954,.163,.391,.643,.036)
      box(p,0x84623f,x+sign*.246,1.958,.186,.337,.577,.014)
    }
    for(let j=0;j<9;j++)box(p,walnut,x,1.413+j*.047,.174,.633,.031,.048)
    box(p,aged,x-.262,1.263,.186,.059,.168,.032)
    bar(p,brass,[x-.286,1.284,.243],[x-.136,1.284,.243],.016)
    const u=1.977,y=2.071
    card(p,shadeMat,u,y-.027,.022,.956,.936)
    for(let [m,z,r,h] of [[walnut,.072,.324,.102],[brass,.137,.305,.036],[ivory,.165,.281,.025]])
      cylinder(p,m,u,y,z,r,h,34).rotation.x=PI/2
    torus(p,aged,u,y,.176,.272,.009,36,0)
    for(let i=0;i<60;i++){
      const a=tau*i/60,big=i%5===0
      const marker=box(p,big?0x29261e:0x846641,u+.238*sin(a),y+.238*cos(a),.181,big?.014:.005,big?.046:.018,.007)
      marker.rotation.z=-a
    }
    for(let [a,l,r] of [[-1.031,.147,.008],[.994,.193,.0065],[2.661,.224,.002]])bar(p,iron,[u,y,.191],[u+l*sin(a),y+l*cos(a),.191],r,7)
    oval(p,aged,u,y,.193,.017,.017,.007,9)
    // No collision for the clock, shielded by the rear service counter.
    for(let i=0;i<3;i++){
      const q=group(worktop,-3.036+i*.184,0,-6.636,.13*rand()-.11)
      shade(q,0,0,0,.208,.219)
      roundBox(q,0xa07a50,0,.135,0,.157,.255,.103,.014)
      box(q,0x70543f,0,.263,0,.158,.023,.104)
      stamp(q,0,.143,.054,.141,.11,260,343,248,162)
    }
  }
  serviceCorner()
  function servingTray(){
    const tray=group(worktop,.271,.004,-6.242,-.083)
    shade(tray,0,-.003,0,.501,.341)
    // A slim fabric coaster, just below the espresso and water.
    roundBox(tray,velvet,0,-.004,0,.396,.004,.234,.002)
    for(let sign of [-1,1])box(tray,brass,0,-.001,sign*.11,.385,.0016,.0015)
    const biscuit=group(worktop,.213,.004,-6.194,-.311)
    cylinder(biscuit,0xba7541,0,.006,0,.029,.011,12)
    cylinder(biscuit,0xdca767,0,.012,0,.026,.004,12)
    for(let i=0;i<7;i++)oval(biscuit,0x5e3223,(rand()-.5)*.033,.015,(rand()-.5)*.032,.003,.002,.003,5)
    const cloth=group(worktop,-.532,0,-6.681,-.223)
    roundBox(cloth,fabric,0,.012,0,.229,.024,.158,.009)
    for(let j=0;j<3;j++)box(cloth,0x974e39,-.073+j*.013,.0245,0,.006,.001,.149)
    // Ceramic pot of clean metal teaspoons.
    const pot=group(worktop,-1.664,0,-6.438)
    cylinder(pot,ivory,0,.054,0,.046,.104,14,.057)
    cylinder(pot,0x55412b,0,.104,0,.053,.004)
    torus(pot,aged,0,.102,0,.056,.002,16)
    for(let i=0;i<7;i++){
      const a=tau*i/7,x=sin(a)*.044,z=cos(a)*.044
      bar(pot,chrome,[x*.63,.07,z*.63],[x*1.5,.203,z*1.5],.0038,6)
      oval(pot,chrome,x*1.5,.211,z*1.5,.012,.022,.006,8)
    }
  }
  servingTray()
  // A gentle falloff immediately under shelf edges avoids a second shadow
  // pass in the renderer. The maps share one transparent material.
  const edgeMap=canvas(8,128)
  rect(edgeMap,grad(edgeMap,0,0,0,128,'#1d1008b0','#20140e56','#190f0819','#180d0500'),0,0,8,128)
  const edgeShadow=new T.MeshBasicMaterial({map:image(edgeMap),transparent:true,depthWrite:false})
  card(scene,edgeShadow,-.761,.729,-6.053,4.772,.314)
  for(let i=0;i<8;i++)shade(worktop,-2.981+i*.64,0,-6.842,.87,.122)
  for(let i=0;i<3;i++){
    const y=1.481+i*.494
    card(scene,edgeShadow,-2.421,y,-8.492,2.122,.192)
    card(scene,edgeShadow,1.114,y,-8.492,1.079,.192)
  }
  return {focus:[.34,-6.219],item:'Espreso'}
}
