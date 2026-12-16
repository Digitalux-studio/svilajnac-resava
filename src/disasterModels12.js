// Instanced arcade vehicles and character props. No GPU allocations until
// the first active round. The simulation owns all positions and lifetimes.
import * as T from 'three'
import {peopleBatches} from './peopleMeshes.js'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {trackReaction,hitWeight} from './reaction26.js'
import {guestStep28} from './guestStep28.js'

const black=0x151a24, glass=0x243d51, silver=0x8393a1, ivory=0xeef5ed
const palette=[
 {team:0,body:0x16355b,trim:0x295378,line:0x12ccee,glow:[.12,2,3.6],edge:ivory},
 {team:1,body:0x903417,trim:0xb95529,line:0xf95417,glow:[3.8,.27,.016],edge:0x191623}
]
const {sin,cos,abs,max,min,PI}=Math
const tau=2*PI
// Flatten small painted primitives to a single static geometry per batch.
function sculpt(paint){
 const points=[],normals=[],colors=[],rgb=new T.Color()
 function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   if(rx)g.rotateX(rx)
   if(ry)g.rotateY(ry)
   if(rz)g.rotateZ(rz)
   g.translate(x,y,z)
   if(Array.isArray(c))rgb.fromArray(c);else rgb.set(c)
   const v=g.attributes.position,n=g.attributes.normal
   for(let i=0;i<(g.index?.count||v.count);i++){
     const k=g.index?g.index.getX(i):i
     points.push(v.getX(k),v.getY(k),v.getZ(k))
     normals.push(n.getX(k),n.getY(k),n.getZ(k))
     const brightness=c===glass?(.52+1.75*(v.getY(k)-1.16)):1
     colors.push(rgb.r*brightness,rgb.g*brightness,rgb.b*brightness)
   }
   g.dispose()
 }
 const box=(x,y,z,w,h,d,c,rx,ry,rz)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
 function surface(vertices,c){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
   const ids=[]
   for(let i=2;i<vertices.length;i++)ids.push(0,i-1,i)
   geo.setIndex(ids);geo.computeVertexNormals()
   add(geo,c)
 }
 // Extruded side profiles in y,z, with custom half-width at every corner.
 function hull(profile,c){
   let prev
   for(const side of [-1,1]){
     const pts=profile.map(([y,z,x])=>[x*side,y,z])
     surface(pts,c)
     if(prev)pts.forEach((v,i)=>{
       const j=(i+1)%pts.length
       surface([v,prev[i],prev[j],pts[j]],c)
     })
     prev=pts
   }
 }
 function mark(p,x,y,z,r,side=0){
   const pts=p.team?[[0,1],[-1,-.86],[1,-.86]]:[[-.85,1],[.85,1],[.75,-.29],[0,-1],[-.75,-.29]]
   function face(q,ink,d){
     surface(q.map(([u,v])=>side?[x+d*side,y+v*r,z+u*r]:[x+u*r,y+v*r,z+d*Math.sign(z)]),ink)
   }
   face(pts,p.edge,.003)
   if(p.team) {
     face([[-.51,-.6],[0,.32],[0,-.12],[-.24,-.6]],p.line,.006)
     face([[.51,-.6],[0,.32],[0,-.12],[.24,-.6]],p.line,.006)
   }else face([[0,.85],[.63,.85],[.57,-.19],[0,-.72]],p.line,.006)
 }
 paint({add,box,hull,mark,surface})
 const result=new T.BufferGeometry()
 for(const [key,attr] of [['position',points],['normal',normals],['color',colors]])
   result.setAttribute(key,new T.Float32BufferAttribute(attr,3))
 return result
}
function rover(p){
 const cargo=p.team===1,L=cargo?2.50:2.24,h=cargo?1.92:1.68,w=cargo?1.01:.95
 return sculpt(({hull,box,mark,surface})=>{
   hull([[.43,-L+.17,w-.11],[.43,L-.18,w-.11],[.59,L,w],[1.15,L-.022,w],[1.27,.52,w],[1.15,-L+.27,w],[.97,-L,w],[.63,-L,w]],p.body)
   hull([[1.13,-L+.42,w-.07],[1.19,1.86,w-.05],[h,1.59,w-.2],[h,-.92,w-.2]],p.trim)
   hull([[1.133,-L+.295,w-.046],[1.215,cargo?.12:1.91,w-.015],[h-.027,cargo?.05:1.57,w-.14],[h-.027,-1.03,w-.164]],glass)
   const roofDepth=cargo?1.31:2.78,centre=cargo?-.48:.284
   box(0,h+.033,centre,1.655,.117,roofDepth,p.body)
   box(0,h+.109,-.76,1.35,.087,.23,black)
   for(let i=-1;i<=1;i++)box(i*.42,h+.163,-.76,.366,.09,.173,i===0?ivory:p.glow)
   // Reinforced central windscreen divider, canopies and a reflective belt.
   const lean=Math.atan2(L-1.325,h-1.16)
   box(0,(h+1.106)/2,(-L-.735)/2,.059,Math.hypot(h-1.16,L-1.325),.059,black,lean)
   box(0,.64,-L-.011,2*w+.09,.21,.15,black)
   box(0,.625,L,2*w+.053,.17,.135,black)
   box(0,.927,-L-.013,1,.271,.042,black)
   box(0,1.063,-L-.026,.91,.027,.031,p.line)
   for(let i=-2;i<=2;i++)box(.158*i,.933,-L-.05,.04,.164,.043,0x455264,0,0,-.32)
   for(const s of [-1,1]){
     // Sloped frame corners follow the taper at the windscreen.
     const a=(w-.046)*s,b=(w-.164)*s
     surface([[a,1.131,-L+.286],[a-.074*s,1.131,-L+.286],[b-.069*s,h-.022,-1.039],[b,h-.022,-1.039]],p.body)
     box(s*.495,1.127,-L+.212,.686,.096,.065,p.body,.513)
     box(s*.476,1.191,-L+.374,.559,.026,.042,black,0,.072*s)
     box(.728*s,.904,-L-.038,.365,.137,.061,p.glow)
     box(.743*s,.889,L,.193,.316,.067,[2.6,.031,.016])
     box(.713*s,.64,-L-.102,.25,.068,.036,ivory)
     box(s*w,.986,-.056,.073,.12,L*1.78,p.line)
     box(s*(w+.03),.578,.01,.094,.081,L*1.81,black)
     box(s*(w-.076),(h+1.2)/2,-.126,.154,h-1.12,.115,p.body)
     box(s*(w-.05),1.427,-1.033,.22,.159,.216,black)
     box(s*(w-.09),1.156,-1.27,.127,.053,1.048,p.line)
     box(s*w,.935,-.374,.09,.591,1.246,p.trim)
     box(s*(w+.041),.611,-.149,.023,.041,1.45,silver)
     box(s*(w+.055),1.149,-.054,.038,.057,.255,black)
     mark(p,s*(w+.05),.945,-.493,.232,s)
     box(s*(w-.032),h+.049,centre,.071,.098,roofDepth-.26,silver)
     if(!cargo)box(s*(w-.066),1.446,1.032,.165,.541,.118,p.body)
     for(const a of cargo?[-1.653,.964,1.853]:[-1.447,1.449]){
       box(s*(w+.011),.819,a,.091,.115,.864,black)
       for(const e of [-1,1])box(s*(w+.011),.68,a+e*.432,.089,.352,.097,black,-e*.371)
     }
   }
   if(cargo){
     box(0,1.504,1.27,1.986,1.086,2.34,0x60291c)
     box(0,2.033,1.27,1.992,.113,2.356,p.trim)
     for(const s of [-1,1]){
       box(.994*s,1.467,1.271,.066,.632,2.22,p.trim)
       for(const z of [.298,.539,2.02,2.264])box(s*1.04,1.49,z,.051,.977,.076,black)
       mark(p,1.032*s,1.463,1.26,.307,s)
       box(s*.48,1.47,2.453,.824,.927,.048,p.trim)
     }
     mark(p,0,1.357,2.484,.32)
   }else{
     box(0,1.011,L,.893,.38,.06,p.trim)
     mark(p,0,1.011,L+.034,.175)
     for(const s of [-1,1])box(s*.538,1.014,L+.009,.104,.21,.052,ivory)
   }
 })
}
function hub(){
 return sculpt(({add,box})=>{
   const tyre=(r,d,x,c,n)=>add(new T.CylinderGeometry(r,r,d,n),c,x,0,0,0,0,PI*.5)
   tyre(.418,.275,0,0x181920,16)
   for(const s of [-1,1]){
     tyre(.264,.037,.133*s,0x46515d,12)
     tyre(.184,.033,.151*s,black,10)
     tyre(.092,.048,.164*s,silver,8)
     for(let j=0;j<3;j++)box(.166*s,0,0,.016,.044,.456,0x73808c,PI*j/3)
   }
 })
}
function vest(p){
 return sculpt(({box,mark,hull})=>{
   hull([[-.197,-.114,.13],[-.197,.112,.13],[-.047,.148,.144],[.108,.16,.167],[.158,.081,.125],[.133,-.11,.139]],p.body)
   box(0,.016,-.157,.316,.296,.064,p.trim)
   box(0,.008,-.191,.306,.214,.017,p.line)
   mark(p,0,.008,-.201,.099)
   box(0,.027,.159,.27,.192,.029,p.trim)
   box(0,.027,.175,.198,.164,.009,p.line)
   mark(p,0,.034,.181,.074)
   box(0,-.179,0,.289,.062,.27,black)
   box(0,-.176,.139,.071,.045,.018,silver)
   for(const s of [-1,1]){
     box(.119*s,.134,.005,.063,.064,.255,p.trim)
     box(.126*s,.166,.018,.035,.012,.23,p.line)
     box(s*.154,.024,0,.023,.074,.241,p.line)
     box(s*.112,.032,.176,.019,.22,.019,black)
     box(.107*s,-.094,.152,.094,.108,.06,black)
     box(.107*s,-.087,.184,.082,.021,.01,p.trim)
   }
 })
}
function helmet(p){
 return sculpt(({add,box,mark})=>{
   const dome=new T.SphereGeometry(1,12,6,0,tau,0,PI*.51).scale(.131,.121,.148)
   add(dome,p.body,0,.047,-.023)
   box(0,.053,.109,.225,.019,.068,p.line)
   box(0,.067,.103,.224,.012,.067,p.body)
   box(0,.087,.107,.112,.069,.031,p.trim)
   mark(p,0,.088,.126,.031)
   for(const s of [-1,1]){
     add(new T.CylinderGeometry(.048,.048,.033,8),p.trim,s*.106,.009,-.031,0,0,PI/2)
     add(new T.CylinderGeometry(.026,.026,.016,8),p.line,s*.124,.009,-.031,0,0,PI/2)
   }
   box(0,.025,-.131,.176,.091,.044,p.trim)
   box(0,.031,-.157,.155,.024,.015,p.line)
 })
}
// Compact silhouettes for the crowd. Only occupied team / kit batches draw.
function pulse(p,k){
 return sculpt(({add,box,hull})=>{
   if(k===6){
     add(new T.IcosahedronGeometry(.105,1),p.glow,0,.052,.28)
     for(let i=0;i<3;i++){
       add(new T.TorusGeometry(.143,.022,5,16),i===1?p.glow:p.trim,0,.052,.13+i*.155)
     }
     for(const sign of [-1,1])box(sign*.136,.055,.276,.049,.068,.49,p.body)
     box(0,-.06,.11,.072,.16,.09,black)
   }else if(k===5){
     add(new T.IcosahedronGeometry(.119,1),p.trim)
     add(new T.TorusGeometry(.127,.019,4,12),p.glow,0,0,0,.37)
     add(new T.TorusGeometry(.125,.014,4,12),silver,0,0,0,-.93)
     add(new T.IcosahedronGeometry(.063,0),p.glow,0,0,.085)
   }else if(k===4){
     box(0,0,0,.042,.21,.045,black)
     box(0,.088,0,.05,.056,.14,p.trim)
     hull([[.113,-.04,.018],[.126,.046,.017],[.432,.191,.002],[.348,.078,.013]],silver)
     hull([[.125,.014,.022],[.122,.051,.018],[.432,.191,.003]],p.glow)
   }else if(k===1){
     add(new T.CylinderGeometry(.107,.107,.144,10),p.body,0,.056,.038,0,0,PI*.5)
     for(const s of [-1,1])add(new T.TorusGeometry(.075,.013,4,10),p.glow,s*.075,.056,.038,0,PI*.5)
     box(0,-.041,.024,.084,.154,.067,black)
   }else{
     const length=[.26,0,.54,.72][k]
     box(0,0,length*.24,.142,.114,length,p.trim)
     box(0,.046,length*.24,.149,.018,length*.84,p.glow)
     box(0,-.05,-.016,.077,.146,.09,black)
     if(k===2){
       for(let j=0;j<4;j++)add(new T.TorusGeometry(.092,.014,4,10),j%2?black:p.glow,0,0,.23+.06*j)
     }else if(k===3){
       for(const s of [-1,1])box(.079*s,.052,.448,.028,.118,.348,silver)
       box(0,.085,.42,.033,.059,.37,p.glow)
     }else box(0,.04,.14,.156,.082,.088,ivory)
   }
 })
}
function uniform(team,i){
 const suit=new Float32Array(20)
 suit.set([1,1,1,0])
 suit.set(team?[.921,.213,.108]:[.088,.291,.744],4)
 suit.set(team?[.61,.311,.19]:[.18,.28,.44],8)
 suit.set([.281,.307,.37],12)
 const tone=[.934,.823,.747,1.082,.958,.867][i]
 suit.set([tone,tone**1.28,tone**1.59,i%3===1?0:.36],16)
 return suit
}
const suits=Array.from({length:6},(_,i)=>uniform(Math.floor(i/3),i))
function contact(){
 const n=32,pixel=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   const x=abs((i%32)-15.5)/16,z=abs((i>>5)-15.5)/16
   pixel[4*i+3]=max(0,1-x**4-z**4)*169
 }
 const map=new T.DataTexture(pixel,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}
