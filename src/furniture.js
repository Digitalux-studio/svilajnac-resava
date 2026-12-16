import {yard} from './yard.js'
import {moravaRail27} from './morava27.js'
import {data,overhead,nearest,ground} from './layout.js'
import {dressFurniture,finish11 as F} from './yard11.js'
import {arch,archHeight,breezeBlock,concreteScreen,footing,forged,garden,planted} from './frontage19.js'
import {bow20,cue20,fan20,inset20,piers20,plaster20,rail20,screen20,stone20,tone20} from './fence20.js'
import {railStyle} from './residential6.js'
import * as T from 'three'
import atlasURL from '../assets/furnitureAtlas.jpg'

// Serbian street furniture. Local +Z faces the road, with X along each
// boundary. The tile owns its merged geometry; the atlas and three materials
// remain shared across tiles and LOD changes.
const {abs,cos,sin,PI,sqrt,ceil,floor,max,min,round,hypot}=Math,tau=2*PI
const V=p=>new T.Vector3(...p)
const W=0xffffff,iron=0x27343a,ink=0x172025,gun=0x586367,bright=0xd3d5d0
const zinc=0xb8c0c1,sand=0xf4d3bd,stone=0xe3dad0,forest=0x1e4343,navy=0x104769
const red=0xba2824,cream=0xfff3d6,blue=0x075099,orange=0xe0582b
const maple=0xfff6e3,brass=0xbe9760
const U={
  wood:[6,6,500,244],concrete:[518,6,244,244],zinc:[774,6,244,244],
  paint:[1030,6,244,244],solid:[1308,28,200,200],crossing:[1541,5,246,246],
  bus:[1797,5,246,246],warning:[5,261,246,246],litter:[261,261,246,246],
  timetable:[517,261,246,246],grill:[774,262,244,244],poster:[1286,262,244,244],
  town:[1542,262,500,244],blue:[1470,869,240,114]
}
const letters=" ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzЉЊЕРТЗУИОПШЂАСДФГХЈКЛЧЋЏЦВБНМљњертзуиопшђасдфгхјклчћџцвбнмŠĐŽČĆšđžčć0123456789.:,-–/()“”!?&'’"
const inkCode=new Map([...letters].map((c,i)=>[c,i]))
const glyphWidths=[18,41,41,41,41,38,35,43,41,18,32,41,35,46,41,43,38,43,41,38,35,41,38,46,38,38,35,32,35,32,35,32,21,35,35,18,18,32,18,46,35,35,35,35,24,32,21,35,32,43,32,32,29,46,46,38,38,35,36,36,40,43,40,46,46,41,41,40,46,33,38,32,35,40,40,46,40,41,41,40,41,46,46,46,32,35,29,29,32,35,35,35,46,35,32,32,36,46,25,32,18,30,36,34,35,35,35,35,35,35,41,38,41,35,41,41,32,35,29,32,32,32,32,32,32,32,32,32,32,32,32,18,21,18,21,32,18,21,21,29,29,21,35,41,16,18]
const colorCache=new Map()
function color(c) {
  if(!colorCache.has(c))colorCache.set(c,new T.Color(c).toArray())
  return colorCache.get(c)
}
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
const blend=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]
const sample=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n))

class Parts{
  pos=[]
  nor=[]
  col=[]
  tex=[]
  index=[]
  vertex(p,n,c,u,v,atlas,ao=1){
    const shade=min(1,.65+max(0,p[1])*1.44)*ao
    const a=color(c)
    this.pos.push(...p)
    this.nor.push(n.x,n.y,n.z)
    this.col.push(a[0]*shade,a[1]*shade,a[2]*shade)
    this.tex.push((atlas[0]+atlas[2]*u)/2048,1-(atlas[1]+atlas[3]*(1-v))/1024)
  }
  face(a,b,c,d,colour,uv=U.solid,ao=1){
    const k=this.pos.length/3
    const n=V(b).sub(V(a)).cross(V(c).sub(V(a))).normalize()
    this.vertex(a,n,colour,0,0,uv,ao)
    this.vertex(b,n,colour,1,0,uv,ao)
    this.vertex(c,n,colour,1,1,uv,ao)
    this.index.push(k,k+1,k+2)
    if(d){
      this.vertex(d,n,colour,0,1,uv,ao)
      this.index.push(k,k+2,k+3)
    }
  }
  box(x,y,z,w,h,d,c,uv=U.paint,rx=0,ry=0,rz=0){
    const rot=rx||ry||rz?new T.Euler(rx,ry,rz):null
    const point=(i,j,k)=>{
      if(!rot)return [x+i*w*.5,y+j*h*.5,z+k*d*.5]
      const p=new T.Vector3(i*w*.5,j*h*.5,k*d*.5).applyEuler(rot)
      return [x+p.x,y+p.y,z+p.z]
    }
    const a=point(-1,-1,-1),b=point(1,-1,-1),f=point(1,1,-1),g=point(-1,1,-1)
    const A=point(-1,-1,1),B=point(1,-1,1),F=point(1,1,1),G=point(-1,1,1)
    this.face(A,B,F,G,c,uv);this.face(b,a,g,f,c,uv)
    this.face(a,A,G,g,c,uv,.89);this.face(B,b,f,F,c,uv,.91)
    this.face(G,F,f,g,c,uv);this.face(a,b,B,A,c,uv,.68)
  }
  // Double-sided, decimetre-wide horizontal or vertical return. Avoid
  // building and then hiding the back and underside of each thin blade.
  bent(x,y,z,w,h,dy,dz,c,uv=U.paint){
    const l=x-w*.5,r=l+w
    this.face([l,y,z],[r,y,z],[r,y+dy,z+dz],[l,y+dy,z+dz],c,uv)
    this.front(x,y-h*.5,z,w,h,c,uv)
  }
  front(x,y,z,w,h,c,uv=U.paint){
    this.face([x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],[x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z],c,uv)
  }
  text(str,x,y,z,w,h){
    const chars=Array.from(String(str).trim().normalize('NFC')).slice(0,55)
    if(!chars.length)return
    const codes=chars.map(ch=>inkCode.get(ch)??inkCode.get('?'))
    const total=codes.reduce((sum,k)=>sum+glyphWidths[k],0)
    const scale=min(h/68,w/total)
    const height=min(h,scale*82)
    let low=x-total*scale*.5
    codes.forEach(j=>{
      const size=glyphWidths[j],width=size*scale
      const r=[j%42*48+24-size/2,512+floor(j/42)*72+2,size,68]
      if(j)this.front(low+width*.5,y,z,width*1.001,height,W,r)
      low+=width
    })
  }
  tube(a,b,r,c,uv=U.paint,n=8,r2=r,caps=false){
    const axis=V(b).sub(V(a))
    const length=axis.length()
    if(length<1e-6)return
    axis.divideScalar(length)
    const U1=axis.clone().cross(abs(axis.y)>.9?right:up).normalize()
    const U2=axis.clone().cross(U1)
    const dr=(r-r2)/length
    const k=this.pos.length/3
    const p0=V(a),p1=V(b)
    for(let i=0;i<=n;i++){
      const t=tau*i/n
      const d=U1.clone().multiplyScalar(cos(t)).addScaledVector(U2,sin(t))
      const normal=d.clone().addScaledVector(axis,dr).normalize()
      this.vertex(p0.clone().addScaledVector(d,r).toArray(),normal,c,i/n,0,uv)
      this.vertex(p1.clone().addScaledVector(d,r2).toArray(),normal,c,i/n,1,uv)
      if(i<n){
        const m=k+i*2
        this.index.push(m,m+2,m+1,m+1,m+2,m+3)
      }
    }
    if(!caps)return
    for(let j=0;j<2;j++){
      const start=this.pos.length/3
      const normal=axis.clone().multiplyScalar(j?1:-1)
      for(let i=0;i<n;i++){
        const t=tau*i/n,rad=j?r2:r
        const p=(j?p1:p0).clone().addScaledVector(U1,rad*cos(t)).addScaledVector(U2,rad*sin(t))
        this.vertex(p.toArray(),normal,c,.5+.5*cos(t),.5+.5*sin(t),uv)
      }
      for(let i=1;i<n-1;i++){
        if(j)this.index.push(start,start+i,start+i+1)
        else this.index.push(start,start+i+1,start+i)
      }
    }
  }
  post(x,z,y0,y1,r,c,uv=U.paint,n=8,r1=r,caps=false){
    this.tube([x,y0,z],[x,y1,z],r,c,uv,n,r1,caps)
  }
  pipe(pts,r,c,uv=U.paint,n=6){
    for(let i=1;i<pts.length;i++)this.tube(pts[i-1],pts[i],r,c,uv,n)
  }
  // Continuous lathed profiles avoid duplicate caps inside lamp mouldings.
  profile(x,z,p,n=10,UV=U.paint){
    for(let i=1;i<p.length;i++){
      const [a,r]=p[i-1],[b,r1,c,u]=p[i]
      this.post(x,z,a,b,r,c,u||UV,n,r1)
    }
  }
}

