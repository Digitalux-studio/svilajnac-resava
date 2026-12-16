// Clip only triangles actually touched by a break. The replacement mesh
// keeps the source material, UVs, vertex lighting and LOD order. Neither an
// opaque decal nor a hidden box is needed to simulate a gap.
import * as T from 'three'
import {ground} from './layout.js'
const {min,max}=Math,epsilon=1e-6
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
 for(const [x,z,d] of row.planes){
   let inner=false,outer=false
   for(const v of piece){
     const h=v[0]*x+v[2]*z-d
     if(h>epsilon)outer=true
     else inner=true
   }
   if(!outer)continue
   if(!inner){out.length=n;out.push(poly);return false}
   const [a,b]=split(piece,x,0,z,d)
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
 return {...cut,low:cut.low+y,high:cut.high+y,rows:cut.rows.map(r=>({...r,top:r.top+y}))}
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
function update(attr,offset,n){
 if(attr.updateRanges.length>=14){
   let end=offset+n
   for(const r of attr.updateRanges){offset=min(offset,r.start);end=max(end,r.start+r.count)}
   attr.clearUpdateRanges();n=end-offset
 }
 attr.addUpdateRange(offset,n);attr.needsUpdate=true
}
function interpolate(attribute,out,weights){
 const size=attribute.itemSize,src=attribute.array
 let dst=0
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
function cutSurface(node,start,end,cuts){
 if(!node.isMesh||node.isInstancedMesh||node.isSkinnedMesh||node.userData.cut27)return
 const geo=node.geometry,pos=geo.attributes.position,index=geo.index,idx=index?.array
 if(!pos||pos.isInterleavedBufferAttribute||pos.itemSize!==3)return
 const xyz=pos.array,m=node.matrixWorld.elements
 const lo=(start??0)/3,hi=(end??xyz.length)/3
 const tri=[[],[],[]],hidden=[],bary=[],source=[],groups=[]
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
   const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
   if(sorted&&a>=hi)break
   if(a<lo||a>=hi||b<lo||b>=hi||c<lo||c>=hi||a===b||b===c||a===c)continue
   place(0,1,0,a,xyz,m,tri);place(1,0,1,b,xyz,m,tri);place(2,0,0,c,xyz,m,tri)
   if(!inReach(tri,cuts))continue
   const rest=perforate27(tri,cuts)
   if(!rest)continue
   if(idx)hidden.push(i,b,c)
   else hidden.push(i,...xyz.subarray(3*i+3,3*i+9))
   if(!rest.length)continue
   const before=source.length
   for(const poly of rest)for(let j=2;j<poly.length;j++){
     const x=poly[0],y=poly[j-1],z=poly[j]
     // Nearly collinear edges arise when a slab touches a row boundary.
     if(Math.abs((y[3]-x[3])*(z[4]-x[4])-(z[3]-x[3])*(y[4]-x[4]))<1e-9)continue
     for(const v of [x,y,z]){
       bary.push(a,b,c,v[3],v[4])
       source.push(i)
     }
   }
   if(many&&source.length>before){
     while(group<geo.groups.length-1&&geo.groups[group].start+geo.groups[group].count<=i)group++
     const mat=geo.groups[group]?.materialIndex||0
     if(groups.at(-1)?.materialIndex===mat)groups.at(-1).count+=source.length-before
     else groups.push({start:before,count:source.length-before,materialIndex:mat})
   }
 }
 if(!hidden.length)return
 let patch,child,seek=-1,span=-1
 const weights=Float32Array.from(bary)
 if(weights.length){
   patch=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(geo.attributes)){
     if(attr.isInterleavedBufferAttribute)continue
     const buf=new attr.array.constructor(source.length*attr.itemSize)
     interpolate(attr,buf,bary)
     patch.setAttribute(name,new T.BufferAttribute(buf,attr.itemSize,attr.normalized))
   }
   patch.groups=groups
   patch.computeBoundingSphere()
   child=new T.Mesh(patch,node.material)
   child.castShadow=node.castShadow
   child.receiveShadow=node.receiveShadow
   child.renderOrder=node.renderOrder
   child.name='Prelom · '+node.name
   child.userData.cut27=true
   child.matrixAutoUpdate=false
   node.add(child)
   child.matrixWorld.copy(node.matrixWorld)
 }
 function lod(){
   if(!child||geo.drawRange.start===seek&&geo.drawRange.count===span)return
   seek=geo.drawRange.start;span=geo.drawRange.count
   let a=0,b=source.length
   while(a<b&&source[a]<seek)a+=3
   while(b>a&&source[b-1]>=seek+span)b-=3
   patch.setDrawRange(a,b-a);child.visible=b>a
 }
 function mask(on){
   if(idx){
     for(let i=0;i<hidden.length;i+=3){
       const j=hidden[i]
       idx[j+1]=on?idx[j]:hidden[i+1];idx[j+2]=on?idx[j]:hidden[i+2]
     }
     update(index,hidden[0],hidden.at(-3)+3-hidden[0])
   }else{
     for(let i=0;i<hidden.length;i+=7){
       const j=hidden[i]*3
       for(let d=0;d<6;d++)xyz[j+3+d]=on?xyz[j+d%3]:hidden[i+1+d]
     }
     update(pos,3*hidden[0],3*(hidden.at(-7)+3-hidden[0]))
   }
 }
 mask(true);lod()
 return {
   child,lod,mask,faces:hidden.length/(idx?3:7),
   follow(){
     if(!patch)return
     interpolate(pos,patch.attributes.position.array,weights)
     patch.attributes.position.needsUpdate=true
     child.frustumCulled=false
   },
   dispose(){
     mask(false)
     if(child){child.removeFromParent();patch.dispose()}
   }
 }
}
export function cutMesh27(part,plan){
 const {node,start,end}=part
 const patches=[],cuts=plan.cuts.map(align)
 node.updateWorldMatrix(true,start==null)
 function add(o){
   const p=cutSurface(o,start,end,cuts)
   if(p)patches.push(p)
 }
 if(start==null)node.traverse(add)
 else add(node)
 if(!patches.length)return null
 return {
   patches,
   lod(){for(const p of patches)p.lod()},
   before(){for(const p of patches)p.mask(false)},
   follow(){for(const p of patches){p.mask(true);p.follow()}},
   dispose(){for(const p of patches)p.dispose()}
 }
}
