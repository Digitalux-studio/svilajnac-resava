import {plateau14} from './elevation.js'
import {sample14,along14,across14} from './resava14.js'
import {reach17,bed17,near17} from './reach17.js'
import {data} from './layout.js'
// Cut polygons in plan, including markings, into the SAME triangles as the
// height sampler. Lifting just the original vertices left long shoulders
// buried and white lines floating on the chord between two bends.
export function drape(pos,kind,index,stamps){
 const steps=drapeSteps(pos,kind,index,stamps)
 let s=steps.next();while(!s.done)s=steps.next()
 return s.value
}
export function* drapeSteps(pos,kind,index,stamps){
 const step=data.dem[4],uv=new Array(2*kind.length).fill(0),faces=[]
 for(const i of stamps)for(let j=0;j<4;j++){
   uv[i*2+2*j]=j<2?-1:1;uv[i*2+2*j+1]=j===0||j===3?-1:1
 }
 const xy=(i,axis)=>axis===0?pos[3*i]:axis===1?pos[3*i+2]:pos[3*i]-pos[3*i+2]
 const scratch=[],triangle=[0,0,0]
 function cut(loop,axis,depth,step=data.dem[4]){
   for(;axis<3;axis++){
     let lo=Infinity,hi=-Infinity
     for(let j=0;j<loop.length;j++){
       let d=xy(loop[j],axis);if(d<lo)lo=d;if(d>hi)hi=d
     }
     const low=Math.floor((lo+.00001)/step)+1,high=Math.ceil((hi-.00001)/step)-1
     if(low>high)continue
     const h=Math.floor((low+high)*.5)*step
     const pair=scratch[depth]??=[[],[]],a=pair[0],b=pair[1]
     a.length=0;b.length=0
     let k=loop[loop.length-1],pk=xy(k,axis)-h
     for(let j=0;j<loop.length;j++){
       const i=loop[j],pi=xy(i,axis)-h
       if((pk>1e-6&&pi< -1e-6)||(pi>1e-6&&pk< -1e-6)){
         const t=pk/(pk-pi),n=kind.length
         for(let f=0;f<3;f++)pos.push(pos[k*3+f]*(1-t)+pos[i*3+f]*t)
         for(let f=0;f<2;f++)uv.push(uv[2*k+f]*(1-t)+uv[2*i+f]*t)
         kind.push(kind[k]);a.push(n);b.push(n)
       }
       if(pi<=.000001)a.push(i)
       if(pi>=-.000001)b.push(i)
       k=i;pk=pi
     }
     if(a.length>2)cut(a,axis,depth+1,step)
     if(b.length>2)cut(b,axis,depth+1,step)
     return
   }
   // Split only near the new slopes. Paths, curbs and ground share one
   // grid. Outside this patch, use the original 16 m DEM triangles.
   if(step>=2){
     const k=loop[0]*3,x=pos[k],z=pos[k+2]
     if(sample14(x,z)||near17(x,z)){
       const s=along14(x,z),v=across14(x,z),h=reach17(x,z)
       const nearWater=h||step>4&&near17(x,z)
       const campus=sample14(x,z)&&s>0&&s<204&&v>-155&&v<189
       const hill=x>-186&&x<-115&&z>475&&z<552
       const park=x>-229&&x<-143&&z>454&&z<545
       // The short descent into the school junction needs a finer drape,
       // especially under the new tiles. Restrict it to the local topography.
       const junction=x>-241&&x<-186&&z>437&&z<487
       // The far end of Aleja crosses the bend down from the school terrace.
       // Only the tightest part of that bend needs the 2 m cuts.
       const approach=x>-288&&x<-249&&z>460&&z<497
       const fine=approach?(x>-272&&x<-260&&z>479&&z<485?2:4):junction?(kind[loop[0]]===3||kind[loop[0]]===2?1:2):park?(x<-155&&x>-188&&z>492&&z<520?1:2):nearWater?(!h?4:2):hill?4:campus?8:step
       if(fine<step){cut(loop,0,depth,Math.max(fine,step/4));return}
     }
   }
   for(let j=1;j+1<loop.length;j++)faces.push(loop[0],loop[j],loop[j+1])
 }
 // A long triangle at the quay can split many more times than a kerb.
 let credit=0
 for(let j=0;j<index.length;j+=3){
   if(credit>=256){credit=0;yield}
   const count=kind.length
   triangle[0]=index[j];triangle[1]=index[j+1];triangle[2]=index[j+2]
   cut(triangle,0,0)
   credit+=1+kind.length-count
 }
 const shore=new Uint8Array(kind.length)
 for(let j=0;j<pos.length;j+=3){
   if(j && j%1152===0)yield
   const x=pos[j],z=pos[j+2]
   const h=reach17(x,z)
   if(!h||!h.m||!h.b){pos[j+1]+=plateau14(x,z);continue}
   const k=kind[j/3]
   shore[j/3]=Math.round(255*Math.min(1,h.b*4)*h.m)
   const offset=pos[j+1]*((k===7||k===8)?1-h.m:1)
   pos[j+1]=bed17(h,plateau14(x,z),offset)
 }
 const decal=new Int16Array(uv.length)
 for(let i=0;i<uv.length;i++)decal[i]=Math.round(32767*uv[i])
 return {faces,decal,shore}
}
