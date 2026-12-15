// Local metres parallel to, then outward from, the long school wing.
// The parcel follows mapped way 397533269, set back from the service road
// and from the crest of the Resava. Openings are aligned with walkable paths.
const c=Math.cos(.736),s=Math.sin(.736)
export const schoolFencePoint16=(u,v)=>[-278.79+c*u+s*v,403.82+s*u-c*v]
export const fenceRuns16=[]
export const fenceBlocks16=[]
export const gateOpenings16=[]

function run(kind,...path){
 const h={school:1.82,court:3.26,divider:3.77,river:1.48}[kind]
 const points=path.map(p=>schoolFencePoint16(...p))
 fenceRuns16.push({kind,h,points})
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[a,b]=points[i],len=Math.hypot(a-x,b-z)
  const count=Math.ceil(len/16)
  for(let j=0;j<count;j++){
   const t=(j+.5)/count
   fenceBlocks16.push([x+(a-x)*t,z+(b-z)*t,len/count+.04,kind==='river'?.255:.115,h,Math.atan2(z-b,a-x)])
  }
 }
}
function gate(name,a,b,h,side=0){
 const A=schoolFencePoint16(...a),B=schoolFencePoint16(...b)
 const angle=Math.atan2(A[1]-B[1],B[0]-A[0])
 const leaf=side?Math.min(2.44,Math.hypot(A[0]-B[0],A[1]-B[1])*.45):0
 gateOpenings16.push({name,A,B,h,angle,leaf,side})
 for(const [x,z] of [A,B])fenceBlocks16.push([x,z,.207,.207,h,angle])
 // Open leaves rest almost parallel to the fixed panels, clear of the pedestrian route.
 if(leaf)for(const sign of [-1,1]){
  const [x,z]=sign<0?A:B,offset=.153*side
  fenceBlocks16.push([x+sign*leaf*.5*Math.cos(angle)+offset*Math.sin(angle),
   z-sign*leaf*.5*Math.sin(angle)+offset*Math.cos(angle),leaf,.095,h-.16,angle])
 }
}
// The frontage on Kralja Petra I is open. Start the panels on the
// avenue side of the corner building, with no posts across the road frontage.
run('school',[41.83,-36.35],[41.83,-6])
gate('Topoljar',[41.83,-6],[41.83,9.5],1.94)
run('school',[41.83,9.5],[41.83,33.8])
gate('Aleja',[41.83,33.8],[41.83,41.15],2.12,1)
run('court',[41.83,41.15],[41.83,50])
gate('Most',[41.83,50],[41.83,57],2.16,1)
run('court',[41.83,57],[41.83,87.5])
gate('Kej',[41.83,87.5],[41.83,95.25],2.1)
run('court',[41.83,95.25],[41.83,105])
run('river',[41.83,105],[34,109.2],[5,123.1],[-9,128.65],[-30,134.75],[-55.55,135.6])
run('court',[-55.55,135.6],[-53.4,98.4])
gate('Tereni',[-53.4,98.4],[-52.4,92.3],2.12)
run('court',[-52.4,92.3],[-53.5,60],[-52.55,53.5])
gate('Centar',[-52.55,53.5],[-52.45,47.35],2.12)
// Service entrance west of the school. Two openings meet the cross paths.
run('school',[-52.45,47.35],[-52.45,20.1])
gate('Servis',[-52.45,20.1],[-52.45,12.3],1.95,1)
run('school',[-52.45,12.3],[-52.45,-1.25])
gate('Sala',[-52.45,-1.25],[-52.45,-7.5],1.95)
run('school',[-52.45,-7.5],[-51.45,-23.4])
// The higher green panel wall between the paved school forecourt and tartan.
run('divider',[-30,46.95],[4.2,46.95])
gate('Školski trg',[4.2,46.95],[15.8,46.95],3.62,-1)
run('divider',[15.8,46.95],[24,47.15],[28.4,49.66])

export const racks16=[
 [...schoolFencePoint16(29.9,41.95),-.736],
 [...schoolFencePoint16(17.7,40.6),-.736]
]
for(const [x,z,a] of racks16)fenceBlocks16.push([x,z,3.1,2.01,1.04,a])

export function clearFence16(data){
 for(const p of data.plants){
  if(p[0]<-341||p[0]>-158||p[1]<251||p[1]>478||!p[2])continue
  const [x,z]=p
  // Only generated trunks directly intersecting panels or a gate threshold.
  for(const [X,Z,w,d,,a] of fenceBlocks16){
   const dx=x-X,dz=z-Z
   if(Math.abs(dx)+Math.abs(dz)>16)continue
   const c=Math.cos(a),s=Math.sin(a)
   if(Math.abs(dx*c-dz*s)<w*.5+.45&&Math.abs(dx*s+dz*c)<d*.5+.45){p[2]=0;break}
  }
  for(const {A,B,angle} of gateOpenings16){
   const dx=x-(A[0]+B[0])*.5,dz=z-(A[1]+B[1])*.5
   if(Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<Math.hypot(A[0]-B[0],A[1]-B[1])*.5+.25&&Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))<1.6){p[2]=0;break}
  }
 }
}
