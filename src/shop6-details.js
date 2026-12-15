// Curated street-facing cues. These observations are scenery only,
// distinct from registered map destinations with address data.
export const shopVisual={
  'unit-397311029-2-20.7':'RESAVA PROMET',
  'unit-397301804-0-10.9':'Orhideja',
  'unit-397312906-2-7.7':'АДВОКАТ',
  'unit-397312906-2-15.4':'PEKARA',
  'v6-vrelo':'Pekara Vrelo','v6-second':'SECOND HAND',
  'v6-apoteka':'APOTEKA','v6-kiosk':'Moj Kiosk'
}
const black=0x15161b,cream=0xf5efdd,white=0xffffff
const choices={
  'unit-397311029-2-20.7':{type:'resava',paint:[0x2a2928,white,0x43403c,0xe4d9c7],awning:true,cloth:0xd3ac61},
  'unit-397301804-0-10.9':{type:'orchid',paint:[0xfcf5e3,0x675346,0xded6c7,0xf1eddf],hideBlade:true},
  'unit-397312906-2-7.7':{type:'law',paint:[0x5d564f,cream,0x695642,0xddd0ba],hideBlade:true},
  'unit-397312906-2-15.4':{type:'smallBake',paint:[0xe8e6d4,0x447265,0x6e6159,0xe2d0bd],hideBlade:true},
  'unit-397312906-2-23.1':{type:'fruit',paint:[0xe5b14f,white,0x596442,0xdcbd6a],awning:true,cloth:0xf3bc44},
  'pekara-centar':{type:'centar',paint:[0x292627,0xfbd58b,0xe8e5df,0xc0c0bc],hideBlade:true,awning:false},
  'benu-14004357902':{type:'benu',paint:[0xfefefc,0x008457,0xe9ede5,0xffefce]},
  'brik-4008285779':{type:'coffee',paint:[0x623d2d,cream,0x83563d,0xece4d7],hideBlade:true},
  'raiffeisen':{type:'raiff',paint:[0xffd105,0x1e1c18,0x635e58,0xe6ddcc]},
  'nlb-komercijalna-banka-4008189662':{type:'nlb',paint:[0x173462,white,0x6f7b81,0xe2dfd7]},
  'dunav-osiguranje-13567130023':{type:'dunav',paint:[0x104f90,white,0x415a76,0xe7e7e0]},
  'matijevic':{type:'meat',paint:[0x201e1e,0xf3433d,0x482c2c,0xf0dfc2]},
  'postanska-stedionica-12682306992':{type:'post',paint:[0x273f74,white,0x647181,0xd5d5d2]},
  'dr-max-6412226677':{type:'drmax',paint:[0x76b346,white,0xe1e4d7,0xcbc7b9]},
  'metro-obuca':{type:'metro',paint:[0x201e20,white,0xe5dfd9,0xe8dcd0],awning:true,cloth:0xf1e8d6},
  'extaza':{type:'extaza',paint:[0xf7f0ec,0x513d38,0xc4342b,0xfaf1e4],awning:true,cloth:0xefece2},
  'planeta-sport':{type:'planeta',paint:[0xfaf7f1,0x254f9a,0xeeede9,0xf2e5db]},
  'filly-13720258159':{type:'chemist',paint:[0xf9f9ef,0x337649,0xd2d6c4,0xede6da]},
  'ddor-osiguranje-13507592311':{type:'ddor',paint:[0xf5f5f2,0x0f6688,0xe8e9e4,0xddd8ce]},
  'resava-turist':{type:'tour',paint:[0xf4ead8,0x174b85,0x564f47,0xc9b397]},
  'mali-urbani-prostor':{type:'coffee',paint:[0x53493c,cream,0x564a41,0xd2b18c]},
  'v6-vrelo':{type:'bread',paint:[0x86301f,cream,0x76221b,0xbc9f81]},
  'v6-second':{type:'second',awning:true,cloth:0x3463a6,paint:[0x383d43,cream,0x8a9098,0x98948b]},
  'v6-kiosk':{type:'kiosk',paint:[0xc2272c,white,0x1e2127,black]},
  'v6-apoteka':{type:'chemist',paint:[0xfaf8ee,0x228049,0xdee0d7,0xe4bbb6]},
  'benu-14004345595':{type:'benu',paint:[0xecf6ef,0x007471,0xf0eedd,0xe7e6dd]},
  'admiralbet-13508773745':{type:'admiral',paint:[0x0c1014,0xfaf9ee,0x181922,0x393940]},
  'viktor-4001149564':{type:'victor',paint:[0x292729,white,0x383536,0xdbb697]},
  'brendomania':{type:'brendo'},
  'cvecara-galerija':{type:'florist'},
  'fresh-box':{type:'fresh',hideBlade:true},
  'planetwin365':{type:'planet',paint:[0x1b1b20,0xded9cd,0x999b9e,0x363538]},
  'star-bet':{type:'star',paint:[0x433939,0xf53c40,0xb4a994,0x66554e]},
  'lilly':{type:'lilly',hideBlade:true},
  'opposite':{type:'opposite',paint:[0x302923,0xe9e2da,0x3f3832,0x493d36]},
  'milanovic-kriva-43':{type:'oven',paint:[0x7b3523,0xffebbc,0x4c3327,0xb7a293]},
  'kineska-robna-kuca-vibohor-6430188729':{type:'mall'},
  'menjacnica-duvan-intertrejd':{type:'fx',paint:[0x242327,0xf5ead5,0x464448,0xe1d3bc],hideBlade:true},
  'ex-caffe':{type:'coffee'},
  'bonbon':{type:'sweets'},
  'mozzart-12536405329':{type:'blue',paint:[0x1b3159,0xffb813,0x33518b,0xe4e1d9]},
  'padrino-4008192291':{type:'coffee'},
  'yettel-13056315016':{type:'mobile'},
  'alexandar-cosmetics':{type:'beauty'},
  'tc-evropa-4008205980':{type:'entry'}
}
export function profiles6(s){
  if(s.building===397300340&&s.a>2)return {type:'corner'}
  return choices[s.id]
}
export function customLettering(o,text,fill,c,fg){
  switch(o.local){
    case 'centar':
      text('PEKARA',92,43,42,fg,'Arial',900,157,1)
      c.fillStyle=fg;c.beginPath();c.arc(200,41,26,0,Math.PI*2);c.fill()
      for(let k=-1;k<=1;k++)text('/',200+k*10,41,21,'#000','Georgia',900,9)
      text('CENTAR',308,43,42,fg,'Arial',900,157,1);break
    case 'orchid':
      text('Orhideja',200,29,42,fg,'Georgia','italic 600',241,1)
      text('CVEĆARA   •   GALERIJA',200,63,15,fg,'Georgia',600,311,3);break
    case 'raiff': text('Raiffeisen banka',200,42,42,fg,'Arial',800,352,-1);break
    case 'nlb': text('НЛБ  Комерцијална банка',200,42,34,fg,'Arial',700,364);break
    case 'dunav': text('ДУНАВ   ОСИГУРАЊЕ',200,42,40,fg,'Arial',800,358);break
    case 'metro':
      c.fillStyle='#0000ff';c.beginPath();c.ellipse(200,40,67,34,-.05,0,Math.PI*2);c.fill()
      text('Metro',200,41,38,fg,'Georgia','italic 600',117);break
    case 'drmax':
      text('Apoteka',72,41,24,fg,'Arial',700,100)
      text('Dr.Max',200,40,42,fg,'Arial','italic 800',140)
      text('Apoteka',328,41,24,fg,'Arial',700,100);break
    case 'planeta': text('P   PLANETA',200,41,49,fg,'Arial','italic 900',311,3);break
    case 'extaza': text('EXTAZA',200,40,38,fg,'Georgia',400,260,9);break
    case 'brendo':
      text('BREND',99,42,50,fg,'Arial',900,152,-1.8)
      text('O',196,42,51,'#0000ff','Arial',900,39)
      text('MANIA',297,42,50,fg,'Arial',900,154,-1.8);break
    case 'bread':
      text('PEKARA',88,41,29,fg,'Arial',700,126,1)
      text('VRELO',263,43,53,fg,'Georgia',700,203,1.5);break
    case 'benu':
      text('BENU',256,42,56,fg,'Arial',800,203,2)
      fill(70,33,52,15,fg);fill(88,15,16,51,fg)
      fill(106,15,16,15,'#00ff00');break
    case 'second':
      text('SECOND   HAND',200,40,45,fg,'Segoe UI',800,367,3.8);break
    case 'fx':
      text('MENJAČNICA',200,26,37,fg,'Arial',700,348,1.8)
      text('DUVAN    INTERTREJD',200,60,24,'#00ff00','Arial',700,339,.75);break
    case 'kiosk':
      text('moj',113,41,53,fg,'Arial','italic 700',102,-1.9)
      text('KIOSK',259,41,55,fg,'Arial',900,180,-1.4);break
    case 'star':
      text('ST',75,41,58,fg,'Arial',900,86,-1.9)
      text('★',149,44,67,'#00ff00','Arial',900,64)
      text('R BET',278,41,57,fg,'Arial',900,181);break
    case 'admiral':
      text('ADMIRAL',172,42,44,fg,'Arial',900,248,1.6)
      text('BET',330,42,40,'#00ff00','Arial',800,78);break
    case 'planet':
      text('planet',142,41,54,fg,'Arial','italic 700',163,-1.5)
      text('win365',302,41,50,'#00ff00','Arial','italic 800',155,-1.4);break
    case 'sweets':
      text('BonBon',200,32,48,fg,'Segoe Script,Georgia',700,245)
      text('P O S L A S T I Č A R N I C A',200,65,13,'#00ff00','Arial',700,270);break
    default:return false
  }
  return true
}

