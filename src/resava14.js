import {reach17,bed17,span17} from './reach17.js'
import {gradeCourts16} from './courtSite16.js'
import {schoolFloor16} from './campusSite16.js'
import {plaza15,topGrade15} from './parkGround15.js'
// Local coordinates in metres. S points from town to the school, V along the quay.
// OSM way 356037356 fixes the centre and bearing. The 40 × 8.5 m span is the rebuilt one.
const X=-152.525,Z=348.69,L=Math.hypot(26.39,31.7),U=-26.39/L,V=31.7/L
const {max,min,abs,sin}=Math
export const bridgeAxis14=Math.atan2(-V,U)
export const along14=(x,z)=>(x-X)*U+(z-Z)*V
export const across14=(x,z)=>(x-X)*V-(z-Z)*U
export const here14=(s,v)=>[X+s*U+v*V,Z+s*V-v*U]
const clamp=t=>min(1,max(0,t))
const blend=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const deck14=s=>1.74+s*.020
export const stepHeight14=.16
export const mouth14=sign=>deck14(sign*20)-8*stepHeight14
export const floor14=-8.26
export const flow14=-7.82
export const stepRun14=.37
export const ramp14=sign=>sign===1?-6.35:-2.42
export const rampLength14=sign=>Math.sqrt(484-ramp14(sign)**2)
export const rampSide14=(sign,r)=>-2.75+ramp14(sign)*r/rampLength14(sign)
export const sample14=(x,z)=>x>-373&&x<34&&z>203&&z<697

// Shoreline is taken from the two edges of the local Resava polygon, smoothed at bends.
export function channel14(v){
 if(v<-96)return -40.77+(v+96)*.027
 if(v<-54)return -30.9+(v+54)*.235
 if(v<-39)return -24.4+(v+39)*.433
 if(v<35)return -4.51+v*.509
 if(v<66)return 13.305+(v-35)*.317
 if(v<85)return 23.132+(v-66)*.089
 if(v<99)return 24.823
 return 24.823-(v-99)*.101
}
export const full14=v=>smooth(-110,-70,v)*smooth(129,96,v)
export const crest14=(v,side)=>side<0?15.1+min(.7,abs(v)*.035):18.4-3.4*smooth(0,32,abs(v))
export function bank14(s,v){
 const d=s-channel14(v),w=crest14(v,d)
 return 1-clamp((abs(d)-5.05)/(w-5.05))
}
// Street levels are sampled at the approaches to Kralja Petra I.
// Relative heights are art direction from the local account, not survey data.
export function grade14(x,z,base){
 if(!sample14(x,z))return base
 // Match the agricultural school entrance to the sampled street level.
 // The west wing follows the gentle fall of the same street toward the dorm.
 if(z>492){
   const along=(x+175.66)*.914+(z-545.88)*.406
   const depth=(z-545.88)*.914-(x+175.66)*.406
   if(depth>1&&depth<117&&along>-130&&along<68){
     const mix=smooth(1,6.7,depth)*smooth(117,98,depth)*smooth(-130,-110,along)*smooth(68,49,along)
     const street=-.3231-.147*smooth(-28,-87,along)
     return blend(base,street,mix)
   }
 }
 const s=along14(x,z),v=across14(x,z)
 if(s< -68||s>194||v< -147||v>183)return base
 let h=base
 // Hold the school on a level platform with a soft transition to the museum.
 const road=v< -76?171+.40*(v+76):v< -21?183+.22*(v+21):183-.1*(v+21)
 const school=smooth(12,49,s)*smooth(-139,-112,v)*smooth(41,6,v)*smooth(road-4,road-13,s)
 h=blend(h,.98,school)
 // Signed distance up the hotel driveway. Keep both ends level for vehicles.
 const uphill=(x+155.82)*.263-(z-543.85)*.9648
 const lateral=abs((x+155.82)*.9648+(z-543.85)*.263)
 const ht=smooth(12,51,s)*smooth(2,42,v)*smooth(171,119,v)*max(smooth(152,115,s),smooth(14,4.1,lateral)*smooth(1,7,uphill))
 h=blend(h,-.29+clamp((uphill-7)/40)*4,ht*smooth(-4,7,uphill))
 if(x> -251&&x< -150&&z>429&&z<547)h=topGrade15(x,z,h)
 // Keep the four landings aligned with the front steps and the long accessible lanes.
 if(abs(s)<59&&abs(v)<22){
    const side=s>0?1:-1
    const apron=smooth(59,41,abs(s))*smooth(21,10,abs(v))*smooth(10,19,abs(s))
    h=blend(h,mouth14(side)-.075,apron)
 }
 return gradeCourts16(x,z,h)
}
// Rendered ground goes beneath the concrete deck. Walking uses the deck or the incline directly.
export function bed14(x,z,base,offset=0){
 const h=reach17(x,z)
 return h&&h.b?bed17(h,base,offset):base+offset
}
export function walk14(x,z,base){
 if(!sample14(x,z)){const h=reach17(x,z);return h&&h.b&&!span17(x,z)?bed17(h,base,0):base}
 const s=along14(x,z),v=across14(x,z)
 if(x> -77&&x< -56&&z>358&&z<379)return plaza15(x,z,base)
 if(abs(v)<12&&abs(s)<43){
    const side=s>0?1:-1,r=abs(s)-20
    if(r<=0&&abs(v)<=4.33)return deck14(s)
    if(r>0){
      const l=rampLength14(side)
      const ramp=abs(v-rampSide14(side,r))<=1.52
      if(r<=l&&ramp)return deck14(side*20)-8*stepHeight14*r/l
      if(v>=-1.255&&v<=4.32&&r<stepRun14*8)return mouth14(side)+stepHeight14*clamp((8-r/stepRun14)/8)*8
    }
 }
 return schoolFloor16(x,z,span17(x,z)?base:bed14(x,z,base))
}

