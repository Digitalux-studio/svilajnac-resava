// Deterministic interiors, generated from the actual facade recipe and
// footprint. There are no private floor plans or interior photographs here.
import profiles from '../data/storeys27.bin'
import outlets from './outlets.json'
import {data} from './layout.js'
const {min,max,abs,hypot,round,atan2,floor}=Math
// Near the top of a roof the collision envelope can be higher than the
// inhabited space. Match storeys to windows, not to the roof ridge.
const custom=new Map([
 [397317276,['school',3,4.08,3.54]],[397298367,['school',3,4.24,3.72]],
 [397308934,['dorm',3,4.12,3.58]],[397299564,['school',2,4.262,5.348]],
 [1067912452,['hotel',2,3.859,3.509]],
 [684416619,['school',1,2.705]],
 [397300819,['post',2,4.05,4.035]],[397300820,['culture',2,4.5,4.32]],
 [397304220,['station',1,4.32]],[397369133,['station',2,4.54,3.455]],
 [397308359,['hotel',3,4.33,3.24]],[397313711,['market',1,5.76]],
 [397316542,['sport',1,10.45]],[-10634,['pool',1,3.245]],
 [397317285,['museum',1,4.48]],[397317286,['museum',1,4.46]],
 [397367009,['clinic',1,3.95]],[397475612,['clinic',3,3.814,3.041]],
 [398033592,['stands',1,4.38]],[1082292215,['shop',1,3.385]],
 [1387813188,['shop',1,3.76]],[-4425,['shop',2,4.55,2.886]],[-4796,['industrial',1,5.46]],
 [397659707,['shop',1,3.76]],[1097238029,['canopy',1,5.66]],[1387813937,['shop',1,4.63]],
 ['prestige',['apartment',5,3.783,3.042]],['dome',['office',4,3.677,3.047]],
 ['church',['nave',1,8.22]],['town',['office',3,4.2,3.62]],['museum',['museum',1,6.23]],
 ['kiosk',['shop',1,2.72]],['dinoGate',['gate',1,6.51]],['pump4',['shop',1,3.76]]
])
const openAir=new Set(['stands','canopy','market','gate'])
const hospitality=new Set(['pastry','bakery','cafe','restaurant','fast_food','bar','pub','nightclub'])
const service=new Set(['post_office','bank','bureau_de_change','insurance','company','travel_agency','employment_agency','bookmaker','driving_school'])
const stores=new Map()
for(const row of outlets){
 if(!stores.has(row.building))stores.set(row.building,[])
 stores.get(row.building).push(row)
}
// Startup collision indexing needs only the highest inhabited level.
export function eaves27(id,key){
 const p=custom.get(key)
 return p?p[2]+(p[1]-1)*(p[3]||p[2]):profiles[4*id+3]*.1||0
}
export function profile27(a){
 const i=a.id*4,c=custom.get(a.key),b=data.buildings[a.id]
 let kind=c?.[0]||b?.[4]||'house'
 let floors=c?.[1]||(profiles[i]&127)||1
 const publicFloor=a.key==='prestige'||!!(profiles[i]&128)||stores.has(a.key)
 if(kind==='civic'&&b?.[7]?.match(/škol|ученик/iu))kind='school'
 const base=c?c[2]:(profiles[i+1]/20||3.25)
 const level=c?c[3]||base:profiles[i+2]/20||3.07
 const height=c?base+(floors-1)*level:profiles[i+3]/10||base
 while(floors>1&&height-base-(floors-2)*level<2.14)floors--
 const tops=[.105]
 for(let i=0;i<floors;i++)tops.push(i===floors-1?height:base+i*level)
 return {kind,publicFloor,prefab:a.key===1082292215,stores:stores.get(a.key),open:openAir.has(kind),floors,tops,height}
}

