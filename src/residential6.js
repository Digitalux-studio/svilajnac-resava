// Site-specific corrections from visual checks at three addresses in August
// 2025 Street View imagery. Geometry is original, registered to game lots.
// The tall white house has a balcony facing the street across a garden.
// Two eastern cottages have their entrances in the side yard.
import patch from './compiled7.json'
export const identified={
  398383105:{floors:1,wall:0xf7f7ee,base:0x76443a,roof:'hip',windows:2,width:1.93,blind:1,tone:1,ac:true,height:3.84,patina:68},
  398383109:{floors:1,wall:0xf4b6aa,base:0x925853,roof:'gable',width:1.81,blind:.78,tone:1,patina:81},
  398383108:{floors:2,wall:0xf8e8db,base:0x9c786a,roof:'gable',iron:0x75392b,blind:.52,tone:0,patina:64,dual:true},
  398383107:{floors:1,wall:0xcfd6c7,base:0x857666,roof:'gable',patina:223,worn:true,wood:true},
  398383106:{floors:1,wall:0xbdb5a2,base:0x90816d,roof:'gable',patina:179,worn:true,wood:true},
  398036213:{floors:1,wall:0xe49d87,base:0x7d4f3b,roof:'hip',windows:2,width:1.99,blind:1,tone:1,patina:87},
  398036216:{floors:1,wall:0xeeb387,base:0x987259,roof:'hip',windows:3,width:1.63,tone:0,patina:55,skylight:true,garden:true},
  398036217:{floors:1,wall:0xcc8975,base:0x7c5b49,roof:'hip',windows:2,width:2,blind:.93,tone:5,patina:99},
  398036218:{floors:2,wall:0xf4eade,base:0x8a5547,roof:'gable',iron:0x7c4d35,blind:.77,tone:0,patina:42,wood:true},
  '-1565':{floors:1,wall:0xf8f4e9,base:0x934f3a,roof:'hip',windows:1,width:2.32,blind:.996,tone:0,patina:90,scored:true,height:3.67},
  '-10760':{floors:1,wall:0xf8f4e9,base:0x955c48,roof:'gable',windows:2,width:1.9,blind:.88,tone:0,patina:74,blooms:true,garden:true},
  '-9101':{floors:3,wall:0xf8f5ec,base:0x8c8573,roof:'flat',iron:0x335943,tone:1,patina:36,deep:true},
  '-1447':{floors:2,wall:0xf8f5ec,base:0xad926f,roof:'gable',iron:0xf1e3ce,tone:0,patina:54,wood:true},
  '-3378':{floors:2,wall:0xf3c5b6,base:0x945d49,roof:'gable',iron:0xffecd8,tone:2,patina:67,wood:true,dual:true},
  '-10060':{floors:1,wall:0xe7d6b3,base:0x8a675a,roof:'hip',windows:2,width:1.77,blind:.96,tone:0,patina:134}
}
Object.assign(identified,patch.sites)
export function setPorchHeights6(buildings){
  for(const b of buildings)if(b[0]===397370261)b[5]=2
  for(const row of buildings)if(identified[row[0]])row[5]=identified[row[0]].floors
}
export const newWalls6=[]
// Distances along each existing centreline. Leave real gaps for gates,
// footpaths and driveway access. Each run becomes one standard wall prop,
// shared by the renderer and collision system.
function street(x,z,angle){
  const s=Math.sin(angle),c=Math.cos(angle)
  return (a,b,d,name)=>{
    const t=(a+b)*.5
    newWalls6.push([x+s*t+c*d,z+c*t-s*d,angle-Math.sign(d)*Math.PI/2,'wall',b-a,name])
  }
}
const toplicina=street(129.12834,-127.16186,-.843991)
toplicina(2.01,16.8,-4.78,'lace')
toplicina(-9.78,-1.38,-4.6,'wine')
const bisica=street(-282.99821,-392.26076,-2.741236)
bisica(.19,8.33,-4.45,'green')
bisica(-10.09,-3.58,-4.26,'green')
bisica(11.27,18.09,-4.73,'ivory')
bisica(21.79,28.95,-4.82,'ivory')
bisica(.69,9.55,4.94,'lozenge')
bisica(12.98,22.68,5.02,'timber')
const sindjelica=street(113.207,-510.241,2.836552)
sindjelica(-.18,3.67,-6.46,'ivory')
sindjelica(.43,9.25,6.54,'timber')
sindjelica(12.75,18.43,6.66,'panel')
sindjelica(21.82,32.27,6.63,'panel')

export function placeRails7(data){
  for(const [i,style] of Object.entries(patch.fences)){
    const o=data.props[i]
    if(o?.[3]==='wall'&&style==='none')o[3]='removed'
  }
  const a=Math.atan2(6.88,-19.93),c=Math.cos(a),d=-Math.sin(a)
  for(const [l,h] of [[.42,9.1],[11.74,20.84]]){
    const t=(l+h)/2
    data.props.push([-239.6+c*t-d*1.49,-50.13+d*t+c*1.49,a,'wall',h-l,'palisade'])
  }
  data.firstRail7=data.props.length
  data.props.push(...patch.walls)
}
// Reinterpret the other profile notes in research/streets.txt.
// Deliberately choose by street and seed, never by camera distance.
const variants={
  'Stevana Sinđelića':['ivory','panel','panel','lozenge'],
  'Hajduk Veljkova':['timber','timber','green'],
  'Karađorđeva':['ivory','lozenge','wine'],
  'Topličina':['lace','lace','wine'],
  'Milice Marković':['lace','ivory','ivory'],
  'Radomira Bisića':['ivory','green','lozenge'],
  'Resavska':['green','green','timber'],
  'Filipa Višnjića':['green','lozenge'],
  'Kneza Lazara':['lace','ivory','wine'],
  'Kamenička':['graphite','graphite','panel'],
  'Jablanička':['ivory','green','graphite'],
  'Prilepska':['green','lozenge'],
  '27. marta':['panel','graphite','ivory'],
  'Vojvode Putnika':['lace','ivory','ivory'],
  'Janka Veselinovića':['ivory','ivory','lozenge'],
  'Bojača':['lace','ivory','ivory'],
  'Svetog Ćirila i Metodija':['graphite','wine','panel'],
  'Tanaska Rajića':['green','timber','green'],
  'Kosančićeva':['graphite','wine','panel'],
  'Kralja Aleksandra prvog':['ivory','lozenge'],
  'Mike Jovanovića Brade':['graphite','panel','graphite'],
  'Miloša Crnjanskog':['timber','timber','green'],
  'Kosovska':['ivory','timber','lace']
}
const common=['','green','graphite','timber','ivory','','panel','wine','ivory','graphite','timber','lozenge','','','']
export function railStyle(name,street,seed){
  if(patch.fences[seed])return patch.fences[seed]
  if(name)return name
  const set=variants[street]||common
  return set[((Math.imul(seed^0xb65c31,0x6c8e9cf5)>>>8)%set.length)]
}
