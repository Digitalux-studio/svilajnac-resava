import {occupancy28,openDoor28} from './occupancy28.js'
import {town27,queries27} from './cityIndex27.js'
import {opening27} from './breach27.js'
import {paneState28} from './paneState28.js'
// One immutable geometric index for all concurrent matches. Only damage,
// last contact, changed IDs and a tiny retransmission window belong to the room.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const lookup64=new Int16Array(128).fill(-1)
for(let i=0;i<64;i++)lookup64[alphabet.charCodeAt(i)]=i
const value=(str,i)=>lookup64[str.charCodeAt(i)]??-1
const dense=(ids,hp)=>ids.size>hp.length/3
function pack(ids,hp){
 if(dense(ids,hp)){
   let s='!',bits=0,n=0
   for(let i=0;i<hp.length;i++){
     bits=bits*128+hp[i];n+=7
     while(n>=6){n-=6;s+=alphabet[bits>>n];bits&=(1<<n)-1}
   }
   return n?s+alphabet[bits<<(6-n)]:s
 }
 let s=''
 for(const id of ids){
   const a=(id<<7)|hp[id]
   s+=alphabet[a>>18]+alphabet[a>>12&63]+alphabet[a>>6&63]+alphabet[a&63]
 }
 return s
}
function unpack(s,count){
 const changes=[]
 if(s[0]==='!'){
   if(s.length!==1+Math.ceil(count*7/6))return null
   let bits=0,n=0,id=0
   for(let i=1;i<s.length;i++){
     const v=value(s,i)
     if(v<0)return null
     bits=bits*64+v;n+=6
     if(n>=7){
       n-=7
       const health=bits>>n
       if(health>100)return null
       if(health<100)changes.push(id,health)
       id++;bits&=(1<<n)-1
     }
   }
   return id===count&&!bits?changes:null
 }
 if(s.length%4||s.length>count*4)return null
 for(let i=0;i<s.length;i+=4){
   const v=value(s,i)<<18|value(s,i+1)<<12|value(s,i+2)<<6|value(s,i+3)
   const id=v>>7,h=v&127
   if(id<0||id>=count||h>=100)return null
   changes.push(id,h)
 }
 return changes
}
// A normalized contact relative to this parcel (including wings). Quantize on
// the host as well as guests, so the same corner fails on every device.
const norm=(v,base,span,n)=>Math.max(0,Math.min(n,Math.round((v-base)*n/(span||1))))
function encodePoint(a,p){
 if(!p||!Number.isFinite(p.x+p.y+p.z))return 0
 const {l,r,t,b,h}=a.extent||a
 return Math.max(1,norm(p.x,l,r-l,511)<<15|norm(p.z,t,b-t,511)<<6|norm(p.y,0,h,63))
}
function decodePoint(a,v){
 if(!v)return {x:a.x,y:Math.min(a.h*.52,1.45),z:a.z}
 const {l,r,t,b,h}=a.extent||a
 return {x:l+(v>>15)*(r-l)/511,z:t+(v>>6&511)*(b-t)/511,y:(v&63)*h/63}
}
export function createStructures(){
 const world=town27(),{items,lookup}=world
 const hp=new Uint8Array(items.length).fill(100)
 const points=new Uint32Array(items.length)
 const point=a=>decodePoint(a,points[a.id])
 const holes=new Map(),earlier=new Map()
 const occupants=occupancy28(items,hp,holes)
 const changed=new Set(),pending=new Set(),historical=new Set(),fallen=[]
 let revision=0,sent=0,sentGlass=0,lastFull=-Infinity,cached,missing=false,stamp=0,shells=0
 const panes=paneState28(hp,()=>{revision++;cached=null},alphabet,value)
 const {glass}=panes
 const query=queries27(hp,world,holes,occupants,openDoor28,glass)
 // Physics, streamed visuals and particles have separate clocks. Each can
 // drain the same journal without copying or consuming another reader's IDs.
 const dirty=new Uint16Array(256)
 function changesAfter(after,visit){
   if(after===stamp)return stamp
   if(after<0||stamp-after>dirty.length)changed.forEach(visit)
   else for(let i=after;i<stamp;i++)visit(dirty[i&255])
   return stamp
 }
 function sketch(a,v,first){
   const plan=opening27(a,decodePoint(a,v),first?decodePoint(a,first):null)
   plan.code=v;plan.previous=first||0
   return plan
 }
 // Read-only. The renderer may prebuild geometry while an impulse is in
 // flight, but only set() may install a plan in the shared world.
 function preview(orb){
   const {d}=orb
   const range=Math.min(orb.remaining??32,32,d.y<0?-orb.y/d.y:Infinity)
   if(range<=0)return
   const hit=query.trace(orb,d,range)
   if(!hit||hit.pane28!=null)return
   const {item:a,distance:t}=hit,id=a.id
   if(a.kind||hp[id]<=36||earlier.has(id))return
   const v=encodePoint(a,{x:orb.x+d.x*t,y:orb.y+d.y*t,z:orb.z+d.z*t})
   return v?sketch(a,v,holes.get(id)?.code):undefined
 }
 function set(id,h,v=0,first=0,quiet=false){
   if(h>=hp[id])return
   if(quiet)historical.add(id)
   else historical.delete(id)
   hp[id]=h;points[id]=v;changed.add(id);pending.add(id);cached=null;dirty[stamp++&255]=id
   if(!h){
     fallen.push(items[id])
     if(!items[id].kind)shells++
     holes.delete(id);earlier.delete(id)
   }else if(!items[id].kind&&h<=65&&v){
     const last=holes.get(id)
     if(last&&last.code===v&&earlier.get(id)===(first||undefined))return
     holes.set(id,sketch(items[id],v,first));shells++
     if(first)earlier.set(id,first)
   }
 }
 function reduce(a,loss,hit){
   const id=a.id,h=Math.max(0,hp[id]-loss),v=encodePoint(a,hit)
   if(h&&holes.has(id)){
     // A glancing impact cannot plaster over a previous opening. The
     // second distinct contact may enlarge the first or open another wall.
     if(!earlier.has(id)&&v&&(loss>=24||h<=30))set(id,h,v,points[id])
     else set(id,h,points[id],earlier.get(id))
   }else set(id,h,v)
   revision++
 }
 function damage(hit,kit,scale=1){
   const a=hit?.item
   if(!a||items[a.id]!==a||!hp[a.id]||!Number.isInteger(kit)||kit<0||kit>6||!Number.isFinite(scale)||scale<=0)return false
   if(hit.pane28!=null){
     glass.break(a.id,hit.pane28)
     return false
   }
   const power=kit===6&&!a.kind?48:[12,19,9,17,0,56,87][kit]
   const loss=Math.round(power*[.75,1,1.28][a.kind]*Math.min(1,scale))
   if(loss<=0)return false
   reduce(a,loss,hit.point)
   return hp[a.id]===0
 }
 function contact(id,car,amount){
   if(!Number.isInteger(id)||!hp[id]||!(amount>0&&amount<=.72))return false
   let near=false
   query.within(car.x,car.z,3.15,a=>{if(a.id===id)near=true})
   if(!near)return false
   const a=items[id],loss=Math.round(amount*[16,28,97][a.kind])
   if(!loss)return false
   reduce(a,loss,{x:car.x,y:.76,z:car.z})
   return true
 }
 function frame(ids,from,start=0){
   const data=pack(ids,hp),msg=[revision,from,data]
   const windows=panes.pack(start)
   // IDs are already ordered by the HP stream (dense packets use map order).
   // No additional bytes on idle frames or legacy damage without a contact.
   if(!ids.size)return windows?[...msg,'','',windows]:msg
   // On large mixed baselines store the earlier contacts in HP order,
   // omitting redundant parcel IDs. A zero word means no first contact.
   const compact=windows&&from===0&&earlier.size*7>ids.size*4+1
   let fields='',some=false,history=compact?'!':''
   function append(id){
     const v=points[id]
     some||=v!==0
     fields+=alphabet[v>>18]+alphabet[v>>12&63]+alphabet[v>>6&63]+alphabet[v&63]
     const first=earlier.get(id)
     if(first){
       if(!compact)history+=alphabet[id>>12]+alphabet[id>>6&63]+alphabet[id&63]
       history+=alphabet[first>>18]+alphabet[first>>12&63]+alphabet[first>>6&63]+alphabet[first&63]
     }else if(compact)history+='AAAA'
   }
   if(data[0]==='!'){
     for(let i=0;i<hp.length;i++)if(hp[i]<100)append(i)
   }else ids.forEach(append)
   if(windows)return [...msg,fields,history,windows]
   if(some)msg.push(fields)
   if(history)msg.push(history)
   return msg
 }
 const snapshot=()=>cached??=frame(changed,0)
 // Typical updates are empty or only four characters per affected property.
 // A periodic complete frame plus an on-demand recovery handles dropped
 // packets, background tabs, guest resume and worker snapshot coalescing.
 function packet(seq,force=false){
   // A dense HP image includes all prior contacts. It must also advertise
   // a full baseline so receivers validate the count against all revisions.
   const full=force||seq-lastFull>=25||changed.size+glass.size<=16||dense(pending,hp)
   const result=full?snapshot():frame(pending,sent,sentGlass)
   if(full)lastFull=seq
   pending.clear();sent=revision;sentGlass=glass.stamp
   return result
 }
 function restore(p,quiet=false){
   if(!Array.isArray(p)||p.length<3||p.length>6)return false
   const [r,from,s,fields,history,windows]=p,mixed=p.length===6
   if(!Number.isSafeInteger(r)||!Number.isSafeInteger(from)||from<0||from>r||typeof s!=='string'||s.length>items.length*4||r<revision)return false
   if(from>revision){missing=true;return false}
   if(r===revision)return true
   const list=unpack(s,hp.length)
   if(!list||!list.length&&!mixed||list.length/2>r-from)return false
   if(!mixed&&from===0&&glass.size)return false
   if(p.length>=4&&(typeof fields!=='string'||fields.length!==list.length*2||/[^A-Za-z0-9_-]/.test(fields)))return false
   let extra
   if(mixed&&typeof history==='string'&&history[0]==='!'){
     if(history.length!==list.length*2+1||/[^A-Za-z0-9_-]/.test(history.slice(1)))return false
     extra=new Map()
     for(let k=0;k<list.length;k+=2){
       const j=k*2+1,id=list[k]
       const v=value(history,j)<<18|value(history,j+1)<<12|value(history,j+2)<<6|value(history,j+3)
       if(!v)continue
       if(!list[k+1]||list[k+1]>65||items[id].kind||fields.slice(k*2,k*2+4)==='AAAA')return false
       extra.set(id,v)
     }
     if(!extra.size)return false
   }else if(p.length===5||mixed&&history!==''){
     if(typeof history!=='string'||!history.length||history.length%7||history.length*2>list.length*7||/[^A-Za-z0-9_-]/.test(history))return false
     extra=new Map()
     // The sparse first contacts must occur in the same order as the HP
     // stream. Validate the entire record before applying even one change.
     for(let j=0,k=0;j<history.length;j+=7){
       const id=value(history,j)<<12|value(history,j+1)<<6|value(history,j+2)
       const v=value(history,j+3)<<18|value(history,j+4)<<12|value(history,j+5)<<6|value(history,j+6)
       while(k<list.length&&list[k]!==id)k+=2
       if(k===list.length||!list[k+1]||list[k+1]>65||items[id].kind||!v||extra.has(id)||fields.slice(k*2,k*2+4)==='AAAA')return false
       extra.set(id,v);k+=2
     }
   }
   const code=j=>fields?value(fields,j)<<18|value(fields,j+1)<<12|value(fields,j+2)<<6|value(fields,j+3):0
   // Dense HP is unique by construction. A repeated sparse ID could
   // associate two points with the same lot and displace its history.
   const seen=s[0]!=='!'&&list.length>2?new Set():null
   if(seen||holes.size)for(let i=0;i<list.length;i+=2){
     const id=list[i],h=list[i+1]
     if(seen?.has(id))return false
     seen?.add(id)
     if(!h||!holes.has(id))continue
     // A standing opening only grows. A full baseline can add a second
     // contact after lost deltas, but must preserve the known first one.
     const first=extra?.get(id),old=earlier.get(id),v=code(i*2)
     if(old){
       if(first!==old||v!==points[id])return false
     }else if(first){
       if(first!==points[id]||h>=hp[id])return false
     }else if(v!==points[id])return false
   }
   if(mixed){
     const next=panes.read(windows,r-from-list.length/2,from===0)
     if(!next||!next.length&&!list.length)return false
     // A baseline can contain a pane broken before the parcel fell.
     for(let i=0;i<next.length;i+=2)glass.break(next[i],next[i+1],quiet)
   }
   for(let i=0;i<list.length;i+=2)set(list[i],list[i+1],code(i*2),extra?.get(list[i]),quiet)
   revision=r;missing=false
   return true
 }
 return {...query,items,hp,occupants,glass,point,preview,holes,changed,fallen,historical,lookup,damage,contact,restore,snapshot,packet,changesAfter,
   intact:key=>hp[lookup.get(key)]!==0,
   get missing(){return missing},get revision(){return revision},get shellRevision28(){return shells},get solidRevision(){return stamp},get layoutRevision(){return fallen.length}}
}
