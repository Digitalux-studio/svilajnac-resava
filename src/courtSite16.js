// Local metres. +u points to the school facade, +v to the museum.
// Alignment from the existing sport polygon 397365581.
export const courtSite16=[-225.91,358.27,-2.31159]
const [X,Z,a]=courtSite16
const {cos,sin,min,max,abs}=Math,C=cos(a),S=sin(a)
export const courtPoint16=(u,v)=>[X+C*u+S*v,Z-S*u+C*v]
export const courtLocal16=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C]
const smooth=(a,b,t)=>{let x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
export function gradeCourts16(x,z,h){
 if(x< -319||x> -158||z<249||z>437)return h
 const u=(x-X)*C-(z-Z)*S,v=(x-X)*S+(z-Z)*C
 if(v< -39||v>65||u< -64||u>58)return h
 // Keep the school approach at +0.98. The retaining terrace under
 // the small pitch drops slightly towards the river promenade.
 const track=smooth(-39,-30.5,v)*smooth(65,59,v)*smooth(-32,-24,u)*smooth(34,24,u)
 const lawn=smooth(65,60,v)*smooth(13,20,v)*smooth(58,51,u)*smooth(18,24,u)
 const pitch=smooth(-64,-55,u)*smooth(-24,-30.75,u)*smooth(1,9,v)*smooth(62,55,v)
 // The old hidden strip below the stands is now the approach to the
 // mini-pitch. Blend directly between the two terraces without a dip.
 const apron=smooth(-39,-30,u)*smooth(-16,-23,u)*smooth(6,11,v)*smooth(57,52,v)
 const k=max(track,lawn,pitch,apron)
 return h+(.98-.38*smooth(-24,-30.75,u)-h)*k
}
export function clearCourts16(data){
 for(const p of data.plants){
   if(p[0]< -311||p[0]> -169||p[1]<255||p[1]>416)continue
   const [u,v]=courtLocal16(p[0],p[1])
   if((abs(u)<22&&v> -29&&v<55.5)||
      (u> -30.7&&u< -21&&v> -15&&v<50)||
      (u> -55.7&&u< -29.8&&v>8&&v<55.7)||
      (u>25&&u<51&&v>20&&v<60))p[2]=0
 }
}
