// Shop colours, fixtures and lettered fasciae, generated once per game.
// Only explicitly supplied names are typeset. Unidentified units get no lettering.
// Visual references: https://www.aco.rs/reference/kriva-carsija-svilajnac
// https://www.novosti.rs/srbija/vesti/1261060/rekonstruisana-kriva-carsija-pesacka-zona-centru-svilajnca-dobila-potpuno-nov-izgled-foto
// https://www.novosti.rs/srbija/vesti/956982/opstina-svilajnac-otvorila-kol-centar-pozivom-ove-brojeve-dobijate-informaciju-vezanu-vakcine
import * as T from 'three'
import {arts6,customLettering,shopVisual,profiles6} from './shop6-details.js'
import {joinery11,enamel11,lettering11} from './shop11-signs.js'
import {profiles19,print19,lettering19} from './shop19.js'

const palettes={
  style:[0x2d2c30,0xf8eede,0x806b60,0xe3d5c6],
  shoes:[0x332520,0xfcf6ec,0x64534b,0xe2d1bb],
  pharmacy:[0xf5f3ea,0x238d69,0x9daba4,0xfdfff4],
  cafe:[0x212b2b,0xf2dabc,0x473b35,0xdbc6ad],
  pastry:[0x633b2a,0xf8dab0,0x765438,0xe5ca99],
  jewelry:[0x492733,0xf6d08d,0x927556,0xe9d7b7],
  books:[0x315567,0xf8e9d1,0x785642,0xe8d3b8],
  phones:[0x233145,0xffffff,0x66676a,0xd8d7d6],
  groceries:[0xb0372e,0xf5efdf,0x999395,0xe8e3d8],
  salon:[0x5c4350,0xf5eee7,0x6f6970,0xd8c7bb],
  office:[0x285579,0xf6fafa,0x979799,0xe6decf],
  food:[0x842b20,0xf8e4c9,0x502d21,0xdbb381],
  club:[0x252328,0xf5eaeb,0x555158,0x5c5654],
  retail:[0x32323b,0xfbfbf3,0x47494a,0xc9c1b2]
}

const groups={
  clothes:'style',department_store:'style',boutique:'style',fashion:'style',shoes:'shoes',shoe_repair:'shoes',sports:'shoes',
  pharmacy:'pharmacy',chemist:'pharmacy',cosmetics:'pharmacy',drugstore:'pharmacy',optician:'pharmacy',
  cafe:'cafe',pub:'cafe',bar:'cafe',nightclub:'cafe',ice_cream:'cafe',bakery:'pastry',confectionery:'pastry',pastry:'pastry',
  jewelry:'jewelry',jewellery:'jewelry',watches:'jewelry',library:'books',books:'books',stationery:'books',
  telecommunication:'phones',electronics:'phones',mobile_phone:'phones',computer:'phones',
  supermarket:'groceries',convenience:'groceries',marketplace:'groceries',alcohol:'groceries',greengrocer:'groceries',
  hairdresser:'salon',massage:'salon',beauty:'salon',beauty_salon:'salon',restaurant:'food',fast_food:'food',
  bookmaker:'club',casino:'club',gambling:'club',mall:'retail',hardware:'retail',furniture:'retail',gift:'retail',
  butcher:'food',houseware:'retail',interior_decoration:'retail',florist:'retail',dairy:'groceries',trade:'retail',
  hotel:'cafe',company:'office',employment_agency:'office',vehicle_inspection:'retail',car_repair:'retail',
  glaziery:'retail',doityourself:'retail',agrarian:'retail'
}

const stock={
  style:[[36,37,16,38,40,39],19],shoes:[[1,40,1,15],19],pharmacy:[[2,2,25],18],cafe:[[51,3,14,51,33],20],
  pastry:[[4,27,4],22],jewelry:[[5,35],21],books:[[6],19],phones:[[7,26,7],21],
  groceries:[[8,46,8,12],18],salon:[[9,31,14],21],office:[[10,-1,14],21],food:[[11,51,33,14],22],
  club:[[-2],20],retail:[[15,6,8],18]
}

