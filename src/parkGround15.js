import {monumentSite15} from './topoljarSite15.js'
// Axes align with the two crossing paths at the city park.
export const square15=[-66.86,368.81,2.28622]
const {cos,sin,abs,max,min,hypot}=Math
const c=cos(square15[2]),s=sin(square15[2])
export const pavingY15=.468
export const connector15=[-208.83,471.62,-197.88,483.13]
function fade(a,b,x){const f=min(1,max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
export function plaza15(x,z,h){
 const dx=x-square15[0],dz=z-square15[1]
 const edge=max(abs(c*dx-s*dz),abs(s*dx+c*dz))
 return h+(pavingY15-h)*fade(6.6,5.76,edge)
}
export function topGrade15(x,z,h){
 // Formerly this patch was on the same hillside as the ring drive.
 // Keep the two lawns at street level and leave the hotel drive intact.
 const along=(x+232.58)*.684+(z-442.51)*.73
 const lateral=(x+232.58)*.73-(z-442.51)*.684
 const corridor=fade(-18,-8,lateral)*fade(17,2,lateral)*fade(4,16,along)*fade(106,97,along)*fade(-156,-163,x)
 h+=corridor*(.98-1.3*fade(15,79,along)-h)
 const X=x+189.5,Z=z-513.6
 const u=abs(X*.921061+Z*.389418),v=abs(Z*.921061-X*.389418)
 let lawn=fade(18,12,u)*fade(12.5,6,v)
 const ring=fade(16,7.4,hypot(x+167.35,z-516.85))
 const link=fade(504,507,z)*fade(529,521,z)*fade(-157,-164,x)*fade(-199,-189,x)
 const apron=fade(24,9.2,hypot(x-monumentSite15[0],z-monumentSite15[1]))
 const blend=max(ring,lawn,link,apron)
 return h+(-.32-h)*blend
}

// Three approaches meet on the apron. The school axis ends in front of the
// monument. Walk around the shorter end of the rear wall to the playground.
const [mx,mz,angle]=monumentSite15
const at=(u,v)=>[mx+u*cos(angle)+v*sin(angle),mz-u*sin(angle)+v*cos(angle)]
const front=at(0,2.18)
// The footway between the monument and the avenue stops on the park
// side of the first lane. Its two corners are the actual paved curb cut.
export const avenueEdge16=[[-231.59,445.25],[-230.34,443.71]]
export const schoolPath15=[[-230.965,444.48],at(-.53,4.18),front]
export const hotelPath15=[[-189.43,447.26],[-201.74,451.44],at(-5.1,-.22),at(-2.28,-.1),at(-1.74,1.76),front]
export const playPath15=[front,at(2.05,1.73),at(2.67,-1.31),at(4.07,-3.42),at(4.07,-4.95),at(3.7,-6.22),
 connector15.slice(0,2),connector15.slice(2),[-198.1,488.27],[-192.78,492.26],[-189.7,494.56],[-166.88,512.68]]
// Only the exposed approaches need tiles. The shared centre is paved separately.
export const walkways15=[schoolPath15.slice(0,-1),hotelPath15.slice(0,3),playPath15.slice(5)]
export function linkPaths15(data){
 const replace=(id,nodes)=>{data.roads.find(p=>p[5]===id)[3]=nodes.flat()}
 replace(397367296,[...schoolPath15].reverse().concat([[-232.58,442.51]]))
 // The old crossing also exists in the base tile. Separate both lanes
 // along their inner curbs and restore the grass strip, at all detail levels.
 const tile=data.tiles['-2,3'],walk=tile[2]
 const i=walk.findIndex(([p])=>p[0]===1809&&p[1]===5522&&p[2]===2091&&p[3]===5764)
 if(i<0)throw Error('Unexpected avenue tile at Topoljar')
 const [contour,...holes]=walk[i]
 const split=contour.findIndex((n,j)=>!(j%2)&&n===1937&&contour[j+1]===5374)
 if(split<4||contour[split-2]!==2213)throw Error('Missing edge at the avenue median')
 walk[i]=[contour.slice(2,split),...holes]
 walk.push([[...contour.slice(split),...contour.slice(0,2)]])
 tile[0].push([[...contour.slice(0,4),...contour.slice(split-2,split+2)]])
 replace(1512893023,[...hotelPath15,...playPath15.slice(1,7)])
 data.roads.push(['',1.95,4,connector15,false,-150001])
}
export function flankPaths15(data){
 // Group mature crowns just off the four view corridors.
 for(const [u,v,h] of [[3.42,-9.63,11.3],[-3.72,-9.51,10.3],[3.22,-16.7,10.72],[-3.35,-16.21,9.65],[-3.88,10.76,11.08],[3.83,10.21,9.72],[9.72,3.15,10.8],[12.36,-3.72,9.55]]){
    data.plants.push([square15[0]+u*c+v*s,square15[1]-u*s+v*c,h,0])
 }
}
