// The offline prefix table gives each pane a stable address. No room mesh
// or window layout is needed for a guest to validate and replay a frame.
import {paneOffset28,paneTotal28} from './paneOffsets28.js'
const width=paneTotal28<=262144?3:4
const cells=Math.ceil(paneTotal28/6)

export function paneState28(hp,changed,alphabet,value){
 const lots=new Map(),log=[]
 let baseline,mask
 const valid=(id,slot)=>Number.isInteger(id)&&id>=0&&id<hp.length&&
   Number.isInteger(slot)&&slot>=0&&slot<paneOffset28(id+1)-paneOffset28(id)
 // Keep a signed local key for independent readers. A quiet late join
 // restores all the absent panes without replaying their effects.
 const key=(id,slot)=>slot*hp.length+id
 const glass={
   has:(id,slot)=>lots.get(id)?.has(slot)??false,
   slots:id=>lots.get(id),
   break(id,slot,quiet=false){
     if(!valid(id,slot)||!hp[id]||glass.has(id,slot))return false
     let slots=lots.get(id)
     if(!slots)lots.set(id,slots=new Set())
     slots.add(slot)
     const k=key(id,slot)
     log.push(quiet?-1-k:k)
     if(mask)mark(mask,paneOffset28(id)+slot)
     baseline=undefined
     changed()
     return true
   },
   after(stamp,visit){
     const end=log.length
     for(let i=Math.max(0,stamp);i<end;i++){
       const v=log[i],k=v<0?-1-v:v
       visit(k%hp.length,Math.floor(k/hp.length),v<0)
     }
     return end
   },
   get stamp(){return log.length},
   get size(){return log.length}
 }

 // Sparse deltas cost one short word per new pane. A dense repair
 // needs at most one bit per pane, irrespective of the order of play.
 function mark(bits,n){bits[Math.floor(n/6)]|=1<<(n%6)}
 function pack(start){
   if(start===log.length)return ''
   if(!start&&baseline)return baseline
   // Allocate the dense mask only after the sparse form grows larger.
   // Future repairs then need no rescan of the old events.
   const reuse=!start&&mask
   const bits=reuse||((log.length-start)*width>cells?new Uint8Array(cells):null)
   let out=''
   if(!reuse)glass.after(start,(id,slot)=>{
     const n=paneOffset28(id)+slot
     if(bits)mark(bits,n)
     else{
       if(width===4)out+=alphabet[n>>18]
       out+=alphabet[n>>12&63]+alphabet[n>>6&63]+alphabet[n&63]
     }
   })
   if(bits){
     if(!start)mask=bits
     out='!'
     for(let i=0;i<bits.length;i++)out+=alphabet[bits[i]]
   }
   if(!start)baseline=out
   return out
 }
 // Decode the entire field before mutating either HP or glass. The
 // binary search skips parcels without panes, including repeated offsets.
 function read(s,budget,full){
   if(typeof s!=='string'||!s.length||s.length>cells+1||budget<1)return null
   const dense=s[0]==='!',seen=dense?null:new Set(),pending=[]
   let id=0,known=0
   function add(n){
     if(n<0||n>=paneTotal28||seen?.has(n)||--budget<0)return false
     seen?.add(n)
     if(n<paneOffset28(id)||n>=paneOffset28(id+1)){
       let lo=0,hi=hp.length
       while(lo+1<hi){
         const m=(lo+hi)>>>1
         if(paneOffset28(m)<=n)lo=m
         else hi=m
       }
       id=lo
     }
     const slot=n-paneOffset28(id)
     if(glass.has(id,slot))known++
     else if(!hp[id]||!valid(id,slot))return false
     else pending.push(id,slot)
     return true
   }
   if(dense){
     if(s.length!==cells+1)return null
     for(let i=1;i<s.length;i++){
       const v=value(s,i)
       if(v<0)return null
       for(let bits=v;bits;bits&=bits-1){
         if(!add(6*(i-1)+31-Math.clz32(bits&-bits)))return null
       }
     }
   }else{
     if(s.length%width||s.length>cells||s.length/width>budget)return null
     for(let i=0;i<s.length;){
       let n=0
       for(let j=0;j<width;j++)n=n<<6|value(s,i++)
       if(!add(n))return null
     }
   }
   if(!known&&!pending.length||full&&known!==log.length)return null
   return pending
 }
 return {glass,pack,read}
}
