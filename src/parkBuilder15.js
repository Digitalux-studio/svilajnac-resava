import * as T from 'three'
import {ground} from './layout.js'

const {sin,cos,hypot,atan2,PI}=Math
export function world([x,z,a],u,v){return [x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]}
export function solid(origin,x,z,w,d,h,turn=0){return [...world(origin,x,z),w,d,h,origin[2]+turn]}
// Painted weathering, timber, irregular pale limestone and compacted soil.
let cached
function palette(){
 if(cached)return cached
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 let seed=214
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 g.fillStyle='#fff';g.fillRect(0,0,512,512)
 const p=g.createImageData(512,512),pixels=p.data,sites=[]
 for(let iz=0;iz<8;iz++)for(let ix=0;ix<8;ix++)sites.push([ix+rnd(),iz+rnd(),rnd()])
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i+=4){
   let r,g,b,u=2*(x%256),v=2*(y%256),jitter=(rnd()+rnd()-1)*19
   if(x<256&&y<256){
     let a=u/64,bv=v/64,A=a|0,B=bv|0,min=8,next=8,l=0
     for(let step=-1;step<=1;step++)for(let col=-1;col<=1;col++){
       const j=(A+col)&7,k=(B+step)&7,site=sites[k*8+j]
       let d=(site[0]-j+A+col-a)**2+(site[1]-k+B+step-bv)**2
       if(d<min){next=min;min=d;l=site[2]}else if(d<next)next=d
     }
     const slot=(next-min)/(.08+min**.5)
     r=184+39*l+jitter*1.63-104*Math.max(0,1-slot*12)+7*sin(a*7+bv*6)+2*sin(a*33-bv*62)
     g=r-9;b=r-21
   }else if(y<256){
     let cast=232+jitter*.63+8*sin(v/12+sin(u/44)*.87)+15*cos(v/2+sin(u/112))+6*cos(v*.47+sin(v))
     r=cast;g=cast;b=cast
   }else if(x<256){
     const fade=Math.exp(-v/86),stain=Math.max(0,sin(u/15)+.7*cos(u/7)+.36*cos(u/3))
     r=244+jitter*.56-12*fade*stain-23*Math.exp((v-512)*.021)-9*sin(u/87+v/97)
     g=r-2;b=r-5
   }else{
     r=166+14*cos(v*.11+u*.05)*cos(u*.067)+jitter*1.4+9*cos(u+v)
     g=r-23;b=r-47
   }
   pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255
 }
 g.putImageData(p,0,0)
 g.fillStyle='#ffffff';g.fillRect(493,493,19,19)
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return cached=tex
}

export function parkBuilder15(name,metadata){
 const root=new T.Group(),map=palette()
 root.name=name
 root.userData=metadata
 let pos=[],uv=[],col=[],ids=[[],[],[]],level=0,frame=[0,0,0],y0=0
 let lots27=[],owner
 function section27(key){
   if(pos.length&&lots27[lots27.length-1]!==pos.length)lots27.push(owner,pos.length)
   owner=key
 }
 const cc=new T.Color()
 function finish(label,casts){
   const geo=new T.BufferGeometry(),stops=[]
   for(let [name,v,k] of [['position',pos,3],['color',col,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(v,k))
   let total=0
   for(const a of ids)stops.push(total+=a.length)
   geo.userData.stops=stops
   if(lots27.length||owner!=null){section27();geo.userData.lots27=lots27;lots27=[]}
   geo.setIndex(ids.flat());geo.computeVertexNormals();geo.computeBoundingSphere()
   let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.86,side:T.DoubleSide}))
   mesh.name=label;mesh.castShadow=casts;mesh.receiveShadow=true;root.add(mesh)
   pos=[];uv=[];col=[];ids=[[],[],[]];level=0
 }
 function quad(P,paint,t=4,shade=.93,top=1){
   let n=pos.length/3
   cc.set(paint)
   for(let i=0;i<P.length;i++){
     const [x,y,z]=P[i],w=i>1?top:shade
     pos.push(x,y,z);col.push(cc.r*w,cc.g*w,cc.b*w)
     if(t===4)uv.push(.985,.013)
     else uv.push((t%2+([1,2].includes(i)?.996:.004))*.5,1-((t>>1)+(i>1?.004:.996))*.5)
   }
   ids[level].push(n,n+1,n+2)
   if(P.length===4)ids[level].push(n,n+2,n+3)
 }
 function point(x,y,z){const [a,b]=world(frame,x,z);return [a,y0+y,b]}
 function at(origin,x=0,z=0,turn=0){
   const [u,v]=world(origin,x,z);frame=[u,v,origin[2]+turn];y0=ground(u,v)
 }
 function slab(x,z,y,w,d,h,paint,t=4,slope=0){
   const u=x-w/2,v=z-d/2,U=u+w,V=v+d
   const a=point(u,y,v),b=point(U,y,v),c=point(U,y,V),e=point(u,y,V)
   const A=point(u,y+h+slope,v),B=point(U,y+h+slope,v),C=point(U,y+h,V),E=point(u,y+h,V)
   quad([a,b,B,A],paint,t,.69);quad([e,c,C,E],paint,t,.69)
   quad([a,e,E,A],paint,t,.71);quad([b,c,C,B],paint,t,.71)
   quad([A,B,C,E],paint,t)
   if(y>.21)quad([a,b,c,e],paint,4,.59,.61)
 }
 function bar(a,b,r,paint,n=6){
   const [x,y,z]=a,h=b[0]-x,k=b[1]-y,l=b[2]-z,m=hypot(h,l)||1,q=hypot(h,k,l)
   if(q<.0001)return
   const u=l||h?l/m:1,w=-h/m
   const p=(base,j)=>{const c=cos(j)*r,s=sin(j)*r/q
     return point(base[0]+u*c-w*k*s,base[1]+(w*h-u*l)*s,base[2]+w*c+u*k*s)}
   for(let i=0;i<n;i++){
     let t=2*PI*i/n,v=2*PI*(i+1)/n
     quad([p(a,t),p(b,t),p(b,v),p(a,v)],paint)
   }
 }
 function floorPoint(x,z,y){const [u,v]=world(frame,x,z);return [u,ground(u,v)+y,v]}
 function paving(x,z,w,d,y,paint,t=0){
   quad([floorPoint(x,z,y),floorPoint(x+w,z,y),floorPoint(x+w,z+d,y),floorPoint(x,z+d,y)],paint,t,.99,1)
 }
 function curb(x,z,w,d,h){
   const a=floorPoint(x,z,-.025),b=floorPoint(x+w,z+d,-.025)
   quad([a,b,floorPoint(x+w,z+d,h),floorPoint(x,z,h)],0xa09483,2,.58,1)
 }
 return {root,section27,at,point,slab,bar,paving,floorPoint,curb,quad,finish,level:n=>{level=n}}
}