// Typed arrays are filled once per tile from reusable local prototypes.
// Positions and normals use the same rigid transform. Tile vertices never
// get individual Object3Ds, and their GPU buffers can be disposed as a unit.
function bake(list,mat,name,shadow){
  let n=0,k=0
  for(const [b] of list){n+=b.pos.length/3;k+=b.index.length}
  if(!n)return null
  const p=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),tex=new Float32Array(n*2)
  const idx=new (n>65535?Uint32Array:Uint16Array)(k)
  let off=0,index=0
  for(const [b,o] of list){
    const sn=sin(o.a||0),cs=cos(o.a||0)
    const side=o.inward19?-1:1,sz=side*sn,cz=side*cs
    const P=b.pos,N=b.nor
    for(let i=0;i<P.length;i+=3){
      const j=3*off+i
      p[j]=o.x+cs*P[i]+sz*P[i+2];p[j+1]=(o.y||0)+P[i+1];p[j+2]=o.z-sn*P[i]+cz*P[i+2]
      nor[j]=cs*N[i]+sz*N[i+2];nor[j+1]=N[i+1];nor[j+2]=-sn*N[i]+cz*N[i+2]
    }
    col.set(b.col,3*off);tex.set(b.tex,2*off)
    if(side<0)for(let i=0;i<b.index.length;i+=3){
      idx[index++]=off+b.index[i];idx[index++]=off+b.index[i+2];idx[index++]=off+b.index[i+1]
    }else for(let i=0;i<b.index.length;i++)idx[index++]=off+b.index[i]
    off+=P.length/3
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('color',new T.BufferAttribute(col,3))
  g.setAttribute('uv',new T.BufferAttribute(tex,2))
  g.setIndex(new T.BufferAttribute(idx,1))
  g.computeBoundingSphere()
  const m=new T.Mesh(g,mat)
  m.name=name;m.castShadow=shadow;m.receiveShadow=!!mat.isMeshStandardMaterial
  return m
}
function textures(){
  // Roughness in G and metalness in B. Each swatch corresponds to the
  // same coordinates as its full-resolution albedo tile.
  const data=new Uint8Array(32*16*4)
  for(let y=0;y<16;y++)for(let x=0;x<32;x++){
    const u=floor(x/4),v=3-floor(y/4)
    let rough=.55,metal=.05
    if(v===0){
      rough=[.62,.62,.94,.46,.52,.54,.35,.39][u]
      metal=[0,0,0,.58,.29,.11,.23,.14][u]
    }else if(v===1&&u===3){rough=.53;metal=.32}
    else if(v===1&&u===4){
      const enamel=x>=18&&y>=10
      rough=enamel?.42:.93;metal=enamel?.37:0
    }
    else if(v===3&&y<3){
      if(x<5||x===19||x===20||x===21||x>=28){rough=.59;metal=.32}
      else if(x<15){rough=.89;metal=.01}
      else if(x<19){rough=.76;metal=0}
    }
    const i=4*(y*32+x);data[i]=255;data[i+1]=round(255*rough);data[i+2]=round(255*metal);data[i+3]=255
  }
  const masks=new T.DataTexture(data,32,16,T.RGBAFormat)
  masks.magFilter=masks.minFilter=T.NearestFilter
  masks.needsUpdate=true
  let map=null
  const ready=typeof document==='undefined'?Promise.resolve():new Promise(resolve=>{
    map=new T.TextureLoader().load(atlasURL,t=>{dressFurniture(t);resolve()},undefined,()=>resolve(false))
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  })
  const solid=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:1,metalness:1,roughnessMap:masks,metalnessMap:masks})
  const glass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.29,depthWrite:false,forceSinglePass:true,metalness:.41,roughness:.21})
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  return {solid,glass,lit,ready}
}


