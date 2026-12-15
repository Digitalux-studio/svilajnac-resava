import {room,PI,tau,half,ink,paper,steel,sin,cos} from './room4-kit.js'

function digitalShop(q){
  const {W,X,D,accent,letter,plan,oak,led,dark,metal,glass,pick,r,mat,box,cyl,rod,cable,ring,group,block,stamp,
    logo,art,label,text,dot,fill,gradient,info,status,ao,point,shell,fixture,desk,till,side,rail,ledBar,planter,chair,panel}=q
  const appliance=plan.type==='appliances',postal=plan.type==='post',navy=!appliance&&!postal
  const screen=mat(0x161819,'smoked'),silver=mat(0xb6b9bb,'metal'),graphite=mat(0x43454a,'metal')
  const userColor=navy?letter:accent
  const tvArt=[]
  for(let j=0;j<3;j++)tvArt.push(art('wallpaper'+j,448,256,(c,w,h)=>{
    function slope(x,y,col,phase,dy){
      c.beginPath();c.moveTo(x,h)
      for(let i=-2;i<w+4;i+=2)c.lineTo(i,y+dy*(sin(i*.017+phase)+.42*sin(i*.045+phase*2)+.16*cos(i*.143)))
      c.lineTo(w,h);c.fillStyle=col;c.fill()
    }
    if(j===0){
      fill(c,0,0,w,h,gradient(c,0,0,0,h,'#585baa','#ff9d98','#ffd69a','#476da0'))
      dot(c,293,99,49,'#fff3b8')
      for(let i=0;i<35;i++)fill(c,r(0,w),r(22,111),r(21,85),r(.5,2.5),'#f9d2be69')
      slope(0,112,'#a76479',1,21);slope(0,134,'#734973',3,19);slope(0,161,'#353d69',5,17)
      fill(c,0,183,w,73,gradient(c,0,183,0,h,'#fa967a','#413979'))
      for(let i=0;i<115;i++)fill(c,r(209,345),r(183,h),r(4,41),1.5,'#fff6b89c')
      slope(0,242,'#152b4c',.7,22)
      for(let i=0;i<21;i++){
        const x=r(-1,110),y=r(160,225)
        c.beginPath();c.moveTo(x,y);c.lineTo(x+11,254);c.lineTo(x-11,254);c.fillStyle='#172b49';c.fill()
      }
    }else if(j===1){
      fill(c,0,0,w,h,gradient(c,0,h,w,0,'#10132f','#263797','#5830a5','#ee5cb8'))
      for(let j=0;j<7;j++){
        c.beginPath();c.moveTo(-4,155+16*j)
        c.bezierCurveTo(133,-91+23*j,251,337-j*13,w+7,8+26*j)
        c.lineWidth=8+7*j;c.strokeStyle=gradient(c,0,0,w,h,'#2bf8e9','#1476d9','#7628df','#ffbc79');c.stroke()
      }
    }else{
      fill(c,0,0,w,h,gradient(c,0,0,w,h,'#092736','#0cbfc0','#d5e965'))
      for(let n=0;n<28;n++){
        c.beginPath();c.arc(329,145,25+9*n,.05,5.94);c.strokeStyle='#daf6bc77';c.lineWidth=3;c.stroke()
      }
      dot(c,133,107,47,'#ebedaf');dot(c,133,107,40,'#268b83')
    }
  }))
  const phones=[]
  for(let i=0;i<3;i++)phones.push(art('phone'+i,136,228,(c,w,h)=>{
    fill(c,0,0,w,h,gradient(c,0,0,w,h,...[
      ['#151647','#7534b4','#d94775','#fac76d'],['#112b53','#0f8ca6','#49cc93','#dae674'],['#133772','#216bc1','#9988e7','#cf9cc6']
    ][i]))
    c.lineWidth=3;c.strokeStyle='#ffffff2e'
    for(let j=0;j<10;j++){c.beginPath();c.arc(-14,108,52+j*9,0,tau);c.stroke()}
    text(c,'12:46',68,48,29,paper,118,'Arial',400)
    for(let k=0;k<4;k++)dot(c,20+k*32,205,10,['#e9f7fb','#8bd259','#ffa646','#4d99ff'][k])
  }))
  function tv(x,y,z,w,i,stand=false){
    const h=w*.563
    box(x,y,z,w,h,.055,screen,.018)
    stamp(tvArt[i%3],x,y,z+.029,w-.036,h-.036,0,0,true)
    box(x,y-h*.5+.008,z+.03,w-.008,.014,.009,dark)
    box(x+.031,y-h*.5+.008,z+.036,.006,.005,.003,led)
    if(stand)for(let j of [-1,1]){
      rod([x+w*.32*j,y-h*.5+.025,z],[x+w*.38*j,y-h*.5-.068,z+.093],.013,dark)
      rod([x+w*.32*j,y-h*.5+.024,z],[x+w*.35*j,y-h*.5-.068,z-.082],.012,dark)
    }
  }
  function laptop(x,y,z,i){
    const w=.348
    ao(x,y,z,.551,.342)
    box(x,y+.012,z,w,.022,.237,silver,.006)
    box(x,y+.024,z-.037,.316,.004,.117,ink)
    for(let k=0;k<5;k++)box(x,y+.026,z-.077+k*.021,.311,.002,.002,steel)
    for(let k=0;k<14;k++)box(x-.141+k*.022,y+.026,z-.042,.002,.002,.103,steel)
    box(x,y+.025,z+.069,.111,.003,.061,graphite)
    box(x,y+.131,z-.129,w,.222,.013,screen,.006).rotation.x=-.226
    stamp(tvArt[i%3],x,y+.133,z-.121,w-.016,.201,-.226,0,true)
    stamp(info,x+.216,y+.006,z+.044,.065,.098,-half)
  }
  function phone(x,y,z,i,base=paper){
    ao(x,y,z,.229,.205)
    box(x,y+.014,z,.097,.028,.099,base,.007)
    box(x,y+.057,z-.011,.051,.081,.045,base).rotation.x=-.37
    box(x,y+.113,z+.011,.087,.169,.013,screen,.006).rotation.x=-.357
    stamp(phones[i%3],x,y+.114,z+.018,.079,.156,-.357,0,true)
    box(x,y+.185,z-.007,.025,.005,.003,ink)
    stamp(info,x+.093,y+.004,z+.054,.072,.097,-half)
    cable([[x,y+.052,z-.02],[x-.059,y+.037,z-.07],[x-.029,y+.005,z-.116],[x,y+.003,z-.125]],.0025,steel,7,4)
  }
  function headphones(x,y,z,color){
    box(x,y+.014,z,.151,.026,.133,ink,.007)
    cyl(x,y+.163,z,.009,.009,.294,metal,8)
    box(x,y+.306,z,.087,.008,.064,metal)
    cable([[x-.094,y+.129,z],[x-.109,y+.264,z],[x,y+.325,z],[x+.109,y+.264,z],[x+.094,y+.129,z]],.014,color)
    for(let j of [-1,1]){
      cyl(x+.087*j,y+.144,z,.063,.063,.042,mat(color,'poly'),16).rotation.z=half
      cyl(x+.063*j,y+.144,z,.059,.059,.021,dark,16).rotation.z=half
    }
    ao(x,y,z,.292,.229)
  }
  function demoIsland(x,z,w,d,mode){
    group(x,0,z,0,()=>{
      fixture(0,0,w,d,navy?accent:paper,navy?paper:oak,.94)
      box(0,.767,d*.5-.016,w-.08,.053,.018,mat(userColor,'poly'))
      const title=mode==='notebooks'?'LAPTOPOVI':x>1?'OPREMA':'TELEFONI'
      stamp(appliance?label(title):logo(),0,.478,d*.5-.018,w*.67,.268,0,0,true)
      const n=mode==='notebooks'?3:5
      for(let k=0;k<n;k++){
        const xx=(k-(n-1)/2)*(w-.272)/n
        if(mode==='notebooks')laptop(xx,.943,.103,k)
        else phone(xx,.942,.134,k)
      }
      for(let i of [-1,1])headphones(i*(w/2-.265),.94,-.195,i===1?userColor:ink)
      box(0,1.1,-.251,.654,.308,.025,accent)
      stamp(appliance?logo():label('TELEFONI'),0,1.11,-.237,.631,.179,0,0,true)
    })
  }
  function wallRack(sign,z,txt,mode){
    side(sign,z,()=>{
      const w=2.024
      block(0,.257,w,.509);ao(0,0,.317,w*1.4,.854)
      panel(0,1.275,.081,w,2.45,.137,navy?mat(0x284866,'poly'):oak,true)
      box(0,.236,.274,w,.398,.493,navy?accent:paper)
      rail(0,2.314,.272,w,txt)
      for(let j=0;j<4;j++){
        const y=.48+j*.414
        box(0,y,.323,w-.033,.033,.393,navy?accent:paper)
        ledBar(0,y-.021,.496,w-.093)
        if(mode==='computers'){
          for(let i=-1;i<=1;i++)laptop(i*.585,y+.018,.326,i+1+j)
        }else if(mode==='kitchen'){
          for(let i=-1;i<=1;i++){
            const x=i*.606
            box(x,y+.187,.327,.514,.328,.368,i===0?silver:paper,.018)
            box(x-.057,y+.181,.516,.357,.261,.018,screen,.009)
            box(x+.159,y+.182,.533,.021,.234,.034,dark)
            for(let t of [.124,.238])cyl(x+.206,y+t,.535,.026,.026,.026,dark,10).rotation.x=half
            stamp(info,x-.197,y+.075,.531,.065,.081)
          }
        }else if(j===2){
          for(let i=0;i<5;i++)headphones((i-2)*.339,y+.019,.343,[ink,paper,0xc56c5c,0x356279,userColor][i])
        }else for(let i=0;i<9;i++){
          const x=(i-4)*.211,base=y+.023
          box(x,base+.142,.303,.151,.283,.079,pick([0xcacdd2,paper,0xcfc6c2]),.008)
          if(j!==1)stamp(phones[(i+j)%3],x,base+.129,.346,.105,.195)
          else{
            box(x,base+.135,.351,.094,.191,.011,pick([ink,0x946695,0xc46270,0x519788,0x26405d]),.004)
            box(x-.024,base+.199,.36,.025,.036,.004,ink)
          }
        }
      }
    })
  }
  function appliances(sign,z,mode){
    side(sign,z,()=>{
      block(0,.431,3.33,.866)
      box(0,.064,.414,3.343,.119,.813,dark)
      rail(0,2.203,.355,3.347,mode==='wash'?'VEŠ MAŠINE':'UGRADNA TEHNIKA')
      panel(0,1.176,.064,3.332,2.085,.113,oak,true)
      for(let i=-2;i<=2;i++){
        const x=i*.644
        for(let j=0;j<2;j++){
          const y=.126+j*.872
          box(x,y+.429,.419,.617,.845,.636,i===0||j&&i%2?silver:paper,.019)
          box(x,y+.765,.739,.572,.122,.025,graphite)
          cyl(x-.204,y+.763,.766,.045,.045,.033,silver).rotation.x=half
          stamp(status,x+.117,y+.772,.755,.135,.079,0,0,true)
          if(mode==='wash'){
            for(let k=0;k<3;k++)cyl(x,y+.359,.747+k*.022,[.249,.226,.19][k],[.249,.226,.19][k],.031,
              [silver,ink,screen][k],22).rotation.x=half
            ring(x,y+.359,.809,.17,.006,graphite).rotation.x=0
          }else{
            box(x,y+.358,.751,.573,.593,.034,screen,.009)
            box(x,y+.302,.772,.431,.299,.016,graphite)
            box(x,y+.611,.792,.487,.028,.052,silver,.006)
          }
          stamp(info,x+.216,y+.596,.784,.096,.125)
        }
      }
    })
  }

  shell({walls:navy?0x36536a:0xf2f1ee,ceiling:navy?0x1e3144:paper,roof:navy?'track':'grid',
    logoW:appliance?3.827:3.105,logoY:2.617,logoPanel:navy?accent:oak})
  point(-1.35,2.351,-3.884,2.26,0xfff5ee)
  point(1.283,2.33,-D+.98,2.34,0xe6f4ff)
  if(appliance){
    for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
      const x=i*1.665,y=.222+j*.994
      panel(x,y,-D+.391,1.646,.048,.653,oak)
      tv(x,y+.526,-D+.354,1.523,i+j+3,true)
      stamp(info,x+.459,y+.102,-D+.678,.106,.149,-.195)
      box(x+.459,y+.094,-D+.656,.116,.15,.015,paper).rotation.x=-.195
    }
    block(0,-D+.363,8.361,.773)
    for(const j of [-1,1]){
      rail(j*3.383,2.342,-D+.303,2.574,'TELEVIZORI')
      appliances(j,-D+2.97,j===1?'wash':'oven')
      wallRack(j,-4.785,j===1?'RAČUNARI':'MIKROTALASNE',j===1?'computers':'kitchen')
    }
    demoIsland(.12,-4.179,2.313,.972,'phone')
    demoIsland(-2.378,-6.497,1.957,.925,'notebooks')
    demoIsland(2.102,-6.497,2.048,.925,'phone')
    desk(.053,-8.278,2.674,.829,accent)
    for(let j of [-1,1])wallRack(j,-1.671,'OPREMA','accessories')
  }else if(postal){
    desk(0,-4.17,3.012,.78,accent)
    for(let j of [-1,1]){
      const x=j*2.112
      fixture(x,-4.211,1.204,.745,paper,oak,.965)
      box(x,1.51,-3.878,1.192,.904,.014,glass)
      box(x,2.014,-3.877,1.231,.134,.056,accent)
      stamp(label('ŠALTER '+(j===1?'2':'1')),x,2.012,-3.846,.64,.134,0,0,true)
      for(let k of [-1,1])box(x+k*.578,1.497,-3.886,.029,.932,.022,steel)
      till(x,.969,-4.217)
      chair(x,-5.339,0x37383b)
      tv(x,1.796,-D+.076,1.027,j+1)
    }
    wallRack(-1,-1.938,'TELEFONI','phones')
    side(1,-1.846,()=>{
      block(0,.401,1.981,.729)
      panel(0,.938,.39,1.98,.082,.71)
      for(let x of [-.78,.78])box(x,.454,.378,.057,.921,.572,metal)
      for(let i=0;i<5;i++)phone((i-2)*.352,.984,.439,i)
      tv(0,1.908,.071,1.582,1)
    })
    planter(-X+.428,-5.658,1.06)
    rail(0,1.751,-D+.047,1.714,'KORISNIČKI SERVIS')
    fixture(0,-D+.309,4.805,.535,paper,oak,.839)
    for(let i=0;i<5;i++){
      const x=(i-2)*.942
      box(x,.442,-D+.581,.927,.621,.028,0xe4e2db)
      for(const a of [-1,1])box(x+a*.072,.53,-D+.615,.018,.242,.028,silver)
      if(i%2){
        box(x,1.02,-D+.251,.578,.296,.249,0xbbb8b0,.022)
        box(x,1.051,-D+.126,.511,.088,.015,ink)
        box(x,.999,-D+.065,.353,.015,.163,paper)
      }else for(let k=0;k<7;k++){
        const xx=x+(k-3)*.084
        box(xx,1.032,-D+.237,.08,.378,.276,k%3===2?accent:0x575a65)
        box(xx,1.05,-D+.095,.046,.117,.013,paper)
        cyl(xx,.907,-D+.092,.013,.013,.011,ink,9).rotation.x=half
      }
    }
    for(let a of [-1,1]){
      const x=a*1.708
      block(x,-2.725,.29,.269);ao(x,0,-2.725,.605,.581)
      cyl(x,.029,-2.725,.091,.139,.056,metal,18)
      cyl(x,.467,-2.725,.024,.026,.869,silver,12)
      cyl(x,.91,-2.725,.051,.051,.116,accent)
      box(x+.479*a,.912,-2.725,.881,.047,.008,accent)
      cyl(x+.931*a,.468,-2.725,.024,.026,.869,silver)
      cyl(x+.931*a,.031,-2.725,.093,.139,.056,metal,18)
      cyl(x+.931*a,.912,-2.725,.051,.051,.116,accent)
      block(x+.466*a,-2.725,1.014,.094)
    }
  }else{
    demoIsland(-.043,-4.146,2.105,.905,'phone')
    wallRack(-1,-2.237,'DODATNA OPREMA','phones')
    wallRack(1,-4.625,'RAČUNARI','computers')
    desk(.048,-6.068,2.119,.719,accent)
    tv(0,1.817,-D+.11,1.271,2)
    for(let j of [-1,1]){
      for(let k=0;k<10;k++)panel(j*(1.314+k*.125),1.439,-D+.047,.073,2.867,.092,oak,true)
      chair(j*1.603,-6.634,letter)
    }
    planter(-X+.446,-5.829,.963,paper)
    side(-1,-4.431,()=>{
      block(0,.187,1.784,.412)
      box(0,1.333,.054,1.804,2.424,.094,accent)
      tv(0,1.844,.128,1.65,1)
      ledBar(0,1.315,.152,1.711)
      for(let k=0;k<2;k++){
        const y=.429+k*.455
        panel(0,y,.215,1.774,.036,.392,oak)
        for(let j=0;j<5;j++){
          const x=(j-2)*.326
          if(k)headphones(x,y+.02,.273,[paper,letter,0xc82f4b,ink,paper][j])
          else phone(x,y+.019,.263,j)
        }
      }
    })
    side(1,-1.604,()=>{
      panel(0,1.62,.042,1.884,2.979,.08,oak)
      rail(0,2.46,.108,1.658,'MOBILNI TELEFONI')
      for(let j=0;j<3;j++){
        const y=.692+j*.546
        box(0,y,.269,1.741,.038,.398,accent)
        for(let i=-2;i<=2;i++)phone(.327*i,y+.021,.313,i+2)
      }
      block(0,.241,1.746,.528)
    })
  }
  return {focus:postal?[.16,-3.832]:appliance?[.12,-3.823]:[-.043,-3.822],item:plan.item}
}

export const digitalRooms=[
  room('tehnomedia-14201040887',9.8,10.65,'prodavnicu tehnike',{brand:'Tehnomedia',accent:0xc82175,type:'appliances',item:'Slušalice'},digitalShop),
  room('mts',6.7,6.83,'mts poslovnicu',{brand:'mts',accent:0xd2162a,type:'post',item:'USB kabl'},digitalShop),
  room('yettel-13056315016',5.79,7.76,'Yettel poslovnicu',{brand:'Yettel',accent:0x062b43,letter:0xc5ee06,type:'phones',item:'Maska za telefon'},digitalShop)
]

