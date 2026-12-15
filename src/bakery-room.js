import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Original, compact interpretation of a walk-in bakery. Design and pastry
// references from the public chain gallery at https://milanovic.co.rs/.
// All imagery in the room is generated locally, including the shop art.
export function bakeryRoom(kit){
  const scene=kit.scene
  const {cos,sin,abs,min,max,sqrt,PI,pow,floor,exp}=Math, TAU=2*PI
  let state=45617793
  function rand(){state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296}
  const r=(a,b)=>a+rand()*(b-a),pick=a=>a[floor(rand()*a.length)]
  const saturate=x=>max(0,min(1,x))
  const V=(...p)=>new T.Vector3(...p)
  function makeMap(w,h,paint,repeat=false){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    paint(ctx,w,h)
    const map=new T.CanvasTexture(canvas)
    if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  const field=Float32Array.from({length:128*128},()=>2*rand()-1)
  function noise(x,y){
    const a=floor(x),b=floor(y)
    let u=x-a,v=y-b
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    const i=a&127,j=(a+1)&127,k=(b&127)*128,l=((b+1)&127)*128
    return (1-v)*(field[i+k]*(1-u)+field[j+k]*u)+v*(field[i+l]*(1-u)+field[j+l]*u)
  }
  function pixels(c,w,h,shade){
    const img=c.createImageData(w,h),d=img.data
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const m=(i+j*w)*4
      shade(i/w,j/h,d,m);d[m+3]=255
    }
    c.putImageData(img,0,0)
  }
  const woodMap=makeMap(512,512,(c,w,h)=>{
    pixels(c,w,h,(u,v,d,k)=>{
      const wave=.043*noise(3*u,6*v)+.006*noise(11*u,12*v)+.014*sin(6*u+3*v)
      const grain=v+wave
      const b=11*noise(7*u,grain*82)+6*noise(20*u,grain*207)
        +16*noise(3*u,14*v)+3*noise(8*u,58*v)+6*rand()+4*sin(grain*940)
      d[k]=152+b;d[k+1]=93+b*.91;d[k+2]=55+b*.79
    })
    for(let i=0;i<360;i++){
      const y=r(0,h),x=r(0,w)
      c.strokeStyle=rand()<.5?'#41160e25':'#fce8c616'
      c.lineWidth=r(.3,1.2);c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo(x+29,y+1,x+r(32,106),y+r(-2,2));c.stroke()
    }
  },true)
  const plasterMap=makeMap(384,384,(c,w,h)=>{
    pixels(c,w,h,(u,v,d,k)=>{
      const a=219+12*noise(7*u,6*v)+6*noise(39*u,40*v)+15*rand()
      d[k]=a;d[k+1]=a*.985;d[k+2]=a*.956
    })
  },true)
  const stoneMap=makeMap(384,384,(c,w,h)=>{
    pixels(c,w,h,(u,v,d,k)=>{
      const seam=abs(noise(2*u+.17*noise(7*u,9*v),3*v+.095*noise(17*u,13*v)+.026*noise(53*u,82*v)))
      const a=31+6*noise(7*u,7*v)+5*noise(27*u,29*v)+5*rand()
      const g=102*exp(-seam*135)+22*exp(-seam*16)
      d[k]=a+g;d[k+1]=a+g*.81;d[k+2]=a+g*.59
    })
  },true)
  const crustMap=makeMap(256,256,(c,w,h)=>{
    pixels(c,w,h,(u,v,d,k)=>{
      const a=204+26*noise(u*8,v*7)+14*noise(u*20,v*18)+15*noise(u*76,v*59)+20*rand()
      d[k]=a+13;d[k+1]=a;d[k+2]=a*.965
    })
    for(let i=0;i<1350;i++){
      c.fillStyle=rand()<.43?'#6d38217d':'#ffffeebe'
      c.fillRect(r(0,w),r(0,h),r(.4,2.1),r(.4,1.2))
    }
  },true)
  const braidMap=makeMap(256,128,(c,w,h)=>{
    c.fillStyle='#5c3926';c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=16)for(let j=0;j<8;j++){
      const x=j*32
      const m=c.createLinearGradient(0,y,0,y+16)
      m.addColorStop(0,'#8d6240');m.addColorStop(.24,'#ffedce');m.addColorStop(.6,'#dfc09b');m.addColorStop(1,'#724b2c')
      c.fillStyle=m;c.fillRect(x,y,32,16)
      c.fillStyle='#876348';c.fillRect(x+15,y,1,16)
      if((y/16+j)%2)c.fillStyle='#d7ad82'
      else c.fillStyle='#ac8258'
      c.fillRect(x+13,y,4,14)
    }
  },true)
  const floorMap=makeMap(768,768,(c,w,h)=>{
    pixels(c,w,h,(u,v,d,k)=>{
      const x=5.4*u-2.7,z=6.4*(1-v)
      const ix=floor(u*9),iz=floor(v*10)
      const edge=min(2.7-abs(x),z,6.4-z)
      const shade=.60+.4*(1-exp(-max(0,edge)*5))
      // Softly projected bands through the front glazing; baked into the tile.
      const s=x+.41*z,light=saturate(2.65-.93*abs(s))*saturate(1.25-.39*z)
      const cross=saturate(abs(abs(s)-.55)*5)
      const a=(163+14*noise(7*u,9*v)+8*noise(41*u,46*v)+6*noise(142*u,145*v)+11*noise(ix,iz)+7*rand())*shade+31*light*cross
      d[k]=a*1.09;d[k+1]=a*1.04;d[k+2]=a*.962
    })
    for(let j=0;j<2;j++){
      for(let i=0;i<11;i++){
        const p=i*(j?h/10:w/9)
        c.fillStyle='#392d227d'
        if(j)c.fillRect(0,p,w,.95);else c.fillRect(p,0,.95,h)
        c.fillStyle='#e2d8c580'
        if(j)c.fillRect(0,p+1,w,.72);else c.fillRect(p+1,0,.72,h)
      }
    }
  })
  function radial(high,mid,low){
    return makeMap(128,128,(c,w,h)=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,high);g.addColorStop(.51,mid);g.addColorStop(1,low)
      c.fillStyle=g;c.fillRect(0,0,w,h)
    })
  }
  const aoMap=radial('#1a0d07e0','#190f0b88','#190d0a00')
  const glowMap=radial('#ffcc7bad','#ff944224','#ff963400')
  const reflection=makeMap(512,128,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#fbf4e336');grad.addColorStop(.45,'#e0f5fc12');grad.addColorStop(1,'#eff4fc05')
    c.fillStyle=grad
    for(const x of [-17,104,171,306,373,475])c.fillRect(x,0,x===171?119:57,h)
    c.transform(1,0,-.36,1,0,0)
    c.fillStyle='#eefffc10'
    for(let x of [75,81,282,489])c.fillRect(x,0,3,h)
  })
  const label={}, names=['Kifla','Kroasan','Pogačica','Puter kifla','Kiflica sa sirom','Koktel pecivo',
    'Žu-žu','Savijača','Integralna kifla','Burek','Štrudla s jabukom','Kajzer pogača']
  const art=makeMap(1536,1024,(c,w,h)=>{
    const gold='#deb46f',wine='#8a3b24',chalk='#fff7dc',carbon='#242425'
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    function disk(x,y,r,col){
      c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
    }
    function stroke(d,col,width=2){c.lineWidth=width;c.strokeStyle=col;c.stroke(new Path2D(d))}
    function title(s,x,y,size,col,face='Arial',style='700',width=680,spacing=0){
      c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
      c.font=style+' '+size+'px '+face;c.letterSpacing=spacing+'px';c.fillText(s,x,y,width)
      c.letterSpacing='0px'
    }
    function tile(key,x,y,a,b,draw){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,a,b);c.clip()
      draw();c.restore()
      label[key]=[(x+2)/w,1-(y+b-2)/h,(x+a-2)/w,1-(y+2)/h]
    }
    function wheat(x,y,size,angle,color){
      c.save();c.translate(x,y);c.scale(size,size);c.rotate(angle)
      stroke('M0 8Q-2 -21 0 -68',color,2.5)
      for(let j=0;j<5;j++)for(let s of [-1,1]){
        c.beginPath();c.ellipse(s*6,-14-9.5*j,3.4,9.2,-s*.76,0,TAU);c.fillStyle=color;c.fill()
      }
      c.beginPath();c.ellipse(0,-66,3.5,9.3,0,0,TAU);c.fill()
      c.restore()
    }
    tile('mark',0,0,768,360,()=>{
      c.translate(384,184);c.rotate(-.035)
      disk(0,0,173,'#9c4728');disk(0,0,158,'#dd994b');disk(0,0,151,'#23201f')
      c.beginPath();c.ellipse(0,-60,129,63,0,0,TAU);c.fillStyle=chalk;c.fill()
      for(let i of [-1,0,1])stroke('M'+(-33+i*61)+' -117q30 2 55 48','#bd6b26',15)
      rect(-354,-47,708,112,'#241e1a');rect(-347,-40,694,98,chalk)
      title('MILANOVIĆ',0,16,90,'#211f1e','Arial',900,657,3)
      title('PEKARA',0,99,37,chalk,'Arial',700,244,5)
      for(let s of [-1,1])wheat(s*211,76,1.1,s*.99,'#fdca7d')
    })
    tile('menu',768,0,768,360,()=>{
      rect(0,0,768,360,carbon)
      c.strokeStyle='#a8854c';c.lineWidth=2;c.strokeRect(13,13,742,334)
      title('Iz naše peći',380,78,64,chalk,'Georgia','italic',620)
      for(let s of [-1,1])wheat(384+s*248,98,.88,s*.61,gold)
      stroke('M54 133H714M271 157V310M496 157V310','#c4a067',1.8)
      const cards=[['HLEB','Domaći','Mali'],['PECIVO','Kifle','Kroasani'],['SLATKO','Štrudla','Pite']]
      cards.forEach(([a,b,d],i)=>{
        const x=155+229*i
        title(a,x,181,26,gold,'Arial',700,190,2)
        title(b,x,235,29,chalk,'Georgia',400,188)
        title(d,x,282,29,chalk,'Georgia',400,188)
      })
      for(let j=0;j<5500;j++)rect(rand()*768,rand()*360,2,1,'#e2c4a31d')
    })
    names.forEach((name,i)=>tile(i,192*(i%4),360+96*floor(i/4),192,96,()=>{
      rect(0,0,192,96,'#191b1c')
      c.strokeStyle='#665948';c.lineWidth=1;c.strokeRect(7,7,178,82)
      title(name.toLocaleUpperCase('sr-Latn'),96,35,22,chalk,'Segoe UI',600,166,.7)
      stroke('M20 61H83M109 61H170',gold,1.6);wheat(96,74,.31,.28,gold)
    }))
    for(let k=0;k<3;k++)tile('print'+k,768+k*256,360,256,384,()=>{
      const paper='#eddbb5',indigo='#2c3e4a',orange='#dc6a36',red='#a34434',earth='#997251',olive='#65714d'
      rect(0,0,256,384,[paper,indigo,earth][k])
      disk(66+68*k,90,47,[orange,gold,paper][k])
      for(let j=0;j<5;j++){
        const x=24+42*j
        rect(x,183-23*(j%3),39,78,[red,earth,indigo,olive,orange][(j+k)%5])
        c.fillStyle=k?paper:indigo
        c.fill(new Path2D('M'+(x-5)+' '+(183-23*(j%3))+'l24 -31 25 31Z'))
        rect(x+9,195-23*(j%3),6,14,gold)
      }
      for(let j=0;j<4;j++){
        c.fillStyle=[olive,gold,red,indigo][(j+k)%4]
        c.beginPath();c.ellipse(j%2?0:247,266+j*46,298,79,j%2?.1:-.12,0,TAU);c.fill()
      }
      for(let j=0;j<6;j++)wheat(42+j*28,343,r(.61,1.1),r(-.38,.49),paper)
      for(let j=0;j<4700;j++)rect(rand()*256,rand()*384,1.4,1.8,rand()<.5?'#f6f0d61a':'#241f1721')
    })
    ;['JOGURT','MLEKO','SOK','VODA'].forEach((s,i)=>tile('drink'+i,i*256,748,256,272,()=>{
      rect(0,0,256,272,['#faf4de','#f2ead7','#f89f3c','#d3e2e8'][i])
      const col=['#285584','#38775c','#a4421b','#337e99'][i]
      rect(0,5,256,25,col);rect(0,227,256,42,col)
      for(let j=0;j<2;j++){
        disk(45+122*j,141,52,col)
        title(s,45+122*j,142,24,chalk,'Arial',700,86)
        title('•  •  •',45+122*j,205,13,col)
      }
    }))
    tile('bag',1024,748,256,272,()=>{
      rect(0,0,256,272,'#d5ac76')
      for(let j=0;j<7000;j++)rect(rand()*256,rand()*272,2,1,'#5b311915')
      wheat(128,123,1.05,0,wine)
      title('MILANOVIĆ',128,158,26,wine,'Arial',800,212,1.2)
      title('PEKARA',128,193,15,wine,'Arial',700,194,3)
    })
    tile('reader',1280,748,256,272,()=>{
      rect(0,0,256,272,'#1a1c1e')
      rect(41,29,174,117,'#37767a')
      stroke('M106 86l17 16 28 -34','#c6efd4',9)
      for(let j=0;j<4;j++)for(let k=0;k<3;k++)rect(39+48*j,164+30*k,38,21,j===3?['#e49971','#e0c47a','#95bb88'][k]:'#57545a')
    })
  })
  const material=(color,roughness=.68,metalness=0,map=null,opts={})=>
    new T.MeshStandardMaterial({color,map,roughness,metalness,...opts})
  const black=material(0x242223,.43,.34),rubber=material(0x141315,.82),paint=material(0x3a3230,.62)
  const iron=material(0x514844,.41,.64),steel=material(0xaaa9a1,.35,.63),brass=material(0xc99657,.37,.7)
  const cream=material(0xf7ddba,.49),ceramic=material(0xfaf4e1,.32),coffee=material(0x4d2716,.38)
  const juiceBottle=material(0xe88e29,.29),waterBottle=material(0xb7dce4,.22,.05)
  const caps=[material(0x27517f,.53),material(0x296445,.53),material(0xf8ce78,.53),material(0x85bfda,.53)]
  const wood=material(0xe3dfdb,.56,0,woodMap),darkWood=material(0xa59996,.65,0,woodMap)
  const plaster=material(0xf5dabc,.83,0,plasterMap),linen=material(0xf1e2d4,.83,0,plasterMap)
  const marble=material(0xffffff,.27,.09,stoneMap),floorMat=material(0xffffff,.6,0,floorMap)
  const basketMat=material(0xf6ede3,.73,0,braidMap),paper=material(0xd6ae80,.85)
  const mat=material(0x464041,.92,0,plasterMap)
  const texture=material(0xffffff,.68,0,art,{alphaTest:.42,side:T.DoubleSide})
  const foodMat=material(0xffffff,.72,.015,crustMap,{vertexColors:true})
  const syrup=material(0xe09a42,.59,0,crustMap),flour=material(0xffebbd,.91,0,crustMap)
  const brown=material(0x995325,.76,0,crustMap),soft=material(0xeeb77c,.8,0,crustMap)
  const greenery=material(0xffffff,.73,0,null,{vertexColors:true,side:T.DoubleSide})
  const light=new T.MeshBasicMaterial({color:new T.Color(2.5,1.47,.54)})
  const glass=material(0xc5dedd,.153,.15,null,{transparent:true,opacity:.074,depthWrite:false,side:T.DoubleSide,envMapIntensity:.68})
  const sheen=new T.MeshBasicMaterial({map:reflection,transparent:true,opacity:.50,depthWrite:false})
  const glow=new T.MeshBasicMaterial({map:glowMap,depthWrite:false,blending:T.AdditiveBlending,transparent:true,opacity:.59})
  const shade=new T.MeshBasicMaterial({map:aoMap,transparent:true,opacity:.79,depthWrite:false})
  const axisY=V(0,1,0)
  const cube=new T.BoxGeometry(1,1,1),square=new T.PlaneGeometry(1,1)
  function add(geo,m,x,y,z){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);scene.add(o)
    if(m===glass)o.renderOrder=3
    if(m===glow)o.renderOrder=4
    return o
  }
  function box(x,y,z,w,h,d,m,rad=0){
    const g=rad?new RoundedBoxGeometry(w,h,d,1,rad):cube
    const o=add(g,m,x,y,z)
    if(!rad)o.scale.set(w,h,d)
    return o
  }
  function panel(x,y,z,w,h,d,m=wood,vertical=false){
    const g=new T.BoxGeometry(w,h,d)
    const uv=g.attributes.uv
    const ox=rand()*.32,oy=rand()*.5
    for(let i=0;i<uv.count;i++){
      const width=i<8?d:w,height=i>=8&&i<16?d:h
      const u=uv.getX(i)*width,v=uv.getY(i)*height
      uv.setXY(i,ox+(vertical?v:u)*.73,oy+(vertical?u:v)*.98)
    }
    return add(g,m,x,y,z)
  }
  function cyl(x,y,z,rt,rb,h,m,n=12){
    return add(new T.CylinderGeometry(rt,rb,h,n),m,x,y,z)
  }
  function rod(a,b,radius,m,n=7){
    const p=V(...a),q=V(...b),mid=p.clone().lerp(q,.5),dir=q.sub(p)
    const o=cyl(mid.x,mid.y,mid.z,radius,radius,dir.length(),m,n)
    o.quaternion.setFromUnitVectors(axisY,dir.normalize())
    return o
  }
  function ring(x,y,z,a,b,m,n=24,s=5){
    const o=add(new T.TorusGeometry(a,b,s,n),m,x,y,z)
    o.rotation.x=PI/2;return o
  }
  function sphere(x,y,z,rx,ry,rz,m,n=10,h=6){
    const o=add(new T.SphereGeometry(1,n,h),m,x,y,z)
    o.scale.set(rx,ry,rz);return o
  }
  function wire(points,radius,m,n=16,s=5){
    const line=new T.CatmullRomCurve3(points.map(a=>V(...a)))
    return add(new T.TubeGeometry(line,n,radius,s,false),m,0,0,0)
  }
  function plane(x,y,z,w,h,m,rx=0,ry=0){
    const o=add(square,m,x,y,z)
    o.scale.set(w,h,1);o.rotation.set(rx,ry,0,'YXZ');return o
  }
  function stamp(id,x,y,z,w,h,rx=0,ry=0){
    const g=new T.PlaneGeometry(w,h)
    const [u,v,a,b]=label[id]
    const uv=g.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,u+(a-u)*uv.getX(i),v+(b-v)*uv.getY(i))
    const o=add(g,texture,x,y,z)
    o.rotation.set(rx,ry,0,'YXZ');return o
  }
  function ao(x,y,z,w,d,a=0){
    const o=plane(x,y+.0016,z,w,d,shade,-PI/2,a)
    return o
  }
  function halo(x,y,z,w,h,ry=0){return plane(x,y,z,w,h,glow,0,ry)}
  function lightAt(x,y,z,color,intensity,range){
    const o=new T.PointLight(color,intensity,range,1.72)
    o.position.set(x,y,z);scene.add(o)
  }
  const verts=[],tints=[],faces=[]
  const col=new T.Color()
  function fan(center,edges,tint){
    const base=verts.length/3
    col.set(tint);verts.push(...center);tints.push(col.r,col.g,col.b)
    for(let j=0;j<edges.length;j++){
      verts.push(...edges[j])
      const value=.73+.14*(j%3)
      tints.push(col.r*value,col.g*value,col.b*value)
      faces.push(base,base+1+j,base+1+(j+1)%edges.length)
    }
  }
  function sesame(x,y,z,a,pale=true){
    const l=r(.0017,.0034),w=l*.46,b=cos(a),c=sin(a)
    fan([x,y+.0007,z],[
      [x+b*l,y,z+c*l],[x+c*w,y,z-b*w],[x-b*l,y,z-c*l],[x-c*w,y,z+b*w]
    ],pale?pick([0xffe6ae,0xfce7b1,0xf6deb3]):0x563321)
  }
  function leaf(x,y,z,len,w,a,pitch,tint){
    const ux=sin(a),uz=cos(a),endX=x+len*ux*cos(pitch),endZ=z+len*uz*cos(pitch),endY=y+len*sin(pitch)
    const midX=(x+endX)*.5,midZ=(z+endZ)*.5,midY=(y+endY)*.5
    fan([midX,midY+w*.46,midZ],[
      [x,y,z],[midX+uz*w,midY,midZ-ux*w],[endX,endY,endZ],[midX-uz*w,midY,midZ+ux*w]
    ],tint)
  }
  // Individual bread surfaces follow a rolled dough cross-section. Browning,
  // seams, score marks and the seed positions all follow that same surface.
  const roast=new T.Color(), toasted=new T.Color(0x903918), pale=new T.Color(0xffdf9c)
  function loaf(x,y,z,L,D,H,style,rotation=0,detail=1){
    const crescent=style==='crescent',long=style==='long',roll=style==='roll',bun=style==='bun',boxy=style==='square'
    const seeded=style==='seed',puff=style==='puff'
    const sesameTop=seeded||roll||bun||puff||boxy
    const rings=detail?(crescent?32:long?24:boxy?16:20):12,sides=detail?10:7
    const xyz=[],uv=[],rgb=[],index=[]
    const bend=crescent?L*.326:roll?L*.123:L*.018
    const turns=crescent?6:long?4:roll?4:boxy?2:style==='brown'?2:3
    const phase=r(-.46,.46),brightness=r(.77,1.08)
    const offset=r(0,1)
    const crust=crescent?0xd86c23:style==='brown'||seeded?0xa25524:boxy||puff?0xcf752b:long?0xcc7b2c:0xe18e37
    function surface(t,a,record){
      const ca=cos(a),sa=sin(a),p=t*.5+.5
      const cuts=turns*p+phase+(long?.31:.085)*sa
      const crease=pow(abs(cos(cuts*PI)),7)
      const radius=abs(t)>.999?(boxy?.74:.03):pow(1-pow(abs(t),boxy?10:bun?2:3.4),boxy?.18:.5)
      const tap=crescent?1-.62*t*t:roll?1-.25*t*t:1
      const shape=radius*tap*(1-crease*(crescent?.27:long?.087:roll?.13:.057))
      const top=boxy?Math.sign(ca)*pow(abs(ca),.37):ca
      const side=boxy?Math.sign(sa)*pow(abs(sa),.34):sa
      const irregular=.028*noise(t*12+phase,sa*4+ca)
      const h=H*(.416+top*shape*.585+irregular)
      const u=t*L*.5,v=max(0,h),d=D*(.5+irregular)*side*shape+bend*(t*t-.19)
      if(record){
        const burn=saturate(.35+.27*(1-ca)+.21*sin(t*13+phase)+.25*noise(3*t+phase,5*sa))
        roast.set(crust).lerp(toasted,.54*burn)
        const stripe=long?crease*.95:roll||crescent?crease*.39:boxy?.05:crease*.16
        roast.lerp(pale,saturate(stripe*max(.1,ca)+.12*abs(sa)))
        roast.multiplyScalar(brightness*(.25+.76*saturate(ca+.55)))
        xyz.push(u,v,d);rgb.push(roast.r,roast.g,roast.b)
        uv.push(p*L*7+offset,a/TAU)
      }
      return [u,v,d]
    }
    for(let i=0;i<=rings;i++){
      for(let j=0;j<=sides;j++){
        surface(i/rings*2-1,j/sides*TAU,true)
        if(i===rings||j===sides)continue
        const k=i*(sides+1)+j
        index.push(k,k+1,k+sides+1, k+1,k+sides+2,k+sides+1)
      }
    }
    // Fold the end faces closed, including the squared-off pastry puffs.
    for(const side of [0,1]){
      const a=(sides+1)*rings*side,k=xyz.length/3
      xyz.push((side-.5)*L,.416*H,.81*bend);rgb.push(.39,.171,.075);uv.push(offset,.5)
      for(let j=0;j<sides;j++)index.push(k,a+j+1-side,a+j+side)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geometry.setIndex(index);geometry.computeVertexNormals()
    const normals=geometry.attributes.normal,tmp=V()
    for(let i=0;i<=rings;i++){
      const a=i*(sides+1),b=a+sides
      tmp.fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize()
      normals.setXYZ(a,tmp.x,tmp.y,tmp.z);normals.setXYZ(b,tmp.x,tmp.y,tmp.z)
    }
    add(geometry,foodMat,x,y,z).rotation.y=rotation
    if(sesameTop&&detail){
      for(let i=0;i<(seeded?33:boxy?7:17);i++){
        const [u,v,w]=surface(r(-.78,.78),r(-.81,.81),false)
        const vx=x+u*cos(rotation)+w*sin(rotation),vz=z+w*cos(rotation)-u*sin(rotation)
        sesame(vx,y+v+.0012,vz,rand()*TAU,!seeded||rand()>.48)
      }
    }
    ao(x,y,z,L*1.18,D*1.41,rotation)
  }
  function pastryRing(x,y,z,radius){
    ring(x,y+.025,z,radius*.61,radius*.36,syrup,18,7)
    ring(x,y+.035,z,radius*.605,radius*.315,flour,18,6)
    ao(x,y,z,radius*2.46,radius*2.46)
  }
  function spiral(x,y,z,radius,turns=2,detail=20){
    const points=[],R=radius/(2*turns+1)
    for(let i=0;i<=detail;i++){
      const a=TAU*turns*i/detail,b=.003+(radius-R)*i/detail
      points.push([x+b*cos(a),y+R+r(-.001,.001),z+b*sin(a)])
    }
    wire(points,R*1.12,syrup,detail,7)
    ao(x,y,z,radius*2.4,radius*2.4)
    for(let i=0;i<detail/2;i++){
      const [u,v,d]=pick(points);sesame(u,v+R*1.10,d,rand()*TAU)
    }
  }
  function burek(x,y,z){
    cyl(x,y+.014,z,.244,.228,.022,iron,32)
    ring(x,y+.029,z,.231,.011,steel,32)
    cyl(x,y+.034,z,.217,.216,.026,soft,31)
    const xyz=[],uv=[],rgb=[],indices=[],n=64,rings=14
    for(let i=0;i<=rings;i++){
      const t=i/rings
      for(let j=0;j<=n;j++){
        const a=j*TAU/n,d=.215*t*(1+.016*sin(17*a))
        const u=d*cos(a),v=d*sin(a)
        const crinkle=noise(37*u,37*v)+.55*noise(56*u,66*v)
        const roll=.005*sin(t*25+2*a+crinkle)
        const y1=.083+.009*crinkle+roll-.036*pow(t,9)
        xyz.push(u,y1,v)
        roast.set(0xc0651f).lerp(pale,saturate(.47+.31*crinkle+.1*sin(a*19)))
        rgb.push(roast.r,roast.g,roast.b);uv.push(.5+2.3*u,.5+2.3*v)
        if(i===rings||j===n)continue
        const k=i*(n+1)+j
        indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
      }
    }
    const g=new T.BufferGeometry()
    for(const [attr,list,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(attr,new T.Float32BufferAttribute(list,size))
    g.setIndex(indices);g.computeVertexNormals()
    add(g,foodMat,x,y,z)
    for(let sign of [-1,1])rod([x,y+.085,z],[x+sign*.074,y+.078,z+.185],.0032,brown)
  }
  // Shell. The entrance and the street through it are supplied by the room kit.
  plane(0,0,-3.2,5.4,6.4,floorMat,-PI/2)
  box(0,3.26,-3.2,5.47,.08,6.49,black)
  for(let side of [-1,1]){
    panel(side*2.745,1.61,-3.2,.09,3.22,6.4,plaster)
    box(side*2.662,.067,-3.2,.065,.134,6.4,black)
    for(let i=0;i<9;i++)panel(side*2.66,.57,-.353-.711*i,.058,.887,.703,i%3?wood:darkWood,true)
    panel(side*2.642,1.057,-3.2,.078,.089,6.4,darkWood)
    box(side*2.626,1.115,-3.2,.035,.013,6.4,brass)
    box(side*2.625,3.157,-3.2,.132,.116,6.4,paint)
    box(side*2.62,3.093,-3.2,.026,.009,6.36,light)
    plane(side*2.665,2.986,-3.2,6.39,.22,glow,0,-side*PI/2)
  }
  box(0,1.61,-6.445,5.4,3.22,.09,rubber)
  for(let i=0;i<8;i++)panel(-2.3625+.675*i,1.61,-6.358,.669,3.218,.072,i%3===1?darkWood:wood,true)
  panel(0,3.103,-6.265,5.4,.223,.192,darkWood)
  box(0,2.984,-6.19,5.26,.012,.028,light)
  for(let s of [-1,1]){
    const x=s*2.594
    panel(x,2.04,-5.68,.158,2.24,1.36,wood,true)
    box(x-s*.085,2.075,-5.05,.025,2.02,.014,brass)
  }
  // Entrance mat and stitched edge sit clear of the first step.
  box(0,.006,-.48,1.51,.012,.764,rubber)
  panel(0,.015,-.48,1.445,.009,.704,mat)
  for(let i=0;i<25;i++)box(0,.02,-.154-i*.027,1.423,.002,.005,paint)

  // Back counter, service cabinets and warm bread rack.
  for(let i=0;i<7;i++){
    const x=-2.17+i*.724
    panel(x,.447,-5.997,.713,.755,.578,wood,true)
    box(x,.437,-5.695,.697,.71,.029,darkWood)
    panel(x,.44,-5.676,.68,.69,.02,wood,true)
    box(x,.712,-5.639,.193,.023,.041,brass,.007)
  }
  box(0,.057,-6,5.07,.113,.547,black)
  panel(0,.868,-5.985,5.103,.087,.691,marble)
  ao(0,.003,-5.68,5.33,.6)
  const rackX=-.65
  panel(rackX,1.52,-6.199,3.39,1.23,.174,darkWood)
  for(let j=0;j<4;j++){
    const x=-2.333+1.121*j
    panel(x,1.525,-5.941,.05,1.249,.462,wood,true)
  }
  for(let row=0;row<4;row++){
    const y=.94+.366*row
    panel(rackX,y,-5.937,3.4,.049,.473)
    box(rackX,y+.012,-5.699,3.42,.019,.02,brass)
    if(row>0){
      box(rackX,y-.029,-5.746,3.22,.012,.028,light)
      halo(rackX,y-.1,-6.082,3.18,.385)
    }
    if(row===3)break
    const count=row===0?11:9
    for(let j=0;j<count;j++){
      const x=rackX+(j-(count-1)*.5)*(row===0?.286:.354)
      const t=row===1?pick(['brown','brown','bun']):pick(['long','long','brown'])
      const L=(row===0?.245:.323)*r(.84,1.04)
      const h=r(.092,.139),d=r(.147,.165)
      loaf(x,y+.025,-5.88,L,d,h,t,r(-.2,.2),0)
      if((row+j)%3!==0)loaf(x+r(-.014,.019),y+h*.83,-5.901,L*.91,d*.98,h*.86,t,r(-.22,.24),0)
    }
    for(let j=0;j<3;j++){
      const x=-1.771+1.12*j
      rod([x-.49,y+.08,-5.72],[x+.49,y+.08,-5.72],.009,brass)
      for(const k of [-1,1])rod([x+k*.49,y,-5.72],[x+k*.49,y+.08,-5.72],.008,brass)
    }
  }
  // Lit badge on a field of narrow walnut slats.
  for(let i=0;i<31;i++){
    panel(rackX+(i-15)*.108,2.523,-6.238,.081,.926,.119,i%3?wood:darkWood,true)
  }
  halo(rackX,2.535,-6.122,3.015,1.152)
  stamp('mark',rackX,2.537,-6.096,1.97,.918)
  for(let s of [-1,1]){
    box(rackX+s*1.266,2.524,-6.138,.01,.722,.018,light)
    halo(rackX+s*1.266,2.524,-6.127,.25,.951)
  }
  // A stacked deck oven built into the right-hand walnut surround.
  const ovenX=1.803
  for(let s of [-1,1])panel(ovenX+s*.64,1.923,-5.928,.104,2.025,.617,wood,true)
  panel(ovenX,2.771,-5.926,1.254,.366,.561,wood)
  box(ovenX,1.743,-5.934,1.20,1.61,.546,iron)
  for(let row=0;row<3;row++){
    const y=1.22+.524*row
    box(ovenX,y,-5.638,1.17,.502,.064,steel,.026)
    box(ovenX-.089,y,-5.603,.921,.393,.042,black,.024)
    box(ovenX-.089,y-.024,-5.574,.864,.251,.023,coffee)
    for(let j=0;j<4;j++){
      const x=ovenX-.398+.21*j
      loaf(x,y-.13,-5.522,.177,.095,.086,'long',.03,0)
    }
    box(ovenX-.089,y-.114,-5.468,.87,.022,.019,iron)
    box(ovenX-.089,y+.088,-5.49,.814,.009,.016,light)
    plane(ovenX-.089,y-.024,-5.453,.903,.256,glass)
    halo(ovenX-.089,y+.024,-5.447,.88,.25)
    rod([ovenX-.5,y+.171,-5.43],[ovenX+.336,y+.171,-5.43],.017,steel)
    for(let i of [-1,1])box(ovenX-.09+i*.397,y+.17,-5.512,.025,.028,.17,black)
    box(ovenX+.463,y+.105,-5.592,.151,.093,.028,rubber)
    box(ovenX+.46,y+.103,-5.573,.094,.015,.012,light)
    for(let i of [0,1])cyl(ovenX+.451,y-.011-.104*i,-5.574,.037,.037,.056,black).rotation.x=PI/2
  }
  // Service island. Continuous collision at the work line keeps the kitchen private.
  kit.block(0,-3.928,5.4,1.016)
  const caseX=-.902,caseWidth=3.534
  box(caseX,.074,-3.962,caseWidth,.148,.851,rubber)
  box(caseX,.386,-3.955,caseWidth,.513,.951,paint)
  for(let j=0;j<23;j++){
    const x=caseX+caseWidth*(j/23+.5/23-.5)
    panel(x,.38,-3.454,caseWidth/23-.006,.497,.055,j%4===3?darkWood:wood,true)
  }
  panel(caseX,.62,-3.949,caseWidth+.013,.057,1.006,marble)
  box(caseX,.599,-3.441,caseWidth,.018,.023,brass)
  box(caseX,.149,-3.435,caseWidth,.011,.019,light)
  ao(caseX,.001,-3.48,4.646,.663)
  for(let x of [-2.19,-1.12,-.042])ao(x,.002,-3.46,1.82,.302)
  const bay=caseWidth/6
  function tag(id,x,y,z){
    box(x,y+.026,z-.009,.03,.05,.016,black,.004)
    box(x,y+.055,z,.164,.072,.009,black,.004).rotation.x=-.113
    stamp(id,x,y+.055,z+.006,.162,.071,-.113)
  }
  function tray(x,y,z,id){
    const width=bay-.052,depth=.591
    box(x,y,z,width,.014,depth,iron,.006)
    box(x,y+.009,z,width-.015,.004,depth-.018,id%3===1?paint:black)
    if(id===2||id===10||id===6){
      const parchment=box(x,y+.012,z,width-.047,.001,depth-.061,paper)
      parchment.rotation.y=r(-.043,.043)
    }
    for(let sign of [-1,1]){
      box(x+sign*(width/2-.008),y+.021,z,.009,.031,depth,iron)
      box(x,y+.021,z+sign*(depth/2-.008),width,.031,.009,iron)
    }
    tag(id,x,y+.019,z+depth/2+.013)
    const base=y+.013
    if(id===9)burek(x,base,z)
    else{
      const type=['roll','crescent','puff','roll','roll','ring','square','spiral','seed','pie','long','bun'][id]
      const n=type==='square'?4:type==='ring'||type==='spiral'||type==='bun'||type==='puff'?3:2
      const rows=type==='crescent'?3:type==='square'?4:4
      const len=type==='square'?.097:type==='roll'?.216:type==='long'?.218:n===3?.125:.222
      for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
        if(rand()<.12&&j>1)continue
        const xx=x+(i-(n-1)*.5)*(.492/n)+r(-.008,.008)
        const zz=z+(j-(rows-1)*.5)*(.541/rows)+r(-.008,.008)
        if(type==='ring')pastryRing(xx,base,zz,.062)
        else if(type==='spiral')spiral(xx,base,zz,.059)
        else{
          const h=(type==='long'?.056:id===0?.057:id===4?.08:id===3?.065:.083)*r(.84,1.13)
          const d=(type==='bun'?.112:type==='square'?.101:type==='crescent'?.109:id===0?.079:.094)*r(.94,1.04)
          loaf(xx,base,zz,len*r(.91,1.04),d,h,type,r(-.183,.183))
        }
      }
    }
    for(let i=0;i<34;i++)sesame(x+r(-.235,.235),base+.001,z+r(-.266,.266),rand()*PI,rand()<.55)
  }
  const productOrder=[[9,10,7,8,5,6],[2,3,1,4,0,11]]
  for(let level=0;level<2;level++){
    const y=.667+level*.378
    if(level===1){
      box(caseX,y-.027,-3.969,caseWidth,.026,.817,black)
      box(caseX,y-.027,-3.554,caseWidth,.014,.009,brass)
      box(caseX,y-.048,-3.617,caseWidth-.094,.012,.022,light)
    }
    for(let j=0;j<6;j++)tray(caseX+bay*(j-2.5),y,-3.903,productOrder[level][j])
  }
  // Metal edges, canted glass and strip lights; no screen-space transparency effects.
  for(let i=0;i<=2;i++){
    const x=caseX+caseWidth*(i*.5-.5)
    box(x,1.031,-4.34,.027,.792,.041,black)
    rod([x,.647,-3.441],[x,1.448,-3.532],.017,black,8)
    rod([x,1.44,-3.527],[x,1.44,-4.343],.014,black,8)
    if(i!==1)plane(x,1.046,-3.919,.843,.796,glass,0,i?PI/2:-PI/2)
  }
  plane(caseX,1.047,-3.486,caseWidth,.795,glass,-.111)
  plane(caseX,1.047,-3.484,caseWidth,.795,sheen,-.111).renderOrder=4
  plane(caseX,1.448,-3.94,caseWidth,.812,glass,-PI/2)
  box(caseX,1.443,-3.53,caseWidth,.035,.046,black)
  box(caseX,1.443,-3.505,caseWidth,.008,.006,steel)
  box(caseX,1.443,-4.34,caseWidth,.035,.032,black)
  box(caseX,1.423,-3.553,caseWidth-.054,.01,.023,light)
  for(let i=0;i<3;i++)halo(caseX+bay*2*(i-1),1.42,-3.49,1.313,.105)
  function basket(x,z,id){
    const y=1.461
    ao(x,1.452,z,.718,.494)
    const g=new T.CylinderGeometry(.288,.214,.136,24,1,true)
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*3)
    const o=add(g,basketMat,x,y+.071,z);o.scale.z=.71
    const bottom=cyl(x,y+.066,z,.246,.199,.112,paper,24);bottom.scale.z=.71
    for(let i=0;i<2;i++)ring(x,y+.134+i*.011,z,.286,.007,i?cream:paper,32).scale.y=.71
    for(let j=0;j<3;j++){
      for(let i=0;i<2;i++)loaf(x+(i-.5)*.224,y+.115,z+(j-1)*.107,.208,.097,.08,'roll',r(-.23,.23))
    }
    for(let j=0;j<3;j++)loaf(x+(j-1)*.132,y+.164,z,.259,.091,.079,id===8?'brown':'roll',1.26+r(-.16,.19))
    const path=[]
    for(let i=0;i<=12;i++){
      const a=PI*i/12
      path.push([x+.274*cos(a),y+.131+.253*sin(a),z-.018])
    }
    wire(path,.011,cream,22)
    for(let i=1;i<12;i+=2)ring(...path[i],.012,.0022,paper,8,4).rotation.z=-i*PI/12
    tag(id,x,y+.064,z+.21)
  }
  basket(-2.051,-3.951,8)
  basket(-.833,-3.987,0)
  // Register, wrapped order, receipt printer, card reader and stack of paper bags.
  const px=1.755
  box(px,.073,-3.907,1.73,.146,.856,rubber)
  panel(px,.527,-3.918,1.75,.787,.948,darkWood)
  for(let j=0;j<15;j++)panel(.939+j*.116,.519,-3.435,.07,.768,.05,j%2?wood:darkWood,true)
  panel(px,.963,-3.92,1.789,.093,1.003,marble)
  box(px,.899,-3.406,1.78,.015,.021,brass)
  ao(px,.001,-3.46,2.39,.59)
  const top=1.014
  box(1.972,top+.023,-3.981,.37,.046,.246,black,.013)
  cyl(1.972,top+.135,-3.981,.036,.049,.224,iron)
  box(1.972,top+.316,-3.984,.526,.329,.077,black,.017).rotation.x=-.23
  box(1.972,top+.326,-3.937,.23,.101,.025,rubber,.007).rotation.x=-.23
  for(let i=0;i<5;i++)box(1.912+i*.03,top+.332,-3.919,.021,.009,.002,iron)
  box(2.419,top+.085,-4.009,.227,.162,.21,black,.021)
  box(2.419,top+.132,-3.897,.18,.024,.009,rubber)
  box(2.419,top+.151,-3.872,.094,.083,.005,ceramic).rotation.x=-.74
  ao(1.971,top,-3.983,.627,.434)
  box(1.734,top+.046,-3.633,.137,.086,.173,black,.013).rotation.x=-.82
  stamp('reader',1.734,top+.089,-3.59,.121,.152,-.82)
  ao(1.743,top,-3.611,.246,.258)
  for(let i=0;i<9;i++){
    const c=box(1.187,top+.004+.007*i,-4.084,.369,.006,.238,paper)
    c.rotation.y=r(-.072,.072)
  }
  const bag=1.184
  ao(bag,top,-3.702,.472,.326)
  box(bag,top+.15,-3.702,.216,.297,.147,paper,.008)
  stamp('bag',bag,top+.145,-3.627,.204,.266)
  for(let i=0;i<2;i++){
    const d=-3.732+i*.065
    wire([[bag-.061,top+.292,d],[bag-.054,top+.371,d],[bag,top+.391,d],[bag+.054,top+.371,d],[bag+.061,top+.292,d]],.0045,paper)
  }
  box(bag,top+.298,-3.702,.194,.007,.112,coffee)

  // Chilled dairy cabinet along the left wall.
  const cz=-2.447
  kit.block(-2.164,cz,1.072,1.176)
  ao(-2.319,.002,cz,1.366,1.739)
  box(-2.307,1.133,cz,.632,2.226,1.096,black,.032)
  box(-1.979,1.201,cz,.033,1.786,1.022,paint)
  box(-2.326,1.238,cz,.608,1.812,1.026,rubber)
  // Recess the cabinet body to leave shelves and the controls visible.
  for(const s of [-1,1]){
    panel(-2.201,1.133,cz+s*.549,.833,2.178,.061,darkWood,true)
    box(-1.804,1.178,cz+s*.504,.038,1.802,.026,light)
  }
  box(-1.898,2.141,cz,.247,.186,1.092,black,.021)
  box(-1.751,2.141,cz,.019,.108,.951,paint)
  box(-1.739,2.141,cz,.007,.011,.849,light)
  box(-1.932,.181,cz,.381,.315,1.078,iron)
  for(let j=0;j<7;j++)box(-1.735,.093+.032*j,cz,.017,.014,.914,black)
  function drink(x,y,z,id){
    const juice=id>1
    const radius=juice?.041:.046,h=juice?.161:.145
    const body=juice?id===2?juiceBottle:waterBottle:ceramic
    cyl(x,y+h*.5,z,radius,radius-.003,h,body,10)
    cyl(x,y+h+.017,z,.024,radius,.038,body,10)
    cyl(x,y+h+.045,z,.022,.023,.028,body,10)
    cyl(x,y+h+.071,z,.024,.024,.024,caps[id],10)
    const g=new T.CylinderGeometry(radius+.001,radius,.102,10,1,true)
    const uv=g.attributes.uv,[u,v,u1,v1]=label['drink'+id]
    for(let j=0;j<uv.count;j++)uv.setXY(j,u+(u1-u)*uv.getX(j),v+(v1-v)*uv.getY(j))
    add(g,texture,x,y+h*.54,z)
    ao(x,y,z,.124,.122)
  }
  for(let j=0;j<5;j++){
    const y=.353+j*.334
    box(-1.851,y,cz,.248,.024,1.014,iron)
    box(-1.732,y,cz,.012,.04,1.023,steel)
    for(let k=0;k<9;k++){
      const z=cz+(k-4)*.107
      drink(-1.844,y+.012,z,j===4?k%2:j)
    }
  }
  for(let s of [-1,1]){
    plane(-1.71,1.181,cz+s*.249,.489,1.711,glass,0,PI/2)
    box(-1.696,1.181,cz+s*.493,.047,1.721,.022,steel)
    box(-1.698,1.181,cz+s*.015,.049,1.721,.026,black)
    box(-1.648,1.202,cz+s*.059,.027,.565,.03,steel,.009)
  }
  // A small upholstered banquette with two stone café tables.
  kit.block(2.35,-1.74,.698,2.773)
  ao(2.353,.002,-1.71,1.325,3.84)
  panel(2.337,.228,-1.742,.611,.404,2.611,darkWood)
  box(2.348,.094,-1.742,.622,.106,2.618,black)
  for(let j=0;j<4;j++){
    box(2.527,.576+j*.186,-1.731,.214,.198,2.617,linen,.063)
  }
  for(let j=0;j<3;j++)box(2.299,.483,-.865-j*.87,.605,.134,.864,linen,.044)
  for(let s of [-1,1])panel(2.319,.383,-1.732+s*1.316,.649,.714,.049,wood,true)
  function cup(x,y,z){
    ao(x,y,z,.215,.207)
    cyl(x,y+.009,z,.091,.074,.017,ceramic,22)
    cyl(x,y+.056,z,.052,.035,.082,ceramic,20)
    cyl(x,y+.093,z,.048,.048,.005,coffee,20)
    ring(x,y+.096,z,.049,.003,ceramic,21)
    ring(x-.053,y+.066,z,.024,.006,ceramic,14).rotation.x=0
    rod([x+.056,y+.021,z-.072],[x+.069,y+.02,z+.048],.003,steel)
    sphere(x+.056,y+.022,z-.074,.009,.004,.015,steel)
  }
  for(let j=0;j<2;j++){
    const x=1.706,z=-1.087-j*1.343
    kit.block(x,z,.737,.79)
    ao(x,.002,z,.884,.913)
    cyl(x,.034,z,.24,.252,.044,black,28)
    cyl(x,.394,z,.043,.063,.713,black)
    cyl(x,.082,z,.068,.071,.042,brass)
    box(x,.761,z,.704,.054,.741,marble,.018)
    ao(x,.789,z-.238,.244,.192)
    const k=x-.127
    box(k,.794,z-.241,.142,.008,.086,steel)
    box(k,.882,z-.241,.111,.172,.008,black)
    stamp('menu',k,.897,z-.235,.103,.059)
    stamp('menu',k-.005,.844,z-.241,.099,.047,0,PI)
    if(j===1)cup(x-.071,.79,z+.076)
    box(x+.123,.849,z-.184,.068,.115,.132,iron,.008)
    box(x+.123,.919,z-.184,.043,.04,.101,ceramic)
  }
  function print(x,z,slot,ry){
    const y=1.987
    box(x,y,z,.066,1.024,.709,black)
    const dir=ry>0?1:-1
    plane(dir*(-2.693),y-.037,z+.03,1.144,1.487,shade,0,ry)
    box(x+dir*.038,y,z,.013,.974,.657,cream)
    stamp('print'+slot,x+dir*.049,y,z,.593,.895,0,ry)
  }
  for(let j=0;j<2;j++)print(2.626,-1.084-1.344*j,j,-PI/2)
  print(-2.626,-.941,2,PI/2)
  panel(2.625,1.953,-4.144,.088,1.014,1.855,darkWood)
  plane(2.694,1.9,-4.124,2.808,1.499,shade,0,-PI/2)
  stamp('menu',2.57,1.96,-4.144,1.72,.858,0,-PI/2)
  const shades=[0x32482b,0x4b622e,0x627d36,0x698641,0x849b48,0x3c5831]
  function bush(x,y,z,radius,count){
    for(let j=0;j<count;j++){
      const theta=TAU*rand(),v=r(-1,1),q=sqrt(1-v*v)*radius*r(.52,1)
      const u=x+cos(theta)*q,w=z+sin(theta)*q
      leaf(u,y+v*radius,w,r(.04,.092),r(.012,.024),theta+.46,r(-.77,.48),pick(shades))
    }
  }
  function tree(x,z){
    kit.block(x,z,.505,.505);ao(x,0,z,.857,.831)
    cyl(x,.232,z,.226,.179,.421,mat,22)
    ring(x,.443,z,.218,.013,linen)
    cyl(x,.435,z,.208,.202,.017,cream,20)
    for(let i=0;i<32;i++){
      const a=rand()*TAU,k=r(.03,.185)
      sphere(x+cos(a)*k,.448,z+sin(a)*k,r(.015,.034),.014,.026,rand()<.53?ceramic:cream,6,4)
    }
    rod([x,.441,z],[x+.037,1.55,z-.03],.029,darkWood,9)
    for(let j=0;j<3;j++){
      const sx=x+[.159,-.121,.017][j],sy=.881+j*.365,sz=z+r(-.09,.09)
      rod([x+.012,sy-.241,z],[sx,sy,sz],.011,darkWood)
      bush(sx,sy,sz,j===2?.249:.175,286)
    }
  }
  tree(-1.958,-.657)
  for(let i=0;i<2;i++){
    const x=i?2.404:1.436
    cyl(x,2.629,-5.843,.093,.068,.152,mat)
    bush(x,2.758,-5.843,.088,98)
  }
  // The gallery's planted lighting rings inspired these hanging lamps.
  function chandelier(x,z,R){
    cyl(x,3.188,z,.088,.086,.048,black)
    cyl(x,2.864,z,R,R-.021,.064,paint,28)
    ring(x,2.869,z,R,.017,black,34)
    for(let j=0;j<3;j++){
      const a=j*TAU/3
      rod([x,3.172,z],[x+R*.89*cos(a),2.888,z+R*.89*sin(a)],.006,iron)
    }
    for(let i=0;i<20;i++){
      const a=TAU*i/20
      const d=r(.53,1)*R
      const xx=x+d*cos(a),zz=z+d*sin(a)
      bush(xx,2.779,zz,.092,18)
      const length=r(.151,.402)
      let prev=[xx,2.84,zz]
      for(let k=0;k<=4;k++){
        const u=xx+.031*sin(a+7*k),v=2.81-k*length*.25,w=zz+.033*cos(a+7*k)
        rod(prev,[u,v,w],.0027,paint,4)
        prev=[u,v,w]
        for(let j=0;j<3;j++)leaf(u,v,w,r(.045,.122),r(.01,.023),r(0,TAU),r(-1.32,-.19),pick(shades))
      }
    }
    for(let i=0;i<6;i++){
      const theta=TAU*i/6
      const xx=x+R*.63*cos(theta),zz=z+R*.63*sin(theta),y=2.395+.23*rand()
      rod([xx,2.813,zz],[xx,y+.124,zz],.005,black)
      cyl(xx,y+.092,zz,.025,.028,.067,brass)
      sphere(xx,y+.032,zz,.036,.061,.036,light,9,6)
      halo(xx,y+.034,zz+.047,.283,.298)
      halo(xx-.047,y+.034,zz,.272,.29,-PI/2)
      halo(xx+.047,y+.034,zz,.272,.29,PI/2)
    }
  }
  chandelier(-1.687,-3.248,.391)
  chandelier(1.323,-3.301,.371)
  rod([1.953,3.005,-.01],[1.953,3.005,-6.349],.119,iron,20)
  for(let i=0;i<9;i++)ring(1.953,3.005,-.22-.732*i,.121,.009,black,18).rotation.x=0
  box(-.091,3.144,-1.455,3.795,.06,.072,black)
  box(-.151,3.144,-5.349,4.178,.06,.072,black)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=-1.707+i*1.068,z=j?-5.349:-1.455
    cyl(x,3.073,z,.026,.026,.134,black)
    cyl(x,2.956,z,.053,.059,.151,black)
    cyl(x,2.881,z,.047,.047,.006,light)
    halo(x,2.867,z+.029,.186,.193)
  }
  const leaves=new T.BufferGeometry()
  leaves.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  leaves.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  leaves.setIndex(faces);leaves.computeVertexNormals()
  add(leaves,greenery,0,0,0)
  lightAt(-1.17,2.048,-4.599,0xffbe79,2.61,4.52)
  lightAt(1.057,2.327,-3.02,0xffd18c,2.42,4.22)
  return {focus:[.754,-3.45],item:'Kifla'}
}

