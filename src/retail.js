import outlets from './outlets.json'
import {ground} from './layout.js'
export const byBuilding=new Map(),shops=outlets
for(const q of shops){
  q.y+=ground(q.x,q.z)
  if(!byBuilding.has(q.building))byBuilding.set(q.building,[])
  byBuilding.get(q.building).push(q)
}
import records from './businesses.json'
import numbers from './addresses.json'
import {outside,nearest,inCarsija,foot,streetNames,sites} from './layout.js'
const {sin,cos,hypot,abs,min,max}=Math
const descriptions={
 agrarian:'Poljoprivredna oprema',alcohol:'Prodavnica pića',atm:'Bankomat',bakery:'Pekara',bank:'Banka',
 bar:'Bar',beauty:'Salon lepote',bookmaker:'Kladionica',books:'Knjižara',bureau_de_change:'Menjačnica',
 bus_station:'Autobuska stanica',butcher:'Mesara',cafe:'Kafić',car_repair:'Auto-servis',clothes:'Odeća',
 community_centre:'Kultura',company:'Preduzeće',convenience:'Prodavnica',cosmetics:'Kozmetika',
 courthouse:'Sud',doityourself:'Boje i lakovi',dairy:'Mlekara',dentist:'Stomatolog',department_store:'Robna kuća',dormitory:'Dom učenika',
 driving_school:'Auto-škola',electronics:'Tehnika',employment_agency:'Zapošljavanje',energy_supplier:'Energetika',
 fast_food:'Brza hrana',fire_station:'Vatrogasna stanica',florist:'Cvećara',fuel:'Pumpa',furniture:'Nameštaj',
 glaziery:'Staklorezac',government:'Javna služba',hairdresser:'Frizerski salon',hardware:'Gvožđara',
 hospital:'Zdravstvo',hotel:'Hotel',houseware:'Oprema za kuću',indoor_play:'Igraonica',industrial:'Industrija',
 insurance:'Osiguranje',interior_decoration:'Opremanje doma',jewelry:'Zlatara',laboratory:'Laboratorija',
 library:'Biblioteka',mall:'Tržni centar',marketplace:'Pijaca',massage:'Salon za masažu',motel:'Motel',museum:'Muzej',
 ngo:'Udruženje',nightclub:'Klub',park:'Park',pastry:'Poslastičarnica',pharmacy:'Apoteka',place_of_worship:'Crkva',
 police:'Javna služba',post_office:'Pošta',pub:'Kafana',restaurant:'Restoran',school:'Škola',shelter:'Smeštaj',
 shoes:'Obuća',sports:'Sportska oprema',sports_centre:'Sportski centar',stadium:'Stadion',studio:'Studio',
 supermarket:'Market',surveying:'Geodetska agencija',swimming_pool:'Bazen',telecommunication:'Telefonija',
 theme_park:'Tematski park',townhall:'Opština',trade:'Trgovina',travel_agency:'Turistička agencija',
 vehicle_inspection:'Tehnički pregled',veterinary:'Veterinarska stanica'
}
const units=new Map(shops.filter(q=>!q.generic).map(q=>[q.id,q]))
// These two shopfronts already have custom geometry in landmarks.js.
for(const [id,name,x,z,a,w,y] of [
  ['prestiz-4001138348','Prestige',-1.71,-12.18,.1015,5.8,.1],
  ['mocart-4001145478','Mozart',25.641,-21.406,-1.122,10.7,.1]
])units.set(id,{id,name,x,z,a,w,y})
// Side passages have a second wall opposite the entrance. Keep the
// first-person camera in the available setback, including at the AIK steps.
const setback={'kostic-14004345592':2.05,'milanovic-kriva-43':4.085,'aikbank-6412226679':3.91,'frizerski-studio-sita':2.11,'salon-za-masazu-ljiljana-6107900986':1.76}
const length=(a,b)=>hypot(a.x-b.x,a.z-b.z)
// Street-level approach chosen to frame the entrance, without moving map pins.
const outlook={
 'gimnazija-397299564':[-61,277,-35,266,4.15],
 'resavska-biblioteka-397478424':[175,552,190,562,2.91],
 'b-b-drumski-raj-5724722267':[-996,272,-1003,257,4.17],
 'vatrogasni-dom-397642721':[271,581,252,591,3.6],
 'stacionar-397367005':[57,697,33,719,3.9],
 'sud-u-svilajncu-397300993':[48,391,27,411,4.6],
 'srednja-skola-svilajnac-397300338':[26,166,37,204,5.55],
 'os-jovan-jovanovic-zmaj-397533269':[-219,465,-254,425,5],
 'poljoprivredna-skola-397298367':[-132,596,-184,601,5.6],
 'octo-9047256414':[148,916,134,925,2.6],
 'dmb-petrol-oil-2139366061':[481,1270,457,1282,4.4]
}
// Front-centre pins at these three locations sit on a table or a fence.
// Follow the side door and the clear approach corridor instead. Keep the
// registered coordinates and the centre of the fascia unchanged.
const sideDoor={'alex-zlatara':-1.07,'kafana-cune':-3.32,'astra':2.25}
function entry(b){
  const q=units.get(b.id)
  const category=descriptions[b.kind]||'Lokal'
  const rec={...b,title:b.name,category,business:true,unit:q,original:[b.x,b.z]}
  if(q){
    const nx=sin(q.a),nz=cos(q.a)
    const m=setback[q.id]??min(q.w*.45+2,5.88)
    const offset=sideDoor[q.id]??0
    const x=q.x+nz*offset,z=q.z-nx*offset
    rec.x=x+nx*1.56;rec.z=z+nz*1.56
    rec.eye=[x+nx*m,z+nz*m,x,z,1.92+q.y-ground(q.x,q.z)]
    rec.promenade=inCarsija(rec.x,rec.z)
  }else{
    const site=sites.find(s=>s.name===b.name&&length(s,b)<50)
    if(outlook[b.id])rec.eye=outlook[b.id]
    else if(site)rec.eye=site.eye
  }
  return rec
}
export const directory=records.map(entry)
export const addresses=numbers.map(a=>({...a,title:a.street+' '+a.no,number:true}))
export const highlights=directory.filter(e=>e.unit)
export function frontAt(p){
  let best=null,score=Infinity
  for(const b of highlights){
    const q=b.unit
    const x=p.x-q.x,z=p.z-q.z
    if(abs(x)+abs(z)>24)continue
    const c=cos(q.a),s=sin(q.a),d=x*s+z*c,h=x*c-z*s
    if(d<.04||d>6.2||abs(h)>q.w*.5+.36)continue
    const facing=sin(p.angle||0)*s+cos(p.angle||0)*c
    const weight=d+.48*abs(h)+max(0,abs(h)-q.w*.5)*6-3.35*facing
    if(weight<score){best=b;score=weight}
  }
  return best
}
// Use the actual address pin for search, project to a safe eye when visiting.
// A house number alone cannot say which door belongs to that household.
export function locate(e){
  if(e.eye||!e.number&&!e.business)return e
  if(e.number&&e.street==='Kriva čaršija'){
    const door=highlights.filter(b=>b.address===e.title).sort((a,b)=>length(e,a)-length(e,b))[0]
    if(door&&length(e,door)<11)return {...e,x:door.x,z:door.z,unit:door.unit,eye:door.eye,promenade:true}
  }
  let best
  for(const r of streetNames.get(e.street)||[]){
    const f=foot(e.x,e.z,r)
    if(!best||f.d<best.d)best=f
  }
  if(!best||best.d>90)best=nearest(e.x,e.z)
  let {x,z,d}=best
  let dx=d>.15?(e.x-x)/d:cos(.6),dz=d>.15?(e.z-z)/d:sin(.6)
  const approach=min(9,max(0,d-2.65),best.r[4]*.5+1.16)
  for(let t=approach;t>0;t-=.5){
    if(outside(x+dx*t,z+dz*t)){x+=dx*t;z+=dz*t;break}
  }
  return {...e,eye:[x,z,e.x,e.z,2.37],promenade:inCarsija(x,z)}
}
export const trail=['ex-caffe','milanovic-kriva-43','opposite','bonbon','kineska-robna-kuca-vibohor','lilly','yettel','tc-evropa','kokos','idea-397314095','new-york','braca-ilic-kriva'].map(id=>highlights.find(q=>q.id===id||q.id.startsWith(id+'-'))).filter(Boolean)
