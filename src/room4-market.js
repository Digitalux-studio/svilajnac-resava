import {room,PI,half,tau,sin,cos,ink,steel,paper,floor,min,max,round} from './room4-kit.js'

function market(q){
  const {X,W,D,accent,letter,brand,plan,box,cyl,ball,rod,ring,block,group,side,panel,
    glass,dark,metal,oak,mat,led,ao,point,ledBar,shell,till,fixture,wrap,stamp,logo,
    info,rail,label,art,fill,dot,text,gradient,pick,r,random}=q
  const large=brand==='Lidl',local=brand==='gomex'
  const trim=large?0xfbd73e:local?0xe65c1b:0xffcb29
  const green=0x286348,cherry=0xca2f20,blue=0x175f89
  const goods=[
    ['PASTA',0xe2ae4d],['PIRINAČ',0xc34c3d],['KAKAO',0x673322],['MUSLI',0x607035],
    ['ČAJ',0x26855b],['BRAŠNO',0x6092af],['KEKS',0xca7646],['KAFA',0x47362a],
    ['MLEKO',0x3e81bb],['JOGURT',0x4c8262],['SIR',0x4a6c85],['PUTER',0xac9b34],
    ['SOK',0xcf732e],['VODA',0x3389bc],['ULJE',0xd5ad1f],['SOK',0xb43f46],
    ['KREM',0x954535],['ČOKOLADA',0x793c39],['VANILA',0xb9882d],['NAPOLITANKE',0xb74a33],
    ['JEČAM',0xad6437],['PAHULJICE',0xac4822],['PŠENICA',0x9e8937],['PROSO',0x739044]
  ]
  const packs=goods.map(([name,c],i)=>art('pack'+i,152,192,(p,w,h)=>{
    const base=i%2?'#fdf2de':'#ece8dc'
    fill(p,0,0,w,h,i%3?base:c)
    fill(p,0,0,w,23,c);fill(p,0,165,w,27,c)
    fill(p,7,35,138,52,c);text(p,name,76,63,25,paper,121,'Arial',800)
    dot(p,75,122,37,base);dot(p,75,122,27,i>=8?0xb0cdaa:0xe6b467)
    if(i<8||i>=16)for(let j=0;j<6;j++){
      p.beginPath();p.ellipse(56+7*j,118+10*sin(j),4,12,-.49,0,tau);p.fillStyle='#fff6c9';p.fill()
    }
    else{dot(p,71,123,21,i<12?0xf5efd7:0xff9d2c);dot(p,83,110,6,'#ffffe8')}
    for(let j=0;j<4;j++)fill(p,22,169+j*4,r(45,106),1.53,'#fff4dc')
    fill(p,0,0,152,192,gradient(p,0,0,150,0,'#20171533','#ffffff21','#20181a18'))
  }))
  const ticket=art('ticket',140,48,c=>{
    fill(c,0,0,140,48,0xf7e9bf);fill(c,8,7,49,14,cherry)
    for(let j=0;j<6;j++)fill(c,65+11*j,8,6,24,0x353232)
    fill(c,8,29,51,4,ink)
  })
  function stock(x,y,z,w,id,slot){
    const c=goods[id][1],h=.18+.03*(slot%3)
    if(id>=12&&id<16){
      const body=id===13?0xbcdce6:id===14?0xf2c13e:id===12?0xee9e38:0xae343e
      const rad=min(.046,w*.375)
      cyl(x,y+.116,z,rad,rad-.002,.221,mat(body,'poly'),8)
      cyl(x,y+.24,z,.021,rad,.054,mat(body,'poly'),8)
      cyl(x,y+.278,z,.021,.021,.026,c,8)
      wrap(packs[id],x,y+.124,z,rad+.001,.115,8)
    }else{
      box(x,y+h*.5,z,w-.005,h,.125,id<8?c:paper)
      stamp(packs[id],x,y+h*.5,z+.063,w-.008,h-.003)
      if(id===8||id===9)cyl(x+.012,y+h+.011,z,.024,.024,.018,c,7)
    }
  }
  function shelf(w,section,first,fridge=false,short=false){
    const preferred={
      'KAFA I ČAJ':[7,4,7,2,4],'ŽITARICE':[3,20,21,22,23],'NAPICI':[13,12,15,13],
      'SLATKIŠI':[6,17,18,16,19],'PIĆE':[12,15,13],'MLEČNI PROIZVODI':[8,9,10,11]
    }[section]
    const depth=fridge?.732:.5,maxRows=short?4:5
    const h=short?1.56:2.112
    block(0,depth/2,w,depth)
    ao(0,0,depth/2,w*1.425,depth*1.593)
    box(0,.135,depth/2,w,.27,depth,mat(0x424246,'poly'))
    box(0,h*.5,.034,w,h,.068,fridge?0xa9a49a:0x79736b)
    const bays=max(1,round(w/1.109)),unit=w/bays
    for(let j=0;j<=bays;j++)box((j-bays*.5)*unit,h*.5,.105,.038,h,.191,dark)
    for(let side of [-1,1])box(side*(w*.5-.017),h*.5,depth*.5,.038,h,depth,dark)
    if(short)box(0,h-.018,depth*.5,w,.033,depth,steel)
    else rail(0,h-.131,depth*.56,w,section,accent,letter)
    for(let j=0;j<maxRows;j++){
      const y=.284+j*(short?.312:.322)
      box(0,y-.022,depth/2,w,.033,depth,steel)
      box(0,y-.026,depth-.005,w,.047,.022,fridge?paper:accent)
      if(fridge)ledBar(0,y-.048,depth-.047,w-.039)
      for(let b=0;b<bays;b++){
        const count=fridge?6:7,dx=(unit-.08)/count,x0=-w*.5+unit*(b+.5)
        const id=preferred?preferred[(b+j)%preferred.length]:(first+j+(b%2)*2)%8
        for(let i=0;i<count;i++){
          const alt=preferred?preferred[(b+j+1)%preferred.length]:(id+1)%8
          let k=i>count*.55&&!fridge?alt:id
          if(j===0&&!short&&!preferred)k=12+(b+first)%4
          const x=x0+(i-(count-1)/2)*dx
          if((b+j+i)%13!==8)stock(x,y,depth-.115,dx-.005,k,i)
          if(i===1||i===4)stamp(ticket,x,y-.025,depth+.008,.107,.041)
        }
        box(x0,y+.078,depth*.36,unit-.094,.157,depth*.32,goods[id][1])
      }
    }
    if(fridge){
      for(let j=0;j<bays;j++){
        const x=(j-(bays-1)*.5)*unit
        box(x,h*.5+.035,depth+.033,unit-.013,h-.438,.011,glass)
        box(x+unit*.5-.012,h*.5+.035,depth+.046,.036,h-.433,.031,dark)
        box(x+unit*.5-.078,1.02,depth+.091,.017,.556,.029,metal)
        box(x,.164,depth+.013,unit-.044,.124,.008,rubber)
        for(let i=0;i<4;i++)box(x,.122+i*.027,depth+.02,unit-.089,.009,.014,steel)
      }
    }
  }
  const rubber=mat(0x28272a)
  function crate(x,y,z,w,d,k){
    const colors=[[0xdc4932,0xb92819,0xc73821],[0xe59525,0xeaa42d,0xf47c15],
      [0x99b840,0xa5c54c,0x8baf2c],[0xb22738,0xa82527,0xc2341f],
      [0xd5bd68,0xf3d36a,0xe4ca5a],[0x94a035,0x658644,0x40824c]]
    box(x,y,z,w,.065,d,green)
    for(let i of [-1,1]){
      box(x+i*(w/2-.015),y+.067,z,.024,.114,d,green)
      for(let j=0;j<2;j++)box(x,y+.056+j*.049,z+i*(d/2-.011),w,.036,.017,green)
    }
    const m=floor((w-.048)/.094),n=4
    for(let j=0;j<n;j++)for(let i=0;i<m;i++){
      const x1=x+(i-(m-1)*.5)*(w-.058)/m+r(-.009,.009),z1=z+(j-(n-1)*.5)*(d-.035)/n+r(-.006,.006)
      const s=r(.039,.052),y1=y+.107+r(-.017,.024),c=pick(colors[k])
      ball(x1,y1,z1,s,k===4?s*1.18:s,s*.94,mat(c,'poly'),7,5).rotation.y=r(0,tau)
      if(k===2||k===3||k===0){
        const top=y1+s
        box(x1,top,z1,.005,.02,.005,0x665335)
        if(random()>.47)ball(x1+.015,top+.004,z1,.021,.004,.011,0x4c7a37,5,3).rotation.z=.44
      }
    }
    stamp(ticket,x,y+.065,z+d*.5+.001,.144,.047)
  }
  function produce(x,z,columns,rows){
    const dx=.648,dz=.528,w=dx*columns,d=dz*rows
    group(x,0,z,0,()=>{
      block(0,0,w,d);ao(0,.001,0,w*1.46,d*1.611)
      const start=.61
      for(let j=0;j<rows;j++){
        const zz=(rows*.5-.5-j)*dz,y=start+.184*j
        box(0,y*.5,zz,w-.09,y,dz,ink)
        panel(0,y-.022,zz,w,.047,dz,oak)
        for(let i=0;i<columns;i++)crate((i-(columns-1)*.5)*dx,y+.04,zz,dx-.025,dz-.019,(i+2*j+(large?0:local?3:1))%6)
      }
      panel(0,.373,d*.5-.011,w-.035,.415,.043,oak)
      for(let j=0;j<columns*5;j++)box((j-(columns*5-1)*.5)*dx/5,.373,d*.5+.019,.013,.41,.016,0x8b643f)
      box(0,.389,d*.5+.029,w*.751,.295,.043,accent)
      stamp(label('VOĆE I POVRĆE'),0,.389,d*.5+.052,min(w*.714,1.416),.273,0,0,true)
      for(let j of [-1,1]){
        const u=j*(w/2-.066)
        rod([u,.1,-d*.5],[u,1.271,-d*.5],.02,metal)
        box(u,1.246,-d*.5,.201,.119,.009,dark)
        stamp(ticket,u,1.246,-d*.5+.006,.182,.081)
      }
      for(let side of [-1,1])ao(0,0,side*d*.49,w*1.188,.482)
    })
  }
  function checkout(x,z,number){
    group(x,0,z,0,()=>{
      fixture(0,0,1.122,2.076,local?oak:accent,metal,.862)
      box(0,.865,.137,.928,.02,1.594,ink)
      for(let a of [-1,1])box(a*.47,.89,.137,.022,.053,1.658,steel)
      box(0,.877,-.791,.936,.04,.365,steel)
      till(0,.901,-.814)
      stamp(logo(),0,.432,1.021,.911,.208,0,0,true)
      cyl(-.487,1.641,-.731,.019,.019,1.683,dark)
      box(-.487,2.409,-.731,.427,.365,.085,accent,.041)
      const sign=art('num'+number,122,122,c=>{
        fill(c,0,0,122,122,accent);text(c,String(number),61,62,86,letter,100)
      })
      stamp(sign,-.487,2.409,-.686,.327,.327,0,0,true)
      for(let k=0;k<5;k++){
        box(.101,.899,.853-k*.041,.511,.035,.027,k%2?trim:paper)
      }
      stock(.132,.883,.124,.149,2,1);stock(-.087,.883,.294,.136,12,2)
    })
  }
  function stack(x,z){
    block(x,z,.547,.416)
    ao(x,0,z,.875,.631)
    for(let i=0;i<7;i++){
      const y=.056+i*.069,c=local?0xa72527:accent
      box(x,y,z,.478,.052,.344,c)
      for(let j of [-1,1]){
        box(x+j*.226,y+.077,z,.021,.14,.344,c)
        for(let k=0;k<14;k++)box(x-.211+k*.032,y+.077,z+j*.159,.016,.161,.02,c)
        box(x,y+.154,z+j*.168,.505,.02,.022,c)
      }
      if(i===6)for(let j of [-1,1]){
        rod([x+j*.222,y+.147,z],[x+j*.198,y+.315,z+.044],.011,ink)
        box(x,y+.315,z+.044,.406,.012,.033,ink)
      }
    }
  }
  shell({walls:0xf0eae2,roof:'grid',base:accent,logoW:large?3.725:3.22,logoY:2.624,logoPanel:local?oak:accent})
  point(.13,2.284,-4.153,2.61,0xfff5df,5.54)
  point(-.743,2.597,-D+2.392,2.334,0xdfedff,5.42)
  for(let j of [-1,1]){
    box(j*(X-.041),2.679,-D/2,.057,.386,D,accent)
    box(j*(X-.074),2.478,-D/2,.009,.038,D,trim)
    if(large){
      side(j,-2.619,()=>shelf(3.714,j===1?'SLATKIŠI':'NAPICI',j+2))
      side(j,-6.894,()=>shelf(3.971,j===1?'ŽITARICE':'KAFA I ČAJ',j+4))
      side(j,-10.153,()=>shelf(2.35,'PIĆE',j+2,true))
    }else{
      side(j,-2.422,()=>shelf(3.244,j===1?'NAPICI':'NAMIRNICE',j+2))
      side(j,-5.828,()=>shelf(3.16,j===1?'KAFA I ČAJ':'PREHRANA',j+4))
    }
  }
  group(0,0,-D,0,()=>shelf(large?8.876:W-1.753,'MLEČNI PROIZVODI',8,true))
  if(large){
    produce(.07,-4.464,4,3)
    checkout(-3.411,-3.747,1);checkout(-1.986,-3.75,2)
    stack(3.833,-1.401)
    for(let i of [-1,1])group(i*2.482,0,-8.183,-i*half,()=>shelf(3.454,'',i+2,false,true))
    group(3.364,0,-4.279,-half,()=>shelf(2.621,'',2,false,true))
  }else if(local){
    produce(-.17,-4.217,3,2)
    checkout(2.116,-3.896,1);stack(2.389,-1.68)
    group(-2.074,0,-5.781,half,()=>shelf(2.649,'',3,false,true))
    group(.463,0,-6.55,0,()=>shelf(2.395,'',4,false,true))
  }else{
    produce(.345,-4.439,3,3)
    checkout(-2.103,-4.016,1);stack(-2.449,-1.462)
    group(2.48,0,-4.794,-half,()=>shelf(2.689,'',2,false,true))
    group(-.387,0,-6.948,0,()=>shelf(3.351,'',2,false,true))
  }
  return {focus:large?[.07,-3.823]:local?[-.17,-3.823]:[.345,-3.825],item:plan.item}
}

export const marketRooms=[
  room('lidl-1434005096',11.72,12.734,'Lidl',{brand:'Lidl',accent:0x144e96,letter:paper,item:'Jabuka'},market),
  room('gomex-1159124521',7.788,9.121,'Gomex',{brand:'gomex',accent:0x282827,letter:0xff771c,item:'Pomorandža'},market),
  room('aman-plus',8.372,9.434,'Aman Plus',{brand:'AMAN PLUS',accent:0x123d83,letter:paper,item:'Limun'},market)
]