// Reuse otherwise empty space in the existing trim atlas.
export function arts6({art,crop,shade,fill,text,c,pen,dot,grain,rand}){
  const one=(id,paint)=>crop(2400+200*(id%2),Math.floor(id/2)*200,200,200,paint)
  art.bake=one(0,()=>{
    fill(0,0,200,200,shade(0,0,200,180,['#462510','#a5551b','#32140a']))
    for(let i=0;i<10;i++){
      c.save();c.translate(39+(i%3)*60,32+Math.floor(i/3)*61)
      c.rotate(i%2?-.62:.38)
      c.beginPath();c.ellipse(2,6,43,24,0,0,Math.PI*2);c.fillStyle='#2c1307a2';c.fill()
      c.beginPath();c.ellipse(0,0,44,22,0,0,Math.PI*2)
      c.fillStyle=shade(0,-20,0,42,['#8b3e0a','#e89a36','#f1c07c','#c77123','#783309']);c.fill()
      for(let x=-22;x<35;x+=19){
        c.save();c.translate(x,0)
        pen('M-9 10 Q-7 -7 6 -14','#7b380f',4);pen('M-7 9 Q-5 -6 8 -14','#ffe3a5',3)
        c.restore()
      }
      c.restore()
    }
    grain(200,200,.22)
  })
  art.bluestar=one(1,()=>{
    fill(0,0,200,200,shade(0,0,0,200,['#e2e2dc','#e4e4db','#fcfbf3']))
    for(const [i,a] of [-1.2,-.45,.36,1.24].entries()){
      c.save();c.translate(100,143);c.rotate(a)
      c.beginPath();c.ellipse(1,-51,14,45,0,0,Math.PI*2)
      c.fillStyle=i===2?'#fcb440':'#0086bd';c.fill();c.restore()
    }
  })
  art.apoteka=one(2,()=>{
    fill(0,0,200,200,'#16834e');fill(78,22,44,108,'#fff');fill(46,54,108,44,'#fff')
    text('APOTEKA',100,163,25,'#fff','Arial',800,186,1.7)
  })
  art.beauty=one(3,()=>{
    fill(0,0,200,200,shade(0,0,93,176,['#aaaeb2','#679fb6','#0984b0']))
    dot(104,80,60,'#f0eee6');dot(104,80,54,'#81bdd0')
    for(let k=0;k<9;k++){
      c.save();c.translate(104,80);c.rotate(Math.PI*2*k/9)
      c.beginPath();c.ellipse(0,25,10,21,0,0,Math.PI*2)
      c.fillStyle=k%2?'#fbf9ef':'#ecf3ecb6';c.fill();c.restore()
    }
    dot(104,80,14,'#efb641')
    text('lilly',102,164,36,'#f4f4f4','Trebuchet MS',700,122,2.6)
  })
  const tile=(i,draw)=>crop(i*280,400,280,240,draw)
  art.news=tile(0,()=>{
    fill(0,0,280,240,'#252327')
    const col=['#1c4663','#6f291d','#9b2726','#517559','#473843','#dca77b','#de3e30']
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      const x=5+j*45,y=7+i*80
      fill(x,y,43,69,'#dad7cf');fill(x,y,43,13,col[(i+j*3)%7])
      for(let k=0;k<4;k++)fill(x+4+k*9,y+4,8,6,'#f6f6f5')
      fill(x+2,y+18,38,29,col[(i*7+j+3)%7])
      dot(x+20,y+28,7,'#c6a88b')
      for(let k=0;k<5;k++)fill(x+2,y+50+k*3,23+rand()*14,1,'#41393a')
    }
    grain(280,240,.1)
  })
  art.match=tile(1,()=>{
    fill(0,0,280,240,'#16161b')
    for(let i=0;i<21;i++)for(let j=0;j<6;j++){
      fill(j*47,i*12,45,10,i%3?'#252228':'#332e2c')
      fill(j*47+8,i*12+4,23+rand()*8,1.6,'#b3aea8')
    }
    dot(140,98,84,'#3d3938');dot(140,98,80,'#ebe6cf');dot(140,98,76,'#a32329')
    text('★',140,103,145,'#fff','Arial',900,151)
    text('KLADIONICA',140,208,25,'#e7e4db','Arial',700,237,2)
  })
  art.clock=tile(2,()=>{
    fill(0,0,280,240,'#141518')
    dot(96,114,88,shade(50,25,86,146,['#eee8ce','#cb9945','#6e5732','#e2ca81']))
    pen('M12 113Q100 88 156 50 M22 154Q100 121 182 89 M40 178Q121 162 180 129','#191819',9)
    text('365',196,167,95,'#211c1a','Arial','italic 900',149,1)
    text('365',196,160,94,'#fff6cf','Arial','italic 900',149,1)
  })
  art.frost=tile(3,()=>{
    fill(0,0,280,240,shade(0,0,280,210,['#dcf4fa','#8ec7c0','#168472']))
    for(let k=0;k<3;k++)dot(36+190*k,311,185,k%2?'#226759':'#368d78')
    text('BENU',140,80,48,'#107463','Arial',800,215,2)
    text('APOTEKA',140,176,26,'#fff','Arial',700,211,1.6)
    grain(280,240,.048)
  })
  art.gilt=tile(4,()=>{
    fill(0,0,280,240,shade(0,0,280,120,['#523f25','#dcb769','#876636','#ead895','#95682a']))
    grain(280,240,.11,true)
  })
  art.groove=tile(5,()=>{
    fill(0,0,280,240,'#3a3533')
    for(let i=0;i<280;i+=12){
      const t=i/280
      fill(i,0,10,240,shade(i,0,10,0,['#5c4130','#977456','#674837','#342518']))
      fill(i,0,11,240,'rgba(60,33,17,'+(t*.071+rand()*.25)+')')
    }
    grain(280,240,.14,true)
  })
  art.pijaca=tile(6,()=>{
    fill(0,0,280,240,shade(0,0,0,240,['#243e3a','#235345','#274c3c']))
    text('З Е Л Е Н А',140,62,49,'#efdfa6','Georgia',700,246)
    text('ПИЈАЦА',140,159,74,'#f4f4e4','Georgia',700,246)
    for(let y of [9,219])fill(12,y,256,4,'#d2c6a1')
    grain(280,240,.06)
  })
  art.tall=tile(7,()=>{
    fill(0,0,280,240,shade(0,0,100,240,['#393734','#4c4c51','#2f3231','#283136']))
    for(let i=0;i<15;i++)fill(0,i*17,280,3,'#9a979050')
    text('SECOND',140,126,63,'#f8ecd4','Arial',900,255,2)
    text('HAND',140,191,66,'#f8ecd4','Arial',900,205,1.7)
  })
  art.studio=tile(8,()=>{
    fill(0,0,280,240,shade(0,0,210,240,['#472e3e','#e2a1a4','#eda7a2','#bf7d63']))
    const colors=['#893d48','#9b312c','#d68d7f','#80223e','#5e2830']
    for(let x=0;x<5;x++){
      const y=25+x*12
      fill(38+x*42,y,31,215-y,shade(38+x*42,0,30,0,['#1a151a','#4c3e48','#211923']))
      fill(42+x*42,y-7,23,53,colors[x])
      fill(38+x*42,y+48,31,4,'#d9b48b')
    }
    text('ALEXANDAR',140,186,25,'#fff','Arial',700,240,3)
    grain(280,240,.055)
  })
  art.cake=tile(9,()=>{
    fill(0,0,280,240,shade(0,0,0,240,['#80353d','#5f2130']))
    text('BonBon',140,62,48,'#f6e3ca','Segoe Script, Georgia',700,250)
    for(let i=0;i<4;i++){
      const x=56+53*i
      fill(x-19,154,38,44,'#c78767');dot(x,150,24,['#d77f8b','#eddfbc','#9e6556','#dcb88f'][i])
      dot(x,124,8,'#d33d53')
    }
    grain(280,240,.06)
  })
}
export function decoratePane(o,art,plane,x,dx,sill,top,i,n){
  const type=o.local
  if(dx<.57)return
  function strip(y,h,material,color=white,gain=.14){
    plane(x+.022,y,.119,dx-.044,h,color,material,gain)
  }
  function poster(y,w,h,texture){
    const k=Math.min(1,(dx-.08)/w)
    plane(x+dx/2-w*k/2,y,.125,w*k,h*k,white,texture,.19)
  }
  if(type==='kiosk')strip(sill+.07,1.67,art.news)
  if(type==='bread'||type==='centar'||type==='smallBake'){
    strip(sill+.025,.84,art.bake)
    strip(sill+.868,.035,art.gilt)
    if(i===1)poster(1.56,.47,.47,art.bread)
  }
  if(type==='star'){
    if(i===n-1)poster(.6,1.2,1.32,art.match)
    strip(.37,.033,art.gilt)
  }
  if(type==='planet'&&i===0)poster(.21,1.19,.83,art.clock)
  if(type==='chemist'||type==='benu'||type==='drmax'){
    strip(sill+.044,.82,type==='benu'&&i===0?art.frost:art.panel,type==='benu'&&i===0?white:0xb3ceba)
    strip(1.086,.046,art.blank,0x318274)
    if(i===1)poster(1.6,.453,.527,type==='benu'?art.apoteka:art.cross)
  }
  if(type==='lilly'){
    strip(sill+.032,.932,i%2===1?art.beauty:art.lilly)
    if(i%2===0)poster(1.36,.49,.43,art.bluestar)
  }
  if(type==='admiral'){
    strip(.36,.022,art.gilt);strip(.44,.009,art.gilt)
    if(i%2===0)poster(1.11,1.263,.28,o.tag)
  }
  if(type==='beauty'&&i===0)poster(1.08,.57,.66,art.studio)
  if(type==='sweets'&&i===0)poster(.54,.68,.59,art.cake)
  if(type==='coffee'||type==='victor')strip(.924,.019,art.gilt)
  if(type==='fx'&&i===0)poster(.88,.863,.93,art.fx)
  if(type==='corner')strip(1.295,.037,art.trim,0xd2d0be)
}
export function extraDetails({s,o,plane,beam,box,face,art,left,right,w,h,fieldL,fieldR,top,door,d0,d1,hi}){
  const type=o.local,grey=0x66605b,aluminium=0xc5c7c0
  if(type==='second'){
    // The market gate spans the mapped gap, leaving it physically open.
    // Its lower profile, soffit and upper spandrel stay in both detail levels.
    const ox=right+.074,r=1.933,y=3.26,back=-.73
    function profile(i){
      const a=Math.PI*(1-i/16)
      return [ox+r+r*Math.cos(a),y+1.256*Math.sin(a)]
    }
    for(let j=0;j<16;j++){
      const [x1,v1]=profile(j),[x2,v2]=profile(j+1)
      const rim=j%3?0xb37c58:0x96583c
      face([x1,v1,.16],[x2,v2,.16],[x2,4.77,.16],[x1,4.77,.16],0xe3cab4,art.stone)
      face([x1,v1,.195],[x2,v2,.195],[x2,v2+.139,.195],[x1,v1+.139,.195],rim,art.brick)
      face([x2,v2,.16],[x1,v1,.16],[x1,v1,back],[x2,v2,back],0xc3a890,art.stone)
      face([x2,v2,back],[x1,v1,back],[x1,4.77,back],[x2,4.77,back],0xd0b6a2,art.stone)
    }
    beam(ox,4.768,back,r*2,.143,.979,0x864938)
    beam(ox+.286,4.814,-.2,r*2-.572,.677,.475,0x393b34)
    plane(ox+.315,4.831,.289,r*2-.63,.646,white,art.pijaca,.32)
    for(const u of [ox-.13,ox+2*r-.036])beam(u,.003,-.167,.197,4.805,.421,0xd6c4aa,art.stone)
    // Cool grey shop house with a glazed, lettered upper level.
    beam(left,h,.093,w,3.459,.376,0x93928e,art.panel)
    beam(left,6.784,.109,w,.152,.496,0x9e4230)
    const step=(w-.53)/5
    for(let i=0;i<5;i++){
      const x=left+.265+i*step
      plane(x,3.909,.48,step-.062,2.265,0xc2c6c9,art.glaze)
      if(hi)box(x-.055,3.909,.47,.049,2.265,.055,aluminium)
      if(i===2)plane(x+.06,3.933,.497,step-.18,2.226,white,art.tall,.38)
    }
    beam(left,3.69,.392,w,.162,.291,0xb3b0a4)
    if(hi)box(left,6.121,.411,w,.11,.231,grey)
  }
  if(type==='chemist'){
    // The adjoining shell has a grey roof and a narrow pink gable.
    const pink=0xe5b5ad,b=6.682
    for(const x of [left,right-.19])beam(x,.004,.123,.19,b,.185,pink,art.plaster)
    beam(left,b-.31,.003,w,.35,.323,pink,art.stone)
    face([left,b-.085,.227],[right,b-.085,.227],[0,b+1.172,.227],[0,b+1.172,.227],pink,art.plaster)
    for(const x of [left,right]){
      const x0=Math.min(x,0),x1=Math.max(x,0)
      const y0=x===left?b-.068:b+1.039,y1=x===left?b+1.039:b-.068
      face([x0,y0,.29],[x1,y1,.29],[x1,y1+.153,.29],[x0,y0+.153,.29],0x923529,art.trim)
    }
    plane(-.402,4.92,.292,.804,.804,white,art.cross,.975)
  }
  if(type==='benu'){
    beam(left,h-.063,.15,w,.074,.155,0x007b66)
    for(const x of [left+.11,right-.698])plane(x,top+.036,.246,.571,.564,white,art.apoteka,.52)
  }
  if(type==='admiral'||type==='corner'){
    beam(left,h-.059,.057,w,.064,.347,black)
    if(type==='admiral')beam(left,h-.101,.356,w,.041,.046,0xe8b144,art.blank,.63)
    if(type==='corner')beam(left,top-.242,.089,w,.046,.091,0x252625)
  }
  if(type==='lilly'){
    plane(left+.039,top+.016,.24,.686,.639,white,art.apoteka,.67)
    plane(right-.742,top+.016,.24,.686,.639,white,art.apoteka,.67)
    plane(-3.46,top+.012,.24,1.876,.653,white,art.bluestar,.5)
  }
  if(type==='planet'){
    for(const side of [-1,1]){
      const x=side*w*.24
      plane(x-2.91,top+.039,.242,.71,.55,white,art.orbit,.35)
      plane(x-1.936,top+.009,.248,4.9,.592,white,o.tag,.41)
    }
  }
  if(type==='blue'){
    box(-.509,h+.201,.02,1.02,.997,.192,0x1b2752)
    plane(-.462,h+.235,.222,.924,.892,white,art.orbit,.32)
    plane(-.49,h+.264,.234,.98,.19,white,o.tag,.668)
  }
  if(type==='opposite'||type==='coffee'||type==='sweets'){
    for(const x of [left+.009,right-.191])beam(x,.034,.151,.182,h-.082,.054,0xcab299,art.groove)
    if(type==='opposite')plane(right-.628,.56,.163,.393,1.414,0xb34941,art.panel)
    if(hi)plane(left+.05,top-.036,.225,w-.1,.028,white,art.gilt,.36)
  }
  if(type==='victor'){
    // Wall-mounted half-parasols with a blue valance on the Victor Club side.
    for(const centre of [w*-.272,w*.272]){
      const x0=centre-1.93,x1=centre+1.93,apex=[centre,2.826,.221],z=1.846,bottom=2.341
      const pts=[[x0,bottom,.22],[x0,bottom,1.25],[x0+.589,bottom,z],[x1-.589,bottom,z],[x1,bottom,1.25],[x1,bottom,.22]]
      for(let i=0;i<pts.length-1;i++){
        const a=pts[i],b=pts[i+1],color=[0x204379,0x2a5a93,0x24568f,0x23558e,0x1a4271][i]
        const low=([x,y,d])=>[x,y-.156,d]
        face(a,b,apex,apex,color,art.canvas)
        face(b,a,apex,apex,0x1a374e,art.canvas)
        face(low(a),low(b),b,a,0x194988,art.canvas)
        if(i===2)plane(centre-.497,bottom-.149,z+.007,.994,.137,white,o.tag,.15)
      }
      if(hi)box(centre-.029,2.302,.173,.058,.056,z-.17,0x324254)
    }
  }
  if(type==='florist'&&hi){
    for(const x of [fieldL,fieldR-.182]){
      box(x,.03,.177,.182,1.941,.152,0xe6b935,art.panel)
      for(let k=0;k<4;k++)plane(x+.004,.129+k*.53,.338,.174,.174,white,art.petals,.22)
    }
  }
  if(type==='mall'){
    // High dark-blue letter band over dark glazing. Stock cards at either end.
    for(let side of [-1,1]){
      const x=side*w*.347
      plane(x-.248,1.347,.134,.496,.269,0xf3d03c,art.trim,.16)
      plane(x-.19,1.41,.143,.38,.129,0xfde766,art.trim,.1)
      if(hi)box(x-.157,1.59,.109,.008,.869,.012,grey)
    }
    plane(fieldL,top-.189,.114,fieldR-fieldL,.132,0x303856,art.aluminium)
  }
  if(type==='entry'){
    const u=d0-.137
    for(let x of [u,d1+.018])beam(x,.021,.131,.119,top-.041,.099,0xa18e79,art.mullion)
    beam(u-.22,top-.09,.043,d1-d0+.746,.092,.507,0x404553)
    if(hi)plane(u,top-.075,.556,d1-d0+.259,.016,0xffeec2,art.blank,.85)
  }
  if(type==='mobile')plane(door-.302,1.742,.097,.604,.129,white,o.tag,.49)
  if(type==='oven'&&hi){
    for(const k of [-1,1]){
      const x=door+k*1.39
      plane(x-.177,1.366,.236,.354,.297,0xc7371b,art.trim,.38)
      plane(x-.153,1.387,.242,.306,.251,white,art.bread,.73)
    }
  }
}
