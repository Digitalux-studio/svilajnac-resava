// Temporary, fictional set pieces. Health and collisions are shared with
// the simulation. Everything in this file is local, cosmetic and bounded.
import * as T from 'three'
import {ground} from './layout.js'
import {rise} from './promenade.js'

const {PI,sin,cos,sqrt,abs,max,min,floor}=Math
const tau=2*PI
const noise=n=>{const v=sin(73.119*n+11.92)*6712.531;return v-floor(v)}
const stone=0xd6c5a8,ivory=0xf1e1c4,bronze=0xb77d43,slate=0x383b3c
const teal=0x285356,glass=0x36526a,ebony=0x1c2025,silver=0x9eacb2
const ramp=T.MathUtils.smoothstep
const surface=(x,z)=>ground(x,z)+rise(x,z)+.08

// One vertex stream per silhouette, shared by all copies around town.
// Local +Z on each face always points out from the corresponding wall.
function sculpt(draw){
 const cube=new T.BoxGeometry(),wheel=new T.CylinderGeometry(.5,.5,1,14)
 const ring=new T.TorusGeometry(.5,.047,5,20)
 const gem=new T.IcosahedronGeometry(.5,0)
 const frame=new T.Matrix4(),matrix=new T.Matrix4(),pose=new T.Euler(),size=new T.Vector3()
 const tint=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3()
 const xyz=[],normals=[],rgb=[],indices=[],threshold=[]
 function part(geo,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,scar=0){
   matrix.makeRotationFromEuler(pose.set(rx,ry,rz)).scale(size.set(w,h,d))
     .setPosition(x,y,z).premultiply(frame)
   normal.getNormalMatrix(matrix)
   const {position,normal:direction}=geo.attributes,base=threshold.length
   tint.setHex(color)
   for(let i=0;i<position.count;i++){
     p.fromBufferAttribute(position,i).applyMatrix4(matrix)
     n.fromBufferAttribute(direction,i).applyNormalMatrix(normal)
     const light=.87+.105*noise(x*13+y*7+z*29)+.065*Math.min(p.y/3,1)
     xyz.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
     rgb.push(tint.r*light,tint.g*light,tint.b*light)
     threshold.push(scar)
   }
   const index=geo.index
   for(let i=0;i<(index?.count??position.count);i++)indices.push(base+(index?index.getX(i):i))
 }
 function face(side,dist){
   const a=side*PI*.5
   frame.makeRotationY(a).setPosition(sin(a)*dist,0,cos(a)*dist)
 }
 const box=(...a)=>part(cube,...a)
 // Branched fractures are stamped slightly above the base finish.
 // The vertex shader unmasks successive twigs as the damage accumulates.
 function crack(x,y,z,length,seed,cost){
   function fracture(x,y,d,a,w,t){
     const X=sin(a)*d,Y=-cos(a)*d
     box(x+X*.5,y+Y*.5,z,w,d+.012,.007,0x28221f,0,0,a,t)
     return [x+X,y+Y]
   }
   for(let i=0;i<6;i++){
     const angle=.52*(i%2?-1:1)+(noise(seed+i*9)-.5)*.71
     const costNow=cost+i*.036
     ;[x,y]=fracture(x,y,length/6,angle,.031-i*.003,costNow)
     if(i===2||i===4)fracture(x,y,length*.17,-1.34*angle,.013,costNow+.13)
   }
 }
 draw({face,box,crack,disc:(...a)=>part(wheel,...a),ring:(...a)=>part(ring,...a),gem:(...a)=>part(gem,...a)})
 for(const g of [cube,wheel,ring,gem])g.dispose()
 const result=new T.BufferGeometry()
 result.setIndex(indices)
 result.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 result.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 result.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 result.setAttribute('scar',new T.Float32BufferAttribute(threshold,1))
 return result
}

