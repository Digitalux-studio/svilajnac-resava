import * as T from 'three'
import {bike} from './cycles.js'
import {cycles,lamps,seats,bands,terraces,posts,steps} from './promenade.js'
import {paving27,seatBorder27,cover27,lampDetails27,octagonalBoard27} from './carsija27.js'
import {shared} from './graphics.js'
const {sin,cos,PI,min,max}=Math
const tau=PI*2, iron=0x343539,dark=0x202129,chrome=0x918f8c,low=0x545258,marble=0xb6b2ae
const wood=[0x914f30,0x905332,0x955437,0xa5643b,0x8b4a29,0x84462c]
const pick=(arr,n)=>arr[Math.floor(n*arr.length)]
const cube=new T.BoxGeometry(),tube=new Map()
function merge(){
 const pos=[],norm=[],rgb=[],ids=[],courses=[]
 const mtx=new T.Matrix4(),rot=new T.Quaternion(),c=new T.Color(),s=new T.Vector3(),o=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3(),axis=new T.Vector3(0,1,0)
 function add(g,color,x,y,z,w,h,d,a=0,lean=0){
   const base=pos.length/3,q=g.attributes.position,b=g.attributes.normal
   c.setHex(color)
   o.set(x,y,z);s.set(w,h,d)
   if(typeof a==='number'){
     rot.setFromAxisAngle(axis,a)
     if(lean)rot.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),lean))
   }else rot.copy(a)
   mtx.compose(o,rot,s)
   for(let i=0;i<q.count;i++){
     p.fromBufferAttribute(q,i).applyMatrix4(mtx)
     n.fromBufferAttribute(b,i).divide(s).normalize().applyQuaternion(rot)
     pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
     rgb.push(c.r,c.g,c.b)
   }
   const idx=g.index?.array
   if(idx)for(let j=0;j<idx.length;j++)ids.push(base+idx[j])
   else for(let j=0;j<q.count;j++)ids.push(base+j)
 }
 function box(...a){add(cube,...a)}
 // A convex horizontal inlay in the same indexed batch as the furniture.
 function top(color,y,points,tiles){
   const base=pos.length/3
   c.setHex(color)
   for(let i=0;i<points.length;i++){
     const [x,z]=points[i]
     pos.push(x,y,z);norm.push(0,1,0);rgb.push(c.r,c.g,c.b)
     if(tiles)courses.push(tiles[i][0],tiles[i][1])
     else courses.push(.5,.5) // solid plate, no stone joints
   }
   for(let i=1;i<points.length-1;i++)ids.push(base,base+i,base+i+1)
 }
 function cyl(col,x,y,z,r,h,k=8,rt=r,a=0){
   const ratio=Math.round(rt/r*100)/100,id=k+'/'+ratio
   if(!tube.has(id))tube.set(id,new T.CylinderGeometry(ratio,1,1,k))
   add(tube.get(id),col,x,y,z,r,h,r,a)
 }
 function bar(col,x,y,z,u,b,v,w){
   const d=new T.Vector3(u-x,b-y,v-z),l=d.length()
   if(l<.0001)return
   box(col,(x+u)*.5,(y+b)*.5,(z+v)*.5,w,l,w,new T.Quaternion().setFromUnitVectors(axis,d.normalize()))
 }
 function finish(group,mat,shadow=true){
   if(!ids.length)return
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setIndex(ids)
   if(courses.length)g.setAttribute('uv',new T.Float32BufferAttribute(courses,2))
   const m=new T.Mesh(g,mat)
   m.castShadow=shadow;m.receiveShadow=true
   m.position.y=.09;m.updateMatrix();m.matrixAutoUpdate=false
   group.add(m)
 }
 return {box,cyl,bar,finish,add,top}
}
function point(x,z,a){
 const c=cos(a),s=sin(a)
 return (u,d)=>[x+c*u+s*d,z-s*u+c*d]
}
let metal,bronze,lit,stone
function materials(){
 if(metal)return
 metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.13})
 bronze=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.02})
 bronze.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n world=position;')
   s.fragmentShader='varying vec3 world;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 p=world;
   float grain=sin(284.*p.y+sin(dot(p.xz,vec2(3.4,3.8))*4.)*.54);
   float amt=1.-smoothstep(2.,12.,length(cameraPosition-p));
   diffuseColor.rgb*=1.+amt*(.077*grain+.05*sin(p.y*681.+12.*sin(p.z+p.x))); `)
 }
 lit=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,emissive:0xffdfaf})
 stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.05})
 stone.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 paving27;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n paving27=uv;')
   s.fragmentShader='varying vec2 paving27;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 grid=paving27;
    vec2 uv=abs(fract(grid)-.5);
    vec3 h=fract(floor(grid).xyx*.1031);
    h+=dot(h,h.yzx+33.33);
    float fade=1.-smoothstep(.04,.7,length(fwidth(grid)));
    float joint=smoothstep(.419,.5,max(uv.x,uv.y));
    diffuseColor.rgb*=.83+.32*fract((h.x+h.y)*h.z)+.33*joint*fade; `)
 }
}
export function makeQuarter(lo,hi){
 materials()
 let seed=43
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 const g=new T.Group(),metalwork=merge(),glow=merge(),timber=merge(),drains=merge()
 const {cyl,bar,box}=metalwork
 const local=([x,z])=>z>=lo&&z<hi
 for(const [x,z,a] of lamps.filter(local)){
   cyl(iron,x,1.877,z,.068,3.754,9,.04)
   cyl(dark,x,.013,z,.18,.025,12)
   cyl(iron,x,.327,z,.087,.624,9,.072)
   cyl(dark,x,3.635,z,.078,.194,8,.062)
   const pt=point(x,z,a)
   for(let d of [-1,1]){
     let [u,v]=pt(.235*d,0)
     bar(iron,x,3.638,z,u,4.216,v,.032)
   }
   cyl(iron,x,4.204,z,.309,.05,16,.302)
   glow.cyl(0xfff2db,x,4.165,z,.212,.06,12,.273)
   cyl(iron,x,4.254,z,.287,.067,16,.048)
   if(z<139){
     lampDetails27(metalwork,x,z,pt,iron,dark)
     continue
   }
   const [u,v]=pt(.275,0)
   cyl(iron,u,.708,v,.139,.422,12,.164)
   cyl(dark,u,.933,v,.157,.022,12)
   cyl(iron,u,.946,v,.169,.035,12)
   cyl(0x11151a,u,.965,v,.12,.006,12)
   bar(iron,x,.74,z,u,.74,v,.059)
 }
 for(const [x,z] of posts.filter(local)){
   cyl(iron,x,.384,z,.079,.77,8,.069);cyl(chrome,x,.72,z,.073,.03)
   cyl(dark,x,.772,z,.067,.036,8,.034)
   cyl(iron,x,.018,z,.117,.036)
 }
 for(const [x,z,oct,a] of seats.filter(local)){
   const sides=oct?8:4,w=oct?1.524:2.36,d=oct?1.524:1.89,first=z<139
   const plank=()=>pick(wood,rnd())
   if(oct){
     const plinth=first?.388:.296,core=first?1.017:1.255
     cyl(0x857f79,x,plinth/2,z,1.523,plinth,8,1.523,a+PI/8)
     cyl(dark,x,.395,z,core,.39,8,core,a+PI/8)
     cyl(0x443225,x,.782,z,1.035,.421,8,1.035,a+PI/8)
   }else{
     box(marble,x,.19,z,w*2-.1,.38,d*2-.1,a)
     box(0xa8a19b,x,.544,z,w*2-1.03,.392,d*2-1.03,a)
     box(0x493830,x,.75,z,w*2-1.25,.02,d*2-1.25,a)
   }
   for(let j=0;j<sides;j++){
     let b=a+tau*j/sides,pt=point(x,z,b)
     let r=oct?w:j%2?w:d,l=oct?0:j%2?d:w
     let length=rp=>oct?rp*.828-.009:2*(l-r+rp)-.06
     if(!oct&&first){
       // The square seats stop at an exposed stone corner (photo 2).
       const [u,v]=pt(l-.73,r-.73)
       box(marble,u,.817,v,.427,.16,.427,b)
     }
     function edge(col,h,t,depth,th){
        const [u,v]=pt(0,t)
        if(oct&&first)octagonalBoard27(timber,col,u,h,v,length(t),th,depth,b)
        else timber.box(col,u,h,v,!oct&&first?2*(l-(h<.5?.56:.95)):length(t),th,depth,b)
     }
     for(let k=0;k<5;k++)edge(plank(),.428,r-.061-.104*k,.099,.083)
     for(let k=0;k<4;k++)edge(plank(),.521+k*.11,r-.523-k*.01,.083,.101)
     const distance=r-.569,len=length(distance)
     let n=Math.ceil(len/.155)
     if(!oct)n=Math.ceil(len/.192)
     let [u,v]=pt(0,distance)
     box(iron,u,1.204,v,len+.03,.04,.048,b)
     box(iron,u,.919,v,len+.03,.032,.038,b)
     for(let t=0;t<n;t++){
       const [u,v]=pt((t/n-.5)*len,distance)
       box(iron,u,1.012,v,t%4===0?.029:.016,.381,.021,b)
     }
     for(let t=0;t<5;t++){
       const [u,v]=pt((rnd()-.5)*(len-.12),distance-.095-rnd()*.24)
       const h=(oct&&first?.296:.17)+.311*rnd()
       cyl(pick([0x899248,0x849759,0x596b37,0x598152,0x6b8939],rnd()),u,.86+h*.28,v,.051+rnd()*.059,h,5,.011)
       cyl(pick([0xb7a2cf,0xf1d78a,0xbc9caa],rnd()),u,.835+h*.76,v,.039,.087,4,.018)
     }
     if(oct&&first){
       seatBorder27(drains,pt)
       // Keep the inset light above the soil rather than buried inside it.
       const [u,v]=pt(0,distance-.064)
       glow.box(0xffddaf,u,1.001,v,length(distance-.064),.019,.033,b)
     }else{
       const [lightX,lightZ]=pt(0,distance-.118)
       glow.box(0xffddaf,lightX,.961,lightZ,.125,.043,.072,b)
     }
   }
 }
 for(const [x,z,a,col] of terraces.filter(local)){
   const pt=point(x,z,a)
   // Central pole and stitched canvas parasol over a single pedestal table.
   cyl(chrome,x,1.25,z,.027,2.52)
   cyl(dark,x,.059,z,.25,.118)
   cyl(0x353337,x,.69,z,.46,.053,12)
   cyl(0xcdc1aa,x,.725,z,.452,.022,12)
   cyl(col,x,2.346,z,1.631,.518,8,.093,a)
   cyl(col,x,2.027,z,1.629,.129,8,1.629,a)
   cyl(iron,x,2.625,z,.049,.095)
   for(let j=0;j<8;j++){
     let [u,v]=pt(sin(j*PI/4)*1.59,cos(j*PI/4)*1.59)
     bar(0x807566,x,2.48,z,u,2.074,v,.019)
   }
   for(let j=0;j<4;j++){
     let b=a+j*PI/2+(rnd()-.5)*.39,p=point(x,z,b),[u,v]=p(0,.852)
     const seat=point(u,v,b)
     timber.box(0x80543a,u,.431,v,.49,.06,.492,b)
     for(let side of [-1,1])for(let d of [-1,1]){
       let [X,Z]=seat(side*.209,d*.209),h=d===1?.89:.446
       box(iron,X,h*.5,Z,.032,h,.032,b)
     }
     let [X,Z]=seat(0,.215)
     for(let j=0;j<3;j++)timber.box(0x684329,X,.65+.084*j,Z,.47,.073,.043,b)
     let [xx,zz]=p((rnd()-.5)*.47,.252)
     if(rnd()>.45)cyl(0xede7db,xx,.785,zz,.044,.097,8,.056)
   }
 }
 for(const {x,z,w,a,depth,ramp} of steps.filter(q=>local([q.x,q.z]))){
   const pt=point(x,z,a)
   const off=ramp>0?4.21:0, width=w-4.21
   for(let j=0;j<3;j++){
     let d=depth+(2-j)*.317
     const [u,v]=pt(off+width/2,d/2-.041)
     box(0x888482,u,.055+j*.11,v,width,.11,d+.09,a)
     const [U,V]=pt(off+width/2,d)
     box(0xc4beb6,U,.103+j*.11,V,width,.014,.043,a)
     for(let m=1.07;m<width;m+=1.07){
       let [l,n]=pt(off+m,d-(j===2?depth:.317)/2)
       box(0x635f5b,l,.11+j*.11,n,.008,.004,j===2?depth:.317,a)
     }
   }
   const [u,v]=pt(ramp>0?2.105:w-2.105,depth*.5)
   box(0x97918a,u,.145,v,depth,.037,4.224,a+PI/2,Math.atan2(-.33*ramp,4.21))
   for(let m=0;m<21;m++){
     const [l,n]=pt(ramp>0?m*.2:w-m*.2,depth-.032)
     box(0x797573,l,.00783*m,n,.206,.018+.0157*m,.071,a)
   }
 }
 paving27(drains,bands.filter(local))
 cover27(drains,point,local)
 for(const b of cycles.filter(local))bike(metalwork,...b)
 metalwork.finish(g,metal)
 timber.finish(g,bronze)
 glow.finish(g,lit,false)
 drains.finish(g,stone,false)
 g.userData.update=()=>{lit.emissiveIntensity=.39+shared.twilight.value*4}
 return g
}

