// Arc lengths in metres from the school bridge. Positive offsets lie
// on the school bank. Built from the paired shoreline data by survey17.cjs.
import course from './course17.json'
export const {axis,origin,stops}=course
const {min,max,abs,floor,hypot,sin}=Math
const grid=new Map(), segments=[]
const key=(i,j)=>i+j*256
const ease=(a,b,t)=>{t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)}
export const start17=-4*origin,end17=start17+(axis.length-1)*4
export const flow17=r=>-7.82+(r-min(8,max(-8,r)))*.00158
export const mix17=r=>ease(start17,stops[0]-18,r)*ease(end17,stops[4]+24,r)
export const width17=r=>4.32-.32*sin(.143*r)-.26*sin(.074*r+.32)-.13*sin(.422*r)
for(let i=0;i+1<axis.length;i++){
 const [x,z,l,h]=axis[i],[u,v,p,q]=axis[i+1],dx=u-x,dz=v-z
 const seg={x,z,l,h,dx,dz,a:p-l,b:q-h,t:1/(dx*dx+dz*dz),r:4*(i-origin)}
 segments.push(seg)
 for(let a=floor((min(x,u)-21)/32);a<=floor((max(x,u)+21)/32);a++)
 for(let b=floor((min(z,v)-21)/32);b<=floor((max(z,v)+21)/32);b++){
  const k=key(a,b)
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(seg)
 }
}
export const near17=(x,z)=>x>=-732&&x<181&&z>=-149&&z<854&&grid.has(key(floor(x/32),floor(z/32)))
export function station17(r,d=0){
 const n=min(axis.length-1,max(0,r*.25+origin)),i=min(axis.length-2,n|0),t=n-i
 const {x,z,dx,dz}=segments[i],prev=segments[max(0,i-1)],next=segments[min(i+1,segments.length-1)]
 const h=dx+prev.dx*(1-t)+next.dx*t,k=dz+prev.dz*(1-t)+next.dz*t,l=hypot(h,k)
 return [x+t*dx-d*k/l,z+t*dz+d*h/l,Math.atan2(-k,h)]
}
export function reach17(x,z){
 if(x< -731||x>178||z< -149||z>854)return null
 const list=grid.get(key(floor(x/32),floor(z/32)))
 if(!list)return null
 let best=21*21,s=null,f=0,sign=0
 for(let j=0;j<list.length;j++){
   const c=list[j],u=x-c.x,v=z-c.z,t=min(1,max(0,(u*c.dx+v*c.dz)*c.t))
   const h=u-t*c.dx,k=v-t*c.dz,m=h*h+k*k
   if(m<best){best=m;f=t;s=c;sign=v*c.dx-u*c.dz>0?1:-1}
 }
 if(!s)return null
 const d=Math.sqrt(best),w=sign>0?s.h+s.b*f:s.l+s.a*f,r=s.r+f*4
 return {r,d,w,sign,m:mix17(r),b:min(1,max(0,(w-d)/(w-5.05)))}
}
// Road decks and the two secondary footbridges retain the original grade.
export const spans=[[-646.73,-110.09,-682.49,-84.55,5.74], [93.82,776.99,119.4,757.9,5.56],
 [-289.9,114.63,-334.4,124.99,2.58],[-23.25,441.76,-32.36,476.35,1.026]]
export function span17(x,z){
 for(let i=0;i<spans.length;i++){
  const [a,b,c,d,w]=spans[i],u=c-a,v=d-b
  const t=((x-a)*u+(z-b)*v)/(u*u+v*v)
  if(t<-.035||t>1.035)continue
  const p=x-a-t*u,q=z-b-t*v
  if(p*p+q*q<w*w)return i<2?1:2
 }
 return 0
}
export function bed17(hit,base,offset){
 const {r,d,b,m}=hit
 const gravel=ease(4.74,5.14,d)*.105
 const surface=flow17(r)-.44+gravel+.085*sin(r*1.11+d*.63)*sin(d*1.61-.354*r)*ease(5,8,d)
 const t=b*m
 return (base+offset)*(1-t)+surface*t
}
