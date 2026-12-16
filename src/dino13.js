import * as T from 'three'
import {createDino} from './landmarks.js'
import {ground} from './layout.js'
import traces from './dino13.json'
import {origin13,exhibits13} from './dinoSolids13.js'

const {sin,cos,PI,atan2,hypot}=Math, tau=PI*2
const vec=(...args)=>new T.Vector3(...args)
const scale=(hex,m)=>new T.Color(hex).multiplyScalar(m)
// All solid detail is sorted into three ranges. Distant views omit the
// expensive individual fronds, paving seams, teeth, spots, screws and eyes.
export function createDino13(){
 const parent=new T.Group(),root=new T.Group()
 const [x0,z0,a]=origin13
 root.position.set(x0,ground(x0,z0),z0);root.rotation.y=a
 parent.add(root);parent.name='Dinosville · izložba na otvorenom'
 let seed=633123
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 let surfaceType=0
 const chunks=[0,1,2].map(()=>({pos:[],idx:[],nor:[],col:[],type:[]}))
 let tier=0,frame=new T.Matrix4()
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,11,7),stone=new T.DodecahedronGeometry(1),bud=new T.IcosahedronGeometry(1)
 const small=new T.SphereGeometry(1,7,4),micro=new T.SphereGeometry(1,6,3),slim=new T.CylinderGeometry(1,1,1,5,1,true)
 const cyl=new T.CylinderGeometry(1,1,1,7),cone=new T.CylinderGeometry(.02,1,1,7)
 const M=new T.Matrix4(),Q=new T.Quaternion(),normal=new T.Matrix3(),v=vec(),n=vec(),up=vec(0,1,0)
 const cocoa=0x372920
 function put(shape,col,x,y,z,w=1,h=1,d=1,p=0,b=0,t=0){
    if(p instanceof T.Quaternion)Q.copy(p)
    else Q.setFromEuler(new T.Euler(p,b,t,'YXZ'))
    M.compose(v.set(x,y,z),Q,n.set(w,h,d)).premultiply(frame)
    normal.getNormalMatrix(M)
    const {pos,idx,nor,col:rgb,type}=chunks[tier],base=pos.length/3,c=col.isColor?col:new T.Color(col)
    const {position:A,normal:N,tint}=shape.attributes
    for(let i=0;i<A.count;i++){
      v.fromBufferAttribute(A,i).applyMatrix4(M)
      n.fromBufferAttribute(N,i).applyNormalMatrix(normal)
      const light=(.83+.17*n.y)*(.94+rand()*.11)
      type.push(shape===stone?1:surfaceType)
      pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);rgb.push((tint?tint.getX(i):c.r)*light,(tint?tint.getY(i):c.g)*light,(tint?tint.getZ(i):c.b)*light)
    }
    if(shape.index)for(let i of shape.index.array)idx.push(base+i)
    else for(let i=0;i<A.count;i++)idx.push(base+i)
 }
 const box=(...p)=>put(cube,...p),oval=(...p)=>put(p[4]<.14?micro:p[4]<.49?small:ball,...p),rock=(...p)=>put(stone,...p)
 function link(c,p,q,r,tip=false){
   const v1=vec(...p),v2=vec(...q),m=v1.clone().lerp(v2,.5)
   put(tip?cone:r<.08?slim:cyl,c,m.x,m.y,m.z,r,v1.distanceTo(v2),r,new T.Quaternion().setFromUnitVectors(up,v2.sub(v1).normalize()))
 }
 function patch(c,x,y,z,w,d,yaw=0){oval(c,x,y,z,w,.018,d,0,yaw)}
 // Blend the torso, neck and skull along a smooth centreline. The
 // cross-section rotates with the tangent and carries the belly pigment.
 function carve(points,base,belly,sections=21,steps=14,wrinkle=.04){
   const spine=new T.CatmullRomCurve3(points.map(([x,y,z])=>vec(x,y,z)),false,'catmullrom',.47)
   const shape=new T.BufferGeometry(),pos=[],tint=[],idx=[]
   const dark=new T.Color(base),pale=new T.Color(belly)
   for(let j=0;j<=sections;j++){
      const f=j/sections,m=spine.getPoint(f),axis=spine.getTangent(f)
      const v=vec(-axis.y,axis.x,0).normalize(),w=vec().crossVectors(axis,v).normalize()
      const n=f*(points.length-1),k=Math.min(points.length-2,Math.floor(n)),u=n-k
      const r=c=>points[k][c]*(1-u)+points[k+1][c]*u
      const a=r(3),b=r(4)
      for(let i=0;i<steps;i++){
        const t=i*tau/steps,s=sin(t),c=cos(t)
        const rib=sin(48*f+3*c),d=1+wrinkle*rib*.65
        const p=m.clone().addScaledVector(v,c*a*d).addScaledVector(w,s*b*d)
        const stripe=.18*sin(33*f+3*c+1.2*s)*Math.max(0,c+.42)
        const col=dark.clone().lerp(pale,Math.max(0,Math.min(1,.11-.92*c)))
               .multiplyScalar(.91+stripe+rib*.049)
        pos.push(p.x,p.y,p.z);tint.push(col.r,col.g,col.b)
        if(j){
          const h=(j-1)*steps+i,q=(j-1)*steps+(i+1)%steps
          idx.push(h,q,h+steps,h+steps,q,q+steps)
        }
      }
   }
   shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   shape.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
   shape.setIndex(idx);shape.computeVertexNormals();put(shape,0xffffff,0,0,0)
 }
 const cedar=0x5f4433,iron=0x374244
 // Low gallery wings use the actual four- and eight-sided cadastral outlines.
 function wing(id){
   const pts=traces[id],west=id===397317285
   const poly=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)))
   const h=west?3.85:4.26
   put(new T.ExtrudeGeometry(poly,{depth:h,bevelEnabled:false}),0xc6b8a6,0,.03,0,1,1,1,-PI/2)
   put(new T.ExtrudeGeometry(poly,{depth:.28,bevelEnabled:false}),0x676d6e,0,h+.04,0,1,1,1,-PI/2)
   for(let i=1;i<pts.length;i++){
     const [x,z]=pts[i-1],[u,v]=pts[i],w=hypot(x-u,z-v),ang=atan2(z-v,u-x)
     frame.makeRotationY(ang).setPosition((x+u)*.5,0,(z+v)*.5)
     box(0x57524b,0,.255,0,w,.46,.16)
     box(0xc1623b,0,h-.4,0,w,.86,.32)
     box(iron,0,h-.85,0,w+.085,.09,.54)
     const count=Math.max(1,Math.round(w/1.66))
     tier=1
     for(let j=0;j<count;j++){
       const a=(j+.5)*w/count-w*.5
       box(iron,a,h*.455,0,w/count-.014,h-.97,.15)
       box([0x4d686b,0x6c7d76,0x465e5c,0x5a7477][j%4],a,h*.446,0,w/count-.084,h-1.18,.177)
       box(iron,a,h-.855,0,w/count,.06,.206)
       box(0xe0d9cf,a+w/count*.49,h*.43,0,.074,h-.39,.23)
     }
     tier=0;frame.identity()
   }
 }
 function stamp27(id){for(const part of chunks)(part.ranges??=[]).push(id,part.pos.length)}
 stamp27(null);wing(397317285);stamp27(397317285);wing(397317286);stamp27(397317286)
 // Footpaths in OSM. Only edge bricks sit atop the existing pavement.
 function path(id){
   const p=traces[id]
   for(let j=1;j<p.length;j++){
     const [x,z]=p[j-1],[u,v]=p[j],w=hypot(x-u,z-v),ang=atan2(z-v,u-x)
     frame.makeRotationY(ang).setPosition((x+u)*.5,0,(z+v)*.5)
     tier=1
     for(const side of [-1,1])box(0xa69680,0,.071,side*1.024,w+.08,.072,.106)
     tier=2
     for(let i=0;i<w-.6;i+=.75)box(0x96846b,i-w*.5,.09,0,.017,.015,1.93)
     frame.identity();tier=0
   }
 }
 for(let id of [398476179,398476180,398476181,398476182,398476426])path(id)
 const pond=new T.Shape(traces[398476427].map(([x,z])=>new T.Vector2(x,-z)))
 const clock={value:0},surface=new T.Mesh(new T.ShapeGeometry(pond),poolMaterial(clock))
 surface.rotation.x=-PI/2;surface.position.y=.084
 root.add(surface)
 for(const [x,z] of traces[398476427])if(Math.abs(z+55.4)>1.48){
    tier=1
    for(let j=0;j<3;j++)rock(scale(0xa99a86,.57+rand()*.68),x+rand()-.5,.12,z+rand()-.5,.26+rand()*.46,.23+rand()*.21,.36+rand()*.38,0,rand()*6)
 }
 tier=0
 for(let i=0;i<2;i++){
    const [[x,z],[u,v]]=traces[398476425].slice(i,i+2)
    const ang=atan2(z-v,u-x),d=hypot(x-u,z-v)
    frame.makeRotationY(ang).setPosition((x+u)/2,0,(z+v)/2)
    for(let j=0;j<21;j++)box(scale(0x976c46,.81+.31*rand()),d*((j+.5)/21-.5),.165,0,d/21-.011,.112,1.93)
    // Existing bridge has red rails and balusters.
    frame.identity()
 }

 // Rough-sided volcanic gallery at the end of the path. The arch faces
 // the short documented spur and is recessed below a projecting course.
 const volcano=()=>{
   const rings=[[10.62,-.26],[10.36,1.24],[9.87,2.78],[9.49,3.52],[8.02,3.91],[7.44,4.87],[6.9,5.13],[5.4,6.58],[4.24,7.76],[3.31,9.03],[2.31,9.51],[1.96,8.49],[.05,6.7]]
   const seg=118,geom=new T.BufferGeometry(),pos=[],idx=[],tint=[]
   const count=rings.length*2-1
   for(let j=0;j<count;j++)for(let i=0;i<seg;i++){
     const ia=j>>1,ib=(j+1)>>1,t=i*tau/seg,r=(rings[ia][0]+rings[ib][0])*.5,y=(rings[ia][1]+rings[ib][1])*.5
     const channel=sin(3*t+.22*sin(6*t+j*.31)+.31*sin(3*t-j*.41))
     const lava=Math.max(0,1-Math.abs(channel)*5.61)*Math.max(0,Math.min(1,(y-3.77)*.314))
     const d=r*(1+.063*sin(t*5+.11*j)+.039*cos(t*13)+.025*sin(27*t+.18*j)+rand()*.027)-.138*lava
     const k=j*seg+i,u=j*seg+(i+1)%seg
     pos.push(d*cos(t),y+sin(.28*j+t*6)*.202+rand()*.19,d*sin(t)*.82)
     const c=scale(j%5===1?0x795b4a:0x907360,.67+.49*rand()-.27*(j>21))
       .lerp(new T.Color(j<13?0x803418:0xe25b22),lava)
     tint.push(c.r,c.g,c.b)
     if(j)idx.push(k-seg,k,u-seg,k,u,u-seg)
   }
   geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(idx)
   geom.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
   geom.computeVertexNormals()
   frame.makeTranslation(10.72,0,-88.02)
   surfaceType=1;put(geom,0xffffff,0,0,0);surfaceType=0
   for(let i=0;i<64;i++){
     const t=i*tau/64,hi=.21+rand()*.65,k=.55+rand()*.55
     if(i<=7||i>62)continue
     const r=10.2+rand()*.33
     rock(scale(0x9a7b64,.74+rand()*.54),r*cos(t),hi*.68,.82*r*sin(t),1.1*k,hi,1.27*k,rand()*.48,-t)
   }
   frame.makeRotationY(1.25).setPosition(20.39,0,-85.15)
   box(0x382d25,0,1.50,0,3.8,3.05,1.59)
   box(0x181818,0,1.44,.82,3.23,2.9,.065)
   box(0x382e24,0,1.45,.87,.091,2.9,.085)
   for(let side of [-1,1]){
     box(0x80644c,side*1.9,1.5,.56,.56,3.04,.97)
     for(let j=0;j<6;j++)rock(scale(0x967462,.74+rand()*.51),side*(2.13+rand()*.3),.28+j*.53,.63,.72,.455,.66,0,rand()*.73)
     box(0xd8c8ae,side*.17,1.39,.95,.041,.52,.043)
   }
   box(0x6a5241,0,3.17,.73,4.36,.49,.91)
   for(let i=0;i<8;i++)rock(scale(0x816450,.85+rand()*.46),(i-3.5)*.62,3.42+.3*sin(i*.43),.72,.59,.48,.62,0,rand())
   frame.identity()
 }
 stamp27(null);volcano();stamp27('dinoGate')
 // Sculptures are arranged along the projected meadow strips. Shared
 // tyrannosaur geometry already authored for this project is reused.
 let rex
 for(const [kind,x,z,b,k] of exhibits13){
   if(kind==='rex'){
     const m=rex?rex.clone():(rex=createDino())
     m.traverse(o=>{if(o.material)o.material=finish(o.material.clone(),true)})
     m.scale.setScalar(k);m.position.set(x,.12,z);m.rotation.y=b
     root.add(m)
   }
   frame.makeRotationY(b).scale(vec(k,k,k)).setPosition(x,.12,z)
   tier=0
   patch(0x403a24,0,.011,0,2.32,1.44)
   if(kind!=='rex'){
     surfaceType=2
     const tri=kind==='trike',hide=tri?0x7c654c:0x70804f,shade=tri?0x554535:0x4b5935
     carve([[-4.11,1.41,.96,.012,.012],[-3.59,1.39,.69,.121,.112],[-2.73,1.44,.289,.254,.217],
        [-1.87,1.56,.042,.51,.544],[-1.37,1.59,0,.832,.779],[-.74,1.61,0,1.064,.92],
        [-.22,1.541,0,1.149,.981],[.32,1.486,0,1.113,.959],[.899,1.465,0,.983,.812],
        [1.338,1.522,0,.76,.669],[1.716,1.561,0,.482,.487],[1.907,1.567,0,.108,.111]],
        hide,tri?0xcaa676:0xbeb66a,25,14,.053)
     for(const i of [-1,1])for(const j of [-1,1]){
       const X=i*.98,Y=j*.577,d=i*j*.15
       oval(scale(hide,.64),X,1.33,Y*.96,.542,.88,.413,0,0,i*-.32)
       oval(hide,X,1.33,Y,.509,.85,.431,0,0,i*-.32)
       link(shade,[X,1.36,Y],[X+.14+d,.27,Y*1.18],.281)
       oval(shade,X+.194+d,.164,Y*1.18,.36,.24,.28)
       tier=2
       for(let a=-1;a<2;a++)oval(0xab9167,X+.477+d,.089,Y*1.18+a*.139,.085,.124,.071)
       tier=0
     }

     if(tri){
       oval(hide,1.84,1.55,0,.83,.831,.782)
       oval(scale(hide,1.31),2.47,1.29,0,.78,.43,.49,0,0,-.27)
       oval(shade,2.98,1.08,0,.312,.334,.393)
       oval(shade,1.706,2.11,0,.257,1.17,1.11,0,0,.54)
       link(0xe0cb94,[2.61,1.54,0],[3.02,2.11,0],.177,true)
       for(const side of [-1,1]){
         link(0xe0cb94,[2.15,2,side*.47],[3.22,2.76,side*.603],.18,true)
         oval(0x272318,2.23,1.67,side*.637,.081,.069,.072)
         oval(0x241a12,2.82,1.47,side*.346,.083,.058,.045)
         for(let j=0;j<6;j++)rock(0xbba275,1.45+.16*j,3.095-.077*j*j,side*(.11+j*.216),.136,.124,.152)
       }
     }else{
       link(hide,[1.03,1.59,0],[2.47,.88,0],.351)
       oval(hide,2.548,.881,0,.52,.33,.287)
       oval(shade,2.908,.779,0,.326,.217,.254)
       for(const side of [-1,1]){
         oval(0x2c2217,2.704,.985,side*.251,.071,.075,.055)
         for(const j of [0,1])link(0xbbaa81,[-3.18-j*.37,1.21,.58],[-3.64-j*.38,1.63,.58+side*.83],.129,true)
       }
       for(let j=0;j<15;j++){
         const x=-2.93+j*.338,d=Math.max(0,1-((x+.46)/2.77)**2)
         rock(j%2?0xa55d38:0xa76941,x,1.59+d*1.25,(j%2-.5)*.43,.213+d*.16,.19+d*.61,.094,0,0,.32)
       }
     }
     tier=2
     for(let i=0;i<22;i++){
       const a=rand()*tau,t=(rand()-.5)*1.5
       put(bud,scale(hide,.51+rand()*.58),1.011*cos(a)*cos(t),1.48+sin(t)*1.13,.964*sin(a)*cos(t),.065+rand()*.07,.058,.067)
     }
   }
   tier=0;surfaceType=0;frame.identity()
 }
 // Two aquatic displays separated by the footbridge.
 surfaceType=2
 for(const [x,z,angle,k] of [[17.8,-61,-.3,1],[20.5,-50.8,2.7,.73]]){
   frame.makeRotationY(angle).scale(vec(k,k,k)).setPosition(x,.13,z)
   carve([[-3.18,-.075,-.45,.006,.006],[-2.32,.014,-.23,.16,.24],[-1.73,.06,-.09,.34,.47],
    [-1.04,.033,0,.61,.865],[-.38,-.02,0,.687,1.041],[.35,.018,0,.601,.98],[1,.10,0,.44,.717],
    [1.42,.39,0,.34,.379],[1.68,.81,.048,.296,.321],[1.73,1.27,.12,.253,.259],
    [1.712,1.71,.197,.221,.218],[1.735,2.18,.208,.194,.192],[1.852,2.555,.143,.179,.183],
    [2.15,2.791,.064,.211,.181],[2.42,2.85,.022,.249,.259],[2.645,2.86,0,.213,.241],
    [2.862,2.816,0,.121,.197],[3.069,2.801,.003,.139,.171],[3.149,2.76,.003,.087,.132],
    [3.198,2.747,.003,.001,.001]],0x405a4e,0xe0c78f,73,24,.027)
   carve([[2.33,2.78,.01,.036,.147],[2.6,2.678,0,.113,.195],[2.94,2.646,0,.079,.163],
    [3.117,2.644,.01,.057,.132],[3.171,2.667,.01,.003,.007]],0x73543b,0xe1b474,16,12,.012)
   tier=1
   for(const a of [-1,1]){
      oval(0x263627,2.526,2.901,a*.23,.137,.109,.062,0,a*.066,-.118)
      oval(0xb78642,2.552,2.914,a*.272,.067,.069,.042)
      oval(0x201914,2.575,2.923,a*.299,.035,.049,.024)
      oval(0xffedd3,2.591,2.948,a*.317,.011,.013,.009)
      oval(0x2b3726,3.006,2.899,a*.108,.043,.019,.024)
      oval(0x526843,2.484,2.978,a*.199,.179,.045,.081,0,0,.045)
      oval(0x4d6b57,-.371,.035,a*.84,1.039,.16,.381,0,-a*.623,.127)

   }
   tier=0;frame.identity()
 }
 surfaceType=0

 // Shrub islands, small limestone blocks, blue-green cycads and reeds.
 tier=1
 for(const [x,z,h] of [[1,-31,.6],[-3,-38,.8],[-17,-43,.7],[-11,-47,1.13],[-22,-55,1],[-5,-58,1.21],[-16,-69,.91],
  [9,-38,.69],[20,-42,.82],[10,-51,.78],[7,-58,1.25],[15,-69,1.21],[24,-72,.71],[7,-76,.66],[19,-76,.8],
  [27,-92,.6],[24,-96,1.18],[-4,-79,1.21],[25,-37,.74],[-11,-27,.81],[25,-28,.87],[-23,-28,.78]]){
   patch(0x51442c,x,.116,z,1.38*h,.99*h)
   for(let j=0;j<9;j++){
     const u=x+rand()*2.6*h-1.3*h,v=z+rand()*h-h*.5
     put(bud,scale(j%3?0x54622d:0x698337,.62+rand()*.8),u,.321*h,v,.61*h,.37*h+rand()*.31,.53*h,0,rand()*tau)
   }
   for(let j=0;j<5;j++)rock(scale(0xb7ab92,.61+rand()*.72),x+(j-2)*.551*h,.19,z+h*(.56+rand()*.15),.42*h,.34*h,.37*h,rand(),rand())
   tier=2
   for(let j=0;j<17;j++){
      const a=j*2.401,l=h*(.41+rand()*.64),top=h*(.94+rand()*.76)
      // Tapered leaves with a raised central vein. A second winding keeps
      // the drooping tips visible from the path and from the water.
      const shape=new T.BufferGeometry(),p=[],c=[],idx=[]
      for(let i=0;i<=5;i++){
         const t=i/5,r=.096*h+t*l,w=(.014+.124*sin(t*PI)**.52)*h
         const y=.21*h+top*(1.61*t-.71*t*t)-.186*t**4
         for(let s=-1;s<2;s++){
            p.push(r*sin(a)+w*s*cos(a),y+(s===0?.058*h:0),r*cos(a)-w*s*sin(a))
            const tone=scale(s===0?0x8e9b45:0x627c39,.49+t*.89)
            c.push(tone.r,tone.g,tone.b)
         }
         if(i)for(let m=0;m<2;m++){
           const k=(i-1)*3+m
           idx.push(k,k+3,k+1,k+1,k+3,k+4)
         }
      }
      shape.setAttribute('position',new T.Float32BufferAttribute(p,3));shape.setAttribute('tint',new T.Float32BufferAttribute(c,3))
      shape.setIndex(idx);shape.computeVertexNormals()
      shape.setIndex(idx.concat([...idx].reverse()))
      put(shape,0xffffff,x,0,z)
   }
   tier=1
 }
 for(let j=0;j<52;j++){
   const x=14.35+rand()*.75,z=-64+rand()*14
   if(Math.abs(z+56)<1.52)continue
   const p=[x,.056,z],q=[x+.28*rand()-.14,.58+rand()*.92,z+.31*rand()-.15]
   link(0x667332,p,q,.022)
   link(0x774526,q,[q[0],q[1]+.18,q[2]],.043)
 }
 // Low railing on the meadow edge. Preserve all path junctions.
 for(const [x,z,u,v] of [[-26.46,-66,-26.46,-48],[-24.5,-44,-17,-39.1],[-14,-38.7,-8,-35],[-6,-34.1,-1.5,-32.2],[1.85,-38.5,1.66,-49],[1.55,-52,1.77,-63],[-1.3,-77,-3.28,-89],[5.63,-62,6.25,-54],[10,-77,23,-78]]){
   const len=hypot(x-u,z-v),count=Math.ceil(len/2)
   for(let i=0;i<=count;i++){
     const xx=x+(u-x)*i/count,zz=z+(v-z)*i/count
     box(cedar,xx,.456,zz,.132,.843,.132)
   }
   for(const y of [.447,.74])link(0x84694c,[x,y,z],[u,y,v],.042)
 }
 tier=0
 const geo=new T.BufferGeometry(),stops=[]
 stamp27(null)
 const lots27=geo.userData.lots27=[]
 let pos=[],idx=[],nor=[],col=[],types=[]
 for(const part of chunks){
   const n=pos.length/3
   for(let i=0;i<part.ranges.length;i+=2)lots27.push(part.ranges[i],part.ranges[i+1]+pos.length)
   pos=pos.concat(part.pos);idx=idx.concat(part.idx.map(i=>i+n));nor=nor.concat(part.nor);col=col.concat(part.col)
   types=types.concat(part.type);stops.push(idx.length)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setAttribute('surfaceType',new T.Uint8BufferAttribute(types,1))
 geo.setIndex(idx);geo.userData.stops=stops;geo.computeBoundingSphere()
 const solids=new T.Mesh(geo,finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.77})))
 solids.name='Dinosville · kamen, vitrinski paviljoni i plastike';solids.castShadow=solids.receiveShadow=true
 const switchLOD=[distantRanges(geo),distantRanges(rex.children[0].geometry)]
 parent.userData.update=time=>{clock.value=time;switchLOD[0]();switchLOD[1]()}
 root.add(solids);parent.updateMatrixWorld(true)
 parent.traverse(o=>{o.matrixAutoUpdate=false})
 return parent
}

