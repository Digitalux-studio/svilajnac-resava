// Temporary Disaster scenery on open ground. The shared simulation carries
// only a durability byte per object. Debris is cosmetic on each client.
const sites=[
 [10,-14,-5,-12,25,0],[-60,143,-42,122,-61,114],[-47,294,-62,296,-67,269],
 [-61,350,-49,364,-77,358],[-236,373,-233,389,-223,379],[-230,443,-219,471,-240,459],
 [-26,317,-55,309,-38,326],[-306,128,-308,113,-276,111],[-355,210,-356,185,-378,203],
 [-311,282,-321,307,-295,295],[-209,379,-204,394,-179,379],[-61,411,-75,404,-60,425]
]
const size=[[4.8,3.8,5.86],[2.3,2.3,4.16],[4.6,2,1.61]]
const {abs,min,max}=Math
export function createStructures(){
 const items=[]
 for(const site of sites)for(let kind=0;kind<3;kind++){
   const [w,d,h]=size[kind],x=site[2*kind],z=site[2*kind+1]
   items.push({id:items.length,x,z,w,d,h,kind,hp:100})
 }
 let revision=0,layoutRevision=0
 function blocked(x,z,pad=.35){
   for(const a of items)if(a.hp&&abs(x-a.x)<a.w*.5+pad&&abs(z-a.z)<a.d*.5+pad)return true
   return false
 }
 function trace(o,d,limit){
   let hit=null
   for(const a of items){
     if(!a.hp||abs(a.x-o.x)>limit+3||abs(a.z-o.z)>limit+3)continue
     let near=-Infinity,far=limit+.055,axis
     for(const k of ['x','y','z']){
       const mid=k==='y'?a.h*.5:a[k],r=.5*(k==='x'?a.w:k==='y'?a.h:a.d),s=mid-o[k]
       if(abs(d[k])<1e-6){if(abs(s)>r){far=-Infinity;break}continue}
       const l=(s-r)/d[k],u=(s+r)/d[k]
       if(min(l,u)>near){near=min(l,u);axis=k}
       far=min(far,max(l,u))
     }
     if(near<0||near>far||hit&&near>=hit.distance)continue
     const normal={x:0,y:0,z:0}
     normal[axis]=-Math.sign(d[axis])
     hit={item:a,distance:near,normal}
   }
   return hit
 }
 function damage(hit,kit){
   const a=hit?.item
   if(!a?.hp||items[a.id]!==a||!Number.isInteger(kit)||kit<0||kit>5)return false
   a.hp=max(0,a.hp-Math.round([12,19,9,17,7,56][kit]*[.75,1,1.28][a.kind]))
   revision++
   if(!a.hp)layoutRevision++
   return !a.hp
 }
 function restore(list){
   if(!Array.isArray(list)||list.length!==items.length||!list.every(v=>Number.isInteger(v)&&v>=0&&v<=100))return false
   for(const a of items)if(list[a.id]<a.hp){a.hp=list[a.id];revision++;if(!a.hp)layoutRevision++}
   return true
 }
 return {items,blocked,trace,damage,restore,snapshot:()=>items.map(a=>a.hp),get revision(){return revision},get layoutRevision(){return layoutRevision}}
}
