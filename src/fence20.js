// Survey ID -> stable fence run, not an assertion of cadastral ownership.
// Only manually selected compatible bays inherit a street observation.
import {finish11 as F} from './yard11.js'
import swatches from './fenceTints20.json'
const {sin,cos,PI,max,min,round}=Math
const cues={
  // profile, surface, description in the survey inspector
  deepGreen:['palisade',0x215e45,'Zelena čelična krila i okvir'],
  ironBrick:['brickpost',0x342f2c,'Tamno gvožđe između stubova od opeke'],
  whiteForge:['ironpost',0x363c40,'Kovani luk i beli zidani stubovi'],
  wave:['lace',0xfaf6e8,'Bela talasasta metalna polja'],
  ashlar:[null,null,'Kameni stubovi i odvojene betonske kape'],
  sheet:['panel',0x96a09f,'Sivi profilisani lim i svetli stubovi'],
  strips:['graphite',0x626a70,'Niz sivih horizontalnih lamela'],
  dark:['graphite',0x353e41,'Antracit lamele između svetlih stubova'],
  frost:['lozenge',0xf6f4e7,'Svetla žičana mreža iznad niske sokle'],
  roses:[null,null,'Metalna krila uz ruže s dvorišne strane'],
  light:['ivory',0xf7f4e7,'Svetla metalna polja i niski stubovi'],
  lattice:['green',0x37624f,'Zelena mreža sa gornjom i donjom vođicom'],
  whiteScreen:[null,null,'Perforirani svetli beton u tri reda'],
  screen:[null,null,'Montažni beton sa otvorima'],
  aqua:['green',0x287877,'Tirkizni ram sa mrežastom ispunom'],
  limewood:['timber',0xf2eee2,'Beljene letvice sa vidljivim godovima'],
  archWhite:['ivory',0xecebe1,'Beli talasasti lukovi sa ukrasnim prečkama'],
  wrought:['ivory',0xf5f4e9,'Belo kovano gvožđe na svetlim stubovima'],
  shallow:['lozenge',0xdfded0,'Niska svetla ograda od žice'],
  concrete:[null,null,'Betonske ploče sa horizontalnim pojasevima'],
  coated:['ivory',0xf3f1e6,'Niz belih šipki na zidanom postolju'],
  aged:['timber',0x714633,'Tamne daske i crni metalni spojevi'],
  darkArc:['ironpost',0x302f31,'Tamni metalni luk i svetla sokla']
}
export const local20={
  5856:'deepGreen',7191:'ironBrick',5432:'whiteForge',7194:'wave',
  5813:'ashlar',7195:'ashlar',5496:'sheet',5405:'strips',7203:'frost',
  5477:'strips',6444:'roses',6032:'light',6020:'lattice',6906:'ashlar',
  6694:'whiteScreen',7213:'aqua',7214:'screen',6178:'lattice',6933:'lattice',
  7095:'limewood',6946:'archWhite',6630:'archWhite',6895:'archWhite',
  6990:'dark',7216:'lattice',7219:'wrought',6272:'wrought',7220:'whiteForge',
  7269:'lattice',7270:'lattice',6637:'shallow',7225:'concrete',7125:'coated',
  7226:'roses',5408:'coated',5750:'lattice',5542:'lattice',7230:'dark',
  5916:'aged',5950:'darkArc',6556:'whiteScreen',6978:'lattice',7238:'lattice'
}
// Deliberately sparse interpolation only on nearby compatible bays.
export const sameStreet20={
  5745:'deepGreen',6884:'deepGreen',5429:'ironBrick',5624:'whiteForge',
  6617:'wave',5804:'ashlar',6676:'sheet',5520:'strips',7106:'lattice',
  5373:'strips',6651:'roses',6544:'ashlar',6673:'lattice',6992:'lattice',
  6468:'archWhite',6455:'dark',5817:'dark',5837:'whiteForge',7221:'lattice',
  6701:'coated',6510:'roses',5409:'coated',5549:'lattice',5888:'aged',6478:'lattice'
}
export const cue20=seed=>local20[seed]||sameStreet20[seed]
export const cueText20=seed=>cues[cue20(seed)]?.[2]
export const rail20=(seed,base)=>cues[cue20(seed)]?.[0]??base
export const tone20=(seed,base)=>cues[cue20(seed)]?.[1]??base
// The offline observer samples each simulated house after its facade
// treatment. Share a hint of its limewash and plinth on the matching fence.
// Low 12 bits are the wall, next 12 the base, last 8 the house weathering.
export function plaster20(seed,base,lower=false){
  const word=swatches[seed]
  if(!word)return base
  const pigment=lower?word>>>12:word
  const weight=lower?.31:cue20(seed)?.11:.33
  const wear=(word>>>24)/255
  const mix=(offset,shift)=>{
    const a=base>>offset&255,b=(pigment>>shift&15)*17
    return round((a+(b-a)*weight)*(1-.075*wear))
  }
  return mix(16,8)<<16|mix(8,4)<<8|mix(0,0)
}
export const screen20=seed=>cue20(seed)==='whiteScreen'||cue20(seed)==='concrete'
export const flowering20=seed=>cue20(seed)==='roses'
export const stone20=seed=>cue20(seed)==='ashlar'
export function piers20(seed){
  const name=cue20(seed)
  return name==='coated'||name==='whiteForge'||name==='wrought'||name==='sheet'||name==='ashlar'
}
export function bow20(seed){
  const name=cue20(seed)
  return name==='archWhite'||name==='whiteForge'||name==='wrought'||name==='wave'||name==='darkArc'
}

