import {corner19} from './pocerska19.js'
import {windowRooms27,paneRooms27,roomVertex27} from './roomView27.js'
import {shade19,dress19} from './street19.js'
import setback11 from './setback11.json'
import * as T from 'three'
import {shared} from './graphics.js'
import {plasterFinish} from './architecture-finish.js'
import {identified} from './residential6.js'
import {bayHouse} from './villa7.js'
import {cottage,roofLight,roller,porchAtlas,porchTraits,cornice} from './porch6.js'
import houseProfile from './house-profile.json'
import {buildPublic,publicSite,publicAtlas} from './architecture-public.js'
import {site19,balcony19,porch19,shutters19,compoundRoof,dwelling,homeWindow,hedge,yardGate,workshop} from './architecture-homes.js'
import {site20,opening20,casement20,entrance20,infill20,tightFinish20} from './home20.js'
import {fabric20,lukina20,popBay20} from './poplukina20.js'
import {hilandar20} from './hilandar20.js'
import {blockPlan,apartment,blockRoof} from './architecture-blocks.js'
import {buildInn,buildWorks,worksSite,worksAtlas} from './architecture-works.js'
import clayImage from '../assets/facade_roof_tiles_diff.jpg'
import clayNormal from '../assets/facade_roof_tiles_nor_gl.jpg'

// Poly Haven, CC0. White Plaster Rough 01 by Rob Tuytel and Roof Tiles by
// Stephan Seeliger. All remaining textures below are generated locally.
// https://polyhaven.com/a/white_plaster_rough_01  https://polyhaven.com/a/roof_tiles

const { sin, cos, abs, min, max, sqrt, hypot, floor, round, PI } = Math
const choose = (rnd, a) => a[floor(rnd() * a.length)]
const clamp = (x, a, b) => max(a, min(b, x))
function hash(label) {
  let n = 2166136261
  for (let i = 0; i < label.length; i++) n = Math.imul(n ^ label.charCodeAt(i), 16777619)
  return n >>> 0
}
function sequence(n) {
  return () => {
    n = (n + 0x6d2b79f5) | 0
    let i = Math.imul(n ^ n >>> 15, 1 | n)
    i ^= i + Math.imul(i ^ i >>> 7, 61 | i)
    return ((i ^ i >>> 14) >>> 0) / 4294967296
  }
}

const storefronts = [
  ['ПЕКАРА', 'СВЕЖЕ ПЕЦИВО', '#8d2f22', '#f3c780'],
  ['APOTEKA', 'LEKOVI   •   NEGA', '#0a674b', '#baefda'],
  ['Кафана', 'ДОМАЋА КУХИЊА', '#2a3b3b', '#f2dcaf'],
  ['KNJIŽARA', 'KNJIGE   /   ŠKOLSKI PRIBOR', '#21476c', '#eae4d5'],
  ['PICERIJA', 'PIZZA   •   PASTA', '#302e2a', '#edd9c5'],
  ['ЦВЕЋАРА', 'ЦВЕЋЕ И ПОКЛОНИ', '#426347', '#eedbcc'],
  ['BOUTIQUE', 'SVILAJNAC', '#313439', '#f2ece5'],
  ['ОПТИКА', 'ОКВИРИ   •   СТАКЛА', '#005582', '#def1ff'],
  ['CAFFÈ', 'ESPRESSO   •   BAR', '#49352c', '#d3bd8d'],
  ['Маркет', 'ИЗ КОМШИЛУКА', '#ad3520', '#f5e6da'],
  ['SERVIS', 'RAČUNARI   /   MOBILNI TELEFONI', '#23282b', '#4bd3e2'],
  ['ПОСЛАСТИЧАРНИЦА', 'КОЛАЧИ   •   СЛАДОЛЕД', '#895459', '#edcfbc'],
  ['ФРИЗЕР', 'МУШКИ И ЖЕНСКИ САЛОН', '#252629', '#ded2b4'],
  ['MENJAČNICA', 'EUR   /   CHF   /   USD', '#163752', '#f4bf50'],
  ['Фото', 'ФОТО   •   ВИДЕО', '#273746', '#c1e4eb'],
  ['СВИЛАЈНАЦ', '', '#4a5148', '#f1dcb0']
]

function makeAtlas() {
  const a = document.createElement('canvas')
  a.width = 2048
  a.height = 3584
  const ctx = a.getContext('2d', {willReadFrequently:true}), rects = {}
  const rnd = sequence(351040), pick = arr => choose(rnd, arr)
  const fill = (color, x, y, w, h) => {ctx.fillStyle = color; ctx.fillRect(x,y,w,h)}
  function gradient(c1,c2,x,y,xx,yy) {
    const g = ctx.createLinearGradient(x,y,xx,yy)
    g.addColorStop(0,c1); g.addColorStop(1,c2)
    return g
  }
  const fade = (c1,c2,y,h) => gradient(c1,c2,0,y,0,y+h)
  function path(color, pts) {
    ctx.beginPath()
    for (let i=0;i<pts.length;i+=2) ctx.lineTo(pts[i],pts[i+1])
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }
  function text(s,x,y,w,h,color,font='Arial',style='bold') {
    ctx.fillStyle=color
    ctx.font=style+' '+h+'px '+font
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(s,x,y,w)
  }
  function paint(id,x,y,w,h,fn) {
    rects[id]=[(x+3)/a.width,1-(y+h-3)/a.height,(x+w-3)/a.width,1-(y+3)/a.height]
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    fn(w,h)
    ctx.restore()
  }
  // Alpha is window openness for the reflective clearcoat. Other surfaces
  // stay matte. The atlas never participates in alpha sorting or blending.
  function glass(w,h,variant) {
    fill(fade(['#1e2425','#222628','#1d252a','#202224'][variant%4],'#524b41',0,h),0,0,w,h)
    for(let x=0;x<w;x+=14) fill('rgba(18,19,18,'+(rnd()*.12)+')',x,0,14,h)
    fill(fade('#6d869065','#7399ba17',0,h),0,0,w,h)
    ctx.save()
    ctx.globalCompositeOperation='destination-out'
    fill('rgba(0,0,0,0.76)',0,0,w,h)
    ctx.restore()
    if(variant%5===1){
      fill('#1f212023',30,60,w*.45,h*.56)
      fill('#ffc0788d',w*.47,0,2,70)
      path('#efc393d9',[w*.48-16,78,w*.48-9,60,w*.48+9,60,w*.48+16,78])
      fill('#fff7cf',w*.48-6,76,12,3)
    }
  }
  function slat(color,x,y,w,h){
    fill('#1b1714a6',x-3,y+1,w+8,h+4)
    fill(color,x,y,w,h)
    fill(gradient('#00000050','#ffffff1c',x,y,x+w,y),x,y,w,h)
    fill('#ffffff80',x,y,w,1.2)
    fill('#1513107f',x,y+h-2,w,2)
  }
  // Secondary glazing, indoor objects and occupied sills are drawn once
  // into the existing cells. Their coverage leaves room for the view probe.
  function interiorRoom(w,h,type){
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    const x=[61,134,127,91,37,114][type%6],y=h*.444
    fill('#090d0ec7',x-5,y-32,94,122)
    fill(fade('#626765','#454344',y-30,76),x-2,y-30,88,78)
    fill('#1c2424',x+41,y-31,4,82)
    fill('#1c2424',x-2,y+19,88,3)
    fill('#272620',x-6,y+52,96,3)
    fill(fade('#191817d2','#13131500',y+55,32),x-6,y+56,96,32)
    const shelf=x>83?25:141
    if(type%3===1){
      for(let j=0;j<3;j++){
        fill('#594835',shelf,y-12+j*36,92,5)
        for(let k=0;k<8;k++){
          const high=11+((13*j+7*k)%20)
          fill(['#53606b','#704134','#b2a17c','#7f695a'][(k+type+j)%4],shelf+4+7*k,y-12+36*j-high,6,high)
        }
      }
    }else{
      fill('#0c0b0f',shelf,y-26,63,69)
      fill('#60554c',shelf+4,y-22,55,61)
      fill('#344347',shelf+8,y-17,47,51)
      path('#5b5751',[shelf+8,y+10,shelf+25,y-4,shelf+41,y+20,shelf+55,y+16,shelf+55,y+34,shelf+8,y+34])
    }
    fill(fade('#11141582','#080a0fb8',0,h),0,0,w,h)
    // The glazier's recess and the reflected sky are in the existing RGB
    // channels. source-atop preserves the pane's transmissive alpha for dusk.
    fill(fade('#a1bdca47','#a1bdca00',0,h*.59),0,0,w,h*.59)
    const streak=sequence(348291+type)
    for(let i=0;i<8;i++){
      const lx=18+streak()*(w-36),len=h*(.11+.48*streak())
      fill(fade('#1e20243f','#14181500',15,len),lx,15,1.2+streak()*2,len)
    }
    fill(fade('#d4c5a300','#d8ccb52a',h-58,42),0,h-58,w,42)
    fill(gradient('#07090900','#0d1214a6',w-32,0,w-9,0),w-32,0,23,h)
    ctx.restore()
  }
  function rebatedBar(x,h,finish){
    // A recessed rubber gasket, warm bevel, and an offset shadow inside
    // the reveal. Shared by the rectangular and arched window cells.
    fill(gradient('#110f0db6','#1b191500',x+5,0,x+26,0),x+5,0,21,h)
    fill('#201f1dec',x-7,0,15,h)
    slat(finish,x-5,0,11,h)
    fill('#fff9ea9e',x-5,0,1.65,h)
    fill('#362f2c8d',x+4,0,1.9,h)
  }
  function plantPot(x,y,variant){
    const prng=sequence(7702+variant)
    const green=['#273528','#42522b','#50713d','#739249','#9aa555']
    for(let k=0;k<22;k++){
      const px=x+prng()*78-39,py=y-12-prng()*(variant%2?59:41)
      ctx.beginPath()
      ctx.moveTo(x,y+4);ctx.quadraticCurveTo(x+(px-x)*.52,py-2,px,py+5)
      ctx.lineWidth=1.1;ctx.strokeStyle=green[k%4];ctx.stroke()
      ctx.save();ctx.translate(px,py);ctx.rotate((px-x)*.042)
      ctx.fillStyle=green[k%4];ctx.beginPath()
      ctx.ellipse(0,1,3+prng()*4,6+prng()*9,0,0,PI*2);ctx.fill()
      ctx.fillStyle=green[k%4+1];ctx.beginPath()
      ctx.ellipse(0,1,4,10,0,PI*.5,PI*1.5);ctx.fill()
      if(variant%3===0&&k%4===1){
        for(let j=0;j<5;j++){
          ctx.beginPath();ctx.ellipse(cos(j*1.257)*4,-4+sin(j*1.257)*4,3.6,3.1,0,0,2*PI)
          ctx.fillStyle=['#6e222b','#a73743','#c5535e'][j%3];ctx.fill()
        }
        fill('#deb679',-1,-5.5,2.5,3)
      }
      ctx.restore()
    }
    const glaze=gradient(variant%2?'#7c7864':'#864b38',variant%2?'#d3c3ac':'#ce805f',x-20,0,x+19,0)
    glaze.addColorStop(.33,variant%2?'#e7dccb':'#d18a61')
    glaze.addColorStop(.85,variant%2?'#a59b8c':'#744232')
    path(glaze,[x-19,y,x+19,y,x+15,y+25,x-15,y+25])
    fill('#332219ad',x-19,y+4,38,3)
    fill(glaze,x-21,y,42,5);fill('#ffe0bf9e',x-20,y,37,1.2)
    fill('#3a2c22',x-18,y+25,36,2.4)
  }
  function windowPane(w,h,type,v){
    const trim = ['#cfb993','#dacfb5','#dedbd2','#e1dfd3','#ad8161','#614638'][type*2+(v===1?1:0)]
    const arch=type===0
    const frame=(inset)=>{
      ctx.beginPath()
      if(arch){
        ctx.moveTo(inset,h-inset)
        ctx.lineTo(inset,74)
        ctx.bezierCurveTo(inset,inset-12,w-inset,inset-12,w-inset,74)
        ctx.lineTo(w-inset,h-inset)
        ctx.closePath()
      }else ctx.rect(inset,inset,w-inset*2,h-inset*2)
    }
    fill(fade('#817261','#d9cbac',0,h),0,0,w,h)
    frame(6);ctx.fillStyle='#514339';ctx.fill()
    frame(9);ctx.fillStyle=trim;ctx.fill()
    frame(16);ctx.fillStyle='#201d1b';ctx.fill()
    ctx.save()
    frame(19);ctx.clip()
    glass(w,h,v+type)
    interiorRoom(w,h,v+type*4)
    if(v===0||v===2){
      for(let i=0;i<2;i++){
        ctx.save()
        if(i) {ctx.translate(w,0);ctx.scale(-1,1)}
        const end=v===2?57:86
        for(let k=0;k<end;k+=2) {
          const b=212+round(14*sin(k*.28)+20*rnd())
          const color='rgba('+b+','+(b-5)+','+(b-13)+','+(.35+.25*rnd())+')'
          path(color,[k,0,k+2,0,k*.62+9,196,k*.78+7,h,k*.78+5,h,k*.62+7,196])
        }
        ctx.restore()
      }
    }
    if(v===3||v===1&&type!==0){
      let bottom=v===3 ? 227 : 87
      for(let y=0;y<bottom;y+=8){
        fill(fade('#a99d88','#c9bda8',y,8),0,y,w,7.8)
        fill('#544834',0,y+7,w,1.15)
      }
      fill(fade('#151b1f9a','#12151200',bottom,24),0,bottom,w,24)
    }
    if(v===0 && type!==1){
      // Keep the unrelated shop and sign cells on the same seed sequence.
      for(let k=0;k<27*3;k++)rnd()
      plantPot(85,272,type+1)
    }
    const x=type===1?152:122
    rebatedBar(x+5,h,trim)
    if(type!==1||v===2)slat(trim,0,79,w,11)
    if(arch){
      path(trim,[124,85,31,20,34,15,131,83])
      path(trim,[129,85,224,20,219,15,123,80])
    }
    fill(fade('#13131294','#17131000',0,65),0,0,w,65)
    fill(gradient('#180e0990','#11090300',18,0,49,0),18,0,31,h)
    ctx.restore()
    fill('#211d17',x+3,173,5,23);fill('#d0baa0',x+1,172,6,21)
    fill(fade('#50463e','#dbd2ba',h-17,8),0,h-17,w,8)
    fill('#ece2cb',0,h-10,w,4)
    fill('#655447',0,h-6,w,5)
    for(const u of [25,w-36]){
      fill('#f6f1d6b0',u, h-24,12,3)
      fill('#574e46',u,h-25,12,2)
    }
  }
  for(let i=0;i<12;i++)paint('w'+i,(i%8)*256,floor(i/8)*320,256,320,(w,h)=>windowPane(w,h,floor(i/4),i%4))
  for(let i=0;i<4;i++)paint('d'+i,1024+i*256,320,256,320,(w,h)=>{
    const frame=['#5b3c2c','#815639','#ddd8c8','#313233'][i]
    fill('#27221d',0,0,w,h)
    fill(frame,7,6,w-14,h-10)
    if(i>1) {
      ctx.save()
      ctx.beginPath();ctx.rect(18,14,w-36,h-55);ctx.clip()
      glass(w,h,i)
      ctx.restore()
      slat(frame,0,57,w,9);slat(frame,122,58,13,h-57)
      fill('#e7ddc7',40,113,60,60)
      text('ОТВОРЕНО',70,127,50,10,'#39404b')
      text('•',70,146,48,13,'#55554e')
      fill('#434241',53,157,34,1)
    } else {
      fill(fade('#291f1a','#40322b',12,109),18,15,w-36,107)
      for(let j=0;j<3;j++){
        fill(fade('#586164','#363b3d',24,91),23+j*72,20,65,96)
        slat(frame,22+j*72,125,65,175)
        fill('#38251f',30+j*72,132,50,157)
        fill(frame,35+j*72,136,41,149)
        for(let k=0;k<27;k++)fill('rgba(20,13,10,'+(rnd()*.18)+')',36+j*72+38*rnd(),137,1.8,144)
      }
    }
    const x=i>1?137:211
    slat('#e2d3a7',x,159,8,39);slat('#f3e6b4',x,156,18,7)
    fill('#191e1b',0,h-12,w,6)
  })
  for(let i=0;i<8;i++) paint('display'+i,i%4*512,640+floor(i/4)*320,512,320,(w,h)=>{
    glass(w,h,i)
    const frame=['#353536','#f0e8dd','#484345','#735647'][i%4]
    fill(fade('#070f15a6','#0e151b00',0,74),0,0,w,75)
    if(i===0||i===3){
      for(let x=45;x<w;x+=113){
        let hh=58+rnd()*48
        fill('#2d2c2b',x,0,2,hh)
        path('#afa38c',[x-18,hh+3,x-7,hh-13,x+7,hh-13,x+18,hh+3])
        fill('#ffe6a9',x-11,hh,22,4)
      }
      for(let k=0;k<4;k++){
        const x=50+k*122
        fill('#774c36',x-3,229,82,8)
        fill('#463833',x+35,236,9,55)
        fill('#493632',x+9,258,29,29)
        fill('#e7d6ae75',x+19,211,6,18)
      }
    }else if(i===4){
      // Formalwear behind the glass. The room behind the display remains dark.
      fill('#40352e',7,73,w-14,3)
      for(let k=0;k<8;k++){
        const x=36+62*k,y=76+rnd()*7
        const coat=pick(['#ab8e79bd','#626873cd','#aa6765ba','#8d7a63b5','#cebba6bd'])
        fill('#756c61',x-1,y-8,2,26)
        path(coat,[x-21,y+21,x,y+6,x+21,y+21,x+29,y+92,x+18,y+98,x+14,y+56,x+18,y+133,x-18,y+133,x-14,y+56,x-18,y+98,x-29,y+92])
        fill('#f1d6bd5e',x-2,y+24,3,85)
      }
      fill('#96755e',0,230,w,8)
    }else if(i===5) {
      // Deep setback with pottery, greenery and shelving.
      for(let k=0;k<10;k++){
        const x=29+k*51,y=226+36*rnd()
        fill('#795341',x-19,y-16,35,53)
        for(let n=0;n<26;n++){
          const dy=15+rnd()*133,dx=rnd()*86-43
          path(pick(['#65774595','#49613ca9','#779058a8','#98a874b4']),[x,y,x+dx-12,y-dy+12,x+dx+3,y-dy-7,x+dx+9,y-dy+11])
        }
      }
    }else if(i===6){
      for(let x=31;x<w;x+=106){
        const y=61+73*rnd()
        fill('#dcba8779',x,0,1,y)
        fill('#ffe6a4ce',x-6,y,13,11)
      }
      for(let x=0;x<w;x+=22)fill('#ccbfa52e',x,104,8,180)
      fill('#604a3dbf',0,238,w,48)
    }else{
      for(let j=0;j<3;j++)fill('#ffe5b3b0',40+j*159,44,104,4)
      for(let j=0;j<4;j++) {
        const y=259-j*38
        fill('#474339bf',6,y,w-12,6);fill('#bba47f75',6,y+2,w-12,2)
        for(let x=20;x<w-18;){
          let count=2+floor(rnd()*6),size=5+rnd()*14,hh=10+rnd()*22
          const color=pick(['#d8d19d85','#a94429ac','#cd9a5896','#9b9d8679','#dfd7d5ad','#24626cad'])
          for(let k=0;k<count;k++){fill(color,x,y-hh,size,hh);fill('#fff9db55',x,y-hh*.75,size,2);x+=size+1}
          x+=3
        }
      }
    }
    fill('#e7ece746',0,139,w,5)
    fill('#e7ece732',0,149,w,1)
    if(i===1){
      fill('#f3eada',82,100,89,112)
      fill('#b13424',86,104,81,47)
      text('AKCIJA',126,128,68,21,'#fffbe1')
      text('−20%',126,174,66,26,'#9a2d20')
      for(let y=193;y<205;y+=3)fill('#353536',100,y,52,1)
    }
    if(i===0){
      fill('#f4e7ce',334,111,67,104)
      text('MENI',367,125,49,11,'#45413d','Georgia')
      for(let k=0;k<14;k++)fill('#504a45ad',342,136+5*k,35+rnd()*16,1.4)
    }
    for(let x of [4,248,500])slat(frame,x,0,9,h)
    slat(frame,0,61,w,8);slat(frame,0,0,w,9);slat(frame,0,283,w,37)
  })
  function signage(w,h,name,sub,bg,ink,i) {
    fill(bg,0,0,w,h)
    fill(fade('#faf8df20','#00000032',0,h),0,0,w,h)
    const classic=[2,4,5,6,8,11,15].includes(i)
    if(classic) {
      ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.strokeRect(10,9,w-20,h-18)
    } else {
      fill(ink,5,h-12,w-10,5)
    }
    if(i===1) {
      fill('#e5fff4',37,36,46,16);fill('#e5fff4',52,21,16,46)
    }
    const x=i===1?w*.56:w*.5,y=sub?43:h*.53
    const style=i===2||i===4?'italic bold':'bold'
    for(let s=1;s>=0;s--)text(name,x+2*s,y+3*s,i===1?344:w-52,classic?52:56,s?'#10151780':ink,classic?'Georgia':'Arial',style)
    if(sub)text(sub,x,79,w-56,15,ink)
  }
  storefronts.forEach(([name,sub,bg,ink],i)=>paint('sign'+i,i%4*512,1280+floor(i/4)*104,512,104,(w,h)=>signage(w,h,name,sub,bg,ink,i)))
  for(let i=0;i<4;i++)paint('awning'+i,i*256,1696,256,160,(w,h)=>{
    fill(['#812f25','#284f47','#e2c6a0','#343d4c'][i],0,0,w,h)
    if(i<2)for(let j=0;j<5;j++)fill('#f4e7cd',8+j*51,0,24,h)
    for(let x=0;x<w;x+=32)fill('#211b1f29',x,0,1.6,h)
    fill(fade('#15131969','#ffffff07',0,h),0,0,w,h)
    fill('#fff1da',0,h-13,w,5)
  })
  paint('garage',1024,1696,512,304,(w,h)=>{
    fill('#222526',0,0,w,h)
    for(let y=6;y<h-1;y+=17)slat('#9a9a94',9,y,w-18,16)
    fill(fade('#1116198f','#171d2100',0,66),0,0,w,66)
    slat('#333533',225,233,62,10)
  })
  paint('fan',1536,1696,256,160,(w,h)=>{
    fill('#d8d5cb',0,0,w,h)
    for(let r=68;r>4;r-=3){
      ctx.fillStyle=r%2?'#989790':'#3a4040'
      ctx.beginPath();ctx.arc(89,80,r,0,PI*2);ctx.fill()
    }
    fill('#c8bfa6',163,9,2,141);fill('#485763',184,24,47,7)
    for(let k=0;k<9;k++)fill('#887f71',189,71+k*7,40,2)
  })
  paint('shutter',1792,1696,256,160,(w,h)=>{
    fill('#4c392c',0,0,w,h)
    for(let y=5;y<h;y+=8)slat('#81674f',9,y,w-18,7)
  })
  // Faience and cut stone. The retail galleries have bonded masonry
  // around the curved piers and a pale stone veneer over the balustrades.
  paint('ceramic',0,1856,128,144,(w,h)=>{
    fill('#98928e',0,0,w,h)
    for(let x=0;x<w;x+=24)for(let y=0;y<h;y+=24){
      fill(pick(['#fbebe1','#e9dcd0','#f7ede6','#e9d8c9','#f6e8d9']),x+.5,y+.5,23.2,23.2)
      fill('#564e490f',x+1,y+1,22,3)
    }
  })
  paint('limestone',128,1856,272,144,(w,h)=>{
    fill(fade('#ede9e1','#d7d2c8',0,h),0,0,w,h)
    for(let k=0;k<740;k++){
      fill(pick(['#d9cfc32a','#aeaaa120','#827e7415','#ffffff1c']),rnd()*w,rnd()*h,2+rnd(),1+rnd()*14)
    }
    for(let y=0;y<h;y+=27.4)fill('#64554a51',0,y,w,.62)
    for(let x=5;x<w;x+=42.1)fill('#64554a63',x,0,.64,h)
    fill(fade('#51463432','#63594100',0,14),0,0,w,14)
  })
  for(let i=0;i<7;i++){
    const x=i<2?400+i*312:512+(i-2)*307,y=i<2?1856:2200
    paint('chain'+i,x,y,307,i<2?144:104,(w,h)=>{
      const bg=['#164588','#842c29','#167766','#c62276','#1d7dc9','#1c1c1e','#194a9b'][i]
      fill(bg,0,0,w,h)
      const stroke=(x,y,w,h)=>{ctx.strokeStyle='#f3efe166';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h)}
      stroke(5,5,w-10,h-10)
      if(i===0){
        ctx.beginPath();ctx.ellipse(w*.5,h*.5,107,64,0,0,PI*2)
        ctx.fillStyle='#ffdb22';ctx.fill()
        ctx.strokeStyle='#bd2420';ctx.lineWidth=4;ctx.stroke()
        text('LIDL',w*.5,h*.52,174,73,'#184894','Arial Black')
        text('i',w*.425,h*.5,43,65,'#d93121','Arial Black','italic bold')
      }else if(i===1){
        text('ALI',w*.5,h*.415,242,84,'#faf0c9','Georgia')
        text('S H O P P I N G   C E N T A R',w*.5,h*.799,259,18,'#fffffa')
      }else if(i===2){
        text('SOpharmacy',w*.5,h*.51,262,43,'#ffffff')
        fill('#f6f5da',13,h-12,w-26,2.3)
      }else if(i===3){
        text('Tehnomedia',w*.5,h*.52,269,47,'#ffffff','Arial','bold italic')
        fill('#f18bab',30,h-21,w-60,4)
      }else if(i===4){
        fill(gradient('#2276ce','#c43272',w*.41,0,w*.9,0),w*.41,1,w*.59,h-2)
        text('pepco',w*.5,h*.438,241,59,'#ffffff','Arial','normal')
      }else if(i===5)text('Sinsay',w*.5,h*.51,251,71,'#ffffff')
      else{
        text('DTL',w*.265,h*.508,116,53,'#ffffff')
        text('LEON',w*.698,h*.508,129,51,'#ffe4c6')
        fill('#d53631',28,h-18,w-56,4)
      }
      fill(fade('#ffffff26','#05071b17',0,h),0,0,w,h)
    })
  }

  for(let i=0;i<2;i++)paint('rail'+i,1536,1856+i*112,512,112,(w,h)=>{
    fill(fade(i?'#424849':'#76746e',i?'#707b80':'#d4c6ae',0,h),0,0,w,h)
    for(let x=3;x<w;x+=25){fill('#17162463',x+5,0,6,h);fill('#ede3cc',x,0,4,h)}
    fill('#ffd4a970',0,15,w,3)
  })
  paint('produce',0,2200,512,104,(w,h)=>{
    const r=sequence(38671)
    fill('#22271d',0,0,w,h)
    ctx.scale(1,h/64)
    for(let k=0;k<8;k++){
      const base=['#bf3a20','#87ab39','#dc8835','#ab3131','#dda62a','#82a32e','#753d60','#598445'][k]
      const left=k*64
      fill('#9b8360',left+1,1,62,62)
      fill('#342c22',left+3,3,58,58)
      for(let j=0;j<6;j++)for(let i=0;i<6;i++){
        const x=left+8.4+i*9.3+r()*3-1.5,y=8.4+j*9.3+r()*3-1.5
        ctx.beginPath();ctx.arc(x+1,y+1,5.37,0,PI*2);ctx.fillStyle='#241e18';ctx.fill()
        ctx.beginPath();ctx.arc(x,y,4+r()*1.35,0,PI*2);ctx.fillStyle=base;ctx.fill()
        ctx.fillStyle=fade('#ffffff44','#1b1e0e7d',y-4,8);ctx.fill()
        fill('#fff9cf7a',x-2,y-2,1.7,1.6)
        fill('#2b521d',x+.6,y,1.7,1.7)
      }
    }
  })
  // Two details specific to the central streets, packed into the atlas gutter.
  paint('evropa',0,2000,1024,93,(w,h)=>{
    fill(fade('#38414b','#171d26',0,h),0,0,w,h)
    for(let x=4;x<w;x+=19)fill('#8793a024',x,3,2,h-6)
    text('TRŽNI',200,29,232,31,'#f7f4e9')
    text('CENTAR',200,64,244,32,'#f7f4e9')
    text('E V R O P A',633,51,594,63,'#080f18')
    text('E V R O P A',630,48,594,63,'#8dbeee')
  })
  paint('awning4',1024,2000,448,93,(w,h)=>{
    fill(fade('#14365f','#3169ae',0,h),0,0,w,h)
    for(let x=8;x<w;x+=31)fill('#ffffff1a',x,0,2,h)
    fill('#e7ebea',0,h-12,w,4)
  })
  // Extra windows mix timber, older steel frames and new PVC. The same
  // geometry accepts widely different occupied interiors and roller blinds.
  for(let i=0;i<8;i++)paint('w'+(12+i),i*256,2304,256,256,(w,h)=>{
    const joinery=['#eee8da','#754939','#dcdcd8','#494744','#efebe3','#b78c64','#dbd8cf','#765341'][i]
    fill(fade('#38342d','#cbc8bb',0,h),0,0,w,h)
    ctx.save()
    ctx.beginPath();ctx.rect(10,10,w-20,h-20);ctx.clip()
    glass(w,h,i+2)
    interiorRoom(w,h,i)
    fill(fade('#0817214d','#0a0c11ad',11,h),0,0,w,h)
    if(i!==6)for(let side=0;side<2;side++){
      ctx.save()
      if(side){ctx.translate(w,0);ctx.scale(-1,1)}
      const width=31+(i+3*side)%4*18,opened=(i+side)%2===0
      for(let k=0;k<width;k+=2){
        const b=round(180+29*cos(k*.34)+14*rnd()+18*cos(k*.9)),a=.42+.18*cos(k*.34)
        const mid=opened?.67:1
        path('rgba('+b+','+(b-3)+','+(b-6)+','+a+')',[k,0,k+2,0,(k+2)*mid,166,k+12,h,k+8,h,k*mid,166])
      }
      ctx.restore()
    }
    if(i%3===0){
      const u=i===0?57:182
      for(let k=0;k<50*3;k++)rnd()
      plantPot(u,211,i)
    }
    const divisions=[[111],[92,166],[82],[127],[103],[116],[125],[83,165]][i]
      for(let x of divisions)rebatedBar(x,h,joinery)
    if(i===1||i===5||i===7)slat(joinery,4,61,w-8,9)
    // Small latch and strike plate, common to painted timber and PVC.
    const latch=divisions[0]+(i%2?-2:2)
    fill('#25232284',latch-4,122,9,28)
    fill('#e9e2d1',latch-3,122,6,19)
    fill('#6e6967',latch-2,128,6,19)
    fill('#d2d2c9',latch-1,126,4,19)
    const b=[0,0,38,61,155,31,216,94][i]
    const shade=i===7?'#907269':i===3?'#c0b29b':'#ece9e3'
    for(let y=4;y<b;y+=6){
      fill(shade,10,y,w-20,5.75)
      fill('#29272a81',10,y+5,w-20,.88)
      fill('#ffffff91',10,y,w-20,1.1)
    }
    if(b){
      fill('#524c42',9,b+4,w-18,3)
      fill(fade('#1111178e','#18161600',b+7,29),10,b+7,w-20,29)
    }
    fill(fade('#1212159e','#12121500',8,44),0,6,w,54)
    fill(gradient('#0a090865','#0c101100',10,0,44,0),8,0,40,h)
    ctx.restore()
    for(let x of [5,w-14])slat(joinery,x,3,9,h-6)
    for(let y of [6,h-16])slat(joinery,5,y,w-10,10)
  })
  for(let i=0;i<4;i++)paint('glass'+i,i*256,2560,256,256,(w,h)=>{
    const tint=['#5a7891','#967969','#7f999e','#c39774'][i]
    fill(fade(tint,i===3?'#504c44':'#1c202d',0,h),0,0,w,h)
    fill(fade('#121515bc','#09081000',0,47),0,0,w,h)
    fill(gradient('#1515125a','#09101200',0,0,36,0),0,0,36,h)
    for(let x=4;x<w;x+=11+74*rnd())fill('#f8fcff12',x,0,.5+rnd()*3,h)
    if(i===1||i===3)for(let x=33;x<w-15;x+=56)fill('#ffdf9934',x,36,37,6)
    path('#f8f7ff11',[0,11,122,0,17,h,0,h])
    ctx.save()
    ctx.globalCompositeOperation='destination-out'
    fill('#000d',0,0,w,h)
    ctx.restore()
  })
  paint('department',1024,2560,1024,128,(w,h)=>{
    fill(fade('#ddd8ce','#e1ddd2',0,h),0,0,w,h)
    for(let j=0;j<480;j++)fill('#7960480e',rnd()*w,rnd()*h,1+4*rnd(),12*rnd())
    for(let f=2;f>=0;f--){
      const dx=f*3,dy=f*4,ink=f===2?'#655e5681':f?'#666866':'#647284'
      text('РОБНА',157+dx,39+dy,242,40,ink)
      text('КУЋА',158+dx,85+dy,240,40,ink)
      text('8. октобар',637+dx,58+dy,647,106,ink,'Georgia','bold italic')
    }
    for(let j=0;j<26;j++)fill('#c2b9ad33',rnd()*w,0,4+rnd()*14,h)
  })
  paint('block',1024,2688,1024,128,(w,h)=>{
    fill('#ada190',0,0,w,h)
    for(let j=0;j<4;j++)for(let k=-1;k<20;k++){
      const x=k*56+j%2*28,y=j*32
      fill(pick(['#b16f56','#b45d41','#a4533a','#b4644a','#af6249','#c2704d']),x,y,54,30)
      fill('#ffffff21',x,y,54,1.3)
      fill('#38302b50',x,y+28,54,2)
      fill('#281b180e',x+3,y+1,12,27)
    }
  })

  publicAtlas({paint,ctx,text,fill,fade,gradient,path,rnd})
  worksAtlas({paint,ctx,text,fill,fade})
  porchAtlas({paint,ctx,fill,fade,gradient,slat})
  fabric20({paint,ctx,fill,fade})
  // A little dirt, wood grain and fading break up hard gradients on signs.
  // Preserve the row-major grain sequence and all texels. Avoid a single 28 MiB array.
  for(let y=0;y<a.height;y+=128){
    const pixels=ctx.getImageData(0,y,a.width,Math.min(128,a.height-y))
    const rgba=pixels.data
    for(let i=0;i<rgba.length;i+=4){
      const n=(rnd()-.5)*13
      rgba[i]+=n;rgba[i+1]+=n;rgba[i+2]+=n
    }
    ctx.putImageData(pixels,0,y)
  }
  const tex = new T.CanvasTexture(a)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  paint('culture',0,2096,320,104,(w,h)=>{
    fill(fade('#cfa574','#9e7f51',0,h),0,0,w,h)
    ctx.strokeStyle='#574122';ctx.lineWidth=4;ctx.strokeRect(9,8,w-18,h-16)
    text('ЦЕНТАР ЗА КУЛТУРУ',w/2,44,w-46,34,'#3b2f20','Georgia')
    text('С В И Л А Ј Н А Ц',w/2,74,w-76,18,'#4a341c','Georgia')
  })
  paint('market',320,2096,320,104,(w,h)=>signage(w,h,'ЗЕЛЕНА ПИЈАЦА','СВИЛАЈНАЦ','#28533e','#f9f2d9',12))
  paint('kiosk7',1344,2096,352,104,(w,h)=>{
    fill('#f0eee3',0,0,w,h)
    text('MARKET',w/2,53,w-17,73,'#b62725')
    fill('#ba2424',0,h-10,w,6)
  })
  paint('trg7',1696,2096,352,104,(w,h)=>{
    fill('#f8f4ea',0,0,w,h)
    text('НАМЕШТАЈ',w/2,53,w-17,65,'#126450')
  })
  paint('dr7',992,2096,352,104,(w,h)=>{
    fill('#faf9f5',0,0,w,h)
    text('DR VERA',w/2,52,w-18,66,'#b51921')
  })
  // One slot reserved for other named buildings in the source map.
  const dynamic = new Map()
  function signName(name) {
    const label = String(name||'').trim()
    if(!label||label.length>40)return null
    if(dynamic.has(label))return dynamic.get(label)
    if(dynamic.size>=1)return null
    const idx=dynamic.size,id='live'+idx,offset=640,width=(2048-offset)/4
    dynamic.set(label,id)
    paint(id,offset+idx%4*width,2096+floor(idx/4)*104,width,104,(w,h)=>signage(w,h,label,'','#25343a','#ffedc8',6))
    tex.needsUpdate=true
    return id
  }
  return {tex,rects,signName}
}

