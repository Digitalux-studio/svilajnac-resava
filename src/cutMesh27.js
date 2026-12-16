// Clip only triangles actually touched by a break. The replacement mesh
// keeps the source material, UVs, vertex lighting and LOD order. Neither an
// opaque decal nor a hidden box is needed to simulate a gap.
import * as T from 'three'
import {ground} from './layout.js'
const {min,max}=Math,epsilon=1e-6
// One time budget covers the complete lot, including all of its draws.
// Restart the clock on resume, since the caller may wait several frames.
const slice28=.56
function* resume28(clock){
 yield
 clock.end=performance.now()+slice28
}
// A vertex stores world xyz and two barycentric coordinates on its source
// triangle. Clipping them together avoids a separate pass per UV channel.
function split(poly,x,y,z,d){
 const left=[],right=[]
 let a=poly.at(-1),h=a[0]*x+a[1]*y+a[2]*z-d
 for(const b of poly){
   const k=b[0]*x+b[1]*y+b[2]*z-d
   if((h>epsilon&&k< -epsilon)||(k>epsilon&&h< -epsilon)){
     const t=h/(h-k)
     const v=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),
       a[3]+t*(b[3]-a[3]),a[4]+t*(b[4]-a[4])]
     left.push(v);right.push(v)
   }
   if(k<=epsilon)left.push(b)
   if(k>=-epsilon)right.push(b)
   a=b;h=k
 }
 return [left,right]
}
function rowClip(poly,row,out){
 let piece=poly
 const n=out.length
 for(let i=0;i<row.planes.length;i++){
   const e=row.planes[i],x=e[0],z=e[1],d=e[2],y=e[3]??0
   let inner=false,outer=false
   for(const v of piece){
     const h=v[0]*x+v[2]*z+v[1]*y-d
     if(h>epsilon)outer=true
     else inner=true
   }
   if(!outer)continue
   if(!inner){out.length=n;out.push(poly);return false}
   const [a,b]=split(piece,x,y,z,d)
   if(a.length<3){out.length=n;out.push(poly);return false}
   if(b.length>=3)out.push(b)
   piece=a
 }
 return true
}
function subtract(poly,cut,out){
 let low=Infinity,high=-Infinity
 for(const v of poly){low=min(low,v[1]);high=max(high,v[1])}
 if(high<=cut.low||low>=cut.high){out.push(poly);return false}
 const n=out.length
 let left=poly,changed=false
 if(low<cut.low){
   const [a,b]=split(poly,0,1,0,cut.low)
   if(a.length>=3)out.push(a)
   left=b
 }
 for(const row of cut.rows){
   if(row.top<=low||left.length<3)continue
   if(high<=row.top){
     if(rowClip(left,row,out))changed=true
     left=null
     break
   }
   const [a,b]=split(left,0,1,0,row.top)
   if(a.length>=3&&rowClip(a,row,out))changed=true
   left=b
 }
 if(!changed){out.length=n;out.push(poly)}
 else if(left?.length>=3)out.push(left)
 return changed
}
function align(cut){
 const y=ground(cut.x,cut.z)
 return {...cut,low:cut.low+y,high:cut.high+y,rows:cut.rows.map(r=>({
   ...r,top:r.top+y,planes:cut.angled28?r.planes.map(([u,v,d,h])=>[u,v,d+h*y,h]):r.planes}))}
}
// Same taper for holes in ceiling tiles and structural floor plates.
export function perforate27(tri,cuts){
 let polys=[tri],touched=false
 for(const cut of cuts){
   const result=[]
   for(const p of polys)if(subtract(p,cut,result))touched=true
   if(!result.length)return []
   polys=result
 }
 return touched?polys:null
}

// Large walls can have hundreds of windows on one source triangle. Walk
// the fragments in their original order, applying the remaining cuts to
// each descendant. Keep its bounds until the next split so that distant
// panes cost only a bounds check. A single triangle can span many slices.
function* wideFace28(tri,cuts,clock){
 const stack=[tri],from=[0],result=[],pieces=[]
 let touched=false,left=128
 while(stack.length){
   const poly=stack.pop(),start=from.pop()
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity,lo=Infinity,hi=-Infinity
   for(const p of poly){
     l=min(l,p[0]);r=max(r,p[0]);lo=min(lo,p[1]);hi=max(hi,p[1]);t=min(t,p[2]);b=max(b,p[2])
   }
   let j=start
   for(;j<cuts.length;j++){
     if(--left===0){
       if(performance.now()>=clock.end)yield* resume28(clock)
       left=128
     }
     const cut=cuts[j],box=cut.bounds28
     if(lo>=cut.high||hi<=cut.low||box&&
       (r<box.l-epsilon||l>box.r+epsilon||b<box.t-epsilon||t>box.b+epsilon))continue
     pieces.length=0
     if(!subtract(poly,cut,pieces))continue
     touched=true
     for(let k=pieces.length-1;k>=0;k--){stack.push(pieces[k]);from.push(j+1)}
     break
   }
   if(j===cuts.length)result.push(poly)
 }
 return touched?result:null
}

