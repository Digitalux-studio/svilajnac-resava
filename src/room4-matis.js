import {room,PI,half,tau,sin,cos,abs,min,max,floor,round,ink,steel,paper,gold} from './room4-kit.js'

function showroom(q){
  const {W,D,X,accent,letter,plan,r,pick,mat,oak,dark,metal,brass,glass,led,art,fill,dot,text,gradient,label,logo,info,
    group,block,box,panel,cyl,ball,ring,rod,cable,stamp,ao,halo,ledBar,point,shell,fixture,desk,chair,planter,side}=q
  const terracotta=0xb36042,cream=0xe9dbc8,sky=0x6b9294,clay=0xad7757,leather=0xa46140,sage=0x577064
  const warm=mat(0xe7e0d6,'cloth'),walnut=mat(0x99847b,'wood'),pale=mat(0xfff3e7,'wood')
  const bark=0x6e5942,plants=[0x4b664a,0x678051,0x476659,0x93a55f,0x4e5e41]
  shell({walls:0xefe9df,ceiling:0xefede7,base:0x706052,logoY:2.637,logoD:.139,logoW:2.83,logoH:.56,logoPanel:walnut})
  point(-1.351,2.57,-4.247,2.534,0xffe3b4)
  point(1.615,2.546,-D+2.286,3.165,0xffdfb4)
  const landscapes=[0,1,2].map((k)=>art('landscape'+k,252,326,(c,w,h)=>{
    fill(c,0,0,w,h,gradient(c,0,0,w*.16,h,'#ede5d7','#f4cc9f'))
    dot(c,[61,168,95][k],98+k*8,35,k===2?0xcda156:0xbf644a)
    for(let j=0;j<4;j++){
      c.fillStyle=['#dbbe99','#c88e71','#76857c','#364949'][j]
      c.beginPath();c.moveTo(-4,h)
      for(let x=-4;x<w+8;x+=4){
        const y=132+j*37+sin(x*.015+k+j*1.61)*38+sin(x*.023+j)*16+r(-1.4,1.4)
        c.lineTo(x,y)
      }
      c.lineTo(w+4,h);c.fill()
    }
    for(let i=0;i<10400;i++)fill(c,r(0,w),r(0,h),r(.6,2),1,pick(['#79553f11','#fdf8e422']))
  }))
  const fabric=art('rug',472,388,(c,w,h)=>{
    fill(c,0,0,w,h,0xd9cdb5)
    c.lineWidth=1.1
    for(let i=0;i<13;i++)for(let j=0;j<10;j++){
      c.save();c.translate(i*39,j*43);c.rotate(.776)
      c.strokeStyle=i%2?'#84706097':'#b589659e'
      c.strokeRect(-14,-14,28,28);c.strokeRect(-9,-9,18,18);c.restore()
    }
    for(let i=0;i<4;i++){
      const m=4+i*5;c.strokeStyle=i%2?'#2d423ec7':'#987051'
      c.lineWidth=2.4;c.strokeRect(m,m,w-2*m,h-2*m)
    }
    for(let i=0;i<w;i+=3)fill(c,i,0,1,h,'#68554533')
    for(let j=0;j<h;j+=2)fill(c,0,j,w,1,'#fffce336')
  })
  const catalog=art('catalog',178,234,(c,w,h)=>{
    fill(c,0,0,w,h,0xe7d1b6);fill(c,0,0,w,59,accent)
    text(c,'MATIS',w/2,31,39,paper,w-31,'Arial',900,1)
    fill(c,0,183,w,h-183,0xb48c60);fill(c,11,113,154,70,0x58726f)
    fill(c,13,144,152,28,0x79908b);fill(c,18,181,8,14,ink);fill(c,150,181,8,14,ink)
    text(c,'DOM',w/2,86,26,ink,w-19,'Georgia',400,4)
  })
  function poster(x,y,z,k,w=.931,h=1.208){
    box(x,y,z,w,h,.051,walnut)
    box(x,y,z+.027,w-.044,h-.044,.006,paper)
    stamp(landscapes[k],x,y,z+.032,w-.124,h-.147)
  }
  function rug(x,z,w,d){
    box(x,.009,z,w,.017,d,mat(0xc3ae8c,'cloth'))
    stamp(fabric,x,.018,z,w,d,-half)
    for(const a of [-1,1])for(let i=0;i<76;i++){
      box(x+(i-37.5)*w/76,.009,z+a*(d/2+.017),w/135,.007,r(.035,.069),cream).rotation.y=r(-.088,.076)
    }
  }
  function vase(x,y,z,s,color,flowers=false){
    const obj=group(x,y,z,.163,()=>{
      ao(0,0,0,.32,.32)
      cyl(0,.052,0,.094,.069,.104,mat(color,'wall'),16)
      cyl(0,.139,0,.046,.094,.071,mat(color,'wall'),16)
      cyl(0,.185,0,.045,.044,.042,mat(color,'wall'),16)
      ring(0,.205,0,.042,.004,brass,16,4)
      cyl(0,.206,0,.037,.037,.002,ink,12)
      for(let j=0;j<10;j++){
        const h=r(.38,.669),x=cos(j*2.39)*r(.096,.177),z=sin(j*2.39)*r(.072,.153)
        rod([x*.048,.183,z*.048],[x,h,z],.003,bark,5)
        for(let k=1;k<5;k++){
          const f=k*.148+.389,dx=k%2?.019:-.02
          const o=ball(x*f+dx,.183+f*(h-.183),z*f,.024,.043,.009,pick(plants),6,4)
          o.rotation.set(.37,r(-.8,.8),k%2?-.63:.81)
        }
        if(flowers){
          ball(x,h,z,.039,.029,.04,j%2?paper:0xefbc8c,7,4)
          ball(x,h+.026,z,.012,.011,.012,0xca8728,6,4)
        }
      }
    })
    obj.scale.setScalar(s)
  }
  function pendant(x,y,z){
    cyl(x,3.208,z,.078,.077,.024,dark)
    rod([x,3.202,z],[x,y,z],.004,ink)
    cyl(x,y+.184,z,.024,.026,.218,brass)
    cyl(x,y,z,.161,.268,.219,mat(0xebdcc2,'cloth'),26)
    cyl(x,y-.108,z,.254,.259,.008,led,24)
    for(let i=0;i<21;i++){
      const a=i*tau/21
      rod([x+cos(a)*.169,y+.11,z+sin(a)*.169],[x+cos(a)*.273,y-.111,z+sin(a)*.273],.004,bark,4)
    }
    ring(x,y+.11,z,.168,.008,brass,24,4)
    ring(x,y-.11,z,.272,.008,brass,24,4)
    halo(x,y-.14,z+.184,.53,.372)
  }
  function lamp(x,y,z,tall=false){
    const base=tall?.16:.117,h=tall?1.536:.516
    ao(x,y,z,base*3,base*3)
    cyl(x,y+.023,z,base*.8,base,.046,dark,18)
    rod([x,y+.031,z],[x,y+h,z],.014,brass)
    cyl(x,y+h,z,.116,.195,.234,mat(0xffefde,'cloth'),18)
    cyl(x,y+h-.116,z,.187,.19,.008,led,18)
    halo(x,y+h-.12,z+.135,.387,.325)
    if(tall)block(x,z,.363,.363)
  }
  function books(x,y,z,n=4){
    for(let i=0;i<n;i++){
      const w=r(.187,.276),col=pick([0x736353,0x605744,terracotta,sky,ink,paper])
      group(x,y+.017+i*.031,z,r(-.092,.092),()=>{
        box(0,0,0,w,.032,.176,col)
        box(0,0,.004,w-.009,.024,.172,0xe6d8c3)
        box(0,0,.088,w,.029,.008,col)
        box(-.031,0,.092,.074,.006,.001,cream)
      })
    }
  }
  function shelf(w){
    block(0,.276,w,.54)
    ao(0,0,.364,w*1.39,.77)
    panel(0,1.181,.071,w,2.287,.085,mat(0xc8a68c,'wall'))
    fixture(0,.279,w,.531,0xefeae3,oak,.689)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*(w-.078)/4
      box(x,.357,.529,(w-.081)/4-.009,.494,.021,paper)
      box(x,.517,.554,.126,.016,.032,brass)
    }
    for(let i=0;i<4;i++)panel((i-1.5)*(w-.046)/3,1.512,.228,.046,1.713,.413,oak,true)
    for(let i=0;i<3;i++){
      const y=1.214+.569*i
      panel(0,y,.265,w,.037,.361)
      ledBar(0,y-.026,.394,w-.059)
    }
    const dx=w/3
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const x=(i-1)*dx,y=[.69,1.233,1.802][j]
      if((i+j)%3===2)vase(x,y,.312,.728,pick([terracotta,sky,cream]))
      else if((i+j)%3===1){
        books(x-.122,y,.313,5)
        cyl(x+.144,y+.133,.286,.06,.082,.266,mat(cream,'wall'))
        cyl(x+.144,y+.272,.286,.041,.041,.031,brass)
      }else{
        for(let k=0;k<7;k++){
          const h=r(.201,.346),a=x+(k-3)*.061
          box(a,y+h/2,.257,.055,h,.208,pick([terracotta,sage,ink,cream]))
          box(a,y+h*.677,.363,.042,.021,.003,gold)
        }
      }
    }
  }
  function sofa(x,z,angle,tone,sections=3){
    const w=.694*sections+.426
    group(x,0,z,angle,()=>{
      block(0,0,w,.983)
      ao(0,.019,0,w*1.43,1.47)
      for(let j of [-1,1]){
        for(let i of [-1,1]){
          const p=(w*.5-.174)*i
          rod([p,.022,j*.366],[p*.973,.216,j*.33],.039,dark)
          ao(p,.019,j*.366,.256,.243)
        }
        box(j*(w/2-.099),.426,0,.207,.474,.945,mat(tone,'cloth'),.091)
        cable([[j*(w/2-.068),.655,-.374],[j*(w/2-.068),.662,-.341],[j*(w/2-.068),.662,.366],[j*(w/2-.068),.603,.462],[j*(w/2-.068),.278,.468]],.003,0x443b38,14,4)
      }
      box(0,.244,0,w-.117,.192,.922,mat(tone,'cloth'),.054)
      box(0,.193,.455,w-.162,.024,.024,walnut)
      box(0,.511,-.369,w-.087,.679,.218,mat(tone,'cloth'),.073)
      for(let i=0;i<sections;i++){
        const x=(i-(sections-1)/2)*.694
        box(x,.414,.099,.696,.173,.791,mat(tone,'cloth'),.058)
        box(x,.699,-.241,.701,.508,.221,mat(tone,'cloth'),.087).rotation.x=-.132
        for(const j of [-1,1])ball(x+.139*j,.746,-.14,.014,.015,.012,mat(tone,'cloth'),6,4)
        cable([[x-.338,.408,.473],[x-.26,.418,.492],[x+.271,.418,.492],[x+.338,.414,.473]],.003,0x978c76,8,4)
      }
      for(let j=0;j<(sections===1?1:2);j++){
        const sign=j?1:-1,u=sign*(w/2-.418)
        const cushion=box(u,.721,.027,.419,.442,.176,mat(j?0xdb9164:cream,'cloth'),.087)
        cushion.rotation.set(-.316,sign*-.221,sign*-.215)
      }
      if(sections>1){
        const t=mat(0xa45a43,'cloth'),u=.483
        box(u,.507,.226,.287,.019,.473,t,.009)
        box(u,.372,.501,.287,.276,.023,t,.007)
        for(let i=0;i<16;i++)rod([u-.131+i*.017,.241,.503],[u-.13+i*.017,.167,.52],.0028,cream,4)
      }
    })
  }
  function bedroom(){
    block(0,1.16,1.897,2.317)
    ao(0,0,1.173,2.821,3.164)
    panel(0,.608,.141,1.928,1.213,.227,walnut,true)
    for(let i=0;i<7;i++)box((i-3)*.255,.717,.252,.254,.844,.113,mat(0xbba799,'cloth'),.043)
    panel(0,.237,1.256,1.873,.362,2.078,walnut)
    box(0,.458,1.243,1.821,.22,2.055,warm,.087)
    box(0,.552,1.476,1.891,.188,1.688,mat(0xd7dad0,'cloth'),.09)
    for(let j=0;j<2;j++){
      box(0,.661,1.705+j*.064,1.838,.006,.017,mat(sage,'cloth'))
      box((j-.5)*.839,.683,.54,.751,.237,.514,warm,.102).rotation.x=.128
      box((j-.5)*.782,.772,.789,.521,.357,.158,mat(sage,'cloth'),.066).rotation.x=-.28
    }
    box(0,.684,2.048,1.88,.078,.449,mat(terracotta,'cloth'),.032)
    for(const t of [-1,1]){
      const x=t*1.337
      fixture(x,.418,.623,.58,cream,walnut,.545)
      for(let j=0;j<2;j++){
        box(x,.186+j*.209,.704,.567,.186,.027,0xe9e2d5)
        box(x,.204+j*.209,.722,.153,.021,.021,dark)
      }
      lamp(x,.546,.413)
    }
    poster(-.493,1.946,.048,0,.889,1.064)
    poster(.493,1.946,.048,1,.889,1.064)
    stamp(info,.636,.727,2.072,.139,.161,-half)
  }
  function dining(){
    group(-2.419,0,-8.881,0,()=>{
      block(0,0,1.641,.914);ao(0,0,0,2.146,1.529)
      for(let j of [-1,1])for(let i of [-1,1]){
        rod([.741*j,.021,.421*i],[.678*j,.747,.353*i],.043,walnut,5)
        ao(.741*j,0,.421*i,.267,.262)
        chair(.412*j,.735*i,cream,i<0?0:PI)
      }
      panel(0,.779,0,1.651,.068,.937,oak)
      vase(0,.819,0,.969,cream,true)
      pendant(0,2.163,0)
      for(let i of [-1,1])for(let j of [-1,1]){
        cyl(.412*i,.817,.279*j,.141,.117,.017,bark,18)
        cyl(.412*i,.833,.279*j,.129,.094,.018,paper,18)
        cyl(.193*i,.886,.332*j,.039,.036,.145,glass,12)
      }
    })
  }
  function coffeeTable(){
    group(-.09,0,-4.194,0,()=>{
      block(0,0,1.471,.831)
      ao(0,.02,0,2.142,1.252)
      for(let x of [-.622,.622]){
        for(let z of [-.279,.279]){
          box(x,.231,z,.038,.39,.043,dark)
          ao(x,.02,z,.233,.222)
        }
        box(x,.043,0,.042,.04,.6,dark)
        box(x,.389,0,.042,.04,.6,dark)
      }
      panel(0,.197,0,1.296,.041,.548,walnut)
      panel(0,.422,0,1.451,.066,.792,oak)
      books(.164,.222,.062,3)
      books(-.467,.456,-.047,3)
      vase(-.078,.456,-.083,.947,0xe0d1b7,true)
      group(.392,.456,.037,-.163,()=>{
        box(0,.018,0,.222,.036,.308,paper)
        stamp(catalog,0,.038,0,.225,.309,-half)
      })
      stamp(info,.59,.393,.399,.102,.119,-.16)
      cyl(-.492,.461,.197,.067,.066,.008,cream)
      cyl(-.492,.515,.197,.047,.044,.104,mat(sage,'poly'),14)
      ring(-.441,.516,.197,.03,.008,sage,12,4).rotation.x=0
      cyl(-.492,.569,.197,.042,.042,.005,ink)
    })
  }
  rug(-.15,-4.835,3.392,3.362)
  sofa(-.196,-5.738,0,sage)
  sofa(2.517,-4.562,-1.149,0xb6784b,1)
  lamp(1.696,0,-5.803,true)
  coffeeTable()
  pendant(-.346,2.459,-4.443)
  pendant(.245,2.711,-4.698)
  side(-1,-4.772,bedroom)
  side(1,-4.653,()=>shelf(3.326))
  side(-1,-1.734,()=>shelf(2.058))
  side(1,-1.757,()=>{
    fixture(0,.336,1.917,.542,cream,walnut,.733)
    vase(.523,.739,.333,1.293,terracotta)
    books(-.548,.737,.345,6)
    poster(0,1.875,.047,2,1.232,1.486)
  })
  side(1,-8.605,()=>{
    panel(0,1.247,.257,2.682,2.498,.514,walnut,true)
    block(0,.284,2.712,.579)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.656
      panel(x,1.276,.562,.651,2.345,.071,i===0||i===3?oak:mat(0xdfd7c8,'wall'),true)
      box(x+(i%2?-.286:.286),1.215,.634,.027,.436,.049,dark)
    }
    ao(0,0,.562,3.5,.613)
  })
  group(0,0,-D,0,()=>{
    for(let i=0;i<29;i++)panel((i-14)*.144,1.491,.046,.084,2.982,.086,walnut,true)
    fixture(0,.412,3.024,.647,cream,oak,1.026)
    for(let i=0;i<5;i++){
      const x=(i-2)*.587
      box(x,.529,.73,.579,.731,.027,paper)
      box(x,.765,.761,.155,.019,.034,dark)
    }
    vase(-1.184,1.036,.382,1.33,0xb68667,true)
    lamp(1.105,1.03,.366)
    stamp(label('SALON NAMEŠTAJA',0x322a27,paper,'Georgia'),0,1.819,.095,1.532,.311)
    poster(-2.944,1.942,.057,2,1.118,1.431)
    poster(2.876,1.942,.057,1,1.095,1.422)
  })
  dining()
  planter(-X+.435,-7.495,1.212)
  planter(X-.413,-2.655,.831)
  planter(1.16,-9.633,1.276)
  desk(2.31,-8.031,2.083,.744,0x773e30)
  return {focus:[.26,-3.836],item:'Katalog'}
}

export const furnitureRooms=[
  room('matis-13618725395',8.732,10.937,'salon Matis',{brand:'MATIS',accent:0x9d2433,deck:'oak'},showroom)
]