// A low-cost local reflection probe for the glass. Painted from the same
// Serbian facade kit as the street itself, never fetched imagery.
function streetProbe(atlas){
  const map=document.createElement('canvas')
  map.width=1536;map.height=512
  const c=map.getContext('2d'),rnd=sequence(1259)
  const sky=c.createLinearGradient(0,0,0,512)
  for(const [t,col] of [[0,'#6589a4'],[.32,'#afc9d6'],[.48,'#f5d5b1'],[.51,'#52545a'],[.71,'#67676b'],[1,'#393f45']])sky.addColorStop(t,col)
  c.fillStyle=sky;c.fillRect(0,0,1536,512)
  for(let x=-17;x<1536;){
    const width=62+98*rnd(),h=1+floor(3.37*rnd()),y=256-h*31
    c.fillStyle=choose(rnd,['#e9c299','#a89782','#b0b5af','#b59176','#626864'])
    c.fillRect(x,y,width,264-y)
    c.fillStyle=choose(rnd,['#754839','#77574a','#6e635d'])
    c.beginPath();c.moveTo(x-3,y);c.lineTo(x+12,y-9);c.lineTo(x+width-15,y-10);c.lineTo(x+width+3,y);c.fill()
    c.fillStyle='#44392d';c.fillRect(x+23,y-17,5,13)
    for(let k=0;k<h-1;k++){
      for(let u=x+7;u<x+width-11;u+=24){
        c.fillStyle='#e4cdbc';c.fillRect(u-1,y+5+k*31,14,20)
        c.fillStyle='#343944';c.fillRect(u,y+6+k*31,12,18)
        c.fillStyle='#6c7880';c.fillRect(u,y+6+k*31,12,7)
      }
    }
    for(let u=x;u<x+width-21;u+=33){
      c.drawImage(atlas.tex.image,512*floor(4*rnd()),640,512,320,u+1,236,30,23)
      c.fillStyle=choose(rnd,['#775030','#362d2b','#304039']);c.fillRect(u+1,229,30,7)
    }
    x+=width+2+15*rnd()
  }
  for(let j=0;j<19;j++){
    const x=rnd()*1536,y=161+72*rnd(),r=19+rnd()*31
    c.fillStyle='#434037';c.fillRect(x-2,y,4,267-y)
    for(let i=0;i<220;i++){
      const t=rnd()*PI*2,b=sqrt(rnd())*r
      c.fillStyle=choose(rnd,['#535b3c','#303e32','#3e4d3c','#647046','#7d8457'])
      c.beginPath();c.arc(x+b*cos(t),y+b*sin(t),1+6*rnd(),0,PI*2);c.fill()
    }
  }
  const tex=new T.CanvasTexture(map)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping
  return tex
}

function materials(atlas) {
  const loader=new T.TextureLoader(), loading=[]
  function image(url,color) {
    let map
    loading.push(new Promise(resolve=>{
      map=loader.load(url,resolve,undefined,()=>resolve(null))
    }))
    if(color)map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    return map
  }
  const roof=image(clayImage,true)
  const common={vertexColors:true}
  const masonry = new T.MeshStandardMaterial({...common,roughness:.88})
  masonry.userData.wall=true
  const terra = new T.MeshStandardMaterial({...common,map:roof,normalMap:image(clayNormal),normalScale:new T.Vector2(.9,.9),roughness:.79})
  plasterFinish(masonry,terra)
  const detail = new T.MeshStandardMaterial({...common,roughness:.63,metalness:.08})
  const glass = new T.MeshStandardMaterial({...common,map:atlas.tex,roughness:.85})
  // Room tint is one byte on the existing window stream. It is constant
  // per pane and stable as the building crosses the LOD boundary.
  const lightable=new Set(Object.entries(atlas.rects).filter(([key])=>/^(?:w|casement)\d+$/.test(key)).map(([,rect])=>rect))
  glass.userData.rooms27=new Set(Object.entries(atlas.rects).filter(([key])=>/^w\d+$/.test(key)).map(([,rect])=>rect))
  const roomShader=shader=>{
    shader.uniforms.dusk=shared.twilight
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float interior; varying float vInterior;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInterior=interior;')
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vInterior; uniform float dusk;')
  }
  const evening=[
    'float transmission=1.-smoothstep(.115,.94,diffuseColor.a);',
    'vec3 room=mix(vec3(1.,.427,.154),vec3(1.,.741,.478),vInterior);',
    'totalEmissiveRadiance+=room*transmission*step(.11,vInterior)*(.294+1.22*vInterior)*dusk;'
  ].join('\n')
  const probe=streetProbe(atlas),sheet=windowRooms27()
  glass.addEventListener('dispose',()=>sheet.dispose())
  glass.customProgramCacheKey=()=>'svilajnac window 27'
  glass.onBeforeCompile=shader=>{
    roomShader(shader)
    shader.uniforms.roomSheet27={value:sheet}
    shader.uniforms.streetProbe={value:probe}
    shader.uniforms.sun19=shared.sun
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 pane19;\n'+roomVertex27)
      .replace('#include <begin_vertex>','#include <begin_vertex>\npane19=(modelMatrix*vec4(position,1.)).xyz;\nvRoom27=windowType27(vMapUv,interior,pane19-cameraPosition);')
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D streetProbe; varying vec3 pane19; uniform vec3 sun19;\n'+paneRooms27)
      .replace('#include <roughnessmap_fragment>', 'float glass11=clamp((1.-diffuseColor.a)*1.39,0.,1.);float roughnessFactor=.80-.625*glass11;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.055*glass11;')
      .replace('#include <emissivemap_fragment>',[
        // The dry glass picks up more street light at grazing angles. The
        // trim and lettering are opaque in the existing window opacity map.
        'vec3 eye11=normalize(vViewPosition);',
        'float facing27=max(0.,dot(eye11,normal));',
        'float grazing11=1.-facing27;',
        'grazing11*=grazing11;',
        'float mirror11=glass11*(.195+.469*grazing11*grazing11);',
        'vec3 direction=inverseTransformDirection(reflect(-eye11,normal),viewMatrix);',
        'vec2 coord=vec2(.5+atan(direction.z,direction.x)*.15915494,.505+.51*direction.y);',
        // A virtual street across the window, including lateral parallax. No screen readback.
        'vec3 n19=inverseTransformDirection(normal,viewMatrix);',
        'if(vRoom27.z>0.&&diffuseColor.a<.83)diffuseColor.rgb=roomView27(diffuseColor,vMapUv,pane19-cameraPosition,n19,vColor.rgb,facing27);',
        'float lateral19=dot(pane19.xz,vec2(-n19.z,n19.x));',
        'float warp19=fract(lateral19*.53)-.5;',
        'coord.x+=.036*sin(.126*lateral19)+.003*warp19;',
        'coord.y+=.065*clamp(pane19.y*.098,-.4,1.)+.0017*warp19;',
        'vec3 reflection=texture2D(streetProbe,coord,.71).rgb;',
        'float glint19=smoothstep(.992,.9999,dot(direction,sun19));',
        'reflection+=vec3(1.26,1.06,.81)*glint19*glint19;',
        'reflection*=.89+.18*smoothstep(.16,.61,coord.y);',
        'diffuseColor.rgb*=1.-mirror11*.53;',
        'totalEmissiveRadiance+=diffuseColor.rgb*.022+reflection*mirror11*vec3(.89,1.021,1.125)*(1.-.71*dusk);',
        evening
      ].join('\n'))
  }
  // At medium distances the baked colour variation survives while the
  // specular and normal texture samples are no longer needed.
  const passive = new T.MeshLambertMaterial(common)
  const middle = [passive,new T.MeshLambertMaterial({...common,map:roof}),new T.MeshLambertMaterial({...common,map:atlas.tex})]
  glass.userData.lamps=middle[2].userData.lamps=lightable
  middle[2].onBeforeCompile=shader=>{
    roomShader(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',evening)
  }
  const backdrop = document.createElement('canvas')
  backdrop.width=backdrop.height=64
  const c=backdrop.getContext('2d')
  c.fillStyle='#f2f0ec';c.fillRect(0,0,64,64)
  c.fillStyle='#998e80';c.fillRect(0,0,64,5)
  c.fillStyle='#514f4e';c.fillRect(17,14,30,31)
  c.fillStyle='#89969a';c.fillRect(18,15,28,12)
  c.fillStyle='#d6d2cc';c.fillRect(31,16,2,28)
  c.fillStyle='#b4aea0';c.fillRect(15,45,34,3)
  const farMap=new T.CanvasTexture(backdrop)
  farMap.colorSpace=T.SRGBColorSpace;farMap.wrapS=farMap.wrapT=T.RepeatWrapping
  return {probe28:{map:probe,sun:shared.sun,dusk:shared.twilight},high:[masonry,terra,glass,detail],middle,low:[new T.MeshLambertMaterial({...common,map:farMap})],ready:Promise.all(loading)}
}

// Build directly into indexed streams. No temporary Object3Ds or separate
// draw calls per window, storey, chimney, or roof panel.
const colorCache=new Map()
function rgb(key) {
  let value=colorCache.get(key)
  if(!value){
    const c=new T.Color(key)
    value=[c.r*255,c.g*255,c.b*255]
    colorCache.set(key,value)
  }
  return value
}
const white=0xffffff,plain=[.05,.15,.06,.16]
class Batch {
  constructor(material) {
    this.m=material
    this.coating=null
    if(material.userData.wall)this.patina=[]
    this.lamps=material.userData.lamps
    this.rooms27=material.userData.rooms27
    if(this.lamps)this.interior=[]
    this.p=[];this.n=[];this.c=[];this.i=[];this.ranges27=[]
    if(material.map)this.uv=[]
  }
  point(p,n,k,a,u,v) {
    this.p.push(p[0],p[1],p[2])
    this.n.push(n[0],n[1],n[2])
    this.c.push(min(255,round(k[0]*a)),min(255,round(k[1]*a)),min(255,round(k[2]*a)))
    if(this.lamps){
      this.uv.push(round(u*65535),round(v*65535))
      this.interior.push(this.light)
    }else if(this.uv)this.uv.push(u,v)
    if(this.patina){
      const data=this.coating
      if(data)this.patina.push(data[0],data[1],data[2],data[3])
      else this.patina.push(0,0,0,0)
    }
  }
  face(a,b,c,d,color,uv=plain,shade=1) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const lensq=nx*nx+ny*ny+nz*nz
    if(lensq<1e-12)return
    const scale=127/sqrt(lensq),nm=[round(nx*scale),round(ny*scale),round(nz*scale)]
    const k=rgb(color),j=this.p.length/3,rect=uv.length===4,ao=typeof shade!=='number'
    if(this.lamps){
      let value=0
      if(this.lamps.has(uv)){
        const hash=Math.imul(round(a[0])*31+round(a[2])*73+round(a[1])*127,0x9e3779b9)>>>0
        if(hash%100<36)value=31+((hash>>>8)%218)
        // Codes 1..18 are unlit room layouts on near home panes only.
        // Lighted windows keep their exact original intensity (31..248).
        else if(this.rooms27?.has(uv))value=1+((hash>>>8)%18)
      }
      this.light=value
    }
    this.point(a,nm,k,ao?shade[0]:shade,uv[0],uv[1])
    this.point(b,nm,k,ao?shade[1]:shade,uv[2],rect?uv[1]:uv[3])
    this.point(c,nm,k,ao?shade[2]:shade,rect?uv[2]:uv[4],rect?uv[3]:uv[5])
    this.i.push(j,j+1,j+2)
    if(d){
      this.point(d,nm,k,ao?shade[3]:shade,rect?uv[0]:uv[6],rect?uv[3]:uv[7])
      this.i.push(j,j+2,j+3)
    }
  }
  finish(group,detail) {
    if(!this.i.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    if(this.lamps){
      g.setAttribute('uv',new T.Uint16BufferAttribute(this.uv,2,true))
      g.setAttribute('interior',new T.Uint8BufferAttribute(this.interior,1,true))
    }else if(this.uv)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    if(this.patina)g.setAttribute('patina',new T.Uint8BufferAttribute(this.patina,4,true))
    g.setIndex(this.i)
    g.userData.lots27=this.ranges27
    g.userData.panels27=true
    // Bounding sphere is evaluated after applying the terrain.
    const m=new T.Mesh(g,this.m)
    m.castShadow=detail>0
    m.receiveShadow=detail>0
    group.add(m)
  }
}

function area(poly) {
  let a=0
  for(let i=0,j=poly.length-1;i<poly.length;j=i++)a+=poly[j][0]*poly[i][1]-poly[j][1]*poly[i][0]
  return a*.5
}
function outline(source) {
  const p=[]
  for(const v of source) {
    if(!Number.isFinite(v[0])||!Number.isFinite(v[1]))continue
    const last=p.at(-1)
    if(!last || hypot(v[0]-last[0],v[1]-last[1])>.055)p.push(v)
  }
  // Survey footprints often include many collinear points along a common
  // party wall. Keep corners, omit millimetric joints that create fake bays.
  for(let i=p.length-1;i>=0&&p.length>3;i--) {
    const prev=p[(i+p.length-1)%p.length],v=p[i],next=p[(i+1)%p.length]
    const x=next[0]-prev[0],z=next[1]-prev[1]
    if(abs(x*(v[1]-prev[1])-z*(v[0]-prev[0]))<.042*hypot(x,z))p.splice(i,1)
  }
  if(p.length<3)return null
  const a=area(p)
  if(abs(a)<.25)return null
  if(a>0)p.reverse()
  return p
}

function edge(a,b) {
  const x=b[0]-a[0],z=b[1]-a[1],len=hypot(x,z)
  if(len<.002)return null
  const ux=x/len,uz=z/len
  return {a,b,ux,uz,len,nx:-uz,nz:ux,p:(u,y,v=0)=>[a[0]+u*ux-v*uz,y,a[1]+u*uz+v*ux]}
}
export function facadeEdges(b){
  const poly=outline(b.poly)
  if(!poly)return []
  const edges=poly.map((a,i)=>edge(a,poly[(i+1)%poly.length]))
  return edges.some(e=>!e)?[]:edges
}
function centreLine(x,z,ux,uz) {
  return (u,y,v=0)=>[x+u*ux-v*uz,y,z+u*uz+v*ux]
}
function box(mesh,p,x,y,z,w,h,d,c,full=false) {
  const x0=x-w*.5,x1=x+w*.5,y0=y-h*.5,y1=y+h*.5,z0=z-d*.5,z1=z+d*.5
  const a=p(x0,y0,z1),b=p(x1,y0,z1),u=p(x1,y1,z1),v=p(x0,y1,z1)
  const e=p(x0,y0,z0),f=p(x1,y0,z0),g=p(x1,y1,z0),k=p(x0,y1,z0)
  mesh.face(a,b,u,v,c)
  mesh.face(b,f,g,u,c,plain,.88)
  mesh.face(e,a,v,k,c,plain,.86)
  mesh.face(v,u,g,k,c)
  mesh.face(e,f,b,a,c,plain,.66)
  if(full)mesh.face(f,e,k,g,c,plain,.82)
}
// A narrow raised strip, e.g. a gutter lip or pipe clip.
function strip(mesh,p,x,y,z,w,h,d,c) {
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
  const m=p(l,t,z),n=p(r,t,z)
  mesh.face(p(l,b,z),p(r,b,z),n,m,c)
  mesh.face(m,n,p(r,t,z-d),p(l,t,z-d),c)
}
function label(mesh,p,x,y,z,w,h,uv,c=white) {
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
  mesh.face(p(l,b,z),p(r,b,z),p(r,t,z),p(l,t,z),c,uv)
}

const iron=0x444544, zinc=0x747775, brick=0x995b43, dark=0x464039
const palettes={
  old:[0xead8ad,0xe3ba7b,0xe6c696,0xd7b8a1,0xb4c9c7,0xb7caba,0xe3d4bc,0xeacc95,0xe3b99d,0xe6e1cf],
  shop:[0xd6c8b5,0xe9cf97,0xd9c8a7,0xd9d4ca,0xe4c7a3,0xe4dec8,0xe7bc78,0xe2d8c9],
  house:[0xe4d8c9,0xe9decb,0xe8d3ab,0xe9cfab,0xe5ded3,0xe3bf94,0xd59978,0xd0cec2,0xc1bea4,0xeec286,0xe4997b,0xd6dfdc],
  shed:[0xa47659,0xbe8567,0xb4a898,0xccb599,0xd4bfac],
  apartment:[0xe6cc9d,0xf1dbb2,0xc0c7c0,0xe6c38f,0xc8bdae,0xdad6c9,0xd9bc9c],
  industrial:[0xa1aba7,0xb1b5ad,0x8d9a9f,0xa5a59d,0xbaae9e,0xc1c1b9],
  civic:[0xe4d0a5,0xe5d8bd,0xddd4c1,0xe1d0aa]
}

function triangulate(poly) {
  const shape=poly.map(([x,z])=>new T.Vector2(x,z))
  return T.ShapeUtils.triangulateShape(shape,[]).map(face=>{
    const t=face.map(i=>poly[i])
    return area(t)>0?t.reverse():t
  })
}
function midpoint(a,b,t=.5){return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}

// Reuse the plaster relief for the exposed waterproof membrane. Clip its lap
// joints to the surveyed outline, including the returns of L-shaped blocks.
function terrace(r,poly,H,color,guide){
  const pos=v=>[v[0],H,v[1]]
  const grain=v=>.87+.13*sin(v[0]*.23+v[1]*.29)
  for(const [a,b,c] of triangulate(poly)){
    if(!r.lod)r.trim.face(pos(a),pos(b),pos(c),null,color)
    else r.wall.face(pos(a),pos(b),pos(c),null,color,[a[0]/7,a[1]/7,b[0]/7,b[1]/7,c[0]/7,c[1]/7],[grain(a),grain(b),grain(c)])
  }
  if(!guide||r.lod<2)return
  const {a,p,ux,uz,nx,nz}=guide
  const uv=poly.map(([x,z])=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*nx+(z-a[1])*nz])
  const depths=uv.map(t=>t[1]),end=max(...depths)
  for(let d=min(...depths)+1.21;d<end;d+=2.08){
    const cuts=[]
    for(let i=0;i<uv.length;i++){
      const [x,z]=uv[i],[u,v]=uv[(i+1)%uv.length]
      if((z<d)!==(v<d))cuts.push(x+(u-x)*(d-z)/(v-z))
    }
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i+=2){
      const l=cuts[i-1]+.13,b=cuts[i]-.13
      if(b-l<.52)continue
      r.trim.face(p(l,H+.019,d+.03),p(b,H+.019,d+.03),p(b,H+.019,d-.03),p(l,H+.019,d-.03),0x574f4a)
    }
  }
}

