// Independent facade elements are already contiguous inside each merged mesh.
// During a collapse, move the existing panes and ledges as rigid pieces.
// No draw-call split, new material, or persistent physics body is required.
import {Vector3,Quaternion,Matrix4} from 'three'
import {ground} from './layout.js'
const {max,min,hypot,sqrt}=Math
const clamp=f=>min(1,max(0,f))
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
const axis=new Vector3(),turn=new Quaternion(),origin=new Vector3(),matrix=new Matrix4()
function direction(a,hit){
 let u=hit.x-a.x,v=hit.z-a.z,n=hypot(u,v)
 if(n<.06){u=Math.sin(a.a+.47);v=Math.cos(a.a+.47);n=1}
 return [u/n,v/n]
}
function section(node,a,p){
 const g=node.geometry
 if(!g?.userData.joints27||!node.isMesh)return
 const attr=g.attributes.position,src=attr.array
 const cuts=g.userData.joints27,n=cuts.length
 const phases=new Float32Array(n*4)
 const target=node.worldToLocal(new Vector3(p.x,ground(p.x,p.z)+p.y,p.z))
 const radius=max(2.4,min(12,.48*a.h))
 for(let j=0,start=0;j<n;start=cuts[j++]){
   const end=cuts[j]
   let x=0,y=0,z=0
   for(let i=start;i<end;i+=3){x+=src[i];y+=src[i+1];z+=src[i+2]}
   const inv=3/(end-start)
   x=x*inv-target.x;y=y*inv-target.y;z=z*inv-target.z
   const d=sqrt(x*x+y*y+z*z),f=clamp(1-d/radius),k=1/(d+.35)
   const phase=clamp(.24+.017*d-.44*f)
   phases[4*j]=phase
   phases[4*j+1]=(x*k*f*2.29+(j*17%23-11)*.044)*min(1,radius*.28)
   phases[4*j+2]=(z*k*f*2.29+(j*19%21-10)*.045)*min(1,radius*.28)
   phases[4*j+3]=(.07+(j*7%11)*.025+f*.8)*min(5.7,a.h*.36)
 }
 return {cuts,phases,attr,src:src.slice()}
}
function shear({cuts,phases,attr,src},t){
 const out=attr.array
 for(let j=0,start=0;j<cuts.length;start=cuts[j++]){
   const end=cuts[j],k=j*4,delay=phases[k]
   if(t<=delay)continue
   const d=smooth((t-delay)*1.67),dx=d*phases[k+1],dz=d*phases[k+2],dy=d*d*phases[k+3]
   for(let i=start;i<end;i+=3){
     out[i]=src[i]+dx
     out[i+1]=src[i+1]-dy
     out[i+2]=src[i+2]+dz
   }
 }
 attr.needsUpdate=true
}
function resetSections(old){
 if(old.sections){
   for(const {attr,src} of old.sections){attr.array.set(src);attr.needsUpdate=true}
   old.sections=null
 }
}
export function tip27(part,a,hit,f){
 const {node}=part
 const old=part.saved??={p:node.position.clone(),q:node.quaternion.clone(),s:node.scale.clone(),visible:node.visible}
 if(f>=1){
   node.visible=false;node.userData.gone27=true
   node.scale.y=.001*old.s.y;resetSections(old)
 }else{
   if(!old.axis){
     node.updateWorldMatrix(true,true)
     const [u,v]=direction(a,hit)
     const parent=node.parent
     matrix.copy(parent?.matrixWorld||new Matrix4()).invert()
     old.axis=new Vector3(v,0,-u).transformDirection(matrix)
     old.center=new Vector3(a.x,ground(a.x,a.z),a.z).applyMatrix4(matrix)
     old.sections=[]
     if(!a.kind){
       node.traverse(m=>{const s=section(m,a,hit);if(s)old.sections.push(s)})
     }
   }
   const t=sqrt(f)
   const angle=(a.kind===2?.36:a.kind===1?.62:.23)*smooth(t*1.25)
   turn.setFromAxisAngle(axis.copy(old.axis),angle)
   node.quaternion.multiplyQuaternions(turn,old.q)
   const delta=origin.copy(old.p).sub(old.center).applyQuaternion(turn)
   node.position.copy(old.center).add(delta)
   if(a.kind===2){
     node.position.y+=.39*(4*t*(1-t))-.31*f
     node.scale.y=old.s.y*(1-.49*f)
   }else{
     // Drop floors below the ground progressively rather than scaling every
     // window to a thin line. The impact side fails first.
     node.position.y-=f*(a.h+min(4.3,max(a.w,a.d)*.14)+.51)
     node.scale.y=old.s.y*(1-.051*f)
   }
   for(const s of old.sections)shear(s,t)
 }
 node.updateMatrix();node.matrixWorldNeedsUpdate=true
}
export function restore27(node,old){
 node.position.copy(old.p);node.scale.copy(old.s);node.quaternion.copy(old.q)
 node.visible=old.visible;node.userData.gone27=false
 resetSections(old)
 node.updateMatrix();node.matrixWorldNeedsUpdate=true
}