function setup(root){
 const crowd=peopleBatches(root,false,null,true),pool=[],slots=[],vehicles=[]
 const shell=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.16,roughness:.49})
 shell.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float fxOpacity; varying float propFade;\n'+
     shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npropFade=fxOpacity;')
   shader.fragmentShader='varying float propFade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(propFade<.999&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>propFade)discard;
     if(max(vColor.x,max(vColor.y,vColor.z))>1.1) outgoingLight=vColor.rgb;
     #include <opaque_fragment>
   `)
 }
 const tint=new T.Color()
 function batch(name,geom,capacity,mat=shell){
   const mesh=new T.InstancedMesh(geom,mat,capacity)
   mesh.count=0;mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=mat===shell
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   const fade=mat===shell&&new T.InstancedBufferAttribute(new Float32Array(capacity).fill(1),1).setUsage(T.DynamicDrawUsage)
   if(fade)geom.setAttribute('fxOpacity',fade)
   root.add(mesh);pool.push(mesh)
   return (matrix,wear,alpha=1)=>{
     if(mesh.count>=capacity)return
     if(fade&&fade.getX(mesh.count)!==alpha){
       fade.setX(mesh.count,alpha);fade.needsUpdate=true
     }
     if(wear!==undefined){
       const fade=1-.82*wear
       mesh.setColorAt(mesh.count,tint.setRGB(fade,fade,fade))
     }
     mesh.setMatrixAt(mesh.count++,matrix)
   }
 }
 const teams=palette.map(p=>({
   car:batch('Patrola '+p.team,rover(p),8),
   armor:batch('Prsluk '+p.team,vest(p),16),
   cap:batch('Vizir '+p.team,helmet(p),16),
   gear:[],
   burst:batch('Signal '+p.team,new T.IcosahedronGeometry(1),24,new T.MeshBasicMaterial({color:new T.Color().fromArray(p.glow),toneMapped:false}))
 }))
 const wheel=batch('Točkovi',hub(),48)
 const shadow=batch('Senka patrole',new T.PlaneGeometry(1,1).rotateX(-PI/2),8,contact())
 const temp=new T.Matrix4(),local=new T.Matrix4(),base=new T.Matrix4(),euler=new T.Euler()
 const at=new T.Vector3()
 function equip(rig,pose,body){
   const t=teams[this.team]
   at.copy(rig.p[2]);at.y+=.122
   local.makeTranslation(at.x,at.y,at.z)
   t.armor(temp.multiplyMatrices(body,pose[2]).multiply(local),undefined,this.alpha)
   at.copy(rig.p[4])
   local.makeTranslation(at.x,at.y+.016,at.z)
   t.cap(temp.multiplyMatrices(body,pose[4]).multiply(local),undefined,this.alpha)
 }
 let rubble
 const grade=(x,z)=>ground(x,z)+(rubble?.layoutRevision?rubble.lift(x,z):0)
 const feet=(u,x,z)=>u.room28?ground(x,z)+(u.y-1.28):grade(x,z)+rise(x,z)+.09
 function actor(u,a,time,dt,q,d){
   const team=u.team?1:0,kit=teams[team],speed=abs(u.speed||0)
   const style=abs(a.id|0)%3
   a.team=team;a.uniform12=suits[team*3+style]
   a.look=style===1?1:style===2?4:0
   a.x=a.alive?u.x:a.restX;a.z=a.alive?u.z:a.restZ
   a.yaw=(a.alive?u.yaw:a.restYaw)+PI;a.d=d
   if(a.alive){
     a.flash=max(0,min(1,u.flash||0))
     const blend=1-Math.exp(-dt*17)
     a.motion=T.MathUtils.lerp(a.motion??0,T.MathUtils.smoothstep(speed,.03,1.26),blend)
     a.run=T.MathUtils.lerp(a.run??0,T.MathUtils.smoothstep(speed,1.48,4.29),blend)
     a.phase=(a.phase+dt*speed/(1.424+1.74*a.run))%1
   }else a.flash=0
   a.inside28=!!u.room28
   a.step28=a.inside28?guestStep28(a,u,time,dt):null
   const y=feet(u,a.x,a.z)
   crowd.emit(a,y,a.alive?time:a.fellAt,q)
   if(!a.alive)return
   const h=a.handCenter
   const k=u.kit>=0&&u.kit<7?u.kit:2
   const use=kit.gear[k]??=batch('Polje '+team+' · '+k,pulse(palette[team],k),16)
   const stagger=hitWeight(a.hit26)
   base.makeRotationFromEuler(euler.set(.192*stagger+(k===4?.84:-.14)*a.flash,a.yaw,.19*stagger,'YXZ'))
     .setPosition(h.x,h.y+.021,h.z)
   use(base)
   if(a.flash>.01){
     local.makeTranslation(0,k===4?.34:.019,k===3?.625:k===6?.51:k===2?.445:.22)
     local.scale(at.setScalar(.176*a.flash))
     kit.burst(temp.multiplyMatrices(base,local))
   }
 }
 function vehicle(u,i,dt){
   const t=u.team?1:0,x=u.x,z=u.z,c=cos(u.yaw),s=sin(u.yaw)
   const row=vehicles[i]??={angle:0}
   row.angle=(row.angle-dt*(u.speed||0)/.418)%tau
   const y=grade(x,z)+.058
   const pitch=Math.atan(.5*(grade(x-s,z-c)-grade(x+s,z+c)))
   const roll=Math.atan(.5*(grade(x+c,z-s)-grade(x-c,z+s)))
   base.makeRotationFromEuler(euler.set(pitch,u.yaw,roll,'YXZ')).setPosition(x,y,z)
   // Keep wheels grounded while contact compresses the corresponding
   // side of the painted shell. A disabled patrol stays as a dark hulk.
   const dents=u.dents,wear=u.disabled?1:min(1,u.damage||0)
   if(dents||wear){
     const left=dents?.[0]||0,right=dents?.[1]||0
     const front=dents?.[2]||0,rear=dents?.[3]||0
     local.makeScale(1-.044*(left+right),1-.088*wear,1-.059*(front+rear))
     local.setPosition(.044*(left-right),0,.136*(front-rear))
     teams[t].car(temp.multiplyMatrices(base,local),wear)
   }else teams[t].car(base,0)
   local.makeScale(2.72,1,t?5.94:5.27).setPosition(0,.011,0)
   shadow(temp.multiplyMatrices(base,local))
   local.makeRotationX(row.angle)
   for(const side of [-1,1]){
     for(let j=0;j<(t?3:2);j++){
       const axle=t?(j===0?-1.653:j===1?.964:1.853):(j===0?-1.447:1.449)
       local.setPosition(side*(t?.96:.914),.418,axle)
       wheel(temp.multiplyMatrices(base,local))
     }
   }
   if(!u.disabled&&u.flash>.01){
     local.makeScale(.182*u.flash,.149*u.flash,.154*u.flash).setPosition(0,t?2.09:1.853,-.76)
     teams[t].burst(temp.multiplyMatrices(base,local))
   }
 }
 const bounds=new T.Sphere()
 let previous
 return (state,time,dt,q,frustum,observer)=>{
   if(previous!==state){
     slots.length=vehicles.length=0
     previous=state
   }
   if(!state)return
   rubble=state.structures
   const eye=observer||state.p||state.player||state
   const x=eye.x||0,z=eye.z||0
   const range=q===2?265:q===1?205:150
   let count=0
   crowd.start()
   for(const m of pool)m.count=0
   for(let i=0;i<state.units.length;i++){
     const u=state.units[i]
     const a=slots[u.id]??={action:'pulse12',pose12:equip}
     if(!trackReaction(a,u,time)||u.disabled||count>=(state.online?30:16))continue
     const d=Math.hypot(u.x-x,u.z-z)
     if(d>=range)continue
     if(frustum){
       bounds.center.set(u.x,feet(u,u.x,u.z)+1.1,u.z)
       bounds.radius=a.alive?1.6:2.12
       if(!frustum.intersectsSphere(bounds))continue
     }
     // A player's stride must not jump when an earlier slot leaves the view.
     actor(u,a,time,dt,q,d)
     count++
   }
   crowd.finish()
   count=0
   for(const v of state.vehicles){
     if(v.disabled||v.hp<=0||count>=8)continue
     if(Math.hypot(v.x-x,v.z-z)>=range)continue
     if(frustum){
       bounds.center.set(v.x,grade(v.x,v.z)+1,v.z)
       bounds.radius=3.6
       if(!frustum.intersectsSphere(bounds))continue
     }
     vehicle(v,count++,dt)
   }
   for(const m of pool){
     m.visible=m.count>0
     if(!m.visible)continue
     m.instanceMatrix.clearUpdateRanges()
     m.instanceMatrix.addUpdateRange(0,m.count*16)
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
}
export function createDisasterModels(scene){
 // The owner is created on first entering Disaster. Attach *all* batches
 // now so the tiny warmup pass includes even the first patrol flash.
 const root=new T.Group()
 root.name='Disaster · posade i patrole'
 root.visible=false
 scene.add(root)
 const update=setup(root)
 return {
   update(state,time,dt,quality=1,frustum,observer){
     if(!state){
       if(root.visible){root.visible=false;update(null)}
       return
     }
     root.visible=true
     update(state,time,min(.11,max(0,dt||0)),quality,frustum,observer)
   }
 }
}