// The roof over the arcades wraps around the courtyard. Mitred eaves and a
// shallow clay-tiled apron meet a recessed service roof behind the ridge.
function courtyardRoof(r,poly,edges,H) {
  const {trim,tile,lod}=r
  const section=(v,i,d)=>{
    const e=edges[i],prev=edges[(i+edges.length-1)%edges.length]
    const k=d/max(.76,1+e.nx*prev.nx+e.nz*prev.nz)
    return [v[0]+k*(e.nx+prev.nx),v[1]+k*(e.nz+prev.nz)]
  }
  const outer=poly.map((v,i)=>section(v,i,.55))
  const inner=poly.map((v,i)=>section(v,i,-3.92))
  const peak=H+1.59
  const pt=(v,h)=>[v[0],h,v[1]]
  for(let i=0;i<edges.length;i++){
    const j=(i+1)%edges.length,e=edges[i]
    const a=outer[i],b=outer[j],c=inner[j],d=inner[i]
    const u=v=>((v[0]-a[0])*e.ux+(v[1]-a[1])*e.uz)/4
    tile.face(pt(a,H),pt(b,H),pt(c,peak),pt(d,peak),0xd9a485,[0,0,u(b),0,u(c),1.18,u(d),1.18])
    trim.face(pt(a,H-.18),pt(b,H-.18),pt(b,H),pt(a,H),0x4d3c34)
    if(lod===2){
      trim.face(pt(a,H-.18),pt(poly[i],H-.18),pt(poly[j],H-.18),pt(b,H-.18),0x563e30)
      strip(trim,e.p,e.len*.5,H-.325,.182,e.len,.132,.19,0xe2d9c9)
    }
  }
  terrace(r,inner,peak,0x887566,edges[13])
  return peak
}

function roofPlant(r,e,H,count,inset=3.12){
  const {lod,trim}=r,p=e.p
  for(let i=0;i<count;i++){
    const x=(i+.5)*e.len/count,v=-inset
    const head=i===0&&count>1, h=head?1.78:1.02,w=head?3.65:1.19,d=head?2.89:1.23
    const a=w*.5+.49,b=d*.5+.48
    trim.face(p(x-a,H+.023,v+b),p(x+a,H+.023,v+b),p(x+a,H+.023,v-b),p(x-a,H+.023,v-b),0x544d48)
    box(trim,p,x,H+h*.5,v,w,h,d,head?0xb8b3a7:0xab624d,true)
    box(trim,p,x,H+h+.085,v,w+.22,.17,d+.22,zinc,true)
    if(lod===2){
      if(head)label(r.panes,p,x,H+.95,v+d*.5+.018,1.93,.89,r.atlas.rects.shutter)
      else for(let side of [-1,1])box(trim,p,x+side*.274,H+h+.34,v,.29,.41,.28,iron,true)
    }
  }
}

// The shop houses on the east side do not all have their ridges along
// the longest side of the parcel. Clip a street-parallel roof to each
// actual footprint, including the irregular rear wings. The three narrow
// units under the steep roofs share one polygon in the map.
function shopHouseRoof(r,poly,edges,s){
  const {trim,wall,tile,lod}=r
  const id=s.id,H=s.height,e=edges[s.streetSides[0]],{p,len}=e
  const fresh=id===397312697,low=id===397312698
  const older=id===397312910||id===397312909
  const d=v=>-(v[0]-e.a[0])*e.nx-(v[1]-e.a[1])*e.nz
  const u=v=>(v[0]-e.a[0])*e.ux+(v[1]-e.a[1])*e.uz
  const depth=max(...poly.map(d)),ridge=min(depth*.55,older?5.87:low?4.36:5.01)
  const rise=fresh?3.54:low?2.53:older?2.76:id===397312699?2.09:1.94
  const h=v=>rise*max(0,min(d(v)/ridge,(depth-d(v))/(depth-ridge)))
  const raised=v=>[v[0],H+h(v),v[1]]
  const projection=v=>[u(v)/3.7,hypot(d(v)-ridge,rise-h(v))/3.7]
  const cuts=fresh?[0,len/3,2*len/3,len]:[0,len]
  function clip(points,distance){
    const out=[]
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],l=distance(a),m=distance(b)
      if(l>=0)out.push(a)
      if(l*m<0)out.push(midpoint(a,b,l/(l-m)))
    }
    return out
  }
  for(const face of triangulate(poly)){
    for(const sign of [1,-1]){
      const half=clip(face,v=>sign*(d(v)-ridge))
      for(let j=0;j<cuts.length-1;j++){
        let roof=half
        if(j>0)roof=clip(roof,v=>u(v)-cuts[j])
        if(j<cuts.length-2)roof=clip(roof,v=>cuts[j+1]-u(v))
        const tone=low?0x8e8993:fresh?[0x85838b,0xf2b2a1,0x9c9892][j]:older?0xd49b85:0xffd2b9
        for(let m=2;m<roof.length;m++){
          const a=roof[0],b=roof[m-1],c=roof[m]
          const uv=lod?[...projection(a),...projection(b),...projection(c)]:plain
          tile.face(raised(a),raised(b),raised(c),null,lod?tone:0x9a6555,uv)
        }
      }
    }
  }
  function gable(a,b){
    const width=hypot(b[0]-a[0],b[1]-a[1])
    if(width<.018)return
    const A=[a[0],H,a[1]],B=[b[0],H,b[1]],C=raised(b),D=raised(a)
    const ha=h(a),hb=h(b)
    if(hb>.001)wall.face(A,B,C,null,s.wallColor,lod?[0,0,width/3,0,width/3,hb/3]:plain,[.84,.84,.76])
    if(ha>.001)wall.face(A,C,D,null,s.wallColor,lod?[0,0,width/3,hb/3,0,ha/3]:plain,[.84,.76,.76])
    if(lod===2){
      const q=edge(a,b).p
      trim.face(q(0,H+ha-.093,.049),q(width,H+hb-.093,.049),q(width,H+hb+.036,.049),q(0,H+ha+.036,.049),dark)
    }
  }
  for(const {a,b} of edges){
    const l=d(a)-ridge,m=d(b)-ridge
    if(l*m<0){
      const mid=midpoint(a,b,l/(l-m))
      gable(a,mid);gable(mid,b)
    }else gable(a,b)
  }
  if(!lod)return
  box(trim,p,len*.5,H+rise,-ridge,len,.108,.163,low?0x63544a:0x925742,true)
  box(trim,p,len*.5,H-.064,.077,len,.139,.277,dark,true)
  if(fresh){
    for(let x of cuts.slice(1,-1)){
      trim.face(p(x-.041,H+.079,0),p(x+.041,H+.079,0),p(x+.041,H+rise+.079,-ridge),p(x-.041,H+rise+.079,-ridge),0x72473a)
    }
  }else if(!low){
    const x=len*.72,y=H+rise+.339
    box(trim,p,x,y,-ridge+.14,.539,1.047,.548,0x95503c,true)
    box(trim,p,x,y+.563,-ridge+.14,.66,.119,.663,0xb9ab97,true)
    box(trim,p,x,y+.716,-ridge+.14,.312,.206,.335,0x6a5346,true)
  }
}

function antiqueWing(r,e,s,index){
  if(index!==3||r.lod<1)return
  const {p,len}=e,{trim,panes,atlas}=r
  const H=s.height,crest=5.87
  const plaster=s.wallColor
  // A scar of exposed brick on the end wall above the lower shop roofs.
  label(trim,p,crest,H+.958,.074,.968,1.367,plain,0xe0d8cb)
  label(panes,p,crest,H+.958,.106,.73,1.179,atlas.rects.shutter,0x949b91)
  if(r.lod!==2)return
  for(let [start,w,top] of [[1.04,2.51,1.12],[3.174,1.835,1.359],[7.109,1.224,1.243]]){
    for(let j=0;j<7;j++){
      const x=start+w*(j+.5)/7
      if(x>len-.18)continue
      const y=H+min(x,11.74-x)*.428-.2
      const h=min(y-H+.49,top*(.32+.59*abs(sin(j*.61+start))))
      if(h>.08)label(panes,p,x,y-h*.5,.036,w/7,h,atlas.rects.block,0xd7c4bc)
    }
  }
  strip(trim,p,crest,H+.364,.179,1.027,.09,.182,plaster)
}

function olderShop(r,e,s){
  const {trim,panes,atlas,lod}=r,{p,len}=e
  const H=s.height,full=lod===2,slate=0x594f44
  const middle=len*.5
  if(s.model==='fresh'||s.model==='tiles'){
    const n=s.model==='fresh'?3:2
    for(let i=0;i<n;i++){
      const w=len/n,x=w*(i+.5)
      const c=n===3&&i===1?0x98283a:n===2&&i===0?0x735243:0xd5bf9f
      label(trim,p,x,3.444+(H-3.444)*.5,.044,w-.021,H-3.444,plain,c)
      if(full){
        strip(trim,p,x,H-.186,.228,w,.086,.247,slate)
        if(i>0)upperPipe(trim,p,x-w*.5,3.46,H)
      }
    }
    return
  }
  if(s.model==='storey'){
    // Two narrower buildings sit over the same map polygon. A low lintel
    // and a screen of dark glazing precede the ochre plaster house.
    const x=len*.296,w=len*.587,h=1.69,y=5.208
    box(trim,p,x,(3.514+H)*.5,.111,w,H-3.514,.24,0xe7e3da,true)
    box(trim,p,x,H+.251,.152,w,.556,.297,0xe8e5df,true)
    strip(trim,p,x,H+.519,.363,w+.064,.087,.389,0x65615f)
    label(trim,p,x,y,.253,w-.393,h+.245,plain,0x3d3934)
    for(let i=-1;i<2;i++)label(panes,p,x+i*(w-.42)/3,y,.274,(w-.52)/3-.037,h,atlas.rects.glass0,0xd3d1c9)
    strip(trim,p,x,y-h*.5-.078,.428,w-.288,.134,.435,slate)
    const u=x+w*.5,v=(len+u)*.5
    label(panes,p,v,5.019,.098,len-u,2.903,atlas.rects.glass1,0xa39992)
    for(let i=0;i<=6;i++)strip(trim,p,u+i*(len-u)/6,5.032,.271,.066,3.079,.243,0x775042)
    strip(trim,p,v,H-.119,.32,len-u,.219,.344,0x564338)
    strip(trim,p,v,3.625,.34,len-u,.233,.346,0xd7b09a)
    upperPipe(trim,p,u-.054,3.52,H+.51)
    return
  }
  const cream=0xeadab8,wood=0x634a3a
  for(let x of [.166,len-.166])strip(trim,p,x,(H+3.58)*.5,.145,.243,H-3.58,.144,cream)
  for(let y of [3.655,6.69,H-.178])box(trim,p,middle,y,.127,len,.218,.322,cream)
  const n=3
  for(let i=0;i<n;i++){
    const x=len*(i+.5)/n,w=i===1?1.212:1.565
    for(let j=0;j<2;j++){
      const height=i===1?2.337:1.71,y=6.313+j*3.15-height*.5
      if(j===1&&i===1)box(trim,p,x,8.194,.178,2.314,3.291,.37,0xe1c298,true)
      const z=j&&i===1?.387:.036
      label(trim,p,x,y,z,w+.229,height+.161,plain,wood)
      label(panes,p,x,y,z+.026,w,height,i===1?atlas.rects.w13:atlas.rects.shutter,0xada298)
      strip(trim,p,x,y-height*.5-.044,z+.144,w+.279,.127,.154,cream)
    }
  }
  if(full){
    for(let j=0;j<2;j++){
      const y=3.706+3.091*j,w=j?2.147:len-.384,z=j?.914:.622
      box(trim,p,middle,y,z*.484,w,.134,z+.08,0xad9483,true)
      for(let q of [.155,.874])strip(trim,p,middle,y+q,z,w,.048,.063,0x463d39)
      for(let x=middle-w*.5;x<middle+w*.5;x+=.132)
        label(trim,p,x,y+.478,z,.024,.827,plain,0x483b37)
    }
    upperPipe(trim,p,len-.128,3.456,H)
  }
}


function roof(r,poly,edges,style) {
  if(style.finish==='streetPitch')return shopHouseRoof(r,poly,edges,style)
  const {lod,wall,tile,trim}=r
  const {height:H,seed,finish,wallColor}=style
  const rnd=sequence(seed^0xa34cab)
  let long=0
  for(let i=1;i<edges.length;i++)if(edges[i].len>edges[long].len)long=i
  if(style.site?.skylight)long=style.main
  const e=edges[long],du=v=>(v[0]-e.a[0])*e.ux+(v[1]-e.a[1])*e.uz
  const dv=v=>(v[0]-e.a[0])*e.nx+(v[1]-e.a[1])*e.nz
  const positions=poly.map(dv)
  const lo=min(...positions),hi=max(...positions),depth=hi-lo
  const metal=style.industrial || finish==='flat'
  const rise=style.id===-10821?3.93:finish==='flat'?.11:clamp(depth*(metal?.1:.18+rnd()*.13),.33,metal?2.2:4.35)
  const roofTop=H+rise
  const tint=style.id===-10821?0x60646e:style.id===398385714?0xbcaaa1:choose(rnd,style.houseType?[0xdfb5a6,0xe4b19a,0xc59482,0xdeb9ab,0xedac8d,0xf4b59a,0xbd9b92,0xbcaca9,0xf3d5c8]:[0xedbbaa,0xf5c8ae,0xcf9d8b,0xe7baa2,0xeeb692,0xfbc4ae,0xc09984])
  const roofColor=style.id===-131&&lod?0xb0928c:style.id===-10821&&lod===0?0x4e4c4e:metal?choose(rnd,[0x74726d,0x696c72,0x85887f,0x766966]):lod===0?0xa36244:style.site?.skylight?0xffcdb0:tint
  const surface=metal?trim:tile
  const triUV=(p,i,j)=>[p[0],p[1],i[0],i[1],j[0],j[1]]
  if(style.court&&lod){
    const peak=courtyardRoof(r,poly,edges,H)
    roofPlant(r,edges[11],peak,3,6.55)
    roofPlant(r,edges[9],peak,1,6.04)
    return
  }
  if(style.id===397312690&&edges.length===4)return zincMansard(r,poly,edges,style)
  if(finish==='flat'||depth<.4){
    terrace(r,poly,H,roofColor,style.mixed?e:null)
    if(lod&&style.model==='vibohor')return
    if(lod&&style.mixed&&e.len>20&&depth>8){
      roofPlant(r,e,H,min(4,ceilDiv(e.len,14)))
      for(const side of edges){
        const p=side.p,w=side.len
        strip(trim,p,w*.5,H+.108,.118,w,.29,.42,style.ivory)
        if(lod===2)trim.face(p(w,H,-.3),p(0,H,-.3),p(0,H+.253,-.3),p(w,H+.253,-.3),0x88786c)
      }
      return
    }
    if(style.site?.deep)return
    if(lod===2) {
      for(const side of edges)box(trim,side.p,side.len/2,H+.09,-.096,side.len,.22,.24,style.accent,true)
      // Mechanical plant and exhaust louvres on larger apartment roofs.
      if(e.len>6&&depth>3.8){
        const p=e.p,x=e.len*.42
        box(trim,p,x,H+.45,-1.64,2.16,.92,1.31,0xbab5aa,true)
        box(trim,p,x,H+.975,-1.64,2.26,.13,1.46,zinc,true)
        for(let i=0;i<4;i++)strip(trim,p,x,H+.29+i*.123,-.954,1.62,.078,.12,iron)
      }
    }
    return
  }
  function capLine(a,b) {
    if(lod<2 || metal)return
    const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)
    if(l<.05)return
    const nx=-dz*.116/l,nz=dx*.116/l
    const al=[a[0]+nx,a[1]-.049,a[2]+nz],bl=[b[0]+nx,b[1]-.049,b[2]+nz]
    const ar=[a[0]-nx,a[1]-.049,a[2]-nz],br=[b[0]-nx,b[1]-.049,b[2]-nz]
    const ac=[a[0],a[1]+.12,a[2]],bc=[b[0],b[1]+.12,b[2]]
    trim.face(al,bl,bc,ac,0x9a4e35)
    trim.face(br,ar,ac,bc,0xb66646)
  }
  function chimney(x,z,y,u,v){
    if(!lod || style.industrial || style.shed)return
    const p=centreLine(x,z,u,v)
    box(trim,p,0,y+.34,0,.65,1.72,.64,brick,true)
    box(trim,p,0,y+1.15,0,.78,.13,.77,0xb7aa99,true)
    if(lod===2){
      for(let i=-1;i<=1;i+=2)box(trim,p,.19*i,y+1.325,0,.16,.29,.18,dark,true)
      for(let i=0;i<6;i++){
        strip(trim,p,0,y+.06+i*.166,.325,.657,.013,.016,0x764636)
      }
    }
  }
  const simple=poly.length===4 && edges.every((s,i)=>{
    const t=edges[(i+1)%4]
    return abs(s.ux*t.ux+s.uz*t.uz)<.27
  })
  if(simple) {
    const [a,b,c,d]=[0,1,2,3].map(i=>poly[(long+i)%4])
    const l=midpoint(d,a),rr=midpoint(b,c)
    const hip=finish==='hip'?clamp(depth/e.len*.385,.08,.435):0
    const apex=q=>[q[0],roofTop,q[1]]
    const left=apex(midpoint(l,rr,hip)),right=apex(midpoint(rr,l,hip))
    function slope(v1,v2,r1,r2) {
      const u=edge(v1,v2),h=u.len/4
      const p=[v1[0],H,v1[1]],q=[v2[0],H,v2[1]]
      const project=v=>{
        const x=v[0]-v1[0],z=v[2]-v1[1]
        return [(x*u.ux+z*u.uz)/4,hypot(x*u.nx+z*u.nz,rise)/4]
      }
      const l=project(r1),t=project(r2)
      surface.face(p,q,r1,r1===r2?null:r2,roofColor,lod?[0,0,h,0,l[0],l[1],t[0],t[1]]:plain)
    }
    function end(v1,v2,pt){
      if(hip){
        slope(v1,v2,pt,pt)
        capLine([v1[0],H,v1[1]],pt);capLine([v2[0],H,v2[1]],pt)
      }else{
        const width=hypot(v2[0]-v1[0],v2[1]-v1[1])
        wall.face([v1[0],H,v1[1]],[v2[0],H,v2[1]],pt,null,wallColor,lod?[0,0,width/4,0,width/8,rise/4]:plain,[.93,.93,.64])
        if(lod===2&&width>4&&rise>1.25&&!metal){
          const p=edge(v1,v2).p,mid=width*.5
          box(trim,p,mid,H+rise*.39,.033,.69,.62,.11,style.ivory)
          label(r.panes,p,mid,H+rise*.39,.096,.56,.51,r.atlas.rects.shutter)
        }
      }
    }
    slope(a,b,right,left)
    slope(c,d,left,right)
    end(b,c,right);end(d,a,left)
    capLine(left,right)
    if(lod===2&&style.kind==='house')domesticRoof(r,poly,edges,style,long,rise,hip,left,right,tint)
    const skyWindow=style.houseType&&(style.site?.skylight||!style.site&&style.houseType!=='brick'&&(style.skyLight||seed%13===4))
    if(lod&&skyWindow&&e.len>6.5&&depth>4.7){
      const front=e.nx*style.sx+e.nz*style.sz>0
      roofLight(r,front?e:edges[(long+2)%4],front?left:right,front?right:left,H,rise)
    }
    if(lod===2&&!style.site&&!skyWindow&&!metal&&!style.public&&!style.shed&&e.len>7.8&&depth>5.7&&rise>1.62&&seed%4<2){
      // Timber cheek dormer set into the long roof plane towards the road.
      const near=e.nx*style.sx+e.nz*style.sz>0
      const face=near?e:edges[(long+2)%4],p=face.p,x=face.len*.5
      const bottom=H+rise*.13,top=H+rise*.685
      const v=-depth*.116,back=-depth*.393
      const margin=min(.86,e.len*.081)
      const p1=p(x-margin,top,v),p2=p(x+margin,top,v)
      const p3=p(x+margin,top,back),p4=p(x-margin,top,back)
      trim.face(p(x-margin,bottom,v),p(x+margin,bottom,v),p2,p1,style.ivory)
      trim.face(p(x+margin,bottom,v),p(x+margin,bottom,back),p3,p2,dark)
      trim.face(p(x-margin,bottom,back),p(x-margin,bottom,v),p1,p4,dark)
      label(r.panes,p,x,H+rise*.464,v+.014,margin*1.62,rise*.355,r.atlas.rects.w5)
      strip(trim,p,x,H+rise*.277,v+.095,margin*1.9,.075,.103,style.ivory)
      const peak=p(x,top+.438,v+.079),peak2=p(x,top+.438,back)
      trim.face(p1,p2,peak,null,style.ivory)
      tile.face(p1,peak,peak2,p4,tint,[0,0,.21,.49])
      tile.face(peak,p2,p3,peak2,tint,[0,0,.21,.49])
      capLine(peak,peak2)
    }
    if(!style.public&&e.len>4&&depth>2.9&&(rnd()<.84||style.site)){
      const m=midpoint(l,rr,.28+rnd()*.32)
      const off=skyWindow?.068:.12
      chimney(m[0]-e.nx*depth*off,m[1]-e.nz*depth*off,H+rise*(1-2*off),e.ux,e.uz)
    }
    return
  }
  if((style.kind==='house'||style.shed)&&poly.length>4)return compoundRoof(r,poly,edges,style,triangulate(poly),capLine,roofColor)
  // Clip a pair of sloping planes against the actual concave footprint.
  // The same crease is split into both the roof and the gable below it.
  const center=(lo+hi)*.5,side=v=>dv(v)-center
  const high=v=>max(0,rise*(1-abs(side(v))*2/depth))
  const raised=v=>[v[0],H+high(v),v[1]]
  const split=(a,b)=>midpoint(a,b,side(a)/(side(a)-side(b)))
  const uv=v=>[du(v)/4,hypot(depth*.5-abs(side(v)),high(v))/4]
  const clipped=(pts,s)=>{
    const out=[]
    for(let i=0;i<3;i++) {
      let a=pts[i],b=pts[(i+1)%3]
      if(side(a)*s>=0)out.push(a)
      if(side(a)*side(b)<0)out.push(split(a,b))
    }
    return out
  }
  for(const tri of triangulate(poly)){
    for(const sign of [1,-1]){
      const pts=clipped(tri,sign)
      for(let j=2;j<pts.length;j++){
        const a=pts[0],b=pts[j-1],c=pts[j]
        surface.face(raised(a),raised(b),raised(c),null,roofColor,lod?triUV(uv(a),uv(b),uv(c)):plain)
      }
    }
  }
  function cap(a,b){
    const l=hypot(b[0]-a[0],b[1]-a[1]),ha=high(a),hb=high(b)
    const v=[a[0],H,a[1]],w=[b[0],H,b[1]]
    if(hb>.001)wall.face(v,w,raised(b),null,wallColor,lod?[0,0,l/4,0,l/4,hb/4]:plain,.85)
    if(ha>.001)wall.face(v,raised(b),raised(a),null,wallColor,lod?[0,0,l/4,hb/4,0,ha/4]:plain,.86)
  }
  for(const {a,b} of edges){
    if(side(a)*side(b)<0){const mid=split(a,b);cap(a,mid);cap(mid,b)}
    else cap(a,b)
  }
}

