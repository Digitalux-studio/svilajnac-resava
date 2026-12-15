import * as T from 'three'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {shared,makeShadow} from './graphics.js'
import {instancePool} from './walkers.js'
const {min,max,sin,cos,PI,atan2,hypot,sqrt,abs,floor}=Math
const {lerp,smoothstep:S,clamp}=T.MathUtils
export const base=(x,z)=>ground(x,z)+.097+rise(x,z)
const vec=(...x)=>new T.Vector3(...x)
const colors=new Map()
function tint(c){if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
function template(g){
 const {position:p,normal:n,color}=g.attributes
 return {p:p.array,n:n.array,c:color?.array,i:g.index.array}
}
// Continuous elliptical cross sections, authored from tail to nose. A darker
// dorsal stripe and lighter throat are part of the mesh, under the fur.
function loft(rings,n=18){
 const p=[],c=[],tri=[]
 for(let j=0;j<rings.length;j++){
   const [z,y,w,h,top,bottom=top,side=top]=rings[j]
   for(let i=0;i<n;i++){
     const a=2*PI*i/n,s=sin(a),u=cos(a)
     p.push(w*u,y+h*s,z)
     const b=tint(side).clone().lerp(tint(bottom),S(-s,.15,.9)).lerp(tint(top),S(s,.08,.86))
     c.push(b.r,b.g,b.b)
     if(j){const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n;tri.push(k,l,k+n,l,l+n,k+n)}
   }
 }
 const g=new T.BufferGeometry()
 g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
 return template(g)
}
const gold=0xb26b2e,umber=0x693825,honey=0xd79a51,white=0xf7eedd,caramel=0xbe773a,cream=0xe9c087,black=0x1c1715
// Share the same silhouette across distances. Only the number of samples
// around each contour changes, so e.g. the rump stays level through a switch.
const detail=(rings,n=16)=>[loft(rings,6),loft(rings,10),loft(rings,n)]
const torso=detail([
 [-.377,.423,.002,.008,gold],[-.354,.423,.071,.087,gold,honey],
 [-.309,.426,.106,.133,0x984b21,honey,caramel],[-.236,.438,.126,.142,0x894924,cream,honey],
 [-.154,.444,.114,.136,0x854219,cream,caramel],[-.094,.449,.107,.127,0x915022,cream,caramel],
 [-.011,.424,.124,.159,0x995527,white,honey],[.083,.424,.14,.179,gold,white,honey],
 [.161,.417,.144,.188,gold,white,honey],[.237,.421,.129,.196,gold,white,honey],
 [.296,.432,.108,.163,caramel,white,cream],[.346,.431,.074,.116,honey,white,cream],
 [.369,.438,.029,.064,cream,white],[.375,.443,.001,.009,cream,white]
],22)
const skull=detail([
 [-.131,-.021,.003,.005,gold],[-.106,-.019,.075,.082,gold,cream],
 [-.066,-.004,.102,.108,gold,cream,honey],[-.021,.002,.114,.121,caramel,white,honey],
 [.024,.005,.109,.115,caramel,white,honey],[.063,.002,.1,.102,honey,white,gold],
 [.091,-.004,.084,.078,gold,white,gold],[.108,-.013,.069,.055,honey,white,caramel],
 [.13,-.021,.061,.044,honey,cream,cream],[.167,-.025,.061,.044,honey,cream,cream],
 [.198,-.022,.055,.039,0x885636,0x9c795a,cream],[.221,-.022,.034,.026,black,cream,0xab8562],
 [.225,-.022,.002,.006,black]
],22)
const jaw=detail([
 [.042,-.063,.016,.016,gold],[.071,-.071,.065,.028,black,cream],
 [.126,-.082,.052,.019,0x402022,cream,cream],[.175,-.085,.044,.018,0x4e2729,white,cream],
 [.197,-.08,.031,.012,black,white,cream],[.204,-.079,.001,.002,black,white]
],12)
const ear=detail([
 [-.084,-.012,.009,.012,umber],[-.069,-.009,.029,.044,0x8e4d2b,umber],
 [-.035,-.008,.035,.063,0x88401c,0x793816,0x934424],
 [.026,-.017,.026,.067,0x823812,0x723214,0x9d4c1e],
 [.073,-.028,.021,.057,0x78401e,0x58290f,0x873c18],
 [.102,-.039,.015,.046,0x713019,0x502313,0x723921],
 [.126,-.047,.012,.026,umber,0x622f18],[.136,-.05,.001,.003,umber]
],13)
const tail=detail([
 [0,0,.041,.038,gold,honey],[.067,.024,.039,.045,caramel,honey],
 [.135,.049,.036,.049,gold,cream],[.194,.071,.031,.045,caramel,cream],
 [.251,.1,.029,.044,honey,cream],[.295,.136,.026,.04,honey,cream],
 [.34,.176,.021,.036,honey,white],[.361,.206,.016,.027,cream,white],
 [.38,.236,.009,.012,white],[.388,.256,.001,.002,white]
],12)
// The leg is swept downwards, its second coordinate points forwards.
// Pose every ring around the joint centres and correct the normals for bend.
const legs=[false,true].map(front=>{
 const set=detail([
   [-.105,0,.006,.006,honey],[-.066,0,.033,.049,honey,caramel],
   [-.002,0,.063,front?.078:.092,honey,caramel,front?honey:caramel],
   [.058,0,.063,front?.069:.088,honey,caramel,front?honey:caramel],
   [.116,0,.056,front?.06:.084,honey,caramel],
   [.169,0,.045,front?.052:.062,honey,caramel,honey],
   [.2,0,.037,front?.041:.047,honey,caramel,honey],
   [.256,0,.029,front?.032:.042,honey,cream,honey],
   [.295,0,.024,front?.026:.033,honey,cream,cream],
   [.321,0,.025,front?.029:.026,cream,cream],
   [.347,0,.024,.025,cream,white,cream],
   [.367,.006,.031,.035,cream,white,white],[.381,.016,.038,.047,cream,cream,white],
   [.398,.02,.039,.052,white,cream,white],[.412,.022,.036,.044,white,0x9d795c,cream],
   [.417,.022,.011,.013,cream,0x70523f]
 ],13)
 for(const leg of set){
   leg.original=leg.n.slice()
   leg.points=leg.p.slice()
   leg.count=leg.p.length/48
   leg.y=new Float32Array(16)
   leg.z=new Float32Array(16)
   leg.x=new Float32Array(16)
 }
 return set
})
function bendLeg(leg,root,height,joint,jointY,hock,ankleY,toe,toeX,lift){
 const {p,n,original,points,count,y,z,x}=leg
 for(let i=0;i<16;i++){
   const d=points[3*i*count+2],a=S(d,-.006,.191),b=S(d,.186,.311),c=S(d,.306,.369)
   x[i]=toeX*S(d,.04,.356)
   y[i]=lerp(lerp(lerp(root,joint,a),hock,b),toe,c)
   z[i]=d+lerp(lerp(lerp(0,height-jointY-.191,a),height-ankleY-.311,b),height-lift-.417,c)
 }
 for(let i=0,j=0;i<16;i++){
   const hi=min(i+1,15),lo=max(i-1,0),span=max(.003,z[hi]-z[lo])
   const dx=(x[hi]-x[lo])/span,dy=(y[hi]-y[lo])/span
   for(let q=0;q<count;q++,j+=3){
     p[j]=points[j]+x[i];p[j+1]=points[j+1]+y[i];p[j+2]=z[i]
     n[j+2]=original[j+2]-dx*original[j]-dy*original[j+1]
   }
 }
 return leg
}
// The offset along Mina's 1.57 x 1.36 m walking ellipse follows a longer
// curve than Mina does. Sample that curve in phase, not in wall time.
function track(q,out){
 const s=sin(q),c=cos(q),speed=sqrt(1.57**2*s*s+1.36**2*c*c),d=1.57*1.36/(speed*speed)
 const a=1.57*s/speed,b=1.36*c/speed
 out.x=-1.57*c-1.04*b+.46*a;out.z=1.36*s+1.04*a+.46*b
 out.y=atan2(a,b)+atan2(.46*d,speed+1.04*d)
 return out
}
function footAt(out,q,X,Z){
 track(q,out)
 const s=sin(out.y),c=cos(out.y)
 out.x+=c*X+s*Z;out.z+=c*Z-s*X
}
const strides=12
function support(q,X,Z,diagonal,current,next){
 const u=q*strides/PI,lo=floor(u/strides)*strides,phase=diagonal?.5:0
 const k=floor(u-phase+.25)+phase,local=clamp((u-max(lo,k+.25))/(k<lo||k+1>lo+strides?.25:.5),0,1)
 footAt(current,max(lo,k)*PI/strides,X,Z)
 footAt(next,min(lo+strides,k+1)*PI/strides,X,Z)
 current.lerp(next,S(local,0,1))
 return sin(PI*local)**2
}
const neckCoat=detail([
 [-.085,0,.066,.061,gold,white,honey],[-.014,0,.126,.139,gold,white,honey],
 [.066,.002,.129,.141,gold,white,cream],[.131,0,.114,.119,caramel,white,honey],
 [.169,0,.11,.114,gold,white,honey],[.221,.003,.103,.11,caramel,white,honey],
 [.279,.002,.085,.08,caramel,cream,honey],[.306,0,.003,.006,caramel,white,honey]
])
const seed=template(new T.SphereGeometry(1,5,4))
const band=template(new T.CylinderGeometry(1,1,1,18,1,true))
// Blue bars and dark primaries belong to the folded wing itself. The white
// bird has pale primaries and an ivory cere. Both share the same proportions.
function pigeon(snow){
 const light=snow?0xf8f4eb:0x98a3af,back=snow?0xd9dbd9:0x627284
 const dark=snow?0xc4c4c2:0x303644,slate=snow?0xe9e9e4:0x384856
 const throat=snow?0xf0ede9:0x206c68,neck=snow?0xe6e5df:0x664968
 const bill=snow?0xce9281:0x362b2c
 return {
   light,dark,slate,bill,
   body:loft([
    [-.152,.013,.006,.008,dark],[-.124,.009,.031,.025,back,light],
    [-.077,.008,.046,.046,back,light],[-.026,.006,.061,.063,back,light],
    [.023,0,.069,.075,back,light],[.069,.002,.063,.069,slate,light,back],
    [.1,.01,.042,.051,slate,light,back],[.113,.021,.003,.006,slate]
   ],10),
   tail:loft([
    [-.203,.004,.031,.002,dark],[-.197,.005,.043,.006,dark],
    [-.172,.008,.045,.009,dark],[-.168,.009,.043,.009,back],[-.093,.013,.03,.014,back,light]
   ],6),
   neck:loft([
    [-.032,0,.037,.051,back],[-.012,0,.051,.062,back],
    [.018,0,.049,.056,slate,neck,neck],[.045,0,.038,.043,neck,throat,throat],
    [.065,0,.031,.034,slate,throat,slate],[.104,0,.025,.031,slate]
   ],8),
   head:loft([
    [-.044,0,.001,.003,slate],[-.029,0,.029,.028,slate],
    [-.008,.003,.035,.035,slate],[.013,.004,.035,.034,slate],
    [.031,.001,.027,.027,slate],[.04,-.005,.015,.017,slate],
    [.05,-.006,.002,.006,slate]
   ],9),
   beak:loft([
    [.027,-.008,.016,.012,bill],[.043,-.007,.014,.013,0xe7e1d2,bill],
    [.052,-.009,.01,.009,bill],[.068,-.013,.006,.005,bill],[.074,-.016,.001,.002,bill]
   ],6),
   folded:loft([
    [-.169,0,.002,.004,dark],[-.15,.006,.009,.013,dark],[-.097,.014,.015,.029,dark],
    [-.091,.014,.015,.031,light],[-.081,.014,.016,.032,light],
    [-.077,.014,.016,.034,dark],[-.066,.014,.017,.037,dark],
    [-.063,.014,.017,.038,light],[-.046,.012,.019,.043,light],
    [-.042,.012,.019,.044,dark],[-.03,.012,.02,.046,dark],
    [-.026,.012,.02,.047,light],[.011,.009,.021,.048,light,back,light],
    [.039,.007,.018,.036,light,back,light],[.055,.006,.001,.006,light]
   ],7),
   foldedMid:loft([[-.169,0,.003,.004,dark],[-.084,.014,.012,.031,dark],
      [-.065,.014,.016,.037,light],[-.044,.012,.019,.043,dark],[-.023,.012,.02,.047,light],
      [.022,.009,.02,.045,light],[.055,.006,.002,.006,light]],6),
   far:loft([
    [-.204,.012,.031,.005,dark],[-.121,.011,.041,.019,dark],[-.066,.01,.059,.042,light],
    [.01,.002,.073,.072,back,light,light],[.069,.003,.061,.069,slate,light,back],
    [.109,.01,.024,.041,slate,light],[.114,.019,.001,.003,slate]
   ],6),
   primary:wingSurface(light,dark,back,false),
   secondary:wingSurface(light,dark,back,true)
 }
}
// A convex leading edge and a scalloped trailing edge, with a separate
// wrist. Mirror the topology as well as the positions for the opposite side.
function wingSurface(light,dark,back,inner){
 const profile=inner?
   [[0,.058,-.061],[.05,.072,-.091],[.085,.078,-.096],[.123,.078,-.081]]:
   [[-.008,.078,-.085],[.026,.068,-.079],[.068,.054,-.077],[.116,.023,-.069],[.155,-.013,-.064],[.174,-.039,-.056]]
 return [-1,1].map(side=>{
   const p=[],c=[],idx=[]
   function add(x,y,z,color){
     const a=tint(color)
     p.push(x*side,y,z);c.push(a.r,a.g,a.b)
   }
   for(const [x,front,tail] of profile){
     let col=inner||x<.03?light:back
     const j=p.length/3
     add(x,0,front,col);add(x,.012,(front+tail)*.55,col)
     add(x,-.005,tail,inner?back:dark);add(x,-.009,(front+tail)*.55,col)
     if(j)for(let i=0;i<4;i++){
       const a=j+i,b=j+(i+1)%4
       idx.push(a-4,b-4,a,a,b-4,b)
     }
   }
   for(let i=0;i<profile.length-1;i++){
      const [x,,z]=profile[i],[u,,v]=profile[i+1],j=p.length/3
      add(x,-.004,z+.008,back);add(u,-.004,v+.008,back)
      add(u+.009,-.008,v-.01,dark);add((x+u)*.5+.01,-.008,(z+v)*.5-.015,dark)
      add((x+u)*.5+.006,-.012,(z+v)*.5-.002,dark)
      idx.push(j,j+2,j+1,j,j+3,j+2)
      for(let n=0;n<4;n++)idx.push(j+n,j+(n+1)%4,j+4)
   }
   if(side>0)idx.reverse()
   const g=new T.BufferGeometry()
   g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
   return template(g)
 })
}
const pigeons=[pigeon(true),pigeon(false)]
const slender=template(new T.CylinderGeometry(.72,1,1,5,1,true))
const shapes=[new T.SphereGeometry(1,7,5),new T.SphereGeometry(1,13,9),new T.CylinderGeometry(1,1,1,7),new T.CylinderGeometry(.36,1,1,8),new T.BoxGeometry(1,1,1)].map(template)
const [small,large,tube,taper,box]=shapes
const V=24000,I=116000
export function wildlife(scene){
 const g=new T.BufferGeometry(),array=size=>new T.BufferAttribute(new Float32Array(V*size),size).setUsage(T.DynamicDrawUsage)
 const P=array(3),N=array(3),C=array(3),L=new T.BufferAttribute(new Int16Array(V*4),4,true).setUsage(T.DynamicDrawUsage),F=new T.BufferAttribute(new Uint16Array(I),1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('color',C);g.setAttribute('fiber',L);g.setIndex(F)
 const mat=new T.MeshStandardMaterial({roughness:.79,vertexColors:true})
 mat.onBeforeCompile=s=>{
   s.vertexShader='attribute vec4 fiber;varying vec4 coat9;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coat9=fiber;')
   s.fragmentShader='varying vec4 coat9;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Match the pedestrian batch at the outer visibility radius. The
      // geometry stays full-size, including during a takeoff or landing.
      if(coat9.w<0.){
        float threshold9=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(threshold9>-coat9.w)discard;
      }
      vec3 f8=coat9.xyz;
      vec3 hair=vec3(f8.x,f8.y+.11*f8.z+.003*sin(f8.z*45.+f8.x*31.),f8.z);
      vec3 h=fract(floor(hair*vec3(528.,612.,53.))*vec3(.1637,.2199,.1543));
      h+=dot(h,h.zyx+33.37);
      float strand=fract((h.x+h.y)*h.z);
      float a8=1.-smoothstep(.0015,.009,length(fwidth(f8)));
      float fur=clamp(coat9.w*2.,0.,1.);
      diffuseColor.rgb*=1.+(strand-.5)*.32*a8*fur;
      // A low frequency ripple in the guard hairs breaks up broad surfaces.
      diffuseColor.rgb+=diffuseColor.rgb*fur*.025*a8*sin((hair.y+hair.x)*359.+sin(hair.z*39.));
   `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.26,smoothstep(.6,1.,coat9.w));
   `).replace('#include <opaque_fragment>',`
      float grazing9=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight+=diffuseColor.rgb*(.14*grazing9*grazing9*fur);
      #include <opaque_fragment>
   `)
 }
 const mesh=new T.Mesh(g,mat);mesh.name='Žuća, gradski golubovi i predmeti';g.boundingSphere=new T.Sphere();mesh.receiveShadow=true;scene.add(mesh)
 const cast=pawShadow(scene)
 const shadow=makeShadow()(1,1);shadow.material.opacity=.41
 const pool=instancePool(scene,shadow.geometry.clone().rotateX(-PI/2),shadow.material,92,'Dodirne senke')
 const stack=Array.from({length:12},()=>new T.Matrix4()),object=new T.Object3D(),tmp=new T.Matrix4(),rot=new T.Matrix3(),up=vec(0,1,0),dir=vec()
 const bounds=new T.Box3(),extent=vec()
 let depth=0,v=0,k=0,coat=0,coverage=1
 function begin(){bounds.makeEmpty();coverage=1;coat=0;cast.clear();depth=v=k=0;pool.begin();mesh.visible=false}
 function finish(){
   cast.commit();pool.flush()
   if(!k)return
   bounds.getBoundingSphere(g.boundingSphere)
   mesh.visible=true;g.setDrawRange(0,k)
   for(const a of [P,N,C,L,F]){a.clearUpdateRanges();a.addUpdateRange(0,a===F?k:v*a.itemSize);a.needsUpdate=true}
 }
 function pose(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
   object.position.set(x,y,z);object.rotation.set(rx,ry,rz,'YXZ');object.scale.set(sx,sy,sz);object.updateMatrix()
   return tmp.multiplyMatrices(stack[depth],object.matrix)
 }
 function push(...a){const world=pose(...a);stack[++depth].copy(world)}
 function pop(){depth--}
 function draw(part,col){
   const {p,n,i,c}=part
   if(v+p.length/3>V||k+i.length>I)return
   const m=tmp.elements,r=rot.getNormalMatrix(tmp).elements,b=tint(col??0xffffff)
   const sx=hypot(m[0],m[1],m[2]),sy=hypot(m[4],m[5],m[6]),sz=hypot(m[8],m[9],m[10])
   // All templates fit the unit cube. Its transformed bounds cost two
   // points per part and let Three skip the whole group behind the camera.
   const ex=abs(m[0])+abs(m[4])+abs(m[8]),ey=abs(m[1])+abs(m[5])+abs(m[9]),ez=abs(m[2])+abs(m[6])+abs(m[10])
   bounds.expandByPoint(extent.set(m[12]-ex,m[13]-ey,m[14]-ez))
   bounds.expandByPoint(extent.set(m[12]+ex,m[13]+ey,m[14]+ez))
   // Positions for the coat are in local metres, within ±1. Clamp the
   // non-animal accessories to zero because their shader uses no fibres.
   const surface=coverage<.999?-max(1,coverage*32767):coat===0?0:col===black||col===0x0e0a09||col===0x1f1310||col===0xc76a70?32767:coat
   const dx=coat?sx*32767:0,dy=coat?sy*32767:0,dz=coat?sz*32767:0
   for(let j=0;j<i.length;j++)F.array[k++]=v+i[j]
   for(let j=0;j<p.length;j+=3){
     let x=p[j],y=p[j+1],z=p[j+2]
     const u=m[0]*x+m[4]*y+m[8]*z,w=m[1]*x+m[5]*y+m[9]*z,h=m[2]*x+m[6]*y+m[10]*z
     P.setXYZ(v,u+m[12],w+m[13],h+m[14])
     const m4=v*4
     L.array[m4]=x*dx;L.array[m4+1]=y*dy;L.array[m4+2]=z*dz;L.array[m4+3]=surface
     x=n[j];y=n[j+1];z=n[j+2]
     N.setXYZ(v,r[0]*x+r[3]*y+r[6]*z,r[1]*x+r[4]*y+r[7]*z,r[2]*x+r[5]*y+r[8]*z)
     if(c)C.setXYZ(v,c[j]*b.r,c[j+1]*b.g,c[j+2]*b.b)
     else C.setXYZ(v,b.r,b.g,b.b)
     v++
   }
 }
 function part(shape,c,x,y,z,w=1,h=1,l=1,a=0,b=0,r=0){pose(x,y,z,a,b,r,w,h,l);draw(shape,c)}
 function dot(...a){part(small,...a)}
 function soft(...a){part(large,...a)}
 function brick(...a){part(box,...a)}
 function line(c,w,x,y,z,X,Y,Z,thin=false){
   dir.set(X-x,Y-y,Z-z)
   const d=dir.length();if(d<.0001)return
   object.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
   object.quaternion.setFromUnitVectors(up,dir.normalize())
   object.scale.set(w,d,w);object.updateMatrix();tmp.multiplyMatrices(stack[depth],object.matrix);draw(thin===2?slender:thin?taper:tube,c)
 }
 function shade(x,z,w,d,a=0,r=1){
   pose(x,base(x,z)+.012,z,0,a,0,w,1,d);pool.put(tmp,tint(0xffffff),r)
 }
 const now=vec(),foot=vec(),next=vec(),anchor=vec(),leash=vec(),previous=vec()
 function dog(t,a,saved,seek){
   if(!a.rightHand||a.d>34||a.alpha<.25)return
   const quality=a.d<6.75?2:a.d<15.5?1:0,near=quality===2
   const step=a.motion,theta=a.travel/1.47
   track(theta,now)
   const yaw=now.y,s=sin(yaw),c=cos(yaw)
   const x=a.x-1.04*cos(a.yaw)+.46*sin(a.yaw),z=a.z+1.04*sin(a.yaw)+.46*cos(a.yaw),y=base(x,z)
   const wag=sin(t*(saved?15.5:8.2)),sniff=(1-step)*(.5+.5*cos(1.32*t))**2*(saved?.14:1)
   const bounce=step*cos(4*strides*theta),bob=.004*sin(t*3.3)-.011*bounce
   const blend=coverage=a.alpha*(1-S(a.d,26,31))
   shade(x,z,.61,1.21,yaw,blend)
   cast.start(x,y,z,yaw,blend*(1-S(a.d,12,15.5)),a.d<15.5)
   cast.link(.151,0,.42+bob,-.263,0,.41+bob,.205)
   push(x,y,z,0,yaw,0)
   coat=16384
   part(torso[quality],null,0,bob,0)
   for(const i of [-1,1])for(const b of [-1,1]){
     const front=b>0,X=i*(front?.088:.083),root=front?.203:-.254,h=.417+bob
     const neutral=front?.217:-.294
     const swing=support(theta,X,neutral,i===b,foot,next)
     const dx=foot.x-now.x,dz=foot.z-now.z
     const toeX=dx*c-dz*s,toe=dx*s+dz*c,reach=toe-neutral
     const lift=.078*swing+(quality?base(x+dx,z+dz)-y:0),ankleY=.106+lift*.93
     const joint=root+(front?-.035:.049)+reach*.37+swing*(front?-.026:.052)
     const jointY=.226+.041*swing+bob*.37
     const hock=toe-(front?.019:.031)+(front?.032:-.024)*swing
     cast.link(.061,X,h,root,X,jointY,joint)
     cast.link(.034,X,jointY,joint,toeX,ankleY-.076,toe)
     if(quality&&swing<.8){
       pop();shade(x+dx,z+dz,.15,.203,yaw,(1-swing)*blend);push(x,y,z,0,yaw,0)
     }
     part(bendLeg(legs[+front][quality],root,h,joint,jointY,hock,ankleY,toe,toeX-X,lift),null,X,h,0,1,1,1,PI*.5)
     if(near)for(let n=-1.5;n<2;n++){
       const tip=toe+.066-.009*abs(n)
       part(seed,n<0?0xdec39d:0xe7d5ba,toeX+n*.018,lift+.019,tip,.011,.017,.024)
       if(a.d<3.8)part(seed,0x705646,toeX+n*.018,lift+.012,tip+.022,.004,.006,.007)
     }
   }
   const tailAngle=.066+.18*sin(4.1*t)+.077*step
   const sweep=(saved?.66:.44)*wag
   part(tail[quality],null,0,.476+bob,-.305,1,1,1,-tailAngle,PI+sweep)
   let px=0,py=.476+bob,pz=-.305
   for(let j=1;j<=4;j++){
     const a=j*.25,l=.39*a,h=.12*a+.136*a*a
     const dz=l*cos(tailAngle)+h*sin(tailAngle)
     const nx=-sin(sweep)*dz,ny=.476+bob+h*cos(tailAngle)-l*sin(tailAngle),nz=-.305-cos(sweep)*dz
     cast.link(.041-.005*j,px,py,pz,nx,ny,nz)
     px=nx;py=ny;pz=nz
   }
   // Rotate the neck, clasp and leash attachment together. When he sniffs
   // the pavement, the clasp still sits above the nape.
   const pitch=.49+1.56*sniff+.035*bounce
   const span=.274+.033*sniff,hy=.438+span*cos(pitch)+bob,hz=.21+span*sin(pitch)
   const tip=sniff*.85-.075+.025*sin(t*3)
   const glance=(1-step)*(.24*sin(t*1.7)+(seek?.74:.1))-.075
   cast.link(.108,0,.43,.19,0,hy,hz)
   cast.link(.113,0,hy,hz-.064,0,hy,hz+.079)
   cast.link(.059,0,hy-.022,hz+.068,0,hy-.048-.15*sin(tip),hz+.2*cos(tip))
   push(0,.438+bob,.21,pitch)
   part(neckCoat[quality],null,0,0,0,1,1,1,-PI*.5)
   const collar=.159
   coat=0
   part(band,0x97271c,0,collar,0,.116,.041,.121)
   if(near){
     for(const side of [-1,1])part(band,0x5e201e,0,collar+side*.019,0,.117,.004,.122)
     for(let i=0;i<8;i++)part(seed,0xcfa974,.116*sin(i*PI/4),collar,.121*cos(i*PI/4),.005,.005,.005)
   }
   part(seed,0xdaaf5e,0,collar-.024,.121,.021,.024,.007)
   part(seed,0xcdad68,0,collar,-.122,.016,.016,.01)
   anchor.set(0,collar,-.129).applyMatrix4(stack[depth])
   pop()
   push(0,hy,hz,tip,glance,.054*cos(t*2.1))
   coat=16384
   part(skull[quality],null,0,0,0)
   const blink=1-.85*S(cos(2.15*t+.8*sin(t)),.985,1)
   for(const i of [-1,1]){
     part(ear[quality],null,i*.104,.027,-.033,1,1.06,1.08,PI*.5-.46*tip+step*.089*sin(theta*strides*4),i*.06,i*(.083+.048*bounce))
     if(!quality)continue
     push(i*.066,.036,.082,0,i*.59)
     part(small,0x472616,0,0,.003,.022,.014,.011)
     part(small,0x1f1310,0,.001,.01,.0175,.012*blink,.008)
     if(near){
       part(small,0x7e461e,-i*.002,.001,.015,.011,.01*blink,.005)
       part(seed,0x0e0a09,-i*.002,.002,.02,.007,.008*blink,.003)
       part(seed,0xfff6dd,-.005,.006*blink,.022,.0027,.0022*blink,.002)
       part(small,0xd29755,-i*.005,.02,.001,.026,.011,.011,0,0,-i*.12)
     }
     pop()
     if(near){
       part(small,cream,i*.024,-.042,.187,.034,.029,.04,-.1,i*.08)
       for(let j=0;j<6;j++)part(seed,0x724827,i*(.055-.002*(j%2)),-.041-.009*(j%2),.171+j*.006,.002,.0017,.002)
     }
   }
   part(quality?large:small,black,0,-.01,.219,.036,.023,.021)
   if(near)for(const i of [-1,1]){
     part(small,0x0f0d0b,i*.017,-.01,.236,.009,.005,.004,0,i*.33,i*.35)
     part(seed,0x685548,i*.011,.004,.232,.01,.002,.004)
   }
   const pant=(saved?.98:.73+.12*sin(t*8))*(1-.89*sniff)
   part(quality?small:seed,0x331a18,0,-.067,.142,.052,.008+.012*pant,.072)
   part(jaw[quality],null,0,-.009*pant+.011*sniff,0,1,1,1,.063*pant)
   if(saved)dot(0xe0d931,0,-.092,.213,.046,.047,.046)
   else if(pant>.16)part(small,0xc76a70,0,-.073-.031*pant,.193+.024*pant,.025,.009,.033*pant+.016,.79+.12*sin(t*8))
   pop();pop()
   coat=0
   const hand=a.rightHand,links=quality?10:4
   previous.copy(hand)
   for(let j=1;j<=links;j++){
     const k=j/links
     leash.lerpVectors(hand,anchor,k)
     leash.y-=sin(k*PI)*(.176-.084*step)
     line(j===links?0xb69a5f:0x75332b,j===links?.01:.006,previous.x,previous.y,previous.z,leash.x,leash.y,leash.z)
     previous.copy(leash)
   }
   coverage=1
 }
 function dove(t,i,x,z,yaw,flight,bank,pitch,fade,distance,stride){
   const bird=pigeons[i?1:0],near=distance<5.5,mid=distance<13.5
   const opening=S(flight,.008,.096),feet=S(flight,.008,.14)
   const peck=(1-feet)*max(0,sin(t*2.96+i*1.83))**4
   const pulse=2*PI*stride,headShift=.009*sin(pulse)*(1-feet)
   const bob=.003*cos(pulse*2)*(1-feet)
   const y=base(x,z)+(.144+bob)+flight*(1.36+.24*i)
   if(feet<1)shade(x,z,.26,.44,yaw,fade*(1-feet))
   push(x,y,z,.117+pitch,yaw,bank)
   if(mid){
     part(bird.body,null,0,0,0)
     part(bird.tail,null,0,0,0,1+feet*.39,1,1,-.075-.11*feet)
   }else part(bird.far,null,0,0,0)
   const hy=.123-.195*peck-.074*opening,hz=.091+.078*peck+.083*opening+headShift
   const angle=atan2(hz-.058,hy-.023),len=hypot(hy-.023,hz-.058)
   if(mid)part(bird.neck,null,0,.023,.058,1,1,len/.104,angle-PI*.5)
   else part(seed,bird.slate,0,(hy+.023)*.5,(hz+.058)*.5,.041,.04,len*.68,angle-PI*.5)
   push(0,hy,hz,-.122+.45*peck-pitch*.72,.36*sin(t*2.1+i)*(1-feet))
   if(mid){
     part(bird.head,null,0,0,0)
     part(bird.beak,null,0,0,0)
     if(near)for(const j of [-1,1]){
       part(seed,i?0xe29b47:0x88564b,j*.033,.008,.012,.005,.008,.008)
       part(seed,black,j*.037,.008,.012,.003,.0045,.0045)
     }
   }else{
     part(seed,bird.slate,0,0,0,.038,.039,.044)
     line(bird.bill,.012,0,0,.024,0,-.015,.072,2)
   }
   pop()
   const stroke=t*(31+i*.65)+i*1.47
   const effort=1-.7*S(flight,.62,.99)*S(sin(t*4+i),-.4,.36)
   const flap=.16+effort*(1.05*sin(stroke)-.12),tip=.08+.68*effort*sin(stroke-.78)-.56*flap
   for(const j of [-1,1]){
     if(feet<1&&mid){
       const q=((stride+(j<0?.5:0))%1+1)%1,advance=S(q,.5,1)
       const reach=.078*(.25-q+advance)+.018
       const lift=.019*sin(PI*clamp(2*q-1,0,1))
       const X=.022*j,Y=-.14-bob+lift+reach*.118+.09*feet,Z=reach-.013-feet*.06
       line(0xad4d4b,.0048,X,-.05,-.005,X,Y,Z,2)
       line(0xc36655,.0039,X,Y,Z,X,Y+.004,Z+.04,2)
       if(near)for(const n of [-1,1]){
         line(0xb95048,.0034,X,Y,Z,X+.015*n,Y+.003,Z+.028,2)
         if(n===1)line(0xa54740,.0032,X,Y,Z,X,Y-.002,Z-.013,2)
       }
     }
     if(mid&&opening<1)part(near?bird.folded:bird.foldedMid,null,j*.051,.006,-.002,
          1,1-opening*.88,1-opening*.88,.05,j*.19,0)
     if(opening>0){
       const k=+(j>0)
       push(.034*j,.031,.004,0,-j*1.08*(1-opening),j*flap,opening,1,1)
       part(bird.secondary[k],null,0,0,0)
       part(bird.primary[k],null,.119*j,0,0,1,1,1,0,-j*.26*(1-effort),j*tip)
       pop()
     }
   }
   pop()
 }
 const headings=new Float64Array(8).fill(NaN)
 let last=0,flight=-99,returning=false,birdX=0,birdZ=0
 function flock(t,a,p,story,play){
   if(a.d>38)return
   const gap=distance2(p,a)
   const panic=gap<1.6**2||(gap<37&&(story?.rush||story?.fright>story?.now))
   const elapsed=t-last
   if(elapsed<0||elapsed>2){flight=-99;returning=false}
   if(elapsed<0||elapsed>.5)headings.fill(NaN)
   last=t
   if(panic&&t-flight>4.4){flight=t;play?.('wings')}
   const calm=story?.idx===2&&story.step===1?S(story.calm,0,4.28):0
   const d=t-flight,fade=(a.alpha??1)*(1-S(a.d,25,31))
   if(fade<=.001)return
   coverage=fade
   coat=7500
   for(let i=0;i<8;i++){
     const l=clamp((d-.041*i)/3.74,0,1),f=sin(l*PI),b=i*2.399
     const r=.58+.345*(i%3),phase=b+.14*t+.048*sin(t*2.96+i*1.83)
     let x=a.x+cos(phase)*r,z=a.z-1.94+sin(phase)*r*.72
     let walk=atan2(-sin(phase),.72*cos(phase))
     if(!i){
       // Preserve the white pigeon's last position at the end of Rade's
       // interaction, then let it return to its flock without teleporting.
       if(calm){
         const targetX=p.x+(a.x-p.x)*.28,targetZ=p.z+(a.z-p.z)*.28
         walk=atan2(targetX-x,targetZ-z)
         x=birdX=lerp(x,targetX,calm);z=birdZ=lerp(z,targetZ,calm);returning=true
       }else if(returning){
         const r=hypot(x-birdX,z-birdZ),a=min(1,max(0,elapsed)*.94/max(r,.001))
         walk=atan2(x-birdX,z-birdZ)
         x=birdX=lerp(birdX,x,a);z=birdZ=lerp(birdZ,z,a)
         if(a>=1)returning=false
       }
     }
     let yaw=walk,bank=0,pitch=0
     if(l>0&&l<1){
       const arc=3.7*l+b,s=sin(arc),c=cos(arc),dh=PI*cos(l*PI)
       const dx=3.6*(dh*s+3.7*f*c),dz=3.1*(dh*c-3.7*f*s)
       x+=f*3.6*s;z+=f*3.1*c
       const delta=atan2(dx,dz)-walk
       yaw+=atan2(sin(delta),cos(delta))*S(f,0,.084)
       bank=-.46*S(f,.085,.68)
       pitch=-atan2(dh*(1.36+.24*i),hypot(dx,dz))*.73*S(f,0,.18)
     }
     // A turn at the end of the feeding encounter used to reverse the
     // white pigeon in one frame. Limit rotations in radians per second.
     if(Number.isFinite(headings[i])){
       const delta=yaw-headings[i],turn=elapsed*(f>.006?18:5.5)
       yaw=headings[i]+clamp(atan2(sin(delta),cos(delta)),-turn,turn)
     }
     headings[i]=yaw
     const distance=hypot(p.x-x,p.z-z)
     dove(t,i,x,z,yaw,f,bank,pitch,fade,distance,phase*r/.088)
   }
   coat=0;coverage=1
   if(a.rightHand&&a.d<12){
     const y=base(a.x,a.z)+.009
     for(let i=0;i<19;i++){
       const b=(a.beat-.46+1-.005*i)%1,r=min(1,b*5.95),h=a.rightHand
       part(seed,0xd1984e,lerp(h.x,a.x+sin(i*3.41),r),lerp(h.y,y,r)+r*(1-r)*.6,lerp(h.z,a.z-1.05-.079*i,r),.009,.007,.014)
     }
   }
 }
 return {begin,finish,dog,flock,line,brick,dot,soft,shade,push,pop}
}
function distance2(p,a){return (p.x-a.x)**2+(p.z-a.z)**2}

