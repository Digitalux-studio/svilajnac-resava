// Construction helpers are local to a single Visit. There are no long-lived
// texture caches, animation callbacks, image requests or retained scenes.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const {PI,sin,cos,abs,min,max,floor,ceil,sqrt,round}=Math
export const tau=2*PI,half=PI/2
export const ink=0x222328,steel=0x96999b,paper=0xf7f4e9,gold=0xbd8c48
export const css=n=>'#'+n.toString(16).padStart(6,'0')
export const vec=(...p)=>new T.Vector3(...p)

export function prepare(kit,plan){
  const {scene}=kit,{width:W,depth:D,brand,accent=0xb05129,letter=paper}=plan
  const X=W/2
  let seed=19371
  for(const ch of brand)seed=(Math.imul(31,seed)+ch.charCodeAt(0))|0
  function random(){seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}
  const r=(a,b)=>a+random()*(b-a),pick=a=>a[floor(a.length*random())]
  const caches={geo:new Map(),mats:new Map(),art:new Map()}
  function texture(w,h,draw,repeat=false){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d',{willReadFrequently:true})
    draw(c,w,h)
    const map=new T.CanvasTexture(canvas)
    if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    return map
  }
  function radial(a,b,d){
    return texture(128,128,c=>{
      const f=c.createRadialGradient(64,64,0,64,64,64)
      f.addColorStop(0,a);f.addColorStop(.47,b);f.addColorStop(1,d)
      c.fillStyle=f;c.fillRect(0,0,128,128)
    })
  }
  const shade=new T.MeshBasicMaterial({map:radial('#130c0be7','#180e0b83','#150f0a00'),transparent:true,depthWrite:false,opacity:.77})
  const bloom=new T.MeshBasicMaterial({map:radial('#ffe9bfaa','#ffd0903c','#ffcf8e00'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.65})
  const deck=plan.deck||'tile'
  function grain(c,w,h,wood=false,cloth=false){
    const img=c.createImageData(w,h),d=img.data
    const rows=Array.from({length:h},()=>r(-15,15))
    for(let j=0;j<h;j++){
      const phase=sin(j*.085)
      for(let i=0;i<w;i++){
        const k=4*(j*w+i)
        if(wood){
          const y=j+sin(i*.018+phase)*2.2+cos(i*.05+j*.13)*.63
          const a=12*sin(y*.3)+rows[(h+floor(y))%h]+r(-9,8)+6*sin(y*.048+phase)
          d[k]=215+a;d[k+1]=169+.89*a;d[k+2]=119+.79*a
        }else{
          const v=cloth?211+11*(i%3)+8*(j%3)+r(-28,27):224+r(-12,12)+2*sin(j*.12+sin(i*.052)*2.5)+2*sin(i*.17+phase*3)
          d[k]=v;d[k+1]=v*.992;d[k+2]=v*.978
        }
        d[k+3]=255
      }
    }
    c.putImageData(img,0,0)
  }
  const woodMap=texture(384,384,(c,w,h)=>grain(c,w,h,true),true)
  const wallMap=texture(256,256,grain,true)
  const clothMap=texture(256,256,(c,w,h)=>grain(c,w,h,false,true),true)
  const ground=texture(640,640,(c,w,h)=>{
    c.fillStyle=deck==='oak'?'#b98356':deck==='dark'?'#746e69':deck==='sport'?'#807f7f':'#b8b5ac'
    c.fillRect(0,0,w,h)
    const nx=round(W/(deck==='oak'?.224:.63)),ny=round(D/(deck==='oak'?1.22:.63)),dx=w/nx,dy=h/ny
    for(let i=0;i<nx;i++)for(let j=-1;j<=ny;j++){
      const x=i*dx,y=j*dy+(deck==='oak'&&i%2?dy*.5:0)
      c.fillStyle=random()<.5?'rgba(36,32,28,'+r(.02,.075)+')':'rgba(250,244,232,'+r(.02,.091)+')'
      c.fillRect(x,y,dx,dy);c.lineWidth=.65;c.strokeStyle='#47363362'
      c.strokeRect(x+.5,y+.5,dx-.5,dy-.5)
      if(deck==='oak'){
        for(let k=0;k<14;k++){
          c.fillStyle=pick(['#23100923','#fcdea621'])
          c.fillRect(x+r(1,dx),y,.643,r(12,dy))
        }
      }
    }
    const p=c.getImageData(0,0,w,h),d=p.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const k=(x+y*w)*4
      const edge=min(x,w-x,y,h-y),base=.65+.35*min(1,edge/44)
      const sun=(1-min(1,(h-y)/310))*.22*min(1,abs(abs(x+(h-y)*.44-w*.5)-49)*.115)
      const a=r(-6,6)
      for(let q=0;q<3;q++)d[k+q]=d[k+q]*(base+sun)+a
    }
    c.putImageData(p,0,0)
    if(deck==='sport'){
      c.strokeStyle='#fdfcf687';c.lineWidth=3;c.beginPath();c.arc(w*.5,h*.5,86,0,tau);c.stroke()
      c.fillStyle='#fdfcf66d';c.fillRect(w*.5-1,0,2,h)
    }
  })
  const deckMat=new T.MeshStandardMaterial({map:ground,roughness:.55})
  const finish={
    plain:{roughness:.68},poly:{roughness:.39},metal:{roughness:.35,metalness:.72},
    wood:{roughness:.63,map:woodMap},wall:{roughness:.84,map:wallMap},cloth:{roughness:.96,map:clothMap},
    glass:{roughness:.13,metalness:.09,opacity:.10,depthWrite:false,transparent:true,side:T.DoubleSide},
    smoked:{roughness:.21,metalness:.41},leaf:{side:T.DoubleSide,roughness:.67,vertexColors:true}
  }
  function mat(color,type='plain'){
    if(color?.isMaterial)return color
    const key=type+color
    if(!caches.mats.has(key)){
      const m=type==='lit'?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,...finish[type]})
      if(type==='lit')m.color.multiplyScalar(2.4)
      caches.mats.set(key,m)
    }
    return caches.mats.get(key)
  }
  const dark=mat(ink,'metal'),metal=mat(steel,'metal'),brass=mat(gold,'metal')
  const glass=mat(0xd7f2fc,'glass'),led=mat(0xffeccf,'lit'),oak=mat(0xffffff,'wood')
  // A per-visit atlas carries every label, price rail, poster and screen.
  const A=2048,B=1280
  let ctx,ax=0,ay=0,rowH=0
  const atlas=texture(A,B,c=>{ctx=c})
  const printed=new T.MeshStandardMaterial({map:atlas,alphaTest:.41,roughness:.62,side:T.DoubleSide})
  const backlit=new T.MeshBasicMaterial({map:atlas,alphaTest:.41,side:T.DoubleSide})
  function art(key,w,h,draw){
    if(caches.art.has(key))return caches.art.get(key)
    if(ax+w>A){ax=0;ay+=rowH;rowH=0}
    if(ay+h>B)throw Error('Room art exceeds atlas for '+brand+' · '+key)
    const c=ctx
    c.save();c.translate(ax,ay);c.beginPath();c.rect(0,0,w,h);c.clip();draw(c,w,h);c.restore()
    const uv=[(ax+2)/A,1-(ay+h-2)/B,(ax+w-2)/A,1-(ay+2)/B]
    ax+=w;rowH=max(rowH,h);caches.art.set(key,uv)
    return uv
  }
  const regular='Arial, sans-serif'
  function text(c,s,x,y,sz,col,span,font=regular,weight=700,tracking=0){
    c.font=weight+' '+sz+'px '+font;c.fillStyle=typeof col==='number'?css(col):col
    c.textBaseline='middle';c.textAlign='center';c.letterSpacing=tracking+'px'
    c.fillText(s,x,y,span);c.letterSpacing='0px'
  }
  function fill(c,x,y,w,h,col){c.fillStyle=typeof col==='number'?css(col):col;c.fillRect(x,y,w,h)}
  function dot(c,x,y,s,col){c.beginPath();c.arc(x,y,s,0,tau);c.fillStyle=typeof col==='number'?css(col):col;c.fill()}
  function gradient(c,x,y,xx,yy,...colors){
    const f=c.createLinearGradient(x,y,xx,yy)
    colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),typeof v==='number'?css(v):v))
    return f
  }
  function label(s,bg=accent,fg=letter,font=regular,style=700){
    return art('text'+s+bg+fg,352,72,(c,w,h)=>{
      fill(c,0,0,w,h,bg);text(c,s,w*.5,h*.53,36,fg,w-37,font,style,1)
    })
  }
  function logo(){
    return art('name',768,176,(c,w,h)=>{
      fill(c,0,0,w,h,accent)
      if(brand==='Lidl'){
        dot(c,384,88,83,0xdf2731);dot(c,384,88,78,0xffdd23)
        text(c,'LIDL',384,90,61,0x104f96,136,'Arial',900,2)
      }else if(brand==='Planeta Sport'){
        text(c,'PLANETA',300,89,82,letter,363,'Arial','italic 900',-2)
        text(c,'SPORT',593,89,82,0xfbea57,221,'Arial','italic 900',-2)
        for(let j=0;j<3;j++)fill(c,53,59+22*j,55-9*j,12,0xfbea57)
      }else if(brand==='Alexandar Cosmetics'){
        text(c,'ALEXANDAR',384,68,77,letter,575,'Georgia',400,4)
        text(c,'C O S M E T I C S',384,131,25,letter,440,'Arial',500,3)
      }else if(brand==='mts'){
        text(c,'mts',430,88,122,letter,372,'Arial',800)
        for(const sx of [0,1])for(const sy of [0,1])dot(c,235+40*sx,70+40*sy,17,letter)
      }else{
        const script=brand==='BonBon'||brand==='Tehnomedia'
        const style=script?'Segoe Script, Georgia':brand==='OPPOSITE'?'Segoe UI':'Arial'
        const weight=brand==='OPPOSITE'?400:script?700:900
        text(c,brand,384,92,brand.length<8?106:91,letter,661,style,weight,brand==='OPPOSITE'?6:0)
      }
    })
  }
  const status=art('status',192,144,(c,w,h)=>{
    fill(c,0,0,w,h,'#161e25')
    fill(c,11,10,170,28,'#147272')
    for(let j=0;j<6;j++){
      fill(c,16,49+14*j,r(50,94),5,'#bfc9cf');fill(c,132,49+14*j,r(22,43),5,'#8fc892')
    }
  })
  const info=art('info',128,144,(c,w,h)=>{
    fill(c,0,0,w,h,'#f6f3e9');fill(c,0,0,w,30,accent)
    for(let j=0;j<6;j++)fill(c,9,43+9*j,r(45,103),3,'#727170')
    for(let j=0;j<22;j++)fill(c,12+j*4,104,r(1,3),23,'#222526')
  })
  let target=scene
  function group(x,y,z,angle,create){
    const node=new T.Group(),parent=target
    node.position.set(x,y,z);node.rotation.y=angle;parent.add(node);target=node
    create();target=parent;return node
  }
  function block(x,z,w,d){
    const p=target.localToWorld(vec(x,0,z)),v=target.localToWorld(vec(x+1,0,z)).sub(p)
    kit.block(p.x,p.z,abs(v.x)*w+abs(v.z)*d,abs(v.z)*w+abs(v.x)*d)
  }
  function cached(key,fn){if(!caches.geo.has(key))caches.geo.set(key,fn());return caches.geo.get(key)}
  const cube=new T.BoxGeometry(),square=new T.PlaneGeometry(),up=vec(0,1,0)
  function put(g,m,x,y,z){
    const mesh=new T.Mesh(g,mat(m));mesh.position.set(x,y,z)
    if(m===glass)mesh.renderOrder=2
    if(m===bloom)mesh.renderOrder=3
    target.add(mesh);return mesh
  }
  function box(x,y,z,w,h,d,m,rad=0){
    const g=rad?cached('b'+[w,h,d,rad],()=>new RoundedBoxGeometry(w,h,d,1,rad)):cube
    const o=put(g,m,x,y,z)
    if(!rad)o.scale.set(w,h,d)
    return o
  }
  function panel(x,y,z,w,h,d,m=oak,vertical=false){
    const g=new T.BoxGeometry(w,h,d)
    const uv=g.attributes.uv,du=r(0,.5),dv=r(0,.45)
    for(let i=0;i<24;i++){
      const a=uv.getX(i)*(i<8?d:w),b=uv.getY(i)*(i>=8&&i<16?d:h)
      uv.setXY(i,du+(vertical?b:a)*.68,dv+(vertical?a:b)*1.33)
    }
    return put(g,m,x,y,z)
  }
  function cyl(x,y,z,rt,rb,h,m,n=12){
    const ratio=rt/rb
    const g=cached('c'+[ratio,n],()=>new T.CylinderGeometry(ratio,1,1,n))
    const o=put(g,m,x,y,z);o.scale.set(rb,h,rb);return o
  }
  function ball(x,y,z,rx,ry,rz,m,n=10,rows=6){
    const g=cached('s'+[n,rows],()=>new T.SphereGeometry(1,n,rows))
    const o=put(g,m,x,y,z);o.scale.set(rx,ry,rz);return o
  }
  function ring(x,y,z,rad,tube,m,n=18,rows=5){
    const g=cached('t'+[rad,tube,n,rows],()=>new T.TorusGeometry(rad,tube,rows,n))
    const o=put(g,m,x,y,z);o.rotation.x=half;return o
  }
  function rod(a,b,radius,m,n=7){
    const p=vec(...a),q=vec(...b),mid=p.clone().lerp(q,.5),v=q.sub(p)
    const o=cyl(mid.x,mid.y,mid.z,radius,radius,v.length(),m,n)
    o.quaternion.setFromUnitVectors(up,v.normalize());return o
  }
  function cable(points,radius,m,n=13,rows=5){
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    return put(new T.TubeGeometry(path,n,radius,rows,false),m,0,0,0)
  }
  function plane(x,y,z,w,h,m,rx=0,ry=0){
    const o=put(square,m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rx,ry,0,'YXZ');return o
  }
  function uvRect(g,src){
    if(!Array.isArray(src)||src.length!==4)throw Error('Invalid room art in '+brand)
    const [u,v,p,q]=src,uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,u+(p-u)*uv.getX(i),v+(q-v)*uv.getY(i))
    return g
  }
  function stamp(src,x,y,z,w,h,rx=0,ry=0,emit=false){
    const g=cached('p'+src,()=>uvRect(new T.PlaneGeometry(),src))
    const o=put(g,emit?backlit:printed,x,y,z)
    o.scale.set(w,h,1);o.rotation.set(rx,ry,0,'YXZ');return o
  }
  function wrap(src,x,y,z,rad,h,n=12){
    const g=cached('r'+src+'/'+n,()=>uvRect(new T.CylinderGeometry(1,1,1,n,1,true),src))
    const o=put(g,printed,x,y,z);o.scale.set(rad,h,rad);return o
  }
  function ao(x,y,z,w,d,a=0){return plane(x,y+.0017,z,w,d,shade,-half,a)}
  function halo(x,y,z,w,h,ry=0){return plane(x,y,z,w,h,bloom,0,ry)}
  function ledBar(x,y,z,w,m=led){
    box(x,y,z,w,.013,.017,m);halo(x,y,z+.011,w,.107)
  }
  function point(x,y,z,amount=2.18,col=0xffe1b7,range=5.1){
    const o=new T.PointLight(col,amount,range,1.72)
    o.position.set(x,y,z);target.add(o)
  }
  function shell({walls=0xf6f2e9,ceiling=0xf1efe9,roof='track',base=ink,logoY=2.59,logoW=min(3.35,W*.61),logoX=0,logoD=.075,logoH=.636,logoPanel=0,frontMat=true}={}){
    plane(0,0,-D*.5,W,D,deckMat,-half)
    box(0,3.26,-D*.5,W+.12,.08,D+.08,ceiling)
    panel(0,1.61,-D-.055,W+.08,3.22,.11,mat(walls,'wall'))
    box(0,.069,-D+.023,W,.138,.046,base)
    for(const j of [-1,1]){
      panel(j*(X+.05),1.61,-D*.5,.1,3.22,D,mat(walls,'wall'))
      box(j*(X-.024),.069,-D*.5,.048,.138,D,base)
      box(j*(X-.037),3.126,-D*.5,.074,.177,D,ceiling)
      ao(j*(X-.061),0,-D*.5,.445,D*1.46)
    }
    ao(0,0,-D+.052,W*1.58,.44)
    if(logoPanel){
      panel(logoX,logoY,-D+logoD*.5,logoW+.594,logoH+.327,logoD,logoPanel)
    }
    box(logoX,logoY,-D+logoD,logoW+.035,logoH+.03,.068,mat(accent,'poly'),.023)
    stamp(logo(),logoX,logoY,-D+logoD+.035,logoW,logoH,0,0,true)
    ledBar(logoX,logoY-logoH*.5-.017,-D+logoD+.02,logoW*.927)
    if(frontMat){
      box(0,.009,-.654,1.861,.018,.886,rubber)
      box(0,.02,-.654,1.82,.005,.845,mat(0x534d49,'cloth'))
      for(let j=0;j<20;j++)box(0,.024,-.269-j*.04,1.801,.001,.008,0x282629)
    }
    if(roof==='grid'){
      const n=round(W/.68),q=round(D/.682),dx=W/n,dz=D/q
      for(let j=0;j<=n;j++)box(-X+j*dx,3.211,-D*.5,.014,.012,D,0xa7a39d)
      for(let j=0;j<=q;j++)box(0,3.211,-j*dz,W,.012,.014,0xaaa9a2)
      for(let i=1;i<n;i+=3)for(let j=1;j<q;j+=3){
        const x=-X+(i+.5)*dx,z=-(j+.5)*dz
        box(x,3.198,z,dx*.98,.018,dz*.98,steel)
        box(x,3.187,z,dx*.927,.006,dz*.927,mat(0xfffcec,'lit'))
      }
      box(0,3.168,-1.38,.66,.067,.66,0xd1d1ca)
      for(let i=0;i<16;i++)box(0,3.132,-1.601+.03*i,.532,.011,.011,0x696864)
    }else{
      for(const j of [-1,1]){
        const x=j*(X-.933)
        box(x,3.159,-D*.5,.077,.066,D-.18,dark)
        const n=ceil(D/1.24)
        for(let i=0;i<n;i++){
          const z=-(i+.5)*D/n
          cyl(x,3.091,z,.013,.014,.097,dark)
          cyl(x,2.993,z,.064,.071,.142,dark)
          cyl(x,2.922,z,.061,.061,.006,led)
          halo(x,2.923,z+.06,.221,.232)
        }
      }
      for(let j=0;j<3;j++){
        const z=-1.24-(D-2.48)*j*.5
        box(0,3.132,z,W-.14,.051,.062,dark)
        box(0,3.096,z,W*.523,.021,.048,led)
      }
    }
  }
  function fixture(x,z,w,d,painted=paper,topColor=oak,h=.846){
    group(x,0,z,0,()=>{
      block(0,0,w,d);ao(0,0,0,w*1.49,d*1.58)
      for(const side of [-1,1])ao(0,.001,side*d*.475,w*1.27,d*.47)
      box(0,.067,0,w-.103,.134,d-.113,dark)
      box(0,h*.5+.037,0,w-.043,h-.136,d-.041,painted,.022)
      panel(0,h-.025,0,w,.05,d,topColor)
      box(0,h-.08,d*.5-.013,w-.069,.014,.011,steel)
    })
  }
  function till(x,y,z,side=1){
    group(x,y,z,0,()=>{
      ao(0,0,0,.55,.34)
      box(0,.014,0,.238,.028,.178,ink,.009)
      cyl(0,.13,0,.031,.034,.223,dark)
      box(0,.28,-.016,.401,.261,.051,mat(ink,'poly'),.012).rotation.x=-.098
      box(0,.272,.021,.219,.068,.025,dark)
      for(let j=0;j<7;j++)box(-.064+j*.021,.272,.036,.013,.013,.006,steel)
      stamp(status,0,.28,-.044,.374,.229,.098,PI,true)
      box(side*.306,.071,.042,.162,.132,.179,ink,.011)
      box(side*.306,.121,.134,.123,.012,.005,0x060707)
      box(side*.306,.141,.151,.084,.048,.006,paper).rotation.x=-.52
      box(-side*.219,.044,.156,.131,.077,.185,ink,.01).rotation.x=-.72
      stamp(status,-side*.219,.095,.195,.103,.12,-.72)
      cable([[0,.265,.011],[.011,.153,.065],[.042,.047,.038],[side*.12,.01,-.113]],.004,ink)
    })
  }
  function bag(x,y,z,w=.22,h=.28,col=paper){
    ao(x,y,z,w*1.56,w*.953)
    box(x,y+h/2,z,w,h,w*.54,col,.006)
    box(x,y+h+.001,z,w-.016,.003,w*.49,mat(0x74624e))
    for(const a of [-1,1])cable([[x-w*.25,y+h,z+a*w*.16],[x-w*.19,y+h+.067,z+a*w*.16],
      [x+w*.19,y+h+.067,z+a*w*.16],[x+w*.25,y+h,z+a*w*.16]],.004,col,9,4)
    stamp(logo(),x,y+h*.53,z+w*.279,w*.88,w*.227)
  }
  function desk(x,z,w=2.09,d=.741,col=accent,h=.959){
    fixture(x,z,w,d,col,oak,h)
    ledBar(x,h-.114,z+d*.5-.006,w*.915)
    stamp(logo(),x,h*.514,z+d*.5-.017,w*.72,min(.35,w*.157),0,0,true)
    till(x+w*.182,h,z-.054)
    bag(x-w*.245,h,z+.008,.232,.269)
    for(let j=0;j<3;j++)box(x-w*.402,h+.004+j*.007,z,.194,.006,.256,paper).rotation.y=r(-.12,.12)
  }
  function chair(x,z,c,angle=0){
    group(x,0,z,angle,()=>{
      block(0,0,.462,.46);ao(0,0,0,.729,.726)
      for(let a of [-1,1])for(let b of [-1,1])rod([a*.19,.015,b*.187],[a*.14,.427,b*.147],.017,dark)
      box(0,.458,0,.456,.092,.433,mat(c,'cloth'),.033)
      for(let j of [-1,1])rod([j*.163,.446,-.155],[j*.172,.748,-.216],.018,dark)
      box(0,.718,-.198,.446,.226,.078,mat(c,'cloth'),.036).rotation.x=-.143
    })
  }
  function planter(x,z,s=1,c=0x6e6156){
    const root=group(x,0,z,0,()=>{
      ao(0,0,0,.79,.81)
      cyl(0,.234,0,.192,.137,.445,mat(c,'wall'),18)
      cyl(0,.46,0,.178,.177,.01,0x433524)
      ring(0,.456,0,.191,.011,mat(c),20,5)
      const pos=[],tint=[],faces=[],green=new T.Color()
      for(let j=0;j<56;j++){
        const a=j*2.402,edge=.15+r(.04,.17),h=r(.71,1.46)
        const u=cos(a),v=sin(a),w=r(.041,.086),tx=edge*u,tz=edge*v
        if(j%3===0)rod([0,.455,0],[tx*.64,h-.162,tz*.64],.0034,0x657137,4)
        const base=pos.length/3
        pos.push(tx*.23,.476,tz*.23,tx-w*v,h-.184,tz+w*u,tx*1.182,h,tz*1.182,tx+w*v,h-.17,tz-w*u,tx*.886,h-.222,tz*.886)
        green.set(pick([0x538036,0x486333,0x28462d,0x608348,0x375732]))
        for(const k of [.55,.91,1.18,.72,1.047])tint.push(green.r*k,green.g*k,green.b*k)
        for(let i=0;i<4;i++)faces.push(base+i,base+(i+1)%4,base+4)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      g.setIndex(faces);g.computeVertexNormals();put(g,mat(0xffffff,'leaf'),0,0,0)
    })
    root.scale.setScalar(s);block(x,z,.39*s,.39*s)
  }
  function side(sign,z,fn,offset=0){return group(sign*(X-offset),0,z,-sign*half,fn)}
  function rail(x,y,z,w,txt,col=accent,fg=letter){
    box(x,y,z,w,.279,.056,col)
    stamp(label(txt,col,fg),x,y,z+.029,min(w-.078,1.325),.248,0,0,true)
    ledBar(x,y-.148,z+.009,w-.055)
  }
  const rubber=mat(0x201f20,'plain')
  return {W,D,X,brand,accent,letter,plan,r,pick,random,mat,oak,dark,metal,brass,glass,led,rubber,
    art,fill,dot,text,gradient,label,logo,info,status,group,block,put,box,panel,cyl,ball,ring,rod,cable,
    plane,stamp,wrap,ao,halo,ledBar,point,shell,fixture,till,bag,desk,chair,planter,side,rail}
}

export function room(id,width,depth,what,plan,build){
  return [id,[width,depth,kit=>build(prepare(kit,{...plan,width,depth})),what]]
}

