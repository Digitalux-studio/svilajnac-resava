import * as T from 'three'
import {ground} from './layout.js'

// Svilajnac in local metres. Long loops follow the river banks. Over the
// streets the birds stay high above the pedestrians and roofs.
// x, z, heading, half-length, half-width, height, dip, flock size.
const flights=[
  [-701,-126,.515,24,3.8,5.6,3.1,4],   // Resava upstream of the bridge
  [-306,134,1.285,21,4.3,5.1,2.9,3],   // riverside by the bus terminal
  [-123,397,1.01,23,4.7,6.9,3.8,3],   // Gradski park, over the water
  [-341,355,-.57,23,12,13.9,4,4],     // Prirodnjački centar
  [138,538,.79,18,12,16.5,3.7,3],     // Park evropskog prijateljstva
  [567,144,-.44,25,16,16.1,2.5,4],    // Park Bojača
  [-53,112,1.74,27,12,19.4,3.2,3],    // Kriva čaršija
  [6,7,-.22,22,17,21.2,3.7,3],        // Mara Resavkinja
  [79,456,.35,24,16,18.1,2.8,3],      // Opština
  [-354,218,.11,19,9,15.9,3.1,3]      // pools
]
const {sin,cos,min,max,atan2,PI}=Math
const sat=n=>min(1,max(0,n))
const ease=t=>{t=sat(t);return t*t*(3-2*t)}

