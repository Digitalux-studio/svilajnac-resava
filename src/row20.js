// Prepared entirely offline. Only decode the camera table on explicit use.
import rows from '../data/walk20.bin'
import {gunzipSync} from 'fflate'
let sorted
export function homes20(){
 return sorted??=JSON.parse(new TextDecoder().decode(gunzipSync(rows)))
}
// Preserve linear order within each street, including the two sides. When
// starting on foot pick the nearest entrance view, not the lowest ID in town.
export function choose20(last,way,home,street,p,id=undefined){
 const a=homes20()
 if(id!==undefined)return a.findIndex(b=>b[0]===id)
 if(!home&&last>=0){
   const b=a[last]
   if(street===b[1]&&Math.hypot(p.x-b[2],p.z-b[3])<=12)return (last+way+a.length)%a.length
 }
 if(home)return way<0?a.length-1:0
 let index=-1,d=Infinity
 for(let i=0;i<a.length;i++){
   const b=a[i],r=(p.x-b[2])**2+(p.z-b[3])**2+(b[6]?12:0)
   if(r<d&&(street<0||street===b[1])){index=i;d=r}
 }
 if(d>96*96&&street>=0)return choose20(-1,way,false,-1,p)
 return index
}
export function frame20(b){
 return {eye:[b[2],b[3],b[4],b[5],b[8]>1?2.96:2.22]}
}
