// OŠ Jovan Jovanović Zmaj and the agricultural school complex.
// All walls follow the corrected map footprints. Three cumulative geometry
// ranges per surface, no individual draw calls for windows, tiles or flowers.
import * as T from 'three'
import {data,ground} from './layout.js'
import {tractor27,tractorOffset27} from './cityIndex27.js'
export const schoolKeys13=[397317276,397298367,397308934,684416619]
const PI=Math.PI,{cos,sin,atan2,hypot,floor,max,min}=Math
const B=id=>data.buildings.find(v=>v[0]===id)
const ivory=0xedeae1,chalk=0xf5f5f0,zinc=0x46505a,cap=0x48576a,sill=0xb4b9bb,shadow=0x252731,
  gold=0xe9c874,cream=0xeaddb4,red=0x7f3648,cedar=0x784529,tile=0xb75836
const primary=[0x9aba78,0xaa686a,0xe2c659,0x8eafc9,0xa68596]
const cols=new Map()
function c3(col){
 if(!cols.has(col))cols.set(col,new T.Color(col))
 return cols.get(col)
}
// Two shared repeatable maps, with a diffuse render of treetops, sky and
// half-drawn blinds behind the glass. No photo data or per-frame update.
function surfaceMap(glass){
 const size=256,buf=new Uint8Array(size*size*4)
 let state=67637
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x/size,v=y/size,i=(size*y+x)*4
   state=(Math.imul(1664525,state)+1013904223)>>>0
   const noise=state/4294967296
   let c=219+49*(noise-.5)+1.4*sin(18*PI*u+sin(4*PI*v))+1.5*sin(18*PI*v+sin(8*PI*u))
   if(glass){
     const skyline=.41+.056*sin(u*13)+.027*sin(u*48)+.018*sin(u*80)+noise*.021
     const shade=max(0,min(1,(v-skyline)*46))
     c=67+97*shade+42*v+12*noise+25*sin(u*7+v*3)
     if(u<.09+.025*sin(v*PI)||u>.94-.018*v)c=189+25*sin(365*u)
     if(v>.862)c=103+28*sin(v*255)
     if(v<.11)c*=.71
   }
   buf[i]=buf[i+1]=buf[i+2]=max(0,min(255,c))
   buf[i+3]=255
 }
 const t=new T.DataTexture(buf,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.anisotropy=2;t.needsUpdate=true
 return t
}
const wallMap=surfaceMap(false),glassMap=surfaceMap(true)
function campus(k,x,z,radius){
 const root=new T.Group()
 root.name=k
 root.userData={k,x,z,radius}
 const solid=new T.MeshStandardMaterial({vertexColors:true,map:wallMap,roughness:.89,side:T.DoubleSide})
 const panes=new T.MeshStandardMaterial({vertexColors:true,map:glassMap,metalness:.21,roughness:.21,side:T.DoubleSide,envMapIntensity:.85})
 const sheets=[solid,panes].map(()=>Array.from({length:3},()=>({p:[],c:[],i:[],uv:[]})))
 const push=(l,col,a,b,c,d,shade=1,glass=0,base=1)=>{
   const {p,i,c:colors,uv}=sheets[glass][l],idx=p.length/3,cc=c3(col)
   if(glass){
     const rev=idx%12===4,offset=.082+.073*sin(a[0]*19+a[2]*14)
     const delta=.123+.117*cos(a[1]*29+a[2]*16),crop=.087+.079*sin(a[1]*3+a[0])
     const left=rev?1-offset:offset,right=rev?crop:1-crop
     uv.push(left,delta,right,delta,right,.982,left,.982)
   }else{
     const horiz=Math.abs(a[1]-b[1])+Math.abs(a[1]-c[1])<.042
     const axis=Math.abs(a[0]-b[0])>Math.abs(a[2]-b[2])?0:2
     for(const v of d?[a,b,c,d]:[a,b,c])uv.push(v[horiz?0:axis]*.75,v[horiz?2:1]*.75)
   }
   p.push(...a,...b,...c)
   if(d)p.push(...d)
   for(let f=0;f<(d?4:3);f++){
     const br=shade*(f<2?base:1)
     colors.push(cc.r*br,cc.g*br,cc.b*br)
   }
   i.push(idx,idx+1,idx+2)
   if(d)i.push(idx,idx+2,idx+3)
 }
 function stamp27(key){
   for(const group of sheets)for(const part of group)(part.lots??=[]).push(key,part.p.length)
   for(const obj of root.children)if(obj.userData.owner27==null)obj.userData.owner27=key
 }
 function finish(){
   for(let j=0;j<2;j++){
     let pos=[],colors=[],uv=[],idx=[],stops=[],lots27=[]
     for(const part of sheets[j]){
       const off=pos.length/3
       if(part.lots)for(let i=0;i<part.lots.length;i+=2)lots27.push(part.lots[i],pos.length+part.lots[i+1])
       for(const v of part.p)pos.push(v)
       for(const v of part.c)colors.push(v)
       for(const v of part.uv)uv.push(v)
       for(const v of part.i)idx.push(off+v)
       stops.push(idx.length)
     }
     const geom=new T.BufferGeometry()
     geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     geom.setIndex(idx);geom.userData.stops=stops;geom.userData.lots27=lots27;geom.computeVertexNormals();geom.computeBoundingSphere()
     const mesh=new T.Mesh(geom,[solid,panes][j])
     mesh.name=k+(j?' · stakla':' · krila i parter')
     mesh.receiveShadow=true;mesh.castShadow=!j
     mesh.matrixAutoUpdate=false;root.add(mesh)
   }
   root.matrixAutoUpdate=false
   return root
 }
 function frame(x,y,z,a){
   const ca=cos(a),sa=sin(a),point=(u,v,t)=>[x+u*ca-t*sa,y+v,z+u*sa+t*ca]
   function rect(u,v,t,w,h,col,l=1,g=0,shade=1,base=1){
     const p=u-w/2,q=u+w/2,r=v-h/2,s=v+h/2
     push(l,col,point(p,r,t),point(q,r,t),point(q,s,t),point(p,s,t),shade,g,base)
   }
   function box(u,v,t,w,h,d,col,l=1,shade=1,bottom=false){
     const p=u-w/2,q=u+w/2,r=v-h/2,s=v+h/2,b=t-d/2,f=t+d/2
     const a=point(p,r,b),e=point(q,r,b),c=point(p,s,b),h1=point(q,s,b),
       a1=point(p,r,f),e1=point(q,r,f),c1=point(p,s,f),h2=point(q,s,f)
     push(l,col,a1,e1,h2,c1,shade)
     push(l,col,e,a,c,h1,shade)
     push(l,col,a,a1,c1,c,shade*.91)
     push(l,col,e1,e,h1,h2,shade*.91)
     push(l,col,c1,h2,h1,c,shade*1.03)
     if(bottom)push(l,col,a,e,e1,a1,shade*.63)
   }
   function beam(p,q,d,col,l=2){
     const a=new T.Vector3(...point(...p)),b=new T.Vector3(...point(...q))
     const axis=b.clone().sub(a).normalize()
     const n=new T.Vector3(-sa,0,ca)
     if(Math.abs(n.dot(axis))>.94)n.set(0,1,0)
     n.cross(axis).normalize().multiplyScalar(d*.5)
     const t=axis.clone().cross(n)
     const v=(a,i)=>a.clone().addScaledVector(n,i===0||i===3?1:-1).addScaledVector(t,i<2?1:-1).toArray()
     for(let j=0;j<4;j++)push(l,col,v(a,j),v(a,(j+1)%4),v(b,(j+1)%4),v(b,j))
   }
   // Ridge follows u. Two separate end gables and a deep shadow under the eaves.
   function roof(u,v,t,w,d,rise,col,end=ivory,spacing=.88){
     const lo=u-w/2,hi=u+w/2
     for(const k of [-1,1]){
       const e=t+k*d/2,r=v+rise,shade=k>0?1:.92
       push(0,col,point(lo,v,e),point(hi,v,e),point(hi,r,t),point(lo,r,t),shade)
       rect(u,v-.09,e,w,.19,zinc,0)
       const a=u+k*(w*.5-.28)
       push(0,end,point(a,v,t-d*.5+.2),point(a,v,t+d*.5-.2),point(a,r-.028,t),null,.92)
       for(let x=lo+.22;x<hi-.1;x+=spacing)beam([x,v+.012,e],[x,r+.012,t],.024,col===tile?0x893b25:0x363e4a)
       beam([a+k*.27,v,e],[a+k*.27,r,t],.074,zinc,1)
     }
     box(u,v+rise+.022,t,w,.09,.19,zinc,1)
   }
   function sign(u,v,t,w,h,style,lines){
     box(u,v,t,w,h,.072,style===0?ivory:style===1?cedar:0x334c35,1)
     if(typeof document==='undefined')return
     const canvas=document.createElement('canvas')
     canvas.width=1024;canvas.height=max(128,Math.round(1024*h/w))
     const g=canvas.getContext('2d')
     g.fillStyle=['#e9edf0','#714d35','#426441'][style];g.fillRect(0,0,1024,canvas.height)
     if(style===1){
       g.fillStyle='#5a362b'
       for(let j=0;j<canvas.height;j+=22)g.fillRect(0,j,1024,2)
     }
     if(style===2){
       g.fillStyle='#88a769';g.fillRect(16,16,992,canvas.height-32)
       g.strokeStyle='#e3d9af';g.lineWidth=27
       for(let i=0;i<4;i++){
         g.beginPath();g.moveTo(85+i*202,443);g.lineTo(186+i*238,102);g.stroke()
       }
       g.beginPath();g.moveTo(63,291);g.lineTo(977,209);g.stroke()
       g.fillStyle='#eee8da'
       for(let i=0;i<4;i++)for(let j=0;j<3;j++)g.fillRect(197+i*225-j*16,123+j*107,121-j*11,52)
     }
     const step=style===2?85:canvas.height/(lines.length+.35)
     g.textAlign='center';g.textBaseline='middle'
     lines.forEach((s,i)=>{
       g.font=(i===1?'bold ':'600 ')+Math.round(step*(i===1?.85:.72))+'px Arial'
       g.fillStyle=style===0?'#1b2a45':style===1?'#ffe5a6':'#fff0bd'
       g.fillText(s,512,(i+.71)*step,style===2?560:937)
     })
     const tex=new T.CanvasTexture(canvas)
     tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
     const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
     m.position.set(...point(u,v,t+.039));m.rotation.y=-a;m.updateMatrix();m.matrixAutoUpdate=false;root.add(m)
   }
   return {box,rect,beam,point,roof,sign}
 }
 function edge(id,i){
   const [_,x,z,p]=B(id),a=p[2*i],b=p[2*i+1],u=p[(2*i+2)%p.length]-a,v=p[(2*i+3)%p.length]-b
   return {...frame(a,ground(x,z),b,atan2(v,u)),len:hypot(u,v)}
 }
 function flat(id,height,color,points){
   const [_,x,z,p]=B(id),h=ground(x,z)+height
   const contour=[]
   for(let i=0;i<p.length;i+=2)if(!points||points.includes(i/2))contour.push(new T.Vector2(p[i],p[i+1]))
   const at=i=>[contour[i].x,h,contour[i].y]
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))push(0,color,at(a),at(b),at(c),null)
 }
 function window(f,x,v,w,h,t,seed,agro,storey){
   const {rect,box}=f,n=max(2,Math.round(w/1.09))
   const shade=(seed*19%7)*.045+.82
   rect(x,v-.05,t-.011,w+.21,h+.21,0x64655e,1,0,.63)
   rect(x,v,t,w,h,agro?0xc2b9a1:ivory,0)
   const tone=storey?0x8299a3:0x788d99
   rect(x,v+.01,t+.018,w-.14,h-.16,tone,0,1,shade,.54)
   if(seed%4===0)rect(x-.08,v+h*.27,t+.031,w-.31,h*.33,agro?0xa89a79:0xafb4b1,1)
   for(let i=1;i<n;i++)rect(x-w*.5+w*i/n,v,t+.046,.059,h-.071,agro?0xf0e6cb:chalk,1)
   rect(x,v+h*.27,t+.048,w,.057,agro?0x9e9586:chalk,1)
   box(x,v-h*.5-.016,t+.051,w+.119,.086,.234,sill,2)
   rect(x,v+h*.5-.12,t+.074,w-.16,.096,0x292f36,2)
   if(seed%6===1)rect(x+w*.323,v-.059,t+.042,w*.069,h*.744,0x928978,2)
 }
 function doors(f,x,v,t,w,h,n){
   const {box,rect}=f
   box(x,v+h*.5,t,w+.16,h+.1,.12,shadow,1)
   for(let i=0;i<n;i++){
     const k=x+w*((i+.5)/n-.5),d=w/n
     rect(k,v+h*.5,t+.077,d-.026,h-.027,chalk,1)
     rect(k,v+h*.634,t+.084,d-.15,h*.648,0x8b9ca8,1,1,.96,.58)
     rect(k,v+h*.154,t+.087,d-.16,h*.227,0xc9ccd1,2)
     if(i%2)box(k-d*.373,v+1,t+.11,.053,.34,.061,cedar,2)
   }
 }
 function steps(f,x,v,w,n,h,t){
   const {box,beam}=f
   for(let i=0;i<n;i++)box(x,(n-i)*h-.51+v,t+i*.338,w,1,.355,0xb8b6ad,1)
   for(const side of [-1,1]){
     const j=x+side*(w/2-.15)
     for(let i=0;i<=n-1;i+=2)box(j,v+(n-i)*h+.424,t+i*.338,.045,.913,.045,zinc,2)
     beam([j,v+n*h+.861,t],[j,v+h+.861,t+(n-1)*.338],.061,zinc,1)
   }
 }
 function pavement(x1,z1,x2,z2,w,col){
   const a=atan2(z2-z1,x2-x1),u=sin(a)*w*.5,v=cos(a)*w*.5
   const len=hypot(x2-x1,z2-z1),n=Math.round(len/.592),m=Math.round(w/.397)
   const line=(i,j,h)=>{const x=x1+(x2-x1)*i/n-u*(2*j/m-1),z=z1+(z2-z1)*i/n+v*(2*j/m-1);return [x,ground(x,z)+h,z]}
   push(0,0x807969,line(0,m,.09),line(n,m,.09),line(n,0,.09),line(0,0,.09))
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const h=.117+.0002*sin(z1),rim=j===0||j===m-1
     push(1,rim?0xab9785:col,line(i+.009,j+.013,h),line(i+.991,j+.013,h),line(i+.991,j+.987,h),line(i+.009,j+.987,h),.954+.051*sin(i*318+j*30))
   }
 }
 // Low rosettes with overlapping pointed leaves and varied petal crowns.
 function rosette(f,u,v,t,seed,r,flower){
   const tip=(a,b,y)=>f.point(u+cos(a)*r*b,v+r*y,t+sin(a)*r*b)
   for(let i=0;i<13;i++){
     const a=i*2.4+seed*3.6,h=.82+.47*sin(i*6.74+seed*3)
     const col=[0x57763a,0x789d45,0x597d33,0x446d34,0x9dba51][(i+seed)%5]
     push(i<6?1:2,col,tip(a,0,0),tip(a-.52,.69,h*.66),tip(a,.91+.25*cos(i+seed),h),tip(a+.52,.69,h*.73),1,0,.36)
   }
   if(!flower)return
   const height=.985+.25*cos(seed)
   f.beam([u,v,t],[u,v+r*height,t],.017,0x668937)
   for(let j=0;j<7;j++){
     const a=j*2*PI/7
     push(2,flower,tip(a,0,height),tip(a-.71,.27,height+.12),tip(a,.37,height+.19),tip(a+.71,.29,height+.09),1,0,.72)
   }
 }
 return {root,stamp27,finish,frame,edge,flat,window,doors,steps,pavement,rosette,push}
}