// Continue each sloping plane past the plaster with a real soffit. The
// bottom edge of the gable is timber; stepped teeth are cut into the verge.
function domesticRoof(r,poly,edges,s,long,rise,hip,peakLeft,peakRight,tint){
  const H=s.height,{trim,tile,lod}=r
  const over=s.wood?.421:.35,d=.183
  const points=poly.map(([x,z],i)=>{
    const e=edges[i],q=edges[(i+3)%4],v=over/(1+e.nx*q.nx+e.nz*q.nz)
    return [x+v*(e.nx+q.nx),H-d,z+v*(e.nz+q.nz)]
  })
  const fascia=s.seed%2===0?0x59362a:0x745245
  function course(a,b,c,m,zinc){
    tile.face(a,b,c,m,tint,[0,0,hypot(b[0]-a[0],b[2]-a[2])/4,.117])
    const drop=p=>[p[0],p[1]-.139,p[2]]
    const j=drop(a),k=drop(b)
    trim.face(j,k,b,a,fascia)
    trim.face(j,drop(m),drop(c),k,fascia,plain,.66)
    if(lod===2&&zinc){
      const e=edge([a[0],a[2]],[b[0],b[2]])
      if(e)strip(trim,e.p,e.len*.5,H-d-.046,.084,e.len,.104,.135,0x625b55)
    }
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4,l=points[i],u=points[j]
    const a=[poly[i][0],H,poly[i][1]],b=[poly[j][0],H,poly[j][1]]
    if(hip||(i-long)%2===0)course(l,u,b,a,true)
    else{
      const e=edges[i],v=(i+3)%4===long?peakRight:peakLeft
      const m=[v[0]+e.nx*over,v[1],v[2]+e.nz*over]
      course(l,m,v,a,false)
      course(m,u,b,v,false)
      if(lod===2&&rise>1.9&&e.len>=5.8){
        for(let t of [-1,1]){
          const x=e.len*.5+t*e.len*.284
          box(trim,e.p,x,H+.187,.162,.103,.107,.342,fascia,true)
        }
      }
    }
  }
}

function marketFacade(r,e,s,b,index,occupied){
  const {wall,trim,panes,lod,atlas}=r,{p,len}=e,H=s.height
  const full=lod===2,lidl=s.id===1434005096,park=s.id===1442975690,ali=s.id===397534441
  const glazed=occupied||park&&index===3||lidl&&index===3||ali&&index===3
  const frame=lidl?0x414852:park?0x37383b:ali?0x65584c:0x44494b
  const skin=park?0xe1dcd0:lidl?0x95989b:ali?0xe7d2b3:0xc0c3bb
  const n=max(1,round(len/(glazed?1.52:3.52))),pitch=len/n
  const units=[]
  for(let shop of b.shops||[]){
    const dx=shop.x-e.a[0],dz=shop.z-e.a[1]
    if(abs(dx*e.nx+dz*e.nz)>.24||cos(shop.a)*e.nz+sin(shop.a)*e.nx<.95)continue
    const x=dx*e.ux+dz*e.uz
    units.push([x-shop.w*.5-.112,x+shop.w*.5+.112])
  }
  const reach=occupied?1.874:park&&glazed?1.076:glazed?.784:.237
  const lip=park||lidl?1.016:.569
  const Y=glazed?3.471:.13
  for(let j=0;j<n;j++){
    const x=j*pitch
    wall.face(p(x,Y,.026),p(x+pitch,Y,.026),p(x+pitch,H,.026),p(x,H,.026),skin,[0,0,pitch/7,(H-Y)/7],[.87,.87,.54,.54])
    if(full)label(trim,p,x,(H+Y)*.5,.043,.019,H-Y,plain,0x8f8b87)
    if(glazed){
      // Fill only the unused space on a long edge. Registered units get
      // their own interior, logo and entrance in the shopfront renderer.
      let left=x,right=x+pitch
      for(const [a,b] of units){
        if(a<=left&&b>left)left=b
        if(a>left&&a<right)right=a
      }
      if(right-left<.132)continue
      const mid=(left+right)*.5,width=right-left
      label(panes,p,mid,1.809,.058,width,3.326,atlas.rects['glass'+(j%5===3?1:0)])
      if(full){
        strip(trim,p,left+.026,1.777,.132,.058,3.428,.133,frame)
        strip(trim,p,mid,2.594,.132,width,.067,.13,frame)
        strip(trim,p,mid,.146,.146,width,.174,.156,frame)
      }
    }
  }
  if(!glazed&&full){
    for(let y=.581;y<H-.5;y+=.8)label(trim,p,len*.5,y,.042,len,.022,plain,0x797873)
    if(len>26)for(let x of [3.35,len-4.78]){
      label(panes,p,x,1.722,.156,4.69,3.439,atlas.rects.garage)
      box(trim,p,x,3.618,.342,5.07,.29,.861,frame,true)
    }
  }
  // Upper fascia for large stores. The glazing is supplied separately.
  for(let shop of b.shops||[]){
    if(shop.generic||!shop.name||cos(shop.a)*e.nz+sin(shop.a)*e.nx<.95)continue
    const dx=shop.x-e.a[0],dz=shop.z-e.a[1]
    if(abs(dx*e.nx+dz*e.nz)>.24)continue
    const x=dx*e.ux+dz*e.uz
    const slot=lidl?0:ali?1:!park?6:({sopharmacy:2,tehnomedia:3,pepco:4,sinsay:5})[shop.name.toLowerCase()]
    if(slot===undefined)continue
    const w=min(shop.w-.08,lidl?2.051:ali?5.84:park?4.32:5.1)
    const h=lidl?1.722:ali?2.27:park?1.311:1.33
    const y=lidl?4.352:ali?4.905:(H-lip+3.45)*.5
    const z=lidl?.548:.31
    box(trim,p,x,y,z*.5,w+.174,h+.106,z,0x3e3b38,true)
    label(panes,p,x,y,z+.017,w,h,atlas.rects['chain'+slot])
    if(full)strip(trim,p,x,y+h*.5+.057,z+.069,w+.191,.057,z+.086,0x484541)
  }

  const bump=park?.7:.219
  box(trim,p,len*.5,H-lip*.5,reach*.464,len+bump*2,lip,reach*1.114,frame,true)
  if(glazed)strip(trim,p,len*.5,3.493,.159,len,.094,.16,frame)
  if(full){
    for(let x=0;x<len;x+=1.383)label(trim,p,x,H-lip*.5,reach*1.021+.02,.021,lip,plain,0x201e1d)
    if(glazed){
      const y=H-lip-.021,z=reach*.72
      for(let x=1.37;x<len-.13;x+=3.32)trim.face(p(x-.099,y,z-.099),p(x+.099,y,z-.099),p(x+.099,y,z+.099),p(x-.099,y,z+.099),0xfff3cf)
    }
    if(lidl||ali||park){
      const paint=ali?0x9d332d:lidl?0xe3b32b:0x212425
      strip(trim,p,len*.5,H-lip+.028,reach*1.021+.023,len,.067,.17,paint)
    }
  }
}


// Detached homes use a private front step and, only when the street is
// visible in front of the door, a short path across the lawn. Sample the
// indexed roads and footprint grid once at build time, never while playing.
function pathToDoor(r,e,x,span,rnd,id){
  const {p}=e,{trim,wall,lot}=r
  if(!lot?.nearest||!lot?.outside)return 0
  const start=p(x,.02,.13),road=lot.nearest(start[0],start[2])
  if(!road||road.d>23)return 0
  const dx=road.x-start[0],dz=road.z-start[2]
  const run=dx*e.nx+dz*e.nz,cross=dx*e.ux+dz*e.uz
  if(run<.5||abs(cross)>run*.86)return 0
  const limit=road.d-road.r[4]*.5-1.14
  if(limit<1.32)return 0
  const reach=min(limit,11)*run/road.d,width=min(span*.28,.74)
  const shift=cross/run
  const available=(along,out)=>{
    const [a,,b]=p(along,.017,out)
    return lot.outside(a,b)
  }
  let length=0
  for(let d=.756;d<=reach;d+=.593){
    if(!available(x+shift*d-width,d)||!available(x+shift*d+width,d))break
    length=d
  }
  // At the bend on Požarevački put the triangulated asphalt flares
  // beyond the centre-line estimate. End the paving at its real edge.
  if(id===-2362)length=min(length,3.54)
  if(length<1)return 0
  const n=max(1,round(length/.71))
  const color=choose(rnd,[0xaea49a,0xaaa9a2,0xc0b599,0x9e938a])
  const a=(sign,d,y)=>p(x+shift*max(0,d-.812)+sign*width,y,d)
  trim.face(a(-1,length,.034),a(1,length,.034),a(1,0,.034),a(-1,0,.034),0x625b51)
  for(let j=0;j<n;j++){
    const l=(j+.018)*length/n,u=(j+.983)*length/n
    const k=.96+rnd()*.12
    wall.face(a(-1,u,.047),a(1,u,.047),a(1,l,.047),a(-1,l,.047),color,[0,u*.4,width*.8,l*.4],k)
  }
  return length
}

const homeAPI={box,strip,label,coated,shadeBand,plain,downpipe,condenser,detailWindow}
const tightHomeAPI=tightFinish20(homeAPI)
const apartmentAPI={...homeAPI,terrace,edge,doorway,storefront,condenser,downpipe}
function houseCanopy(r,p,s,x,w,deep){
  const {trim,tile}=r,frame=s.wood?0x6b4833:0x594435
  const y=2.801,h=.417,d=deep?1.181:.911
  const l=x-w*.5,u=x+w*.5
  const a=p(l,y,d),b=p(x,y+h,d),c=p(u,y,d),k=p(l,y,-.083),m=p(x,y+h,-.083),n=p(u,y,-.083)
  tile.face(a,b,m,k,0xeec5b4,[0,0,.362,d/4])
  tile.face(b,c,n,m,0xeec5b4,[0,0,.362,d/4])
  trim.face(a,c,b,null,frame)
  trim.face(a,k,n,c,0x533825)
  trim.face(p(l+.171,y+.039,d+.017),p(u-.171,y+.039,d+.017),p(x,y+h-.071,d+.017),null,s.ivory)
  for(let v of [l,u]){
    box(trim,p,v,y-.042,d*.45,.09,.162,d+.173,frame,true)
    if(deep){
      box(trim,p,v,y*.5,d-.195,.099,y,.104,frame,true)
      box(trim,p,v,.277,d-.195,.199,.516,.218,s.socle,true)
      strip(trim,p,v,y-.156,d-.081,.197,.096,.176,frame)
    }
  }
}

function metalTerrace(r,p,x,y,w,rnd,paint,s){
  const {trim,lod}=r,z=1.048
  const l=x-w*.5,u=x+w*.5
  box(trim,p,x,y-.029,.523,w+.12,.187,1.126,paint,true)
  if(lod<2){
    label(r.panes,p,x,y+.557,z,w,.91,r.atlas.rects.rail0)
    return
  }
  const iron=s.railColour||choose(rnd,[0xe7e5d7,0xe3d7c9,0x615145,0x393939])
  if(s.lamellae||s.site?.deep){
    for(let j=0;j<6;j++)strip(trim,p,x,y+.157+j*.181,z,w,j===5?.063:.043,.062,iron)
    for(let j=0;j<=Math.ceil(w/1.32);j++)strip(trim,p,l+j*w/Math.ceil(w/1.32),y+.579,z-.03,.05,1.065,.043,iron)
    for(let u of [l,x+w*.5])for(let j=0;j<6;j++){
      const h=y+.157+j*.181
      trim.face(p(u,h,.04),p(u,h,z),p(u,h+.046,z),p(u,h+.046,.04),iron)
    }
    return
  }
  const n=max(1,round(w/.218))
  if(!infill20(homeAPI,r,p,s,x,y,w,z,iron))for(let k=0;k<=n;k++){
    const x=l+k*w/n
    label(trim,p,x,y+.567,z,k%5===0?.048:.026,.966,plain,iron)
  }
  for(let y1 of [y+.153,y+.976,y+1.09]){
    strip(trim,p,x,y1,z+.032,w+.06,.047,.081,iron)
    for(let sign of [-1,1]){
      const u=x+w*.5*sign
      trim.face(p(u,y1,.01),p(u,y1,z),p(u,y1-sign*.056,z),p(u,y1-sign*.056,.01),iron)
    }
  }
  for(let x1 of [l,u])for(let k=0;k<5;k++){
    const a=.127+k*.18,dir=x1===l?1:-1
    trim.face(p(x1,y+.136,a),p(x1,y+.136,a+dir*.029),p(x1,y+1.062,a+dir*.029),p(x1,y+1.062,a),iron)
  }
  if(rnd()<.5){
    box(trim,p,x+.51,y+.837,z+.096,.83,.191,.169,0xb8734e,true)
    for(let i=0;i<14;i++){
      const u=x+.47+(rnd()-.5)*.84
      trim.face(p(u-.08,y+.91,z+.152),p(u+.081,y+.892,z+.138),p(u+.034,y+1.022+rnd()*.182,z+.176),null,choose(rnd,[0x627a32,0x4d633a,0xb13950,0xd2ad76]))
    }
  }
}

function domestic(r,e,s,rank,rnd){
  const {trim,panes,lod,atlas}=r,{len,p}=e,{height:H,base,level,ivory,seed,wallColor}=s
  const main=rank===0,full=lod===2
  const variant=seed%6,colors=s.wood?[8,9,10,13,17,19]:[4,6,12,12,14,15,16,18]
  const cols=clamp(round((len-.319)/[3.67,3.48,3.84,4.07,3.4,3.88][variant]),1,12)
  const margin=min(.45,len*.05),pitch=(len-2*margin)/cols
  const center=k=>margin+pitch*(k+.5)
  const door=variant===0?0:variant===3?cols-1:floor((cols-1)*.5)
  const x0=center(door),rail=main&&s.floors>1&&len>5.43&&(variant!==1||s.railColour)
  const garage=main&&cols>2&&pitch>3.116&&s.floors>1&&(variant===2||seed%7===2)
  const veranda=main&&full&&!e.tight&&!rail&&len>5.67&&variant%2===0
  if(s.id===398385714&&(main||e.nx<-.8))
    return corner19({box,strip,detailWindow,doorway},r,e,s,main,x0)
  if(s.site?.windows&&main){
    // Keep the established opening in the street fence. Inside these
    // courtyards the approach turns alongside the house to a side door.
    if(full)r.lot?.access?.(p(x0,.02,.14),false)
    if(full&&!e.tight&&s.site.garden){
      const w=min(len*.321,3.2)
      for(const x of [len*.25,len*.75])hedge(homeAPI,r,p,x,w,rnd)
    }
    return cottage(homeAPI,r,e,s)
  }
  let path=0
  if(full&&main&&!e.tight&&len>3)path=pathToDoor(r,e,x0,pitch,rnd,s.id)
  if(full){
    dwelling(s.home20&&e.tight?tightHomeAPI:homeAPI,r,e,s,rank,cols,pitch,x0,rail,garage)
    if(main)cornice(homeAPI,r,e,s)
    if(main&&s.site?.ac&&!e.tight&&len>4.36)condenser(r,p,len-.729,base-.63)
  }
  if(full&&len>2.21){
    if(main||rank===1)downpipe(r,p,main?.184:len-.166,H)
    strip(trim,p,len*.5,.427,.076,len,.056,.089,s.socle)
    if(variant===4&&main&&!s.brick){
      for(let u of [.207,len-.207])strip(trim,p,u,H*.5,.084,.247,H-.129,.098,ivory)
      if(s.floors>1)strip(trim,p,len*.5,base,.091,len,.158,.09,ivory)
    }
  }
  if(len<2.26)return
  for(let f=0;f<s.floors;f++){
    const y=f?base+(f-1)*level:0
    for(let k=0;k<cols;k++){
      const x=center(k)
      if(main&&!f&&full&&(k===door||garage&&k===cols-1))r.lot?.access?.(p(x,.02,.14),garage&&k===cols-1)
      if(main&&!f&&garage&&k===cols-1){
        const w=min(3.53,pitch-.134)
        label(panes,p,x,1.233,.105,w,2.36,atlas.rects.garage)
        if(full)strip(trim,p,x,2.464,.174,w+.156,.133,.161,zinc)
        continue
      }
      if(main&&!f&&k===door){
        const built=porch19(homeAPI,r,e,s,x,pitch,rail,garage,path)
        doorway(r,p,s,x,e.tight?.081:.43,s.wood?0:1,full&&!veranda&&!rail&&!e.tight&&!built)
        if(full)entrance20(homeAPI,r,e,s,x,pitch)
        if(full&&!e.tight&&(veranda||rail||built)){
          box(trim,p,x,1.55,.047,1.393,2.429,.134,ivory)
          for(let i=0;i<3;i++)box(trim,p,x,.076+i*.143,.439-.142*i,1.832-i*.062,.155,.904-i*.274,0xb6aba0)
          if(veranda&&!built)houseCanopy(r,p,s,x,min(2.59,pitch-.316),path>1.4)
          box(trim,p,x+.912,1.337,.067,.237,.347,.147,0x65615c)
          strip(trim,p,x+.912,1.43,.156,.197,.03,.083,0x292929)
        }
        continue
      }
      if(!f&&s.sideEntry===e.a&&k===floor(cols*.5)){
        doorway(r,p,s,x,e.tight?.081:.43,s.wood?0:1,full&&!e.tight)
        continue
      }
      if(rank===2&&f===0&&k%3===1&&seed%2===0)continue
      const b=rail&&f>0&&k===door
      const side=rank===2&&(k+seed)%4===0
      let width=min(pitch-.64,b?1.31:side?.784:[1.61,1.4,1.856,1.93,1.496,1.72][variant])
      if(width<.52)continue
      let h=b?2.278:side?.837:variant===2?1.161:variant===5?1.663:1.422
      const top=y+(b?2.451:side?2.18:2.482)
      const bay=!b&&!side?opening20(s,pitch,k,f,rank,cols,door,width,h):null
      if(bay){width=bay.width;h=bay.h}
      // Keep the same joinery and fabric at both LoDs, even when
      // path or flower geometry consumes a different random sequence.
      const pane=bay?.pane??colors[((seed>>>5)+k*5+f*3)%colors.length]
      const deep=full&&!e.tight&&(main||rank===1&&cols<5)
      if(deep&&bay)casement20(homeAPI,r,e,s,x,top,bay)
      else detailWindow(r,p,s,x,top-h*.5,width,h,pane,false,deep)
      if(!b&&(main||rank===1&&cols<5)&&!shutters19(homeAPI,r,e,s,x,top,width,h,k,pitch,main)&&s.shutters)roller(homeAPI,r,e,s,x,top,width,h,k)
      if(!full)continue
      if(deep)homeWindow(homeAPI,r,e,s,x,top,width,h,k,main,b)
      if(!b&&deep){
        if(!s.brick)shadeBand(trim,p,x,top-h-.089,.019,width+.217,.213,wallColor)
      }
      if(f===0&&main&&path>1.95&&seed%3!==1&&k!==door&&!s.site?.dual)
        hedge(homeAPI,r,p,x,min(2.86,pitch-.532),rnd)
      if(!e.tight&&main&&k===cols-1&&width>1.24&&!s.site&&seed%7===0&&(!rail||f===0))condenser(r,p,x+.298,y+.811)
    }
    if(f>0&&rail){
      const w=variant===3?min(pitch*1.36,len-.56):len-.47
      const x=clamp(x0,w*.5+.232,len-w*.5-.232)
      if(full)shadeBand(trim,p,x,y-.137,.021,w,.388,wallColor)
      if(!balcony19(homeAPI,r,e,s,x,y,w,x0,garage,pitch))metalTerrace(r,p,x,y,w,rnd,variant===4?ivory:wallColor,s)
      if(f===1&&s.site?.dual&&!e.tight){
        // Ground-floor railings return to the facade before the steps.
        for(const [a,b] of [[x-w*.5,x0-1.08],[x0+1.08,garage?len-pitch-.43:x+w*.5]])
          if(b-a>1.72){
            metalTerrace(r,p,(a+b)*.5,.332,b-a,rnd,ivory,s)
            // V20, Dečanska 5. Recess the plinth behind the slab,
            // leave the steps open and never extend past the returns.
            if(s.id===-6125)box(trim,p,(a+b)*.5,0,.463,b-a-.12,.434,.946,s.socle)
          }
      }
      if(full&&s.site?.deep&&f===s.floors-1){
        box(trim,p,x,H+.043,.739,w+.407,.169,1.671,0x3d5442,true)
        for(const u of [x-w*.5,x+w*.5])box(trim,p,u,(y+H)*.5,.931,.064,H-y,.064,0x3d5442)
      }
      if(full&&f===1&&!e.tight&&w>7.9&&seed%5===0)for(let u of [x-w*.5+.14,x+w*.5-.14]){
        box(trim,p,u,y*.5,.92,.211,y,.219,ivory,true)
        box(trim,p,u,.283,.92,.302,.566,.302,s.socle,true)
        box(trim,p,u,y-.211,.92,.349,.179,.348,ivory,true)
      }
    }
  }
}