function pavilion({box,face,crack}){
 box(0,2.72,0,4.64,5.4,3.64,stone)
 box(0,.186,0,4.77,.366,3.77,0x857563)
 box(0,.36,0,4.8,.074,3.8,ivory)
 for(const y of [2.76,5.19]){
   box(0,y,0,4.76,.142,3.76,ivory)
   box(0,y+.11,0,4.79,.08,3.79,0x8f7b61)
 }
 box(0,5.427,0,4.82,.17,3.82,ivory)
 box(0,5.577,0,4.79,.126,3.79,0xa64e35)
 box(0,5.683,0,4.68,.091,3.68,0xb86a40)
 box(0,5.737,0,4.41,.072,3.41,slate)
 box(-1.27,5.81,-.86,1.17,.121,.7,silver)
 for(let i=0;i<4;i++){
   const w=i%2?3.8:4.8
   face(i,i%2?2.32:1.82)
   for(const side of [-1,1]){
     // Limestone quoins, narrow downpipes and rainwater clips.
     const x=side*(w/2-.189)
     box(x,2.829,.026,.191,4.917,.078,ivory)
     for(const y of [.49,2.59,3.032,5.037])box(x,y,.068,.234,.11,.055,0xb6a78c)
     if(side<0){
       box(x+.162,2.8,.093,.067,5.15,.07,0x61594a)
       for(const y of [.66,2.33,4.45])box(x+.162,y,.129,.093,.056,.029,slate)
     }
   }
   const pairs=i%2?2:3,step=(w-.99)/pairs
   for(let col=0;col<pairs;col++){
     const x=(col+.5-pairs/2)*step,sx=step-.182
     for(const floor of [0,1]){
       const entry=i%2===0&&col===1&&!floor
       const y=entry?1.127:floor?4.021:1.37,h=entry?2.12:floor?1.438:1.472
       box(x,y,.026,sx+.075,h+.119,.056,ivory)
       box(x,y,.057,sx,h,.019,ebony)
       box(x,y,.069,sx-.075,h-.073,.008,glass)
       box(x,y+h*.33,.075,sx-.076,h*.269,.006,0x6688a1)
       box(x,y,.082,.047,h,.04,teal)
       box(x,y+h*.208,.082,sx,.045,.039,teal)
       if(entry){
         box(x-.073,y,.119,.034,.33,.031,bronze)
         box(x,.103,.068,sx+.227,.198,.237,0x9a9286)
       }else{
         box(x,y-h*.5-.049,.078,sx+.12,.083,.155,ivory)
         if(col===0||i===1)box(x,y+.25,.078,sx-.11,.032,.012,0x9ca6a4,.0,0,.1)
       }
       if(col===0)crack(x+.042,y+h*.42,.107,h*.79,31*i+floor, floor?.41:.081)
     }
   }
   if(i%2===0){
     // Striped enamel canopy and the shallow balcony directly above.
     const section=(w-.87)/11
     for(let n=0;n<11;n++){
       const x=(n-5)*section,color=n%2?ivory:teal
       box(x,2.408,.085,section,.056,.195,color,.52)
       box(x,2.297,.172,section,.139,.027,color)
     }
     box(0,3.113,.087,2.287,.109,.204,ivory)
     for(const y of [3.25,3.755])box(0,y,.164,2.23,.043,.04,slate)
     for(let r=-6;r<=6;r++)box(.178*r,3.489,.16,.023,.52,.023,slate)
     box(-.603,3.269,.112,.61,.19,.119,0x985434)
     for(let n=0;n<6;n++)box(-.854+n*.102,3.397,.116,.103,.113,.116,n%2?0x557047:0x6d884b,0,0,sin(n)*.4)
   }
   crack(-w/2+.553,5.199,.106,2.18,i,.179)
   crack(w/2-.498,2.68,.115,2.37,9+i,.524)
 }
}

