import {CanvasTexture,SRGBColorSpace} from 'three'
import {parkBuilder15,solid} from './parkBuilder15.js'
import outlets from './outlets.json'

// Coordinates of each entrance come from the shopfront layer. Positive local Z
// faces the road. Keep the shop glass, parallax, signs and playable doors.
const sites=new Map(outlets.map(o=>[o.id,[o.x,o.z,o.a,o.building]]))
const grill=sites.get('zar-mance-4008290916'),sides=[-1,1]
export const frontBlocks18=sides.map(s=>solid(grill,s*3.75,1,3.84,1.25,1.08))
const steel=0x46505b,white=0xf2eee4,silver=0xbabbb9,red=0xae3328,glass=0x354b5c,wood=0x684335
let cached
function atlas(original){
 if(cached)return cached
 const c=document.createElement('canvas')
 c.width=1024;c.height=512
 const g=c.getContext('2d')
 g.drawImage(original.image,0,0)
 g.textAlign='center';g.textBaseline='middle'
 const rows=[
  ['КУЋА РОШТИЉА','#9d211c','#ffeac8'],
  ['AGROOPREMA','#164d68','#f4f3e6'],
  ['TEHNIČKI PREGLED','#18425c','#f2f4ef'],
  ['ПУМПЕ   •   ГРЕЈАЊЕ','#f3efe3','#1f4873'],
  ['БЕЛА ТЕХНИКА','#234868','#fffbea'],
  ['S A L O N   N A M E Š T A J A','#3e3836','#fff7de'],
  ['ПЕЦИВО   •   ХЛЕБ','#f0c97a','#6e321c']
 ]
 rows.forEach(([title,bg,ink],i)=>{
  g.fillStyle=bg;g.fillRect(512,64*i,512,64)
  g.font=i===0?'bold 45px Georgia':'bold 45px Arial'
  g.fillStyle=ink;g.fillText(title,768,33+64*i,465)
  g.fillStyle='#ffffff88';g.fillRect(516,64*i+3,504,1.6)
  g.fillStyle='#14110f45';g.fillRect(516,64*i+59,504,1.6)
 })
 for(let y=0;y<8;y++)for(let x=0;x<64;x++){
   g.fillStyle=(x+y)%2?'#e58370':x%2?'#b63728':'#fff3dd'
   g.fillRect(512+x*8,448+y*8,8,8)
 }
 cached=new CanvasTexture(c);cached.colorSpace=SRGBColorSpace;cached.anisotropy=4
 return cached
}