import {market,flowers,bakery,tables7} from './streets6.js'
// Handplaced pavement features facing the two shop rows. Shared with
// the promenade's two existing materials, including the bicycle mesh.
export function commercialDetails(){
 materials()
 const all=new T.Group(),b=merge(),c=merge()
 const bud=new T.IcosahedronGeometry(1,0),blue=[0x144690,0x225caa,0x174e93]
 const iron=0x35363b,pale=0xe7e2d4
 function pos(t,y,d){
   const [x,z]=flowers(t,d)
   return [x,y,z]
 }
 const box=(color,t,y,d,w,h,l,da=0)=>b.box(color,...pos(t,y,d),w,h,l,flowers.yaw+da)
 for(let i=0;i<3;i++){
   const t=5.12+i*3.31,d=6.82
   b.cyl(iron,...pos(t,1.4,d),.036,2.82,8)
   c.cyl(blue[i],...pos(t,2.558,d),1.726,.454,8,.142,flowers.yaw+.3927)
   c.cyl(blue[i],...pos(t,2.29,d),1.726,.09,8,1.726,flowers.yaw+.3927)
   b.cyl(0xb8b5a7,...pos(t,2.8,d),.078,.123,8)
   for(let j=0;j<8;j++){
     let a=(j+.5)*PI/4
     b.bar(0xbfc3c2,...pos(t,2.644,d),...pos(t+1.66*cos(a),2.266,d+1.66*sin(a)),.018)
   }
   box(0x8d6b4b,t,.788,d,.964,.083,.762)
   box(iron,t,.405,d,.122,.78,.12)
   box(iron,t,.11,d,.528,.1,.54)
   for(const s of [-1,1]){
     const u=t+s*.884
     box(0x48454c,u,.475,d,.56,.16,.665)
     box(0x31313a,u+.25*s,.738,d,.1,.59,.669)
     for(const k of [-1,1]){
       box(iron,u+.217*k,.252,d-.259,.043,.46,.042)
       box(iron,u+.217*k,.252,d+.259,.043,.46,.042)
       box(iron,u,.636,d+k*.319,.554,.144,.053)
     }
     b.cyl(pale,...pos(t+.29*s,.846,d-.172),.092,.015,10)
     b.cyl(pale,...pos(t+.29*s,.896,d-.172),.048,.09,8,.061)
   }
 }
 for(let j=0;j<10;j++){
   const t=3.92+j
   box(0x343237,t,.304,4.91,.975,.503,.447)
   box(0x646466,t,.518,4.91,.982,.061,.49)
   for(let a=0;a<6;a++){
     let u=t-.405+a*.159,fall=.115+.23*(.5+.5*cos(6.5*j+a*1.37))
     const tone=[0x355526,0x48642e,0x415d29,0x627530,0x2e502b],seed=a*7.3+j*13.24
     c.add(bud,tone[j%5],...pos(u,.61,4.91),.205,.146,.226,seed)
     for(let i=0;i<4;i++){
       const t=seed+2.4*i
       c.add(bud,tone[(i+j+a)%5],...pos(u+.082*sin(t),.676+.086*cos(5*t),4.9+.171*cos(t)),.078,.104,.119,t,sin(t))
     }
     c.add(bud,tone[(3*j+a)%5],...pos(u,.615-fall*.47,4.656),.107,.69*fall,.083,seed,.12)
     if(cos(seed)>.03)for(let i=0;i<3;i++)c.add(bud,[0xcc3263,0xe86f8d,0xf6c2ba,0xa71d35][(j+i)%4],...pos(u+.065*cos(2*i),.787+.034*sin(seed+i),4.761+.06*sin(2*i)),.057,.05,.055,seed+i)
   }
 }
 bike(b,...flowers(1.4,6.28),flowers.yaw+.24,0x3454a8)
 // Enamel parking plate and four steel loop stands at the market.
 const [x,z]=market(1.331,7.99),yaw=market.yaw
 b.cyl(0x797873,x,1.424,z,.046,2.85)
 const plate=(col,u,h,f,w,v)=>b.box(col,x-cos(yaw)*u-f*sin(yaw),h,z+sin(yaw)*u-f*cos(yaw),w,v,.034,yaw)
 plate(pale,0,2.48,.048,.66,.736)
 plate(0x2362ae,0,2.48,.084,.613,.684)
 plate(pale,-.1,2.477,.116,.079,.459)
 for(let y of [2.46,2.663])plate(pale,.01,y,.116,.218,.071)
 plate(pale,.122,2.563,.116,.073,.219)
 plate(0x293e83,0,1.9,.055,.643,.31)
 for(let j=0;j<3;j++)plate(pale,0,1.824+.081*j,.081,j===2?.29:.478,.022)
 for(let j=0;j<4;j++){
   const t=34+j*.706
   let v=(u,h)=>{const [X,Z]=market(t,u);return [X,h,Z]}
   b.bar(chrome,...v(5.94,0),...v(5.94,.79),.049)
   b.bar(chrome,...v(5.94,.79),...v(7.02,.79),.049)
   b.bar(chrome,...v(7.02,.79),...v(7.02,0),.049)
 }
 b.finish(all,metal)
 c.finish(all,bronze)
 bud.dispose()
 return all
}

