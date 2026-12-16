// Keep at most two extra meshes worth of CPU vertices. The packed draw
// stays in its original order, so cached and cold builds agree bit for bit.
// Slots retain only serial numbers: an evicted block can be collected even
// while its vertices are still visible in the output buffer.
export function heapCache27(limit,attributes){
 const entries=new Map(),slots=[],ranges=[]
 let used=0,serial=0,slot=0
 function begin(){
   slot=0
   ranges.length=0
 }
 function forget(key){
   const entry=entries.get(key)
   if(entry){used-=entry.count;entries.delete(key)}
 }
 function get(key,item,born){
   const entry=entries.get(key)
   if(!entry||entry.item!==item||entry.born!==born)return null
   entries.delete(key)
   entries.set(key,entry)
   return entry
 }
 function dirty(from,to){
   if(to<=from)return
   const n=ranges.length
   if(n&&ranges[n-1]===from)ranges[n-1]=to
   else ranges.push(from,to)
 }
 function remember(key,item,born,from,to){
   const count=to-from
   forget(key)
   while(used+count>2*limit||entries.size>=160)forget(entries.keys().next().value)
   const data=attributes.map(attr=>attr.array.slice(from*attr.itemSize,to*attr.itemSize))
   const entry={item,born,count,data,serial:++serial,from,shown:count}
   entries.set(key,entry)
   used+=count
   slots[slot++]=entry.serial
   dirty(from,to)
   return entry
 }
 function copy(entry,from,count=entry.count){
   const same=slots[slot]===entry.serial&&entry.from===from
   if(!same||entry.shown<count){
     for(let j=0;j<attributes.length;j++){
       const attr=attributes[j],src=entry.data[j],size=attr.itemSize
       attr.array.set(count===entry.count?src:src.subarray(0,count*size),from*size)
     }
     dirty(from,from+count)
   }
   slots[slot++]=entry.serial
   entry.from=from
   entry.shown=count
   return count
 }
 function end(){
   slots.length=slot
   if(!ranges.length)return
   for(const attr of attributes){
     const size=attr.itemSize
     // Three clears updateRanges after upload. A hidden scene can have
     // pending writes from previous builds, so preserve their union.
     if(attr.updateRanges.length){
       let first=ranges[0]*size,last=ranges[ranges.length-1]*size
       for(const r of attr.updateRanges){
         first=Math.min(first,r.start)
         last=Math.max(last,r.start+r.count)
       }
       attr.clearUpdateRanges()
       attr.addUpdateRange(first,last-first)
     }else for(let i=0;i<ranges.length;i+=2){
       attr.addUpdateRange(ranges[i]*size,(ranges[i+1]-ranges[i])*size)
     }
     attr.needsUpdate=true
   }
 }
 return {begin,end,get,remember,copy,get retained(){return used}}
}