// All extra paint and lettering occupies a second half of the same texture.
// No alpha passes, animated reflections or per-sign draw calls.
function block(key,name,x,z,radius){
 const b=parkBuilder15(name,{k:'front'+key+'v18',x,z,radius})
 const {root,point:p,slab:box,bar,level,quad}=b
 // The origin of a store includes its building id. Unlabelled turns around
 // a corner keep the same parcel. Pavements use a separate, unowned range.
 let owner
 function at(origin,key=origin[3]){
   if(key!==undefined){owner=key;b.section27(key)}
   b.at(origin)
 }
 function sign(P,index){
   // The builder reserves 0..4 for its shared palette. Rows 3+ are UV tags
   // resolved once after the batch has been built, before any GPU upload.
   quad(P,0xffffff,6+index*2,.95)
 }
 function finish(){
   b.finish(name,true)
   const {geometry,material}=root.children[0],uv=geometry.attributes.uv
   material.map=atlas(material.map)
   for(let i=0;i<uv.count;i++){
     const v=uv.getY(i),u=uv.getX(i)
     if(v>-.1)uv.setX(i,u*.5)
     else {
       const row=Math.floor(-v*2)-1,high=(-v*2)%1<.5
       uv.setXY(i,u<.25?.504:row===7?.603:.996,1-(row+(high?.045:.955))/8)
     }
   }
   return root
 }
 function panel(x,y,z,w,h,c,t=4,a=.81,f=1){
   const P=[p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y+h,z),p(x-w/2,y+h,z)]
   if(c<0)sign(P,-1-c)
   else quad(P,c,t,a,f)
 }
 function deck(x,y,z,w,d,c,t=4,drop=0){
   quad([p(x-w/2,y-drop,z+d),p(x+w/2,y-drop,z+d),p(x+w/2,y,z),p(x-w/2,y,z)],c,t)
 }
 function canopy(x,w,d,y,color,row,drop=.17){
   level(0)
   deck(x,y,.06,w,d,color,2,drop)
   const h=row==null?.17:.48
   box(x,d+.04,y-drop-h,w,.145,h+.03,color)
   if(row!=null)panel(x,y-drop-h+.02,d+.119,Math.min(w-.11,5.4),h-.02,-1-row)
   level(1)
   box(x,d+.056,y-drop+.027,w+.034,.18,.061,silver)
   const n=Math.ceil(w/2.34)
   for(let j=0;j<=n;j++){
     const u=x+(j/n-.5)*(w-.13)
     bar([u,y-drop-.095,d+.03],[u,y-.08,0],.049,steel,4)
     if(j===n)continue
     const t=u+(w-.13)/(2*n)
     deck(t,y-drop-.04,d*.69,.36,.13,0xffe2b2)
   }
   level(2)
   for(let j=0;j<2*n;j++)
     deck(x+(j/(2*n)-.5)*(w-.14),y+.027,.052,.026,d,silver,4,drop)
 }
 function planter(x,y,z,w){
   level(1)
   box(x,z,y,w,.29,.231,0xb57554,2)
   box(x,z,y+.217,w+.044,.317,.052,0xca8862)
   box(x,z,y+.248,w-.062,.268,.092,0x4f6632)
   level(2)
   for(let k=0;k<w*9;k++){
     const u=x-w/2+.042+k/9,v=.117*Math.sin(228*u),h=.17+v
     quad([p(u-.076,y+.27,z+.118),p(u+.049,y+.27,z+.136),p(u+v+.036,y+.28+h,z+.162),p(u+v,y+.32+h,z+.115)],k%2?0x82923e:0x416d34)
     panel(u+v,y+.30+h,z+.172,.069,.071,k%3?0xdf4235:0xf2e4c8)
   }
 }
 function steps(left,right,depth){
   b.section27()
   // Cut each row of slabs back to where it meets the road or the sidewalk.
   const n=Math.ceil((right-left)/.937)
   const q=(j,k)=>{
     const x=left+j*(right-left)/n
     return b.floorPoint(x,.015+k*(depth(x)-.015)/5,.044)
   }
   level(0)
   for(let j=0;j<n;j++)for(let k=0;k<5;k++)
     quad([q(j,k),q(j+1,k),q(j+1,k+1),q(j,k+1)],k===4?0x988778:[0xd2c4af,0xcbbba8,0xc3b49e][(j+k*2)%3],2,.975)
   b.section27(owner)
 }
 return {at,box,level,panel,deck,quad,bar,p,canopy,planter,finish,sign,steps,floor:b.floorPoint,paving:b.paving}
}

