import {doorTicks28,floorRadar28} from './floorRadar28.js'
import {address28,pinEntrance28} from './doorView28.js'
import {entrance28} from './entrances28.js'
import {profile27} from './floorPlan27.js'
import {ground,datum,modelNames} from './layout.js'
import {directory,addresses,highlights,locate} from './retail.js'
import {mapRoute,pedestrianIndex} from './walk-route.js'
import {onFootway17} from './footways17.js'
import {promenade,inCarsija} from './layout.js'
import {locationText,readPosition} from './coordinates.js'
import {data,sites,streetNames,townSegments,route,nearest,meters,race,course,foot} from './layout.js'

const {min,max,hypot,cos,sin,round,floor,abs,sqrt,PI}=Math
const full=PI*2,ink='#0a1827',cyan='#62e5f4',gold='#ffcc52',ivory='#fff9e9'
const clamp=(x,a,b)=>min(max(a,x),b)
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const distanceText=m=>m<1000?round(m)+' m':(m/1000).toFixed(m>=10000?0:1).replace(/\.0$/,'').replace('.',',')+' km'
const byId=id=>document.getElementById(id)
const xy=p=>({x:p.x,z:p.z})
const point=(x,z)=>({x,z})
const cyrillic={'а':'a','б':'b','в':'v','г':'g','д':'d','ђ':'dj','е':'e','ж':'z','з':'z','и':'i','ј':'j','к':'k','л':'l','љ':'lj','м':'m','н':'n','њ':'nj','о':'o','п':'p','р':'r','с':'s','т':'t','ћ':'c','у':'u','ф':'f','х':'h','ц':'c','ч':'c','џ':'dz','ш':'s','đ':'dj'}
function indexText(name) {
  return name.toLowerCase().replace(/[а-яђјљњћџđ]/g,c=>cyrillic[c]||c)
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,' ').trim().replace(/\s+/g,' ')
}
function streetIndex() {
  const entries=sites.map(s=>({...xy(s),eye:s.id?s.eye:undefined,site:true,title:s.name}))
  for(const [title,all] of streetNames) {
    if(title==='Kriva čaršija')continue
    const lines=townSegments(all)
    let sum=0,x=0,z=0
    for(const [a,b,c,d,,,,,,,,len] of lines){
      x+=(a+c)*len*.5;z+=(b+d)*len*.5;sum+=len
    }
    if(!sum)continue
    x/=sum;z/=sum
    let closest=Infinity,best
    for(const [a,b,c,d] of lines) {
      const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
      const p=point(a+dx*t,b+dz*t),s=hypot(x-p.x,z-p.z)
      if(s<closest){closest=s;best=p}
    }
    if(best)entries.push({...best,title,site:false})
  }
  const counts=new Map()
  for(const e of entries)counts.set(e.title,(counts.get(e.title)||0)+1)
  for(const e of entries){
    e.normal=indexText(e.title)
    e.short=e.normal.replace(/dj/g,'d')
    e.duplicate=counts.get(e.title)>1
  }
  return entries
}
function pathLine(path,coords,closed=false) {
  if(coords.length<4)return
  path.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)path.lineTo(coords[i],coords[i+1])
  if(closed)path.closePath()
}
function polygons(shapes) {
  const p=new Path2D()
  for(const rings of shapes)for(const f of rings)pathLine(p,f,true)
  return p
}
function bounds(f) {
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(let i=0;i<f.length;i+=2){
    l=min(l,f[i]);r=max(r,f[i]);t=min(t,f[i+1]);b=max(b,f[i+1])
  }
  return {l,r,t,b}
}