export function streetCafe7(){
 materials()
 const all=new T.Group(),b=merge(),bud=new T.IcosahedronGeometry(1,0)
 const pos=(t,y,d)=>{const [x,z]=bakery(t,d);return [x,y+.112,z]}
 const box=(col,t,y,d,w,h,l,a=0)=>b.box(col,...pos(t,y,d),w,h,l,bakery.yaw+a)
 const cols=[0xf0c222,0x0aa6aa,0xde385d,0xe9b630,0x00acb1,0xe24554]
 for(const [i,t] of tables7.entries()){
   const d=.925
   b.cyl(iron,...pos(t,1.36,d),.032,2.78,7)
   b.cyl(0xfff9ed,...pos(t,2.512,d),1.37,.411,8,.092,bakery.yaw+PI/8)
   b.cyl(0xeee8de,...pos(t,2.23,d),1.37,.155,8,1.37,bakery.yaw+PI/8)
   b.cyl(0x59443c,...pos(t,2.732,d),.078,.108,7)
   for(let j=0;j<8;j++){
     const a=(j+.5)*PI/4
     b.bar(0xbfb6ac,...pos(t,2.66,d),...pos(t+1.338*cos(a),2.27,d+1.338*sin(a)),.014)
   }
   box(0x7a4322,t,.735,d,.76,.073,.626)
   box(iron,t,.358,d,.112,.716,.115)
   box(iron,t,.05,d,.43,.089,.46)
   for(const s of [-1,1]){
     const u=t+s*.721,col=cols[i*2+(s>0?1:0)]
     box(col,u,.45,d,.446,.057,.46)
     for(const k of [-1,1]){
       box(iron,u+.194*s,.46,d+k*.188,.03,.884,.031)
       box(iron,u-.17*s,.217,d+k*.188,.03,.424,.031)
     }
     for(let n=0;n<3;n++)box(col,u+.192*s,.644+n*.106,d,.044,.078,.443)
   }
   box(0x282e33,t,.229,1.463,1.86,.445,.221)
   box(0x57504a,t,.438,1.463,1.93,.061,.255)
   for(let j=0;j<14;j++){
     const u=t+j*.131-.86
     b.add(bud,j%2?0x37662a:0x588537,...pos(u,.537,1.45),.164,.142,.165,j)
     b.add(bud,j%3?0xe7264b:0xff8899,...pos(u,.625+.062*cos(j*9),1.51),.091,.076,.08,j)
   }
 }
 b.finish(all,metal)
 bud.dispose()
 return all
}
