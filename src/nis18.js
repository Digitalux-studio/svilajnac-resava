import * as T from 'three'
import {ground} from './layout.js'


// OSM 11626939089 (pump), 9918922348 (DriveCafe), 1082292215 (shop).
// The V3 roof anchor is retained. The service lane runs W–E at z=189.
// The islands are reconstructed south of that lane. Dimensions in metres.
const X=-835.94,Z=194.4,half=Math.PI/2
const islands=[-1.94,3.68,9.3]
const blue=0x115197,red=0xd13736,navy=0x15345e,white=0xe9eae6,iron=0x39434a,
      dark=0x1c252c,steel=0xa5adaf,yellow=0xf5b82e,oak=0xb47c4c
const nx=16.76,door=3.2,shopZ=4.08,shopW=14.24,shopD=11.6
const pylon=[6.44,-10.5,2.2,.62,7.4,1.23]
const flagX=[16.64,13.84,11.04],flagZ=-10.82
// Shop coordinates are relative to the west-facing glazed entrance wall.
const fittings=[
  [0,-shopD,shopW,.18,4],[-7.04,-5.8,.16,11.6,4],[7.04,-5.8,.16,11.6,4],
  [-4.56,0,5.12,.16,3],[3.68,0,6.88,.16,3],
  [0,-11.02,12.86,.98,2.46],[-4.78,-6.4,3.68,1.02,1.1],
  [3.65,-4.33,3.65,.92,1.6],[3.65,-7.48,3.65,.92,1.6],
  [-6.64,-2.22,.73,3.7,1.05]
]
export const nisBlocks18=[
  ...islands.map(z=>[X,Z+z,7.14,1.34,4.55,0]),
  [X+pylon[0],Z+pylon[1],...pylon.slice(2)],
  ...flagX.map(x=>[X+x,Z+flagZ,.24,.24,8.7,0]),
  ...fittings.map(([u,v,w,d,h])=>[X+nx-v,Z+shopZ+u,w,d,h,-half])
]

