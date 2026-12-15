import * as T from 'three'
import {data,ground,pairs} from './layout.js'

// One local atlas for all elevations. Deterministic brushwork, no remote images.
function atlas(){
 const can=document.createElement('canvas');can.width=can.height=1024
 const c=can.getContext('2d');let seed=715
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const fill=(col,x=0,y=0,w=256,h=256)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const grad=(colors,x=0,y=256)=>{
   let g=c.createLinearGradient(0,0,x,y)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
   return g
 }
 for(let t=0;t<16;t++){
   c.save();c.translate(t%4*256,Math.floor(t/4)*256)
   c.beginPath();c.rect(0,0,256,256);c.clip()
   fill('#fff')
   if(t===1){
     fill(grad(['#938887','#ece9e2','#fffcf6','#f8f6f3','#dfd9cf','#bdb5a9']))
     for(let i=0;i<95;i++)fill('#503c2408',rnd()*256,rnd()*14,rnd()*3,rnd()*118)
   }else if(t===2){
     fill('#60352e')
     for(let j=0;j<13;j++)for(let i=0;i<20;i++){
       const x=i*13,y=j*20
       fill(gradForTile(x),x,y,13,19)
       fill('rgba(240,134,84,'+rnd()*.23+')',x,y,13,16)
       fill('#efc1a06b',x+1,y+18,12,1)
     }
   }else if(t>=3&&t<=6){
     fill(grad(['#33414a','#7893a2','#c2d1d4','#716e5d','#404544','#1d2529']))
     for(let i=-3;i<18;i++){
       let x=i*17,y=90+rnd()*70
       fill('#313a36',x,y,3,125)
       for(let j=0;j<150;j++){
         const a=rnd()*6.28,d=rnd()*36
         fill(j%3?'#202e2b9f':'#4c533895',x+Math.sin(a)*d,y+Math.cos(a)*d,4+rnd()*9,4+rnd()*12)
       }
     }
     if(t<6){
       for(const s of [0,1]){
         let span=t===3?61:t===4?112:32
         for(let x=0;x<span;x++){
           const l=138+24*Math.sin(x*.43)+16*Math.sin(x*.82+s)-x*.12
           fill('rgba('+l+','+(l-6)+','+(l-15)+',.88)',s?255-x:x,0,1,256)
         }
       }
     }
     fill(grad(['#102132ba','#15233030','#0509077a']))
     for(let j=0;j<11;j++)fill('#ffffff0a',rnd()*256,0,rnd()*25,256)
   }else if(t===7||t===8){
     fill('#5c241b');fill(grad(['#802326','#d8302e','#ab2021','#801314']),4,5,248,246)
     c.fillStyle='#fff7eb';c.textAlign='center';c.textBaseline='middle'
     c.strokeStyle='#f5cabb';c.lineWidth=2;c.strokeRect(6,8,244,240)
     if(t===7){
       c.font='bold 38px Arial';c.fillText('H O T E L',128,63)
       c.save();c.translate(128,161);c.scale(.685,1.8);c.font='900 50px Arial';c.fillText('TOPOLJAR',0,0,340);c.restore()
     }else{
       c.scale(3.9,1);c.font='bold 43px Arial'
       ;[...'HOTEL'].forEach((l,i)=>c.fillText(l,33,40+i*44))
     }
   }else if(t===9){
     for(let j=0;j<8;j++)for(let i=-1;i<5;i++){
       let x=i*64+(j%2)*32
       fill(rnd()<.5?'#bcb5aa':'#c9c0b5',x,j*32,63,31)
       fill('#544d43',x,j*32,64,1)
     }
   }else if(t===10)fill(grad(['#272828','#7a7773','#c6c1bd','#ededed','#ffffff']))
   if(t!==0&&t<11)for(let j=0;j<4900;j++)fill(j%2?'#ffefe920':'#32160513',rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)
   c.restore()
 }
 function gradForTile(x){
    let g=c.createLinearGradient(x,0,x+13,0)
    ;['#412c2b','#b16347','#90452f','#774039','#894837'].forEach((v,i)=>g.addColorStop(i/4,v))
    return g
 }
 const map=new T.CanvasTexture(can)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}

