import * as T from 'three'
import {cityFinish,tread} from './car5-coat.js'
import {chassis,variants} from './car5-shape.js'

// Original vehicle studio. All surfaces are measured in metres; -Z is forward.
// The expensive geometry is shared by the entire fleet. Paint and rear LED
// intensity are per car. A cheaper set of silhouettes serves parked traffic.
const {sin,cos,abs,sqrt,exp,pow,PI,min,max,hypot}=Math, tau=2*PI
const {smoothstep:step,lerp:L,clamp}=T.MathUtils
const mix=(p,q,t)=>[L(p[0],q[0],t),L(p[1],q[1],t),L(p[2],q[2],t)]
const v=p=>new T.Vector3(...p)
const bell=(x,c,w)=>exp(-(((x-c)/w)**2))
const out=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
const black=0x090d12, coal=0x161c23, rubber=0x202329, gun=0x38414a, steel=0x7b8994
const silver=0xc7ced1,white=0xf3f5f6,deepRed=0x55040b,red=0xc71619,amber=0xff691e
const lightBlue=[2.1,3.25,4.9],ice=[.08,2.2,3.5],hot=[3.24,.016,.007],tail=[1.32,.006,.004]
const grayN=n=>[n,n,n]
const coat=(props={})=>new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.23,metalness:.42,clearcoat:.97,clearcoatRoughness:.12,...props})
const pbr=(roughness,metalness,props={})=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness,...props})
const basic=(props={})=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,...props})
const trimMaterial=coat({metalness:.32,roughness:.27})
const polymer=pbr(.66,.05)
const alloy=pbr(.285,.63)
const machined=pbr(.254,.53)
const bright=basic()
const chrome=pbr(.18,.78)
const soot=pbr(.54,.1)
const colors=new Map()
function rgb(c) {
  if(Array.isArray(c))return c
  if(c?.isColor)return c.toArray()
  if(!colors.has(c))colors.set(c,new T.Color(c).toArray())
  return colors.get(c)
}
function shade(c,n){const a=rgb(c);return [a[0]*n,a[1]*n,a[2]*n]}
const up=new T.Vector3(0,1,0),across=new T.Vector3(1,0,0)
const value=(c,u,w)=>typeof c==='function'?c(u,w):c

// Small indexed parametric surface builder. Geometric features share the
// same section equations, including shut lines and recessed lamp lenses.
class Surface {
  a=[]
  c=[]
  uv=[]
  index=[]
  seams=[]
  hem=[]
  hinges=[]
  // Adjacent patches may carry a different number of samples. Give each
  // joined boundary a shared tangent instead of welding unrelated vertices.
  rolled(n,m,fn){
    const base=this.a.length/3-(n+1)*(m+1)
    for(let j=0;j<=m;j++){
      const stride=j===0||j===m?1:n
      for(let i=0;i<=n;i+=stride){
        const dir=fn(i/n,j/m)
        if(dir)this.hem.push([base+j*(n+1)+i,...dir])
      }
    }
  }
  hinged(s,fn){
    const i=this.a.length/3
    fn()
    this.hinges.push([s,i,this.a.length/3])
  }
  vert(p,tint,u=0,w=0){
    this.a.push(...p)
    this.c.push(...rgb(tint))
    this.uv.push(u,w)
  }
  face(a,b,c,d,tint,uv=null){
    const k=this.a.length/3
    this.vert(a,tint,...(uv?.[0]||[0,0]))
    this.vert(b,tint,...(uv?.[1]||[1,0]))
    this.vert(c,tint,...(uv?.[2]||[1,1]))
    this.index.push(k,k+1,k+2)
    if(d){this.vert(d,tint,...(uv?.[3]||[0,1]));this.index.push(k,k+2,k+3)}
  }
  cap(points,c){
    const k=this.a.length/3
    for(const p of points)this.vert(p,c)
    for(let i=1;i<points.length-1;i++)this.index.push(k,k+i,k+i+1)
  }
  bridge(a,b,c){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      this.face(a[i],a[j],b[j],b[i],value(c,i/a.length,0))
    }
  }
  grid(n,m,f,c,loop=false){
    const k=this.a.length/3,s=n+1
    for(let j=0;j<=m;j++){
      for(let i=0;i<=n;i++){
        const u=i/n,w=j/m
        this.vert(f(u,w),value(c,u,w),u,w)
        if(i<n&&j<m){
          const p=k+j*s+i
          this.index.push(p,p+1,p+s,p+1,p+s+1,p+s)
        }
      }
      if(loop)this.seams.push(k+j*s,k+j*s+n)
    }
  }
  // Map a curved patch to one of the four cells of the optical sheet.
  // Encoded in unused UV space, so batching, instancing and hinges survive.
  optic(n,m,f,row,col=0x273341,left=0,right=1){
    const first=this.uv.length
    this.grid(n,m,f,col)
    for(let i=first;i<this.uv.length;i+=2){
      this.uv[i]=(521+494*L(left,right,this.uv[i]))/1024
      this.uv[i+1]=-9+(390-128*row+116*this.uv[i+1])/1024
    }
  }
  block(p,size,c,e=null){
    const rot=e?new T.Euler(...e):null,center=v(p)
    const square=(s)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
      const a=new T.Vector3(x*size[0]*.5,y*size[1]*.5,s*size[2]*.5)
      if(rot)a.applyEuler(rot)
      return a.add(center).toArray()
    })
    const f=square(-1),g=square(1)
    this.cap(f,c);this.cap(g,c);this.bridge(f,g,c)
  }
  round(p,sz,c,r=.014,angle=null,segments=2){
    // Analytic fillet on all twelve edges, rounded in three axes.
    const h=sz.map(x=>x/2),b=min(r,...h.map(a=>a*.91))
    const rot=angle?new T.Euler(...angle):null,center=v(p)
    const m=segments*2+1
    const coord=(i,d)=>{
      const j=i*m
      return j<=segments?-d+b*j/segments:d-b*(m-j)/segments
    }
    for(let q=0;q<3;q++)for(let s of [-1,1])this.grid(m,m,(u,w)=>{
      const a=(q+1)%3,l=(q+2)%3
      const t=[]
      t[q]=s*h[q];t[a]=coord(u,h[a]);t[l]=coord(w,h[l])
      const inside=t.map((x,i)=>clamp(x,-h[i]+b,h[i]-b))
      const P=v(t).sub(v(inside)).normalize().multiplyScalar(b).add(v(inside))
      if(rot)P.applyEuler(rot)
      return P.add(center).toArray()
    },c)
  }
  ellipsoid(p,sz,c,n=18,m=9,angle=null){
    const e=angle?new T.Euler(...angle):null,center=v(p)
    this.grid(n,m,(u,w)=>{
      const t=(w-.5)*(PI-.001),a=tau*u
      const P=new T.Vector3(sz[0]*cos(t)*sin(a),sz[1]*sin(t),sz[2]*cos(t)*cos(a))
      if(e)P.applyEuler(e)
      return P.add(center).toArray()
    },c,true)
  }
  tube(a,b,r,c,n=12,r2=r,caps=true){
    const dir=v(b).sub(v(a)).normalize()
    const u=dir.clone().cross(abs(dir.y)>.9?across:up).normalize()
    const w=dir.clone().cross(u)
    const circle=(p,r,i)=>v(p).addScaledVector(u,r*cos(tau*i)).addScaledVector(w,r*sin(tau*i)).toArray()
    this.grid(n,1,(i,j)=>circle(j?b:a,j?r2:r,i),c,true)
    if(caps)for(const j of [0,1])this.cap(Array.from({length:n},(_,i)=>circle(j?b:a,j?r2:r,i/n)),value(c,0,j))
  }
  pipe(pts,r,c,n=6,cap=false){
    if(pts.length<2)return
    const center=pts.map(v)
    const U=[],W=[]
    let ax
    for(let i=0;i<pts.length;i++){
      const d=center[min(pts.length-1,i+1)].clone().sub(center[max(0,i-1)]).normalize()
      if(!ax||abs(ax.dot(d))>.981)ax=d.clone().cross(abs(d.y)>.9?across:up).normalize()
      const w=d.clone().cross(ax).normalize()
      ax=w.clone().cross(d)
      U.push(ax);W.push(w)
    }
    const P=(a,t)=>{
      const i=Math.round(t*(pts.length-1)),rad=value(r,t,0)
      return center[i].clone().addScaledVector(U[i],rad*cos(tau*a)).addScaledVector(W[i],rad*sin(tau*a)).toArray()
    }
    this.grid(n,pts.length-1,P,c,true)
    if(cap)for(let i of [0,1])this.cap(Array.from({length:n},(_,k)=>P(k/n,i)),value(c,0,i))
  }
  build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.a,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const n=g.attributes.normal
    const a=new T.Vector3(),b=new T.Vector3()
    for(let i=0;i<this.seams.length;i+=2){
      const x=this.seams[i],y=this.seams[i+1]
      a.fromBufferAttribute(n,x).add(b.fromBufferAttribute(n,y)).normalize()
      n.setXYZ(x,a.x,a.y,a.z);n.setXYZ(y,a.x,a.y,a.z)
    }
    for(const [i,x,y,z] of this.hem){
      a.set(x,y,z).normalize()
      if(a.dot(b.fromBufferAttribute(n,i))<0)a.negate()
      n.setXYZ(i,a.x,a.y,a.z)
    }
    if(this.hinges.length)g.userData.hinges=this.hinges
    g.computeBoundingSphere()
    return g
  }
}
function add(root,geometry,material,cast=true,receive=cast){
  const m=new T.Mesh(geometry,material)
  m.castShadow=cast;m.receiveShadow=receive;root.add(m);return m
}
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function curve(nodes,t){
  const x=t*(nodes.length-1),i=min(nodes.length-2,Math.floor(x)),u=x-i
  const a=nodes[max(i-1,0)],b=nodes[i],c=nodes[i+1],d=nodes[min(nodes.length-1,i+2)]
  return b.map((v,k)=>v+.5*u*(c[k]-a[k]+u*(2*a[k]-5*v+4*c[k]-d[k]+u*(3*(v-c[k])+d[k]-a[k]))))
}
const path=(n,nodes)=>samples(n,t=>curve(nodes,t))