// Keep the street, shore and forest vectors once. Only the nearby 256 m
// squares ever compile the thousands of building outlines and tree symbols.
const blockSize=256
class StreetLayer {
  constructor(){
    this.sectors=new Map()
    this.town=polygons(data.outline)
    this.rivers=polygons(data.water)
    this.parks=polygons(data.parks)
    this.woods=polygons(data.forest)
    this.promenade=polygons([[promenade]])
    this.rails=new Path2D()
    for(const f of data.rail)pathLine(this.rails,f)
    const segment=(x,z)=>{
      const k=floor(x/blockSize)+','+floor(z/blockSize)
      let slot=this.sectors.get(k)
      if(!slot)this.sectors.set(k,slot={buildings:[],trees:[]})
      return slot
    }
    for(const [,x,z,f] of data.buildings)segment(x,z).buildings.push(f)
    for(const p of data.plants)if(p[2]>2)segment(p[0],p[1]).trees.push(p)
    for(const [,v] of Object.entries(data.landmarks)){
      const [x,z,w,d,a]=v
      if(!Number.isFinite(a))continue
      const shape=[]
      for(const [u,l] of [[-1,-1],[1,-1],[1,1],[-1,1]])shape.push(x+(u*w*cos(a)+l*d*sin(a))*.5,z+(-u*w*sin(a)+l*d*cos(a))*.5)
      segment(x,z).buildings.push(shape)
    }
    this.roadBounds=[]
    for(const [,,k,f,bridge] of data.roads){
      if(k===4&&f[0]===-62.28&&f[1]===155.22||k===4&&f[0]===-93.03&&f[1]===220.48)continue
      this.roadBounds.push({...bounds(f),k,f,bridge})
    }
  }
  // Only the full atlas needs street labels and the elevation raster.
  get names(){
    if(this.labels)return this.labels
    const labels=[]
    for(const [name,lines] of streetNames){
      const rank=max(...lines.map(l=>l[6]===4?1:l[6]))
      const length=lines.reduce((sum,r)=>sum+r[11],0)
      labels.push({name,lines,rank,length})
    }
    return this.labels=labels.sort((a,b)=>b.rank-a.rank||b.length-a.length)
  }
  // Retain whole polylines, in the original order, to preserve dashed paths,
  // bridges and edge joins. Region padding covers subsequent radar redraws.
  roads(mini,l,r,t,b){
    const prev=mini?this.localRoads:this.allRoads
    if(prev&&l>=prev.l&&r<=prev.r&&t>=prev.t&&b<=prev.b)return prev
    const pad=mini?112:Infinity
    const lines=Array.from({length:5},()=>new Path2D()),bridges=new Path2D()
    const area={l:l-pad,r:r+pad,t:t-pad,b:b+pad,lines,bridges}
    const margin=12 // beyond the widest stroke and its round cap
    for(const road of this.roadBounds){
      if(road.r<area.l-margin||road.l>area.r+margin||road.b<area.t-margin||road.t>area.b+margin)continue
      pathLine(lines[road.k],road.f)
      if(road.bridge&&road.k!==4)pathLine(bridges,road.f)
    }
    if(mini)this.localRoads=area
    else this.allRoads=area
    return area
  }
  hillshade(){
    const [,,w,h,,height]=data.dem
    const image=document.createElement('canvas');image.width=w;image.height=h
    const c=image.getContext('2d'),buffer=c.createImageData(w,h)
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=x+y*w,dx=height[i-1]-height[i+1],dz=height[i-w]-height[i+w],slope=dx+.69*dz
      buffer.data[4*i]=slope>0?134:8
      buffer.data[4*i+1]=slope>0?165:21
      buffer.data[4*i+2]=slope>0?170:26
      buffer.data[4*i+3]=min(61,abs(slope)*.132)
    }
    c.putImageData(buffer,0,0);return image
  }
  draw(ctx,w,h,x,z,scale,mini=false){
    const l=x-w/(2*scale),r=x+w/(2*scale),t=z-h/(2*scale),b=z+h/(2*scale)
    const stroke=(p,col,width)=>{ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(p)}
    const fill=(p,col)=>{ctx.fillStyle=col;ctx.fill(p,'evenodd')}
    ctx.fillStyle='#101e2b'
    ctx.fillRect(0,0,w,h)
    ctx.save()
    ctx.translate(w*.5,h*.5)
    ctx.scale(scale,scale)
    ctx.translate(-x,-z)
    fill(this.town,'#192f3e')
    fill(this.woods,'#193b3e')
    if(!mini&&scale<.65){
      const [a,b,c,d,k]=data.dem
      ctx.drawImage(this.relief??=this.hillshade(),a-k*.5,b-k*.5,c*k,d*k)
    }
    fill(this.parks,'#214c48')
    stroke(this.parks,'#38655a',.8/scale)
    for(const [u,v,w,d,a] of data.soccer){
      if(u<l-100||u>r+100||v<t-100||v>b+100)continue
      ctx.save();ctx.translate(u,v);ctx.rotate(-a)
      ctx.fillStyle='#25504b';ctx.fillRect(-w/2,-d/2,w,d)
      if(scale>.25){
        ctx.strokeStyle='#558576';ctx.lineWidth=.68/scale
        ctx.strokeRect(-w*.46,-d*.46,w*.92,d*.92)
        ctx.beginPath();ctx.moveTo(-w*.46,0);ctx.lineTo(w*.46,0);ctx.stroke()
        ctx.beginPath();ctx.arc(0,0,w*.136,0,full);ctx.stroke()
      }
      ctx.restore()
    }
    if(scale>.12){
      for(let i=floor((l-64)/blockSize);i<=floor((r+64)/blockSize);i++){
        for(let j=floor((t-64)/blockSize);j<=floor((b+64)/blockSize);j++){
          const slot=this.sectors.get(i+','+j)
          if(!slot)continue
          if(scale>.54){
            if(!slot.crowns){
              const p=slot.crowns=new Path2D()
              for(const [a,b,h,k] of slot.trees){
                const rad=min(5,h*(k===1?.168:.326))
                p.moveTo(a+rad,b);p.arc(a,b,rad,0,full)
              }
            }
            ctx.fillStyle='#265149';ctx.fill(slot.crowns)
          }
          if(!slot.blocks){
            const path=slot.blocks=new Path2D()
            for(const poly of slot.buildings)pathLine(path,poly,true)
          }
          ctx.fillStyle=mini?'#314858':'#2e4657'
          ctx.fill(slot.blocks)
          if(!mini&&scale>.35)stroke(slot.blocks,'#415b6b',.72/scale)
        }
      }
    }
    if(!mini) {
      const pitch=scale<.18?1000:scale<.45?500:scale<1.1?200:scale<2.1?100:50
      ctx.beginPath()
      for(let i=Math.ceil(l/pitch)*pitch;i<r;i+=pitch){ctx.moveTo(i,t);ctx.lineTo(i,b)}
      for(let j=Math.ceil(t/pitch)*pitch;j<b;j+=pitch){ctx.moveTo(l,j);ctx.lineTo(r,j)}
      ctx.strokeStyle='#b7eafa10';ctx.lineWidth=.72/scale;ctx.stroke()
      ctx.setLineDash([5/scale,6/scale])
      stroke(this.town,'#94c5c087',1.12/scale);ctx.setLineDash([])
    }
    stroke(this.rivers,'#3e91ae',1.42/scale)
    fill(this.rivers,'#195a79')
    if(scale>.16){
      stroke(this.rails,'#0f1f2c',max(1.6,2.4/scale))
      ctx.setLineDash([2.5/scale,4/scale]);stroke(this.rails,'#718491',1.12/scale);ctx.setLineDash([])
    }
    fill(this.promenade,'#768987')
    const {lines,bridges}=this.roads(mini,l,r,t,b)
    ctx.lineCap=ctx.lineJoin='round'
    const widths=[4.4,5.3,6.4,7.4,3.9].map((v,i)=>max(v,[.49,.82,1.55,2.12,.84][i]/scale))
    const colors=['#536a78','#92a2a7','#d1d1bd','#f2e5c9','#83949a']
    if(scale>.16){
      for(let k=0;k<=3;k++)stroke(lines[k],'#0b1e2b',widths[k]+1.87/scale)
    }
    for(let k=0;k<=3;k++) {
      if(k===0&&scale<.108)continue
      stroke(lines[k],colors[k],widths[k])
    }
    stroke(bridges,'#102535',widths[3]+2.4/scale);stroke(bridges,'#eae3ca',widths[3])
    if(scale>.12) {
      stroke(lines[4],colors[4],widths[4])
      if(scale>.48){
        ctx.setLineDash([1.45,2.4]);stroke(lines[4],'#d7ded9',.88/scale)
        ctx.setLineDash([])
      }
    }
    ctx.restore()
  }
}

function dot(c,x,y,r,color,outline=ink,weight=2) {
  c.beginPath();c.arc(x,y,r,0,full);c.fillStyle=color;c.fill()
  if(weight){c.strokeStyle=outline;c.lineWidth=weight;c.stroke()}
}
function marker(c,x,y,type,s,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
  c.lineCap=c.lineJoin='round'
  if(type==='self'){
    dot(c,0,0,16,'#5ae5f524',cyan,.75)
    c.beginPath();c.moveTo(0,-13);c.lineTo(-8.6,9.8);c.lineTo(0,6.2);c.lineTo(8.6,9.8);c.closePath()
    c.strokeStyle=ink;c.lineWidth=3.7;c.stroke();c.fillStyle=cyan;c.fill()
  }else if(type==='car'){
    dot(c,0,0,10,'#142939','#c9e7eb',1.46)
    c.beginPath();c.moveTo(-5.8,3.6);c.lineTo(-5.8,-.8);c.lineTo(-3.6,-4.6);c.lineTo(3.6,-4.6);c.lineTo(5.8,-.8);c.lineTo(5.8,3.6);c.closePath()
    c.fillStyle='#d3eced';c.fill()
    c.beginPath();c.moveTo(-3.75,-.94);c.lineTo(-2.82,-3.08);c.lineTo(2.82,-3.08);c.lineTo(3.75,-.94);c.closePath()
    c.fillStyle=ink;c.fill()
    for(const u of [-4,4])dot(c,u,1.35,1,ink,null,0)
  }else if(type==='foe'){
    dot(c,0,0,9,'#fc48483b',null,0);dot(c,0,0,5.8,'#ff5554',ink,1.86)
  }else if(type==='site'){
    dot(c,0,0,4.6,'#1b3344','#f6eccd',1.5)
    dot(c,0,0,1.45,'#f6eccd',null,0)
  }else{
    c.rotate(PI*.25)
    c.fillStyle=gold;c.fillRect(-7,-7,14,14)
    c.lineWidth=2.61;c.strokeStyle=ink;c.strokeRect(-7,-7,14,14)
    c.fillStyle=ink;c.fillRect(-2.52,-2.52,5.04,5.04)
  }
  c.restore()
}