// Inscription, background, lettering, frame, cladding, optional type treatment.
const names=[
  [/vibohor/,'VIBOHOR SHOPPING CENTAR',0x202b50,0xe2ded6,0x444346,0xebdfd0,'wide'],
  [/lilly/,'lilly',0xf7f6eb,0x007cbc,0xc4c6bb,0xf6f4ec,'lilly'],
  [/benu/,'BENU',0x168285,0xf3f8ee,0x8c9c9c,0xe7edeb,'bold'],
  [/dr.? ?max/,'Dr. Max',0xfcfaf5,0x207955,0xb3b7b6,0xf5f3eb,'bold'],
  [/sopharmacy/,'SOpharmacy',0x168269,0xf9f8f5,0x25282a,0xf2f3ee,'bold'],
  [/alexandar/,'ALEXANDAR COSMETICS',0x211e23,0xf6eeed,0x383534,0x3f3c3d,'wide'],
  [/opposite/,'OPPOSITE',0x302a29,0xe6e0d7,0x3d3635,0x493c36,'wide'],
  [/sinsay/,'SINSAY',0x201f24,0xffffff,0x393638,0x312e2f,'wide'],
  [/pepco/,'pepco',0x0873bf,0xffffff,0xc3c2ba,0xf4f0eb,'bold'],
  [/tc ?evropa/,'TC EVROPA',0x283349,0xfff6e4,0x545668,0xbeb6ab,'roman'],
  [/star.?bet/,'STAR BET',0x3a3331,0xf43935,0x867f7d,0x433734,'bold'],
  [/planetwin/,'planetwin365',0x1a1a20,0xecebe6,0x88878a,0x2a292c,'bold'],
  [/mozzart/,'MOZZART',0x172647,0xffc01e,0x44434c,0x1b2540,'bold'],
  [/admiral/,'AdmiralBet',0x141e36,0xf5f7ed,0x363948,0x1a2a49,'bold'],
  [/yettel/,'Yettel',0x072c47,0xc7ef02,0x173448,0x0c3045,'bold'],
  [/^a1$/,'A1',0xfffdf5,0xda131b,0x8e8d91,0xf0eee6,'bold'],
  [/^mts$/,'mts',0xd31226,0xfff9f3,0xbcc2bd,0xf0ebe4,'bold'],
  [/idea/,'IDEA',0xd82026,0xfefcf2,0xaeacab,0xe9e0d0,'bold'],
  [/lidl/,'LIDL',0x11509f,0xffe155,0x777874,0xd8d9d9,'bold'],
  [/gomex/,'gomex',0x242322,0xff8327,0x38373a,0xdedbd7,'bold'],
  [/aman plus/,'AMAN PLUS',0x16428a,0xf8fbff,0x233a5a,0xe0dfdb,'bold'],
  [/aik ?bank/,'AIK Banka',0x98422c,0xfff7e7,0x8a8581,0xbbb5a9,'bold'],
  [/otp ?bank/,'otp banka',0x4e9a26,0xf8f9f1,0x908d89,0xf1ebe2,'bold'],
  [/nlb/,'NLB Komercijalna banka',0x353283,0xfaf9f5,0x8b8892,0xedede3,'bold'],
  [/intesa/,'BANCA INTESA',0x258247,0xfef8e0,0xa09a8e,0xebe4d4,'roman'],
  [/poštansk/,'Поштанска штедионица',0x244478,0xf3f7f7,0xb9bac0,0xf1ebd8,'bold'],
  [/erste/,'Erste Bank',0x13579b,0xffffff,0x92919a,0xe6e5df,'bold'],
  [/pošta/,'ПОШТА',0xffcf19,0x112f62,0xaaa299,0xf6edcf,'bold'],
  [/tehnomedia/,'Tehnomedia',0xc62276,0xfff8fa,0x27292d,0xf4f0eb,'script'],
  [/ambasador/,'МЕЊАЧНИЦА АМБАСАДОР',0xb62026,0xfff8ef,0x7f8585,0xefe6d7,'exchange'],
  [/^(viktor|victor)( club)?$/,'VICTOR CLUB',0x17171a,0xfffefd,0x232226,0x47413c,'wide'],
  [/^galerija$|cvećara galerija|cvecara galerija/,'CVEĆARA GALERIJA',0xf4c63a,0xae191d,0x464441,0xf0dfbd,'florist'],
  [/brendo? ?mania/,'BRENDO MANIA',0x161519,0xfff9fc,0x313033,0x3e3837,'brendo'],
  [/planeta sport/,'PLANETA SPORT',0x18498a,0xf8f7ed,0x43484a,0xdeddd8,'sport'],
  [/metro obuća|obuća metro/,'METRO',0xc1192c,0xfffcf3,0x484849,0xe5e3df,'bold'],
  [/^matis$/,'MATIS',0x9d2433,0xfff4e9,0x494539,0xdac8b4,'bold'],
  [/padrino/,'Padrino',0x26312c,0xe9d7be,0x533b32,0xcdac8c,'script'],
  [/ex caffe/,'Ex Caffe',0x293632,0xffebb7,0x50352a,0x93765f,'script'],
  [/fresh box/,'Fresh BOX',0x17161e,0xfdf6f9,0xc4475d,0xce5168,'bold'],
  [/new york/,'NEW YORK',0x271f1f,0xf6e5c3,0x5c3b2b,0xd0b690,'roman'],
  [/kokos/,'Kokos',0x32221e,0xf7d9a3,0x4c2c21,0xc8a885,'script'],
  [/mini pani/,'mini pani',0xf6c738,0xa11725,0xa38358,0xf7d990,'bold'],
  [/^pekara milanović$/,'Pekara Milanović',0x853e22,0xffedcc,0x654536,0xb69981,'roman'],
  [/filly/,'Filly',0x188358,0xf4fcf9,0x7b9a85,0xf1eee4,'script'],
  [/raiffeisen/,'Raiffeisen banka',0xffdb05,0x1d1d19,0x5c5551,0xd0ccc8,'bold'],
  [/p\.s\. ?fashion/,'P.S. FASHION',0x322c2b,0xf7e9d6,0x453f3a,0xd9cec6,'wide'],
  [/bonbon/,'BonBon',0x92394c,0xffefd2,0x604640,0xe6d1b7,'script'],
  [/dtl leon/,'DTL Leon',0x3366a1,0xfffdf5,0xadaeb1,0xd2d3d4,'bold']
]