// One periodic packed relief map for the cast models and volcanic masonry.
// Red = eroded stone, green = cellular scales, blue = broad mineral stains.
// The map is generated once. Triplanar lookup avoids stretching on necks.
let reliefMap
function relief(){
 if(reliefMap)return reliefMap
 const W=256,bytes=new Uint8Array(W*W*4)
 let s=2792
 const rand=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296
 const lut=Float32Array.from({length:W*W},rand),sample=(x,z,m)=>lut[(x&m)+((z&m)<<8)]
 const mix=(x,y,t)=>x+(y-x)*t, smooth=t=>t*t*(3-2*t)
 function noise(u,v,n){
   const i=u*n|0,j=v*n|0,x=smooth(u*n-i),y=smooth(v*n-j),m=n-1
   return mix(mix(sample(i,j,m),sample(i+1,j,m),x),mix(sample(i,j+1,m),sample(i+1,j+1,m),x),y)
 }
 for(let y=0,n=0;y<W;y++)for(let x=0;x<W;x++){
   const u=x/W,v=y/W,base=noise(u,v,4),lo=noise(u,v,8),mid=noise(u,v,16)
   const hi=noise(u,v,32),fine=noise(u,v,64),grit=rand()
   const X=u*32+.2*mid,Y=v*32+.2*lo
   let first=9,second=9
   for(let j=(Y|0)-1;j<=(Y|0)+1;j++)for(let i=(X|0)-1;i<=(X|0)+1;i++){
     const dx=X-i-.12-.76*sample(i,j,31),dy=Y-j-.12-.76*sample(i+52,j+37,31)
     const d=dx*dx+dy*dy
     if(d<first){second=first;first=d}else if(d<second)second=d
   }
   const edge=Math.min(1,(second-first)*3.77)
   const ore=.16*lo+.1*mid+.24*hi+.17*fine+.2*grit+.13*edge
   bytes[n++]=Math.min(255,Math.max(0,(ore-.5)*409+128))
   bytes[n++]=Math.min(255,35+114*edge+43*(1-first)+51*grit)
   bytes[n++]=(.4*base+.36*lo+.24*mid)*255
   bytes[n++]=255
 }
 const t=new T.DataTexture(bytes,W,W,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 reliefMap=t;return t
}
function finish(mat,rex=false){
 mat.customProgramCacheKey=()=>rex?'park-hide-13':'park-material-13'
 mat.onBeforeCompile=shader=>{
   shader.uniforms.parkRelief={value:relief()}
   const vary='varying vec3 parkP; varying vec3 parkN; varying float parkType;\n'
   shader.vertexShader=vary+(rex?'':'attribute float surfaceType;\n')+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nparkP=position;parkN=normal;parkType='+(rex?'2.0;':'surfaceType;'))
   shader.fragmentShader=vary+'uniform sampler2D parkRelief;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      float parkHeight;
      {
      vec3 k=abs(normalize(parkN));
      k*=k;k*=k;k/=max(0.0001,k.x+k.y+k.z);
      float hide=step(1.5,parkType);
      float rock=step(0.5,parkType)-hide;
      vec3 p=parkP*mix(0.44,0.93,hide);
      vec3 r=texture2D(parkRelief,p.xy).rgb*k.z +texture2D(parkRelief,p.xz).rgb*k.y+texture2D(parkRelief,p.yz).rgb*k.x;
      float stain=texture2D(parkRelief,(parkP.xy+vec2(parkP.z*.38,parkP.z*.12))*.132).b;
      float band=sin(parkP.y*9.+r.b*6.+stain*6.);
      float fold=sin((parkP.x-.42*parkP.z)*44.+parkP.y*11.+r.b*6.);
      parkHeight=rock*(r.r*.022+.049*r.b+.013*band) + hide*(r.g*.0041+r.b*.0024+fold*.0011);
      diffuseColor.rgb*=1.0+(r.r-.5)*(.27+rock*.67)+rock*((r.b-.5)*.59+.091*band+(stain-.5)*.96);
      diffuseColor.rgb*=1.0+hide*(.43*(r.g-.56)+.32*(r.b-.5)+.058*fold+(stain-.5)*.46);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.77,.60),rock*smoothstep(.33,.81,stain));}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 a=cross(sy,normal), b=cross(normal,sx);
      float det=dot(sx,a);
      vec3 bump=dFdx(parkHeight)*a+dFdy(parkHeight)*b;
      normal=normalize(normal-sign(det)*bump/max(.00000001,abs(det))*max(0.,1.-length(vViewPosition)/76.));}`)
 }
 return mat
}

// Retain just the large contours when the player is several blocks away.
// The same GPU vertex storage serves all three meshes. At the boundary
// world.js selects a count and the matching offset is applied here.
function distantRanges(geo){
 const old=geo.index.array,{position,surfaceType}=geo.attributes
 const levels=geo.userData.stops,out=[],start=[0,0,0]
 for(let level=0;level<2;level++){
   const remap=new Uint32Array(position.count),cells=new Map(),q=level?5.8:2.51
   for(let i=0;i<position.count;i++){
      // Keep the thin walls, paving and roof flashings intact.
      if(surfaceType&&surfaceType.getX(i)===0){remap[i]=i;continue}
      const x=Math.round(position.getX(i)*q),y=Math.round(position.getY(i)*q),z=Math.round(position.getZ(i)*q)
      const key=(x*2048+z)*256+y
      if(!cells.has(key))cells.set(key,i)
      remap[i]=cells.get(key)
   }
   start[level]=out.length
   for(let i=0;i<levels[level];i+=3){
     const a=remap[old[i]],b=remap[old[i+1]],c=remap[old[i+2]]
     if(a!==b&&b!==c&&a!==c)out.push(a,b,c)
   }
   levels[level]=out.length-start[level]
 }
 start[2]=out.length
 const merged=new old.constructor(out.length+old.length)
 merged.set(out);merged.set(old,out.length)
 geo.setIndex(new T.BufferAttribute(merged,1));geo.setDrawRange(start[2],levels[2])
 return ()=>{geo.drawRange.start=start[levels.indexOf(geo.drawRange.count)]??start[2]}
}

function poolMaterial(time){
 const mat=new T.MeshStandardMaterial({roughness:.23,metalness:.19,color:0x295e58,envMapIntensity:1.21})
 mat.customProgramCacheKey=()=> 'pond-ripples-13'
 mat.onBeforeCompile=s=>{
   s.uniforms.lagoon={value:relief()};s.uniforms.lagoonTime=time
   s.vertexShader='varying vec2 pond;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npond=position.xy;')
   s.fragmentShader='uniform sampler2D lagoon; uniform float lagoonTime; varying vec2 pond;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 t=vec2(lagoonTime*.006,-lagoonTime*.005);
      vec2 aPond=pond-vec2(17.8,61.0),bPond=pond-vec2(20.5,50.8);
      float rim=min(length(vec2(aPond.x*.46,aPond.y+.28*aPond.x)),length(vec2(bPond.x*.6,bPond.y+.37*bPond.x)));
      vec2 froth=vec2(texture2D(lagoon,pond*vec2(.41,.82)+t).b,texture2D(lagoon,pond.yx*vec2(.51,.26)-t).b)-.5;
      float wake=sin(38.*rim-lagoonTime*1.52+froth.x*1.86)*max(0.,1.22-.54*rim);
      diffuseColor.rgb*=vec3(1.0+froth.x*.43+wake*.24)*mix(.31,1.,smoothstep(.66,1.83,rim));`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(froth.x*.24,0.,froth.y*.24+wake*.038));`)
    .replace('#include <opaque_fragment>',`
      float lightRim=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      outgoingLight*=1.+lightRim*vec3(1.38,1.63,1.85);
      #include <opaque_fragment>`)
 }
 return mat
}