function primarySchool(){
 const id=397317276,[,x,z]=B(id)
 const c=campus('zmaj13',x,z,96),a=.736,g=ground(x,z),site=c.frame(x,g,z,a)
 const {box,roof}=site
 c.flat(id,4.06,cap)
 // One low school foyer between classroom bars and the gymnasium.
 const storeys=[1,1,1,1,2,2,2,2,1,1,3,3,3,2,2,1,3,3,3,2,2,1,1,1]
 for(let i=0;i<storeys.length;i++){
   const f=c.edge(id,i),{rect,box,len}=f,h=[0,4.08,7.69,11.15][storeys[i]]
   const center=len*.5,mid=i===15,blank=[0,5,11,13,17,22].includes(i)
   const side=[21,22,23,0,1].includes(i)
   if(i===12){
     rect(18.82,5.12,0,37.66,12.05,ivory,0)
     rect(54.57,3.395,0,33.86,8.59,ivory,0)
   }else rect(center,h*.5-.45,0,len+.008,h+.9,side?0xc7c4b6:ivory,0,0,1,.75)
   rect(center,.017,.017,len,.98,0x918c83,0)
   if(i===12){box(18.82,11.04,.081,37.7,.212,.24,zinc,0);box(54.57,7.59,.081,33.87,.212,.24,zinc,0)}else box(center,h-.113,.081,len+.03,.212,.24,zinc,0)
   if(mid){
     box(center,4.608,-1.154,len,1.491,2.617,ivory,0)
     box(center,5.426,-1.379,len,.153,3.376,cap,0)
     rect(center,4.635,.184,len*.835,1.025,red,0)
     for(let j=-1;j<=1;j++)c.window(f,center+j*3.11,4.617,2.762,.758,.232,7+j,false,1)
     rect(center,2.3,.03,len-.2,3.45,red,0)
     for(let j=-1;j<=1;j++)c.doors(f,center+j*2.58,.636,.12,2.3,2.62,3)
     box(center,3.45,.92,8.93,.344,1.86,red,0,1,true)
     box(center,3.66,.92,9.03,.094,1.98,zinc,0)
     for(const s of [-1,1])box(center+s*4.09,2.01,.491,.226,2.98,1.17,red,1)
     for(let j=-1;j<=1;j++)box(center+j*2.57,3.257,1.07,.58,.026,.2,cream,2)
     box(center,.234,1,9.5,.8,2.04,0xb9b4a9,0)
     c.steps(f,center-.19,-.01,8.62,5,.129,2.17)
     for(const i of [-1,1])box(center+i*2.018,4.132,1.659,.083,1.143,.083,zinc)
     f.sign(center,4.36,1.755,5.25,1.31,0,['Основна школа','„Јован Јовановић Змај”','Свилајнац'])
     continue
   }
   for(let j=0;j<storeys[i];j++){
     const n=blank?1:max(1,Math.round(len/3.51)),w=len/n
     const windowY=2.41+3.52*j
     for(let q=0;q<n;q++){
       const u=w*(q+.5),width=blank?2.27:min(w*.766,w-.48)
       if(i===12&&(j===2&&u>37.64||Math.abs(u-40.1)<3.29))continue
       if(side){
         if(i===23||i===21||i===22){
           f.rect(u,2.6,.046,w-.1,1.99,0x9d5439,0)
           if(i===23)c.window(f,u,3.29,width,1.04,.089,q+i,false,0)
         }
         continue
       }
       const color=i===16?[0x97afc0,0xe5c557,0x99bf73,0xa46268][Math.min(3,floor(q*4/n))]:i===17||i===13?[0xa1bf72,0xe1c45c,0x9ca5b8][j]:primary[(i+floor(q/2))%primary.length]
       if(!blank||i!==5){
         const tall=i===16||i===14,split=i===12
         if(!split||j>0)rect(u,windowY-.07,.032,blank?3.41:w+.006,3.53,tall&&j===2?0x9d9f9c:color,0)
       }
       if(blank&&i===5)continue
       c.window(f,u,windowY,width,2.202,.071,i*17+q+5*j,false,j)
     }
     if(!side&&j<storeys[i]-1&&i!==16&&i!==14&&!(i===12&&j===1))box(center,windowY+1.69,.03,len,.108,.176,sill,1)
   }
   if(len>5.13)box(.177,h/2,.105,.11,h,.146,zinc,1)
   if(len>25)for(let u=18.52;u<len-1;u+=17.82){const hh=i===12&&u>37.64?7.69:h;box(u,hh/2,.113,.094,hh,.146,zinc,1)}
 }
 // Gabled long wings, narrow connecting galleries and the double-height sports block.
 function bar(u,t,w,d,h,r,turn=false,skin=ivory){
   const p=site.point(u,0,t)
   const b=c.frame(p[0],g,p[2],a+(turn?PI/2:0))
   const span=turn?d:w,depth=turn?w:d
   b.box(0,h*.5,0,span-.452,h,depth-.46,skin,0)
   b.roof(0,h,0,span+.68,depth+.68,r,cap,skin)
 }
 bar(27.31,19.08,15.25,37.65,11.14,1.65,true)
 bar(27.31,-16.665,15.25,33.84,7.69,1.31,true)
 site.box(18.48,3.82,-24.726,3.22,7.64,17.62,ivory,0)
 site.box(18.31,7.689,-24.726,3.629,.143,18.427,cap,0)
 site.box(11.529,4.079,-6.905,15.673,.128,18.404,cap,0)
 bar(-2.37,-20.95,13.52,45.62,11.14,1.43,true)
 bar(-25.56,-6.67,32.61,19.08,7.69,1.27)
 bar(.68,19.31,26.46,25.81,7.69,1.19,true)
 bar(-40.77,6.34,17.49,27.04,6.49,.87,true,0x999994)
 // Rear metal fire stair with projecting landings and paired rails.
 const stairs=c.frame(-285.35,g,451.40,a)
 for(let i=0;i<3;i++){
    const H=i*3.51+.57
    stairs.box(0,H,0,4.81,.134,2.2,zinc)
    for(const j of [-1,1])stairs.box(j*2.21,H+1.51,.84,.11,3.36,.11,zinc,1)
    if(i<2){
      for(let k=0;k<18;k++)stairs.box(-1.92+.223*k,H+.191*k,.21,.24,.088,1.22,sill,2)
      stairs.beam([-2,H+1,.82],[2.04,H+4.57,.82],.089,zinc,1)
    }
 }
 // Side entrance behind the two firs and flag poles.
 const door=c.edge(id,12),u=40.03
 door.box(u-1.26,3.81,.78,6.12,.28,1.61,0x825663,0)
 door.box(u-1.26,3.99,.78,6.25,.095,1.73,cap,0)
 door.box(u-4.24,1.93,1.5,.22,3.86,.22,0x704654,0)
 door.rect(u,2.01,.087,2.92,3.36,0x263138,0)
 c.doors(door,u,.121,.126,2.67,2.39,3)
 c.window(door,u,3.054,2.64,.972,.133,2,false,1)
 door.box(u-2.57,1.9,.12,.78,.39,.046,0x655e51,1)
 c.window(door,u,5.74,2.47,1.89,.096,4,false,1)
 return c.finish()
}