// Cross sections. The side silhouette and the radial cutout of each wheel
// are independent; drawing them from one function prevents panel gaps.
const nose=-2.058,stern=2.049,frontAxle=-1.292,rearAxle=1.274
const radius=.347,archRadius=.391,sill=.145
const frontBend=z=>pow(clamp((-z-1.68)/(-nose-1.68),0,1),1.72)
const rearBend=z=>pow(clamp((z-1.66)/(stern-1.66),0,1),1.72)
const hip=z=>bell(z,rearAxle,.54)
const shoulder=z=>bell(z,frontAxle,.52)
function width(z){
  return .888+.049*shoulder(z)+.078*hip(z)-.144*frontBend(z)-.151*rearBend(z)
}
function center(z){
  return .813+.079*step(z,-1.16,1.72)-.145*step(-z,.888,2.14)+.029*step(z,1.58,2.08)
}
function crown(u,z){
  const f=abs(u)
  const line=.017*bell(f,.78,.244)+.053*bell(f,.824,.248)*hip(z)+.016*bell(f,.76,.236)*rearBend(z)
  const scoop=.088*shoulder(z)*bell(f,.828,.267)
  const ridges=.023*bell(f,.59,.083)*bell(z,-1.52,.63)
  return center(z)+line+scoop+ridges-.009*f*f-.043*pow(f,17)
}
const top=z=>crown(1,z)
function sideX(y,z){
  const t=clamp((y-sill)/(top(z)-sill),0,1)
  const f=abs(z-(z<0?frontAxle:rearAxle)),rim=hypot(f,max(0,y-radius))
  const press=.046*bell(t,.235,.19)*(.48+.52*bell(z,.094,.94))
  const belt=.015*bell(t,.789+.035*z,.091)
  const concave=.022*bell(t,.56,.189)*bell(z,.27,.86)+.021*bell(t,.34+.19*z,.117)*bell(z,.57,.51)
  const flare=.016*bell(rim,.399,.081)
  const edge=1-.59*(frontBend(z)+rearBend(z))
  const corners=frontBend(z)+rearBend(z)
  const roll=(1-step(t,.014,.33))*(.022+.021*corners)
  return width(z)-roll+((-press-concave+belt+.016*bell(t,.79,.26))*edge+flare)*(1-pow(t,8))
}
function station(z,u){
  const f=abs(u)
  return z+(.133*frontBend(z)-.117*rearBend(z))*pow(f,4.05)
}
function side(s,y,z,offset=0){
  return [s*(sideX(y,z)+offset),y,station(z,1)+.043*(frontBend(z)-rearBend(z))*(1-step(y,sill,.403))]
}
function upper(u,z,offset=0){
  return [u*width(z),crown(u,z)+offset,station(z,u)+.052*frontBend(z)*(1-u*u)]
}
function fascia(s,u,t,offset=0){
  const z=s<0?nose:stern
  const y=L(sill,crown(u,z),t)
  const x=u*sideX(y,z)
  const sides=1-pow(abs(u),5)
  const cheek=bell(abs(u),.82,.16)
  const shape=s<0
    ? sides*(.038*bell(t,.557,.1)-.053*bell(t,.28,.165)+.04*bell(t,.037,.073)+.036*cheek)
    : sides*(-.048*bell(t,.665,.085)-.032*bell(t,.488,.14)+.072*bell(t,.352,.084)+.041*bell(t,.888,.09)+.059*cheek-.026)
  const lip=s<0?.052*pow(t,4.2)*(1-u*u):0
  return [x,y,station(z,u)+lip+s*(offset+shape*min(1,5*t,8*(1-t))-.043*(1-step(y,sill,.403)))]
}
function chJamb(s,d){
  d.block([s*.791,.239,-.04],[.118,.015,1.214],0x323941)
  d.block([s*.814,.247,-.09],[.041,.004,.607],steel)
  d.block([s*.814,.25,-.09],[.014,.003,.438],gun)
}
function edgeTangent(s,v,z){
  const bend=Math.sign(z)*step(abs(z),1.653,2.045)
  const lean=v===1?.739:.135*(v-.54)
  return [s,lean,bend*.84]
}
function lipTangent(u,z,end){
  if(abs(u)>.999)return edgeTangent(Math.sign(u),1,z)
  return end?[.54*u*u*u,.96,Math.sign(z)*.69]:null
}
function noseTangent(s,u,w){
  if(abs(u)>.999)return edgeTangent(Math.sign(u),w,s*2.049)
  return w===1?lipTangent(u,s*2.049,true):null
}
function outerSkin(p,t,d){
  // Bonnet and rear hatch. Only the perimeter shelf continues into the cabin.
  for(const [z0,z1,n] of [[nose,-.751,17],[1.316,stern,12]]){
    p.grid(40,n+1,(u,w)=>upper(u*2-1,L(z0,z1,w)),white)
    p.rolled(40,n+1,(u,w)=>lipTangent(2*u-1,L(z0,z1,w),w===(z0<0?0:1)))
  }
  for(const s of [-1,1]){
    p.hinged(s,()=>p.grid(7,16,(u,w)=>upper(s*(.842+u*.158),L(-.751,.644,w)),white))
    p.rolled(7,16,u=>u===1&&edgeTangent(s,1,0))
    p.grid(8,8,(u,w)=>upper(s*(.755+u*.245),L(.644,1.316,w)),white)
    p.rolled(8,8,u=>u===1&&edgeTangent(s,1,0))
    // Deep stamped threshold, two jambs and the opening for a real door.
    const doorPoint=(u,w,k=0)=>{const z=L(-.751,.644,u);return side(s,L(.219,top(z),w),z,k)}
    p.grid(17,1,(u,w)=>side(s,L(sill,.219,w),L(-.751,.644,u)),grayN(.62))
    p.hinged(s,()=>{
      p.grid(16,17,(u,w)=>doorPoint(u,w),(u,w)=>grayN(.63+.37*step(w,0,.34)))
      p.rolled(16,17,(u,w)=>w===1&&edgeTangent(s,1,0))
      p.grid(12,1,(u,w)=>mix(doorPoint(u,0),[s*.718,.239,L(-.751,.644,u)],w),grayN(.45))
      for(const u of [0,1])p.grid(12,2,(v,w)=>mix(doorPoint(u,v),[s*.726,L(.237,top(u?.644:-.751),v),u?.605:-.704],w),grayN(.68))
    })
    d.block([s*.719,.192,-.052],[.186,.089,1.405],black)
    chJamb(s,d)
    for(const u of [0,1]){
      const z=u?.661:-.772
      d.block([s*.688,.499,z],[.239,.575,.041],black)
    }
    const strip=(z0,z1,n,cut=null)=>{
      p.grid(n,10,(u,w)=>{
        const z=cut?cut-archRadius*cos(PI*u):L(z0,z1,u)
        const lower=cut?radius+archRadius*sin(PI*u):sill
        return side(s,L(lower,top(z),w),z)
      },(u,w)=>grayN(.7+.3*step(w,0,.36)))
      p.rolled(n,10,(u,w)=>{
        const z=cut?cut-archRadius*cos(PI*u):L(z0,z1,u)
        return w===1||z===nose||z===stern?edgeTangent(s,w,z):null
      })
    }
    strip(nose,frontAxle-archRadius,12)
    strip(frontAxle+archRadius,-.751,5)
    strip(.644,rearAxle-archRadius,8)
    strip(rearAxle+archRadius,stern,12)
    for(const axle of [frontAxle,rearAxle]){
      strip(0,0,22,axle)
      const edge=(u,r,x)=>{
        const y=radius+sin(u*PI)*r,z=axle-cos(u*PI)*r
        return side(s,y,z,x)
      }
      // Rolled metal lip and insulated arch liners.
      p.grid(22,2,(u,w)=>edge(u,archRadius+.033*w,.002+.003*sin(w*PI)),grayN(.86))
      t.grid(22,1,(u,w)=>edge(u,archRadius-.012*w,.005-.009*w),black)
      d.grid(22,1,(u,w)=>mix(edge(u,archRadius-.012,-.005),[s*.567,radius+.38*sin(u*PI),axle-.38*cos(u*PI)],w),0x08090b)
      for(const j of [-1,1]){
        const z=axle+j*archRadius
        d.grid(2,1,(u,w)=>[s*L(.575,sideX(L(sill,radius,u),z),w),L(sill,radius,u),z],black)
      }
    }
    const skirt=(u,w)=>{
      const z=L(frontAxle+archRadius,rearAxle-archRadius,u)
      const y=.116+.022*sin(PI*u)+.05*w+.018*step(u,.67,1)*w
      return side(s,y,z,.013+.014*sin(PI*w))
    }
    t.grid(19,4,skirt,coal)
    t.pipe(samples(16,u=>skirt(u,.06)),.006,gun,5)
    d.grid(16,1,(u,w)=>mix(skirt(u,0),[s*.58,.143,L(frontAxle+archRadius,rearAxle-archRadius,u)],w),black)
  }
  d.block([0,.278,0],[1.222,.257,3.82],0x08090b)
  for(const s of [-1,1]){
    p.grid(32,21,(u,w)=>fascia(s,2*u-1,w),(u,w)=>grayN(.57+.43*step(w,0,.38)-.29*bell(w,.647,.093)))
    p.rolled(32,21,(u,w)=>noseTangent(s,2*u-1,w))
  }
}


// The four pieces of glazing meet the same curved corner rails. The side
// opening narrows at the rear, with a broad buttress over the rear axle.
function sideGlass(s,u,w,off=0){
  const x=L(.772+.019*sin(PI*u)-.018*u,.604+.021*sin(PI*u)-.013*u,w)+.032*sin(PI*w)
  const z=L(L(-.882,1.423,u),L(-.156,.722,u),w)
  const lowZ=L(-.882,1.423,u),lowX=.772+.019*sin(PI*u)-.018*u
  const base=crown(lowX/width(lowZ),lowZ)
  const high=1.305+.039*sin(PI*u)-.032*u
  return [s*(x+off),L(base,high,w)+.038*sin(PI*w),z]
}
function screen(s,u,w,off=0){
  const side=sideGlass(1,s<0?0:1,w)
  const z=side[2]+s*L(s<0?.19:.16,s<0?.093:.061,w)*(1-u*u)
  const base=sideGlass(1,s<0?0:1,0),z0=base[2]+s*(s<0?.19:.16)*(1-u*u)
  const y0=crown(base[0]*u/width(z0),z0)
  const y1=sideGlass(1,s<0?0:1,1)[1]+.036*(1-u*u)
  return [side[0]*u,L(y0,y1,w)+.038*sin(PI*w)+off*.83,z+s*off*.56]
}
function roof(u,w,off=0){
  const edge=sideGlass(1,w,1)
  return [edge[0]*u,edge[1]+.036*(1-u*u)+off,L(screen(-1,u,1)[2],screen(1,u,1)[2],w)]
}
function glazing(p,t,d,ch,g){
  // Roof, panoramic roof glass inset, surround and shark-fin antenna.
  p.grid(16,9,(u,w)=>roof(u*2-1,w),white)
  t.grid(14,8,(u,w)=>roof((u*2-1)*(.928-.022*w),w*.964+.018,.004),0x10151a)
  for(const s of [-1,1]){
    const edge=(w)=>.925+.015*sin(PI*w)-.024*pow(w,6)
    const pane=(u,w)=>screen(s,(u*2-1)*edge(w),L(.079,.954,w),.003)
    const paneStart=g.uv.length
    g.grid(16,7,pane,0x506478)
    if(s>0)for(let i=paneStart+1;i<g.uv.length;i+=2)g.uv[i]=-2-g.uv[i]
    for(const j of [-1,1]){
      t.grid(3,12,(u,w)=>screen(s,j*L(edge(w),1.004,u),L(.079,.954,w),.003),black)
      p.grid(3,16,(u,w)=>screen(s,j*(.956+u*.044),w,.008+.004*sin(u*PI)),white)
    }
    for(const [lo,hi] of [[0,.08],[.953,1.002]])t.grid(22,2,(u,w)=>screen(s,u*2-1,L(lo,hi,w),.004),black)
    if(s<0){
      for(const shift of [0,.78]){
        const F=(u,w)=>screen(s,-.927+shift+u*.896,w,.014)
        d.pipe(samples(8,u=>F(u,.086+.041*u)),.009,coal,6)
        t.pipe(samples(7,u=>F(.85-.53*u,.041+.075*u)),.007,black,5)
      }
    }else{
      // The heater grid is filtered in the glass shader. The lens lives
      // under the surround, with the brake emitters attached later.
      t.grid(12,1,(u,w)=>screen(1,(u-.5)*.778,.846+.115*w,-.006),black)
    }
    const wind=(u,w)=>L(.052+.17*pow(u,4),.945-.024*pow(1-u,4),w)
    const edge0=w=>.025+.026*pow(w,4)+.007*pow(1-w,6)
    const edge1=w=>.902-.155*pow(w,2.15)
    const paneSide=(u,w,offset=0)=>sideGlass(s,L(edge0(w),edge1(w),u),wind(u,w),offset)
    // The cut follows the B-pillar instead of tearing the glass when entering.
    const split=.644
    const sidePart=(batch,n,m,fn,col,start=0,end=1,cut=split)=>{
      const draw=(a,b)=>batch.grid(Math.max(1,Math.round(n*(b-a)/(end-start))),m,(u,w)=>fn(L(a,b,u),w),col)
      if(start<cut)batch.hinged(s,()=>draw(start,min(cut,end)))
      if(end>cut)draw(max(cut,start),end)
    }
    sidePart(g,17,8,paneSide,0x4c5c6b)

    p.grid(4,14,(u,w)=>sideGlass(s,L(0,edge0(w),u),w,.003+.005*sin(u*PI)),white)
    p.grid(7,14,(u,w)=>sideGlass(s,L(edge1(w)-.032,1,u),w,.003+.009*sin(u*PI)),white)
    p.grid(3,3,(u,w)=>sideGlass(s,.058*u,.095*w,.002),white)
    sidePart(p,27,3,(u,w)=>sideGlass(s,u,L(0,wind(clamp((u-.025)/.877,0,1),0)+.026,w),.002),white,.056,1,.662)
    p.grid(24,2,(u,w)=>sideGlass(s,u,L(.913,1,w),.004),white)
    sidePart(t,23,2,(u,w)=>paneSide(u,w*.064,.009),black)
    sidePart(t,23,2,(u,w)=>paneSide(u,.941+.059*w,.009),black)
    for(const [a,b] of [[0,.025],[.595,.689],[.952,1.008]])sidePart(t,4,12,(u,w)=>paneSide(u,w,.01),black,a,b)
    for(const w of [.017,.981]){
      ch.hinged(s,()=>ch.pipe(samples(12,u=>paneSide(u*split,w,.015)),.005,steel,5))
      ch.pipe(samples(9,u=>paneSide(L(split,1,u),w,.015)),.005,steel,5)
    }
    t.pipe(samples(12,w=>paneSide(.967,w,.012)),.012,black,6)
    p.pipe(samples(16,w=>sideGlass(s,0,w,.004)),.017,white,8)
    p.pipe(samples(16,w=>sideGlass(s,1,w,.003)),.021,white,8)
    p.pipe(samples(16,u=>sideGlass(s,u,1,.003)),.012,white,7)
    // Window-to-body step and flush side mirrors.
    const belt=u=>sideGlass(s,u,0,.001)
    t.hinged(s,()=>t.pipe(samples(15,u=>belt(.662*u)),.0055,black,5))
    t.pipe(samples(9,u=>belt(.662+.338*u)),.0055,black,5)
    const before=[t,p,ch].map(m=>m.a.length/3)
    const foot=sideGlass(s,.094,.08)
    t.tube(foot,[s*.928,.938,-.704],.031,black,8,.018)
    t.ellipsoid([s*.948,.965,-.729],[.119,.053,.079],black,16,8,[.1,s*.21,-s*.04])
    p.ellipsoid([s*.949,.98,-.734],[.117,.046,.077],white,16,7,[.1,s*.21,-s*.04])
    ch.ellipsoid([s*.962,.966,-.671],[.094,.037,.009],0x8d9ba8,14,6,[0,s*.21,0])
    t.pipe(samples(7,u=>[s*(.899+.158*u),.967+.005*u,-.805+.062*u*u]),.005,steel,5)
    ;[t,p,ch].forEach((m,i)=>m.hinges.push([s,before[i],m.a.length/3]))
  }
  t.ellipsoid([0,1.353,.605],[.019,.044,.089],black,9,6,[.38,0,0])
}
function interior(d,t,ch,l){
  const hide=0x272930,inner=0x191c20,saddle=0x6b3727,piping=0xbe7e55
  d.block([0,.333,.225],[1.45,.127,2.13],0x101113)
  d.block([0,.553,1.072],[1.433,.408,.721],inner)
  d.round([0,.472,-.006],[.218,.221,.948],inner,.042,null,1)
  d.round([0,.583,.162],[.22,.107,.371],hide,.034,null,1)
  d.block([0,.576,-.773],[1.424,.397,.162],black)
  d.round([0,.824,-.692],[1.484,.14,.385],hide,.068,null,1)
  d.round([0,.835,1.289],[1.369,.096,.443],inner,.055,null,1)
  d.round([0,.855,.954],[1.38,.226,.148],hide,.051,[.185,0,0],1)
  d.round([0,.875,.836],[.296,.204,.076],saddle,.03,[.185,0,0],1)
  for(let side of [-1,1]){
    d.round([side*.358,.889,.879],[.439,.174,.109],saddle,.04,[.185,0,0],1)
    d.block([side*.564,.925,.813],[.053,.148,.026],coal,[.11,0,-side*.292])
    d.block([side*.564,.925,.795],[.044,.148,.003],0x202326,[.11,0,-side*.292])
  }
  t.round([0,.948,-.503],[.33,.182,.034],0x0b0c0f,.016,null,1)
  // Central display, dash strip, hazard switch and gear selector.
  l.block([0,.949,-.484],[.297,.146,.004],0x142736)
  l.block([0,.949,-.48],[.002,.139,.002],0x607e88)
  for(let i=0;i<4;i++){
    l.block([-.092,.988-.027*i,-.48],[.097-i*.009,.005,.002],i?0x88adb6:0xffbb67)
    l.block([-.014,.988-.027*i,-.48],[.009,.007,.002],i?0x306278:0xf07f32)
  }
  l.pipe([[.014,.968,-.48],[.06,.968,-.48],[.096,.929,-.48],[.138,.929,-.48]],.003,0x8eb4c7,4)
  ch.block([0,.836,-.491],[1.331,.019,.018],steel)
  l.block([0,.849,-.488],[1.36,.004,.018],0x88c0c7)
  l.block([0,.78,-.485],[.037,.018,.012],red)
  d.round([0,.6,-.211],[.128,.041,.213],coal,.016,null,1)
  ch.block([0,.619,-.211],[.065,.004,.163],steel)
  t.tube([0,.62,-.22],[0,.696,-.197],.021,coal,8,.032)
  ch.tube([0,.697,-.197],[0,.707,-.194],.032,steel,10,.025)
  d.round([-.361,.898,-.584],[.367,.179,.166],hide,.058,null,1)
  for(const x of [-.433,-.293]){
    l.pipe(samples(13,u=>[x+.049*cos(.76*PI+4.75*u),.922+.049*sin(.76*PI+4.75*u),-.494]),.003,0x76bdcc,4)
    l.pipe([[x,.922,-.493],[x-.024,.947,-.493]],.002,0xf56e46,4)
  }
  d.round([0,1.204,-.377],[.207,.069,.038],black,.014,null,1)
  d.tube([0,1.215,-.375],[0,1.324,-.235],.01,coal,6)
  for(const s of [-1,1]){
    const x=.365*s
    // Base rails and footwell complete the sill seen while stepping in.
    d.block([x,.39,-.014],[.421,.094,.539],black)
    for(const k of [-1,1]){
      d.block([x+k*.191,.399,-.016],[.037,.051,.613],gun)
      d.block([x+k*.19,.425,-.021],[.014,.006,.561],steel)
    }
    d.block([x,.4,-.467],[.463,.009,.412],0x202124)
    d.block([s*.586,.457,-.046],[.019,.041,.166],steel)
    ch.block([s*.603,.463,-.046],[.015,.021,.107],silver)
    d.block([s*.536,.785,-.49],[.231,.074,.041],black)
    for(let i=-1;i<2;i++)ch.block([s*.536,.785+i*.019,-.467],[.221,.005,.013],steel)
    d.round([x,.951,.233],[.468,.468,.168],saddle,.081,[.155,0,0],1)
    d.round([x,.943,.15],[.354,.457,.092],hide,.047,[.155,0,0],1)
    d.round([x,1.182,.302],[.264,.149,.11],hide,.044,[.13,0,0],1)
    d.round([x,1.019,.931],[.271,.136,.133],hide,.046,[.132,0,0],1)
    for(const k of [-1,1]){
      ch.tube([x+k*.077,.994,.207],[x+k*.077,1.18,.295],.011,steel,7)
      d.pipe(path(6,[[x+k*.155,.733,.066],[x+k*.159,.914,.096],[x+k*.142,1.152,.134]]),.003,piping,4)
      d.pipe(path(7,[[x+k*.17,.539,-.242],[x+k*.177,.551,-.11],[x+k*.165,.551,.127]]),.003,piping,4)
      d.pipe([[x+k*.045,1.091,.13],[x,1.053,.125]],.005,piping,4)
    }
    for(let row=0;row<5;row++){
      d.block([x,.553,-.203+row*.061],[.292,.004,.005],0x101115)
      d.block([x,.8+.048*row,.081+.0075*row],[.302,.006,.007],0x15181d)
    }
    d.round([x,.472,-.016],[.485,.151,.557],saddle,.072,null,1)
    d.round([x,.519,-.065],[.379,.066,.426],hide,.031,null,1)
    d.round([x,.654,.207],[.486,.24,.181],saddle,.043,null,1)
    d.hinged(s,()=>{
      d.round([s*.754,.517,-.053],[.096,.568,1.326],inner,.037,null,1)
      d.round([s*.705,.578,-.059],[.084,.277,1.174],saddle,.037,null,1)
      d.round([s*.682,.581,-.153],[.125,.071,.636],black,.022,null,1)
      d.round([s*.728,.788,-.066],[.067,.061,1.341],hide,.029,null,1)
      d.block([s*.698,.729,-.063],[.008,.009,1.173],steel)
      d.block([s*.647,.671,-.343],[.024,.033,.164],steel)
      d.block([s*.645,.588,-.295],[.014,.019,.166],gun)
      for(let i=0;i<4;i++)d.block([s*.637,.59,-.343+.033*i],[.015,.021,.022],0x9fa3a7)
      d.block([s*.66,.709,-.041],[.009,.005,1.015],0x79c5cd)
      d.block([s*.695,.355,-.452],[.017,.146,.298],black)
      for(let i=0;i<5;i++)d.block([s*.684,.301+.027*i,-.452],[.011,.006,.244],gun)
      d.block([s*.699,.412,.474],[.011,.029,.131],deepRed)
    })
  }
  d.pipe(samples(23,u=>[-.364+.162*cos(tau*u),.944+.142*sin(tau*u),-.381-.063*sin(tau*u)]),.015,black,7)
  t.round([-.364,.948,-.382],[.277,.081,.062],coal,.022,null,1)
  ch.tube([-.364,.947,-.354],[-.364,.947,-.345],.027,steel,10)
  t.tube([-.364,.947,-.345],[-.364,.947,-.341],.021,black,10)
}
function panelLines(t,d,ch){
  for(let s of [-1,1]){
    // Feature lines are sampled from the actual panel at their height.
    const p=(y,z)=>side(s,y,z,.002)
    for(let z0 of [-.751,.644]){
      d.pipe(samples(16,u=>p(L(.219,top(z0),u),z0)),.0046,black,4)
      d.pipe(samples(6,u=>upper(s*L(.998,.862,u),z0,.001)),.0043,black,4)
    }
    d.pipe(samples(21,u=>p(.22,L(-.751,.644,u))),.0045,black,4)
    const y=top(.49)-.078
    t.hinged(s,()=>t.round(out(side(s,y,.484),s*.006),[.022,.036,.172],black,.011,null,1))
    ch.hinged(s,()=>ch.round(out(side(s,y,.484),s*.017),[.009,.019,.142],steel,.004,null,1))
    d.pipe(samples(24,u=>upper(s*L(.593,.736,u),L(-1.996,-.904,u),.0006)),.0043,black,5)
    d.pipe(samples(16,u=>upper(s*L(.73,.834,u),L(1.463,1.991,u),.001)),.0044,black,5)
    const vent=(u,w)=>{
      const z=-.877+.094*u
      return side(s,.542-.09*u+.126*w,.019*w+z,.006)
    }
    t.grid(3,4,vent,0x13161a)
    for(let i=0;i<3;i++)ch.pipe(samples(3,u=>out(vent(.07+.76*u,.16+.29*i),s*.006)),.005,gun,4)
    // Recessed metal edge along the rocker and a side repeater.
    ch.pipe(samples(19,u=>side(s,.149+.024*sin(PI*u),L(-.873,.845,u),.032)),.005,0x707986,4)
    t.pipe(samples(5,u=>side(s,.681-.043*u,-.871+.071*u,.009)),.005,0xe27a24,4)
    if(s===1)d.pipe(samples(22,u=>side(s,.709+.064*sin(tau*u),.885+.073*cos(tau*u),.004)),.0027,coal,4)
  }
}


