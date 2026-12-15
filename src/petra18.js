// Chainage in metres along the southeast one-way. Project across the road to
// the opposing lane instead of assuming equal samples or a constant divider.
const {sin,cos,abs,min,max,hypot,atan2,PI}=Math
export const rings18=[[-830.26,163.65,7.45],[66.71,800.17,7.37]]
export const yield18=[
 [[-838.91,143.79,-3.01],[-805,165.2,1.88],[-845.31,170.16,-.87]],
 [[38.70,797.68,-2.16],[73.96,817.39,.72],[77.31,779.34,1.929]]]
export const route18=[],divider18=[],poles18=[],roadBlocks18=[]
export const island18=(x,z)=>rings18.some(([u,v,r])=>hypot(u-x,v-z)<r+1.2)
export function point18(s){
 let a=0,b=route18.length-1
 while(a+1<b){let i=(a+b)>>1;if(route18[i].s<=s)a=i;else b=i}
 const p=route18[a],q=route18[b],k=min(1,max(0,(s-p.s)/(q.s-p.s)))
 const lerp=f=>p[f]+(q[f]-p[f])*k
 const x=lerp('x'),z=lerp('z'),left=lerp('left'),top=lerp('top')
 let w=hypot(x-left,z-top),dx=(z-top)/w,dz=(left-x)/w
 return {s,x:(x+left)/2,z:(z+top)/2,w,a:atan2(-dz,dx),dx,dz}
}
export const step18=({x,z,dx,dz},u=0,v=0)=>[x+dx*u-dz*v,z+dz*u+dx*v]
export function arrangePetra18(data){
 const street=[[],[]]
 for(const [n,,,f,,,one] of data.roads){
   if(n!=='Kralja Petra prvog'||!one||f[0]<-826)continue
   for(let i=0;i<f.length-2;i+=2){
     const [x,z,u,v]=f.slice(i,i+4)
     street[+(u<x)].push({x,z,u,v,l:hypot(u-x,v-z)})
   }
 }
 const [out,back]=street
 const closest=(x,z,edges)=>{
   let best=Infinity,left,top
   for(let p of edges){
     let dx=p.u-p.x,dz=p.v-p.z,t=min(1,max(0,((x-p.x)*dx+(z-p.z)*dz)/(p.l*p.l)))
     let u=p.x+t*dx,v=p.z+t*dz,d=(u-x)**2+(v-z)**2
     if(d<best){best=d;left=u;top=v}
   }
   return {left,top,d:Math.sqrt(best)}
 }
 let s=0
 for(let r of out.sort((p,q)=>p.x-q.x)){
   const n=Math.ceil(r.l/2)
   for(let j=0;j<n;j++){
     let x=r.x+(r.u-r.x)*j/n,z=r.z+(r.v-r.z)*j/n
     route18.push({x,z,s:s+r.l*j/n,...closest(x,z,back)})
   }
   s+=r.l
 }
 const last=out.at(-1)
 route18.push({x:last.u,z:last.v,s,...closest(last.u,last.v,back)})
 // Centreline headings at a vertex use a common, centred tangent.
 for(let i=0;i<route18.length;i++){
   let p=route18[i],a=route18[max(0,i-3)],b=route18[min(route18.length-1,i+3)]
   let len=hypot(b.z-a.z,b.x-a.x)
   let q=closest(p.x+p.d*(b.z-a.z)/len,p.z-p.d*(b.x-a.x)/len,back)
   p.left=q.left;p.top=q.top
 }
 const gaps=[[-779,186,5.4],[-666,217,5],[-581,225,5],[-518,240,6.8],[-473.3,259,7.7],[-405,305,5.1],[-269.5,495,7.4],[-157.5,548,6],[-59.5,625,6.8],[-13,710,5.3]]
 for(let [x,z]of data.zebra)if(x>=-800&&x<55&&min(closest(x,z,out).d,closest(x,z,back).d)<2.9)gaps.push([x,z,5.55])
 let part
 for(let i=10;i<s-8;i+=.5){
   let p=point18(i)
   if(gaps.some(([x,z,g])=>hypot(p.x-x,p.z-z)<g)){part=null;continue}
   if(!part){part=[i,i];divider18.push(part)}
   part[1]=i
 }
 for(let i=divider18.length-1;i>=0;i--)if(divider18[i][1]-divider18[i][0]<4)divider18.splice(i,1)
 for(const [a,b] of divider18){
   for(let i=0,n=Math.round((b-a)/35);i<n;i++){
     let s=a+(b-a)*(i+.5)/n,p=point18(s)
     poles18.push(p)
     roadBlocks18.push([p.x,p.z,.17,.17,6.2])
   }
 }
 for(const [x,z] of yield18.flat())roadBlocks18.push([x,z,.075,.075,2.68])
 for(const [x,z]of rings18)roadBlocks18.push([x,z,.24,.24,8])
 for(const o of data.props){
   const [x,z,,k]=o
   if(x< -855||x>108||z<118||z>830)continue
   if((k==='lamp'&&(island18(x,z)||min(closest(x,z,out).d,closest(x,z,back).d)<4.86))||
      (k==='wall'&&((x===-503.453&&z===234.586)||(x===-440.457&&z===292.623))))o[3]='removed'
 }
 for(let p of data.plants)if(island18(...p)||[-843.81,-826.32,-834.87].includes(p[0])&&p[1]>181&&p[1]<195)p[2]=0
 const parked=data.parked.find(p=>p[0]===46.29&&p[1]===787.94)
 if(parked)parked.splice(0,3,46.2,768.6,1.05)
 for(let p of data.parked){
   if(p[0]===-834.86&&p[1]===169.95)p.splice(0,3,-791,164,-.519)
   if(p[0]===-2.29&&p[1]===750.11)p.splice(0,3,-10.8,745.62,2.041)
   if(p[0]===78.28&&p[1]===779.93)p.splice(0,3,51.1,765.17,1.05)
 }
 data.parked.push([-36.66,785.04,.47],[-33.80,783.59,.47],[-27.86,780.26,.47],[-25.02,778.83,.47],[-19.8,776.31,2.041],[-12.7,772.68,2.041],[-5.57,769.06,2.041])
 data.plants.push([-40.22,786.8,11.8,2],[-9.8,781.95,12.4,2])
 for(let p of data.plants)if(p[0]===-.58&&p[1]===755.63||p[0]===-807.18&&p[1]===163.32)p[2]=0
 data.plants.push([66,753,13,2],[76,751,14,2],[79,757,12,2])
 // Clip the corner to the sidewalk before the lot grid and colliders are built.
 const corner=data.buildings.find(b=>b[0]===397475612)
 corner[5]=3;corner[3]=[86.7,795.1,86.53,806.75,93.49,812.8,103.85,802.71,93.4,784.6,89.8,789.8]
}
