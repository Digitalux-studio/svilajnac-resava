// A single two-sided layer for the visitor and the neighbouring rooms.
// It reuses the actual street reflection texture. No framebuffer copy,
// second view or material per house. Rebuild only when a pane changes.
import * as T from 'three'
import {ground} from './layout.js'
import {nearLots28} from './cityIndex27.js'
import {panes28,windows28,lostWindow28} from './glazing28.js'
import {light28,leafPose28,movedLight28} from './doorGlass28.js'
import {glassFx28} from './glassFx28.js'
const {abs,min,max}=Math
const vs=`
attribute vec4 sheet28;
varying vec4 layer;
varying vec2 coord;
varying vec3 offset28;
void main(){
 layer=sheet28;
 coord=uv;
 offset28=position-cameraPosition;
 gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
}`
const fs=`
uniform sampler2D street;
uniform vec3 sun;
uniform float dusk;
varying vec4 layer;
varying vec2 coord;
varying vec3 offset28;
float hash28(float x){
 vec3 a=fract((x+layer.w*51.)*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+23.57);
 return fract((a.x+a.y)*a.z);
}
void main(){
 vec3 n=vec3(layer.x,sqrt(max(0.,1.-dot(layer.xy,layer.xy))),layer.y);
 vec3 view=normalize(offset28);
 float outer=step(dot(n,view),0.);
 float grazing=1.-abs(dot(view,n));
 vec2 border=min(coord,1.-coord);
 float edge=min(border.x,border.y),sharp=0.,facet=0.,ridge=0.;
 float distant=step(1.5,layer.z);
 if(layer.z>.5&&layer.z<2.5){
   // Residual triangles are anchored to the rebates. Keep the centre
   // genuinely open for depth testing and the view into the street.
   float k=border.x<border.y?coord.y+step(.5,coord.x):coord.x+2.+step(.5,coord.y);
   float span=k*13.+layer.w, j=floor(span);
   float h=hash28(j),tip=mix(.06,.94,hash28(j+55.));
   float f=fract(span),needle=max(0.,min(f/tip,(1.-f)/(1.-tip)));
   float chipped=mix(hash28(j-1.),h,f);
   float limit=.002+.014*chipped+.102*h*h*h*needle;
   limit+=max(.0,.093-max(border.x,border.y))*(.26+.8*h);
   limit-=.0031*abs(fract(k*75.+h)-.5);
   if(edge>limit){
     if(distant<.5)discard;
     vec3 recess=mix(vec3(.021,.033,.041),vec3(.069,.054,.042),coord.y);
     gl_FragColor=vec4(recess*(1.+.13*layer.w),.92);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     return;
   }
   sharp=1.-smoothstep(.0009,.0038,limit-edge);
   // Each sliver has its own slightly tilted face and fine stress seam.
   facet=hash28(j+12.)-.48;
   float seam=abs(f-tip+(tip-.5)*(limit-edge)*5.);
   ridge=(1.-smoothstep(.0,.028,seam))*smoothstep(.008,.04,limit);
 }
 vec3 r=reflect(view,n);
 vec2 env=vec2(.5+atan(r.z,r.x)*.15915494,.505+.51*r.y);
 float band=sin(coord.x*27.+layer.w*31.+coord.y*.92);
 env+=vec2(.0022*band,.002*sin(coord.y*16.))+vec2(.075,.21)*facet;
 vec3 light=texture2D(street,env,.64).rgb;
 vec3 tint=mix(vec3(.17,.24,.235),vec3(.32,.47,.54),coord.y);
 float glare=smoothstep(.988,.9998,dot(r,sun));
 float rim=1.-smoothstep(.0,.024,edge);
 float film=.011*band+.007*sin(213.*coord.x+.34*coord.y+layer.w);
 vec3 col=mix(tint,light,.62+.23*outer)*mix(.88,.23,dusk);
 // Soft blue-green absorption, the rolled edge and faint marks near
 // the seal make an intact pane legible against both sky and interiors.
 float rebate=1.-smoothstep(.002,.061,edge);
 float dust=hash28(dot(floor(coord*vec2(133.,171.)),vec2(1.,147.)));
 float fleck=smoothstep(.965,1.,dust)*(.018+.075*rebate);
 col*=mix(vec3(.71,.89,.91),vec3(.97,1.,1.),smoothstep(.0,.095,edge));
 col+=fleck;
 col+=vec3(1.14,.94,.74)*glare*glare+vec3(.37,.59,.62)*rim;
 float strength=mix(.169,.292,outer)+grazing*grazing*.41+rim*.09+glare*.26+film+rebate*.056+fleck;
 if(layer.z>.5&&layer.z<2.5){
   col*=.63+facet*.78;
   col+=vec3(.036,.131,.162)*(.64+facet)+vec3(.56,.94,1.08)*(sharp+.49*ridge);
   strength=.62+.22*facet+.37*sharp+.26*ridge;
 }
 // A fine etched cross lives on the same pane, so there is no solid
 // decorative bar across the opening after glass failure.
 if(layer.z>2.5){
   vec2 a=abs(coord-.5);
   vec2 w=max(fwidth(coord),vec2(.0005));
   vec2 etch=1.-smoothstep(vec2(.004),.009+w,a);
   float line=max(etch.x,etch.y);
   float bevel=1.-smoothstep(.0,.012,abs(edge-.063));
   col=mix(col,vec3(.48,.57,.6),.12+.4*line+.16*bevel);
   strength+=.125+.265*line+.135*bevel;
   if(layer.z>3.5){col*=.58;strength=.94;}
 }
 gl_FragColor=vec4(col,clamp(strength,.053,.98));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function buffer(cap){
 const geo=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(cap*4*9),9)
 a.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0))
 geo.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,3))
 geo.setAttribute('sheet28',new T.InterleavedBufferAttribute(a,4,5))
 const index=new Uint16Array(6*cap)
 for(let i=0,j=0;i<4*cap;i+=4){
   index[j++]=i;index[j++]=i+1;index[j++]=i+2
   index[j++]=i+2;index[j++]=i+1;index[j++]=i+3
 }
 geo.setIndex(new T.BufferAttribute(index,1));geo.setDrawRange(0,0)
 return geo
}
export function glassView28(scene,probe){
 const fx=glassFx28(scene)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{street:{value:probe?.map??null},sun:probe?.sun||{value:new T.Vector3(0,1,0)},dusk:probe?.dusk||{value:0}},
   vertexShader:vs,fragmentShader:fs})
 material.forceSinglePass=true
 let cap=64
 const mesh=new T.Mesh(buffer(cap),material)
 mesh.name='Okna i preostalo staklo';mesh.visible=false
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=3
 scene.add(mesh)
 let state,front,stamp=0,fallen=0,hinges=-1,n=0,x=Infinity,z=Infinity
 const others=new Map(),near=[],leaves=[],pose={}
 // Local entries can rotate while every other sheet is completely idle.
 // Positions and normals share one four-vertex update per moving leaf.
 function animate(gates,full){
   if(!gates||!leaves.length)return
   const data=mesh.geometry.attributes.position.data,arr=data.array
   for(const q of leaves){
     const d=q.frame.door28,amount=gates.hinge(d)
     if(amount===q.amount)continue
     q.amount=amount
     const {nx,nz,x:X,z:Z}=leafPose28(d,amount,pose)
     for(let k=0;k<4;k++){
       const t=d.width*(k&1?light28.right:light28.left),j=q.start+k*9
       arr[j]=X+t*nz;arr[j+2]=Z-t*nx
       arr[j+5]=nx;arr[j+6]=nz
     }
     if(!full){
       // Before the first GPU upload a full range might still be pending.
       if(!data.updateRanges.some(r=>r.start<=q.start&&r.start+r.count>=q.start+36))data.addUpdateRange(q.start,36)
       data.needsUpdate=true
     }
   }
 }
 function add(p,w,mode,seed){
   if(n===cap){
     const prev=mesh.geometry
     mesh.geometry=buffer(cap*=2)
     mesh.geometry.attributes.position.data.array.set(prev.attributes.position.data.array)
     prev.dispose()
   }
   const arr=mesh.geometry.attributes.position.data.array
   let j=n++*36
   if(w.door28&&mode<2){
     leaves.push({frame:w,start:j,amount:-1})
     if(!mode)mode=3
   }
   // Outside the active shells, retain a dark broken reflection on the
   // original pane, even across a streaming or distant material change.
   const model=mode===2&&w.model
   // The street model keeps its solid wall. Seat both versions within
   // the outer moulding (.0795 .. .1145) so losing a light doesn't
   // put its broken edge behind the wall when the room streams out.
   const d=(mode===4||mode===2&&w.door28) ? .101 :
     model?max(.095,(model.x-p.x)*p.nx+(model.z-p.z)*p.nz+.054):mode===2?.105:-.028
   const base=ground(w.x,w.z)
   for(let k=0;k<4;k++){
     const u=k&1,v=k>>1,t=(u-.5)*p.width
     if(p.panel28){
       const pt=p.corners[k<2?k:5-k],lift=mode===2?.057:.002
       arr[j++]=pt[0]+p.nx*lift
       arr[j++]=pt[1]+base+p.ny*lift
       arr[j++]=pt[2]+p.nz*lift
     }else{
       arr[j++]=p.x+p.nx*d+t*p.u
       arr[j++]=base+(v?p.high:p.low)
       arr[j++]=p.z+p.nz*d+t*p.v
     }
     arr[j++]=u;arr[j++]=v
     arr[j++]=p.nx;arr[j++]=p.nz;arr[j++]=mode;arr[j++]=seed
   }
 }
 function face(v){
   if(!v)return
   const lot=v.item,id=lot.id
   const panes=panes28(lot),broken=state?.glass?.slots(id)
   for(const q of v.cuts){
     const w=q.frame28
     if(!w||q.removed28)continue
     for(let j=w.first;j<w.first+w.count;j++)add(panes[j],w,broken?.has(j)?1:0,((id*31+j*187)%149)/149)
   }
 }
 function distant(p){
   x=p.x;z=p.z
   if(!state?.glass?.size)return
   let left=480
   for(const a of nearLots28(x,z,116,near)){
     const slots=state.glass.slots(a.id)
     if(!slots?.size||a===front?.item||others.has(a.id)||!state.hp[a.id])continue
     const panes=panes28(a),frames=windows28(a)
     for(const j of slots){
       const w=panes[j]
       if(!w||(w.x-x)**2+(w.z-z)**2>110*110)continue
       const frame=frames[w.frame]
       if(!frame.panel28&&lostWindow28(frame,state.holes.get(a.id)?.cuts))continue
       add(w,frame,2,((a.id*31+j*187)%149)/149)
       if(!--left)return
     }
   }
 }
 function step(g,dt,menu,visit,guests,gates){
   const next=menu?null:g.disaster?.structures
   let changed=state!==next||front!==visit||others.size!==guests.size||hinges!==gates?.revision
   hinges=gates?.revision
   if(state!==next){
     state=next;stamp=0;fallen=0;fx.clear()
   }
   if(!changed)for(const [id,q] of guests)if(others.get(id)!==q){changed=true;break}
   const glass=state?.glass
   if(glass&&glass.stamp!==stamp){
     stamp=glass.after(stamp,(id,slot,quiet)=>{
       if(quiet||!state.hp[id])return
       const a=state.items[id]
       if(a.l>g.p.x+45||a.r<g.p.x-45||a.t>g.p.z+45||a.b<g.p.z-45)return
       const pane=panes28(a)[slot]
       if(pane&&(pane.x-g.p.x)**2+(pane.z-g.p.z)**2<45**2)fx.crack(g,pane.door28?movedLight28(pane,gates?.hinge(pane.door28)):pane,id*941+slot)
     })
     changed=true
   }
   if(glass?.size&&(fallen!==(state.shellRevision28??state.layoutRevision)||abs(g.p.x-x)>9||abs(g.p.z-z)>9))changed=true
   fx.tick(dt)
   if(!changed)return animate(gates,false)
   fallen=state?.shellRevision28??state?.layoutRevision??0
   front=visit;others.clear()
   n=0;leaves.length=0
   face(visit)
   for(const [id,v] of guests){others.set(id,v);face(v)}
   if(gates&&!menu)for(const q of gates.local){
     if(q.id===visit?.item.id||others.has(q.id))continue
     // The street LOD has a closed wall instead of the passage. Put a
     // reflection in its door rebate using the same transparent draw.
     if(state?.glass?.slots(q.id)?.size&&panes28(state.items[q.id]).some(w=>w.door28===q.door&&state.glass.has(q.id,w.slot)))continue
     add(q.backing,q.backing,4,((q.id*31)%149)/149)
   }
   distant(g.p)
   animate(gates,true)
   mesh.visible=n>0
   mesh.geometry.setDrawRange(0,n*6)
   if(n){
     const a=mesh.geometry.attributes.position.data
     a.clearUpdateRanges();a.addUpdateRange(0,n*36);a.needsUpdate=true
   }
 }
 function dispose(){fx.dispose();scene.remove(mesh);mesh.geometry.dispose();material.dispose()}
 return {mesh,step,dispose,get count(){return n}}
}
