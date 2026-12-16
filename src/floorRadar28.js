// A local plan drawn from the actual walls and landings. It takes the
// place of the street tile while inside, at the existing radar cadence.
const {abs,min,max,hypot}=Math
export function doorTicks28(c,walk,p,S,scale){
 if(!walk?.focus?.door||walk.distance>16)return
 c.save();c.lineCap='round'
 for(const {door:d} of walk.doors){
   const x=(d.x-p.x)*S,y=(d.z-p.z)*S
   if(abs(x)>30*S||abs(y)>30*S)continue
   const focus=walk.focus.door===d
   const t=(focus?3.45:1.79)*scale
   c.beginPath();c.moveTo(x-d.u*t,y-d.v*t);c.lineTo(x+d.u*t,y+d.v*t)
   c.lineWidth=3.91*scale;c.strokeStyle='#0b1a28';c.stroke()
   c.lineWidth=2.21*scale;c.strokeStyle=focus?'#ffe18a':'#9bf5d3';c.stroke()
 }
 c.restore()
}
export function floorRadar28(g,c,w,h,marker){
 const walk=g.walk28,at=walk.inside,p=g.p,plan=walk.plan
 const parts=plan.sections(at.floor),part=parts[at.wing]
 if(!part)return false
 const b=part.volume,span=min(32,max(15,max(b.r-b.l,b.b-b.t)*1.29))
 const S=w/span,scale=w/180,X=x=>(x-p.x)*S,Y=z=>(z-p.z)*S
 c.fillStyle='#101e2dea';c.fillRect(0,0,w,h)
 c.save();c.translate(w*.5,h*.5);c.rotate(p.angle)
 c.lineCap='square'
 for(const a of parts){
   c.beginPath()
   for(const e of a.rooms.edges)c.lineTo(X(e.x),Y(e.z))
   c.closePath()
   c.fillStyle=a===part?'#345361':'#263d4e';c.fill()
   c.save();c.clip()
   c.strokeStyle='#cfe1dc11';c.lineWidth=scale*.78;c.beginPath()
   for(let i=-span;i<=span;i+=2){
     const x=X(Math.floor(p.x)+i),z=Y(Math.floor(p.z)+i)
     c.moveTo(-w,z);c.lineTo(w,z);c.moveTo(x,-h);c.lineTo(x,h)
   }
   c.stroke()
   for(const s of a.rooms.sites){
     c.save();c.translate(X(s.cx),Y(s.cz));c.rotate(Math.atan2(s.v,s.u))
     c.fillStyle='#11283989';c.fillRect(-s.scale*S,-.42*s.scale*S,2*s.scale*S,.84*s.scale*S);c.restore()
   }
   c.restore()
   c.strokeStyle='#e0e1d3';c.lineWidth=2.3*scale;c.beginPath()
   for(const {base,top,edge:e,from,to} of a.walls)if(base<a.lo+.38&&top>a.lo+.38){
     c.moveTo(X(e.x+e.u*from),Y(e.z+e.v*from));c.lineTo(X(e.x+e.u*to),Y(e.z+e.v*to))
   }
   c.stroke();c.beginPath();c.lineWidth=1.61*scale;c.strokeStyle='#a9bdbb'
   for(const e of a.rooms.partitions){
     c.moveTo(X(e.x),Y(e.z));c.lineTo(X(e.x+e.len*e.u),Y(e.z+e.len*e.v))
   }
   c.stroke()
   for(const d of a.entries){
     c.save();c.translate(X(d.x),Y(d.z));c.rotate(Math.atan2(-d.nx,d.nz))
     const e=max(4.3*scale,d.width*S*.47)
     c.fillStyle='#82f4bd';c.fillRect(-e,-1.8*scale,e*2,3.6*scale)
     c.beginPath();c.moveTo(0,9*scale);c.lineTo(4*scale,4*scale);c.lineTo(-4*scale,4*scale);c.fill()
     c.restore()
   }
 }
 let closest,range=Infinity
 for(const s of plan.flights){
   if(at.floor!==s.floor&&at.floor!==s.floor+1)continue
   const up=at.floor===s.floor,m=up?s.start:s.end
   const r=s.well,x=X(r.x),z=Y(r.z),d=hypot(X(m.x),Y(m.z))
   if(at.wing===(up?s.wing:s.upperWing)&&d<range){range=d;closest=m}
   if(abs(x)>w*.75||abs(z)>h*.75)continue
   c.save();c.translate(x,z);c.rotate(Math.atan2(r.v,r.u))
   const width=2*r.a*S,length=2*r.b*S
   c.fillStyle='#183145';c.fillRect(-width/2,-length/2,width,length)
   for(const q of s.straight?[0]:[-1,1]){
     const wide=s.straight?width:width/2,mid=q*width/4
     const start=q===0||q===s.side?1:-1
     c.strokeStyle=(up?start:-start)>0?'#ffce72':'#abe4f2'
     c.lineWidth=scale*1.05;c.beginPath()
     for(let i=0;i<6;i++){
       const y=-length/2+s.run*S*(i+.5)/6
       c.moveTo(mid-.38*wide,y);c.lineTo(mid+.38*wide,y)
     }
     c.stroke()
   }
   c.restore()
 }
 if(closest&&range>w*.48){
   const x=X(closest.x),z=Y(closest.z)
   c.save();c.rotate(Math.atan2(z,x));c.translate(.447*w,0);c.fillStyle='#ffce72'
   c.beginPath();c.moveTo(5*scale,0);c.lineTo(-3*scale,4*scale);c.lineTo(-3*scale,-4*scale);c.fill();c.restore()
 }
 if(g.disaster?.online)for(const u of g.disaster.actors){
   const r=u.room28
   if(!u.hp||r?.id!==at.id||r.floor!==at.floor||r.wing!==at.wing)continue
   c.fillStyle=u.team?'#ff8048':'#5ce8f2';c.strokeStyle='#102334';c.lineWidth=1.22*scale
   c.beginPath();c.arc(X(u.x),Y(u.z),3.7*scale,0,Math.PI*2);c.fill();c.stroke()
 }
 c.rotate(-p.angle)
 marker(c,0,0,'self',scale*.81)
 c.restore()
 return true
}