function seedOf(id){
  let s=11713
  for(const k of String(id))s=(Math.imul(31,s)+k.charCodeAt(0))>>>0
  return s
}

const retailSites=new Set([1442975690,1434005096,397534442,397534441])

// Shared by the facade and the municipal address plate placement.
export function postWidth(s){
  const retail=retailSites.has(s.building)
  const width=/vibohor/i.test(s.name||'')?.31:retail?.24:s.id==='milanovic-kriva-43'?.23:.217+.025*(seedOf(s.id)%4)
  return Math.min(width,s.w*.11)
}

export function design(s){
  const name=shopVisual[s.id]||s.name?.trim()||'', kind=s.kind||'', g=groups[kind]||'office', key=seedOf(s.id)
  const n=names.find(([re])=>re.test(name.toLowerCase()))
  let style=n?n[6]:['jewelry','cafe','pastry','salon'].includes(g)?'script':['books','food'].includes(g)?'roman':['style','shoes'].includes(g)?'wide':'bold'
  let [base,ink,frame,wall]=n?n.slice(2,6):palettes[g]
  const [items,room]=stock[g]
  const special=profiles6(s),profile=special?null:profiles19[s.id]
  const joinery=!special&&!retailSites.has(s.building)?joinery11(s):null
  if(joinery?.paint)[base,ink,frame,wall]=joinery.paint
  if(special?.paint)[base,ink,frame,wall]=special.paint
  if(profile?.paint)[base,ink,frame,wall]=profile.paint
  const arch=s.id==='milanovic-kriva-43'&&s.w>5
  const food=['cafe','food','pastry'].includes(g), lilly=style==='lilly'
  const rx=kind==='pharmacy'||lilly
  if(!n&&!special?.paint&&!joinery?.paint){
    const swap=key%6
    if(food||g==='style'||g==='salon'||g==='jewelry'||g==='shoes'){
      base=[base,0x4d403a,0x253b36,0x282728,0x623336,0x334250][swap]
      ink=[ink,0xf8dbb4,0xf9e6c3,0xf6eee0,0xf8deac,0xffebcf][swap]
    }
    if((key>>3)&1)frame=[0x413d3c,0x706759,frame,0xadaba5,0x635346,0xc7c3b4][swap]
    wall=[wall,0xb8ab9b,0xf0dfc7,0x97735e,0xd4b79c,0xdfd8cb][(key>>>3)%6]
  }
  if(!name&&s.building===397312697&&s.z>97){
    base=0xf9f3e5;wall=0xf5ecdc;frame=0x7d766b
  }
  const gallery=style==='florist',park=s.building===1442975690,retail=retailSites.has(s.building)
  if(park){frame=0x232529;wall=profile?.panel??0xeeedeb}
  const fixedAwning=special?.awning||gallery||/padrino/i.test(name)||(!name&&s.building===397312699&&food)
  const awning=profile?.awning??(!arch&&special?.awning!==false&&(fixedAwning||!n&&s.h>3.15&&s.w>3.2&&(food?key%4!==1:key%7===2)))
  const display=kind==='post_office'?[10,-1,10]:kind==='driving_school'||kind==='dentist'||kind==='bureau_de_change'?[10,-1,-1]:s.id==='v6-second'?[36,16,39,38,40,37]:s.id==='fresh-box'?[11]:/ex caffe/i.test(name)?[51,3,51]:kind==='alcohol'?[17]:kind==='marketplace'?[12,46]:kind==='kiosk'?[6,8]:kind==='mall'?[36,1,38]:
    /bonbon/i.test(name)?[45,27,45,33]:/alexandar/i.test(name)?[44,25,44,2]:/opposite/i.test(name)?[40,1,40,1]:
    /yettel/i.test(name)?[42,7]:/tehnomedia/i.test(name)?[43,26,7,26,43,7]:/metro obuća/i.test(name)?[41]:arch?[50,4]:
    kind==='cosmetics'?[25,44]:kind==='butcher'?[29]:kind==='furniture'?[47,28,47]:kind==='hardware'?[30,8]:
    kind==='houseware'?[28,47]:kind==='pastry'?[27,33,27]:kind==='florist'?[48,32,48]:kind==='sports'?[49,34,39,49]:
    ['doityourself','trade','agrarian'].includes(kind)?[30,8,30]:['car_repair','vehicle_inspection'].includes(kind)?[13,13,10,-1]:
    kind==='glaziery'?[14,47,-1]:kind==='hotel'?[51,14,10]:style==='exchange'?[10]:/brendo|fashion|sinsay/i.test(name)?[36,38,37,40]:items
  return {key,local:special?.type,badge:joinery?.badge,sourceID:s.id,name:arch?name:n?n[1]:name,g,kind,base,ink,frame,wall,style,arch,food,rx,lilly,
    vib:/vibohor/.test(name.toLowerCase()),star:/star.?bet/i.test(name),display:profile?.display??display,room:profile?.room??room,awning,fixedAwning,
    detail:profile?.detail,finish:profile?.finish,
    fresh:s.id==='fresh-box',coffee:/^(ex caffe|padrino|kokos|caffe start|caffe zevs)$/i.test(name),
    planet:/planetwin/i.test(name),retail,park,gallery,
    cloth:profile?.cloth??special?.cloth??(gallery?0xffce32:fixedAwning?0x21342d:[base,0xead5ac,base,0x394737,0xc6b597,0xeaeadf][key%6]),
    blade:profile?.blade??(!special?.hideBlade&&!arch&&!!name&&s.w>3.45&&(rx||(!awning&&key%4===1&&!n))),
    closed:!name&&key%23===0
  }
}

