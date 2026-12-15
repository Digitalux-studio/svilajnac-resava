import * as T from 'three'
import {parkBuilder15} from './parkBuilder15.js'
import {fenceRuns16,gateOpenings16,racks16} from './fenceSite16.js'
export {fenceBlocks16} from './fenceSite16.js'

const {sin,cos,PI,hypot,atan2}=Math
const green=0x22513f,shadow=0x152e28,cap=0x273a37,zinc=0xa9b4b4,concrete=0xccc9bc

// One repeating wire cell. The two-sided mesh is filtered by mipmaps so
// the fine wires fade to light coverage rather than aliasing in motion.
function wireMaterial(){
 const w=32,h=128,pixels=new Uint8Array(w*h*4)
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++){
  pixels[j++]=255;pixels[j++]=255;pixels[j++]=255
  pixels[j++]=(x===0||x===w-1||y===0||y===h-1)?245:0
 }
 const map=new T.DataTexture(pixels,w,h)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=2;map.needsUpdate=true
 const material=new T.MeshStandardMaterial({color:0x194631,roughness:.67,metalness:.18,map,
   transparent:true,depthWrite:false,side:T.DoubleSide})
 material.forceSinglePass=true
 return material
}

export function createFence16(){
 const builder=parkBuilder15('OŠ · ograde i kapije',{x:-251.68,z:364.96,radius:115,k:'fence16'})
 const {root,at,slab,quad,level,floorPoint,finish}=builder
 const pos=[],uv=[],index=[]
 function screen(u,v,w,d,y,H){
  const n=pos.length/3
  pos.push(...floorPoint(u,d,y),...floorPoint(v,d,y),...floorPoint(v,d,H),...floorPoint(u,d,H))
  const repeats=Math.max(1,Math.round((v-u)/w)),rows=Math.max(1,Math.round((H-y)/.2))
  uv.push(0,0,repeats,0,repeats,rows,0,rows)
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 function strip(a,b,y,z,w,col){
  const A=floorPoint(a,z,y),B=floorPoint(b,z,y)
  quad([A,B,[B[0],B[1]+w,B[2]],[A[0],A[1]+w,A[2]]],col)
 }
 function lip(a,b,y,z,w,col){
  quad([floorPoint(a,z,y),floorPoint(b,z,y),floorPoint(b,z+w,y),floorPoint(a,z+w,y)],col)
 }
 // Rows of welded panels follow local grade rather than a long flat chord.
 const hinges=new Set(gateOpenings16.flatMap(({A,B})=>[A.join(),B.join()]))
 const used=new Set()
 for(const {kind,h,points} of fenceRuns16){
  const river=kind==='river',foot=river?.62:.093
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[X,Z]=points[i],L=hypot(X-x,Z-z),ang=atan2(z-Z,X-x)
   const n=Math.ceil(L/(river?2.4:2.64)),step=L/n
   const origin=[x,z,ang]
   for(let j=0;j<=n;j++){
    const endpoint=j===0?points[i-1]:j===n?points[i]:null
    const a=j*step,b=(j+1)*step
    if(!endpoint||!used.has(endpoint.join())&&!hinges.has(endpoint.join())){
     if(endpoint)used.add(endpoint.join())
     const w=river?.066:h>2.5?.079:.063
     at(origin,a,0);level(0)
     slab(0,0,foot-.15,w,w,h-foot+.175,river?shadow:green)
     level(1)
     slab(0,0,h+.022,w+.012,w+.012,.035,cap)
     if(!river)slab(0,0,-.11,.196,.196,.191,concrete,2)
     level(2)
     for(const y of [foot+.18,h-.205])slab(0,-w*.51,y,w+.014,.013,.038,0x657870)
    }
    if(j===n)continue
    at(origin);level(0)
    if(river){
     for(const side of [-1,1]){
      quad([floorPoint(a,.118*side,-.22),floorPoint(b,.118*side,-.22),
       floorPoint(b,.118*side,foot),floorPoint(a,.118*side,foot)],0xb9b9b1,2,.57,.91)
     }
     lip(a,b,foot,-.119,.238,concrete)
     for(const dh of [0,-.26,-.52])strip(a,b,h+dh,0,.046,cap)
     lip(a,b,h+.046,-.025,.05,cap)
     continue
    }
    screen(a,b,.055,0,foot,h)
    strip(a,b,h-.017,0,.017,green)
    strip(a,b,foot,0,.026,shadow)
    level(1)
    for(const y of h>2.6?[foot+.16,h*.5,h-.22]:[foot+.16,h-.22]){
     // Shallow V ribs are visible even from the walkway at a grazing angle.
     quad([floorPoint(a,0,y),floorPoint(b,0,y),floorPoint(b,.032,y+.025),floorPoint(a,.032,y+.025)],green)
    }
   }
  }
 }
 for(const {A,B,h,angle,leaf,side} of gateOpenings16)for(const sign of [-1,1]){
  const p=sign<0?A:B,origin=[...p,angle]
  at(origin);level(0)
  slab(0,0,-.18,.286,.278,.31,concrete,2)
  slab(0,0,.102,.156,.156,h-.018,green)
  slab(0,0,h+.084,.176,.176,.046,shadow)
  if(!leaf)continue
  const offset=.153*side,H=h-.115
  at(origin,sign*leaf*.5,offset)
  for(const y of [.148,H-.068])slab(0,0,y,leaf,.054,.068,green)
  level(1)
  slab(0,0,H*.49,leaf,.044,.05,green)
  for(let end of [-1,1]){
   at(origin,end*sign*.5*(leaf-.064)+sign*.5*leaf,offset)
   slab(0,0,.159,.067,.066,H-.18,green)
   if(end<0){
    level(2)
    for(const y of [.43,H-.31])slab(0,-offset*.4,y,.076,.156,.075,cap)
   }else{
    slab(0,.04*side,1,.078,.023,.166,zinc)
    level(2)
    slab(-.079*sign,.071*side,1.11,.16,.04,.023,cap)
   }
   level(1)
  }
  at(origin)
  screen(Math.min(sign*leaf,0),Math.max(sign*leaf,0),.055,offset,.192,H)
 }
 for(const [i,rack] of racks16.entries())bicycleStand(builder,rack,i)
 finish('OŠ · zeleni stubovi, kapije, ograda uz kej i bicikli',true)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
 const wire=new T.Mesh(g,wireMaterial())
 wire.name='OŠ · mrežasti paneli';wire.receiveShadow=true;root.add(wire)
 root.updateMatrixWorld(true)
 return root
}

