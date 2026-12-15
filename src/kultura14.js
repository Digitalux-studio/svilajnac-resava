// Svetog Save 58. The existing footprint and cinema are independent from this mesh.
import * as T from 'three'
import {data,ground,pairs} from './layout.js'
export const cultureKeys14=[397300820]
const {sin,cos,PI,hypot}=Math
function random(seed){
 return ()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}
function paint(){
 const r=random(1934),c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d')
 const rect=(color,x=0,y=0,w=256,h=256)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 function grad(list,hor=false){
   const f=g.createLinearGradient(0,0,hor?256:0,hor?0:256)
   list.forEach((color,i)=>f.addColorStop(i/(list.length-1),color))
   return f
 }
 function twig(x,y,a,len,n){
   const u=x+len*cos(a),v=y+len*sin(a)
   g.lineWidth=n*.87;g.strokeStyle='#283342c2';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
   if(n===1){
     for(let i=0;i<17;i++)rect(i%2?'#2c4636be':'#647147b2',u+r()*36-18,v+r()*26-13,2+r()*8,2+r()*6)
   }else for(let i=0;i<2;i++)twig(u,v,a+(i*2-1)*(.22+r()*.63),len*(.61+r()*.29),n-1)
 }
 for(let k=0;k<16;k++){
   g.save();g.translate(k%4*256,(k>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip()
   rect('white')
   if(k===1||k===2){
     rect(grad(k===1?['#c2b5ae','#f8f7ef','#ffffff','#f6f6f1','#ded6ca']:['#c5b19c','#e2d3c3','#ecdfd1','#c8bba6']))
     for(let i=0;i<180;i++)rect('#87694d09',r()*256,0,3*r(),45*r())
   }else if(k>=3&&k<=7){
     rect(grad(['#48607b','#8fadc6','#beced4','#787979','#465055','#273236']))
     const f=k===3||k===4
     if(f){
       rect(k===3?'#886e5f':'#b3886f',0,126,256,116)
       g.fillStyle='#84513b';g.beginPath();g.moveTo(k===3?288:-32,102);g.lineTo(296,135);g.lineTo(-40,135);g.fill()
       for(let i=0;i<3;i++)rect('#3f4341',75*i+28,152,24,57)
     }
     twig(k%2?287:-39,263,k%2?-2.1:-.88,84,6)
     twig(k%2?282:-21,77,k%2?3.6:-.42,57,5)
     if(f){rect(grad(['#b1d2e33b','#ede0b628','#ffe7ac28','#32343b41']))}
     if(!f)for(let i=0;i<256;i++){
       if(i<(k-3)*19||i>209){
         const v=216+24*sin(i*.47)
         rect('rgba('+v+','+v+','+(v-14)+',.38)',i,0,1,256)
       }
     }
     rect(grad(['#111c29aa','#11233a36','#27405318','#12181c68']))
     for(let j=0;j<39;j++)rect('#ffffff04',r()*256,0,4+r()*17,256)
   }else if(k===8){
     rect(grad(['#896047','#deba81','#a8815f','#e9c992'],true))
     g.strokeStyle='#684934';g.lineWidth=3;g.strokeRect(9,12,238,232)
     g.fillStyle='#34281d';g.textAlign='center'
     g.save();g.scale(1,2.3);g.font='bold 20px Georgia';g.fillText('ЦЕНТАР ЗА КУЛТУРУ',128,48,222)
     g.font='bold 16px Georgia';g.fillText('С В И Л А Ј Н А Ц',128,79,190);g.restore()
   }else if(k===9||k===10){
     rect('#988e83')
     for(let j=0;j<6;j++)for(let i=0;i<6;i++){
       const x=i*42.67,y=j*42.67
       rect(r()>.5?'#cdbfaf':'#dccdbd',x+.6,y+.6,41.65,41.65)
       rect('#f5e8d6',x+.65,y+.6,41.56,1.21)
     }
     if(k===10)rect(grad(['#24140444','#a5816410','#14050422'],true))
   }else if(k===11){
     rect(grad(['#0f20333d','#30313900','#2525264b']))
     for(let i=0;i<22;i++)rect('#2424216b',i*12,0,1.34,256)
   }else if(k===12)rect(grad(['#4f4a42','#aca390','#f9eede','#e6d9c6','#f3eddf']))
   if(k>0&&k<13){
     const n=k===1||k===2||k===9||k===10?9800:2500
     for(let i=0;i<n;i++)rect(i%2?'#31231508':'#ffffff19',r()*256,r()*256,.6+r()*2,.86+r()*1.7)
   }
   g.restore()
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}

export function createCulture14(){
 const [,x,z,path]=data.buildings.find(o=>o[0]===cultureKeys14[0])
 const pts=pairs(path),base=ground(-50.37,318.34)+.025,r=random(2011),root=new T.Group()
 const P=[],C=[],U=[],levels=[[],[],[]],color=new T.Color()
 const pale=0xf8f4ed,rose=0xe8c2b5,warm=0xe6d6c3,plinth=0xb8aba0,steel=0x302f30,glass=0xffffff
 function sheet(q,tone,m=0,k=0,light=.95,hi=1){
   let j=P.length/3
   color.set(tone)
   for(let i=0;i<4;i++){
      const [X,Y,Z]=q[i]||q[2],f=i<2?light:hi
      P.push(X,Y+base,Z);C.push(f*color.r,f*color.g,f*color.b)
      U.push((m%4+(i===1||i===2?.986:.014))*.25,1-((m>>2)+(i<2?.986:.014))*.25)
   }
   levels[k].push(j,j+1,j+2)
   if(q.length===4)levels[k].push(j,j+2,j+3)
 }
 function side(i,offset=0){
   const [a,b]=pts[i],[u,v]=pts[(i+1)%8],L=hypot(u-a,v-b),co=(u-a)/L,si=(v-b)/L
   function p(X,Y,Z){const w=offset+X;return [a+co*w-si*Z,Y,b+si*w+co*Z]}
   function face(x,y,z,w,h,col,t=0,k=0,lo=1,hi=1){
     let a=x-w/2,b=x+w/2
     sheet([p(a,y,z),p(b,y,z),p(b,y+h,z),p(a,y+h,z)],col,t,k,lo,hi)
   }
   function box(x,y,z,w,h,d,col,k=0,t=0){
     const a=x-w/2,b=x+w/2,e=z-d
     face(x,y,z,w,h,col,t,k,.91,1)
     for(const v of [a,b])sheet([p(v,y,e),p(v,y,z),p(v,y+h,z),p(v,y+h,e)],col,0,k,.6,.86)
     for(const v of [y,y+h])sheet([p(a,v,z),p(b,v,z),p(b,v,e),p(a,v,e)],col,t,k,v===y?.61:.97,v===y?.6:1)
   }
   return {p,face,box,L}
 }

 const centre=side(5).L*.531
 const {p,face,box}=side(5,centre)
 const H=8.52,top=9.27
 for(let i=0;i<8;i++){
    const {face,box,L}=side(i),n=Math.ceil(L/4)
    for(let j=0;j<n;j++)face((j+.5)*L/n,-.21,0,L/n,H+.21,warm,1,0,.79,.98)
    box(L*.5,-.31,.084,L,1.07,.13,plinth,0,2)
    box(L*.5,.74,.127,L,.08,.136,0xc9b9a9,1)
    box(L*.5,H-.35,.148,L+.12,.32,.24,pale)
    box(L*.5,H-.124,.217,L+.15,.106,.35,0xa39589,1)
    box(L*.5,H-.046,.26,L+.18,.087,.35,0x75695f)
    if(i===5)continue
    if(i===0||i===2){
       for(let j=0;j<6;j++){
         const x=(j+.5)*L/6
         box(x,4.02,.073,1.99,3.51,.11,pale,0)
         face(x,4.21,.099,1.6,3.1,glass,j%2?5:7)
         box(x,4,.222,2.1,.122,.29,pale,1)
         face(x,4.21,.12,.06,3.1,pale,0,1)
         for(let q of [5.34,6.41])face(x,q,.13,1.6,.08,pale,0,1)
         if(j===1)box(x,.15,.065,1.9,2.6,.15,0x5b5653)
       }
    }else if(L>5.7){
      for(let j=0;j<n;j++){
        const x=(j+.5)*L/n
        for(let y of [1.38,5.18]){
           const door=j===1&&y<2
           box(x,door?.04:y,.078,2,door?3:2.49,.09,pale)
           face(x,door?.11:y+.18,.09,1.69,door?2.78:2.12,glass,door?3:6)
           face(x,door?.11:y+.18,.11,.071,door?2.78:2.12,pale,0,1)
           face(x,door?2.32:y+1.76,.121,1.74,.071,pale,0,1)
           if(!door)box(x,y,.18,2.19,.112,.18,pale,1)
        }
      }
    }
 }
 const outline=pts.map(([x,z])=>new T.Vector2(x,z))
 for(const tri of T.ShapeUtils.triangulateShape(outline,[]))sheet(tri.map(i=>[pts[i][0],H,pts[i][1]]),0x7a746f)
 const ridge=(i,j)=>[(pts[i][0]+pts[j][0])*.5,H+1.95,(pts[i][1]+pts[j][1])*.5]
 const A=ridge(0,3),B=ridge(1,2)
 const q=i=>[pts[i][0],H,pts[i][1]]
 sheet([q(0),q(1),B,A],0x827b71,11)
 sheet([q(2),q(3),A,B],0x827b71,11)
 sheet([q(1),q(2),B],warm,1)
 sheet([q(3),q(0),A],warm,1)
 for(let sign of [-1,1]){
    box(sign*5.75,.12,.285,.094,H-.15,.125,0x807970,1)
    for(let t=0;t<6;t++)box(sign*5.75,.47+t*1.48,.307,.123,.05,.098,0x5c534f,2)
 }
 // Raised central projection and recessed window bays.
 box(0,-.2,.226,11.32,top+.2,.325,rose,0,1)
 box(0,-.24,.274,11.32,1,.303,plinth,0,2)
 box(0,.731,.311,11.34,.08,.296,0xc9b9a9,1)
 face(0,top-.51,.24,11.32,.28,rose,12,1,.99,.5)
 box(0,top-.246,.406,11.54,.206,.64,pale)
 box(0,top-.055,.443,11.64,.098,.733,0x685e57)
 face(0,H,-.12,11.32,top-H,rose)
 for(const dir of [-1,1]){
    for(const j of [0,1]){
       const x=dir*(j?8.66:4.16),d=j?.032:.255
       for(const side of [-1,1])box(x+side*.943,1.05,d+.212,.19,6.64,.208,pale,0)
       for(const y of [1.08,5.12]){
         box(x,y,d+.212,1.88,.19,.2,pale)
         box(x,y+2.382,d+.212,1.89,.2,.21,pale)
         box(x,y+.035,d+.291,2.22,.101,.32,pale,1)
         face(x,y+.18,d+.015,1.75,2.235,pale)
         face(x,y+.24,d+.029,1.578,2.081,glass,5+(j+(dir===1?1:0))%3)
         box(x,y+.212,d+.087,.103,2.135,.077,pale,1)
         box(x,y+1.854,d+.091,1.69,.126,.085,pale,0)
         for(let a of [-1,1])for(let h of [.6,1,1.4])face(x+a*.42,y+h,d+.105,.744,.023,pale,0,2)
         face(x,y+.18,d+.051,1.722,.075,pale,0,1)
       }
    }
 }
 for(let storey of [0,1]){
   const y=storey?4.57:.833,h=storey?2.73:2.91
   box(0,y+h,.495,4.67,.314,.355,pale)
   box(0,y,.489,.59,h,.31,pale)
   for(let s of [-1,1]){
     const a=s*1.185
     box(s*2.217,y,.493,.26,h,.33,pale)
     face(a,y,.256,1.87,h,pale)
     face(a,y+.095,.268,1.61,h-.167,glass,storey?6:s>0?3:4,0,.88,1)
     box(a,y+.017,.309,.117,h-.038,.067,pale,0)
     box(a,y+h-.651,.311,1.76,.116,.085,pale,0)
     box(a,y,.31,1.75,.102,.125,pale,1)
     if(!storey)for(let k of [-1,1]){
       const x=a+.14*k
       box(x,y+.79,.406,.033,1.29,.039,0xb3aaa0,1)
       for(let v of [.84,2.032])box(x,y+v,.395,.04,.04,.16,0x9a938b,2)
     }
   }
 }
 // Five broad stone treads, sidewalk tiles and central split of the path.
 for(let i=0;i<5;i++){
   let depth=2.85-i*.361,w=8.95-i*.082
   box(0,.04+i*.159,depth,w,.168,depth-.219,0xd7cabc,0,2)
   box(0,.172+i*.159,depth+.027,w+.07,.038,.069,0xe3d7cc,1)
   for(let j=1;j<9;j++){
     const x=w*(j/9-.5)
     face(x,.04+i*.159,depth+.009,.013,.14,0x8c8078,0,2)
   }
 }
 function floor(a,b,c,d,t,shade=1){
   sheet([p(a,.109,c),p(b,.109,c),p(b,.109,d),p(a,.109,d)],0xf9f7f2,t,0,shade,shade)
 }
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
    const x=-4.5+2.25*j,z=2.84+i*1.43
    floor(x,x+2.25,z,z+1.43,9,.91)
 }
 for(let d=0;d<4;d++){
    const z=5.7+d*2.02
    floor(-2.54,-.55,z,z+2.02,9)
    floor(.55,2.54,z,z+2.02,9)
 }
 // The two aisles meet in front of the flower bed before joining the old park path.
 for(let i=0;i<3;i++)floor(-2.54+i*1.77,-.77+i*1.77,13.78,15.54,9)
 box(0,.012,15.545,5.53,.095,.095,0xbaaf99,1)
 box(-2.59,.028,15.545,.094,.077,9.84,0xbaaf99,1)
 box(0,.012,13.843,1.27,.136,.11,0xb6a999,1)
 for(const a of [-.595,.595])box(a,.021,13.78,.092,.121,8.08,0xb6a999,1)
 sheet([p(-.55,.113,5.7),p(.55,.113,5.7),p(.55,.113,13.78),p(-.55,.113,13.78)],0x49352a)
 for(let i=0;i<220;i++){
   const x=r()-.5,z=5.78+7.88*r(),h=.2+.112*r()
   for(let j=0;j<3;j++){
      const a=j*PI/3+i,leaf=0x56722d+(i%7)*0x030400
      sheet([p(x,.11,z),p(x+.088*cos(a),h*.93,z+.083*sin(a)),p(x+.14*cos(a),h+.033,z+.16*sin(a))],leaf,0,2,.55,1)
   }
   const c=[0xf4c953,0xb62c47,0x874285,0xf9e0c1][Math.floor((z-5.7)*.97)%4]
   const petal=(a,rad,H)=>p(x+cos(a)*rad,H,z+sin(a)*rad)
   for(let j=0;j<4;j++){
     const t=i+j*PI*.5
     sheet([p(x,h,z),petal(t-.68,.047,h+.018),petal(t,.066,h+.033),petal(t+.68,.047,h+.019)],c,0,1,.52,1)
   }
   sheet([p(x-.019,h+.028,z),p(x,h+.035,z+.026),p(x+.022,h+.029,z-.015)],0xf4bc3c,0,2)

 }

 // Bow front with stepped geometric scrollwork like the original metal railing.
 const curve=(x,h,d=0)=>p(x,h,1.591-.085*x*x+d)
 const line=(a,b,y,h,t,k=1)=>sheet([curve(a,y),curve(b,y),curve(b,y+h),curve(a,y+h)],t,0,k)
 for(let i=0;i<20;i++){
   const a=-2.68+i*.268,b=a+.268
   line(a,b,4.21,.308,plinth,0);line(a,b,4.463,.102,pale,0)
   sheet([curve(a,4.22),curve(b,4.22),p(b,4.22,.216),p(a,4.22,.216)],0xb69c8d)
   sheet([curve(a,4.565),curve(b,4.565),p(b,4.565,.216),p(a,4.565,.216)],0xd5cbc3)
   line(a,b,5.556,.047,steel,0);line(a,b,4.56,.036,steel,0)
   if(i%2===0)line(a,a+.026,4.57,1,steel,0)
 }
 for(let i=0;i<10;i++){
   const a=-2.68+i*.536
   if(i%2===0){
     for(let j=0;j<5;j++){
       const x=a+(j%2?.165:.027),y=4.639+j*.183
       line(x,x+.352,y,.016,steel,1);line(x,x+.352,y+.111,.017,steel,1)
       line(x,x+.018,y,.13,steel,1);line(x+.334,x+.352,y,.13,steel,1)
     }
   }else{
     for(let j of [0,1]){
        const x=a+.109+j*.316
        line(x,x+.022,4.63,.85,steel,1)
        for(let h of [4.621,5.48])line(x-.09,x+.111,h,.019,steel,1)
     }
   }
 }
 for(const s of [-1,1]){
   box(s*2.68,4.21,1.01,.068,.34,.83,plinth)
   box(s*2.68,5.541,1.018,.039,.055,.84,steel,1)
   for(let j=0;j<5;j++)box(s*2.68,4.52,.46+j*.142,.031,1.06,.03,steel,1)
   for(let y of [3.37,6.72]){
      box(s*2.777,y,.48,.188,.332,.11,0xf6f6de,1)
      box(s*2.777,y-.029,.499,.215,.053,.272,0x9a8f84,1)
   }
   // Two wall-mounted masts with fabric ripples baked into the mesh.
   const pole=(t,y)=>p(s*(2.385+t*.348),6.4+2.41*t+y,.356+t*1.67)
   sheet([pole(0,-.04),pole(1,-.04),pole(1,.034),pole(0,.034)],0xbba58d,0,1)
   box(s*2.385,6.234,.393,.14,.35,.182,pale,1)
   const flag=(u,v)=>p(s*(2.385+(.96-.564*v)*.348)-1.31*u,6.4+2.41*(.96-.564*v)-u*.53+sin(u*PI*3-v)*u*.093,.356+1.67*(.96-.564*v)+u*(.35+.162*sin(u*PI*3-v)))
   for(let i=0;i<12;i++)for(let j=0;j<6;j++){
     const a=i/12,b=(i+1)/12,y=j/6,h=(j+1)/6
     const color=s===-1?[0xb7233c,0x1f4187,0xf9f8f2][j>>1]:0x445ca1
     sheet([flag(a,y),flag(b,y),flag(b,h),flag(a,h)],color,0,0,.86+.13*sin(i),.88+.11*sin(i))
   }
 }
 box(2.705,2.55,.353,.679,.339,.093,0x684b2e)
 face(2.705,2.57,.361,.661,.301,glass,8)
 for(let i=0;i<4;i++)face(2.705+(i%2?1:-1)*.323,i<2?2.596:2.864,.37,.021,.021,0xf4dda1,0,2)
 const geom=new T.BufferGeometry()
 for(let [key,src,n] of [['position',P,3],['uv',U,2],['color',C,3]])geom.setAttribute(key,new T.Float32BufferAttribute(src,n))
 geom.setIndex(levels.flat());let count=0
 geom.userData.stops=levels.map(a=>count+=a.length)
 geom.computeVertexNormals();geom.computeBoundingSphere()
 const material=new T.MeshStandardMaterial({map:paint(),vertexColors:true,roughness:.76,side:T.DoubleSide})
 const mesh=new T.Mesh(geom,material)
 mesh.castShadow=mesh.receiveShadow=true;mesh.name='Centar za kulturu · Svilajnac'
 root.add(mesh);root.userData={x,z,radius:37,k:'kultura14'}
 return root
}
