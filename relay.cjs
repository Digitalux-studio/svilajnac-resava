// Vercel function for the game's WebRTC setup. Use a dedicated TURN credential
// API key, never the account's developer secret. WebRTC peers necessarily see
// the allocated TURN username and password. Don't log or persist either.
let cached,refresh
const origin='https://svilajnac-resava.vercel.app'
const endpoint=/^turns?:[a-z0-9.-]+\.metered\.(?:ca|live):(?:80|443|3478|5349)(?:\?transport=(?:udp|tcp))?$/i
async function load(domain,key){
 const url=new URL('/api/v1/turn/credentials','https://'+domain)
 url.searchParams.set('apiKey',key)
 const response=await fetch(url,{signal:AbortSignal.timeout(3800),redirect:'error',cache:'no-store'})
 if(!response.ok)return []
 const data=await response.json()
 if(!Array.isArray(data))return []
 const servers=[]
 for(const item of data){
   if(!item||typeof item.username!=='string'||!item.username||
      typeof item.credential!=='string'||!item.credential)continue
   for(const urls of [].concat(item.urls)){
     if(typeof urls==='string'&&endpoint.test(urls))
       servers.push({urls,username:item.username,credential:item.credential})
   }
 }
 return servers.slice(0,6)
}
module.exports=async function ice(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Origin')
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end()}
 const h=req.headers
 if(h.origin!==origin||h['x-resava-game']!=='disaster'||(h['sec-fetch-site']&&h['sec-fetch-site']!=='same-origin'))return res.status(403).end()
 const domain=(process.env.METERED_DOMAIN||'').trim().toLowerCase()
 const key=(process.env.METERED_TURN_API_KEY||'').trim()
 if(!key||!/^[a-z0-9-]+\.metered\.live$/.test(domain))return res.json({iceServers:[]})
 // Coalesce bursts as a whole room joins. A provider outage should never
 // prevent joining on a LAN or using a working STUN path.
 if(!cached||cached.until<=Date.now()){
   refresh??=load(domain,key).catch(()=>[]).then(iceServers=>{
     cached={iceServers,until:Date.now()+(iceServers.length?60000:5000)}
   }).finally(()=>{refresh=null})
   await refresh
 }
 return res.json({iceServers:cached.iceServers})
}