function bicycleStand({at,slab,bar,quad,point,level},rack,i){
 const iron=0x2a3637,rubber=0x191d20
 at(rack)
 level(0)
 for(const z of [-.84,-.43])slab(0,z,.105,3.09,.044,.047,iron)
 for(let j=-2;j<=2;j++){
  level(1)
  const u=j*.626
  for(let side of [-1,1]){
   const x=u+side*.048
   bar([x,.125,-.84],[x,.595,-.74],.016,iron,4)
   bar([x,.595,-.74],[x,.125,-.43],.016,iron,4)
   level(2)
   slab(x,-.83,.083,.046,.087,.03,zinc)
   level(1)
  }
  bar([u-.048,.595,-.74],[u+.048,.595,-.74],.016,iron,4)
 }
 const bikes=i?[[1,0x286390]]:[[-1,0xbd4c34],[1,0x426057]]
 for(const [slot,color] of bikes){
  at(rack,slot*.626,0)
  for(const z of [-.545,.545]){
   const wheel=(a,r,dx=0)=>point(dx,.445+cos(a)*r,z+sin(a)*r)
   for(let k=0;k<20;k++){
    const a=k*PI/10,b=(k+1)*PI/10
    level(1)
    quad([wheel(a,.344),wheel(b,.344),wheel(b,.302),wheel(a,.302)],rubber)
    level(2)
    quad([wheel(a,.344,-.015),wheel(a,.344,.015),wheel(b,.344,.015),wheel(b,.344,-.015)],rubber)
    quad([wheel(a,.302),wheel(b,.302),wheel(b,.293),wheel(a,.293)],zinc)
    if(!(k%2))quad([wheel(0,0),wheel(a,.295),wheel(a+.014,.295)],zinc)
   }
   level(1)
   bar([-.063,.445,z],[.063,.445,z],.027,iron,5)
  }
  const crank=[0,.41,.134],seat=[0,.953,.245],stem=[0,.938,-.388],axle=[0,.445,.545]
  level(1)
  for(const [a,b] of [[seat,crank],[seat,axle],[crank,axle],[stem,crank],[stem,seat],[stem,[0,.445,-.545]]])bar(a,b,.024,color,6)
  bar(seat,[0,1.055,.274],.018,zinc,5)
  slab(0,.276,1.048,.154,.21,.043,rubber)
  bar(stem,[0,1.11,-.41],.019,iron,5)
  bar([-.245,1.11,-.41],[.245,1.11,-.41],.015,iron,5)
  level(2)
  for(let side of [-1,1]){
   bar([side*.244,1.11,-.41],[side*.278,1.135,-.285],.019,rubber,5)
   bar([side*.072,.41,.134],[side*.072,.41+side*.143,.134],.014,iron,4)
   slab(side*.116,.134,.40+side*.143,.102,.076,.024,rubber)
  }
  slab(0,-.448,1.044,.059,.053,.047,0xf5f0c6)
  slab(0,.296,.989,.055,.034,.035,0xb63b24)
 }
}
