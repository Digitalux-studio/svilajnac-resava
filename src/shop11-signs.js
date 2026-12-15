// The names, uses and locations come from the local business directory.
// These are original sign designs, not claims about current shop fittings.
// Keep marked up V6 bays, retail park signs and blank units intact.
const palettes={
  'auto-skola-veljkovic-14004345600':[0x27344b,0xffecbd,0x4d4e52,0xdfdcdc],
  'auto-skola-nesic-7600693057':[0xf2f2eb,0x1b4367,0x4c5660,0xddd2bd],
  'auto-skola-semafor-398034273':[0x1d282f,0xffefd2,0x374543,0xeee2d5],
  'ultradent':[0xf5f6f4,0x267778,0x838e89,0xebeae5],
  'biodent':[0x206b6f,0xe9faf8,0xb9c2be,0xeee8de],
  'vinedent':[0x313845,0xe9eff5,0x51555d,0xe5e2dc],
  'new-dental-14004345576':[0xe5edee,0x2d5973,0x45484a,0xd7dada],
  'gvozdjara-neven':[0x28313b,0xffcb73,0x343738,0xdcd4c7],
  'neven-boje-i-lakovi':[0xffcb73,0x28313b,0x343738,0xdcd4c7],
  'kostic-14004345592':[0x282c30,0xe7e4de,0x454a51,0xb2aeab],
  'savremena-knjizara':[0x26423c,0xf3dfbf,0x624638,0xefe1c9],
  'menjacnica-euro-1':[0x212531,0xf4e1a5,0x766158,0xdfd5c0],
  'menjacnica-zebec':[0x972027,0xf2eeee,0xb5b8b9,0xf3ede1],
  'mesara-biftek':[0x882724,0xfff4db,0x453b3a,0xf3e8d6],
  'mesara-setonje':[0x61201c,0xf4d6b2,0x514742,0xece4d6],
  'mesara-zar':[0xf2eadb,0x9f3028,0x5b4d42,0xd5ccc1],
  'pekara-leo':[0x7b341f,0xffdb9b,0x584742,0xefe0c9],
  'pekara-mali-milos':[0x5c372b,0xffedcc,0x5f4b44,0xeddcc3],
  'pekara-plus-4008241454':[0xf2cb64,0x64271d,0x503e34,0xe6d8bf],
  'pekara-pecko':[0x782c28,0xf8d995,0x5c453e,0xe2d2c5],
  'divine-park':[0x292a2c,0xe2c499,0x454342,0xd5cdc3],
  'hotel-san-marko-5168721023':[0x30383a,0xffedca,0x3f3730,0xe9dcca],
  'etno-kafana-trajko':[0x4a3627,0xf1dba4,0x5e4735,0xe9ddc8],
  'kafana-cune':[0x454031,0xe9d9af,0x564536,0xead4bd],
  'agrooprema-14004345586':[0x295269,0xf6f1df,0x464448,0xdbd7cf],
  'mara-restoran':[0x3b2a26,0xf5dbac,0x654939,0xd8ccba],
  'studio-milanovic-line':[0x292727,0xf9e7c8,0x454042,0xddd5cc],
  'frizerski-studio-jelena':[0x53363a,0xffeed2,0x51403f,0xebded5],
  'braca-ilic-kriva':[0x302a29,0xf2d093,0x675141,0xe7d9bf],
  'braca-ilic-ustanicka':[0x302a29,0xf2d093,0x675141,0xe7d9bf],
  'zlatara-ilic':[0x18372f,0xf2d093,0x675141,0xe7d9bf],
  'zlatara-vetini':[0x252932,0xf4d897,0x514840,0xd5c2ac]
}

const icons={
  driving_school:'learner',dentist:'tooth',hairdresser:'scissors',
  books:'book',jewelry:'diamond',post_office:'envelope',
  hardware:'tools',car_repair:'tools',vehicle_inspection:'tools'
}
export function joinery11(s){
  if(!s.name||s.generic)return null
  return {paint:palettes[s.id],badge:icons[s.kind]}
}