function doorway(r,p,s,x,y,variant,full) {
  const {trim,panes,atlas}=r,h=2.29,w=1.22
  if(full){
    box(trim,p,x,y+h*.5,.046,w+.19,h+.08,.146,s.ivory)
    for(let i=0;i<3;i++)box(trim,p,x,.075+i*.145,.43-.138*i,1.87-i*.057,.15,.89-i*.258,0xaaa299)
    box(trim,p,x,y+h+.139,.47,1.87,.089,1.02,iron,true)
    strip(trim,p,x,y+h+.17,1.01,1.89,.094,.18,0x86786c)
    for(const k of [-1,1]) {
      const u=x+.71*k
      trim.face(p(u,y+h+.06,.01),p(u,y+h+.06,.92),p(u,y+h-.39,.01),null,0x403738)
    }
    strip(trim,p,x-.921,y+h-.342,.089,.118,.224,.11,0x6e6757)
    box(trim,p,x+.93,y+1.17,.051,.31,.37,.128,0x55504c)
    strip(trim,p,x+.93,y+1.245,.13,.24,.027,.015,0x241d19)
  }
  const key=s.houseType?'entry'+s.entry:'d'+variant
  label(panes,p,x,y+h*.5,.132,w,h,atlas.rects[key])
}

function balcony(r,p,s,x,y,width,older,rnd){
  const {trim,panes,atlas}=r
  const left=x-width*.5,right=x+width*.5,z=.96
  if(s.apartment)shadeBand(trim,p,x,y,.023,width+.13,.6,s.wallColor)
  box(trim,p,x,y+.084,.48,width+.17,.173,1.03,s.ivory,true)
  box(trim,p,x,y+1.096,z,width+.072,.076,.073,iron,true)
  if(older) {
    const count=clamp(round(width/.218),8,19)
    for(let i=1;i<count;i++){
      const u=left+width*i/count
      label(trim,p,u,y+.654,z,.029,.89,plain,iron)
      if(i%2===0)label(trim,p,u,y+.84,z+.005,.064,.075,plain,iron)
    }
    strip(trim,p,x,y+.34,z+.01,width,.035,.053,iron)
    strip(trim,p,x,y+.92,z+.01,width,.031,.053,iron)
  }else{
    label(panes,p,x,y+.59,z,width,.76,atlas.rects['rail'+(s.seed%2)])
    label(trim,p,x,y+.185,z,width,.087,plain,s.accent)
  }
  for(const u of [left,right]){
    box(trim,p,u,y+.61,.973,.071,.96,.073,iron,true)
    strip(trim,p,u,y+1.096,.988,.078,.076,.99,iron)
    if(!older) {
      trim.face(p(u,y+.21,.02),p(u,y+.21,z),p(u,y+.95,z),p(u,y+.95,.02),s.accent)
      trim.face(p(u,y+.21,z),p(u,y+.21,.02),p(u,y+.95,.02),p(u,y+.95,z),s.accent)
    }
  }
  if(rnd()<.37) {
    box(trim,p,x+.24,y+1.22,z,.86,.22,.239,0x8f4b35,true)
    for(let j=0;j<11;j++){
      const u=x+.24+(rnd()-.5)*.87,t=y+1.31+.17*rnd()
      trim.face(p(u-.084,t-.069,z+.07),p(u+.076,t-.036,z+.06),p(u+.16*rnd(),t+.12,z-.02),null,choose(rnd,[0x496333,0x617839,0x684538,0x7a9a47,0xb4404b]))
    }
  }
}

function canopy(r,p,x,w,y,index,frame,id) {
  const {trim,panes,atlas}=r
  // Keep the fixing below the shop sign. On these low lintels the original
  // fall and valance crossed the walking envelope over the raised pavement.
  const short=id===397312905||id===397312906||id===397312907||id===825784740
  const l=x-w/2,h=x+w/2,front=1.38,rear=.17,low=short?max(2.36,y-.44):y-.44
  const hem=short?.116:.25
  const uv=atlas.rects['awning'+index]
  panes.face(p(l,low,front),p(h,low,front),p(h,y,rear),p(l,y,rear),white,uv)
  panes.face(p(l,y-.02,rear),p(h,y-.02,rear),p(h,low-.02,front),p(l,low-.02,front),white,uv,.76)
  label(panes,p,x,low-hem*.5+.002,front,w,hem,uv)
  strip(trim,p,x,low-hem+.03,front+.012,w,.026,.054,frame)
  box(trim,p,x,y+.021,.158,w+.11,.117,.223,frame)
  for(const u of [l+.12,h-.12]){
    trim.face(p(u,low-.12,.12),p(u,low-.12,front),p(u,low-.07,front),p(u,low-.07,.12),frame)
    trim.face(p(u,low-.07,.12),p(u,low-.07,front),p(u,low-.12,front),p(u,low-.12,.12),frame)
  }
}

function storefront(r,edge,s,name,rnd,local,entrance) {
  const {trim,panes,atlas,lod}=r,{len,p}=edge
  // A backing panel spans the shallow ground floor and the unrestricted
  // sign band above it. Keep its entire face at the ground-floor setback.
  // Otherwise its upper edge leans out through both windows and the door.
  const backing=(u,y,v)=>{
    const point=p(u,0,v)
    point[1]=y
    return point
  }
  const count=clamp(round(len/8.45),1,8),pitch=(len-.36)/count
  for(let i=0;i<count;i++){
    const w=pitch-.32,x=.18+pitch*(i+.5)
    if(w<2.3)continue
    const pharmacy=s.pharmacy&&edge.nz<-.89&&i===count-1
    const style=s.civic?15:pharmacy?1:s.blue?[3,0,7,5,9,8][i%6]:
      s.marketRow?(s.marketRow+i*7)%15:s.mixed?(s.seed+i*7+round(edge.len))%15:floor(rnd()*15)
    const idx=[2,2,0,7,0,5,4,6,3,1,7,3,6,6,7,6][style]
    const canopyStyle=s.blue?4:floor(rnd()*4),enabled=w>3&&!s.civic&&(s.blue||rnd()<.58)
    const frame=[0x554237,0x2a3436,0x484b4a,0xd2cabc][idx%4]
    const sign=i===0&&name?atlas.signName(name):!s.model&&!s.civic&&s.seed%4===2&&i===0?'sign'+style:null
    const boxHeight=s.base-.4,doorW=clamp(w*.24,1.19,1.91),display=(w-doorW)*.5
    if(local){
      popBay20({box,strip,label},r,edge,s,local,entrance,i,x,w,doorW)
      continue
    }
    if(lod===2){
      box(trim,backing,x,boxHeight/2,.015,w+.11,boxHeight,.13,frame)
      box(trim,p,x,.081,.19,doorW+.31,.17,.45,0xaba499)
      for(const dir of [-1,1]){
        const u=x+.5*dir*(doorW+display)
        box(trim,p,u,.218,.119,display,.24,.237,0x877e71)
        strip(trim,p,x+dir*w*.5,1.54,.183,.122,2.94,.136,frame)
        strip(trim,p,x+dir*doorW*.5,1.48,.165,.081,2.71,.104,frame)
      }
    }
    label(panes,p,x,1.49,.118,doorW,2.73,atlas.rects['d'+(2+idx%2)])
    for(let side of [-1,1]) {
      const u=x+side*(display+doorW)*.5
      const alternate=[3,2,7,6,6,6,5,2]
      label(panes,p,u,1.574,.118,display,2.536,atlas.rects['display'+(side<0?idx:alternate[idx])])
    }
    const pos=boxHeight-.38
    if(lod===2){
      box(trim,p,x,pos,.151,w+.12,.85,.26,frame)
      strip(trim,p,x,boxHeight+.074,.313,w+.28,.077,.34,iron)
      if(enabled)canopy(r,p,x,w-.08,pos-.445,canopyStyle,frame,s.id)
      if(sign&&style===1){
        const u=x-w*.5+.17
        box(trim,p,u,2.87,.57,.055,.065,1.02,iron,true)
        box(trim,p,u,2.74,.93,.59,.18,.17,0x27ad86,true)
        box(trim,p,u,2.74,.93,.18,.59,.158,0x38c887,true)
      }
    }
    if(sign)label(panes,p,x,pos,.295,min(w-.044,5.77),.788,atlas.rects[sign])
    else{
      label(panes,p,x,pos,.293,w,.73,atlas.rects['glass'+idx%4],0xcac4b1)
      if(lod===2)for(let u=x-w*.5;u<x+w*.5-.11;u+=w/4)strip(trim,p,u,pos,.328,.057,.781,.071,frame)
    }
  }
}

// Baked occlusion directly below a cornice, canopy or concrete slab.
function shadeBand(trim,p,x,y,z,w,h,color){
  const a=x-w*.5,b=x+w*.5
  trim.face(p(a,y-h,z),p(b,y-h,z),p(b,y,z),p(a,y,z),color,plain,[.89,.89,.29,.29])
}

function arcade(r,edge,s,index) {
  const {panes,trim,atlas,lod}=r,{p,len}=edge
  const bays=max(1,round(len/3.72)),span=len/bays
  const spring=2.36,brow=s.base-.94,reach=.602,stone=0xdbcdb9
  label(trim,p,len*.5,s.base*.5,.02,len,s.base,plain,0x695452)
  for(let j=0;j<bays;j++){
    const x=span*(j+.5),width=span-.31,k=index+j
    const door=k%3===0
    const opening=door?'d3':'display'+[2,3,7,6,4,5,1,6][k%8]
    const w=door?min(1.72,width-.07):width+.06
    label(panes,p,x,2.07,.056,w,2.92,atlas.rects[opening],0xe3ddcf)
    if(door&&width>w){
      const side=(width-w)*.5
      for(let dir of [-1,1])label(panes,p,x+(w+side)*dir*.5,2.07,.055,side,2.92,atlas.rects.display3,0xc6bab5)
    }
    const n=lod===2?9:5
    const arch=t=>[x-.5*width*cos(t*PI),spring+(brow-spring-.19)*sin(t*PI)]
    let [a,ha]=arch(0)
    for(let m=1;m<=n;m++){
      const [b,hb]=arch(m/n)
      trim.face(p(a,ha,reach),p(b,hb,reach),p(b,brow,reach),p(a,brow,reach),stone)
      if(lod===2){
        trim.face(p(a,ha,.08),p(b,hb,.08),p(b,hb,reach),p(a,ha,reach),0x87796c,plain,[.48,.48,.84,.84])
        trim.face(p(a,ha,reach+.02),p(b,hb,reach+.02),p(b,hb+.106,reach+.02),p(a,ha+.106,reach+.02),s.ivory)
      }
      a=b;ha=hb
    }
    for(let dir of [-1,1]){
      const u=x+dir*(width+.155)*.5
      if(lod===2){
        box(trim,p,u,(brow+.52)*.5,.33,.157,brow-.52,.561,stone)
        strip(trim,p,u,spring,.66,.194,.116,.62,s.ivory)
        strip(trim,p,u,.76,.69,.188,.36,.66,0xa89183)
      }else label(trim,p,u,brow*.5,.61,.157,brow,plain,stone)
    }
    if(door&&lod===2){
      for(let n=0;n<3;n++)strip(trim,p,x,.108+n*.208,1.27-.236*n,2.11,.211,.89,0x9d9186)
    }else if(!door)label(panes,p,x,.31,.63,min(1.2,width),.32,atlas.rects.shutter,0x9f9389)
  }
  box(trim,p,len*.5,.312,.33,len,.625,.59,0x925e54)
  box(trim,p,len*.5,(s.base+brow)*.5,.308,len,.95,.603,stone)
  if(index%3===1)label(panes,p,len*.5,s.base-.465,.623,min(4.04,len-.43),.679,atlas.rects['sign'+[13,7,2,1,3,8,12,0][index]])
  if(lod===2){
    strip(trim,p,len*.5,.628,.731,len,.108,.749,0xc3afa1)
    strip(trim,p,len*.5,brow,.704,len,.104,.742,s.ivory)
    strip(trim,p,len*.5,s.base-.046,.778,len,.146,.814,s.ivory)
    shadeBand(trim,p,len*.5,s.base-.117,.612,len,.28,stone)
  }
}

// Street survey aligned to the winding of the source footprints. The upper
// elevations use the outlines as anchors. Styles, heights and decorative
// details are visual estimates from the city and ACO photographs, not a
// cadastral survey of individual rooms. The retail level is a separate pass.
const frontage=new Map()
function row(id,edges,model,floors,color,finish='flat',level=3.05,base=3.76){
  frontage.set(id,{edges,model,floors,color,finish,level,base})
}
// North entrance from Trg Stevana Sinđelića.
row(397312906,[0,1,2,8],'sky',4,0xa1d2d7,'hip',3.04,3.87)
row(397312907,[3],'stone',5,0xcbb9ac,'flat')
row(397312913,[2,3],'ornamented',2,0xe3bb72,'hip',4.28,4.28)
row(397312912,[2],'butter',2,0xf9c56d,'hip',3.62,4.07)
row(397312911,[5],'stair',3,0xf5edda,'flat',3.13)
row(397312910,[2],'lime',2,0xbfc8aa,'streetPitch',4.24,4.11)
row(397312909,[2],'butter',2,0xb0bc9d,'streetPitch',4.24,4.11)
row(397312699,[3],'lime',2,0xe4dcca,'streetPitch',3.002,3.651)
row(397312698,[4],'tiles',1,0xd1c0aa,'streetPitch',3.26,3.881)
row(397312697,[2],'fresh',1,0xe4ceac,'streetPitch',3.26,4.141)
row(397312696,[2],'storey',2,0xdbd4c9,'flat',2.968,3.658)
row(397312695,[3],'shuttered',3,0xe3c897,'streetPitch',3.148,3.694)
row(397312694,[2],'apricot',3,0xecad7b,'streetPitch')
// Fountain. The two centres face each other across the pedestrian axis.
row(397312905,[1,2,3],'salmon',6,0xd2a392,'flat',2.96,3.62)
row(397312690,[0,1,2,3],'mansard',6,0xe1d8ce,'flat',2.94,3.61)
row(397312691,[3,4,5,6],'vibohor',2,0xe9e4dc,'flat',5.746,3.54)
row(397312693,[4],'evropa',3,0xe7b5a3,'flat',3.45,3.64)
row(397313713,[3],'drum',3,0xe7b5a3,'flat',3.45,3.64)
row(397313714,[3],'evropa',3,0xe7b5a3,'flat',3.45,3.64)
// South of the shopping galleries towards Trg 22. oktobra.
row(825784740,[0,1,12],'steel',2,0xe4ded6,'flat',3.21)
row(825784739,[1],'lime',2,0xeaddbb,'hip',3.36)
row(397364913,[0],'butter',2,0xe9bf8c,'hip',3.8)
row(397364912,[1],'steel',2,0xe8d6bc)
row(397364911,[0],'butter',1,0xe0c29b,'hip',3.5,4.43)
row(397364910,[0],'apricot',2,0xd3b9a3,'gable')
row(397364909,[0],'lime',2,0xd8dbbc,'hip',3.73)
row(397314692,[0,1,2],'butter',1,0xeadab8,'hip',3.55,4.23)
row(397314693,[2,3],'butter',2,0xefe1c9,'hip',3.557,3.959)
row(397314694,[2],'butter',2,0xe1c6a0,'hip',3.468,3.937)
row(397314092,[0],'lime',1,0xd4c399,'hip',3.44,4.11)
row(397314094,[0],'butter',1,0xd1ae98,'gable',3.4,4.34)
row(397314095,[0],'stone',4,0xd9bcab)
row(397314096,[0,1,2],'mansard',5,0xe0d5c5)

function assignedEdges(b,edges){
  const set=new Set()
  for(const entry of b.shops||[]){
    if(Number.isInteger(entry.edge)&&edges[entry.edge]){set.add(entry.edge);continue}
    let best=Infinity,which=-1
    for(let i=0;i<edges.length;i++){
      const {a,len,ux,uz,nx,nz}=edges[i]
      const x=entry.x-a[0],z=entry.z-a[1],u=x*ux+z*uz
      const error=hypot(x*nx+z*nz,u-clamp(u,0,len))+
        (Number.isFinite(entry.a)?1.7*(1-nx*sin(entry.a)-nz*cos(entry.a)):0)
      if(error<best){which=i;best=error}
    }
    if(which!==-1)set.add(which)
  }
  return set
}

// A ruled surface with a pair of overhanging cornices. Defining the section
// along the wall lets the soffit and the silhouette follow the same curve.
function cove(mesh,p,left,right,d0,d1,base,top,color,depth){
  const a=p(left,base,d0),b=p(right,base,d1),c=p(right,top,d1),d=p(left,top,d0)
  const backL=depth?d0-depth:0,backR=depth?d1-depth:0
  mesh.face(a,b,c,d,color)
  mesh.face(a,p(left,base,backL),p(right,base,backR),b,color,plain,.51)
  mesh.face(d,c,p(right,top,backR),p(left,top,backL),color)
}
function condenser(r,p,x,y,z=.02){
  box(r.trim,p,x,y,z+.166,.819,.513,.356,0xd4d0c5)
  label(r.panes,p,x,y,z+.35,.793,.479,r.atlas.rects.fan)
  for(let v of [-.274,.274])strip(r.trim,p,x+v,y-.268,z+.299,.037,.054,.293,0x837869)
}

function glazedStair(r,p,s,middle,rad){
  const {trim,panes,atlas,lod}=r,H=s.height,Y=s.base-.113
  const n=lod===1?4:8,cap=H+.42
  const curve=(u,y,push=0)=>{
    const a=(u-.5)*2.14
    return p(middle+(rad+push)*sin(a)/sin(1.07),y,.081+2.344*(cos(a)-cos(1.07))+push*.736)
  }
  for(let k=0;k<n;k++){
    const u=k/n,v=(k+1)/n
    const front=(mesh,b,t,z,c,uv=plain)=>mesh.face(curve(u,b,z),curve(v,b,z),curve(v,t,z),curve(u,t,z),c,uv)
    for(let f=1;f<s.floors;f++){
      const y=s.base+(f-1)*s.level,h=s.level
      front(panes,y-.088,y+h,0,white,atlas.rects.glass0)
      front(trim,y-.111,y+.154,.036,0x4f453e)
      front(trim,y+h*.57,y+h*.594,.033,0x5a524b)
    }
    trim.face(curve(u,Y,.04),curve(u+.012,Y,.04),curve(u+.012,H,.04),curve(u,H,.04),0x423c38)
    front(trim,H-.07,cap,.102,0xf1e9d6)
    front(trim,cap-.027,cap+.126,.177,0x786355)
    front(trim,Y-.011,Y+.124,.079,0x786355)
    const inner=(u,y)=>p(middle+rad*sin((u-.5)*2.14)/sin(1.07),y,-.21)
    trim.face(curve(u,Y,.051),inner(u,Y),inner(v,Y),curve(v,Y,.051),0x766557)
    trim.face(curve(u,cap+.126,.177),curve(v,cap+.126,.177),inner(v,cap+.126),inner(u,cap+.126),0x776c62)
  }
  trim.face(p(middle+rad+.18,H,-.19),p(middle-rad-.18,H,-.19),p(middle-rad-.18,cap+.126,-.19),p(middle+rad+.18,cap+.126,-.19),0x918377)
  for(const sign of [-1,1])box(trim,p,middle+sign*rad,(cap+Y)/2,.087,.264,cap-Y,.37,0x67584f,true)
}


