import {tractorOffset27} from './cityIndex27.js'

// Burnt shells use the existing shared chipped block and tyre batches.
// Local +X is the passenger side, -Z the nose. All dimensions are metres.
// Keep this below 64 blocks and six wheels, including hubs and loose panels.
const {cos,sin,atan2,hypot,abs,imul,round}=Math
const iron=0x373536,soot=0x1c1a1b,char=0x282428,steel=0x776e65,ash=0x594d43
const oxide=[0x824b32,0x68412e,0x915237,0x714734]
const scalePaint=[0x483c36,0x504540,0x443e3e,0x4a3830]
const parkedRoof=[1.20,1.17,1.39,1.30],parkedTail=[1.19,.82,1.34,1.52]
const fleetRoof=[1.10,1.24,1.35,1.06,1.19,1.08],fleetTail=[.71,1.45,1.33,.69,1.09,.78]

export function wreck27(a,y,part,wheel){
 const angle=a.a??a.angle??a.yaw??0,c=cos(angle),s=sin(angle)
 const offset=a.key==='tractor'?tractorOffset27:0
 const x=a.x-offset*s,z=a.z-offset*c
 const bus=a.key==='coach0'||a.key==='coach1',heavy=!!a.vehicle,cargo=heavy&&!!a.team
 const parked=typeof a.key==='string'&&a.key.startsWith('parked')
 const type=parked?imul(+a.key.slice(6),11)&3:a.tune||0
 // Hash the location, independent of draw order, camera and wall clock.
 let seed=imul(round(a.x*20),73856093)^imul(round(a.z*20),19349663)
 seed=imul(seed^(seed>>>16),0x7feb352d)
 seed^=seed>>>15
 const side=seed&1?1:-1,rust=oxide[seed>>1&3],skin=scalePaint[seed>>3&3]
 const crush=(seed>>>5&255)/255,twist=(seed>>>13&255)/255
 function add(u,h,v,w,H,d,t,rx=0,ry=0,rz=0){
   part(x+u*c+v*s,y+h,z+v*c-u*s,w,H,d,t,rx,angle+ry,rz)
 }
 // The jagged unit box can be 16% short on a single edge. Slightly
 // overlap joints so even a twisted pillar still meets the bent roof.
 function link(u,h,v,U,H,V,r,col){
   const dx=U-u,dy=H-h,dz=V-v,l=hypot(dy,dz)
   add((u+U)*.5,(h+H)*.5,(v+V)*.5,r,hypot(dx,l)*1.09+.038,r,col,atan2(dz,dy),0,-atan2(dx,l))
 }
 function axle(at,track,scale,front=false){
   add(0,.258*scale,at,track*2,.114*scale,.112*scale,iron)
   for(let r=-1;r<=1;r+=2){
     const loose=front&&r===side
     const tilt=r*(loose?.64+.43*crush:.04+.07*twist)
     const yaw=loose?side*(.22+.22*twist):front?-.084*side:.016*r
     const u=r*(track+(loose?.204*scale:0)),v=at-(loose?.123*twist:0)
     const h=scale*(.28*cos(tilt)+.109*abs(sin(tilt)))-.008*Math.min(1.64,scale)
     wheel(x+u*c+v*s,y+h,z+v*c-u*s,angle+yaw,scale,r,tilt)
     // Scorched axle caps sit just outside the recessed metal rims.
     const off=.128*r*scale
     add(u+off*cos(yaw)*cos(tilt),h+off*sin(tilt),v-off*sin(yaw)*cos(tilt),
       .053*scale,.123*scale,.123*scale,loose?rust:char,.04,yaw,tilt)
   }
 }
 if(a.key==='tractor'){
   tractor(add,link,axle,side,skin,rust,crush)
   return
 }
 if(bus){
   coach(add,link,axle,side,skin,rust,crush,a.key==='coach0')
   return
 }
 const W=cargo?1.01:heavy?.95:parked?(type===2?.91:.87):.91
 const F=cargo?-2.50:heavy?-2.24:parked?-1.99:-2.06
 const T=cargo?2.50:heavy?2.24:parked?(type&1?2.14:1.96):2.05
 const front=cargo?-1.653:heavy?-1.447:parked?-1.216:-1.292
 const rear=cargo?1.853:heavy?1.449:parked?(type&1?1.307:1.218):1.274
 const gauge=cargo?.96:heavy?.914:parked?W-.094:.82
 const tyre=heavy?1.42:parked&&type!==2?1.07:1.16
 const floor=heavy?.438:.267,belt=heavy?1.016:type===2?.858:.765
 const high=(cargo?1.77:heavy?1.54:parked?parkedRoof[type]:fleetRoof[type]??1.11)-.062*crush
 const start=heavy?-.91:type===2?-.39:-.25,end=cargo?2.29:heavy?1.54:parked?parkedTail[type]:fleetTail[type]??.8
 const kink=cargo?.128:start+(end-start)*(.40+.19*twist)
 const dent=high-(.082+.087*crush),roll=-side*(.061+.051*twist)
 const half=W-.135,lip=F+.118,tail=T-.111

 // Chassis rails, collapsed cabin floor and displaced running gear.
 add(0,floor,(F+T)*.5,2*W-.26,.185,T-F-.075,soot)
 axle(front,gauge,tyre,true)
 if(cargo)axle(.964,gauge,tyre)
 axle(rear,gauge,tyre)
 for(let r=-1;r<=1;r+=2){
   const hurt=r===side
   add(r*(W-.054),floor+.013,cargo?-.33:.02,.141,.157,cargo?2.09:1.96,hurt?rust:iron,.043,r*.043,r*.09)
   add(r*(W-.10),belt-.08,front-.09,.256,.198,1.22,hurt?rust:skin,hurt?-.21:.059,r*.122,r*.198)
   add(r*(W-.104),belt-.031,cargo?1.424:rear,.249,.235,cargo?1.95:1.24,skin,.081,r*-.089,-.144*r)
   add(r*(W-.13),(floor+belt)*.5,T-.262,.284,belt-floor+.157,.49,char,-.12,.12*r)
   // Rear doors and one half-open front door. The opposite opening
   // exposes the seat where its door has slipped off both hinges.
   const span=belt-floor
   const stop=cargo?2.26:1.01
   add(r*(W-.044),(belt+floor)*.5,(.114+stop)*.5,.10,span+.018,stop-.05,skin,-.052,r*.044,r*.144)
   if(!hurt)add(r*(W+.016),(belt+floor)*.5,-.397,.122,span,.998,iron,.031,r*.139,r*.073)
   const head=heavy?belt+.236:Math.min(belt+.188,dent-.094)
   add(r*.365,(head+floor)*.5,.127,.514,head-floor+.069,.167,soot,.173,-.043*r,.067*r)
   add(r*.365,head+.016,.172,.255,.128,.117,char,.173,0,.067*r)
   if(!cargo){
     add(r*(W-.252),belt-.178,lip+.042,.309,.139,.258,soot,hurt?-.227:.043,.114*r,r*.135)
     add(r*(W+.005),belt-.14,.526,.061,.046,.769,hurt?rust:ash,hurt?.126:-.039,.044*r,.046*r)
   }
   // A, B and rear pillars. The two roof sheets buckle towards a
   // crease above the cabin instead of scaling the entire body down.
   const hh=high+roll*r*half,dd=dent+roll*r*half
   link(r*(W-.07),belt-.066,heavy?front-.21:-.874,r*half,hh,start,.074,skin)
   link(r*(W-.054),belt-.041,.109,r*half,dd,kink,.068,char)
   link(r*(W-.074),belt-.058,cargo?tail:heavy?1.91:end+.374,r*half,hh,end,.119,iron)
   link(r*half,hh,start,r*half,dd,kink,.057,hurt?rust:ash)
   link(r*half,dd,kink,r*half,hh,end,.062,skin)
 }
 add(0,belt-.091,heavy?-1.09:-.752,W*1.78,.216,.327,soot,-.11)
 if(!cargo)add(0,(belt+floor)*.5,.826,W*1.56,belt-floor+.042,.272,soot,.146,.066)
 add(-.022*side,(high+dent)*.5,(start+kink)*.5,2*half+.109,.076,(kink-start)*1.105,skin,atan2(high-dent,kink-start),.034*side,roll)
 add(.027*side,(high+dent)*.5,(kink+end)*.5,2*half+.097,.081,(end-kink)*1.105,char,atan2(dent-high,end-kink),-.014*side,roll)
 link(-half,high-roll*half,start,half,high+roll*half,start,.068,ash)

 // The loose door leans inwards on the sill. Both window rails follow
 // the same slope, with one corner distorted away from the frame.
 const foot=side*(W+.245+.118*twist),top=side*(W-.105),h=high-.115
 const edge=(belt-floor)/h,mid=foot+(top-foot)*edge
 const bottom=belt-floor
 add((foot+mid)*.5,bottom*.5+.004,-.365,.086,hypot(bottom,foot-mid),.895,skin,.042,.047*side,atan2(foot-top,h))
 link(mid,bottom,-.766,top,h,-.529,.051,rust)
 link(mid,bottom,.052,top,h,.028,.057,iron)
 link(top,h,-.529,top,h,.028,.051,ash)
 link(mid,bottom,-.774,mid,bottom,.074,.053,steel)

 // Exposed engine, torn bonnet and the bent lip of the radiator.
 const m=F+(heavy?.536:.583),cap=belt-.088
 add(0,cap-.104,m,.884,.314,.59,char,-.052,.061)
 add(-side*.064,cap+.073,m,.709,.151,.307,ash,-.083,.058,.084*side)
 for(let k=-1;k<=1;k++)add(k*.146,cap-.005,m-.223,.074,.181,.236,k===0?rust:steel,-.66)
 add(0,cap-.162,lip+.057,1.036,.304,.09,soot,.22,-.075,.069*side)
 add(.034,(belt+floor)*.5-.089,lip-.073,W*2+.062,.122,.142,ash,.125,.103*side,.121*side)
 add(-side*.529,cap+.122,m+.011,.571,.052,.765,skin,-.18,-.152*side,.36*side)
 add(side*.302,belt+.106,m+(heavy?.374:.487),.896,.056,heavy?.578:.407,rust,-.747,.167*side,-.102*side)

 // A crumpled boot or tall cargo hatch with one drooping bumper end.
 add(0,(floor+belt)*.5,tail,W*1.87,belt-floor,.188,iron,.127,-.026,.049*side)
 add(-side*.084,belt+.008,tail-.298,W*1.76,.094,.739,skin,.082,.074,-.127*side)
 for(let r=-1;r<=1;r+=2){
   add(r*(W-.288),belt-.126,T-.039,.324,.103,.064,r===side?soot:0x55251f,.083,.147*r,.055*r)
   add(r*W*.483,floor+(r===side?-.042:.044),T-.025,W+.074,.099,.133,r===side?rust:ash,.043,-.171*r,r===side?-.216*side:.038)
 }
 if(!cargo)add(-.039,belt-.173,T-.009,.467,.126,.057,ash,.208,-.063,.145*side)
 if(!heavy){
   link(-half,high-roll*half,end,half,high+roll*half,end,.057,iron)
   add(-side*.379,cap-.113,lip-.009,.506,.043,.093,rust,.043,.241*side,.146*side)
 }
 if(heavy){
   link(0,belt,front-.19,0,high,start,.068,iron)
   add(0,high+.037,start+.13,1.256,.079,.166,soot,.121,.047,roll)
 }
 if(cargo){
   add(0,belt-.159,lip+.039,1.686,.095,.139,iron,.05,.058,.058*side)
   add(0,(high+belt)*.5,tail-.058,W*1.82,high-belt,.145,char,-.146)
   add(side*W,belt+.283,1.18,.089,.596,1.965,rust,.082,.124*side,.172*side)
 }
}