function agSchool(){
 const id=397298367,dom=397308934,[,x,z]=B(id),g=ground(x,z)
 const c=campus('agro13',-219,586,110),a=1.092,axis=c.frame(x,g,z,a)
 for(const [way,count] of [[id,11],[dom,7]]){
   const isDom=way===dom
   const cladding=isDom?0xc5ca9e:gold
   c.flat(way,11.667,0x805546,isDom?null:[0,1,2,5,6,7,8,9,10])
   if(!isDom){
     c.flat(way,4.42,0x738184,[2,3,4,5])
     const [,cx,cz,p]=B(id),u=p[10]-p[4],v=p[11]-p[5]
     const link=c.frame(p[4],ground(cx,cz),p[5],atan2(v,u))
     link.rect(hypot(u,v)*.5,7.922,0,hypot(u,v),7.5,gold,0)
   }
   for(let i=0;i<count;i++){
     const f=c.edge(way,i),{box,rect,len}=f,center=len/2,main=way===id&&i===1
     const light=isDom?0xe9e8d4:0xf6e8ba
     if(!isDom&&i>=2&&i<=4){
       rect(center,2.051,0,len,4.782,gold,0,0,1,.65)
       rect(center,2.827,.03,len,2.783,0x7d9598,0,1,1,.75)
       const n=Math.ceil(len/2.471)
       for(let j=0;j<n;j++){
         const u=(j+.5)*len/n
         rect(u,2.826,.039,len/n-.125,2.721,0x96a198,0,1,.76+.21*sin(j*77),.74)
         box(u,2.788,.055,.051,2.712,.064,sill,1)
         box(u-len/n/2,2.123,.06,.126,4.526,.145,zinc,1)
       }
       for(const height of [1.385,3.514,4.264])box(center,height,.081,len,.101,.139,zinc,0)
       continue
     }
     const h=11.716
     rect(center,h/2-.415,0,len+.007,h+.84,cladding,0,0,1,.73)
     rect(center,.279,.014,len,1.854,isDom?0x7c7564:0xb6a999,0)
     box(center,1.217,.047,len,.137,.129,cream,1)
     box(center,h-.105,.11,len+.115,.175,.331,0x63493f,0)
     rect(center,h-.331,.04,len,.28,0x896446,0)
     const rhythm=max(1,Math.round(len/(main?4.56:isDom?3.4:4.29))),bay=len/rhythm
     for(let j=0;j<rhythm;j++){
       const u=bay*(j+.5)
       if(main&&Math.abs(u-33.8)<3.76)continue
       if(!isDom&&!(j%2))box(bay*j+.122,6.33,.08,.248,10.43,.18,light,1)
       if(bay>3.5)rect(u,.683,.037,bay*.53,.611,0x514e46,1)
       for(let m=0;m<3;m++){
         const H=3.317+m*3.326
         const windowWidth=isDom?bay*.642:bay*.817
         c.window(f,u,H,windowWidth,isDom?1.69:1.733,.064,j*19+m+3*i,true,m)
         if(!isDom){
           rect(u,H-1.08,.033,bay-.19,.29,light,1)
           if((j+2*m+i)%11===3)box(u+.42,H-1.327,.26,.76,.41,.403,0xd6d6c0,2)
         }
       }
     }
     if(main){
       const u=33.8
       rect(u,6.288,.042,6.746,10.367,light,0)
       for(const side of [-1,1])box(u+side*3.224,6.37,.155,.315,10.421,.411,light)
       for(let j=0;j<2;j++){
         c.window(f,u,6.41+j*3.357,5.55,2.196,.105,2,true,1)
         box(u,5.209+j*3.357,.585,6.086,.326,1.27,cream,1,1,true)
         box(u,5.688+j*3.357,1.161,5.95,.605,.125,0xb9a98a,1)
       }
       c.doors(f,u,1.163,.28,4.882,2.83,5)
       box(u,.309,2.19,5.59,1.704,4.594,0x9d9581,0)
       box(u,1.148,2.19,5.725,.083,4.599,0xe5d4b1)
       c.steps(f,u,-.031,5.447,8,.151,4.699)
       for(const s of [-1,1]){
          box(u+s*2.549,2.78,3.9,.241,3.68,.241,cedar)
          f.beam([u+s*2.55,3.44,3.915],[u+s*1.58,4.331,3.915],.145,cedar,1)
       }
       const p=f.point(u,0,2.296)
       const porch=c.frame(p[0],g,p[2],atan2(-56.33,-29.23)+PI/2)
       porch.roof(0,4.414,0,5.19,6.55,1.06,tile,cedar,.257)
       f.sign(u,4.081,4.54,4.977,.537,1,['ПОЉОПРИВРЕДНО-ВЕТЕРИНАРСКА ШКОЛА'])
     }
     if(len>4.41)box(.19,h/2,.199,.111,h,.118,0x736254,1)
   }
   c.stamp27(way)
 }
 // Low weathered metal roofs above the two long elevation runs.
 const mainAxis=c.frame(...axis.point(31.7,0,.984),a)
 mainAxis.roof(0,11.705,0,64.244,20.37,1.421,0x883f39,cream)
 const eastWing=c.frame(-195.203,g,565.384,-1.252)
 eastWing.roof(0,4.445,0,33.854,18.729,1.517,0x768587,cream)
 const westWing=c.frame(-232.795,g,563.847,1.181)
 westWing.roof(0,11.704,0,32.93,23.112,1.752,0x914434,cream)
 c.stamp27(id)
 const domAxis=c.frame(-264.15,ground(-261.66,536.65),535.93,.379)
 domAxis.roof(0,11.72,0,48.34,24.469,3.256,0x984b3e,0xc5ca9e)
 for(let i=-1;i<=1;i++){
   domAxis.box(i*12,14.108,-2.783,.818,2.56,.946,0xb99478)
   domAxis.box(i*12,15.42,-2.783,1.021,.158,1.088,zinc)
 }
 // Historic roofed entrance lodge on the mapped utility footprint.
 c.stamp27(dom)
 const lodge=c.frame(-160.29,ground(-160.29,575.71),575.71,.532)
 lodge.box(0,1.32,0,4.87,2.77,4.32,gold,0)
 lodge.box(0,.185,0,4.98,.439,4.39,0xae9183)
 lodge.roof(0,2.791,0,5.628,5.147,1.045,tile,cream,.22)
 const board=c.frame(-160.29,ground(-160.29,575.71),575.71,.532+PI)
 board.box(.637,1.322,2.307,3.241,2.233,.42,0xc99642)
 board.sign(.637,1.436,2.598,3.161,1.78,1,['ПОЉОПРИВРЕДНО','ВЕТЕРИНАРСКА','ШКОЛА','СА ДОМОМ УЧЕНИКА','СВИЛАЈНАЦ','•','AGRICULTURAL AND VETERINARY SCHOOL'])
 board.rect(-1.582,1.176,2.202,1.192,2.294,cedar)
 board.rect(-1.582,1.54,2.23,1.005,1.012,0x607885,1,1)
 board.rect(-1.582,1.58,2.26,.051,1.01,cedar)
 board.rect(-1.582,1.598,2.27,1.03,.052,cedar)
 board.box(-1.582,.451,2.231,1.16,.779,.113,0x739948)
 board.box(-1.582,.823,2.317,.243,.053,.086,zinc)
 board.box(.68,2.633,2.45,3.407,.178,1.21,tile,1,1,true)
 for(let i=0;i<23;i++)board.beam([-.977+i*.15,2.807,2.02],[-.977+i*.15,2.591,3.02],.097,tile)
 const windowSide=c.frame(-160.29,ground(-160.29,575.71),575.71,.532-PI/2)
 c.window(windowSide,.15,1.674,2.482,1.152,2.47,4,true,0)
 for(let i=0;i<9;i++)windowSide.box(-1.08+i*.31,1.712,2.54,.046,1.13,.051,cedar,2)
 const warden=c.frame(-152.43,ground(-152.43,582.11),582.11,.616+PI)
 for(const i of [-1,1])warden.box(i*1.51,1.17,0,.146,2.63,.151,cedar)
 warden.box(0,1.627,0,3.095,1.489,.12,cedar)
 warden.roof(0,2.452,0,3.673,1.395,.431,tile,cream,.21)
 warden.sign(0,1.654,.082,2.876,1.334,2,['ШКОЛСКО ИМАЊЕ'])

 c.stamp27(684416619)
 // The display tractor rests directly on the lawn. School frames use
 // local +u as the nose, vehicle frames use local -Z.
 const [cx,cz,,,,heading]=tractor27
 const tx=cx-sin(heading)*tractorOffset27,tz=cz-cos(heading)*tractorOffset27
 const tractor=c.frame(tx,ground(tx,tz),tz,1.5*PI-heading)
 const green=0x427650,rubber=0x252629,metal=0xd1c6a6
 tractor.box(0,.65,0,2.312,.284,.612,zinc)
 tractor.box(.478,.992,0,1.377,.54,.644,green)
 tractor.box(1.18,.977,0,.047,.457,.537,zinc)
 tractor.box(.778,1.729,-.193,.082,1.04,.082,shadow)
 tractor.box(-.657,1.022,0,.445,.09,.492,cedar)
 tractor.box(-.862,1.143,0,.073,.247,.493,cedar)
 tractor.beam([-.102,.732,.013],[-.346,1.316,.013],.06,zinc)
 for(const s of [-1,1]){
    tractor.box(-.793,1.53,.58*s,1.139,.067,.403,green)
    for(const [u,r,t] of [[-.768,.592,.612],[.951,.329,.463]]){
       const p=(i,dr)=>[u+cos(i*PI/10)*r*dr,r*1.21+.071+sin(i*PI/10)*r*dr,t*s]
       tractor.box(u,r*1.21+.071,t*s,.162,.162,r*.61,metal)
       for(let i=0;i<20;i++){
          tractor.beam(p(i,1),p(i+1,1),.5*r,rubber,1)
          tractor.beam(p(i,.7),p(i+1,.7),.126*r,metal,1)
          if(i%2===1)tractor.beam(p(i,0),p(i,.74),.099*r,metal,1)
       }
    }
 }
 c.stamp27('tractor')
 for(const [xx,zz,r] of [[-165.23,602.6,1.24],[-156.2,586.1,1.414],[-175.42,597,1.58]]){
    const bed=c.frame(xx,ground(xx,zz),zz,0)
    const rim=i=>[r*cos(i*PI/18),.174,r*sin(i*PI/18)]
    for(let i=0;i<36;i++){
      bed.beam(rim(i),rim(i+1),.113,cream,1)
      const p=rim(i)
      c.rosette(bed,p[0]*.828,.135,p[2]*.828,i,.227+.025*cos(i*7),i%3?0xfcbe35:0xc43c42)
      if(i%2)c.rosette(bed,p[0]*.47,.132,p[2]*.47,i,.292,0xfdda61)
    }
 }
 const pole=c.frame(-175.42,ground(-175.42,597),597,.35)
 pole.box(0,3.245,0,.078,6.521,.078,sill)
 for(let i=0;i<3;i++)pole.box(.854,6.257-.343*i,.019,1.748,.344,.055,[0xb92b39,0x243b67,ivory][i])
 const path=[[-149.09,567.67],[-156.01,579.98],[-167.78,593.98],[-173.99,606.81],[-178.55,609.45]]
 for(let i=1;i<path.length;i++)c.pavement(...path[i-1],...path[i],4.06,0xb9b3a7)
 c.stamp27(null)
 return c.finish()
}

export function createSchools13(){
 const root=new T.Group()
 root.name='Školski kompleksi'
 root.add(primarySchool(),agSchool())
 root.updateMatrixWorld(true)
 return root
}