const patterns={
 house:['sofa','tv','kitchen','table','bed','wardrobe','bookcase','desk','bath'],
 apartment:['tv','sofa','table','kitchen','wardrobe','bed','desk','bookcase','bath'],
 school:['classroom','bookcase','classroom','desk','lockers'],
 dorm:['desk','wardrobe','bed','bookcase','bath'],
 shop:['shop','counter','shop','bookcase','shop'],dining:['bar','dining','counter','dining','dining'],
 hotel:['bed','tv','desk','wardrobe','sofa','bath'],lobby:['counter','sofa','table','bookcase'],
 clinic:['desk','wardrobe','care','lockers','care'],industrial:['workshop','lockers','workshop','desk'],
 culture:['bookcase','desk','seats','seats','display'],post:['counter','bookcase','lockers','counter'],
 office:['desk','bookcase','table','desk','sofa'],shed:['workshop','wardrobe','workshop'],
 station:['counter','seats','shop','seats'],museum:['display','display','desk','seats'],
 pool:['lockers','lockers','bath'],sport:['lockers','seats'],nave:['pew','pew','display','pew']
}
const sizes={
 sofa:[1,2.16,.75],tv:[.60,2.12,.57],kitchen:[.68,2.33,.93],table:[.93,2.20,.78],
 bed:[1.10,2.11,.58],desk:[1.10,1.93,.79],wardrobe:[.70,2.13,2.17],shop:[1.12,2.18,.96],
 workshop:[.80,2.10,.92],bookcase:[.62,2,2.20],classroom:[1.09,1.84,.78],care:[1.08,2.16,.67],
 lockers:[.92,2.14,1.96],counter:[1,2.14,1.88],display:[.77,2.05,1.65],pew:[.79,2.24,.92],
 seats:[.92,2.19,.88],bar:[1.15,2.19,1.02],dining:[1,2.22,.78],bath:[.70,1.89,.91]
}
export {sizes as sizes27}
export function usage27(profile,f){
 let type=profile.kind
 if(!f&&type==='hotel')return 'lobby'
 if(!f&&(type==='old'||type==='apartment'&&profile.publicFloor||type==='house'&&profile.publicFloor))return 'shop'
 if(f&&(type==='old'||type==='shop'))return 'apartment'
 return type==='civic'?'office':type
}
export function contents27(plan,i,level){
 let type=usage27(plan.profile,level)
 const site=(plan.catalog28||plan.sites)[i]
 if(type==='shop'&&site&&plan.profile.stores?.length){
   let d=Infinity,kind
   for(const shop of plan.profile.stores){
     const r=(site.x-shop.x)**2+(site.z-shop.z)**2
     if(r<d){d=r;kind=shop.kind}
   }
   if(hospitality.has(kind))type='dining'
   else if(service.has(kind))type='office'
   else if(kind==='car_repair'||kind==='vehicle_inspection')type='industrial'
   else if(kind==='dentist')type='clinic'
   else if(kind==='books')return 'bookcase'
   else if(kind==='jewelry'||kind==='electronics')return i%3?'display':'counter'
 }
 const choices=patterns[type]||patterns.house
 return choices[(plan.seed+level*3+i)%choices.length]
}
const windowFurniture=new Set(['sofa','tv','table','bed','desk','classroom','care','pew','seats','dining','bath'])
// Choose windows independently for each storey and wing. Choose from the
// original layout, so opening or losing another bay cannot move a cabinet,
// change its accessories, or turn the next painting into a window.
export function glazing27(r,i,lo,hi,cuts=[]){
 const level=usage27(r.profile,i),sites=new Set()
 if(hi-lo>2.48&&!['industrial','shed','pool','station'].includes(level)){
   for(const s of r.sites){
     if(!s.fromWall||sites.size&&s.index%3!==0)continue
     if(windowFurniture.has(contents27(r,s.index,i)))sites.add(s)
   }
 }
 if(!sites.size&&hi-lo>2.44&&level!=='shed'){
   const bay=spareWindow27(r)
   if(bay&&!cuts.some(c=>c.low<hi&&c.high>lo&&(c.x-bay.x)**2+(c.z-bay.z)**2<(c.w+1.2)**2))return {sites,bay}
 }
 return {sites}
}
// A separate bay when all available wall furniture is tall. Its frame
// and sill must stay out of the same door approaches used by visitors.
function spareWindow27(r){
 for(const e of r.edges){
   for(let t=1.17;t<e.len-1.06;t+=1.45){
     const x=e.x+e.u*t,z=e.z+e.v*t
     if(r.sites.some(s=>(s.cx-x)**2+(s.cz-z)**2<(1.41*s.scale+1.04)**2))continue
     if(r.partitions.some(p=>hypot(p.x-x,p.z-z)<1.2||hypot(p.x+p.len*p.u-x,p.z+p.len*p.v-z)<1.2))continue
     if(r.doors.some(p=>close(p,x,z,1.36)))continue
     if(r.racks.some(s=>(s.x-x)**2+(s.z-z)**2<1.86**2))continue
     return {x,z,u:e.u,v:e.v,nx:-e.nx,nz:-e.nz}
   }
 }
}
function segment(x,z,u,v,len){
 return {x,z,u,v,len,a:atan2(-v,u)}
}
function spanAt(poly,n,axis){
 // Even-odd intervals keep a cross-wall inside L-shaped wings.
 const spans=[],op=1-axis
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const p=poly[j],q=poly[i]
   if((p[axis]>n)===(q[axis]>n))continue
   spans.push(p[op]+(q[op]-p[op])*(n-p[axis])/(q[axis]-p[axis]))
 }
 spans.sort((a,b)=>a-b)
 return spans
}
function close(e,x,z,r){
 const t=max(0,min(e.len,(x-e.x)*e.u+(z-e.z)*e.v))
 return (e.x+t*e.u-x)**2+(e.z+t*e.v-z)**2<r*r
}
function onGround(e,d,h,base=.103){
 return {x:e.x+e.u*e.len*.5,z:e.z+e.v*e.len*.5,w:e.len,d,h,a:e.a,base,
   edge:e,from:0,to:e.len,top:h+base}
}
// Bends in narrow surveyed wings are passageways even without a doorway
// in a partition. Reserve the turn before assigning any furniture, on
// every storey, including the ground-floor physics layout.
const bends=new Map([
 [397311039,[-184.79,17.63]],[397315566,[1.93,100.06]],
 [397316209,[42.97,-1.80]],[397319800,[461.62,173.28]],
 [-1059,[3303.49,546.17]],[-2873,[866.25,575.19]],[-4213,[922.72,493.14]],
 [-8025,[453.41,1797.40]],[-9369,[110.91,-790.89]]
])
export function floorPlan27(a,edges,cuts=[]){
 const profile=profile27(a)
 const seed=Math.imul(a.id+1,0x9e3779b1)>>>0
 const partitions=[],doors=[],sites=[],solids=[],slots=[],lamps=[],islands=[],racks=[]
 const result={profile,seed,edges,partitions,doors,sites,solids,slots,lamps,islands,racks}
 if(!edges.length||profile.open||profile.prefab)return result
 const major=edges.reduce((p,q)=>q.len>p.len?q:p),U=major.u,V=major.v
 const poly=edges.map(e=>[(e.x-a.x)*U+(e.z-a.z)*V,(e.z-a.z)*U-(e.x-a.x)*V])
 const point=(x,z)=>[a.x+x*U-z*V,a.z+x*V+z*U]
 const map=e=>[(e.x-a.x)*U+(e.z-a.z)*V,(e.z-a.z)*U-(e.x-a.x)*V]
 const ext=[0,1].map(k=>{
   const all=poly.map(v=>v[k])
   return [min(...all),max(...all)]
 })
 const kind=profile.kind
 const hall=['industrial','shed','sport','nave','museum','pool','station'].includes(kind)
 const module=kind==='school'?8:kind==='shop'||kind==='clinic'?7.8:5.15
 const axes=ext.map(([lo,hi],i)=>{
   const n=hall?1:min(5,max(1,round((hi-lo)/(module*(i?1.09:.97)))))
   const line=[]
   for(let j=0;j<=n;j++)line.push(lo+(hi-lo)*(j+(j&&j!==n?((seed>>(i*5+j))&7)*.019-.067:0))/n)
   return line
 })
 const inside=(x,z)=>{
   const v=spanAt(poly,x,0)
   for(let i=0;i<v.length;i+=2)if(z>v[i]&&z<v[i+1])return true
   return false
 }
 // Partition segments are clipped to the footprint. Give each room at
 // least one door per shared wall, preserving the circulation grid.
 // Sweep the centre 46 cm either side of the doorway through a box
 // padded for the player. Check both box axes and the doorway tangent.
 function blocksDoor(dx,dz,u,v,w,d,du,dv){
   const along=abs(u*du+v*dv),cross=abs(u*dv-v*du)
   const halfW=w*.5+.4,halfD=d*.5+.4
   return abs(dx*u+dz*v)<=halfW+.46*cross&&abs(dx*v-dz*u)<=halfD+.46*along&&
     abs(dx*du+dz*dv)<=halfW*along+halfD*cross
 }
 for(let axis=0;axis<2;axis++){
   const fixed=axes[axis],other=axes[1-axis]
   const u=axis?U:-V,v=axis?V:U
   for(let i=1;i<fixed.length-1;i++){
     const t=fixed[i],span=spanAt(poly,t,axis)
     for(let k=0;k+1<span.length;k+=2)for(let j=1;j<other.length;j++){
       const lo=max(other[j-1],span[k]+.18),hi=min(other[j],span[k+1]-.18)
       if(hi-lo<2.1)continue
       const w=kind==='school'||kind==='office'?1.39:1.14
       const vec=s=>axis?point(s,t):point(t,s)
       // Test the whole approach, not just the centre. A return of the
       // outside wall can be very close on one side of an L-shaped wing.
       const target=lo+(hi-lo)*(.42+((i+j+axis+seed)%3)*.08)
       const start=lo+.97,end=hi-.97
       const free=s=>{
         const [x,z]=vec(s)
         for(const e of edges){
           const dx=x-e.x-e.u*e.len*.5,dz=z-e.z-e.v*e.len*.5
           if(blocksDoor(dx,dz,e.u,e.v,e.len,.18,u,v))return false
         }
         return true
       }
       const mid=max(start,min(end,target))
       let m=free(mid)?mid:undefined
       for(let step=.16;m===undefined;step+=.16){
         const a=max(start,mid-step),b=min(end,mid+step)
         if(free(a))m=a
         else if(free(b))m=b
         else if(a===start&&b===end)break
       }
       if(m===undefined)continue // Leave an open bay instead of sealing the room.
       const left=m-w/2,right=m+w/2
       for(const [s,end] of [[lo,left],[right,hi]]){
         const e=segment(...vec(s),u,v,end-s)
         if(e.len<.24)continue
         partitions.push(e)
       }
       doors.push(segment(...vec(left),u,v,w))
     }
   }
 }
 for(const e of partitions){
   if(cuts.some(c=>c.low<profile.tops[1]&&c.high>profile.tops[0]&&close(e,c.x,c.z,c.w+.07)))continue
   solids.push(onGround(e,.137,profile.tops[1]-.13))
 }
 for(let i=1;i<axes[0].length;i++)for(let j=1;j<axes[1].length;j++){
   const x=(axes[0][i-1]+axes[0][i])/2,z=(axes[1][j-1]+axes[1][j])/2
   if(inside(x,z))lamps.push(point(x,z))
 }
 // Back each grouping onto an actual outside wall or one interior wall.
 // Reject overlaps with doorways, other groups, and the original polygon.
 const maxSets=kind==='shed'?3:hall?10:Math.min(36,Math.max(4,lamps.length*2+2))
 const dividers=[...partitions,...doors],bend=bends.get(a.key)
 function candidate(e,t,nx,nz,depth,scale,fromWall){
   const x=e.x+e.u*t+nx*depth,z=e.z+e.v*t+nz*depth
   const cx=x+nx*.61*scale,cz=z+nz*.61*scale
   if(bend&&(cx-bend[0])**2+(cz-bend[1])**2<(1.41*scale+.5)**2)return
   for(const q of sites)if((q.cx-cx)**2+(q.cz-cz)**2<((q.scale+scale)*1.34)**2)return
   for(const r of dividers){
     if(e===r)continue
     const dx=cx-r.x,dz=cz-r.z,along=dx*r.u+dz*r.v
     const door=doors.includes(r),padding=door?.47:.14
     const h=abs(nx*r.u+nz*r.v)>.6
     const half=(h?.62:1.26)*scale+padding
     if(along>=-half&&along<=r.len+half&&abs(dx*r.v-dz*r.u)<(h?1.26:.62)*scale+padding)return
     // A diagonal cabinet can project into the route beyond the jamb.
     // Check the same traverse in the furnishing's own frame.
     if(door){
       const a=dx-r.u*r.len*.5,b=dz-r.v*r.len*.5
       if(blocksDoor(a,b,nz,-nx,2.52*scale,1.24*scale,r.u,r.v))return
     }
   }
   for(const side of [-1,0,1])for(const d of [.02,1.21]){
     const q={x:x+(nx*d+nz*side*1.25)*scale,z:z+(nz*d-nx*side*1.25)*scale}
     if(!inside(...map(q)))return
   }
   const site={x,z,cx,cz,nx,nz,anchor:e,u:nz,v:-nx,scale,a:atan2(nx,nz),index:sites.length,fromWall}
   sites.push(site)
   return true
 }
 const start=seed%edges.length
 // Alternate the front and rear walls of tiny outbuildings instead of
 // placing every rack along the first available side.
 const order=edges.map((e,i)=>edges[(i+start)%edges.length])
 if(kind==='shed'||kind==='shop'){
   const first=order[0],opposite=order.filter(e=>e.u*first.u+e.v*first.v<-.68)
   if(opposite.length)order.splice(1,0,...order.splice(order.indexOf(opposite[0]),1))
 }
 for(const scale of [1,.78,.58,.38]){
   for(let j=0;j<edges.length&&sites.length<maxSets;j++){
     const e=order[j]
     if(e.len<2.63*scale)continue
     const n=min(8,max(1,round((e.len-.18)/(3.39*scale))))
     for(let i=0;i<n&&sites.length<maxSets;i++){
       const t=(i+.5)*e.len/n
       if(candidate(e,t,-e.nx,-e.nz,.335,scale,true)&&kind==='shed')break
     }
   }
   if(sites.length<maxSets)for(const e of partitions)if(e.len>2.72*scale&&sites.length<maxSets){
     if(!candidate(e,e.len*.5,-e.v,e.u,.103,scale,false))
       candidate(e,e.len*.5,e.v,-e.u,.103,scale,false)
   }
   if(sites.length>=maxSets||scale<1&&sites.length)break
 }
 if(!lamps.length&&sites.length)lamps.push([sites[0].cx,sites[0].cz])
 // Contact removes only the affected furnishing on that floor. The
 // permanent layout and the positions elsewhere in the building are fixed.
 for(const site of sites){
   if(!occupied27(site,cuts,profile.tops[0],profile.tops[1]))continue
   slots.push(site)
   const {scale:s,nx,nz,u,v,cx,cz}=site
   const kind=contents27(result,site.index,0)
   const [depth,width,height]=sizes[kind]
   const d=depth*s,w=width*s
   const e=segment(cx-u*w*.5-nx*(.61*s-d*.5),cz-v*w*.5-nz*(.61*s-d*.5),u,v,w)
   const block=onGround(e,d,min(height*s,profile.tops[1]-.2))
   block.furnishing=true
   solids.push(block)
 }
 // Leave the middle aisle of the room free. The same small island may
 // be a low table, seats, a display or a workbench on another floor.
 if(!['shed','pool','sport'].includes(kind))for(let i=0;i<lamps.length&&islands.length<18;i++){
   const [x,z]=lamps[i]
   for(let attempt=0;attempt<4;attempt++){
     const q=(seed+attempt+3*i)%4
     const ix=x+((q&1)?.72:-.72)*U-((q&2)?.72:-.72)*V
     const iz=z+((q&1)?.72:-.72)*V+((q&2)?.72:-.72)*U
     if(bend&&(ix-bend[0])**2+(iz-bend[1])**2<1.1**2)continue
     if(!inside(...map({x:ix,z:iz}))||edges.some(e=>close(e,ix,iz,1.12)))continue
     if(sites.some(s=>(s.cx-ix)**2+(s.cz-iz)**2<(s.scale*1.34+.63)**2))continue
     if(dividers.some(e=>close(e,ix,iz,doors.includes(e)?1.48:.95)))continue
     if(islands.some(s=>(s.x-ix)**2+(s.z-iz)**2<1.9**2))continue
     const island={x:ix,z:iz,u:U,v:V,nx:-V,nz:U,index:i}
     islands.push(island)
     if(islandSafe27(island,cuts,profile.tops[0],profile.tops[1])){
       const e=segment(ix-U*.485,iz-V*.485,U,V,.97)
       const block=onGround(e,.62,hall?.92:.55)
       block.furnishing=true;solids.push(block)
     }
     break
   }
 }
 // Small storage rooms can lose all of their floor furniture. High wall
 // shelves and conduit boxes remain anchored on the surviving wall.
 if(kind==='shed'||sites.length<5||kind==='shop'&&lamps.length<2){
   for(const e of edges){
     if(e.len<.81)continue
     const t=e.len*.5,width=min(min(ext[0][1]-ext[0][0],ext[1][1]-ext[1][0])<2.4?.84:1.34,e.len-.59)
     const x=e.x+t*e.u-.252*e.nx,z=e.z+t*e.v-.252*e.nz
     const near=sites.filter(s=>s.anchor===e&&Math.abs((x-s.x)*e.u+(z-s.z)*e.v)<(1.25*s.scale+width*.5))
     if(near.some(s=>['wardrobe','bookcase','workshop','lockers','shop','counter','display','kitchen','bar'].includes(contents27(result,s.index,0))&&s.scale>.81&&occupied27(s,cuts,profile.tops[0],profile.tops[1])))continue
     if(!inside(...map({x:x-e.nx*.18,z:z-e.nz*.18})))continue
     racks.push({x,z,u:e.u,v:e.v,nx:-e.nx,nz:-e.nz,width,anchor:e})
   }
 }
 return result
}
export function rackSafe27(r,cuts,lo,hi){
 return !cuts.some(c=>c.low<hi&&c.high>lo&&
   (c.x-r.x)**2+(c.z-r.z)**2<(c.w+r.width*.31+.06)**2)
}
export function islandSafe27(site,cuts,base,top){
 return !cuts.some(c=>c.low<top&&c.high>base&&(site.x-c.x)**2+(site.z-c.z)**2<(c.w+.81)**2)
}
export function occupied27(site,cuts,base,top){
 if(!site.fromWall&&cuts.some(c=>c.low<top&&c.high>base&&close(site.anchor,c.x,c.z,c.w+.07)))return false
 for(const c of cuts){
   if(c.low>=top||c.high<=base)continue
   const dx=c.x-site.cx,dz=c.z-site.cz
   const u=max(0,abs(dx*site.u+dz*site.v)-1.25*site.scale)
   const v=max(0,abs(dx*site.nx+dz*site.nz)-.63*site.scale)
   if(u*u+v*v<(c.w+.46)**2)return false
 }
 return true
}
