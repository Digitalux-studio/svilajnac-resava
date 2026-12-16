import {finish27} from './finish27.js'

const {min,max,cos,sin,hypot,atan2,abs,imul,PI}=Math
const frames=new WeakMap()
const sites={kiosk:0x343939,dinoGate:0x907360,pump4:0x92989c}
const plinth={mary:0xa9a397,stevan:0x302f2d,kolo:0x302b2b,memorial:0x9e988e,bust:0x999891}

// A parcel centre can be in an open courtyard. Find a floor strip along a
// real wall, clipping its depth at the first opposing edge or return.
function floorFrame(a){
 const f=a.f,n=f.length
 let sign=0,best=0,frame
 for(let i=0,j=n-2;i<n;j=i,i+=2)sign+=f[j]*f[i+1]-f[i]*f[j+1]
 // A shorter span can reach much further into a wedge-shaped parcel.
 for(const inset of [.035,.22])for(let i=0,j=n-2;i<n;j=i,i+=2){
   const l=sign>0?j:i,r=l===j?i:j,X=f[l],Z=f[l+1],dx=f[r]-X,dz=f[r+1]-Z
   const L=hypot(dx,dz)
   if(L<.02)continue
   const c=dx/L,s=-dz/L,lo=L*inset,hi=L-lo
   let D=Infinity
   for(let p=0,q=n-2;p<n;q=p,p+=2){
     if(p===i)continue
     const u=(f[p]-X)*c-(f[p+1]-Z)*s,v=(f[q]-X)*c-(f[q+1]-Z)*s
     if(max(u,v)<lo||min(u,v)>hi)continue
     const y=(f[p]-X)*s+(f[p+1]-Z)*c,z=(f[q]-X)*s+(f[q+1]-Z)*c
     if(max(y,z)<=0)continue
     const k=abs(u-v)<1e-8?0:(z-y)/(v-u)
     D=min(D,y+k*(max(lo,min(u,v))-u),y+k*(min(hi,max(u,v))-u))
   }
   if(D*(hi-lo)<=best||!Number.isFinite(D))continue
   best=D*(hi-lo)
   frame={x:X+(dx+s*D)*.5,z:Z+(dz+c*D)*.5,w:hi-lo,d:D,yaw:atan2(s,c),c,s}
   if(best>.456*abs(sign))return frame
 }
 return frame
}

function axes(a){
 let frame=frames.get(a)
 if(frame)return frame
 const f=a.f,yaw=a.a||0
 if(!a.kind&&f)frame=floorFrame(a)
 frame??={x:a.x,z:a.z,yaw,c:cos(yaw),s:sin(yaw),
   w:f?hypot(f[2]-f[0],f[3]-f[1]):a.w,d:f?hypot(f[4]-f[2],f[5]-f[3]):a.d}
 frames.set(a,frame)
 return frame
}

function vehicle(a,put,side,q,limit){
 const bus=a.key==='coach0'||a.key==='coach1',tractor=a.key==='tractor'
 const skin=tractor?0x394736:bus?(a.key==='coach0'?0x313f4c:0x62342d):q<.5?0x483c36:0x443e3e
 const dark=0x252124,rust=q<.48?0x824b32:0x68412e,axle=bus?.295:.306
 const H=bus?2.36:tractor?1.21:1.07+q*.13
 // The bus has one long collapsed passenger deck. The tractor keeps
 // the high rear axle, short power unit and narrow bonnet.
 put(0,.33*H,0,tractor?.41:.87,.73*H,.93,skin,-.018,0,.061*side)
 put(0,.68*H,tractor?-.17:.054,tractor?.39:.78,.46*H,bus?.81:.43,dark,.046,0,-.033*side)
 for(const rear of [1,-1]){
   const r=tractor&&rear>0?.55:bus?.45:.27
   put(0,r*.91,axle*rear,.88,r*2,tractor?(rear>0?.35:.205):bus?.078:.155,dark,.098)
 }
 put(.066*side,.67*H,-.35,.64,.22*H,.195,rust,-.22,.032,.14*side)
 if(limit<=5)return
 put(-.056*side,.91*H,tractor?-.21:.06,.68,.102*H,bus?.77:.37,skin,-.076,.041,.15*side)
 for(const flank of [-1,1])for(const rear of [1,-1]){
   const r=tractor&&rear>0?.55:bus?.45:.27
   put(.443*flank,r,axle*rear,.063,r*1.17,bus?.043:tractor&&rear>0?.192:.095,0x72665b,-.37,0,.09*flank)
 }
 put(-.385*side,.55*H,.012,.079,H,.21,skin,.19,.026,.105*side)
 put(.12*side,.51*H,.398,.69,.28*H,.163,rust,-.17,.02,-.13)
}