function crossroads(){
 const {at,box,panel,deck,level,canopy,planter,sign,p,bar,finish,steps}=block('A','Branka Miljkovića · Žar Mance i saloni',-761,190,39)
 at(grill)
 steps(-9.05,6.108,x=>3.86-.03*x)
 // Two enclosed sides of the veranda, the centre remains fully walkable.
 canopy(0,12.11,1.68,4.182,red,0,.198)
 for(let s of sides){
   level(0)
   box(3.75*s,.958,.005,3.84,1.349,.12,0xb39a83,2)
   box(3.75*s,1.565,.12,3.84,.121,.347,red,2)
   box(3.75*s,1.56,.467,3.89,.176,.074,wood,1)
   for(let x of [1.872,3.74,5.63]){
     box(x*s,1.575,.49,.084,.112,3.061,red)
     box(x*s,.275,.08,.087,.108,2.765,red)
   }
   panel(3.75*s,2.298,1.571,3.84,.088,red)
   planter(3.75*s,.525,1.566,.82)
   for(let t of [-.91,.91]){
     const x=(3.75+t)*s
     level(1)
     box(x,.985,.119,.144,.154,.765,wood,1)
     box(x,.985,.835,.90,.82,.073,white)
     sign([p(x-.459,.916,1.395),p(x+.459,.916,1.395),p(x+.459,.916,.573),p(x-.459,.916,.573)],7)
     panel(x,.741,1.398,.918,.176,-8)
     for(const side of sides){
       const u=x+.667*side
       box(u,.966,.501,.382,.46,.071,wood,1)
       box(u+.182*side,.966,.568,.063,.46,.506,wood,1)
       level(2)
       for(const k of sides)box(u,.966+.179*k,.098,.266,.05,.409,0x383638)
       level(1)
     }
     level(2)
     box(x,.831,.918,.166,.083,.145,white)
     box(x-.137,.837,.918,.061,.06,.116,red)
     bar([x,2.875,1.135],[x,4.053,1.135],.012,steel,4)
     box(x,1.135,2.713,.137,.137,.188,0xffd093)
     box(x,1.135,2.898,.216,.216,.048,wood)
   }
 }
 at(sites.get('energy-net'))
 canopy(-.105,4.05,1.14,3.852,0x365f79)
 level(0)
 panel(-.105,3.835,.331,4.05,.133,0xe68938)
 at(sites.get('todorovic-14004345594'))
 canopy(.03,7.019,.99,4.073,0x403731,5,.125)
 level(1)
 for(const s of sides)for(let j=0;j<4;j++)panel(s*(3.475-.067*j),.195,.205,.04,3.207,j%2?0xb59165:0x946945,1)
 return finish()
}

