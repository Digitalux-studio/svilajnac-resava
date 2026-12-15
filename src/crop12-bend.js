import * as T from 'three'
import {cropActor12,cropTiles12} from './crop12.js'

// Far field cards stay at four triangles per clump. Only around the player
// do we substitute a tessellated pair of ribbons, in the same atlas/material.
const vertices=[],uv=[],indices=[],normals=[]
const cols=12,rows=3
for(let face=0;face<2;face++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,a=uv.length/2
  // Near strips curve through the drill rather than exposing straight card
  // edges from the chase camera. All vertical rows share the same pivot.
  const offset=.102*Math.sin(u*7.7+face*2.4)+.061*Math.sin(u*17+face)
  vertices.push(face?offset:u-.5,v,face?u-.5:offset)
  uv.push(u,v);normals.push(0,1,0)
  if(i<cols&&j<rows)indices.push(a,a+1,a+cols+2,a,a+cols+2,a+cols+1)
}

// Wheat needs depth between heads when viewed above the car. Use short,
// independently tilted sheaves that share the existing wheat atlas.
const cereal={vertices:[],uv:[],normals:[],indices:[]}
let salt12=431145
const rand12=()=>((salt12=Math.imul(salt12,1664525)+1013904223|0)>>>0)/4294967296
for(let k=0;k<44;k++){
  const a=k*2.399963,r=.315*Math.sqrt((k+.5)/44)
  const x=r*Math.cos(a),z=r*Math.sin(a),dir=rand12()*6.283
  const dx=Math.cos(dir),dz=Math.sin(dir),start=.09+rand12()*.61
  const h=.91+rand12()*.24,push=.031+rand12()*.062
  for(let j=0;j<=2;j++)for(let i=0;i<2;i++){
    const v=j/2,d=(i-.5)*.19,at=cereal.uv.length/2
    cereal.vertices.push(x+dx*d+dz*v*push,h*v,z+dz*d-dx*v*push)
    cereal.uv.push(start+i*.165,v);cereal.normals.push(0,1,0)
    if(!i&&j<2)cereal.indices.push(at,at+1,at+3,at,at+3,at+2)
  }
}
export function nearCrops12(parent,material,g,x0,z0){
  const arr=g.attributes.anchor11.array
  let corn=false,wheat=false
  for(let k=3;k<arr.length;k+=4){
    if(arr[k]===2)wheat=true
    else if(arr[k]!==3)corn=true
  }
  if(corn)cluster(parent,material,g,x0,z0,false,{vertices,uv,normals,indices})
  if(wheat)cluster(parent,material,g,x0,z0,true,cereal)
}
function cluster(parent,material,g,x0,z0,wheat,{vertices,uv,normals,indices}){
  const roots=g.attributes.anchor11.array,dir=g.attributes.row11.array
  const n=Math.min(640,roots.length/4)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const anchors=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  const rows=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('anchor11',anchors)
  geo.setAttribute('row11',rows)
  geo.boundingSphere=g.boundingSphere
  geo.instanceCount=0
  const near=new T.Mesh(geo,material)
  near.matrixAutoUpdate=false;near.renderOrder=5;near.name='Stabljike'
  let lastX=Infinity,lastZ=Infinity
  const sync=()=>{
    const {x,y:z,z:enabled}=cropActor12
    if(!enabled||Math.abs(x-x0-64)>81||Math.abs(z-z0-64)>81){
      near.visible=false;lastX=Infinity;geo.instanceCount=0;return
    }
    if((x-lastX)**2+(z-lastZ)**2<6.25)return
    lastX=x;lastZ=z
    let count=0
    for(let i=0,j=0;i<roots.length&&count<n;i+=4,j+=3){
      if(roots[i+3]===3||(roots[i+3]===2)!==wheat)continue
      if((roots[i]-x)**2+(roots[i+2]-z)**2>16*16)continue
      const a=count*4,d=count*3
      anchors.array[a]=roots[i];anchors.array[a+1]=roots[i+1];anchors.array[a+2]=roots[i+2]
      anchors.array[a+3]=roots[i+3]+4
      rows.array[d]=dir[j];rows.array[d+1]=dir[j+1];rows.array[d+2]=dir[j+2]
      count++
    }
    geo.instanceCount=count
    near.visible=count>0
    if(count){anchors.needsUpdate=true;rows.needsUpdate=true}
  }
  cropTiles12.add(sync)
  geo.addEventListener('dispose',()=>cropTiles12.delete(sync))
  sync()
  parent.add(near)
}

