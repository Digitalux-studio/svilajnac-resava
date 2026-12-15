import * as T from 'three'
import {ground} from './layout.js'
import {shared} from './graphics.js'
import asphalt from '../assets/road.webp'
import displayURL from '../assets/shop-display.webp'

const {PI,sin,cos,max,min,round,ceil}=Math
const half=PI*.5
// Local +Z faces the principal road. Coordinates are in metres. The model
// anchor may differ from the business pin, which may be inside the shop.
// The release baker uses these same dimensions to generate solid barriers.
export const fuelPlans=[
  {
    key:9047256414,brand:'OCTO',x:134.82,z:924.88,a:2.071,lots:[1387813188],
    roof:[0,2.11,11.55,8.64],shop:[0,-4.35,11.21,4.14,0],
    islands:[[0,1.82,7.52,0]],sign:[-9.26,8.2],
    yard:[[-13,-9.81],[6.02,-9.81],[6.02,3.5],[12,3.5],[12,10.15],[1,11.18],[-13,15.69]]
  },
  {
    key:2139366061,brand:'DMB',x:457.06,z:1282.17,a:2.301,lots:[-4425,-4796],
    roof:[-1.92,.84,17.22,16.3],shop:[15.34,-9.45,34.96,16.13,0],
    garage:[-22.91,-15.32,9.14,24.61,.029],
    islands:[[-3.28,4.46,9.5,0],[-6.21,-3.91,6.16,0]],sign:[-11.3,11.58],
    yard:[[-28.2,-3.1],[-17.94,-3.1],[-13,-10.04],[1.85,-10.04],[1.85,-2],[34,-2],[34,13.6],[-28.2,13.6]]
  },
  {
    key:12847138318,brand:'OCTO',x:-1644.65,z:625.3,a:-2.871,lots:[397659707],
    roof:[0,1.99,9.21,6.41],shop:[0,-3.31,9.06,3.77,0],
    islands:[[0,2.18,5.93,0]],sign:[9.42,11.32],
    yard:[[-14.01,-1.62],[-6.71,-5.6],[7.64,-5.6],[15.94,2.77],[16.64,6.16],[8.95,11.76],[-13.31,9.33]]
  },
  {
    key:4004389843,brand:'MOL',x:-2048.29,z:701.91,a:.032,lots:[1097238029],
    roof:[0,.05,31.22,10.3],wing:[-10.52,-7.95,10.16,5.72],
    // The Fresh Corner outlet belongs to the existing building 1097238028.
    islands:[[-10.54,-1.79,6.47,0],[-2.01,-1.79,6.47,0],[6.45,-1.79,6.47,0]],
    sign:[-16.61,12.54],
    yard:[[-26.3,1.8],[-16.82,-10.68],[12.24,-10.68],[12.65,12.53],[-25.09,19.54]]
  },
  {
    key:9047256413,brand:'DMB',x:856.6,z:-3176.84,a:-1.734,lots:[],
    roof:[1.22,.14,13.55,14.36],shop:[3.16,-12.48,9.45,8.28,0],
    islands:[[1.12,.43,9.55,half]],sign:[-9.34,16.83],
    yard:[[-11.36,-17.96],[9.19,-17.96],[11.4,7.14],[7.41,10.36],[-11.36,10.9]]
  },
  {
    key:9047256412,brand:'ND',x:873.06,z:-3401.74,a:-1.742,lots:[1387813937],
    roof:[0,0,14.8,11.68],shop:[-15.19,-5.04,20.95,12.16,-.468],
    islands:[[.49,.06,9.81,0]],sign:[11.69,5.86],
    yard:[[-27.36,-4.31],[-15.75,-12.4],[-7.35,-5.76],[13.32,-8.45],[18.43,-3.86],[18.42,7.09],[-5.52,7.86],[-27.36,3.68]]
  }
]

