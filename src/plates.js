import * as T from 'three'
import tour from './street-tour.json'
import numbers from './addresses.json'
import directory from './businesses.json'
import {facadeEdges} from './buildings.js'
import {postWidth} from './shopstyle.js'

const {abs,min,max,round,floor,hypot,sin,cos}=Math
const block=(x,z)=>floor(x/32)*4096+floor(z/32)
const addTo=(map,key,item)=>{
  let list=map.get(key)
  if(!list)map.set(key,list=[])
  list.push(item)
}

// Use only the building tagged with this address or a footprint containing
// its pin. In particular, a house across the road must never inherit a number.
export function homeNumbers(buildings){
  const ids=new Set(buildings.map(b=>b[0])),grid=new Map(),assigned=new Map(),edges=new Map()
  for(const a of numbers){
    if(ids.has(a.osmid))assigned.set(a,a.osmid)
    else addTo(grid,block(a.x,a.z),a)
  }
  for(const [id,,,p,kind] of buildings){
    if(kind==='shed'||kind==='industrial'||p.length<6)continue
    let l=p[0],r=l,t=p[1],b=t
    for(let i=2;i<p.length;i+=2){
      l=min(l,p[i]);r=max(r,p[i]);t=min(t,p[i+1]);b=max(b,p[i+1])
    }
    // A pin on the façade may fall on either side after independent rounding
    // of the world geometry and address coordinates to centimetres.
    l-=.018;r+=.018;t-=.018;b+=.018
    for(let i=floor(l/32);i<=floor(r/32);i++)
    for(let j=floor(t/32);j<=floor(b/32);j++){
      const local=grid.get(i*4096+j)
      if(!local)continue
      for(const a of local){
        const {x,z}=a
        if(x<l||x>r||z<t||z>b||assigned.has(a))continue
        let inside=false,d2=.018**2
        for(let u=0,v=p.length-2;u<p.length;v=u,u+=2){
          const dx=p[v]-p[u],dz=p[v+1]-p[u+1],qx=x-p[u],qz=z-p[u+1]
          if((p[u+1]>z)!==(p[v+1]>z)&&qx<dx*qz/dz)inside=!inside
          const k=max(0,min(1,(dx*qx+dz*qz)/(dx*dx+dz*dz||1)))
          d2=min(d2,(qx-dx*k)**2+(qz-dz*k)**2)
        }
        if(inside)assigned.set(a,id)
        else if(d2<(edges.get(a)?.d2??.018**2))edges.set(a,{id,d2})
      }
    }
  }
  for(const [a,edge] of edges)if(!assigned.has(a))assigned.set(a,edge.id)
  const homes=new Map()
  for(const [a,id] of assigned)addTo(homes,id,a)
  return homes
}

const alphabet=Object.fromEntries(Array.from('abcčćdđefghijklmnoprsštuvzž',(c,i)=>[c,'абцчћдђефгхијклмнопрсштувзж'[i]]))
function cyrillic(s){
  return s.toLowerCase().replace(/dž|lj|nj|./gu,c=>alphabet[c]||({lj:'љ',nj:'њ',dž:'џ'})[c]||c).toUpperCase()
}
const streets=tour.map(t=>t.name)