// Keep the nearest parked car legible even when it is at arm's length.
function carPosition(c,x,y,px,py,scale){
  const d=hypot(x-px,y-py),limit=22*scale
  if(d>=limit||d<.04)return [x,y]
  const u=px+(x-px)*limit/d,v=py+(y-py)*limit/d
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
  c.strokeStyle='#d3eced';c.lineWidth=1.45*scale;c.stroke()
  return [u,v]
}
function trace(c,points,project,width,preview=false){
  if(points.length<2)return
  c.save()
  c.lineJoin='round';c.lineCap='round'
  c.beginPath()
  for(const p of points){const [x,y]=project(p);c.lineTo(x,y)}
  c.strokeStyle=preview?'#0a1c25a6':'#382d20';c.lineWidth=width+3;c.stroke()
  c.strokeStyle=preview?'#ffe1a06e':gold;c.lineWidth=width;c.stroke()
  c.restore()
}

// Race gates can be around a bend from one another. Follow the real street
// segments in the generated course even when the upcoming turns are offscreen.
const track=course.map(([x,z])=>point(x,z))
if(course.length)track.push(point(course.at(-1)[2],course.at(-1)[3]))
let lastGate=0
const gateIndex=race.map(([x,z])=>{
  while(lastGate+1<course.length&&foot(x,z,course[lastGate]).d>.1)lastGate++
  return lastGate
})
function racePreview(g,n){
  const start=gateIndex[g.phase]
  if(start==null||!g.target)return []
  return [g.target,...track.slice(start+1,gateIndex[g.phase+n]??track.length)]
}

// Treat long off-road tails separately from the navigable street segments.
// A disconnected pair stays unrouted even if two roads seem close together.
// Finish the motor route on the street. Draw the onward walk through the
// pedestrian network even when the bridge entrance is less than 35 m away.
function onward(path,driving){
  if(!driving||path.length<3)return null
  const a=path.at(-2),b=path.at(-1)
  const pad=dist(a,b)>35?8:2.5
  if(!onFootway17(b.x,b.z,0,pad,pad))return null
  const walk=route(a,b,false)
  return walk.length?walk:[a,b]
}
function divide(path,walk=null){
  const start=path.length>2&&dist(path[0],path[1])>35
  const end=walk||path.length>2&&dist(path.at(-1),path.at(-2))>35
  const part=start||end?path.slice(start?1:0,end?-1:undefined):path
  const gaps=[]
  if(start)gaps.push(path.slice(0,2))
  if(end)gaps.push(walk||path.slice(-2))
  return {part,gaps,walk}
}
function guidance(c,line,project,width){
  trace(c,line.part,project,width)
  if(line.gaps.length){
    c.save()
    c.setLineDash([width,width*1.68])
    for(const gap of line.gaps)trace(c,gap,project,width*.53)
    c.restore()
  }
}

// The first street segment changes much less often than the car's position.
// Only a change of segment, destination, or travel mode asks A* for a path.
export class Navigation {
  constructor(blocks){this.index=blocks&&pedestrianIndex(blocks);this.clear()}
  clear(){this.key='';this.path=[];this.segment=null;this.start=null;this.filter=null;this.line=divide(this.path)}
  // On foot keep the obstacle detours, even when the nearest road changes.
  // Advancing along a route only trims visited waypoints. Replan after a
  // deviation, never on a stationary HUD tick.
  follow(p,target,key,cars){
    let plan=key!==this.key
    if(!plan&&this.path.length>1&&dist(p,this.start)>.61){
      this.start=xy(p)
      const path=this.path
      while(path.length>2&&dist(path[1],p)<1.35&&this.index.clear(p,path[2])){
        this.anchor=path[1]
        path.splice(1,1)
        if(!this.local)this.line=divide(path)
      }
      const a=this.anchor,b=path[1]
      const drift=foot(p.x,p.z,[a.x,a.z,b.x,b.z]).d
      plan=drift>3.2||drift>.7&&!this.index.clear(p,b)
    }
    if(plan){
      this.key=key;this.start=this.anchor=xy(p);this.segment=null;this.filter=null
      this.local=inCarsija(p.x,p.z)&&inCarsija(target.x,target.z)
      this.path=mapRoute(xy(p),target.door28?target:xy(target),false,this.index,cars).map(xy)
      this.line=this.local?{part:this.path,gaps:[]}:divide(this.path)
    }
    if(this.path.length){this.path[0].x=p.x;this.path[0].z=p.z}
    return this.line.part
  }
  update(p,target,driving,cars){
    if(!target){if(this.key)this.clear();return this.line.part}
    const key=target.x+' '+target.z+' '+Number(driving)
    if(!driving&&cars&&this.index)return this.follow(p,target,key+' walk',cars)
    const local=!driving&&inCarsija(p.x,p.z)&&inCarsija(target.x,target.z)
    if(key!==this.key||!this.start||dist(this.start,p)>(local?.96:2.6)){
      if(local){
        this.key=key;this.start=xy(p);this.segment=null
        this.path=mapRoute(xy(p),xy(target),false).map(xy)
        this.line={part:this.path,gaps:[]}
        return this.path
      }
      let link=nearest(p.x,p.z,this.filter)
      if(this.key!==key||this.segment!==link?.r){
        this.key=key
        this.path=route(xy(p),xy(target),driving).map(xy)
        this.walk=onward(this.path,driving)
        this.filter=driving?r=>r[6]!==4:null
        link=nearest(p.x,p.z,this.filter)
        this.segment=link?.r
      }
      if(this.path.length)this.path[0]=xy(p)
      if(this.path.length>=3&&link)this.path[1]=xy(link)
      this.line=divide(this.path,this.walk)
      this.start=xy(p)
    }
    if(this.path.length){this.path[0].x=p.x;this.path[0].z=p.z}
    return this.line.part
  }
}

