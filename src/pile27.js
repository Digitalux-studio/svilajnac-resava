// Shared by the mound generator and feet/tyres. The interior rises with
// clearance from the perimeter, so doors and adjacent streets stay level.
const {sqrt,min,max,sin,cos}=Math
export function pile27(a,x,z){
 if(a.kind||a.bottom>1.8)return 0
 const f=a.f
 let nearest=1e9,inside=false
 for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){
   const u=f[j],v=f[j+1],dx=f[i]-u,dz=f[i+1]-v
   if((v>z)!==(f[i+1]>z)&&x<u+dx*(z-v)/dz)inside=!inside
   const k=min(1,max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
   nearest=min(nearest,(x-u-dx*k)**2+(z-v-dz*k)**2)
 }
 if(!inside)return 0
 const mask=min(1,sqrt(nearest)*.48)
 const high=min(1.6,.19+a.h*.067)
 return min(.54*sqrt(nearest),high*mask)*(.79+.14*sin(x*.57+a.id)*cos(z*.41)+.08*cos(z*1.51-x*.62))
}