const brands={
  OCTO:[0x23405a,0xf4a231,'OCTO'],
  DMB:[0xcb2428,0x9da2a7,'DMB   petrol oil'],
  MOL:[0x00865c,0xcb1c32,'MOL'],
  ND:[0xb92321,0xeee2d9,'ND  PETROL']
}
const silver=0xc2c6c7,ivory=0xe9e8e4,graphite=0x363f45,black=0x182129,yellow=0xe8b22c

function graphics({roadMap,goodsImage}={}){
  // All of the facia, pump LCDs and shop signs share one sheet.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const g=canvas.getContext('2d'),tiles={}
  const hex=c=>'#'+c.toString(16).padStart(6,'0')
  function panel(key,x,y,w,h,bg){
    tiles[key]=[(x+2)/1024,1-(y+h-2)/1024,(w-4)/1024,(h-4)/1024]
    g.fillStyle=hex(bg);g.fillRect(x,y,w,h)
    return (text,dx,dy,px,fg=0xffffff,weight=800)=>{
      g.fillStyle=hex(fg)
      g.font=weight+' '+px+'px Arial'
      g.textAlign='center';g.textBaseline='middle'
      g.fillText(text,x+dx,y+dy,w-25)
    }
  }
  g.fillStyle='white';g.fillRect(0,0,1024,1024)
  tiles.none=[.938,.044,0,0]
  let n=0
  for(const [brand,[base,accent,title]] of Object.entries(brands)){
    const face=panel(brand,0,n*112,512,112,brand==='MOL'?accent:base)
    face(title,256,59,brand==='DMB'?63:86)
    const board=panel('board'+brand,n*160,448,160,560,graphite)
    g.fillStyle=hex(brand==='MOL'?accent:base)
    g.fillRect(n*160+2,451,156,130)
    board(brand,80,76,brand.length===4?47:59)
    g.fillStyle=hex(accent);g.fillRect(n*160,580,160,13)
    for(const [j,t] of ['DIZEL','BMB 95',brand==='ND'?'SERVIS':'TNG'].entries()){
      g.fillStyle=['#edf1f7','#7bd8a0','#ffbe67'][j]
      g.fillRect(n*160+9,610+j*87,9,63)
      board(t,87,193+j*87,29)
    }
    board('SVILAJNAC',80,496,23,0xe2e8ef,600)
    n++
  }
  for(const [i,key,name,bg,fg] of [
    [0,'shop','PRODAVNICA',graphite,ivory],[1,'cafe','CAFFE',graphite,ivory],
    [2,'garage','CVS   TEHNIČKI PREGLED',0xc72427,0xffffff],
    [3,'fresh','Fresh Corner',0x00644d,0xffffff]
  ])panel(key,512,112*i,512,112,bg)(name,256,58,67,fg)
  const read=panel('meter',796,450,222,178,black)
  g.fillStyle='#bdcabc';g.fillRect(809,466,195,78)
  read('0.00  RSD',111,40,31,black);read('0.00  L',111,76,28,black)
  read('95   |   DIZEL',111,133,24)
  const gate=panel('gate',796,640,222,140,0xf5f1ea)
  gate('ULAZ',111,42,45,graphite)
  gate('↓',111,95,58,0x007254)
  const pane=panel('store',796,796,202,130,0x384652)
  const shelf=[0xdb624e,0xe6d8a0,0x93aea2,0xc86c38,0x6e9380,0x976650,0xc1bab2,0x89534e]
  for(let i=0;i<3;i++){
    g.fillStyle='#bfb6a2';g.fillRect(803,907-27*i,187,4)
    for(let j=0;j<17;j++){
      const h=8+(j*5+i*7)%13
      g.fillStyle=hex(shelf[(Math.floor(j/3)+i*3)%8])
      g.fillRect(806+j*10.5,907-27*i-h,8,h)
    }
  }
  pane('•    •    •    •',101,16,18)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  // Sample the existing supermarket and café cells into this small atlas.
  // Reuse the inline image without reserving a second 2040² GPU texture.
  const rooms=[
    ['goods',648,450,140,169,18,8],['counter',648,629,140,174,20,11],
    ['shopDoor',648,810,140,180,18,-1],['coffee',796,796,202,159,20,3]
  ]
  for(const [key,x,y,w,h] of rooms)if(key!=='coffee')panel(key,x,y,w,h,0x465765)
  tiles.coffee=tiles.store
  function paintRooms(img){
    for(const [key,x,y,w,h,room,item] of rooms){
      const draw=n=>g.drawImage(img,n%6*340+5,Math.floor(n/6)*340+5,330,330,x,y,w,h)
      panel(key,x,y,w,h,0x35404a);draw(room)
      if(item>=0)draw(item)
    }
    texture.needsUpdate=true
  }
  // The city already decodes the 2040² shop sheet. Finish the atlas before
  // resolving city.ready. Standalone previews can still load their own copy.
  const ready=goodsImage?.then(paintRooms)
  if(!goodsImage)new T.ImageLoader().load(displayURL,paintRooms)
  const atlas=new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.69})
  atlas.onBeforeCompile=shader=>{
    shader.uniforms.fuelNight=shared.twilight
    shader.vertexShader='attribute float lit; varying float fuelLight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfuelLight=lit;')
    shader.fragmentShader='uniform float fuelNight; varying float fuelLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=fuelLight*diffuseColor.rgb*(.17+1.38*fuelNight);')
  }
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.25,transparent:true,opacity:.321,depthWrite:false})
  // Both surfaces use sRGB repeat sampling with an identity UV transform.
  // The terrain owns the shared map, including its filtering settings.
  const tex=roadMap??new T.TextureLoader().load(asphalt)
  if(!roadMap){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace}
  const groundMaterial=new T.MeshStandardMaterial({map:tex,color:0xd6d5d1,roughness:.91})
  return {tiles,atlas,glass,groundMaterial,ready}
}

