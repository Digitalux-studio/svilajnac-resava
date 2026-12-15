// Axes aligned with the post office's long frontage. Positive v faces Svetog Save.
export const postYaw14=2.3179031548967135
const c=Math.cos(postYaw14),s=Math.sin(postYaw14)
export function postXZ14(u,v){return [-70.89+c*u+s*v,290.8-s*u+c*v]}
export const postBarriers14=[
 [-10.91,12.38,4.01,2.38,2.92], // press kiosk
 [-7.56,12.69,1.96,.91,.91],   // ice cream cooler
 [-9.49,7.65,4.67,3.42,.54],  // pine planter
 [-17.84,7.51,3.31,2.8,.51],  // planter at the cultural centre end
 [-.64,1.59,.43,2.92,.97],[-4.87,1.59,.43,2.92,.97]
].map(([u,v,w,d,h])=>[...postXZ14(u,v),w,d,h,postYaw14])

// Match the two existing tree locations to their new planters. The public
// entry axis stays open between local u = -4.5 and -1.0.
export function postGarden14(data){
  const pine=data.plants.find(p=>p[0]===-58.79&&p[1]===292.54)
  if(pine){pine[2]=11.2;pine[3]=2}
  for(let [u,v,h,style] of [[-13.53,14.1,3.97,'burgundy-round'],[4.37,14.7,5.7,'round']]){
    data.plants.push([...postXZ14(u,v),h,0,style])
  }
}