// One smooth shadow silhouette for the articulated animal. No duplicate dark
// patches where upper/lower leg meet. World dimensions stay in metres.
function pawShadow(scene){
 const pairs=new Float32Array(16*4),radius=new Float32Array(16)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   uniforms:{bounds:{value:new T.Vector4()},pairs:{value:pairs},radius:{value:radius},power:{value:.37}},
   vertexShader:'varying vec2 p;uniform vec4 bounds;void main(){p=position.xz*bounds.xy+bounds.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 p;uniform vec4 pairs[16];uniform float radius[16],power;
   void main(){
     float d=20.;
     for(int i=0;i<16;i++){
       vec2 a=pairs[i].xy,b=pairs[i].zw-a;
       float u=clamp(dot(p-a,b)/max(.00001,dot(b,b)),0.,1.);
       d=min(d,length(p-a-u*b)-radius[i]);
     }
     float blur=.035+min(.046,fwidth(d));
     gl_FragColor=vec4(.024,.031,.055,(1.-smoothstep(-blur,blur,d))*power);
   }`
 })
 const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),mat)
 scene.add(m);m.visible=false;m.name='Senka Žuće'
 let n,c,s,x0,z0,x1,z1
 const sun=shared.sun.value
 function point(x,y,z){
   const a=c*x+s*z-sun.x*y/sun.y,b=-s*x+c*z-sun.z*y/sun.y
   pairs[n++]=a;pairs[n++]=b
   x0=min(x0,a);z0=min(z0,b);x1=max(x1,a);z1=max(z1,b)
 }
 return {
   start(x,y,z,a,opacity,on){
     if(!on)return
     x0=z0=Infinity;x1=z1=-Infinity
     n=0;c=cos(a);s=sin(a);m.position.set(x,y+.014,z)
     mat.uniforms.power.value=opacity*(.21+.19*S(sun.y,.14,.72))
     m.visible=true
   },
   link(w,x,y,z,u,v,l){
     if(!m.visible)return
     radius[n/4]=w;point(x,y,z);point(u,v,l)
   },
   commit(){
     if(!m.visible)return
     // Confine the sixteen capsule tests to the occupied ground rectangle.
     const w=x1-x0+.5,d=z1-z0+.5,x=(x1+x0)*.5,z=(z1+z0)*.5
     mat.uniforms.bounds.value.set(w,d,x,z)
     m.position.x+=x;m.position.z+=z;m.scale.set(w,1,d)
   },
   clear(){m.visible=false}
 }
}