function signage(){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d'),tiles={plain:[.992,.072,0,0]}
 const paint=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 function tile(k,x,y,w,h,bg){
    tiles[k]=[(x+2)/1024,1-(y+h-2)/1024,(w-4)/1024,(h-4)/1024]
    paint(x,y,w,h,bg)
    return (s,u,v,size,color='#fff',width=w-12,font='bold')=>{
      g.fillStyle=color;g.font=font+' '+size+'px Arial';g.textBaseline='middle';g.textAlign='center'
      g.fillText(s,x+u,y+v,width)
    }
 }
 const blue='#115197',ink='#1d2831',orange='#ea6a24'
 paint(0,0,1024,1024,'#fff')
 const nis=tile('nis',0,0,768,128,blue)
 // White flame silhouette on an enamel blue fascia.
 g.fillStyle='white';g.beginPath();g.moveTo(63,115);g.bezierCurveTo(-12,92,62,53,55,24)
 g.bezierCurveTo(85,54,43,75,63,115);g.fill()
 g.beginPath();g.moveTo(69,115);g.bezierCurveTo(43,58,102,66,71,9)
 g.bezierCurveTo(135,65,80,79,69,115);g.fill()
 g.beginPath();g.moveTo(76,115);g.quadraticCurveTo(104,90,107,51);g.quadraticCurveTo(135,91,76,115);g.fill()
 nis('NIS',223,70,112,'#fff',178,'900');nis('PETROL',529,69,99,'#fff',407,'normal')
 const cafe=tile('cafe',0,128,512,112,ink)
 cafe('Drive',155,61,92,'#fff',236,'italic bold');cafe('Cafe',375,61,92,orange,203,'italic bold')
 tile('hours',512,128,256,112,blue)('00–24 h',128,60,60)
 const tower=tile('tower',768,0,256,640,'#14366c')
 tower('NIS',128,59,95);tower('PETROL',128,123,48)
 paint(772,163,248,12,'#d13736')
 tower('Drive Cafe',128,208,43,'#fff',227,'italic bold')
 for(const [j,t] of ['EVRO DIZEL','BMB 95','G-Drive'].entries()){
   paint(778,258+75*j,236,67,ink);paint(780,259+75*j,12,64,['#5db6d5','#70b664',orange][j])
   tower(t,136,292+j*75,32,'#fff',192)
 }
 tower('00–24 h',128,529,44)
 paint(805,563,182,3,'#8faac6')
 tower('КРАЉА ПЕТРА I    2',128,603,21,'#dbe7fc')
 for(let i=0;i<3;i++)tile('lane'+i,512+84*i,240,84,96,blue)(String(i+1),42,51,80)
 const meter=tile('meter',512,336,256,176,ink)
 paint(524,348,232,97,'#bcd1ba')
 meter('0.00      RSD',128,39,36,ink);meter('0.00           L',128,83,36,ink)
 for(let i=0;i<8;i++)paint(526+i*29,458,21,32,i<6?'#657482':orange)
 const menu=tile('menu',0,240,512,272,ink)
 menu('Drive Cafe',255,53,58,orange,420,'italic bold')
 menu('ESPRESSO    •    CAPPUCCINO',255,128,30)
 menu('KAFE LATTE    •    ČAJ',255,178,30)
 menu('Sendviči     /     Peciva',255,234,32,'#dfb48d')
 let seed=2371
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 // Stock is printed on recessed fridge and shelving panels, shared by all bays.
 const colors=['#a9bdca','#b73721','#76a063','#efd290','#447b9f','#cf943d','#9bada9']
 for(let k=0;k<2;k++){
   tile('stock'+k,512+256*k,640,256,256,ink)
   const x=512+256*k
   for(let j=0;j<5;j++){
     const y=888-j*49
     paint(x+1,y,254,5,'#ced0c3')
     for(let i=0;i<14;i++){
       const u=x+5+i*17.6,h=20+rnd()*13,col=colors[(j*3+k*4+Math.floor(i/4))%7]
       paint(u,y-h,14,h,col);paint(u+3,y-h-5,8,6,col)
       paint(u,y-h+8,14,7,'#f6f3db');paint(u+1,y-h,2,h,'#fff4');paint(u+11,y-h,3,h,'#0004')
       if(i%4===0)paint(u,y,16,5,'#efd278')
     }
   }
 }
 tile('city',512,512,256,64,blue)('SVILAJNAC',128,35,42)
 // Diagonal return on the canopy fascia, seen from the roundabout.
 tile('stripe',512,576,256,64,blue)
 for(const [x,w,t] of [[566,183,'#f5f6f7'],[587,15,'#d73034'],[610,8,blue],[624,6,blue]]){
    g.fillStyle=t;g.beginPath();g.moveTo(x,576);g.lineTo(x+w,576)
    g.lineTo(x+w-46,640);g.lineTo(x-46,640);g.fill()
 }
 for(let i=0;i<3;i++){
    const u=800+i*68
    tile('flag'+i,u,896,68,128,['#f4f6f5','#ee4322',blue][i])
    g.save();g.translate(u+34,960);g.rotate(-Math.PI/2)
    g.font=i===0?'italic bold 24px Arial':'bold 33px Arial'
    g.fillStyle=i?'white':ink
    if(i===0){
      g.fillText('Drive',-23,0,61);g.fillStyle=orange;g.fillText('Cafe',32,0,49)
    }else if(i===1){
      g.fillRect(-39,-8,75,3);g.fillRect(-20,-2,59,6);g.fillRect(-45,8,83,2)
    }else g.fillText('NIS',0,1,94)
    g.restore()
 }
 tile('address',512,896,288,128,'#214371')('КРАЉА ПЕТРА I   2',144,66,30)
 tile('slab',0,512,512,512,'#999')
 const pixels=g.createImageData(512,512)
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++){
    const r=183+25*(rnd()+rnd()-1)+6*Math.sin(x/44)+3*Math.cos(y/21)-((x%128<2||y%128<2)?37:0)
    pixels.data[i++]=r;pixels.data[i++]=r-4;pixels.data[i++]=r-9;pixels.data[i++]=255
 }
 g.putImageData(pixels,0,512)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return {tiles,map}
}

