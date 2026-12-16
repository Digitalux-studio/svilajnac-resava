import {clearFence16} from './fenceSite16.js'
import {prepareCampus16} from './campusSite16.js'
import {prepareFootways17,onFootway17} from './footways17.js'
import {clearCourts16} from './courtSite16.js'
import {clearTopPark15} from './topoljarSite15.js'
import {linkPaths15,flankPaths15} from './parkGround15.js'
import {prepareBridge14} from './resava14.js'
import {clearPark14} from './parkSite14.js'
import {postGarden14} from './postaSolids14.js'
import tour15 from './tour15.json'
import {park11} from './parking11.js'
import bayData from '../data/bays19.bin'
import bayOutlets from './outlets.json'
import bayAddresses from './addresses.json'
import clear11 from '../data/clear11.bin'
import {restoreRail11} from './rail11.js'
import {elevation as ground,datum} from './elevation.js'
import survey11 from './lots11.json'
import {dressStreets} from './streets6.js'
import {gradeLots} from './grading6.js'
import {placeRails7,newWalls6,setPorchHeights6} from './residential6.js'
import pumpLots from './pump-lots.json'
import pumpTrees from './pump-trees.json'
import {gunzipSync} from 'fflate'
import centerTiles from './center-surface.json'
import promenade from './promenade.json'
import bytes from '../data/city.bin'
import gardens from '../data/green4.bin'
import groves from '../data/groves.bin'
export const data=JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
Object.assign(data.tiles,centerTiles)
export {promenade}
export function inCarsija(x,z){return x>-99&&x< -15&&z>14&&z<231&&insideRing(promenade,x,z)}
// The public entrance lawn and sight line to the dinosaur are open. Remove
// generated roadside clutter where it visually intrudes into this forecourt.
const lawn=(x,z)=>{
 let u=x+334.63,v=z-324.04,f=v*.75-u*.662,t=u*.75+v*.662
 return Math.abs(t)<25&&f<66&&f>13
}
data.plants=data.plants.filter(([x,z])=>!lawn(x,z)&&!(x===-432.10&&z===133.26||x===-426.85&&z===128.45||x===-435.18&&z===118.16||x===-38.75&&z===309.03))
for(const tree of data.plants)if(tree[0]===-14.04&&tree[1]===263.89)tree[1]-=5.4
data.props=data.props.filter(([x,z,a,k])=>!(k==='wall'&&lawn(x,z)))
const [extra,verge]=JSON.parse(new TextDecoder().decode(gunzipSync(groves)))
for(const tree of extra)data.plants.push(tree)
data.verge=verge.filter(([x,z])=>!inCarsija(x,z))
data.plants=data.plants.filter(([x,z])=>!inCarsija(x,z))
data.props=data.props.filter(([x,z])=>!inCarsija(x,z))
export const [borders,flowerBeds,overhead]=JSON.parse(new TextDecoder().decode(gunzipSync(gardens)))
if(typeof __PLANTING__==='undefined'){
 for(const o of borders)data.plants.push(o)
 for(const o of flowerBeds)data.verge.push(o)
}
const pumpRemove=new Set(pumpTrees.map(([x,z])=>x+','+z))
data.plants=data.plants.filter(([x,z])=>!pumpRemove.has(x+','+z))
data.parked=data.parked.filter(([x,z])=>!inCarsija(x,z))
export const size=128
const {floor,hypot,min,max}=Math
export const keyAt=(x,z)=>floor(x/size)+','+floor(z/size)
gradeLots(data)
dressStreets(data)
data.props.push(...newWalls6)
if(typeof __SURVEY7__==='undefined'||!__SURVEY7__){
  setPorchHeights6(data.buildings)
  placeRails7(data)
  // Preserve the indices used by the rest of the survey. A continuous wall
  // here would overlap the gateway and seal the footpath.
  for(const o of data.props)if(o[5]==="church7"&&(o[0]===-24.35||o[0]===-11.38))o[3]="removed"
}
// Correct the front direction only for address-matched buildings with an
// unobstructed approach. Keep prop indices stable for gate and wire anchors.
if(typeof __BASE11__==='undefined'||!__BASE11__){
  for(const b of data.buildings){
    const hint=survey11.address[b[0]]
    if(!hint)continue
    b[6]=hint[0]
    if(hint[1])b[4]='house'
  }
  data.props.push(...survey11.walls)
  const patch=JSON.parse(new TextDecoder().decode(gunzipSync(clear11)))
  for(const b of data.buildings){
    const r=patch.footprints[b[0]]
    if(r){b[1]=r[0];b[2]=r[1];b[3]=r[2]}
  }
  for(const [k,r] of Object.entries(patch.rails)){
    const v=data.props[k]
    if(!r)v[3]='removed'
    else {v[0]=r[0];v[1]=r[1];v[4]=r[2]}
  }
  for(const [id,t] of Object.entries(patch.cells)){
    const tile=data.tiles[id]
    if(t[2])tile[2]=t[2]
    if(t[3])tile[3]=t[3]
    if(t[9])tile[9]=[...(tile[9]||[]),...t[9]]
  }
}
// Plum trees between the pavement and parked cars, clear of both gates.
for(const x of [-9.1,9.85,15.24]){
 const c=Math.cos(.802),s=Math.sin(.802)
 data.plants.push([-23.17+c*x-s*2.03,296.04+s*x+c*2.03,4.92+Math.cos(x)*.51,0,'burgundy'])
}
if(typeof __BASE11__==='undefined'||!__BASE11__){restoreRail11(data);park11(data)}
// Keep tree seeds stable outside the five sites. Suppress generated sheds before both physics and drawing.
const clear13=new Set('-56.72,277.05 -46.91,319.6 -184.4,558.98 -243.22,381.66 -247.98,387.22 -159.11,588.11 -165.04,596.83 -172.21,595.09 -161.53,605.62 -144.69,594.06 -151.01,597.36 -163.6,582.08 -164.16,601.07 -155.84,571.74 -156.86,596.23 -156.28,604.8 -178.69,596.86 -184.4,595.99 -151.46,475.02 -150.04,482.8 -143.84,483.73 -161.22,475.77 -172.15,466.63'.split(' '))
for(const p of data.plants)if(clear13.has(p[0]+','+p[1]))p[2]=0
data.buildings=data.buildings.filter(b=>![-1610,-7322,-658,-6571].includes(b[0]))
// Keep the hotel tree and its collider on the lawn outside the west wall.
data.plants.push([-149.33,471.38,3.76,0,'burgundy'],[-158.03,472.39,4.3,0,'round'],[-124.2,490.83,7.9,1],[-178.06,450.65,5.2,0])
for(let i=0;i<10;i++)data.plants.push([-153.22+.66*i,473.7-.24*i,.73+.14*Math.sin(i*2),3,i%4===2?'burgundy-round':'round'])
for(const o of data.props)if(o[0]===-171.57&&o[1]===603.73){o[0]=-169.3;o[1]=605.23}
clearPark14(data)
clearTopPark15(data)
flankPaths15(data)
linkPaths15(data)
postGarden14(data)
prepareBridge14(data)
clearCourts16(data)
prepareCampus16(data)
clearFence16(data)
prepareQuay17(data)
import {arrangePetra18} from './petra18.js'
arrangePetra18(data)
import {fitKerbs27} from './kerbs27.js'
// Offline ground edits at the 43 measured carriageway contacts. Keep the
// original plot ids, store references, entrances, pins and physics in sync.
if(typeof __BASE19__==='undefined'||!__BASE19__){
  const {buildings,tiles}=JSON.parse(new TextDecoder().decode(gunzipSync(bayData)))
  for(const b of data.buildings){
    const p=buildings[b[0]]
    if(!p)continue
    b[1]=p[0];b[2]=p[1];b[3]=p[2]
    for(const s of bayOutlets)if(s.building===b[0]){
      s.x+=p[3];s.z+=p[4]
      // Keep the original reveal at the shortened east end of Vrh pica.
      if(s.id==='vrh-pica-14004357912'){s.x-=1;s.z+=.84141}
    }
    for(const a of bayAddresses)if(a.osmid===b[0]){a.x=b[1];a.z=b[2]}
  }
  for(const k in tiles)Object.assign(data.tiles[k],tiles[k])
  fitKerbs27(data,bayOutlets)
}
// V20, Nikole Tesle, -5823. Move the pole along the pavement, clear
// of the garage and the entrance. Keep the wire's far endpoint fixed.
// The centreline compensates for the single cable's 338 mm side offset.
{
  const pole=data.props[1170],span=data.props[1172]
  if(pole?.[3]==='pole'&&pole[0]===843.86&&pole[1]===734.8&&pole[2]===-.1167&&
    span?.[3]==='wire'&&span[0]===830.33&&span[1]===728.29&&span[2]===-3.5905&&span[4]===30.02&&
    overhead[1172]?.[0]===1&&overhead[1170]?.[0]===1){
    pole[0]=842.543019
    pole[1]=734.645607
    span[0]=829.616725
    span[1]=728.192869
    span[2]=-3.605995871
    span[4]=28.664399947
  }
}
// Vračarska, house -9950. The old trunk was in the entrance path.
// The 8.19 m tree cannot fit in the strip between facade and footway.
// Preserve the array slot so vegetation and collision indices stay stable.
const entranceTree19=data.plants[1879]
if(entranceTree19?.[0]===666.21&&entranceTree19[1]===862)entranceTree19[2]=0
// Milana Rakića. Recess the old shrub row behind fence 5767.
// Short end plants keep the entrance and both boundary posts visible.
const hedge19=[[827.46,63.21,.55],[830.37,60.5,.76],[830.98,59.92,.85],
 [831.56,59.33,.89],[832.27,58.81,.9],[832.96,58.34,.82],[833.6,57.91,.49]]
