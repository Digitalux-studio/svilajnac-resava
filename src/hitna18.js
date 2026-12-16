// South end of Kralja Petra I. The model reads the same surveyed perimeter as
// the collision system, including the small chamfer at the bridge approach.
import * as T from 'three'
import {data,ground} from './layout.js'
import {parkBuilder15} from './parkBuilder15.js'

const ivory=0xf9f7ef,plaster=0xeeebe3,blue=0x829fb2,slate=0x46586a,steel=0x383f46,
      aluminium=0xbfcbcb,peach=0xe8ac8c,sand=0xcab697,grey=0x938c80
const {hypot,atan2,sin,cos,PI}=Math
let texture
function paintAtlas(){
 if(texture)return texture
 const c=document.createElement('canvas');c.width=c.height=1024
 const g=c.getContext('2d')
 const fill=(color,...args)=>{g.fillStyle=color;g.fillRect(...args)}
 function fade(a,b,h=256){
   const f=g.createLinearGradient(0,0,0,h)
   f.addColorStop(0,a);f.addColorStop(1,b)
   return f
 }
 let seed=43876
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // White PVC casements and darker storefronts. Each opening has a different
 // position of blinds, curtains and reflected light, baked once.
 for(let i=0;i<12;i++){
   g.save();g.translate((i%4)*256,(i>>2)*256)
   const shop=i>=8,hospital=i<3,door=i===10||i===2,trim=shop?'#a9a59d':'#efece1'
   fill('#333a3a',0,0,256,256)
   fill(fade(['#728d99','#707f89','#677f89','#7a929b'][i%4],shop?'#152126':'#252932'),8,5,240,248)
   for(let k=0;k<45;k++){
     let x=12+random()*228,y=46+random()*88,r=4+random()*19
     fill('#1925201e',x,y,r,106+random()*48)
   }
   if(shop){
     fill(fade('#9aa9b711','#ceae768c'),12,10,230,230)
     for(let j=0;j<3;j++){
       fill('#ffeaccd9',15+j*92,29+j%2*6,41,3)
       if(door)continue
       const h=128+j*38
       fill('#35312f',16,h,218,6)
       for(let x=17;x<212;x+=15){
         const height=11+random()*16
         fill(['#d8cb9fa2','#a9664088','#c8d3d57e','#81978192'][(random()*4)|0],x,h-height,12,height)
         fill('#f8f5c960',x+2,h-height+5,8,4)
       }
     }
     // Reflection of the tree line and bright strip of pavement in the glass.
     const treeX=i%2?182:53
     fill('#1027166a',treeX-4,67,7,117)
     for(let n=0;n<88;n++){
       const a=random()*2*PI,r=random()*41
       g.fillStyle=n%3?'#3f523b52':'#67775273'
       g.beginPath();g.arc(treeX+r*cos(a),80+r*sin(a),3+random()*9,0,2*PI);g.fill()
     }
     fill('#f7f0d828',9,184,235,49)
     fill('#dfe6ef2c',67,9,19,228)
     fill('#dfe6ef16',86,9,8,228)
   }else if(i>2){
     for(let side of [0,1])for(let j=0;j<8;j++)
       fill('rgba(250,235,208,'+(.19+random()*.37)+')',side?239-j*6:10+j*6,10,6.5,232)
   }
   const blind=[0,201,0,112,30,217,0,79,0,0,0,179][i]
   for(let y=7;y<blind;y+=5){
     fill(i===1?'#708982':'#b4afa6',9,y,238,5);fill('#ece8dcaa',9,y,238,2)
   }
   fill(fade('#10202d72','#1d283f00',68),8,5,240,71)
   function strip(x,y,w,h){
     fill('#1823299a',x+2,y+4,w+1,h+2);fill(trim,x,y,w,h);fill('#ffffff55',x,y,w,1.7)
   }
   for(let x of [5,242,122])strip(x,5,9,246)
   for(let y of [5,242,...(hospital||shop?[hospital?72:54]:[])])strip(5,y,246,9)
   if(door){
     fill('#dddacf',100,127,5,45);fill('#dddacf',142,127,5,45)
     fill('#fffcf2',155,92,44,43)
     for(let k=0;k<4;k++)fill('#484c52',160,97+k*7,21+9*(k%2),2)
   }
   g.restore()
 }
 // Terracotta interlocking tiles, painted and weathered metal ridge.
 g.save();g.translate(0,768)
 fill('#ad5d3e',0,0,512,256)
 for(let y=0;y<256;y+=14)for(let x=0;x<512;x+=11){
   fill(['#b95e3d','#b66749','#c36f4a','#b36348'][random()*4|0],x,y,11,14)
   fill('#431c1980',x,y+12,11,2);fill('#783419ab',x,y,2.3,13)
   fill('#f9ad6e9b',x+3,y,2,13)
 }
 g.restore()
 // Only the institution is identified. The exact former ward is uncertain.
 function plaque(y,bg,line1,line2){
   fill(bg,512,y,512,128)
   g.strokeStyle='#f7f6eb';g.lineWidth=2;g.strokeRect(522,y+9,492,110)
   g.textAlign='center';g.fillStyle='#f7f6eb';g.font='bold 49px Arial'
   g.fillText(line1,768,y+64,454);g.font='bold 31px Arial'
   g.fillText(line2,768,y+103,425)
 }
 plaque(768,'#345772','ДОМ ЗДРАВЉА','СВИЛАЈНАЦ')
 plaque(896,'#174d83','ДИМИТРИЈА КАТИЋА','1')
 const pixels=g.getImageData(0,0,1024,1024)
 for(let j=0;j<pixels.data.length;j+=4){
   let grain=(random()+random()-1)*13
   for(let k=j;k<j+3;k++)pixels.data[k]+=grain
 }
 g.putImageData(pixels,0,0)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return texture=t
}