// Three attached footprint records form one galleria. The two wings are
// set out separately so the rotunda can bridge the change in street angle.
function evropa(r,e,s,rnd){
  const {trim,panes,atlas,lod}=r,{p,len}=e
  const H=s.height,Y=s.base,L=s.level,rose=0xb37969,stone=0xf5e5d8
  const paint=0x563e39,full=lod===2,ceramic=atlas.rects.ceramic
  if(s.model==='drum'){
    const mid=len*.5,rad=len*.461,n=full?18:12
    const cap=H+1.289,bottom=Y-.126
    const curve=(u,y,offset=0)=>{
      const a=(u-.5)*2.45
      return p(mid+(rad+offset)*sin(a)/sin(1.225),y,.263+3.002*(cos(a)-cos(1.225))+offset*cos(a))
    }
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n
      const panel=(mesh,y1,y2,z,col,uv=plain,shade=1)=>{
        mesh.face(curve(u,y1,z),curve(v,y1,z),curve(v,y2,z),curve(u,y2,z),col,uv,shade)
      }
      for(let f=0;f<2;f++){
        const y=Y+L*f
        panel(panes,y+.218,y+L-.112,0,white,atlas.rects['glass'+(i%6===1?3:1)])
        panel(panes,y-.125,y+.219,.074,0xbb7465,ceramic)
        panel(trim,y+.217,y+.276,.091,paint)
        panel(trim,y+L-.181,y+L-.103,.097,paint)
        panel(trim,y+L*.676,y+L*.693,.089,paint)
        if(full)panel(trim,y+.346,y+.397,.077,paint)
      }
      if((i%(n/6))===0){
        const a=u+.024
        for(let t=0;t<4;t++){
          const y=bottom+(H-bottom)*t/4,top=bottom+(H-bottom)*(t+1)/4
          panes.face(curve(u,y,.153),curve(a,y,.153),curve(a,top,.153),curve(u,top,.153),stone,ceramic)
        }
        trim.face(curve(a,bottom,.153),curve(a,bottom,-.039),curve(a,H,-.039),curve(a,H,.153),0xac8c71)
        trim.face(curve(u,bottom,-.039),curve(u,bottom,.153),curve(u,H,.153),curve(u,H,-.039),0xad9789)
      }else if(full&&i%3===2){
        trim.face(curve(u,bottom,.047),curve(u+.005,bottom,.047),curve(u+.005,H,.047),curve(u,H,.047),paint)
      }
      const uv=atlas.rects.evropa,du=uv[2]-uv[0]
      panel(panes,H-.112,cap,.216,white,[uv[0]+u*du,uv[1],uv[0]+v*du,uv[3]])
      panel(trim,H-.16,H-.108,.25,0x171c26)
      panel(trim,cap-.016,cap+.092,.292,0x363a40)
      panel(trim,bottom-.053,bottom+.034,.154,0x745141)
      const inner=(u,y)=>p(mid+rad*sin((u-.5)*2.45)/sin(1.225),y,-.243)
      trim.face(curve(u,bottom,.162),inner(u,bottom),inner(v,bottom),curve(v,bottom,.162),0x86705b)
      trim.face(curve(u,cap+.091,.292),curve(v,cap+.091,.292),inner(v,cap+.091),inner(u,cap+.091),0x736963)
    }
    for(let u of [.176,len-.176])box(trim,p,u,(bottom+H)*.5,.141,.452,H-bottom+.079,.586,0xcfb5a2,true)
    trim.face(p(mid+rad+.279,H,-.243),p(mid-rad-.279,H,-.243),p(mid-rad-.279,cap+.09,-.243),p(mid+rad+.279,cap+.09,-.243),0x524248)
    return
  }
  const north=s.id===397312693,count=north?4:6,width=len/count
  for(let i=0;i<count;i++){
    const x=(i+.5)*width,end=north?i===0:i===count-1
    const n=full?6:3
    const depth=u=>1.004+4*(end?.689:.386)*u*(1-u)
    for(let j=0;j<2;j++){
      const y=Y+j*L,w=width-.296
      shadeBand(trim,p,x,y+L-.084,.022,width,1.626,s.wallColor)
      if(j===0){
        label(panes,p,x,y+1.387,.043,w*.915,2.622,atlas.rects['glass'+(i%3===0?1:0)],0xcebcad)
        if(full){
          for(let u of [x-w*.417,x-w*.156,x+w*.123,x+w*.422])strip(trim,p,u,y+1.382,.111,.072,2.613,.096,paint)
          strip(trim,p,x,y+2.161,.119,w,.075,.094,paint)
        }
      }else{
        label(panes,p,x,y+1.292,.046,w*.784,2.474,atlas.rects['w'+choose(rnd,[12,14,15,16,17,18])],0xf2e0d7)
        if(full&&rnd()<.43)condenser(r,p,x+1.143,y+2.677)
      }
      for(let m=0;m<n;m++){
        const u=m/n,v=(m+1)/n,a=(i+u)*width,b=(i+v)*width
        const d=depth(u),q=depth(v)
        const band=(low,high,color,h=0,uv=plain,shade=1)=>{
          const target=uv===plain?trim:panes
          target.face(p(a,y+low,d+h),p(b,y+low,q+h),p(b,y+high,q+h),p(a,y+high,d+h),color,uv,shade)
        }
        band(-.127,.155,stone,0,ceramic)
        band(.156,.476,rose,.009,ceramic)
        band(.476,.536,paint,.052)
        band(.536,.944,0xaea09a,-.036,atlas.rects.glass3)
        band(.944,1.016,paint,.049)
        trim.face(p(a,y-.127,d),p(a,y-.127,.01),p(b,y-.127,.01),p(b,y-.127,q),0x998578)
        if(full)label(trim,p,a+.019,y+.738,d+.031,.039,.41,plain,paint)
        if(j===1){
          const peak=end?L+.673:L+.159
          const arch=L-(end?.883:.703)+.211*4*u*(1-u)
          const archB=L-(end?.883:.703)+.211*4*v*(1-v)
          const z=end?d:1.05,t=end?q:1.05
          panes.face(p(a,y+arch,z),p(b,y+archB,t),p(b,y+peak,t),p(a,y+peak,z),stone,ceramic)
          trim.face(p(a,y+arch,z),p(a,y+arch,-.038),p(b,y+archB,-.038),p(b,y+archB,t),0x907966)
          cove(trim,p,a,b,z+.116,t+.116,y+peak,y+peak+.109,0x756462)
        }
      }
    }
  }
  for(let j=0;j<=count;j++){
    const x=j*width
    box(trim,p,x,(Y+H-.328)*.5,1.079,.322,H-Y-.029,.387,0xb89983,true)
    if(full){
      for(let k=0;k<4;k++){
        const h=(H-Y-.186)/4
        label(panes,p,x,Y-.12+(k+.5)*h,1.279,.317,h,ceramic,stone)
      }
      strip(trim,p,x,H-.436,1.32,.385,.114,.11,0xd6bba3)
    }
  }
}


function departmentStore(r,e,s,index){
  const {trim,panes,atlas,lod}=r,{p,len}=e,Y=s.base,H=s.height
  // The former department store has four offset, faceted concrete volumes.
  // Its upper floor deliberately has no shop windows.
  const n=index===4?4:index===6?2:1
  const width=len/n,ivory=0xfaf8f5
  let prev=.021
  for(let j=0;j<n;j++){
    const left=j*width,right=left+width
    const u=left+width*.145,v=right-width*.184,mid=(u+v)*.5
    const z=n>1?[1.816,2.338,1.896,1.678][j]:.412
    const top=H+(n>1?[.04,.33,.22,.273][j]:.031)
    // Build the front and chamfers in world metres, including stone seams.
    const surface=(a,b,d0,d1,shade)=>{
      const l=p(a,Y,d0),h=p(b,Y,d1),m=p(b,top,d1),k=p(a,top,d0)
      const w=hypot(b-a,d1-d0),height=top-Y
      panes.face(l,h,m,k,ivory,atlas.rects.limestone,[shade*.829,shade*.829,shade,shade])
      trim.face(l,p(a,Y,-.023),p(b,Y,-.023),h,0x716963)
      trim.face(k,m,p(b,top,-.146),p(a,top,-.146),0x79756c)
      cove(trim,p,a,b,d0+.056,d1+.056,top,top+.066,0x8e8a82,.117)
      cove(trim,p,a,b,d0+.042,d1+.042,Y-.033,Y+.132,0x514f50,.087)
      if(lod===2){
        const seam=(x,v,y,t)=>trim.face(p(x,y,v),p(x+.014,y,v),p(x+.014,t,v),p(x,t,v),0xbeb9b1)
        for(let m=0,count=max(1,round(w/1.43));m<count;m++){
          const t=m/count
          seam(a+(b-a)*t,d0+(d1-d0)*t+.028,Y+.11,top)
        }
        for(let m=1;m<5;m++){
          const y=Y+height*m*.2
          trim.face(p(a,y,d0+.014),p(b,y,d1+.014),p(b,y+.016,d1+.014),p(a,y+.016,d0+.014),0xc6c2b8)
        }
      }
    }
    surface(left,u,prev,z,.834)
    surface(u,v,z,z,1)
    const rear=j===n-1?.021:.229
    surface(v,right,z,rear,.657)
    prev=rear
    if(index===4&&j===1){
      const w=v-u-1.074
      label(panes,p,mid,Y+3.176,z+.052,w,1.089,atlas.rects.department,0xf6f5f3)
    }
    if(lod===2&&width>4.62){
      for(let x of [u+.62,v-.62]){
        for(const y of [Y+.609,top-1.122]){
          box(trim,p,x,y,z+.141,.444,.976,.28,0x787872)
          box(trim,p,x,y,z+.317,.369,1.045,.246,0xd4cfc6)
          strip(trim,p,x,y,z+.462,.236,.998,.057,0xddd7cc)
        }
      }
    }
  }
}

// A low zinc mansard with inset dormers, visible over the shopping centre.
// Only used on rectangular plans. Offsetting each corner retains a common
// ridge line and keeps the sloping parapet from spilling onto the pavement.
function zincMansard(r,poly,edges,s){
  const {trim,panes,atlas,lod}=r,H=s.height,h=2.42
  const upper=poly.map(([x,z],i)=>{
    const {nx,nz}=edges[i],prev=edges[(i+3)%4]
    const d=1.33/(1+nx*prev.nx+nz*prev.nz)
    return [x-d*(nx+prev.nx),z-d*(nz+prev.nz)]
  })
  terrace(r,upper,H+h,0x675952)
  const t=v=>[v[0],H+h,v[1]]
  for(let i=0;i<4;i++){
    const {len,p}=edges[i],next=(i+1)%4
    trim.face(p(0,H),p(len,H),t(upper[next]),t(upper[i]),0x7b6053,plain,[.66,.66,.92,.92])
    if(!lod)continue
    const count=max(1,round((len-2.86)/4.9)),span=(len-2.86)/count
    strip(trim,p,len*.5,H-.062,.218,len,.212,.27,0xa2988b)
    strip(trim,p,len*.5,H+h,-1.22,len-2.19,.147,.315,dark)
    if(lod===2)for(let u=1.51;u<len-1.51;u+=.41)
      trim.face(p(u,H,.031),p(u+.022,H,.031),p(u+.022,H+h,-1.28),p(u,H+h,-1.28),0x513d36)
    for(let k=0;k<count;k++){
      const x=1.43+(k+.5)*span,w=min(span-.46,k%3===0?2.65:1.52)
      const y=H+1.331,z=-.194
      box(trim,p,x,y,z-.566,w,1.613,1.146,0xb6aba0)
      label(panes,p,x,y,z+.031,w-.15,1.49,atlas.rects['w'+(13+(k+i)%6)])
      if(lod===2)box(trim,p,x,y+.88,z-.51,w+.21,.135,1.335,0x6f4d3f,true)
    }
  }
}

function railing(r,p,x,y,z,w,style,paint,rnd){
  const {trim,panes,atlas,lod}=r,full=lod===2
  const l=x-w*.5,h=x+w*.5
  box(trim,p,x,y+.025,z*.48,w+.136,.22,z+.128,style==='sky'?0xd8dedb:0xdfd7c9,true)
  if(!full){
    label(panes,p,x,y+.654,z,w,.891,atlas.rects.rail1)
    return
  }
  const metal=style==='pink'||style==='iron'
  const glass=style==='apricot'||style==='stair'
  const frame=metal?0x633d37:glass?0xafacad:0x645954
  const bottom=y+.163,top=y+1.096
  if(!metal){
    const tint=glass?0xa1afb0:paint
    const high=glass?top-.034:style==='salmon'?top-.31:top-.143
    const panel=glass?panes:trim
    const uv=glass?atlas.rects.glass2:plain
    panel.face(p(l,bottom,z),p(h,bottom,z),p(h,high,z),p(l,high,z),tint,uv)
    trim.face(p(l,bottom,.04),p(l,bottom,z),p(l,high,z),p(l,high,.04),tint)
    trim.face(p(h,bottom,z),p(h,bottom,.04),p(h,high,.04),p(h,high,z),tint)
    if(!glass)strip(trim,p,x,high,z+.045,w+.079,.07,.125,0xaea99d)
  }
  for(let u of [l,h]){
    box(trim,p,u,top,z*.502,.049,.061,z+.061,frame,true)
    if(metal)for(let j=0;j<4;j++){
      const y=bottom+.147+.182*j
      const sign=u<h?1:-1
      trim.face(p(u,y,.06),p(u,y,z),p(u,y+sign*.042,z),p(u,y+sign*.042,.06),frame)
    }
  }
  box(trim,p,x,top,z,w+.067,.064,.064,frame,true)
  if(metal)for(let m=0;m<4;m++)strip(trim,p,x,bottom+.147+.182*m,z,w,.058,.08,frame)
  const n=max(2,round(w/1.23))
  for(let i=0;i<=n;i++)label(trim,p,l+w*i/n,y+.615,z+.027,.057,.986,plain,frame)
  if(rnd()<.19){
    box(trim,p,x-.36,y+1.14,z,.79,.224,.266,0x835849,true)
    for(let j=0;j<17;j++){
      const u=x-.36+(rnd()-.5)*.78,k=y+1.28+.17*rnd()
      trim.face(p(u-.109,k-.115,z+.086),p(u+.099,k-.095,z+.057),p(u,k+.093,z+.131),null,choose(rnd,[0x446331,0x486a31,0xb94250,0x749745,0x4f623f]))
    }
  }
}

function apartmentRow(r,e,s,index,rnd){
  const {p,len}=e,{trim,panes,lod,atlas}=r,{model,base:Y,height:H,level,ivory}=s
  const cyan=model==='sky',pink=model==='salmon',loft=model==='mansard'
  const full=lod===2,span=cyan?3.63:pink?3.996:3.71
  const count=max(1,round(len/span)),pitch=len/count
  const main=cyan&&index===0,pilaster=cyan?0xeae9e1:pink?0xeddccf:0xddd5c6
  const dark=pink?0x68493d:0x56463e
  for(let j=0;j<count;j++){
    const x=pitch*(j+.5)
    const balcony=main?(j%5===1||j===count-1):pink?(index===2?j===1:j%4===1):loft?j%4===0:j%4===1
    const rise=level*(s.floors-1)
    const width=min(3.31,pitch-.131),w=balcony?width-.31:min(pitch-.76,cyan?1.76:loft?2.76:2.27)
    if(w<.63)continue
    if(balcony){
      label(trim,p,x,Y+rise*.5,.022,width,rise,plain,loft?0x767e72:dark)
      if(full)for(let t of [-1,1])box(trim,p,x+t*(width+.091)*.5,(H+Y)*.5,.101,.131,rise,.22,pilaster)
    }
    if(full&&pink&&(j%4===0||j===count-1)){
      const u=j===count-1?len-.114:x-pitch*.5+.087
      box(trim,p,u,(Y+H)*.5,.077,.194,rise,.167,pilaster)
    }
    for(let f=1;f<s.floors;f++){
      const y=Y+(f-1)*level
      const top=y+(cyan?2.461:2.5),h=balcony?2.368:loft?1.52:1.565
      const low=top-h
      const panel=choose(rnd,cyan?[12,13,14,15,16,18,18,19]:[12,14,15,16,17,18,19])
      if(balcony){
        const z=cyan&&f%3===1?.682:pink?1.223:.942
        const color=cyan?0xe9e4db:pink?0xebe2d5:0xbaa797
        label(panes,p,x,top-h*.5,.071,w,h,atlas.rects['w'+panel],0xd2cbc7)
        if(loft&&rnd()<.22){
          label(panes,p,x,y+1.789,z-.04,w,1.57,atlas.rects.w14,0xb3d3bd)
        }
        shadeBand(trim,p,x,y,.026,width+.078,.555,s.wallColor)
        railing(r,p,x,y,z,width,loft?'iron':model,color,rnd)
      }else{
        if(loft){
          label(trim,p,x,low-.317,.029,w,.61,plain,0xd2ac92)
          for(let t of [-1,1])label(trim,p,x+t*(w+.067)*.5,low+.389,.031,.127,2.074,plain,0xb3a397)
        }
        label(trim,p,x,top-h*.5,.036,w+.196,h+.159,plain,cyan?0x625045:0x9f8a7e)
        label(panes,p,x,top-h*.5,.056,w,h,atlas.rects['w'+panel])
        if(!full)continue
        strip(trim,p,x,top+.048,.143,w+.176,.127,.147,panel===13?0x684737:ivory)
        strip(trim,p,x,low-.038,.19,w+.245,.074,.191,ivory)
        shadeBand(trim,p,x,low-.079,.033,w+.221,.23,s.wallColor)
        if(rnd()<.21)condenser(r,p,x+.47,y+.482,.042)
      }
    }
  }
  for(let y=Y;y<H-.39;y+=level){
    const w=cyan?.26:.168
    strip(trim,p,len*.5,y,.196,len,w,.204,pilaster)
    if(full)shadeBand(trim,p,len*.5,y-w*.5,.017,len,.215,s.wallColor)
  }
  box(trim,p,len*.5,H-.069,.136,len,.281,.41,pilaster,true)
  if(full){
    strip(trim,p,len*.5,H+.084,.437,len,.113,.521,dark)
    for(let x=.164;x<len-.134;x+=main?len*.46:len*.95)upperPipe(trim,p,x,Y,H)
  }
}


function upperPipe(trim,p,x,start,end){
  const h=end-start
  if(h<.35)return
  box(trim,p,x,start+h*.5,.113,.097,h,.12,0x736f6a)
  for(let y=start+.23;y<end-.09;y+=2.61)strip(trim,p,x,y,.193,.149,.048,.157,0x584f49)
  strip(trim,p,x,end-.094,.238,.141,.211,.228,0x6b625b)
}

function streetCable(trim,from,to,droop){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z
  const spot=(t,h)=>[x+dx*t,y+dy*t-4*droop*t*(1-t)+h,z+dz*t]
  for(let i=0;i<9;i++){
    const a=spot(i/9,0),b=spot((i+1)/9,0),c=spot((i+1)/9,.021),d=spot(i/9,.021)
    trim.face(a,b,c,d,0x3e3937)
    trim.face(d,c,b,a,0x393635)
  }
}

function stuccoRow(r,e,s,rnd){
  const {trim,panes,atlas,lod}=r,{p,len}=e
  const {base:Y,height:H,level,ivory,model}=s
  const full=lod===2,green=model==='lime',gold=model==='ornamented'
  const width=green?2.68:3.04,count=max(1,round((len-.68)/width)),span=(len-.52)/count
  const front=green||gold?0xebe0cb:0xe4d4bd
  const inside=green?0x969883:gold?0xcb9853:0xc29b76
  if(H>Y){
    const bottom=Y+.043
    const heritage=s.id===397312910||s.id===397312909
    if(heritage&&full){
      // Scored rendering in the older olive-coloured eastern house row.
      const n=Math.ceil((H-Y-.4)/.358)
      for(let q=0;q<n;q++){
        const y=Y+.168+q*.348
        label(trim,p,len*.5,y,.013,len-.375,.019,plain,0x929176)
        for(let x=1.38-q%2*.64;x<len-.28;x+=1.278)
          label(trim,p,x,y+.165,.013,.014,.338,plain,0x929176)
      }
      strip(trim,p,len*.5,Y+.671,.104,len,.078,.111,ivory)
      for(let x=.327;x<len-.34;x+=.252)label(trim,p,x,Y+.401,.058,.123,.361,plain,front)
    }
    for(let u of [.195,len-.195]){
      box(trim,p,u,(H+bottom)*.5,.1,.314,H-bottom,.204,front)
      if(full)for(let y of [Y+.261,H-.553]){
        strip(trim,p,u,y,.224,.429,.183,.232,front)
        strip(trim,p,u,y+.099,.247,.52,.058,.261,ivory)
      }
    }
    for(let k=0;k<count;k++){
      const u=.26+(k+.5)*span,w=min(1.43,span-.774),top=Y+level-.717
      if(w<.66)continue
      const b=(green||gold)&&k===floor(count*.5)
      const h=b?level-.914:2.193
      detailWindow(r,p,s,u,top-h*.5,w,h,k%4,true,full)
      if(full){
        const y=top+.317
        for(const sign of [-1,1])box(trim,p,u+sign*(w*.5+.133),top-h*.5,.085,.074,h+.135,.103,front)
        shadeBand(trim,p,u,top-h-.08,.019,w+.381,.319,s.wallColor)
        if(k%2===1||gold){
          const x1=u-w*.5-.226,x2=u+w*.5+.226
          trim.face(p(x1,y,.091),p(x2,y,.091),p(u,y+.314,.091),null,front)
          trim.face(p(x1+.194,y+.06,.103),p(x2-.194,y+.06,.103),p(u,y+.216,.103),null,inside)
        }
        if(!b){
          label(trim,p,u,Y+.46,.052,w,.484,plain,front)
          label(trim,p,u,Y+.46,.064,w-.083,.379,plain,inside)
          for(let j=-2;j<=2;j++)strip(trim,p,u+j*w*.17,Y+.46,.112,.081,.31,.071,front)
        }
      }
      if(b&&full){
        const panel=min(span+(heritage?.767:.224),3.48)
        balcony(r,p,s,u,Y+.031,panel,true,rnd)
        if(heritage){
          // Cast-iron diamond inserts between pairs of vertical pickets.
          const n=max(3,round(panel/.447)),w=panel/n
          for(let j=0;j<n;j++){
            const x=u-panel*.5+(j+.5)*w
            const bar=(x0,y0,x1,y1)=>trim.face(p(x0-.02,Y+y0,.981),p(x0+.02,Y+y0,.981),p(x1+.02,Y+y1,.981),p(x1-.02,Y+y1,.981),0x403c37)
            for(let k of [-1,1]){
              bar(x,.337,x+k*w*.416,.649)
              bar(x+k*w*.416,.649,x,.974)
            }
          }
        }
        for(let j of [-1,1]){
          const x=u+j*panel*.343
          trim.face(p(x,Y-.423,.02),p(x,Y,.891),p(x,Y,.019),null,front)
          strip(trim,p,x,Y-.161,.456,.161,.31,.411,ivory)
        }
      }
    }
    if(full)upperPipe(trim,p,len-.114,Y,H)
    strip(trim,p,len*.5,Y+.129,.163,len,.126,.173,front)
  }
  for(const [dz,y,h,c] of [[.157,Y-.115,.181,front],[.136,H-.36,.134,front],[.336,H-.111,.201,front],[.398,H+.003,.079,0x897968]])
    strip(trim,p,len*.5,y,dz,len,h,dz+.023,c)
  if(full){
    shadeBand(trim,p,len*.5,H-.439,.022,len,.303,s.wallColor)
    for(let u=.32;u<len-.27;u+=.574)box(trim,p,u,H-.241,.173,.14,.198,.224,ivory)
  }
}

function mixedFacade(r,e,s,rnd){
  const {p,len}=e,{trim,panes,lod,atlas}=r,{model,base:Y,height:H,level,ivory}=s
  const steel=model==='steel',stair=model==='stair',peach=model==='apricot'
  const full=lod===2,paint=0x70534a,panel=peach?0xc6926b:0xece4dc
  const width=stair?len*.619:len
  const n=max(1,round(width/(steel?1.4:3.6))),span=width/n
  box(trim,p,len*.5,Y-.106,.169,len,.167,.362,panel,true)
  if(stair){
    const mid=width+(len-width)*.5
    glazedStair(r,p,s,mid,(len-width)*.469)
  }
  for(let j=0;j<n;j++){
    const x=span*(j+.5)
    const bay=stair?j===0:peach
    if(!steel){
      if(full)box(trim,p,x-span*.5+.101,(H+Y)*.5,.191,.208,H-Y,.39,paint)
      if(bay)label(trim,p,x,(H+Y)*.5,.027,span-.157,H-Y,plain,peach?0x8d654c:0x80524b)
    }
    for(let f=1;f<s.floors;f++){
      const y=Y+level*(f-1),w=min(span-.248,bay?3.62:1.576)
      if(steel){
        label(panes,p,x,y+1.52,.113,span-.08,2.727,atlas.rects['glass'+(j%3===1?1:0)],j%2?0xe1d6cf:0xe3e1dd)
        strip(trim,p,x-span*.5,y+1.521,.188,.119,2.826,.174,paint)
        strip(trim,p,x,y+2.17,.192,span,.071,.127,paint)
        continue
      }
      const h=bay?2.411:1.573,y1=y+2.526-h
      label(trim,p,x,y1+h*.5,.051,w+.19,h+.199,plain,paint)
      label(panes,p,x,y1+h*.5,.071,w,h,atlas.rects['w'+choose(rnd,[12,14,16,18,18])])
      if(bay){
        railing(r,p,x,y,1.031,span-.126,model,panel,rnd)
        if(full&&rnd()<.192)condenser(r,p,x+.471,y+2.718)
      }else if(full){
        strip(trim,p,x,y1-.061,.219,w+.24,.127,.218,panel)
        strip(trim,p,x,y1+h+.156,.137,.24,.249,.143,paint)
      }
    }
  }
  box(trim,p,width*.5,H-.123,.377,width,.38,.861,panel,true)
  strip(trim,p,width*.5,H+.064,.926,width,.112,.926,paint)
  if(full){
    if(peach)upperPipe(trim,p,.149,Y,H)
    if(peach&&len>4.31){
      const u=len*.5
      for(let side of [-1,1])box(trim,p,u+side*len*.418,H+.383,.296,len*.169,.655,.33,0xdfad86,true)
      for(let j=0;j<3;j++)strip(trim,p,u,H+.205+.199*j,.411,len*.718,.071,.104,paint)
      for(let side of [-1,0,1])strip(trim,p,u+side*len*.257,H+.427,.452,.075,.661,.129,paint)
    }
  }
}

