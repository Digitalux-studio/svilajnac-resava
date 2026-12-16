// One physical light in the upper third of each swinging entrance.
// Dimensions are fractions of the SAME leaf used for the timber mesh.
export const light28={left:.2325,right:.7535,bottom:.561,top:.841}
export const leafBase28=.106,hingeDepth28=0
export const leafHeight28=lintel=>Math.min(2.45,lintel-.23)-leafBase28
export const swing28=(angle,t)=>angle+Math.PI*.5*t*t*(3-2*t)
// A proximity-driven hinge has exactly the same orientation on the
// host, on each client and even in a headless simulation. There is no
// independent animation clock to resynchronise after a dropped packet.
export function leafAmount28(d,p,confirmed=false){
 const x=(confirmed?p.tx??p.x:p.x)-d.x,z=(confirmed?p.tz??p.z:p.z)-d.z
 const r=x*x+z*z
 if(r>=12.96)return 0
 const lateral=Math.abs(x*d.u+z*d.v)
 if(lateral>=1.7)return 0
 return Math.min(1,(3.6-Math.sqrt(r))/1.42,(1.7-lateral)/.55)
}
export function leafPose28(d,amount,out={}){
 const a=swing28(Math.atan2(d.nx,d.nz),amount)
 out.x=d.x-d.nz*d.width*.5+d.nx*hingeDepth28
 out.z=d.z+d.nx*d.width*.5+d.nz*hingeDepth28
 out.nx=Math.sin(a);out.nz=Math.cos(a)
 out.u=out.nz;out.v=-out.nx
 return out
}
export function movedLight28(p,amount){
 if(!amount||!p.door28)return p
 const q=leafPose28(p.door28,amount,{...p})
 const t=p.door28.width*(light28.left+light28.right)*.5
 q.x+=q.u*t;q.z+=q.v*t
 return q
}
export function missingDoor28(d,cuts){
 return !!cuts?.some(c=>c.low<2.5&&(c.x-d.x)**2+(c.z-d.z)**2<(c.w+.58)**2)
}
export function doorLight28(d,lintel,frame,slot){
 const {nx,nz}=d,u=nz,v=-nx
 const {left,right,top,bottom}=light28
 const b=((left+right)*.5-.5)*d.width
 const height=leafHeight28(lintel)
 return {door28:d,x:d.x+u*b,z:d.z+v*b,u,v,nx,nz,width:(right-left)*d.width,
   low:leafBase28+height*bottom,high:leafBase28+height*top,
   t:d.t+b*(d.u*u+d.v*v),edge:d.edge,count:1,first:slot,slot,frame,wing:0,floor:0}
}
// Cut the through-opening in each moulding as well as in the wooden
// core. Keep the original surface depth, grain and material on all rails.
export function glazedLeaf28(box){
 const {left,right,bottom,top}=light28
 return (x,y,z,w,h,d,ink,finish)=>{
   const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
   if(l>=right||b>=top||r<=left||t<=bottom)return box(x,y,z,w,h,d,ink,finish)
   if(l<left)box((l+left)*.5,y,z,left-l,h,d,ink,finish)
   if(r>right)box((r+right)*.5,y,z,r-right,h,d,ink,finish)
   const p=Math.max(l,left),q=Math.min(r,right)
   if(b<bottom)box((p+q)*.5,(b+bottom)*.5,z,q-p,bottom-b,d,ink,finish)
   if(t>top)box((p+q)*.5,(top+t)*.5,z,q-p,t-top,d,ink,finish)
 }
}
