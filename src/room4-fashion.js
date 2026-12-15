import * as T from 'three'
import {room,PI,half,tau,sin,cos,abs,max,floor,sqrt,ink,steel,paper,gold} from './room4-kit.js'

// Coordinates in metres, relative to the left/right wall for side displays.
// Shoe uppers are tapered cross-sections from heel to toe, not pictures.
function fashion(q){
  const {W,X,D,accent,letter,plan,r,pick,mat,oak,dark,brass,led,art,fill,dot,text,gradient,label,logo,info,
    group,block,put,box,panel,cyl,ball,ring,rod,cable,stamp,ao,ledBar,point,shell,fixture,bag,desk,planter,side,rail}=q
  const sport=plan.type==='sport',bags=plan.type==='bags',metro=!sport&&!bags
  const trim=bags?brass:sport?dark:mat(0xc2c3bb,'metal')
  const blue=0x24467c,orange=0xe87031,purple=0x8b4d67,tan=0xc28954,red=0xbc3130
  const hues=sport?[paper,ink,orange,blue,0x206e7a,red,0xb3bdc3]:[0x212027,0xe8d7bd,0x4c302d,0xa74e42,tan,purple,0x90918f]
  const vivid=sport?0xfced47:bags?0xc8a467:accent
  const back=sport?0x34353b:bags?0xdecbbc:0xe8e7e4
  const face=sport?paper:bags?0x302a2a:paper
  const edge=sport?0x252631:bags?0x392f2f:0x53565a
  const white=mat(0xeee9e2,'poly')
  shell({walls:sport?0xd2d0cd:bags?0xeee5db:0xececeb,ceiling:sport?0x2b2c30:0xf1ede5,base:edge,logoPanel:bags?oak:sport?dark:paper,logoY:2.795,logoH:.497})
  point(-.92,2.74,-3.48,2.87,bags?0xffdea8:0xfff1da)
  point(.9,2.55,-D+1.52,2.22)
  const geom={}
  function sections(key,profile){
    if(geom[key])return geom[key]
    const p=[],i=[]
    for(const [x,lo,hi,d] of profile){
      const k=p.length/3
      for(const [u,v] of [[-.82,0],[-1,.31],[-.78,.74],[-.35,1],[.35,1],[.78,.74],[1,.31],[.82,0]]){
        p.push(.001*x,.001*(lo+v*(hi-lo)),.001*u*d)
      }
      if(k)for(let j=0;j<8;j++){
        const a=k+j,b=k+(j+1)%8
        i.push(a-8,a,b,b,b-8,a-8)
      }
    }
    const l=p.length/3-8
    for(let j=1;j<7;j++)i.push(0,j,j+1,l,l+j+1,l+j)
    const g=geom[key]=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i.reverse());g.computeVertexNormals()
    return g
  }
  const sole=sections('sole',[[-146,11,24,19],[-129,0,31,42],[-63,0,26,46],[8,1,22,39],[66,1,20,52],[113,5,24,44],[140,13,29,29],[147,22,32,13]])
  const upper=sections('upper',[[-141,20,54,23],[-129,19,107,41],[-93,18,114,47],[-60,17,84,45],[-27,17,111,41],[18,16,90,44],[54,15,63,51],[103,16,57,46],[133,22,47,27],[144,26,38,10]])
  function sneaker(x,y,z,i,featured=false){
    const color=hues[i%hues.length],contrast=color===paper||color===0xe8d7bd?ink:paper
    const detail=sport?contrast:color===tan?0x754636:0xd6a674
    const a=featured?r(-.48,.45):r(-.26,.22)
    const o=group(x,y,z,a,()=>{
      ao(0,0,0,.47,.211)
      put(sole,i%5===1?0x453128:0xeae8d9,0,0,0)
      put(upper,mat(color,sport?'cloth':'poly'),0,0,0)
      ball(-.078,.103,0,.043,.012,.031,0x231e1e,8,4)
      box(-.123,.103,0,.017,.039,.022,detail).rotation.z=.23
      for(let j=0;j<3;j++){
        const f=j*.023
        box(-.011+f,.109-f*.715,0,.007,.005,.059,contrast).rotation.z=-.565
      }
      for(const t of [-1,1]){
        box(-.042,.056,t*.043,.055,.018,.005,detail).rotation.z=-.41
        box(.003,.05,t*.044,.046,.017,.005,detail).rotation.z=.21
        if(featured){
          cable([[-.142,.022,.014*t],[-.097,.026,.046*t],[0,.021,.039*t],[.069,.019,.051*t],[.133,.024,.032*t]],.002,contrast,12,4)
          for(let j=0;j<3;j++){
            const f=j*.023
            rod([-.011+f,.109-f*.715,0],[-.01+f,.083-f*.58,t*.037],.003,contrast,5)
          }
        }
      }
      if(i%7===2&&!sport){
        cyl(-.085,.14,0,.057,.046,.126,mat(color,'poly'),10).scale.x*=1.14
        cyl(-.085,.204,0,.051,.051,.003,ink,10).scale.x*=1.12
        box(-.087,.137,.052,.078,.012,.007,detail)
        box(-.09,.139,.057,.019,.023,.004,brass)
      }
    })
    o.scale.setScalar(r(.9,1.025))
  }
  function handbag(x,y,z,i){
    const a=hues[i%hues.length],leather=mat(a,'poly'),w=i%2?.302:.261,h=i%2?.196:.223
    group(x,y,z,r(-.21,.21),()=>{
      ao(0,0,0,.486,.214)
      box(0,h*.5,0,w,h,.13,leather,.026)
      box(0,h*.72,.046,w*.994,h*.529,.062,leather,.019)
      for(const j of [-1,1]){
        cable([[-w*.267,h*.95,.041*j],[-w*.22,h+.093,.041*j],[0,h+.115,.033*j],[w*.22,h+.093,.041*j],[w*.267,h*.95,.041*j]],.009,leather,12,5)
        box(.27*w*j,h*.656,.071,.016,h*.625,.017,leather)
        box(.27*w*j,h*.86,.081,.023,.024,.004,brass)
        box(w*.455*j,.009,0,.011,.017,.072,brass)
      }
      box(0,h*.47,.08,.054,.03,.006,brass,.003)
      box(0,h*.47,.084,.026,.014,.002,ink)
      box(0,h*.47,.088,.016,.01,.006,brass)
    })
  }
  function sneakerBox(x,y,z,color,i){
    box(x,y+.053,z,.316,.105,.199,color)
    box(x,y+.102,z,.324,.023,.207,color)
    box(x,y+.089,z+.1,.315,.005,.002,ink)
    stamp(info,x+.092,y+.046,z+.101,.086,.06)
    stamp(logo(),x-.056,y+.053,z+.1015,.16,.032)
  }
  function shelves(w,what,start=0){
    const count=floor(w/.395),delta=(w-.052)/count
    block(0,.208,w,.415);ao(0,0,.294,w*1.4,.792)
    panel(0,1.23,.08,w,2.39,.079,bags?oak:back)
    for(const a of [-1,1])box((w*.5-.025)*a,1.24,.245,.043,2.435,.409,trim)
    box(0,.102,.246,w,.203,.39,face)
    const purse=what==='TORBE',n=purse?4:5
    for(let j=0;j<n;j++){
      const y=.322+j*(purse?.47:.375)
      panel(0,y,.26,w-.046,.033,.348,bags?face:paper)
      box(0,y,.437,w-.048,.031,.011,trim)
      if(j)ledBar(0,y-.027,.409,w-.067)
      for(let i=0;i<count;i++){
        const x=(i-(count-1)/2)*delta,s=i+start+j*3
        if(purse)handbag(x,y+.017,.296,s)
        else if(!j){
          sneakerBox(x,y+.017,.261,edge,s)
          sneakerBox(x,y+.131,.266,sport?blue:bags?0xc8ae91:accent,s)
        }else sneaker(x,y+.017,.28,s)
        if((i+j)%2===0)stamp(info,x+.094,y-.019,.446,.066,.052)
      }
    }
    rail(0,2.319,.206,w,what,accent,letter)
    ledBar(0,2.103,.245,w-.095)
  }
  function bench(x,z,a=0){
    group(x,0,z,a,()=>{
      block(0,0,1.274,.47)
      ao(0,0,0,1.74,.735)
      for(const j of [-1,1]){
        const x=j*.531
        box(x,.024,0,.055,.044,.426,trim)
        for(const k of [-1,1])box(x,.195,k*.188,.055,.369,.042,trim)
      }
      panel(0,.379,0,1.267,.052,.455)
      box(0,.45,0,1.276,.111,.467,mat(bags?0x996e57:sport?blue:0x89212c,'cloth'),.042)
      for(let i=0;i<5;i++)box((i-2)*.241,.503,0,.003,.003,.4,edge)
    })
  }
  function lookingGlass(w){
    block(0,.045,w,.112)
    box(0,1.214,.052,w,2.313,.087,trim)
    box(0,1.214,.098,w-.087,2.24,.009,mat(0x98a6ab,'smoked'))
    // Diffuse highlights in the mirror save an extra pass through the scene.
    stamp(art('gloss',160,320,(c,w,h)=>{
      fill(c,0,0,w,h,gradient(c,0,0,117,h,'#bdbab0','#87969a','#cad0cc','#929992'))
      for(const i of [0,1]){
        c.fillStyle='#ffffff26';c.beginPath();c.moveTo(0,134+59*i);c.lineTo(w,30+i*59)
        c.lineTo(w,50+i*62);c.lineTo(0,154+i*62);c.fill()
      }
    }),0,1.214,.104,w-.092,2.236)
    for(let j of [-1,1])box(j*(w/2-.062),1.214,.11,.018,2.239,.02,led)
  }
  function ballGame(x,y,z,basket){
    group(x,y,z,r(-.3,.3),()=>{
      const R=basket?.12:.11
      ao(0,0,0,.36,.33)
      ball(0,R,0,R,R,R,basket?0xd2672a:paper,16,10)
      for(let i=0;i<3;i++){
        const o=ring(0,R,0,R-.0007,.0023,basket?ink:blue,22,4)
        o.rotation.x=i===0?half:0
        if(i)o.rotation.y=.19+(i-1)*1.29
      }
      if(!basket)for(let i=0;i<5;i++){
        const a=i*tau/5
        cyl(sin(a)*R*.95,R,cos(a)*R*.95,.034,.035,.012,blue,5).rotation.set(half,a,0,'YXZ')
      }
      if(basket)for(let k of [-1,1]){
        const coords=Array.from({length:11},(_,j)=>{
          const a=(j/10-.5)*PI
          const h=sin(a)*.85,dx=(.31+.32*abs(h))
          return [k*dx*R,(1+h)*R,sqrt(max(0,1-dx*dx-h*h))*R]
        })
        cable(coords,.0025,ink,14,4)
      }
    })
  }
  function shirts(w){
    block(0,.281,w,.575);ao(0,0,.228,w*1.42,.866)
    panel(0,1.24,.064,w,2.443,.078,0x454750)
    for(const t of [-1,1])box(t*(w/2-.034),1.238,.12,.055,2.44,.143,dark)
    box(0,.21,.273,w,.422,.489,ink)
    panel(0,.43,.296,w,.041,.51,oak)
    rail(0,2.363,.185,w,'TRENING')
    rod([-w/2,2.12,.207],[w/2,2.12,.207],.019,trim)
    const n=floor(w/.716)
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n-w*.5
      const tint=pick([blue,orange,red,paper]),color=mat(tint,'cloth'),second=tint===paper?blue:paper
      cable([[x-.018,2.105,.207],[x+.029,2.132,.21],[x+.008,2.065,.211],[x,2.035,.211]],.005,steel)
      const shape=new T.Shape()
      shape.moveTo(-.073,.363);shape.quadraticCurveTo(0,.28,.073,.363)
      for(let j=0;j<2;j++){
        let points=[[.226,.319],[.374,.136],[.245,.053],[.211,.114],[.228,-.332],[.156,-.356],[.057,-.344]]
        if(j)points.reverse()
        for(const [x,y] of points)shape.lineTo(j?-x:x,y)
      }
      shape.closePath()
      put(new T.ExtrudeGeometry(shape,{depth:.021,bevelThickness:.011,bevelSize:.007,bevelSegments:2,curveSegments:5}),color,x,1.639,.204)
      cable([[x-.084,2.001,.231],[x,1.939,.246],[x+.084,2.001,.231]],.011,second,9,4)
      for(const j of [-1,1]){
        box(x+j*.302,1.752,.242,.15,.025,.01,second).rotation.z=.58*j
        box(x+j*.192,1.54,.243,.022,.45,.007,second)
      }
      const number=String((i+1)*7).padStart(2,'0')
      const artNo=art('jersey'+second+number,104,111,(c,w,h)=>text(c,number,w/2,h/2,91,second,99,'Arial',900))
      stamp(artNo,x,1.673,.243,.216,.227)
      for(let j=0;j<4;j++){
        const c=j===3?color:mat(pick(hues),'cloth')
        box(x,.488+j*.071,.311,.434,.076,.339,c,.021)
        box(x,.473+j*.071,.483,.351,.006,.006,ink)
      }
      stamp(info,x+.157,.652,.491,.056,.074)
    }
    ledBar(0,2.166,.352,w-.1)
  }
  function hero(x,z){
    const w=sport?2.135:bags?1.748:.975
    const h=sport?.714:bags?.801:.84
    fixture(x,z,w,.81,face,bags?oak:white,h)
    ledBar(x,h-.102,z+.395,w-.105)
    const t=sport?'SPORTSKA OBUĆA':bags?'SHOES   &   BAGS':'OBUĆA'
    stamp(label(t,accent,letter),x,h*.502,z+.389,w*.805,w*.178,0,0,true)
    if(sport){
      for(let j=0;j<2;j++){
        const a=x-.656+j*.421
        panel(a,h+.093,z-.131,.357,.186,.399,dark)
        sneaker(a,h+.188,z-.113,j+2,true)
        sneaker(a,h,z+.218,j,true)
        stamp(info,a+.087,h+.007,z+.303,.074,.086,-1.16)
      }
      for(let j=0;j<3;j++)for(let k=0;k<2;k++)ballGame(x+.183+j*.314,h,z-.15+k*.291,(j+k)%2)
    }else if(bags){
      for(let i=0;i<4;i++){
        const a=x+(i-1.5)*.42
        box(a,h+.057,z-.123,.364,.114,.282,0xe6d7ca,.009)
        handbag(a,h+.114,z-.128,i+2)
        sneaker(a,h,z+.192,i+3,true)
      }
    }else{
      for(let k=0;k<2;k++){
        const a=x-.202+k*.403
        sneakerBox(a,h,z-.11,k?accent:ink,k)
        sneaker(a,h+.117,z-.11,k+3,true)
        sneaker(a,h,z+.169,k+1,true)
      }
    }
  }
  if(sport){
    group(0,0,-D,0,()=>{shirts(3.077)})
    for(let a of [-1,1]){
      group(a*2.526,0,-D,0,()=>shelves(1.861,a<0?'TRČANJE':'FITNES',a+1))
      side(a,-D+2.414,()=>shirts(2.573))
      side(a,-4.046,()=>shelves(2.538,a<0?'MUŠKARCI':'ŽENE',a+2))
      side(a,-1.703,()=>a<0?shelves(1.852,'DECA',4):lookingGlass(1.315))
      box(a*(X-.053),2.784,-D/2,.079,.11,D,accent)
      box(a*(X-.087),2.707,-D/2,.031,.025,D,vivid)
    }
    desk(1.733,-6.958,2.213,.782,accent)
    bench(-1.576,-6.544)
    bench(-2.371,-3.328,half)
    hero(0,-4.197)
  }else if(bags){
    for(let a of [-1,1]){
      group(a*2.184,0,-D,0,()=>shelves(1.82,'TORBE',a+2))
      side(a,-D+2.183,()=>shelves(2.415,a<0?'ŽENSKA OBUĆA':'AKSESOARI',a+2))
      side(a,-3.903,()=>shelves(2.313,a<0?'TORBE':'CIPELE',a+1))
      side(a,-1.551,()=>lookingGlass(1.387))
      box(a*(X-.031),2.771,-D/2,.062,.072,D,brass)
    }
    desk(0,-D+1.794,2.542,.792,accent)
    planter(-1.716,-D+1.682,1.113)
    planter(1.728,-D+1.689,1.052)
    bench(-2.354,-3.493,half)
    bench(2.365,-2.482,-half)
    hero(-.053,-4.164)
  }else{
    for(let a of [-1,1]){
      side(a,-5.283,()=>shelves(1.974,a<0?'ZA NJU':'ZA NJEGA',2+a))
      side(a,-3.081,()=>shelves(1.926,a<0?'CIPELE':'PATIKE',3+a))
      side(a,-1.132,()=>lookingGlass(1.126))
      box(a*(X-.031),2.721,-D/2,.062,.156,D,accent)
    }
    group(0,0,-D,0,()=>shelves(3.271,'TORBE',5))
    desk(0,-D+1.683,2.116,.692,accent)
    bench(-1.127,-1.407,half)
    hero(.027,-4.135)
  }
  return {focus:[0,-3.813],item:plan.item}
}
export const fashionRooms=[
  room('planeta-sport',7.82,9.622,'Planetu Sport',{brand:'Planeta Sport',accent:0x194686,type:'sport',deck:'sport',item:'Lopta'},fashion),
  room('metro-obuca',3.932,8.702,'Metro obuću',{brand:'METRO',accent:0xbb182b,type:'shoes',item:'Patike'},fashion),
  room('opposite',7.335,8.872,'Opposite',{brand:'OPPOSITE',accent:0x272229,type:'bags',deck:'oak',item:'Torba'},fashion)
]