function place(a,b,c,k,xyz,m,t){
 const x=xyz[k*3],y=xyz[k*3+1],z=xyz[k*3+2],p=t[a]
 p[0]=m[0]*x+m[4]*y+m[8]*z+m[12]
 p[1]=m[1]*x+m[5]*y+m[9]*z+m[13]
 p[2]=m[2]*x+m[6]*y+m[10]*z+m[14]
 p[3]=b;p[4]=c
}
function inReach(t,cuts){
 const [a,b,c]=t
 for(const u of cuts){
   const r=u.w*1.56+.15
   if(min(a[0],b[0],c[0])<u.x+r&&max(a[0],b[0],c[0])>u.x-r&&
      min(a[1],b[1],c[1])<u.high&&max(a[1],b[1],c[1])>u.low&&
      min(a[2],b[2],c[2])<u.z+r&&max(a[2],b[2],c[2])>u.z-r)return true
 }
 return false
}
// A row of bits represents up to 32 cuts in their original order. Store
// cumulative starts and ends along each axis. This works for a sliver of
// trim as well as a wall triangle crossing the whole length of a school.
function axis28(all,begin,end){
 const words=(all.length+31)>>>5
 const mask=new Uint32Array(words*64),half=words*32
 let first=Infinity,last=-Infinity
 for(const q of all){first=min(first,q[begin]);last=max(last,q[end])}
 const scale=31/(last-first||1)
 for(let i=0;i<all.length;i++){
   const q=all[i],word=i>>>5
   mask[word+words*Math.floor((q[begin]-first)*scale)]|=1<<i
   mask[word+half+words*Math.floor((q[end]-first)*scale)]|=1<<i
 }
 for(let i=words;i<half;i++){
   mask[i]|=mask[i-words]
   const k=2*half-1-i
   mask[k]|=mask[k+words]
 }
 return {mask,first,scale,words}
}
function offset28(axis,value){
 return min(31,max(0,Math.floor((value-axis.first)*axis.scale)))*axis.words
}
function* levels28(cuts,clock){
 const all=[]
 for(let j=0;j<cuts.length;j++){
   if(!(j&31)&&performance.now()>=clock.end)yield* resume28(clock)
   const c=cuts[j]
   const {x,z,rect28:q,inner28:s}=c
   const rx=q?Math.abs(q.u)*q.a+Math.abs(q.v)*q.b:c.w*1.56+.15
   const rz=q?Math.abs(q.v)*q.a+Math.abs(q.u)*q.b:c.w*1.56+.15
   const p={c,l:s?.l??x-rx,r:s?.r??x+rx,t:s?.t??z-rz,b:s?.b??z+rz,lo:c.low,hi:c.high,
     planes:c.rows.length===1&&!c.angled28?c.rows[0].planes:null,slab:s?.slab}
   if(q||s)c.bounds28=p
   all.push(p)
 }
 const result={all,fit:cuts.find(c=>c.fit28)?.fit28}
 if(all.length>=32){
   result.x=axis28(all,'l','r')
   if(performance.now()>=clock.end)yield* resume28(clock)
   result.y=axis28(all,'lo','hi')
   result.z=axis28(all,'t','b')
 }
 return result
}
function localCuts(t,selection){
 const a=t[0],b=t[1],c=t[2],lo=min(a[1],b[1],c[1]),hi=max(a[1],b[1],c[1])
 const l=min(a[0],b[0],c[0]),r=max(a[0],b[0],c[0])
 const near=min(a[2],b[2],c[2]),far=max(a[2],b[2],c[2]),dest=selection.dest
 const {all:row,x,y,z}=selection
 let x0,x1,y0,y1,z0,z1,word=0,bits=0
 if(x){
   const half=x.words*32
   x0=offset28(x,r);x1=half+offset28(x,l)
   y0=offset28(y,hi);y1=half+offset28(y,lo)
   z0=offset28(z,far);z1=half+offset28(z,near)
 }
 let cap,n=0
 next:for(let j=0;j<row.length;j++){
   if(x){
     while(!bits){
       if(word===x.words)break next
       bits=x.mask[x0+word]&x.mask[x1+word]&y.mask[y0+word]&y.mask[y1+word]&z.mask[z0+word]&z.mask[z1+word]
       word++
     }
     j=word*32-1-Math.clz32(bits&-bits)
     bits&=bits-1
   }
   const q=row[j],cut=q.c
   if(lo>=cut.high||hi<=cut.low||r<q.l||l>q.r||far<q.t||near>q.b)continue
   if(q.slab){
     if(cap===undefined){
       const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
       const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
       cap=(x*v-y*u)**2+(z*v-y*w)**2<(x*w-z*u)**2
     }
     if(!cap)continue
   }
   const edges=q.planes
   if(edges){
     let full=lo>=cut.low&&hi<=cut.high
     for(let i=0;i<edges.length;i++){
       const p=edges[i],u=p[0],v=p[1],d=p[2]
       const x=a[0]*u+a[2]*v,y=b[0]*u+b[2]*v,z=c[0]*u+c[2]*v
       if(x>d&&y>d&&z>d)continue next
       if(x>d||y>d||z>d)full=false
     }
     if(full)return 2
   }
   dest[n++]=cut
 }
 dest.length=n
 return n?1:0
}
function update(attr,offset,n){
 if(attr.updateRanges.length>=14){
   let end=offset+n
   for(const r of attr.updateRanges){offset=min(offset,r.start);end=max(end,r.start+r.count)}
   attr.clearUpdateRanges();n=end-offset
 }
 attr.addUpdateRange(offset,n);attr.needsUpdate=true
}
function interpolate(attribute,out,weights,offset=0){
 const size=attribute.itemSize,src=attribute.array
 let dst=offset*size
 for(let k=0;k<weights.length;k+=5){
   const a=weights[k]*size,b=weights[k+1]*size,c=weights[k+2]*size
   // Interpolate differences. The usual weighted sum can undershoot a
   // constant byte by one ulp, truncating a room code to its neighbour.
   const u=weights[k+3],v=weights[k+4]
   for(let j=0;j<size;j++){
     const origin=src[c+j]
     out[dst++]=origin+u*(src[a+j]-origin)+v*(src[b+j]-origin)
   }
 }
}
// The same box-centred sphere as BufferGeometry.computeBoundingSphere,
// with checkpoints in both linear passes over a large new surface.
function* sphere28(position,clock){
 const sphere=new T.Sphere(),box=new T.Box3(),v=new T.Vector3()
 for(let i=0;i<position.count;i++){
   if(!(i&1023)&&performance.now()>=clock.end)yield* resume28(clock)
   box.expandByPoint(v.fromBufferAttribute(position,i))
 }
 box.getCenter(sphere.center)
 let far=0
 for(let i=0;i<position.count;i++){
   if(!(i&1023)&&performance.now()>=clock.end)yield* resume28(clock)
   far=max(far,sphere.center.distanceToSquared(v.fromBufferAttribute(position,i)))
 }
 sphere.radius=Math.sqrt(far)
 return sphere
}
function* cutSurface(node,start,end,cuts,selection,clock){
 if(!node.isMesh||node.isInstancedMesh||node.isSkinnedMesh||node.userData.cut27)return
 const geo=node.geometry,pos=geo.attributes.position,index=geo.index,idx=index?.array
 if(!pos||pos.isInterleavedBufferAttribute||pos.itemSize!==3)return
 const fit=selection?.fit&&idx?selection.fit:null
 const xyz=fit?pos.array.slice():pos.array,m=node.matrixWorld.elements.slice()
 let moved
 if(fit){
   moved=new Uint8Array(pos.count)
   for(let i=start??0;i<(end??xyz.length);i+=3){
     if(!(i&511)&&performance.now()>=clock.end)yield* resume28(clock)
     fit(xyz,i)
     if(xyz[i]!==pos.array[i]||xyz[i+2]!==pos.array[i+2])moved[i/3]=1
   }
 }
 const lo=(start??0)/3,hi=(end??xyz.length)/3
 const tri=[[],[],[]],hidden=[],blocks=[],source=[],groups=[]
 let bary=[]
 const sorted=start!=null&&idx&&geo.userData.panels27
 let first=idx?0:lo,last=idx?idx.length:hi
 if(sorted){
   let a=0,b=last/3
   while(a<b){
     const k=(a+b)>>>1
     if(idx[3*k]<lo)a=k+1
     else b=k
   }
   first=a*3
 }
 const many=Array.isArray(node.material)
 let group=0
 for(let i=first;i+2<last;i+=3){
   if(!(i&15)&&performance.now()>=clock.end)yield* resume28(clock)
   const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
   if(sorted&&a>=hi)break
   if(a<lo||a>=hi||b<lo||b>=hi||c<lo||c>=hi||a===b||b===c||a===c)continue
   place(0,1,0,a,xyz,m,tri);place(1,0,1,b,xyz,m,tri);place(2,0,0,c,xyz,m,tri)
   const hit=selection?localCuts(tri,selection):inReach(tri,cuts)
   const adjusted=moved&&(moved[a]||moved[b]||moved[c])
   if(!hit&&!adjusted)continue
   const candidates=selection?.dest||cuts
   let rest
   if(hit===2)rest=[]
   else if(hit)rest=candidates.length>8?yield* wideFace28(tri,candidates,clock):perforate27(tri,candidates)
   if(!rest&&adjusted)rest=[tri]
   if(!rest)continue
   if(idx)hidden.push(i,b,c)
   else hidden.push(i,...xyz.subarray(3*i+3,3*i+9))
   if(!rest.length)continue
   const before=source.length
   for(const poly of rest)for(let j=2;j<poly.length;j++){
     const x=poly[0],y=poly[j-1],z=poly[j]
     // Nearly collinear edges arise when a slab touches a row boundary.
     if(Math.abs((y[3]-x[3])*(z[4]-x[4])-(z[3]-x[3])*(y[4]-x[4]))<1e-9)continue
     // Bounded chunks avoid growing a single array of several hundred
     // thousand numbers. Each source face index serves a whole triangle.
     if(bary.length===7680){blocks.push(bary);bary=[]}
     if(!(source.length&127)&&performance.now()>=clock.end)yield* resume28(clock)
     bary.push(a,b,c,x[3],x[4],a,b,c,y[3],y[4],a,b,c,z[3],z[4])
     source.push(i)
   }
   if(many&&source.length>before){
     while(group<geo.groups.length-1&&geo.groups[group].start+geo.groups[group].count<=i)group++
     const mat=geo.groups[group]?.materialIndex||0
     const count=(source.length-before)*3
     if(groups.at(-1)?.materialIndex===mat)groups.at(-1).count+=count
     else groups.push({start:before*3,count,materialIndex:mat})
   }
 }
 if(!hidden.length)return
 let patch,child,seek=-1,span=-1
 const vertices=source.length*3,weights=new Float32Array(vertices*5)
 if(weights.length){
   blocks.push(bary)
   const attributes={}
   for(const [name,attr] of Object.entries(geo.attributes)){
     if(attr.isInterleavedBufferAttribute)continue
     const buf=new attr.array.constructor(vertices*attr.itemSize)
     const input=fit&&name==='position'?{itemSize:3,array:xyz}:attr
     let offset=0
     for(const block of blocks){
       if(performance.now()>=clock.end)yield* resume28(clock)
       // Use unrounded barycentrics for the initial mesh. Only subsequent
       // deformations need the compact copy kept over the room's lifetime.
       if(name==='position')weights.set(block,offset*5)
       interpolate(input,buf,block,offset)
       offset+=block.length/5
     }
     attributes[name]=new T.BufferAttribute(buf,attr.itemSize,attr.normalized)
   }
   const sphere=yield* sphere28(attributes.position,clock)
   patch=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(attributes))patch.setAttribute(name,attr)
   patch.groups=groups
   patch.boundingSphere=sphere
   child=new T.Mesh(patch,node.material)
   child.castShadow=node.castShadow
   child.receiveShadow=node.receiveShadow
   child.renderOrder=node.renderOrder
   child.name='Prelom · '+node.name
   child.userData.cut27=true
   child.matrixAutoUpdate=false
   child.visible=false
 }
 let active=false
 function lowerBound(value){
   let a=0,b=source.length
   while(a<b){
     const mid=(a+b)>>>1
     if(source[mid]<value)a=mid+1
     else b=mid
   }
   return a*3
 }
 function lod(){
   if(!active||!child||geo.drawRange.start===seek&&geo.drawRange.count===span)return
   seek=geo.drawRange.start;span=geo.drawRange.count
   const a=lowerBound(seek),b=lowerBound(seek+span)
   patch.setDrawRange(a,b-a);child.visible=b>a
 }
 function mask(on){
   if(!active)return
   if(idx){
     for(let i=0;i<hidden.length;i+=3){
       const j=hidden[i]
       idx[j+1]=on?idx[j]:hidden[i+1];idx[j+2]=on?idx[j]:hidden[i+2]
     }
     update(index,hidden[0],hidden.at(-3)+3-hidden[0])
   }else{
     // Only non-indexed originals need a vertex mask. Keep the fitted
     // station and school position copies out of this long-lived closure.
     const dst=pos.array
     for(let i=0;i<hidden.length;i+=7){
       const j=hidden[i]*3
       for(let d=0;d<6;d++)dst[j+3+d]=on?dst[j+d%3]:hidden[i+1+d]
     }
     update(pos,3*hidden[0],3*(hidden.at(-7)+3-hidden[0]))
   }
 }
 return {
   child,lod,mask,faces:hidden.length/(idx?3:7),
   activate(){
     if(active)return
     active=true
     if(child){node.add(child);child.matrixWorld.copy(node.matrixWorld)}
     mask(true);lod()
   },
   follow(){
     if(!active||!patch)return
     interpolate(pos,patch.attributes.position.array,weights)
     patch.attributes.position.needsUpdate=true
     child.frustumCulled=false
   },
   dispose(){
     mask(false);active=false
     if(child){child.removeFromParent();patch.dispose()}
   }
 }
}
// A visit's exterior cut list is immutable. Several materials and even
// separate batches can belong to it. Only the index is shared; each job
// needs private candidates, since two jobs can pause inside clipping.
const visitCuts28=new WeakMap()
function* prepareList28(plan,clock){
 const shared=plan.ports!==undefined&&plan.cuts.length>=32
 if(shared){
   const known=visitCuts28.get(plan.cuts)
   if(known)return known
 }
 const cuts=[]
 for(let i=0;i<plan.cuts.length;i++){
   if(!(i&31)&&performance.now()>=clock.end)yield* resume28(clock)
   cuts.push(align(plan.cuts[i]))
 }
 const levels=cuts.length>5||cuts.some(c=>c.inner28)?yield* levels28(cuts,clock):null
 const list={cuts,levels}
 if(shared)visitCuts28.set(plan.cuts,list)
 return list
}
// Calling return() on a suspended job drops finished patches. A completed
// job yields ownership to the caller, who can dispose it or activate all
// surfaces in the same frame. Never mutate a source buffer while staging.
export function* prepareCut28(part,plan){
 const {node,start,end}=part
 const clock={end:performance.now()+slice28},patches=[]
 const {cuts,levels}=yield* prepareList28(plan,clock)
 const selection=levels&&{...levels,dest:[]}
 node.updateWorldMatrix(true,start==null)
 const surfaces=[]
 if(start==null)node.traverse(o=>{if(o.isMesh)surfaces.push(o)})
 else surfaces.push(node)
 let complete=false
 try{
   for(const o of surfaces){
     // This one poolside shop intersects the shared apron. Its unowned
     // prefix is a separate batch, so only trim it for an active visit.
     const ranges=o.geometry?.userData.lots27
     if(ranges?.[0]===null&&ranges[1]===start&&cuts.some(c=>c.shared28)){
       const sub=cuts.filter(c=>c.inner28||c.shared28)
       const choice=yield* levels28(sub,clock)
       choice.dest=[]
       const apron=yield* cutSurface(o,0,start,sub,choice,clock)
       if(apron)patches.push(apron)
     }
     const p=yield* cutSurface(o,start,end,cuts,selection,clock)
     if(p)patches.push(p)
   }
   complete=true
 }finally{
   if(!complete)for(const p of patches)p.dispose()
 }
 if(!patches.length)return null
 let active=false,disposed=false
 return {
   patches,
   activate(){
     if(!disposed&&!active){active=true;for(const p of patches)p.activate()}
     return this
   },
   lod(){if(active)for(const p of patches)p.lod()},
   before(){if(active)for(const p of patches)p.mask(false)},
   follow(){if(active)for(const p of patches){p.mask(true);p.follow()}},
   dispose(){
     if(disposed)return
     disposed=true;active=false
     for(const p of patches)p.dispose()
   }
 }
}
export function cutMesh27(part,plan){
 const job=prepareCut28(part,plan)
 let step=job.next()
 while(!step.done)step=job.next()
 step.value?.activate()
 return step.value
}