// The pale vertical stairwell over Lilly marks the transition from
// shallow domestic balconies to the round bays of the Evropa gallery.
function pharmacyWing(r,e,s,rnd){
  const {p,len}=e,{trim,panes,atlas,lod}=r
  const {base:Y,height:H,level:L}=s,ivory=0xf3ece4,ink=0x643a38
  const w=min(7.63,len*.432),bay=w*.427,stair=w*.306
  const u=bay+stair*.5,x=w-(w-stair-bay)*.5
  const plaster=0xe6c6bf
  box(trim,p,w*.5,(Y+H)*.5,.072,w,H-Y,.177,plaster)
  box(trim,p,bay*.5,H-.224,.616,bay,.627,1.278,ivory,true)
  strip(trim,p,bay*.5,H+.094,1.299,bay,.092,1.319,0x6f4f45)
  box(trim,p,u,(Y+H+1.138)*.5,.332,stair,H-Y+1.138,.695,0xe6ded8,true)
  strip(trim,p,u,H+1.164,.829,stair+.16,.091,.9,ink)
  for(let j of [-1,0,1])strip(trim,p,u+stair*.284*j,H+.508,.778,.146,.843,.114,0xb4a7a2)
  for(let i=0;i<2;i++){
    const y=Y+i*L
    label(panes,p,bay*.5,y+1.507,.203,bay-.298,2.527,atlas.rects['w'+(i===0?18:16)])
    railing(r,p,bay*.5,y,1.123,bay-.152,'pink',ivory,rnd)
    box(trim,p,bay*.712,y+.565,1.119,bay*.549,1.099,.167,ivory,true)
    label(trim,p,x,y+1.716,.187,1.426,1.712,plain,ink)
    label(panes,p,x,y+1.718,.221,1.256,1.522,atlas.rects['w'+(i===0?14:18)])
    strip(trim,p,x,y+2.625,.3,.251,.171,.183,0xb38d81)
    label(trim,p,u,y+1.467,.719,1.502,2.512,plain,ink)
    label(panes,p,u,y+1.49,.75,1.359,2.318,atlas.rects.w18)
    strip(trim,p,u,y+2.806,.836,1.682,.121,.149,0xc4b9b1)
    if(lod===2){
      for(let k=0;k<5;k++)strip(trim,p,u,y+.301+k*.144,.879,1.554,.063,.073,ink)
      for(let k of [-1,1])strip(trim,p,u+k*.519,y+.586,.896,.04,.666,.044,ink)
    }
  }
  for(let k of [-1,1])strip(trim,p,u+k*stair*.46,(H+Y+1.115)*.5,.753,.117,H-Y+1.096,.128,ivory)
  return {p:(x,y,v)=>p(x+w,y,v),len:len-w}
}

function streetElevation(r,e,s,index,rnd,occupied){
  const {p,len}=e
  if(s.id===397312906&&index===0&&r.lod===2){
    // Fine overhead span visible looking back toward Mara in the ACO view.
    streetCable(r.trim,p(9.891,8.05,.083),[-24.104,7.752,60.119],.62)
    box(r.trim,p,9.891,8.04,.142,.147,.225,.229,0x695a4e)
  }
  if(!occupied){
    if(s.id===397312690){
      const count=max(1,round(len/3.56))
      for(let j=0;j<count;j++)detailWindow(r,p,s,len*(j+.5)/count,1.74,1.703,1.583,12+j%8,false,r.lod===2)
    }else storefront(r,e,s,null,rnd)
  }
  if(len<1.7)return
  switch(s.model){
    case 'tiles':
    case 'fresh':
    case 'storey':
    case 'shuttered':return olderShop(r,e,s)
    case 'vibohor':return departmentStore(r,e,s,index)
    case 'drum':
    case 'evropa':return evropa(r,s.id===397312693?pharmacyWing(r,e,s,rnd):e,s,rnd)
    case 'sky':
    case 'stone':
    case 'salmon':
    case 'mansard':return apartmentRow(r,e,s,index,rnd)
    case 'ornamented':
    case 'lime':
    case 'butter':return stuccoRow(r,e,s,rnd)
    default:return mixedFacade(r,e,s,rnd)
  }
}


function downpipe(r,p,u,H){
  const {trim}=r
  // A six-sided gutter runs from the roof lip down to its socket.
  for(let j=0;j<6;j++){
    const a=j*PI/3,b=(j+1)*PI/3
    const v=a=>[u+.061*sin(a),.135+.061*cos(a)]
    const [u1,z1]=v(a),[u2,z2]=v(b)
    trim.face(p(u1,.13,z1),p(u2,.13,z2),p(u2,H-.075,z2),p(u1,H-.075,z1),zinc,plain,[.63,.63,.85,.85])
  }
  for(let y=.57;y<H-.4;y+=2.78)strip(trim,p,u,y,.21,.159,.052,.17,iron)
  box(trim,p,u,.251,.218,.148,.21,.22,iron,true)
}

function detailWindow(r,p,s,x,y,w,h,index,ornate,extra) {
  const {trim,panes,atlas,lod}=r
  const sill=y-h/2,top=y+h/2
  const uv=atlas.rects['w'+index]
  if(lod===2 && extra){
    // The reveals, stone sill, roller blind box and central vertical rail
    // all continue to read at oblique walking angles.
    label(trim,p,x,y+.027,.025,w+.152,h+.15,plain,0x675f52)
    const frame=s.wood?0x966c50:s.ivory
    for(let sign of [-1,1]){
      const u=x+sign*(w/2+.048)
      strip(trim,p,u,y,.106,.094,h+.13,.089,frame)
      trim.face(p(u-.042*sign,sill,.051),p(u-.042*sign,sill,.105),p(u-.042*sign,top,.105),p(u-.042*sign,top,.051),0x9f8f7b)
    }
    strip(trim,p,x,top+.023,.13,w+.215,.114,.132,frame)
    box(trim,p,x,sill-.029,.114,w+.237,.086,.246,s.ivory)
    if(ornate){
      strip(trim,p,x,top+.156,.188,w+.341,.088,.179,s.ivory)
      strip(trim,p,x,top+.243,.208,.25,.201,.165,s.ivory)
      if(sill%3>.35)strip(trim,p,x,sill-.177,.057,w-.174,.098,.06,s.ivory)
    }else if(!s.wood){
      strip(trim,p,x,top-.039,.134,w+.097,.075,.121,0xdad5ca)
    }
  }
  label(panes,p,x,y,lod===2?.056:.105,w,h,uv)
}

function courtyardWindows(r,e,s,index,rnd){
  const {len,p}=e,{trim,panes,atlas,lod}=r
  const full=lod===2,cols=max(1,round(len/3.51)),pitch=len/cols,H=s.height
  const top=H-.57,shadow=0x59423c,ivory=0xe9dfcb
  if(!s.assigned?.has(index)){
    if(index===0||index===8||index===13)storefront(r,e,s,null,rnd)
    else arcade(r,e,s,index)
  }
  if(full){
    strip(trim,p,len/2,s.base,.224,len,.17,.226,ivory)
    strip(trim,p,len/2,s.base+.146,.102,len,.109,.11,0xc5b39e)
    strip(trim,p,len/2,top,.12,len,.092,.121,ivory)
    shadeBand(trim,p,len/2,top-.043,.017,len,.48,s.wallColor)
  }
  for(let j=0;j<cols;j++){
    const x=(j+.5)*pitch
    const twin=(index===0||index===7)&&j===cols-1||index===8&&j===0
    const loggia=index===3||index===6||index===8&&j===3||index===13&&j%4===1
    const w=min(1.92,pitch-.6)
    if(full&&twin){
      label(trim,p,x,(H+s.base)*.5,.023,w+.39,H-s.base-.46,plain,0xd0b9a2)
      for(let sign of [-1,1])strip(trim,p,x+sign*(w+.4)*.5,(H+s.base)*.5,.14,.127,H-s.base-.31,.153,ivory)
    }
    for(let f=0;f<s.floors-1;f++){
      const y=s.base+s.level*f
      if(twin){
        for(let k=0;k<2;k++)label(panes,p,x+(k-.5)*w*.478,y+1.637,.05,w*.46,1.97,atlas.rects['w'+(k+f)%4],0xbc9f87)
        if(full)strip(trim,p,x,y+.608,.218,w+.09,.086,.222,ivory)
      }else if(loggia){
        const width=pitch*.9
        label(trim,p,x,y+s.level*.5,.027,width,s.level,plain,shadow)
        label(panes,p,x,y+1.42,.048,width*.89,2.61,atlas.rects['w'+(8+(j+f)%4)],0xd9c4a9)
        label(panes,p,x,y+.611,.395,width,.961,atlas.rects.rail0)
        if(full){
          for(const k of [-1,1])box(trim,p,x+k*width*.5,y+s.level*.5,.22,.216,s.level,.53,ivory)
          box(trim,p,x,y+.021,.219,width+.167,.183,.526,0xbda78f)
          strip(trim,p,x,y+1.105,.466,width,.08,.083,shadow)
          if(f===s.floors-2)box(trim,p,x,top+.31,.25,width,.242,.551,ivory)
        }
      }else{
        const i=floor(rnd()*4)
        label(panes,p,x,y+1.679,.05,w,1.58,atlas.rects['w'+(i+8)])
        if(full){
          label(trim,p,x,y+1.685,.03,w+.186,1.74,plain,0x68564b)
          strip(trim,p,x,y+.868,.22,w+.267,.09,.218,ivory)
          shadeBand(trim,p,x,y+.816,.019,w+.235,.264,s.wallColor)
          if(rnd()<.64){
            const h=.22+.67*rnd()
            label(panes,p,x,y+2.47-h*.5,.08,w-.021,h,atlas.rects.shutter,0xc8a597)
          }
          strip(trim,p,x,y+2.501,.131,w+.176,.112,.129,shadow)
          if(rnd()<.2){
            box(trim,p,x+.31,y+.471,.188,.71,.439,.355,0xbdb7a9)
            label(panes,p,x+.31,y+.471,.379,.705,.415,atlas.rects.fan)
          }
        }
      }
    }
  }
}

// A single atlas-free wall pass for stained plaster, cladding, blockwork
// and stone. The detail and the weathering fade together with the tile.
function coated(r,p,s,l,t,lo,hi,z,col,finish=0,low=1,high=1,offset=0){
  const {wall,lod}=r
  if(lod===2)wall.coating=[s.age??92,min(255,round((s.height||6)*255/32)),finish||0,(s.seed||0)%255]
  const tex=lod?[offset+l/3.64,lo/3.64,offset+t/3.64,hi/3.64]:plain
  wall.face(p(l,lo,z),p(t,lo,z),p(t,hi,z),p(l,hi,z),col,tex,[low,low,high,high])
  if(lod===2)wall.coating=null
}

function elevation(r,edge,s,rank,edgeIndex,bldg) {
  const {lod,wall,trim,panes,atlas}=r
  const {p,len}=edge
  const {height:H,base,level,floors,wallColor,accent,ivory,seed}=s
  const rnd=sequence(seed^Math.imul(edgeIndex+1,713811))
  const main=rank===0,side=rank===1,full=lod===2
  const enclosure=shade19(s.id,edge.nx,edge.nz)
  // Same base and guidance in all LODs. The sky opens up near the eaves.
  const ambient=y=>1-enclosure*(.08+.245*(1-clamp(y/H,0,1)))
  const activeFront=s.streetSides?.includes(edgeIndex)
  const occupied=!!s.assigned?.has(edgeIndex)
  const shop=occupied||!s.assigned&&s.commercial&&len>(s.mixed?3:3.24)&&(s.mixed?activeFront:main||side&&s.corner&&len>5.8||
    s.pharmacy&&edgeIndex===5||s.blue&&edgeIndex===6)
  const rich=full&&(s.mixed?shop:main||side)
  const u0=(seed%83)*.113+edgeIndex*.712
  const spacing=s.old?2.93:s.apartment?3.25:s.industrial?5.6:3.72
  const cols=clamp(round((len-.13)/spacing),1,27)
  if(lod===0){
    wall.face(p(0,-.17),p(len,-.17),p(len,H),p(0,H),wallColor,s.shed?plain:[0,0,cols,floors],[.53*ambient(0),.53*ambient(0),.93*ambient(H),.93*ambient(H)])
    return
  }
  if(len<.27){
    wall.face(p(0,-.17),p(len,-.17),p(len,H),p(0,H),wallColor,[u0,0,u0+.088,H/3])
    return
  }
  function skin(low,high,shade0,shade1,color){
    coated(r,p,s,0,len,low,high,0,color,high<.5?s.dado:s.skin,shade0*ambient(low),shade1*ambient(high),u0)
  }
  if(full||s.mixed){
    skin(-.17,.415,.24,.76,s.socle)
    skin(.415,1.14,.63,.98,wallColor)
    skin(1.14,H-.571,.98,.918,wallColor)
    skin(H-.571,H,.918,.31,wallColor)
  }else skin(-.17,H,.69,.94,wallColor)
  if((s.id===1250798486||s.id===1250798485)&&edge.nx>.9){
    const w=len*.5,clinic=s.id===1250798486
    for(let j=0;j<2;j++){
      const x=(.5+j)*w
      box(trim,p,x,1.446,.065,w-.13,2.534,.132,0x613d29)
      label(panes,p,x,1.446,.147,w-.36,2.298,atlas.rects[clinic&&j===0?'entry1':'glass0'])
      strip(trim,p,x,2.226,.16,w-.226,.08,.148,0x754631)
      if(s.floors>1)detailWindow(r,p,s,x,s.base+1.58,1.692,1.565,13,false,full)
    }
    if(clinic){
      label(panes,p,w,3.243,.143,2.93,.674,atlas.rects.dr7)
      if(full)for(const x of [.71,2.02,len-.69])condenser(r,p,x,3.855)
    }
    return
  }
  if(s.id===-8800||s.id===397684390){
    const food=s.id===-8800,c=len/2
    const front=food?edge.nz>.72:edge.nx<-.69&&edge.len>12
    if(food&&edge.nx<-.73){
      label(panes,p,c,2.79,.071,3.53,.931,atlas.rects.kiosk7)
      if(full)condenser(r,p,len-1.04,2.32)
    }
    if(!front)return
    const frames=food?0xc2bdaf:0x235341
    const w=Math.min(3.87,(len-2.53)*.5)
    for(const dir of [-1,1]){
      const u=c+dir*(w*.5+.924)
      box(trim,p,u,1.55,.058,w+.162,2.176,.109,frames)
      label(panes,p,u,1.55,.136,w,2.01,atlas.rects[food?'display2':'glass1'])
      box(trim,p,u,1.55,.152,.069,2.05,.066,frames)
      if(food&&full){
        box(trim,p,u,.417,.249,w+.13,.69,.518,0xc73c30)
        box(trim,p,u,.789,.238,w+.199,.086,.558,0xe3e1d3)
      }
    }
    label(panes,p,c,1.353,.116,1.474,2.56,atlas.rects.entry7)
    const color=food?0x9f2424:0x4e672a
    box(trim,p,c,2.761,.193,len,.138,.437,color)
    label(panes,p,c,3.193,.156,3.81,.73,atlas.rects[food?'kiosk7':'trg7'])
    if(full)downpipe(r,p,.12,H)
    return
  }
  if(s.market)return marketFacade(r,edge,s,bldg,edgeIndex,occupied)
  if(occupied&&s.id===397475613&&len>5){
    strip(trim,p,len*.5,3.184,.149,len,.38,.191,0xb43d81)
    if(len>19)for(const x of [2.7,7.6,len-7.6,len-2.7]){
      label(panes,p,x,1.57,.056,4.75,2.57,atlas.rects.glass1,0xbda1b1)
      strip(trim,p,x,.423,.146,4.79,.39,.21,0xbb4389)
    }
    for(const u of [.2,len-.2])box(trim,p,u,1.446,.146,.23,2.883,.274,0xf2e9e1)
  }
  if(occupied&&s.id===397319818&&len>5){
    for(const u of [.46,len-.46])coated(r,p,s,u-.34,u+.34,0,H-.116,.19,0xb97748,5,.73,1)
  }
  if(s.id===397319812&&len>32&&!shop)return hilandar20(apartmentAPI,r,edge,s,rank)
  if(s.block)return apartment(apartmentAPI,r,edge,s,rank,edgeIndex,bldg,shop,occupied,rnd)
  if(s.industrial&&!s.assigned)return workshop(homeAPI,r,edge,s,rank,edgeIndex)
  if(s.kind==='house'&&!s.assigned){
    if(full&&!s.simple&&bldg.poly.length<=4)box(trim,p,len*.5,H-.085,.135,len,.174,.27,dark)
    return domestic(r,edge,s,rank,rnd)
  }
  if(s.id===397312909&&edgeIndex===3)antiqueWing(r,edge,s,edgeIndex)
  if(s.model&&activeFront)return streetElevation(r,edge,s,edgeIndex,rnd,occupied)
  if(s.court&&activeFront){
    courtyardWindows(r,edge,s,edgeIndex,rnd)
    return
  }
  if(full){
    if(rich&&!occupied)strip(trim,p,len/2,.435,.049,len,.062,.056,s.socle)
    if(s.brick&&!occupied&&len>2.2&&s.shed){
      for(let x of [.116,len-.116])label(trim,p,x,H*.5,.023,.201,H,plain,0x968b7b)
      strip(trim,p,len*.5,H-.203,.043,len,.177,.057,0x847971)
    }
    if(s.finish!=='flat'){
      const lip=s.old?.218:.27
      box(trim,p,len*.5,H-.085,lip*.5,len,.174,lip,s.old?ivory:dark)
      strip(trim,p,len*.5,H-.068,lip+.018,len,.119,.135,s.industrial?zinc:iron)
      if(s.old){
        strip(trim,p,len*.5,H-.307,.127,len,.149,.129,ivory)
        strip(trim,p,len*.5,H-.429,.082,len,.046,.092,ivory)
      }
    }
    if(rich&&!occupied&&len>4.8)downpipe(r,p,main?.214:len-.213,H)
    if(rich&&!occupied&&s.old){
      for(let u of [.19,len-.19]){
        strip(trim,p,u,H/2,.087,.29,H-.39,.091,ivory)
        for(let j=0;j<min(9,floor(H/.44)-1);j++)label(trim,p,u,.682+j*.422,.106,.351,.372,plain,ivory)
      }
      for(let y=base-.12;y<H-.6;y+=level)strip(trim,p,len*.5,y,.171,len,.193,.16,ivory)
    }
    if((s.apartment||s.kind==='shop')&&!s.model) {
      for(let y=base;y<H-.16;y+=level){
        strip(trim,p,len*.5,y,.093,len,.103,.098,accent)
        if(s.mixed||rich)shadeBand(trim,p,len*.5,y-.054,.013,len,.263,wallColor)
      }
      if((main||activeFront)&&len>8&&floors>1)for(let u of [1.61,len-1.61])label(trim,p,u,(H+base)/2,.018,2.97,H-base,plain,accent)
    }
  }
  if(len<2.23)return
  const gate=!occupied&&(s.shed||s.industrial)&&main&&len>3.6
  const local=s.kind==='shop'&&!s.assigned&&lukina20(s.id,edgeIndex,shop)
  if((shop&&!occupied)||local)storefront(r,edge,s,main?bldg.name:undefined,rnd,local,shop)
  if(gate){
    const w=min(len-.7,s.industrial?5.29:3.66),h=s.industrial?3.67:2.36
    if(s.shed)return yardGate(homeAPI,r,edge,s,len/2,w,h)
    label(panes,p,len/2,h/2,.111,w,h,atlas.rects.garage)
    if(full)box(trim,p,len/2,h+.041,.115,w+.31,.207,.21,zinc)
  }
  if(s.shed||s.industrial&&gate)return
  const margin=len<5?.124:.265,pitch=(len-margin*2)/cols,doorCol=floor(cols*.48)
  const balconyCol=cols>=4?floor(cols*.62):floor(cols*.5)
  const bal=(s.mixed?activeFront:main)&&len>5.5&&(s.apartment||s.kind==='shop'||s.seed%3===0)
  const old=s.old||s.civic
  const ornate=old&&main
  for(let f=shop||local?1:0;f<floors;f++){
    const bottom=f?base+(f-1)*level:0
    for(let j=0;j<cols;j++){
      const x=margin+(j+.5)*pitch
      if(main&&j===doorCol&&f===0&&!s.industrial){
        // TC Evropa opens flush onto the service walk, without projecting stairs.
        const flush=edge.tight||bldg.id===397313714
        doorway(r,p,s,x,flush?.085:full?.43:.2,s.wood?0:1,full&&!flush)
        continue
      }
      const b=bal&&f>0&&(j===balconyCol||s.apartment&&cols>5&&j===1)
      const w=min(pitch-.41,old?1.42:s.apartment?1.93:s.industrial?2.1:1.59)
      if(w<.52)continue
      const h=(old?1.96:s.industrial?.91:1.49)+(b?.62:0)
      const sill=bottom+(b?.27:s.industrial?1.99:old?1.02:.936)
      const i=old?floor(rnd()*4):s.wood?choose(rnd,[8,9,10,11,13,17]):choose(rnd,[4,5,6,12,14,16,18,19])
      const detailed=rich&&(main||side&&cols<=6)&&(!s.mixed||f<2||b)
      detailWindow(r,p,s,x,sill+h*.5,w,h,i,ornate,detailed)
      if(!full){
        if(b&&s.mixed)label(panes,p,x,bottom+.64,.43,pitch-.06,.93,atlas.rects.rail1)
        continue
      }
      if(s.mixed&&rich&&!detailed&&!b){
        strip(trim,p,x,sill-.04,.22,w+.25,.086,.22,ivory)
        shadeBand(trim,p,x,sill-.084,.023,w+.23,.312,wallColor)
      }
      if(b){
        balcony(r,p,s,x,bottom,min(pitch*1.035,4.19),old,rnd)
      } else if(rich&&!s.industrial&&s.shutters&&pitch-w>1.13){
        for(let sign of [-1,1])label(panes,p,x+sign*(w*.5+.347),sill+h*.5,.117,.46,h,atlas.rects.shutter)
      }
      if(!old&&rich&&!b&&(j===cols-1||s.mixed&&j%5===2)&&f>=1&&rnd()<.48){
        box(trim,p,x+.26,bottom+.49,.183,.842,.52,.365,0xc3c1b9)
        label(panes,p,x+.26,bottom+.49,.377,.825,.501,atlas.rects.fan)
      }
    }
  }
}
function ceilDiv(v,d){return Math.ceil(v/d)}

