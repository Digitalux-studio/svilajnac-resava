// The builder prefixes this worker with a release ID and a list of local URLs.
// Only activate a release with a complete local copy, including all skies and tours.
const prefix='svilajnac-resava-'
const cacheName=prefix+release
const immutable=new Set(files.filter(file=>file.startsWith('/static/')))
async function save(){
 const cache=await caches.open(cacheName)
 // Reuse the browser's HTTP cache for the just-loaded immutable assets.
 // Keep parallelism bounded so the install doesn't monopolize a phone.
 const queue=['/',...files]
 async function copy(){
   while(queue.length){
     const path=queue.shift()
     const hashed=immutable.has(path)
     const response=hashed&&await caches.match(path)||await fetch(path,{cache:hashed?'force-cache':'no-cache'})
     if(!response.ok||response.redirected)throw Error('Incomplete game: '+path)
     if(path==='/'&&!(await response.clone().text()).includes('data-release="'+release+'"'))throw Error('Release changed')
     await cache.put(path,response)
   }
 }
 await Promise.all(Array.from({length:4},copy))
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(save()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
 await self.clients.claim()
})()))
async function navigate(request){
 // Ask for the current HTML every launch. If the signal disappears, boot
 // from the last complete installation rather than a partial new release.
 const abort=new AbortController()
 const id=setTimeout(()=>abort.abort(),3500)
 try{
   const url=new URL(request.url)
   const shared=url.searchParams.has('shareUrl')||url.searchParams.has('shareText')
   url.searchParams.delete('shareUrl')
   url.searchParams.delete('shareText')
   const online=await fetch(shared?url.href:request,{cache:'no-cache',signal:abort.signal})
   if(online.ok)return online
 }catch{}finally{clearTimeout(id)}
 return (await caches.open(cacheName)).match('/')
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==self.location.origin)return
 if(req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')){
   event.respondWith(navigate(req))
 }else if(!u.search&&files.includes(u.pathname)){
   event.respondWith(caches.open(cacheName).then(async cache=>await cache.match(req)||fetch(req)))
 }
})
