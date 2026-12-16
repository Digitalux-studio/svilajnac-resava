// Break lines follow this parcel's wall and storey schedule. Each compound
// piece has one inertial body, including its plaster, woodwork and trim.
import {finish27} from './finish27.js'
import {gap27,sides27} from './breach27.js'
import {profile27} from './floorPlan27.js'

const {sin,cos,atan2,min,max,abs,floor}=Math
const brick=[0xae5531,0x8b4430,0xb2754c,0x994d33,0x964027,0xa45733]
const core=[0x988a78,0x7e7368,0xac9a82,0x817263,0x5b554d]
const pale=[0xf6e8cd,0xd5cbb8,0x9e9891,0xcfc0a7]
const copper=[0xc17146,0x873d26,0x85442c,0x97412c]
const glass=[0x829a9f,0x485e67,0x5e7c84,0xacc5c7]
const part=(w,h,d,c,grain=0,x=0,y=0,z=0)=>[x,y,z,w,h,d,c,grain]
const rand27=seed=>()=>{
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
}
function nearest(list,p){
 let best=Infinity,edge
 for(const candidate of list){
   const dx=p.x-candidate.x,dz=p.z-candidate.z
   const s=max(0,min(candidate.len,dx*candidate.u+dz*candidate.v))
   const d=(dx-candidate.u*s)**2+(dz-candidate.v*s)**2
   if(d<best){edge=candidate;best=d}
 }
 return edge
}
function impactEdge(plan,main,p){
 const e=main.edge
 if(abs((p.x-e.x)*e.nx+(p.z-e.z)*e.nz)<.49)return e
 // The second impact may be on an interior room divider, rather than
 // the street. Use that divider's tangent and cut interval.
 const {tops}=plan.rooms.profile
 let k=0
 while(k<tops.length-2&&p.y>tops[k+1])k++
 const inner=nearest(plan.sections(k).flatMap(s=>s.rooms.partitions),p)
 if(!inner)return e
 const nx=-inner.v,nz=inner.u
 const d=(p.x-inner.x)*nx+(p.z-inner.z)*nz
 if(abs(d)>.59)return e
 const side=plan.earlier&&(plan.earlier.x-p.x)*nx+(plan.earlier.z-p.z)*nz<0?-1:1
 return {...inner,nx:nx*side,nz:nz*side}
}
export function breakKits27(a,p,plan,seed,send){
 const rand=rand27(Math.imul(seed+501,78137))
 const s=()=>rand()-.5,n=()=>2*s()
 const choose=arr=>arr[floor(rand()*arr.length)]
 const spin=(k=7)=>[n()*k,n()*k,n()*k]
 const vehicle=a.kind===2||a.kind==null,stone=a.kind===1
 const main=plan?.cuts.at(-1)
 const ed=main?impactEdge(plan,main,p):!vehicle&&nearest(sides27(a),p)
 const angle=ed?ed.a:a.a??a.angle??a.yaw??0
 // For columns, shutters and arches use the signed tangent basis to map a
 // rigid body's local depth onto its outward-facing side of the street.
 const tx=cos(angle),tz=-sin(angle),nx=-tz,nz=tx
 const sign=ed&&(nx*ed.nx+nz*ed.nz)<0?-1:1
 function launch(t,y,out,w,h,d,v,parts,delay=0,omega=spin(),pitch=0,roll=0,density=1420,bounce=.18,plate=false){
   const [side,up,normal]=v
   send({
     pos:[tx*t+nx*sign*out,y,tz*t+nz*sign*out],size:[w,h,d],
     rot:[pitch,angle,roll],spin:omega,delay,parts,density,bounce,plate,
     vel:[tx*side+nx*sign*normal,up,tz*side+nz*sign*normal]
   })
 }
 if(vehicle){
   // Both faces of the door are rigidly attached to a metal frame.
   const v=seed%2?1:-1
   const bus=a.key==='coach0'||a.key==='coach1',big=bus||a.vehicle
   const r=big?1.36:.98
   launch(v*r,1.01*r,.44,1,.712,.082,[v*3.93,3.84,1.31],[
     part(1,.47,.067,0x544339,0,0,-.107,0),
     part(.93,.234,.017,0x506368,0,0,.215,0),
     part(.058,.694,.072,0x302a27,0,-.45,.012),
     part(.072,.706,.069,0x302a27,0,.463,.016),
     part(.998,.04,.07,0x777474,0,0,.338)
   ],.08,[3.25,-3.04,2.1],.334,.18,460,.25)
   launch(0,1.13*r,-1.41*r,1.11,.087,.878,[n()*1.55,4.85,-3.36],
     [part(1.11,.083,.878,0x504338),part(.891,.077,.035,0xa49a87,0,0,-.031,-.421)],.036,spin(4),.049,.163,660,.162)
   for(let i=0;i<19;i++){
     const side=i%2?-1:1,w=.057+.197*rand(),h=.032+rand()*.061,d=.046+.131*rand()
     launch(side*(.54+.08*(i%5)),.793+.134*(i%3),s()*1.9,w,h,d,
       [side*(1.91+rand()*4),1.3+rand()*4,n()*3.94],
       [part(w,h,d,i%3===0?choose(glass):choose(core),1+rand())],rand()*.11,spin(9),0,.082,680,.3)
   }
   return
 }
 const wall=finish27(a)?.color||0xc6b294
 if(plan){
   // Sample actual horizontal cut intervals so the pieces start inside the
   // removed material. Some of them land in the room and some on the street.
   const cut=main,edge=ed
   const centre=(p.x-edge.x)*edge.u+(p.z-edge.z)*edge.v
   let i=0
   for(const row of cut.rows){
     const gap=gap27(edge,row),y=(row.base+row.top)*.5
     if(y<.127||y>a.h+.16)continue
     const lo=gap?gap[0]-centre:-.67*row.r,hi=gap?gap[1]-centre:.67*row.r
     const width=hi-lo
     if(width<.158)continue
     const count=max(1,min(5,floor(width/.493)))
     for(let j=0;j<count;j++,i++){
       const t=lo+(j+.47+s()*.11)*(width/count)
       const w=min(.76,(width/count)*(.46+.51*rand()))
       const h=max(.048,(row.top-row.base)*(.61+.36*rand()))
       const d=.084+.126*rand()
       const o=rand()<.25?-1:1
       const force=.68+.91*rand()
       const c=i%4===2?choose(core):choose(brick),k=1.1+rand()
       const parts=[part(w,h,d,c,k)]
       if(i%3!==1)parts.push(part(w*.93,h*.89,.038,i%5===0?choose(pale):wall,k,s()*w*.047,s()*h*.079,sign*(d*.5+.007)))
       if(i%11===0)parts.push(part(w*.78,.027,d*.94,0x8e887c,k,0,-h*.47))
       launch(t,y,o<0?-.143:.021,w,h,d,[t*(1.28+rand())+n()*.83,1.81+rand()*2.426+(y-p.y)*.53,o*force*(1.83+rand()*2.21)],parts,
         .013*abs(t)+rand()*.037,spin(11),s()*.25,s()*.13)
     }
   }
   for(let j=0;j<10;j++){
     const fragment=j<2
     const w=fragment?.627+.481*rand():.079+rand()*.161
     const h=fragment?.068:.045,d=fragment?.076:.105
     const t=s()*.96
     launch(t,max(.47,p.y+n()*.45),.262,w,h,d,
       [t*5+n()*2.52,2.189+rand()*3.39,3.29+rand()*2.29],
       [part(w,h,d,fragment?(j?0x694335:0xd5c8ad):choose(glass),fragment?0:1.13+rand())],.037+rand()*.09,spin(13),s(),s(),550,.29)
   }
   return
 }
 if(stone){
   const gold=['mary','stevan','bust'].includes(a.key),chalk=a.key==='kolo'||a.key==='memorial'
   const size=max(.48,min(1.62,.27*min(a.w,a.d)+.37))
   for(let i=0;i<26;i++){
     const y=(i+.69)/26*max(.27,a.h),top=y>a.h*.44
     const w=size*(top?.17:.31)*(.84+rand()),h=min(y*1.2,.14+rand()*.45),d=.75*w
     const c=top&&gold?0x456961:top&&chalk?choose(pale):choose(core)
     const u=(i%4-1.5)*size*.39
     const parts=[part(w,h,d,c,1+rand())]
     if(i%3===0)parts.push(part(.74*w,.627*h,.773*d,c,1.6,w*.26,h*.39,d*.21))
     launch(u,y,(floor(i/4)%3-1)*.402*size,w,h,d,[u*2.48+n()*2,1.2+rand()*1.78,n()*2.93],parts,
       .032+.247*rand(),spin(6),n()*.29,n()*.234,2110)
   }
   return
 }
 // A frame, lintel and bonded courses can drop as one piece. Their angular
 // momenta are resolved by contacts between bodies, not an animation curve.
 const levels=profile27(a).tops
 const centre=(p.x-ed.x)*ed.u+(p.z-ed.z)*ed.v
 const roof=finish27(a)?.roof
 const low=min(.14,a.h*.1),upper=min(16,a.h-.09),breadth=min(9.92,ed.len)
 const left=min(max(-breadth*.5,-centre),ed.len-centre-breadth)
 const cols=max(1,min(5,floor(breadth/1.63))),span=breadth/cols
 let panels=0
 for(let row=0;row<levels.length-1&&panels<20;row++){
   const lo=max(low,levels[row]),hi=min(upper,levels[row+1]-.08)
   if(hi-lo<.42)continue
   for(let j=0;j<cols;j++,panels++){
     const x=left+(j+.5)*span,h=min(2.89,(hi-lo)*(.65+.28*rand()))
     const y=lo+(hi-lo)*.51,w=span*(.76+.18*rand()),d=.18+.101*rand()
     const outward=(j+row)%3!==1?1:-1
     const t=.058+.22*min(1,(abs(x)+abs(y-p.y))*.216)+.057*rand()
     const tint=choose(core)
     const parts=[]
     if((j+row)%3===0&&h>1.27&&w>.87){
       const inner=w*.63
       for(const k of [-1,1]){
         parts.push(part(w*.185,h,d,wall,1.22,k*w*.403))
         parts.push(part(.042,h*.69,.043,0x79614d,0,k*inner*.5,h*.036,sign*d*.44))
       }
       parts.push(part(inner,h*.26,d,tint,1.37,0,-.37*h),
         part(inner,h*.19,d,wall,1.39,0,.405*h),
         part(.81*w,.085,d+.095,0xbda783,0,0,-.24*h,.03),
         part(inner*.78,.041,.056,0xa69d8e,0,-.07*w,h*.142,d*.43))
     }else{
       parts.push(part(w,h,d,tint,1.38),part(w*.93,h*.91,.063,wall,1.31,0,-.016,sign*d*.5))
       for(let k=0;k<4;k++){
         const bw=.21+rand()*.18
         parts.push(part(bw,.128,.18,choose(brick),1.4,(w-bw)*s(),(k<2?-1:1)*h*.475,sign*.063))
       }
     }
     launch(x,y,.058,w,h,d,[n()*.91,rand()*.39-.51,outward*(1.39+rand()*1.27)],parts,t,
       [tz*n()+tx*outward*sign*1.37,n()*.67,tz*outward*sign*1.26-tx*n()],s()*.26,n()*.055,1610,.085,true)
   }
   if(row>0&&hi>lo+.953){
     const l=min(breadth,3.71)
     launch(left+breadth*.5,lo-.06,-.94,l,.169,1.38,[n()*.84,-1.065,n()*.69],
       [part(l,.16,1.38,0x847970,1.31),part(l*.98,.047,1.29,0xa79070,0,0,.094)],
       .123+.221*rand(),spin(.79),s()*.174,n()*.18,2000,.055)
   }
 }
 for(let j=0;j<33;j++){
   const top=j<12
   const w=top?.28+rand()*.29:.12+rand()*.37,h=top?.084:.093+rand()*.18,d=top?.366:.112+rand()*.121
   const x=left+breadth*(j+.28)/33
   const y=top?upper-.07:max(.29,min(upper,p.y+n()*1.246))
   const c=top?roof==='clay'?choose(copper):choose(core):choose(brick)
   launch(x,y,top?-.255:.454,w,h,d,[n()*2.32,top?rand()*.92:1+rand()*3.88,1.21+rand()*(top?2.17:3.81)],
     [part(w,h,d,c,1+rand())],top?.24+.26*rand():.082*rand(),spin(8),s()*.27,s()*.34)
 }
}
