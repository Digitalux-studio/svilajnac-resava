'use strict'
// Packed with the same map, collision grid and match rules as the browser.
const http=require('node:http')
const os=require('node:os')
const path=require('node:path')
const fs=require('node:fs')
const {WebSocketServer}=require('ws')
const {blocks}=require('../src/collision.js')
const {droneSpace}=require('../src/droneSpace.js')
const {createMatch}=require('../src/arenaRules.js')
const {fleet}=require('../src/layout.js')
const {createRooms}=require('./rooms.cjs')
const {files,version}=require('resava:release')

const ipv4=Object.values(os.networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal)
const local=ipv4.filter(n=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)).map(n=>n.address)
const host=process.argv[2]||'127.0.0.1'
const port=Number(process.argv[3]||4173)
if(host!=='127.0.0.1'&&!local.includes(host)||!Number.isInteger(port)||port<1024||port>65535){
  console.error('Izaberi adresu ovog računara sa lokalne mreže i port 1024–65535.',local)
  process.exit(1)
}
// A reverse proxy may terminate TLS, but it must preserve Host, Origin and
// Upgrade. Do not trust forwarded headers or allow arbitrary browser origins.
const address='http://'+host+':'+port
const origin=process.env.RESAVA_ORIGIN||address
const url=new URL(origin)
if(origin!==address&&(host!=='127.0.0.1'||url.origin!==origin||url.protocol!=='https:')){
  throw Error('RESAVA_ORIGIN zahteva HTTPS i lokalni proxy na 127.0.0.1')
}
const types={'.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp',
  '.woff2':'font/woff2','.webmanifest':'application/manifest+json','.html':'text/html; charset=utf-8','.mp4':'video/mp4'}
const assets=new Set(files)
const root=path.join(__dirname,'public')
const rooms=createRooms({createMatch,air:droneSpace({solids:{grid:blocks()}}),cars:fleet,version})
const sockets=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
const server=http.createServer({headersTimeout:10000,requestTimeout:15000},(req,res)=>{
  const reject=status=>{res.writeHead(status);res.end()}
  if(req.headers.host!==url.host)return reject(403)
  if(req.method!=='GET'&&req.method!=='HEAD')return reject(405)
  const route=req.url.split('?')[0],file=route==='/'?'/index.html':route
  if(!assets.has(file))return reject(404)
  const full=path.join(root,file)
  fs.stat(full,(err,stat)=>{
    if(err||!stat.isFile())return reject(404)
    res.writeHead(200,{
      'Content-Type':types[path.extname(file)]||'application/octet-stream',
      'Content-Length':stat.size,
      'Cache-Control':file.startsWith('/static/')?'public, max-age=31536000, immutable':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'
    })
    if(req.method==='HEAD')return res.end()
    const stream=fs.createReadStream(full)
    stream.on('error',()=>res.destroy())
    res.on('close',()=>stream.destroy())
    stream.pipe(res)
  })
})
server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/match'||req.headers.host!==url.host||req.headers.origin!==origin||
     req.headers.upgrade?.toLowerCase()!=='websocket'||sockets.clients.size>=64)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,ws=>rooms.accept(ws))
})
server.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'Port je zauzet. Proveri da li server već radi.':'Pokretanje nije uspelo. '+e.code)
  process.exitCode=1
})
server.listen(port,host,()=>{
  console.log('\n  SVILAJNAC   /   MINI-SERVER\n\n  '+origin+'/#soba=\n')
  console.log(host==='127.0.0.1'&&origin===address?'  Test samo na ovom računaru.':'  Otvorite isti link na svim uređajima.')
  console.log('  Jedan igrač pravi sobu i deli QR kod. Ostavite ovaj prozor otvoren.\n  Ctrl+C za gašenje servera.\n')
})
function stop(){
  rooms.close()
  for(const ws of sockets.clients)ws.terminate()
  sockets.close()
  server.close()
  server.closeAllConnections()
}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)
