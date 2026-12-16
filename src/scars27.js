import * as T from 'three'
import {ground} from './layout.js'
import {rise} from './promenade.js'
import {gap27} from './breach27.js'

// Reuse only triangles owned by a standing building. No proxy planes or
// material overrides. One surface layer for the closest twelve contacts.
const limit=12,triangles=128,stride=7,capacity=triangles*3*stride
const {abs,min,max}=Math
// Two neighbouring bands per vector. Their endpoints are measured in
// metres on the wall, with the contact at x=0. Six pairs span the 12
// irregular sections used by the renderer to cut the original triangles.
const bands=12,pairs=bands/2
function profile(row,radius,right){
 const {cut}=row
 const id=Math.imul(row.a.id+1,2654435761)+(cut?.index||0)*1831565813
 const seed=(id>>>0)/4294967296*32
 const valid=cut?.rows?.length===bands
 row.profile=[radius,valid?cut.low-cut.y:0,valid?(cut.high-cut.low)/bands:0,seed]
 if(!valid)return
 const line={u:right.x,v:right.z,x:cut.x-right.x*radius,z:cut.z-right.z*radius,len:radius*2}
 row.intervals=new Float32Array(bands*2)
 for(let j=0;j<bands;j++){
   const span=gap27(line,cut.rows[j])
   row.intervals[j*2]=span?span[0]-radius:0
   row.intervals[j*2+1]=span?span[1]-radius:0
 }
}
function layer(scene){
 const data=new T.InterleavedBuffer(new Float32Array(limit*capacity),stride)
 data.setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('scar',new T.InterleavedBufferAttribute(data,4,3))
 geo.setDrawRange(0,0)
 const profiles=new Float32Array(limit*4),intervals=new Float32Array(limit*bands*2)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),seconds27:{value:0},
     info27:{value:profiles},edges27:{value:intervals}},
   vertexShader:`
     #include <fog_pars_vertex>
     attribute vec4 scar;
     varying vec4 spot,info;
     uniform vec4 info27[${limit}];
     void main(){
       spot=scar;
       info=info27[int(scar.w)];
       vec4 mvPosition=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
     }`,
   fragmentShader:`
     #include <fog_pars_fragment>
     varying vec4 spot,info;
     uniform vec4 edges27[${limit*pairs}];
     uniform float seconds27;
     float grain(vec2 q){
       vec3 h=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
       h+=dot(h,h.yzx+33.33);
       return fract((h.x+h.y)*h.z);
     }
     float mottled(vec2 p){
       vec2 a=floor(p),b=fract(p);
       b=b*b*(3.-2.*b);
       return mix(mix(grain(a),grain(a+vec2(1.,0.)),b.x),
         mix(grain(a+vec2(0.,1.)),grain(a+1.),b.x),b.y);
     }
     // Squared distance to the two actual row rectangles, not their
     // centres. Include the neighbours so horizontal ledges stain too.
     float pairDistance(vec2 p,vec4 span,float mid,float h){
       vec2 u=max(max(span.xz-p.x,p.x-span.yw),0.);
       vec2 v=max(abs(p.y-mid+vec2(.5,-.5)*h)-.5*h,0.);
       vec2 d=u*u+v*v;
       return min(d.x,d.y);
     }
     float distanceToLip(vec2 p){
       if(info.z<=0.)return max(0.,length(p)-info.x*.165);
       float h=info.z;
       float j=clamp(floor((p.y-info.y)/(2.*h))-1.,0.,3.);
       float y=info.y+(2.*j+1.)*h;
       int i=int(spot.w+.01)*${pairs}+int(j);
       float d=pairDistance(p,edges27[i],y,h);
       d=min(d,pairDistance(p,edges27[i+1],y+2.*h,h));
       d=min(d,pairDistance(p,edges27[i+2],y+4.*h,h));
       return sqrt(d);
     }
     void main(){
       vec2 p=spot.xy*info.x;
       float rim=distanceToLip(p);
       float pixel=max(length(dFdx(p)),length(dFdy(p)));
       vec2 box=abs(spot.xy);
       float endFade=1.-smoothstep(.886,1.,max(box.x,box.y));
       if(rim>1.95)discard;
       float detail=1.-smoothstep(.014,.058,pixel);
       float glass=step(.13,fract(spot.w+.01));
       vec2 q=p+vec2(info.w,info.w*.621);
       float clump=mottled(q*2.65);
       float drift=mottled(q*vec2(3.7,1.14)+vec2(.72*p.y,0.));
       float small=mottled(q*8.91)-.5;
       float grit=mix(0.,grain(floor(q*179.))-.5,1.-smoothstep(.003,.014,pixel));
       float fleck=mix(0.,grain(floor(vec2(q.x+.51*q.y,q.y-.32*q.x)*62.))-.5,detail);
       // Upward streaks of ash, broken islands of spalled render and the
       // much narrower bevel where the lime surface has just peeled back.
       float crown=smoothstep(.02,1.25,p.y);
       float stain=rim+.32*(clump-.48)+.14*small+.045*fleck;
       float crosswind=clamp(p.x*.47,-1.,1.)*(fract(info.w*.71)-.5);
       float plume=.65+.69*drift+.29*crosswind+crown*(.116+.28*drift+.39*crosswind);
       float soot=(1.-smoothstep(.03,plume,stain))*(.543+.25*drift+.133*small-.049*crown);
       float lip=stain-.125-.15*drift+.036*fleck+.019*grit+.094*glass;
       float exposed=1.-smoothstep(-.015,.015+pixel,lip);
       float bevel=(1.-smoothstep(.004,.026+pixel,abs(lip-.022)))*detail;
       float charred=1.-smoothstep(.015,.118,rim+.073*small);
       // Unevenly spaced fractures split into short hairlines. A shared
       // winding path keeps the parent and each branch joined at the fork.
       float r=max(.06,length(p));
       float a=atan(p.y+.00001,p.x)*2.228169+info.w;
       float sector=floor(a+.5);
       vec2 seed=vec2(mod(sector,14.),info.w);
       float h=grain(seed),k=grain(seed+.713);
       float x=(a-sector+.586*(h-.5))*r*.448799+
         .177*(clump-.5)+.067*small+.009*fleck;
       float distanceAlong=r-.28*(clump-.5);
       float fork=distanceAlong-(info.z>0.?info.x-1.92:.48)-.349*k;
       float branch=abs(x-(.43+.54*h)*fork*sign(k-.5));
       float w=min(pixel*.66,.022);
       float hair=1.-smoothstep(.0013,.006+w,branch);
       hair*=smoothstep(-.023,.016,fork)*(1.-smoothstep(.18,.55,fork));
       float reach=.55+1.25*k;
       float mainCrack=1.-smoothstep(.0035,.015+w,abs(x));
       float crack=max(mainCrack,.86*hair)*(1.-smoothstep(.38*reach,reach,rim));
       crack*=.54+.46*detail;
       float alpha=max(max(soot,.96*exposed),max(.91*crack,.76*bevel));
       alpha*=endFade*(1.-.37*glass);
       if(alpha<.012)discard;
       // A chipped running bond appears in some patches of the grey
       // aggregate. Respect the real material of shop panes and windows.
       vec2 course=q*vec2(3.67,10.05)+.057*vec2(small,fleck);
       course.x+=.5*mod(floor(course.y),2.);
       float brick=grain(floor(course));
       vec2 joint=abs(fract(course)-.5);
       float mortar=1.-smoothstep(.002,.011+w,min((.5-joint.x)*.273,(.5-joint.y)*.1));
       float clay=smoothstep(.34,.62,clump+.24*brick+.33*small)*(1.-mortar)*(1.-glass);
       vec3 mineral=mix(vec3(.135,.125,.11),vec3(.247,.073,.031),clay);
       mineral*=.65+.48*brick+.51*small+.44*fleck+.35*grit;
       mineral*=1.-.66*charred;
       vec3 ash=mix(vec3(.022,.016,.013),mineral,exposed);
       ash=mix(ash,vec3(.351,.307,.246),bevel*.84);
       ash*=1.-.87*crack;
       ash=mix(ash,vec3(.45,.56,.64),glass*crack*(.65+.33*small));
       // Brief warmth follows joints and fresh fractures, not the whole
       // surface. The clock is shared; a second opening has its own age.
       float age=max(0.,seconds27-spot.z);
       float heat=1.-smoothstep(.1,2.46,age+.62*clump);
       float ember=heat*exposed*smoothstep(-.02,.36,small+.41*fleck)*
         (.67*mortar+.47*charred+.9*crack);
       gl_FragColor=vec4(ash+vec3(.97,.134,.022)*ember,min(.984,alpha));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       #include <fog_fragment>
     }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Oštećenja maltera'
 mesh.frustumCulled=false;mesh.visible=false
 scene.add(mesh)
 return {mesh,data,profiles,intervals,clock:mat.uniforms.seconds27}
}

// Six half-spaces in the contact frame. Carry original world coordinates
// through each intersection, so edges and open windows stay exactly open.
function clip(src,dst,n,axis,sign,bound){
 let at=0,j=n-6,d=bound-sign*src[j+axis]
 for(let i=0;i<n;i+=6){
   const e=bound-sign*src[i+axis]
   if((d<0)!==(e<0)){
     const t=d/(d-e)
     for(let k=0;k<6;k++)dst[at++]=src[j+k]+(src[i+k]-src[j+k])*t
   }
   if(e>=0)for(let k=0;k<6;k++)dst[at++]=src[i+k]
   d=e;j=i
 }
 return at
}

// Narrow down the geometry before clipping. The same buffers are reused
// for every parcel. start/end are offsets in the xyz stream, not indices.
function projector(){
 const faces=new Float32Array(1536*13)
 // A cut facade can contain many more faces than an unbroken one. Keep
 // the draw buffer the same size and borrow unused slots from quiet lots.
 const block=stride*3,output=new Float32Array(limit*capacity)
 const area=new Float32Array(limit*triangles),order=[]
 const from=new Float64Array(60),to=new Float64Array(60)
 const tri=new T.Triangle(),points=[tri.a,tri.b,tri.c]
 const hit=new T.Vector3(),nearest=new T.Vector3(),normal=new T.Vector3()
 const centre=new T.Vector3(),up=new T.Vector3(),right=new T.Vector3(),face=new T.Vector3()
 return function(row,parts){
   const p=row.hit,radius=row.cut?row.cut.w+2.07:1.02+(100-row.hp)*.012
   hit.set(p.x,ground(p.x,p.z)+(row.cut?0:rise(p.x,p.z))+p.y,p.z)
   let size=0,best=1.65**2,checks=0
   const records=[]
   if(row.cut?.edge){
     face.set(row.cut.edge.nx,0,row.cut.edge.nz)
     centre.copy(hit)
   }
   function collect(node,start,end){
     const geo=node.geometry,mat=node.material
     if(!node.isMesh||node.isInstancedMesh||node.isSkinnedMesh||!geo||!mat)return
     if(Array.isArray(mat)){
       for(const group of geo.groups)collectRange(node,start,end,group)
     }else collectRange(node,start,end)
   }
   function collectRange(node,start,end,group){
     const geo=node.geometry
     const attr=geo.attributes.position,index=geo.index?.array
     if(!attr||attr.itemSize!==3||!attr.count)return
     const l=start==null?0:start/3,r=end==null?attr.count:end/3
     const draw=geo.drawRange,first=max(draw.start,group?.start||0)
     const last=min(index?index.length:attr.count,draw.start+draw.count,group?group.start+group.count:Infinity)
     const visible=shown(node,group)
     const mat=group?node.material[group.materialIndex]:node.material
     // The integral part of scar.w indexes the profile. A quarter step
     // marks glazing without adding a vertex attribute or another draw.
     const pane=geo.attributes.interior||mat?.userData?.lamps||/glass$/i.test(node.name) ? .25 : 0
     records.push({node,geo,group,first:draw.start,last:draw.count,visible})
     if(!visible||last<=first||size>=faces.length||checks>=28000)return
     let i=index?first:max(first,l)
     // Facade batches store all triangles of one lot consecutively.
     // Other models can reorder their indices, so check all three corners.
     const sorted=index&&start!=null&&geo.userData.lots27&&geo.attributes.normal?.array instanceof Int8Array
     if(sorted){
       let lo=0,hi=Math.floor((last-first)/3)
       while(lo<hi){
         const mid=(lo+hi)>>>1
         if(index[first+mid*3]<l)lo=mid+1
         else hi=mid
       }
       i=first+lo*3
     }
     for(;i+2<last&&size<faces.length&&checks<28000;i+=3){
       const x=index?index[i]:i,y=index?index[i+1]:i+1,z=index?index[i+2]:i+2
       if((sorted||!index)&&x>=r)break
       if(x<l||y<l||z<l||x>=r||y>=r||z>=r)continue
       checks++
       tri.a.fromBufferAttribute(attr,x).applyMatrix4(node.matrixWorld)
       tri.b.fromBufferAttribute(attr,y).applyMatrix4(node.matrixWorld)
       tri.c.fromBufferAttribute(attr,z).applyMatrix4(node.matrixWorld)
       const a=tri.a,b=tri.b,c=tri.c,d=radius+1.72
       if(min(a.x,b.x,c.x)>p.x+d||max(a.x,b.x,c.x)<p.x-d||
          min(a.z,b.z,c.z)>p.z+d||max(a.z,b.z,c.z)<p.z-d||
          min(a.y,b.y,c.y)>hit.y+d||max(a.y,b.y,c.y)<hit.y-d)continue
       tri.getNormal(normal)
       if(abs(normal.y)>.49||normal.lengthSq()<.99)continue
       if(row.cut){
         // Known cut normals let us skip all cross walls and deep returns
         // before they take up the scratch space on a complex landmark.
         if(abs(normal.dot(face))<.89)continue
         const offset=hit.dot(face)
         const da=a.dot(face)-offset,db=b.dot(face)-offset,dc=c.dot(face)-offset
         if(min(da,db,dc)>.89||max(da,db,dc)<-.45)continue
       }else{
         tri.closestPointToPoint(hit,nearest)
         const distance=nearest.distanceToSquared(hit)
         if(distance>d*d)continue
         // Prefer the masonry behind a thin mullion when both are close.
         const score=distance+(tri.getArea()<.094 ? .027 : 0)
         if(score<best){
           best=score
           centre.copy(nearest)
           face.copy(normal)
         }
       }
       a.toArray(faces,size);b.toArray(faces,size+3);c.toArray(faces,size+6)
       normal.toArray(faces,size+9);faces[size+12]=pane;size+=13
     }
   }
   // A landmark may have tens of thousands of triangles before its
   // clipped children in traversal order. Visit the actual cut first.
   for(const part of parts){
     part.node?.updateWorldMatrix(true,part.start==null)
     for(const patch of part.cut?.patches||[])if(patch.child)collect(patch.child)
   }
   for(const part of parts){
     const node=part.node
     if(!node)continue
     if(part.start==null)node.traverse(o=>{if(!o.userData.cut27)collect(o)})
     else collect(node,part.start,part.end)
   }
   row.sources=records
   if(row.cut){
     if(!size||!row.cut.edge)return null
   }else if(best>=1.65**2)return null
   right.set(face.z,0,-face.x).normalize()
   up.crossVectors(face,right)
   profile(row,radius,right)
   let used=0
   const end=row.cut?output.length:capacity
   for(let i=0;i<size&&used<end;i+=13){
     normal.fromArray(faces,i+9)
     if(!row.cut&&normal.dot(face)<.89)continue
     for(let j=0;j<3;j++){
       const v=points[j].fromArray(faces,i+j*3),at=j*6
       v.toArray(from,at);v.sub(centre)
       from[at+3]=v.dot(right)/radius
       from[at+4]=v.dot(up)/radius
       from[at+5]=v.dot(face)
     }
     let n=18
     for(let k=3;k<6&&n>=18;k++){
       const m=clip(from,to,n,k,1,k===5 ? (row.cut ? .89 : .42) : 1)
       n=m>=18?clip(to,from,m,k,-1,k===5 ? (row.cut ? .45 : .095) : 1):0
     }
     for(let j=6;j+6<n&&used<end;j+=6){
       const ux=from[j+3]-from[3],uy=from[j+4]-from[4]
       const vx=from[j+9]-from[3],vy=from[j+10]-from[4]
       const surface=abs(ux*vy-uy*vx)
       if(surface<1e-8)continue
       area[used/block]=surface
       for(let t=0;t<3;t++){
         const k=t===0?0:j+(t-1)*6
         for(let q=0;q<5;q++)output[used++]=from[k+q]
         output[used++]=row.born
         output[used++]=faces[i+12]
       }
     }
   }
   if(used<=capacity)return used?output.slice(0,used):null
   // Keep broad surfaces before slivers of trim when many nearby openings
   // compete for the same stream. This sort only runs on a changed mesh.
   order.length=used/block
   for(let i=0;i<order.length;i++)order[i]=i
   order.sort((a,b)=>area[b]-area[a])
   const patch=new Float32Array(min(used,capacity*6))
   for(let i=0;i<patch.length/block;i++){
     const at=order[i]*block
     for(let j=0;j<block;j++)patch[i*block+j]=output[at+j]
   }
   return patch
 }
}

function shown(node,group){
 // Decals cannot infer holes cut by an opacity mask from the geometry.
 const mat=group?node.material[group.materialIndex]:node.material
 if(!mat||!mat.visible||!mat.colorWrite||mat.opacity<.2||mat.alphaTest>0)return false
 for(;node;node=node.parent)if(!node.visible)return false
 return true
}
function same(row,parts){
 if(!row.parts||row.parts.length!==parts.size)return false
 for(let i=0;i<row.parts.length;i++)if(!parts.has(row.parts[i])||row.parts[i].cut!==row.patches[i])return false
 for(const r of row.sources){
   const geo=r.node.geometry
   if(geo!==r.geo||geo.drawRange.start!==r.first||geo.drawRange.count!==r.last||
      shown(r.node,r.group)!==r.visible)return false
 }
 return true
}

export function scars27(scene){
 const active=new Map(),near=[]
 let room=null,stamp=0,time=0,lastX=Infinity,lastZ=Infinity
 let surface,project,dirty=false,reselect=false
 function changed(id){
   const a=room.items[id],hp=room.hp[id]
   if(a.kind!==0)return
   const plan=room.holes?.get(id)
   const born=room.historical?.has(id)?time-14:time
   if(plan){
     if(active.get(id)?.plan===plan)return
     const old=active.get(id)
     const last=plan.cuts.at(-1)
     active.set(id,{a,hp,hit:last,cut:last,born,plan})
     if(plan.cuts.length>1)active.set(~id,{a,hp,hit:plan.cuts[0],cut:plan.cuts[0],born:old?.born??(born-14),plan})
     else active.delete(~id)
   }else if(hp>0&&hp<=60){
     if(active.get(id)?.hp===hp)return
     const hit=room.point(a)
     if(!hit||!Number.isFinite(hit.x+hit.y+hit.z))return
     active.set(id,{a,hp,hit,born})
   }else {active.delete(~id);if(!active.delete(id))return}
   reselect=true
 }
 function choose(p){
   for(const row of near)row.previous=true
   near.length=0
   for(const row of active.values()){
     const d=(p.x-row.hit.x)**2+(p.z-row.hit.z)**2
     if(d>64**2)continue
     row.d=d
     near.push(row)
   }
   near.sort((a,b)=>a.d-b.d||a.a.id-b.a.id)
   if(near.length>limit)near.length=limit
   for(const row of near)row.previous=false
   // Retain just the small contact record for buildings out of range.
   for(const row of active.values())if(row.previous){
     row.parts=row.sources=row.patch=row.patches=row.intervals=row.profile=null
     row.previous=false
   }
   lastX=p.x;lastZ=p.z;dirty=true;reselect=false
 }
 function flush(){
   let n=0,slot=0,spare=limit*capacity
   for(const row of near)if(row.patch)spare-=min(capacity,row.patch.length)
   for(const row of near)if(row.patch){
     surface??=layer(scene)
     const count=min(capacity+spare,row.patch.length),stream=surface.data.array
     spare-=max(0,count-capacity)
     stream.set(count===row.patch.length?row.patch:row.patch.subarray(0,count),n)
     for(let i=n+6;i<n+count;i+=stride)stream[i]+=slot
     surface.profiles.set(row.profile,slot*4)
     if(row.intervals)surface.intervals.set(row.intervals,slot*bands*2)
     n+=count;slot++
   }
   if(surface){
     const {mesh,data}=surface
     mesh.visible=n>0
     mesh.geometry.setDrawRange(0,n/stride)
     if(n){
       data.clearUpdateRanges();data.addUpdateRange(0,n);data.needsUpdate=true
     }
   }
   dirty=false
 }
 function update(city,wear,observer,dt){
   if(city!==room){
     room=city;stamp=-1;time=0
     near.length=0;active.clear();reselect=false
     if(surface){surface.mesh.visible=false;surface.mesh.geometry.setDrawRange(0,0)}
   }
   if(!room)return
   time+=max(0,dt||0)
   stamp=room.changesAfter(stamp,changed)
   if(reselect||active.size&&(observer.x-lastX)**2+(observer.z-lastZ)**2>36)choose(observer)
   let built=false
   for(const row of near){
     const parts=wear.bindings.get(row.a.key)
     if(!parts?.size){
       if(row.patch)dirty=true
       row.parts=row.sources=row.patch=row.patches=row.intervals=row.profile=null
       continue
     }
     if(same(row,parts))continue
     if(row.patch)dirty=true
     row.patch=row.parts=row.sources=row.patches=null
     if(built)continue
     project??=projector()
     row.parts=Array.from(parts)
     row.patches=row.parts.map(p=>p.cut)
     row.patch=project(row,row.parts)
     built=dirty=true
   }
   if(dirty)flush()
   if(surface)surface.clock.value=time
 }
 update.prime=()=>{surface??=layer(scene)}
 return update
}
