// Local u runs along the main doors towards the avenue. -v faces the running track.
const x=-260.39,z=399.165,a=Math.atan2(8.35,9.22),C=Math.cos(a),S=Math.sin(a)
export const campusFrame16=[x,z,-a]
export const campusPoint16=(u,v)=>[x+C*u-S*v,z+S*u+C*v]
export const local16=(X,Z)=>[(X-x)*C+(Z-z)*S,(Z-z)*C-(X-x)*S]
const P=campusPoint16
export const courtGate16=P(0,-29.38)
export const gate16=[-216.23,409.75],turn16=[-239.16,436.86]
export const north16=[]
export const fork16=[[-182.23,382.74],[-184.47,385.39],[-191.54,393.6],[-218.29,424.63],[-232.58,442.51]]
export const main16=[P(0,-1.22),P(0,-8),P(0,-20.72),P(0,-23.6),courtGate16]
export const exit16=[main16[2],gate16]
export const side16=[P(25.3,13.66),P(29.33,13.66),P(31.7,11.38),P(34,11.38),P(36.17,13.66),turn16]
export const shore16=[[-218.45,388.53],[-211.9,392.2],[-205.14,396.63]]
export const ramp16=[P(-1,-1),P(-5, -1),P(-5.15,-2.17),P(-5.15,-12.96),P(-4.67,-15.4)]
export const lawn16=[32.54,13.66]
// Step tops and the long wheelchair ramp share their height profile with the mesh.
export function schoolFloor16(X,Z,h){
 if(X<-266||X>-246||Z<381||Z>404)return h
 const [u,v]=local16(X,Z),t=-v
 if(t<0||t>13||Math.abs(u)>6.18)return h
 let lift=0
 if(t<=2.02&&u>=-6.1&&u<4.54)lift=.636
 else if(t<=3.71&&u>=-4.11&&u<4.54)lift=.636-.108*Math.floor((t-2.02)/.338)
 else if(t>2.02&&u< -4.11&&u> -6.1)lift=.103+.533*(13-t)/10.98
 return lift?h+Math.max(0,lift-.075):h
}
export function prepareCampus16(data){
 // Join the three mapped paths without a diagonal across the sunken planting bed.
 const path=id=>data.roads.find(r=>r[5]===id)[3]
 path(1523986231).splice(2,0,...main16[2])
 path(1523986232).splice(2,0,...courtGate16)
 const avenue=path(1473738958)
 avenue.splice(6,0,...shore16[2])
 // Share the prepared path from the school gate to the actual deck.
 north16.length=0
 for(let i=4;i<avenue.length;i+=2)north16.push([avenue[i],avenue[i+1]])
 const extra=(n,width,pts)=>data.roads.push(['',width,4,pts.flat(),false,-160000-n])
 extra(1,4.9,main16)
 extra(2,2.8,side16)
 extra(3,2.45,shore16)
 for(const p of data.props){
  if(p[0]<-330||p[0]>-155||p[1]<260||p[1]>495)continue
  const [u,v]=local16(...p)
  if((p[3]==='bench'||p[3]==='lantern')&&u>-54&&u<53&&v>-106&&v<22)p[3]='removed'
 }
 for(const p of data.plants){
  if(p[0]<-313||p[0]>-151||p[1]<290||p[1]>480)continue
  const [u,v]=local16(...p)
  if((u> -21&&u<39&&v> -32.9&&v<25)||(u>21&&u<52&&v> -82&&v<21.8))p[2]=0
 }
 const plant=(u,v,h,k=0,style='')=>data.plants.push([...P(u,v),h,k,style])
 // Four clipped crowns lining the court and the double row in the avenue.
 for(const [u,v,h] of [[34.55,-67,8.6],[34.77,-58,9],[35.18,-48.2,8.9],[35.46,-40.8,8.1]])plant(u,v,h,0,'round')
 for(const [u,v,h] of [[42.61,-63,12.8],[42.74,-50.1,11],[43,-35,12.6],[43.8,-28.8,11.5],[44.1,-14.55,13.2],[44.36,-5.38,10.3],[44.72,6.3,11.7],[45.3,20.6,10.2],[35.3,-11.2,10.8],[34.96,-2.2,10],[34.6,22.6,9.8]])plant(u,v,h)
 for(const [u,v,h] of [[28.21,17.83,10.7],[25.56,9.24,11.65],[25.51,-15.72,6.9]])plant(u,v,h,2)
 for(const v of [-60,-51,-43,-37])plant(51.7,v,14.8+1.56*Math.cos(v),1)
 for(const v of [-68,-44,-15.9,4])plant(30.05,v,6.6,0,'round')
 for(const s of [-1,1]){
   plant(31.9,13.66+5.64*s,4.34,0,'burgundy')
   plant(34.8,13.66+5.26*s,4.6,0,'burgundy')
   plant(27.97,13.66+s*6.48,1.17,3,'round')
 }
}