// The retired school tractor has an open driving position and tall rear
// wheels. Leave its narrow nose, small front axle and exhaust recognizable.
function tractor(add,link,axle,side,skin,rust,crush){
 const green=0x394736,scorch=0x25241f
 axle(-.951,.463,1.16,true)
 axle(.768,.605,2.15)
 add(0,.534,-.035,.521,.238,2.33,iron,-.038)
 add(0,.396,-.943,.586,.24,.361,soot)
 add(0,.613,.708,.654,.414,.657,char,.112)
 add(0,.634,.096,.947,.109,.516,ash,.066,.052,.04*side)
 for(let r=-1;r<=1;r+=2){
   // Broken mudguards and the deep lugs of the surviving tyres.
   const tilt=r===side?.254:-.122
   add(.581*r,1.267,.729,.429,.075,1.033,r===side?rust:green,tilt,.073*r,-.187*r)
   link(.29*r,.733,.896,.412*r,1.23,.812,.083,iron)
   for(let i=0;i<10;i++){
     const a=(i+.5)*Math.PI/5
     add(.605*r,.604+.584*cos(a),.768+.584*sin(a),.416,.053,.107,scorch,a,.064*r,.04*r)
   }
 }
 // Twisted steering column and wheel, scorched seat on its short pedestal.
 add(0,.811,.656,.166,.398,.196,iron,.083)
 add(0,.948,.66,.477,.096,.417,char,.145,.123,-.061*side)
 add(0,1.076,.862,.443,.261,.082,skin,.357,-.074,-.056)
 link(0,.685,.016,side*.045,1.211,.323,.064,ash)
 for(let j=0;j<6;j++){
   const a=j*Math.PI/3,b=a+Math.PI/3
   link(side*.045+.183*cos(a),1.211-.087*sin(a),.323+.147*sin(a),
        side*.045+.183*cos(b),1.211-.087*sin(b),.323+.147*sin(b),.034,char)
 }
 link(side*.045-.18,1.211,.323,side*.045+.18,1.211,.323,.028,steel)
 link(-.19,.628,.164,-.247,.899,.287,.034,rust)
 add(-.247,.906,.287,.077,.077,.085,soot)
 // Broken bonnet, exposed power unit, a bent stack and front radiator.
 add(0,.838,-.521,.562,.481,1.206,soot,-.052)
 add(-side*.059,1.057,-.58,.376,.191,.821,iron,.074,.115)
 for(let j=0;j<4;j++)add(.281*side,.902,-.835+.184*j,.124,.226,.114,j&1?ash:rust,-.071,0,.17*side)
 add(-side*.29,1.081,-.585,.407,.063,1.068,green,-.172,.133,-.55*side)
 add(side*.135,1.044,-.124,.389,.052,.422,skin,-.481,-.036,.352*side)
 link(-.18,.975,-.812,-.198,1.414,-.783,.084,iron)
 link(-.198,1.414,-.783,-.226+side*.166,1.819-.137*crush,-.463,.077,ash)
 add(0,.854,-1.114,.641,.563,.131,green,.148,.212*side,.064*side)
 add(.019,.867,-1.194,.452,.338,.051,soot,.148,.212*side,.064*side)
 for(let i=-1;i<=1;i++)add(i*.118,.855,-1.218-i*side*.024,.033,.292,.053,i?ash:rust,.148,.212*side,.064*side)
 add(-.284,.683,-.026,.097,.272,.213,iron,.113,.249,.043)
 add(0,.54,-1.203,.795,.119,.136,steel,.073,-.084,.141*side)
}