// RGZ, Knjiga grafičkih standarda (2017), pp. 6, 12, 26–28.
// 200 × 150 mm number plates, separate 500 × 300 mm street plates.
// A city-wide atlas is populated once. No text rendering on cell changes.
function enamel(homes,junctions){
  // Pack only named corners with a mapped address into the city atlas.
  const used=new Set([...junctions.values()].map(c=>c.name))
  for(const list of squareCorners.values())for(const row of list)used.add(row[2])
  const streets=tour.map(t=>t.name).filter(name=>used.has(name))
  const canvas=document.createElement('canvas'),rects=new Map()
  const labels=new Set()
  for(const list of homes.values())for(const a of list)labels.add(a.no)
  const width=1024,rows=Math.ceil(labels.size/20),offset=40*rows
  const height=offset+80*Math.ceil(streets.length/8)
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#0c2063';ctx.fillRect(0,0,width,height)
  function tile(key,x,y,w,h,number){
    rects.set(key,[x/width,1-(y+h)/height,(x+w)/width,1-y/height])
    ctx.save();ctx.translate(x,y)
    const c=number?2:3, ink='#fffef6'
    const glaze=ctx.createLinearGradient(0,0,w*.3,h)
    glaze.addColorStop(0,'#203887');glaze.addColorStop(.4,'#101e73');glaze.addColorStop(1,'#080f51')
    ctx.fillStyle=glaze;ctx.fillRect(0,0,w,h)
    ctx.lineWidth=number?.82:1.32;ctx.strokeStyle=ink;ctx.fillStyle=ink
    ctx.beginPath()
    ctx.moveTo(c*2,c);ctx.lineTo(w-c*2,c);ctx.arc(w-c,c,c,Math.PI,Math.PI/2,true)
    ctx.lineTo(w-c,h-2*c);ctx.arc(w-c,h-c,c,-Math.PI/2,-Math.PI,true)
    ctx.lineTo(2*c,h-c);ctx.arc(c,h-c,c,0,-Math.PI/2,true)
    ctx.lineTo(c,2*c);ctx.arc(c,c,c,Math.PI/2,0,true)
    ctx.closePath();ctx.stroke()
    for(const u of [c,w-c])for(const v of [c,h-c]){
      ctx.beginPath();ctx.arc(u,v,c*.32,0,Math.PI*2);ctx.fill()
    }
    ctx.textAlign='center';ctx.textBaseline='middle'
    function text(label,y,px,limit){
      ctx.font='bold '+px+'px Arial, sans-serif'
      ctx.fillText(label,w*.5,y,limit)
    }
    const value=cyrillic(key)
    if(number)text(value,h*.54,30,w-10)
    else{
      const square=value.startsWith('ТРГ ')
      const line=square?value.slice(4):value
      text(square?'Т Р Г':'У Л И Ц А',15,12,w-12)
      if(!line.includes(' '))text(line,44,27,w-12)
      else{
        const words=line.split(' ')
        let mid=1
        for(let j=2;j<words.length;j++)if(Math.abs(words.slice(0,j).join(' ').length-line.length/2)<Math.abs(words.slice(0,mid).join(' ').length-line.length/2))mid=j
        text(words.slice(0,mid).join(' '),33,21,w-12)
        text(words.slice(mid).join(' '),54,21,w-12)
      }
    }
    ctx.restore()
  }
  let i=0
  for(const label of labels){
    tile(label,(i%20)*51+2,floor(i/20)*40+2,48,36,true)
    i++
  }
  streets.forEach((name,j)=>tile(name,j%8*128+4,offset+floor(j/8)*80+4,120,72,false))
  const map=new T.CanvasTexture(canvas)
  map.name='Svilajnac · kućni brojevi i ulice';map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
  const material=new T.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetFactor:-.35,polygonOffsetUnits:-1})
  return {rects,material}
}

// Match the actual ground-floor door bay in buildings.js, including the
// asymmetric layout of detached houses and their raised entrance steps.
function doorway(b,edges){
  let main,best=-Infinity
  const sx=sin(b.front||0),sz=cos(b.front||0)
  for(const e of edges){
    const rank=(e.nx*sx+e.nz*sz+.34)*min(1,e.len/4.6)*(.9+min(.32,e.len*.012))
    if(rank>best){best=rank;main=e}
  }
  if(!main||main.len<2.96)return
  const len=main.len
  if(b.kind==='house'){
    let seed=2166136261
    for(const c of String(b.id))seed=Math.imul(seed^c.charCodeAt(0),16777619)
    const variant=(seed>>>0)%6
    const cols=max(1,min(12,round((len-.319)/[3.67,3.48,3.84,4.07,3.4,3.88][variant])))
    const k=variant===0?0:variant===3?cols-1:floor((cols-1)*.5)
    const margin=min(.45,len*.05),pitch=(len-2*margin)/cols
    // The garage sometimes takes over the final entrance bay. Keep the
    // number on its masonry jamb rather than on the moving panel.
    const garage=k===cols-1&&cols>2&&pitch>3.116&&b.floors>1&&(seed>>>0)%7===2
    return [main,margin+(k+.5)*pitch,garage?min(3.53,pitch-.134)*.5+.19:0]
  }
  const cols=max(1,min(27,round((len-.13)/3.25))),margin=len<5?.124:.265
  return [main,margin+(floor(cols*.48)+.5)*(len-margin*2)/cols]
}

