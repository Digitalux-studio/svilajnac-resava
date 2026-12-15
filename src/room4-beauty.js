import {room,PI,half,tau,sin,cos,min,max,floor,round,ink,steel,paper,gold} from './room4-kit.js'

function beauty(q){
  const {X,D,r,pick,mat,accent,brass,dark,led,art,fill,dot,text,gradient,label,logo,info,group,block,box,
    cyl,ball,ring,rod,stamp,wrap,ao,halo,ledBar,point,shell,fixture,desk,chair,planter,side,rail}=q
  const blush=0xd39690,rose=0xcd7279,porcelain=0xf6f5f1,black=0x1b181d,chrome=mat(0xdeae86,'metal')
  const satin=mat(black,'poly'),gloss=mat(paper,'poly')
  shell({walls:0xf4eae7,ceiling:0xf8f3ef,logoY:2.454,logoPanel:0xdebab1,logoW:2.576,logoH:.61})
  point(-.728,2.56,-3.313,2.27,0xffe5dc)
  point(1.29,2.533,-D+2.43,2.7,0xfff4ee)
  const colors=[0xffdfd3,0xfab8ae,0xd99192,0xdf7073,0xbd253e,0x903c50,0x732843,0x5e2c39,0xe95470,
    0xed6f96,0xd9466c,0xbf246e,0x893e82,0x52245f,0x713eaa,0xb891ce,0xbadadf,0x82bbc0,0x3997a1,0x315880]
  function brush(c,x,y,a,shade){
    c.save();c.translate(x,y);c.rotate(a)
    const m=gradient(c,0,-47,0,48,shade,shade,'#fff1da')
    for(let j=0;j<110;j++){
      const yy=r(-47,47)
      c.fillStyle=j%2?m:shade;c.globalAlpha=r(.45,.97)
      c.fillRect(r(-24,6),yy,r(218,307),r(1,6))
    }
    c.restore()
  }
  const poster=art('colors',353,493,(c,w,h)=>{
    fill(c,0,0,w,h,gradient(c,0,0,w,h,'#faece3','#ebcbba'))
    brush(c,32,201,-.41,'#d56367')
    brush(c,55,304,-.41,'#b22e53')
    brush(c,48,415,-.41,'#64283c')
    text(c,'BOJE',w*.5,59,59,ink,224,'Georgia',400,8)
    text(c,'USNE    •    OBRAZI',w*.5,455,19,ink,316,'Arial',600,2)
  })
  const face=art('mirror',197,256,(c,w,h)=>{
    fill(c,0,0,w,h,gradient(c,0,0,w,h,'#aea397','#78716d','#adadab','#787b7e'))
    c.fillStyle='#fbf2ed21'
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(0,177+i*35);c.lineTo(w,17+i*35)
      c.lineTo(w,24+i*41);c.lineTo(0,184+i*41);c.fill()
    }
  })
  const bottleLabels=['KOSA','MASKA','ULJE','KREMA','NEGA','SERUM'].map((t,j)=>art('lotion'+j,164,120,(c,w,h)=>{
    const v=j%2?ink:paper,fg=j%2?paper:ink
    fill(c,0,0,w,h,v);fill(c,0,7,w,4,blush)
    text(c,'A',w*.37,37,34,fg,80,'Georgia',400)
    text(c,t,w*.37,72,22,fg,74,'Arial',600,1)
    for(let p=0;p<2;p++)fill(c,w*.22,94+p*6,w*.3,2,fg)
    for(let p=0;p<7;p++)fill(c,113,22+p*10,r(22,44),3,fg)
  }))
  const header=label('ELENA DESA',ink,paper,'Georgia',400)
  function bottle(x,y,z,k,col,small=false){
    const h=small?.082:(k%3===1?.086:.143),rad=k%3===1?.046:small?.027:.036
    const cap=k%3===1?.022:k%3===0?.049:.028
    cyl(x,y+h*.5,z,rad*.967,rad,h,mat(col,'poly'),9)
    wrap(bottleLabels[k],x,y+h*.486,z,rad+.0008,h*.768,9)
    cyl(x,y+h+cap*.5,z,k%3===1?rad+.001:rad*.69,k%3===1?rad+.001:rad*.71,cap,k%2?chrome:satin,9)
    if(k===2||k===5){
      cyl(x,y+h+cap+.009,z,.009,.01,.022,satin,7)
      box(x+.009,y+h+cap+.02,z,.056,.01,.014,satin)
    }
  }
  function rack(w,txt,row){
    block(0,.219,w,.449);ao(0,0,.274,w*1.41,.784)
    box(0,1.191,.093,w,2.319,.177,0xd4c9c0)
    for(let a of [-1,1]){
      box(a*(w*.5-.031),1.217,.222,.062,2.433,.442,satin)
      box(a*(w*.5-.031),1.244,.448,.022,2.076,.012,chrome)
    }
    box(0,.162,.259,w,.323,.414,satin)
    const n=floor((w-.124)/.113),dx=(w-.133)/n
    for(let j=0;j<5;j++){
      const y=.37+j*.354,k=(row+j)%6
      box(0,y,.315,w-.101,.043,.277,gloss)
      box(0,y,.461,w-.129,.044,.011,chrome)
      ledBar(0,y-.03,.423,w-.128)
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*dx,col=colors[(3*j+row*7+floor(i/3)*2)%colors.length]
        if(j===4||j===1){
          const h=j===4?.186:.17
          box(x,y+.023+h*.5,.343,dx*.89,h,.117,mat(col,'poly'))
          stamp(bottleLabels[k],x,y+h*.53+.023,.402,dx*.83,h*.703)
          box(x,y+h+.008,.402,dx*.906,.005,.002,chrome)
        }else bottle(x,y+.022,.354,k,col)
        if(i%3===0)stamp(info,x,y,.469,.066,.038)
      }
    }
    rail(0,2.289,.255,w,txt,black,paper)
    ledBar(0,2.084,.285,w-.116)
  }
  function powders(x,y,z,k){
    group(x,y,z,0,()=>{
      box(0,.016,0,.284,.032,.168,satin,.006)
      box(0,.099,-.093,.279,.162,.012,satin,.006).rotation.x=-.124
      stamp(face,0,.1,-.086,.261,.146,-.124)
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){
        const x=(i-1.5)*.067,z=(j-.5)*.075
        cyl(x,.032,z,.0315,.0315,.006,chrome,12)
        cyl(x,.036,z,.0274,.0274,.004,mat(colors[(k+j*3+i)%16],'cloth'),12)
      }
      stamp(info,.084,.018,.085,.052,.025)
    })
  }
  function brushes(x,y,z){
    cyl(x,y+.063,z,.064,.051,.12,chrome,14)
    cyl(x,y+.122,z,.057,.056,.004,ink,12)
    for(let j=0;j<8;j++){
      const a=j*2.4,xx=x+cos(a)*.083,zz=z+sin(a)*.083,h=y+r(.245,.294)
      const sx=x+cos(a)*.043,sz=z+sin(a)*.043
      rod([sx,y+.111,sz],[xx,h,zz],.006,ink)
      rod([xx,h-.01,zz],[xx,h+.019,zz],.0094,chrome)
      const s=r(.011,.021)
      ball(xx,h+.033,zz,s,.028,s,mat(pick([0x534335,0xc8897a,0x384040,0xdeaf88]),'cloth'),8,4)
    }
  }
  function polish(x,y,z,color,lip=false){
    const pigment=mat(color,'poly')
    if(lip){
      cyl(x,y+.026,z,.014,.015,.052,satin,9)
      cyl(x,y+.067,z,.011,.012,.03,chrome,9)
      cyl(x,y+.093,z,.009,.009,.026,pigment,9)
      ball(x,y+.105,z,.009,.005,.009,pigment,8,4).rotation.z=.416
    }else{
      box(x,y+.02,z,.039,.039,.039,pigment,.007)
      cyl(x,y+.06,z,.011,.014,.048,satin,10)
      cyl(x,y+.043,z,.014,.014,.006,chrome,10)
      box(x,y+.016,z+.0195,.023,.005,.001,paper)
    }
  }
  function showcase(){
    const y=.854
    group(0,0,-4.236,0,()=>{
      fixture(0,0,2.161,.97,satin,gloss,y)
      for(let i=0;i<22;i++)box(-.987+i*.094,.43,.468,.044,.502,.01,mat(i%2?0x44383a:0x34272b,'poly'))
      box(0,.433,.485,1.178,.304,.018,accent)
      stamp(label('ŠMINKA',black,paper,'Georgia',400),0,.433,.498,1.161,.288,0,0,true)
      ledBar(0,y-.087,.466,2.085)
      for(const a of [-1,1]){
        const x=.579*a
        for(let j=0;j<4;j++){
          const z=-.102-j*.087,h=.043+.053*j
          box(x,y+h*.5,z,.875,h,.089,0xe2bfac)
          for(let k=0;k<14;k++)polish(x+(k-6.5)*.059,y+h,z,colors[(k+j*2)%colors.length],a===1)
        }
        stamp(label(a===1?'RUŽEVI':'LAKOVI',ink,paper),x,y+.025,-.055,.285,.042)
      }
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.396
        powders(x,y,.202,i*3)
        ao(x,y,.203,.42,.295)
      }
      for(let a of [-1,1])brushes(a*.936,y,.216)
    })
  }
  function vanity(){
    fixture(0,.386,1.817,.663,porcelain,gloss,.835)
    box(0,1.618,.082,1.418,1.445,.108,chrome,.037)
    stamp(face,0,1.618,.139,1.307,1.356)
    for(const t of [-1,1]){
      for(let i=0;i<6;i++){
        const x=t*.633,y=1.077+i*.219
        cyl(x,y,.153,.041,.048,.032,chrome).rotation.x=half
        ball(x,y,.19,.049,.049,.049,led)
        halo(x,y,.237,.255,.253)
      }
      brushes(t*.709,.835,.356)
    }
    powders(.195,.835,.419,3)
    for(let j=0;j<4;j++)bottle(-.135-.106*j,.835,.402,j,colors[j+4],true)
    chair(0,1.125,blush,PI)
  }
  side(-1,-6.21,()=>rack(2.311,'NEGA KOSE',1))
  side(-1,-3.725,()=>rack(2.44,'NEGA LICA',2))
  side(-1,-1.416,()=>{
    box(0,1.681,.068,1.283,1.784,.079,brass)
    stamp(poster,0,1.681,.11,1.236,1.731)
  })
  side(1,-5.861,()=>rack(2.931,'NEGA TELA',4))
  side(1,-3.04,vanity)
  for(const j of [-1,1]){
    group(j*2.317,0,-D,0,()=>rack(1.779,j<0?'PALETE':'PRIBOR',j+4))
    box(j*(X-.025),2.809,-D/2,.05,.047,D,chrome)
    planter(j*1.685,-D+1.862,.854,0xc8ab95)
  }
  desk(0,-D+1.76,2.43,.72,accent)
  stamp(header,0,1.855,-D+.002,1.474,.242)
  showcase()
  return {focus:[0,-3.828],item:'Lak za nokte'}
}
export const beautyRooms=[
  room('alexandar-cosmetics',7.21,8.392,'Alexandar Cosmetics',{brand:'Alexandar Cosmetics',accent:0x19171a},beauty)
]