// Plate typography is rasterised just once. Both ends use the same texture.
const plateMaterials=[]
function plateMaterial(i){
  if(plateMaterials[i])return plateMaterials[i]
  if(typeof document==='undefined')return pbr(.48,.1)
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=106
  const c=canvas.getContext('2d');c.scale(.5,.5)
  c.fillStyle='#e1e3de';c.fillRect(0,0,1024,212)
  c.fillStyle='#053979';c.fillRect(0,0,95,212)
  c.fillStyle='#eee';c.font='bold 33px Arial';c.textAlign='center';c.fillText('SRB',48,170)
  c.strokeStyle='#191c1d';c.lineWidth=6;c.strokeRect(4,4,1016,204)
  c.font='bold 161px Arial';c.fillStyle='#17191b'
  c.fillText('SV',209,163,186);c.fillText(['035-KR','414-BT','252-AC','180-RS','235-PV','029-MZ'][i],684,163,601)
  c.fillStyle='#b11c25';c.beginPath();c.moveTo(311,62);c.lineTo(375,62);c.lineTo(375,123);c.lineTo(343,142);c.lineTo(311,123);c.closePath();c.fill()
  c.fillStyle='#efefea';c.fillRect(338,63,10,72);c.fillRect(312,91,62,9)
  c.fillStyle='#181c1f';c.font='bold 33px Arial';c.fillText('СВ',343,180)
  for(const x of [103,975])for(const y of [24,188]){
    c.fillStyle='#606264';c.beginPath();c.arc(x,y,6.7,0,tau);c.fill()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return plateMaterials[i]=pbr(.38,.07,{map:texture})
}
function plates(d,b){
  for(const s of [-1,1]){
    const z=s<0?-2.074:2.045,y=s<0?.345:.53
    d.round([0,y,z-s*.019],[.552,.137,.036],0x101418,.012,null,1)
    b.face([-s*.26,y-.054,z],[s*.26,y-.054,z],[s*.26,y+.054,z],[-s*.26,y+.054,z],white)
    d.block([0,y+.065,z-s*.036],[.56,.017,.051],black)
  }
}
function fasciaDetails(p,d,t,ch,l,b){
  const F=(u,h,o=0)=>fascia(-1,u,h,o)
  const R=(u,h,o=0)=>fascia(1,u,h,o)
  const ribbon=(mesh,fn,height,c,n=24)=>{
    mesh.grid(n,1,(u,w)=>out(fn(u),0,(w-.5)*height,0),c)
  }
  // The right and left sides share the lamp and air duct profiles.
  for(const s of [-1,1]){
    const head=(u,w,k=0)=>{
      const x=s*(.339+.612*u+.038*w-.014*pow(u,6))
      const lo=.614+.054*u+.043*pow(u,3),h=.196-.038*u
      return F(x,lo+w*h,.012+k)
    }
    t.optic(16,4,head,0,0x16222f)
    ch.pipe(samples(17,u=>head(u,.988,.004)),.008,gun,6)
    l.pipe(samples(18,u=>head(u,.846,.009)),u=>.009+.002*sin(u*PI),lightBlue,7,true)
    l.pipe(samples(9,u=>head(1-.088*u,.835-.708*u,.009)),.008,lightBlue,6)
    ch.pipe(samples(17,u=>head(u,.037,.007)),.004,steel,5)
    // High intensity cores and the physical outer light guides remain
    // separate from the reflectors, so their glow also works at dusk.
    for(let i=0;i<2;i++){
      const f=.14+i*.191
      const [x,y,z]=head(f,.43,.011)
      l.ellipsoid([x,y,z],[.011,.01,.004],lightBlue,8,3)
    }
    for(let i=0;i<4;i++){
      const f=.506+i*.095
      l.grid(1,1,(u,w)=>head(f+.045*u+.012*w,.386+.144*w,.014),0xd3e7fc)
    }
    // Tapered lens continues over the curved outer corner of the fender.
    const brow=(u,w)=>{
      const a=head(1,w,.002)
      const q=side(s,L(a[1],.684,u),L(nose,-1.815,u),.011)
      return mix(a,q,step(u,0,.34))
    }
    t.optic(7,2,brow,0,0x13191f,.885,.991)
    l.grid(6,1,(u,w)=>out(brow(u,.79+.099*w),s*.005),0xbdd4e8)
    l.grid(4,1,(u,w)=>out(brow(.46+.415*u,.325+.127*w),s*.009),0xf9983a)
    const duct=(u,w,k=.013)=>F(s*(.72+.229*u+.043*w-.028*u*w),.133+.386*w+.042*u,k)
    d.grid(7,4,(u,w)=>duct(u,w),black)
    t.pipe(samples(6,u=>duct(0,u,.018)),.017,coal,6)
    for(let i=0;i<3;i++)t.pipe(samples(5,u=>duct(u,.173+i*.259,.021)),.01,gun,5)
    l.pipe(samples(8,u=>duct(.913,u*.662+.238,.022)),.007,[.72,1.05,1.27],6)
    const grill=(u,w,k=.011)=>F(s*u*(.692-.114*w),.118+.402*w+.038*u*u,k)
    t.optic(14,5,(u,w)=>grill(u,w),2,0x0e1218)
    for(let i=0;i<2;i++)d.grid(9,1,(u,w)=>grill(u,.26+i*.445+w*.017,.014),0x303940)
    ch.pipe(samples(14,u=>grill(u,1,.017)),.007,gun,6)
    const flat=(u,w)=>F(s*u,.058*w+.02*pow(1-u,3),.041)
    t.grid(12,2,flat,coal)
    d.grid(12,1,(u,w)=>mix(flat(u,0),[s*.813*u,.129,-1.734],w),black)
    // Recessed smoked light bar, C-shaped running lamps, floating brake blades.
    const lamp=(u,w,k=.016)=>R(s*u*(.965+.028*w),.673+.032*pow(u,5)-.058*step(u,.42,.63)+(.126+.076*step(u,.31,.68))*w,k)
    t.grid(20,5,(u,w)=>lamp(u,w),0x1e0a10)
    t.optic(13,5,(u,w)=>lamp(.544+.439*u,.079+.845*w,.021),1,0x260a11)
    d.grid(26,2,(u,w)=>lamp(u,w*.093,.022),black)
    ch.pipe(samples(21,u=>lamp(u,.984,.023)),.004,0x453c40,5)
    const arc=u=>lamp(u,.728+.05*step(u,.32,.68),.027)
    l.pipe(samples(24,arc),.0065,tail,5)
    l.pipe(samples(17,u=>lamp(.065+.452*u,.486,.027)),.0028,0x901017,4)
    l.pipe(samples(16,u=>lamp(.564+.408*u,.884-.312*pow(u,7),.031)),.0042,0xff4440,4)
    l.pipe(samples(12,u=>lamp(.552+u*.43,.698-.464*pow(u,6),.029)),.0084,[1.85,.014,.007],5)
    l.pipe(samples(11,u=>lamp(.992-u*.332,.227+.036*u,.031)),.0053,tail,5)
    for(let k=0;k<8;k++){
      const x=.594+.043*k
      b.grid(2,1,(u,w)=>lamp(x+.027*u+.051*w,.257+.325*w,.031),hot)
      ch.grid(1,1,(u,w)=>lamp(x+.024*u+.01*w,.169+.054*w,.033),0xb9524b)
    }
    const wrap=(u,w,k=.009)=>{
      const a=lamp(1,w,.018)
      const z=stern-.326*u
      const y=L(a[1],.775,u*.98)
      const xyz=side(s,y,z,k)
      return mix(a,xyz,step(u,0,.299))
    }
    t.optic(11,3,(u,w)=>wrap(u,w),3,0x281318)
    l.pipe(samples(14,u=>wrap(u,.781,.018)),u=>.0068*(1-u*.91),tail,5)
    l.pipe(samples(14,u=>wrap(u,.261+.431*u,.018)),u=>.006*(1-u*.94),tail,5)
    // Swaged crease through the bumper corners and thin reverse strips.
    const crease=(u,w,k)=>R(s*(.53+.443*u+.046*w),.523+.092*u+.036*w,k)
    t.grid(10,2,(u,w)=>crease(u,w,.018),0x291419)
    ch.pipe(samples(9,u=>crease(.071+.66*u,.52,.024)),.005,steel,5)
    for(let i=0;i<2;i++){
      const x=.44+i*.403
      t.tube(R(s*x,.343,.004),R(s*x,.343,.012),.014,black,9)
      p.tube(R(s*x,.343,.011),R(s*x,.343,.014),.0118,grayN(.7),9)
    }
    d.pipe(samples(12,u=>R(s*(.407+.152*u),.423+.178*u,.007)),.0033,black,5)
    // Lower valance, sculpted diffuser, outboard mesh brake ducts.
    const valance=(u,w,k=.017)=>R(s*.979*u,.018+w*(.241+.053*step(u,.52,.83))+.042*u*u,k)
    d.grid(22,6,(u,w)=>valance(u,w),0x101316)
    t.optic(13,3,(u,w)=>valance(.533*u,.468+.316*w,.023),2,0x090b0f)
    t.grid(18,2,(u,w)=>R(s*u,.054*w,.026),black)
    ch.pipe(samples(19,u=>valance(u,.962,.027)),.009,gun,6)
    const vent=(u,w,k)=>R(s*(.724+.242*u+.021*w),.317+.053*u+.121*w,k)
    t.grid(10,5,(u,w)=>vent(u,w,.015),black)
    for(let j=0;j<4;j++)d.pipe(samples(7,u=>vent(.043+u*.93,.113+j*.222,.021)),.004,gun,4)
    l.pipe(samples(10,u=>vent(.016+.976*u,.953,.026)),.006,0xa30e12,5)
    for(const i of [0,1,2]){
      const x=.151+i*.126
      t.block([s*x,.174,1.994],[.017,.115,.232],0x0b0e13,[-.087,s*.104,0])
      ch.block([s*x,.167,2.105],[.013,.083,.012],gun,[-.087,s*.104,0])
    }
    for(const k of [0,1]){
      const x=s*(.495+k*.131),y=.247,z=2.103-k*.034
      ringSeries(ch,x,y,z,'z',[[-.178,.061],[-.018,.062,gun],[-.003,.057,steel],[0,.055,silver],[0,.047,0x808c91],[-.006,.045,coal],[-.047,.046,black]],20)
      d.tube([x,y,z-.095],[x,y,z-.041],.046,0x030303,16)
    }
    // Continue the diffuser around the curved lower corner. The backs
    // of the wheel openings should not read as vertical cut-off slabs.
    const tuck=(u,w,k=0)=>{
      const z=L(rearAxle+archRadius+.001,stern,u)
      return side(s,sill+.003+(.045+.185*u*u)*w+.001*u,z,.008+k)
    }
    t.grid(11,4,(u,w)=>tuck(u,w),0x11141b)
    t.grid(3,3,(u,w)=>mix(tuck(1,w),valance(1,w,.026),u),0x11141b)
    ch.grid(11,1,(u,w)=>tuck(u,.91+.09*w,.003),0x77717a)
    t.grid(6,1,(u,w)=>tuck(.613+.317*u,.674+.156*w-.188*u,.003),0x83151c)
    t.grid(9,2,(u,w)=>side(s,sill+(.082-.048*u)*w,L(nose,frontAxle-archRadius,u),.005),black)
    // Forged deck spoiler with a recessed shadow gap.
    const lip=(u,w)=>upper(s*u*.993,L(1.938+.041*pow(u,3),2.049,w),(.002+.021*w)*(1-.93*pow(u,6)))
    t.grid(18,3,lip,0x11151a)
    t.grid(18,2,(u,w)=>mix(lip(u,1),R(s*u*.993,.978,.008),w),black)
    ch.grid(18,1,(u,w)=>out(lip(u,.861+.096*w),0,.002),0x717985)
    d.grid(22,1,(u,w)=>mix(lip(u,0),upper(s*u*.993,1.923),w),black)
    d.grid(22,1,(u,w)=>mix(lip(u,1),R(s*u*.993,.971,.004),w),0x11161c)
    b.grid(6,1,(u,w)=>screen(1,s*u*.354,.868+.051*w,.006),hot)
    b.grid(8,1,(u,w)=>lamp(.091+.452*u,.734+.063*w,.032),hot)
    // Small forged badge on the nose and deck.
    ch.pipe([F(.051*s,.901,.008),F(0,.836,.008)],.007,silver,6)
    ch.pipe([F(.033*s,.905,.008),F(0,.864,.008)],.005,silver,6)
  }
  d.round([0,.53,2.001],[.581,.142,.055],black,.012,null,1)
  b.block([0,.218,2.079],[.188,.034,.011],hot)
  for(let k=-5;k<=5;k++)d.block([k*.016,.218,2.086],[.002,.034,.002],black)
  for(let j of [-1,1]){
    d.block([.123*j,.602,2.008],[.049,.011,.018],black)
    l.block([.123*j,.599,2.014],[.037,.006,.009],0xece9e4)
  }
  const chars=['R','E','S','A','V','A']
  const marks={R:['0400404202','2244'],E:['40000444','0232'],S:['400002424404'],A:['042044','1232'],V:['002440']}
  for(let i=0;i<chars.length;i++){
    const cx=(i-2.5)*.058
    for(const line of marks[chars[i]]){
      const pts=[]
      for(let j=0;j<line.length;j+=2){
        const x=cx+(Number(line[j])-2)*.0075,y=.595-Number(line[j+1])*.008
        pts.push(R(x,L(.601,.634,(y-.563)/.032),.018))
      }
      ch.pipe(pts,.0033,0xe1e2de,5)
    }
  }
}
const charcoalGray=0x1b1f25


// Wheel and brake assembly in local coordinates, outward face toward +X.
// Calipers pivot with steering and stay put as tyres and discs roll.
function wheelParts(style=0){
  const tyre=new Surface(),metal=new Surface(),cal=new Surface()
  const pt=(x,r,a)=>[x,r*cos(a),r*sin(a)]
  function lathe(m,lines,n){
    for(let i=1;i<lines.length;i++){
      const [a,b]=lines[i-1],[x,r,c]=lines[i]
      m.grid(n,1,(u,w)=>pt(w?x:a,w?r:b,tau*u),c,true)
    }
  }
  if(!style)lathe(tyre,[
    [-.12,.204],[-.122,.303,black],[-.117,.324,rubber],[-.098,.345,0x1b1e21],
    [-.063,.347,0x232527],[-.061,.34,black],[-.053,.34,black],[-.051,.347,0x18191d],
    [.051,.347,0x26292b],[.053,.34,0x18191d],[.061,.34,black],[.063,.347,black],
    [.097,.345,0x232527],[.114,.332,0x1f2224],[.123,.311,0x222426],[.125,.298,0x17191b],
    [.123,.289,0x26282a],[.125,.267,0x202326],[.114,.253,0x14171a]
  ],32)
  lathe(metal,[
    [-.103,.237],[.11,.248,0x1d242c],[.118,.26,0x4f5559],[.126,.255,0x8f979e],[.13,.25,white],
    [.126,.239,0x93999e],[.115,.232,0x47515d],[.089,.231,0x242a30]
  ],32)
  lathe(metal,[[.06,.094],[.06,.121,0x656d74],[.06,.182,0x8c9296],[.06,.192,0x797e85],[.057,.202,0xb3bbbf],[.048,.204,0x30343a]],22)
  metal.tube([.014,0,0],[.068,0,0],.107,0x252b34,18,.099)
  for(let i=0;i<18;i++){
    const a=i*tau/18
    for(const r of [.158,.181]){
      const k=a+(r-.16)*2.48
      metal.face(pt(.0605,r-.004,k-.021),pt(.0605,r+.004,k-.021),pt(.0605,r+.004,k+.021),pt(.0605,r-.004,k+.021),black)
    }
  }
  // Diamond cut split rims. The spoke surface follows the leading edge
  // in three radial sections rather than one flat fan over a concave shape.
  const spokes=[5,7,6][style],gap=[.255,.156,.192][style]
  const faceColor=[0xe0e4e4,0xbcc4ca,0xd2d5d6][style]
  for(let i=0;i<spokes;i++){
    const a=i*tau/spokes
    const spoke=(pts,c)=>{
      const front=pts.map(([x,r,h])=>pt(x,r,a+h))
      const back=pts.map(([x,r,h])=>pt(x-.024,r,a+h))
      metal.cap(front,c)
      metal.bridge(front,back,0x3d454e)
    }
    const sweep=style===1?.107:style===2?-.092:.043
    spoke([[.096,.036,-.31],[.103,.103,sweep-.19],[.104,.103,sweep+.19],[.096,.036,.31]],0x747c87)
    for(let j of [-1,1]){
      const q=(u,w,d=0)=>{
        const r=.062+.187*u
        const bend=style===1?u*u:style===2?1-(1-u)**3:u
        const half=L(.137,.054,u)
        return pt(.1+.031*bend+.003*w-d,r,a+sweep*bend+j*(gap*bend+(2*w-1)*half))
      }
      metal.grid(2,1,(u,w)=>q(u,.82*w),faceColor)
      metal.grid(2,1,(u,w)=>q(u,.82+.18*w,.004*w),0x626c77)
      for(const side of [0,1])metal.grid(2,1,(u,w)=>q(u,side,.004*side+.022*w),0x303844)
    }
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5+PI/5
    metal.tube(pt(.103,.044,a),pt(.117,.044,a),.0082,0x969a9c,6)
    metal.tube(pt(.117,.044,a),pt(.118,.044,a),.0052,0x272b30,6)
  }
  metal.tube([.055,0,0],[.105,0,0],.068,0x606873,18,.056)
  metal.tube([.105,0,0],[.116,0,0],.032,silver,16,.029)
  metal.tube([.116,0,0],[.117,0,0],.027,black,16)
  for(let k of [-1,1])metal.tube([.118,.009,k*.016],[.118,-.012,0],.003,silver,5)
  if(style)return metal.build()
  cal.round([.058,0,.169],[.048,.202,.082],0xff4816,.019,null,1)
  cal.block([.084,0,.171],[.005,.114,.022],0x981e08)
  for(const y of [-.043,-.02,.003,.026,.049])cal.block([.087,y,.171],[.004,.008,.019],0xffac73)
  for(const y of [-.073,.073])cal.tube([.079,y,.17],[.084,y,.17],.0095,steel,7)
  return [tyre.build(),metal.build(),cal.build()]
}
// Low-overhead occupant visible through the tinted windshield only while seated.
let occupant
function driverModel(){
  if(occupant)return occupant
  const d=new Surface(),skin=0xb27b57,hair=0x241814,jacket=0x192b3a
  const x=-.365
  d.ellipsoid([x,.896,.047],[.209,.284,.136],jacket,14,9,[.104,0,0])
  d.tube([x,1.017,.045],[x,1.152,.025],.068,skin,10)
  d.ellipsoid([x,1.16,.005],[.088,.121,.102],skin,16,9,[.04,0,0])
  d.ellipsoid([x,1.217,.019],[.094,.083,.104],hair,16,7)
  d.ellipsoid([x,1.166,.06],[.091,.092,.067],hair,10,6)
  d.ellipsoid([x,1.139,-.087],[.019,.026,.024],skin,9,5)
  d.ellipsoid([x,1.086,-.037],[.063,.04,.055],hair,10,6)
  d.block([x,1.173,-.095],[.059,.009,.012],black)
  for(const s of [-1,1]){
    d.ellipsoid([x+s*.044,1.169,-.082],[.039,.024,.014],0x101317,9,5,[.04,-.3*s,0])
    d.ellipsoid([x+s*.085,1.154,.012],[.015,.028,.016],skin,8,5)
    const shoulder=[x+.173*s,.994,.028],elbow=[x+.238*s,.875,-.168],hand=[x+.143*s,1.005,-.401]
    d.ellipsoid(shoulder,[.084,.091,.099],jacket,10,6)
    d.tube(shoulder,elbow,.081,jacket,10,.06)
    d.ellipsoid(elbow,[.061,.061,.063],jacket,9,6)
    d.tube(elbow,mix(elbow,hand,.78),.06,jacket,10,.045)
    d.tube(mix(elbow,hand,.757),hand,.041,skin,9,.033)
    d.ellipsoid(hand,[.039,.048,.039],skin,10,6)
    d.ellipsoid([x+.121*s,.992,-.374],[.016,.036,.018],skin,7,4,[0,0,s*.44])
    for(let i=0;i<3;i++)d.tube([x+.12*s,.988+.012*i,-.418],[x+.151*s,.985+.012*i,-.421],.009,skin,5)
    d.tube([x+.102*s,.597,.061],[x+.137*s,.55,-.343],.096,0x14171d,8,.078)
    d.tube([x+.137*s,.55,-.341],[x+.108*s,.441,-.528],.077,0x181e27,8,.054)
    d.ellipsoid([x+.108*s,.446,-.566],[.061,.044,.11],0x1a1717,8,4)
  }
  d.pipe([[x-.129,1.054,.006],[x-.086,1.018,-.067],[x+.134,.644,-.073]],.018,0x0d1012,4)
  return occupant=d.build()
}

// Animate only the visible driver. Vertex weights live in the neutral mesh,
// so all six occupants share one buffer with no CPU-side geometry uploads.
function occupantMaterial(){
  const m=polymer.clone()
  const wheel=m.userData.wheel={value:new T.Vector2()}
  m.onBeforeCompile=s=>{
    s.uniforms.steeringPose=wheel
    s.vertexShader='uniform vec2 steeringPose;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float hand=smoothstep(.16,.385,-position.z)*smoothstep(.66,.8,position.y);
      float head=smoothstep(1.01,1.13,position.y);
      float a=steeringPose.x*hand;
      float b=steeringPose.y*head;
      mat3 turnHand=mat3(cos(a),-sin(a)*.92,sin(a)*.39192,sin(a)*.92,
        .8464*cos(a)+.1536,.36056*(1.-cos(a)),-sin(a)*.39192,.36056*(1.-cos(a)),.8464+.1536*cos(a));
      mat3 lookSide=mat3(cos(b),0.,sin(b),0.,1.,0.,-sin(b),0.,cos(b));
      objectNormal=lookSide*turnHand*objectNormal;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 pivot=vec3(-.364,.944,-.381);
      vec3 neck=vec3(-.365,1.026,.018);
      transformed=pivot+turnHand*(transformed-pivot);
      transformed=neck+lookSide*(transformed-neck);
    `)
  }
  m.customProgramCacheKey=()=>'occupant-v8'
  return m
}

function extras(root,i){
  if(!i)return
  const x=new Surface()
  // Distinct rear wings, roof bars and chin splitters stay on one material pass.
  if(i===1||i===2){
    const h=i===1?1.558:1.688
    for(const k of [-1,1]){
      const a=k*.529
      x.pipe(path(16,[[a,h-.054,-.273],[a,h-.006,.061],[a,h,.521],[a,h-.018,.971],[a,h-.085,1.297]]),.017,0x6f7784,7,true)
      for(const z of [.012,.931])x.round([a,h-.058,z],[.048,.115,.125],coal,.018,null,1)
    }
  }
  if(i===3){
    for(const k of [-1,1]){
      x.round([k*.52,.999,1.846],[.026,.265,.125],black,.012,[.308,0,0],1)
      x.round([k*.879,1.131,1.917],[.021,.106,.29],black,.009,[-.122,0,0],1)
    }
    x.round([0,1.124,1.921],[1.76,.039,.223],coal,.014,[-.098,0,0],2)
    x.block([0,1.145,2.027],[1.701,.019,.009],0x14171a)
  }else if(i!==5){
    const h=i===1?1.447:i===2?1.562:1.386,z=i===1?1.408:i===2?1.242:1.084
    x.round([0,h,z],[1.231,.059,.227],black,.025,[-.128,0,0],2)
    x.block([0,h+.006,z+.109],[.592,.017,.015],red)
  }
  if(i===5||i===3){
    for(const s of [-1,1]){
      x.round([s*.904,.162,-.049],[.053,.067,1.704],coal,.01,null,1)
      const F=(u,w)=>upper(s*(.34+.184*u),-1.731+.468*w,.009)
      x.grid(7,7,F,black)
      for(let j=0;j<5;j++)x.pipe(samples(6,u=>out(F(u,.097+j*.182),0,.011)),.007,0x343840,4)
    }
  }
  add(root,x.build(),alloy,false,true)
}
let sharedCar
const rims=[]
// Tiny reverse reflectors are part of the existing lamp batch. Their
// colours change only when the car switches direction. No extra pass.
function backlights(l){
  const start=l.c.length
  for(const s of [-1,1]){
    l.grid(6,1,(u,w)=>fascia(1,s*(.62+.246*u),.548+.051*u+.018*w,.028),0x686b6d)
  }
  return [start,l.c.length]
}
function carParts(){
  const p=new Surface(),t=new Surface(),d=new Surface(),g=new Surface(),ch=new Surface()
  const l=new Surface(),b=new Surface(),plate=new Surface()
  outerSkin(p,t,d)
  glazing(p,t,d,ch,g)
  // Soft wheel contacts reuse the single transparent pass. Mark their UVs
  // outside the glazing range, and keep the shape below all variant warps.
  for(const z of [frontAxle,rearAxle])for(const s of [-1,1]){
    const at=(x,v)=>[s*(z<0?.811:.829)+x*.31,.013,z+v*.468]
    g.face(at(-1,-1),at(1,-1),at(1,1),at(-1,1),black,[[3,-1],[5,-1],[5,1],[3,1]])
  }
  interior(d,t,ch,l)
  panelLines(t,d,ch)
  fasciaDetails(p,d,t,ch,l,b)
  plates(d,plate)
  const lamps=backlights(l),led=l.build()
  led.userData.reverseRange=lamps
  return {paint:p.build(),trim:t.build(),polymer:d.build(),glass:g.build(),chrome:ch.build(),led,brake:b.build(),plate:plate.build(),wheels:wheelParts()}
}
function glazingMaterial(){
  const m=cityFinish(pbr(.13,.17,{color:0x577184,transparent:true,opacity:.53,depthWrite:false,forceSinglePass:true}),'glass')
  m.userData.travel={value:new T.Vector3()}
  return m
}
const gloss=cityFinish(pbr(.196,.41),'trim')
const tyreMaterial=tread(pbr(.694,.03))
export function createCar(color=0x164e63,index=0){
  index=abs(Math.floor(index)||0)%variants.length
  if(!sharedCar)sharedCar=carParts()
  const {body:a,swing}=chassis(sharedCar,index),root=new T.Group()
  root.name=variants[index].name
  const finish=cityFinish(coat({color,roughness:.218,metalness:.50,clearcoatRoughness:.132}))
  add(root,a.paint,finish)
  add(root,a.trim,gloss)
  add(root,a.polymer,polymer)
  const glass=add(root,a.glass,glazingMaterial(),false,true)
  add(root,a.chrome,chrome)
  const led=new T.BufferGeometry()
  led.setIndex(a.led.index)
  for(const [key,attr] of Object.entries(a.led.attributes))led.setAttribute(key,key==='color'?attr.clone():attr)
  led.boundingSphere=a.led.boundingSphere
  add(root,led,bright,false)
  const [firstLed,lastLed]=sharedCar.led.userData.reverseRange
  const diodes=led.attributes.color
  let reversing=false
  add(root,a.plate,plateMaterial(index),false,true)
  const brakes=add(root,a.brake,bright.clone(),false)
  const driver=add(root,driverModel(),occupantMaterial(),false,true)
  extras(root,index)
  // One wheel mesh, one disc and one caliper batch per car, including front
  // steering and free spinning hubs. Share the geometry across the fleet.
  const rim=[0,1,2,1,2,0][index]
  const sets=a.wheels.map((geo,k)=>{
    if(k===1&&rim)geo=rims[rim]??=wheelParts(rim)
    const mesh=new T.InstancedMesh(geo,k===0?tyreMaterial:k===1?machined:alloy,4)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.36,0),2.08)
    root.add(mesh)
    return mesh
  })
  const transform=new T.Object3D(),angles=[0,0,0,0]
  let wasStatic=false
  root.userData.door=swing
  root.userData.update=(speed=0,steer=0,braking=false,dt=0,state={},isDriver=false)=>{
    if(reversing!==(speed<-.5)){
      reversing=!reversing
      const tint=reversing?lightBlue:rgb(0x686b6d)
      for(let i=firstLed;i<lastLed;i+=3)diodes.array.set(tint,i)
      diodes.addUpdateRange(firstLed,lastLed-firstLed)
      diodes.needsUpdate=true
    }
    driver.visible=!!isDriver
    if(isDriver){
      const pose=driver.material.userData.wheel.value
      const rack=state.steer??steer*.43
      const gaze=clamp(rack*.49+(state.yawRate||0)*.16+(state.drift||0)*.21,-.39,.39)
      pose.x=clamp(rack*2.2,-.86,.86)
      pose.y+=(gaze-pose.y)*(1-exp(-8*dt))
      if(!speed&&!steer)pose.y=0
    }
    const brake=Math.max(braking?.74:0,state.brakePressure||0,state.handbrake||0)
    brakes.material.color.setRGB(.109+brake*2.94,.091+brake*4.09,.094+brake*2.37)
    const pitch=state.pitch||0,roll=state.roll||0,heave=state.heave||0
    const still=!(speed||steer||pitch||roll||heave||state.steer||state.yawRate)
    if(still&&wasStatic)return
    wasStatic=still
    glass.material.userData.travel.value.set(pitch,roll,heave)
    for(let i=0;i<4;i++){
      const side=i%2===0?-1:1,front=i<2,z=front?frontAxle:rearAxle,x=side*(front?.811:.829)
      const steerAngle=state.steer??steer*.43
      const yaw=front?Math.atan2(Math.sin(steerAngle),Math.cos(steerAngle)-x*Math.sin(steerAngle)/2.566):0
      const wheelSpeed=(speed-x*(state.yawRate||0))*(front?1:1-.985*(state.handbrake||0))
      angles[i]=(angles[i]-dt*wheelSpeed*side/radius)%tau
      // React against body roll to keep tyre patches planted on the ground.
      const travel=clamp(pitch*z-roll*x-heave,-.093,.047)
      transform.position.set(x,radius-.012+travel,z)
      const camber=clamp(-roll*.81+travel*side*.18,-.08,.08)
      transform.rotation.set(0,(side<0?PI:0)-yaw,camber*side,'YXZ')
      transform.updateMatrix()
      sets[2].setMatrixAt(i,transform.matrix)
      transform.rotation.x=angles[i]
      transform.updateMatrix()
      sets[0].setMatrixAt(i,transform.matrix);sets[1].setMatrixAt(i,transform.matrix)
    }
    for(const mesh of sets)mesh.instanceMatrix.needsUpdate=true
  }
  root.userData.paint=finish
  root.userData.update()
  return root
}


// Traffic cars use two shared materials/geometry streams, ready for the
// city batcher. The four bodies have distinct overhangs and cabin profiles.
const parkedShapes=new Map(),parkedPaint=new Map()
const parkedTrim=cityFinish(pbr(.32,.22),'windows')
parkedTrim.userData.lifeWheel=true
function streetParts(type){
  const m=new Surface(),n=new Surface()
  const hero=type>=4,v=variants[type-4]
  const wagon=type===3||type===5,suv=type===2||type===6,sedan=type===1||hero
  const x=hero?.937:suv ? .912 : sedan ? .889 : .864
  const h=hero?1.305+v.rise:suv?1.619:wagon?1.526:sedan?1.417:1.452
  const r=hero?.347:suv ? .345 : .311,f=hero?nose:-1.988,b=hero?stern:sedan||wagon?2.144:1.962,y=hero?sill:suv ? .21 : .144
  const edge=z=>x-(hero?.154:.141)*pow(step(abs(z),1.534,z<0?-f:b),1.34)-.027*bell(z,.039,.933)+.018*bell(z,1.28,.48)+.012*bell(z,-1.19,.44)
  const belt=z=>.818+.084*step(z,-1.08,1.55)-.127*step(-z,1.03,-f)+.026*bell(z,1.28,.47)+.051*bell(z,-1.206,.56)+(hero?v.waist:suv?.084:wagon?.038:0)
  const Z=(z,u)=>z-Math.sign(z)*.125*step(abs(z),1.58,z<0?-f:b)*pow(abs(u),3.2)
  const axles=hero?[frontAxle,rearAxle]:[-1.216,sedan||wagon?1.307:1.218]
  function tag(flag,f,z=0){
    const j=n.uv.length
    f()
    for(let i=j;i<n.uv.length;i+=2){
      if(flag===-1)n.uv[i+1]=-1-.375*n.uv[i+1]
      else {n.uv[i]=z;n.uv[i+1]=flag}
    }
  }
  const body=(s,z,v,offset=0)=>{
    const ledge=bell(v,.797,.127)*.024-.033*bell(v,.397,.203)*bell(z,.042,1.26)
    return [s*(edge(z)+ledge-.047*pow(v,8)-.063*pow(1-v,5)+offset),L(y,belt(z),v),Z(z,1)-.055*pow(1-v,4)*Math.sign(z)*step(abs(z),1.6,z<0?-f:b)]
  }
  const arch=r+.043
  for(const s of [-1,1]){
    const panel=(z0,z1,count,around=null)=>{
      m.grid(count,5,(u,w)=>{
        const z=around?around-arch*cos(PI*u):L(z0,z1,u)
        const az=around?(r+arch*sin(PI*u)-y)/(belt(z)-y):0
        return body(s,z,L(az,1,w))
      },(u,w)=>grayN(.58+.42*step(w,0,.71)))
      m.rolled(count,5,(u,w)=>{
        const z=around?around-arch*cos(PI*u):L(z0,z1,u)
        if(!around&&(z===f||z===b))return edgeTangent(s,w,Math.sign(z)*2.049)
        return w===1&&edgeTangent(s,w,z)
      })
    }
    panel(f,axles[0]-arch,3)
    panel(axles[0]+arch,axles[1]-arch,6)
    panel(axles[1]+arch,b,3)
    for(let z of axles){
      panel(0,0,10,z)
      const tw=x-.105
      const P=(a,rad,k)=>[s*(tw+k),r+cos(a)*rad,z+sin(a)*rad]
      tag(2+r,()=>{
        // Rolling shell and a mipmapped alloy. Local YZ coordinates
        // rotate with the axle in the shader, independently of the cabin.
        const tier=[[-.082,r*.975],[.077,r],[.101,r*.891]]
        for(let i=1;i<tier.length;i++){
          n.grid(18,1,(u,w)=>P(tau*u,tier[i-1+w][1],tier[i-1+w][0]),0x0f131a,true)
        }
        n.cap(samples(18,u=>P(tau*u,r*.891,.101)).slice(0,-1),0x090b10)
      },z)
      n.grid(10,1,(u,w)=>P((u-.5)*PI,arch,.078-.235*w),black)
      n.grid(10,1,(u,w)=> {
        const z0=z-(arch+w*.022)*cos(PI*u)
        return body(s,z0,(r+(arch+w*.022)*sin(PI*u)-y)/(belt(z0)-y),.007)
      },suv?coal:0x242830)
    }
    n.grid(5,1,(u,w)=>body(s,L(axles[0]+arch,axles[1]-arch,u),.009+.12*w,.004+.014*w),suv?black:gun)
    n.grid(6,1,(u,w)=>body(s,L(-.822,.842,u),.143+.026*w,.016),0x393c40)
    n.grid(5,1,(u,w)=>body(s,L(-.83,.837,u),.149+.006*w,.018),0x858994)
    for(let z of [.035,.702]){
      n.block(body(s,z,.847,.006),[.025,.034,.158],black)
      n.grid(1,1,(u,w)=>out(body(s,z,.862,.023),0,.012*(w-.5),.123*(u-.5)),steel)
    }
    n.ellipsoid([s*(x+.061),belt(-.687)+.064,-.681],[.102,.05,.067],coal,6,3)
    m.ellipsoid([s*(x+.061),belt(-.687)+.082,-.687],[.104,.044,.069],white,6,3)
    const line=(z,u)=>body(s,z,u,.011)
    for(let k of [-.815,.213,.807])n.grid(5,1,(u,w)=>line(k+w*.007+.058*(1-u)-.09*u*u*(k<0?1:-.38),.084+.916*u),0x191b21)
  }
  n.block([0,.382,.037],[1.316,.433,3.512],black)
  const deck=(u,z)=>.024*(1-u*u)+(.032+.021*step(-z,.96,1.22))*bell(abs(u),.78,.15)*(1-pow(abs(u),8))
  for(const [z0,z1] of [[f,-.912],[1.207,b]]){
    m.grid(12,5,(u,w)=>{
      const z=L(z0,z1,w),a=body(1,z,1)
      return [(2*u-1)*a[0],a[1]+deck(2*u-1,z),Z(z,2*u-1)]
    },white)
    m.rolled(12,5,(u,w)=>lipTangent(2*u-1,L(z0,z1,w),w===(z0<0?0:1)))
  }
  for(const side of [-1,1]){
    m.grid(2,5,(u,w)=>{
      const z=L(-.912,1.207,w),a=body(1,z,1),q=side*(.748+.252*u)
      return [q*a[0],a[1]+deck(q,z),Z(z,q)]
    },white)
    m.rolled(2,5,u=>u===1&&edgeTangent(side,1,0))
  }
  const zf=hero?-.901:suv?-1.126:-1.024,zb=hero?1.463:sedan?1.41:b-.23
  const rf=hero?-.156+v.front:suv?-.336:sedan?-.175:-.299,rb=hero?.722+v.back:sedan?.849:wagon?1.561:suv?1.385:1.289
  const cabin=(s,u,w)=>{
    const Z=L(zf,zb,u)
    const x0=edge(Z)-.099
    return [s*(L(x0,x-(hero?.321:.266)+.036*sin(PI*u),w)+.048*sin(w*PI)),L(belt(Z)+.026,h+.042*sin(u*PI),w)+.037*sin(w*PI),L(Z,L(rf,rb,u),w)]
  }
  function tint(u,w){return [L(.005,.012,w),L(.009,.022,w),L(.014,.031,w)]}
  m.grid(8,6,(u,w)=>{
    const [a,b,c]=cabin(1,w,1)
    return [a*(2*u-1),b+.037*sin(PI*u),c+(.094*w-.081*(1-w))*sin(PI*u)]
  },white)
  for(const s of [-1,1]){
    tag(-1,()=>n.grid(7,4,(u,w)=>cabin(s,u,w),tint))
    const strip=(lo,hi,surface,c)=>surface.grid(2,3,(u,w)=>out(cabin(s,L(lo,hi,u),w),s*.012),c)
    strip(-.008,.034,m,white)
    strip(.443,.496,n,coal)
    strip(.901,1.002,m,white)
    strip(.868,.91,n,black)
    n.grid(8,1,(u,w)=>out(cabin(s,u,.931+.069*w),s*.009,.003),coal)
    m.grid(8,1,(u,w)=>out(cabin(s,u,.959+.041*w),s*.015,.012),white)
    for(const w of [0,.955])n.grid(5,1,(u,j)=>out(cabin(s,u,w+j*.045),s*.008),black)
    n.grid(5,1,(u,j)=>out(cabin(s,u,.006+j*.011),s*.014),steel)
    const wind=(u,w)=>{
      const [x1,y1,z1]=cabin(1,s<0?0:1,w)
      return [x1*(2*u-1),y1+.037*sin(PI*u),z1+s*(s<0?.081:.094)*sin(PI*u)]
    }
    tag(-1,()=>n.grid(8,4,wind,tint))
    if(s<0){
      for(const shift of [.056,.457])n.grid(4,1,(u,w)=>out(wind(shift+.45*u,.075+.037*u+.018*w),0,.009,-.013),black)
    }else{
      for(let i=0;i<4;i++)n.grid(4,1,(u,w)=>out(wind(.055+.89*u,.245+.139*i+.005*w),0,.008,.012),0x494946)
      n.grid(3,1,(u,w)=>out(wind(.356+.288*u,.912+.023*w),0,.011,.012),0x821112)
    }
    for(let k of [0,.965])m.grid(1,3,(u,w)=>out(wind(k+.035*u,w),0,.006,s*.011),white)
    for(let k of [0,.94])n.grid(7,1,(u,w)=>out(wind(u,k+.06*w),0,.004,s*.007),coal)
    if(wagon||suv)n.grid(6,2,(u,w)=>out(cabin(s,u,1),-.07*s+.038*s*w,.019+.024*sin(PI*w)),steel)
    const z=s<0?f:b,H=belt(z)
    const face=(u,w,k=0)=>{
      const [bx,by]=body(1,z,w)
      const press=(.056*bell(w,.342,.176)-.017*bell(w,.617,.169)+.04*bell(w,.876,.132))*sin(PI*w)
      return [bx*u,by+deck(u,z)*w,Z(z,u)+s*(k+press*(1-pow(abs(u),4))-.055*pow(1-w,4))]
    }
    m.grid(12,6,(u,w)=>face(2*u-1,w),white)
    m.rolled(12,6,(u,w)=>noseTangent(s,2*u-1,w))
    n.grid(8,1,(u,w)=>face(2*u-1,.084*w,.009),black)
    n.grid(12,2,(u,w)=>face((2*u-1)*.987,.048+(.223+.087*(2*u-1)**2)*w,.018),suv?coal:black)
    m.grid(10,1,(u,w)=>face((2*u-1),.321+.083*w,.011+.007*w),grayN(.91))
    const py=s<0?y+.203:H-.284
    n.block([0,py,z+s*.067],[.544,.124,.021],black)
    const plate=(x,v)=>[s*x*.257,py+v*.052,z+s*.079]
    const UV=(u,w)=>[(type%5*204+3+198*u)/1024,-5-(430+Math.floor(type/5)*42+39-w*36)/512]
    n.face(plate(-1,-1),plate(1,-1),plate(1,1),plate(-1,1),white,[UV(0,0),UV(1,0),UV(1,1),UV(0,1)])
    if(s<0){
      n.optic(8,3,(u,w)=>face((2*u-1)*(.44+.073*w),.528+.32*w,.015),2,0x10131b)
      n.grid(8,1,(u,w)=>face((2*u-1)*(.41+.073*w),.827+.022*w,.022),steel)
      for(const j of [-1,1]){
        n.grid(4,1,(u,w)=>face(j*(.478+.386*u),.186+.194*w,.022),black)
        n.grid(4,1,(u,w)=>face(j*(.525+.296*u),.222+.041*w,.034),steel)
      }
      for(let k of [-1,1]){
        n.grid(1,1,(u,w)=>face(k*(.011+.062*u),.641+.079*u+.028*w,.034),silver)
        n.grid(1,1,(u,w)=>face(k*(.003+.04*u),.679+.061*u+.012*w,.034),silver)
      }
    }else{
      if(!sedan||suv||wagon)n.block([0,h-.009,rb+.04],[1.33,.051,.114],black)
      if(hero)n.grid(12,2,(u,w)=>out(face((u*2-1)*.963,.989,.001),0,.019+.028*w,-.071*(1-w)),coal)
      if(type===7)n.block([0,H+.169,z-.108],[1.71,.051,.204],black)
      n.grid(8,1,(u,w)=>face((u*2-1)*.55,.678+w*.118,.028),0x411017)
      tag(-2,()=>n.grid(8,1,(u,w)=>face((u*2-1)*.538,.739+w*.027,.034),0xc61f1d))
      n.grid(11,1,(u,w)=>face((u*2-1)*.963,.242+w*.019+.066*(2*u-1)**2,.031),steel)
      for(const j of [-1,1]){
        n.grid(4,1,(u,w)=>face(j*(.679+u*.171),.209+.021*w,.029),0x8d0e0d)
        n.grid(4,1,(u,w)=>face(j*(.388+.218*u),.092+.098*w,.036),steel)
        n.grid(4,1,(u,w)=>face(j*(.412+.17*u),.108+.064*w,.041),0x111214)
      }
    }
    for(const j of [-1,1]){
      const light=(u,w,k)=>face(j*(.516+.458*u+.019*w),.571+.084*u+.224*w,k)
      n.optic(6,2,(u,w)=>light(u,w,.022),s>0?1:0,s>0?deepRed:coal)
      tag(s>0?-2:-3,()=>n.grid(4,1,(u,w)=>light(.038+.85*u,.757+.055*w,.027),s>0?0xe32714:0xc5dbee))
      const wrap=(u,w)=>{
        const p=light(1,w,.023)
        const q=body(j,z-s*(.021+.277*u),.649+.127*u+.209*w*(1-.69*u),.022)
        return mix(p,q,step(u,0,.287))
      }
      n.optic(4,1,wrap,s>0?3:0,s>0?deepRed:coal,s>0?.046:.772,s>0?.981:.997)
    }
  }
  return [m.build(),n.build()]
}
export function createParkedCar(color=0x878e99,seed=0,playable=false){
  const n=Math.abs(Math.floor(Number(seed)||0))
  const index=playable?4+n%6:n%4
  const key=new T.Color(color).getHex()
  if(!parkedShapes.has(index))parkedShapes.set(index,streetParts(index))
  if(!parkedPaint.has(key))parkedPaint.set(key,cityFinish(pbr(.218,.36,{color:key}),'simple'))
  const root=new T.Group()
  const [paint,body]=parkedShapes.get(index)
  root.name=playable?variants[index-4].name:['Hatchback','Sedan','Crossover','Wagon'][index]
  add(root,paint,parkedPaint.get(key));add(root,body,parkedTrim)
  return root
}


// Reusable precision rings. Profile samples have axial position, radius
// and colour. A discontinuity in the profile gives a sharp machined edge.
function ringSeries(batch,x,y,z,axis,levels,n=28) {
  for(let i=1;i<levels.length;i++){
    const [a,r]=levels[i-1],[b,R,c]=levels[i]
    batch.grid(n,1,(u,w)=>{
      const h=w?b:a,size=w?R:r
      const p=size*cos(u*tau),q=size*sin(u*tau)
      return axis==='z'?[x+p,y+q,z+h]:[x+p,y+h,z+q]
    },c,true)
  }
}

// Sova reconnaissance drone: ducted carbon rotors, exposed brushless motor
// bells, quartz eye, curved red composite cowling and high-visibility running lights.
let sentry
function droneParts(){
  const c=new Surface(),n=new Surface(),p=new Surface(),l=new Surface(),r=new Surface()
  const shell=0xa2151a,warning=0xec3920
  c.ellipsoid([0,.019,.008],[.255,.156,.375],black,26,13)
  p.grid(27,12,(u,w)=>{
    const a=PI*(.062+w*.902),z=-.373*cos(a)
    const radius=sin(a),b=(u-.5)*PI*1.052
    return [.252*radius*sin(b),.017+.179*radius*cos(b)+.046*z,z]
  },shell)
  p.round([0,.159,.035],[.208,.095,.319],0x20252b,.046,[.011,0,0])
  for(let i=0;i<6;i++)c.round([0,.206,-.06+.037*i],[.122,.012,.018],black,.005,[.18,0,0],1)
  c.round([0,-.089,.059],[.276,.146,.291],coal,.041)
  c.tube([0,-.108,-.108],[0,-.161,-.108],.083,black,16,.071)
  ringSeries(n,0,0,-.108,'y',[[-.146,.084],[-.171,.077,steel],[-.178,.058,gun]],18)
  l.tube([0,-.161,-.108],[0,-.18,-.108],.054,hot,16,.047)
  n.tube([0,.008,-.202],[0,.008,-.315],.113,coal,24,.121)
  ringSeries(n,0,.008,0,'z',[[-.306,.12],[-.33,.132,gun],[-.34,.132,steel],[-.353,.124,black],[-.364,.112,gun],[-.364,.102,silver],[-.358,.088,deepRed]],28)
  c.ellipsoid([0,.008,-.351],[.093,.093,.035],0x401017,19,10)
  ringSeries(l,0,.008,0,'z',[[-.365,.103],[-.366,.093,hot]],26)
  l.ellipsoid([0,.008,-.379],[.048,.048,.021],[4,1.131,.16],12,7)
  for(const s of [-1,1]){
    const eye=[s*.127,.058,-.263]
    p.round(eye,[.171,.058,.154],warning,.021,[.113,-s*.13,s*.28],1)
    l.pipe(path(7,[[s*.072,.104,-.308],[s*.137,.091,-.308],[s*.219,.063,-.249]]),.008,hot,5)
    n.tube([s*.074,.123,.188],[s*.148,.269,.298],.014,coal,6,.01)
    l.tube([s*.148,.269,.298],[s*.156,.285,.312],.011,hot,6)
    c.round([s*.211,-.009,0],[.088,.117,.239],coal,.025,null,1)
    n.block([s*.257,.014,0],[.012,.021,.157],steel)
    l.block([s*.263,.016,0],[.009,.011,.134],hot)
    l.block([s*.066,.015,.36],[.067,.029,.015],hot)
    for(const j of [-1,1]){
      const x=s*.415,z=j*.326
      c.tube([s*.125,.018,j*.119],[x,.017,z],.066,coal,7,.026)
      const points=path(6,[[s*.163,.025,j*.144],[s*.226,.046,j*.187],[x,.035,z]])
      n.pipe(points,.013,steel,5)
      c.tube([x,-.065,z],[x,.075,z],.057,black,14,.055)
      n.tube([x,.071,z],[x,.09,z],.048,steel,12,.038)
      l.tube([x,-.067,z],[x,-.081,z],.041,hot,12,.031)
      ringSeries(c,x,0,z,'y',[
        [-.029,.211],[-.018,.234,coal],[.052,.24,black],[.093,.238,rubber],[.103,.229,gun],
        [.103,.214,black],[.091,.201,coal],[-.013,.202,black],[-.029,.211,coal]
      ],26)
      ringSeries(p,x,0,z,'y',[[.016,.238],[.063,.244,shell],[.082,.241,red]],26)
      ringSeries(l,x,0,z,'y',[[-.004,.237],[.006,.239,hot]],24)
      for(let h=0;h<3;h++){
        const a=tau*h/3
        c.tube([x,-.024,z],[x+.214*cos(a),-.02,z+.214*sin(a)],.012,gun,4)
        const label=(t,w)=>[x+.245*cos(a+t*.287),.023+.037*w,z+.245*sin(a+t*.287)]
        n.grid(3,1,label,silver)
      }
    }
  }
  for(let k=0;k<4;k++){
    const blade=(u,w)=>{
      const a=k*PI/2+u*(.97-.51*w)-w*.58
      const d=.037+w*.151
      return [d*cos(a),.017*sin(PI*u)*(.8-w)+.013*u,d*sin(a)]
    }
    r.grid(4,4,blade,coal)
    r.grid(3,1,(u,w)=>out(blade(u,.875+.085*w),0,.001),silver)
  }
  return [c.build(),p.build(),n.build(),l.build(),r.build()]
}
export function createDrone(){
  if(!sentry)sentry=droneParts()
  const root=new T.Group(),rotors=[]
  root.name='Sova V'
  add(root,sentry[0],soot)
  add(root,sentry[1],trimMaterial)
  add(root,sentry[2],alloy,false,true)
  const led=add(root,sentry[3],bright.clone(),false)
  for(let s of [-1,1])for(let j of [-1,1]){
    const rotor=add(root,sentry[4],polymer,false,false)
    rotor.position.set(s*.415,.041,j*.326)
    rotors.push(rotor)
  }
  root.userData.update=(t=0)=>{
    for(let i=0;i<4;i++)rotors[i].rotation.y=(i===1||i===2?-1:1)*t*25.6+i*.87
    led.material.color.setScalar(.82+.18*sin(t*7))
  }
  return root
}


// Handheld interference field generator. The small display is part of the
// model, with the charge read from the same simulation state as its coils.
function pulseDisplay(){
  if(typeof document==='undefined')return {material:bright,update(){}}
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=240
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  const material=basic({map})
  let last=-1,previous=''
  const update=(fraction,label='IMPULS')=>{
    const n=Math.round(12*clamp(fraction,0,1))
    if(n===last&&label===previous)return
    last=n;previous=label
    const cyan=n>3?'#59eeff':'#ff6128'
    c.fillStyle='#07181f';c.fillRect(0,0,512,240)
    c.fillStyle='#11414f'
    for(let j=14;j<512;j+=16)c.fillRect(j,0,1,240)
    for(let j=14;j<240;j+=16)c.fillRect(0,j,512,1)
    c.textAlign='left';c.fillStyle=cyan;c.font='bold 42px Arial'
    c.fillText(label,25,57)
    c.font='bold 97px Consolas,monospace'
    c.fillText(String(n).padStart(2,'0'),25,146)
    c.fillStyle='#7394a2';c.font='bold 42px Arial';c.fillText('/12',137,144)
    c.beginPath();c.strokeStyle=cyan;c.lineWidth=5
    for(let i=0;i<259;i++){
      const f=i/259
      const y=96+51*sin(f*27)*sin(f*PI)*(.2+.8*n/12)+9*sin(f*55)
      if(i)c.lineTo(i+225,y);else c.moveTo(i+225,y)
    }
    c.stroke()
    for(let i=0;i<12;i++){
      c.fillStyle=i<n?cyan:'#183d4a'
      c.fillRect(25+i*39,174,32,41)
    }
    map.needsUpdate=true
  }
  update(1)
  return {update,material}
}
function gloveParts(g,d,m,both=true){
  // Palm and wrist taper into a wide woven jacket cuff.
  const wool=0x303a46,pad=0x252d35,band=0xa26a37,leather=0x14191e
  const line=(a,b,r,c,k=r)=>g.tube(a,b,r,c,12,k)
  if(both){
  line([-.343,-.327,.076],[-.113,-.151,-.251],.091,wool,.068)
  for(let i=0;i<3;i++){
    const a=[-.196,-.212,-.139],b=[-.125,-.16,-.24]
    const u=(i+.6)/4
    line(mix(a,b,u),mix(a,b,u+.125),.082-.007*u,0x27313a,.081-.007*u)
  }
  line([-.152,-.181,-.205],[-.132,-.156,-.233],.074,leather,.072)
  line([-.14,-.17,-.218],[-.131,-.164,-.229],.076,band,.075)
  line([-.123,-.158,-.238],[-.087,-.131,-.28],.07,pad,.061)
  g.ellipsoid([-.053,-.109,-.314],[.09,.065,.092],leather,18,11,[0,-.4,-.31])
  g.ellipsoid([-.089,-.096,-.29],[.056,.049,.068],pad,15,9,[0,-.32,-.54])
  g.round([-.126,-.118,-.25],[.062,.023,.053],leather,.009,[-.48,-.37,.286],2)
  m.round([-.13,-.106,-.247],[.049,.006,.032],gun,.003,[-.48,-.37,.286],1)
  for(let i=0;i<5;i++)m.block([-.126-.004*i,-.107-.001*i,-.253+.006*i],[.023,.004,.0022],black,[0,-.338,.34])
  for(let i=0;i<4;i++){
    const z=-.38+.0325*i
    const a=[-.048,-.103,z],b=[.044,-.094,z+.004],c=[.075,-.063,z],e=[.081,-.023,z-.008]
    line(a,b,.0182,pad)
    line(b,c,.018,leather)
    line(c,e,.0165,pad,.014)
    g.ellipsoid(b,[.019,.019,.017],pad,10,6)
    g.ellipsoid(c,[.017,.017,.016],pad,10,6)
    g.ellipsoid(e,[.013,.016,.014],leather,10,6)
  }
  // Thumb and articulated protectors.
  const thumb=path(10,[[-.103,-.096,-.256],[-.104,-.06,-.289],[-.097,-.039,-.325],[-.082,-.025,-.352]])
  g.pipe(thumb,t=>.029-.012*t,pad,12,true)
  g.ellipsoid([-.083,-.026,-.352],[.018,.019,.021],leather,12,8)
  g.ellipsoid([-.113,-.051,-.303],[.019,.011,.036],leather,12,7,[-.33,0,.62])
  for(let i=0;i<3;i++)d.pipe([[-.122,-.055+i*.005,-.299-i*.008],[-.103,-.041+i*.004,-.296-i*.009]],.0014,0x58616a,5)
  }
  // Rear hand and sleeve.
  line([.123,-.273,.128],[.053,-.129,-.001],.083,wool,.059)
  g.round([.067,-.139,.009],[.138,.081,.097],leather,.04,[.586,.05,-.43],2)
  line([.076,-.167,.037],[.066,-.149,.016],.066,band,.067)
  g.round([.039,-.111,-.034],[.116,.13,.149],pad,.051,[.31,.048,-.227],2)
  g.round([.078,-.098,-.022],[.046,.089,.073],leather,.023,[.31,.084,-.2],1)
}
let emitter
function emitterParts(){
  const ceramic=new Surface(),metal=new Surface(),rub=new Surface(),g=new Surface()
  const core=new Surface(),led=new Surface(),display=new Surface()
  const porcelain=0xd4d4c8,ochre=0xd6601a,bronze=0xbd622b
  // Curved central shell, guard rails and mechanically separate lower yoke.
  rub.round([0,-.024,-.243],[.131,.107,.441],0x181e25,.026)
  metal.round([0,-.026,-.115],[.157,.141,.238],0x414954,.031)
  ceramic.round([0,.017,-.147],[.158,.118,.156],porcelain,.024,null,3)
  rub.round([0,-.023,-.036],[.156,.142,.114],0x181e25,.032,null,2)
  metal.round([0,-.017,.011],[.123,.104,.033],gun,.014,null,2)
  rub.round([0,-.016,.03],[.097,.08,.013],black,.006)
  led.tube([0,-.016,.036],[0,-.016,.038],.022,ice,20)
  metal.tube([0,-.016,.038],[0,-.016,.04],.017,black,20)
  for(const s of [-1,1])metal.tube([.011*s,-.012,.041],[0,-.024,.041],.002,silver,5)
  ceramic.round([0,.012,-.222],[.16,.135,.037],ochre,.012,null,2)
  metal.round([0,.012,-.246],[.151,.126,.034],gun,.011,null,2)
  // Coil support, copper contacts and a sequence of hollow concentric
  // ceramic field rings. The leading aperture visibly glows with energy.
  metal.tube([0,.013,-.475],[0,.013,-.26],.051,black,28)
  for(let i=0;i<6;i++){
    const z=-.27-i*.026
    ringSeries(metal,0,.013,z,'z',[[.009,.052],[.004,.064,gun],[.002,.069,steel],[-.006,.069,0x39434c],[-.009,.061,black]],26)
    ringSeries(core,0,.013,z,'z',[[-.006,.061],[-.01,.063,ice],[-.016,.063,ice],[-.019,.053,0x187084]],24)
    ringSeries(metal,0,.013,z,'z',[[.004,.065],[.001,.07,bronze]],26)
  }
  ringSeries(metal,0,.013,-.43,'z',[[.017,.054],[.014,.084,black],[.009,.089,gun],[-.009,.089,steel],[-.015,.084,silver],[-.02,.07,gun]],32)
  ringSeries(core,0,.013,-.43,'z',[[.014,.083],[.018,.078,ice],[.018,.071,0x18a7c4]],34)
  ringSeries(ceramic,0,.013,-.46,'z',[[.014,.073],[.014,.089,ochre],[.009,.093,ochre],[-.009,.093,ochre],[-.014,.078,ochre]],34)
  metal.tube([0,.013,-.48],[0,.013,-.465],.078,coal,26)
  core.tube([0,.013,-.484],[0,.013,-.48],.062,ice,26)
  for(let s of [-1,1]){
    // Side cages with parallel copper conductors and a braided supply cable.
    metal.round([s*.066,-.031,-.332],[.029,.04,.23],gun,.011,null,1)
    ceramic.round([s*.078,-.034,-.322],[.014,.018,.172],porcelain,.006,null,1)
    for(let i=0;i<3;i++){
      metal.tube([s*.071,-.008+i*.009,-.422],[s*.071,-.008+i*.009,-.24],.003,bronze,8)
    }
    const harness=path(18,[[s*.069,.022,-.079],[s*.096,.015,-.148],[s*.102,.004,-.207],[s*.089,-.011,-.269],[s*.081,-.026,-.396],[s*.066,-.027,-.443]])
    rub.pipe(harness,.0095,black,9)
    ceramic.pipe(harness.map(([x,y,z])=>[x+s*.002,y+.007,z]),.005,ochre,8)
    for(const i of [2,4,8,10,14])metal.tube(harness[i],mix(harness[i],harness[i+1],.32),.0125,steel,8)
    rub.round([s*.058,.078,-.145],[.018,.015,.135],rubber,.006,null,1)
    ceramic.round([s*.066,.055,-.444],[.058,.082,.073],porcelain,.018,null,2)
    rub.round([s*.069,.054,-.4],[.036,.051,.036],0x1b1f25,.011,null,1)
    led.round([s*.069,.063,-.381],[.017,.012,.004],ice,.0015,null,1)
    metal.round([s*.079,.022,-.154],[.014,.04,.105],gun,.005,null,1)
    for(let i=0;i<6;i++)rub.block([s*.087,.026,-.114-i*.015],[.003,.025,.008],black,[.318,0,0])
    for(let z of [-.096,-.196]){
      metal.tube([s*.046,.074,z],[s*.046,.08,z],.0052,steel,10)
      rub.tube([s*.046,.08,z],[s*.046,.081,z],.0029,coal,6)
    }
    for(let i=0;i<3;i++)ceramic.block([s*.012,.077,-.18+i*.022],[.029,.003,.011],i===0?ochre:coal,[0,-s*.49,0])
  }
  // Framed dynamic readout slanted up toward the player.
  const angle=-.236
  metal.round([0,.052,-.05],[.145,.091,.092],0x333e48,.017,[angle,0,0],2)
  rub.round([0,.063,-.003],[.134,.078,.018],0x0f1216,.007,[angle,0,0],2)
  const screen=(x,y)=>[x,.066+y*cos(angle),.007+y*sin(angle)]
  display.face(screen(-.058,-.027),screen(.058,-.027),screen(.058,.027),screen(-.058,.027),white)
  for(let s of [-1,1]){
    metal.tube([s*.063,.063,.005],[s*.063,.063,.009],.0029,silver,6)
    metal.tube([s*.041,-.019,.036],[s*.041,-.019,.04],.004,steel,6)
  }
  gloveParts(g,rub,metal)
  return [ceramic,metal,rub,g,core,led,display].map(s=>s.build())
}
// Fictional field devices. Each kit has an independently authored profile
// and indicator shapes. Cache the indexed surfaces only after first use.
const deviceCache=[]
const deviceNames=['Iskra','Eho','Talas','Spektar','Žaoka','Nova','Orion']
const deviceTips=[[0,.027,-.245],[0,.048,-.234],[0,.013,-.486],[0,.055,-.63],
 [-.085,.26,-.31],[0,.051,-.198],[0,.062,-.59]]
function arcadeDevice(k){
  const body=new Surface(),metal=new Surface(),grip=new Surface(),light=new Surface(),glass=new Surface()
  const parts=[body,metal,new Surface(),grip,light,glass]
  const ink=[0x48eeff,0xff69df,0x80ffb6,0xffcb42,0x749aff,0xff5823,0x6cfff6][k]
  const caseColor=[0xdde9ed,0x693785,0x137a69,0x8a2516,0x3549a0,0xea6a25,0x442577][k]
  const mask=parts[2]
  gloveParts(grip,mask,metal,k===3)
  // Glove pads and a brushed wrist band follow the same anchor.
  metal.round([.059,-.132,.004],[.066,.026,.081],gun,.011,[.28,.11,-.32],1)
  for(let j=0;j<3;j++)light.block([.04+.012*j,-.123,.035],[.007,.014,.006],ink,[.2,.07,-.33])
  mask.round([0,-.061,-.044],[.075,.185,.089],coal,.028,[.25,0,0])
  body.round([0,-.13,-.03],[.086,.036,.091],caseColor,.015)
  if(k===0){
    // Iskra: white ceramic arch and three cyan floating tiles.
    mask.round([0,.006,-.126],[.079,.087,.202],rubber,.019)
    body.round([0,.021,-.099],[.101,.094,.144],caseColor,.031)
    metal.round([0,.019,-.03],[.086,.068,.044],gun,.015)
    for(const d of [-1,1]){
      body.round([.037*d,.031,-.194],[.028,.06,.112],caseColor,.012,[-.214,0,.05*d])
      light.round([.038*d,.065,-.19],[.008,.009,.081],ink,.003,[-.214,0,0],1)
      metal.round([.049*d,.009,-.105],[.013,.04,.093],steel,.005)
      for(let j=0;j<4;j++)mask.block([d*.056,.014,-.129+.016*j],[.005,.034,.006],coal,[.38,0,0])
      light.block([d*.019,.025,-.006],[.031,.007,.004],ink,[0,0,.52*d])
    }
    for(let j=0;j<3;j++){
      metal.round([0,.067,-.123+j*.029],[.052,.008,.024],gun,.003,null,1)
      light.round([0,.072,-.123+j*.029],[.031,.004,.013],ink,.002,null,1)
    }
    glass.ellipsoid([0,.031,-.209],[.023,.029,.042],white,12,6)
  }else if(k===1){
    // Eho: a recessed amethyst sphere surrounded by offset sound waves.
    metal.ellipsoid([0,.02,-.12],[.09,.084,.109],gun,23,12)
    body.ellipsoid([0,.05,-.106],[.097,.091,.095],caseColor,24,12)
    mask.tube([0,.051,-.057],[0,.051,.009],.068,black,24,.064)
    for(let j=0;j<3;j++){
      const R=.052-j*.013
      ringSeries(metal,0,.051,.007,'z',[[0,R+.008],[.006,R+.007,steel],[.004,R,gun]],24)
      ringSeries(light,0,.051,.013,'z',[[0,R],[-.001,R-.006,ink]],24)
    }
    glass.ellipsoid([0,.051,.011],[.016,.016,.009],white,12,6)
    for(let i=0;i<9;i++){
      const angle=tau*i/9
      const p=[.089*cos(angle),.049+.089*sin(angle),-.132]
      metal.round(p,[.016,.04,.102],silver,.008,[0,0,angle],1)
      light.round([p[0],p[1],-.077],[.012,.02,.01],ink,.004,[0,0,angle],1)
    }
  }else if(k===3){
    // Spektar: amber ribbon between a pair of extended ruby fins.
    mask.round([0,-.007,-.212],[.147,.111,.466],black,.036)
    metal.round([0,.004,-.101],[.154,.105,.24],gun,.023)
    light.round([0,.043,-.37],[.035,.021,.51],ink,.009)
    for(const d of [-1,1]){
      body.round([d*.064,.024,-.368],[.059,.097,.53],caseColor,.021,[-.068,0,0])
      metal.round([d*.054,.073,-.375],[.027,.022,.466],steel,.009,[-.068,0,0])
      light.round([d*.033,.06,-.354],[.008,.027,.44],ink,.004,[-.068,0,0])
      body.round([d*.055,.034,-.091],[.066,.112,.193],caseColor,.024)
      mask.round([d*.066,.06,-.092],[.029,.079,.171],rubber,.013)
      for(let i=0;i<5;i++){
        const z=-.21-i*.071
        metal.round([d*.085,.062-.068*(z+.36),z],[.034,.044,.026],0x364557,.008,null,1)
        light.block([d*.085,.086-.068*(z+.36),z],[.019,.004,.009],ink)
      }
    }
    mask.round([0,.012,.019],[.116,.071,.026],coal,.009)
    for(let j=-3;j<=3;j++)light.block([j*.013,.012,.033],[.008,.017+.005*(3-abs(j)),.003],ink)
    glass.ellipsoid([0,.069,-.601],[.02,.027,.031],white,10,6)
  }else if(k===4){
    // Žaoka follows the arc of a faceted light crystal.
    body.round([0,.003,-.068],[.097,.079,.096],caseColor,.025)
    metal.round([0,.024,-.082],[.125,.04,.082],silver,.016)
    const A=[-.054,.038,-.088],B=[.052,.039,-.093],C=[-.017,.109,-.222],D=deviceTips[k]
    const left=[-.087,.194,-.171],right=[.028,.185,-.257]
    body.face(A,C,D,left,caseColor)
    metal.face(B,right,D,C,0xb0dffb)
    metal.face(A,B,C,null,0x9297ce)
    body.face(A,left,D,B,0x424990)
    for(const pts of [[A,left,D],[B,right,D],[C,D]]){
      light.pipe(pts,.0047,ink,6,true)
    }
    glass.ellipsoid([0,.037,-.059],[.019,.013,.017],white,12,6)
    for(let j=0;j<3;j++)light.block([-.038+j*.036,.008,-.014],[.009,.027,.009],ink)
  }else if(k===6){
    // Orion: three floating violet hoops around a luminous turquoise core.
    mask.round([0,-.01,-.251],[.098,.076,.466],coal,.02)
    body.round([0,.041,-.118],[.168,.12,.149],caseColor,.043)
    for(const side of [-1,1]){
      metal.round([side*.099,.045,-.333],[.043,.056,.45],gun,.019)
      light.round([side*.097,.079,-.33],[.012,.011,.39],ink,.004)
      for(let j=0;j<5;j++)body.round([side*.097,.067,-.155-j*.075],[.051,.034,.014],caseColor,.005)
    }
    for(let i=0;i<3;i++){
      const z=-.19-i*.17,r=.111-i*.007
      const ring=rad=>samples(28,t=>[rad*cos(t*tau),.063+rad*sin(t*tau),z])
      body.pipe(ring(r),.021,caseColor,8,true)
      light.pipe(ring(r-.021),.005,ink,6,true)
      for(let j=0;j<6;j++){
        const a=tau*j/6+i*.4
        metal.round([r*cos(a),.063+r*sin(a),z],[.039,.043,.057],silver,.009,[0,0,a],1)
      }
    }
    light.ellipsoid([0,.063,-.354],[.061,.061,.064],ink,18,9)
    glass.ellipsoid([0,.063,-.329],[.031,.031,.039],white,14,6)
    for(let i=-1;i<=1;i++)light.block([i*.032,.054,-.038],[.012,.04,.008],ink)
  }else{
    // Nova: a sealed copper sphere with curved light seams.
    const xyz=[0,.047,-.094]
    mask.ellipsoid(xyz,[.097,.098,.096],coal,22,12)
    const band=(radius,theta,phase=0)=>samples(32,t=>{
      const a=t*tau+phase,r=radius*cos(a)
      return [radius*sin(a),xyz[1]+r*sin(theta),xyz[2]+r*cos(theta)]
    })
    for(let i=0;i<3;i++){
      const a=PI*(i+.19)/3
      body.pipe(band(.095,a),.012,caseColor,8,true)
      light.pipe(band(.106,a),.004,ink,6,true)
    }
    metal.tube([0,.047,-.032],[0,.047,.008],.059,gun,22,.055)
    ringSeries(light,0,.047,.009,'z',[[0,.049],[.002,.038,ink]],24)
    glass.ellipsoid([0,.047,.01],[.024,.024,.008],white,14,6)
    for(let j=0;j<8;j++){
      const a=j*tau/8,x=.055*cos(a),y=.047+.055*sin(a)
      metal.round([x,y,.009],[.014,.014,.014],silver,.003,[0,0,a],1)
    }
  }
  return parts.map(p=>p.build())
}
export function createPulse(){
  if(!emitter)emitter=emitterParts()
  const root=new T.Group(),handheld=new T.Group()
  root.name='Impuls V'
  root.add(handheld)
  handheld.position.set(.171,-.164,-.304)
  handheld.scale.setScalar(.849)
  handheld.rotation.set(.062,.141,-.077,'YXZ')
  handheld.updateMatrix()
  root.userData.tip=new T.Vector3(0,.013,-.486).applyMatrix4(handheld.matrix)
  const panel=pulseDisplay()
  const materials=[trimMaterial,alloy,soot,polymer,bright.clone(),bright,panel.material]
  for(let i=0;i<emitter.length;i++)add(handheld,emitter[i],materials[i],false,false)
  const colors=[0x71edff,0xf7a7ff,0x68ffc2,0xffda56,0x92a7ff,0xff704c,0x74ffe2]
  const variants=[]
  const accent=bright.clone(),shell=trimMaterial.clone()
  let variant=-1,current=handheld
  root.userData.update=(t=0,charge=1,kit=-1,kick=0)=>{
    if(!Number.isInteger(kit)||!deviceNames[kit])kit=-1
    if(variant!==kit){
      variant=kit
      current.visible=false
      root.name=deviceNames[kit]||'Impuls V'
      if(kit<0||kit===2)current=handheld
      else{
        if(!variants[kit]){
          const model=variants[kit]=new T.Group()
          const geo=deviceCache[kit]??=arcadeDevice(kit)
          model.name=deviceNames[kit]
          model.scale.setScalar(kit===3?.81:kit===5?.744:kit===6?.691:.826)
          for(let j=0;j<geo.length;j++)add(model,geo[j],materials[j],false,false)
          root.add(model)
        }
        current=variants[kit]
      }
      current.visible=true
      handheld.children[5].material=kit<0?bright:accent
      handheld.children[0].material=kit<0?trimMaterial:shell
      if(kit>=0){
        accent.color.setHex(colors[kit])
        shell.color.setHex(colors[kit]).lerp(trimMaterial.color,.64)
      }
    }
    if(current!==handheld){
      const arc=kit===4?sin(kick*PI):0,orb=kit===5?kick:kit===6?-kick*.47:0
      current.position.set((kit===3?.19:.151)-arc*.158,-.157+.026*arc+.02*orb,-.322-.12*orb)
      current.rotation.set(.063-.8*arc+.17*orb,.142+.63*arc,-.078-.59*arc+.09*orb,'YXZ')
      current.updateMatrix()
    }
    root.userData.tip.fromArray(deviceTips[kit]||deviceTips[2]).applyMatrix4(current.matrix)
    materials[4].color.setHex(kit===2?colors[2]:0xffffff).multiplyScalar(.23+clamp(charge,0,1)*(.92+.092*sin(t*6))+.32*kick)
    if(current===handheld)panel.update(charge,kit===2?'TALAS':'IMPULS')
  }
  return root
}

