import * as T from 'three'
import {data,ground,pairs} from './layout.js'
import {postXZ14,postYaw14} from './postaSolids14.js'

export const postKeys14=[397300819]
const {PI,sin,cos,hypot}=Math

// Draw the original material swatches once. All surfaces share a single texture.
function postAtlas(){
 const el=document.createElement('canvas');el.width=el.height=1024
 const ctx=el.getContext('2d')
 let seed=563
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const fill=(col,x=0,y=0,w=256,h=256)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 function blend(cols,x=0,y=256,a=0){
    const g=ctx.createLinearGradient(a,0,x,y)
    cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col))
    return g
 }
 function label(s,col,x,y,size,wide,font='bold'){
    ctx.fillStyle=col;ctx.font=font+' '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(s,x,y,wide)
 }
 for(let t=0;t<16;t++){
   ctx.save();ctx.translate(256*(t%4),256*Math.floor(t/4));ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip()
   fill('#fff')
   if(t===1){
     fill(blend(['#c4bbb1','#ece9e4','#f6f3ee','#fcfaf7','#efebe7','#e4dfd9']))
     for(let j=0;j<105;j++){
       fill('#563b2008',rnd()*256,0,rnd()*4,4+rnd()*60)
       fill('#40302205',rnd()*256,240-rnd()*30,2+rnd()*12,72)
     }
   }else if(t===2){
     fill('#3e3a39')
     for(let i=0;i<20;i++){
       const x=i*12.8,g=blend(['#634e40','#cec2b7','#f0e7e1','#afa7a1','#928474','#736555'],x+13,0,x)
       for(let j=0;j<13;j++){
         fill(g,x,j*20,12.8,18.9)
         fill('rgba(63,46,27,'+rnd()*.16+')',x,j*20,12.8,17)
         fill('#f3e1c77f',x+2,j*20+17,10,1)
       }
     }
   }else if(t>=3&&t<=6){
     fill(blend(['#42596a','#92acbe','#aabac2','#728690','#334746','#536566']))
     for(let j=-1;j<16;j++){
       const x=j*20,y=(t===4?134:90)+rnd()*49
       fill('#373a33a3',x,y,3.5,180)
       for(let k=0;k<112;k++){
         let a=rnd()*PI*2,d=rnd()*47
         fill(k%3?'#152820a4':'#3b4b2b8f',x+d*sin(a),y+d*cos(a),rnd()*9+2,rnd()*10+4)
       }
     }
     if(t===4||t===5)for(let j=0;j<256;j++){
       let l=135+19*sin(j*.33)+14*sin(j*.7)
       if(t===5||j<42||j>181)fill('rgba('+l+','+l+','+(l-12)+',.51)',j,0,1,256)
     }
     if(t===6){
       fill('#090e17a6')
       for(let i=0;i<9;i++)fill('#ffce7555',16+i*26,46,12,5)
       for(let j=0;j<3;j++){
          fill('#e3d9b2cc',7+j*43,113+j*12,36,63)
          for(let k=0;k<5;k++)fill('#486172cc',11+j*43,121+j*12+k*6,27,1.8)
       }
     }
     fill(blend(['#151c29a3','#19253918','#090e1594']))
     for(let j=0;j<30;j++)fill('#fff5e908',rnd()*256,0,rnd()*6,256)
   }else if(t===7){
     ctx.clearRect(0,0,256,256)
     ctx.scale(1,3.7)
     ctx.fillStyle='#173671'
     ctx.beginPath();ctx.moveTo(6,19);ctx.lineTo(40,16);ctx.lineTo(72,45);ctx.lineTo(48,46);ctx.closePath();ctx.fill()
     ctx.fillStyle='#e9b735'
     ctx.beginPath();ctx.moveTo(6,31);ctx.lineTo(72,36);ctx.lineTo(47,53);ctx.lineTo(36,43);ctx.lineTo(5,42);ctx.closePath();ctx.fill()
     label('пошта','#284987',155,34,56,160,'italic 900')
     ctx.strokeStyle='#ede5ce';ctx.lineWidth=1.2;ctx.strokeText('пошта',155,34,160)
   }else if(t===8){
     fill('#d42f2c')
     ctx.scale(1,2.9);label('Moj KIOSK','#fff9f4',128,44,56,225,'italic bold')
   }else if(t===9){
     fill('#2d3032')
     const colors=['#dad9c6','#2a4c96','#b0453a','#edbf4f','#999','#4c6b48','#ebdfc9']
     for(let j=0;j<4;j++)for(let i=0;i<12;i++){
       const x=i*21.5,y=j*64
       fill(colors[(j*19+13*i)%7],x+1,y+3,20,53)
       fill('#1c2c4277',x+2,y+14,17,rnd()*19+5)
       fill(i%2?'#fff4e6':'#be2024',x+1,y+6,19,6)
       for(let k=0;k<4;k++)fill('#edead8',x+3,y+35+k*4,rnd()*8+9,1.7)
       fill('#9d9c93',x,y+56,22,3)
     }
   }else if(t===10){
     fill('#132328')
     for(let j=0;j<7;j++)for(let i=0;i<9;i++){
       const x=i*28.5,y=j*36
       fill('#303935',x+4,y+9,23,22);fill('#3d3936',x+8,y+4,16,10)
       fill(['#d62020','#c18729','#5e8143','#57738c'][(i%5+j*9)%4],x+4,y+12,23,13)
       fill('#fafafa79',x+7,y+10,3,19);fill('#e8f1e7',x,y+32,29,3)
     }
     fill(blend(['#698cbe44','#a3c3ce29','#0d191d68']))
   }else if(t===11){
     fill('#746f68')
     for(let i=0;i<8;i++)for(let j=0;j<8;j++){
       let x=32*i,y=32*j
       fill('#e7e2da',x+1,y+1,31,31);fill('rgba(78,55,29,'+(rnd()*.15+.08)+')',x+1,y+2,31,30)
       fill('#ffffff63',x+2,y+2,30,1)
     }
   }else if(t===12){
     fill('#ddd9ce');ctx.fillStyle='#282b2d';ctx.beginPath();ctx.ellipse(102,128,79,111,0,0,2*PI);ctx.fill()
     for(let i=0;i<22;i++)fill('#b3aea8',17,13+i*11,170,4)
     fill('#787574',193,13,2,232);fill('#3e6074',202,32,47,26)
   }else if(t===13){
     fill('#efefec');fill('#194581',5,8,246,240);ctx.scale(1,3)
     label('СВЕТОГ САВЕ','#fafafa',128,42,37,231)
   }else if(t===14){
     fill('#b92f39');ctx.scale(1,2.5);label('mts','#f2f5ef',128,51,98,204)
   }else if(t===15){
     ctx.clearRect(0,0,256,256)
     for(let j=0;j<170;j++){
       let u=(rnd()-.5)*245
       ctx.strokeStyle=j%2?'#60733b':'#3e5825';ctx.lineWidth=2+rnd()*4
       ctx.beginPath();ctx.moveTo(128+rnd()*25,256);ctx.quadraticCurveTo(131+u*.8,rnd()*96,128+u,70+rnd()*134);ctx.stroke()
     }
   }
   if(t>0&&t!==7&&t!==15)for(let j=0;j<4600;j++)fill(j%2?'#fff7eb11':'#1b0f0611',rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)
   ctx.restore()
 }
 const tex=new T.CanvasTexture(el)
 tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function createPost14(){
 const [,x,z,f]=data.buildings.find(b=>postKeys14.includes(b[0]))
 const origin=postXZ14(0,0),c=cos(postYaw14),s=sin(postYaw14)
 const outline=pairs(f).map(([a,b])=>[(a-origin[0])*c-(b-origin[1])*s,(a-origin[0])*s+(b-origin[1])*c])
 const base=ground(...origin),pos=[],colors=[],uv=[],index=[[],[],[]],cr=new T.Color()
 const wall=0xf5ecdb,plinth=0x766052,white=0xffffff,brown=0x52433a,iron=0x403730
 function face(points,col,t=0,l=0,lo=1,hi=1){
    const offset=pos.length/3
    cr.set(col)
    for(let k=0;k<4;k++){
      const [a,h,b]=points[k]||points[2],light=k<2?lo:hi
      pos.push(a,h,b);colors.push(cr.r*light,cr.g*light,cr.b*light)
      uv.push((t%4+(k===1||k===2?.986:.014))*.25,1-((t>>2)+(k<2?.986:.014))*.25)
    }
    index[l].push(offset,offset+1,offset+2)
    if(points.length===4)index[l].push(offset,offset+2,offset+3)
 }
 function axis(A,B){
   const [u,v]=A,len=hypot(B[0]-u,B[1]-v),a=(B[0]-u)/len,b=(B[1]-v)/len
   const p=(x,h,z)=>[u+x*a-z*b,h,v+x*b+z*a]
   function pane(r,h,z,w,d,col,t=0,l=0,lo=1,hi=1){
     face([p(r,h,z),p(r+w,h,z),p(r+w,h+d,z),p(r,h+d,z)],col,t,l,lo,hi)
   }
   function box(r,h,z,w,d,depth,col,l=0,t=0){
     const n=z-depth
     pane(r,h,z,w,d,col,t,l)
     pane(r,h,n,w,d,col,0,l)
     for(let i of [r,r+w])face([p(i,h,n),p(i,h,z),p(i,h+d,z),p(i,h+d,n)],col,0,l,.6,.88)
     for(let dh of [0,d])face([p(r,h+dh,n),p(r+w,h+dh,n),p(r+w,h+dh,z),p(r,h+dh,z)],col,0,l,dh?1:.42,dh?1:.48)
   }
   return {p,pane,box,len}
 }
 // Survey edge 6 ends at the corner by the public entrance.
 for(let i=0;i<10;i++){
   const {p,pane,box,len:L}=axis(outline[i],outline[(i+1)%10])
   const n=[1,6,7,3,2,4,6,4,4,5][i],w=L/n
   for(let j=0;j<n;j++){
     const r=j*w
     pane(r,-.38,0,w,8.47,wall,1,0,.78,.91)
     for(let f=0;f<2;f++){
       if(i===6&&j>=4&&!f||i===2&&j===1&&!f||i===7&&j===3&&f)continue
       const y=1.53+3.52*f,width=w*(i===7?.48:i===6?.86:.7),h=1.98,b=r+.5*(w-width)
       pane(b-.09,y-.1,.016,width+.18,h+.18,brown)
       pane(b,y,.024,width,h,white,f?(i+j)%4===2?5:4:3)
       const frame=f?0x817e75:0x514c46
       pane(b+width/2-.028,y,.06,.056,h,frame,0,1)
       pane(b,y+h-.44,.06,width,.052,frame,0,1)
       box(b-.12,y-.13,.185,width+.24,.095,.19,0xb7aa97,1)
       if(!f&&(i===6||i===1||i===2)){
         for(let k=1;k<width/.122;k++)pane(b+k*.122,y,.117,.016,h,iron,0,2)
         pane(b,y+.68,.12,width,.038,iron,0,2)
       }
     }
   }
   box(-.016,-.18,.045,L+.032,1.07,.06,plinth)
   box(-.026,1.31,.077,L+.052,.065,.08,0xb4a18c,1)
   box(-.053,7.48,.142,L+.106,.34,.16,wall)
   box(-.12,7.81,.43,L+.24,.23,.48,iron)
   box(.04,.13,.17,.1,7.74,.13,iron,1)
   for(let j=0;j<4;j++)box(.026,.62+j*1.81,.19,.129,.047,.155,0x948578,2)
   if(i===7)pane(11.486,2.62,.09,.568,.199,white,13,1)
   if(i===2){
     const u=L/7
     box(u+.18,.04,.18,w-.36,2.99,.21,iron,0)
     pane(u+.34,.17,.2,w-.68,2.72,white,6)
     pane(u+.18,3.04,.19,w-.36,.77,white,14)
   }
   if(i===6||i===7||i===1)for(let q of [i===6?L-2.1:i===7?1.22:2.1]){
      box(q,4.46,.46,.89,.64,.49,0xd7d0c2,1)
      pane(q+.03,4.48,.47,.83,.59,white,12,1)
      for(let r of [q+.1,q+.7])box(r,4.387,.448,.067,.075,.46,iron,2)
   }
 }
 // Lower grey roof over the hall and a tiled hip above the street wing.
 const {p,pane,box}=axis([0,0],[1,0])
 const blocks=[[-19.95,-.03,-13.36,.53,9.76,0xb4aba1],[-12.45,10.76,-23.66,.32,10.19,0x948d88],[-.47,14.05,-5.65,13.08,10.16,0xbe663e]]
 for(let [l,r,n,f,peak,col] of blocks){
   const points=[[l,n],[l,f],[r,f],[r,n]],span=Math.min(f-n,r-l)*.413
   for(let j=0;j<4;j++){
      const {p,len:L}=axis(points[j],points[(j+1)%4])
      const count=Math.ceil(L/5.8)
      for(let q=0;q<count;q++){
        const a=q/count,b=(q+1)/count
        face([p(L*a,8.04,0),p(L*b,8.04,0),p(span+(L-2*span)*b,peak,-span),p(span+(L-2*span)*a,peak,-span)],col,2)
      }
   }
   face([p(l+span,peak,n+span),p(l+span,peak,f-span),p(r-span,peak,f-span),p(r-span,peak,n+span)],col,2)
 }
 // Brown lower steps, deep concrete canopy, gold door frames, public notices.
 box(-5.18,.56,.29,4.98,3.19,.32,0x383530)
 for(let j=0;j<5;j++){
    const x=-5.07+j*.96
    pane(x,.65,.31,.913,2.73,white,j%2?6:3)
    box(x-.03,.66,.369,.053,2.76,.064,0x947251,1)
 }
 for(const r of [-2.36,-2.1]){
    box(r,1.55,.447,.032,.54,.045,0xc0ad88,1)
    for(const h of [1.56,2.05])box(r,h,.422,.032,.028,.119,brown,1)
 }
 for(const r of [-4.99,-4.036,-3.07,-2.115,-1.155]){
    box(r,2.86,.343,.91,.046,.036,brown,1)
    pane(r,2.91,.326,.91,.41,0x474441,0,1)
    pane(r+.034,2.93,.335,.842,.35,0xafb8ae,4,2)
 }
 box(-5.09,1.33,2.9,.437,.349,.221,0x763d24,1)
 pane(-5.02,1.52,2.915,.296,.049,0xf3d8ac,0,1)
 pane(-5.02,1.53,2.917,.296,.023,iron,0,1)
 pane(-1.16,1.18,.346,.78,1.94,0xd79d3a,0,1)
 for(let i=0;i<3;i++)pane(-1.07,2.75-i*.11,.349,.6,.044,white,0,2)
 for(let i=0;i<4;i++)box(-4.64,.08,3.1-i*.39,3.78,.15+.149*i,3.12-i*.39,0xb19e8b)
 for(let u of [-5.09,-.86]){
   box(u,.04,3.13,.44,1.12,3.15,plinth)
   box(u-.026,1.15,3.17,.492,.1,3.2,0xb5a78b,1)
   box(u+.11,1.23,2.65,.22,2.51,.22,brown)
 }
 box(-5.61,3.47,2.93,5.67,.91,3.01,0xe0d6c7)
 box(-5.69,4.35,3.02,5.78,.083,3.04,iron,1)
 for(let u of [-4.77,-2.63,-.9])box(u,4.34,2.63,.053,.68,.058,iron,1)
 pane(-5.28,4.315,2.792,4.8,1.195,white,7)

 const officeEnd=pos.length
 // The forecourt follows the local ground and stops short of both carriageways.
 function tile(u,v,w,d,col){
   const pt=(u,v)=>[u,ground(...postXZ14(u,v))-base+.115,v]
   face([pt(u,v+d),pt(u+w,v+d),pt(u+w,v),pt(u,v)],col,11)
 }
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)tile(-19.8+3.96*i,3.1*j,3.96,3.1,0xe8e3dc)
 for(let i=0;i<4;i++)tile(3.37*i,12.09,3.37,3.41,0xdcd0bf)
 for(let i=0;i<9;i++)for(let j=0;j<2;j++)tile(-19.8+3.69*i,15.5+j*2.52,3.69,2.52,j?0xdfd9ca:0xece3d8)
 for(let u of [-17,-13,-9,-5,-1,3,7,11]){
    const v0=15.58,v1=20.48
    const on=(a,b)=>p(a,ground(...postXZ14(a,b))-base+.123,b)
    face([on(u,v0),on(u+.29,v0),on(u+.29,v1),on(u,v1)],0xbe8370,0,1)
 }
 for(let [u,v,w,d] of [[-9.49,7.65,4.67,3.42],[-17.84,7.51,3.31,2.8]]){
    box(u-w/2,.01,v+d/2,w,.51,d,0xc9bfae)
    box(u-w/2+.091,.52,v+d/2-.091,w-.182,.034,d-.182,0x564330)
    for(let j=0;j<7;j++)box(u-w/2+j*w/7,.52,v+d/2,w/7-.025,.17,.22,wall,1)
    for(let j=0;j<12;j++){
      const x0=u+(w-1.1)*sin(j*4.21)*.5,z0=v+(d-.77)*cos(j*2.81)*.5
      pane(x0-.54,.47,z0,1.1,1.07,white,15,1)
      face([[x0,.47,z0-.62],[x0,.47,z0+.62],[x0,1.5,z0+.62],[x0,1.5,z0-.62]],white,15,1)
    }
 }
 const kioskStart=pos.length
 // Newspaper kiosk, refrigerated display and two blue sunshades.
 box(-12.92,.11,13.57,4.02,2.46,2.38,0x343939)
 box(-12.99,2.53,13.78,4.16,.76,2.77,0x534e48)
 pane(-10.88,2.65,13.802,1.88,.55,white,8)
 box(-13.02,3.27,13.81,4.22,.073,2.86,iron,1)
 for(const [a,b] of [[[-12.92,13.57],[-8.9,13.57]],[[-8.9,13.57],[-8.9,11.19]]]){
   let {pane,box,len:L}=axis(a,b)
   pane(.14,.34,.061,.281*L,2.05,white,10)
   pane(.15+L*.281,1.08,.062,L*.719-.25,1.31,0xc0b9b4,6)
   pane(.15+L*.281,.35,.083,L*.719-.25,.99,0xe3e0d7,9)
   box(.1,.25,.13,L-.2,.075,.15,iron,1)
   box(.1+L*.281,1.28,.25,L*.719-.23,.078,.27,iron,1)
   for(let i=0;i<4;i++)pane(.045+i*.302*L,.24,.091,.06,2.22,iron,0,1)
 }
 box(-8.54,.12,13.145,1.96,.85,.91,0x3a83b8)
 box(-8.56,.96,13.16,2,.092,.94,0xe7e4d8,1)
 pane(-8.49,.18,13.17,1.86,.728,0x5593cf,1,1)
 for(let j=0;j<5;j++){
   let r=-8.36+j*.34
   pane(r,.25,13.19,.06,.31,0xe4b285,0,2)
   box(r-.096,.484,13.21,.244,.317,.039,[0xffb893,0xfbde85,0xd58da0,0xcc9f73,0xf1b766][j],2)
 }
 for(let u of [-8.13,-6.94]){
   box(u-.026,1.02,12.74,.052,1.27,.052,wall,1)
   const arc=(j,r,h)=>p(u+r*cos(j*PI/8),h,12.72+r*sin(j*PI/8))
   for(let j=0;j<16;j++){
     const col=j%4===0?0xebe1d5:0x275e9b
     face([arc(j,.82,2.09),arc(j+1,.82,2.09),arc(j+1,.47,2.23),arc(j,.47,2.23)],col)
     face([arc(j,.47,2.23),arc(j+1,.47,2.23),arc(j,0,2.31)],col)
     face([arc(j,.82,2.01),arc(j+1,.82,2.01),arc(j+1,.82,2.09),arc(j,.82,2.09)],col,0,1)
   }
 }
 const geo=new T.BufferGeometry()
 for(const [k,a] of [['position',pos],['uv',uv],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3))
 geo.userData.lots27=[397300819,officeEnd,null,kioskStart,'kiosk',pos.length]
 geo.setIndex(index.flat());geo.computeVertexNormals();geo.computeBoundingSphere()
 let total=0;geo.userData.stops=index.map(a=>total+=a.length)
 const mat=new T.MeshStandardMaterial({map:postAtlas(),vertexColors:true,side:T.DoubleSide,roughness:.81,alphaTest:.39})
 const mesh=new T.Mesh(geo,mat)
 mesh.castShadow=mesh.receiveShadow=true
 const root=new T.Group()
 root.add(mesh);root.position.set(origin[0],base,origin[1]);root.rotation.y=postYaw14
 root.name='Pošta 35210 · Svetog Save';root.userData={x,z,k:'posta14',radius:37}
 root.updateMatrixWorld(true)
 return root
}