function depots(){
 const {at,box:slab,deck,panel:face,level,canopy,finish,quad,floor,paving}=block('B','Agrooprema · servisna linija',-673,191,72)
 // At the inspection shop the sidewalk converges on the last three gates.
 // Keep a gate, its rails and its signal in one depth frame. The backing
 // sheet at .114 m, the main shop and the overhead signs stay in place.
 let depth=1
 const fit=u=>Math.max(.09,Math.min(1,(.425-.0145*u)/.224))
 const offset=z=>depth===1?z:.114+(z-.114)*depth
 const box=(x,z,y,w,d,...args)=>slab(x,offset(z),y,w,d*depth,...args)
 const panel=(x,y,z,...args)=>face(x,y,offset(z),...args)
 function doors(left,right,count,color,gateIndices,taper=false){
   const pitch=(right-left)/count
   if(taper)depth=fit(right)
   level(0)
   panel((left+right)/2,-.1,.114,right-left,4.18,0xc8c8bc,2,.6)
   panel((left+right)/2,-.1,.167,right-left,.532,0x727775,2)
   for(let j=0;j<count;j++){
     const c=left+pitch*(j+.5),gate=gateIndices.includes(j)
     if(taper)depth=fit(c+pitch/2)
     const w=pitch-(gate?1.13:.55),frame=gate?steel:silver
     level(0)
     if(gate){
       panel(c,.044,.242,w+.20,3.42,steel)
       panel(c,.068,.256,w,3.274,0xb4b8b6,2)
     }
     panel(c,1.72,.277,w,.954,frame)
     panel(c,1.814,.293,w-.19,.756,glass,4,.47,1.15)
     box(c-pitch/2+.065,.176,.025,.202,.226,3.94,color)
     level(1)
     for(let k=1;k<5;k++)panel(c+(k/5-.5)*w,1.801,.313,.046,.799,silver)
     if(gate){
       for(let k=1;k<9;k++)if(k<5||k>6)panel(c,.042+k*.37,.29,w-.04,.025,steel)
       panel(c,.734,.308,.477,.069,steel)
       for(const side of sides){
         panel(c+side*w*.5,.056,.32,.086,3.351,color)
         level(2)
         for(let m=0;m<3;m++)panel(c+side*w*.5,.261+m*.264,.331,.089,.134,0xf4ba32)
         level(1)
       }
     }else{
       box(c,.238,1.67,w+.077,.193,.075,white)
       level(2)
       for(let k=0;k<15;k++)panel(c+(k/15-.464)*w,.47,.155,.022,1.189,0x979992)
     }
   }
   depth=1
 }

 // Cut the loading aprons against the surveyed inner pavement edge, in metres
 // from this facade. The inspection centre has a separate access lane.
 function apron(points,start){
   level(0)
   let n=0
   for(let i=1;i<points.length;i++){
     const [x0,d0]=points[i-1],[x1,d1]=points[i]
     if(x0===x1)continue
     const count=Math.ceil((x1-x0)/3.6)
     const corner=(j,k)=>floor(x0+(x1-x0)*j/count,start+(d0+(d1-d0)*j/count-start)*k/3,.033)
     for(let j=0;j<count;j++)for(let k=0;k<3;k++){
       const c=[0xaaa9a5,0xb0b0ad,0xa3a39e,0xadada7,0xb6b5ae][(n++*17+j)%5]
       quad([corner(j,k),corner(j+1,k),corner(j+1,k+1),corner(j,k+1)],c,2,.99,1)
     }
   }
 }
 at(sites.get('agrooprema'),null)
 apron([[-22.72,7.24],[-17,8.44],[-11.55,9.23],[-11.55,7.32],[-8.55,7.32],[-8.55,9.7],[0,11],[8.34,11.68],[11.56,10.75],[22,11.53],[42.58,12.015]],.023)
 level(1)
 for(const u of [7.58,20.32,39.33])for(const k of sides)paving(u+2.19*k,.63,.091,6.75,.058,0xe4d5ac,4)
 level(2)
 for(const u of [-3.94,13,27.76]){
   paving(u,4.46,1.39,.255,.057,steel,4)
   for(let i=0;i<17;i++)paving(u+.022+i*.081,4.472,.034,.233,.064,silver,4)
 }
 at(sites.get('agrooprema'))
 doors(-22.71,-4.4,3,0x415c62,[1])
 doors(4.41,42.51,6,0x415c62,[0,2,5])
 level(0)
 box(9.89,.226,3.554,65.25,.308,.564,0x24536c)
 panel(9.89,3.58,.39,65.18,.075,0xf3b14c)
 canopy(.017,9.012,1.552,3.961,0x244b5b)
 level(0)
 box(19.63,.447,3.314,11.85,.214,1.548,0x164d68,2)
 panel(19.63,3.378,.566,11.6,1.422,-2)
 level(1)
 for(let u of [-15,6,14.8,19.65,24.45,35]){
   const y=u>10&&u<30?4.87:4.007
   box(u,.538,y,.085,.86,.074,steel)
   box(u,.932,y-.075,.452,.167,.203,steel)
   panel(u,y-.042,1.022,.399,.113,0xfff3db)
 }
 at(sites.get('agrooprema-14004345586'),null)
 apron([[-8.55,14.41],[14.69,14.32]],5.14)
 apron([[17.07,14.31],[28.97,14.26]],5.14)
 level(1)
 for(const u of [7.56,13.75,19.93])for(const k of sides)paving(u+1.62*k,5.23,.087,7.95,.061,0xf1d796,4)
 at(sites.get('agrooprema-14004345586'))
 doors(-8.557,-4.479,1,0x305366,[])
 doors(4.46,29.245,4,0x305366,[0,1,2],true)
 level(0)
 box(10.32,.224,3.586,37.92,.314,.524,0x345a70)
 panel(10.32,3.567,.401,37.92,.083,0xf2b242)
 box(12.82,.371,3.49,9.9,.2,1.214,steel)
 panel(12.82,3.55,.492,9.76,1.12,-3)
 for(let i=0;i<3;i++){
   const u=7.56+6.19*i
   depth=fit(u+3.1)
   level(1)
   box(u+2.68,.351,2.84,.18,.22,.524,steel)
   for(let j=0;j<2;j++)panel(u+2.68,2.902+j*.228,.47,.112,.14,i===2&&j===0?0x74cf83:0xc03626)
   level(2)
   for(let j=0;j<7;j++)panel(u+2.27,1.753+.112*j,.332,.138,.052,0xfaf9eb)
 }
 depth=1
 // Brick piers flank a high ribbon of translucent industrial glazing.
 for(const [x,z,a,w,id] of [[-732.84,177.485,-1.69347,18.45,398052545],[-667.525,185.235,1.4151,18.19,398052545],[-647.595,178.62,-1.657,29.64,398052543],[-609.565,182.14,1.4781,30.45,398052543]]){
   at([x,z,a],id)
   level(0)
   panel(0,2.526,.242,w-.44,1.156,0xddd9ce,2)
   panel(0,2.624,.269,w-.58,.931,glass,4,.55,1.28)
   for(const s of sides){
     box((w/2-.834)*s,.13,.041,1.57,.334,3.972,0xaf6146,2)
     level(2)
     for(let k=1;k<23;k++)panel((w/2-.835)*s,k*.17,.312,1.51,.019,0xd69475)
     level(0)
   }
   level(1)
   const n=Math.round(w/1.06)
   for(let j=2;j<n-1;j++)panel((j/n-.5)*w,2.581,.303,.058,1.02,white)
   box(0,.229,2.497,w-3.28,.218,.091,silver)
 }
 return finish()
}

