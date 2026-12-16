import * as T from 'three'
import {ground} from './layout.js'
const {PI,cos,sin}=Math
let sheet
// One shared alpha-tested atlas. No remote textures. Foliage is drawn once
// at startup in successively lighter layers, with independent leaf silhouettes.
function atlas(){
 if(sheet)return sheet
 const c=document.createElement('canvas');c.width=1024;c.height=1024
 const g=c.getContext('2d')
 let seed=7742
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const cell=i=>g.setTransform(1,0,0,1,i%4*256,(i>>2)*256)
 for(let i=0;i<8;i++){
   cell(i)
   if(i===7){
     for(let j=0;j<490;j++){
       const u=2*rnd()-1,x=128+u*108
       g.strokeStyle=['#9a963d','#b7b95c','#b8a261','#666a2e','#53612e'][j%5]
       g.lineWidth=1.5+2*rnd();g.beginPath();g.moveTo(128+u*45,251)
       g.quadraticCurveTo(124+u*54,54+rnd()*48,x,11+u*u*112+rnd()*108);g.stroke()
     }
     continue
   }
   const tall=i<3,box=i===4||i===5,red=i===4
   g.fillStyle=red?'#48282b':'#2e401e'
   if(box)g.fillRect(8,24,240,218)
   else{g.beginPath();g.ellipse(128,145,86,85,0,0,7);g.fill()}
   for(let j=0;j<(tall?48:80);j++){
     const a=2*PI*rnd(),r=Math.sqrt(rnd()),x=box?15+226*rnd():128+94*cos(a)*r,y=box?31+193*rnd():136+91*r*sin(a)
     const h=red?355+rnd()*27:i===6?48+rnd()*26:73+rnd()*28
     g.strokeStyle='#4c4623';g.lineWidth=3
     if(tall){g.beginPath();g.moveTo(128,250);g.lineTo(x,y);g.stroke()}
     for(let k=0;k<21;k++){
       const u=x+32*rnd()-16,v=y+34*rnd()-17
       g.fillStyle='hsl('+h+' '+(29+25*rnd())+'% '+(13+(250-v)*.065+15*rnd()+4*(i===6))+'%)'
       g.beginPath();g.ellipse(u,v,4+6*rnd(),3+2*rnd(),rnd()*PI,0,7);g.fill()
     }
     if(tall&&y<155&&rnd()<.53){
       for(let k=0;k<7;k++){
         g.fillStyle=(i===1?['#891829','#c21431','#e92237','#fc3949','#fb6472']:['#8f1627','#bb1626','#d62532','#ff715b','#ffc58e'])[k%5]
         g.beginPath();g.arc(x+17*rnd()-8,y+18*rnd()-18,3+rnd()*6,0,7);g.fill()
       }
     }
   }
 }
 const poly=(fill,...xy)=>{g.fillStyle=fill;g.beginPath();for(let j=0;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);g.closePath();g.fill()}
 const disc=(r,f)=>{g.beginPath();g.arc(128,128,r,0,7);g.fillStyle=f;g.fill()}
 const white='#faf9e9',navy='#1154a0',coal='#21252c'
 for(let i of [8,9]){
   cell(i);disc(124,white);disc(116,navy)
   if(i===8){poly(white,50,74,73,51,155,133,155,86,184,115,184,186,114,186,83,155,133,155)}
   if(i===9){
     g.translate(128,128);g.scale(-1,1)
     for(let j=0;j<3;j++){
       g.rotate(2*PI/3);g.strokeStyle=white;g.lineWidth=19;g.beginPath();g.arc(0,0,69,-1.42,-.21);g.stroke()
       poly(white,40,-33,96,-33,68,8)
     }
   }
 }
 cell(10);poly('#cf1e26',4,18,252,18,128,236);poly(white,39,38,217,38,128,194)
 for(let [row,bg,fg,name,sub]of [[0,'#773c2e',white,'Природњачки центар Србије','Natural History Center of Serbia'],[1,'#19559e',white,'Центар','Centar'],[2,'#f4c94f',coal,'Деспотовац','Despotovac'],[3,'#171e20',white,'АУТО ЦЕНТАР  КОСТИЋ','SELF SERVICE']]){
   g.setTransform(1,0,0,1,0,768+row*64);g.fillStyle=fg;g.fillRect(4,2,504,60);g.fillStyle=bg;g.fillRect(6,4,500,56)
   g.fillStyle=fg;g.font='bold 28px Arial';g.fillText(name,65,29,403);g.font='bold 24px Arial';g.fillText(sub,65,53,406)
   if(row!==3)poly(fg,14,29,32,10,51,29,42,29,35,22,35,53,28,53,28,22,21,29)
 }
 // Draw the chevrons and parking cells in the right half of row four.
 cell(14);g.fillStyle=white;g.fillRect(2,2,252,252)
 for(let x=5;x<225;x+=83)poly(coal,x,2,x+47,2,x+87,128,x+47,254,x,254,x+40,128)
 cell(15);g.fillStyle=white;g.fillRect(4,4,248,248);g.fillStyle='#145392';g.fillRect(10,10,236,236);g.fillStyle=white;g.font='bold 194px Arial';g.fillText('P',64,199)
 sheet=new T.CanvasTexture(c);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4
 return sheet
}
export function signs18(root){
 const pos=[],uv=[],idx=[[],[],[]],colors=[],lots27=[]
 function panel(x,z,a,y,w,h,id,tier=0,shade=1,owner){
   if(owner!=null&&pos.length>0&&lots27.at(-1)!==pos.length)lots27.push(null,pos.length)
   const b=pos.length/3,ox=w*.5*cos(a),oz=-w*.5*sin(a),Y=y+ground(x,z)
   pos.push(x-ox,Y,z-oz,x+ox,Y,z+oz,x+ox,Y+h,z+oz,x-ox,Y+h,z-oz)
   for(let j of [id<8?.59:.96,id<8?.61:.96,1,1])colors.push(j*shade,j*shade,j*shade)
   let u=id<16?id%4*.25:0,v=id<16?(id>>2)*.25:.75+(id-16)*.0625,U=u+(id<16?.25:.5),V=v+(id<16?.25:.0625)
   for(let [s,t]of [[u+.002,V-.002],[U-.002,V-.002],[U-.002,v+.002],[u+.002,v+.002]])uv.push(s,1-t)
   idx[tier].push(b,b+1,b+2,b+2,b+3,b)
   if(owner!=null)lots27.push(owner,pos.length)
 }
 function bush(x,z,y,w,h,kind,spin){
   if(kind>=3&&kind!==7){
     const crown=(v,j,s,t,shade)=>{
       const a=spin+j*PI/4
       let b=pos.length/3,r=w*v*(.966+.04*cos(5*a+z))
       pos.push(x+r*cos(a),ground(x,z)+y+t*h,z+r*sin(a))
       const u=kind%4*.25,l=(kind>>2)*.25
       uv.push(u+.125+.065*cos(a)*s,1-l-.125+.059*sin(a)*s+.02*t)
       colors.push(shade,shade,shade)
       return b
     }
     const vols=kind===4||kind===5
     let rings=[[.34,.4,-.028,.57],[.52,1,.47,1.29],[vols?.451:.335,.86,.851,1.94]]
     let base=pos.length/3
     for(let [r,s,t,shade] of rings)for(let j=0;j<8;j++)crown(r,j,s,t,shade)
     const peak=crown(0,0,0,vols?.954:1,2.31)
     for(let j=0;j<8;j++){
       let a=base+j,b=base+(j+1)%8
       idx[0].push(a,a+8,b,b,a+8,b+8,a+8,a+16,b+8,b+8,a+16,b+16,a+16,peak,b+16)
     }
     if(kind===4||kind===5)return
     panel(x,z,spin,y+.12*h,w*1.1,h*.9,kind,1,1.33)
     panel(x,z,spin+1.5,y+.12*h,w*1.1,h*.94,kind,2,1.57);return
   }
   panel(x,z,spin,y,w,h,kind,0,1.65)
   panel(x,z,spin+1.67,y,w*.97,h*.91,kind,1,1.48)
   panel(x,z,spin+.74,y,w*.86,h*1.07,kind,2,1.69)
 }
 function finish(){
   const geo=new T.BufferGeometry()
   for(let [k,v,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
   geo.setIndex(idx.flat());geo.computeVertexNormals();geo.computeBoundingSphere()
   if(lots27.length)geo.userData.lots27=lots27
   let n=0;geo.userData.stops=idx.map(a=>n+=a.length)
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:atlas(),vertexColors:true,alphaTest:.39,side:T.DoubleSide,roughness:.91}))
   m.castShadow=true;m.receiveShadow=true;m.name='Ružičnjaci i signalizacija';root.add(m)
 }
 return {panel,bush,finish}
}
