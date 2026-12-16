import {axis,origin,reach17,station17,span17,stops} from './reach17.js'
const {sin,cos,hypot,abs,atan2,max,min}=Math
export const walls17=[],quayBlocks17=[],walks17=[]
const edge=(r,sign)=>{
 const i=origin+r/4,j=Math.floor(i),k=sign<0?2:3
 return axis[j][k]+(axis[j+1][k]-axis[j][k])*(i-j)
}
// Place flood protection on the town bank alone. Gaps occur at the bridges.
for(const [a,b] of [[-267,-12],[13,161],[193,244]]){
 const n=Math.ceil((b-a)/3.15)
 let prev
 for(let i=0;i<=n;i++){
  const r=a+(b-a)*i/n,d=edge(r,-1)
  const [x,z]=station17(r,-d-.12)
  if(i){
    const [u,v]=prev,L=hypot(x-u,z-v)
    walls17.push([u,v,x,z,r])
    quayBlocks17.push([(x+u)*.5,(z+v)*.5,L+.025,.31,1,atan2(v-z,x-u)])
  }
  prev=[x,z]
 }
}
const dist=(x,z,f)=>{
 let best=Infinity
 for(let j=2;j<f.length;j+=2){
   const a=f[j-2],b=f[j-1],h=f[j]-a,k=f[j+1]-b
   const t=min(1,max(0,((x-a)*h+(z-b)*k)/(h*h+k*k||1)))
   best=min(best,(x-a-t*h)**2+(z-b-t*k)**2)
 }
 return Math.sqrt(best)
}
export function prepareQuay17(data){
 const paths=[1455497350,1455497349,1455497351].map(id=>data.roads.find(p=>p[5]===id)[3])
 // Keep the short final connection outside the long bridge ramp.
 const p=paths[0]
 const rampTurn=[-174.35,354.74,-179.17,361.93,-183.62,367.04,-187.41,371.69,-188.87,373.63,-186.54,374.63]
 // Map and mesh must meet Aleja at the foot of the ramp, outside its rail.
 p.splice(-2,2,...rampTurn)
 walks17.push([p,1.94,0],[paths[1].slice(2),1.92,0],[paths[2],1.91,0])
 // A worn strip along the other crest, near the apartment buildings.
 // Leave the frontage road and the paved sections alone.
 for(const [start,end,side] of [[-851,-305,1],[-265,-18,-1],[188,522,1],[206,514,-1]]){
   const f=[]
   for(let r=start;r<=end;r+=4)f.push(...station17(r,side*(edge(r,side)+1.61)).slice(0,2))
   walks17.push([f,1.26,1])
 }
 for(const p of data.props){
   const [x,z,,k]=p
   if(k==='rail'&&span17(x,z)===2)p[3]='removed'
   if(k==='bench'||k==='lantern'){
    if(x< -730||x>170||z< -148||z>846)continue
    if(walks17.some(([f,w])=>dist(x,z,f)<w*.5+.39))p[3]='removed'
   }
 }
 for(const p of data.plants){
   const [x,z,h,k]=p
   if(!h||x< -730||x>170||z< -148||z>846)continue
   const hit=reach17(x,z)
   if(hit&&hit.b>.008||walks17.some(([f,w])=>dist(x,z,f)<w*.5+(k<3?.45:.15)))p[2]=0
 }
 // Group low river willows on the bends. Keep the sight lines from both decks open.
 let seed=771773,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let r=-895;r<565;r+=7+10*rand()){
   if(stops.some(s=>abs(s-r)<10))continue
   const sign=rand()>.5?1:-1
   const thick=r< -318||r>219||r< -79&&r> -180
   for(let j=0;j<(thick?4:2);j++){
     const s=r+(rand()-.5)*6,d=sign*(5.51+rand()*1.55)
     const [x,z]=station17(s,d)
     data.plants.push([x,z,(.68+1.4*rand())*(thick?1.25:.78),3,'round'])
   }
   if(thick&&rand()<.51){
     const [x,z]=station17(r,sign*(6.1+rand()*1.2))
     data.plants.push([x,z,3.2+rand()*2.8,0,'round'])
   }
 }
 // Keep seating in short groups, behind the path on the side away from the river.
 for(let i=0;i<3;i++){
   const f=walks17[i][0]
   for(let j=i===0?4:2;j<f.length-(i===0?8:0);j+=2){
    const a=f[j-2],b=f[j-1],u=f[j]-a,v=f[j+1]-b,l=hypot(u,v)
    if(l<16)continue
    const e=i===1?-1:1
    for(let k=0;k<2;k++){
      const t=k?.37:.54
      const x=a+t*u-e*v*1.78/l,z=b+t*v+e*u*1.78/l
      if(data.props.some(o=>o[3]!=='removed'&&hypot(o[0]-x,o[1]-z)<(k?2.5:7))||data.plants.some(p=>p[2]>2&&hypot(p[0]-x,p[1]-z)<1.3))continue
      if(i===0&&j>=10)continue
      data.props.push([x,z,atan2(-v,u)+(e>0?Math.PI:0),k?'bench':'lantern',k?2.12:1,''])
    }
   }
 }
}