// Walls, shop windows, copings and tiles in a street batch use independent
// quads/triangles. Keep every pane rigid, even when one end of the house
// starts falling before the other. Only allocate on a visible collapse.
function panels27(part,a,hit,src,m,u,v){
 const g=part.node.geometry
 if(!g.userData.panels27||!g.index||src.length>42000)return null
 const index=g.index.array,start=part.start/3,end=start+src.length/3
 let lo=0,hi=index.length/3
 while(lo<hi){
   const k=(lo+hi)>>>1
   if(index[k*3]<start)lo=k+1
   else hi=k
 }
 const plates=new Float32Array(Math.ceil(src.length/9)*10)
 let offset=0,next=start
 const size=max(3,hypot(a.w,a.d)),radius=max(2.8,min(6.5,size*.32))
 const hx=hit.x-m[12],hy=hit.y+ground(hit.x,hit.z)-m[13],hz=hit.z-m[14]
 for(let i=lo*3;next<end;){
   if(index[i]!==next||index[i+1]!==next+1||index[i+2]!==next+2)return null
   const quad=index[i+3]===next&&index[i+4]===next+2&&index[i+5]===next+3
   const len=quad?4:3,j=(next-start)*3
   let x=0,y=0,z=0
   for(let k=j;k<j+len*3;k+=3){x+=src[k];y+=src[k+1];z+=src[k+2]}
   x/=len;y/=len;z/=len
   const dx=x-hx,dy=y-hy,dz=z-hz,dist=sqrt(dx*dx+dy*dy+dz*dz)
   const impulse=1-smooth(dist/radius)
   const seed=(Math.imul(j+53,1597334677)>>>8)/16777216
   const wide=(src[j]-src[j+6])**2+(src[j+1]-src[j+7])**2+(src[j+2]-src[j+8])**2>17
   // A full wall gives way inward, leaving trim and railings exposed as
   // separate rigid pieces. Small panels nearest the contact kick out.
   const move=1/max(.7,dist),e=(seed-.5)*(wide?.17:.84)
   const shove=wide?-.39:.24+impulse*1.34
   plates[offset++]=j+len*3
   plates[offset++]=x;plates[offset++]=y;plates[offset++]=z
   plates[offset++]=min(.39,dist*.49/size)+seed*.047
   plates[offset++]=(wide?-.092:.14)+(.24+impulse)*e
   plates[offset++]=impulse*dx*move*2.26+u*shove+e*v
   plates[offset++]=impulse*(.16+.23*seed)
   plates[offset++]=impulse*dz*move*2.26+v*shove-e*u
   plates[offset++]=(wide?1.24:1.06)+.09*seed+.19*impulse
   next+=len;i+=quad?6:3
 }
 return plates.subarray(0,offset)
}
// Link small coplanar details of the original mesh once. Large faces are
// shared by several bays and keep the staggered collapse of the shell.
function attach(part,src,m,drivers){
 const plates=part.panels,links=[]
 let count=0
 for(let k=0,i=0;k<plates.length;i=plates[k],k+=10){
   const x=plates[k+1]+m[12],y=plates[k+2]+m[13],z=plates[k+3]+m[14]
   const width=(src[i]-src[i+6])**2+(src[i+1]-src[i+7])**2+(src[i+2]-src[i+8])**2
   if(width>11.56)continue
   let best=Infinity
   for(const b of drivers){
     const dx=x-b.x,dy=y-b.y,dz=z-b.z
     const along=dx*b.u+dz*b.v,depth=dz*b.u-dx*b.v
     if(Math.abs(depth)>.467||Math.abs(dy)>b.h*.78+.283||Math.abs(along)>b.w*.731+.223)continue
     const d=along*along+dy*dy+depth*depth*4
     if(d>=best)continue
     best=d;links[k/10]=b.delta.elements
   }
   if(best<Infinity)count++
 }
 part.attachments={links,count}
}
function dropPanels(plates,t,src,out,base,start,u,v,height,m,links){
 for(let k=0,i=0;k<plates.length;k+=10){
   const end=plates[k],x=plates[k+1],y=plates[k+2],z=plates[k+3],lag=plates[k+4]
   const b=links?.[k/10]
   if(b){
     const sink=smooth((t-.797)/.203)*height
     for(;i<end;i+=3){
       const X=src[i]+m[12],Y=src[i+1]+m[13],Z=src[i+2]+m[14]
       out[start+i]=b[0]*X+b[4]*Y+b[8]*Z+b[12]-m[12]
       out[start+i+1]=b[1]*X+b[5]*Y+b[9]*Z+b[13]-m[13]-sink
       out[start+i+2]=b[2]*X+b[6]*Y+b[10]*Z+b[14]-m[14]
     }
     continue
   }
   const q=max(0,(t-lag)/(1-lag))
   if(!q){i=end;continue}
   const sweep=smooth(q*1.84),arc=q*(1-q)*4
   const angle=plates[k+5]*arc+.14*q,cos=Math.cos(angle),sin=Math.sin(angle)
   const fall=height*q*q*plates[k+9]
   const kick=(y-base)*.11*sweep
   const ox=u*kick+sweep*plates[k+6],oy=arc*plates[k+7]-fall,oz=v*kick+sweep*plates[k+8]
   for(;i<end;i+=3){
     const h=src[i+1]-y,along=(src[i]-x)*u+(src[i+2]-z)*v
     const shift=(cos-1)*along+sin*h
     out[start+i]=src[i]+shift*u+ox
     out[start+i+1]=y+cos*h-sin*along+oy
     out[start+i+2]=src[i+2]+shift*v+oz
   }
 }
}