// Close-set village houses: work from individual measured wall spans, never
// extend a generic porch over the pavement or into a neighbour's plot.
function houses(b,rows){
 const {at,level,box,panel,bar}=b
 for(const [x,z,a,w,f,accent,id] of rows){
   at([x,z,a],id)
   const h=f===2?6.16:3.08
   level(0)
   box(0,.072,h-.23,w-.08,.214,.225,accent,2)
   if(f===2)box(0,.052,3.079,w-.084,.152,.142,accent,2)
   level(1)
   box(0,.171,h-.128,w-.062,.153,.051,white)
   for(const s of sides){
     const u=s*(w/2-.16)
     panel(u,.486,.126,.215,h-.724,accent,2)
     level(2)
     if(w>6)for(let k=0;k<(f===2?17:8);k++)panel(u-s*.041,.487+k*.324,.153,.287,.25,white,2,.73)
     level(1)
   }
   if(f===2){
     const u=w/2-.219
     bar([u,.181,.222],[u,h-.097,.222],.049,steel,6)
     level(2)
     for(const y of [.36,2.48,3.84,5.64])box(u,.199,y,.129,.176,.045,silver)
   }
 }
}
function corner(){
 const b=block('C','Žinesa · Cirih · niz kuća',-569,229,52)
 const {at,box,level,panel,canopy,finish}=b
 at(sites.get('zinesa-14004345579'))
 canopy(0,10.32,1.055,4.068,0xd3d2ca,3,.087)
 level(0)
 panel(-3.66,3.965,1.18,2.86,.118,0x285077)
 panel(3.66,3.965,1.18,2.86,.118,0xb64b3b)
 for(let s of sides){
   level(1)
   box(4.987*s,.191,.078,.203,.103,3.44,0x2e577a)
   level(2)
   for(let k=0;k<7;k++)panel(s*4.99,1.964+.178*k,.267,.178,.09,white)
 }
 at(sites.get('cirih'))
 canopy(.015,6.35,1.3,4.068,0x2e4d69,4,.131)
 level(0)
 box(2.081,.155,3.493,10.558,.28,.394,0x243f58)
 for(let side of sides){
   const u=side*3.083
   box(u,.211,.081,.179,.164,3.43,0xd4d4ce,2)
   level(1)
   panel(u,.33,.312,.123,2.68,0x2f5176)
   level(2)
   for(let j=0;j<6;j++)panel(u,.568+j*.318,.324,.144,.106,0xefcc58)
 }
 houses(b,[
   [-570.34,213.89,-.1453,6.97,2,0xd3aa7a,398403221],[-557.85,215.72,-.1449,6.99,1,0xebdfbc,398403223],
   [-551.6,216.625,-.1441,5.59,1,0xa76449,398403224],[-545.68,217.50,-.1477,6.32,2,0xe4decb,398403226],
   [-539.70,218.65,-.2355,5.87,1,0x986e57,398403227],[-533.59,220.19,-.2579,6.74,1,0xe9d8b6,398403228],
   [-602.33,239.09,2.4316,7.13,1,0xb78969,398403545]
 ])
 return finish()
}

