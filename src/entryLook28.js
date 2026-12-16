import * as T from 'three'
import {flow27} from './fire27.js'
import {doorLight28,leafAmount28,glazedLeaf28,leafHeight28,leafBase28,hingeDepth28,missingDoor28,swing28} from './doorGlass28.js'
import {ground} from './layout.js'
import {profile27} from './floorPlan27.js'
const {max,cos,sin,atan2}=Math
const palette=[0xcf9975,0x986550,0x9a896f,0x91a19e,0x957864,0x7f8388,0xccad84,0x8b6251]
// Two shared draws for the whole street. The short local x-axis runs
// from the hinge to the latch. A door does not own a separate model.
function join(build){
 const cube=new T.BoxGeometry(1,1,1),v=[],n=[],c=[],i=[],grain=[],color=new T.Color()
 const pos=cube.attributes.position,normal=cube.attributes.normal
 function box(x,y,z,w,h,d,ink,finish=0){
   const k=v.length/3
   color.setHex(ink)
   for(let j=0;j<pos.count;j++){
     v.push(x+w*pos.getX(j),y+h*pos.getY(j),z+d*pos.getZ(j))
     n.push(normal.getX(j),normal.getY(j),normal.getZ(j))
     c.push(color.r,color.g,color.b)
     const px=x+w*pos.getX(j)+z*.37,pz=y+h*pos.getY(j)
     grain.push(w>h*2?pz*2:px,w>h*2?px:pz*2,finish)
   }
   for(const idx of cube.index.array)i.push(k+idx)
 }
 build(box)
 const g=new T.BufferGeometry()
 for(const [k,a] of [['position',v],['normal',n],['color',c],['grain28',grain]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
 g.setIndex(i);cube.dispose()
 return g
}
function frame(box){
 for(const sign of [-1,1]){
   box(.538*sign,.5,.036,.091,1.04,.36,0x493427)
   box(.549*sign,.499,.233,.093,1.045,.055,0xa68461)
   box(.58*sign,.5,.267,.015,1.046,.017,0xceb189)
   box(.507*sign,.5,.261,.022,1.026,.033,0x604b3c)
 }
 box(0,1.021,.051,1.17,.062,.353,0x6a5041)
 box(0,1.028,.24,1.228,.064,.064,0xa68a68)
 box(0,1.065,.21,1.27,.019,.26,0x594535)
 box(0,-.017,.143,1.19,.048,.305,0x988977)
 box(0,.003,.216,1.058,.011,.161,0x675644)
 box(.555,.591,.282,.061,.062,.025,0x393633)
 box(.555,.583,.297,.027,.012,.015,0xffe7b6)
}
function leaf(build){
 const box=glazedLeaf28(build)
 box(.5,.5,0,.997,.998,.068,0x94674c)
 for(const side of [-1,1]){
   box(.499,.495,.047*side,.991,.96,.028,0x574533)
   for(const k of [0,1,2,3,4])box(.122+k*.188,.5,.067*side,.183,.96,.034,k%2?0xe5d4bd:0xd5bda4)
   for(const x of [.067,.933])box(x,.50,.081*side,.094,.997,.023,0xc1a992)
   for(const h of [.056,.41,.939])box(.50,h,.078*side,.787,.061,.038,0xcab59f)
   box(.493,.701,.097*side,.589,.315,.035,0x6b5946)
   box(.881,.454,.104*side,.061,.108,.027,0x423831)
   box(.881,.482,.146*side,.034,.018,.094,0xecc483,2)
   box(.828,.482,.195*side,.135,.016,.029,0xffdda1,2)
   box(.881,.429,.118*side,.022,.024,.015,0xc89760,2)
   box(.881,.426,.13*side,.007,.013,.008,0x312316,3)
   for(const x of [.345,.655])box(x,.235,.092*side,.264,.256,.028,0xc5ae91)
   for(const x of [.345,.655])box(x,.235,.109*side,.228,.233,.017,0xdfc3a1)
   box(.5,.398,.105*side,.36,.043,.035,0x695642,3)
   box(.5,.392,.128*side,.323,.026,.016,0xcca166,2)
 }
}
export function entryLook28(scene){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.71})
 // Reuse the city's weathering atlas. Surface coordinates are local to
 // each panel so the grain stays fixed as the door rotates on its hinge.
 const map=flow27()
 mat.onBeforeCompile=s=>{
   s.uniforms.wood28={value:map}
   s.vertexShader='attribute vec3 grain28; varying vec3 panel28;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     panel28=grain28;
   `)
   s.fragmentShader='varying vec3 panel28; uniform sampler2D wood28;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 p28=panel28.xy;
     vec4 broad28=texture2D(wood28,p28*vec2(1.04,.184));
     vec4 fine28=texture2D(wood28,p28*vec2(6.67,.37)+.054*broad28.ga);
     if(panel28.z<.5){
       diffuseColor.rgb*=vec3(.938,.858,.764)*(.58+.58*broad28.a+.52*fine28.g+.14*fine28.r);
     }else if(panel28.z<2.5){
       diffuseColor.rgb=vec3(.81,.521,.204)*(.64+.42*fine28.r);
     }
    `)
    .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=panel28.z<.5?.49+.29*broad28.r:.295;
    `)
    .replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor=panel28.z>1.5?.69:.0;
    `)
 }
 const count=40
 const add=build=>{
   const mesh=new T.InstancedMesh(join(build),mat,count)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true
   mesh.name=build===leaf?'Vrata · krila':'Vrata · dovratnici'
   mesh.visible=false;mesh.renderOrder=-1
   scene.add(mesh)
   return mesh
 }
 const frames=add(frame),leaves=add(leaf),color=new T.Color()
 const pos=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),matrix=new T.Matrix4()
 leaves.setColorAt(0,color.setHex(0xffffff))
 const local=[],matrixView=new T.Matrix4(),frustum=new T.Frustum(),samples=new Map()
 let previous=-1,current=null,host=null,revision=0
 function turn(q){
   if(q.index<0)return
   const f=q.amount
   const theta=swing28(q.angle,f)
   quat.set(0,sin(theta*.5),0,cos(theta*.5))
   pos.set(q.x,q.y,q.z)
   scale.set(q.width,q.height,1)
   leaves.setMatrixAt(q.index,matrix.compose(pos,quat,scale))
   leaves.instanceMatrix.needsUpdate=true
 }
 function pack(q,k){
   if(q.index===k)return
   q.index=k
   const {door:d,angle:a}=q
   quat.set(0,sin(a*.5),0,cos(a*.5))
   scale.set(q.width,q.height,1);pos.set(d.x,q.y,d.z)
   frames.setMatrixAt(k,matrix.compose(pos,quat,scale))
   frames.instanceMatrix.needsUpdate=true
   leaves.setColorAt(k,color.setHex(palette[(q.id*31+3)%palette.length]))
   leaves.instanceColor.needsUpdate=true
   turn(q)
 }
 function trim(n){
   frames.count=leaves.count=n
   frames.visible=leaves.visible=n>0
 }
 // Keep only the visible prefix in the two existing instance buffers.
 // Each sphere encloses the entire swept leaf, frame, lintel and knob.
 // A camera pan that doesn't change membership does not upload anything.
 function cull(camera){
   if(!local.length)return
   frustum.setFromProjectionMatrix(matrixView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   let n=0
   for(const q of local){
     if(!frustum.intersectsSphere(q.bounds)){q.index=-1;continue}
     pack(q,n++)
   }
   trim(n)
 }
 function update(walk,plan,dt,menu,visits){
   const gen=menu?-1:walk.generation
   if(gen!==previous||host!==plan){
     host=plan;revision++
     samples.clear()
     for(const q of local)if(q.amount)samples.set(q.door,q.amount)
     previous=gen
     current=null;local.length=0
     if(gen<0||!walk.doors.length){trim(0);return}
     for(const {door:d,item} of walk.doors){
       const dx=walk.cx-d.x,dz=walk.cz-d.z
       if(item!==plan?.item&&dx*dx+dz*dz>27*27)continue
       if(missingDoor28(d,walk.city?.holes.get(item.id)?.cuts))continue
       const top=profile27(item).tops[1],width=d.width,height=leafHeight28(top),angle=atan2(d.nx,d.nz)
       const y=ground(d.x,d.z)+leafBase28
       const center=new T.Vector3(d.x,y+height*.5,d.z)
       const bounds=new T.Sphere(center,Math.hypot(width*1.12+.35,height*.58+.08))
       const q={door:d,id:item.id,backing:doorLight28(d,top,-1,-1),index:-1,angle,width,height,y,bounds,amount:samples.get(d)||0,
         x:d.x-d.nz*width*.5+d.nx*hingeDepth28,z:d.z+d.nx*width*.5+d.nz*hingeDepth28}
       pack(q,local.length)
       local.push(q)
       if(local.length===count)break
     }
     trim(local.length)
   }
   if(gen<0)return
   const door=plan&&walk.focus?.door,p=walk.g.p,match=walk.g.disaster
   current=null
   for(const q of local){
     const b=q.door,ours=plan?.item.id===q.id
     if(ours&&door===b)current=q
     if(!ours&&!visits?.has(q.id)){
       if(q.amount){q.amount=0;turn(q)}
       continue
     }
     let amount=ours&&!walk.inside?.floor&&!(match&&walk.g.hp<=0)?leafAmount28(b,p):0
     if(match?.online&&amount<1)for(const u of match.actors){
       if(!u.hp||u.driving||u.room28?.floor)continue
       const id=u.room28?.id??u.porch28
       if(id===q.id)amount=max(amount,leafAmount28(b,u,true))
     }
     if(q.amount===amount)continue
     if(ours&&dt>0){
       if(q.amount<.09&&amount>=.09)walk.g.play?.('latch28')
       else if(q.amount>.034&&amount<=.034)walk.g.play?.('close28')
     }
     q.amount=amount
     turn(q)
   }
 }
 function hinge(door){
   if(current?.door===door)return current.amount
   for(const q of local)if(q.door===door)return q.amount
   return 0
 }
 function closed(door){
   for(const q of local)if(q.door===door)return q.index>=0&&q.amount===0
   return false
 }
 return {update,cull,frames,leaves,hinge,closed,local,get revision(){return revision},get amount(){return current?.amount??-1}}
}