export function prepareSigns(allShops){
  const styles=new Map(), byInscription=new Map()
  for(const s of allShops){
    const opt=design(s)
    styles.set(s.id,opt)
    if(opt.name)byInscription.set(opt.name+'/'+opt.base,opt)
  }
  const atlas=document.createElement('canvas'), columns=Math.max(7,Math.round(Math.sqrt(byInscription.size*.2)+.4))
  const W=400*columns, H=640+80*Math.ceil((byInscription.size+2)/columns)
  // Each inscription is a coverage mask. Its colour and edges are reconstructed
  // at screen resolution. Stay below 2048 even when more businesses are added.
  const scale=Math.min(1,Math.floor(2048/Math.max(W,H)*40)/40)
  atlas.width=Math.round(W*scale)
  atlas.height=Math.round(H*scale)
  const c=atlas.getContext('2d',{alpha:false,willReadFrequently:true})
  c.scale(scale,scale)
  const rect=(x,y,w,h,pad=3)=>[(x+pad)/W,1-(y+h-pad)/H,(x+w-pad)/W,1-(y+pad)/H]
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const pen=(path,col,w=1)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(path))}
  const crop=(x,y,w,h,fn)=>{
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn();c.restore()
    return rect(x,y,w,h)
  }
  const shade=(x,y,w,h,colors)=>{
    const grad=c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad
  }
  let state=136
  function rand(){state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296}
  function text(str,x,y,size,col,face='Arial',weight='bold',max=300,space=0){
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px '+face
    c.letterSpacing=space+'px';c.fillText(str,x,y,max);c.letterSpacing='0px'
  }
  // One reusable luma pattern keeps atlas creation independent of shop area.
  const sample=document.createElement('canvas')
  sample.width=sample.height=128
  const noise=sample.getContext('2d'), img=noise.createImageData(128,128)
  for(let i=0;i<img.data.length;i+=4){
    const b=rand()>.45?4:255
    img.data[i]=img.data[i+1]=img.data[i+2]=b;img.data[i+3]=rand()*150
  }
  noise.putImageData(img,0,0)
  const pattern=c.createPattern(sample,'repeat')
  const grain=(w,h,a,vertical)=>{
    c.save();c.globalAlpha=vertical?.18:a
    if(vertical)c.scale(1,26)
    fill(0,0,w,h,pattern);c.restore()
  }
  function tile(i,draw,w=200,h=200){return crop(i%10*200,Math.floor(i/10)*200,w,h,draw)}
  // Weather collects under fixings and along the low splash line.
  // Reuse the generated luma pattern and avoid disturbing the sign seed.
  function wash(w,h,top,bottom){
    fill(0,0,w,h,shade(0,0,0,h,[top,'#28201e00','#251b1000','#4d3d2310',bottom]))
    c.save()
    c.globalAlpha=.095
    c.scale(1,.38)
    fill(0,(h-21)/.38,w,54,pattern)
    c.restore()
  }
  function fixing(x,y){
    fill(x-1.7,y,3.4,23,shade(0,y,0,23,['#3f2c1c49','#36271300']))
    dot(x+.45,y+.8,2.25,'#261f1dd7')
    dot(x,y,1.74,'#9c9e97')
    fill(x-1.1,y-.64,2.2,.94,'#453f3c')
    fill(x-1.12,y-1.35,1.8,.67,'#fff8d7')
  }
  const art={}
  art.plaster=tile(0,()=>{
    fill(0,0,200,200,'#faf9f8');grain(200,200,.11);fill(97,97,6,6,'#fff')
  })
  art.blank=rect(99,99,2,2,0)
  art.stone=tile(1,()=>{
    fill(0,0,200,200,'#eee');grain(200,200,.13)
    fill(0,0,200,200,shade(0,0,0,200,['#1514145e','#0c0a0503','#100f0b00','#2b24194a']))
    for(let j=0;j<14;j++)fill(rand()*200,0,1+rand()*4,40+rand()*89,'#70573508')
    for(let j of [54,104,154]){fill(0,j,200,1,'#50423541');fill(0,j+1,200,1,'#ffffff65')}
    for(let n=0;n<4;n++){
      let x=n%2?48:96,y=4+50*n
      for(;x<198;x+=98){
        fill(x,y,1.35,50,'#564c4054')
        fill(x+1.35,y,1,50,'#fff7edb5')
      }
      fill(0,y,200,5,shade(0,y,0,5,['#5f504227','#604e4000']))
    }
    wash(200,200,'#2b241d0f','#4c392e45')
  })
  art.wood=tile(2,()=>{
    fill(0,0,200,200,'#ebdacd')
    grain(200,200,.018,true)
    for(let j=0;j<200;j+=17){
      fill(j,0,1.5,200,'#241512a2');fill(j+1.5,0,1.5,200,'#fff0d585')
      fill(j,0,17,200,'rgba(56,28,16,'+rand()*.17+')')
    }
    fill(0,0,200,200,shade(0,0,0,200,['#180d0885','#15050400','#1b070533']))
  })
  art.sill=tile(3,()=>{
    fill(0,0,200,200,'#efefed');grain(200,200,.24)
    for(let j=0;j<200;j+=66){
      fill(j+2,0,1.8,200,'#151415a2');fill(j+4,0,1,200,'#ffffffcd')
    }
    fill(0,0,200,200,shade(0,0,0,200,['#100a0755','#13090604','#23191253']))
    fill(0,19,200,5,'#fff2d9a6')
    fill(0,24,200,11,'#3a332c56')
    wash(200,200,'#2927211c','#45372b45')
  })
  art.canvas=tile(4,()=>{
    fill(0,0,200,200,'#f4f2ee')
    for(let j=0;j<200;j+=3)fill(j,0,1,200,'#150f0a20')
    for(let j=0;j<200;j+=49){
      fill(j,0,49,200,shade(j,0,49,0,['#4839322d','#f9f8f223','#3c271b2a']))
      fill(j,0,1.3,200,'#3a28173d')
      for(let y=6;y<200;y+=7)fill(j+2.9,y,1.2,3.8,'#33241044')
    }
    fill(0,0,200,200,shade(0,0,0,200,['#23160a61','#27160600','#fff4e21e']))
    // Folded hem below the scallops, baked into the existing canvas.
    fill(0,177,200,19,shade(0,177,0,19,['#22160605','#22160665','#fff0ca40','#120b0676']))
    for(let x=3;x<198;x+=8)fill(x,183,4,1.8,'#fff8df8a')
  })
  art.stripes=tile(5,()=>{
    fill(0,0,200,200,'#f6f5f1')
    for(let j=0;j<200;j+=32){
      fill(j+4,0,17,200,'#7e6452');fill(j+24,0,1,200,'#866d56')
    }
    grain(200,200,.055)
  })
  art.cross=tile(6,()=>{
    fill(0,0,200,200,'#128748');fill(70,26,60,148,'#fff');fill(26,70,148,60,'#fff')
    c.strokeStyle='#85dfbc';c.lineWidth=3;c.strokeRect(11,11,178,178)
  })
  art.menu=tile(7,()=>{
    fill(0,0,200,200,'#292a27');c.strokeStyle='#a39d86';c.lineWidth=1;c.strokeRect(11,9,178,182)
    pen('M82 24h37q2 28-18 28T82 24 M119 26q23-1 4 14h-7 M73 56h56 M96 20q-7-6 0-11 M106 20q-7-6 0-12','#e0cab1',2.7)
    for(let i=0;i<8;i++){
      const y=71+i*14
      for(let j=0;j<3;j++)fill(26+j*28,y,12+rand()*14,3.1,i%3?'#e6e1d7':'#c8ac7a')
      fill(137,y,29,3,'#dad9d4')
    }
    grain(200,200,.07)
  })
  art.lilly=tile(8,()=>{
    fill(0,0,200,200,'#f7f9f7');dot(63,210,136,'#006fac');dot(145,210,111,'#0498ca');dot(95,230,73,'#0087b6')
    dot(8,242,107,'#167d9e')
  })
  art.star=crop(1800,0,120,120,()=>{
    c.scale(.6,.6)
    fill(0,0,200,200,'#241d20');dot(100,100,85,'#dedacf');dot(100,100,80,'#292729');dot(100,100,72,'#ae2229')
    c.fillStyle='#f4ebe5';c.fill(new Path2D('M100 41L116 81L160 84L126 112L135 154L100 131L65 154L74 112L40 84L84 81Z'))
  })
  art.orbit=crop(1920,0,80,80,()=>{
    fill(0,0,80,80,'#201f20')
    dot(40,40,29,shade(6,5,66,73,['#e8d391','#a49054','#d3ae58','#735933']))
    pen('M11 43Q49 28 68 17M16 52Q47 48 69 31','#403526',3)
  })
  art.tags=tile(10,()=>{
    fill(0,0,200,200,'#fff8ec')
    for(let i=0;i<10;i++){
      const y=12+18*i
      fill(12,y,i%3?114:80,6,'#414546');fill(17,y+9,120*rand(),2.1,'#463f3f')
      fill(149,y,39,9,'#727471')
    }
    fill(0,0,200,27,'#304454');text('i',100,13,24,'#f7f9f8','Georgia')
    grain(200,200,.035)
  })
  art.cards=crop(200,200,200,60,()=>{
    fill(0,0,200,60,'#f5efeb')
    for(let i=0;i<3;i++){
      const x=9+i*66
      fill(x,7,52,46,['#172d50','#2579a4','#2f755d'][i]);fill(x,16,52,5,'#d6d7d4')
      dot(x+20,36,9,'#cf673e');dot(x+31,36,9,'#ffc143ec')
    }
  })
  art.atm=crop(200,260,200,140,()=>{
    fill(0,0,200,140,shade(0,0,0,140,['#262928','#494d51','#62686b','#41454a']))
    fill(12,12,129,78,'#181f21');fill(25,16,105,68,shade(25,16,105,68,['#123450','#2976a0','#234567']))
    for(let i=0;i<4;i++){
      fill(15,35+i*12,8,6,'#b9bdbb');fill(131,35+i*12,8,6,'#c2c3bc')
      fill(32,37+i*12,25,2,'#e5f2f8');fill(99,37+i*12,25,2,'#e5f2f8')
    }
    fill(145,23,41,19,'#1a2122');fill(150,30,30,4,'#69daa5')
    dot(166,59,12,'#76817d');dot(166,59,7,'#252a2d')
    fill(19,96,116,27,'#343537');fill(27,105,99,6,'#111319')
    fill(150,90,35,34,'#dad8ce')
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)fill(152+i*11,92+j*8,8,5,'#44484c')
  })
  art.brick=tile(12,()=>{
    fill(0,0,200,200,'#ada59d')
    for(let i=0;i<10;i++)for(let j=-1;j<5;j++)fill(44*j+(i%2)*22,20*i,42,18,rand()<.5?'#f7eee3':'#d8d0c5')
    grain(200,200,.14)
  })
  art.glaze=tile(13,()=>{
    fill(0,0,200,200,shade(0,0,79,200,['#8b969e','#434b4e','#667074','#33383a']))
    for(let i=0;i<7;i++){
      fill(30*i+11,0,15,200,'#14161574');fill(30*i+11,49,15,4,'#e4e6dc55')
    }
    fill(0,0,200,200,shade(0,0,0,200,['#120b075a','#1010110b','#17141064']))
  })
  art.canvasLight=tile(14,()=>{
    fill(0,0,200,200,shade(0,0,0,200,['#897766','#d6c8b6','#fbf4e8']))
    for(let j=0;j<201;j+=40){
      fill(j+1,0,1.3,200,'#33160c58')
      fill(j+3,0,34,200,shade(j+3,0,34,0,['#46342a0c','#fff9ef23','#27170917']))
    }
    fill(0,177,200,19,shade(0,177,0,19,['#25180810','#27190c51','#fffde844','#2b130450']))
    grain(200,200,.058)
  })
  art.phone=tile(15,()=>{
    fill(0,0,200,200,shade(0,0,200,200,['#2f415e','#282f41','#517794']))
    c.save();c.translate(100,100);c.rotate(.25)
    fill(-33,-75,66,145,'#080b0e');fill(-30,-70,60,136,shade(-30,-70,60,136,['#4054ac','#78c7ce','#d4cefd','#332861','#ffbbb7']))
    fill(-12,-70,24,4,'#080b0e')
    for(let k=0;k<4;k++)dot(-20+k*13,56,4,['#88cb7d','#5399db','#f59a89','#f5f5f5'][k])
    c.restore()
  })
  art.poster=tile(16,()=>{
    fill(0,0,200,200,shade(0,0,-45,200,['#efcec0','#f8e2cc','#f9f5e7']))
    dot(130,80,60,'#c0837d');dot(31,112,38,'#a0b8ab')
    for(let k=0;k<3;k++){
      const x=35+k*46,h=[72,104,58][k]
      fill(x,159-h,39,h,shade(x,0,39,0,['#e6e3d5','#ffffff','#c3c6b1']))
      fill(x+3,144-h,33,17,'#7c9f9f')
      for(let i=0;i<4;i++)fill(x+6,176-h+i*5,22+rand()*4,2,'#7c7371')
    }
    fill(30,161,147,2,'#b28268')
    for(let i=0;i<3;i++)fill(55,169+6*i,94,2,'#b38c7c')
  })
  art.bread=tile(17,()=>{
    fill(0,0,200,200,'#a12f1b');dot(100,100,88,'#f29d37');dot(100,100,82,'#873f21')
    c.save();c.translate(100,109);c.rotate(-.43)
    c.fillStyle='#ffdfa8';c.beginPath();c.ellipse(0,0,63,24,0,0,Math.PI*2);c.fill()
    for(let i=-1;i<=1;i++)pen('M'+(i*25-10)+' 9q-1 -17 17 -20','#a45724',4.7)
    c.restore();pen('M63 79q-10-16 1-28 M83 74q-10-16 2-31','#ffdfa8',3)
  })
  art.panel=tile(18,()=>{
    fill(0,0,200,200,shade(0,0,0,200,['#b9b9b9','#f9f9f9','#ebebeb','#e0e0e0']))
    for(let x of [3,101,197])fill(x-1,0,1,200,'#352d2994')
    wash(200,200,'#21222526','#51382530')
    for(let y of [9,191])for(let x of [9,92,108,191])fixing(x,y)
    grain(200,200,.037)
  })
  art.trim=tile(19,()=>{
    fill(0,0,200,200,shade(0,0,0,200,['#676661','#f0ece4','#eee9e1','#fcfaf4','#828080']))
    grain(200,200,.038)
    for(let y of [8,191])fill(0,y,200,2,'#352d2960')
  })
  art.aluminium=crop(2000,0,400,112,()=>{
    fill(0,0,400,112,shade(0,0,0,112,['#76787a','#c8c9c9','#838687','#59605e','#aeb0af','#656365']))
    for(let j=0;j<112;j++)fill(0,j,400,.7,rand()<.5?'#ffffff26':'#17181a29')
    grain(400,112,.059)
  })
  art.cat=crop(2000,112,400,88,()=>{
    fill(0,0,400,88,'#252629');fill(3,6,394,76,'#414448')
    for(let i=0;i<6;i++)fill(5,7+i*13,390,7,'#191b1d')
    for(let i=0;i<4;i++)fill(i*109+31,0,4,88,'#262829')
  })
  art.spot=crop(2000,200,100,100,()=>{
    fill(0,0,100,100,'#393a3e');dot(50,50,42,'#878681');dot(50,50,38,'#232227')
    dot(50,50,33,'#e3e0d7');dot(50,50,28,'#fff5d0')
  })
  art.fx=crop(2000,300,100,100,()=>{
    fill(0,0,100,100,'#1b191b')
    fill(4,4,92,23,'#ae2025');text('МЕЊАЧНИЦА',50,16,11,'#fff6dc','Arial',700,87)
    for(let i=0;i<3;i++){
      text(['EUR','USD','CHF'][i],26,41+i*21,12,'#fff7ec','Arial',700,37)
      text(['€','$','₣'][i],77,41+i*21,17,'#ffbe55','Arial',700,28)
      fill(9,51+i*21,81,1,'#af9e7c')
    }
  })
  art.mullion=crop(2100,200,100,200,()=>{
    fill(0,0,100,200,shade(0,0,100,0,['#67686a','#dfe3e5','#fff','#c6c8c9','#e0e1e2','#404041']))
    for(const i of [9,81])fill(i,0,3,200,'#24272d')
    wash(100,200,'#0a0e134f','#37211652')
    fill(13,0,3,200,'#fff4d6ab')
    fill(76,0,3,200,'#25252672')
    grain(100,200,.05)
  })
  art.petals=crop(2200,200,200,200,()=>{
    fill(0,0,200,200,'#f3c640')
    for(let i=0;i<8;i++){
      c.save();c.translate(100,100);c.rotate(i*Math.PI*.25)
      c.beginPath();c.ellipse(0,46,19,38,0,0,6.284);c.fillStyle='#b51921';c.fill();c.restore()
    }
    dot(100,100,33,'#f1c629');dot(100,100,22,'#fff1b2')
  })
  arts6({art,crop,shade,fill,text,c,pen,dot,grain,rand})
  enamel11(art,crop,fill,c,pen,dot,text,columns,byInscription.size)
  print19(art,crop,fill,text,shade,dot,columns,byInscription.size+1)
  // Reuse the sign colour sentinel to distinguish brushed profiles from
  // timber, cloth and render. No per-vertex buffer or new material.
  for(const rect of [art.mullion,art.gilt,art.aluminium,art.trim,art.panel])rect.base=-2
  const mask=(i,draw)=>crop(i%columns*400,640+Math.floor(i/columns)*80,400,80,draw)
  let i=0
  const tags=new Map()
  for(const [id,o] of byInscription){
    const cell=mask(i,()=>{
      // Separate channels for the main inscription and two accent colours.
      const fg='#ff0000'
      fill(0,0,400,80,'#000')
      const level=o.arch?48:o.name.length>23?38:47
      if(customLettering(o,text,fill,c,fg)||lettering19(o,text,fill,fg)||lettering11(o,text,fill,c,fg))return
      if(o.style==='sport'){
        text('PLANETA',132,41,48,fg,'Arial','italic 900',188,-1.1)
        text('SPORT',295,41,48,'#00ff00','Arial','italic 900',134,-1.2)
      }else if(o.style==='exchange'){
        text('МЕЊАЧНИЦА',200,20,22,fg,'Arial',700,248,1.8)
        text('АМБАСАДОР',200,52,40,fg,'Arial',900,349,1.8)
      }else if(o.style==='florist'){
        text('CVEĆARA',76,43,28,fg,'Arial',800,121)
        text('GALERIJA',260,41,49,fg,'Georgia',900,220)
      }else if(o.fresh){
        text('FRESH',161,43,36,fg,'Arial','italic 900',242,1.56)
        for(let k=0;k<3;k++)text('BOX'[k],303,19+22*k,21,k===1?'#0000ff':fg,'Arial',800,34)
      }else if(o.lilly){
        text(o.name,244,41,58,fg,'Trebuchet MS',700,143,.8)
        c.shadowBlur=0;c.shadowColor='transparent'
        for(let k=0;k<4;k++){
          c.fillStyle=k===3?'#00ff00':fg
          c.beginPath();c.ellipse(113+k*14,46-12*Math.sin(k*1.05),15,5.3,k*.72+.42,0,Math.PI*2);c.fill()
        }
      }else if(o.style==='script'){
        text(o.name,200,43,level,fg,'Segoe Script, Georgia',700,346)
        if(o.name.length<10)for(let k of [-1,1]){
          fill(197+k*157,40,7,1.5,fg);dot(200+k*167,40,1.6,fg)
        }
      }else if(o.style==='roman'){
        text(o.name.toLocaleUpperCase('sr-Latn'),200,42,level*.87,fg,'Georgia, serif',700,353,2.2)
      }else if(o.style==='wide'){
        text(o.name.toLocaleUpperCase('sr-Latn'),200,42,o.vib?62:45,fg,'Segoe UI, Arial',o.vib?600:500,o.vib?375:356,o.vib?1:3.1)
      }else text(o.name,200,42,level+4,fg,'Segoe UI, Arial',700,352,.25)
    })
    cell.base=o.base;cell.ink=o.ink
    tags.set(id,cell);i++
  }
  for(const o of styles.values())if(o.name)o.tag=tags.get(o.name+'/'+o.base)
  const map=new T.CanvasTexture(atlas)
  map.userData.printRows=H/80
  map.name='Svilajnac · oznake i materijali lokala'
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return {map,styles,art}
}