// The two station coaches have a high passenger deck, a forward stairwell
// on the right, two axles, and an engine behind the rear axle.
function coach(add,link,axle,side,skin,rust,crush,blue){
 const stripe=blue?0x313f4c:0x62342d
 const roof=2.88-.214*crush,bend=side*.095
 add(0,.401,-2.734,2.20,.204,5.888,soot)
 add(0,.401,2.734,2.20,.204,5.888,soot)
 axle(-3.414,1.134,1.64,true)
 axle(3.381,1.134,1.64)
 add(0,1.247,-1.963,2.44,.349,5.237,char,.025)
 add(0,1.247,2.762,2.44,.349,5.744,char,-.026)
 for(let r=-1;r<=1;r+=2){
   const x=1.174*r,h=roof+r*bend
   add(x,.765,-4.787,.152,.883,1.431,skin,.065,-r*.112,.104*r)
   add(x,.757,-1.494,.146,.843,2.654,iron,.045,.014*r,.04*r)
   const torn=r===side
   add(x+(torn?.144*r:0),torn?.601:.741,1.36,.153,.889,2.927,torn?rust:skin,torn?-.114:.017,r*.083,torn?r*.392:.081)
   add(x,.776,4.756,.212,.914,1.753,skin,.044,r*.089,.089*r)
   add(x,1.484,-2.037,.176,.721,r===1?4.876:6.013,stripe,.037,-.015*r,.116*r)
   add(x,1.446,2.825,.183,.683,6.243,skin,-.044,.028*r,.096*r)
   add(x*1.04,1.641,-1.982,.057,.069,4.908,rust,.041,-.012*r,.116*r)
   // Tall open window bays trace the two surviving rows of pillars.
   link(x,.733,-5.542,x*.939,h+.181,-5.305,.148,iron)
   link(x,1.478,-4.278,x*.944,h+.126,-4.254,.098,skin)
   link(x,1.498,-2.392,x*.942,h-.042,-2.201,.082,char)
   link(x,1.424,-.658,x*.95,h-.211,-.547,.106,rust)
   link(x,1.394,1.371,x*.928,h-.111,1.177,.092,iron)
   link(x,1.44,3.455,x*.953,h+.103,3.437,.102,char)
   link(x,1.436,5.582,x*.949,h+.265,5.521,.176,skin)
   for(let j=0;j<4;j++){
     add(.635*r,1.739,-3.62+2.52*j,.919,.751,.241,soot,.157+j*.031,r*.113,r*(j===1?.20:.05))
   }
 }
 // Sagging roof panels with a burnt ventilation unit at the fracture.
 add(.01,roof+.077,-3.608,2.469,.164,4.096,skin,.079,.016,bend)
 add(-.04*side,roof-.143,.025,2.513,.136,3.888,char,-.034,-.026,bend)
 add(-.027,roof+.134,3.722,2.504,.178,4.108,skin,-.118,.037,bend)
 add(.023,roof+.014,.237,1.655,.223,2.99,iron,-.034,.053,bend)
 add(-.104,roof+.131,.411,1.212,.062,2.367,soot,-.034,-.046,bend)
 // The blank headsign and rear crossbar span the shattered glass.
 add(0,roof+.043,-5.416,2.328,.373,.232,char,-.131,.035,bend)
 add(0,roof+.191,5.542,2.487,.332,.237,iron,.067,.019,bend)
 add(-.032,.867,-5.574,2.428,.776,.396,stripe,.102,.036,.061)
 add(.798,.618,-4.992,.827,.137,1.093,ash,.052,-.121)
 add(.005,.446,-5.701,2.479,.196,.241,ash,.22,.059,-.135*side)
 add(-.488,1.32,-4.941,.697,1.08,.332,soot,.166,.26,.109)
 add(0,1.11,5.075,1.964,1.384,.938,char,.104)
 add(-.096,1.054,5.554,1.363,.728,.244,iron,.124,-.029)
 for(let j=0;j<3;j++)add(-.082,.817+.166*j,5.709,1.273,.079,.143,j===0?rust:ash,.146,.056,.038)
 add(-.018,.443,5.634,2.48,.154,.227,steel,.073,.074,.083)
 add(side*.581,1.512,5.744,1.111,.071,.565,skin,.698,.161*side,-.093*side)
}
