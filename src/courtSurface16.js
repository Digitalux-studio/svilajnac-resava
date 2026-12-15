import * as T from 'three'
import {ground} from './layout.js'
import {courtPoint16 as point} from './courtSite16.js'

// One baked atlas for all court markings. The average of the four curved lane
// lengths is the 200 m reported by the school. The straight sprint lanes flare out.
const {PI,cos,sin}=Math,white='#f6f1e9',red='#ac413a'
export const trackR16=18.15,trackS16=(200-2*PI*trackR16)/2
const R=trackR16,mid=13.34,a=mid-trackS16/2,b=mid+trackS16/2
const left=-57,bottom=-34,width=112,height=96
const trackEdge=[[-22.12,-29.41],[-22.26,-18.19],[-22.7,14.73],[-23.54,38.83],[-19.85,47.85],[-12.36,55.13],[-2.62,58.29],[8.56,57.45],[17.38,52.25],[25.27,41.93],[24.16,2.11],[23.96,-15],[17.3,-25.93],[10.28,-27.8],[4.1,-29.41]]
const rectangle=(l,d,w,h)=>[[l,d],[l+w,d],[l+w,d+h],[l,d+h]]
let texture
function painted(){
 if(texture)return texture
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const g=canvas.getContext('2d')
 if(!g?.beginPath)return null
 g.scale(canvas.width/width,canvas.height/height)
 g.translate(-left,-bottom)
 let seed=202607
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function fill(col,u,v,w,h){g.fillStyle=col;g.fillRect(u,v,w,h)}
 function start(col=white,l=.074){
   g.beginPath();g.lineWidth=l;g.strokeStyle=col;g.lineJoin='round'
 }
 function line(x,y,X,Y,col,w){
   start(col,w);g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 function arc(x,y,r,startRad=0,endRad=2*PI,col=white,w=.074){
   start(col,w);g.arc(x,y,r,startRad,endRad);g.stroke()
 }
 function outline(x,y,w,d,col){
   start(col);g.strokeRect(x,y,w,d)
 }
 function oval(r){
   g.beginPath();g.arc(0,a,r,PI,2*PI);g.arc(0,b,r,0,PI);g.closePath()
 }
 fill('#bebdb6',left,bottom,width,height)
 for(let i=left;i<left+width;i+=.8)line(i,bottom,i,bottom+height,'#a7a69e',.021)
 for(let j=bottom;j<bottom+height;j+=.4)line(left,j,left+width,j,'#a7a69e',.021)
 // Red track and infield, handball and basketball. Trim strips follow the drains.
 oval(R+2.52);g.fillStyle=red;g.fill()
 fill(red,-20.67,-26.35,6.12,23.5)
 fill('#b3463d',-14.96,-10,29.92,34)
 const lane=1.17,r1=R-2*lane
 for(let i=0;i<4;i++){
   oval(r1+lane*(i+.5));g.strokeStyle=i%2?'#a63d37':'#af413a';g.lineWidth=lane;g.stroke()
 }
 for(let i=0;i<=4;i++){
   start(white,.067);oval(r1+lane*i);g.stroke()
   line(-r1-i*lane,-26.35,-r1-i*lane,a)
 }
 // Dark slotted drain and a fifth straight sprint lane on the school side.
 start('#5c3532',.115);oval(r1-.17);g.stroke()
 line(r1-lane,a,r1-lane,b,white,.062)
 line(R+2*lane,21,R-3*lane,21)
 for(let i=0;i<5;i++){
   const u=R+(i-2.5)*lane
   line(u-lane*.5,21+2.12*i,u+lane*.5,21+2.12*i,white,.095)
   line(u-.19,8.3,u+.19,8.3,'#e4bb6f',.06)
   g.save();g.fillStyle=white;g.translate(u,20.52);g.rotate(PI)
   g.font='bold .67px sans-serif';g.textAlign='center';g.fillText(String(i+1),0,0);g.restore()
 }
 fill('#d3b58d',-20.7,-30.25,5.93,3.98)
 for(let i=0;i<120;i++)fill(rand()>.46?'#bba17c':'#e1c196',-20.6+5.7*rand(),-30.2+3.85*rand(),.075,.054)
 fill('#faf8e7',-18.5,-24.5,1.3,.19)
 outline(-10.54,-19.865,21.08,39.73)
 line(-10.54,0,10.54,0)
 for(const s of [-1,1]){
   g.save();g.translate(0,-s*19.865);g.scale(1,s)
   for(const r of [6,9]){
     g.setLineDash(r===9?[.155,.16]:[])
     start(white,.076);g.arc(-1.5,0,r,PI,PI/2,true);g.lineTo(1.5,r);g.arc(1.5,0,r,PI/2,0,true);g.stroke()
   }
   g.setLineDash([]);line(-.5,7,.5,7);line(-.1,4,.1,4);g.restore()
 }
 // Darker basketball strip beyond the divider, two keys and two three-point arcs.
 fill('#943735',-14.64,24.14,29.83,16.18)
 g.save();g.translate(.3,32.3);outline(-14.45,-7.7,28.9,15.4)
 line(0,-7.7,0,7.7);arc(0,0,1.8)
 for(const sign of [1,-1]){
   g.save();g.scale(sign,1)
   line(14.45,-2.98,8.65,-1.8);line(8.65,-1.8,8.65,1.8);line(8.65,1.8,14.45,2.98)
   arc(8.65,0,1.8,PI/2,3*PI/2)
   g.setLineDash([.29,.19]);arc(8.65,0,1.8,-PI/2,PI/2);g.setLineDash([])
   line(14.45,-6.75,12.875,-6.75);line(14.45,6.75,12.875,6.75)
   arc(12.875,0,6.75,PI/2,3*PI/2)
   arc(12.875,0,1.25,PI/2,3*PI/2,white,.056)
   for(let k=0;k<4;k++)for(let s of [-1,1])line(9.5+k*.9,s*(1.94+k*.184),9.5+k*.9,s*(2.14+k*.184))
   g.restore()
 }
 g.restore()
 // Artificial turf, white lines and slightly different tones of alternate rolls.
 for(let j=0;j<11;j++)fill(j%2?'#4d774b':'#527b4f',-54.71,9.77+j*4,24.25,4.02)
 outline(-53.42,10.97,21.64,42.06)
 line(-53.42,32,-31.78,32)
 for(const sign of [-1,1]){
   const y=32+sign*20.9
   line(-47.86,y,-47.86,y-sign*4.2)
   line(-37.34,y,-37.34,y-sign*4.2)
   line(-47.86,y-sign*4.2,-37.34,y-sign*4.2)
   line(-42.78,y-sign*6,-42.42,y-sign*6)
 }
 for(const y of [30.82,51.56]){
   fill('#518253',26,y-9,25,18)
   outline(29.42,y-4.5,18,9)
   for(const n of [-1,0,1])line(38.42+3*n,y-4.5,38.42+3*n,y+4.5)
 }
 // Tartan has a dry granular finish. Reuse a small seeded tile to keep startup predictable.
 const tile=document.createElement('canvas');tile.width=tile.height=192
 const c=tile.getContext('2d'),pixels=c.createImageData(192,192)
 for(let i=0;i<pixels.data.length;i+=4){
   const shade=rand()>.64?253:7
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=shade
   pixels.data[i+3]=rand()*46
 }
 c.putImageData(pixels,0,0)
 g.setTransform(1,0,0,1,0,0);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,2048,2048)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return texture=t
}