// Seven enamel plates occupy the single reserved inscription cell and
// the unused slot directly under the two club badges. No extra sampler.
export function enamel11(art,crop,fill,c,pen,dot,text,columns,last){
  let i=0
  function plate(key,base,ink,draw){
    const x=i<5?last%columns*400+i*80:1800+(i-5)*80
    const y=i<5?640+Math.floor(last/columns)*80:120
    i++
    art[key]=crop(x,y,80,80,()=>{
      c.lineCap='round';c.lineJoin='round'
      fill(0,0,80,80,base)
      c.strokeStyle=ink;c.lineWidth=1.4;c.strokeRect(7,7,66,66)
      draw(ink)
      for(const x of [11,69])for(const y of [11,69])dot(x,y,1.1,'#ffffffaa')
    })
  }
  plate('learner','#174685','#fffdf2',ink=>text('L',40,43,56,ink,'Arial',800,55))
  plate('tooth','#f3f7f5','#117072',ink=>{
    pen('M42 22C25 12 15 21 21 35C25 43 24 51 28 58Q32 65 35 52C38 40 42 40 45 52Q49 65 53 58C59 48 54 47 60 34Q68 12 44 20L36 22',ink,3.3)
    pen('M29 27Q25 28 28 35','#55b4a3',2.5)
  })
  plate('diamond','#24201e','#f3ce8a',ink=>{
    pen('M18 33L28 22H52L62 33L40 59ZM18 33H62M28 22L40 59L52 22M32 33L40 22L48 33',ink,2.4)
  })
  plate('book','#24453d','#feeacf',ink=>{
    pen('M40 29Q31 21 20 23V53Q33 52 40 58Q49 52 60 53V23Q47 21 40 29V57 M25 32L34 35M25 39L34 42M46 35L55 32M46 42L55 39',ink,2.45)
  })
  plate('tools','#2f3137','#f1cb80',ink=>{
    pen('M24 48L43 33Q41 20 55 20L49 26L54 32L61 26Q62 40 48 39L32 58Q17 64 24 48Z',ink,3)
    dot(29,53,2.5,ink)
  })
  plate('scissors','#322831','#f6ddb9',ink=>{
    c.strokeStyle=ink;c.lineWidth=3
    for(const x of [29,51]){c.beginPath();c.arc(x,55,7.2,0,Math.PI*2);c.stroke()}
    pen('M33 49L55 19M47 49L25 19',ink,3.3);dot(40,39,3,ink)
  })
  plate('envelope','#f1bf29','#163358',ink=>{
    pen('M17 25H63V55H17ZM17 26L40 43L63 26 M17 54L33 38M63 54L47 38',ink,3.7)
  })
}

// Per-kind typography. Keep one coverage mask per name and base colour.
export function lettering11(o,text,fill,c,fg){
  if(o.local||!o.name)return false
  const cap=o.name.toLocaleUpperCase('sr-Latn')
  if((o.kind==='bakery'||o.kind==='butcher')&&/^(PEKARA|MESARA) /.test(cap)){
    const [noun,...rest]=cap.split(' ')
    text(noun,200,17,16,fg,'Arial',700,225,4.1)
    text(rest.join(' '),200,50,42,fg,'Georgia',700,310,1.7)
    for(const x of [27,373]){
      c.save();c.translate(x,42);c.rotate(x===27?-.34:.34)
      fill(-1,-22,2,45,fg)
      for(let i=0;i<3;i++)for(let side of [-1,1]){
        c.beginPath();c.ellipse(side*4.8,i*9-16,2.4,7,side*.69,0,Math.PI*2);c.fill()
      }
      c.restore()
    }
    return true
  }
  if(o.kind==='hotel'||o.sourceID==='mara-restoran'){
    text(cap,200,42,47,fg,'Georgia',600,294,3.2)
    for(const x of [25,375]){
      fill(x-2,23,4,34,fg);fill(x-7,21,14,2,fg);fill(x-7,57,14,2,fg)
    }
    return true
  }
  if(!o.badge)return false
  switch(o.badge){
    case 'learner':{
      const label=cap.replace(/^AUTO[- ]ŠKOLA +/,'')
      text('AUTO-ŠKOLA',85,42,22,fg,'Arial',800,138,1.5)
      fill(164,18,2,44,fg)
      text(label,271,42,41,fg,'Arial','italic 900',191,1.4)
      break
    }
    case 'tooth':
      text(o.name,200,37,47,fg,'Trebuchet MS',600,310,1.8)
      fill(117,66,166,1.5,fg)
      break
    case 'diamond':
      text('ZLATARA',200,17,15,fg,'Arial',600,164,4.2)
      text(cap.replace(/ZLATARA/g,'').trim(),200,49,41,fg,'Georgia',600,316,3.4)
      fill(41,17,71,1.2,fg);fill(288,17,71,1.2,fg)
      break
    case 'scissors':
      text(o.name,200,43,42,fg,'Segoe Script, Georgia',600,350)
      break
    case 'tools':
      text(cap,200,42,50,fg,'Arial','italic 900',308,1.2)
      for(const x of [18,368]){
        c.fillStyle=fg
        c.fill(new Path2D('M'+x+' 59l10 -38h6l-10 38Z'))
      }
      break
    case 'book':
      text(cap,200,42,38,fg,'Georgia',700,352,2.5)
      fill(27,12,346,1.2,fg);fill(27,66,346,1.2,fg)
      break
    default:return false
  }
  return true
}