export function leafKind20(style,seed){
  if(style==='timber')return 'timber'
  if(style==='panel'||style==='graphite'||style==='church7')return 'sheet'
  if(cue20(seed)==='deepGreen')return 'sheet'
  if(style==='ironpost'||style==='wine'||style==='lace'||style==='ivory'||
      style==='palisade'||style==='brickpost'||style==='plava')return 'railed'
  if(style==='green'||style==='lozenge')return 'mesh'
  return seed%2?'sheet':'railed'
}

// A retracted leaf occupies exactly the previous travel envelope.
// The perforated upper field is empty space between solid strips. Thin
// elements and construction details share the opaque, double-sided batch.
export function inset20(b,d,style,seed,mid,span,h,tone,metal){
  const kind=leafKind20(style,seed)
  if(span<.73||kind==='sheet'||kind==='timber')return false
  const base=.648-.5*h,top=base+h
  const sill=base+h*(kind==='mesh'?.34:seed%3===0?.63:.52)
  const left=mid-span*.5+.026,right=mid+span*.5-.026
  const pitch=kind==='mesh'?.35:.28
  const ribs=max(3,round(span/(d===1?pitch*1.58:pitch))),step=(right-left)/ribs
  const finish=kind==='mesh'||seed%3===1?F.slat:F.diamond
  b.front(mid,(sill+base)/2,-.22,span,sill-base,tone,finish)
  if(d===2)b.bent(mid,sill+.038,-.191,span,.052,0,-.065,tone,metal)
  else b.front(mid,sill+.012,-.191,span,.052,tone,metal)
  const y=sill+.02
  if(kind==='mesh'){
    // Cut the wire at the rails, alternating the two welding depths.
    for(let i=0;i<ribs;i++){
      const x=left+step*i,r=x+step,w=d===2?.013:.019
      b.face([x-w,y,-.219],[x+w,y,-.219],[r+w,top,-.219],[r-w,top,-.219],tone)
      b.face([r-w,y,-.228],[r+w,y,-.228],[x+w,top,-.228],[x-w,top,-.228],tone)
    }
  }else{
    for(let i=0;i<ribs;i++)b.front(left+(i+.5)*step,(top+y)/2,-.224,.033,top-y,tone,metal)
    b.front(mid,top-.108,-.21,span,.024,tone,metal)
    if(d===2&&bow20(seed)){
      // Forged diamond bosses on selected wrought gates.
      for(let i=1;i<ribs;i+=2){
        const x=left+(i+.5)*step,m=(top+y)/2
        const u=[x,m+.087,-.206],v=[x,m-.087,-.206]
        b.face(u,[x-.051,m,-.206],v,null,tone)
        b.face(u,v,[x+.051,m,-.206],null,tone)
      }
    }
  }
  return true
}

// A shallow fan is attached to the lower rail. Keep its depth behind
// the mailbox and respect short returns beside a gate.
export function fan20(b,d,mid,width,y,seed,bar,tone){
  if(d!==2||width<.84||!bow20(seed))return
  const r=min(.25,width*.25),n=8
  for(let i=0;i<n;i++){
    const a=i*PI/n,v=(i+1)*PI/n
    const x=mid+cos(a)*r,z=y+sin(a)*r
    bar(x,z,mid+cos(v)*r,y+sin(v)*r,.017,.036)
    if(i&&i%2===0)bar(mid,y,x,z,.016,.035)
  }
  b.front(mid,y+.024,.043,.077,.051,seed%2?tone:0xc5a16d)
}