// The covered produce market in the middle of the block. The four folded
// spans, light gutters and rooflights follow the 2015 opening photographs.
// https://www.infocentrala.rs/svilajnac-dobio-evropsku-zelenu-pijacu-foto/
function produceHall(r,poly,edges){
  const {lod,trim,panes,atlas}=r,full=lod===2
  const shell=0xd5d2c6,pale=0xe6e4db,steel=0x949b9c,screen=0x676e6e
  const [a,b,c,d]=poly
  const coord=(u,h,v)=>{
    const x=midpoint(a,b,u),z=midpoint(d,c,u)
    return [x[0]+v*(z[0]-x[0]),h,x[1]+v*(z[1]-x[1])]
  }
  const eave=3.54
  if(lod)trim.face(coord(0,.099,0),coord(1,.099,0),coord(1,.099,1),coord(0,.099,1),0x797876)
  for(let span=0;span<4;span++){
    const low=span%2===1,peak=low?5.87:7.05
    for(let side=0;side<2;side++){
      const l=(2*span+side)/8,y1=side?peak:eave,y2=side?eave:peak
      const point=(u,v,dy=0)=>coord(l+u/8,y1+(y2-y1)*u+dy,v)
      trim.face(point(0,0),point(1,0),point(1,1),point(0,1),shell)
      if(!lod){
        trim.face(coord(l,0,0),coord(l+.125,0,0),point(1,0),point(0,0),screen)
        trim.face(coord(l+.125,0,1),coord(l,0,1),point(0,1),point(1,1),screen)
        continue
      }
      trim.face(point(1,0,-.153),point(0,0,-.153),point(0,1,-.153),point(1,1,-.153),0xb8b9b3,plain,.56)
      for(const v of [0,1]){
        const start=v,end=1-v
        trim.face(point(start,v,-.25),point(end,v,-.25),point(end,v,.115),point(start,v,.115),steel)
        trim.face(point(start,v,.114),point(end,v,.114),point(end,v+(v?-.01:.01),.114),point(start,v+(v?-.01:.01),.114),pale)
      }
      const t=side?.084:.708
      trim.face(point(t,.045,.02),point(t+.208,.045,.02),point(t+.208,.955,.02),point(t,.955,.02),0x9ab0bb)
      if(full){
        for(let i=1;i<26;i++){
          const v=i/26
          trim.face(point(0,v,.034),point(1,v,.034),point(1,v+.0018,.034),point(0,v+.0018,.034),i%4?0xaeada5:0x707978)
        }
        for(let i=0;i<4;i++){
          const v=.13+i*.248
          trim.face(point(.47,v,-.182),point(.47,v+.056,-.182),point(.52,v+.056,-.182),point(.52,v,-.182),0xffedbc)
        }
      }
    }
  }
  if(!lod){
    for(const e of [edges[1],edges[3]])label(trim,e.p,e.len*.5,eave*.5,0,e.len,eave,plain,screen)
    return
  }
  for(let i=0;i<=4;i++){
    const l=coord(i/4,0,0),t=coord(i/4,0,1)
    const line=edge([l[0],l[2]],[t[0],t[2]])
    box(trim,line.p,line.len/2,eave-.18,0,line.len,.315,.23,steel,true)
    for(let j=0;j<=4;j++){
      if(!full&&j>0&&j<4&&i>0&&i<4)continue
      box(trim,line.p,j*line.len/4,1.75,0,.198,3.5,.198,steel,true)
    }
  }
  function stand(p,x,z,w,col){
    const front=z+.56,rear=z-.56
    box(trim,p,x,.532,z,w,.891,1.12,col,true)
    const trays=atlas.rects.produce
    const close=full&&z>-2
    const n=max(1,round(w/(close?.756:5.5))),step=w/n
    const du=(trays[2]-trays[0])/8,vm=(trays[1]+trays[3])*.5
    for(let j=0;j<n;j++){
      const l=x-w/2+j*step,k=l+step
      if(close){
        const index=(j+round(abs(x)*3))%8,u=trays[0]+index*du
        const h=1.181+.02*((j*3+index)%6)
        const a=p(l,1.042,front),b=p(k,1.042,front),c=p(k,h,z),d=p(l,h,z)
        panes.face(a,b,c,d,white,[u,trays[1],u+du,vm])
        panes.face(d,c,p(k,1.105,rear),p(l,1.105,rear),white,[u,vm,u+du,trays[3]])
        trim.face(p(l,.953,front),p(k,.953,front),b,a,j%3?0x36453c:0x89634a)
        if(j%4===1)label(trim,p,k-.165,1.048,front+.012,.202,.114,plain,0xe5d5a7)
        continue
      }
      const uv=j%2?[trays[2],trays[1],trays[0],trays[3]]:trays
      panes.face(p(l,1.06,front),p(k,1.06,front),p(k,1.244,rear),p(l,1.244,rear),white,uv)
      panes.face(p(l,.946,front+.014),p(k,.946,front+.014),p(k,1.06,front+.014),p(l,1.06,front+.014),white,uv,.82)
    }
    if(close){
      box(trim,p,x,1.23,rear,w,.112,.071,screen,true)
      strip(trim,p,x,.928,front+.045,w,.053,.079,screen)
      strip(trim,p,x,.22,front+.037,w,.176,.081,0x686e6e)
      for(let n=1;n<w/1.26;n++)label(trim,p,x-w*.5+1.26*n,.59,front+.018,.023,.67,plain,screen)
    }
  }
  for(let i=0;i<4;i++){
    const {p,len}=edges[i],x=len*.5
    for(let dir of [-1,1]){
      const w=(len-6.1)/2
      stand(p,x+dir*(2.16+w/2),-1.08,w,0xa8aaa7)
    }
    box(trim,p,x,2.993,.057,4.63,.756,.248,0x565e58,true)
    label(panes,p,x,2.99,.19,4.47,.694,atlas.rects.market)
    for(let side of [-1,1]){
      label(panes,p,x+side*.927,1.358,.07,1.827,2.513,atlas.rects.d2,0xc4ccca)
      strip(trim,p,x+side*1.894,1.392,.169,.121,2.67,.196,pale)
    }
    if(full){
      strip(trim,p,x,2.68,.2,len,.062,.185,steel)
      strip(trim,p,x,.136,.147,len,.157,.211,screen)
    }
  }
  if(full){
    const {p,len}=edges[0]
    for(let i=0;i<6;i++){
      for(let side of [-1,1])stand(p,len*.5+side*5.92,-4.99-i*4.39,8.93,i%2?0x798081:0x8a9091)
    }
  }
}

// Svetog Save 58. The former Sokolski dom has a raised rose entrance block,
// linked white window surrounds, two pairs of doors and a bowed balcony.
// Front elevations: https://czksvilajnac.rs/o-centru/
function culturalCenter(r,poly,edges){
  const {trim,panes,atlas,wall,lod}=r,full=lod===2
  const H=8.52,rose=0xe1bcae,beige=0xd1c1ae,stone=0xb8a598,paint=0xf6f2e8
  const graphite=0x383638
  const {p,len}=edges[5],x=len*.531
  const perimeter=(fn,w)=>[fn(0,-.12),fn(w,-.12),fn(w,H),fn(0,H)]
  for(let i=0;i<edges.length;i++){
    const {p,len}=edges[i]
    wall.face(...perimeter(p,len),beige,lod?[0,0,len/4,H/4]:[0,0,max(1,round(len/4)),2],[.46,.46,.88,.88])
    if(!lod)continue
    strip(trim,p,len*.5,.41,.086,len,.92,.11,stone)
    strip(trim,p,len*.5,H-.13,.172,len,.24,.21,paint)
    if(i===5)continue
    if(i===0||i===2){
      for(let j=0;j<6;j++){
        const u=(j+.5)*len/6
        label(panes,p,u,5.73,.074,1.55,2.95,atlas.rects.w4)
        label(trim,p,u,5.73,.033,1.88,3.36,plain,paint)
        if(full)strip(trim,p,u,4.107,.226,2.09,.138,.24,paint)
      }
    }else if(len>5.7){
      const n=round(len/3.7)
      for(let j=0;j<n;j++)for(let k=0;k<2;k++){
        const u=(j+.5)*len/n
        if(j===1&&k===0){
          label(panes,p,u,1.4,.096,1.59,2.59,atlas.rects.d2)
        }else{
          label(trim,p,u,2.51+3.7*k,.038,1.91,2.32,plain,paint)
          label(panes,p,u,2.51+3.7*k,.071,1.68,2.01,atlas.rects.w6)
        }
      }
    }
  }
  terrace(r,poly,H,0x82756b)
  // The taller, windowless stage volume and pitched roof sit behind the foyer.
  const [a,b,c,d]=poly,u=midpoint(a,d),v=midpoint(b,c)
  const point=(q,h=0)=>[q[0],H+h,q[1]]
  trim.face(point(a),point(b),point(v,1.95),point(u,1.95),0x827569)
  trim.face(point(c),point(d),point(u,1.95),point(v,1.95),0x86786c)
  trim.face(point(b),point(c),point(v,1.95),null,beige)
  trim.face(point(d),point(a),point(u,1.95),null,beige)
  if(!lod)return
  const w=11.25,top=9.27
  wall.face(p(x-w/2,.55,.235),p(x+w/2,.55,.235),p(x+w/2,top,.235),p(x-w/2,top,.235),rose,[0,.2,w/3.9,top/3.9],[.66,.66,.98,.98])
  for(const side of [-1,1]){
    const a=x+side*w/2
    box(trim,p,a,top*.5,.106,.114,top,.27,rose)
    if(full)downpipe(r,p,a+side*.15,H)
  }
  box(trim,p,x,top-.079,.015,w+.28,.211,.881,paint,true)
  strip(trim,p,x,top-.231,.359,w+.19,.097,.42,0xd2c5b4)
  trim.face(p(x+w/2,H,-.024),p(x-w/2,H,-.024),p(x-w/2,top,-.024),p(x+w/2,top,-.024),rose)
  for(let i=0;i<4;i++){
    const front=2.26-i*.384
    box(trim,p,x,.106+i*.201,front*.5,8.72-i*.183,.213,front,stone)
    if(full)strip(trim,p,x,.196+i*.201,front+.025,8.74-i*.183,.043,.105,0xd0bfb2)
  }
  function windowBay(u,level,z){
    const y=level?6.493:2.53
    label(trim,p,u,y,z,1.83,2.518,plain,paint)
    label(panes,p,u,y,z+.018,1.516,2.144,atlas.rects.w4,0xd9e1df)
    if(full){
      strip(trim,p,u,y+.575,z+.057,1.53,.084,.087,paint)
      strip(trim,p,u,y,z+.057,.084,2.21,.077,paint)
      strip(trim,p,u,y-1.225,z+.182,1.97,.095,.211,paint)
      for(let t of [-.51,-.123,.26])label(trim,p,u,y+t,z+.046,1.53,.034,plain,paint)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      const u=x+side*(i?8.65:3.936),z=i?.103:.292
      for(let k=0;k<2;k++)windowBay(u,k,z)
      for(const dir of [-1,1])strip(trim,p,u+dir*.842,4.29,z+.019,.154,6.96,.094,paint)
    }
    const u=x+side*1.062
    for(const k of [0,1]){
      const y=k?6.105:2.28
      label(trim,p,u,y,.307,2.124,3.133,plain,paint)
      label(panes,p,u,y,.355,1.712,2.762,atlas.rects.d2,0xd8d9d4)
      if(full){
        strip(trim,p,u,y,.426,.092,2.766,.11,paint)
        strip(trim,p,u,y+.917,.426,1.78,.108,.12,paint)
        strip(trim,p,u+side*.938,y,.422,.139,3.13,.139,paint)
      }
    }
    if(full)for(const y of [3.383,6.47]){
      box(trim,p,x+side*2.526,y,.357,.153,.328,.22,0xece3cd)
      strip(trim,p,x+side*2.526,y+.109,.481,.161,.057,.183,zinc)
    }
  }
  box(trim,p,x+2.55,2.38,.314,.875,.373,.097,0x76583e)
  label(panes,p,x+2.55,2.38,.374,.841,.323,atlas.rects.culture)
  const bow=(t,y,offset=0)=>p(x+(t-.5)*5.414,y,.911+2.2*t*(1-t)+offset)
  const pieces=full?12:6
  for(let i=0;i<pieces;i++){
    const a=i/pieces,b=(i+1)/pieces
    const bar=(u,v,y,h,col)=>trim.face(bow(u,y),bow(v,y),bow(v,y+h),bow(u,y+h),col)
    const post=(t,y,h)=>bar(t-.0038,t+.0038,y,h,graphite)
    bar(a,b,4.211,.265,stone)
    bar(a,b,4.476,.064,paint)
    trim.face(bow(a,4.21),p(x+(a-.5)*5.414,4.21,.21),p(x+(b-.5)*5.414,4.21,.21),bow(b,4.21),0x9f8578)
    trim.face(bow(a,4.542),bow(b,4.542),p(x+(b-.5)*5.414,4.542,.21),p(x+(a-.5)*5.414,4.542,.21),stone)
    post(a,4.54,.977);bar(a,b,5.51,.062,graphite);bar(a,b,4.55,.041,graphite)
    if(full)for(let j=0;j<3;j++){
      const l=a+.014,m=b-.014,y=4.665+j*.283
      bar(l,m,y,.036,graphite)
      post(j%2?l:m,y,.276)
    }
  }
  for(const dir of [-1,1]){
    box(trim,p,x+dir*2.709,5.036,.92,.067,.997,.069,graphite,true)
    box(trim,p,x+dir*2.709,5.53,.584,.064,.068,.697,graphite,true)
    if(full){
      const mast=(t,du)=>p(x+dir*(2.52+t*.416)+du,5.853+t*2.602,.44+t*1.465)
      trim.face(mast(0,-.022),mast(0,.022),mast(1,.022),mast(1,-.022),zinc)
      trim.face(mast(0,.022),mast(0,-.022),mast(1,-.022),mast(1,.022),zinc)
      const q=(u,h)=>p(x+dir*(2.946+u*.75)-h*.082,8.43-h*1.076-.426*u,.435+1.47-.521*h+u*.639+sin(u*8)*.091)
      for(let j=0;j<3;j++)for(let i=0;i<5;i++){
        const col=dir<0?[0xbd2936,0x254983,0xeae5d9][j]:0x3b5992
        const a=q(i/5,(j+1)/3),b=q((i+1)/5,(j+1)/3),c=q((i+1)/5,j/3),d=q(i/5,j/3)
        trim.face(a,b,c,d,col);trim.face(b,a,d,c,col)
      }
    }
  }
}

// Surveyed street-facing edges. For an L-shaped corner or a courtyard,
// selecting just the normal closest to the road can put shops in the yard.
const shopSides=new Map([
  [397316213,[0,1,2,3,4,5,6,7,8,13]], // arcades west of Mara Resavkinja
  [397316209,[4]],
  [1562777468,[5,9]],
])

// A mapped road may run immediately along an old party wall. Keep each
// surveyed footprint intact and use shallow window reveals and thresholds
// where a projecting porch would spill into the street. Cache the samples
// with the source record when the nearest-detail tile is rebuilt.
function frontageDepth(r,bldg,edges){
  if(!r.lot.nearest||r.lod!==2)return null
  if(r.setback.has(bldg))return r.setback.get(bldg)
  const near=r.lot.nearest(bldg.x,bldg.z)
  const clear=near&&near.d-near.r[4]*.5
  if(!near||edges.every(({a})=>hypot(a[0]-bldg.x,a[1]-bldg.z)+4.25<clear)){
    r.setback.set(bldg,null)
    return null
  }
  const scales=edges.map(({len,p})=>{
    let d=Infinity
    const n=max(1,Math.ceil(len/2.44))
    for(let k=0;k<=n;k++){
      const [x,,z]=p(k*len/n,0)
      const road=r.lot.nearest(x,z)
      if(road)d=min(d,road.d-road.r[4]*.5)
      if(d<.929)break
    }
    return clamp((d-.945)/1.374,.042,1)
  })
  r.setback.set(bldg,scales)
  return scales
}
function shallowEdge(e,scale){
  if(!(scale<1))return e
  return {...e,tight:scale<.58,p:(x,y,v=0)=>e.p(x,y,y>3.07||v<0?v:v*scale)}
}

function buildOne(r,bldg){
  const poly=outline(bldg.poly)
  if(!poly)return
  const edges=poly.map((a,i)=>edge(a,poly[(i+1)%poly.length]))
  if(edges.some(e=>!e))return
  if(+bldg.id===397313711&&edges.length===4)return produceHall(r,poly,edges)
  if(+bldg.id===397300820&&edges.length===8)return culturalCenter(r,poly,edges)
  const seed=hash(String(bldg.id??(poly[0][0]+','+poly[0][1])))
  const rnd=sequence(seed)
  const kind=Object.hasOwn(palettes,bldg.kind)?bldg.kind:'house'
  const industrial=kind==='industrial',old=kind==='old',civic=kind==='civic',shed=kind==='shed',apartment=kind==='apartment'
  const market=[397534441,397534442,1434005096,1442975690].includes(Number(bldg.id))
  const simple=poly.length===4&&edges.every((s,i)=>abs(s.ux*edges[(i+1)%4].ux+s.uz*edges[(i+1)%4].uz)<.27)
  const id=Number(bldg.id),survey=frontage.get(id),streetSides=survey?.edges||shopSides.get(id)
  const assigned=bldg.shops?.length?assignedEdges(bldg,edges):null
  const mixed=!!streetSides,court=id===397316213&&edges.length===14
  const blue=id===397312062,pharmacy=id===397312063
  const marketRow=old&&id>=397312693&&id<=397312914?1+(id*4)%15:0
  const commercial=old||civic||kind==='shop'||mixed||!!assigned
  const floors=market?1:survey?.floors||clamp(round(Number(bldg.floors)||1),1,16)
  const base=market?(id===397534441?7.186:id===1434005096?6.267:5.92):survey?.base||(court?4.68:commercial?4.285:industrial?4.7:shed?2.71:3.28)+(rnd()-.5)*.29
  const level=survey?.level||(old||civic?3.59:industrial?3.85:3.07)
  const height=base+(floors-1)*level
  let wallColor=choose(rnd,palettes[kind])
  if(court)wallColor=0xe5e0d7
  if(pharmacy)wallColor=0xe5bfb9
  if(survey)wallColor=survey.color
  if(blue)wallColor=0xe6e2d8
  const ivory=choose(rnd,[0xece5d8,0xf0e6d0,0xede0c7,0xf0e8d5,0xede9e1])
  const accent=choose(rnd,[0xc99a7b,0x9c9d95,0xd5bb94,0xc39370,0xc6aa8b,0xd4a971,0xe1dccb])
  let socle=choose(rnd,[0xA79480,0x948980,0x8e8274,0x86776b,0xada394])
  let wood=(kind==='house'||old)&&rnd()<.36
  let shutters=kind==='house'&&rnd()<.26
  let unfinished=shed?rnd()<.51:kind==='house'&&rnd()<.091
  const finish=market?'flat':survey?.finish||(court||(apartment||kind==='shop')&&rnd()<.66||civic&&rnd()<.4?'flat':industrial||rnd()<(kind==='house'?.492:.245)?'gable':'hip')
  const angle=Number.isFinite(bldg.front)?bldg.front:0
  const sx=sin(angle),sz=cos(angle)
  const scores=edges.map(e=>{
    const dot=e.nx*sx+e.nz*sz
    return (dot+.34)*min(1,e.len/4.6)*(.9+min(.32,e.len*.012))
  })
  const main=scores.indexOf(max(...scores))
  let scales=survey?null:frontageDepth(r,bldg,edges)
  // Reuse the measured curb limits at every detail. This also covers the
  // Hilandarska balcony and hospital steps beside narrow service lanes.
  const cap=setback11[id]
  if(cap&&cap.length===edges.length)
    scales=scales?cap.map((s,i)=>min(s,scales[i])):cap
  const corner=old||kind==='shop'&&rnd()<.46
  // A separate stream keeps the front door, floor count and driveway stable
  // even as we add more area palettes, ornament and age variants.
  const local=sequence(seed^0x1d3a5cf)
  const home=kind==='house'&&!assigned,profile=home?houseProfile.profiles?.[houseProfile.houses?.[id]]:null
  const region=profile?.type
  const houseType=home?(region&&local()<.68?region:
    unfinished?'brick':choose(local,['suburban','classic','classic','villa','urban','suburban','suburban'])):null
  if(home){
    if(houseType==='brick')unfinished=true
    if(houseType==='classic')wood=local()<.71
    if(houseType==='villa'||houseType==='urban')wood=false
    if(profile?.walls?.length)wallColor=choose(local,profile.walls)
    if(profile?.base?.length)socle=choose(local,profile.base)
    if(typeof profile?.shutters==='number')shutters=local()<profile.shutters
  }
  let skin=unfinished?1:industrial?4:houseType==='classic'&&seed%3===1||shed&&seed%4===2?6:0
  const dado=home&&seed%4!==2?2:0
  if(unfinished)wallColor=choose(local,[0xb45e43,0xb66347,0xae6245,0xc07553,0xc5825e,0xb37053])
  else if(shed&&seed%3===0){skin=5;wallColor=choose(local,[0xb09474,0x89715c,0x9e7155])}
  const age=round((shed?145:houseType==='classic'?104:home?68:industrial?79:56)+local()*(shed?94:102))
  const style={kind,seed,sx,sz,industrial,old,civic,shed,apartment,commercial,floors,base,level,height,wallColor,ivory,accent,socle,wood,shutters,brick:unfinished,finish,corner,age,skin,dado,houseType,
    id,model:survey?.model,assigned,simple,market,streetSides,mixed,court,blue,pharmacy,marketRow}
  if(home){porchTraits(style,houseProfile.houses?.[id],identified[id],main);dress19(style);site19(style)}
  if(home)site20(style)
  // The picture at no. 38 shows the small building in the background.
  // Its pale, muted peach finish is only a parcel-level colour reference.
  if(id===-131&&r.lod)Object.assign(style,{wallColor:0xd8b5a6,socle:0x8d7364,age:188})
  if(kind==='house'&&assigned&&identified[id]){
    const t=identified[id]
    Object.assign(style,{wallColor:t.wall,socle:t.base,skin:t.brick?1:0,age:t.patina,finish:t.roof})
  }
  if(style.site?.windows){
    // The street wall shows shutters only. Put the entrance at the side
    // with the most free space outside for steps and a canopy.
    let best=-Infinity
    for(const i of [(main+1)%edges.length,(main+edges.length-1)%edges.length]){
      const e=edges[i]
      if(e.len<2.26)continue
      let score=min(e.len,10)
      if(r.lot?.outside)for(const d of [1.1,1.9,3.1,4.7]){
        const [x,,z]=e.p(e.len*.5,0,d)
        if(!r.lot.outside(x,z))break
        score+=9
      }
      if(score>best){best=score;style.sideEntry=e.a}
    }
  }
  if(publicSite(id))return buildPublic({box,strip,label,coated,plain,roof,downpipe,shallowEdge,condenser,edge},r,bldg,poly,edges,style,scales)
  if(worksSite(id))return buildWorks({...apartmentAPI,roof},r,poly,edges,style,scales)
  if(id===1067912452&&edges.length===6)return buildInn({...apartmentAPI,roof},r,poly,edges,style,scales)
  if(industrial&&!assigned&&!market){
    const length=max(...edges.map(e=>e.len))
    style.height=style.base=base+min(3.41,max(0,length-14)*.071)
    if(length>28&&seed%2===0)style.finish='flat'
  }
  if(id===398385714)Object.assign(style,{base:3.816,height:3.816,wood:true,wallColor:0xdddcd3,socle:0xb09b83,finish:'hip',skin:6,age:211,brick:false,shutters:false})
  if(id===397370261){
    style.wallColor=0xf5cc68;style.finish='hip';style.age=56;style.skin=0
  }else blockPlan(style)
  if(id===397319812)Object.assign(style,{wallColor:0xf2d29c,accent:0xb68578,socle:0x7f776d,skin:0,age:49,finish:'flat',block:'slab'})
  if(id===397319818||id===397475613){
    const bar=id===397319818
    Object.assign(style,{block:bar?'frame':'terrace',wallColor:bar?0xb69a81:0xe9e4cd,
      accent:bar?0xb4794b:0xc8c0aa,skin:bar?0:1,finish:bar?'flat':'hip',age:bar?44:95})
  }
  if(id===-8800||id===397684390){
    const food=id===-8800
    Object.assign(style,{floors:1,height:3.94,wallColor:food?0xfffaee:0xccd752,socle:food?0xb83429:0x72694d,finish:food?'flat':'hip',age:food?66:117,skin:0,brick:false,site:null})
  }
  if(id===1250798486||id===1250798485)Object.assign(style,{wallColor:id===1250798486?0xfff8e8:0xe6d4bb,skin:0,age:65,finish:'hip'})
  if(id===398385462)Object.assign(style,{wallColor:0xd34b3f,socle:0x7b8087})
  if(id===398385461)Object.assign(style,{wallColor:0x97adbf,socle:0x566778})
  if(id===397305725)Object.assign(style,{floors:1,height:base,wallColor:0xe7c2ac,finish:'flat'})
  for(let i=0;i<edges.length;i++){
    if(id===397370261&&edges[i].nz<-.9){bayHouse({...apartmentAPI,coated},r,edges[i],style);continue}
    const rank=main===i?0:scores[i]>.69?1:2
    elevation(r,shallowEdge(edges[i],scales?.[i]),style,rank,i,bldg)
  }
  if(style.block&&blockRoof(apartmentAPI,r,poly,edges,style))return
  roof(r,poly,edges,style)
}

/**
 * Create once, then request streaming tiles in absolute world space.
 * Every tile owns its geometry. Texture and material instances are shared.
 */
export function createArchitecture(lot={}){
  const atlas=makeAtlas(),m=materials(atlas),setback=new WeakMap()
  function* stages(buildings,detail=2) {
    const group=new T.Group(),lod=detail>=2?2:detail===1?1:0
    if(!buildings.length)return group
    const materials=lod===2?m.high:lod?m.middle:m.low
    const streams=materials.map(mat=>new Batch(mat))
    const [wall,tile=wall,panes=wall,trim=wall]=streams
    const r={atlas,lod,wall,tile,panes,trim,lot,setback}
    let count=0
    for(const b of buildings)if(b.poly?.length>=3){
      buildOne(r,b)
      for(const stream of streams){
        const ranges=stream.ranges27,end=stream.p.length
        if(end&&(ranges.length===0||ranges[ranges.length-1]!==end))ranges.push(b.id,end)
      }
      if(++count%[12,4,1][lod]===0)yield
    }
    for(const stream of streams){stream.finish(group,lod);if(lod)yield}
    return group
  }
  function build(...args){const it=stages(...args);let step;do{step=it.next()}while(!step.done);return step.value}
  return {build,stages,ready:m.ready,probe28:m.probe28}
}
