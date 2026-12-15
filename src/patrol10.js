import routes from './depth10.json'
import tour from './street-tour.json'
import observations from './observed10.json'
import {network,ground,datum} from './layout.js'
import {unproject} from './coordinates.js'

const $=s=>document.getElementById(s),rad=Math.PI/180
const total=routes.reduce((n,r)=>n+r.points.length,0)
const mod=(n,len)=>(n%len+len)%len
export function createPatrol({g,view,read,write,notice,play,panel,leave,canStart,reset}){
 const picker=$('depthStreet'),meter=$('depthMeter'),plot=$('depthPlot'),card=$('postcard')
 const ids=new Set(routes.flatMap((r,i)=>r.points.map((p,j)=>i+'-'+j)))
 const stamps=new Set((read('kadrovi10')||'').split('|').filter(k=>ids.has(k)))
 let i=-1,j=-1,active=null,hold=0,advice='',pending=null,lastStreet=-1
 const progress=k=>routes[k].points.filter((p,n)=>stamps.has(k+'-'+n)).length
 const title=k=>tour[k].name+'   ·   '+progress(k)+' / '+routes[k].points.length
 const fill=()=>{
   picker.replaceChildren()
   const order=tour.map((_,k)=>k).sort((a,b)=>tour[a].name.localeCompare(tour[b].name,'sr-Latn'))
   for(let k of order)picker.add(new Option(title(k),k))
 }
 function closest(k=-1){
   let best=Infinity,hit=[0,0]
   for(let a=0;a<routes.length;a++){
     if(k!==-1&&k!==a)continue
     routes[a].points.forEach(([x,z],b)=>{
       const d=Math.hypot(x-g.p.x,z-g.p.z)
       if(d<best){best=d;hit=[a,b]}
     })
   }
   return hit
 }
 function route(k,n){
   const p=routes[k].points,count=Math.ceil(p.length/5)
   // Balanced chapters of 3–5 stops even on the long approach roads.
   const section=Math.floor(n*count/p.length)
   return [Math.ceil(section*p.length/count),Math.ceil((section+1)*p.length/count)-1]
 }
 function paint(k,n){
   const r=routes[k],p=r.points,[x,z,h,m]=p[n],note=observations[k+'-'+n]
   const [start,end]=route(k,n)
   $('depthCount').textContent=stamps.size+' / '+total+' kadrova'
   $('depthNo').textContent=(n+1)+' / '+p.length
   $('depthDist').textContent=Math.round(m)+' m od početka   ·   '+Math.round(datum+ground(x,z))+' m n. v.'
   $('depthOrigin').textContent=note?'Street View   /   avgust 2025':'Položaj sa karte'
   $('depthNote').textContent=note?.note||'Smer prati ulicu. Google otvara najbliži dostupan snimak, koji može biti u susednoj ulici.'
   $('patrolGo').textContent='Foto-patrola   '+(start+1)+' – '+(end+1)
   const [lat,lon]=unproject({x,z})
   $('depthRef').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(7)+','+lon.toFixed(7)+'&heading='+h+'&pitch=3&fov=96'
   meter.max=p.length-1;meter.value=n
   meter.style.setProperty('--pct',n/(p.length-1)*100+'%')
   const c=plot.getContext('2d'),w=plot.width,b=plot.height
   const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
   const mx=(Math.max(...xs)+Math.min(...xs))/2,mz=(Math.max(...zs)+Math.min(...zs))/2
   const scale=Math.min(2.5,(w-116)/(Math.max(...xs)-Math.min(...xs)),(b-108)/(Math.max(...zs)-Math.min(...zs)))
   const X=x=>(x-mx)*scale+w/2,Y=z=>(z-mz)*scale+b/2
   c.fillStyle='#10242f';c.fillRect(0,0,w,b);c.lineCap='round'
   c.strokeStyle='#19343e';c.lineWidth=1;c.beginPath()
   for(let u=0;u<w;u+=48){c.moveTo(u,0);c.lineTo(u,b)}
   for(let v=0;v<b;v+=48){c.moveTo(0,v);c.lineTo(w,v)}
   c.stroke()
   for(const [a,t,u,v,size,name] of network){
     if(Math.min(X(a),X(u))>w||Math.max(X(a),X(u))<0||Math.min(Y(t),Y(v))>b||Math.max(Y(t),Y(v))<0)continue
     c.lineWidth=Math.max(1.6,Math.min(12,size*scale))
     c.strokeStyle=name===tour[k].name?'#688a94':'#2a4652'
     c.beginPath();c.moveTo(X(a),Y(t));c.lineTo(X(u),Y(v));c.stroke()
   }
   c.lineWidth=4;c.strokeStyle='#ffc254';c.beginPath()
   for(let a=start;a<=end;a++)c.lineTo(X(xs[a]),Y(zs[a]))
   c.stroke()
   for(let a=0;a<p.length;a++){
     c.fillStyle=stamps.has(k+'-'+a)?'#71e6bb':a>=start&&a<=end?'#ffcf75':'#97adb5'
     c.beginPath();c.arc(X(xs[a]),Y(zs[a]),a===n?13:6,0,7);c.fill()
   }
   c.save();c.translate(X(x),Y(z));c.rotate(h*rad)
   c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,-38);c.lineTo(-11,-19);c.lineTo(11,-19);c.closePath();c.fill()
   c.strokeStyle='#fff';c.lineWidth=2.8;c.beginPath();c.arc(0,0,16,0,7);c.stroke();c.restore()
   c.fillStyle='#d9e7e6';c.font='bold 18px Barlow';c.fillText('S ↑',21,33)
   c.fillText(Math.round(r.meters)+' m',20,b-21)
 }
 function show(home=false){
   if(!home&&!canStart())return
   let [a,b]=home?[0,1]:closest()
   if(!home&&i>=0&&j>=0&&Math.hypot(g.p.x-routes[i].points[j][0],g.p.z-routes[i].points[j][1])<12)[a,b]=[i,j]
   fill();picker.value=a;paint(a,b);panel()
 }
 function skip(k,n){
   const p=routes[k]?.points[n];if(!p)return false
   const [x,z,h]=p
   if(!g.visit({eye:[x,z,x+19*Math.sin(h*rad),z-19*Math.cos(h*rad),1.9]}))return false
   i=k;j=n;return true
 }
 function browse(k,n,playRoute=false){
   if(!Number.isInteger(k)||!Number.isInteger(n)||!routes[k]?.points[n]||!canStart())return false
   reset()
   if(playRoute)n=route(k,n)[0]
   if(!skip(k,n)){notice('Nema slobodnog mesta');return false}
   leave(k)
   if(playRoute)begin(k,n)
   else notice(tour[i].name+'   ·   '+(n+1)+' / '+routes[i].points.length+'   ·   I dalje   ·   O foto-patrola',4.3)
   return true
 }
 function step(dir,k){
   if(k>=0&&routes[k].points.every(([x,z])=>Math.hypot(x-g.p.x,z-g.p.z)>125))k=-1
   if(active){notice('U prekida foto-patrolu pre preskakanja');return}
   let [a,b]=closest(k)
   if(k!==-1&&a===i&&j!==-1&&Math.hypot(g.p.x-routes[i].points[j][0],g.p.z-routes[i].points[j][1])<12)b=j
   browse(a,mod(b+dir,routes[a].points.length))
 }
 function target(){
   const [x,z,h]=routes[i].points[j]
   active.goal=g.destination={x,z,h,title:tour[i].name,photo:true}
   hold=0;advice='Stigni do oznake'
 }
 function begin(k,n){
   const [start,end]=route(k,n)
   const dir=1
   i=k;j=start
   active={start,end,dir,count:end-start+1,taken:0,goal:null}
   target()
   notice('Stani u krug i gledaj niz ulicu   ·   U prekid',3.8)
 }
 function cancel(){
   if(active&&g.destination===active.goal)g.destination=null
   active=null;hold=0;pending=null
 }
 function tick(dt){
   if(!active)return
   if(g.destination!==active.goal||g.mode!=='free'){cancel();return}
   const {x,z,h}=active.goal
   const distance=Math.hypot(x-g.p.x,z-g.p.z),speed=g.driving?Math.hypot(g.driving.speed,g.driving.side):g.onFootSpeed
   const m=view.camera.matrixWorld.elements
   let delta=Math.atan2(-m[8],m[10])-h*rad
   delta=Math.atan2(Math.sin(delta),Math.cos(delta))
   const moving=speed>.62||g.lift>.07
   const approach=distance>4.7
   const guide=approach?'Do mesta snimanja   '+Math.round(distance)+' m':moving?'Zaustavi se u krugu':g.viewMode===2?'B   ·   Spusti kameru':Math.abs(delta)>.48?(delta>0?'Okreni pogled ulevo':'Okreni pogled udesno')+'   '+Math.round(Math.abs(delta)/rad)+'°':''
   if(guide||view.door){advice=guide;hold=0;return}
   hold+=dt;advice='Drži kadar   '+Math.min(100,Math.floor(hold/.85*100))+'%'
   if(hold<.85)return
   const key=i+'-'+j,isNew=!stamps.has(key)
   if(isNew){stamps.add(key);write('kadrovi10',[...stamps].join('|'))}
   active.taken++
   if(active.taken===active.count){
     const msg=progress(i)===routes[i].points.length?'Ulica završena':'Deonica završena'
     cancel()
     pending={name:tour[i].name,index:j,meters:Math.round(routes[i].points[j][3])}
     lastStreet=i;play('win');notice(msg+'   ·   '+stamps.size+' / '+total+'   ·   O odaberi sledeću',5)
   }else{
     play('checkpoint');notice((isNew?'Novi kadar':'Ponovljen kadar')+'   ·   '+active.taken+' / '+active.count,1.6)
     j+=active.dir;target()
   }
 }
 function frame(){
   if(!pending)return
   // One small GPU-to-canvas copy at the last stop only, before HUD overlay.
   const c=card.getContext('2d'),src=view.canvas,w=card.width,h=card.height
   const r=Math.max(w/src.width,h/src.height)
   c.drawImage(src,(w-src.width*r)*.5,(h-src.height*r)*.5,src.width*r,src.height*r)
   const fade=c.createLinearGradient(0,h*.68,0,h)
   fade.addColorStop(0,'#08131d00');fade.addColorStop(1,'#08131dec');c.fillStyle=fade;c.fillRect(0,0,w,h)
   c.fillStyle='#ffbf48';c.font='bold 16px Barlow';c.fillText('SVILAJNAC     /     FOTOGRAFIJA '+(pending.index+1)+'     /     '+pending.meters+' m',34,h-66)
   c.fillStyle='white';c.font='900 40px Condensed';c.fillText(pending.name,32,h-21,w-64)
   pending=null;$('saveDepth').hidden=false
 }
 $('saveDepth').onclick=()=>{
   const a=document.createElement('a')
   a.href=card.toDataURL('image/jpeg',.94);a.download='Svilajnac - '+tour[lastStreet].name+'.jpg';a.click()
 }
 picker.onchange=()=>{const k=+picker.value,n=routes[k].points.findIndex((_,b)=>!stamps.has(k+'-'+b));paint(k,Math.max(0,n))}
 meter.oninput=()=>paint(+picker.value,+meter.value)
 for(const sign of [-1,1])$(sign<0?'depthPrev':'depthNext').onclick=()=>{
   const k=+picker.value;paint(k,mod(+meter.value+sign,routes[k].points.length))
 }
 $('depthGo').onclick=()=>browse(+picker.value,+meter.value)
 $('patrolGo').onclick=()=>browse(+picker.value,+meter.value,true)
 return {browse,show,cancel,tick,step,frame,stamps,routes,get active(){return active},get hint(){return advice},get position(){return [i,j]}}
}