// Street lamps. No per-pole point lights: the emissive lenses share a
// draw call, so long avenues do not issue dozens of extra shadow passes.
function streetLamp(b,e,d,seed,arc){
  const n=[4,6,10][d]
  const hue=[0xc8ccc9,0xbcc3c5,0xc4c6c5][seed%3]
  b.post(0,0,-.14,6.72,.103,hue,U.zinc,n,.056)
  if(d===2){
    b.box(0,.026,0,.36,.1,.36,stone,U.concrete)
    b.profile(0,0,[[.066,.14],[.23,.14,gun],[.27,.116,gun],[.68,.107,zinc],[.69,.103,iron]],10,U.zinc)
    for(const x of [-.109,.109])for(const z of [-.109,.109])b.post(x,z,.078,.124,.021,gun,U.zinc,5,.02,true)
    b.box(0,.934,.103,.105,.381,.021,gun,U.zinc)
    b.front(0,.934,.115,.094,.364,zinc,U.zinc)
    b.front(0,1.221,.102,.104,.114,W,U.warning)
    b.post(0,0,4.599,4.644,.086,zinc,U.zinc,8)
    b.post(0,0,6.592,6.658,.068,gun,U.zinc,7)
  }
  const curve=sample(d===2?7:d?3:2,t=>[0,6.701+1.217*sin(t*PI/2),1.427*(1-cos(t*PI/2))])
  if(arc){
    // Red semicircular bracket, carried by two short ties on the column.
    const lacquer=0x893e33
    const sweep=sample(d===2?11:5,t=>[0,6.29+1.64*cos(t*2.67),1.74-1.54*sin(t*2.67)])
    b.pipe(sweep,.053,lacquer,U.zinc,d===2?6:4)
    b.post(0,0,6.68,7.12,.052,hue,U.zinc,n,.044)
    for(const y of [6.04,6.95])b.tube([0,y,0],[0,y,y>6.5?.38:.25],.041,lacquer,U.zinc,4)
  }else b.pipe(curve,.056,hue,U.zinc,n)
  b.tube([0,7.914,1.417],[0,7.929,2.102],.056,hue,U.zinc,n,.047)
  if(d===2){
    b.tube([0,7.919,1.78],[0,7.929,1.914],.068,gun,U.zinc,8,.062,true)
    const length=.854
    for(let i=0;i<7;i++){
      const u=i/7,w=(i+1)/7
      const points=t=>[.107+.084*sin(PI*t),7.897+.084*sin(PI*t),1.852+length*t]
      const [x0,y0,z0]=points(u),[x1,y1,z1]=points(w)
      for(const sign of [-1,1]){
        b.face([sign*x0,7.863,z0],[sign*x1,7.863,z1],[sign*x1,y1,z1],[sign*x0,y0,z0],gun,U.zinc)
        b.face([sign*x0,y0,z0],[sign*x1,y1,z1],[0,y1+.032,z1],[0,y0+.032,z0],zinc,U.zinc)
      }
      if(i<5)b.box(0,y0+.026,z0+.018,.22,.018,.024,gun,U.zinc)
    }
    b.box(0,7.878,2.27,.206,.04,.853,gun)
    b.box(0,7.859,2.276,.299,.021,.653,iron)
  }else b.box(0,7.929,2.247,.346,.14,.821,gun,U.zinc)
  e.box(0,7.844,2.282,.269,.021,.569,0xffedc1)
}
function oldLamp(b,e,d){
  if(!d){
    b.post(0,0,0,3.29,.06,iron,U.paint,4,.038)
    e.post(0,0,2.963,3.481,.14,cream,U.solid,5,.243)
    b.post(0,0,3.481,3.78,.326,ink,U.paint,5,.019)
    return
  }
  const n=d===2?10:6
  b.post(0,0,-.096,2.835,.066,iron,U.paint,n,.047)
  b.profile(0,0,[[0,.183],[.137,.183,ink],[.184,.125,gun],[.393,.12,iron],[.581,.086,iron],[.621,.066,ink]],n)
  b.profile(0,0,[[2.671,.054],[2.723,.107,iron],[2.786,.071,ink],[2.858,.073,gun],[2.978,.179,iron],[3.03,.156,ink]],n)
  e.post(0,0,3.026,3.512,.145,0xffdfaa,U.solid,6,.237)
  b.profile(0,0,[[3.493,.233],[3.529,.243,iron],[3.537,.3,ink],[3.581,.298,gun],[3.733,.083,iron],[3.769,.044,ink],[3.841,.006,gun]],6)
  if(d===2){
    b.box(0,.038,0,.389,.098,.389,iron)
    for(let i=0;i<6;i++){
      const a=tau*i/6
      b.tube([.153*sin(a),3.021,.153*cos(a)],[.246*sin(a),3.528,.246*cos(a)],.013,ink,U.paint,5)
      b.tube([.054*sin(a),.621,.054*cos(a)],[.046*sin(a),1.683,.046*cos(a)],.012,ink,U.paint,4,.007)
    }
    for(let h of [.184,.602,1.728,2.714])b.post(0,0,h,h+.029,h===.184?.127:h>2?.114:.078,brass,U.zinc,10)
    b.profile(0,0,[[3.722,.072],[3.766,.037,ink],[3.803,.056,gun],[3.833,.038,ink],[3.89,.001,iron]],9)
  }
}
function seat(b,d,origin=[0,0,0],length=2.12,style=0){
  if(!d)return
  const [X,Y,Z]=origin
  const c=style%2?0xffdfc5:maple
  const stand=(x,y,z,w,h,t,col,uv=U.paint,rx=0)=>b.box(X+x,Y+y,Z+z,w,h,t,col,uv,rx)
  const beam=(x,y,z,j,u,v,r,col)=>b.tube([X+x,Y+y,Z+z],[X+j,Y+u,Z+v],r,col,U.paint,6)
  const rails=d===2?5:2
  for(let j=0;j<rails;j++){
    let z=(j+.5)/rails*.539-.269
    stand(0,.456+.21*z*z,z,length,.051,.539/rails-.01,c,U.wood,-.35*z)
    if(j<rails-1&&d===2)stand(0,.652+j*.116,-.261-j*.025,length,.101,.052,c,U.wood,-.209)
  }
  if(d===1)stand(0,.808,-.293,length,.392,.058,c,U.wood,-.209)
  for(let x of [-length*.377,length*.377]){
    stand(x,.41,-.021,.084,.076,.618,ink)
    stand(x,.093,0,.128,.114,.524,iron)
    for(let z of [-.177,.177])stand(x,.233,z,.091,.321,.076,iron,U.paint,z*.77)
    stand(x,.689,-.293,.066,.677,.055,iron,U.paint,-.209)
    if(d===2){
      stand(x,.482,.176,.042,.301,.055,iron)
      stand(x,.653,-.033,.056,.048,.447,iron)
      for(let j=0;j<5;j++){
        const z=-.217+.108*j
        b.post(X+x,Z+z,Y+.476+.21*z*z,Y+.485+.21*z*z,.009,steelTone,U.zinc,5,.009,true)
      }
      for(let j=0;j<4;j++)beam(x,.65+j*.116,-.233-.025*j,x,.65+j*.116,-.229-.025*j,.009,gun)
      for(let j of [-1,1])stand(x,.043,.179*j,.178,.081,.164,gun,U.concrete)
    }
  }
  if(d===2)stand(0,.329,-.173,length*.751,.053,.05,gun)
}
const steelTone=0x929b98
function wasteBin(b,d){
  if(!d)return
  const n=d===2?14:7
  b.post(0,0,-.017,.113,.231,iron,U.paint,n,.211)
  b.post(0,0,.099,.821,.219,0xa2ada8,U.grill,n,.229)
  b.profile(0,0,[[.799,.225],[.809,.254,ink],[.851,.257,iron],[.876,.243,iron],[.878,.18,gun],[.827,.176,ink]],n)
  b.post(0,0,.771,.774,.196,ink,U.solid,n,.196,true)
  if(d===2){
    for(let i=0;i<18;i++){
      const a=tau*i/18
      b.box(.229*sin(a),.468,.229*cos(a),.059,.646,.025,0xd7beac,U.wood,0,a)
    }
    b.box(0,.581,.241,.151,.173,.021,ink)
    b.front(0,.581,.253,.142,.161,W,U.litter)
    for(let y of [.158,.747])b.post(0,0,y,y+.044,.247,iron,U.paint,n)
    for(let s of [-1,1])b.post(.223*s,0,.823,1.004,.023,ink,U.paint,6)
    b.profile(0,0,[[.977,.264],[1.011,.268,iron],[1.054,.087,gun],[1.056,.001,iron]],n)
  }
}
function sign(b,d,name,crossing){
  if(!d)return
  const label=String(name||'Свилајнац').trim()
  const w=crossing?.852:clampWord(.99+label.length*.079,1.62,3.28),h=crossing?.852:.514
  const y=crossing?2.78:2.707
  b.post(0,0,-.096,y+.094,.043,zinc,U.zinc,d===2?9:5)
  b.box(0,y,.068,w,h,.058,0xe3e4df,U.zinc)
  if(crossing){
    b.front(0,y,.098,w-.038,h-.038,W,U.crossing)
  }else{
    b.front(0,y,.098,w-.023,h-.023,W,U.blue)
    b.front(0,y,.099,w-.069,h-.069,W,U.solid)
    b.front(0,y,.1,w-.084,h-.087,W,U.blue)
    b.text(label,0,y,.103,w-.156,.344)
  }
  if(d===2){
    b.post(0,0,-.047,.086,.12,stone,U.concrete,8,.116,true)
    for(let side of [-1,1]){
      const py=y+side*h*.31
      b.box(0,py,.017,w*.73,.044,.043,zinc,U.zinc)
      b.box(0,py,-.028,.148,.058,.068,gun,U.zinc)
      for(const j of [-1,1])b.tube([.062*j,py,-.08],[.062*j,py,-.057],.01,iron,U.zinc,6,.011,true)
    }
  }
}
const clampWord=T.MathUtils.clamp

// Three approach roads have pairs of street-name plates close together.
// Keep the street name on one post and turn the other towards arrivals.
// These are decorative, not live road regulations.
const approaches=new Map([
  ['624.27,1395.22','limit'],
  ['657.23,1411.69','town'],
  ['-828.52,120.39','limit'],
  ['406.8,-1394.1','limit']
])
function approachSign(b,d,town){
  const n=d===2?8:5
  if(town){
    for(const x of [-.706,.706])b.post(x,0,-.154,2.61,.047,zinc,U.zinc,n)
    b.box(0,2.377,.071,2.26,1.146,.071,gun,U.zinc)
    b.front(0,2.377,.109,2.209,1.089,W,U.town)
    if(d===2)for(const y of [2.006,2.748])b.box(0,y,-.036,1.94,.047,.055,zinc,U.zinc)
    return
  }
  const y=2.328,m=d===2?28:16
  b.post(0,0,-.135,y+.087,.041,zinc,U.zinc,n)
  // Share a planar edge between the enamel disc and its red border. No
  // superimposed layers to fight over depth on the farther tiles.
  const rim=(i,r=.416,z=.104)=>[r*cos(i*tau/m),y+r*sin(i*tau/m),z]
  for(let i=0;i<m;i++){
    const a=rim(i),q=rim(i+1),u=rim(i,.31),v=rim(i+1,.31)
    const c=rim(i,.416,.043),f=rim(i+1,.416,.043)
    b.face(c,f,q,a,zinc,U.zinc)
    b.face([0,y,.043],f,c,null,zinc,U.zinc)
    b.face(a,q,v,u,0xbf211f)
    b.face([0,y,.104],u,v,null,0xf9f8f2)
  }
  if(d===2)for(const h of [y-.174,y+.174]){
    b.box(0,h,.013,.511,.049,.053,steelTone,U.zinc)
    b.box(0,h,-.041,.15,.064,.037,iron,U.zinc)
  }
  // Numerals are cut from dark vinyl. Strokes share the solid atlas swatch.
  const stroke=(a,c,width=.046)=>{
    const k=width*.5/hypot(c[1]-a[1],c[0]-a[0]),dx=(c[1]-a[1])*k,dy=(a[0]-c[0])*k
    const point=(p,s)=>[p[0]+s*dx,y+p[1]+s*dy,.118]
    b.face(point(a,1),point(c,1),point(c,-1),point(a,-1),0x121417)
  }
  function curve(x,z,rx,ry,start,end,count){
    const point=(i,k)=>{
      const t=start+(end-start)*i/count
      return [x+(rx+k)*cos(t),y+z+(ry+k)*sin(t),.118]
    }
    for(let i=0;i<count;i++)b.face(point(i,.023),point(i+1,.023),point(i+1,-.023),point(i,-.023),0x121417)
  }
  stroke([-.187,.151],[-.026,.151])
  stroke([-.163,.16],[-.179,-.014])
  curve(-.113,-.059,.077,.096,-.938*PI,.789*PI,d===2?14:9)
  curve(.108,.001,.076,.154,0,tau,d===2?18:12)
}