function bakery(){
 const b=block('D','Astra · Pekara Plus · Mesara Žar',-480,257,65)
 const {at,box,panel,level,canopy,planter,finish,steps}=b
 at(sites.get('astra'))
 canopy(0,5.984,.722,3.853,0xe1d2ad)
 level(1)
 panel(0,3.527,.847,5.965,.065,0x987744)
 at(sites.get('pekara-plus-4008241454'))
 canopy(0,7.258,1.412,4.072,0xeab761,6,.103)
 level(1)
 for(let s of sides)for(let j=0;j<4;j++)
   panel(s*(3.513-.213*j),3.507,1.542,.092,.399,0x893d29)
 at(sites.get('mesara-zar'))
 steps(-2.96,10.39,x=>x< -1?3.747+.133*(x+1):3.842+.09*x)
 canopy(0,5.786,1.242,3.922,0x913931)
 level(1)
 panel(0,3.617,1.368,5.767,.041,white)
 for(const side of sides){
   level(1)
   box(side*2.779,.168,.095,.189,.166,3.38,0xf0e8d8,2)
   level(2)
   for(let j=0;j<16;j++)panel(side*2.778,.216+j*.171,.268,.178,.118,j%2?0xb63530:0xe1d6c4)
 }
 houses(b,[
   [-508.7,229.15,-.4053,6.67,2,0xeddfc7,398403235],[-488.61,237.49,-.4794,12.77,2,0xd6ac86,398403231],
   [-498.95,266.78,2.6519,13.05,1,0xe9dabc,398400268],[-473.53,288.14,2.6327,12.64,1,0xca9877,398400267],
   [-460.78,295.35,2.5746,11.75,1,0xebe5d8,398400266]
 ])
 return finish()
}

