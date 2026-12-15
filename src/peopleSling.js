// A small waxed-canvas crossbody. Append directly to the player's streams
// once at load, sharing the torso palette, material, draw call and LOD.
import * as T from 'three'

export function fitSling(base){
  const {sin,cos,PI}=Math
  const first=base.attributes.position.count,triangles=[]
  const position=[],normal=[],role=[],uv=[],boneId=[],boneWt=[]
  const extra={position,normal,role,uv,boneId,boneWt}
  function point(x,y,z,nx,ny,nz,type,u,v,tone=255){
    const id=first+position.length/3
    position.push(x*.001,y*.001,z*.001)
    const f=127/Math.hypot(nx,ny,nz)
    normal.push(Math.round(nx*f),Math.round(ny*f),Math.round(nz*f))
    uv.push(Math.round(65535*u),Math.round(65535*v))
    role.push(type,tone)
    // Only the loose end under the arm flexes with the lower spine.
    const a=type===13?Math.round(255*T.MathUtils.smoothstep(y,135,306)):255
    boneId.push(2,1,0,0);boneWt.push(a,255-a,0,0)
    return id
  }
  function join(a,b,c,d){
    triangles.push(a,b,c,c,d,a)
  }
  // Cross-sections of the webbing, following the jacket over its shoulder.
  // Each row is the centre and outward normal in the undeformed pose.
  const ribbon=[
    [53,350,-136,.15,0,-1],[92,408,-119,.28,.12,-1],
    [123,465,-98,.38,.25,-1],[139,514,-76,.34,.6,-1],
    [148,546,-52,.34,.88,-.56],[148,562,-26,.26,1,-.17],
    [149,566,6,.25,1,0],[147,565,38,.25,1,.31],
    [144,554,73,.28,.76,.71],[132,527,118,.37,.52,1],
    [114,484,152,.36,.32,1],[93,452,158,.29,.28,1],
    [67,426,170,.15,.16,1],[34,395,175,.06,.12,1],
    [1,363,180,.01,0,1],[-42,326,181,-.14,0,1],
    [-78,293,184,-.26,0,1],[-120,255,174,-.51,0,1],
    [-153,223,153,-.75,0,1],[-175,205,129,-.95,0,.64],
    [-192,193,98,-1,0,.29],[-202,185,54,-1,0,0],
    [-203,183,14,-1,0,-.35],[-180,182,-48,-1,.05,-.76],
    [-149,182,-94,-.74,.06,-1],[-113,188,-127,-.44,.07,-1],
    [-73,212,-148,-.15,0,-1]
  ]
  const centre=i=>new T.Vector3(...ribbon[i].slice(0,3))
  ribbon.forEach(([x,y,z,nx,ny,nz],i)=>{
    const across=centre(Math.min(i+1,ribbon.length-1)).sub(centre(Math.max(i-1,0)))
      .cross(new T.Vector3(nx,ny,nz)).setLength(22)
    for(let k=0;k<2;k++){
      const m=k?1:-1
      const id=point(x+m*across.x,y+m*across.y,z+m*across.z,nx,ny,nz,13,k,i/(ribbon.length-1))
      if(i&&k)join(id-3,id-2,id,id-1)
    }
  })
  // Rounded, chamfered shells and pulls. Dimensions in millimetres.
  const cs=cos(.69),sn=sin(.69)
  function panel(type,X,Y,Z,w,h,t,r){
    let prev=[]
    for(const [depth,scale,n,tone] of [[0,.93,.32,125],[.28,1,0,216],[.76,1,-.39,238],[1,.938,-2.52,255]]){
      const layer=[]
      for(let k=0;k<4;k++)for(let j=0;j<4;j++){
        const theta=(k+j/3)*PI*.5
        const dx=cos(theta),dy=sin(theta)
        const x=(k===0||k===3?1:-1)*(w*.5-r)+dx*r,y=(k<2?1:-1)*(h*.5-r)+dy*r
        const a=X+x*scale,b=Y+y*scale
        layer.push(point(-18+cs*a-sn*b,297+sn*a+cs*b,Z-depth*t,
          cs*dx-sn*dy,sn*dx+cs*dy,n,type,.5+x/w,.5+y/h,tone))
      }
      if(prev.length)for(let j=0;j<16;j++)join(prev[j],layer[j],layer[(j+1)%16],prev[(j+1)%16])
      prev=layer
    }
    const mid=point(-18+cs*X-sn*Y,297+sn*X+cs*Y,Z-t-3,0,0,-1,type,.5,.5)
    for(let j=0;j<16;j++)triangles.push(mid,prev[(j+1)%16],prev[j])
  }
  panel(14,0,0,-104,329,165,91,54)
  panel(15,-9,-11,-191,277,111,25,34)
  panel(16,76,29,-215,18,10,6,3)
  panel(17,68,23,-220,38,8,5,3)
  panel(16,134,7,-192,21,46,7,5)
  panel(17,134,7,-199,10,35,4,4)
  for(const [k,values] of Object.entries(extra)){
    const src=base.attributes[k],old=src.array
    const array=new old.constructor(old.length+values.length)
    array.set(old);array.set(values,old.length)
    base.setAttribute(k,new T.BufferAttribute(array,src.itemSize,src.normalized))
  }
  const all=new Uint16Array(base.index.count+triangles.length)
  all.set(base.index.array)
  all.set(triangles,base.index.count)
  base.setIndex(new T.BufferAttribute(all,1))
}
