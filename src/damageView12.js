import * as T from 'three'
const {min,max,abs,sign,sin}=Math
const smooth=T.MathUtils.smoothstep
// Keep traffic instanced. Each car contributes a single four-float attribute
// to each of its two existing streams. Intact cars skip the deformation.
export function trafficDents12(pool){
  const {geometry,material}=pool.mesh,attribute=new T.InstancedBufferAttribute(new Float32Array(64),4)
  geometry.setAttribute('crush12',attribute.setUsage(T.DynamicDrawUsage))
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey
  material.customProgramCacheKey=()=>key()+'-crush12'
  material.onBeforeCompile=(shader,r)=>{
    compile(shader,r)
    shader.vertexShader='attribute vec4 crush12;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(any(greaterThan(crush12,vec4(0.0)))${geometry.attributes.lifeWheel?' && carPart<1.5':''}){
        float side12=(position.x<0.?crush12.x:crush12.y)*smoothstep(.48,.91,abs(position.x))*(1.-smoothstep(.61,1.42,abs(position.z)));
        float end12=(position.z<0.?crush12.z:crush12.w)*smoothstep(1.25,2.,abs(position.z));
        float bend12=max(side12,end12);
        transformed.x-=sign(position.x)*side12*.26;
        transformed.z-=sign(position.z)*end12*.38;
        transformed.y+=bend12*(.027*sin(9.*(position.x+position.z))+.092*smoothstep(.49,.95,position.y));
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb*=1.-.72*bend12;
        #endif
      }
    `)
  }
  pool.dent=dents=>{
    const i=pool.mesh.count,k=4*i,v=attribute.array
    if(!dents&&!v[k]&&!v[k+1]&&!v[k+2]&&!v[k+3])return
    if(dents)attribute.setXYZW(i,...dents)
    else attribute.setXYZW(i,0,0,0,0)
    attribute.needsUpdate=true
  }
  return pool
}
// Nearby player and parked cars have independent physical panels. Deform
// private geometry only on contact, on LOD change or when a door moves.
// The original geometry, hinge motion and shared colour stream stay intact.
const copies=new WeakMap()
function deform(mesh,state){
  if(mesh.isInstancedMesh||!mesh.isMesh)return
  let part=copies.get(mesh)
  if(!state?.damage){
    if(part){
      mesh.geometry.dispose();mesh.geometry=part.base;mesh.userData.keep=part.keep
      copies.delete(mesh)
    }
    return
  }
  if(!part){
    part={base:mesh.geometry,keep:mesh.userData.keep}
    copies.set(mesh,part)
    mesh.geometry=part.base.clone()
    mesh.userData.keep=false
  }
  const input=part.base.attributes,output=mesh.geometry.attributes
  const level=state.dents[0]+state.dents[1]+state.dents[2]+state.dents[3]
  if(part.owner===state.dents&&part.level===level&&part.version===input.position.version&&part.color===input.color?.version)return
  part.owner=state.dents
  part.level=level;part.version=input.position.version;part.color=input.color?.version
  const p=input.position.array,v=output.position.array,col=output.color?.array,src=input.color?.array,D=state.dents
  // Undamaged hinges and reverse lamps may animate independently.
  v.set(p)
  if(col&&src)col.set(src)
  const trim=mesh.material.userData.lifeWheel
  for(let k=0;k<p.length;k+=3){
    const x=p[k],y=p[k+1],z=p[k+2],az=abs(z)
    if(trim&&input.uv.array[k/3*2+1]>1.5)continue
    const side=D[x<0?0:1]*smooth(abs(x),.49,.93)*(1-smooth(az,.56,1.26))*(1-smooth(y,1,1.42))
    const end=D[z<0?2:3]*smooth(az,1.24,2.04)
    const crush=max(side,end)
    if(!crush)continue
    const fold=sin(x*11.28+z*9.42+y*11.72)+.42*sin(x*24.7-z*23.13)
    v[k]=x-sign(x)*side*(.24+.023*fold)
    v[k+1]=y+crush*(.017*fold+.113*smooth(y,.48,.88))
    v[k+2]=z-sign(z)*end*(.354+.034*fold)
    if(col&&src&&col.length===v.length){
      const shade=1-.72*crush,scuff=crush*(abs(fold)<.17?.17:.008)
      for(let i=0;i<3;i++)col[k+i]=min(1,src[k+i]*shade+scuff)
    }
  }
  output.position.needsUpdate=true
  if(col)output.color.needsUpdate=true
}
export {repaint as repaintDamage12}
function repaint(m,c){
  if(!c?.damage&&!m.userData.dented12)return
  m.userData.dented12=!!c?.damage
  for(const mesh of m.children)deform(mesh,c)
}
function street(view,states){
  const city=view.city
  if(view.damagedLots12!==states){
    if(view.parkedModels12)for(const model of view.parkedModels12.values())repaint(model,null)
    view.parkedModels12=new Map()
    view.damagedLots12=states;view.streetVersion12=-1
  }
  if(!states?.size)return
  const version=city.stats.full+city.stats.sector
  const models=view.parkedModels12
  if(view.streetVersion12!==version||view.hits12!==states.size){
    view.streetVersion12=version;view.hits12=states.size
    models.clear()
    for(const d of states.values()){
      const tile=city.loaded.get(d.tile)
      if(tile?.d>0)tile.root.traverse(node=>{
        if(node.isGroup&&node.position.x===d.x&&node.position.z===d.z&&(node.userData.dented12||node.children[0]?.userData.keep))models.set(d,node)
      })
    }
  }
  for(const [d,model] of models)repaint(model,d)
}
export function syncDamage12(view,g){
  for(let i=0;i<g.cars.length;i++){
    const c=g.cars[i],near=view.cars[i],far=view.simpleCars[i]
    if(near.visible)repaint(near,c)
    if(far.visible)repaint(far,c)
  }
  street(view,g.parkingDamage)
}
