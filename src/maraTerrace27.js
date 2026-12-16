// Prestige, facing the square. The corner sign stays on the building.
// Dimensions are estimates in the landmark's 31 x 13 m modelling space.
// Two seating groups leave the double door and the corner approach open.
const centres=[-10.03,-6.45],depth=2.42
const boxes=[[-10.22,1.89],[-6.27,1.89]]
const lip=3.66

// Shared by the pedestrian controller and the parcel index. The canvas
// hangs above pedestrians, only the ironwork reaches the ground.
export function terraceBlocks27([,,w,d]){
 const blocks=[]
 const add=(x,z,a,b,h)=>blocks.push([x*w/31,(z+6.5)*d/13,a*w/31,b*d/13,h])
 for(const x of centres){
   for(const side of [-1,1])add(x+.84*side,depth,.69,1.87,.94)
   add(x,depth,.105,.105,2.77)
 }
 for(const [x,width] of boxes)add(x,lip,width,.385,.51)
 return blocks
}

// The original building assembler handles materials, LOD, shadow and
// parcel visibility. No transparent fabric or additional render pass.
export function maraTerrace27(front,{group,mesh,box,col,link,finish,castMetal,decal,T}){
 const iron=castMetal(0x504d48),silver=castMetal(0xaaa79d)
 const cream=0xfff2ce,slat=0x70432f
 const flower=new T.IcosahedronGeometry(1,0)
 function parasol(p){
   // A pitched square cover. Each fabric panel sags a little between the
   // diagonal ribs. The underside can be seen from the walking camera.
   const points=[],colors=[]
   const face=(a,b,c,light)=>{
     points.push(...a,...b,...c,...c,...b,...a)
     for(let i=0;i<6;i++){
       const tint=i<3?light:light*.74
       colors.push(tint,tint,tint)
     }
   }
   const edge=(i,t)=>{
     const side=Math.floor(i/4)%4,k=(i%4)/4
     const x=[1,1-2*k,-1,2*k-1][side],z=[2*k-1,1,1-2*k,-1][side]
     const y=2.96-.51*t-.105*Math.sin(Math.PI*t)-.034*t*Math.sin(Math.PI*k)
     return [x*1.708*t,y,z*1.569*t]
   }
   for(let i=0;i<16;i++){
     const shade=[.985,.961,.938,.991][i%4]
     const pole=edge(0,0),a=edge(i,.51),b=edge(i+1,.51)
     const c=edge(i,1),d=edge(i+1,1)
     face(pole,b,a,shade)
     face(a,b,c,shade)
     face(c,b,d,shade)
     const hem=([x,y,z])=>[x,y-.159,z]
     face(c,d,hem(c),.864)
     face(hem(c),d,hem(d),.864)
     if(i%2===0){
       const [x,y,z]=c,hub=2.693,tip=y-.034
       // Straight ribs clear the lowest fold at half span. Each brace
       // terminates on its rib, below the fabric on both diagonals.
       link(p,silver,[0,hub,0],[x,tip,z],.017,.013,4)
       if(i%4===0)link(p,iron,[0,2.246,0],[x*.477,hub+.477*(tip-hub),z*.477],.015,.012,4)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.computeVertexNormals()
   mesh(p,geo,cream)
   col(p,iron,0,.109,0,.289,.097,.241,8)
   col(p,silver,0,1.49,0,.041,2.898,.037,8)
   col(p,iron,0,2.256,0,.082,.076,.069,8)
   col(p,cream,0,2.973,0,.136,.095,.062,8)
 }
 function chair(p){
   for(const side of [-1,1]){
     box(p,iron,side*.191,.283,.181,.034,.45,.035).rotation.x=-.08
     box(p,iron,side*.191,.49,-.2,.034,.902,.034).rotation.x=-.081
   }
   box(p,slat,0,.488,0,.449,.064,.429)
   for(let j=0;j<3;j++)
     box(p,j===1?0x613421:slat,0,.695+j*.096,-.217-j*.008,.445,.077,.032).rotation.x=-.081
 }
 function table(p,i){
   box(p,iron,0,.107,0,.448,.064,.448)
   box(p,iron,0,.438,0,.076,.661,.076)
   box(p,slat,0,.772,0,.693,.069,.664)
   box(p,0xb69870,0,.814,0,.678,.017,.651)
   // Different settings interrupt the repeated silhouette at walking height.
   if(i!==1){
     col(p,0xf2e8d9,.164,.835,-.145,.077,.017,.089,8)
     col(p,0xf9f4e9,.164,.876,-.145,.038,.074,.057,8)
     col(p,0x4b3327,.164,.914,-.145,.046,.004,.046,8)
   }
   chair(group(p,.045*Math.sin(i),0,-.654,-.117+.095*i))
   chair(group(p,-.056*Math.cos(i),0,.643,Math.PI-.107*i))
 }
 function planter(p,w){
   box(p,0x453129,0,.256,0,w-.049,.395,.352)
   for(const side of [-1,1]){
     for(let j=0;j<3;j++)box(p,slat,0,.155+.098*j,side*.178,w,.081,.018)
     box(p,iron,side*(w/2-.048),.254,0,.061,.397,.379)
   }
   box(p,0x9c8266,0,.447,0,w+.024,.041,.396)
   box(p,0x352f20,0,.475,0,w-.075,.019,.312)
   for(let j=0;j<9;j++){
     const u=(j-4)*w*.099
     const bush=group(p,u,.558+.036*Math.sin(j*7),.052*Math.cos(j*5),j*.55)
     for(let i=0;i<2;i++)
       decal(group(bush,0,0,0,i*1.57),finish(0xf5ebda,'foliage'),0,0,0,.386,.494)
     mesh(bush,flower,j%3?0xbc483b:0xefd3bf,.061,.11,.017).scale.set(.057,.059,.069)
   }
 }
 let i=0
 for(const x of centres){
   const shade=group(front,x,0,depth)
   parasol(shade)
   for(const side of [-1,1])table(group(shade,.84*side),i++)
 }
 for(const [x,w] of boxes)planter(group(front,x,0,lip),w)
}
