import * as T from 'three'

// An original shop interior. The family's watchmaking roots and the types of
// jewellery are documented at https://www.zlatarabracailic.com/o-nama/.
// The fixture layout, emblem, pieces and colours are artistic interpretations.
export function goldRoom({scene,block}){
  const {PI,sin,cos,pow,max,min,abs}=Math
  let seed=1937
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function canvas(w,h,paint){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    // getImageData should never force a GPU readback while entering a room.
    paint(c.getContext('2d',{willReadFrequently:true}),w,h)
    const tex=new T.CanvasTexture(c)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    return tex
  }
  function noise(c,w,h,k){
    const p=c.getImageData(0,0,w,h),a=p.data
    for(let i=0;i<a.length;i+=4){
      const n=(rand()-.5)*k*1.45
      a[i]+=n;a[i+1]+=n;a[i+2]+=n
    }
    c.putImageData(p,0,0)
  }
  function fill(c,w,h,color){
    c.fillStyle=color;c.fillRect(0,0,w,h)
  }
  const material=(color,roughness=.57,metalness=0,params={})=>new T.MeshStandardMaterial({color,roughness,metalness,...params})
  const luminous=(color,gain=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(gain)})
  const brass=material(0xd7a157,.34,.64)
  const gold=material(0xffc358,.17,.79,{emissive:0x371903,emissiveIntensity:.26})
  const silver=material(0xe9f0ef,.18,.72)
  const dark=material(0x261d20,.43,.26)
  const black=material(0x16181a,.54)
  const cloth=canvas(128,128,(c,w,h)=>{
    fill(c,w,h,'#faf9f6')
    c.fillStyle='#07000408'
    for(let y=0;y<h;y+=2)c.fillRect(0,y,w,1)
    noise(c,w,h,24)
  })
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(2,2)
  const fabric=color=>material(color,.83,0,{map:cloth})
  const velvet=fabric(0x5e1a31),suede=fabric(0xe4cba3)
  const linen=fabric(0xfff3db),teal=fabric(0x153f4b)
  const ivory=material(0xffecd4,.46)
  const gem=material(0x0c8994,.16,.28,{flatShading:true,emissive:0x002429})
  const ruby=material(0xa61b43,.16,.28,{flatShading:true,emissive:0x2a0007})
  const crystal=material(0xedfcff,.16,.28,{flatShading:true,emissive:0x494642})
  const lit=luminous(0xffdd9b,3.8),glow=luminous(0xffdea1,1.64)
  const blackwood=material(0x3a211c,.51)
  // Quantisation below the noise floor of the stone and wood finishes keeps
  // the trigonometry out of their inner loops.
  const lut=new Float32Array(4096)
  for(let i=0;i<lut.length;i++)lut[i]=sin(i*PI/2048)
  const wave=t=>lut[Math.floor(t*(2048/PI))&4095]
  const walnut=material(0xffffff,.45,0,{map:canvas(256,384,(c,w,h)=>{
    fill(c,w,h,'#683923')
    const p=c.getImageData(0,0,w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x+7*wave(y*.008+x*.029)+2.8*wave(x*.086+y*.021)
      const n=wave(u*.32)+wave(u*.055)*2+wave(u*.67)*.33+wave(u*1.9)*.34+rand()*.35
      const i=(y*w+x)*4,v=n*5+wave(n*3.1)*3+wave(x*.043)*4
      p.data[i]+=v;p.data[i+1]+=v*.63;p.data[i+2]+=v*.44
    }
    c.putImageData(p,0,0)
  })})
  const plaster=material(0xffffff,.86,0,{map:canvas(224,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,s] of [[0,'#a7886d'],[.09,'#ece0ca'],[.53,'#f0e4d4'],[.9,'#d3beaa'],[1,'#8c725c']])g.addColorStop(t,s)
    fill(c,w,h,g);noise(c,w,h,14)
  })})
  const stone=material(0xffffff,.34,.04,{map:canvas(384,384,(c,w,h)=>{
    const p=c.createImageData(w,h)
    const sharp=new Float32Array(4096),soft=new Float32Array(4096)
    for(let i=0;i<4096;i++){
      sharp[i]=26*pow(abs(lut[i]),270)
      soft[i]=9*pow(abs(lut[(i+1024)&4095]),26)
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=x*.0213+y*.0293,b=x*.0573-y*.0613,q=wave(a*.47)+wave(b*.71+PI/2)
      const vein=a+wave(a*.25+b*.66+q*.62)*.55+wave(b*1.9+q*1.77)*.13+wave(b*4)*.06+rand()*.027
      const n=wave(a*.9)*4+q*3+wave(a*4+wave(b*3))*2+(rand()-.5)*8
      const v=n-sharp[Math.floor(vein*(2048/PI))&4095]-soft[Math.floor(vein*(.67*2048/PI))&4095]
      const i=(y*w+x)*4
      p.data[i]=220+v;p.data[i+1]=207+v;p.data[i+2]=188+v;p.data[i+3]=255
    }
    c.putImageData(p,0,0)
  })})
  const glass=new T.MeshStandardMaterial({
    color:0xb2d9db,metalness:.28,roughness:.12,transparent:true,opacity:.105,
    envMapIntensity:1.15,depthWrite:false,side:T.DoubleSide
  })
  const glassEdge=material(0x83a9a6,.25,.3)
  const smoked=material(0x493731,.4,.24)
  const wallLight=material(0xe4d4c5,.72,0,{map:canvas(384,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [t,s] of [[0,'#a8774e'],[.11,'#f8debc'],[.38,'#f0d7bc'],[.85,'#c2a481'],[1,'#835f48']])g.addColorStop(t,s)
    fill(c,w,h,g)
    for(let x of [w*.23,w*.77]){
      const l=c.createRadialGradient(x,.15*h,5,x,.15*h,h*.45)
      l.addColorStop(0,'#fffae7ef');l.addColorStop(1,'#fff4cb00')
      fill(c,w,h,l)
    }
    for(let x of [0,w]){
      const g=c.createLinearGradient(x,0,x?w-58:58,0)
      g.addColorStop(0,'#3110007e');g.addColorStop(1,'#31100000')
      fill(c,w,h,g)
    }
    noise(c,w,h,7)
  }),emissive:0x442708,emissiveIntensity:.22})
  const shadeTex=canvas(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [n,a] of [[0,.86],[.45,.69],[.77,.16],[1,0]])g.addColorStop(n,'rgba(28,10,5,'+a+')')
    fill(c,w,h,g)
  })
  const ao=new T.MeshBasicMaterial({map:shadeTex,transparent:true,opacity:.84,depthWrite:false})
  const wash=new T.MeshBasicMaterial({map:canvas(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [t,a] of [[0,.36],[.17,.21],[.57,.071],[1,0]])g.addColorStop(t,'rgba(255,193,95,'+a+')')
    fill(c,w,h,g)
  }),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry()
  const cache=new Map()
  function geo(key,make){
    if(!cache.has(key))cache.set(key,make())
    return cache.get(key)
  }
  let parent=scene
  function at(x,y,z,a,fn,rx=0){
    const root=new T.Group(),prev=parent
    root.position.set(x,y,z);root.rotation.set(rx,a,0,'YXZ')
    parent.add(root);parent=root;fn();parent=prev
    return root
  }
  function mesh(g,m,x,y,z,w=1,h=1,d=1){
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o)
    return o
  }
  const box=(m,x,y,z,w,h,d)=>mesh(cube,m,x,y,z,w,h,d)
  function panel(m,x,y,z,w,h,angle=0){
    const o=mesh(flat,m,x,y,z,w,h);o.rotation.x=angle
    return o
  }
  function contact(x,y,z,w,d,m=ao){
    return panel(m,x,y+.0015,z,w,d,-PI/2)
  }
  function cyl(m,x,y,z,r,h,n=16){
    return mesh(geo('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z,r,h,r)
  }
  function orb(m,x,y,z,w,h=w,d=w){
    return mesh(geo('orb',()=>new T.SphereGeometry(1,12,8)),m,x,y,z,w,h,d)
  }
  function jewel(m,x,y,z,w,h=w,d=w){
    return mesh(geo('gem',()=>new T.IcosahedronGeometry(1)),m,x,y,z,w,h,d)
  }
  function ring(m,x,y,z,r,t,n=20,ax=0){
    const f=roundRatio(t/r)
    const o=mesh(geo('t'+f+':'+n,()=>new T.TorusGeometry(1,f,5,n)),m,x,y,z,r,r,r)
    o.rotation.x=ax;return o
  }
  function roundRatio(n){return Math.round(n*1000)/1000}
  function wire(m,points,r,segments=16){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return mesh(new T.TubeGeometry(curve,segments,r,4,false),m,0,0,0)
  }
  function frame(m,x,y,z,w,h,t,d){
    for(const k of [-1,1]){
      box(m,x+k*(w-t)/2,y,z,t,h,d)
      box(m,x,y+k*(h-t)/2,z,w-t*2,t,d)
    }
  }
  // Lettering is drawn into a single sign, complete with a gold-leaf edge,
  // hand-drawn gemstone motif and a fabric field that falls into shadow.
  const sign=material(0xffffff,.53,0,{map:canvas(1024,768,(c,w,h)=>{
    const g=c.createRadialGradient(500,224,8,510,280,667)
    g.addColorStop(0,'#743345');g.addColorStop(.68,'#451e28');g.addColorStop(1,'#200e15')
    fill(c,w,h,g);noise(c,w,h,12)
    let leaf=c.createLinearGradient(0,98,0,606)
    for(let [t,col] of [[0,'#fcd081'],[.28,'#fff3c0'],[.45,'#e5b376'],[.56,'#ffdf9a'],[.68,'#fffad4'],[1,'#ca9958']])leaf.addColorStop(t,col)
    c.strokeStyle=c.fillStyle=leaf
    c.shadowColor='#190704';c.shadowBlur=8;c.shadowOffsetY=5
    c.lineWidth=4
    for(const [x,r] of [[478,53],[546,53]]){
      c.beginPath();c.arc(x,210,r,0,PI*2);c.stroke()
    }
    c.beginPath()
    c.moveTo(512,183);c.lineTo(470,129);c.lineTo(488,110);c.lineTo(536,110)
    c.lineTo(554,129);c.closePath();c.moveTo(470,129);c.lineTo(554,129)
    c.moveTo(497,129);c.lineTo(512,110);c.lineTo(527,129);c.lineTo(512,183);c.closePath()
    c.stroke()
    c.textAlign='center'
    c.font='32px Arial';c.fillText('Z L A T A R A',512,342)
    c.font='142px Georgia, "Times New Roman", serif';c.fillText('Braća Ilić',512,492,868)
    c.font='25px Arial';c.fillText('S V I L A J N A C',512,602)
    c.lineWidth=2
    for(const x of [232,654]){c.beginPath();c.moveTo(x,593);c.lineTo(x+138,593);c.stroke()}
  })})
  // The family started as watchmakers. Use an original ivory dial both on
  // the wall clock and on the miniature watch faces in the right-hand case.
  const dial=material(0xffffff,.46,0,{map:canvas(384,384,(c,w,h)=>{
    fill(c,w,h,'#f6e4bc');noise(c,w,h,12)
    c.translate(192,192)
    for(let j=0;j<60;j++){
      c.rotate(PI/30);c.fillStyle='#473020'
      c.fillRect(j%5?-1:-3,-179,j%5?2:6,j%5?7:20)
    }
    c.font='bold 28px Georgia';c.textAlign='center'
    for(let i=1;i<=12;i++)c.fillText(String(i),137*sin(i*PI/6),9-137*cos(i*PI/6))
    c.font='16px Georgia';c.fillText('BRAĆA ILIĆ',0,-54);c.font='14px Arial';c.fillText('1946',0,72)
    for(const [a,len,r,col] of [[-1.003,80,6,'#2b201c'],[1.046,123,4,'#2b201c'],[2.8,131,1,'#992731']]){
      c.save();c.rotate(a);c.fillStyle=col
      c.beginPath();c.moveTo(-r,16);c.lineTo(0,-len);c.lineTo(r,16);c.closePath();c.fill()
      c.restore()
    }
    c.beginPath();c.arc(0,0,7,0,PI*2);c.fillStyle='#805425';c.fill()
  })})
  function clock(x,y,z,r){
    const n=r>.1?52:16
    cyl(dark,x,y,z,r,r*.16,n).rotation.x=PI/2
    mesh(geo('dial'+n,()=>new T.CircleGeometry(1,n)),dial,x,y,z+r*.09,r*.922,r*.922,1)
    ring(gold,x,y,z+r*.108,r*.95,r*.055,n)
    ring(brass,x,y,z+r*.07,r,r*.024,n)
  }

  // Original filigree artwork for the narrow wall next to the street window.
  const print=material(0xffffff,.57,0,{map:canvas(320,928,(c,w,h)=>{
    const g=c.createRadialGradient(183,524,0,150,460,528)
    g.addColorStop(0,'#245c5c');g.addColorStop(.56,'#163943');g.addColorStop(1,'#0e202c')
    fill(c,w,h,g);noise(c,w,h,14)
    const leaf=c.createLinearGradient(50,300,256,610)
    for(const [t,s] of [[0,'#ebca86'],[.37,'#fff6d6'],[.55,'#ce9859'],[.9,'#fff4cb'],[1,'#efc288']])leaf.addColorStop(t,s)
    c.fillStyle=c.strokeStyle=leaf
    c.shadowColor='#06161c';c.shadowOffsetY=6;c.shadowBlur=10
    c.textAlign='center';c.font='48px Georgia,serif'
    c.fillText('Braća Ilić',160,777)
    c.font='16px Arial';c.fillText('K R I V A   Č A R Š I J A   4',160,820)
    c.lineWidth=3
    for(let s of [-1,1]){
      c.beginPath();c.moveTo(160+s*128,0)
      c.bezierCurveTo(160+s*105,131,160+s*57,288,160,361)
      c.stroke()
    }
    c.translate(160,496)
    for(let r of [115,108,46,39]){
      c.beginPath();c.arc(0,0,r,0,PI*2);c.stroke()
    }
    c.beginPath();c.ellipse(0,-128,10,16,0,0,PI*2);c.stroke()
    for(let i=0;i<12;i++){
      c.rotate(PI/6)
      c.beginPath();c.moveTo(0,48)
      c.bezierCurveTo(-41,67,-6,81,0,106);c.bezierCurveTo(6,81,41,67,0,48);c.stroke()
      c.beginPath();c.ellipse(0,72,5,11,0,0,PI*2);c.fill()
      c.beginPath();c.arc(0,121,3,0,PI*2);c.fill()
    }
    c.beginPath();c.arc(0,0,24,0,PI*2);c.fillStyle='#0d8981';c.fill()
    c.beginPath();c.arc(-8,-10,6,0,PI*2);c.fillStyle='#f9ffff';c.fill()
  })})

  // Velvet necklace stands, shaped to taper at the shoulders. The chain
  // follows the surface of the bust instead of passing through the fabric.
  const contour=[[0,0],[.40,.013],[.43,.074],[.48,.34],[.51,.50],[.43,.65],[.235,.78],[.202,.95],[.201,.992],[0,1]]
  const form=new T.LatheGeometry(contour.map(p=>new T.Vector2(...p)),18)
  function radiusAt(h){
    const i=contour.findIndex(p=>p[1]>=h)
    const [a,y]=contour[i-1],[b,z]=contour[i]
    return a+(b-a)*(h-y)/(z-y)
  }
  function necklace(x,y,z,h,fabric,style=0){
    const metal=style===1||style===4?silver:gold
    const stone=[gem,crystal,ruby,crystal,gem][style%5]
    const d=h*.59
    contact(x,y,z,h*1.74,h*.97)
    cyl(brass,x,y+.009,z,h*.394,.018,24).scale.z*=.65
    mesh(form,fabric,x,y+.017,z,h,h,d)
    function chain(drop,r){
      let path=[]
      for(let i=-9;i<=9;i++){
        const t=i/9,v=drop+(.819-drop)*pow(abs(t),1.64)
        const a=radiusAt(v),b=t*.923
        path.push([x+b*a*h,y+.017+h*v,z+Math.sqrt(1-b*b)*a*d+.0036])
      }
      wire(metal,path,r,21)
      return path
    }
    const path=chain(style===2?.29:.345,style===3?.0033:.00235)
    if(style===0||style===4)chain(.506,.0018)
    if(style===3){
      for(const [u,v,w] of path)jewel(ivory,u,v,w,.0065)
    }else{
      const [u,v,w]=path[9]
      const size=h*.050
      ring(metal,u,v-.006,w+.002,.0055,.00185,9)
      const outline=ring(metal,u,v-size*1.69,w+.002,size,.002,12)
      outline.scale.y*=1.27
      jewel(stone,u,v-size*1.69,w+.004,size*.9,size*1.2,size*.58)
      for(let k of [-3,-2,2,3])jewel(metal,...path[9+k],.004)
    }
  }
  function earrings(x,y,z,h,m,st){
    contact(x,y,z,.215,.132)
    box(dark,x,y+.009,z,.128,.018,.079)
    box(brass,x,y+.018,z,.124,.003,.074)
    cyl(brass,x,y+h*.5,z,.0035,h,8)
    box(brass,x,y+h,z,.112,.008,.008)
    for(const s of [-1,1]){
      const u=x+.033*s
      jewel(m,u,y+h,z+.008,.006)
      ring(m,u,y+h-.019,z+.006,.013,.0021,10)
      ring(m,u,y+h-.048,z+.006,.017,.002,12).scale.y*=1.13
      jewel(st,u,y+h-.052,z+.009,.012,.014,.008)
    }
  }
  function bangles(x,y,z,h,m,style){
    contact(x,y,z,.31,.174)
    box(dark,x,y+.012,z,.194,.024,.093)
    cyl(brass,x,y+h*.5,z,.006,h,8)
    cyl(m,x,y+h,z,.032,.249).rotation.z=PI/2
    for(let j=-3;j<=3;j++){
      const u=x+j*.029,metal=j===0||j%3===1?silver:gold
      const t=j%2===0?.003:.005
      ring(metal,u,y+h,z,.034,t,16).rotation.y=PI/2
      if(j%2===0)jewel(style?crystal:gem,u,y+h+.003,z+.036,.006,.008,.006)
    }
  }
  function placard(x,y,z){
    at(x,y+.018,z,0,()=>{
      box(linen,0,0,0,.059,.033,.002)
      box(brass,0,.011,.0013,.05,.0015,.0005)
      for(let i=0;i<3;i++)box(black,0,.004-i*.005,.0013,[.034,.024,.016][i],.0018,.0004)
    },-.415)
  }
  function ringTray(x,y,z,rows,cols,cloth){
    const w=cols*.059+.036,d=rows*.056+.045
    contact(x,y,z,w*1.45,d*1.52)
    box(walnut,x,y+.012,z,w,.024,d)
    box(brass,x,y+.024,z,w+.001,.005,d+.001)
    box(cloth,x,y+.032,z,w-.014,.016,d-.014)
    for(let j=0;j<rows;j++){
      const v=z+(j-(rows-1)*.5)*.056
      box(dark,x,y+.0403,v,w-.041,.001,.002)
      for(let i=0;i<cols;i++){
        const u=x+(i-(cols-1)*.5)*.059
        const metal=(i+j)%4?silver:gold
        const r=.011+rand()*.0028
        ring(j%2?metal:gold,u,y+.047,v,r,.0023,13,-.52)
        if((j+i)%3!==2){
          jewel([crystal,gem,ruby,crystal][(i+j)%4],u,y+.047+r*.9,v-r*.44,.0045,.005,.004)
        }
      }
    }
  }
  function watch(x,y,z,leather){
    contact(x,y,z,.111,.171)
    box(black,x,y+.011,z,.087,.022,.134)
    at(x,y+.062,z,0,()=>{
      box(suede,0,0,0,.061,.102,.043)
      box(leather,0,0,.023,.025,.11,.006)
      for(let s of [-1,1]){
        box(gold,0,s*.023,.028,.028,.005,.007)
        if(leather===silver)for(let q=0;q<4;q++)box(brass,0,s*(.03+q*.0075),.026,.022,.003,.001)
      }
      clock(0,0,.03,.0245)
    },-.69)
  }
  // Dark recessed plinths, double drawer lines and cast brass pulls keep
  // the casework at a scale that reads even when walking up to it.
  function base(w,h,d,front=walnut){
    const n=max(1,Math.round(w/.49)),step=(w-.036)/n
    contact(0,0,d*.62,w*1.72,d*2.2)
    box(dark,0,h*.5,d*.5,w-.028,h,d-.028)
    box(blackwood,0,.075,d-.014,w-.064,.15,.02)
    box(brass,0,.123,d,w-.02,.011,.01)
    box(walnut,0,h-.056,d*.5,w,.095,d)
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*step
      box(front,u,(h+.046)*.5,d-.009,step-.008,h-.223,.035)
      box(front,u,h-.027,d-.003,step-.008,.043,.044)
      box(brass,u,h-.155,d+.021,.113,.016,.034)
    }
    box(brass,0,h+.003,d*.5,w,.009,d+.017)
    box(stone,0,h+.023,d*.5,w+.012,.035,d+.029)
  }
  // Cases have separate raised shelves, light boxes and clear front panes.
  function vitrine(x,w,index,side=false){
    at(x,0,0,0,()=>{
      const h=.818,d=.394,top=2.663
      base(w,h,d)
      box(walnut,0,top*.5,.058,w,top,.115)
      for(let k of [-1,1]){
        box(walnut,k*(w-.051)/2,1.775,d/2,.051,1.84,d)
        box(brass,k*(w-.067)/2,1.763,d+.005,.014,1.8,.019)
        box(blackwood,k*(w-.087)/2,1.762,d-.09,.012,1.78,.177)
      }
      box(walnut,0,top-.053,d*.5,w,.106,d)
      box(brass,0,top-.011,d,w+.006,.016,.026)
      const heights=[.863,1.424,1.981,2.574]
      for(let row=0;row<3;row++){
        const y=heights[row],high=heights[row+1],hh=high-y
        panel(wallLight,0,y+hh/2,.119,w-.079,hh)
        box(suede,0,y+.01,.245,w-.073,.02,.257)
        if(row>0){
          box(brass,0,y-.009,.261,w-.069,.016,.274)
          box(linen,0,y+.002,.257,w-.082,.008,.258)
        }
        box(lit,0,high-.026,.351,w-.116,.013,.02)
        box(brass,0,high-.018,.37,w-.095,.035,.012)
        panel(wash,0,high-.132,.122,w*.94,.46)
        const y0=y+.02,n=w>1.32?4:3,span=(w-.134)/n
        for(let j=0;j<n;j++){
          const u=(j-(n-1)/2)*span,k=index+j+row
          const cloth=[teal,linen,velvet,linen,black][k%5]
          if(row===0&&side&&index%2===0){
            watch(u-.068,y0,.252,blackwood)
            watch(u+.068,y0,.252,silver)
          }else if(row===0&&(j%2||!side)){
            bangles(u,y0,.241,.16,cloth,k%2)
          }else if((row===1&&j===1&&index%2)||(row===0&&j===0)){
            earrings(u-.052,y0,.219,.24,gold,ruby)
            earrings(u+.079,y0,.262,.17,silver,gem)
          }else{
            const lift=(j%2===row%2?.041:0)
            if(lift)box(cloth===linen?suede:linen,u,y0+lift*.5,.251,span*.91,lift,.196)
            necklace(u,y0+lift,.247,min(span*.92,.288),cloth,k%5)
          }
          if((row+j)%2===1)placard(u+.082,y0,.351)
        }
      }
      panel(glass,0,1.72,.384,w-.085,1.712)
      box(brass,0,1.721,.387,.009,1.713,.013)
      box(brass,-.018,1.275,.397,.013,.069,.013)
    })
  }

  // Travertine floor with a double inlay interrupted by the service counter.
  box(blackwood,0,-.035,-2.9,4.6,.054,5.8)
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
    const w=4.6/6,d=5.8/8
    const turn=(i*7+j*17+j*i*3)%4
    const tile=box(stone,(i-2.5)*w,-.011,-(j+.5)*d,(turn%2?d:w)-.003,.022,(turn%2?w:d)-.003)
    tile.rotation.y=turn*PI/2
  }
  for(const span of [1.455,1.509]){
    const w=span===1.455?.012:.028
    for(const k of [-1,1])box(w<.02?brass:smoked,k*span,.001,-2.111,w,.002,3.32)
    box(w<.02?brass:smoked,0,.001,-.451-(1.509-span),span*2,.002,w)
  }
  box(ivory,0,3.254,-2.9,4.6,.068,5.8)
  box(plaster,0,1.61,-5.853,4.62,3.22,.106)
  for(let k of [-1,1])box(plaster,k*2.353,1.61,-2.9,.106,3.22,5.8)
  function soffit(length){
    box(walnut,0,.064,.031,length,.128,.062)
    box(brass,0,.114,.064,length,.011,.007)
    box(blackwood,0,2.958,.117,length,.254,.234)
    box(walnut,0,2.887,.258,length,.117,.541)
    box(brass,0,2.838,.534,length,.022,.017)
    box(lit,0,2.96,.516,length,.022,.028)
    box(glow,0,3.149,.016,length,.073,.032)
  }
  // A pair of lit display cases frames the fluted centre piece.
  at(0,0,-5.8,0,()=>{
    soffit(4.6)
    box(blackwood,0,1.426,.042,4.6,2.852,.084)
    for(let k of [-1,1]){
      vitrine(k*1.62,1.168,k===1?1:2)
      for(let i=0;i<6;i++)box(walnut,k*(.906+i*.021),1.91,.19,.013,1.84,.067)
    }
    box(walnut,0,1.705,.181,1.817,2.208,.132)
    box(dark,0,1.941,.254,1.81,1.446,.053)
    panel(sign,0,1.939,.282,1.764,1.323)
    frame(brass,0,1.94,.288,1.81,1.377,.017,.034)
    frame(brass,0,1.94,.287,1.716,1.283,.004,.008)
    box(lit,0,2.644,.299,1.762,.009,.008)
    base(2.077,.912,.47)
    for(let k of [-1,1]){
      box(blackwood,k*1.032,1.736,.289,.018,2.18,.099)
      box(brass,k*1.032,1.736,.345,.009,2.18,.014)
    }
    // Gift cases and presentation sleeves below the sign.
    for(let j=0;j<6;j++){
      const x=-.784+j*.278
      const h=.064+j%2*.033
      for(let i=0;i<1+(j%3===1);i++){
        const z=.385-i*.021,y=.957+i*h
        box(j%2?velvet:teal,x,y+h*.49,z,.211,h*.95,.134)
        box(brass,x,y+h*.724,z,.215,.004,.138)
        box(j%2?velvet:teal,x,y+h*.868,z,.214,h*.25,.137)
        contact(x,y,z,.301,.2)
      }
    }
  })
  block(0,-5.56,4.6,.48)

  // Left, high displays. Right, a lower watch case and a waiting bench.
  at(-2.3,0,-2.9,PI/2,()=>{
    soffit(5.8)
    for(let j=0;j<3;j++)vitrine(-1.69+j*1.257,1.251,3+j,true)
    for(let u of [-2.359,-1.065,.192,1.483]){
      box(walnut,u,1.419,.123,.076,2.837,.246)
      box(brass,u,1.539,.257,.013,2.595,.02)
    }
    for(let j=0;j<4;j++){
      const x=1.654+j*.284
      box(walnut,x,1.414,.031,.088,2.82,.05)
      box(brass,x+.051,1.414,.034,.005,2.82,.05)
    }
  })
  block(-2.093,-2.469,.414,3.86)
  at(2.3,0,-2.9,-PI/2,()=>{
    soffit(5.8)
    vitrine(-.72,1.519,6,true)
    box(blackwood,.826,1.836,.059,1.45,1.851,.118)
    frame(brass,.826,1.836,.122,1.393,1.792,.016,.016)
    for(let j=0;j<48;j++){
      const x=.166+j*.028
      box(walnut,x,1.837,.131,.017,1.74,.044)
    }
    panel(ao,.826,1.865,.159,1.094,1.12)
    clock(.826,1.922,.21,.367)
    for(let i=0;i<2;i++){
      const x=.456+i*.739
      box(velvet,x,.286,.327,.721,.201,.526)
      box(velvet,x,.416,.335,.715,.075,.534)
      box(brass,x,.379,.336,.715,.008,.535)
      cyl(velvet,x,.416,.598,.037,.715).rotation.z=PI/2
      box(velvet,x,.727,.19,.721,.511,.129)
      box(brass,x,.169,.333,.699,.028,.518)
      for(let j=0;j<9;j++){
        const u=x-.307+j*.077
        const pad=cyl(velvet,u,.685,.247,.045,.436,12)
        pad.scale.z*=.79
      }
      for(let dx of [-.299,.299])for(let z of [.127,.524]){
        cyl(brass,x+dx,.088,z,.019,.176,8)
        contact(x+dx,0,z,.12,.148)
      }
      contact(x,.002,.346,1.25,.984)
    }
    box(brass,.828,.982,.187,1.454,.011,.123)
    panel(print,2.15,1.483,.067,.82,2.322)
    frame(walnut,2.15,1.483,.047,.9,2.415,.026,.075)
    frame(brass,2.15,1.483,.064,.808,2.312,.006,.054)
  })
  block(2.092,-3.62,.416,1.54)
  block(1.987,-2.074,.626,1.478)

  // Centre service counter and the closed return at each end.
  const counterZ=-4.012
  at(0,0,counterZ,0,()=>{
    const w=3.59
    contact(0,0,.12,5.36,1.389)
    contact(0,0,.368,4.436,.367)
    box(blackwood,0,.081,0,w-.117,.164,.598)
    box(dark,0,.021,.3,w-.111,.042,.028)
    for(let i=-2;i<=2;i++)contact(i*.68,.001,.281,1.82,.286)
    box(lit,0,.14,.28,w-.121,.017,.017)
    contact(0,.002,.302,w*1.3,.38,wash)
    box(walnut,0,.389,0,w,.503,.696)
    box(brass,0,.143,0,w+.017,.027,.721)
    for(let j=0;j<85;j++){
      const u=(j-42)*.0417
      box(j%5===0?blackwood:walnut,u,.392,.352,.036,.453,.035)
    }
    for(let k of [-1,1]){
      box(brass,k*(w-.021)/2,.395,.352,.022,.513,.047)
      box(walnut,k*1.853,.49,-.015,.117,.978,.12)
      box(brass,k*1.853,.973,-.015,.117,.018,.135)
      frame(brass,k*1.853,.55,.049,.077,.63,.009,.011)
    }
    box(blackwood,0,.648,0,w+.032,.072,.731)
    box(brass,0,.68,0,w+.039,.019,.746)
    box(linen,0,.71,0,w-.042,.044,.662)
    box(walnut,0,.869,-.343,w,.398,.032)
    for(let j=0;j<5;j++){
      const u=(j-2)*(w-.023)/4
      if(j===0||j===4)box(walnut,u,.851,0,.027,.401,.716)
      box(brass,u,.875,.349,.021,.381,.021)
      box(brass,u,.875,-.341,.014,.383,.036)
    }
    panel(glass,0,.87,.344,w-.033,.373)
    panel(glass,0,1.06,0,w-.008,.7,-PI/2)
    box(glassEdge,0,1.064,.349,w,.009,.008)
    for(let z of [-.35,.35]){
      box(brass,0,1.043,z,w+.021,.029,.029)
      box(lit,0,1.024,z*.894,w-.041,.012,.01)
    }
    for(let x of [-w/2,w/2])box(brass,x,1.045,0,.029,.033,.712)
    // Glass display bays with stepped trays, ring slots and tags.
    for(let i=0;i<4;i++){
      const u=(i-1.5)*.887
      panel(wash,u,.912,-.325,.912,.347)
      contact(u,.732,0,.902,.596)
      if(i===0||i===2){
        for(let j=0;j<3;j++){
          const x=u+(j-1)*.255
          necklace(x,.733,-.134,.249,[teal,velvet,linen][(i+j)%3],i+j)
        }
        for(let j of [-1,1])ringTray(u+j*.187,.733,.179,3,5,i?velvet:teal)
      }else{
        for(let j=0;j<4;j++){
          const x=u+(j-1.5)*.192
          if(i===1)earrings(x,.733,-.117,.203,j%2?silver:gold,[ruby,crystal,gem,crystal][j])
          else watch(x,.733,-.141,j%2?blackwood:silver)
        }
        for(let j=0;j<3;j++)bangles(u+(j-1)*.283,.733,.154,.113,j%2?linen:teal,i===1)
      }
      for(let j=0;j<3;j++)placard(u+(j-1)*.216,.733,.283)
    }
  })
  block(0,counterZ,3.64,.752)
  block(-1.853,counterZ,.117,.166)
  block(1.853,counterZ,.117,.166)

  // A single open presentation box, with the souvenir in its lid.
  const focus=[0,counterZ+.16]
  at(0,1.07,focus[1],0,()=>{
    contact(0,0,0,.665,.38)
    box(walnut,0,.012,0,.473,.022,.302)
    box(brass,0,.024,0,.474,.005,.303)
    box(teal,0,.034,0,.451,.018,.28)
    contact(0,.043,0,.278,.259)
    box(velvet,0,.076,0,.18,.066,.167)
    box(brass,0,.106,0,.183,.008,.169)
    box(linen,0,.112,0,.161,.012,.15)
    box(gold,0,.088,.086,.026,.015,.007)
    at(0,.101,-.075,0,()=>{
      box(velvet,0,.088,0,.185,.179,.028)
      frame(gold,0,.088,.015,.172,.168,.004,.004)
      box(teal,0,.088,.017,.154,.151,.009)
      wire(gold,[[-.06,.159,.024],[-.044,.135,.024],[0,.099,.024],[.044,.135,.024],[.06,.159,.024]],.00155)
      ring(gold,0,.095,.025,.005,.0018,10)
      for(let i=0;i<12;i++){
        const a=i*PI/6
        jewel(crystal,sin(a)*.024,.063+cos(a)*.026,.029,.0039)
      }
      ring(gold,0,.063,.028,.026,.0031,24)
      jewel(gem,0,.063,.033,.019,.021,.012)
      jewel(crystal,-.009,.072,.042,.0026)
    },-.291)
    for(let k of [-1,1]){
      ring(gold,k*.028,.123,.032,.013,.0024,22,-1.216)
      jewel(crystal,k*.028,.129,.019,.0042)
    }
    // A classic jeweller's loupe and a small lint cloth.
    at(.157,.049,.016,.157,()=>{
      box(suede,0,0,0,.091,.007,.118)
      cyl(black,0,.026,0,.026,.047)
      cyl(gold,0,.043,0,.027,.008)
      cyl(silver,0,.051,0,.023,.006)
      cyl(teal,0,.055,0,.017,.004)
    })
  })

  function giftBag(x,z,size,finish){
    at(x,1.069,z,0,()=>{
      const w=.221*size,h=.254*size,d=.09*size
      contact(0,0,0,w*1.66,d*2.1)
      box(finish,0,h/2,0,w,h,d)
      box(dark,0,h+.0006,0,w-.01,.001,d-.01)
      for(const v of [-d*.432,d*.432])wire(brass,[[-w*.24,h,v],[-w*.216,h+.078,v],[0,h+.091,v],[w*.216,h+.078,v],[w*.24,h,v]],.0034)
      for(let k of [-1,1])ring(gold,k*.015,h*.568,d*.5+.002,.024,.0016,19)
      box(brass,0,.026,d*.5+.001,w*.9,.002,.001)
    })
  }
  giftBag(1.109,counterZ-.132,1.24,velvet)
  giftBag(1.372,counterZ+.01,.84,teal)
  // Eucalyptus and cream orchid branches soften the hard edges of the case.
  const green=material(0x5b7850,.79),leafDark=material(0x234337,.79)
  at(-1.391,1.069,counterZ-.014,0,()=>{
    contact(0,0,0,.483,.419)
    const vase=[[0,0],[.078,0],[.105,.026],[.12,.116],[.111,.21],[.066,.256],[.057,.303],[.063,.31]]
    mesh(new T.LatheGeometry(vase.map(a=>new T.Vector2(...a)),28),ivory,0,0,0)
    ring(brass,0,.309,0,.062,.0056,32,PI/2)
    cyl(black,0,.297,0,.058,.003)
    for(let i=0;i<14;i++){
      const a=i*2.39996,r=.108+rand()*.164,h=.235+rand()*.314
      const p=t=>[r*sin(a)*t*t,.267+h*t,r*cos(a)*t*t]
      wire(leafDark,[p(0),p(.34),p(.72),p(1)],.0023,6)
      for(let j=0;j<5;j++){
        const t=.32+.139*j,[x,y,z]=p(t),b=a+(j%2?1.22:-1.22)
        const l=jewel(j%2?leafDark:green,x+.021*sin(b),y+.016,z+.021*cos(b),.018,.047,.007)
        l.rotation.set(.774,b,.287,'YXZ')
      }
      if(i%3===0){
        const [x,y,z]=p(1)
        for(let j=0;j<6;j++){
          const q=PI*j/3
          const o=orb(ivory,x+sin(q)*.029,y+cos(q)*.029,z,.018,.027,.011)
          o.rotation.z=-q
        }
        jewel(gold,x,y,z+.014,.013)
      }
    }
  })

  // Ceiling, warm perimeter cove and brass suspension lights.
  box(walnut,0,3.157,-.28,4.6,.121,.56)
  for(const side of [-1,1]){
    const x=side*1.24
    box(walnut,x,3.174,-2.84,.065,.079,4.91)
    for(let j=0;j<6;j++){
      const z=-.716-j*.831
      cyl(black,x,3.052,z,.077,.161)
      cyl(brass,x,2.982,z,.078,.021)
      cyl(lit,x,2.971,z,.067,.005)
      panel(wash,x,3.213,z,.75,.75,PI/2)
    }
  }
  for(const side of [-1,1]){
    const x=side*.838,z=-3.842
    cyl(brass,x,3.188,z,.112,.064,24)
    ring(brass,x,2.544,z,.31,.017,48,PI/2)
    ring(lit,x,2.526,z,.309,.009,48,PI/2)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3+PI*.17,u=x+.31*sin(a),v=z+.31*cos(a)
      wire(brass,[[u,2.555,v],[x+.066*sin(a),3.17,z+.066*cos(a)]],.004,1)
    }
    cyl(brass,x,2.899,z,.008,.56,10)
    orb(glow,x,2.582,z,.086,.113,.086)
    const light=new T.PointLight(0xffe3b4,3.58,4.16,1.8)
    light.position.set(x,2.376,z+.26);scene.add(light)
  }
  return {focus,item:'Privezak'}
}