function sculpture({box,face,ring,gem,crack}){
 // An original stone relief with a rising bronze sun on all four sides.
 for(const [y,w,h,c] of [[.095,2.31,.19,slate],[.257,2.24,.144,0x80776b],
   [.46,2.17,.257,ivory],[.621,2.226,.079,bronze],[2.221,2.058,3.142,stone],
   [3.828,2.166,.079,bronze],[3.936,2.245,.146,ivory],[4.069,2.08,.122,stone]]){
   box(0,y,0,w,h,w,c)
 }
 for(let i=0;i<4;i++){
   face(i,1.03)
   box(0,2.196,.022,1.84,2.918,.061,0xc2b49b)
   for(const d of [-1,1]){
     box(.895*d,2.18,.055,.069,2.94,.076,ivory)
     box(.809*d,2.193,.053,.019,2.83,.041,bronze)
     for(let j=0;j<3;j++){
       const shift=(j-1)*.141
       box(d*(.326+shift),1.81-.053*j,.071,.088,1.52-.252*j,.104,j===1?0x36605c:0x9a6236,0,0,-d*.423)
     }
   }
   ring(0,2.853,.087,1.16,1.16,.976,0x805335)
   ring(0,2.853,.103,.995,.995,.866,0xc9914a)
   gem(0,2.854,.098,.804,.804,.239,0xa56b32)
   for(let n=0;n<12;n++){
     const a=tau*n/12
     box(sin(a)*.692,2.853+cos(a)*.692,.079,.051,n%3?.094:.153,.071,0xd6a663,0,0,-a)
   }
   box(0,1.012,.089,1.17,.441,.082,slate)
   for(const [y,w] of [[1.115,.836],[1.024,.631],[.941,.706]])box(0,y,.135,w,.024,.022,bronze)
   crack(-.503,3.727,.146,2.403,16+i,.103)
   crack(.183,3.284,.157,2.373,36+i,.429)
   crack(-.137,1.385,.142,.703,3+i,.606)
 }
}

function coupe({box,disc,face,crack}){
 const pale=0x9fada9,paint=0x386576,signal=0xeb9a31
 box(0,.467,0,4.41,.406,1.87,slate)
 box(0,.727,0,4.507,.386,1.93,paint)
 box(-1.683,.936,0,1.12,.108,1.81,pale,0,0,.04)
 box(.272,1.138,0,2.17,.597,1.76,0x294450)
 box(.28,1.473,0,2.166,.16,1.743,pale)
 box(.28,1.56,0,1.928,.091,1.532,paint)
 box(-1.062,1.191,0,.084,.731,1.772,glass,0,0,-.676)
 box(1.598,1.195,0,.109,.663,1.753,glass,0,0,.645)
 for(const end of [-1,1]){
   box(end*2.242,.455,0,.102,.19,1.966,ebony)
   box(end*2.264,.523,0,.075,.045,1.902,silver)
   box(end*2.263,.752,0,.039,.198,1.022,ebony)
   for(let j=0;j<3;j++)box(end*2.287,.692+.052*j,0,.013,.021,.931,steelColor)
   box(end*2.301,.514,0,.014,.104,.444,ivory)
   box(end*2.312,.514,-.183,.011,.104,.056,0x3151ad)
   for(const side of [-1,1]){
     box(end*2.252,.757,side*.703,.072,.163,.341,end===1?0xba3016:0xfce6ae)
     box(end*2.263,.75,side*.913,.051,.149,.088,signal)
   }
 }
 for(const side of [-1,1]){
   face(side<0?2:0,.92)
   box(0,.658,0,4.311,.087,.121,signal)
   box(0,.962,-.021,3.762,.053,.08,pale)
   box(-side*1.08,1.218,-.049,.091,.813,.049,paint,0,0,-side*.666)
   box(side*1.596,1.207,-.054,.123,.76,.046,paint,0,0,side*.633)
   box(side*.29,1.209,-.04,.114,.496,.084,ebony)
   box(-side*.788,1.124,.057,.171,.118,.134,paint)
   for(const j of [-1,1]){
     box(side*(.374+j*.381),1.263,-.031,.283,.026,.016,0x628da1,0,0,.661)
     box(side*(.381+j*.54),.843,.056,.167,.041,.033,silver)
     box(side*(.286+j*.538),.494,.051,1.044,.046,.019,slate)
     const x=j*1.428
     box(x,.693,.045,.828,.092,.096,ebony)
     disc(x,.359,.005,.715,.185,.715,ebony,PI/2)
     disc(x,.359,.106,.488,.041,.488,slate,PI/2)
     disc(x,.359,.127,.383,.022,.383,silver,PI/2)
     for(let n=0;n<5;n++){
       const a=tau*n/5
       box(x+.124*sin(a),.359+.124*cos(a),.144,.042,.091,.01,slate,0,0,-a)
     }
   }
   crack(.56,1.43,-.025,.375,7,.104)
   crack(-.14,1.398,-.021,.386,11,.51)
 }
}
const steelColor=0x737e81