// Name plates only at real street junctions. Limit one per street per
// junction so adjacent houses don't repeat a corner sign.
function cornerHouses(data,homes){
  const markers=new Map(),crossings=new Map(),result=new Map()
  for(const [name,,,line] of data.roads){
    if(!name)continue
    for(let i=0;i<line.length;i+=2){
      const x=line[i],z=line[i+1],key=round(x*10)*100000+round(z*10)
      const other=markers.get(key)
      if(!other)markers.set(key,name)
      else if(other!==name){
        for(const street of [name,other])if(streets.includes(street))addTo(crossings,street,{x,z})
      }
    }
  }
  for(const [id,x,z,,kind] of data.buildings){
    if(kind!=='house'&&kind!=='apartment')continue
    const list=homes.get(id)
    if(!list||list.length!==1)continue
    const name=list[0].street
    for(const node of crossings.get(name)||[]){
      const d=hypot(x-node.x,z-node.z)
      if(d<(node.best||17)){node.best=d;node.id=id}
    }
  }
  for(const [name,nodes] of crossings)for(const node of nodes){
    if(node.id!=null)result.set(node.id,{...node,name})
  }
  return result
}

// Two chamfered corner buildings frame the pedestrian street. Use the
// cornice band on the blue block and the bare plaster above the older shops.
const squareCorners=new Map([
  [397312906,[[0,-.84,'Kriva čaršija',3.87,.309],[2,.92,'Ustanička',3.87,.309]]],
  [397314692,[[2,.78,'Kriva čaršija',3.62,.028],[0,-.89,'Svetog Save',3.62,.028]]]
])

