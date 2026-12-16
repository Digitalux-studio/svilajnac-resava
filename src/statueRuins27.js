// Resting fragments use the same local axes, finishes and dimensions as
// landmarks.js, kolo15.js, topoljarPark15.js and schoolYard16.js. The caller
// owns the chipped block mesh, instance buffer and fall animation.
const {sin,cos,abs,PI}=Math
const bronze=0x5a5b51,patina=0x3b453e,edge=0x806e56,black=0x232827
export function statueRuins27(a,part,groundAt,hit){
 if(a.kind!==1||!['mary','stevan','kolo','memorial','bust'].includes(a.key))return false
 const yaw=a.a||0,c=cos(yaw),s=sin(yaw)
 // Mirror only loose pieces. The Topoljar wall and the base remain on
 // their surveyed footprint even when a hit comes from the opposite side.
 const dx=(hit?.x??a.x)-a.x,dz=(hit?.z??a.z)-a.z
 const side=dx*c-dz*s>0?-1:1
 let seed=(a.id+17)*11743+Math.round((hit?.y??0)*20)
 function chip(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/2147483648-1
 }
 // Local assembly resting on the pavement. For a YXZ box the bottom
 // support depends on pitch and roll alone. Sink it into the chipped
 // surface a little to avoid daylight through the uneven lower corners.
 function frame(u,v,angle=0,mirror=1){
   const t=yaw+angle*mirror,C=cos(t),S=sin(t)
   const x=a.x+c*u*mirror+s*v,z=a.z-s*u*mirror+c*v
   return (i,j,base,w,h,d,color,turn=0,pitch=0,roll=0)=>{
     const X=x+C*i*mirror+S*j,Z=z-S*i*mirror+C*j
     const support=abs(cos(pitch))*(abs(sin(roll))*w+abs(cos(roll))*h)+abs(sin(pitch))*d
     const contact=base===0&&(pitch||roll) ? .431 : .467
     part(X,groundAt(X,Z)+base+contact*support,Z,w,h,d,color,pitch,t+turn*mirror,roll*mirror)
   }
 }
 const put=frame(0,0)
 function course(y,w,h,d,color,gap){
   for(const i of [-1,1])for(const j of [-1,1]){
     const split=i===side&&j===1
     const shift=split?gap:.01
     put(i*(w/4+shift),j*(d/4+shift),y,w*.5,h*(split?.975:1),d*.5,color,
       chip()*shift,chip()*shift*.36,chip()*shift*.48)
   }
 }
 function inscription(p,y,w,d,lines,color){
   for(let i=0;i<lines;i++)p(0,d*((i+.5)/lines-.5),y,w*(i===lines-1?.52:i===0?.73:1),
     .022,.34*d/lines,color)
 }
 if(a.key==='mary'){
   const ash=0xa9a397,stone=0x8e8b83,pale=0xc7c2ba,gray=0x434747
   course(0,4.25,.14,4.25,ash,.025)
   course(.117,3.74,.19,3.74,stone,.09)
   course(.28,3.28,.18,3.28,ash,.13)
   course(.432,2.78,.13,2.78,0xa9a79f,.17)
   put(0,-.27,.53,2.3,.12,1.89,gray,.03)
   put(-.61,-.22,.61,1.03,.6,1.82,stone,.08,-.035,.12)
   put(.57,-.46,.6,1.16,.92,1.32,stone,-.16,.04,-.05)
   put(.76,.537,.482,.818,.199,.605,stone,-.18,.033,.047)
   put(.82,.51,.527,.77,.37,.64,pale,.24,-.175,.174)
   put(-.34,-.82,1.12,.81,.29,.69,pale,.17,.035,.08)
   // One tablet remains wedged into the broken face below the cap.
   const slate=frame(-.548,.677,.08)
   slate(0,0,.63,.795,.52,.106,gray,0,-.12,.081)
   for(let i=0;i<3;i++)slate(0,.076-i*.012,.741+i*.097,.48-i*.052,.029,.073,
     pale,0,-.12,.081)
   slate(.218,.049,.914,.067,.229,.068,black,0,-.12,.51)
   const stoneFace=frame(.621,.219,-.16)
   stoneFace(0,0,1.067,.052,.307,.152,gray)
   stoneFace(0,.007,1.24,.214,.048,.15,gray)
   // Paired slate tablets and the stone return that held them.
   for(const i of [-1,1]){
     const tab=frame(-2.56,i*.88,.21*i,side)
     tab(0,0,0,.888,.09,1.57,gray)
     inscription(tab,.076,.64,1.2,5,ash)
     tab(-.465,-.19,0,.071,.11,1.14,pale,.025)
   }
   // Bronze apron in deep folds. The ribs fan out below the belt.
   const cloth=frame(.42,2.72,-.35,side)
   cloth(0,0,0,.77,.23,.92,patina)
   for(let i=-4;i<=4;i++)cloth(i*.105,0,.151,.134,.105+(4-abs(i))*.047,
     1.02-.027*abs(i),i%2?bronze:patina,i*.074,.015*abs(i))
   cloth(0,-.417,.276,.69,.107,.142,edge)
   cloth(.03,-.408,.361,.17,.063,.124,0xc7a771,.065)
   // Bands and embroidery wrap the hem, including its exposed fracture.
   for(const i of [-1,1]){
     cloth(.206*i,.097,.289,.037,.049,.745,i>0?0xb99c67:0xab966e,.151*i)
     cloth(.259*i,.483,.14,.547,.144,.091,edge,0,.03,-.181*i)
   }
   // The bronze ceremonial cup and its individual flame tips rest across
   // the upper step instead of disappearing underneath the fallen skirt.
   const torch=frame(.079,1.081,1.434)
   torch(0,-.204,.535,.082,.089,.791,patina)
   torch(0,-.505,.53,.113,.123,.084,edge)
   torch(0,.194,.521,.18,.185,.127,bronze)
   torch(0,.275,.515,.278,.243,.079,0xb39a71)
   for(let i=-2;i<=2;i++)torch(.058*i,.407,.529,.061,.114,.241-.033*abs(i),
     i%2?edge:0xb59b69,i*.186,.027*i)
   // Interrupted laurel hoop, with staggered leaves on the outer edge.
   const wreath=frame(2.503,1.631,.58,side)
   for(let i=0;i<13;i++){
     const t=i*PI/8
     wreath(.383*sin(t),.383*cos(t),0,.164,.08,.065,patina,t)
     if(i%2)wreath(.422*sin(t),.422*cos(t),.041,.184,.06,.099,0xac956f,t+.47)
   }
   const post=frame(2.425,-1.352,.31,side)
   post(0,0,0,.205,.193,1.07,ash)
   post(.008,-.49,0,.243,.244,.115,stone)
   for(let i=0;i<3;i++)post(.095+.1*i,-.55-.054*i,0,.137,.06,.058,black,.4,i%2?.8:0)
 }
 if(a.key==='stevan'){
   const granite=0x302f2d,cap=0x484744,trim=0x5a5754
   course(0,1.86,.102,1.74,granite,.035)
   course(.083,1.812,.46,1.69,granite,.078)
   put(-.31,-.35,.495,1.08,.477,.84,granite,.05,.048,.11)
   put(.54,-.47,.457,.55,.306,.77,granite,-.14,.06,-.11)
   put(-.42,.415,.455,.82,.19,.53,trim,.17,.068,.065)
   // The two sheared halves of the overhanging cap.
   for(const j of [-1,1]){
     const p=frame(1.49,j*.55,-.16*j,side)
     p(0,0,0,.958,.277,1.034,cap)
     p(0,0,.236,.937,.058,1.02,trim)
     p(-.27,-.12,.283,.42,.132,.59,patina,.07,-.037,.052)
   }
   const panel=frame(.08,-1.451,-.12,side)
   panel(0,0,0,1.695,.196,.785,granite)
   inscription(panel,.17,1.22,.54,6,0xb8ab90)
   // Hem flaring towards the pavement, folded lapels, double piping
   // and five metal buttons are molded into the detached coat.
   const coat=frame(-.53,1.592,-.61,side)
   coat(0,0,0,.67,.315,1.08,patina)
   coat(.05,.04,.194,.419,.208,.873,bronze,.047)
   for(const i of [-1,1]){
     coat(.32*i,.13,.038,.19,.243,.92,bronze,.21*i,.029,-.17*i)
     coat(.39*i,.455,.209,.078,.069,.34,edge,.21*i)
     coat(.133*i,-.346,.324,.12,.093,.322,patina,-.51*i)
     coat(.088*i,.081,.364,.033,.046,.557,edge)
     coat(.2*i,.481,.158,.39,.142,.18,bronze,-.1*i)
   }
   for(let i=-2;i<=2;i++)coat(.02,.078+.093*i,.382,.05,.056,.054,0xbaa374)
   for(const j of [-1,1]){
     const boot=frame(-1.41,j*.412,j*.67+.52,side)
     boot(.03,.15,0,.214,.208,.454,patina,.172)
     boot(0,-.086,0,.205,.209,.305,bronze)
     boot(0,-.22,0,.223,.225,.044,edge)
     boot(-.066,.287,0,.093,.167,.332,black,.172)
   }
 }
 if(a.key==='kolo'){
   const stone=0xf9f9f7,shade=0xccc8bc,lit=0xf6f3e8,dark=0x302b2b
   course(0,1.54,.32,1.39,dark,.047)
   course(.277,1.5,.21,1.34,dark,.108)
   put(-.342,-.117,.444,.824,.28,1.01,dark,-.041,.065,.02)
   put(.321,-.121,.438,.539,.103,.91,shade,.062,-.045,.084)
   // The three dancers are still joined in two places. Cut-outs between
   // the angled arms, waist and skirt keep the loop legible from above.
   for(let i=-1;i<=1;i++){
     const p=frame(i*.869,1.389-.155*i*i,.37*i+.038*chip(),side)
     p(0,0,0,.387,.31,.681,shade,.12*i)
     p(.015,.105,.127,.343,.253,.405,stone,.135*i)
     p(.03,-.252,.123,.241,.236,.326,lit,-.12*i)
     p(.011,.319,0,.488,.263,.18,lit,-.097*i)
     p(.044,.484,.083,.175,.228,.217,shade)
     p(.043,.618,0,.258,.278,.285,stone,.146*i)
     p(.051,.584,.21,.189,.085,.175,lit)
     for(const j of [-1,1]){
       p(.161*j,-.416,0,.218,.243,.36,stone,-.358*j,.073)
       p(.276*j,.333,.047,.279,.178,.152,stone,.161*j,.061)
       p(.448*j,.266,0,.256,.178,.143,lit,.543*j)
     }
     const foot=frame(1.052*i,-1.11+.084*i,.39*i,side)
     foot(0,0,0,.371,.279,.565,shade,.16,.047,.02)
     foot(.132,.038,.113,.153,.247,.479,stone,-.19,.021,.062)
     foot(-.116,-.005,.09,.171,.226,.467,lit,.174)
   }
   put(-.331,-.37,.695,.32,.446,.297,stone,-.31,.17,.09)
   put(.285,-.17,.51,.258,.318,.45,lit,.24,-.09,.11)
 }
 if(a.key==='memorial'){
   const chalk=0xf5f2ed,shade=0x9e988e,split=0xd4cfc8
   course(0,1.17,.12,1.24,shade,.017)
   course(.102,1.05,.554,1.12,chalk,.048)
   put(-.16,-.196,.598,.604,.317,.625,chalk,.035,-.071,.083)
   put(.293,-.242,.578,.261,.15,.515,split,-.091,.151)
   // Collapsed tapered shaft and the two separate prongs of the crown.
   const trunk=frame(-1.191,-.462,.363,side)
   trunk(0,0,0,.812,.695,1.326,chalk)
   trunk(.03,-.844,0,.663,.523,.431,split,.146,.024,.1)
   trunk(-.049,-.642,.477,.547,.174,.363,chalk,.253,.135,-.08)
   const crown=frame(.222,1.111,.161,side)
   crown(0,0,0,.99,.662,.847,chalk)
   crown(.066,-.443,0,.782,.451,.223,split,.057)
   for(const i of [-1,1]){
     const tip=frame(.279+.424*i,2.155,.13+i*.249,side)
     for(let j=0;j<6;j++){
       tip(0,(j-2.5)*.229,0,.55-.079*j,.668-.074*j,.246,
         j===0?split:chalk,.022*chip(),.14,.02*chip())
     }
   }
   // Rear wing, independently anchored. Leave the paving around the
   // benches clear and retain the asymmetrical gap beside the left pier.
   for(const [u,w,h] of [[-3.72,.87,1.04],[-2.02,1.08,.457],[-.84,1.233,.658],
     [.415,1.201,.422],[1.486,.857,.974],[2.326,.793,.596]]){
     put(u,-4.08,0,w,h,.77,chalk,.041*chip(),.031*chip(),.055*chip())
     put(u,-4.064,.86*h,.85*w,.262+.073*chip(),.7,split,.149*chip(),.151*chip(),.094*chip())
     put(u+.116,-4.86,0,.91*w,.51,.646,chalk,.158*chip(),.098*chip(),.12*chip())
   }
   put(-3.073,-4.04,0,.354,.782,.643,chalk,.247,.059,.366)
   put(1.535,-3.351,0,1.341,.551,.586,chalk,.124,.117,.06)
   put(-2.421,-3.052,0,1.296,.451,.705,chalk,.42,.14,-.151)
   const plate=frame(-.731,-3.339,.093)
   plate(0,0,0,.93,.106,.56,shade)
   plate(.014,.008,.096,.84,.045,.51,0xffffff)
   inscription(plate,.132,.627,.346,7,0x636464)
 }
 if(a.key==='bust'){
   const granite=0x999891,pale=0xe0dfd8,metal=0x454740
   course(0,.718,.151,.71,granite,.013)
   course(.127,.5,.256,.49,pale,.03)
   put(-.122,-.031,.351,.215,.123,.37,pale,.114,.053,-.148)
   const plinth=frame(-.719,-.032,.336,side)
   plinth(0,0,0,.501,.477,.814,pale)
   plinth(.018,-.446,0,.568,.529,.093,granite)
   inscription(plinth,.431,.308,.207,3,metal)
   // Cast shoulder line, lapels and profile of the school bust.
   const bust=frame(.291,.705,.712,side)
   bust(0,0,0,.514,.269,.333,metal)
   bust(0,-.144,.028,.359,.279,.222,patina)
   for(const i of [-1,1]){
     bust(.257*i,.041,0,.223,.237,.241,bronze,.354*i)
     bust(.139*i,.031,.187,.136,.108,.288,metal,.615*i)
     bust(.095*i,-.051,.267,.035,.032,.177,edge,.53*i)
   }
   bust(0,.182,0,.227,.218,.16,black)
   bust(.01,.334,0,.265,.313,.289,metal,.108)
   bust(.012,.446,.012,.24,.241,.124,patina,.16)
   bust(.023,.271,.196,.217,.121,.178,bronze,.126)
   bust(.018,.291,.29,.045,.069,.089,edge,.15)
   bust(.016,.353,.273,.201,.057,.035,patina,.161)
   bust(.106,.373,0,.087,.174,.125,patina,.087)
   put(.558,-.265,0,.216,.183,.273,pale,.188,.04,.09)
   put(.713,-.46,0,.146,.121,.159,granite,.518,.154,.16)
 }
 return true
}
