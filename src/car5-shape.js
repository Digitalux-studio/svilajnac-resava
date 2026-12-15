import * as T from 'three'

// Six silhouettes on one platform. Both axles and the sill stay put. A high
// waist and extended roof support the estate and crossover variants while the
// low coupes keep their compact side glass and broad rear fenders.
export const variants=[
  {name:'Resava R5',     rise:0,    back:0,   front:0,    waist:0},
  {name:'Resava Touring',rise:.154, back:.71, front:-.09, waist:.035},
  {name:'Resava Cross',  rise:.281, back:.54, front:-.14, waist:.092},
  {name:'Resava Sprint', rise:-.049,back:-.04,front:.035, waist:0},
  {name:'Resava Sportback',rise:.098,back:.38,front:-.05, waist:.027},
  {name:'Resava Veloce', rise:-.022,back:.08, front:.162, waist:.016}
]
const {smoothstep:s}=T.MathUtils
function slope(x,a,b){
  const t=(x-a)/(b-a)
  return t<=0||t>=1?0:6*t*(1-t)/(b-a)
}
function profile(p,n,v){
  const a=p.array
  for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2]
    const t=s(y,.878,1.365),u=s(z,-.241,.769)
    const lower=s(y,.418,1.103)
    a[i+1]+=v.waist*lower+(v.rise-v.waist)*t
    a[i]+=.148*x*v.rise*t
    const front=s(y,.774,1.208)
    a[i+2]+=v.back*u*t+v.front*(1-u)*front
    // Inverse transpose of the local shape Jacobian. Preserve shaped
    // tangents at the hood, rear corners, barrel seams and door shoulders.
    const ty=slope(y,.878,1.365),uz=slope(z,-.241,.769)
    const dx=1+.148*v.rise*t,dy=.148*v.rise*x*ty
    const ey=1+v.waist*slope(y,.418,1.103)+(v.rise-v.waist)*ty
    const fy=v.back*u*ty+v.front*(1-u)*slope(y,.774,1.208)
    const fz=1+(v.back*t-v.front*front)*uz
    const b=n.array,nx=b[i]/dx,nz=b[i+2]/fz,ny=(b[i+1]-dy*nx-fy*nz)/ey
    const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
    b[i]=nx*inv;b[i+1]=ny*inv;b[i+2]=nz*inv
  }
}
function shaped(source,v,doors){
  // Share indices, UVs and colours across all six cars. Duplicate the moving
  // coordinates alone; no skinning shader, skeleton or extra door draw calls.
  const ranges=source.userData.hinges
  if(!v.rise&&!ranges)return source
  const g=new T.BufferGeometry()
  g.setIndex(source.index)
  for(const [key,value] of Object.entries(source.attributes)){
    g.setAttribute(key,key==='position'||key==='normal'?value.clone():value)
  }
  const {position:p,normal:n}=g.attributes
  if(v.rise){
    profile(p,n,v)
  }
  if(ranges){
    const entries=ranges.map(([side,i,end])=>{
      const begin=3*i,limit=end*3
      return {side,begin,rest:p.array.slice(begin,limit),normal:n.array.slice(begin,limit)}
    })
    doors.push({p,n,entries})
  }
  g.computeBoundingSphere()
  if(ranges)g.boundingSphere.radius+=.46
  return g
}
export function chassis(source,index){
  const v=variants[index],doors=[],body={}
  for(const [name,geom] of Object.entries(source))body[name]=name==='wheels'?geom:shaped(geom,v,doors)
  let last=-1,prev=-1
  function swing(open,side=-1){
    open=T.MathUtils.clamp(open,0,1)
    side=side<0?-1:1
    if(open===last&&side===prev||!open&&!last)return
    const angle=side*open*1.13446,c=Math.cos(angle),s=Math.sin(angle),cx=side*.885,cz=-.746
    for(const {p,n,entries} of doors){
      for(const {side:which,begin,rest,normal} of entries){
        if(which!==side||open===0){
          if(which===prev&&last){
            p.array.set(rest,begin)
            n.array.set(normal,begin)
          }
          continue
        }
        for(let i=0;i<rest.length;i+=3){
          const x=rest[i]-cx,z=rest[i+2]-cz,j=begin+i
          p.array[j]=cx+c*x+s*z
          p.array[j+2]=cz-s*x+c*z
          n.array[j]=c*normal[i]+s*normal[i+2]
          n.array[j+2]=-s*normal[i]+c*normal[i+2]
        }
      }
      p.needsUpdate=n.needsUpdate=true
    }
    last=open;prev=side
  }
  return {body,swing}
}