export function createNis18(shared){
 const root=new T.Group(),{tiles,map}=signage()
 root.name='NIS Petrol · Svilajnac / Drive Cafe'
 root.position.set(X,ground(X,Z),Z)
 root.userData={k:'nis18',x:X,z:Z,radius:33}
 const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),post=new T.CylinderGeometry(1,1,1,8)
 const flat=plane.clone().rotateX(-half)
 const color=new T.Color()
 let level=0
 function batch(glass=false){
   const pos=[],normal=[],uv=[],col=[],glow=[],idx=[[],[],[]]
   function emit(mesh,x,y,z,w,h,d,yaw,paint,key='plain',lit=0){
     const [u,v,du,dv]=tiles[key],a=mesh.attributes,base=pos.length/3,s=Math.sin(yaw),c=Math.cos(yaw)
     color.setHex(paint)
     for(let i=0;i<a.position.count;i++){
       const xx=a.position.getX(i)*w,yy=a.position.getY(i)*h,zz=a.position.getZ(i)*d
       const nx=a.normal.getX(i),nz=a.normal.getZ(i)
       pos.push(x+xx*c+zz*s,y+yy,z+zz*c-xx*s)
       normal.push(nx*c+nz*s,a.normal.getY(i),nz*c-nx*s)
       const occlusion=lit||mesh===flat?1:yy+y<.26?.71:yy<0?.89:1
       col.push(color.r*occlusion,color.g*occlusion,color.b*occlusion)
       uv.push(u+du*a.uv.getX(i),v+dv*a.uv.getY(i))
       // Negative values identify cloth and encode distance from the halyard.
       glow.push(lit<0?-a.uv.getX(i)-.001:lit)
     }
     for(const i of mesh.index.array)idx[level].push(i+base)
   }
   function finish(){
     const geo=new T.BufferGeometry()
     for(const [k,arr,n] of [['position',pos,3],['normal',normal,3],['color',col,3],['uv',uv,2],['nisLight',glow,1]])
       geo.setAttribute(k,new T.Float32BufferAttribute(arr,n))
     geo.setIndex(idx.flat())
     let total=0
     geo.userData.stops=idx.map(t=>total+=t.length)
     geo.computeBoundingSphere()
     const mat=new T.MeshStandardMaterial(glass?
       {vertexColors:true,roughness:.16,metalness:.31,side:T.DoubleSide,transparent:true,opacity:.33,depthWrite:false}:
       {vertexColors:true,map,roughness:.6})
     if(glass)mat.forceSinglePass=true
     else mat.onBeforeCompile=shader=>{
       shader.uniforms.nisDusk=shared.twilight
       shader.uniforms.nisTime=shared.clock
       shader.vertexShader='uniform float nisTime; attribute float nisLight; varying float nisGlow;\n'+shader.vertexShader
         .replace('#include <begin_vertex>',`#include <begin_vertex>
            nisGlow=max(0.,nisLight);
            if(nisLight<0.){
              float phase=position.x*5.+position.y*.8+nisTime*2.4;
              transformed.z-=nisLight*(.13*sin(phase)+.04*sin(phase*1.81));
              transformed.y+=nisLight*(.09+.05*cos(phase));
            }`)
       shader.fragmentShader='uniform float nisDusk; varying float nisGlow;\n'+shader.fragmentShader
         .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*nisGlow*(.21+1.45*nisDusk);')
     }
     const m=new T.Mesh(geo,mat)
     m.receiveShadow=true;m.castShadow=!glass
     m.name=glass?'Staklo izloga':'Nadstrešnica, plato i prodavnica'
     root.add(m)
   }
   return {emit,finish}
 }
 const solid=batch(),glass=batch(true)
 function frame(x=0,z=0,a=0){
   const s=Math.sin(a),c=Math.cos(a)
   const A=(u,v)=>x+c*u+s*v,B=(u,v)=>z-s*u+c*v
   const cube=(p,u,y,v,w,h,d,lit=0)=>solid.emit(box,A(u,v),y,B(u,v),w,h,d,a,p,'plain',lit)
   const pole=(p,u,y,v,r,h)=>solid.emit(post,A(u,v),y,B(u,v),r,h,r,a,p)
   const face=(k,u,y,v,w,h,r=0,lit=.55)=>solid.emit(plane,A(u,v),y,B(u,v),w,h,1,a+r,0xffffff,k,lit)
   const window=(u,y,v,w,h,r=0)=>glass.emit(plane,A(u,v),y,B(u,v),w,h,1,a+r,0x64899b)
   const floor=(p,u,y,v,w,d,key='plain')=>solid.emit(flat,A(u,v),y,B(u,v),w,1,d,a,p,key)
   function tube(points,r,p){
     const path=new T.CatmullRomCurve3(points.map(([u,y,v])=>new T.Vector3(A(u,v),y,B(u,v))))
     const hose=new T.TubeGeometry(path,9,r,5,false)
     solid.emit(hose,0,0,0,1,1,1,0,p)
     hose.dispose()
   }
   return {cube,pole,face,window,floor,tube}
 }
 {
   const {cube,face,floor}=frame()
   // Keep the game's asphalt (tile 9), headlights, rain and both edge curbs.
   // Pave just the approach from its east edge to the shop and the pump apron.
   cube(0x978e83,15.904,.025,4.08,1.72,.102,14.24)
   for(let i=0;i<4;i++)floor(0xdedbd7,15.904,.081,-1.26+3.56*i,1.72,3.56,'slab')
   cube(0x858480,0,0,4.23,11.66,.046,14.4)
   for(let i=0;i<2;i++)for(let j=0;j<3;j++)
     floor(0xe1e0df,(i-.5)*5.83,.029,-.57+j*4.8,5.83,4.8,'slab')
   for(let i=0;i<3;i++){
     const z=islands[i]
     floor(0x696659,0,.033,z,7.54,1.62)
     level=1
     for(const s of [-1,1]){
       floor(yellow,0,.043,z+s*.836,7.62,.067)
       floor(yellow,s*3.78,.043,z,.069,1.64)
     }
     level=0
   }
   level=1
   for(const x of [-6.08,6.08]){
     floor(iron,x,.024,3.98,.22,13.58)
     level=2
     for(let j=0;j<84;j++)floor(steel,x,.031,-2.62+j*.158,.19,.033)
     level=1
   }
   for(const z of [.83,6.45]){
     for(const x of [-8.55,9.6]){
       floor(white,x-.1,.023,z,1.8,.14)
       for(const side of [-1,1])frame(x+.39,z+side*.18,side*.56).floor(white,0,.024,0,.72,.14)
     }
   }
   level=0
   const mid=2.32
   cube(white,0,4.74,mid,11.96,.27,19.96)
   cube(blue,0,5.23,mid,12,.75,20)
   cube(red,0,4.915,mid,12.03,.093,20.03,.18)
   cube(steel,0,5.625,mid,12.06,.062,20.06)
   cube(0x858889,0,5.65,mid,11.66,.044,19.66)
   for(const s of [-1,1]){
     face('stripe',s*.39,5.25,mid+s*10.016,3.35,.59,s===1?0:Math.PI,.47)
     face('nis',s*3.92,5.25,mid+s*10.016,3.41,.55,s===1?0:Math.PI,.97)
     face('stripe',s*6.016,5.25,mid-s*4.38,3.35,.59,s*half,.47)
     face('nis',s*6.016,5.25,mid-s*7.92,3.41,.55,s*half,.97)
     level=1
     cube(0xffffff,s*5.96,4.76,mid,.08,.05,19.91,1.18)
     cube(0xffffff,0,4.76,mid+s*9.96,11.88,.05,.08,1.18)
     for(const z of [-5.19,.89,6.36,11]){
       for(const x of [1.45,4.48]){
         cube(iron,s*x,4.58,z,.57,.084,.79)
         cube(0xf6ffff,s*x,4.535,z,.48,.024,.69,1.75)
       }
     }
     level=0
   }
   level=2
   for(let j=0;j<40;j++)cube(0x90979b,0,4.594,mid-9.75+j*.5,11.91,.022,.023)
   for(let j=0;j<12;j++)cube(0xb9bcb9,-5.5+j,5.687,mid,.041,.039,19.63)
 }

 for(const [i,z] of islands.entries()){
   const {cube,face,pole,tube}=frame(0,z)
   level=0
   cube(0x877e71,0,.134,0,7.14,.28,1.34)
   cube(yellow,0,.248,0,7.18,.089,1.36)
   cube(0xb9b6ab,0,.312,0,7.12,.045,1.32)
   cube(steel,0,2.46,0,.55,4.32,.52)
   cube(blue,0,1.13,0,.65,1.62,.62)
   cube(navy,0,4.27,0,.93,.65,.68)
   for(const s of [-1,1]){
     const x=s*1.71
     cube(dark,x,.458,0,1.3,.27,.75)
     cube(blue,x,.97,0,1.19,.8,.65)
     cube(white,x,1.74,0,1.2,.78,.69)
     cube(blue,x,2.22,0,1.58,.24,.82)
     level=1
     face('lane'+i,s*.47,4.23,0,.56,.55,s*half)
     face('lane'+i,0,4.23,s*.346,.53,.55,s>0?0:Math.PI)
     cube(0xe5f3ff,x,2.08,0,1.36,.046,.754,1.2)
     cube(iron,x+s*.7,1.32,0,.134,1.62,.47)
     for(const k of [-1,1]){
       const r=k>0?0:Math.PI
       face('meter',x,1.73,k*.351,.86,.591,r,.25)
       face('nis',x,.95,k*.335,1.03,.205,r)
       level=2
       const color=k===1?0x148758:0x3f484d
       cube(color,x+s*.705,1.44,k*.29,.106,.33,.119)
       tube([[x+s*.695,1.32,k*.32],[x+s*.855,.86,k*.39],
             [x+s*1.023,.476,k*.356],[x+s*1.184,.592,k*.258],[x+s*.759,1.891,k*.194]],.023,dark)
       cube(k===1?0x379c72:yellow,x,1.307,k*.329,1.12,.06,.026)
       level=1
     }
     // Bent steel guards around the raised ends of the island.
     tube([[s*3.25,.31,-.48],[s*3.25,1,-.47],[s*3.25,1.08,0],[s*3.25,1,.47],[s*3.25,.31,.48]],.055,yellow)
     level=2
     for(const k of [-1,1])pole(iron,s*3.25,.72,k*.496,.06,.112)
     cube(iron,s*.449,.647,0,.24,.64,.48)
     cube(steel,s*.449,.962,0,.26,.057,.5)
     level=0
   }
 }
 {
   const {cube,face}=frame(pylon[0],pylon[1],pylon[5])
   level=0
   cube(iron,0,.211,0,2.27,.43,.66)
   cube(blue,0,3.84,0,2.16,7.03,.53)
   cube(steel,0,7.36,0,2.18,.06,.57)
   for(const s of [-1,1]){
     face('tower',0,4.44,s*.275,2.034,5.63,s>0?0:Math.PI,.95)
     level=1
     cube(white,s*1.039,3.89,0,.064,6.92,.61,.55)
     cube(red,s*1.084,3.89,0,.041,6.92,.63,.4)
     face('city',0,1.032,s*.277,1.88,.84,s>0?0:Math.PI)
     level=0
   }
 }
 // Three textile banners on the planted strip between the two roads.
 {
   const banner=new T.PlaneGeometry(1,1,10,4),reverse=banner.clone()
   const index=reverse.index.array
   for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]]
   reverse.computeVertexNormals()
   const {pole}=frame()
   for(const [j,x] of flagX.entries()){
     level=0
     pole(white,x,4.34,flagZ,.054,8.68)
     for(const mesh of [banner,reverse])solid.emit(mesh,x-.718,6.85,flagZ+.044,1.32,3.41,1,Math.PI+.068,0xffffff,'flag'+j,-1)
     level=1
     pole(steel,x,.22,flagZ,.124,.44)
     pole(steel,x,8.7,flagZ,.079,.13)
   }
   banner.dispose();reverse.dispose()
 }
 // Drive Cafe. The open sliding doors align with the gap between the
 // west wall solids. Back panels and product rails remain at all distances.
 {
   const {cube,face,window,pole,floor}=frame(nx,shopZ,-half)
   level=0
   cube(0x888580,0,.04,-5.8,14.23,.126,11.6)
   for(let i=0;i<4;i++)for(let j=0;j<3;j++)
     floor(0xf8f4f1,(i-1.5)*3.56,.109,-(j+.5)*shopD/3,3.56,shopD/3,'slab')
   cube(0xc2c3bf,0,1.95,-11.6,14.24,3.9,.18)
   cube(0xc2c3bf,7.04,1.95,-5.8,.16,3.9,11.6)
   cube(0xc2c3bf,-7.04,1.95,-8.34,.16,3.9,6.52)
   cube(iron,0,3.87,-5.8,14.45,.22,11.85)
   cube(0xd9d8d2,0,3.37,-5.8,14.4,.19,11.81)
   cube(white,0,3.52,.19,14.51,1.036,.76)
   cube(white,-7.18,3.52,-5.59,.36,1.034,12.28)
   for(const y of [3.061,3.972]){
     cube(red,0,y,.21,14.53,.065,.759,.27)
     cube(red,-7.192,y,-5.58,.378,.065,12.32,.27)
   }
   for(const y of [.41,2.76,3.184,3.847]){
     const high=y>3
     cube(steel,-7.18,y,high?-5.58:-8.36,high?.371:.16,.108,high?12.32:6.42)
     if(high)cube(steel,0,y,.211,14.51,.102,.73)
   }
   cube(red,-7.18,.298,-8.36,.177,.063,6.42)
   face('cafe',0,3.583,.581,4.17,.781,0,.9)
   face('hours',5.7,3.584,.581,1.42,.642)
   face('cafe',-7.374,3.567,-3.29,4.214,.79,-half,.87)
   face('nis',-7.374,3.56,-9,4.11,.696,-half,.78)
   face('address',-7.143,2.43,-6.11,1.32,.55,-half)
   for(const side of [-1,1]){
     const x=side<0?-4.56:3.68,w=side<0?5.12:6.88,n=side<0?3:4
     cube(iron,x,.214,0,w,.38,.172)
     window(x,1.691,0,w,2.597)
     for(let j=0;j<=n;j++)cube(iron,x+w*(j/n-.5),1.59,0,.079,2.974,.151)
     level=1
     cube(steel,x,2.55,0,w,.082,.14)
     cube(blue,x,1.13,0,w,.105,.024)
     cube(red,x,1.055,0,w,.034,.026)
     level=0
   }
   window(-7.04,1.635,-2.55,5.1,2.73,-half)
   cube(iron,-7.04,.196,-2.55,.17,.387,5.1)
   for(let i=0;i<4;i++)cube(iron,-7.04,1.589,-i*1.69,.15,2.98,.083)
   cube(iron,door-shopZ,2.806,0,2.29,.408,.158)
   cube(steel,door-shopZ,2.519,.082,2.49,.171,.157)
   cube(0x292e32,door-shopZ,2.503,.191,.264,.126,.097)
   cube(iron,door-shopZ,.097,-.294,2.12,.061,1.245)
   cube(steel,door-shopZ,.081,.357,2.148,.097,.086)
   // Back refrigeration wall and coffee counter.
   cube(iron,0,1.284,-11.02,12.86,2.39,.98)
   cube(oak,-4.78,.584,-6.4,3.68,1.03,1.02)
   cube(dark,-4.78,1.106,-6.4,3.81,.095,1.146)
   cube(iron,-4.78,2.774,-6.68,3.64,.96,.24)
   face('menu',-4.78,2.774,-6.549,2.13,.91)
   face('cafe',-4.78,.62,-5.873,2.19,.52)
   for(const v of [-4.33,-7.48]){
     cube(iron,3.65,.84,v,3.65,1.54,.92)
     for(let s of [-1,1])for(let j=0;j<2;j++)
       face('stock'+j,2.75+j*1.79,.909,v+s*.473,1.72,1.25,s>0?0:Math.PI,.29)
   }
   for(let j=0;j<8;j++){
     const x=-5.57+1.59*j
     face('stock'+j%2,x,1.229,-10.512,1.528,1.901,0,.42)
     level=1
     window(x,1.274,-10.472,1.49,2.12)
     cube(white,x,2.326,-10.503,1.5,.135,.118,.86)
     level=0
   }
   cube(oak,-6.64,.96,-2.22,.73,.105,3.7)
   level=1
   for(let i=0;i<3;i++){
     cube(iron,-6.54,.475,-1.058-i*1.241,.079,.92,.07)
     for(const v of [-2.31,-5.37,-8.58]){
       cube(0xffeac6,-4.55+i*4.54,3.26,v,2.8,.081,.33,1.65)
     }
   }
   cube(blue,-7.04,1.177,-2.55,.041,.108,5.1)
   cube(iron,-5.43,1.43,-6.44,.939,.54,.65)
   cube(steel,-5.43,1.645,-6.39,.964,.226,.748)
   cube(iron,-3.69,1.467,-6.39,.574,.391,.073)
   cube(iron,-3.69,1.203,-6.39,.12,.196,.089)
   cube(0x668592,-3.69,1.467,-6.348,.511,.329,.021,.33)
   cube(iron,-3.18,1.19,-6.086,.178,.11,.245)
   cube(steel,-3.18,1.253,-6.107,.147,.018,.126)
   cube(steel,-5.43,1.202,-6.12,.947,.063,.341)
   for(const x of [-5.66,-5.2]){
     pole(iron,x,1.493,-6.169,.078,.145)
     pole(white,x,1.301,-6.104,.069,.138)
   }
   // Edge lighting, trim and shallow wall-mounted display cases.
   cube(oak,6.933,1.56,-5.61,.046,2.86,9.81)
   cube(iron,6.89,.252,-5.61,.085,.289,9.81)
   for(let i=0;i<3;i++){
     const z=-2.44-3.1*i
     cube(iron,6.849,1.78,z,.097,1.812,2.51)
     face(i===0?'menu':'stock'+(i%2),6.784,1.78,z,2.382,1.687,-half,.4)
     cube(0xffe6bd,6.755,2.711,z,.092,.078,2.51,.91)
   }
   cube(iron,0,2.696,-10.764,12.871,.383,.573)
   cube(0xffe1b9,0,2.504,-10.477,12.81,.051,.079,1.12)
   for(let i=0;i<12;i++)cube(steel,door-shopZ,.129,.244-i*.093,2.07,.003,.007)
   for(let i=0;i<6;i++)pole(i%2?white:red,-4.63+i*.116,1.269,-6.1,.051,.22)
   for(let i=0;i<10;i++){
     cube(0x969ea1,7.128,1.737,-.5-i*1.16,.049,3.251,.041)
     cube(0x969ea1,-6.3+i*1.39,1.737,-11.691,.041,3.251,.049)
   }
   for(const x of [-4.1,3.6]){
     cube(iron,x,4.02,-8.53,2.1,.17,1.29)
     cube(steel,x,4.49,-8.53,2.04,.83,1.24)
     level=2
     for(let j=0;j<7;j++)cube(iron,x,4.181+j*.102,-7.902,1.87,.061,.047)
     level=1
   }
 }
 solid.finish();glass.finish()
 for(const mesh of [box,post,flat,plane])mesh.dispose()
 return root
}