function letterbox(b,x,y,z,c){
  b.box(x,y,z,.307,.27,.094,c)
  b.front(x,y,z+.048,.302,.264,c,F.enamel)
  b.bent(x,y+.14,z+.068,.333,.029,.024,-.135,c)
  for(const side of [-1,1]){
    const a=x+side*.1665
    b.face([a,y+.111,z+.068],[a,y+.14,z+.068],[a,y+.164,z-.067],[a,y+.135,z-.067],c)
  }
  b.front(x,y+.074,z+.049,.239,.023,ink,U.solid)
  b.bent(x,y+.092,z+.059,.251,.012,0,-.012,c)
  b.front(x,y-.072,z+.049,.133,.043,zinc,U.zinc)
  b.front(x,y-.072,z+.051,.117,.031,0xe1dac7,U.solid)
  b.front(x+.101,y-.072,z+.05,.026,.026,brass,U.zinc)
  b.front(x+.101,y-.073,z+.051,.005,.014,ink,U.solid)
}

// Viewed northwest towards the centre, the fence sits on the northeast
// verge. This run includes a pair of hinged gates and the number plaque.
function katicaFrontage(b,d){
  const paint=0x225b94,trim=0x173e68,concrete=0xc5c4ba
  const gate=4.3,left=gate-1.96,right=gate+1.96
  const beam=(lo,hi,y,h,z,c,depth)=>b.box((lo+hi)/2,y,z,hi-lo,h,depth,c)
  for(const [lo,hi] of [[-16.4,left],[right,16.4]]){
    b.box((lo+hi)/2,.153,0,hi-lo,.392,.188,concrete,U.concrete)
    b.box((lo+hi)/2,.355,0,hi-lo,.066,.213,stone,U.concrete)
    for(const y of [.506,1.179])beam(lo,hi,y,.057,-.015,trim,.061)
    const count=round((hi-lo)/2.75)
    for(let j=0;j<=count;j++){
      const x=lo+(hi-lo)*j/count
      if(x>left-.03&&x<right+.03)continue
      b.box(x,.815,0,.087,1.048,.092,paint)
      if(d===2)b.box(x,1.351,0,.106,.039,.106,trim)
    }
  }
  for(const x of [left,right]){
    b.box(x,.661,0,.225,1.441,.207,concrete,U.concrete)
    b.box(x,1.397,0,.297,.076,.274,stone,U.concrete)
    b.box(x,1.454,0,.239,.039,.213,trim)
  }
  for(const s of [-1,1]){
    const center=gate+s*.963
    b.box(center,.304,0,1.787,.423,.059,paint)
    for(const y of [.132,.539,1.222])b.box(center,y,0,1.827,.073,.077,trim)
    for(const q of [-1,1])b.box(center+.882*q,.702,0,.073,1.229,.081,trim)
    if(d===2){
      for(let j=0;j<10;j++)b.front(center-.779+j*.173,.324,.032,.016,.338,trim,U.solid)
      for(const y of [.235,1.081])b.post(center+.895*s,.054,y,y+.118,.027,steelTone,U.zinc,5)
    }
  }
  // Crossed metal strips retain thickness along the oblique approach and
  // take only four triangles per bar, even on the close tile.
  for(const [lo,hi,entrance] of [[-16.32,left-.13,false],[left+.17,right-.17,true],[right+.14,16.32,false]]){
    const count=round((hi-lo)/.163)
    for(let j=0;j<count;j++){
      const x=lo+(hi-lo)*(j+.5)/count
      if(entrance&&abs(x-gate)<.094)continue
      const base=entrance ? .486 : .388,top=entrance?1.339:1.313
      b.front(x,(base+top)/2,.024,.041,top-base,paint)
      if(d===2)b.face([x,base,.046],[x,base,.002],[x,top,.002],[x,top,.046],trim)
    }
  }
  b.box(right,1.139,.122,.286,.21,.047,stone,U.concrete)
  b.front(right,1.139,.149,.26,.183,W,U.blue)
  b.text('39',right,1.139,.152,.207,.183)
  if(d===2){
    letterbox(b,right,.827,.124,trim)
    b.box(gate-.097,.823,.074,.188,.029,.039,zinc,U.zinc)
  }
}