function finish(){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.093})
 material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float scar; attribute vec3 wear26; varying vec4 ruinPoint;\n'+
     shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       ruinPoint=vec4(position.xyz,wear26.x);
       float crush=wear26.y;
       float damage=wear26.x*wear26.x;
       // The top and base settle at different speeds. Keep the original
       // contact point while lower storeys progressively disappear.
       transformed.y*=1.-crush;
       transformed.x+=wear26.z*position.y+.11*crush*sin(position.y*5.);
       float fold=sin(position.x*1.94+position.y*2.11+position.z*3.46);
       transformed.y*=1.-.034*damage*(.52+.48*fold);
       transformed.z+=.038*damage*fold;
       if(scar>wear26.x)transformed=vec3(0.);
     `)
   shader.fragmentShader='varying vec4 ruinPoint;\n'+
     shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 pos26=ruinPoint.xyz;
       float dmg=ruinPoint.w;
       if(dmg>.001){
         float field=sin(4.1*pos26.y-2.1*pos26.z)*cos(3.7*pos26.x+1.37*pos26.y);
         float pits=fract(17.82*fract(dot(floor(pos26*39.),vec3(.06711,.00583,.03961))));
         float soot=smoothstep(.82,1.37,.57*field+.31*pits+1.26*dmg);
         diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.41*dmg),vec3(.031,.024,.021)*(.36+pits),soot*.91);
       }
     `)
 }
 return material
}

// A soft-edged cloud sprite with a broken outline. Shared between dust
// kicked off masonry and lingering smoke from the disabled fleet.
function mistMaterial(){
 const n=48,rgba=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   const u=(i%n+.5)/n-.5,v=(floor(i/n)+.5)/n-.5
   const f=sin(24*u+sin(v*12))*cos(18*v+.56*sin(29*u))
   const density=(1-ramp(sqrt(u*u+v*v)+.061*f,.04,.435))*(.89+.084*f+.02*noise(i))
   rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=255;rgba[i*4+3]=density*255
 }
 const map=new T.DataTexture(rgba,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.ShaderMaterial({
   uniforms:{mist:{value:map}},
   depthWrite:false,transparent:true,
   vertexShader:`
     varying vec4 cloud;
     varying vec2 vUV;
     void main(){
       vec4 eye=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
       eye.xy+=mat2(instanceMatrix)*position.xy;
       gl_Position=projectionMatrix*eye;
       vUV=uv;
       cloud=vec4(instanceColor,instanceMatrix[2].z);
     }
   `,
   fragmentShader:`
     uniform sampler2D mist;
     varying vec4 cloud;
     varying vec2 vUV;
     void main(){
       gl_FragColor=vec4(cloud.rgb,texture2D(mist,vUV).a*cloud.a);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }
   `
 })
}

function contactMaterial(){
 const n=32,rgba=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   const x=abs((i%n+.5)/n-.5),y=abs((floor(i/n)+.5)/n-.5)
   rgba[i*4+3]=(1-ramp(x**4+y**4,.009,.061))*159
 }
 const map=new T.DataTexture(rgba,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
}
const dust=0xc0afa2,smoke=0x3e3d42
const rubbleColors=[[0xcfc3b3,0x995840,0x887863,0x355449],[0xb9a691,0x8f6635,0xd5cbb7,0x79706a],
 [0x354952,0x20212a,0x929490,0x6c5538]]
