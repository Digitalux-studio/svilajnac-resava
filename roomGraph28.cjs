'use strict'
// Offline connectivity check. The grid follows the longest facade and
// cell centres represent the centre of the same disk as the street actor.
const {hypot,max,min,ceil,floor,abs,round}=Math
// Resolve source files relative to this repository, including packed data.
// Tests exercise the same collision and entry points as the game.
function roomModule(){
 const pkg={exports:{}}
 const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
   export {town27,inside27} from './src/cityIndex27.js'
   export {layout28,roomSection28} from './src/interior28.js'
   export {stairAt28} from './src/stairs28.js'
   export {touches27} from './src/roomTour27.js'
   export {contents27} from './src/floorPlan27.js'
   export {access28} from './src/roomAccess28.js'
   export {opening27} from './src/breach27.js'
   export {passage28} from './src/passage28.js'
 `},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
  loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
 new Function('module','exports','require',code)(pkg,pkg.exports,require)
 return pkg.exports
}
function scan(m,plan,part,f,pitch=.13,trace=false){
 const r=part.rooms,wing=part.wing,blocks=part.blocks,radius=part.radius
 const edge=r.edges.reduce((a,b)=>a.len>b.len?a:b)
 const {u,v}=edge
 const U=(x,z)=>(x-edge.x)*u+(z-edge.z)*v,V=(x,z)=>(z-edge.z)*u-(x-edge.x)*v
 const X=r.edges.map(q=>U(q.x,q.z)),Z=r.edges.map(q=>V(q.x,q.z))
 const left=min(...X)-1.491*pitch,back=min(...Z)-1.473*pitch
 const cols=ceil((max(...X)-left)/pitch)+2,rows=ceil((max(...Z)-back)/pitch)+2,n=cols*rows
 const col=x=>(x-left)/pitch,row=z=>(z-back)/pitch
 const idx=(x,z)=>round(col(U(x,z)))+round(row(V(x,z)))*cols
 const px=j=>edge.x+(left+j%cols*pitch)*u-(back+floor(j/cols)*pitch)*v
 const pz=j=>edge.z+(left+j%cols*pitch)*v+(back+floor(j/cols)*pitch)*u
 const grid=new Int32Array(n).fill(-1)
 const spans=[]
 for(let k=1;k<rows-1;k++){
   const z=back+k*pitch
   spans.length=0
   for(let i=0,j=X.length-1;i<X.length;j=i++){
     if((Z[i]>z)!==(Z[j]>z))spans.push(X[i]+(X[j]-X[i])*(z-Z[i])/(Z[j]-Z[i]))
   }
   spans.sort((a,b)=>a-b)
   for(let i=1;i<spans.length;i+=2)grid.fill(0,k*cols+ceil(col(spans[i-1])),k*cols+ceil(col(spans[i])))
 }
 function stamp(p,margin,value){
   const dx=U(p.x,p.z),dz=V(p.x,p.z),c=p.u*u+p.v*v,s=p.v*u-p.u*v
   const w=abs(c)*p.a+abs(s)*p.b+margin*1.415,d=abs(s)*p.a+abs(c)*p.b+margin*1.415
   const x0=max(1,ceil(col(dx-w))),x1=min(cols-2,floor(col(dx+w)))
   const z0=max(1,ceil(row(dz-d))),z1=min(rows-2,floor(row(dz+d)))
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
     const k=j*cols+i
     if(grid[k])continue
     if(value===-2){
       if(m.stairAt28(plan.flights,f,px(k),pz(k),radius,part.lo)!==null)grid[k]=value
     }else{
       const x=left+i*pitch-dx,z=back+j*pitch-dz
       const a=max(0,abs(x*c+z*s)-p.a),b=max(0,abs(z*c-x*s)-p.b)
       if(a*a+b*b<radius*radius)grid[k]=value
     }
   }
 }
 for(const s of part.going.concat(part.coming))stamp(s.well,radius+.056,-2)
 for(let i=0;i<blocks.length;i++)stamp(blocks[i],radius,-3-i)
 const inside=(x,z)=>m.inside27(part.volume.f,x,z)&&
     m.stairAt28(plan.flights,f,x,z,radius,part.lo)===null&&!m.touches27(blocks,x,z,radius)
 const queue=new Int32Array(n),links=[1,-1,cols,-cols]
 const parent=trace?new Int8Array(n):null
 function flood(src,group){
   let top=1,x=0,z=0,deep=0
   queue[0]=src;grid[src]=group
   for(let i=0;i<top;i++){
     const k=queue[i]
     if(group!==1){x+=px(k);z+=pz(k)}
     if(grid[k+1]>=0&&grid[k-1]>=0&&grid[k+cols]>=0&&grid[k-cols]>=0)deep++
     for(let l=0;l<4;l++){
       const next=k+links[l]
       if(grid[next]===0){
         grid[next]=group;queue[top++]=next
         if(parent)parent[next]=l+1
       }
     }
   }
   return {id:group,area:top*pitch*pitch,x:x/top,z:z/top,deep}
 }
 const landings=part.entries.map(d=>({x:d.x-d.nx*.79,z:d.z-d.nz*.79})).concat(part.coming.map(s=>s.end))
 if(!landings.length)throw Error('Missing landing '+[plan.item.key,f,wing])
 const point=(x,z)=>{
   const k=idx(x,z)
   if(grid[k]>=0)return grid[k]
   if(!inside(x,z))return grid[k]
   for(const q of links)if(grid[k+q]>=0&&hypot(x-px(k+q),z-pz(k+q))<pitch*1.21)return grid[k+q]
   return grid[k]
 }
 let main=0,misplaced=0
 for(let i=0;i<landings.length;i++){
   const q=landings[i],k=idx(q.x,q.z)
   if(grid[k]===0&&(!i||plan.item.key===-6652||plan.item.key===-6777))main+=flood(k,1).area
   if(point(q.x,q.z)!==1||!inside(q.x,q.z))misplaced++
 }
 for(const s of part.going)if(point(s.start.x,s.start.z)!==1||!inside(s.start.x,s.start.z))misplaced++
 const areas=[]
 for(let i=0;i<n;i++)if(!grid[i])areas.push(flood(i,areas.length+2))
 const doorErrors=[],crossings=[]
 for(const d of r.doors){
   const x=d.x+d.u*d.len*.5,z=d.z+d.v*d.len*.5
   const group=point(x,z)
   // The centre can be clear yet lead straight into the handrail.
   // At least one line across both jambs must fit the player.
   const free=s=>inside(x+s*d.u+.39*d.v,z+s*d.v-.39*d.u)&&
                 inside(x+s*d.u-.39*d.v,z+s*d.v+.39*d.u)&&
                 inside(x+s*d.u,z+s*d.v)
   const shift=free(0)?0:free(.18)?.18:free(-.18)?-.18:null
   const blocked=!inside(x,z)||shift===null
   if(group!==1||blocked)doorErrors.push({d,x,z,group,blocked})
   else if(trace)crossings.push({d,x:x+shift*d.u,z:z+shift*d.v})
 }
 // Ignore narrow pockets between a wall and the back of a cabinet.
 // Retain even a tiny component if a door or a landing leads into it.
 const isolated=areas.filter(q=>q.area>.34||q.deep&&q.area>.17||doorErrors.some(b=>b.group===q.id))
 return {plan,part,f,pitch,grid,idx,point,inside,px,pz,areas,isolated,doorErrors,misplaced,main,blocks,n,cols,
  landings,crossings,parent,links,
  fails:isolated.length+doorErrors.length+misplaced}
}
module.exports={scan,roomModule}