export function surface16(){
 const positions=[],uv=[],index=[]
 function polygon(points,heightOverGround){
   const p=points.map(([x,z])=>new T.Vector2(x,z))
   const triangles=T.ShapeUtils.triangulateShape(p,[])
   const k=positions.length/3
   for(const [u,v] of points){
     const [x,z]=point(u,v)
     positions.push(x,ground(x,z)+heightOverGround,z)
     uv.push((u-left)/width,1-(v-bottom)/height)
   }
   for(const f of triangles)index.push(k+f[0],k+f[2],k+f[1])
 }
 // Flat court platform and sand pit. The school approach meets this polygon at way 1523986232.
 polygon(trackEdge,.111)
 polygon(rectangle(-20.67,-30.21,5.85,.83),.114)
 polygon(rectangle(-54.32,10.02,23.44,43.55),.117)
 polygon([[26.64,21.92],[50.32,22.4],[50.5,39.7],[27.45,39.49]],.117)
 polygon([[26.51,43.89],[49.74,44.34],[49.94,58.29],[26.95,59.0]],.117)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
 geo.userData.stops=[index.length,index.length,index.length]
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:painted(),side:T.DoubleSide,roughness:.935}))
 m.name='Tartan, atletska staza, veštačka trava i oznake terena'
 m.receiveShadow=true
 return m
}