export class MapUI {
  constructor(city,mini,big){
    this.city=city;this.mini=mini;this.big=big
    this.ref=byId('atlas')
    this.search=byId('atlasSearch')
    this.side=this.ref.querySelector('.atlas-side')
    this.results=byId('atlasResults')
    this.list=byId('atlasSearchBody')
    this.selectedBox=byId('atlasSelected')
    this.aux=document.createElement('canvas')
    this.nav=new Navigation(city.blocks)
    this.routeLine=[];this.preview=divide([]);this.markers=[]
    this.pointers=new Map()
    this.layer=new StreetLayer()
    this.area=bounds(data.outline[0][0])
    this.zoom=1;this.center=point(0,0)
    this.action=null
    this.onRoute=null;this.onTravel=null;this.onVisit=null
    this.wire()
  }
  get streets(){return this.streetEntries??=streetIndex()}
  // Avoid normalizing every town address before the first frame of the game.
  get searchEntries(){
    if(this.index)return this.index
    const entries=this.streets.slice()
    for(const list of [directory,addresses])for(const e of list){
      e.normal=indexText(e.title)
      e.short=e.normal.replace(/dj/g,'d')
      if(e.business){
        e.detail=indexText(e.address+' '+e.category+' '+(e.promenade?'Kriva čaršija':''))
        e.synonyms=e.normal.replaceAll(' ','')
      }
      entries.push(e)
    }
    return this.index=entries
  }
  wire(){
    byId('onlyRooms').onclick=()=>{this.onlyRooms=!this.onlyRooms;this.renderResults()}
    for(const b of this.ref.querySelectorAll('[data-shop]'))b.onclick=()=>this.select(directory.find(d=>d.id===b.dataset.shop),true)
    const search=this.search
    search.addEventListener('focus',()=>{
      this.side.classList.add('search-active')
      this.renderResults()
    })
    search.addEventListener('input',()=>this.renderResults())
    search.addEventListener('keydown',e=>{
      e.stopPropagation()
      if(e.isComposing)return
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const d=e.key==='ArrowDown'?1:-1,n=this.filtered.length
        if(n)this.highlight((this.active+d+n)%n)
      }else if(e.key==='Enter'){
        e.preventDefault()
        const selected=this.filtered[max(this.active,0)]
        if(selected)this.select(selected,true)
      }else if(e.key==='Escape'){
        e.preventDefault()
        if(search.value){search.value='';this.renderResults()}
        else {this.closeSearch();this.big.focus({preventScroll:true})}
      }
    })
    byId('atlasClear').onclick=()=>{
      search.value='';search.focus();this.renderResults()
    }
    byId('atlasDrop').onclick=()=>{
      this.selected=null;this.preview=divide([]);search.value=''
      this.closeSearch()
      if(this.compact)this.resize()
      this.schedule()
    }
    this.results.addEventListener('click',e=>{
      const el=e.target.closest('[data-result]')
      if(el)this.select(this.filtered[+el.dataset.result],true)
    })
    const apply=key=>{
      if(this.selected && this.g.mode==='free'){
        if(key==='onRoute'&&!this.preview.part.length)return
        this[key]?.(this.selected)
      }
    }
    byId('atlasRoute').onclick=()=>apply('onRoute')
    byId('atlasTravel').onclick=()=>apply('onTravel')
    byId('atlasVisit').onclick=()=>apply('onVisit')
    byId('atlasStop').onclick=()=>{
      if(this.g.mode==='free'&&this.g.target)this.onRoute?.(null)
    }
    byId('atlasPlus').onclick=()=>this.zoomAt(1.6)
    byId('atlasMinus').onclick=()=>this.zoomAt(.625)
    byId('atlasLocate').onclick=()=>{
      this.center=xy(this.g.p);this.zoom=max(this.zoom,2.05)
      this.fitMode=false;this.constrain();this.schedule()
    }
    byId('atlasFit').onclick=()=>{this.fit();this.schedule()}
    const canvas=this.big
    const local=e=>{
      const rect=canvas.getBoundingClientRect()
      return {x:e.clientX-rect.left,z:e.clientY-rect.top}
    }
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      const p=local(e)
      this.zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?18:1)*.0026,-1,1)),p.x,p.z)
    },{passive:false})
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      if(this.side.classList.contains('search-active'))this.closeSearch()
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      const pos=local(e)
      this.pointers.set(e.pointerId,pos)
      if(this.pointers.size===1)this.action={start:pos,last:pos,drag:false}
      else {
        this.action.drag=true
        this.pinch=this.pinchData()
      }
    })
    canvas.addEventListener('pointermove',e=>{
      if(!this.pointers.has(e.pointerId)||!this.action)return
      const point=local(e)
      this.pointers.set(e.pointerId,point)
      if(this.pointers.size>=2){
        const old=this.pinch,p=this.pinchData()
        const focus=this.world(old.x,old.z)
        this.zoom=clamp(this.zoom*p.d/old.d,this.floorZoom,this.maxZoom)
        this.center={x:focus.x-(p.x-this.cx)/this.zoom,z:focus.z-(p.z-this.cy)/this.zoom}
        this.pinch=p
      }else{
        if(!this.action.drag&&dist(point,this.action.start)<5)return
        this.action.drag=true
        const prev=this.action.last
        this.center.x-=(point.x-prev.x)/this.zoom;this.center.z-=(point.z-prev.z)/this.zoom
        this.action.last=point
      }
      this.fitMode=false;this.constrain();this.schedule()
    })
    const end=e=>{
      if(!this.pointers.has(e.pointerId))return
      const tap=this.action && !this.action.drag && this.pointers.size===1 && e.type==='pointerup'
      this.pointers.delete(e.pointerId)
      if(this.pointers.size===1)this.action.last=this.pointers.values().next().value
      if(this.pointers.size===0)this.action=null
      if(tap){
        const p=local(e)
        this.pick(p.x,p.z)
      }
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end)
    this.ref.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.target===search||e.metaKey||e.ctrlKey||e.altKey)return
      if(e.key==='/'||e.key.toLowerCase()==='f'){search.focus()}
      else if(e.key==='+'||e.key==='=')this.zoomAt(1.5)
      else if(e.key==='-')this.zoomAt(2/3)
      else if(e.key==='Home'){this.fit();this.schedule()}
      else if(e.key.startsWith('Arrow')){
        const dp=86/this.zoom
        if(e.key==='ArrowRight')this.center.x+=dp
        if(e.key==='ArrowLeft')this.center.x-=dp
        if(e.key==='ArrowUp')this.center.z-=dp
        if(e.key==='ArrowDown')this.center.z+=dp
        this.fitMode=false;this.constrain();this.schedule()
      }else return
      e.preventDefault();e.stopPropagation()
    })
    window.addEventListener('resize',()=>{
      if(this.ref.hidden||!this.g)return
      this.resize();if(this.fitMode)this.fit();this.schedule()
    })
  }
  pinchData(){
    const [p,q]=this.pointers.values()
    return {x:(p.x+q.x)*.5,z:(p.z+q.z)*.5,d:max(9,dist(p,q))}
  }
  closeSearch(){
    this.side.classList.remove('search-active')
    this.search.blur()
    this.search.setAttribute('aria-expanded','false')
    if(this.selected){
      this.list.hidden=true
      this.selectedBox.hidden=false
    }else{
      this.renderResults()
      this.search.setAttribute('aria-expanded','false')
    }
  }
  highlight(i) {
    const old=this.results.children[this.active]
    if(old)old.setAttribute('aria-selected','false')
    this.active=i
    const btn=this.results.children[i]
    if(btn){
      btn.setAttribute('aria-selected','true')
      this.search.setAttribute('aria-activedescendant',btn.id)
      btn.scrollIntoView({block:'nearest'})
    }else this.search.removeAttribute('aria-activedescendant')
  }
  renderResults(){
    if(!this.g)return
    const text=indexText(this.search.value).replace(/^(ulica|ul)\s+/,''),short=text.replace(/dj/g,'d')
    this.list.hidden=false;this.selectedBox.hidden=true
    byId('atlasClear').hidden=!this.search.value
    let list
    if(text){
      const hasNumber=/\d/.test(text),compact=text.replaceAll(' ','')
      const score=e=>{
        if(e.normal===text||e.short===short)return 0
        if(e.number&&!hasNumber)return 4
        if(e.synonyms===compact)return 0
        if(e.normal.startsWith(text)||e.short.startsWith(short))return 1
        if(e.normal.includes(' '+text)||e.short.includes(' '+short))return 2
        if(e.normal.includes(text)||e.short.includes(short))return 3
        if(e.detail?.includes(text))return 3
        return 4
      }
      list=this.searchEntries.filter(e=>score(e)!==4).sort((a,b)=>score(a)-score(b)||
        (Number(!!b.site)-Number(!!a.site))||dist(this.g.p,a)-dist(this.g.p,b)).slice(0,120)
    }else list=[...this.streets.filter(e=>e.site),...highlights.filter(e=>e.kind!=='bookmaker')].sort((a,b)=>dist(this.g.p,a)-dist(this.g.p,b)).slice(0,9)
    const gps=readPosition(this.search.value)
    if(gps!==undefined){
      const [l,t,r,b]=data.bounds
      list=gps&&gps.x>=l&&gps.x<=r&&gps.z>=t&&gps.z<=b?[{...gps,pin:true,title:locationText(gps)}]:[]
    }
    const interiors=directory.filter(e=>e.enterable),count=interiors.length
    if(text||this.g.mode!=='free')this.onlyRooms=false
    if(this.onlyRooms)list=interiors.sort((a,b)=>Number(this.collected?.has(a.id))-Number(this.collected?.has(b.id))||dist(a,this.g.p)-dist(b,this.g.p))
    byId('onlyRooms').setAttribute('aria-pressed',String(!!this.onlyRooms))
    byId('onlyRooms').textContent=this.onlyRooms?'Sva mesta':'Svih '+count+'  ›'
    byId('atlasShortcuts').classList.toggle('expanded',!!this.onlyRooms)
    byId('atlasShortcuts').hidden=!!text||this.g.mode!=='free'
    this.filtered=list
    this.active=-1
    byId('atlasResultsTitle').textContent=text?'Rezultati  /  '+list.length:this.onlyRooms?'Preuzeto   '+(this.collected?.size||0)+' / '+count:'Mesta u blizini'
    this.results.replaceChildren()
    const fragment=document.createDocumentFragment()
    for(let i=0;i<list.length;i++){
      const e=list[i],btn=document.createElement('button')
      btn.type='button';btn.dataset.result=i;btn.id='atlasItem'+i
      btn.setAttribute('role','option');btn.setAttribute('aria-selected','false')
      if(e.site)btn.dataset.site=''
      btn.innerHTML=e.site?
        '<svg viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>':
        '<svg viewBox="0 0 24 24"><path d="m3 21 4-18m10 0 4 18M12 5v4m0 6v5"/></svg>'
      const name=document.createElement('span'),m=document.createElement('small')
      name.textContent=e.title;m.textContent=distanceText(dist(e,this.g.p))
      if(e.business){
        btn.dataset.business=''
          if(e.enterable)btn.dataset.room=e.id
        const type=document.createElement('small')
        type.textContent=(e.enterable?this.collected?.has(e.id)?'✓ Preuzeto · ':'Ulaz · ':'')+e.category+(e.address?' · '+e.address:'')
        name.append(type)
      }else if(text&&e.duplicate){
        const type=document.createElement('small')
        type.textContent=e.site?'Mesto':'Ulica'
        name.append(type)
      }
      btn.append(name,m);fragment.append(btn)
    }
    if(!list.length){
      const empty=document.createElement('p')
      empty.textContent=gps!==undefined?'Koordinate su van granica igre.':'Nema rezultata za ovu pretragu.'
      fragment.append(empty)
    }
    this.results.append(fragment)
    this.results.scrollTop=0
    this.search.setAttribute('aria-expanded','true')
    this.search.removeAttribute('aria-activedescendant')
    if(text&&list.length)this.highlight(0)
  }
  select(place,focus=false){
    if(!place||!this.g)return
    const address=locate(place)
    const lot=place.number&&!address.unit&&address28(place)
    const dest=this.selected=lot?{...address,...pinEntrance28(place,lot)}:address
    const building=dest.entry28,home=!!dest.origin28&&!place.number
    const free=this.g.mode==='free'
    const path=free?mapRoute(xy(this.g.p),dest,!!this.g.driving,this.nav.index,this.g.cars).map(xy):[]
    this.preview=divide(path,onward(path,this.g.driving))
    if(free&&!this.g.driving&&inCarsija(dest.x,dest.z)&&inCarsija(this.g.p.x,this.g.p.z))this.preview={part:path,gaps:[]}
    const line=this.preview.part,offRoad=this.preview.gaps.reduce((sum,pair)=>sum+meters(pair),0)
    const metersAway=line.length?meters(line):dist(dest,this.g.p)
    byId('atlasType').textContent=place.business?place.category:place.number?'Kućni broj':place.site?'Mesto':place.car?'Vozilo':home?'Ulaz u zgradu':place.pin?'Izabrana tačka':'Ulica'
    byId('atlasPlace').textContent=dest.title
    const info=byId('atlasInfo'),source=byId('atlasSource')
    info.hidden=!place.business&&!place.number&&!home
    source.hidden=!place.business
    if(place.business){
      const title=place.address||nearest(place.x,place.z,r=>r[5])?.r[5]
      byId('atlasAddress').textContent=(title||'Svilajnac')+(place.enterable?' · E za ulaz':place.unit?' · Izlog u igri':' · Mesto na mapi')
      byId('atlasAccuracy').textContent=({point:'Kartirana tačka',building:'Obris zgrade',approx:'Približan položaj'})[place.precision]+' · '+(place.note?.includes('2023')?'Snimak iz 2023.':'Ulaz je procenjen')
      source.href=place.source
    }else if(building){
      const n=profile27(building).floors
      byId('atlasAddress').textContent=(n===1?'Prizemlje':n===2?'Prizemlje i sprat':n+' etaža')+' · Uđi peške'
      byId('atlasAccuracy').textContent=''
    }else if(place.number){byId('atlasAddress').textContent='Prikaz sa obližnje ulice';byId('atlasAccuracy').textContent=''}
    const anchor=dest.origin28||(place.number?place:dest)
    const coords=locationText(anchor),link=byId('atlasExternal')
    byId('atlasGPS').textContent=(place.pin&&dest.title===coords?'WGS84':coords)+' · ≈ '+Math.round(datum+ground(anchor.x,anchor.z))+' m n. v.'
    link.href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+coords.replace(' ','')
    byId('atlasRoute').disabled=!line.length
    byId('atlasVisit').hidden=!(place.site||dest.eye)||!free
    byId('atlasVisitLabel').textContent=building?'Do ulaza':'Pogled s ulice'
    byId('atlasDistance').textContent=free&&!line.length?'Put izlazi van mape. Brzo putovanje je dostupno.':
      distanceText(metersAway)+(line.length?(this.g.driving?' vožnje':' pešice'):' vazdušnom linijom')+
      (offRoad?' + '+distanceText(offRoad)+(this.preview.walk?' pešice':' van puta')+' (isprekidano)':'')
    this.ref.querySelector('.atlas-actions').hidden=!free
    this.search.value=''
    byId('atlasClear').hidden=true
    this.closeSearch()
    this.big.focus({preventScroll:true})
    if(focus||this.compact){
      this.fitMode=false
      if(this.compact)this.resize()
      if(focus)this.zoom=max(this.zoom,place.business||place.number?5.7:place.title==='Kriva čaršija'?3.3:1.53)
      this.center=xy(dest)
      this.constrain()
    }
    this.schedule()
  }
  pick(px,py){
    const query=this.world(px,py)
    const hit=this.markers.find(m=>px>=m.l&&px<=m.r&&py>=m.t&&py<=m.b)
    if(hit){this.select(hit.entry);return}
    if(query.x<data.bounds[0]||query.x>data.bounds[2]||query.z<data.bounds[1]||query.z>data.bounds[3])return
    if(this.zoom>=1.56&&this.g?.mode==='free'){
      const door=pinEntrance28(query)
      if(door){
        const f=nearest(door.x,door.z)
        const names=addresses.filter(p=>p.osmid===door.entry28.key)
        const title=names.length===1?names[0].title:f?.d<35&&f.r[5]?f.r[5]:'Zgrada na mapi'
        this.select({...door,pin:true,title})
        return
      }
    }
    const f=nearest(query.x,query.z)
    this.select({...query,pin:true,title:f&&f.d<24&&f.r[5]?f.r[5]:'Tačka na mapi'})
  }
  resize() {
    const rect=this.big.getBoundingClientRect()
    this.width=round(rect.width)||window.innerWidth
    this.height=round(rect.height)||window.innerHeight
    const density=min(window.devicePixelRatio||1,1.85,sqrt(3600000/(this.width*this.height)))
    const w=round(this.width*density),h=round(this.height*density)
    if(this.big.width!==w||this.big.height!==h){this.big.width=w;this.big.height=h}
    this.density=density
    this.compact=this.width<=720||this.height<=505
    const sideBySide=this.selected&&this.width>540&&this.height<506
    const left=this.compact&&!sideBySide?17:this.side.getBoundingClientRect().right+25
    const right=this.width-(this.compact?53:80),top=this.compact?68:30,bottom=this.height-(this.width<=540?86:64)
    this.cx=(left+right)/2;this.cy=(top+bottom)/2
    this.spaceW=max(130,right-left);this.spaceH=max(130,bottom-top)
    this.fitZoom=.942*min(this.spaceW/(this.area.r-this.area.l),this.spaceH/(this.area.b-this.area.t))
    this.floorZoom=this.fitZoom*.79;this.maxZoom=14.4
    this.constrain()
  }
  constrain(){
    const [x,z,u,v]=data.bounds
    this.center.x=clamp(this.center.x,x,u);this.center.z=clamp(this.center.z,z,v)
    this.zoom=clamp(this.zoom,this.floorZoom,this.maxZoom)
  }
  fit(){
    const b=this.area
    this.center=point((b.l+b.r)*.5,(b.t+b.b)*.5)
    this.zoom=this.fitZoom;this.fitMode=true
  }
  zoomAt(amount,x=this.cx,z=this.cy){
    const focus=this.world(x,z)
    this.zoom=clamp(this.zoom*amount,this.floorZoom,this.maxZoom)
    this.center.x=focus.x-(x-this.cx)/this.zoom
    this.center.z=focus.z-(z-this.cy)/this.zoom
    this.fitMode=false;this.constrain();this.schedule()
  }
  world(x,y){return point(this.center.x+(x-this.cx)/this.zoom,this.center.z+(y-this.cy)/this.zoom)}
  screen(p){return [(p.x-this.center.x)*this.zoom+this.cx,(p.z-this.center.z)*this.zoom+this.cy]}
  schedule(){
    if(!this.frame)this.frame=requestAnimationFrame(()=>{
      this.frame=0
      if(!this.ref.hidden&&this.g)this.draw(this.g,true)
    })
  }
  open(g) {
    this.onlyRooms=false;this.g=g;this.pointers.clear();this.action=null;this.selected=null;this.preview=divide([])
    this.search.value='';this.side.classList.remove('search-active')
    this.fitMode=false
    this.resize()
    this.closeSearch()
    byId('atlasHint').textContent=g.mode==='free'?'Tvoja pozicija  ·  '+locationText(g.p)+'  ·  ≈ '+(datum+ground(g.p.x,g.p.z)).toFixed(1).replace('.',',')+' m n. v.':'Rute po izboru i brzo putovanje dostupni su u slobodnoj vožnji.'
    byId('atlasFoeKey').hidden=g.mode!=='mission'
    const goal=g.target
    byId('atlasActive').hidden=g.mode!=='free'||!goal
    byId('atlasActiveTitle').textContent=goal?.title||'Aktivna ruta'
    byId('atlasActiveTitle').title=goal?.title||''
    if(goal){
      this.center=point((g.p.x+goal.x)/2,(g.p.z+goal.z)/2)
      this.zoom=min(1.76,this.spaceW/(abs(goal.x-g.p.x)+188),this.spaceH/(abs(goal.z-g.p.z)+162))
    }else{
      this.zoom=clamp(min(this.spaceW/850,this.spaceH/657),.64,1.68)
      if(inCarsija(g.p.x,g.p.z)){this.zoom=4.65;this.center=xy(g.p)}
      else this.center=dist(g.p,point(0,0))<85&&this.spaceW>450?point(-73,183):xy(g.p)
    }
    this.constrain()
    this.draw(g,true)
    this.big.focus({preventScroll:true})
  }

  labels(c,g){
    const w=this.width,h=this.height,s=this.zoom
    const taken=[]
    this.markers=[]
    const box=this.side.getBoundingClientRect()
    taken.push({l:0,t:0,r:box.right+6,b:box.bottom+5},{l:w-78,t:0,r:w,b:min(h,298)},{l:0,t:h-57,r:334,b:h},{l:w-197,t:h-97,r:w,b:h})
    function reserve(l,t,r,b){
      if(l<5||t<4||r>w-4||b>h-5)return false
      if(taken.some(p=>r>=p.l&&b>=p.t&&l<=p.r&&t<=p.b))return false
      taken.push({l,t,r,b});return true
    }
    const block=(p,r)=>{
      const [x,y]=this.screen(p)
      taken.push({l:x-r,t:y-r,r:x+r,b:y+r})
    }
    block(g.p,18)
    for(const p of [this.selected,g.target])if(p)block(p,13)
    for(const car of g.cars)if(car!==g.driving)block(car,9)
    for(const d of g.living)block(d,9)
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    for(const entry of this.streets) {
      if(!entry.site)continue
      const [x,y]=this.screen(entry)
      if(x<-30||x>w+30||y<-24||y>h+24)continue
      if(s<.18&&dist(entry,point(0,0))<550&&entry.title!=='Mara Resavkinja')continue
      const center=s<.18&&entry.title==='Mara Resavkinja'
      const name=center?'SVILAJNAC':entry.title
      const active=this.selected?.title===entry.title
      const size=center?17:s<.26?12:this.compact?13:14
      c.font='700 '+size+'px Barlow,Arial,sans-serif'
      const half=c.measureText(name).width*.5
      const turn=s<.2?26:19
      let drawn=false
      for(const [dx,dy] of [[0,-turn],[0,turn],[half+13,0],[-half-13,0],[0,-35],[0,35]]){
        const u=x+dx,v=y+dy,rect={l:u-half-6,t:v-11,r:u+half+6,b:v+11}
        if(!reserve(rect.l,rect.t,rect.r,rect.b))continue
        c.strokeStyle='#0d2030';c.lineWidth=4.35;c.strokeText(name,u,v)
        c.fillStyle=active?gold:ivory;c.fillText(name,u,v)
        this.markers.push({...rect,entry})
        drawn=true
        break
      }
      if((drawn||s>.34)&&reserve(x-6,y-6,x+6,y+6)){
        marker(c,x,y,'site',1)
        this.markers.push({l:x-11,r:x+11,t:y-11,b:y+11,entry})
      }
    }
    if(s>=1.56){
      for(const e of directory){
        const [x,y]=this.screen(e)
        if(x<8||y<8||x>w-8||y>h-8)continue
        const active=e.id===this.selected?.id
        const accent=active?gold:e.unit?'#99ead3':'#b8c9d5'
        const dir=e.unit?(-Math.sign(sin(e.unit.a))||1):1
        c.fillStyle=accent;c.strokeStyle=ink;c.lineWidth=2.4
        if(reserve(x-3,y-3,x+3,y+3)){
          c.beginPath();c.arc(x,y,e.unit?3.5:2.7,0,full);c.stroke();c.fill()
          this.markers.push({l:x-6,r:x+6,t:y-7,b:y+7,entry:e})
        }
        if(s<(e.unit?2.2:3.7))continue
        c.font='600 '+(s<5?11.5:13)+'px Barlow,Arial,sans-serif'
        const text=e.unit?.name||e.title,half=c.measureText(text).width*.5
        for(const [dx,dy] of [[(10+half)*dir,0],[0,16],[0,-16]]){
          let u=x+dx,v=y+dy
          if(!reserve(u-half-2,v-8,u+half+2,v+8))continue
          c.strokeStyle=ink;c.lineWidth=3.7;c.strokeText(text,u,v)
          c.fillText(text,u,v)
          this.markers.push({l:u-half-3,r:u+half+3,t:v-8,b:v+8,entry:e})
          break
        }
      }
    }
    if(s>.18){
      for(const {name,lines,rank,length} of this.layer.names){
        if(s<.35&&rank<2||s<.72&&rank<1)continue
        const size=(this.compact?10.5:11.8)+(rank===3?1:0)
        c.font='600 '+size+'px Barlow,Arial,sans-serif'
        const half=c.measureText(name).width/2
        if(length*s<half*2+5)continue
        let best=null,score=-Infinity
        for(const line of lines){
          const x=(line[0]+line[2])*.5,z=(line[1]+line[3])*.5
          if(abs((x-this.center.x)*s)>w||abs((z-this.center.z)*s)>h)continue
          const [u,v]=this.screen({x,z})
          if(u<9||v<10||u>w-9||v>h-9)continue
          const value=min(half*2,line[11]*s)-.062*hypot(u-this.cx,v-this.cy)
          if(value>score){
            score=value
            best={x:u,y:v,a:Math.atan2(line[3]-line[1],line[2]-line[0])}
          }
        }
        if(!best)continue
        let {x,y,a}=best
        if(a>PI/2)a-=PI
        else if(a<-PI/2)a+=PI
        const dx=abs(half*cos(a))+9,dy=abs(half*sin(a))+9
        const inset=rank>=1&&rank*1.1*s+4.5*s>15.6
        const gap=inset?0:9.2+min(3.85*s,13)
        let ok=false
        for(const sign of [1,-1]){
          const px=x+sign*gap*sin(a),py=y-sign*gap*cos(a)
          if(reserve(px-dx,py-dy,px+dx,py+dy)){
            x=px;y=py;ok=true;break
          }
        }
        if(!ok)continue
        c.save();c.translate(x,y);c.rotate(a)
        c.strokeStyle=inset?(rank===3?'#f0e2c6':'#b9c4c4'):'#122736'
        c.lineWidth=inset?2.1:3.65
        c.strokeText(name,0,0)
        c.fillStyle=inset?'#233446':rank===3?'#fff1d7':'#b9ced8'
        c.fillText(name,0,0);c.restore()
      }
    }
    if(s<.48){
      c.font='700 11px Barlow,Arial,sans-serif'
      for(const [name,x,z,a]of [['R E S A V A',-989,-374,.69],['V E L I K A   M O R A V A',-3488,354,1.16]]){
        const [u,v]=this.screen({x,z})
        if(!reserve(u-37,v-43,u+37,v+43))continue
        c.save();c.translate(u,v);c.rotate(a)
        c.strokeStyle='#102330';c.lineWidth=3;c.strokeText(name,0,0)
        c.fillStyle='#6ac0dd';c.fillText(name,0,0);c.restore()
      }
    }
  }
  paintAtlas(g){
    const canvas=this.big,c=canvas.getContext('2d')
    const w=this.width,h=this.height,s=this.zoom
    const center=this.world(w/2,h/2),project=p=>this.screen(p)
    c.save()
    c.setTransform(this.density,0,0,this.density,0,0)
    this.layer.draw(c,w,h,center.x,center.z,s)
    const chosen=this.selected||g.target,lot=chosen?.entry28
    const d=lot&&s>=1.56&&(chosen.door28||entrance28(lot))
    if(lot&&s>.87){
      const f=lot.f
      c.save()
      c.beginPath()
      for(let i=0;i<f.length;i+=2)c.lineTo(...project({x:f[i],z:f[i+1]}))
      c.closePath()
      c.fillStyle='#ffbe3328';c.fill()
      c.lineWidth=1.65;c.lineJoin='round';c.strokeStyle=gold;c.stroke()
      c.restore()
    }
    const line=this.selected&&g.mode==='free'?this.preview:this.nav.line
    if(g.mode==='race')trace(c,racePreview(g,race.length),project,3.75,true)
    guidance(c,line,project,this.compact?3.9:4.4)
    this.labels(c,g)
    const visible=p=>p[0]>-25&&p[0]<w+25&&p[1]>-25&&p[1]<h+25
    const carIcons=[],self=project(g.p)
    for(const car of g.cars){
      if(car===g.driving)continue
      let p=project(car)
      if(!visible(p)||s<.63&&dist(g.p,car)*s<20)continue
      p=carPosition(c,...p,...self,1)
      if(carIcons.some(q=>hypot(q[0]-p[0],q[1]-p[1])<16))continue
      marker(c,...p,'car',s<.3?.77:1);carIcons.push(p)
      this.markers.unshift({l:p[0]-11,r:p[0]+11,t:p[1]-11,b:p[1]+11,entry:{...xy(car),title:'Resava '+modelNames[car.tune],car:true}})
    }
    for(const d of g.living)marker(c,...project(d),'foe',1)
    if(d){
      // At close zoom the ordinary destination diamond would sit on
      // top of the sill. A chevron on the pavement points into the door.
      const [x,y]=project(d),half=max(8,d.width*s*.55)
      c.save();c.translate(x,y);c.rotate(Math.atan2(-d.nx,d.nz))
      c.lineCap='round';c.lineJoin='round'
      c.beginPath();c.moveTo(-half,0);c.lineTo(half,0)
      c.lineWidth=7.3;c.strokeStyle=ink;c.stroke()
      c.lineWidth=4.1;c.strokeStyle='#91ffda';c.stroke()
      c.beginPath();c.moveTo(-6,16);c.lineTo(0,9);c.lineTo(6,16)
      c.lineWidth=7.3;c.strokeStyle=ink;c.stroke()
      c.lineWidth=3.2;c.strokeStyle=gold;c.stroke()
      c.restore()
    }else if(g.target&&(!this.selected||g.mode!=='free'))marker(c,...project(g.target),'target',1.17)
    marker(c,...self,'self',1,-g.p.angle)
    if(this.selected&&!d){
      const [x,y]=project(this.selected)
      dot(c,x,y,18,'#ffc5372c',gold,1)
      marker(c,x,y,'target',1.18)
    }
    c.restore()
    const bar=byId('atlasScale')
    const segment=[5,10,20,25,50,100,200,250,500,1000,2000,5000].filter(n=>n*s<=(this.compact?85:116)).at(-1)||5
    bar.style.width=round(segment*s)+'px'
    bar.textContent=distanceText(segment)
    byId('atlasPlus').disabled=s>=this.maxZoom-.0001
    byId('atlasMinus').disabled=s<=this.floorZoom+.0001
  }
  radar(g){
    const canvas=this.mini,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
    const p=g.p,S=w/(g.driving?229:148)
    if(g.walk28?.inside&&g.walk28.plan&&floorRadar28(g,c,w,h,marker))return
    const side=round(w*2)
    const base=this.aux
    if(base.width!==side)base.width=base.height=side
    if(!this.anchor||this.anchor.S!==S||dist(this.anchor,p)*S>w*.23){
      this.anchor={...xy(p),S}
      this.layer.draw(base.getContext('2d'),side,side,p.x,p.z,S,true)
    }
    const scale=w/180
    const dx=(this.anchor.x-p.x)*S,dy=(this.anchor.z-p.z)*S
    const project=q=>[(q.x-p.x)*S,(q.z-p.z)*S]
    c.clearRect(0,0,w,h)
    c.save();c.translate(w/2,h/2);c.rotate(p.angle)
    c.drawImage(base,dx-side/2,dy-side/2)
    doorTicks28(c,g.walk28,p,S,scale)
    if(g.mode==='race')trace(c,racePreview(g,8),project,2.35*scale,true)
    guidance(c,this.nav.line,project,3.46*scale)
    const mark=(q,kind,size,clipped=false)=>{
      let [x,y]=project(q),d=hypot(x,y)
      if(clipped&&d>w*.416){const s=w*.416/d;x*=s;y*=s}
      else if(d>w*.485)return
      marker(c,x,y,kind,size*scale,-p.angle)
    }
    for(const car of g.cars)if(car!==g.driving&&dist(p,car)*S<w*.485){
      const pos=carPosition(c,...project(car),0,0,scale)
      marker(c,...pos,'car',.86*scale,-p.angle)
    }
    if(g.disaster)for(const u of g.disaster.actors){
      if(!u.hp||u.disabled||dist(p,u)*S>w*.45)continue
      const [x,y]=project(u),r=(u.vehicle?4:2.8)*scale
      c.save();c.translate(x,y);c.rotate(-p.angle)
      c.strokeStyle='#132030';c.lineWidth=1.2*scale;c.fillStyle=u.team?'#ff6b39':'#52ecff'
      c.beginPath()
      if(u.team){c.moveTo(-r,-r);c.lineTo(r,-r);c.lineTo(0,r);c.closePath()}
      else c.rect(-r,-r,r*2,r*2)
      c.fill();c.stroke();c.restore()
    }
    if(g.disaster?.online){
      for(const u of [...g.disaster.zones,...g.living]){
        const [x,y]=project(u),zone=u.radius!==undefined
        if(hypot(x,y)>w*.465)continue
        c.save();c.translate(x,y)
        c.strokeStyle=(zone?u.owner:u.team)?'#ff863b':'#4cdcff'
        c.lineWidth=zone?2*scale:1.4*scale
        c.beginPath();c.arc(0,0,zone?u.radius*S:2.5*scale,0,Math.PI*2);c.stroke()
        if(zone){c.rotate(-p.angle);c.fillStyle='#fff';c.textAlign='center';c.font='bold '+12*scale+'px sans-serif';c.fillText(String.fromCharCode(65+u.id),0,4*scale)}
        c.restore()
      }
    }else for(const d of g.living)mark(d,'foe',.89)
    if(g.target)mark(g.target,'target',1.05,true)
    c.save()
    c.translate(0,-h*.427);c.rotate(-p.angle)
    dot(c,0,0,8*scale,'#102132de',null,0)
    c.fillStyle=ivory;c.font='700 '+(10.7*scale)+'px Barlow,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('N',0,0)
    c.restore()
    c.rotate(-p.angle)
    marker(c,0,0,'self',scale*.85)
    c.restore()
  }
  draw(g,big=false){
    this.g=g
    this.routeLine=this.nav.update(g.p,g.target,!!g.driving,g.mode==='free'?g.cars:null)
    if(big){
      if(!this.width)this.resize()
      this.paintAtlas(g)
    }else{
      // A stopped player or car has a static radar. Keep copies of positions
      // and refresh on route, vehicle or marker changes even at a standstill.
      const p=g.p,t=g.target,r=this.radarState
      if(g.mode==='free'&&r&&r.car===g.driving&&r.interior===g.walk28?.inside?.id&&r.floor===g.walk28?.inside?.floor&&r.line===this.nav.line&&p.x===r.x&&p.z===r.z&&p.angle===r.a&&
        t===r.t&&t?.x===r.u&&t?.z===r.v&&g.cars.length===r.cars.length&&
        g.cars.every((c,i)=>c.x===r.cars[i].x&&c.z===r.cars[i].z))return
      this.radar(g)
      this.radarState=null
      if(g.mode==='free'&&(g.driving?hypot(g.driving.speed,g.driving.side):g.onFootSpeed)<.01)
        this.radarState={interior:g.walk28?.inside?.id,floor:g.walk28?.inside?.floor,x:p.x,z:p.z,a:p.angle,t,u:t?.x,v:t?.z,car:g.driving,line:this.nav.line,cars:g.cars.map(xy)}
    }
  }
}
