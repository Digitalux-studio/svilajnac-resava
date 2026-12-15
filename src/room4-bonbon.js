import {room,half,tau,PI,sin,cos,abs,min,max,floor,round,ink,steel,paper,gold} from './room4-kit.js'

function bonbon(q){
  const {W,X,D,accent,letter,r,pick,mat,oak,dark,metal,brass,glass,led,art,fill,dot,text,gradient,label,logo,
    group,block,box,panel,cyl,ball,ring,rod,cable,plane,stamp,wrap,ao,halo,ledBar,point,shell,fixture,till,chair,planter,side}=q
  const blush=0xd79993,mint=0x88bbb1,rose=0xb45968,cocoa=0x51302d,icing=0xfeebd8,milk=0xfcf6ec
  const berry=0xb81735,apricot=0xf29551,leaf=0x587a49,lemon=0xf4d565
  const shades=[blush,cocoa,0xabbb72,0xde6d8c,0xffefca,0x97c1b2,0xeebb6d,0x976584,0xd26268,0x915d44]
  const marble=mat(0xfffdf9,'wall'),pastry=mat(0xbe7031,'cloth'),pearl=mat(milk,'poly')
  const enamel=mat(mint,'poly'),jam=mat(berry,'poly'),darkJam=mat(0x632528,'poly')
  shell({walls:0xfdeae3,ceiling:0xffefe6,base:0x8e6361,logoW:2.517,logoH:.574,logoY:2.667,logoPanel:blush})
  point(-.805,2.216,-3.326,2.48,0xffe4c9)
  point(1.78,2.373,-D+1.293,2.53,0xffe7dd)
  const tiles=art('porcelain',320,320,(c,w,h)=>{
    fill(c,0,0,w,h,'#d2ada0')
    for(let j=0;j<7;j++)for(let i=0;i<7;i++){
      const x=i*46,y=j*46
      fill(c,x,y,45,45,pick([0xf6e8db,0xf9eddc,0xf7e7d4]))
      dot(c,x+23,y+23,9,'#83796731')
      dot(c,x+23,y+23,6,0xf4d5bb)
      c.save();c.translate(x+23,y+23);c.rotate(.785)
      c.lineWidth=2;c.strokeStyle='#967b5959';c.strokeRect(-14,-14,28,28)
      c.restore();dot(c,x+23,y+23,3,'#867964')
    }
  })
  const menu=art('menu',341,333,(c,w,h)=>{
    fill(c,0,0,w,h,0x29403e)
    c.strokeStyle='#debd83';c.lineWidth=2;c.strokeRect(8,8,w-16,h-16)
    text(c,'Poslastice',w/2,52,45,'#fbe6c4',w*.83,'Segoe Script, Georgia',700)
    fill(c,56,91,w-112,1.4,'#d6b07e')
    ;['Voćne torte','Kolači','Sladoled','Kafa'].forEach((s,j)=>text(c,s,w/2,130+j*45,30,'#fcecdb',w-37,'Georgia',400,1.5))
  })
  const frame=art('gelato',272,393,(c,w,h)=>{
    fill(c,0,0,w,h,gradient(c,0,0,w,h,'#f6cebf','#ffe6ca'))
    dot(c,136,187,103,'#e5ae8b')
    dot(c,136,187,99,'#ffefcf')
    c.save();c.beginPath();c.moveTo(78,183);c.lineTo(194,183);c.lineTo(133,324);c.fillStyle='#bc7238';c.fill();c.clip()
    c.lineWidth=3;c.strokeStyle='#ffd586'
    for(let i=0;i<26;i++)for(const j of [-1,1]){
      c.beginPath();c.moveTo(i*17-60,159);c.lineTo(i*17-60+j*175,332);c.stroke()
    }
    c.restore()
    for(const [x,y,v] of [[104,174,mint],[167,174,0xa25f53],[136,121,blush]]){
      dot(c,x,y,39,v);dot(c,x-13,y-13,9,'#fbedda7b')
    }
    dot(c,135,86,14,berry)
    text(c,'SLADOLED',136,43,31,'#763d36',229,'Georgia',700,3)
    text(c,'BonBon',136,354,32,'#763d36',218,'Segoe Script, Georgia',700)
  })
  function pendant(x,z,y){
    cyl(x,3.188,z,.078,.077,.06,brass)
    rod([x,3.189,z],[x,y,z],.005,0x4f433d)
    cyl(x,y+.154,z,.038,.039,.137,brass)
    ball(x,y,z,.138,.146,.138,led,18,10)
    ring(x,y,z,.158,.009,brass,28,6).rotation.x=0
    halo(x,y,z+.141,.571,.577)
  }
  function fruit(x,y,z,k){
    const v=k%2?jam:darkJam
    ball(x,y+.014,z,.014,.015,.014,v,8,5)
    ball(x+.009,y+.03,z,.015,.003,.006,leaf,6,4).rotation.z=.22
  }
  function plate(x,y,z,rad=.156){
    ao(x,y,z,rad*2.67,rad*2.657)
    cyl(x,y+.009,z,rad,rad*.8,.016,pearl,22)
    ring(x,y+.017,z,rad-.009,.0025,brass,22,4)
  }
  function cake(x,y,z,k,show=false){
    const R=show?.142:.119
    const cream=k%2?icing:0xeac393,base=k%3===2?pastry:cocoa,top=[blush,0x622f24,0xffeed4,berry,0xccbe7a][k%5]
    plate(x,y,z,R+.023)
    y+=.017
    for(let i=0;i<5;i++)cyl(x,y+.0145+i*.024,z,R,R,.0244,i%2?cream:base,24)
    cyl(x,y+.129,z,R+.003,R+.004,.016,mat(top,'poly'),24)
    for(let i=0;i<14;i++){
      const a=tau*i/14,dx=R*.851*cos(a),dz=R*.851*sin(a)
      ball(x+dx,y+.145,z+dz,.019,.014,.019,i%2?milk:cream,7,4)
      if(i%2===0)fruit(x+dx,y+.154,z+dz,k+i)
      if(i%3===0)ball(x+dx/.851,y+.113,z+dz/.851,.009,r(.019,.055),.008,mat(top,'poly'),6,4)
    }
    for(let i=0;i<3;i++)box(x+.023*(i-1),y+.164,z,.017,.061,.007,cocoa).rotation.z=-.425
  }
  function macaron(x,y,z,k){
    const m=shades[k%shades.length]
    for(let j=0;j<2;j++)ball(x,y+.011+j*.02,z,.032,.013,.032,m,9,4)
    cyl(x,y+.02,z,.029,.029,.009,milk,10)
  }
  function cases(x,z,w){
    group(x,0,z,0,()=>{
      fixture(0,0,w,.894,blush,marble,.603)
      const n=round(w/.074)
      for(let j=0;j<n;j++)box((j-(n-1)/2)*w/n,.34,.433,.047,.388,.017,mat(0xd99892,'poly'),.008)
      box(0,.314,.452,.99,.236,.018,letter,.009)
      stamp(logo(),0,.314,.466,.96,.217,0,0,true)
      for(const j of [-1,1]){
        for(const a of [-1,1])box(j*(w*.5-.019),.941,a*.406,.023,.681,.027,brass)
        plane(j*(w*.5-.017),.944,0,.8,.666,glass,0,-j*half)
      }
      for(const a of [-1,1])box(0,1.282,a*.413,w,.037,.049,brass)
      plane(0,.945,.412,w-.046,.665,glass)
      plane(0,1.284,0,w-.036,.828,glass,-half)
      plane(0,.956,0,w-.037,.733,glass,-half)
      box(0,.956,.374,w,.025,.019,brass)
      for(let i=0;i<2;i++){
        const y=.607+i*.35
        ledBar(0,y+.298,.385,w-.045)
        for(let k=0;k<3;k++){
          const x=(k-1)*.978
          box(x,y+.009,-.013,.927,.696*.026,.676,pearl,.008)
          if(i===0){
            for(let s=0;s<2;s++)for(let t=0;t<6;t++){
              const a=x+(t-2.5)*.14,b=.116-s*.234
              ao(a,y+.021,b,.171,.187)
              for(let j=0;j<3;j++)box(a,y+.033+j*.021,b,.109,.021,.126,j%2?icing:k===2?pastry:cocoa)
              box(a,y+.094,b,.111,.018,.127,mat(k===0?0xe1b370:k===1?blush:0x62302c,'poly'),.008)
              fruit(a,y+.103,b,s+k+t)
            }
          }else{
            cake(x-.198,y+.02,-.021,k*2)
            cake(x+.185,y+.02,-.047,k*2+1)
            for(let t=0;t<8;t++)macaron(x+(t-3.5)*.085,y+.02,.195,t+k*2)
          }
          stamp(label(i?['ČOKOLADA','VANILA','VIŠNJA'][k]:['KARAMEL','MALINA','KAKAO'][k],milk,cocoa,'Georgia'),x,y+.056,.307,.229,.06,-.356)
        }
      }
      // Raised serving platter, its contact shade and a protective glass dome.
      for(const j of [-1,1]){
        const x=j*.955
        cyl(x,1.297,-.068,.074,.083,.011,brass)
        cyl(x,1.352,-.068,.019,.043,.112,brass)
        cyl(x,1.411,-.068,.194,.193,.016,milk,26)
        cake(x,1.42,-.068,j===1?2:3,true)
        cyl(x,1.522,-.068,.184,.19,.208,glass,27)
        ball(x,1.616,-.068,.187,.077,.187,glass,20,10)
        ball(x,1.694,-.068,.023,.027,.023,brass)
        ring(x,1.42,-.068,.189,.004,brass,24,5)
      }
    })
  }
  function gelato(x,z){
    const w=1.527
    group(x,0,z,0,()=>{
      fixture(0,0,w,.884,enamel,metal,.848)
      for(let i=0;i<10;i++){
        const a=(i%5-2)*.291,b=i<5?.194:-.195,c=shades[i]
        box(a,.851,b,.282,.051,.37,0x484140,.021)
        for(let j=0;j<5;j++)ball(a,.869+(j%2)*.006,b+(j-2)*.064,.128,.054,.064,c,9,5).rotation.z=.148
        for(let k=0;k<13;k++)box(a+r(-.072,.072),.925,b+r(-.142,.142),.009,.007,.016,i%2?icing:cocoa).rotation.y=r(-1,1)
      }
      for(const a of [-1,1]){
        box(a*.734,1.038,.404,.023,.384,.024,brass)
        plane(a*.736,1.04,0,.807,.377,glass,0,-a*half)
      }
      plane(0,1.04,.403,1.449,.381,glass)
      plane(0,1.219,0,1.462,.818,glass,-half)
      box(0,1.222,.404,w,.027,.021,brass)
      stamp(label('SLADOLED',milk,cocoa,'Georgia'),0,.469,.426,.846,.195)
      ledBar(0,.752,.426,1.429)
      box(.017,1.247,-.024,.871,.04,.307,marble)
      for(let t=0;t<6;t++){
        const x=(t-2.5)*.136
        cyl(x,1.347,-.023,.059,.009,.163,pastry)
        for(let j=0;j<6;j++)ring(x,1.427+j*.011,-.023,.059,.006,0xd58b42,12,4)
      }
    })
  }
  function booth(sign){
    side(sign,-1.982,()=>{
      block(0,.305,2.838,.61)
      ao(0,0,.484,3.58,.637)
      box(0,.213,.331,2.828,.386,.496,oak)
      box(0,.468,.336,2.834,.117,.554,mat(rose,'cloth'),.054)
      for(let j=0;j<17;j++)box((j-8)*.165,.821,.122,.172,.865,.167,mat(blush,'cloth'),.068)
      for(const a of [-1,1]){
        const x=a*.669
        box(x,1.967,.051,.799,1.139,.067,brass,.018)
        stamp(frame,x,1.967,.087,.762,1.104)
        block(x,.963,.714,.714)
        ao(x,0,.963,.963,.946)
        cyl(x,.03,.963,.173,.231,.051,brass,18)
        cyl(x,.392,.963,.039,.046,.68,brass)
        cyl(x,.756,.963,.361,.353,.054,marble,25)
        ring(x,.743,.963,.358,.007,brass,25,4)
        plate(x-.102,.783,.908,.089)
        cyl(x-.102,.841,.908,.055,.044,.084,pearl,14)
        cyl(x-.102,.886,.908,.049,.049,.003,cocoa,14)
        ring(x-.051,.84,.908,.024,.007,pearl,11,4).rotation.x=0
        const xf=x+.169
        cyl(xf,.857,.875,.027,.061,.147,enamel)
        for(let i=0;i<4;i++){
          const dx=xf+sin(i*2.4)*.046,dz=.875+cos(i*2.4)*.046,dy=.978+r(.028,.087)
          rod([xf,.884,.875],[dx,dy,dz],.0035,leaf,5)
          ball(dx,dy,dz,.03,.026,.028,i%2?milk:blush,7,4)
        }
        chair(x,1.603,mint,PI+a*.1)
      }
      box(0,2.824,.066,3.19,.053,.128,brass)
    })
  }
  function coffee(){
    group(-.531,0,-D+.432,0,()=>{
      box(0,1.221,0,.88,.53,.511,enamel,.068)
      box(0,1.183,.258,.734,.339,.121,metal,.034)
      box(0,1.179,.327,.71,.281,.014,0x282529)
      box(0,1.022,.364,.783,.052,.261,metal)
      for(let j=0;j<3;j++){
        const x=(j-1)*.237
        cyl(x,1.319,.378,.061,.045,.093,brass)
        rod([x,1.298,.431],[x+.116,1.296,.525],.014,dark)
        cyl(x,1.093,.376,.045,.038,.075,pearl)
        for(let k=0;k<3;k++)cyl(x,1.517+k*.055,0,.048,.058,.072,pearl)
      }
      for(let i=0;i<5;i++)ball((i-2)*.142,1.414,.241,.025,.024,.026,led)
    })
  }
  function service(){
    group(0,0,-D,0,()=>{
      for(let i=0;i<6;i++)stamp(tiles,(i-2.5)*1.293,1.252,.002,1.293,1.991)
      fixture(0,.366,W-.512,.711,enamel,marble,.942)
      for(let j=0;j<10;j++){
        const x=(j-4.5)*.743
        box(x,.509,.724,.72,.69,.027,mint,.016)
        box(x,.733,.748,.165,.02,.024,brass)
      }
      for(const a of [-1,1]){
        const x=2.619*a
        panel(x,1.766,.127,1.724,1.662,.185,oak)
        for(let k=0;k<3;k++){
          const y=.969+k*.467
          panel(x,y,.289,1.746,.031,.448,marble)
          ledBar(x,y-.032,.457,1.659)
          for(let i=0;i<6;i++){
            const xx=x+(i-2.5)*.263
            if(k===0){
              cyl(xx,y+.164,.331,.096,.092,.292,pick(shades),12)
              cyl(xx,y+.322,.331,.099,.096,.028,brass)
              stamp(logo(),xx,y+.19,.429,.133,.044)
            }else{
              box(xx,y+.143,.317,.231,.254,.216,(i+k)%3===0?mint:(i+k)%3===1?milk:blush)
              box(xx,y+.275,.317,.239,.039,.223,icing)
              box(xx,y+.152,.431,.016,.282,.005,gold)
              stamp(logo(),xx,y+.137,.44,.164,.05)
            }
          }
        }
        for(let k=0;k<11;k++){
          const xx=x+(k-5)*.161
          box(xx,2.614,.363,.163,.042,.682,k%2?blush:milk).rotation.x=.269
          cyl(xx,2.474,.676,.082,.082,.039,k%2?blush:milk,16).rotation.x=half
        }
      }
      box(.722,1.648,.068,1.137,1.123,.098,oak,.037)
      stamp(menu,.722,1.648,.119,1.062,1.042)
    })
    coffee()
    group(.822,0,-4.245,0,()=>{
      fixture(0,0,1.067,.883,enamel,marble,.954)
      till(.097,.954,-.073)
      for(let i=0;i<2;i++){
        const x=-.376+i*.125
        cyl(x,1.096,.14,.06,.046,.282,pearl,12)
        for(let k=0;k<7;k++)ring(x,1.237-k*.019,.14,.061-k*.00093,.004,mint,12,4)
        wrap(logo(),x,1.034,.14,.055,.047,12)
      }
    })
    cases(-1.196,-4.254,2.966)
    gelato(2.125,-4.244)
    for(let k=0;k<3;k++)pendant((k-1)*1.876,-4.296,2.237+(k%2)*.14)
  }
  for(let j of [-1,1]){
    booth(j)
    planter(j*(X-.429),-4.584,.931,0x96b1a0)
    side(j,-5.367,()=>{
      box(0,1.932,.051,.883,1.273,.074,brass)
      stamp(frame,0,1.932,.091,.83,1.208)
    })
  }
  service()
  return {focus:[.102,-3.827],item:'Kolač'}
}

export const pastryRooms=[
  room('bonbon',8.648,7.495,'BonBon',{brand:'BonBon',accent:0x92394c,letter:0xffefd2,deck:'tile'},bonbon)
]

