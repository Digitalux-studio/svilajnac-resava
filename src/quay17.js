import {parkBuilder15} from './parkBuilder15.js'
import {plateau14} from './elevation.js'
import {walls17,walks17} from './quaySite17.js'
import {start17,end17,station17,reach17,flow17,stops,width17} from './reach17.js'
const {hypot,cos,sin,abs,ceil,min,max,PI}=Math
// Independent zones let the renderer drop close detail on the next bend,
// with a continuous water surface through all five spans.
export function createQuay17(){
 const zones=[],n=9,w=(end17-start17)/n
 for(let i=0;i<n;i++){
   const r=start17+w*(i+.5),[x,z]=station17(r)
   zones.push(parkBuilder15('Resava · obala '+(i+1),{k:'obala'+i+'v17',x,z,radius:101}))
 }
 const zone=r=>zones[max(0,min(n-1,Math.floor((r-start17)/w)))]
 const by=(x,z)=>{
   let best=Infinity,b
   for(const p of zones){
     const c=p.root.userData,d=(x-c.x)**2+(z-c.z)**2
     if(d<best){best=d;b=p}
   }
   return b
 }
 let seed=47
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Formwork seams and runoff stains in the concrete coping.
 for(const [x,z,u,v,r]of walls17){
   const {quad,level}=zone(r),a=plateau14(x,z),b=plateau14(u,v),length=hypot(u-x,v-z)
   const dx=(u-x)/length,dz=(v-z)/length
   const p=(t,y,d)=>[x+(u-x)*t-dz*d,a+(b-a)*t+y,z+(v-z)*t+dx*d]
   const band=(lo,hi,d,c,t)=>quad([p(-.004,lo,d),p(1.004,lo,d),p(1.004,hi,d),p(-.004,hi,d)],c,t,.64,.98)
   level(0)
   for(let d of [-1,1]){
     band(-1.04,.91,d*.14,0xc4bfb0,2)
     band(.906,.993,d*.177,0xd9d6c9,2)
   }
   quad([p(-.004,.993,-.177),p(-.004,.993,.177),p(1.004,.993,.177),p(1.004,.993,-.177)],0xe4dec9,2)
   level(1)
   for(let d of [-.144,.144]){
     quad([p(0,-.38,d),p(.006,-.38,d),p(.006,.91,d),p(0,.91,d)],0x66675e)
     band(.838,.9,d,0x958f81,2)
     level(2)
     for(let j=0;j<3;j++){
       const t=random(),l=random()*.54
       quad([p(t,.81-l,d),p(t+.001,.81-l,d),p(t+.023,.84,d),p(t,.84,d)],0xa39a83,2,1,.69)
     }
     level(1)
   }
 }
 // Join the normals at each bend so there are no overlapping paving fans.
 for(const [f,width,natural]of walks17){
   let pts=[]
   for(let j=2;j<f.length;j+=2){
     let x=f[j-2],z=f[j-1],u=f[j]-x,v=f[j+1]-z
     const n=ceil(hypot(u,v)/(natural?1.8:1.24))
     for(let i=0;i<n;i++)pts.push([x+u*i/n,z+v*i/n])
   }
   pts.push(f.slice(-2))
   let prev
   for(let i=0;i<pts.length;i++){
     const [x,z]=pts[i],a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)]
     const norm=(u,v)=>{const l=hypot(u,v)||1;return [-v/l,u/l]}
     const [nx,nz]=norm(x-a[0],z-a[1]),[mx,mz]=norm(b[0]-x,b[1]-z)
     const t=1/(1+nx*mx+nz*mz),dx=(nx+mx)*t,dz=(nz+mz)*t
     const point=(d,y)=>{
        const X=x+d*dx,Z=z+d*dz
        return [X,plateau14(X,Z)+y,Z]
     }
     const h=natural?.038:.119,L=width*.5-(natural?random()*.18:.055)
     const row=[point(-L-.073,h-.184),point(-L-.073,h+.008),point(-L,h+.008),point(-L,h),point(0,h),point(L,h),point(L,h+.008),point(L+.073,h+.008),point(L+.073,h-.184)]
     if(prev){
       const {quad,level}=by(x,z)
       const strip=(a,b,c,k)=>quad([prev[a],prev[b],row[b],row[a]],c,k,.98,.98)
       level(0)
       if(natural){
         strip(3,5,0xc9bfa2,3)
         strip(0,3,0x938755,3);strip(5,8,0x938755,3)
       }else{
         strip(3,4,0x96958d,2);strip(4,5,0x96958d,2)
         strip(0,1,0xa4a398,2);strip(1,2,0xc4c1b2,2);strip(6,7,0xc4c1b2,2);strip(7,8,0xa4a398,2)
       }
     }
     prev=row
   }
 }
 // Wet limestone, shallow gravel bars and irregular clusters of sedge.
 const tones=[0xa29786,0x857e6b,0xb1afa1,0x7c7466,0xc2b8aa]
 function rock(r,d,h,size,tier){
   const [x,z]=station17(r,d),{quad,level}=zone(r)
   const c=tones[Math.floor(random()*5)],a=2*PI*random()
   const stone=(j,k)=>{
     const t=j*PI*.5+a+random()*.38,b=size*(k? .42+.26*random():.9+.26*random())
     return [x+cos(t)*b,h+size*(k? .24+.45*random():-1.04),z+sin(t)*b*.75]
   }
   const base=[0,1,2,3].map(j=>stone(j,0)),cap=[0,1,2,3].map(j=>stone(j,1))
   level(tier)
   quad(cap,c,4,.76,1)
   for(let i=0;i<4;i++)quad([base[i],base[(i+1)%4],cap[(i+1)%4],cap[i]],c,4,.42,.88)
 }
 for(let r=start17+21;r<end17-22;r+=.74+random()*1.15){
   const e=random()<.5?1:-1
   if(stops.some(v=>abs(v-r)<4))continue
   const dense=sin(r*.138+e*1.1)>.24
   const w=width17(r)
   if(dense||random()>.57){
     rock(r,e*(w+random()*.59),flow17(r)-.053,.14+random()*.33,random()<.25?0:1)
     if(dense)for(let j=0;j<3;j++)rock(r+random()*.72,e*(w-.28+random()*.73),flow17(r)-.03,.09+random()*.21,2)
   }
   for(let i=0;i<(dense?3:1);i++){
     const s=r+random()*1.61,d=e*(5.21+random()**2*7.5)
     const [x,z]=station17(s,d),hit=reach17(x,z)
     if(!hit||hit.b<.09)continue
     const y=plateau14(x,z)*(1-hit.b)+(flow17(s)-.34)*hit.b-.124
     const {quad,level}=zone(s)
     const h=.25+random()**2*.67,lush=random()>.39
     level(i===0?1:2)
     for(let j=0;j<5;j++){
       const t=2.4*j+random(),u=cos(t),v=sin(t),w=.05+.04*random(),l=h*(.76+random()*.55)
       const col=lush?0x91a152:0xbbad67
       quad([[x+v*w,y,z-u*w],[x-v*w,y,z+u*w],[x+.19*u,y+l,z+.19*v]],col,4,.32,1.18)
     }
   }
 }
 for(let site of [-707,-528,-357,-198,-36,52,132,216,352,496]){
   const {quad,level}=zone(site)
   for(let i=0;i<19;i++){
     const d=3.8*sin(i*2.37),r=site+d*.34+random()**2*2.26,h=flow17(r)
     const size=.098+.35*random()
     rock(r,d,h-.052,size,1)
     level(2)
     const p=(u,v)=>{const [x,z]=station17(r+u,d+v);return [x,h+.02,z]}
     quad([p(-.87,-.11),p(.07,-size),p(.11,-size+.075),p(-.71,-.087)],0xb6c4b7,4,.47,.95)
   }
 }
 return zones.map(b=>{
   b.finish('Kej · staze, niski zid, krečnjak i trave',false)
   return b.root
 })
}
