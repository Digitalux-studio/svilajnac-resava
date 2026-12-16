// Wall bays, 2.50 by 1.20 by 2.56 m. The back wall is z=0 and the room
// extends towards +z. The house renderer owns materials, transforms,
// batching and distance cuts. No scene nodes or frame updates here.
const WOOD=1,STONE=2,METAL=3,CLOTH=4,GLASS=5,LIGHT=6,LEAF=7
const ink=0x25272a,iron=0x414946,chrome=0xb3b9b3,brass=0xbe9659
const linen=0xe9dfc8,paper=0xf8efd9,terracotta=0xac5438,coffee=0x483329
const boards=[
 [0x915739,0x643923,0xb3744e],[0xbb8b55,0x825938,0xd0a871],
 [0x775040,0x52332b,0x956951],[0xaf7452,0x744833,0xc8986a],
 [0xcaab7c,0x927353,0xe0c196],[0x936845,0x5e4532,0xba895d]
]
const fabrics=[
 [0x677e74,0x435a50,0xd99a53],[0x8a5742,0x5e382e,0x61827c],
 [0x526d80,0x384b5c,0xc78356],[0xb3a583,0x7e7158,0x9d4939],
 [0x793f46,0x572c30,0xe2b276],[0x9a8953,0x6b603b,0x46626e]
]
const crockery=[0xede6d3,0x577476,0x993b2c,0xa9b6a1,0xc08b4d]
const jackets=[0x7e3b30,0x2c584f,0x44485b,0xe2c99f,0x536b84,0xb57945,0x926457]

