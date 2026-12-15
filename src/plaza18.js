// Extension above the occupied ground floor of Kralja Petra I 68.
// Both pre-existing door positions remain under a cantilever, with no posts.
import * as T from 'three'
import {data,ground} from './layout.js'
import {parkBuilder15} from './parkBuilder15.js'

function reflections(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=128
 const g=c.getContext('2d')
 const grad=g.createLinearGradient(0,0,0,128)
 for(const [a,col] of [[0,'#739bb5'],[.13,'#acd9ee'],[.58,'#d8eef3'],[1,'#698ba1']])grad.addColorStop(a,col)
 g.fillStyle=grad;g.fillRect(0,0,1024,128)
 let seed=234
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<21;i++){
   const x=i*51,y=70+rnd()*27
   g.fillStyle='#425c7a55';g.fillRect(x,y,54,127-y)
   for(let j=0;j<3;j++){
     g.fillStyle='#1b435b54';g.fillRect(x+6+15*j,y+7,8,14)
   }
 }
 for(const x of [41,163,221,540,678,754,909,1000]){
   const y=54+rnd()*34
   g.fillStyle='#2f506797';g.fillRect(x,y,3,128-y)
   for(let i=0;i<165;i++){
     const a=rnd()*Math.PI*2,r=rnd()*34
     g.fillStyle=i%2?'#41788c46':'#244e6a57'
     g.beginPath();g.arc(x+Math.cos(a)*r*.87,y+Math.sin(a)*r,rnd()*9,0,7);g.fill()
   }
 }
 for(let x=0;x<1024;x+=32){
   g.fillStyle=rnd()<.55?'#e9f5fb2a':'#2f506816';g.fillRect(x,0,32,128)
   g.fillStyle='#ffffff53';g.fillRect(x+2,0,1,128)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function createPlaza18(){
 const [,x,z,p]=data.buildings.find(b=>b[0]===397369088)
 const {root,at,slab,level,quad,bar,point,finish,paving,floorPoint}=parkBuilder15(
   'Kralja Petra I · stakleni sprat iznad Brazde',{k:'plaza18',x,z,radius:34})
 const sand=0xd4cab7,grey=0xa7aaa8,steel=0x425564,white=0xe6ded1
 const glass=[]
 for(const i of [2,4]){
   const X=p[i],Z=p[i+1],du=p[i+2]-X,dv=p[i+3]-Z,w=Math.hypot(du,dv)
   const long=i===2,n=long?32:10,d=long?1.135:.63,h=ground(x,z)-ground(X,Z)
   at([X,Z,Math.atan2(-dv,du)])
   const box=(x,y,v,b,t,l,col,tex=4)=>slab(x,v,y+h,b,l,t,col,tex)
   const P=(u,y,v)=>point(u,y+h,v)
   // A return at the outside corner closes the join between the two faces.
   const a=long?0:-1.135,b=long?w+.63:w,L=b-a,mid=(a+b)/2
   level(0)
   box(mid,3.939,d/2,L,.465,d+.06,sand,2)
   box(mid,7.003,d/2,L,.473,d+.065,sand,2)
   box(mid,7.477,d/2,L+.014,.091,d+.109,steel)
   for(const s of [a+.188,b-.188])box(s,4.396,d/2,.383,2.621,d+.07,sand,2)
   box(mid,4.372,d-.029,L-.64,.1,.143,steel)
   box(mid,6.938,d-.029,L-.64,.096,.143,steel)
   for(let j=0;j<n;j++){
     const u=a+.362+(L-.724)*j/n,U=a+.362+(L-.724)*(j+1)/n
     glass.push([P(u,4.424,d),P(U,4.424,d),P(U,6.985,d),P(u,6.985,d),j/n,(j+1)/n])
     level(1)
     box(u,4.439,d+.035,.056,2.55,.082,steel)
     level(2)
     box(u-.011,4.441,d+.079,.028,2.51,.017,grey)
     if(j%3===1)box((u+U)/2,4.525,d+.021,U-u-.077,.033,.04,grey)
   }
   level(1)
   box(mid,6.248,d+.024,L-.72,.055,.085,steel)
   box(mid,4.384,d+.065,L-.642,.068,.145,white)
   const bays=long?6:2
   for(let j=0;j<bays;j++){
     const u=.275+(w-.55)*j/bays,U=.245+(w-.55)*(j+1)/bays
     const outer=long?1.52:1.374
     level(0)
     quad([P(u,3.41,outer),P(U,3.41,outer),P(U,3.925,.074),P(u,3.925,.074)],j%3===1?0xab2828:0xb72929,1)
     box((u+U)/2,3.248,outer,U-u,.162,.047,0xa11f24)
     level(1)
     box((u+U)/2,3.271,outer+.026,U-u,.026,.02,white)
     level(2)
     for(let s of [u+.067,U-.067])bar([s,h+3.062,.048],[s,h+3.38,outer-.04],.026,steel,4)
   }
   level(0)
   if(long){
     // Perspective taper keeps the gravel clear of the service lane.
     const end=u=>6.785-.0401*u
     for(let j=0;j<22;j++){
       let u=j*w/22,U=(j+1)*w/22
       paving(u,.017,w/22,1.165,.068,0xd9d0be,0)
       for(let k=0;k<2;k++){
         const q=(s,k)=>floorPoint(s,1.183+(end(s)-1.183)*k*.5,.047)
         quad([q(u,k),q(U,k),q(U,k+1),q(u,k+1)],j%3?0xf6f6f3:0xf9f7f2,3)
       }
     }
     level(1)
     for(let u=0;u<49;u+=2){
       const shift=.116*Math.sin(u*.18)
       for(const k of [0,1]){
         const v=end(u)-.69-1.64*k+shift
         paving(u,v,2.011,.136,.049,0xe5e6e7,3)
       }
     }
     level(2)
     for(let j=0;j<168;j++){
       const u=.33+(j*23.173)%(w-.635),v=1.36+((j*1.721)%(end(u)-1.766))
       paving(u,v,.016+(j%5)*.014,.021+(j%3)*.02,.051,j%3?0x998978:0xa49984)
     }
   }else{
     for(let j=0;j<7;j++)paving(j*w/7,0,w/7,1.65,.072,0xd3cec3,0)
   }
 }
 finish('Obloga, tende i prilaz',true)
 const uv=[]
 for(const [a,b,c,d,l,r] of glass){
   quad([a,b,c,d],0xffffff,4,.91,1)
   uv.push(l,0,r,0,r,1,l,1)
 }
 finish('Odraz drvoreda u staklu',true)
 const windows=root.children.at(-1)
 windows.material.map=reflections()
 windows.material.roughness=.24
 windows.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return root
}
