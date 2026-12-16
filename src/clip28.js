// The camera advances by one simulation frame per call. A busy GPU can
// take longer to finish a shot without altering the exported frame rate.
function bytes(value,n=1){
 while(value>=256**n)n++
 const a=new Uint8Array(n)
 for(let i=n-1;i>=0;i--){a[i]=value;value=Math.floor(value/256)}
 return a
}
function element(id,...data){
 const size=data.reduce((s,b)=>s+(b.size??b.byteLength),0)
 let n=1
 while(size>=128**n-1)n++
 return new Blob([bytes(id),bytes(128**n+size,n),...data])
}
const uint=(id,n)=>element(id,bytes(n))
const str=(id,s)=>element(id,new TextEncoder().encode(s))
function webm(width,height,fps,count,groups){
 const header=element(0x1a45dfa3,uint(0x4286,1),uint(0x42f7,1),
   uint(0x42f2,4),uint(0x42f3,8),str(0x4282,'webm'),uint(0x4287,4),uint(0x4285,2))
 const duration=new DataView(new ArrayBuffer(8))
 duration.setFloat64(0,count*1000/fps)
 const info=element(0x1549a966,uint(0x2ad7b1,1000000),element(0x4489,duration),
   str(0x4d80,'Svilajnac'),str(0x5741,'Svilajnac'))
 const video=element(0xe0,uint(0xb0,width),uint(0xba,height))
 const tracks=element(0x1654ae6b,element(0xae,uint(0xd7,1),uint(0x73c5,1),
   uint(0x83,1),str(0x86,'V_VP8'),uint(0x23e383,Math.round(1e9/fps)),video))
 let offset=info.size+tracks.size
 const cues=[],clusters=[]
 for(const {time,blocks} of groups){
   const cluster=element(0x1f43b675,uint(0xe7,time),...blocks)
   clusters.push(cluster)
   cues.push(element(0xbb,uint(0xb3,time),element(0xb7,uint(0xf7,1),uint(0xf1,offset))))
   offset+=cluster.size
 }
 const segment=element(0x18538067,info,tracks,...clusters,element(0x1c53bb6b,...cues))
 return new Blob([header,segment],{type:'video/webm'})
}

export function clip28(width,height,fps=30){
 if(!globalThis.VideoEncoder||!globalThis.VideoFrame)throw Error('Ovaj uređaj ne podržava izvoz snimka.')
 const groups=[]
 let count=0,written=0,error,drain
 const encoder=new VideoEncoder({
   output(chunk){
     const key=chunk.type==='key',time=Math.round(chunk.timestamp/1000)
     if(key)groups.push({time,blocks:[]})
     const group=groups.at(-1)
     if(!group||time-group.time>32767){error=Error('Nedostaje ključni kadar.');return}
     const data=new Uint8Array(chunk.byteLength+4)
     new DataView(data.buffer).setInt16(1,time-group.time)
     data[0]=0x81
     data[3]=key?0x80:0
     chunk.copyTo(data.subarray(4))
     group.blocks.push(element(0xa3,data))
     written++
   },
   error(e){error=e;drain?.()}
 })
 encoder.ondequeue=()=>{if(encoder.encodeQueueSize<=3)drain?.()}
 encoder.configure({codec:'vp8',width,height,framerate:fps,bitrate:25000000,latencyMode:'quality'})
 function check(){
   if(error)throw error
   if(encoder.state==='closed')throw new DOMException('Snimanje je prekinuto.','AbortError')
 }
 async function push(canvas){
   check()
   const timestamp=Math.round(count*1e6/fps)
   const frame=new VideoFrame(canvas,{timestamp,duration:Math.round((count+1)*1e6/fps)-timestamp,alpha:'discard'})
   try{
     encoder.encode(frame,{keyFrame:count%fps===0})
     count++
   }finally{frame.close()}
   // Await each push so only a handful of uncompressed frames can queue.
   if(encoder.encodeQueueSize>3){
     await new Promise(resolve=>{drain=resolve})
     drain=null
     check()
   }
 }
 function close(){
   if(encoder.state!=='closed')encoder.close()
   drain?.()
   groups.length=0
 }
 async function finish(){
   check()
   try{
     await encoder.flush()
     check()
     if(!count||written!==count)throw Error('Snimak nije potpun.')
     return webm(width,height,fps,count,groups)
   }finally{close()}
 }
 return {push,finish,close}
}
