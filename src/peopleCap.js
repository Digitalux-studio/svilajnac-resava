// Six-panel ball cap sewn into the existing child-friendly meshes at load.
// All sections follow the head bone. Indices for the three LODs share one
// vertex stream and the adult-only batches leave this suffix undrawn.
import * as T from 'three'

export function fitCap({rig,lods}){
  const attrs=lods[0].attributes,start=attrs.position.count
  const extra={position:[],normal:[],uv:[],role:[],boneId:[],boneWt:[]}
  const eye=rig.p[6],normal=new T.Vector3()
  const {sin,cos,PI,round}=Math
  function add(zone,x,y,z,nx,ny,nz,u,v){
    extra.position.push(x+eye.x,y+eye.y,z+eye.z)
    normal.set(nx,ny,nz).normalize()
    extra.normal.push(round(normal.x*127),round(normal.y*127),round(normal.z*127))
    extra.uv.push(round(u*65535),round(v*65535))
    extra.role.push(zone,255)
    extra.boneId.push(4,0,0,0);extra.boneWt.push(255,0,0,0)
  }
  const count=()=>start+extra.position.length/3
  const ring=count()
  for(let j=0;j<=6;j++){
    const v=j/6,angle=v*PI*.497,r=cos(angle)
    for(let i=0;i<=24;i++){
      const u=i/24,a=(u-.5)*2*PI,x=sin(a),z=cos(a)
      add(18,.089*x*r,.026+.013*z*r+.107*sin(angle),-.077+.125*z*r,x*r,sin(angle),.76*z*r,u,v)
    }
  }
  const visor=count()
  for(let j=0;j<=2;j++)for(let i=0;i<=12;i++){
    const v=j/2,u=i/12,k=2*u-1,x=.074*k
    const z=.032-.053*k*k+v*(.069+.017*k*k)-.022*v*k**6
    add(19,x,.042-.011*k*k-.009*v,z,.31*k,1,.123,u,v)
  }
  function quad(indices,a,b,c,d){
    indices.push(a,b,c,c,b,d)
  }
  for(let lod=0;lod<lods.length;lod++){
    const g=lods[lod],indices=[],inc=1<<lod,level=[1,2,3][lod]
    for(let j=0;j<6;j+=level)for(let i=0;i<24;i+=inc){
      const a=ring+25*j+i,b=a+25*level
      quad(indices,a,a+inc,b,b+inc)
    }
    for(let j=0;j<2;j+=Math.min(2,inc))for(let i=0;i<12;i+=inc){
      const a=visor+13*j+i,b=a+13*Math.min(2,inc)
      quad(indices,a,b,a+inc,b+inc)
    }
    const old=g.index.array
    g.setDrawRange(0,old.length)
    const array=new Uint16Array(old.length+indices.length)
    array.set(old);array.set(indices,old.length)
    g.setIndex(new T.BufferAttribute(array,1))
  }
  for(const key in extra){
    const src=attrs[key]
    const data=new src.array.constructor(src.array.length+extra[key].length)
    data.set(src.array);data.set(extra[key],src.array.length)
    const full=new T.BufferAttribute(data,src.itemSize,src.normalized)
    for(const g of lods)g.setAttribute(key,full)
  }
}