function passage(){
 const b=block('E','Naspram Aleje · Strelac',-342,424,76)
 const {at,box,panel,level,canopy,planter,finish}=b
 houses(b,[
   [-374.22,377.90,2.1791,16.66,1,0xb78a66,397317280],[-358.15,402.49,2.1675,6.07,2,0xe3d1af,398401354],
   [-355.56,412.2,2.0818,10.96,2,0x8e6652,398401353],[-340.3,454.81,2.3072,10.84,1,0xd7b79b,398400260]
 ])
 at(sites.get('strelac-4008290915'))
 // Shallow brise-soleil only. The corner is directly up against the service lane.
 level(0)
 box(10.821,.169,3.542,29.824,.332,.56,0xa36545,2)
 box(10.821,.204,6.78,29.811,.387,.234,0xc17b50,2)
 for(const [x,w] of [[0,8.115],[7.773,7.091],[14.972,7.064],[22.194,7.036]]){
   const trim=x===0?0x794833:0x4e5657
   canopy(x,w,.465,3.996,trim,null,.111)
   level(1)
   for(let s of sides){
     box(x+s*(w/2-.137),.149,.099,.168,.149,3.478,0xb18769,2)
     if(x===0)planter(x+s*2.34,4.012,.287,1.321)
   }
   level(2)
   for(let i=0;i<4;i++)panel(x,3.559+i*.041,.356,w-.097,.021,0x694633)
 }
 // Continue the cornice around the rounded end of the block.
 const chain=[[-307.31,470.09],[-299.54,479.88],[-299.17,481.68],[-299.34,482.61],[-300.16,483.96],[-301.48,484.84],[-303.2,485.05],[-304.53,484.63],[-313.6,475.44]]
 for(let i=1;i<chain.length;i++){
   const [x,z]=chain[i-1],[X,Z]=chain[i]
   const w=Math.hypot(X-x,Z-z)
   at([(x+X)/2,(z+Z)/2,Math.atan2(Z-z,x-X)])
   level(0)
   box(0,.143,3.544,w+.159,.319,.561,0xa36545,2)
   box(0,.17,6.782,w+.169,.346,.227,0xc17b50,2)
   level(1)
   if(i===1||i===chain.length-1)continue
   for(let j=0;j<5;j++)panel((j-2)*w/5,.339,.12,.054,3.224,0x79563f,1)
 }
 return finish()
}

function showroom(){
 const b=block('F','Kralja Petra I 117–119 · Tip Top i Ukras',-119,549,35)
 const {at,box,panel,level,canopy,planter,finish}=b
 at(sites.get('tip-top'))
 canopy(0,9.153,1.245,4.265,0x453934,5,.125)
 // Two furniture displays inserted beside the active retail unit. All the
 // pieces sit against this solid wall, set back from the pedestrian path.
 for(let s of sides){
   const x=s*7.41
   level(0)
   box(x,.143,.012,5.56,.284,3.812,0x75543e,1)
   panel(x,.21,.309,5.08,3.061,glass,4,.4,1.29)
   panel(x,.21,.336,5.08,.429,0xb1a089,2)
   panel(x,3.246,.328,5.132,.133,0xd8cca7)
   const ux=x+s*.512,cloth=s>0?0x977960:0x889a96
   panel(ux,.539,.351,2.787,1.007,cloth,2)
   level(1)
   for(let k=-1;k<=1;k++){
     panel(ux+k*.854,.997,.374,.836,.517,cloth,1,.55)
     panel(ux+k*.854,.876,.377,.836,.124,0xd1c6b3)
   }
   for(let t of sides)panel(ux+t*1.335,.628,.388,.206,.539,cloth)
   panel(x-s*1.781,.528,.355,.051,1.465,0xd1ba7d)
   panel(x-s*1.781,1.932,.365,.586,.465,0xf1d099)
   panel(x-s*1.781,.472,.382,.46,.093,0xa29384)
   for(let t of sides)box(x+t*.958,.392,.195,.062,.094,3.023,silver)
   level(2)
   for(let t=0;t<13;t++)panel(x-2.54+t*.422,3.394,.315,.056,.327,0xc69c6e)
   for(let t=-1;t<=1;t++)panel(x+t*1.736,3.081,.372,.437,.052,0xf8dfb6)
 }
 at(sites.get('ukras'))
 canopy(0,9.28,1.11,3.887,0x6f4530)
 for(const side of sides){
   level(1)
   for(let j=0;j<4;j++)box(side*(4.588-j*.062),.217,.123,.037,.089,3.395,0xaf7f51,1)
   planter(side*3.027,3.814,.917,1.646)
 }
 return finish()
}

export function createFront18(){
 return [crossroads(),depots(),corner(),bakery(),passage(),showroom()]
}