export const bend12=`
      float gap11=distance(cameraPosition,anchor11.xyz);
      float lift11=f11==3.?1.-smoothstep(81.,141.,gap11):1.-smoothstep(26.,62.,gap11);
      vec3 transformed=anchor11.xyz;
      vec2 delta12=anchor11.xz-walker12.xy;
      float reach12=dot(delta12,delta12);
      bool useNear=walker12.z>.5&&f11<2.5&&reach12<walker12.w*walker12.w;
      if(lift11>0.&&useNear==(anchor11.w>3.5)){
        float h11=f11==0.?2.26:f11==1.?1.84:f11==2.?.885:3.92;
        float w11=f11==3.?4.31:f11==2.?3.86:3.12;
        float join12=useNear?1.-smoothstep(.49,1.,reach12/(walker12.w*walker12.w)):0.;
        vec2 strip12=position.xz;
        if(useNear&&f11!=2.){
          // The clump gradually returns to two coarse crossing ribbons.
          float first12=step(abs(position.x-(uv.x-.5)),.00001);
          strip12=mix((uv.x-.5)*vec2(first12,1.-first12),strip12,join12);
        }
        transformed.xz+=vec2(dot(strip12,vec2(row11.x,-row11.y)),dot(strip12,row11.yx))*w11*lift11;
        float tip12=position.y;
        float height12=h11*lift11*shade11;
        if(f11==2.&&useNear){
          height12*=.955;
          shade11*=.78+.28*uv.y;
        }
        // Coherent travelling gusts shared by field crops and the trees.
        float gust12=sin(dot(anchor11.xz,vec2(.29,.13))-air12*1.63);
        float ripple12=sin(dot(anchor11.xz,vec2(1.74,-.86))-air12*3.68+shade11*4.);
        float flex12=f11==3.?.021:f11==2.?.137:.086;
        vec2 sway12=vec2(.43+.72*gust12+.31*ripple12,.23+.47*gust12-.21*ripple12)*flex12;
        vec2 lean12=vec2(0.);
        float crush12=0.;
        if(f11<2.5&&walker12.z>.5){
          if(area12.z>.5&&reach12<1600.){
            // Match the near ribbon to coarse, uncut clumps at distance.
            vec2 root12=mix(anchor11.xz,transformed.xz,join12);
            vec2 mask12=(root12-area12.xy)/64.;
            float edge12=max(abs(mask12.x-.5),abs(mask12.y-.5));
            vec4 tire12=textureLod(tread12,mask12,0.)*(1.-smoothstep(.43,.5,edge12));
            crush12=tire12.b;
            lean12=(2.*tire12.rg-tire12.bb)*.61;
            shade11*=1.-.19*crush12-.32*tire12.a;
          }
          if(useNear&&walker12.z<1.5&&reach12<36.){
            vec2 wake=wake12.xy-walker12.xy;
            vec2 rel=transformed.xz-walker12.xy;
            float l2=dot(wake,wake);
            float along=clamp(dot(rel,wake)/(l2+.00001),0.,1.);
            vec2 normal12=rel-wake*along;
            float push12=(1.-smoothstep(.14,1.09,length(normal12)))*(1.-.58*along)*wake12.z;
            vec2 away12=normal12*inversesqrt(dot(normal12,normal12)+.023);
            // Wheat gives way downward, tall stalks bow to the sides.
            vec2 wakeDir12=wake*inversesqrt(.5+l2);
            vec2 foot12=f11==2.?away12*.36-.45*wakeDir12:away12*.76-.12*wakeDir12;
            lean12+=push12*foot12*(1.-crush12);
            crush12=max(crush12,(f11==2.?.69:.18)*push12);
          }
        }
        transformed.xz+=height12*tip12*(lean12*(.55+.45*tip12)+sway12*(1.-crush12));
        transformed.y+=tip12*height12*(1.-.92*crush12-.23*dot(sway12,sway12))-.079;
      }
`
