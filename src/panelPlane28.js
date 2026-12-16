// Windows outside the extrusion of an inhabited floor. A roof light
// can be a trapezoid on a slanted hip, so use its four measured corners
// instead of approximating it with the bounding box of a vertical wall.
const {min,max,abs,hypot}=Math
export function panel28(model,roof=false,owner){
 const {x,z,nx,nz,width}=model,ny=model.ny||0
 const u=model.ux??nz,uy=model.uy||0,v=model.uz??-nx
 const height=roof?model.height:model.high-model.low
 const y=roof?model.y:(model.low+model.high)*.5
 const vx=ny*v-nz*uy,vy=nz*u-nx*v,vz=nx*uy-ny*u
 const corners=model.corners||[[-1,-1],[1,-1],[1,1],[-1,1]].map(([h,k])=>
  [x+u*h*width*.5+vx*k*height*.5,y+uy*h*width*.5+vy*k*height*.5,z+v*h*width*.5+vz*k*height*.5])
 const planes=[]
 let low=Infinity,high=-Infinity,radius=.1
 for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4]
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const ax=dy*nz-dz*ny,ay=dz*nx-dx*nz,az=dx*ny-dy*nx
   const k=ax*a[0]+ay*a[1]+az*a[2]
   const s=(ax*x+ay*y+az*z>k?-1:1)/(hypot(ax,ay,az)||1)
   planes.push([s*ax,s*az,s*k,s*ay])
   high=max(high,a[1]);low=min(low,a[1]);radius=max(radius,abs(a[0]-x),abs(a[2]-z))
 }
 const offset=x*nx+y*ny+z*nz
 // The clubhouse glazing sits on a layered door and stone surround.
 // Its deepest back face is 246 mm behind the glass.
 const depth=roof?.165:owner===398033592?.27:.108
 return {panel28:true,roof,x,y,z,nx,ny,nz,u,v,uy,vx,vy,vz,low,high,height,width,model,depth,
   floor:model.floor,wing:model.wing,planes,corners,radius,offset,count:1}
}
export function panelCut28(p){
 const {x,z,nx,ny,nz,offset}=p
 const d=p.depth
 const planes=p.planes.map(([u,v,k,h])=>[u,v,k+.008,h])
 planes.push([nx,nz,offset+d,ny],[-nx,-nz,-offset+d,-ny])
 const low=p.low-d,high=p.high+d
 return {x,z,y:p.y,w:p.radius+d,low,high,angled28:true,frame28:p,rows:[{base:low,top:high,planes}]}
}
export function onPanel28(w,x,y,z,eps=0){
 for(const [u,v,d,h] of w.planes)if(u*x+v*z+h*y>d+eps)return false
 return true
}
const winding28=new WeakMap()
function winding(f){
 let sign=winding28.get(f)
 if(!sign){
   let area=0
   for(let i=0,j=f.length-2;i<f.length;j=i,i+=2)area+=f[j]*f[i+1]-f[j+1]*f[i]
   sign=area<0?-1:1
   winding28.set(f,sign)
 }
 return sign
}
// Reject a duplicate survey face only over the actual light. This runs
// before nearest-hit selection, so a broken pane leaves the next real
// wall, partition or floor in the trace. Check the panel AND the point on
// its backing to preserve the reveal on an oblique crossing.
export function panelBacking28(volume,panels,o,d,s,limit,dx=0,dz=0){
 const roof=!dx&&!dz,stand=volume.key===398033592
 const x=o.x+d.x*s,y=(o.y??1.3)+(d.y||0)*s,z=o.z+d.z*s
 // The stadium's survey merges two clubhouse volumes. Its rear line
 // drifts up to 1.43 m from the actual wall, the boxes by at most .25 m.
 for(const p of panels){
   if(p.roof!==roof)continue
   if(roof){
     if(abs(y-p.y)>1.5||abs(x-p.x)>p.radius+.1||abs(z-p.z)>p.radius+.1)continue
   }else{
     if(volume.index!=null&&volume.index!==p.floor||y<p.low||y>p.high)continue
     const depth=stand&&volume.slot===volume.id?1.5:p.depth
     if(abs((x-p.x)*p.nx+(z-p.z)*p.nz)>depth||!onPanel28(p,x,y,z,.0001))continue
     const dot=(dz*p.nx-dx*p.nz)*winding(volume.f)
     if(dot<(stand?.98:.5)*hypot(dx,dz))continue
   }
   const denom=p.nx*d.x+p.ny*(d.y||0)+p.nz*d.z
   if(abs(denom)<1e-7)continue
   const t=(p.offset-p.nx*o.x-p.ny*(o.y??1.3)-p.nz*o.z)/denom
   if(t<.001||t>limit+.000001)continue
   if(onPanel28(p,o.x+d.x*t,(o.y??1.3)+(d.y||0)*t,o.z+d.z*t,.0001))return true
 }
 return false
}
export function panelHit28(a,planes,o,d,limit,glass,wall){
 const y=o.y??1.3,dy=d.y||0
 let result=wall
 for(const p of planes){
   const {nx,ny,nz}=p,denom=nx*d.x+ny*dy+nz*d.z
   if(abs(denom)<1e-7)continue
   const t=(p.offset-nx*o.x-ny*y-nz*o.z)/denom
   if(t<.001||t>limit||!onPanel28(p,o.x+d.x*t,y+dy*t,o.z+d.z*t,.0001))continue
   if(result&&result.distance<t)continue
   if(glass.has(a.id,p.first))continue
   const k=denom<0?1:-1
   result={item:a,distance:t,pane28:p.first,normal:{x:k*nx,y:k*ny,z:k*nz}}
   limit=t
 }
 return result
}