export function createPlates({data,ground,nearest,outside,shops}){
  const homes=homeNumbers(data.buildings),junctions=cornerHouses(data,homes)
  const {rects,material}=enamel(homes,junctions)
  const streetNo=new Map()
  for(const b of directory){
    const addr=b.address.split(',')[0].toLowerCase()
    if(/ \d+[a-zđž]*$/.test(addr))streetNo.set(b.id,addr)
  }
  const posts=new Map()
  for(const s of shops){
    const width=postWidth(s)
    if(width<.21||s.h<2.8)continue
    const nx=sin(s.a),nz=cos(s.a),half=(s.w-width)/2
    addTo(posts,s.building,{s,nx,nz,half,addr:streetNo.get(s.id)})
  }
  function build(buildings,level=2){
    const group=new T.Group()
    group.name='Kućni brojevi'
    if(level!==2||!buildings.length)return group
    const positions=[],uv=[],indices=[],normals=[],ranges27=[]
    let signs=0
    function plate(label,x,z,y,nx,nz,d,street=false){
      const box=rects.get(label)
      if(!box||!outside(x+nx*.34,z+nz*.34))return false
      const [l,b,r,t]=box,w=street?.25:.1,h=street?.15:.075
      const i=positions.length/3,dx=nz*w,dz=-nx*w
      x+=nx*d;z+=nz*d
      positions.push(x-dx,y-h,z-dz,x+dx,y-h,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz)
      uv.push(l,b,r,b,r,t,l,t)
      for(let j=0;j<4;j++)normals.push(nx,0,nz)
      indices.push(i,i+1,i+2,i,i+2,i+3)
      if(street)signs++
      return true
    }
    function wall(label,e,u,y,d,street=false){
      const x=e.a[0]+e.ux*u,z=e.a[1]+e.uz*u
      return plate(label,x,z,ground(x,z)+y,e.nx,e.nz,d,street)
    }
    function retail(b,list){
      const matches=[],candidates=posts.get(b.id)
      if(!candidates)return
      // Match an explicitly named unit before falling back to the nearest
      // unnumbered bay. Never label two adjacent uprights with the same pin.
      for(const a of list){
        const text=(a.street+' '+a.no).toLowerCase()
        for(const p of candidates){
          const {s,nx,nz,half,addr}=p
          if(addr&&addr!==text)continue
          const x=a.x-s.x,z=a.z-s.z,u=x*nz-z*nx,d=x*nx+z*nz
          const gap=hypot(max(0,abs(u)-half),d)
          if(gap>(addr?16:a.osmid===b.id?12:4.6)||!addr&&d>.45)continue
          // Cirih's outer post is partially occupied by a rainwater pipe.
          matches.push({a,p,side:s.id==='cirih'||u>=0?1:-1,score:(addr?0:22)+gap+abs(u)*.05})
        }
      }
      matches.sort((a,b)=>a.score-b.score)
      const used=new Set(),printed=[]
      for(const {a,p,side} of matches){
        if(used.has(a)||used.has(p))continue
        const {s,nx,nz,half}=p
        for(const u of [side*half,-side*half]){
          const x=s.x+nz*u,z=s.z-nx*u
          if(printed.some(q=>hypot(x-q.x,z-q.z)<.43))continue
          if(plate(a.no,x,z,(s.y??ground(x,z)+.09)+1.9,nx,nz,.188)){
            used.add(a);used.add(p);printed.push({x,z});break
          }
        }
      }
    }
    let previous
    for(const b of buildings){
      if(previous!==undefined)ranges27.push(previous,positions.length)
      previous=b.id
      const list=homes.get(b.id)
      if(!list)continue
      if(b.shops?.length){
        retail(b,list)
        const corners=squareCorners.get(b.id)
        if(corners){
          const edges=facadeEdges(b)
          for(const [i,u,name,y,d] of corners){
            const e=edges[i]
            if(e&&e.len>1.7)wall(name,e,u<0?e.len+u:u,y,d,true)
          }
        }
        continue
      }
      // The mansard block beside the former department store has a custom
      // all-window elevation in place of the generic ground-floor entrance.
      if(b.id===397312690||b.kind!=='house'&&b.kind!=='apartment')continue
      const entry=doorway(b,facadeEdges(b))
      if(!entry)continue
      const [e,u,garage]=entry
      const x=e.a[0]+e.ux*u,z=e.a[1]+e.uz*u
      const a=list.length===1?list[0]:list.reduce((p,q)=>hypot(q.x-x,q.z-z)<hypot(p.x-x,p.z-z)?q:p)
      // Clear the letterbox and porch posts. Prefer the right door jamb.
      for(const off of garage?[-garage]:[.94,-.94]){
        const v=u+off
        if(v<.47||v>e.len-.47)continue
        if(wall(a.no,e,v,2.04,.029))break
      }
      const corner=junctions.get(b.id)
      if(!corner||e.len<5)continue
      const road=nearest(x,z,r=>r[5]===corner.name)
      if(!road||road.d>17||(road.x-x)*e.nx+(road.z-z)*e.nz<.5*road.d)continue
      const nearLeft=(corner.x-x)*e.ux+(corner.z-z)*e.uz<0
      const v=nearLeft?.76:e.len-.76
      if(abs(u-v)>1.24)wall(corner.name,e,v,2.675,.029,true)
    }
    if(!indices.length)return group
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices);geo.computeBoundingSphere()
    ranges27.push(previous,positions.length);geo.userData.lots27=ranges27
    const mesh=new T.Mesh(geo,material)
    mesh.name='Emajlirane tablice'
    mesh.userData.numbers=indices.length/6-signs;mesh.userData.streetSigns=signs
    mesh.receiveShadow=true
    group.add(mesh)
    return group
  }
  return {build}
}

