// Loose indoor details are baked into the shell, with no Object3D per part.
// Each bay has its own seed, so a missing table never moves another room.
const stain=[0x81392b,0x34545a,0x865f38,0x365141,0x87494a,0x464553,0xc19063]
const fabrics=[0xb26846,0xbea98a,0x517074,0x75555a,0x966a52,0x40635a]
const leaf=[0x405931,0x365f39,0x719251,0x4e7849]
export function island27(box,shade,s,level,lo,home,coarse,seed,trim){
 const n=(Math.imul(seed+877*(s.index+1),0x6d2b79f5)>>>5)
 const cafe=level==='shop'||level==='lobby'||level==='station'
 const display=level==='museum'||level==='nave'
 const steel=level==='industrial'||level==='school'||level==='clinic'
 const variant=home?n%7:display?8:cafe?9:10
 const top=home?.437+.019*(n%5):display?.818:steel?.764:.698
 const c=steel?0x575249:trim
 const add=(x,y,z,w,h,d,c,id=1,yaw=0,t,pitch=0,roll=0)=>box(s,x,lo+y,z,w,h,d,c,id,yaw,pitch,roll,t)
 const cloth=fabrics[n%6],col=stain[(n>>>6)%7]
 if(home&&!coarse&&(n&7)!==5){
   const len=1.61+.051*(n%4),swivel=(n%6-2.5)*.018
   add(0,.004,0,len,.008,1.343,col,13,swivel)
   add(0,.011,0,len-.092,.006,1.22,0xbfa479,16,swivel)
   add(0,.016,0,len-.172,.004,1.133,col,13,swivel)
 }
 shade.shade27(s.x,s.z,s.u,s.v,.9,.534)
 const base=home?.019:0
 if(coarse){
   add(0,top*.5,0,.84,top,.55,variant<=1?cloth:c,1)
   add(0,top,0,.98,.053,.62,display?0xc4b99a:0x9d714a)
   return
 }
 if(variant<=1){
   for(const side of [-1,1])for(const t of [-1,1])add(.36*side,.087,.20*t,.075,.145,.074,c)
   add(0,.218,0,.934,.226,.604,cloth,4,0,'soft')
   add(0,.319,.003,.917,.023,.607,col,4,0,'soft')
   add(0,.391,.003,.98,.163,.643,cloth,4,0,'round')
   if(variant){
     add(.219,.483,0,.414,.054,.573,0xc0b2a5,4,.123,'round')
     add(.227,.513,0,.372,.052,.543,0xccbfa6,4,.113,'round')
     for(const x of [.103,.123,.304])add(x,.533,0,.01,.015,.471,col,4,.116)
   }
   return
 }
 if(display||variant===4){
   add(0,(top+base)*.5,0,.861,top-base,.52,c)
   if(!display)for(const y of [.12,.294]){
     add(0,y,.263,.807,.143,.017,0xae7845)
     add(0,y+.015,.294,.18,.019,.04,0xd1ab6c,3)
   }
 }else if(variant===2){
   add(0,.062,0,.534,.084,.398,c,3,0,'cylinder')
   add(0,top*.51,0,.133,top-.036,.119,0x997966,3,0,'cylinder')
 }else{
   for(const f of [-1,1])for(const l of [-1,1])add(f*.409,(top+base)*.5,l*.221,.063,top-base,.055,c,steel?3:1,0,steel?'cylinder':undefined)
   if(home)add(0,.13,0,.866,.049,.476,c)
 }
 add(0,top-.034,0,.98,.068,.596,cafe||display?0xc4b99a:c,steel?3:1,0,variant===2?'cylinder':'soft')
 if(display){
   add(0,top+.211,0,.77,.415,.421,0x597375,5)
   add(0,top+.413,0,.817,.043,.457,0x9c885a,3)
   add(0,top+.213,.222,.16,.073,.018,0xe3dcc0)
 }else{
   const pos=variant===2?0:((n&256)?-.241:.241)
   if(variant===3||variant===2||variant===5||cafe&&(n&256)){
     const k=variant===2?1.28:1
     add(pos,top+.097*k,.013,.22*k,.195*k,.22*k,cloth,2,.13,'taper')
     add(pos,top+.197*k,.013,.193*k,.006,.193*k,0x493424,2,0,'cylinder')
     for(let j=0;j<7;j++){
       const dir=j*2.39996
       const v=.071+.034*(j%4),x=Math.cos(dir)*v,z=Math.sin(dir)*v
       const t=.11+.026*(j%4)
       add(pos+x*.5,top+.189*k+t,z*.5+.013,.018,t*2+.031,.016,leaf[j%4],7,-dir,undefined,0,-.475)
       add(pos+x,top+.228*k+2*t,z+.013,.213,.078,.109,leaf[(j+2)%4],7,-dir,'leaf',.524,.31+j*.14)
     }
   }else{
     const count=steel?3:1+((n>>2)&1)
     for(let j=0;j<count;j++){
       const y=top+.047*j,rot=.31-j*.224+(n%4)*.013
       add(pos,y+.022,-.012,.267,.044,.188,col,4,rot)
       add(pos-.005,y+.021,.001,.259,.031,.182,0xe1dec6,0,rot)
     }
   }
   if(variant===2)return
   if(steel&&(n&64)){
     add(-pos,top+.021,0,.265,.041,.159,0x2e2e32,3,-.19,'soft')
     add(-pos-.006,top+.104,-.077,.271,.164,.016,0x242425,3,-.19,'soft',-.13)
     add(-pos-.004,top+.107,-.066,.251,.137,.006,0x70989e,5,-.19,undefined,-.13)
   }else{
     add(-pos,top+.053,.029,.091,.103,.091,0xe3dfcd,2,0,'cylinder')
     add(-pos,top+.106,.029,.073,.006,.073,0x3b2c21,2,0,'cylinder')
     add(.051-pos,top+.059,.029,.028,.049,.016,0xe3dfcd,2,.02,'soft')
     if(cafe||n%3===1){
       add(.019,top+.016,-.081,.192,.031,.192,0xf1deb7,2,0,'cylinder')
       add(.022,top+.052,-.082,.137,.058,.072,0xbd6941,4,.12,'round')
     }
   }
 }
}
export function pendant27(box,plain,x,z,hi,kind,seed,coarse){
 const fixture=(h,w,d,r,c,k,shape)=>box(plain,x,hi-h,z,w,d,r,c,k,0,0,0,shape)
 if(!kind){
   fixture(.095,.837,.051,.219,0xffeed6,6)
   if(!coarse)fixture(.039,.9,.079,.259,0x948f86,3)
 }else if(coarse){
   fixture(.075,.355,.151,.335,0xffe2b9,6)
 }else{
   const length=.181+seed%5*.034
   fixture(.031,.173,.063,.173,0xb3966a,3,'cylinder')
   fixture(length*.5,.014,length,.014,0x39372f,3)
   const c=[0xb8824a,0x9e7b5b,0x7a4931,0x48766c][seed%4]
   if(seed%3===0){
     fixture(length+.02,.253,.081,.253,c,3,'cylinder')
     fixture(length+.116,.319,.241,.319,0xffe1af,6,'round')
   }else{
     box(plain,x,hi-length-.026,z,.412,.189,.412,c,4,0,Math.PI,0,seed&1?'taper':'cylinder')
     fixture(length+.121,.353,.021,.353,0xffe5be,6,'cylinder')
     fixture(length+.146,.126,.086,.126,0xffe9c9,6,'round')
   }
 }
}