export function furnish27(kind,seed,box,freeWall=true,wallGap=0,dress){
 const {min,max}=Math
 let state=(seed|0)^0x6559e5c9,count=0
 function draw(){
   // Integer mixing keeps adjacent house ids from cycling through pairs.
   state=state+0x9e3779b9|0
   let n=Math.imul(state^state>>>16,0x7feb352d)
   n=Math.imul(n^n>>>15,0x846ca68b)
   return ((n^n>>>16)>>>0)/4294967296
 }
 const pick=a=>a[Math.floor(draw()*a.length)]
 const [wood,shade,trim]=pick(boards),[cloth,hem,accent]=pick(fabrics)
 const flip=draw()<.5?-1:1,alt=draw()<.5
 const both=[-1,1],lived=draw()<.52
 // One mirror operation includes both the position and the local axes.
 // Only curved pieces use the optional twelfth argument to the emitter.
 let panel
 function b(x,y,z,w,h,d,color,mat=0,yaw=0,pitch=0,roll=0,shape){
   if(panel){
     const {cx,cy,x:toX,s}=panel
     x=toX+(x-cx)*s;y=cy+(y-cy)*s;w*=s;h*=s
   }
   count++
   if(shape)box(flip*x,y,z,w,h,d,color,mat,flip*yaw,pitch,flip*roll,shape)
   else box(flip*x,y,z,w,h,d,color,mat,flip*yaw,pitch,flip*roll)
 }
 function soft(x,y,z,w,h,d,color,mat=CLOTH,yaw=0,pitch=0,roll=0){
   b(x,y,z,w,h,d,color,mat,yaw,pitch,roll,'soft')
 }
 function pad(x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0){
   b(x,y,z,w,h,d,color,CLOTH,yaw,pitch,roll,'round')
 }
 function drum(x,y,z,d,h,color,mat=METAL,pitch=0){
   b(x,y,z,d,h,d,color,mat,0,pitch,0,'cylinder')
 }
 // Only the back of a wall attachment crosses the skirting clearance.
 // wallGap, like the rest of the bay, is measured before uniform scaling.
 function mounted(x,y,w,h,front,color,mat=0){
   b(x,y,(front-wallGap)/2,w,h,front+wallGap,color,mat)
 }
 // Move complete groups, including their mounts and accessories. A wall
 // unit may get a little smaller but never wider than its floor cabinet.
 function hang(x,y,w,h,left,right,minimum=.56){
   if(!dress)return freeWall
   const q=dress.place(x,w,left,right,y-h*.5,y+h*.5,flip,minimum*w)
   if(!q)return false
   panel={cx:x,cy:y,x:q.centre,s:q.w/w}
   return true
 }
 function wallRuns(left,right,low,high){
   return dress.spans(left,right,low,high,flip)
 }
 function intact(left,right,low,high){
   if(!dress)return true
   const runs=wallRuns(left,right,low,high)
   return runs.length===1&&runs[0][0]===left&&runs[0][1]===right
 }
 function legs(x,z,w,h,d,u,color=shade,mat=WOOD){
   for(const i of both)for(const j of both)b(x+i*w/2,h/2,z+j*d/2,u,h,u,color,mat)
 }
 function plant(x,y,z,s=1){
   const bright=draw()<.4,pot=bright?pick(crockery):terracotta
   b(x,y+.066*s,z,.16*s,.132*s,.16*s,pot,STONE,0,0,0,'taper')
   drum(x,y+.135*s,z,.177*s,.028*s,pot,STONE)
   drum(x,y+.149*s,z,.15*s,.009*s,coffee,STONE)
   // The long axis of each leaf grows from the pot lip. Stagger the
   // rosette so no two leaves reduce to a single plane from a doorway.
   for(let j=0;j<7;j++){
     const l=s*(.177+draw()*.066+(j>4?.044:0)),a=j<5?.81+draw()*.49:.23+draw()*.26
     const yaw=j*2.4,reach=.427*l*Math.sin(a)
     b(x-reach*Math.cos(yaw),y+.136*s+.427*l*Math.cos(a),z+reach*Math.sin(yaw),
       s*(bright?.073:.059),l,.042*s,[0x628539,0x416b35,0x91a44d,0x528050][j%4],LEAF,yaw,0,a,'leaf')
   }
 }
 function cup(x,y,z,color){
   drum(x,y+.046,z,.087,.092,color,STONE)
   drum(x,y+.093,z,.069,.005,coffee,0)
   for(const h of [.022,.073])b(x+.048,y+h,z,.035,.012,.016,color,STONE)
   b(x+.066,y+.047,z,.013,.057,.018,color,STONE)
 }
 function lamp(x,y,z){
   drum(x,y+.014,z,.161,.028,iron)
   drum(x,y+.148,z,.023,.257,brass)
   b(x,y+.293,z,.19,.128,.174,alt?0xecc894:linen,CLOTH,0,Math.PI,0,'taper')
   drum(x,y+.226,z,.153,.009,0xffde99,LIGHT)
 }
 function remote(x,y,z,a){
   soft(x,y+.013,z,.062,.029,.178,ink,0,a)
   b(x+.057*Math.sin(a),y+.028,z+.057*Math.cos(a),.04,.008,.031,iron,0,a)
   b(x-.051*Math.sin(a),y+.028,z-.051*Math.cos(a),.019,.009,.019,terracotta,0,a)
 }
 function booklet(x,y,z,a){
   const cover=pick(jackets)
   b(x,y+.013,z,.171,.032,.23,cover,CLOTH,a)
   b(x,y+.041,z,.164,.025,.223,paper,0,a)
   b(x,y+.057,z,.171,.009,.23,cover,CLOTH,a)
 }
 // A framed river at dusk or distant fields. Thin overlapping reliefs
 // let the room's own light pick out tree crowns, roofs and reflections.
 function landscape(x,y,w,left=-1.052,right=1.052){
   if(dress){
     const q=dress.place(x,w,left,right,y-.29*w,y+.29*w,flip,.49)
     if(!q)return
     x=q.centre;w=q.w
   }else if(!freeWall)return
   mounted(x,y,w,.56*w,.036,shade,WOOD)
   b(x,y,.039,.944*w,.5*w,.012,paper)
   b(x,y,.048,.84*w,.406*w,.009,alt?0xeab078:0x9ab8c5)
   drum(x-.213*w,y+.094*w,.054,.086*w,.008,0xffe393,0,Math.PI/2)
   b(x,y-.108*w,.055,.836*w,.183*w,.008,alt?0x668784:0xbc9d62)
   b(x+.132*w,y-.044*w,.062,.558*w,.065*w,.008,0x617b54)
   b(x-.15*w,y-.153*w,.062,.525*w,.084*w,.008,0x314c43)
   if(alt){
     for(let j=0;j<3;j++)b(x-.217*w,y-(.05+j*.023)*w,.062,(.091-j*.017)*w,.009*w,.007,0xe4b978)
   }else{
     b(x+.118*w,y+.013*w,.069,.107*w,.065*w,.012,linen)
     b(x+.118*w,y+.047*w,.073,.132*w,.029*w,.011,terracotta)
     b(x+.102*w,y+.008*w,.077,.022*w,.047*w,.007,shade)
   }
   for(let j=0;j<3;j++){
     b(x+(.244+j*.051)*w,y+(.032+j*.01)*w,.068,.053*w,(.153+j*.027)*w,.013,
       j===1?0x335544:0x496243,LEAF,0,0,j===0?.06:-.023,'leaf')
   }
 }

 // Keep the same plinth across the bay and build the tall part only on
 // a solid pier. Drawers, book spines and hinges belong to their own
 // module, so reducing the available width cannot leave loose details.
 function storage(width,books){
   const height=min(1.11,max(.28,dress.sill-.014)),half=width/2
   const front=books?.56:.634,back=.057,depth=front-back,z=(back+front)*.5
   const top=books?2.19:2.222
   const rows=books?2:3
   function volumes(a,c,y,clearance){
     const limit=min(6,Math.floor((c-a-.045)/.083))
     if(limit<=0)return
     if(clearance<.143){
       // A low sill still leaves room for a flat row of paperbacks.
       for(let j=0;j<2;j++)for(let i=0;i<2;i++){
         const x=(a+c)*.5+(j-.5)*.401
         b(x,y+.022+.044*i,.298,.332,.044,.252,pick(jackets),CLOTH)
         b(x,y+.022+.044*i,.426,.207,.018,.009,paper)
       }
       return
     }
     const step=min(.105,(c-a-.035)/limit)
     const start=a+.018+max(0,c-a-step*limit-.035)*draw()
     for(let j=0;j<limit;j++){
       const x=start+(j+.5)*step,h=min(.328,clearance-.01)*(.71+.28*draw())
       b(x,y+h*.5,.314,step-.005,h,.266,pick(jackets),CLOTH)
       if(j%3===0)b(x,y+h*.72,.45,step-.017,.021,.009,linen)
     }
   }
   b(0,.048,z,width-.104,.096,depth-.086,shade,WOOD)
   b(0,height-.019,z,width,.038,depth+.042,trim,WOOD)
   if(books){
     b(0,.105,z,width,.036,depth,trim,WOOD)
     b(0,(height+.1)*.5,back+.018,width,height-.104,.036,shade,WOOD)
     const n=height>.69?2:1,h=(height-.139)/n
     for(const j of [-1,0,1])b(j*(half-.021),(height+.1)*.5,z,.042,height-.111,depth,wood,WOOD)
     for(let i=0;i<n;i++){
       if(i)b(0,.108+h*i,z,width,.034,depth,trim,WOOD)
       for(const j of [-1,0])volumes(j*half+.024,(j+1)*half-.024,.123+i*h,h-.042)
     }
   }else{
     b(0,(height+.055)*.5,z,width-.022,height-.113,depth,shade,WOOD)
     const levels=height>.74?3:height>.42?2:1,h=(height-.145)/levels
     for(let i=0;i<levels;i++)for(let j=0;j<rows;j++){
       const x=(j-1)*width/3,y=.106+h*(i+.5)
       b(x,y,front+.012,width/3-.027,h-.012,.035,wood,WOOD)
       b(x,y+.15*h,front+.047,.152,.023,.04,brass,METAL)
       if(levels===1)for(const j of both)b(x+j*.053,y+.15*h,front+.073,.018,.024,.015,chrome,METAL)
     }
   }
   for(const [a,c] of wallRuns(-half,half,height,top)){
     const w=c-a,x=(a+c)*.5,h=top-height,y=height+h*.5
     if(w<.344)continue
     b(x,y,back+.025,w,h,.05,shade,WOOD)
     for(const j of both)b(x+j*(w-.042)/2,y,z,.042,h,depth,wood,WOOD)
     b(x,top-.022,z,w,.044,depth+.035,trim,WOOD)
     if(books){
       const n=max(2,Math.round(h/.407)),d=(h-.044)/n
       for(let i=0;i<n;i++){
         const t=height+d*i
         if(i)b(x,t-.018,z,w-.08,.036,depth-.01,trim,WOOD)
         if(w>.985){
           const side=x+(i%2?-1:1)*w*.31
           volumes(i%2?side+.164:a+.045,i%2?c-.045:side-.164,t,d-.05)
           for(let k=0;k<2;k++)b(side,t+.032+.064*k,.306,.254,.064,.241,pick(jackets),CLOTH)
         }else volumes(a+.045,c-.045,t,d-.05)
       }
     }else{
       const n=max(1,Math.round(w/.615)),d=(w-.081)/n
       for(let i=0;i<n;i++){
         const xx=a+.0405+(i+.5)*d,mirror=alt&&i===0
         b(xx,y,front-.015,d-.009,h-.043,.044,trim,WOOD)
         b(xx,y,front+.012,d-.072,h-.128,.017,mirror?0x94acb2:wood,mirror?GLASS:WOOD)
         const handle=xx+(i%2===0?1:-1)*(d*.5-.065)
         for(const j of both)b(handle,y+j*.086,front+.04,.029,.029,.052,brass,METAL)
         drum(handle,y,front+.063,.027,.212,brass)
       }
     }
   }
 }
 function sideShelves(bar){
   const low=bar?1.154:.805,top=bar?1.99:2.152
   const radius=bar?1.026:1.079
   for(const [a,c] of wallRuns(-radius,radius,low,top)){
     const x=(a+c)/2,w=c-a
     if(w<.29)continue
     mounted(x,(low+top)/2,w,top-low,.095,shade,WOOD)
     const levels=bar?1:3,n=max(1,Math.floor((w-.041)/(bar?.223:.316)))
     for(const i of both)b(x+i*(w-.028)/2,(low+top)*.5,.185,.028,top-low,.308,wood,WOOD)
     b(x,top-.024,.192,w-.05,.048,.336,wood,WOOD)
     for(let i=0;i<levels;i++){
       const y=low+(bar?.172:.049)+i*.401
       b(x,y-.021,.194,w-.05,.042,.329,trim,WOOD)
       for(let j=0;j<n;j++){
         const u=x+(j-(n-1)*.5)*(w-.055)/n,h=.173+draw()*.128
         if(bar){
           const tint=pick([0x3a5e48,coffee,0x894335])
           drum(u,y+h*.5,.229,.102,h,tint,GLASS)
           drum(u,y+h+.041,.229,.047,.095,tint,GLASS)
           b(u,y+h*.45,.278,.081,.062,.011,linen)
         }else{
           b(u,y+h*.5,.226,.198,h,.207,pick(jackets))
           b(u,y+h*.534,.331,.129,h*.26,.008,linen)
         }
       }
     }
   }
 }

 switch(kind){
   case 'sofa':{
     legs(0,.551,1.846,.128,.706,.083)
     b(0,.138,.55,2.106,.062,.826,shade,WOOD)
     b(0,.235,.551,2.149,.168,.87,hem,CLOTH)
     b(0,.544,.168,2.123,.53,.191,hem,CLOTH)
     const n=alt?2:3,w=1.758/n
     for(let i=0;i<n;i++){
       const x=(i-(n-1)/2)*w
       soft(x,.391,.627,w-.009,.164,.733,cloth)
       b(x,.407,.995,w-.061,.009,.009,hem,CLOTH)
       soft(x,.661,.327,w-.012,.477,.187,cloth,CLOTH,0,-.116-i*.019)
       if(!lived)for(const d of [-.21,.21])drum(x+w*d,.684,.415,.031,.013,hem,CLOTH,1.45)
     }
     for(const j of both){
       b(j*.981,.457,.552,.2,.365,.888,cloth,CLOTH)
       soft(j*.981,.644,.567,.22,.074,.876,hem)
       if(lived&&j===1)pad(.546,.546,.704,.417,.172,.345,accent,.285,-.042,.077)
       else pad(j*.639,.644,.55,.38,.359,.164,j===1?accent:linen,j*.156,-.272,j*.191)
     }
     // A woven antimacassar turns the corner and falls over one arm.
     b(-.98,.684,.796,.193,.014,.438,linen,CLOTH)
     b(-.98,.535,1.012,.189,.302,.017,linen,CLOTH)
     for(let j=0;j<3;j++)b(-.98,.413+j*.033,1.022,.187,j===1?.019:.009,.006,j===1?accent:hem,CLOTH)
     for(const j of both)b(-.98+j*.044,.692,.806,.016,.008,.415,accent,CLOTH)
     if(lived)remote(-.184,.473,.73,.376)
     else if(alt)booklet(.056,.473,.722,-.144)
     landscape(0,1.69,alt?1.064:.86)
     break
   }
   case 'tv':{
     legs(0,.317,1.87,.134,.37,.064)
     b(0,.325,.324,2.096,.398,.494,shade,WOOD)
     b(0,.538,.325,2.156,.046,.526,trim,WOOD)
     for(const j of both){
       b(j*.738,.328,.581,.557,.346,.033,wood,WOOD)
       b(j*.738,.398,.611,.156,.018,.028,brass,METAL)
       for(const k of both)b(j*.738+k*.061,.397,.598,.019,.019,.033,iron,METAL)
     }
     b(0,.321,.575,.887,.329,.017,ink)
     b(0,.323,.586,.898,.018,.052,wood,WOOD)
     b(.018,.364,.591,.599,.064,.045,iron,METAL)
     b(.219,.371,.617,.067,.014,.009,0x9dca8c,LIGHT)
     drum(-.212,.363,.624,.048,.024,chrome,METAL,Math.PI/2)
     if(alt){
       // Earlier generation of wooden CRT with a fabric side speaker.
       soft(.035,.884,.35,.974,.652,.362,wood,WOOD)
       soft(-.05,.886,.538,.741,.58,.041,ink,0)
       b(-.05,.886,.561,.696,.536,.04,0x445357,GLASS,0,0,0,'round')
       b(.413,.79,.536,.131,.309,.017,0x554237,CLOTH)
       for(let i=0;i<2;i++)drum(.411,1.005+i*.111,.551,.073,.045,chrome,METAL,Math.PI/2)
       b(-.037,1.216,.346,.713,.013,.345,linen,CLOTH)
       if(lived){
         b(-.123,1.278,.291,.162,.023,.029,brass,METAL)
         for(const j of both)b(-.123+j*.087,1.345,.294,.015,.301,.013,chrome,METAL,0,0,-j*.634)
       }
     }else{
       for(const j of both)b(j*.449,.617,.314,.042,.119,.24,ink,METAL)
       b(0,1.048,.296,1.328,.764,.063,ink)
       b(0,1.055,.331,1.284,.709,.018,0x233844,GLASS)
       b(.582,.679,.332,.025,.007,.014,0xcd5631,LIGHT)
       remote(-.137,.561,.457,1.32)
     }
     plant(-.86,.561,.311,1.05)
     if(lived){
       b(.826,.672,.341,.213,.224,.211,shade,WOOD)
       for(const j of both)drum(.826,.688+j*.056,.452,j<0?.099:.068,.019,ink,CLOTH,Math.PI/2)
     }else{
       for(let j=0;j<3;j++)b(.837,.584+j*.046,.33,.26,.046,.197,pick(jackets),CLOTH,j*.053)
     }
     break
   }
   case 'kitchen':{
     const enamel=pick(crockery)
     b(0,.071,.306,2.263,.142,.506,shade,WOOD)
     b(0,.502,.33,2.315,.752,.568,wood,WOOD)
     b(0,.891,.352,2.354,.071,.654,alt?0xc0b9a7:0x6b6765,STONE)
     const fitted=!intact(-1.163,1.163,.865,2.222)
     if(!fitted){
       mounted(0,1.177,2.325,.624,.068,0xdedccc,STONE)
       b(0,1.089,.072,2.303,.063,.015,cloth,STONE)
     }else{
       // Set the wall tiles and the cabinets independently. An opening
       // over the sink can leave a low splashback under its sill.
       for(const [a,c] of wallRuns(-1.162,1.162,.917,1.49)){
         const x=(a+c)/2,w=c-a
         if(w<.056)continue
         mounted(x,1.203,w,.573,.068,0xdedccc,STONE)
         b(x,1.089,.072,w-.019,.063,.015,cloth,STONE)
       }
       for(const [a,c] of wallRuns(-.579,1.159,1.435,2.222)){
         const x=(a+c)/2,w=c-a
         if(w<.291)continue
         mounted(x,1.845,w,.749,.394,trim,WOOD)
         b(x,1.461,.292,w-.061,.021,.06,0xffe6af,LIGHT)
         const n=max(1,Math.round(w/.58)),d=w/n
         for(let i=0;i<n;i++){
           const u=a+(i+.5)*d
           b(u,1.844,.406,d-.022,.702,.035,linen,WOOD)
           b(u,1.59,.441,min(.187,d*.46),.021,.039,iron,METAL)
         }
       }
     }
     for(const x of [-.29,.29,.87]){
       for(const y of [.507,1.844]){
         if(fitted&&y>1)continue
         const z=y<1?.631:.406
         b(x,y,z,.558,.702,.035,y<1?enamel:linen,WOOD)
         b(x,y+(y<1?.254:-.254),z+.035,.187,.021,.039,iron,METAL)
       }
     }
     if(!fitted){
       b(.29,1.845,.217,1.738,.749,.353,trim,WOOD)
       b(.289,1.461,.292,1.645,.021,.06,0xffe6af,LIGHT)
     }
     // Oven, enamel hob, extractor and flue.
     b(-.865,.509,.637,.537,.691,.05,iron,METAL)
     b(-.865,.419,.665,.43,.4,.018,0x273035,GLASS)
     b(-.865,.675,.687,.42,.034,.062,chrome,METAL)
     for(let i=-1;i<=1;i++)drum(-.865+.141*i,.793,.677,.049,.039,chrome,METAL,Math.PI/2)
     b(-.865,.935,.353,.537,.024,.504,ink,GLASS)
     for(const j of both)drum(-.865+j*.117,.948,.35+j*.087,.188,.011,iron)
     if(intact(-1.154,-.576,1.46,2.183)){
       if(fitted)mounted(-.865,1.846,.27,.67,.269,chrome,METAL)
       else b(-.865,1.846,.154,.27,.67,.23,chrome,METAL)
       b(-.865,1.521,.282,.576,.114,.476,iron,METAL)
     }else{
       // A downdraft grille where a chimney would cross a window.
       b(-.865,.95,.148,.438,.012,.068,iron,METAL)
       for(let j=-2;j<=2;j++)b(-.865+j*.075,.957,.148,.01,.005,.062,chrome,METAL)
     }
     // Sink rim, basin, faucet and a cup on the drainer.
     b(.536,.932,.373,.768,.018,.394,chrome,METAL)
     soft(.393,.943,.373,.405,.013,.329,0x606c70,METAL)
     drum(.417,1.023,.153,.03,.199,chrome)
     drum(.417,1.109,.236,.023,.186,chrome,METAL,Math.PI/2)
     drum(.417,1.094,.323,.025,.049,chrome)
     for(let i=0;i<3;i++)b(.687+i*.069,.948,.369,.012,.017,.306,0x828d90,METAL)
     cup(.817,.956,.417,accent)
     if(lived){
       // A lidded enamel pot and a tea towel hanging from the oven bar.
       drum(-.748,1.012,.437,.172,.127,terracotta)
       drum(-.748,1.084,.437,.184,.019,chrome)
       drum(-.748,1.103,.437,.046,.031,ink)
       for(const j of both)b(-.748+j*.089,1.05,.437,.051,.026,.047,iron,METAL)
       b(-.951,.548,.716,.146,.303,.025,linen,CLOTH,0,-.066)
       for(const y of [.441,.464])b(-.951,y,.736,.144,.012,.009,hem,CLOTH,0,-.066)
     }else{
       drum(-.413,.944,.419,.205,.041,linen,STONE)
       for(const j of both)drum(-.413+j*.041,1.002,.42,.075,.097,j===1?0xba4431:0x8f9e38,0)
     }
     b(-.314,1.046,.137,.192,.265,.022,trim,WOOD,0,-.18)
     break
   }
   case 'table':{
     // Chairs on the short ends leave an unobstructed view of the runner.
     legs(0,.571,1.024,.718,.558,.065,wood)
     b(0,.656,.569,1.11,.098,.561,shade,WOOD)
     b(0,.736,.57,1.272,.055,.752,trim,WOOD)
     for(const j of both){
       const x=.895*j
       legs(x,.572,.345,.431,.347,.041)
       b(x,.438,.572,.442,.057,.448,wood,WOOD)
       soft(x,.474,.572,.418,.037,.423,cloth)
       for(const k of both)b(j*1.094,.655,.572+k*.173,.043,.485,.042,shade,WOOD,0,0,-j*.074)
       soft(j*1.106,.826,.572,.047,.131,.414,wood,WOOD,0,0,-j*.074)
     }
     b(0,.769,.573,.315,.014,.766,linen,CLOTH)
     b(0,.646,.951,.311,.256,.012,linen,CLOTH)
     for(const j of both)b(0,.574+j*.026,.959,.315,.022,.006,alt?accent:hem,CLOTH)
     for(const j of both){
       drum(j*.377,.775,.583,.228,.026,paper,STONE)
       drum(j*.377,.788,.583,.181,.005,linen,STONE)
       b(j*.512,.766,.586,.01,.009,.179,iron,METAL,.024)
     }
     cup(-.338,.763,.346,pick(crockery))
     if(alt)plant(0,.776,.556,.63)
     else{
       b(.009,.798,.586,.239,.051,.195,wood,WOOD,0,0,0,'taper')
       for(let i=-1;i<=1;i++)b(i*.069,.852,.58,.074,.076,.071,i?0xbe4536:0x9eaf45,0,i*.26,0,0,'leaf')
     }
     break
   }
   case 'bed':{
     legs(0,.587,1.878,.154,.748,.092)
     b(0,.235,.584,2.056,.189,.959,wood,WOOD)
     b(-1.023,.491,.584,.087,.791,1.004,wood,WOOD)
     b(-.977,.665,.584,.021,.327,.912,alt?trim:cloth,alt?WOOD:CLOTH)
     b(-1.024,.891,.584,.108,.034,1.021,shade,WOOD)
     b(1.026,.283,.584,.073,.38,.994,shade,WOOD)
     soft(0,.406,.584,1.973,.187,.916,linen)
     pad(-.735,.556,.58,.421,.155,.681,paper,.039,-.012,.019)
     if(lived)pad(-.688,.651,.707,.36,.16,.482,alt?linen:accent,-.309,.121,-.194)
     else pad(-.785,.703,.587,.322,.168,.557,alt?linen:accent,-.037,.024,-.377)
     const edge=lived?-.196:-.39
     soft(.263,.524,.585,1.422,.103,.943,cloth)
     soft(edge,.566,.586,.191,.063,.949,linen,CLOTH,lived?-.158:0)
     soft(.282,.415,1.056,1.395,.295,.032,cloth)
     b(.282,.312,1.073,1.346,.024,.01,hem,CLOTH)
     if(lived){
       // Stagger three low creases on the duvet. The spine of each roll
       // dips below the main cover so its silhouette has no visible gap.
       for(const [x,z,w,a] of [[-.274,.674,.463,-.92],[.114,.462,.479,.88],[.202,.73,.351,-.457]])
         soft(x,.561,z,w,.067,.124,cloth,CLOTH,a,-.039)
       soft(-.049,.381,1.06,.097,.223,.053,cloth,CLOTH,0,.069,-.103)
     }else{
       for(const j of both)b(-.384+j*.061,.604,.577,.019,.014,.873,accent,CLOTH)
     }
     soft(.665,.587,.587,.428,.043,.965,accent)
     b(.665,.417,1.076,.424,.377,.036,accent,CLOTH)
     for(const j of both){
       b(.665,.279+j*.021,1.096,.421,.015,.008,linen,CLOTH)
       b(.662+j*.168,.611,.59,.021,.008,.925,hem,CLOTH)
     }
     if(lived)booklet(.658,.606,.57,-.265)
     if(!freeWall&&!dress)break
     const shelf=intact(-1.055,-.497,1.17,1.58)
     if(shelf){
       mounted(-.776,1.19,.558,.037,.27,trim,WOOD)
       lamp(-.782,1.208,.135)
       for(let i=0;i<2;i++)b(-.574,1.229+i*.043,.141,.135,.043,.154,pick(jackets),CLOTH,(i-.5)*.09)
     }
     landscape(.322,1.574,.832,shelf?-.452:-1.04,1.04)
     break
   }
   case 'desk':{
     b(-.146,.751,.39,1.746,.053,.696,trim,WOOD)
     b(-.799,.374,.364,.397,.748,.574,shade,WOOD)
     b(.657,.371,.361,.06,.742,.619,wood,WOOD)
     b(-.111,.614,.113,1.522,.246,.038,wood,WOOD)
     for(let j=0;j<3;j++){
       b(-.799,.174+.215*j,.663,.366,.195,.033,wood,WOOD)
       b(-.799,.206+.215*j,.69,.146,.023,.031,brass,METAL)
     }
     // The chair sits at the writing space. Cables and notes belong to
     // the desk, not to the window opening or the wall behind it.
     legs(.002,.898,.339,.449,.352,.038,iron,METAL)
     soft(.002,.462,.898,.444,.071,.458,cloth)
     for(const i of both)b(i*.156,.628,1.08,.036,.38,.036,iron,METAL)
     pad(.002,.811,1.084,.435,.215,.075,hem,0,.094)
     lamp(-.831,.777,.251)
     if(alt){
       b(-.188,.794,.44,.407,.035,.26,iron,METAL)
       b(-.188,.925,.28,.401,.266,.024,ink,0,0,-.164)
       b(-.188,.927,.294,.374,.227,.006,lived?0x699aa6:0x33434e,GLASS,0,-.164)
       for(let j=0;j<3;j++)b(-.188,.813,.352+.031*j,.361,.006,.022,ink)
       b(-.189,.813,.507,.104,.006,.063,chrome,METAL)
       soft(.152,.784,.474,.196,.015,.237,hem)
       b(.155,.812,.461,.072,.054,.114,ink,0,.191,0,0,'round')
       if(lived){
         // A small speaker pair.
         for(const j of both){
           b(-.214+j*.328,.859,.196,.101,.171,.084,ink)
           drum(-.214+j*.328,.836,.239,.073,.018,iron,CLOTH,Math.PI/2)
         }
       }
     }else{
       b(-.181,.797,.425,.415,.044,.256,coffee,WOOD,.062)
       for(const i of both)b(-.18+i*.099,.823,.433-i*.006,.191,.013,.22,paper,0,.062)
       for(let j=0;j<3;j++)b(-.283,.831,.37+.027*j,.141-.013*j,.004,.008,0x626878,0,.062)
       b(.114,.783,.412,.012,.013,.172,accent,WOOD,-.357)
       b(.137,.787,.347,.015,.017,.043,iron,METAL,-.357)
       if(lived){
         booklet(-.648,.779,.473,.171)
         b(-.629,.846,.467,.152,.024,.207,cloth,CLOTH,-.09)
       }
     }
     // A phone left face up and a half-full cup of coffee.
     if(lived){
       soft(.492,.791,.511,.086,.03,.161,ink,0,.167)
       b(.492,.807,.511,.074,.005,.132,0x3b595f,GLASS,.167)
     }
     cup(.369,.777,.277,pick(crockery))
     if(!hang(-.206,1.461,1.117,.597,-.946,.946))break
     mounted(-.206,1.461,1.117,.597,.058,shade,WOOD)
     b(-.206,1.461,.066,1.044,.528,.021,0xb6906b,WOOD)
     for(let i=-1;i<=1;i++){
       const x=-.206+i*.307,y=1.457+(i%2)*.064
       b(x,y,.081,.219,.282,.012,i===-1?0xb7cbc6:paper,0,0,0,i*.098)
       b(x,y+.107,.092,.021,.021,.015,terracotta)
     }
     break
   }
   case 'wardrobe':{
     const w=alt?2.145:1.935
     if(!intact(-w*.5-.037,w*.5+.037,.12,2.49)){storage(w,false);break}
     b(0,.072,.374,w-.124,.144,.503,shade,WOOD)
     b(0,1.147,.346,w,2.061,.581,wood,WOOD)
     b(0,2.201,.37,w+.074,.057,.663,trim,WOOD)
     b(0,.133,.376,w+.046,.063,.622,shade,WOOD)
     const d=(w-.091)/3
     for(const j of [-1,0,1]){
       const x=j*d,h=j?1.946:1.487
       b(x,2.131-h/2,.657,d-.012,h,.044,trim,WOOD)
       b(x,2.131-h/2,.683,d-.105,h-.139,.017,j?wood:0x8babae,j?WOOD:GLASS)
       const handle=x+(j?-j:1)*(d*.5-.062)
       for(const y of [1.01,1.214])b(handle,y,.709,.031,.029,.057,brass,METAL)
       drum(handle,1.113,.738,.027,.251,brass)
       if(j)for(const y of [.329,1.975])b(x,y,.695,d-.157,.033,.02,shade,WOOD)
       if(j===0&&alt){
         for(const t of [-.05,.061])b(t,1.412,.695,t<0?.038:.093,1.158,.012,0xb1c6c6,GLASS,0,0,-.236)
       }
     }
     for(const y of [.283,.507]){
       b(0,y,.657,d-.012,.208,.044,wood,WOOD)
       b(0,y,.695,.168,.017,.041,brass,METAL)
     }
     // A hard suitcase with straps and a pull, plus boxed winter blankets.
     soft(-.431,2.351,.377,.865,.246,.496,coffee,WOOD)
     for(const j of both)b(-.431+j*.282,2.351,.377,.046,.256,.504,0xa57140,CLOTH)
     for(const j of both){
       b(-.431+j*.208,2.366,.628,.054,.071,.018,brass,METAL)
       b(-.431+j*.097,2.364,.648,.024,.024,.05,iron,METAL)
     }
     b(-.431,2.363,.677,.229,.027,.028,iron,METAL)
     if(lived){
       // Scarf threaded over the door pull, with two uneven fringed tails.
       const x=d*.5+.062
       soft(x,1.229,.732,.139,.086,.084,accent)
       for(const j of both){
         const y=j<0?.964:1.008
         soft(x+j*.038,y,.772,.084,(1.226-y)*2,.044,accent,CLOTH,0,.017,j*.039)
         b(x+j*.044,2*y-1.184,.792,.074,.021,.012,hem,CLOTH,0,0,j*.039)
       }
     }
     b(.486,2.341,.34,.61,.225,.477,cloth,CLOTH)
     b(.486,2.459,.34,.636,.047,.498,hem,CLOTH)
     b(.486,2.334,.582,.105,.057,.011,linen)
     break
   }
   case 'shop':{
     const paint=alt?cloth:0x748580
     // Open shelving and grouped packs on the back wall.
     if(!intact(-1.085,1.085,.704,2.19))sideShelves(false)
     else{
       mounted(0,1.441,2.156,1.473,.108,shade,WOOD)
       for(const j of both)b(j*1.048,1.45,.209,.071,1.47,.363,wood,WOOD)
       for(let i=0;i<=3;i++)b(0,.862+i*.43,.21,2.17,.045,.378,trim,WOOD)
       for(let i=0;i<3;i++){
         const y=.883+i*.43
         for(let j=0;j<5;j++){
           const x=(j-2)*.388,h=.15+draw()*.185,color=pick(jackets)
           if(lived&&i>0&&j===2*i-1)continue
           if((i+j+(alt?1:0))%3===0){
             drum(x,y+h*.5,.249,.191,h,color,STONE)
             drum(x,y+h,.249,.193,.024,brass)
           }else{
             b(x,y+h*.5,.249,.212+draw()*.081,h,.243,color)
             if(i!==1)b(x,y+h*.547,.371,.143,h*.32,.009,linen)
           }
         }
       }
     }
     b(0,.084,.881,2.061,.168,.391,shade,WOOD)
     b(0,.534,.869,2.177,.817,.473,paint,WOOD)
     b(0,.954,.866,2.222,.062,.547,linen,STONE)
     b(0,.849,1.107,2.163,.054,.026,trim,WOOD)
     for(let i=-1;i<=1;i++)b(i*.668,.474,1.11,.601,.536,.023,hem,WOOD)
     b(-.656,1.044,.86,.398,.133,.341,iron,METAL)
     b(-.674,1.167,.856,.277,.165,.077,ink,0,0,-.147)
     b(-.674,1.165,.896,.23,.081,.016,0x80b4ad,LIGHT,0,-.147)
     b(.573,1.037,.866,.396,.108,.326,trim,WOOD)
     for(const i of [-1,0,1])b(.573+i*.119,1.13,.869,.114,.108,.21,alt?0xd8ae65:0xb3442b,0,i*.053,0,0,'leaf')
     soft(-.21,1.006,.971,.141,.046,.216,iron,0,.218)
     b(-.218,1.032,.935,.098,.009,.086,0x456f74,GLASS,.218)
     break
   }
   case 'workshop':{
     legs(0,.426,1.902,.842,.528,.071,iron,METAL)
     b(0,.821,.406,1.962,.114,.516,iron,METAL)
     b(0,.896,.426,2.165,.099,.774,wood,WOOD)
     b(0,.183,.422,1.956,.057,.583,trim,WOOD)
     b(-.476,.453,.414,.707,.487,.464,cloth,METAL)
     for(let i=-1;i<=1;i++){
       b(-.476,.452+.152*i,.654,.664,.144,.033,hem,METAL)
       b(-.476,.48+.152*i,.68,.318,.02,.034,chrome,METAL)
     }
     for(const j of both){
       b(.479+j*.177,.403,.427,.31,.392,.439,shade,WOOD)
       b(.479+j*.177,.533,.646,.154,.075,.013,paper)
     }
     // Back rail, enamel tins and a closed carrying case.
     if(!dress||hang(.024,1.59,1.952,1.069,-1.046,1.046,.482)){
       mounted(.021,1.475,1.918,.82,.09,alt?0x6b7570:shade,WOOD)
       b(.024,1.733,.213,1.947,.061,.278,iron,METAL)
       b(.024,1.55,.11,1.782,.058,.05,chrome,METAL)
       for(const j of [-1,0,1]){
         const x=.403+j*.289,h=.219+draw()*.156
         drum(x,1.762+h*.5,.215,.18,h,pick(crockery))
         drum(x,1.762+h,.214,.19,.03,chrome)
       }
       for(let j=0;j<4;j++){
         const x=-.685+j*.181,h=.166+draw()*.166
         b(x,1.541-h*.5,.146,.031,h,.041,wood,WOOD)
         b(x,1.576-h,.146,.088,.104,.048,j%2?terracotta:0x5b7d81,METAL)
       }
       panel=undefined
     }
     soft(.611,1.058,.402,.594,.237,.392,terracotta,METAL)
     b(.611,1.193,.402,.604,.06,.401,coffee,METAL)
     b(.611,1.302,.402,.215,.035,.048,iron,METAL)
     for(const j of both)b(.611+j*.096,1.253,.402,.027,.086,.037,iron,METAL)
     for(const j of both)b(.611+j*.189,1.158,.604,.036,.089,.027,chrome,METAL)
     b(-.573,.979,.539,.663,.071,.296,trim,WOOD,-.121)
     b(-.543,1.046,.52,.611,.066,.226,wood,WOOD,.065)
     if(lived){
       // Partly unwound tape beside two offcuts.
       drum(-.014,.978,.521,.169,.067,terracotta,0)
       drum(-.014,1.013,.521,.118,.006,linen)
       b(-.054,.978,.628,.119,.053,.014,terracotta,0,.446)
     }
     break
   }
   case 'bookcase':{
     if(!intact(-1.004,1.004,.11,2.23)){storage(1.996,true);break}
     b(0,.302,.31,1.996,.604,.517,shade,WOOD)
     b(0,1.394,.052,1.967,1.594,.092,shade,WOOD)
     for(const j of both){
       b(j*.955,1.386,.266,.082,1.586,.426,wood,WOOD)
       b(j*.474,.309,.573,.916,.495,.031,wood,WOOD)
       b(j*.077,.367,.607,.032,.107,.044,brass,METAL)
     }
     for(let i=0;i<=4;i++)b(0,.6+i*.4,.266,2.007,.042,.443,trim,WOOD)
     const flowerShelf=alt?1:3,clockShelf=alt?2:0
     for(let i=0;i<4;i++){
       const y=.621+i*.4
       let x=i%2===0?-.849:.173
       const volumes=3+(lived||i%2===0?1:0)
       for(let j=0;j<volumes;j++){
         const w=.048+draw()*.068,h=.211+draw()*.117,d=.22+draw()*.074
         b(x+w/2,y+h/2,.284,w,h,d,pick(jackets),CLOTH)
         if(j===i%volumes)b(x+w/2,y+h-.063,.284+d/2,w-.014,.024,.009,linen)
         x+=w+.009
       }
       // Lean the last volume into the row without lifting a bottom edge.
       const angle=.24
       b(x+.061,y+(.238*Math.cos(angle)+.062*Math.sin(angle))*.5,.288,
         .062,.238,.258,pick(jackets),CLOTH,0,0,angle)
       if(i===flowerShelf)plant(-.478,y,.268,.793)
       else if(i!==clockShelf){
         const c=i%2===0?.454:-.434
         for(let j=0;j<2;j++)b(c,y+.033+j*.066,.282,.431,.066,.277,pick(jackets),CLOTH,draw()*.092-.046)
       }else if(lived){
         // A brass mantel clock in place of the radio.
         b(.539,y+.024,.292,.467,.053,.184,wood,WOOD)
         drum(.539,y+.172,.298,.272,.127,brass,METAL,Math.PI/2)
         drum(.539,y+.172,.362,.231,.011,paper,0,Math.PI/2)
         b(.573,y+.203,.37,.014,.109,.009,iron,0,0,0,-.827)
         b(.511,y+.181,.375,.076,.016,.009,iron,0,0,0,-.32)
       }else{
         // Wooden radio and fabric speaker grille.
         b(.553,y+.117,.267,.473,.236,.215,wood,WOOD)
         b(.499,y+.117,.375,.291,.184,.022,ink,CLOTH)
         drum(.712,y+.155,.382,.066,.034,chrome,METAL,Math.PI/2)
         b(.717,y+.077,.38,.08,.034,.027,brass,METAL)
         for(let j=-1;j<=1;j++)b(.499,y+.116+j*.035,.391,.261,.011,.018,0x57493f,CLOTH)
       }
     }
     break
   }
   case 'classroom':{
     // A paired school desk, tubular side frames, notebooks and satchel.
     const frame=alt?0x44685b:0x4b5f73
     legs(0,.378,1.542,.714,.403,.047,frame,METAL)
     b(0,.733,.374,1.825,.051,.581,trim,WOOD)
     b(0,.593,.185,1.602,.202,.038,wood,WOOD)
     for(const j of both){
       const x=j*.423
       legs(x,.845,.355,.425,.34,.032,frame,METAL)
       soft(x,.438,.845,.443,.053,.42,wood,WOOD)
       for(const k of both)b(x+.169*k,.643,1.023,.029,.427,.027,frame,METAL,0,.056)
       soft(x,.812,1.042,.444,.157,.044,trim,WOOD,0,.056)
       b(x,.77,.401,.279,.028,.196,j>0?accent:cloth,CLOTH,j*.086)
       b(x,.786,.401,.266,.009,.177,paper,0,j*.086)
     }
     b(.478,.796,.426,.153,.012,.013,terracotta,WOOD,.419)
     pad(-.077,.223,.421,.285,.446,.184,hem)
     soft(-.077,.226,.521,.217,.173,.045,cloth)
     b(-.077,.273,.544,.171,.014,.011,brass,METAL)
     if(lived){
       soft(-.646,.783,.244,.122,.053,.063,cloth)
       b(-.634,.801,.245,.049,.031,.07,accent,CLOTH)
     }
     b(-.077,.467,.422,.123,.061,.031,shade,CLOTH)
     if(!hang(0,1.628,1.907,.89,-.918,.918))break
     mounted(0,1.628,1.907,.884,.062,shade,WOOD)
     b(0,1.628,.066,1.82,.791,.019,alt?0x244437:0x293d42)
     b(0,1.211,.098,1.823,.039,.139,trim,WOOD)
     b(.477,1.238,.128,.098,.016,.016,paper)
     // A simple chalk triangle and a line of writing on the board.
     b(-.281,1.534,.078,.436,.014,.009,linen)
     for(const j of both)b(-.281+j*.107,1.692,.078,.385,.014,.009,linen,0,0,0,-j*.973)
     for(let i=0;i<3;i++)b(.363,1.762-.092*i,.078,.381-draw()*.173,.014,.009,linen)
     break
   }
   case 'care':{
     const enamel=alt?0x83aaa0:0x739cb1
     for(const j of both)for(const k of both){
       drum(j*.899,.064,.558+k*.355,.128,.068,iron,METAL,Math.PI/2)
       // Flat patch where the caster tread meets the floor.
       b(j*.899,.005,.558+k*.355,.069,.01,.066,ink)
       b(j*.899,.253,.558+k*.355,.052,.319,.044,chrome,METAL)
     }
     b(0,.44,.558,2.046,.108,.935,enamel,METAL)
     soft(0,.568,.558,1.964,.166,.887,0xebece1)
     pad(-.731,.705,.551,.376,.146,.625,paper,-.042,0,-.127)
     soft(.273,.681,.558,1.341,.076,.903,alt?0xccdad1:0xbfcfde)
     b(.27,.575,1.012,1.324,.258,.029,0xdde6e6,CLOTH)
     b(-.305,.729,.559,.19,.032,.907,paper,CLOTH)
     for(const j of both){
       const x=j*1.019,h=j<0?1.032:.843
       for(const k of both)b(x,(h+.349)/2,.558+k*.427,.046,h-.349,.046,chrome,METAL)
       drum(x,h,.558,.056,.92,enamel,METAL,Math.PI/2)
       b(x,h-.151,.558,.042,.165,.842,enamel,METAL)
     }
     if(lived){
       // A clipboard hangs from the lower rail.
       b(1.049,.674,.511,.027,.307,.212,iron,METAL)
       b(1.064,.669,.511,.016,.269,.196,paper)
       b(1.059,.822,.511,.043,.066,.089,chrome,METAL)
       for(let j=0;j<3;j++)b(1.072,.717-j*.044,.51,.009,.012,.152,enamel)
     }else{
       soft(.593,.749,.548,.397,.067,.321,linen)
       soft(.59,.811,.549,.381,.068,.297,paper,CLOTH,.052)
     }
     if(!hang(-.272,1.344,1.524,.245,-1.044,1.044))break
     mounted(-.272,1.344,1.524,.24,.079,0xe2e0d3)
     b(-.276,1.43,.103,1.52,.067,.056,enamel,METAL)
     for(let j=0;j<3;j++)b(-.859+j*.171,1.315,.089,.097,.084,.033,j===1?0xb86647:chrome,METAL)
     b(.191,1.317,.105,.339,.063,.062,0xfde6b9,LIGHT)
     break
   }
   case 'lockers':{
     const enamel=pick([0x63797f,0x607868,0x8c6253,0x4e677c])
     b(0,.083,.285,2.014,.166,.366,iron,METAL)
     const fitted=!intact(-1.07,1.07,.13,2)
     if(!fitted){
       b(0,1.045,.28,2.117,1.83,.427,0x424d50,METAL)
       b(0,1.979,.283,2.139,.041,.47,chrome,METAL)
     }
     for(let i=-2;i<=2;i++){
       const x=i*.414
       if(fitted){
         const high=intact(x-.207,x+.207,.14,2)?1.998:min(1.998,max(.38,dress.sill))
         const h=high-.139,y=high-h*.5
         b(x,y,.28,.413,h,.427,0x424d50,METAL)
         b(x,high-.018,.283,.412,.036,.47,chrome,METAL)
         b(x,y,.506,.398,h-.065,.04,enamel,METAL)
         b(x+.121,y,.545,.036,min(.132,h*.36),.047,chrome,METAL)
         if(h>.37){
           b(x,high-.136,.528,.085,.054,.011,linen)
           for(let j=0;j<2;j++)b(x,high-.217-.051*j,.528,.254,.022,.009,ink)
         }
         continue
       }
       b(x,1.041,.506,.398,1.764,.04,enamel,METAL)
       b(x+.121,1.04,.545,.036,.132,.047,chrome,METAL)
       b(x,1.772,.528,.085,.054,.011,linen)
       for(const y of [.371,1.629,1.69])b(x,y,.528,.254,.022,.009,ink)
     }
     legs(0,.757,1.75,.406,.251,.048,iron,METAL)
     for(let j=-1;j<=1;j++)b(0,.42,.757+j*.108,2.064,.046,.097,trim,WOOD)
     soft(-.653,.466,.782,.394,.052,.308,linen)
     soft(-.651,.521,.779,.378,.061,.288,cloth,CLOTH,-.051)
     if(lived){
       pad(.534,.541,.731,.496,.221,.312,cloth,.097)
       for(const j of both)b(.534+j*.119,.538,.746-j*.011,.033,.205,.321,hem,CLOTH,.097)
       soft(.534,.675,.737,.181,.071,.058,hem,CLOTH,.097)
     }
     break
   }
   case 'counter':{
     // Public service counter with a parcel shelf and an open speaking bay.
     const paint=alt?0x385467:0x486459
     b(0,.07,.584,1.962,.14,.584,shade,WOOD)
     b(0,.471,.581,2.084,.723,.691,paint,WOOD)
     b(0,.843,.595,2.146,.069,.767,trim,WOOD)
     b(0,.721,.932,2.073,.046,.027,brass,METAL)
     for(let i=-1;i<=1;i++)b(i*.657,.413,.928,.603,.44,.027,wood,WOOD)
     if(intact(-1.085,1.085,.85,2.073)){
       for(const x of [-1.013,-.551,.551,1.013])b(x,1.401,.484,.057,1.096,.066,iron,METAL)
       for(const j of both){
         b(j*.781,1.339,.484,.417,.94,.027,0x7c9a9a,GLASS)
         b(j*.781,1.138,.492,.427,.032,.051,brass,METAL)
       }
       b(0,1.916,.48,2.13,.246,.125,paint,METAL)
       b(0,2.046,.493,2.169,.051,.179,brass,METAL)
       b(0,1.914,.548,.334,.171,.022,0xebbe61)
       for(const j of both)b(j*.078,1.939,.561,.187,.021,.01,paint,0,0,0,j*.565)
     }else{
       b(0,.648,.945,.334,.171,.022,0xebbe61)
       for(const j of both)b(j*.078,.673,.958,.187,.021,.01,paint,0,0,0,j*.565)
     }
     b(0,.887,.763,.506,.029,.303,iron,METAL)
     b(0,.905,.743,.322,.019,.194,paper,0,-.099)
     soft(-.751,.978,.719,.281,.211,.204,ink)
     if(lived){
       b(-.756,1.084,.704,.162,.008,.117,paper,0,-.055)
       b(-.519,.935,.762,.098,.118,.091,terracotta,CLOTH)
       drum(-.519,1.004,.762,.045,.051,shade,WOOD)
     }
     b(-.743,1.042,.823,.224,.052,.012,0x8fb2ad,LIGHT)
     for(let j=0;j<2;j++){
       b(.711,.96+j*.166,.736,.352,.166,.226,j?0xcea066:0xaa794d)
       b(.718,.96+j*.166,.853,.049,.163,.015,linen)
     }
     break
   }
   case 'display':{
     // Bronze display case. Two collections alternate between miniature
     // pottery and a freestanding stylised fish fossil on a pair of pegs.
     b(0,.069,.395,1.871,.138,.601,shade,WOOD)
     b(0,.355,.398,2.017,.479,.682,wood,WOOD)
     b(0,.622,.407,2.077,.068,.741,brass,METAL)
     b(0,.668,.413,1.954,.042,.672,0x393f40,CLOTH)
     if(intact(-1.041,1.041,.61,1.803)){
       for(const j of both)for(const k of both)b(j*.987,1.185,.403+k*.339,.036,1.153,.036,brass,METAL)
       b(0,1.197,.066,1.967,1.083,.024,0x475a59,GLASS)
       b(0,1.759,.404,2.082,.087,.757,shade,WOOD)
       b(0,1.708,.504,1.75,.026,.111,0xffe4ba,LIGHT)
     }else{
       for(const j of both)b(j*.987,.746,.742,.036,.21,.036,brass,METAL)
       b(0,.841,.742,1.989,.026,.034,brass,METAL)
     }
     b(.66,.727,.67,.314,.112,.03,linen,0,0,-.44)
     if(alt){
       for(let i=-1;i<=1;i++){
         const x=.578*i,s=i===0?1:i===1?.686:.768
         drum(x,.681+.053*s,.364,.197*s,.117*s,coffee,STONE)
         b(x,.685+.313*s,.364,.353*s,.449*s,.326*s,i?0xb47650:0xc78f5c,STONE,0,0,0,'leaf')
         drum(x,.684+.345*s,.365,.36*s,.037*s,coffee,STONE)
         b(x,.684+.585*s,.364,.165*s,.17*s,.165*s,terracotta,STONE,0,0,0,'taper')
         drum(x,.684+.68*s,.364,.211*s,.05*s,coffee,STONE)
         for(const j of both){
           // Both ends meet the curved body, leaving an open grip.
           b(x+j*.174*s,.684+.37*s,.364,.113*s,.032*s,.063*s,coffee,STONE,0,0,j*.539)
           b(x+j*.192*s,.684+.48*s,.364,.033*s,.182*s,.059*s,coffee,STONE,0,0,j*.302)
           b(x+j*.114*s,.684+.58*s,.364,.132*s,.032*s,.061*s,coffee,STONE,0,0,-j*.264)
         }
       }
     }else{
       for(const x of [-.436,.416])b(x,.937,.367,.033,.508,.032,brass,METAL)
       b(-.013,1.17,.371,1.269,.049,.058,linen,STONE)
       soft(-.619,1.173,.372,.298,.224,.136,0xd6bf9b,STONE,0,0,.136)
       b(-.643,1.217,.447,.047,.046,.021,coffee)
       for(let i=0;i<7;i++){
         const h=.202-i*.019,x=i*.135-.378
         for(const j of both)b(x+h*.19,1.171+j*h*.439,.389,.025,h,.036,linen,STONE,0,0,-j*.406)
       }
       for(const j of both)b(.695,1.17+j*.113,.376,.067,.349,.05,linen,STONE,0,0,-j*.684)
     }
     break
   }
   case 'pew':{
     // Oak pew, sloping back, hymn books and a narrow kneeler.
     soft(0,.439,.412,2.141,.084,.406,trim,WOOD)
     b(0,.682,.208,2.156,.468,.056,wood,WOOD,0,-.142)
     b(0,.917,.169,2.164,.056,.101,trim,WOOD)
     b(0,.363,.408,2.093,.116,.177,shade,WOOD)
     for(const j of both){
       const x=j*1.043
       b(x,.063,.416,.156,.126,.596,shade,WOOD)
       b(x,.332,.408,.087,.577,.484,wood,WOOD)
       b(x,.656,.239,.105,.627,.215,wood,WOOD)
       soft(x,.648,.409,.144,.074,.51,trim,WOOD)
       b(x,.972,.241,.135,.085,.249,trim,WOOD)
     }
     b(0,.115,.701,2.036,.066,.166,shade,WOOD)
     for(const j of both)b(j*.926,.064,.674,.047,.128,.123,wood,WOOD)
     soft(0,.158,.706,2.031,.049,.153,alt?0x823a30:0x485e48)
     for(let i=0;i<(lived?1:2);i++){
       const x=-.66+i*.923,a=.038+i*.107
       b(x,.491,.403,.19,.022,.243,coffee,CLOTH,a)
       b(x,.517,.403,.178,.036,.231,linen,0,a)
       b(x,.541,.403,.19,.018,.243,coffee,CLOTH,a)
       b(x,.551,.403,.012,.008,.094,brass,METAL,a)
     }
     if(lived){
       // A stole folded over the rail.
       b(.468,.951,.165,.216,.023,.163,linen,CLOTH)
       b(.468,.756,.252,.211,.399,.029,linen,CLOTH,0,-.136)
       for(let i=0;i<2;i++)b(.468,.611+.042*i,.287-.006*i,.207,.019,.009,brass,CLOTH,0,-.136)
     }
     if(!hang(0,1.661,.439,.629,-1.04,1.04,.83))break
     mounted(0,1.661,.439,.629,.043,shade,WOOD)
     b(0,1.661,.046,.392,.579,.02,brass,METAL)
     b(0,1.661,.057,.337,.526,.015,0x613629,WOOD)
     b(0,1.657,.072,.051,.406,.023,brass,METAL)
     b(0,1.726,.089,.231,.05,.017,brass,METAL)
     break
   }
   case 'seats':{
     const cushion=pick([0x79333c,0x36606d,0x38504b,0x81392e])
     b(0,.235,.424,2.005,.116,.128,iron,METAL)
     for(let i=0;i<4;i++){
       const x=(i-1.5)*.667
       b(x,.032,.466,.103,.064,.607,ink,METAL)
       b(x,.311,.422,.067,.599,.09,iron,METAL)
       soft(x,.61,.438,.085,.066,.531,trim,WOOD)
     }
     for(let i=-1;i<=1;i++){
       const x=i*.667,tipped=alt&&i===1
       b(x,.369,.342,.506,.179,.192,iron,METAL)
       b(x,.611,.234,.579,.616,.113,shade,WOOD,0,-.135)
       soft(x,.686,.307,.564,.451,.119,cushion,CLOTH,0,-.135)
       soft(x,.909,.281,.504,.094,.113,cushion,CLOTH,0,-.135)
       if(tipped)soft(x,.619,.429,.562,.491,.106,cushion,CLOTH,0,-.112)
       else{
         soft(x,.453,.57,.564,.117,.479,cushion)
         b(x,.431,.805,.524,.062,.051,cushion,CLOTH)
       }
       b(x,.891,.342,.077,.033,.012,brass,METAL,0,-.135)
     }
     b(-.614,.516,.512,.176,.013,.085,paper,0,-.19)
     break
   }
   case 'bar':{
     if(!intact(-1.04,1.04,1.11,2.014))sideShelves(true)
     else{
       mounted(0,1.551,2.048,.88,.101,shade,WOOD)
       b(0,1.555,.108,1.944,.761,.029,0x647774,GLASS)
       b(0,1.323,.174,2.073,.042,.337,trim,WOOD)
       b(0,1.96,.158,2.079,.108,.311,wood,WOOD)
       b(0,1.901,.252,1.933,.022,.04,0xffd79f,LIGHT)
       const side=alt?3:2
       for(let j=-side;j<=side;j++){
         const x=j*.236,h=.184+draw()*.129
         const tint=pick([0x3a5e48,coffee,0x894335])
         drum(x,1.343+h/2,.227,.107,h,tint,GLASS)
         drum(x,1.383+h,.227,.046,.098,tint,GLASS)
         if(j%2)drum(x,1.427,.227,.111,.067,linen,0)
       }
     }
     b(0,.082,.553,2.02,.164,.424,shade,WOOD)
     b(0,.528,.528,2.138,.881,.492,wood,WOOD)
     b(0,.984,.532,2.203,.089,.582,trim,WOOD)
     for(let i=-2;i<=2;i++)b(i*.414,.536,.78,.365,.655,.026,shade,WOOD)
     soft(.674,1.164,.564,.412,.274,.319,iron,METAL)
     b(.674,1.119,.718,.329,.137,.029,ink)
     b(.674,1.254,.724,.396,.055,.043,chrome,METAL)
     cup(-.283,1.027,.599,linen)
     if(lived){
       drum(-.611,1.042,.547,.192,.031,paper,STONE)
       b(-.611,1.109,.547,.081,.108,.081,0x97b1b6,GLASS,0,0,0,'taper')
     }
     for(const j of both){
       const x=j*.654
       drum(x,.019,.997,.305,.038,ink)
       drum(x,.373,.992,.075,.732,brass)
       drum(x,.745,.989,.364,.095,alt?hem:terracotta,CLOTH)
     }
     break
   }
   case 'dining':{
     // Linen-draped restaurant table with upholstered high-backed chairs.
     legs(0,.568,1.054,.735,.584,.055,shade)
     b(0,.754,.559,1.303,.063,.794,linen,CLOTH)
     b(0,.618,.948,1.29,.319,.032,linen,CLOTH)
     for(const j of both){
       b(.642*j,.618,.556,.024,.312,.753,linen,CLOTH)
       b(.339*j,.746,.947,.138,.082,.041,accent,CLOTH)
       b(.339*j,.791,.738,.136,.019,.419,accent,CLOTH)
       drum(.339*j,.812,.596,.238,.027,paper,STONE)
       b(.343*j,.828,.594,.082,.016,.183,cloth,CLOTH,j*.224)
       drum(.492*j,.789,.355,.071,.011,chrome,GLASS)
       drum(.492*j,.834,.355,.012,.091,chrome,GLASS)
       b(.492*j,.91,.355,.079,.094,.079,0xb2ced4,GLASS,0,0,0,'taper')
       const x=.895*j
       legs(x,.552,.331,.417,.331,.036)
       b(x,.438,.553,.449,.083,.432,hem,CLOTH)
       soft(x,.481,.553,.431,.049,.398,cloth)
       b(j*1.086,.711,.553,.047,.603,.436,shade,WOOD,0,0,-j*.09)
       soft(j*1.067,.814,.553,.049,.319,.379,cloth,CLOTH,0,0,-j*.09)
     }
     b(0,.873,.516,.109,.181,.109,alt?terracotta:brass,STONE,0,Math.PI,0,'taper')
     for(const j of [-1,0,1]){
       b(j*.028,1.01,.515,.012,.142,.012,0x547446,LEAF,0,0,-j*.447)
       b(j*.061,1.067,.524,.054,.053,.061,j?0xb24439:paper,CLOTH,0,0,j*.399,'leaf')
     }
     break
   }
   case 'bath':{
     const enamel=alt?0x769391:0xb6ac94
     b(.267,.077,.349,1.161,.154,.404,shade,WOOD)
     b(.267,.46,.355,1.251,.724,.489,enamel,WOOD)
     b(.267,.835,.361,1.331,.071,.581,linen,STONE)
     for(const j of both){
       b(.267+.301*j,.464,.604,.577,.656,.035,0xdad6c8,WOOD)
       b(.267+.069*j,.61,.629,.044,.119,.045,chrome,METAL)
     }
     soft(.275,.887,.394,.596,.059,.393,paper,STONE)
     soft(.275,.918,.398,.512,.019,.319,0x9daaad,STONE)
     soft(.275,.929,.398,.409,.006,.221,0xbac6c8,STONE)
     drum(.275,.942,.149,.044,.169,chrome)
     drum(.275,1.01,.208,.036,.155,chrome,METAL,Math.PI/2)
     drum(.743,.931,.285,.091,.124,cloth,GLASS)
     drum(.743,1.01,.285,.035,.044,chrome)
     b(.721,1.032,.285,.074,.016,.019,chrome,METAL)
     // A slatted linen hamper at floor level.
     b(-.693,.273,.357,.407,.546,.407,wood,WOOD)
     for(let j=-2;j<=2;j++)b(-.693+j*.077,.272,.563,.056,.502,.023,trim,WOOD)
     b(-.693,.563,.349,.433,.057,.432,trim,WOOD)
     for(let j=0;j<2;j++)soft(-.693,.62+j*.06,.351,.331,.063,.34,j?linen:cloth,CLOTH,j*.042)
     if(lived){
       b(-.184,.928,.28,.097,.118,.097,enamel,STONE,0,0,0,'taper')
       for(const j of both){
         b(-.184+j*.028,1.007,.28,.016,.154,.017,j>0?terracotta:cloth,0,0,0,-j*.173)
         b(-.184+j*.042,1.083,.283,.018,.041,.029,paper,0,0,0,-j*.173)
       }
     }
     let left=-.41,right=.9
     if(hang(.275,1.565,1.176,1.001,-.935,.935,.398)){
       mounted(.275,1.565,1.152,.851,.099,enamel,WOOD)
       b(.275,1.565,.105,1.046,.756,.032,0x99b1b3,GLASS)
       b(.275,2.023,.125,1.176,.076,.243,chrome,METAL)
       b(.274,1.984,.169,.992,.022,.096,0xf5edd2,LIGHT)
       if(panel){left=panel.x-.588*panel.s;right=panel.x+.588*panel.s}
       panel=undefined
     }
     if(hang(-.691,1.3,.446,.48,-.935,left-.035,.78)||
        dress&&hang(.691,1.3,.446,.48,right+.035,.935,.78)){
       const at=panel?.cx??-.691
       mounted(at,1.51,.446,.047,.136,chrome,METAL)
       soft(at,1.296,.127,.332,.464,.044,cloth)
       b(at,1.204,.151,.33,.035,.017,linen,CLOTH)
     }
     break
   }
 }
 return count
}