const hue=[0xf5f5ff,0xffecda,0xf1e2c7,0xeeeaf1]
const chips=22
// One deterministic table for all falls. Animation is analytic, so late
// joins and low frame rates end at exactly the same rubble positions.
const fragments=Array.from({length:chips},(_,i)=>({
 wait:noise(i+6)*.36,
 xx:noise(i+49)-.5,zz:noise(i+89)-.5,
 y:.13+.72*noise(i+140),jump:.69+noise(i+260)*2.32,
 width:.18+.61*noise(i+301),height:.08+.273*noise(i+340),depth:.22+.34*noise(i+390),
 spin:noise(i+36)*8-4
}))

export function ruins26(scene){
 let root,solid,blocks,shade,mist,previous,revision,clock=0
 const groups=[],rows=[]
 const world=new T.Matrix4(),euler=new T.Euler(),scale=new T.Vector3(),paint=new T.Color()
 const frustum=new T.Frustum(),sphere=new T.Sphere()
 function batch(name,geometry,material,capacity,colors=true){
   const mesh=new T.InstancedMesh(geometry,material,capacity)
   mesh.name=name
   mesh.count=0
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   if(colors){
     mesh.setColorAt(0,paint)
     mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   }
   groups.push(mesh);root.add(mesh)
   return mesh
 }
 function init(capacity){
   root=new T.Group();root.name='Disaster · gradske kulise';scene.add(root)
   const material=finish()
   solid=[pavilion,sculpture,coupe].map((build,k)=>{
     const geo=sculpt(build),name=['Paviljon','Sunčani reljef','Kupe'][k]
     geo.setAttribute('wear26',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage))
     const m=batch(name,geo,material,capacity)
     m.receiveShadow=true
     return m
   })
   blocks=batch('Krhotine',new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.96}),capacity*chips)
   shade=batch('Sena',new T.PlaneGeometry(1,1).rotateX(-PI/2),contactMaterial(),capacity,false)
   mist=batch('Prašina i dim',new T.PlaneGeometry(),mistMaterial(),capacity*15+80)
   mist.renderOrder=1
 }
 function puff(x,y,z,r,alpha,angle,tint){
   if(alpha<.003||mist.count>=mist.instanceMatrix.count)return
   world.makeRotationZ(angle).scale(scale.set(r,r*.91,alpha)).setPosition(x,y,z)
   mist.setColorAt(mist.count,paint.setHex(tint))
   mist.setMatrixAt(mist.count++,world)
 }
 function plume(x,y,z,seed){
   for(let j=0;j<5;j++){
     const age=(clock*.42+seed*.071+j*.2)%1
     puff(x+age*(.75+.231*sin(seed+j)),y+2.67*age,z+.17*sin(age*6+seed),
       .68+1.86*age,.49*(1-age*age),age*2.54+j,smoke)
   }
 }
 function fall(a,row,t){
   const {x,z,h,w,d,id,kind}=a
   const floorY=row.y,s=kind===0?1:kind===1?.79:.695
   const bulk=h*.323+1
   const done=t>2.23
   for(let i=0;i<(done?12:chips);i++){
     const f=fragments[(i+id*3)%chips],dt=min(3,t)-f.wait
     if(dt<0)continue
     const height=f.y*h
     const landing=(f.jump+sqrt(f.jump*f.jump+2*11*height))/11
     const time=min(1,dt/landing),bounce=max(0,dt-landing)
     const altitude=time===1?max(0,bounce*(1.08-5.5*bounce)):max(0,height+dt*(f.jump-5.5*dt))
     const air=1-ramp(bounce,0,.27)
     const outward=.716+.394*time
     const spread=.17*sin(id+i)*time
     const px=x+f.xx*w*outward+spread,pz=z+f.zz*d*outward-spread
     const fy=f.height*air+.084*(1-air)
     const size=i<12?1:air
     if(size<.003)continue
     world.makeRotationFromEuler(euler.set(f.spin*dt*air,.43*id+f.spin*time,(i+time*5)*air))
       .scale(scale.set(f.width*s,fy,f.depth*s).multiplyScalar(size))
       .setPosition(px,floorY+altitude+fy*.44,pz)
     blocks.setMatrixAt(blocks.count,world)
     blocks.setColorAt(blocks.count++,paint.setHex(rubbleColors[kind][i%4]))
   }
   if(t>=2.65)return
   for(let i=0;i<15;i++){
     const f=fragments[(i+id)%chips],age=(t-f.wait*1.2)/2.17
     if(age<=0||age>=1)continue
     const amp=1+age*1.38
     puff(x+f.xx*w*amp+.77*age,floorY+.28+age*bulk+.28*sin(i),z+f.zz*d*amp,
       (1.16+age*3.32)*s,.76*(1-age)*ramp(age,0,.08),i+age*f.spin,kind===2?smoke:dust)
   }
 }
 function draw(a,row){
   const {kind,x,z,id,w,d,h}=a
   const age=clock-row.time,wear=1-row.hp/100
   const collapse=row.hp?0:ramp(age,.06,.948)
   if(collapse<1){
     const m=solid[kind],n=m.count++
     m.setMatrixAt(n,world.makeTranslation(x,row.y,z))
     m.setColorAt(n,paint.setHex(hue[floor(id/3)%hue.length]))
     const shake=age<.37?.027*(1-age/.37)*sin(age*49):0
     m.geometry.attributes.wear26.setXYZ(n,wear,collapse,shake+.094*collapse)
   }
   shade.setMatrixAt(shade.count++,world.makeScale(w+.94,1,d+.94).setPosition(x,row.y+.008,z))
   if(!row.hp)fall(a,row,age)
   else if(age<.72){
     for(let i=0;i<4;i++){
       const f=fragments[(i+id)%chips]
       puff(x+f.xx*w*1.13,row.y+f.y*h+age,z+f.zz*d*1.13,.49+1.32*age,
         .56*(1-age/.72),i+age*f.spin,kind===2?smoke:dust)
     }
   }
   if(kind===2&&row.hp<=28&&row.hp)plume(x-1.47,row.y+.95,z,id)
 }
 return (g,dt,menu,camera)=>{
   const structures=g.disaster?.structures
   if(!structures||menu){
     if(root)root.visible=false
     if(!structures){previous=null;rows.length=0}
     return
   }
   if(!root)init(structures.items.length)
   root.visible=true
   clock+=max(0,dt||0)
   if(previous!==structures){
     previous=structures;revision=structures.revision
     rows.length=0
     for(const a of structures.items)rows[a.id]={hp:a.hp,y:surface(a.x,a.z),time:-Infinity}
   }else if(revision!==structures.revision){
     revision=structures.revision
     for(const a of structures.items){
       const row=rows[a.id]
       if(row.hp!==a.hp){row.hp=a.hp;row.time=clock}
     }
   }
   for(const group of groups)group.count=0
   const {x,z}=g.p
   if(camera)frustum.setFromProjectionMatrix(world.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const a of structures.items){
     if((x-a.x)**2+(z-a.z)**2>205**2)continue
     const row=rows[a.id]
     if(camera){
       sphere.center.set(a.x,row.y+a.h*.5,a.z)
       sphere.radius=clock-row.time<3?8:4.7
       if(!frustum.intersectsSphere(sphere))continue
     }
     draw(a,row)
   }
   for(let i=0;i<g.cars.length;i++){
     const c=g.cars[i]
     if(c.damage>=1&&(x-c.x)**2+(z-c.z)**2<86**2){
       plume(c.x-1.33*sin(c.angle),surface(c.x,c.z)+.966,c.z-1.33*cos(c.angle),i)
     }
   }
   for(const m of groups){
     m.visible=!!m.count
     if(!m.visible)continue
     const wear=m.geometry.attributes.wear26
     if(wear)wear.needsUpdate=true
     m.instanceMatrix.clearUpdateRanges()
     m.instanceMatrix.addUpdateRange(0,m.count*16)
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor){
       m.instanceColor.clearUpdateRanges()
       m.instanceColor.addUpdateRange(0,m.count*3)
       m.instanceColor.needsUpdate=true
     }
   }
 }
}