// Reuse primitive streams while baking one opaque draw and one glazed draw
// per location. All local transforms are applied before the first frame.
function batch(material,tiles){
  const positions=[],normals=[],colors=[],uv=[],lights=[],idx=[]
  const color=new T.Color()
  function copy(geometry,tint,x,y,z,w,h,d,a=0,key='none',glow=0){
    const base=positions.length/3,na=geometry.attributes
    const [u,v,W,H]=tiles[key],s=sin(a),c=cos(a)
    color.setHex(tint)
    for(let i=0;i<na.position.count;i++){
      let X=na.position.getX(i)*w,Y=na.position.getY(i)*h,Z=na.position.getZ(i)*d
      positions.push(x+X*c+Z*s,y+Y,z-X*s+Z*c)
      const nx=na.normal.getX(i),ny=na.normal.getY(i),nz=na.normal.getZ(i)
      normals.push(nx*c+nz*s,ny,nz*c-nx*s)
      const shade=glow>0?1:(y+Y<.3?.69:Y<0?.886:1)
      colors.push(color.r*shade,color.g*shade,color.b*shade)
      uv.push(u+na.uv.getX(i)*W,v+na.uv.getY(i)*H)
      lights.push(glow)
    }
    for(const k of geometry.index.array)idx.push(k+base)
  }
  function finish(parent,shadow){
    if(!positions.length)return
    const geo=new T.BufferGeometry()
    for(const [name,arr,n] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2],['lit',lights,1]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n))
    geo.setIndex(idx)
    const mesh=new T.Mesh(geo,material)
    mesh.receiveShadow=true;mesh.castShadow=shadow
    mesh.matrixAutoUpdate=false
    parent.add(mesh)
  }
  return {copy,finish}
}
function makeYard(parent,outline,material){
  const floor=new T.BufferGeometry()
  const vertices=[],uv=[]
  const path=outline.map(([x,z])=>new T.Vector2(x,-z))
  for(const [x,z] of outline){vertices.push(x,.028,z);uv.push(x/5.5,z/5.5)}
  floor.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  floor.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  floor.setIndex(T.ShapeUtils.triangulateShape(path,[]).flat())
  floor.computeVertexNormals()
  const mesh=new T.Mesh(floor,material)
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  parent.add(mesh)
}