// Public shelter with a curved translucent canopy, end panes and a dark
// powder-coated steel frame. Only the stop name is supplied by the map.
function shelter(b,g,e,d,name){
  if(!d)return
  const w=3.52,z=-.641,n=d===2?10:5
  b.box(0,.035,0,3.89,.129,1.823,stone,U.concrete)
  for(const s of [-1,1]){
    for(let v of [z,.586]){
      b.box(s*w/2,1.223,v,.092,2.328,.095,forest)
      if(d===2){
        b.box(s*w/2,.174,v,.159,.153,.163,gun)
        b.box(s*w/2,.104,v,.207,.036,.211,zinc,U.zinc)
      }
    }
    b.box(s*w/2,.353,-.021,.078,.069,1.218,forest)
    b.box(s*w/2,2.242,-.021,.088,.098,1.266,forest)
    const x=s*w/2
    g.face([x,.375,z],[x,.375,.586],[x,2.23,.586],[x,2.23,z],0x97bbc4)
    b.box(x,1.32,-.024,.031,.046,1.241,0xc9d4cb)
    if(d===2)for(let i=0;i<7;i++)b.box(x,1.251,-.531+.172*i,.037,.026,.067,0xd7dbd5)
  }
  for(let x of [-.624,.624])b.box(x,1.201,z,.062,2.194,.073,forest)
  g.front(0,1.284,z,w,1.858,0x98bcce)
  b.box(0,.351,z,w,.076,.078,forest)
  b.box(0,2.242,z,w+.04,.082,.095,forest)
  b.box(0,1.32,z,w,.048,.019,bright)
  if(d===2)seat(b,2,[-.535,.086,-.226],2.042,1)
  else b.box(-.533,.532,-.229,2.11,.087,.547,maple,U.wood)
  const top=(x,t)=>[x,2.287+.275*sin(PI*t),-.831+t*1.676]
  for(let i=0;i<n;i++){
    const a=i/n,j=(i+1)/n
    const x=w*.531
    g.face(top(-x,a),top(x,a),top(x,j),top(-x,j),0x658988)
    for(let f of d===2?[-1,-.32,.32,1]:[-1,1])b.tube(top(f*w*.5,a),top(f*w*.5,j),.042,forest,U.paint,d===2?5:4)
  }
  for(let k of [-.827,.838])b.box(0,2.278,k,w+.186,.101,.082,forest)
  b.box(0,2.213,.879,w-.13,.278,.069,navy)
  b.front(0,2.213,.916,w-.139,.263,W,U.blue)
  const label=name&&String(name).trim()||'СВИЛАЈНАЦ'
  b.text(label,0,2.213,.921,w-.39,.225)
  b.box(-1.377,2.615,.788,.583,.599,.072,bright,U.zinc)
  b.front(-1.377,2.615,.826,.558,.567,W,U.bus)
  b.box(1.164,1.343,-.568,.952,1.281,.087,forest)
  b.front(1.164,1.334,-.52,.868,.846,W,U.timetable)
  b.front(1.164,1.839,-.52,.831,.123,W,U.blue)
  b.text('ИНФО',1.164,1.839,-.515,.686,.103)
  if(d!==2)return
  e.box(-.162,2.262,-.293,1.175,.039,.062,0xffedc8)
  b.box(-.162,2.295,-.293,1.22,.052,.097,gun)
  b.box(-1.77,1.31,-.022,.077,1.759,1.077,iron)
  const panel=(s,lo,hi,uv)=>{
    const x=-1.77+s*.041
    b.face([x,lo,.47*s],[x,lo,-.51*s],[x,hi,-.51*s],[x,hi,.47*s],W,uv)
  }
  for(let s of [-1,1]){
    panel(s,1.096,2.074,U.poster)
    panel(s,.586,1.06,U.town)
  }
}
// Each span follows its posts in the map, sometimes with the previous
// span between them. Match by position as well, since adjacent spans
// are drawn in different tiles and their local X axes can be reversed.
function wirePole(o,end){
  const x=o.x+end*.5*o.w*cos(o.a),z=o.z-end*.5*o.w*sin(o.a)
  for(let j=1;j<=3;j++){
    const p=data.props[o.seed-j]
    if(p?.[3]==='pole'&&(x-p[0])**2+(z-p[1])**2<.25**2)return p
  }
}
function lowerArm(o){
  // At a transition a pole can inherit the simpler of two span types.
  for(let j=1;j<=3;j++){
    const seed=o.seed+j,w=data.props[seed]
    if(w?.[3]!=='wire'||overhead[seed]?.[0]!==3)continue
    const span={x:w[0],z:w[1],a:w[2],w:w[4],seed}
    if(wirePole(span,-1)===data.props[o.seed]||wirePole(span,1)===data.props[o.seed])return true
  }
  return false
}
function utilityPole(b,d,e,o){
  if(o.arm){
   const s=o.arm
   b.tube([0,4.69,0],[0,5.012,1.25*s],.047,gun,U.zinc,6)
   b.tube([0,4.31,0],[0,4.901,.87*s],.026,iron,U.zinc,5)
   b.box(0,5.013,s*1.38,.317,.122,.62,gun,U.zinc)
   e.box(0,4.942,s*1.38,.275,.031,.577,0xffefc8)
  }
  if(o.lines===3){
   b.box(0,5.065,0,.12,.097,.586,iron,U.zinc)
   for(let z of [-.208,.208])b.post(0,z,5.085,5.249,.052,gun,U.paint,d?6:3)
  }
  b.post(0,0,-.245,6.551,.144,0xdad7cd,U.concrete,d===2?10:5,.094,true)
  b.box(0,5.757,0,.119,.119,.942,gun,U.zinc)
  for(let s of [-1,1]){
    // The far tile can meet a medium-detail span. Two crossed, double-
    // sided triangles keep that tiny contact visible from both roads.
    if(!d){
      const z=s*.338,foot=[0,5.77,z]
      b.face(foot,[-.044,6.056,z],[.044,6.056,z],null,iron,U.paint)
      b.face(foot,[0,6.056,z-.044],[0,6.056,z+.044],null,iron,U.paint)
      continue
    }
    b.post(0,s*.338,5.77,6.056,.044,iron,U.paint,6)
    b.tube([0,5.41,0],[0,5.734,s*.396],.024,steelTone,U.zinc,4)
    if(d===2){
      for(let i=0;i<3;i++)b.post(0,s*.338,5.861+i*.052,5.886+i*.052,.077,0x614932,U.paint,7,.046,true)
      b.post(0,s*.338,6.034,6.075,.049,iron,U.paint,6,.032,true)
    }
  }
  if(d===2){
    // Dark inset service plates and ceramic crossarm fittings.
    b.post(0,0,.013,.167,.162,0xc3bcb4,U.concrete,10,.148)
    b.box(0,1.506,.129,.153,.179,.025,0xd4b252,U.zinc)
    b.front(0,1.506,.143,.143,.163,W,U.warning)
    b.box(-.113,2.992,0,.113,.441,.294,gun,U.zinc)
    b.tube([-.142,1.603,-.031],[-.128,5.76,-.031],.013,ink,U.paint,5)
    for(let i=0;i<8;i++){
      const y=2.16+i*.413
      b.post(0,0,y,y+.023,.153-.008*y,steelTone,U.zinc,8)
    }
  }
}
function wire(b,d,o){
  const {w,lines:n=2}=o
  if(!d||w<.31)return
  const count=d===2?min(20,max(4,ceil(w/3.1))):4
  const sag=min(1.02,.03*w)
  const sn=sin(o.a),cs=cos(o.a),base=ground(o.x,o.z)
  function anchor(end){
    const p=wirePole(o,end)
    const x=p?p[0]-o.x:end*w*.5*cs,z=p?p[1]-o.z:-end*w*.5*sn
    const yaw=p?p[2]-o.a:0,side=cos(yaw)<0?-1:1
    const y=ground(o.x+x,o.z+z)-base
    return v=>[x*cs-z*sn+side*v*sin(yaw),y+(abs(v)<.3?5.22:6.032),x*sn+z*cs+side*v*cos(yaw)]
  }
  const left=anchor(-1),right=anchor(1)
  for(let z of n===3?[-.338,.338,-.208,.208]:n<=1?[.338]:[-.338,.338]){
    const start=left(z),end=right(z)
    const P=t=>{
      const v=blend(start,end,t)
      v[1]-=sag*4*t*(1-t)
      return v
    }
    if(d===2)b.pipe(sample(count,P),.013,ink,U.solid,3)
    else for(let i=0;i<count;i++){
      const a=P(i/count),q=P((i+1)/count)
      b.face(a,q,[q[0],q[1]+.034,q[2]+.017],[a[0],a[1]+.034,a[2]+.017],ink)
    }
  }
}
function bollard(b,d){
  if(!d)return
  const n=d===2?10:5
  b.profile(0,0,[[-.075,.089],[.098,.088,gun],[.135,.063,iron],[.44,.061,W],[.531,.061,red],
    [.609,.061,W],[.7,.061,red],[.782,.061,W],[.811,.043,bright],[.829,.001,zinc]],n)
  if(d===2){
    b.box(0,.023,0,.203,.069,.206,steelTone,U.zinc)
    b.post(0,0,.762,.781,.064,bright,U.zinc,n)
  }
}

// A picket fence is segmented in bays so the posts never drift off the
// intended property line. The blue steel variant follows Dimitrija Katića.
function boundary(b,d,w,plava,seed,hasEntry=false,style=''){
  if(w<.15)return
  plava=plava||style==='plava'
  if(breezeBlock.has(seed)||screen20(seed))return concreteScreen(b,d,w,hasEntry,seed)
  garden(b,d,w,seed,hasEntry,style)
  if(hasEntry)balconyFlowers(b,d,w,seed,hasEntry,style)
  if(style&&style!=='plava')return yardPanel(b,d,w,style,seed,hasEntry)
  const bays=max(1,round(w/(plava?2.95:2.79))),pitch=w/bays
  const picket=plava?0x264f7b:[0xf6f2e7,0x344348,0x844c2d,0xede5d9,0x355451,0x685547,0x713224,0xe4e4de][seed%8]
  const masonry=plava?0xd3c9b8:plaster20(seed,[sand,0xe7c1a8,0xeecebc,0xf4d8c3][seed%4])
  const h=plava?1.327:1.09
  if(d===0){
    b.front(0,.266,0,w,.67,masonry,U.concrete)
    b.front(0,.886,0,w,.182,picket,U.paint)
    return
  }
  footing(b,d,w,.321,bays,seed,masonry,plava?stone:0xc09b88)
  for(const y of [.447,h-.142])b.bent(0,y+.026,.004,w,.052,0,-.057,picket)
  if(d===2&&!plava&&!hasEntry&&seed%4===0&&w>=3.6){
    const x=seed%8===0?-.5*w+.389:.5*w-.389
    letterbox(b,x,.724,.089,[0xa33a2d,forest,gun][seed%3])
  }
  for(let i=0;i<=bays;i++){
    const x=-w*.5+pitch*i
    if((i===0&&hasEntry===-1)||(i===bays&&hasEntry===1)){
      // Gate post already occupies the joint.
    }else if(plava){
      planted(b,x,h*.483,.083,h+.121,.094,picket,U.paint)
      if(d===2)b.box(x,h+.057,0,.091,.044,.101,gun,U.zinc)
    }else{
      const fired=seed%5===2,rock=!fired&&seed%7===3
      if(d===1)b.front(x,h*.5,0,.254,h+.13,fired?0xc98661:masonry)
      else{
        planted(b,x,h*.493,.243,h+.124,.235,fired?0xd48b66:rock?0xd5ccc1:masonry,fired?F.brick[(seed+i)%6]:rock?F.ashlar:F.pier[(seed+i)%4],false)
        planted(b,x,h+.083,.294,.098,.294,0xd7af94,F.coping)
        planted(b,x,h+.145,.265,.043,.251,0xe9c2a5,F.coping)
      }
    }
    if(i===bays)continue
    const free=pitch-(plava?.113:.29)
    if(free<.109)continue
    const count=max(1,round(free/(plava?.165:.161)))
    for(let j=0;j<count;j++){
      const X=x+.5*(pitch-free)+free/count*(j+.5)
      const width=plava?.034:min(.111,.66*free/count)
      const Y=h+.038*sin(PI*(j+.5)/count)
      if(d===2){
        const l=X-width*.5,r=l+width,tip=Y+(plava?.047:.058)
        const tint=seed%8===2||seed%8===5
        const uv=tint&&!plava?F.board[(seed+j)%6]:U.paint
        b.front(X,(Y+.382)/2,.041,width,Y-.382,picket,uv)
        b.face([l,Y,.041],[r,Y,.041],[X,tip,.041],null,picket,uv)
        // Fold to a central rear rib. The two facets remain visible
        // edge-on, and the cap needs just two triangles.
        const ridge=[X,Y,.003],base=[X,.382,.003],head=[X,tip,.041]
        for(const k of [l,r]){
          b.face([k,.382,.041],base,ridge,[k,Y,.041],picket,uv,.84)
          b.face([k,Y,.041],ridge,head,null,picket,uv)
        }
      }else b.front(X,(Y+.37)/2,.025,width,Y-.37,picket,U.paint)
    }
  }
}
// Narrow lamellae use the double-sided batch for the broad face and
// one return at walking distance. No overlapping transparent meshes.
const railColours={green:0x35624f,lozenge:0xecebe2,ivory:0xfbf9f0,lace:0xfbfaf5,
    plava:0x264f7b,
    palisade:0x25523d,ironpost:0x322f32,brickpost:0x363435,church7:0xfaf7e5,timber:0x77523d,panel:0xa6adb0,graphite:0x485051,wine:0x763834}