// Open the river boundary only across the new 8.5 m deck, keeping the walls on both sides.
export function prepareBridge14(data){
 const near=(a,b)=>Math.abs(along14(a,b))<45&&Math.abs(across14(a,b))<14
 for(const p of data.props){
   if(!near(p[0],p[1]))continue
   if(p[3]==='rail'||p[3]==='lantern'||p[3]==='lamp')p[3]='removed'
 }
 for(const p of data.plants){
   const s=along14(p[0],p[1]),v=across14(p[0],p[1])
   if(near(p[0],p[1])&&v>-11&&v<6.1||Math.abs(v)<103&&bank14(s,v)>.03&&p[3]<3)p[2]=0
 }
 for(const p of data.waterblock){
   for(const j of [0,p.length-2]){
      const s=along14(p[j],p[j+1]),v=across14(p[j],p[j+1])
      if(Math.abs(s)>18||Math.abs(Math.abs(v)-2.67)>.025)continue
      const side=v<0?-1:1
      const [x,z]=here14(s+.509*(side*4.21-v),side*4.21)
      p[j]=x;p[j+1]=z
   }
 }
 // Follow the full school ramp. Join the deck past the end of its
 // divider, so the map does not send pedestrians through the rail or
 // double back down the steps. The original stair node stays connected.
 const junction=here14(19.3,0)
 for(const way of data.roads){
   if(way[5]===356037356){
     way[1]=8.5
     way[3].splice(-2,0,...junction)
   }
   if(way[5]===1473738958){
     const len=rampLength14(1)
     way[3].splice(-4,4,...here14(20+len,rampSide14(1,len)),...here14(20,-2.75),
       ...here14(19.3,-2.75),...junction)
   }
 }
}
export const bridgeBlocks14=[]
function barrier(s1,v1,s2,v2,h=1.08,w=.092){
 const [x,z]=here14(s1,v1),[u,v]=here14(s2,v2)
 bridgeBlocks14.push([(x+u)*.5,(z+v)*.5,Math.hypot(x-u,z-v)+.018,w,h,Math.atan2(z-v,u-x)])
}
for(const d of [-1,1]){
 barrier(-20,d*4.17,20,d*4.17,1.2,.15)
 // Two long inclines flank the stairs on the axis of the original bike paths.
 for(const e of [-1.445,1.445])barrier(20*d,-2.75+e,(20+rampLength14(d))*d,rampSide14(d,rampLength14(d))+e)
 for(const v of [1.55,4.11])barrier(20*d,v,23.32*d,v)
}
for(let s of [-17.4,-8.7,0,8.7,17.4])barrier(s-.08,-1.26,s+.08,-1.26,5,.18)

export function quay14(v){
 const s=channel14(v)-crest14(v,-1)-.58
 return s
}
export const quayEdges14=[] // The flood wall follows the crest in quaySite17.