function createStop(site,surface,primitives){
  const {brand,roof,sign}=site
  const {box,plane,post}=primitives
  const [paint,accent]=brands[brand]
  const root=new T.Group()
  root.name=brand+' · '+site.key
  root.position.set(site.x,ground(site.x,site.z),site.z)
  root.rotation.y=site.a
  const solid=batch(surface.atlas,surface.tiles),glass=batch(surface.glass,surface.tiles)
  // A construction frame local to the canopy, an island, or the shop.
  function frame(x=0,z=0,a=0){
    const c=cos(a),s=sin(a)
    const X=(u,v)=>x+u*c+v*s,Z=(u,v)=>z-u*s+v*c
    const cube=(t,u,y,v,w,h,d,rot=0,lit=0)=>solid.copy(box,t,X(u,v),y,Z(u,v),w,h,d,a+rot,'none',lit)
    const pole=(t,u,y,v,r,h)=>solid.copy(post,t,X(u,v),y,Z(u,v),r,h,r,a)
    const label=(k,u,y,v,w,h,rot=0,lit=.52)=>solid.copy(plane,0xffffff,X(u,v),y,Z(u,v),w,h,1,a+rot,k,lit)
    const pane=(u,y,v,w,h,rot=0)=>glass.copy(plane,0x657c86,X(u,v),y,Z(u,v),w,h,1,a+rot)
    function hose(points){
      const path=new T.CatmullRomCurve3(points.map(([u,y,v])=>new T.Vector3(X(u,v),y,Z(u,v))))
      const tube=new T.TubeGeometry(path,12,.022,5,false)
      solid.copy(tube,0x182029,0,0,0,1,1,1)
      tube.dispose()
    }
    return {cube,label,pole,pane,hose}
  }
  makeYard(root,site.yard,surface.groundMaterial)
  function canopy([x,z,w,d],wing=false){
    const {cube,label}=frame(x,z)
    const height=brand==='MOL'?4.86:brand==='DMB'?4.73:4.36
    cube(0x9d9d97,0,height-.094,0,w-.06,.186,d-.06)
    cube(paint,0,height+.339,0,w,.691,d)
    cube(accent,0,height+.052,0,w+.023,.096,d+.023,0,.16)
    cube(silver,0,height+.726,0,w+.036,.089,d+.036)
    cube(0x606568,0,height+.766,0,w-.36,.079,d-.36)
    for(let side of [-1,1]){
      cube(0xdce2df,0,height-.184,(d*.5-.107)*side,w,.051,.087,0,.55)
      if(!wing){
        const len=brand==='MOL'?2.75:brand==='DMB'?4.17:3.19
        label(brand,side*(.5*w-len*.5-.52),height+.395,side*(d*.5+.014),len,.55,side===1?0:PI)
        label(brand,side*(w*.5+.014),height+.395,.16,min(len,d-.65),.55,side*half)
      }
    }
    const beams=ceil(w/3.55),strips=ceil(d/.78)
    for(let j=1;j<strips;j++)cube(0x858c90,0,height-.196,d*(j/strips-.5),w-.25,.028,.025)
    for(let j=0;j<beams;j++){
      const u=w*((j+.5)/beams-.5)
      cube(0x737a7b,u,height-.225,0,.09,.097,d-.11)
      for(let side of [-1,1])cube(0xfff7dd,u,height-.301,side*d*.25,.47,.07,.74,0,1.37)
    }
  }
  canopy(roof)
  if(site.wing)canopy(site.wing,true)

  for(const [x,z,length,a] of site.islands){
    const {cube,label,pole,hose}=frame(x,z,a)
    cube(silver,0,.142,0,length,.22,1.186)
    cube(yellow,0,.143,0,length+.02,.075,1.203)
    cube(0xb3b8ba,0,.256,0,length-.066,.04,1.121)
    const height=brand==='MOL'?4.86:brand==='DMB'?4.73:4.36
    cube(ivory,0,height/2,0,.579,height,.508)
    cube(paint,0,1.05,0,.596,1.62,.531)
    cube(silver,0,height-.444,0,1.084,.358,.796)
    for(const side of [-1,1]){
      const b=(length*.5-.265)*side
      pole(yellow,b,.693,0,.089,.858);pole(black,b,.92,0,.091,.082)
      const u=.25*length*side
      cube(graphite,u,.387,0,1.212,.232,.673)
      cube(paint,u,.875,0,1.088,.803,.59)
      cube(ivory,u,1.54,0,1.073,.595,.62)
      cube(black,u,1.876,0,1.204,.104,.684)
      for(const k of [-1,1]){
        label('meter',u,1.543,k*.314,.878,.495,k>0?0:PI,.21)
        label(brand,u,.906,k*.299,.944,.274,k>0?0:PI)
        cube(k===1?0x247450:0x18232c,u+k*.57,1.36,0,.113,.32,.199)
        hose([[u+k*.526,1.798,.148],[u+k*.703,1.464,.061],[u+k*.724,.498,.034],[u+k*.591,.44,.109],[u+k*.546,1.2,.079]])
      }
    }
    for(const side of [-1,1])cube(0xe4e2c7,0,.033,side*.858,length+.5,.008,.091)
  }

  function store([x,z,w,d,a],garage=false){
    const {cube,label,pane,pole}=frame(x,z,a)
    const h=garage?5.46:brand==='ND'?4.63:w>20?4.36:3.76
    const front=d*.5
    cube(garage?0xbdbebd:brand==='ND'?0x98b985:0x92989c,0,h*.5,0,w,h,d)
    cube(graphite,0,.25,0,w+.11,.407,d+.128)
    cube(silver,0,h+.15,0,w+.28,.294,d+.263)
    cube(garage?0xbc2127:paint,0,h-.437,0,w+.092,.918,d+.124)
    cube(accent,0,h-.923,0,w+.161,.111,d+.176)
    if(brand==='ND'){
      const canopy=new T.BoxGeometry(w+.78,2.38,d+.88),v=canopy.attributes.position
      for(let j=0;j<v.count;j++)if(v.getY(j)>0){
        v.setX(j,Math.sign(v.getX(j))*(w-d)*.5)
        v.setZ(j,Math.sign(v.getZ(j))*.08)
      }
      canopy.computeVertexNormals()
      solid.copy(canopy,0x9b5038,x,h+1.48,z,1,1,1,a)
      canopy.dispose()
      cube(0x4e483f,0,h+.288,0,w+.74,.123,d+.85)
    }
    const entry=garage?0:-w*.201
    label(garage?'garage':brand,entry,h-.399,front+.071,min(w*.56,6.93),.784)
    if(garage){
      cube(graphite,0,2.064,front+.104,5.97,4.051,.19)
      for(let j=0;j<11;j++)cube(0xbbbfc3,0,.322+.348*j,front+.226,5.442,.327,.057)
      for(let j=0;j<6;j++)cube(0x45525b,(j-2.5)*.881,2.06,front+.265,.816,.3,.041)
      for(let side of [-1,1])cube(0xc92828,side*3.177,2.1,front+.079,.435,4.23,.239)
      label('gate',3.947,2.32,front+.07,.97,.716,0,.12)
      return
    }
    label(brand==='DMB'?'cafe':'shop',w*.29,h-.398,front+.073,min(4.15,.367*w),.663)
    const bays=max(4,round(w/2.11)),step=(w-.64)/bays,door=Math.floor(bays*.34)
    const goods=['goods','counter','shopDoor','goods','coffee']
    for(let j=0;j<bays;j++){
      const u=(j-(bays-1)/2)*step,isEntry=j===door
      const high=h-1.17,bottom=isEntry?.088:.451
      const height=high-bottom,y=(high+bottom)*.5
      cube(black,u,y,front+.109,step-.023,height+.098,.131)
      label(isEntry?'shopDoor':goods[j%5],u,y,front+.18,step-.096,height-.037,0,.67)
      pane(u,y,front+.195,step-.101,height-.038)
      cube(graphite,u-step*.5,y,front+.18,.088,height+.131,.141)
      cube(0xe3cdb3,u,high-.129,front+.208,step-.28,.046,.024,0,.84)
      if(isEntry){
        cube(silver,u,y,front+.249,.077,height+.121,.116)
        cube(paint,u,1.14,front+.244,step-.052,.139,.037)
        for(const k of [-1,1])pole(silver,u+k*.112,1.12,front+.29,.029,.528)
        cube(silver,u,.074,front+.39,step+.148,.1,.74)
      }
    }
    for(const side of [-1,1]){
      const x=side*(w*.5+.052)
      for(let j=1;j<d/1.14;j++)cube(0x757e84,x,h*.42,front-j*1.14,.055,h*.81,.04)
      cube(paint,x,h*.43,front-.086,.223,h*.86,.364)
      cube(silver,side*(w*.5-.228),h*.42,-front-.089,.073,h*.84,.151)
    }
    cube(0x364147,0,h-1,front+.29,w+.37,.085,.658)
    const vent=w*.27
    cube(0xd2d1cc,vent,h+.62,-d*.178,1.86,.64,1.13)
    for(let j=0;j<5;j++)cube(0x5b6569,vent,h+.421+.084*j,-d*.178+.572,1.65,.044,.034)
    if(brand==='DMB'&&w>18){
      // Low motel wing to the side of the shop.
      const upper=w*.62,mid=(w-upper)*.5-.148
      cube(0xb4afb0,mid,h+1.673,-.81,upper,2.882,d-1.85)
      cube(paint,mid,h+3.169,-.81,upper+.16,.244,d-1.68)
      for(let j=0;j<7;j++){
        const u=mid+upper*((j+.5)/7-.5)
        cube(ivory,u,h+1.68,front-1.682,1.836,1.775,.136)
        cube(0x465560,u,h+1.68,front-1.599,1.695,1.654,.046)
        cube(silver,u,h+1.68,front-1.562,.056,1.687,.042)
      }
    }
  }
  if(site.shop)store(site.shop)
  if(site.garage)store(site.garage,true)
  if(site.wing){
    const {cube,label,pane}=frame(-5.92,-10.58)
    cube(0x194c42,0,3.062,0,20.84,.836,.284)
    label('fresh',-4.58,3.07,.157,6.73,.742)
    for(let i=0;i<9;i++){
      const x=2.16*(i-4)
      cube(graphite,x,1.52,-.033,2.126,2.19,.178)
      label(['coffee','counter','shopDoor','goods'][i%4],x,1.52,.081,2.043,2.071)
      pane(x,1.52,.111,2.043,2.071)
    }
  }

  const {cube,label}=frame(...sign,half)
  cube(graphite,0,.246,0,2.14,.446,.81)
  cube(paint,0,3.44,0,1.973,6.17,.536)
  cube(accent,0,6.582,0,1.971,.15,.552,0,.4)
  for(const k of [-1,1])label('board'+brand,0,3.474,.272*k,1.886,5.953,k<0?PI:0,.95)
  solid.finish(root,true);glass.finish(root,false)
  root.updateMatrixWorld(true)
  return {x:site.x,z:site.z,k:'pump',model:root}
}
export function createFuelDistrict(options){
  const surface=graphics(options)
  const base={box:new T.BoxGeometry(),plane:new T.PlaneGeometry(),post:new T.CylinderGeometry(1,1,1,9)}
  const stops=fuelPlans.map(site=>createStop(site,surface,base))
  for(const geometry of Object.values(base))geometry.dispose()
  return {stops,ready:surface.ready}
}
export function createFuelStops(){return createFuelDistrict().stops}
