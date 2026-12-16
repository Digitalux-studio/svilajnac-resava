// Small, reusable unit meshes; no draw call or geometry per lamp or cup.
// +Y is vertical. Texture scale and colours are supplied by the parent room.
const {sin,cos,PI}=Math
function loft(rings,loop){
 const points=[],tri=[]
 let bottom=0,n
 for(let j=0;j<rings.length;j++){
   const [y,...args]=rings[j],k=points.length
   for(const [x,z] of loop(...args))points.push([x,y,z])
   n=points.length-k
   if(j)for(let i=0;i<n;i++){
     const q=(i+1)%n
     tri.push(k+i,k+q,k-n+q,k+i,k-n+q,k-n+i)
   }
   bottom=k
 }
 for(let i=1;i<n-1;i++)tri.push(0,i,i+1,bottom,bottom+i+1,bottom+i)
 return {points,tri}
}
const circle=(r,n)=>Array.from({length:n},(_,i)=>[cos(2*PI*i/n)*r,sin(2*PI*i/n)*r])
const rectangle=(r,e)=>[[-r+e,-r],[r-e,-r],[r,-r+e],[r,r-e],[r-e,r],[-r+e,r],[-r,r-e],[-r,-r+e]]
export const roomShapes27={
 dial:loft([[-.5,.5,24],[.5,.5,24]],circle),
 cylinder:loft([[-.5,.5,10],[.5,.5,10]],circle),
 taper:loft([[-.5,.327,10],[.5,.5,10]],circle),
 leaf:loft([[-.5,.023,5],[-.066,.5,5],[.312,.304,5],[.5,.023,5]],(r,n)=>circle(r,n).map(([x,z])=>[x,z*.88+.045])),
 soft:loft([[-.5,.464,.056],[-.436,.5,.067],[.436,.5,.067],[.5,.464,.056]],rectangle),
 round:loft([[-.5,.312,.117],[-.421,.454,.146],[-.205,.5,.128],[.184,.5,.137],[.43,.452,.144],[.5,.319,.091]],rectangle)
}
