// T junction highlighted in the aerial view. The local +v axis is the front.
const x=-214.81,z=464.13
export const monumentSite15=[x,z,Math.atan2(-278.79-x,403.82-z)]
export const playgroundSite15=[-189.5,513.6,-.4]
export function clearTopPark15(data){
 const [x,z,a]=playgroundSite15,c=Math.cos(a),s=Math.sin(a)
 for(const p of data.plants){
   if(p[0]<-224||p[0]>-174||p[1]<455||p[1]>528)continue
   const X=p[0]-x,Z=p[1]-z
   const play=Math.abs(X*c-Z*s)<11.8&&Math.abs(X*s+Z*c)<6
   const memorial=Math.hypot(p[0]-monumentSite15[0],p[1]-monumentSite15[1])<8.2
   if(play||memorial)p[2]=0
 }
 // Retain the original light at the old ring. Move the conflicting side-path light back along its path.
 for(const p of data.props)if(p[0]===-210.11&&p[1]===461.49&&p[3]==='lantern'){p[0]=-207.92;p[1]=459.36}
}