function monument(a,put,side){
 const stone=plinth[a.key]??0xc1b7a6
 if(a.key==='fountain'||a.key==='jet'){
   put(0,.046,0,.69,.134,.69,stone)
   for(let j=0;j<11;j++){
     const t=j*5*PI/6
     put(.418*sin(t),.107+.021*(j%3),.418*cos(t),.203,.31,.093,j%3?stone:0x73695e,.13,t,.025*side)
   }
   return
 }
 const cap=a.key==='kolo'||a.key==='memorial'?0xf5f2ed:0xaaa69b
 const H=min(1,.22+.103*a.h)
 put(0,.34*H,0,.94,.81*H,.91,stone)
 put(-.15*side,.85*H,-.11,.48,.72*H,.51,cap,.11,0,.17*side)
 put(.26*side,.61*H,.08,.32,.58*H,.63,stone,-.23,0,-.11)
 put(.04*side,1.03*H,.16,.39,.42*H,.45,0x3b453e,.47,.2,.32*side)
 put(.25*side,1.18*H,.29,.23,.37*H,.23,0x5a5b51,.23,0,.34)
 for(let j=0;j<7;j++){
   const t=j*6*PI/7
   put(.332*sin(t),.43*H,.332*cos(t),.151,.61*H,.18,j%2?cap:stone,.19,t,.23*side)
 }
}

// Parts are ordered from the silhouette out. Raising the budget reveals
// detail without moving a slab, changing a finish, or rerolling damage.
export function farRuins27(a,base,part,budget){
 const limit=Math.floor(budget)
 if(!(limit>0))return 0
 const {x,z,c,s,w:W,d:D,yaw}=axes(a)
 const seed=imul(a.id+1,0x9e3779b1),q=(seed>>>8&255)/255,side=seed<0?-1:1
 let count=0
 function put(u,h,v,w,H,d,tint,rx=0,ry=0,rz=0){
   if(count>=limit)return
   u*=W;v*=D
   part(x+u*c+v*s,base+h,z-u*s+v*c,w*W,H,d*D,tint,rx,yaw+ry,rz,a.kind===2?0:1+((seed>>>3)+count*47&255)/256)
   count++
 }
 if(!a.kind){
   const f=finish27(a),paint=f?.color??sites[a.key]??0xc4aba0
   const roof=f?.roof==='clay'?0xb1583f:f?.roof==='metal'?0x6c7881:0xa79f94
   const wall=f?.brick||a.h<9?0x9d513a:0x9b9388
   const H=min(1.54,.37+a.h*.078)*(.87+.22*q),end=seed&1?1:-1
   const pitch=min(.24,H/D),roll=min(.22,H/W)
   put(0,.34*H,0,.89,.88*H,.82,paint,-.12*pitch,0,.19*roll*side)
   if(count===limit)return count
   put(.12*side,.78*H,.09*end,.54,.56*H,.48,roof,.75*pitch*end,0,-.48*roll*side)
   put(-.23*side,.77*H,.36*end,.39,1.91*H,min(.13,.63/D),paint,.11*end,0,.88*roll*side)
   if(count===limit)return count
   put(-.39*side,.54*H,.14*end,min(.14,.63/W),1.38*H,.4,wall,.73*pitch,0,-.11*side)
   put(.248*side,.51*H,-.24*end,.28,1.31*H,.19,paint,-pitch*.68,0,.57*roll)
   if(count===limit)return count
   put(-.14*side,.79*H,-.13*end,.32,.66*H,.42,wall,.9*pitch,0,-roll)
   put(.05*side,1.09*H,.12*end,.37,.22*H,min(.09,.34/D),0x584134,-pitch,0,-roll*side)
   put(-.12*side,1.56*H,.36*end,.18,.49*H,min(.11,.51/D),wall,-.21*end,0,-roll)
   put(.22*side,.52*H,.306*end,.18,1.19*H,.18,0x827468,.77*pitch,0,roll)
   put(-.286*side,.69*H,-.255*end,.17,.86*H,.25,roof,.82*pitch,0,.82*roll)
 }else if(a.kind===2){
   vehicle(a,put,side,q,limit)
 }else{
   monument(a,put,side)
 }
 return count
}