const cedar=[0x996e54,0x85513b,0xa9805e,0x7b5038]
function yardPanel(b,d,w,style,seed,hasEntry){
  const colour=tone20(seed,seed===7189?0xd0938b:style==='timber'?cedar[seed%4]:railColours[style]||gun),lattice=style==='green'||style==='lozenge'
  const white=style==='ivory'||style==='lace',wood=style==='timber',slats=style==='graphite',closed=style==='panel'
  const clinker=style==='brickpost',church=style==='church7',piers=clinker||church||style==='ironpost'||style==='palisade'||piers20(seed)
  const bowed=forged.has(seed)||bow20(seed)||!church&&(style==='ironpost'||style==='wine'||white)&&seed%5===1
  const bay=max(1,round(w/(lattice?2.21:2.88))),pitch=w/bay
  const h=piers?1.32:closed?1.37:wood?1.17:slats?1.29:lattice?1.067:1.141
  const curb=closed?.116:wood?.166:slats?.329:lattice?.218:.269
  const masonry=clinker?0xa45237:church?0x884338:piers20(seed)?0xf5efdf:piers?0xe4e0d0:white&&seed%3===0?0xa97466:[0xe2d7be,0xe2d9c8,0xcdc7b9,0xd7caba][seed%4]
  const post=piers?.318:wood?.102:slats?.286:lattice?.044:closed?.073:.076
  const thick=piers?.298:slats?.254:wood?.097:.075
  const slot=pitch-post
  if(!d){
    b.front(0,curb*.43,0,w,curb+.032,masonry,U.concrete)
    b.front(0,h*.64,0,w,(h-curb)*(closed?.97:.32),colour,U.paint)
    return
  }
  footing(b,d,w,curb,bay,seed,masonry,stone)
  const bar=(x1,y1,x2,y2,r,z=0,tone=colour)=>{
    const fac=.5*r/(hypot(x2-x1,y2-y1)||1),dx=(y2-y1)*fac,dy=(x1-x2)*fac
    b.face([x1+dx,y1+dy,z],[x2+dx,y2+dy,z],[x2-dx,y2-dy,z],[x1-dx,y1-dy,z],tone,U.paint)
  }
  for(let i=0;i<=bay;i++){
    const X=-w*.5+i*pitch
    if(i===0&&hasEntry===-1||i===bay&&hasEntry===1){
      // One pier at the meeting of a gate and a bay.
    }else if(d===2){
      const rock=stone20(seed)||!church&&(piers||slats)&&!cue20(seed)&&seed%6===2
      const uv=clinker?F.brick[(seed+i)%6]:rock?F.ashlar:slats||piers?F.pier[(seed+i)%4]:wood?F.board[(seed+i)%6]:U.paint
      planted(b,X,h*.493,post,h+.11,thick,clinker?0xd38256:rock?0xc8c0b6:slats||piers?masonry:colour,uv,lattice||wood)
      if(!lattice&&(!wood||piers))planted(b,X,h+.065,post+.032,.042,thick+.028,piers?0xe7dfcb:slats?stone:colour,U.paint,!piers)
      if(piers)b.box(X,h+.122,0,.397,.083,.37,0xada798,F.coping)
    }else b.front(X,h*.5,0,post,h,slats||piers?masonry:colour)
    if(i===bay||slot<.08)continue
    const mid=X+pitch*.5,l=X+post*.5,r=l+slot
    if(slats||closed){
      if(closed){
        b.front(mid,(curb+h)*.5,-.014,slot+.003,h-curb,tone20(seed,0xc2c7c7),F.zinc)
        if(d===2){
          b.bent(mid,h,.018,slot,.037,0,-.06,0x999f9e,U.zinc)
          for(const t of [-1,1])b.box(mid+t*(slot*.5-.027),.5*(curb+h),.005,.037,h-curb,.044,gun,U.zinc)
        }
      }else{
        const step=(h-curb-.061)/7
        for(let j=0;j<7;j++){
          const y=curb+.063+step*(j+.5)
          const blade=[F.slat[0],F.slat[1]+(j+1)*F.slat[3]/9,F.slat[2],F.slat[3]/9]
          if(d===2)b.bent(mid,y+step*.407,.025,slot+.007,step*.813,.009,-.051,colour,blade)
          else b.front(mid,y,.025,slot+.007,step*.813,colour,blade)
        }
      }
      continue
    }
    const bottom=curb+.064,top=h-(wood?.124:style==='ivory'?.112:.044)
    const count=max(2,round(slot/(lattice?.178:wood?.159:.155))),step=slot/count
    for(let y of [bottom,top]){
      if(y===top&&bowed)arch(b,d,l,slot,y,seed,bar,count)
      else b.front(mid,y,-.026,slot+.03,wood?.085:.037,colour,wood?U.wood:U.paint)
    }
    if(lattice){
      // Continuous welded diagonals span the whole bay. Clip them at
      // the jambs instead of building eight tiny strips per diamond.
      const n=d===2?count:max(2,round(count*.5)),dx=slot/n
      for(let j=-1;j<n;j++){
        const ax=max(0,j),bx=min(n,j+2)
        const x0=l+ax*dx,x1=l+bx*dx
        const y0=bottom+(ax-j)*(top-bottom)*.5,y1=bottom+(bx-j)*(top-bottom)*.5
        const width=d===2?.015:.022
        bar(x0,y0,x1,y1,width,.006)
        bar(l+r-x0,y0,l+r-x1,y1,width,-.004)
      }
      if(d===2&&(hasEntry||style==='lozenge'))for(let f of [.25,.5,.75]){
        const x=l+f*slot,y=top+.067
        bar(x-.062,y,x,top+.01,.017);bar(x,top+.01,x+.062,y,.017)
        bar(x+.062,y,x,y+.048,.017);bar(x,y+.048,x-.062,y,.017)
      }
    }else{
      fan20(b,d,mid,slot,bottom,seed,bar,colour)
      if(style==='lace'&&!bowed){
        b.front(mid,top-.085,.014,slot,.018,colour)
        for(const x of [l+step*.5,r-step*.5])b.front(x,top-.067,.018,.023,.134,colour)
      }
      for(let j=0;j<count;j++){
        const u=l+step*(j+.5),width=wood?min(.128,step*.732):.026
        const high=bowed?top+archHeight((j+.5)/count,seed)+.038:wood?h+.036*sin(j*1.14):style==='lace'?top-.143:h
        const tone=wood&&j%4===seed%4?tone20(seed,cedar[(seed+1)%4]):colour
        b.front(u,(bottom+high)*.5,.018,width,high-bottom+.036,tone,wood?F.board[(j+seed+i)%6]:U.paint)
        if(d===2){
          const x=u+width*.5
          if(wood)b.face([x,bottom,.018],[x,bottom,-.018],[x,high,-.018],[x,high,.018],colour,F.board[(j+seed+i)%6],.74)
          if(style==='lace'&&!bowed&&j+1<count){
            bar(u,high,u+step*.28,high+.06,.022,.017)
            bar(u+step*.28,high+.06,u+step*.72,high+.06,.022,.017)
            bar(u+step*.72,high+.06,u+step,high,.022,.017)
          }else if(style!=='lace'&&(white||piers)||bowed)b.face([u-.027,high+.018,.018],[u+.027,high+.018,.018],[u,high+.087,.018],null,colour)
        }
      }
    }
  }
  if(!hasEntry&&style!=='green'&&style!=='church7'&&d===2&&seed%9===2&&w>3.75)letterbox(b,-w*.5+.341,.721,.079,gun)
}
// Trough clipped to the exposed side of a low fence. The ends stay
// within the fence run, outside the gate opening. These garden accents
// belong to the same opaque batch and need neither alpha maps nor sprites.
function balconyFlowers(b,d,w,seed,side,style){
  if(!d||w<2.6||seed%7!==3||style==='church7'||style==='panel'||style==='graphite'||style==='plava')return
  const x=(side||1)*max(0,w*.5-.92),z=.118,y=style==='green'||style==='lozenge'?.759:.842
  const terra=[0xc16c45,0x925042,0x7b5644,0x923f2b][seed%4]
  if(d===1){b.front(x,y,z,.59,.15,terra);b.front(x,y+.133,z,.49,.117,0x547234);return}
  b.box(x,y,z,.592,.143,.154,terra,F.coping)
  b.box(x,y+.073,z,.616,.037,.172,0xba613e,F.coping)
  b.front(x,y+.041,z+.078,.587,.012,0x744838)
  for(const t of [-1,1])b.front(x+.209*t,y,z+.079,.025,.172,0x394142)
  for(const t of [-1,1])b.bent(x+t*.209,y+.077,z,.023,.069,0,-.176,iron)
  const blooms=[0xcc3651,0xdd365d,0xff9290,0xcc2840,0xfae6d9]
  for(let n=0;n<7;n++){
    const u=x+(n-3)*.079,v=y+.174+.045*sin(n*3.9+seed+side),p=[u,y+.084,z]
    const tone=[0x517437,0x597235,0x325129][(n+seed)%3]
    for(let s of [-1,1])b.face(p,[u+s*.086,v-.019,z+.026],[u+s*.096,v+.009,z+.048],[u+s*.05,v+.014,z+.073],tone)
    b.face(p,[u-.047,v+.004,z+.084],[u+.024,v+.024,z+.119],[u+.058,v+.021,z+.041],tone)
    if(n%2!==seed%2){
      const t=blooms[(seed+floor(n*.25))%5]
      const center=[u,v+.029,z+.092]
      for(let k=0;k<5;k++){
        const theta=k*tau/5+n,cs=cos(theta),sn=sin(theta),r=.042+.009*sn
        const tip=[u+cs*r,v+.029+sn*r,z+.058+.018*cs]
        b.face(center,[tip[0]+.019*sn,tip[1]-.019*cs,tip[2]],tip,
                [tip[0]-.022*sn,tip[1]+.022*cs,tip[2]],t)
      }
    }
  }
}
function yardPosts(b,d,o,cut){
 const {left,right,g,u}=cut
 const {railStyle:style,seed}=o
 const brick=style==='brickpost'||(style==='wine'||style==='green'||style==='timber'||!style)&&seed%3===0
 const stonePost=stone20(seed)||seed===6926||!brick&&style==='ironpost'&&!cue20(seed)&&seed%6===2
 const metal=!piers20(seed)&&!breezeBlock.has(seed)&&!screen20(seed)&&(style==='graphite'||style==='panel')
 const pale=piers20(seed)||style==='lace'||style==='ivory'||style==='lozenge'||breezeBlock.has(seed)||screen20(seed)
 const cap=brick?0x9b5241:metal?0x737d7e:pale?0xede7d6:seed%3?0x8f8e83:0xb2775b
 const color=stonePost?0xd5cbc2:metal?(style==='panel'?0x8f9892:0x555e64):brick?[0xd68b62,0xc56b49,0xb97653][seed%3]:
   plaster20(seed,pale?0xf3e7d3:[0xe2ccb0,0xd9c2aa,0xd5ccb9,0xbeb8aa,0xf0e5ce,0xacaba2][seed%6])
 const t=u>0?-1:1,span=min(g,(o.w-g)*.5+abs(u)-.095),h=g>2?1.231:1.126
 const a=u+t*(g*.5+.06+span*.5),shade=tone20(seed,seed===5541?0x3c423f:seed===7000?0x98433c:railColours[style]||[0x4d5956,0x885a46,0x436453,0x575c60][seed%4])
 const post=u+t*g*.5
 for(const j of [left,right]){
   const uv=stonePost?F.ashlar:metal?U.zinc:brick?F.brick[(seed+(j===left?1:0))%6]:F.pier[(seed+(j===left?1:0))%4]
   if(d===0){
     b.front(j,.684,0,metal?.213:.29,1.416,color,uv)
     continue
   }
   planted(b,j,.635,metal?.206:.274,1.408,.31,color,uv,false)
   if(d===1){b.front(j,1.371,.161,metal?.242:.334,.092,cap,F.coping);continue}
   if(metal){
     planted(b,j,1.357,.232,.052,.338,cap,U.zinc)
     b.front(j,1.313,.156,.204,.017,0x303638)
     planted(b,j,.139,.239,.349,.335,0xbfb5a6,F.pier[1])
   }else{
     planted(b,j,1.352,.344,.062,.376,cap,F.coping,pale)
     if(pale){
       planted(b,j,1.399,.305,.044,.33,cap,F.coping)
       planted(b,j,.129,.309,.337,.345,0xada28c,F.pier[2])
       b.front(j,1.29,.156,.275,.019,0xaa9d8d)
     }else{
       // Pitched ceramic cap sheds rain without protruding into the passage.
       const peak=[j,1.461,0],A=[j-.176,1.382,.191],B=[j+.176,1.382,.191]
       const C=[j+.176,1.382,-.191],D=[j-.176,1.382,-.191]
       b.face(A,B,peak,null,cap,F.coping);b.face(B,C,peak,null,cap,F.coping)
       b.face(C,D,peak,null,cap,F.coping);b.face(D,A,peak,null,cap,F.coping)
     }
   }
   if(abs(j-post)>.05){
     // Enamel bell unit, slotted speaker and a warm brass button.
     b.box(j,1.156,.166,.104,.174,.037,iron,U.zinc)
     b.front(j,1.188,.186,.075,.067,0xc6c7bb,U.grill)
     b.front(j,1.114,.187,.045,.03,brass,U.zinc)
   }
 }
 if(d)b.bent(u,.022,.149,g,.03,0,-.321,0xdfd9ce,F.coping)
 // Doors retract into the yard. Keep both jambs and the central opening
 // independent from the bar pattern and do not fake a closed collider.
 if(span>.42){
   const timber=style==='timber'
   const ornate=forged.has(seed)||bow20(seed)||pale&&seed%5===1
   const panel=ornate?F.diamond:style==='panel'?F.zinc:style==='graphite'||style==='ironpost'||seed%4===1?F.slat:F.diamond
   if(!d){b.front(a,.648,-.22,span,h,shade,panel);return}
   const inset=inset20(b,d,style,seed,a,span,h,shade,U.zinc)
   if(timber){
     const boards=max(3,round(span/.162)),dw=span/boards
     for(let i=0;i<boards;i++){
       const x=a-.5*span+(i+.5)*dw
       b.front(x,.648,-.22,dw-.006,h,tone20(seed,cedar[seed%4]),F.board[(i+seed)%6])
     }
   }else if(ornate&&span>.89){
     // Steel crest on the retracted leaf. Follow the original travel
     // direction and keep the whole bow on the private side of the jamb.
     const top=.648+h*.5,n=max(5,round(span/.24)),step=span/n,l=a-span*.5
     const peak=i=>top+.087+.152*sin(PI*i/n)
     if(!inset)b.front(a,.648,-.22,span,h,shade,panel)
     for(let i=0;i<n;i++){
       const x=l+i*step,y=peak(i),r=x+step,v=peak(i+1)
       b.face([x,y-.036,-.22],[r,v-.036,-.22],[r,v,-.22],[x,y,-.22],shade)
       b.front(x+.012,(top+y)*.5,-.222,.024,y-top,shade)
     }
     b.front(l+span-.012,top+.044,-.222,.024,.088,shade)
   }else if(!inset){
     b.front(a,.648,-.22,span,h,shade,panel)
   }
   const trim=timber?0x373637:shade
   for(const v of [-1,1]){
     const x=a+v*(span*.5-.024)
     b.front(x,.648,-.198,.048,h+.017,trim,U.zinc)
     if(d===2)b.face([x+.024,.648-h*.5,-.198],[x+.024,.648-h*.5,-.257],
                      [x+.024,.648+h*.5,-.257],[x+.024,.648+h*.5,-.198],trim,U.zinc)
     b.bent(a,.648+v*h*.5+.031,-.187,span+.024,.062,0,-.074,trim,U.zinc)
   }
   if(d===2){
     const x=a-t*(span*.5-.218)
     if(timber&&span>.65){
       const p=a-.5*span+.048,q=a+.5*span-.048,lo=.648-h*.5+.044,hi=.648+h*.5-.044
       b.face([p,lo,-.199],[p,lo+.073,-.199],[q,hi,-.199],[q,hi-.073,-.199],trim,U.zinc)
     }
     if(inset)b.front(x,.648,-.201,.073,h-.016,trim,U.zinc)
     b.box(x,.858,-.171,.029,.193,.069,brass,U.zinc)
     for(const v of [-1,1]){
       const y=.858+v*.092
       b.front(x,y,-.199,.069,.036,0x696259,U.zinc)
       b.front(a+t*(span*.5-.082),.648+v*h*.366,-.184,.113,.051,0x58594d,U.zinc)
     }
   }
 }
 if(d===2)letterbox(b,post,.921,.203,[0x90312a,forest,gun,0x522e2e,0x454f47][seed%5])
}
function bridgeRail(b,d,w,resava){
  if(w<.12)return
  const color=resava?orange:0x97a1a7
  const bottom=resava?.193:.159,top=resava?1.198:1.129
  const count=max(1,ceil(w/2.08))
  for(let h of [bottom,top]){
    if(d===2)b.tube([-w/2,h,0],[w/2,h,0],h===top?.042:.031,color,U.paint,7)
    else b.front(0,h,0,w,.074,color)
  }
  for(let i=0;i<=count;i++){
    const x=-w/2+i*w/count
    if(d===2){
      b.box(x,.582,0,.086,1.241,.078,color)
      b.box(x,.049,0,.182,.087,.148,gun,U.zinc)
    }else b.front(x,.586,0,.083,1.169,color)
  }
  if(!d)return
  const rods=max(1,round(w/(resava?.174:.22)))
  for(let i=1;i<rods;i++){
    const x=-w*.5+i*w/rods
    if(abs(i*count/rods-round(i*count/rods))*w/count<.093)continue
    if(d===2)b.box(x,(top+bottom)*.5,0,.03,top-bottom,.03,color)
    else b.front(x,(top+bottom)*.5,0,.044,top-bottom,color)
  }
}