if(data.plants[71772]?.[0]===827.91&&data.plants[71778]?.[0]===834.12){
  for(const [i,plant] of hedge19.entries()){
    const p=data.plants[71772+i]
    if(p[3]===3)[p[0],p[1],p[2]]=plant
  }
}
import {prepareQuay17} from './quaySite17.js'
export {ground,datum}
export function pairs(f){let a=[];for(let i=0;i<f.length;i+=2)a.push([f[i],f[i+1]]);return a}
// Wall colliders alone cannot reject a teleport into the middle of a polygon.
export const buildingGrid=new Map()
for(const [id,x,z,f] of data.buildings){
 if(pumpLots.includes(id)||id===398033592)continue
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(let i=0;i<f.length;i+=2){
  left=min(left,f[i]);right=max(right,f[i]);top=min(top,f[i+1]);bottom=max(bottom,f[i+1])
 }
 for(let i=floor(left/size);i<=floor(right/size);i++)
 for(let j=floor(top/size);j<=floor(bottom/size);j++){
   const key=i+','+j
   if(!buildingGrid.has(key))buildingGrid.set(key,[])
   buildingGrid.get(key).push({left,right,top,bottom,f})
 }
}
function insideRing(f,x,z){
 let inside=false
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
  if((f[i+1]>z)!==(f[j+1]>z)&&x<(f[j]-f[i])*(z-f[i+1])/(f[j+1]-f[i+1])+f[i])inside=!inside
 }
 return inside
}
export function inTown(x,z){return data.outline.some(([ring])=>insideRing(ring,x,z))}
export function outside(x,z){
 for(const {left,right,top,bottom,f} of buildingGrid.get(keyAt(x,z))||[]){
   if(x<left||x>right||z<top||z>bottom)continue
   if(insideRing(f,x,z))return false
 }
 return true
}
export function along(f,func){for(let j=2;j<f.length;j+=2)func(f[j-2],f[j-1],f[j],f[j+1])}
export const sites=[
 {x:0,z:0,name:'Mara Resavkinja'},
 {x:-55.43,z:109.34,name:'Fontana u Krivoj čaršiji'},
 {x:-57.9,z:127.26,name:'Stevan Sinđelić'},
 {x:-2.14,z:274.44,name:'Crkva Svetog Nikole'},
 {x:-109,z:385,name:'Gradski park'},
 {x:-347.5,z:348,name:'Prirodnjački centar'},
 {x:-369,z:353,name:'Dino park'},
 {x:84.86,z:449.96,name:'Opština Svilajnac'},
 {x:-665,z:-97,name:'Most na Resavi'},
 {x:-417,z:126,name:'Autobuska stanica'},
 {x:133,z:536,name:'Park evropskog prijateljstva'},
 {x:567,z:144,name:'Park Bojača'},
 {x:552,z:310,name:'Stadion Radničkog'},
 {x:-835,z:194,name:'Zapadni ulaz'},
 {x:-3441,z:1088,name:'Velika Morava'},
 {x:431,z:-1386,name:'Severni ulaz'},
 {x:-355,z:222,name:'Gradski bazeni'},
 {x:62,z:787,name:'Vračar'},
 {x:654,z:1410,name:'Dimitrija Katića'},
 {x:-394,z:639,name:'Železnička stanica'},
 {x:-98.25,z:76.25,name:'Zelena pijaca'},
 {x:-47.86,z:313.86,name:'Centar za kulturu'},
 {x:-26.42,z:23.8,name:'Kriva čaršija'},
 {x:-90.62,z:215.12,name:'Čaršija kod Svetog Save'}
]
// Curated eye-level stops. Positions are in local metres. The last three
// columns are the x/z coordinates and height of the point of interest.
const views=[
 [-5,14.8,2,-5,4.7],[-48,95,-56,124,2],[-64,119,-57.9,127.26,2.9],
 [-23,265,12,273,11.6],[-107,381,-89,411,3],[-358.2,371,-345,334,5],
 [-372,359,-356,340,4.5],[115,475,75,457,6],[-667,-96,-608,-61,2],
 [-445,114,-414,118,2.9],[129,544,161,513,3.6],[553,142,580,145,4],
 [580,330,502,326,3],[-819,185,-835,194,3],[-3447,1090,-3485,1072,1.6],
 [414.6,-1403,406,-1360,2],[-363,232,-332,208,2], [74,791,48,787,3],
 [648.42,1413.56,620,1399,2],[-391,619,-404,633,4],[-96,99.4,-114,82,4.3],
 [-36.8,306,-61,326,4.8],[-22.3,26.61,-31.9,67,4.75],[-88.16,217.82,-68,171,4.3]
]
sites.forEach((s,i)=>{s.eye=views[i]})
for(const s of tour15){
 const entry=sites.find(v=>v.name===s.name)
 if(entry)Object.assign(entry,s)
 else sites.push({...s})
}
export const modelNames=['R5','Touring','Cross','Sprint','Sportback','Veloce']
export const fleet=[
 {x:.25,z:12.2,angle:1.728,color:0xe14d22},
 {x:-27.34,z:15.36,angle:1.79,color:0x185ead},
 {x:-322,z:368.8,angle:-2.421,color:0x0daab0},
 {x:19.8,z:33,angle:3.225,color:0xedbc5c},
 {x:-409,z:139,angle:1.8,color:0xecebed},
 {x:121,z:470,angle:.62,color:0x71246a}
]
export const tasks=[
 {x:-54,z:106,title:'Kriva čaršija',label:'Isključi dronove kod fontane',bots:[[-49,99],[-60,104],[-50,116]]},
 {x:-342,z:348,title:'Prirodnjački centar',label:'Oslobodi ulaz u Dino park',bots:[[-349,355],[-338,347],[-331,356],[-357,347]]},
 {x:90,z:453,title:'Opština',label:'Prekini signal kod opštine',bots:[[97,454],[85,457],[83,443],[96,461],[88,449]]},
 {x:0,z:10,title:'Povratak na trg',label:'Vrati se do spomenika'}
]
export function foot(x,z,r){
 const [a,b,c,d]=r,dx=c-a,dz=d-b,t=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 const u=a+t*dx,v=b+t*dz
 return {x:u,z:v,d:hypot(x-u,z-v),t,r}
}
export const nearLine=(x,z,r)=>foot(x,z,r).d
export const roads=[],streetNames=new Map(),network=[],nodes=[],adj=new Map(),roadGrid=new Map()
const id=(x,z)=>{
 const key=x+' '+z
 if(!adj.has(key)){adj.set(key,nodes.length);nodes.push({x,z,edges:[]})}
 return adj.get(key)
}
export function indexSegment(r,table){
 for(let i=floor(min(r[0],r[2])/size);i<=floor(max(r[0],r[2])/size);i++)
 for(let j=floor(min(r[1],r[3])/size);j<=floor(max(r[1],r[3])/size);j++){
  const key=i+','+j
  if(!table.has(key))table.set(key,[])
  table.get(key).push(r)
 }
}
for(const [name,w,k,c,bridge,osmid,one] of data.roads){
 along(c,(x,z,u,v)=>{
  const len=hypot(x-u,z-v)
  if(len<.05)return
  const a=id(x,z),b=id(u,v)
  const r=[x,z,u,v,w,name,k,bridge,one,a,b,len,osmid]
  network.push(r);indexSegment(r,roadGrid);if(k!==4)roads.push(r)
  if(name){
   if(!streetNames.has(name))streetNames.set(name,[])
   streetNames.get(name).push(r)
  }
  nodes[a].edges.push([b,r]);nodes[b].edges.push([a,r])
 })
}
adj.clear()
prepareFootways17(network,roads)
// The same name may occur in a village beyond the town boundary.
// Prefer the town when choosing the search pin. Preserve all road geometry.
export function townSegments(lines){
 const own=lines.filter(([x,z,u,v])=>inTown((x+u)*.5,(z+v)*.5))
 return own.length?own:lines
}
export function nearby(x,z,radius=130,table=roadGrid){
 let out=[]
 for(let i=floor((x-radius)/size);i<=floor((x+radius)/size);i++)
 for(let j=floor((z-radius)/size);j<=floor((z+radius)/size);j++){
   const arr=table.get(i+','+j);if(arr)out.push(...arr)
 }
 return out
}
export function nearest(x,z,filter){
 // Same grid iteration, projection and tie breaking as foot(). Only
 // materialize the winning candidate when grading many frontages.
 let best=null,d=Infinity,u,v,t
 function test(r){
   if(filter&&!filter(r))return
   const dx=r[2]-r[0],dz=r[3]-r[1]
   const s=min(1,max(0,((x-r[0])*dx+(z-r[1])*dz)/(dx*dx+dz*dz||1)))
   const a=r[0]+s*dx,b=r[1]+s*dz,h=hypot(x-a,z-b)
   if(h<d){best=r;d=h;u=a;v=b;t=s}
 }
 for(let i=floor((x-130)/size);i<=floor((x+130)/size);i++)
 for(let j=floor((z-130)/size);j<=floor((z+130)/size);j++){
   const arr=roadGrid.get(i+','+j)
   if(arr)for(let k=0;k<arr.length;k++)test(arr[k])
 }
 if(d>128)network.forEach(test)
 return best?{x:u,z:v,d,t,r:best}:null
}
export function where(x,z){
 // The church is set well back from the road. Its public entrance and
 // the cultural centre face one another across Svetog Save.
 if(x>-42&&x<5&&z>274&&z<320){
   const u=(x+23.17)*.695+(z-296.04)*.719,v=(z-296.04)*.695-(x+23.17)*.719
   if(u>-14&&u<25&&v>-14&&v<9.24)return 'Crkva Svetog Nikole'
 }
 const stevan=(x+57.9)**2+(z-127.26)**2,water=(x+55.43)**2+(z-109.34)**2
 if(stevan<144&&stevan<water)return 'Trg Stevana Sinđelića'
 if(inCarsija(x,z)){
   return water<196?'Fontana · Kriva čaršija':'Kriva čaršija'
 }
 let val=34,n
 for(const s of sites){let d=hypot(s.x-x,s.z-z);if(d<val){val=d;n=s.name}}
 if(n)return n
 let f=nearest(x,z,r=>r[5])
 return f.d<95?f.r[5]:'Okolina Svilajnca'
}
// A* on the street graph. The first and last links may be a walk from a building to a road.
const dist=(p,q)=>hypot(p.x-q.x,p.z-q.z)
const meters=arr=>arr.reduce((n,p,i)=>n+(i>0?dist(arr[i-1],p):0),0)
const topParkStop=tour15.find(stop=>stop.id==='topPark')
export function dropOff(to){
 // Arrive on the park side of Kralja Petra I, below the hotel drive.
 if(dist(to,topParkStop)<3)return {x:-245.7,z:504.72}
 // The nearest road to the quay can lead to a fenced yard or the wrong
 // bank. End on the access street before the pedestrian bridge instead.
 if(dist(to,{x:-204,z:288.59})<5)return {x:-108.52,z:296.15}
 if(dist(to,{x:-75,z:418.36})<5||dist(to,{x:-23.93,z:444.3})<5)return {x:-34.35,z:483.42}
 if(dist(to,{x:-292.11,z:115.14})<3)return {x:-286.85,z:111.69}
 // A nearest-street search on the southern approach used to pick the far
 // bank of the Resava. Keep both branches of the walk on the school side.
 if(to.x< -165&&to.x> -290&&to.z>360&&to.z<490&&onFootway17(to.x,to.z)){
   const path=nearest(to.x,to.z,r=>r[6]===4)
   if(path.r[12]===356037360)return {x:-266.4,z:492.2}
   if(path.r[12]===1473738958)return {x:-276.2,z:484.5}
 }
 if(dist(to,{x:-98.25,z:76.25})<3)return {x:-108,z:29}
 if(to.promenade||inCarsija(to.x,to.z))return to.z<120?{x:-32,z:15}:{x:-98,z:224}
 return to
}
export function route(from,to,driving=true,main=false,walkLink){
 const accept=r=>driving?r[6]!==4&&(!main||r[6]>=2):!walkLink||walkLink(r)
 const goal=driving?dropOff(to):to
 const a=nearest(from.x,from.z,accept),b=nearest(goal.x,goal.z,accept)
 if(a.r===b.r)return [from,a,b,to]
 const prev=new Int32Array(nodes.length).fill(-1),g=new Float64Array(nodes.length).fill(Infinity)
 let q=[]
 function enqueue(i,d){
   let f=d+dist(nodes[i],b),n=q.length
   q.push([i,f])
   while(n){const j=(n-1)>>1;if(q[j][1]<=f)break;q[n]=q[j];n=j}
   q[n]=[i,f]
 }
 function pop(){
  let out=q[0][0],end=q.pop()
  if(!q.length)return out
  let k=0
  while(2*k+1<q.length){
   let j=2*k+1
   if(j+1<q.length&&q[j+1][1]<q[j][1])j++
   if(q[j][1]>=end[1])break
   q[k]=q[j];k=j
  }
  q[k]=end;return out
 }
 for(const i of [a.r[9],a.r[10]])enqueue(i,g[i]=dist(a,nodes[i]))
 while(q.length){
   const i=pop()
   if(i===b.r[9]||i===b.r[10]){
     const path=[to,b];for(let j=i;j!==-1;j=prev[j])path.push({x:nodes[j].x,z:nodes[j].z})
     path.push(a,from);return path.reverse()
   }
   for(const [j,r] of nodes[i].edges){
     if(!accept(r))continue
     const d=g[i]+r[11]*(driving?(r[6]===0?2.4:r[6]===1?1.35:1)*(r[8]&&r[10]===i?2.5:1):1)
     if(d+.0001<g[j]){g[j]=d;prev[j]=i;enqueue(j,d)}
   }
 }
 return []
}
export {meters}
export const race=[],course=[]
export function makeRace(stops){
 let from=fleet[0],rest=0
 for(const [x,z] of stops){
   const dest=nearest(x,z,r=>r[6]>=2&&r[6]!==4),path=route(from,dest,true,false)
   if(!path.length)throw Error('Prekinuta putanja '+x+','+z)
   from=dest
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],l=dist(a,b)
    if(l<.02)continue
    course.push([a.x,a.z,b.x,b.z])
    const prev=course.at(-2)
    if(prev&&rest>23&&Math.abs(Math.atan2(Math.sin(Math.atan2(prev[2]-prev[0],prev[3]-prev[1])-Math.atan2(b.x-a.x,b.z-a.z)),Math.cos(Math.atan2(prev[2]-prev[0],prev[3]-prev[1])-Math.atan2(b.x-a.x,b.z-a.z))))>.62){
      race.push([a.x,a.z]);rest=0
    }
    for(let t=110-rest;t<l;t+=110)race.push([a.x+(b.x-a.x)*t/l,a.z+(b.z-a.z)*t/l])
    rest=(rest+l)%110
   }
   if(rest<18&&race.length)race.pop()
   race.push([dest.x,dest.z]);rest=0
 }
}
makeRace([[-177,43],[-805,171],[59,802],[118,478],[28,150],[18,9],[.25,12.2]])