export function buckle27(part,a,hit,f,src,out,drivers){
 const {node,start}=part
 const m=node.matrixWorld.elements
 const base=part.base??=ground(a.x,a.z)-m[13]
 const [u,v]=direction(a,hit),t=sqrt(f)
 const height=a.h+min(3.64,a.h*.27)+.64
 if(!part.delay&&!part.panels)part.panels=panels27(part,a,hit,src,m,u,v)
 if(part.panels){
   if(drivers?.length&&!part.attachments)attach(part,src,m,drivers)
   return dropPanels(part.panels,t,src,out,base,start,u,v,height,m,part.attachments?.links)
 }
 if(!part.delay){
   // One weight per vertex. All streams use world X/Z and the same point.
   part.delay=new Float32Array(src.length/3)
   const r=.64/max(3,hypot(a.w,a.d)*.89)
   for(let i=0;i<src.length;i+=3){
     const dx=src[i]+m[12]-hit.x,dz=src[i+2]+m[14]-hit.z
     part.delay[i/3]=min(.39,sqrt(dx*dx+dz*dz)*r)
   }
 }
 for(let i=0;i<src.length;i+=3){
   const lag=part.delay[i/3]
   const d=max(0,(t-lag*.92)/(1-lag)),drop=d*d
   const Y=src[i+1]-base
   const tilt=Y*.17*smooth(t*1.5)+.15*drop
   out[start+i]=src[i]+tilt*u
   out[start+i+1]=base+max(-.73,Y-drop*height)
   out[start+i+2]=src[i+2]+tilt*v
 }
}