export function createTopoljar13(){
 const [,x,z,f]=data.buildings.find(b=>b[0]===397308359),corners=pairs(f),base=ground(x,z)
 const pos=[],uv=[],color=[],batches=[[],[],[]],white=0xffffff,trim=0xcfc6b8,iron=0x3a302b,maroon=0x7d3327
 const cr=new T.Color()
 function panel(P,col,t=0,tier=0,light=1,top=1){
    const i=pos.length/3
    cr.set(col)
    for(let j=0;j<4;j++){
      const [a,b,h]=P[j]||P[2],l=j>1?top:light
      pos.push(a,b+base,h)
      color.push(cr.r*l,cr.g*l,cr.b*l)
      uv.push((t%4+(j===1||j===2?.988:.012))*.25,1-((t>>2)+(j<2?.988:.012))*.25)
    }
    batches[tier].push(i,i+1,i+2)
    if(P.length===4)batches[tier].push(i,i+2,i+3)
 }
 function wall(A,B){
   let [a,b]=A,[u,v]=B,len=Math.hypot(u-a,v-b),c=(u-a)/len,s=(v-b)/len
   const p=(r,y,d)=>[a+c*r-s*d,y,b+s*r+c*d]
   function face(r,y,d,w,h,col,t=0,l=0,lo=1,hi=1){
      panel([p(r,y,d),p(r+w,y,d),p(r+w,y+h,d),p(r,y+h,d)],col,t,l,lo,hi)
   }
   function box(r,y,d,w,h,depth,col,l=0,t=0,lo=1,hi=1){
      const e=d-depth
      face(r,y,d,w,h,col,t,l,lo,hi)
      for(let q of [r,r+w])panel([p(q,y,e),p(q,y,d),p(q,y+h,d),p(q,y+h,e)],col,0,l,.65,.84)
      for(let q of [y,y+h])panel([p(r,q,e),p(r+w,q,e),p(r+w,q,d),p(r,q,d)],col,0,l,q===y?.46:1,q===y?.5:1)
   }
   return {p,face,box,len}
 }
 // Left dining room and reception follow the full survey polygon. The room block has deep loggias.
 for(let i=0;i<corners.length;i++){
   const {p,face,box,len:L}=wall(corners[i],corners[(i+1)%corners.length])
   const high=i>=7&&i<=10||i===6,rooms=i===7||i===9,H=high?10.81:4.53
   face(0,-.48,-.002,L,H+.48,high?0xd08d76:0xfff4dc,1,0,.7,.88)
   box(-.03,-.13,.075,L+.06,.76,.11,0x928576)
   box(-.35,H-.32,.63,L+.7,.32,.75,iron)
   box(-.4,H-.09,.66,L+.8,.11,.09,0x674538,1)
   if(rooms){
     let n=Math.round(L/3.67),step=L/n
     for(let f=0;f<3;f++){
       const y=.81+f*3.24
       box(-.12,y-.34,1.25,L+.24,.28,1.34,trim)
       face(0,y-.06,.03,L,3,0xad705c,10,0,.88,.45)
       for(let j=0;j<n;j++){
         const r=j*step,b=r+.38,w=step-.76
         face(b-.09,y-.02,.04,w+.18,2.56,iron)
         face(b,y+.04,.06,w,2.38,0xfffdf9,3+(j+f*7+i)%3,0,.82,.65)
         box(b+.9,y,.11,.07,2.45,.06,0x633628,1)
         box(b+.94,y+.85,.11,w-.9,.058,.07,trim,1)
         box(b-.08,y+2.39,.17,w+.16,.14,.15,0xc59578,1)
         // Cast metal railing with a repeating fan pattern and concrete frame.
         box(r+.08,y+.98,1.21,step-.16,.075,.075,maroon)
         face(r+.08,y+.08,1.21,step-.16,.046,maroon,0,1)
         for(let m=1;m<16;m++){
           const u=r+.08+(step-.16)*m/16
           face(u-.016,y+.1,1.2,.032,.89,maroon,0,1)
           const dx=(m%2?1:-1)*.089
           panel([p(u,y+.15,1.21),p(u+.023,y+.15,1.21),p(u+dx+.023,y+.68,1.21),p(u+dx,y+.68,1.21)],maroon,0,2)
         }
       }
     }
     for(let j=0;j<=n;j++)box(j*step-.12,.14,1.28,.24,H-.34,.285,trim)
   }else if(high){
     if(i===6){
       box(4.38,4.05,.36,1.05,5.74,.39,trim)
       face(4.44,4.12,.366,.93,5.6,white,8)
     }else{
       for(let j=0;j<3;j++)for(let q=0;q<4;q++){
         let r=L*(.31+.125*q),y=1.87+3.24*j
         face(r,y,.035,1.24,1.54,iron)
         face(r+.045,y+.06,.046,1.15,1.43,white,5)
         box(r-.04,y-.04,.16,1.32,.085,.18,trim,1)
       }
     }
   }else{
     let n=Math.max(1,Math.round(L/3.14)),step=L/n
     const glass=i<6||i===13,back=i>10&&!glass
     for(let j=0;j<n;j++){
       const b=j*step+.14,w=step-.28,y=back?1.8:.99,h=back?1.29:2.8
       if(i===5&&j===n-1)continue
       face(b-.07,y-.11,.017,w+.14,h+.19,0x4a453f)
       face(b,y,.041,w,h,white,back?4:6,0,.71,.92)
       box(b-.12,y-.16,.19,w+.24,.135,.21,trim,1)
       box(b+w/2-.025,y,.1,.05,h,.09,iron,1)
       face(b,y+.61,.096,w,.052,iron,0,1)
       if(i===1||i===2||i===3){
         box(b-.25,.19,.31,.34,3.99,.33,0xf7edd9)
         if(i===2)for(let s=0;s<16;s++){
           const arc=k=>{const a=k*Math.PI/16;return p(b+w/2-w*.5*Math.cos(a),2.76+1.04*Math.sin(a),.12)}
           panel([arc(s),arc(s+1),[arc(s+1)[0],3.95,arc(s+1)[2]],[arc(s)[0],3.95,arc(s)[2]]],0xffefd9,0,1)
         }
       }
     }
   }
   if(i!==7&&i!==9){
     box(.08,.08,.19,.103,H-.23,.13,0x493832,1)
     for(let y=.53;y<H;y+=2.07)box(.06,y,.21,.145,.056,.14,iron,2)
   }
 }

 // Sloping terracotta spans above the irregular dining wing and the three-storey hotel.
 function hip(keys,ridges,height,rise){
   const pts=keys.map(i=>corners[i]),N=pts.length
   function rim(i){
     const [x,z]=pts[i],p=pts[(i+N-1)%N],q=pts[(i+1)%N]
     const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
     const v=pts[i],a=d(v,p),b=d(q,v)
     return [x-.58*((z-p[1])/a+(q[1]-z)/b),height,z+.58*((x-p[0])/a+(q[0]-x)/b)]
   }
   // Close the non-convex central table and give the outer slopes a continuous soffit.
   function cap(pts,y,t){
     const vec=pts.map(([a,b])=>new T.Vector2(a,b))
     for(const ids of T.ShapeUtils.triangulateShape(vec,[])){
       panel(ids.map(i=>[vec[i].x,y,vec[i].y]),0xb2968a,t)
     }
   }
   cap(pts,height-.08,2)
   if(height<6){
     const table=ridges.filter((p,i)=>p!==ridges[(i+N-1)%N])
     cap(table,height+rise,2)
   }
   const ridge=i=>[ridges[i][0],height+rise,ridges[i][1]]
   for(let j=0;j<N;j++){
     const k=(j+1)%N,A=rim(j),B=rim(k),C=ridge(k),D=ridge(j)
     const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
     const n=Math.ceil(Math.hypot(B[0]-A[0],B[2]-A[2])/6)
     for(let h=0;h<n;h++)panel([mix(A,B,h/n),mix(A,B,(h+1)/n),mix(D,C,(h+1)/n),mix(D,C,h/n)],height>6?0xfff3db:0xccbeb4,2)
     panel([A,B,[B[0],height-.23,B[2]],[A[0],height-.23,A[2]]],iron)
   }
 }
 hip([7,8,9,10],[[-122.4,475],[-122.4,475],[-117.2,468],[-117.2,468]],10.81,2.4)
 const J=[-155,445],M=[-160,453],S=[-166,455],R=[-138,457],E=[-146,443],N=[-153,435]
 hip([0,1,2,3,4,5,6,11,12,13,14,15,16,17,18],[M,S,S,M,[-149,456],[-147,454],R,R,E,E,N,N,N,J,M],4.53,2.3)
 const rear=wall(corners[10],corners[7])
 rear.face(0,.21,-.03,rear.len,10.6,0xd39479,1)
 for(let i=1;i<7;i++){
    const a=i*rear.len/7
    rear.face(a-.48,7.8,.01,.91,1.61,iron);rear.face(a-.42,7.86,.04,.79,1.49,white,5)
 }
 // Service stack rises behind the restaurant.
 const stack=[[-156,442],[-156,445],[-153,445],[-153,442]]
 for(let i=0;i<4;i++){
    let {box,face}=wall(stack[i],stack[(i+1)%4])
    face(0,5.3,0,3,6.33,trim,1)
    box(-.13,10.8,.14,3.26,.2,.24,iron)
    for(let j=0;j<6;j++)face(.14,11.03+j*.093,.02,2.72,.061,iron)
    box(-.24,11.6,.24,3.48,.21,.4,iron)
 }
 const {p,box,face,len}=wall(corners[5],corners[6]),a=len-2.75
 box(a-2.1,.22,.41,4.2,3.87,.44,iron)
 face(a-1.82,.85,.42,3.64,2.88,white,6)
 for(let i of [-1,0,1])box(a+i*1.73-.045,.84,.51,.09,2.89,.12,iron,1)
 for(let i of [-1,1])box(a+i*.16-.02,1.62,.58,.041,.58,.12,trim,1)
 box(a-2.7,3.78,2.62,5.4,.23,2.77,iron)
 box(a-2.54,3.91,2.65,5.08,1.18,.27,iron)
 face(a-2.48,3.965,2.67,4.96,1.07,white,7)
 for(let u of [a-2.05,a+2.05]){
    box(u-.145,.24,2.46,.29,3.63,.29,trim)
    box(u-.168,.17,3.11,.336,1.09,2.92,0x978a7c)
 }
 for(let i=0;i<6;i++)box(a-1.88,.06,3.52-i*.347,3.76,.15+i*.132,3.53-i*.347,0xb6ab9d)
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   let u=a-1.92+i*1.28,v=3.49+j*1.4
   panel([p(u,.103,v),p(u+1.28,.103,v),p(u+1.28,.103,v+1.4),p(u,.103,v+1.4)],white,9,1)
 }
 for(let j=0;j<3;j++){
   const u=1.7+j*1.42
   box(u,.09,4.6,.067,7.21,.08,0xe9e0d4,1)
   box(u-.085,.03,4.69,.24,.36,.25,iron,1)
 }
 // Low raised terrace. Unlit recesses simulated with dark contact strips.
 const terrace=wall(corners[1],corners[2])
 terrace.box(-.2,-.35,1.43,terrace.len+.4,1.02,1.46,0x978478)
 terrace.box(-.27,.665,1.54,terrace.len+.54,.125,1.64,trim)
 for(let j=0;j<33;j++)terrace.face(.09+j*.65,.73,1.42,.045,.84,iron,0,1)
 terrace.box(0,1.53,1.46,terrace.len,.066,.081,iron,1)
 for(let off of [-2.64,2.64]){
   const r=a+off
   box(r-.425,.04,4.17,.85,.55,.85,0xc4b8a7,1)
   box(r-.474,.51,4.22,.95,.13,.95,0xe0d9c3,1)
   let [a0,,z0]=p(r,.67,3.74)
   for(let j=0;j<145;j++){
     let theta=2.4*j,R=.51*Math.sqrt(j/145)
     let u=a0+R*Math.cos(theta),v=z0+R*Math.sin(theta),h=.7+.31*Math.cos(R*2.93)+.064*Math.sin(j*43)
     const pt=(k,y)=>[u+k*Math.cos(j),y,v+k*Math.sin(j)]
     panel([pt(-.026,h-.14),pt(.036,h-.14),pt(.061,h),pt(-.054,h+.02)],j%4?j%2?0x6a8238:0x354f1d:j%5?0xd2293e:0xff9281,0,2,.37,1)
   }
 }
 let geo=new T.BufferGeometry()
 for(let [k,v] of [['position',pos],['color',color],['uv',uv]])geo.setAttribute(k,new T.Float32BufferAttribute(v,k==='uv'?2:3))
 geo.setIndex(batches.flat());geo.computeVertexNormals();geo.computeBoundingSphere()
 let sum=0;geo.userData.stops=batches.map(b=>sum+=b.length)
 const obj=new T.Mesh(geo,new T.MeshStandardMaterial({map:atlas(),vertexColors:true,roughness:.79,side:T.DoubleSide}))
 obj.name='Topoljar · restoran, recepcija i sobe'
 obj.receiveShadow=obj.castShadow=true
 obj.userData={k:'topoljar13',x,z,radius:51}
 return obj
}