export function createHitna18(){
 const {root,section27,at,level,finish,point,slab,bar,quad,paving}=parkBuilder15(
   'Kružni tok · Stara hitna i ugaona zgrada prema mostu',{k:'hitna18',x:81,z:786,radius:37})
 const decals=[]
 let lift=0
 function P(x,h,z){return point(x,h+lift,z)}
 function box(x,z,y,w,d,h,tone,t=4){slab(x,z,y+lift,w,d,h,tone,t)}
 function rect(x,y,w,h,z){
   return [P(x-w/2,y,z),P(x+w/2,y,z),P(x+w/2,y+h,z),P(x-w/2,y+h,z)]
 }
 function panel(x,y,w,h,z,tone,t=4){quad(rect(x,y,w,h,z),tone,t)}
 function print(x,y,w,h,z,i,tier=0){
   decals.push([rect(x,y,w,h,z),i,tier])
 }
 function opening(x,y,w,h,tile,sill=true){
   const clinic=tile<3
   level(0)
   panel(x,y-.057,w+.13,h+.13,.012,0x544f4a)
   print(x,y,w,h,.023,tile)
   level(1)
   if(sill)box(x,.096,y-.073,w+.22,.22,.084,clinic?ivory:aluminium)
   if(clinic)box(x,.053,y+h+.066,w+.21,.13,.13,ivory)
   level(2)
   for(let k of [-1,1])panel(x+k*(w/2+.049),y,.074,h,.047,clinic?ivory:sand)
   if(tile===2||tile===10)for(let k of [-1,1])bar([x+k*.137,lift+y+.91,.078],[x+k*.137,lift+y+1.34,.078],.021,aluminium)
 }
 function downpipe(x,y){
   level(1);bar([x,lift+.22,.139],[x,lift+y,.139],.058,steel)
   level(2)
   for(let h=.4;h<y;h+=3.05)box(x,.129,h,.154,.156,.063,aluminium)
   bar([x,lift+.22,.139],[x,lift+.123,.259],.058,steel)
 }
 function ac(x,y){
   level(1);box(x,.225,y,.81,.419,.54,0xdcd9cc)
   level(2)
   for(let i=0;i<7;i++)panel(x-.087,y+.063+i*.061,.51,.028,.447,slate)
   panel(x+.287,y+.378,.122,.076,.447,blue)
   for(let a of [-.268,.268])box(x+a,.2,y-.043,.04,.418,.04,steel)
 }
 function porch(width){
   level(0)
   const w=width*.5
   box(0,.97,3.26,width,2.05,.113,steel)
   level(1)
   box(0,1.99,3.18,width+.1,.089,.198,slate)
   box(0,.066,3.03,.301,.16,.146,ivory)
   for(let a of [w-.215,.25,w-1.63])for(let s of [-1,1])box(a*s,.97,3.137,.075,1.97,.125,steel)
   for(let s of [-1,1]){
     box(s*(w-.18),1.82,-.087,.112,.112,3.28,steel)
     bar([s*(w-.18),lift+2.69,1.82],[s*(w-.18),lift+3.17,1.34],.042,steel,4)
   }
   // Porch tiles end before the public path. A short shallow landing and
   // timbers sit against the building under the canopy.
   for(let i=0;i<10;i++)for(let j=0;j<5;j++)
      paving(i*width/10-w,j*.437,width/10,.437,.067,(i+j)%2===0?0xc4b19a:0xbeae9c,2)
   box(-.65,.385,.057,2.65,.79,.094,grey)
   level(2)
   for(let v of [.226,.363,.50])box(1.89,v,.464,1.52,.132,.059,0x9c633d,1)
   for(let i of [1.3,2.48])box(i,.33,.045,.056,.388,.418,steel)
 }
 function gallery(x,y,w,shade){
   level(0)
   box(x,.521,y,w,1.123,.159,plaster,2)
   panel(x,y+.185,w-.127,.673,1.01,shade,2)
   level(1)
   for(let s of [-1,1])box(x+s*(w/2-.056),.54,y+.155,.062,1.05,.72,shade,2)
   box(x,1.054,y+.972,w,.082,.066,slate)
   for(let i=0;i<5;i++)box(x+(w-.12)*(i/4-.5),1.054,y+.154,.039,.047,.825,steel)
   level(2)
   if(shade===peach){
     box(x+.26,.911,y+.872,.89,.268,.195,ivory)
     for(let i=-2;i<=2;i++)box(x+.26+i*.15,.9,y+1.036,.169,.212,.198+.06*cos(i*2),i%2?0x647140:0x517239)
     for(let i=-2;i<=2;i++)box(x+.22+i*.145,1.021,y+1.108+sin(i)*.034,.102,.098,.066,0xab3232)
   }
 }
 function flags(){
   for(let s of [-1,1]){
     const x=s*1.373
     level(1)
     bar([x,lift+2.68,.077],[x+s*.30,lift+4.87,.812],.029,0x9e9992)
     box(x,.12,2.64,.144,.14,.154,steel)
     for(let j=0;j<6;j++){
       function p(k,h){
         return P(x+s*(.30+.235*k+.13*(h-4.87)),h-.022*k+.043*sin(k*2),.812+.087*sin(k)+.335*(h-4.87))
       }
       quad([p(j,4.03),p(j+1,4.03),p(j+1,4.84),p(j,4.84)],j%3?0x245394:0x22497c)
     }
   }
 }
 function pavilion(i,w){
   level(0)
   panel(0,-.35,w,.986,.004,0x5d6165,2)
   box(0,.042,4.464,w+.135,.126,.174,ivory)
   if(i===1){
     opening(-.647,.153,2.289,2.637,2,false)
     opening(1.873,1.209,2.31,1.574,1)
     opening(-3.847,1.172,1.36,1.709,0)
     opening(4.412,1.172,1.36,1.709,0)
     porch(6.27)
     print(1.887,.724,1.31,.328,.055,13,1)
   }else{
     if(i===0){
       flags()
       ac(3.932,2.786)
     }
     const n=i===3?4:5
     for(let j=0;j<n;j++){
       const x=w*((j+.5)/n-.5)
       opening(x,1.062,1.302,2.13,(i+j)%4===1?1:0)
     }
   }
   level(1)
   downpipe(.5*w-.218,4.66)
   if(i===2){
     box(1.931,-3.08,5.35,.638,.633,1.845,0xc8b79f,2)
     box(1.931,-3.08,7.195,.794,.808,.147,steel)
     box(1.931,-3.08,7.342,.483,.442,.284,0x9d5642)
     box(1.931,-3.08,7.626,.678,.633,.111,steel)
   }
 }

 function french(x,y,w){
   const iron=0x292825
   level(1)
   box(x,.153,y,w+.25,.318,.094,sand)
   box(x,.285,y+.871,w+.23,.054,.049,iron)
   box(x,.285,y+.143,w+.23,.035,.049,iron)
   for(let s of [-1,1])box(x+s*(w/2+.079),.152,y+.864,.055,.305,.055,iron)
   level(2)
   for(let j=0;j<=10;j++)panel(x+(w+.15)*(j/10-.5),y+.152,.029,.739,.288,iron)
 }
 function corner(i,w){
   if(i===2)return // Party wall with the neighbouring apartment block.
   level(0)
   panel(0,-.3,w,3.935,.003,0x998f7c,2)
   box(0,.066,3.53,w,.27,.251,ivory)
   box(0,.037,6.79,w,.11,.147,ivory)
   box(0,.101,9.705,w,.275,.26,plaster)
   const n=Math.max(2,Math.round(w/3.1)),span=w/n
   for(let j=0;j<n;j++){
     const x=(j+.5)*span-w/2
     const door=(i===0||i===1)&&j===Math.floor(n/2)
     if(i===3)opening(x,.81,1.369,1.81,5)
     else{
       const bay=door?10:i===4&&j===1?11:8+(i+j)%2
       opening(x,door?.119:.361,span-.389,door?2.781:2.539,bay,false)
       level(1)
       box(x,.081,2.974,span-.08,.184,.4,[0x5f625a,0x464e55,0x723531,slate,steel,0x464e55][i])
       if(door){
         if(i===0)print(x+span*.273,3.01,1.223,.306,.192,14,1)
         box(x,.126,.039,span-.178,.258,.084,grey)
       }
     }
     for(let f=0;f<2;f++){
       const balcony=(i===1||i===3)&&(j===1||j===n-2)
       const frenchRow=i===0||i===5||i===4
       const y=f*3.041+3.814,h=frenchRow||balcony?2.137:1.502,bottom=y+2.28-h
       const width=Math.min(span*.68,1.723)
       if(balcony){
          level(0)
          panel(x,y-.049,span-.328,2.976,.007,peach,2)
          gallery(x,y,span-.419,peach)
       }
       opening(x,bottom,width,h,3+(f+i+j*3)%5,!frenchRow)
       if(frenchRow)french(x,bottom-.112,width)
       if(!frenchRow&&!balcony&&(j*3+i+f)%5===0)ac(x,y+.118)
     }
   }
   if(i===1||i===3||i===5)downpipe(w*.5-.157,9.94)
   if(i===0){
     level(0)
     const x=.5*w-1.942
     // Shallow projecting three-light roof bay on the right of the bend.
     box(x,-1.389,9.631,3.64,4.133,2.229,0xe9d5b0,2)
     box(x,-1.389,9.603,3.781,4.191,.247,ivory)
     box(x,-1.389,11.822,3.781,4.191,.155,ivory)
     for(let k=-1;k<=1;k++){
       print(x+k*1.024,10.194,.74,1.32,.699,0)
       level(1);box(x+k*1.024,.729,10.119,.789,.143,.077,ivory)
     }
     const corners=[[-2,.91],[2,.91],[2,-3.67],[-2,-3.67]]
     for(let k=0;k<4;k++){
       const a=corners[k],b=corners[(k+1)%4]
       decals.push([[P(x+a[0],11.934,a[1]),P(x+b[0],11.934,b[1]),P(x,13.385,-1.369)],12,0])
     }
   }
 }
 function build(id,low){
   const [,cx,cz,polygon]=data.buildings.find(b=>b[0]===id)
   const origin=ground(cx,cz),h=low?4.72:10.035
   const verts=[]
   for(let i=0;i<polygon.length;i+=2)verts.push([polygon[i],polygon[i+1]])
   const apex=[cx,origin+(low?7.36:13.07),cz]
   function overhang([x,z],i){
     const r=1+((!low&&(i===2||i===3))?0:.48/hypot(x-cx,z-cz))
     return [cx+(x-cx)*r,origin+h,cz+(z-cz)*r]
   }
   const eaves=verts.map(overhang)
   for(let i=0;i<verts.length;i++){
     const j=(i+1)%verts.length
     const [x,z]=verts[i],[u,v]=verts[j],w=hypot(x-u,z-v),mx=(x+u)/2,mz=(z+v)/2
     at([mx,mz,atan2(z-v,u-x)])
     lift=origin-ground(mx,mz)
     level(0)
     panel(0,-.536,w,h+.536,0,low?ivory:0xe0cda7,2)
     // The inner soffit and outer fascia follow the shared vertices, so
     // corner cuts and the junction with the next block stay closed.
     const A=eaves[i],B=eaves[j],a=[A[0],A[1]-.156,A[2]],b=[B[0],B[1]-.156,B[2]]
     quad([a,b,B,A],steel)
     const soffit=[a,b]
     if(low||j!==2&&j!==3)soffit.push(P(w/2,h-.156,0))
     if(low||i!==2&&i!==3)soffit.push(P(-w/2,h-.156,0))
     if(soffit.length>=3)quad(soffit,grey,4,.56,.59)
     decals.push([[A,B,apex],12,0])
     const roofRib=x=>[x[0]-mx,lift+x[1]-origin,x[2]-mz]
     at([mx,mz,0]);level(1)
     bar(roofRib(A),roofRib(apex),.079,0xb36345)
     at([mx,mz,atan2(z-v,u-x)])
     if(low)pavilion(i,w)
     else corner(i,w)
   }
 }
 section27(397367009);build(397367009,true)
 const split=decals.length
 section27(397475612);build(397475612,false)
 finish('Malter, sokle, opšivke, zastave i balkoni',true)
 const uv=[]
 let cursor=0
 for(const [points,i,tier] of decals){
   if(cursor===0||cursor===split)section27(cursor<split?397367009:397475612)
   cursor++
   level(tier)
   quad(points,0xffffff,4,.92,1)
   const left=i<12?i%4*256:i===12?0:512,top=i<12?(i>>2)*256:i===14?896:768
   const width=i<12?256:512,height=i<13?256:128
   for(const [x,y] of points.length===3?[[0,1],[1,1],[.5,0]]:[[0,1],[1,1],[1,0],[0,0]])
     uv.push((left+3+x*(width-6))/1024,1-(top+3+y*(height-6))/1024)
 }
 finish('Krovovi, izlozi i prozori prema kružnom toku',true)
 const skin=root.children.at(-1)
 skin.material.map=paintAtlas()
 skin.material.roughness=.62
 skin.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return root
}