const repeated=new Set(['lamp','lantern','pole','bench','bin','bollard','crossing','limit','town'])
const distant=new Set(['lamp','lantern','wall','pole','rail','bus'])
function prototype(o,d){
  const b=new Parts(),g=new Parts(),e=new Parts()
  const seed=Math.abs(Math.floor(o.seed||0))
  const w=max(.02,min(256,Number(o.w)||2.7))
  switch(o.k){
    case 'lamp':streetLamp(b,e,d,seed,o.arc);break
    case 'lantern':oldLamp(b,e,d);break
    case 'bench':seat(b,d,[0,0,0],2.12,seed);break
    case 'bin':wasteBin(b,d);break
    case 'crossing':sign(b,d,'',true);break
    case 'direction':sign(b,d,o.name,false);break
    case 'limit':case 'town':approachSign(b,d,o.k==='town');break
    case 'bus':shelter(b,g,e,max(1,d),o.name);break
    case 'pole':utilityPole(b,d,e,o);break
    case 'wall':boundary(b,d,w,o.name==='plava',seed,false,o.railStyle);break
    case 'bollard':bollard(b,d);break
    case 'rail':if(!moravaRail27(o))bridgeRail(b,d,w,o.name==='Resava');break
    case 'wire':wire(b,d,o);break
  }
  return [b,g,e]
}
// Sloping plots used to place every vertex at the centre elevation.
// Reuse one longitudinal ground profile for the jambs and both rails.
// This preserves the exact horizontal coordinates used by Rapier.
function wallGrade(o){
  if(o.grade11!==undefined)return o.grade11
  const {x,z,w,a}=o,dx=cos(a),dz=-sin(a),base=ground(x,z)
  const n=max(2,ceil(w/1.5)),rise=new Float32Array(n+1)
  let range=0
  for(let i=0;i<=n;i++){
    const t=w*(i/n-.5)
    rise[i]=ground(x+t*dx,z+t*dz)-base
    range=max(range,abs(rise[i]))
  }
  return o.grade11=range<.012?null:{rise,scale:n/w,half:n*.5}
}
function gradeFence(part,profile,shift=0){
  if(!profile)return
  const {rise,scale,half}=profile,p=part.pos,n=rise.length-1
  for(let i=0;i<p.length;i+=3){
    const t=min(n,max(0,(p[i]+shift)*scale+half)),j=min(n-1,t|0)
    p[i+1]+=rise[j]+(t-j)*(rise[j+1]-rise[j])
  }
}
export function createFurniture(){
  const {solid,glass,lit,ready}=textures()
  const cache=new Map()
  function build(props,detail=2){
    const d=detail>=2?2:detail>=1?1:0
    const group=new T.Group(),list=[[],[],[]]
    group.name='Ulična oprema'
    for(let o of props){
      if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.z))continue
      if(!d&&!distant.has(o.k))continue
      if(o.k==='canopy')continue
      if(o.k==='pole'&&o.lines!==3&&lowerArm(o))o={...o,lines:3}
      if(o.k==='direction'){
        const replacement=approaches.get(o.x+','+o.z)
        if(replacement){
          if(o.x===624.27){
            const key='katica_'+d
            let fence=cache.get(key)
            if(!fence){fence=new Parts();katicaFrontage(fence,d);cache.set(key,fence)}
            list[0].push([fence,{x:625.08,z:1393.82,y:0,a:-.5216}])
          }
          // The offset keeps posts behind both the kerb and the walker path.
          const offset=replacement==='town'?1.33:.67
          o={...o,k:replacement,a:o.a+PI/2,x:o.x-sin(o.a)*offset,z:o.z-cos(o.a)*offset}
        }
      }
      if(o.k==='wall'){
        if(o.inward19===undefined){
          const near=nearest(o.x,o.z)
          if(o.railStyle===undefined)o.railStyle=rail20(o.seed,railStyle(o.name,near?.r[5],o.seed))
          // Some extra mapped boundaries were authored facing inwards.
          // Reflect the dressing across the lot line, never the gate offset.
          o.inward19=!!near&&(near.x-o.x)*sin(o.a)+(near.z-o.z)*cos(o.a)<0
        }
        const gate=yard(o.seed,o.x,o.z,o.a,o.w)
        if(gate){
          const pillars=new Parts()
          const profile=wallGrade(o)
          yardPosts(pillars,d,o,gate)
          gradeFence(pillars,profile)
          list[0].push([pillars,o])
          for(const [x,z,w] of gate.sections){
             const part=new Parts(),shift=(x-o.x)*cos(o.a)-(z-o.z)*sin(o.a)
             boundary(part,d,w,false,o.seed,shift<gate.u?1:-1,o.railStyle)
             gradeFence(part,profile,shift)
             list[0].push([part,{...o,x,z,w}])
          }
          continue
        }
      }
      let parts
      if(repeated.has(o.k)){
        const id=o.k+'_'+d+(o.arc?'_arc_':'_')+(o.k==='pole'?o.lines+'_'+o.arm:o.k==='lamp'||o.k==='bench'?Math.abs(Math.floor(o.seed||0))%6:0)
        parts=cache.get(id)
        if(!parts){parts=prototype(o,d);cache.set(id,parts)}
      }else{
        parts=prototype(o,d)
        if(o.k==='wall')gradeFence(parts[0],wallGrade(o))
      }
      for(let i=0;i<3;i++)if(parts[i].pos.length)list[i].push([parts[i],o])
    }
    const mats=[solid,glass,lit]
    const names=['Stubovi i natpisi','Staklo','Svetiljke']
    for(let i=0;i<3;i++){
      const mesh=bake(list[i],mats[i],names[i],i===0&&d===2)
      if(mesh)group.add(mesh)
    }
    return group
  }
  return {ready,build}
}

