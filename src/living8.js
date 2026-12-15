import * as T from 'three'
import {cinema as screen,distance,visits,side,lost} from './neighbors8.js'
import {wildlife,base} from './wildlife8.js'
const {min,max,sin,cos,PI,atan2,abs,floor,hypot}=Math
const {smoothstep:S,lerp,clamp}=T.MathUtils
const v=(...x)=>new T.Vector3(...x)
function ballModel(scene){
 const geo=new T.SphereGeometry(.116,36,24)
 const mat=new T.MeshStandardMaterial({color:0xf57b32,roughness:.76})
 mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 ball8;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ball8=position/.116;')
   s.fragmentShader='varying vec3 ball8;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=normalize(ball8);
     float seam=min(min(abs(p.y),abs(p.z)),abs(abs(p.x)-.69+.34*p.z*p.z));
     diffuseColor.rgb*=.032+.968*smoothstep(.013,.032+fwidth(seam),seam);
     diffuseColor.rgb*=.90+.1*sin(p.x*296.)*sin((p.y+p.z)*276.);
   `)
 }
 const ball=new T.Mesh(geo,mat);ball.visible=false;ball.receiveShadow=true;ball.name='Ivina košarkaška lopta';scene.add(ball)
 return ball
}
function projection(scene){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=396
 const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 const m=new T.Mesh(new T.PlaneGeometry(screen.w,screen.h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 m.position.set(screen.x,base(screen.x,screen.z)+screen.y-.07,screen.z);m.rotation.y=screen.yaw;m.visible=false;m.castShadow=true;m.name="Letnji bioskop";scene.add(m)
 let last=-1
 return (t,on,b)=>{
   if(m.visible!==on){m.visible=on;scene.userData.filmChanged=true}
   if(!on)return
   b.push(m.position.x,m.position.y,m.position.z,0,m.rotation.y)
   for(let s of [-1,1]){
     const x=s*(screen.w/2+.027)
     b.brick(0x212328,x,-.248,0,.051,2.204,.051)
     b.brick(0x3e4145,x,-screen.y+.002,0,.164,.085,.78)
     b.brick(0x818284,x,-.974,0,.065,.129,.065)
   }
   b.brick(0x222427,0,0,-.032,screen.w+.116,screen.h+.104,.052);b.pop()
   const frame=floor(t*12)
   if(frame===last)return
   last=frame
   const sky=ctx.createLinearGradient(0,0,0,396)
   sky.addColorStop(0,'#174763');sky.addColorStop(1,'#f3b767')
   ctx.fillStyle=sky;ctx.fillRect(0,0,768,396)
   ctx.fillStyle='#ffd694';ctx.beginPath();ctx.arc(575,222,84,0,2*PI);ctx.fill()
   for(let i=0;i<25;i++){
     const x=i*37-79-t*2%37,h=30+48*abs(sin(i*3.62))
     ctx.fillStyle='#143044';ctx.fillRect(x,383-h,43,h+14)
     ctx.beginPath();ctx.moveTo(x-5,383-h);ctx.lineTo(x+20,357-h);ctx.lineTo(x+45,383-h);ctx.fill()
     ctx.fillStyle='#ffc372';ctx.fillRect(x+13,395-h,7,12)
   }
   ctx.fillStyle='#112c3c';ctx.fillRect(520,202,36,133)
   ctx.beginPath();ctx.moveTo(508,210);ctx.lineTo(538,117);ctx.lineTo(565,210);ctx.fill()
   for(let i=0;i<14;i++){
     const x=(t*47+71*i)%900-40,y=38+12*i+15*sin(t+i),f=9*sin(t*8+i)
     ctx.lineWidth=2.9;ctx.strokeStyle='#102334';ctx.beginPath();ctx.moveTo(x-13,y+f);ctx.quadraticCurveTo(x-7,y-7,x,y+2);ctx.quadraticCurveTo(x+8,y-6,x+13,y+f);ctx.stroke()
   }
   ctx.fillStyle='#fff2d7';ctx.font='900 80px Condensed, sans-serif';ctx.fillText('POVRATAK',49,205)
   ctx.font='700 22px Barlow, sans-serif';ctx.fillText('KRIVA ČARŠIJA    /    SVILAJNAC',53,241)
   tex.needsUpdate=true
 }
}
export function createLiving(scene){
 const b=wildlife(scene),ball=ballModel(scene),film=projection(scene)
 const cast=[
   ['Mina',-54.4,122,0,1,'leash'],['Vanja',-7.84,8.38,1.66,0,'catch'],
   ['Iva',-3.68,8.04,-1.5,5,'catch'],['Rade',-51.15,99,PI+.19,14,'feed'],...side
 ].map(([name,x,z,yaw,look,action,line],j)=>({name,x,z,yaw,look,action,line,id:60001+j,alpha:0,travel:0,motion:0,run:0,child:j===2}))
 const [mina,vanja,iva,rade]=cast
 const audience=[[-43.13,302.93],[-42.91,305.91],[-41.51,304.87],[-41.23,302.42]].map(([x,z],j)=>({
    x,z,id:62000+j,name:['Ognjen','Kristina','Dimitrije','Nina'][j],action:'watch',
    yaw:atan2(screen.x-x,screen.z-z),pitch:.045,look:[4,9,12,3][j],child:j===3,alpha:0,travel:0,motion:0
 }))
 let ballClock=0,ballShift=0,started=-10,wasPlaying=false
 const fromBall=v()
 // The dog walker visits two corners of the same plaza, stopping for Žuća.
 // Keep her within sight of the lost ball at either end.
 function pose(time,g,reach,dt,initial){
   const s=g.story,p=g.p
   const group=[]
   for(const a of cast){
     if(distance(p,a)>reach-1){a.alpha=0;continue}
     group.push(a)
     a.beat=(time/(a.action==='feed'?4.31:4.9+a.look*.15)+a.look*.174)%1
     a.glance=0;a.pitch=0
   }
   if(g.projectionPreview&&(s?.live||distance(p,visits[3])>30))g.projectionPreview=false
   if(s){
     s.walker=mina
     if((s.screen||g.projectionPreview)&&distance(p,visits[3])<32)for(const a of audience){a.beat=(time*.22+a.id*.27)%1;group.push(a)}
     else for(const a of audience)a.alpha=0
   }
   const age=s?.arrived&&s.idx===0?g.t-s.arrival:time
   const j=floor(age/10.6),q=age-j*10.6,k=clamp((q-4.92)/5.51,0,1)
   const theta=PI*(j+S(k,0,1))
   mina.x=-54.4+1.57*(1-cos(theta));mina.z=122+1.36*sin(theta)
   mina.motion=4*k*(1-k)
   mina.travel=theta*1.47
   mina.yaw=atan2(1.57*sin(theta),1.36*cos(theta))
   mina.pitch=.29;mina.glance=-.46
   const play=s?.idx===1&&s.step
   if(!play&&wasPlaying)ballShift=time-1.77
   if(play&&!wasPlaying){
     started=ball.visible?time:time-1
     fromBall.copy(ball.position)
   }
   wasPlaying=!!play
   ballClock=((time-ballShift)/3.54%1+1)%1
   const phase=play===1?s.phase||0:play===2?(g.t-s.returned)/1.03:ballClock
   const pass=beat=>beat<.26?beat*.48/.26:.48+.52*(beat-.26)/.74
   vanja.beat=pass((ballClock+.5)%1);iva.beat=pass(ballClock)
   if(play){
     const receiver=s.passes%2?iva:vanja,sender=receiver===iva?vanja:iva
     sender.beat=play===1?min(.82,phase*1.8):.89+phase*.1
     receiver.beat=play===2?.62+.38*phase:.64
   }
   for(const a of [vanja,iva]){
     const other=a===iva?vanja:iva
     const to=play?p:other,target=atan2(to.x-a.x,to.z-a.z)
     a.yaw=lerp(a.yaw,target,initial?1:1-Math.exp(-dt*6))
     a.pitch=a===iva?-.22:.17
   }
   return group
 }
 function props(t,g,visible){
   const s=g?.story,p=g?.p
   b.begin();ball.visible=false
   film(t,!!((s?.screen||g?.projectionPreview)&&distance(p,visits[3])<32),b)
   if(!g){b.finish();return}
   const close=a=>a.alpha>.25&&a.d<31&&visible.includes(a)
   if(s){
     s.actor=null;s.now=g.t;s.rush=g.sprint||!!g.driving
     for(const a of visible)if(a.line&&a.alpha>.65&&a.d<2.77&&a.d<(s.actor?.d??3))s.actor=a
   }
   if(close(mina))b.dog(t,mina,!!((s?.bits&1)&&!(s?.again&&s?.idx===0)),s?.idx===0&&s?.step===1)
   if(!((s?.bits&1)&&!(s?.again&&s?.idx===0))&&!(s?.idx===0&&s.step===2)&&distance(p,lost)<28){
     const y=base(lost.x,lost.z)
     b.soft(0xe0ef21,lost.x,y+.054,lost.z,.055,.055,.055)
     b.shade(lost.x,lost.z,.19,.18)
     if(s?.idx===0&&s.step===1&&distance(p,lost)>1.6){
       const h=y+.49+.065*sin(t*3)
       for(const i of [-1,1])b.line(0xffcc1e,.014,lost.x+i*.111,h+.115,lost.z,lost.x,h,lost.z)
     }
   }
   if(close(rade))b.flock(t,rade,p,s,s?.play)
   if((close(iva)||close(vanja))&&iva.handCenter&&vanja.handCenter){
     const play=s?.idx===1&&s.step,A=iva.handCenter,B=vanja.handCenter
     let spin=0
     function toss(from,to,k,seconds){
       k=clamp(k,0,1);ball.position.lerpVectors(from,to,k)
       ball.position.y+=4.905*seconds*seconds*k*(1-k)
       spin=3.7*k
     }
     if(!play){
       const child=ballClock<.5,actor=child?iva:vanja
       const q=actor.beat
       if(q<.48)ball.position.copy(actor.handCenter)
       else toss(actor.handCenter,child?B:A,(q-.48)/(.24*.52/.74),.85)
     }else{
       const hand=v(p.x-.61*sin(p.angle),base(p.x,p.z)+1.16,p.z-.61*cos(p.angle))
       const to=s.passes%2?A:B,from=s.passes%2?B:A
       if(play===2)toss(hand,to,(g.t-s.returned)/1.03,1.03)
       else if(s.phase>.88)toss(hand,from,(s.phase-.88)/.12,.39)
       else toss(from,hand,(s.phase-.26)/.26,.85)
     }
     if(play&&t-started<.54){
       const k=S(t-started,0,.54)
       ball.position.lerp(fromBall,1-k)
       ball.position.y+=.44*k*(1-k)
     }
     const h=ball.position
     ball.rotation.set(-spin,0,.4+spin*.52);ball.visible=true
     b.shade(h.x,h.z,.44,.44,0,.78)
   }
   for(const a of visible)if(a.action==='photo'&&a.handCenter&&a.alpha>.63&&a.d<14){
     const h=a.handCenter;b.push(h.x,h.y,h.z,0,a.yaw)
     b.brick(0x202729,0,0,0,.15,.081,.014)
     b.dot(0x53667c,-.057,.022,.01,.012,.012,.007);b.pop()
   }
   b.finish()
 }
 return {pose,props,cast}
}