// Forward +Z, up +Y. Ring colours distinguish dark mantle, pale breast,
// russet throat and blue cap. Split outer rectrices form a forked tail.
function swallow(){
  const points=[],rgb=[],indices=[],wing=[]
  const tint=new T.Color()
  function add(x,y,z,c,w=0){
    points.push(x,y,z)
    tint.setHex(c)
    rgb.push(tint.r,tint.g,tint.b)
    wing.push(w)
    return wing.length-1
  }
  function strip(a,b,c,d){indices.push(a,b,c,c,b,d)}
  const rings=[
    [-.058,.004,.006,.006,0x192231,0xbfb8ae],
    [-.029,.001,.015,.011,0x202e40,0xe5dac7],
    [.011,0,.019,.018,0x233d52,0xfff4d9],
    [.034,.004,.016,.016,0x152434,0xe1c4aa],
    [.043,.008,.013,.013,0x121b2b,0x8e4025],
    [.055,.009,.013,.013,0x1b3045,0xb85834],
    [.065,.008,.007,.006,0x271f1d,0x863e2c],
    [.076,.008,.0005,.0004,0x1c1511,0x20191b]
  ]
  for(let i=0;i<rings.length;i++){
    const [z,y,rx,ry,top,belly]=rings[i]
    for(let k=0;k<8;k++){
      const a=k*PI/4
      const c=sin(a)<-.2?belly:(i===5&&k%4===0?0x08090e:top)
      add(rx*cos(a),y+ry*sin(a),z,c)
      if(i){
        const prev=(i-1)*8,next=(k+1)%8
        strip(prev+k,prev+next,prev+k+8,prev+next+8)
      }
    }
  }
  // Chord profile at the shoulder, elbow, wrist and swept primaries.
  const spans=[
    [.011,.007,.031,-.018,0x293847],
    [.039,.009,.041,-.024,0x314456],
    [.075,.006,.043,-.026,0x293a4c],
    [.111,.004,.024,-.039,0x2f3e4e],
    [.146,.002,-.003,-.049,0x242d39],
    [.167,.003,-.032,-.057,0x202a39],
    [.182,.006,-.064,-.0645,0x15212d]
  ]
  for(const side of [-1,1]){
    let last
    for(const [x,y,front,back,col] of spans){
      const i=add(side*x,y,front,col,side)
      add(side*x,y+(x>.16?.001:.005),(front+back)*.5,col,side)
      add(side*x,y-.001,back,0x1e2732,side)
      if(last!==undefined){
        strip(last,last+1,i,i+1)
        strip(last+1,last+2,i+1,i+2)
      }
      last=i
    }
    // Short, overlapping primary feathers break up the trailing edge.
    for(let j=0;j<5;j++){
      const x=.075+j*.016,z=-.025-.007*j
      const start=add(side*x,.002,z+.008,0x273341,side)
      add(side*(x+.017),.001,z+.004,0x374048,side)
      add(side*(x+.021),-.001,z-.011-j*.00075,0x161f2a,side)
      add(side*(x+.011),-.001,z-.010-j*.00075,0x212935,side)
      strip(start,start+1,start+3,start+2)
    }
    const eye=add(side*.0138,.011,.055,0x090b11)
    for(let n=0;n<6;n++){
      const a=2*PI*n/6
      add(side*.0122,.011+.0023*cos(a),.055+.0027*sin(a),n===0?0x616e78:0x05080c)
      indices.push(eye,eye+n+1,eye+1+(n+1)%6)
    }
    const tail=add(0,.004,-.043,0x202c42)
    add(.008*side,.005,-.038,0x182334)
    add(0,.003,-.072,0x343f53)
    add(.017*side,.003,-.079,0x253247)
    add(.029*side,.008,-.117,0x172231)
    strip(tail,tail+1,tail+2,tail+3)
    indices.push(tail+1,tail+3,tail+4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('wing',new T.Float32BufferAttribute(wing,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function plumage(){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  material.customProgramCacheKey=()=> 'resava-swallow-8'
  material.onBeforeCompile=shader=>{
    // The transform of each wrist is anchored at the end of its upper wing.
    // Normals follow the same rotations so highlights follow the stroke.
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float wing;
        attribute vec4 flight;
        vec2 rotatedWing(vec2 p, vec2 cs) {
          return vec2(cs.x*p.x-cs.y*p.y,cs.y*p.x+cs.x*p.y);
        }`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        if(wing!=0.){
          vec2 cs=mix(flight.xy,flight.zw,smoothstep(.06,.09,abs(position.x)));
          objectNormal.xy=rotatedWing(objectNormal.xy,vec2(cs.x,wing*cs.y));
        }`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        if(wing!=0.){
          float span=abs(position.x)-.011;
          vec2 arm=rotatedWing(vec2(min(span,.064),0.),flight.xy);
          vec2 wrist=rotatedWing(vec2(max(0.,span-.064),0.),flight.zw);
          transformed.x=wing*(.011+arm.x+wrist.x);
          transformed.y+=arm.y+wrist.y;
          transformed.z-=max(span-.064,0.)*(1.-flight.z)*.47;
        }`)
  }
  return material
}

// Use simulation time directly. An inactive flock resumes the same orbit
// after a drive or camera cut without replaying missed updates.
function sample(out,g,i,t){
  const start=g.phase+i*2.283
  const flow=t*(g.rate+i*.021)+start
  const a=flow+.16*sin(2*flow)+.061*sin(4*flow)+.042*sin(flow*2.65+start)
  const u=cos(a)*(g.rx-i*.73)+sin(2.31*flow+start)*.68
  const v=sin(a)*(g.rz-.13*i)+.21*sin(3*a+start)
  const y=g.y+i*.47+1.13*sin(.671*flow+start)-g.dip*sin(a)*sin(a)
  return out.set(g.x+g.c*u-g.s*v,y,g.z+g.s*u+g.c*v)
}

export function createSwifts(scene){
  const groups=flights.map(([x,z,a,rx,rz,h,dip,n],k)=>({
    x,z,y:ground(x,z)+h,c:cos(a),s:sin(a),rx,rz,dip,n,
    rate:(10.7+k%4*.36)/rx,phase:k*2.17+.43
  }))
  const capacity=groups.reduce((n,g)=>n+g.n,0)
  const geo=swallow(),poses=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  poses.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('flight',poses)
  const birds=new T.InstancedMesh(geo,plumage(),capacity)
  birds.name='Lastavice iznad Resave'
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  birds.frustumCulled=false // the active instances change with the viewer
  birds.visible=false
  birds.count=0
  scene.add(birds)
  const matrix=new T.Matrix4(),size=new T.Vector3(),up=new T.Vector3(0,1,0)
  const p=new T.Vector3(),before=p.clone(),after=p.clone(),fwd=p.clone()
  const right=p.clone(),top=p.clone(),acc=p.clone()
  const step=.08
  return function updateSwifts(time,playerPosition,quality=1){
    const level=max(0,min(2,quality|0))
    const range=75+level*23
    let count=0
    for(const g of groups){
      const x=playerPosition.x-g.x,z=playerPosition.z-g.z
      const d2=x*x+z*z
      if(d2>=range*range)continue
      const visibility=ease((range-Math.sqrt(d2))/21)
      if(visibility<.01)continue
      const amount=level===0?2:g.n
      for(let i=0;i<amount;i++){
        sample(p,g,i,time)
        sample(before,g,i,time-step)
        sample(after,g,i,time+step)
        fwd.subVectors(after,before).normalize()
        right.crossVectors(up,fwd).normalize()
        top.crossVectors(fwd,right)
        acc.addVectors(after,before).addScaledVector(p,-2)
        const bank=atan2(acc.dot(right),9.81*step*step)
        right.multiplyScalar(cos(bank)).addScaledVector(top,-sin(bank))
        top.crossVectors(fwd,right)
        const phase=g.phase+i*1.73
        const stroke=time*(39.5+.92*i)+phase
        const effort=ease((sin(time*2.44+phase)+.52*sin(time*.87+phase)+.41)*1.22)
        const inner=.086+effort*(.12+.66*cos(stroke))
        const wrist=.04+effort*(-.12+.91*cos(stroke-.74))
        poses.setXYZW(count,cos(inner),sin(inner),cos(wrist),sin(wrist))
        p.y+=.008*effort*sin(stroke)
        size.setScalar((.96+.038*i)*visibility)
        matrix.makeBasis(right,top,fwd).scale(size).setPosition(p)
        birds.setMatrixAt(count++,matrix)
      }
    }
    birds.visible=count>0
    birds.count=count
    if(!count)return
    // Only the local flock is live. Avoid uploading all ten flight paths.
    poses.clearUpdateRanges();poses.addUpdateRange(0,count*4)
    birds.instanceMatrix.clearUpdateRanges();birds.instanceMatrix.addUpdateRange(0,count*16)
    poses.needsUpdate=true
    birds.instanceMatrix.needsUpdate=true
  }
}
