// Shared by the room host and WebGL. No rendered mesh, cache eviction,
// structural break or order of discovery can change a pane's address.
import {doorLight28,missingDoor28} from './doorGlass28.js'
import {panel28} from './panelPlane28.js'
import {windowRecords28,roofWindows28} from './windowRecords28.js'
import {entrances28} from './entrances28.js'
import {sides27,gap27} from './breach27.js'
import {profile27} from './floorPlan27.js'
const {max,min,abs,ceil}=Math
const empty={frames:[],panes:[],other:[],retired:[]},recent=new Map()
export const bead28=.038,bar28=.049

// Keep the line of the outside wall exactly. Imported casements can be
// several centimetres proud of it, or recessed inside the masonry.
function sheet28(a){
 if(!a||a.kind||!a.f||a.slot!==a.id)return empty
 const previous=recent.get(a)
 if(previous)return previous
 const doors=entrances28(a),records=windowRecords28(a),skylights=roofWindows28(a)
 if(!records.length&&!doors.length&&!skylights.length)return empty
 const frames=[],panes=[],other=[],retired=[],sheet={frames,panes,other,retired}
 function independent(w,roof=false){
   const panel=panel28(w,roof,a.key)
   panel.frame=frames.length
   panel.first=panel.slot=panes.length
   frames.push(panel);panes.push(panel);other.push(panel)
 }
 const {tops,floors,open,kind}=profile27(a)
 const stories=[]
 for(let i=0;i<floors;i++){
   const parts=a.layers?a.layers.filter(v=>v.index===i):[a]
   stories.push(parts.map(volume=>({volume,edges:sides27(volume),count:0})))
 }
 function place(part,floor,wing,edge,t,width,low,high,model){
   const {x,z,u,v,nx,nz,len}=edge
   const mid=t
   let l=max(.092,t-width*.5),r=min(len-.092,t+width*.5)
   // A doorway always wins over the older facade drawing. Preserve any
   // usable side light without cutting into the hinge or entry ramp.
   function reserve(left,right){
     if(right<=l||left>=r)return
     if(left-l>r-right)r=left
     else l=right
   }
   if(!floor)for(const d of doors){
     const dx=d.x-x,dz=d.z-z
     if(abs(dx*nx+dz*nz)>.44)continue
     const c=dx*u+dz*v,b=d.width*.5+.127
     reserve(c-b,c+b)
   }
   if(edge.fitted)for(const w of edge.fitted){
     if(high<=w.low-.035||low>=w.high+.035)continue
     reserve(w.t-w.width*.5-.065,w.t+w.width*.5+.065)
   }
   width=r-l
   if(width<.155||high-low<.157)return false
   t=(l+r)*.5
   const count=min(12,ceil((width-.08)/1.61))
   const X=x+t*u,Z=z+t*v
   const w={x:X,z:Z,nx,nz,u,v,width,low,high,floor,wing,first:panes.length,count,
     t,edge,model,depth:model?max(.36,min(1.14,abs((model.x-X)*nx+(model.z-Z)*nz)+.145)):.36,offset:t-mid}
   const b=(width-bead28*2-(count-1)*bar28)/count
   for(let i=0;i<count;i++){
     const at=(i-(count-1)*.5)*(b+bar28)
     panes.push({x:X+u*at,z:Z+v*at,nx,nz,u,v,width:b,low:low+bead28,high:high-bead28,
       floor,wing,frame:frames.length,slot:panes.length})
   }
   frames.push(w)
   ;(edge.fitted??=[]).push(w)
   part.count++
   return true
 }
 for(const w of records){
   const floor=w.floor,wing=w.wing??0,part=stories[floor]?.[wing]
   if(!part){independent(w);continue}
   let chosen,cost=Infinity,t=0
   for(const e of part.edges){
     const dot=w.nx*e.nx+w.nz*e.nz
     if(dot<.77)continue
     const x=w.x-e.x,z=w.z-e.z,h=x*e.u+z*e.v
     const n=abs(x*e.nx+z*e.nz)+max(0,-h,h-e.len)*2+(1-dot)*2
     if(n<cost){chosen=e;cost=n;t=h}
   }
   // Upper dormers, separate galleries and the open grandstand glass
   // have no supporting room wall in the ground-level extrusion.
   if(!chosen||!doors.length||cost>1.14||cost>.39&&w.low>=tops[floors]-.19){
     independent(w);continue
   }
   // Clerestories and gable lights can sit above the highest inhabited
   // ceiling. Keep them at their actual height, not on a lower floor.
   const low=max(tops[floor]+.122,w.low)
   const high=floor===floors-1?w.high:min(tops[floor+1]-.17,w.high)
   if(place(part,floor,wing,chosen,t,w.width,low,high,w))continue
   // The new doorway replaces the obsolete drawing beneath its leaf.
   // A layered pair of old labels may also represent one physical window.
   const threshold=!floor&&doors.find(d=>abs((w.x-d.x)*d.nx+(w.z-d.z)*d.nz)<.51&&
     abs((w.x-d.x)*d.u+(w.z-d.z)*d.v)<(w.width+d.width)*.5+.14)
   const covered=chosen.fitted?.find(q=>q.low<high&&q.high>low&&abs(q.t-t)<(w.width+q.width)*.5+.07)
   if(threshold||covered)retired.push({model:w,door:threshold,frame:covered})
   else independent(w)
 }
 // A blank auxiliary model may have no atlas labels at all. Give the
 // room daylight on its longest available side, leaving open shelters
 // alone. Both the drawing and the simulation consume this same record.
 if(doors.length&&!open)for(let f=0;f<floors;f++)for(const [wing,part] of stories[f].entries()){
   if(part.count)continue
   const edges=part.edges.slice().sort((a,b)=>b.len-a.len)
   const low=tops[f]+(kind==='shed'?1.13:.885),high=min(tops[f+1]-.29,tops[f]+2.236)
   for(const e of edges){
     if(e.len<.66)break
     for(const k of [.5,.24,.76]){
       if(place(part,f,wing,e,e.len*k,min(1.38,e.len-.38),low,high))break
     }
     if(part.count)break
   }
 }
 for(const w of skylights)independent(w,true)
 // Append lights last to keep the existing local identifiers of all
 // facade windows, dormers and skylights stable.
 for(const d of doors){
   const p=doorLight28(d,tops[1],frames.length,panes.length)
   frames.push(p);panes.push(p)
 }
 // Avoid retaining the helper lists through the edge descriptors.
 for(const parts of stories)for(const part of parts)for(const e of part.edges)e.fitted=undefined
 if(recent.size>=128)recent.delete(recent.keys().next().value)
 recent.set(a,sheet)
 return sheet
}
export function panes28(a){return sheet28(a).panes}
export function windows28(a){return sheet28(a).frames}
export function otherGlass28(a){return sheet28(a).other}
export function replaced28(a){return sheet28(a).retired}
export function lostWindow28(frame,cuts){
 if(!cuts?.length)return false
 if(frame.door28)return missingDoor28(frame.door28,cuts)
 const half=frame.width*.5,t=frame.t
 for(const c of cuts){
   if(c.low>=frame.high||c.high<=frame.low)continue
   for(const row of c.rows){
     if(row.top<=frame.low||row.base>=frame.high)continue
     const gap=gap27(frame.edge,row)
     if(gap&&gap[0]<t+half&&gap[1]>t-half)return true
   }
 }
 return false
}
// Test the glass at the wall plane. A frame or mullion is still solid.
// -1 is masonry, -2 a missing sash in a structurally broken wall.
export function paneAt28(a,x,y,z,cuts){
 const {panes,frames}=sheet28(a)
 for(let i=0;i<frames.length;i++){
   const w=frames[i]
   if(w.panel28||y<w.low||y>w.high)continue
   const dx=x-w.x,dz=z-w.z
   if(abs(dx*w.nx+dz*w.nz)>.033||abs(dx*w.u+dz*w.v)>w.width*.5)continue
   if(lostWindow28(w,cuts))return -2
   for(let j=w.first;j<w.first+w.count;j++){
     const q=panes[j]
     if(y>=q.low&&y<=q.high&&abs((x-q.x)*q.u+(z-q.z)*q.v)<=q.width*.5)return j
   }
 }
 return -1
}
