// The public path intersects the line of the fence on Svetog Save.
// Positive Z faces the street. The right leaf is turned into the yard.
export const entry={x:-23.17,z:296.04,a:-.802}
export function atGate(u,v=0){
 const {x,z,a}=entry
 return [x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
}
const first=-13.95,last=24.79,hinge=1.26,swing=1.46
export function gateSolids(add){
 function span(left,right,d=.28){add(...atGate((left+right)/2),right-left,d,1.88,entry.a)}
 span(first,-1.30,.39);span(1.30,last,.39)
 span(-hinge,-.013,.084)
 add(...atGate(hinge-.62*Math.cos(swing),-.62*Math.sin(swing)),1.24,.09,1.95,entry.a-swing)
 add(...atGate(2.81,-3.41),2.53,2.45,2.34,entry.a)
}
// Original mesh. The masonry courses, ironwork and roof are merged by finish.
export function makePorta({group,box,col,assemble,castMetal},ground){
 const g=group();g.name='Porta · Svetog Save'
 const groundY=ground(entry.x,entry.z)
 const level=x=>ground(...atGate(x))-groundY
 const ivory=0xfffdf6,shade=castMetal(0xc5c4bb),oxide=0xb66354,
   light=0xcb8272,deep=0x944637,sand=0xe7d5b4,bronze=castMetal(0x6e5842)
 function line(p,c,x,y,u,v,w,z=.01){
    box(p,c,(x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v),w,w).rotation.z=Math.atan2(v-y,u-x)
 }
 function pier(x,tall=false){
   const p=group(g,x,level(x)),h=tall?2.02:1.88
   box(p,oxide,0,h/2-.07,0,.35,h+.14,.37)
   box(p,deep,0,.165,0,.38,.47,.405)
   box(p,sand,0,.39,0,.387,.053,.414)
   for(const s of [-1,1]){
     for(const u of [-.118,0,.118])box(p,light,u,(h+.04)/2,s*.196,.047,h-.76,.046)
     box(p,deep,0,h-.194,s*.188,.238,.228,.028)
     box(p,light,0,h-.194,s*.202,.187,.176,.024)
     box(p,oxide,0,h-.194,s*.217,.131,.124,.019)
     box(p,light,0,h-.37,s*.196,.31,.052,.037)
   }
   box(p,sand,0,h+.014,0,.412,.067,.425)
   col(p,0xcebc9d,0,h+.086,0,.297,.099,.008,4).rotation.y=Math.PI/4
 }
 function stretch(x,u,n){
   const dx=(u-x)/n
   for(let j=0;j<=n;j++){
     const start=x+j*dx
     pier(start,j===0||j===n)
     if(j===n)break
     const p=group(g,start,level(start))
     p.rotation.z=Math.atan((level(start+dx)-level(start))/dx)
     box(p,j%3?deep:oxide,dx/2,.128,0,dx,.496,.232)
     box(p,0xb9a990,dx/2,.392,0,dx,.066,.274)
     for(const h of [.61,.734,1.45,1.572])box(p,ivory,dx/2,h,0,dx,.026,.035)
     let count=Math.round((dx-.36)/.159),step=(dx-.36)/count
     for(let k=0;k<count;k++){
       const a=.18+k*step,b=a+step
       box(p,ivory,a,1.036,0,.021,1.246,.024)
       for(const h of [.67,1.51]){
         line(p,ivory,a,h-.06,b,h+.06,.014,.019)
         line(p,ivory,a,h+.06,b,h-.06,.014,.019)
       }
     }
   }
 }
 stretch(first,-1.45,3);stretch(1.45,19.43,4)
 for(const s of [-1,1]){
   const p=group(g,s*hinge,0,0,s===1?-swing:0)
   const crown=r=>1.66+.373*(2*r-r*r)
   for(const h of [.126,1.223])box(p,ivory,-s*.618,h,0,1.27,.065,.052)
   for(let j=0;j<=8;j++){
      const r=j/8,u=-s*1.235*r,H=crown(r)
      box(p,ivory,u,(H+.236)/2,0,j%8?.027:.056,H+.063,.039)
      if(j>0)line(p,ivory,u,H,u+s*1.235/8,crown(r-.125),.053)
      if(j%8===0)box(p,shade,u,.135,0,.077,.076,.074)
   }
   for(let h of [.29,1.46])col(p,bronze,s*.008,h,0,.039,.123,.039,8)
   box(p,bronze,-s*1.128,1.14,.053,.137,.028,.037)
   if(s<0){
     box(p,ivory,1.236,2.225,0,.049,.506,.05)
     box(p,ivory,1.236,2.329,0,.351,.041,.045)
   }
 }
 // Separate service entrance beside the school. Closed during the walk.
 pier(23.43,true);pier(last,true)
 for(let [a,b] of [[19.59,21.42],[21.45,23.27],[23.59,last-.16]]){
   let p=group(g,a,level(a)),w=b-a,n=Math.round(w/.152)
   for(let h of [.125,1.14,1.216,1.57])box(p,ivory,.5*w,h,0,w,.043,.054)
   for(let i=0;i<=n;i++)box(p,ivory,i*w/n,.884,0,i===0||i===n?.052:.024,1.58,.041)
 }
 box(g,ivory,21.44,.77,.052,.77,.794,.02)
 for(let y of [.814,.915,1.016])box(g,0x433c38,21.44,y,.067,.45,.027,.008)
 for(let j=0;j<16;j++){
   const xy=j=>[21.44+.143*Math.sin(j*Math.PI/8),.583+.143*Math.cos(j*Math.PI/8)]
   line(g,oxide,...xy(j),...xy(j+1),.027,.07)
 }
 line(g,oxide,21.34,.69,21.54,.48,.023,.07)
 const k=group(g,2.81,0,-3.41),wood=0x654532,roof=castMetal(0x394245)
 // Octagonal timber shelter just behind the open leaf.
 for(let j=0;j<8;j++){
   const f=group(k,0,0,0,j*Math.PI/4)
   box(f,wood,.528,1.137,1.275,.104,2.39,.104)
   box(f,0x9d6a43,0,.48,1.27,1.014,.87,.087)
   box(f,wood,0,.918,1.297,1.09,.085,.162)
   box(f,wood,0,2.277,1.28,1.118,.147,.169)
   if(j>3&&j<7){
     box(f,0x594337,0,1.57,1.28,.97,1.26,.081)
     for(let i=0;i<3;i++)box(f,i===1?0xebddb7:0xf2ecdd,(i-1)*.287,1.64-i*.061,1.334,.239,.336,.009)
   }
 }
 for(const [r,y,h,t,c] of [[1.75,2.36,.115,1.746,roof],[1.75,2.744,.692,.38,roof],[.408,3.22,.33,.408,wood],[.588,3.51,.305,.07,roof]])col(k,c,0,y,0,r,h,t,8).rotation.y=Math.PI/8
 box(k,bronze,0,3.879,0,.042,.532,.043);box(k,bronze,0,3.964,0,.313,.035,.037)
 const model=assemble(g)
 model.position.set(entry.x,groundY+.034,entry.z);model.rotation.y=entry.a
 return model
}
