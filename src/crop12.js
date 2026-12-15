// Wheel marks are sparse in world coordinates. Keep only a small moving
// RGBA8 window on the GPU. An 8 m page matches the agricultural raster.
// There is no texture upload at rest or while travelling through town.
import * as T from 'three'
import {gunzipSync} from 'fflate'
import packed from '../assets/crops11.bin'
export const fieldCodes12=gunzipSync(packed)
const W=1104,H=880
if(fieldCodes12.length!==W*H)throw Error('Neispravan raspored useva')
const pages=new Map(),N=256,B=32,count=8
export const cropTiles12=new Set()
const data=new Uint8Array(N*N*4)
const marks=new T.DataTexture(data,N,N,T.RGBAFormat)
marks.minFilter=marks.magFilter=T.LinearFilter
marks.generateMipmaps=false
marks.needsUpdate=true
const origin=new T.Vector3(1e6,1e6,0)
export const cropActor12=new T.Vector4(1e6,1e6,0,0)
const back=new T.Vector3(1e6,1e6,0)
const breeze={value:0}
export const cropUniforms12={
  tread12:{value:marks},area12:{value:origin},walker12:{value:cropActor12},
  wake12:{value:back},air12:breeze
}
const index=(x,z)=>x>=-528&&z>=-544&&x<576&&z<336?(z+544)*W+x+528:-1
function shift(x,z){
  origin.set(8*(x-4),8*(z-4),0)
  data.fill(0)
  for(let v=0;v<count;v++)for(let u=0;u<count;u++){
    const page=pages.get(index(x-4+u,z-4+v))
    if(!page)continue
    for(let k=0;k<B;k++)data.set(page.subarray(k*128,k*128+128),4*((v*B+k)*N+u*B))
    origin.z=1
  }
  if(origin.z)marks.needsUpdate=true
}
let player,vehicle,lastX,lastZ,lastAngle,active=false,stepped=false
const {floor,cos,sin,abs,min,max,hypot}=Math
function stamp(x,z,a,direction){
  const c=cos(a),s=sin(a)
  const px=floor(x/8),pz=floor(z/8)
  const dx=x-px*8,dz=z-pz*8
  let changed=false
  for(let j=dz<3?-1:0;j<=(dz>5?1:0);j++)for(let i=dx<3?-1:0;i<=(dx>5?1:0);i++){
    const tx=px+i,tz=pz+j,key=index(tx,tz)
    const code=fieldCodes12[key]
    if(!code||code>96)continue // keep mature fruit trees upright
    const X=x-tx*8,Z=z-tz*8
    let page=pages.get(key)
    const u0=max(0,floor(4*(X-2.8))),u1=min(B,Math.ceil(4*(X+2.8)))
    const v0=max(0,floor(4*(Z-2.8))),v1=min(B,Math.ceil(4*(Z+2.8)))
    const dest=4*((tz*8-origin.y)*4*N+(tx*8-origin.x)*4)
    for(let v=v0;v<v1;v++)for(let u=u0;u<u1;u++){
      const h=(u+.5)*.25-X,k=(v+.5)*.25-Z
      const across=abs(c*h-s*k),along=abs(s*h+c*k)
      if(across>1.24||along>2.32)continue
      const tire=min(1,max(0,(.325-abs(across-.775))*5.5))*min(1,max(0,(.58-abs(along-1.31))*3))
      const cover=min(1,(1.24-across)*3.5)*min(1,(2.32-along)*2.7)
      const crush=Math.round(255*min(1,.812*cover+.22*tire)),track=Math.round(255*tire)
      if(crush<=0)continue
      if(!page){
        if(pages.size>=384)pages.delete(pages.keys().next().value)
        page=new Uint8Array(B*B*4)
        pages.set(key,page)
      }
      const pos=(v*B+u)*4,d=dest+(v*N+u)*4
      if(crush>=page[pos+2]){
        // Premultiply by pressure so bilinear sampling tapers into empty grass.
        data[d]=page[pos]=Math.round(crush*(.5-.5*direction*s))
        data[d+1]=page[pos+1]=Math.round(crush*(.5-.5*direction*c))
        data[d+2]=page[pos+2]=crush
        changed=true
      }
      if(track>page[pos+3]){data[d+3]=page[pos+3]=track;changed=true}
    }
  }
  return changed
}
function byField(x,z){
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)
    if(fieldCodes12[index(x+a,z+b)])return true
  return false
}
export function updateCrops12(g,dt,time,quality){
  breeze.value=time
  const p=g.driving||g.p,x=p.x,z=p.z,car=g.driving||null
  if(player!==g.p){
    pages.clear();origin.set(1e6,1e6,0)
    if(active){cropActor12.z=0;for(const sync of cropTiles12)sync()}
    player=g.p;active=false
  }
  const tx=floor(x/8),tz=floor(z/8)
  if(!byField(tx,tz)){
    if(active){
      active=false;cropActor12.z=0;origin.z=0
      for(const sync of cropTiles12)sync()
    }
    return
  }
  const jump=!active||car!==vehicle||hypot(x-lastX,z-lastZ)>6
  if(!active||abs(x-origin.x-32)>12||abs(z-origin.y-32)>12)shift(tx,tz)
  cropActor12.set(x,z,car?2:1,quality===0?9:13)
  for(const sync of cropTiles12)sync()
  if(jump){
    lastX=x;lastZ=z;lastAngle=p.angle
    back.set(x,z,0);stepped=false
  }
  if(car){
    const len=hypot(x-lastX,z-lastZ)
    let yaw=p.angle-lastAngle
    if(abs(yaw)>Math.PI)yaw=Math.atan2(sin(yaw),cos(yaw))
    if(!stepped||len>.09||abs(yaw)>.04){
      const n=max(1,Math.ceil((len+abs(yaw)*2)/.28))
      let dirty=false
      for(let k=1;k<=n;k++){
        const t=k/n
        if(stamp(lastX+(x-lastX)*t,lastZ+(z-lastZ)*t,lastAngle+yaw*t,car.speed<0?-1:1))dirty=true
      }
      if(dirty){origin.z=1;marks.needsUpdate=true}
      stepped=true
      lastX=x;lastZ=z;lastAngle=p.angle
    }
  }else{
    // Short spring tail behind a walker. Stalks stand up again as it passes.
    const r=1-Math.exp(-max(0,dt)*4.6)
    back.x+=(x-back.x)*r;back.y+=(z-back.y)*r
    back.z=1-min(1,max(0,(g.lift||0)*.74))
    lastX=x;lastZ=z
  }
  vehicle=car;active=true
}
