// The silhouette is the union of projected limb capsules. Each body is one
// transparent quad, split into strips on stairs. The joints never compound
// opacity and all strips still share the crowd's single draw call.
import * as T from 'three'
import {ground} from './layout.js'
import {shared} from './graphics.js'
export const shadowColumns=13
const {min,max,hypot}=Math
const point=new T.Vector3(),world=new T.Matrix4()
const ceilingLight=new T.Vector3(-.08,.98,.17).normalize()
const axis=new Float32Array(44)
const soleOpacity=new Float32Array(4)
// The high edge of each stairMesh28 tread is covered by the next nosing.
const nosing=.0215
function level(s,d){
  return d>=s.run?s.n:min(s.n-1,max(0,Math.floor((d+nosing)/s.going)+1))
}
export function softShadows(scene,texture,columns,hero,indoors=false,stairs=false){
  const tex=texture.image.data
  const capacity=texture.image.height*(stairs?12:1),stride=stairs?4:2
  const index=new T.InstancedBufferAttribute(new Float32Array(capacity*stride),stride)
  index.setUsage(T.DynamicDrawUsage)
  const geometry=new T.PlaneGeometry(1,1)
  geometry.setAttribute('castRow',index)
  const parts='varying vec4 core, crown, thighL, calfL, thighR, calfR, armL, armR, palms, leftSole, rightSole, contact, dims; varying vec2 planeCoord; varying float figureScale;'
  const material=new T.ShaderMaterial({
    uniforms:{characters:{value:texture}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:parts+`
      uniform highp sampler2D characters;
      attribute ${stairs?'vec4':'vec2'} castRow;
      vec4 col(int n){
        return texelFetch(characters,ivec2(${columns-shadowColumns}+n,int(castRow.x)),0);
      }
      void main(){
        figureScale=castRow.y;
        core=col(0);crown=col(1);thighL=col(2);calfL=col(3);thighR=col(4);
        calfR=col(5);armL=col(6);armR=col(7);palms=col(8);
        leftSole=col(9);rightSole=col(10);contact=col(11);dims=col(12);
        planeCoord=position.xy*dims.xy;
        ${stairs?'planeCoord.y=planeCoord.y*castRow.z+castRow.w;':''}
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:parts+`
      float bone(vec2 a, vec2 b, float r, float t){
        vec2 d=planeCoord-a, ab=b-a;
        float u=clamp(dot(d,ab)/max(dot(ab,ab),.00001),0.,1.);
        return length(d-u*ab)-mix(r,t,u)*figureScale;
      }
      float leg(vec4 top, vec4 low){
        float f=bone(top.xy,top.zw,.092,.071);
        f=min(f,bone(top.zw,low.xy,.067,.046));
        return min(f,bone(low.xy,low.zw,.05,.055));
      }
      float arm(vec4 top, vec2 hand){
        return min(bone(top.xy,top.zw,.068,.053),bone(top.zw,hand,.057,.034));
      }
      float imprint(vec4 sole,vec2 weight){
        vec2 fix=vec2(1.,dims.w);
        vec2 p=(planeCoord-sole.xy)*fix,b=(sole.zw-sole.xy)*fix;
        float f=clamp(dot(p,b)/max(dot(b,b),.00001),0.,1.);
        float span=length(p-f*b)/figureScale;
        return mix(weight.x,weight.y,f)*(.35*(1.-smoothstep(.035,.092,span))+
          .14*(1.-smoothstep(.039,.164,span)));
      }
      void main(){
        float d=bone(core.xy,core.zw,.133,.145);
        d=min(d,bone(crown.xy,crown.zw,.061,figureScale<.88?.129:.102));
        d=min(d,bone(armL.xy,armR.xy,.083,.083));
        d=min(d,bone(thighL.xy,thighR.xy,.083,.083));
        d=min(d,leg(thighL,calfL));
        d=min(d,leg(thighR,calfR));
        d=min(d,arm(armL,palms.xy));
        d=min(d,arm(armR,palms.zw));
        float penumbra=.026+min(.045,fwidth(d));
        float shade=(1.-smoothstep(-penumbra,penumbra,d))*dims.z;
        float alpha=max(imprint(leftSole,contact.xy),imprint(rightSole,contact.zw));
        alpha+=shade*(1.-alpha);
        gl_FragColor=vec4(.044,.051,.084,alpha);
      }`
  })
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name=hero?'Senka igrača':'Senke prolaznika'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false
  scene.add(mesh)
  return {
    dispose(){
      mesh.removeFromParent()
      mesh.dispose();geometry.dispose();material.dispose()
    },
    start(){mesh.count=0;mesh.visible=false},
    emit(rig,pose,matrix,slot,row,quality){
      const room=indoors||slot.inside28,sun=room?ceilingLight:shared.sun.value
      const range=quality===0?6:quality===1?11:17
      if(slot.d>=range||slot.alpha<.04||slot.seated||slot.board>.57)return
      const horizon=hypot(sun.x,sun.z)
      const cast=horizon>=.02&&sun.y>.04
      const step=stairs&&slot.step28
      const dx=step?step.ux:cast?-sun.x/horizon:0,dz=step?step.uz:cast?-sun.z/horizon:1
      const slope=step?1:cast?min(1,max(.33,sun.y)):1,sunWeight=Math.sqrt(1-slope*slope)
      // Rotate the projection axes to follow the nosings without rotating
      // the ceiling light as the guest turns onto the other flight.
      const along=step?-(sun.x*dx+sun.z*dz)/sun.y:sunWeight
      const across=step?(sun.z*dx-sun.x*dz)/sun.y:0
      const {x,z}=slot
      const y=matrix.elements[13]-(slot.altitude||0)+(room?.004:hero?.042:.021)
      const p=rig.p
      // Coordinates on the plane normal to the incident light. Projecting
      // this plane onto the terrain gives longer shadows at sunset.
      let x0=10,x1=-10,z0=10,z1=-10
      function project(n,i,yOffset=0,zOffset=0,xOffset=0){
        point.copy(p[i]);point.x+=xOffset;point.y+=yOffset;point.z+=zOffset
        point.applyMatrix4(pose[i]).applyMatrix4(matrix)
        const elevation=n<18?point.y-y:0
        const u=(point.x-x)*dz-(point.z-z)*dx+elevation*across
        const v=((point.x-x)*dx+(point.z-z)*dz)*slope+elevation*along
        if(n>=18){
          const dh=step?step.base+level(step,step.d+v)*step.rise:0
          soleOpacity[n-18]=1-T.MathUtils.smoothstep(point.y-y-dh,.015,.218)
        }
        axis[n*2]=u;axis[n*2+1]=v
        x0=min(x0,u);x1=max(x1,u);z0=min(z0,v);z1=max(z1,v)
      }
      project(0,0,.027)
      project(1,2,.167,.044)
      project(2,3,0,.016);project(3,4,.041,.015)
      for(let side=0;side<2;side++){
        const n=4+4*side,i=8+side*7
        project(n,i);project(n+1,i+1);project(n+2,i+2,-.031)
        project(n+3,i+2,-rig.foot+.027,.154)
        project(12+2*side,i+3);project(13+2*side,i+4)
        point.copy(p[i+5]).sub(p[i+4]).multiplyScalar(.41)
        project(16+side,i+5,point.y,point.z,point.x)
        project(18+2*side,i+2,-rig.foot+.021,-.028)
        project(19+2*side,i+2,-rig.foot+.021,.154)
      }
      // At the middle guard the two runs ascend in opposite directions.
      // The landing shadow ends at the rail instead of spilling over it.
      if(step?.ledge===1)z0=max(z0,step.run-step.d+.202)
      if(step?.ledge===-1)z1=min(z1,-step.d-.202-nosing)
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5,w=x1-x0+.404,h=z1-z0+.404
      const at=(row*columns+columns-shadowColumns)*4
      for(let k=0;k<44;k+=2){tex[at+k]=axis[k]-cx;tex[at+k+1]=axis[k+1]-cz}
      const fade=slot.alpha*(1-T.MathUtils.smoothstep(slot.board||0,.23,.57))*
        (1-T.MathUtils.smoothstep(slot.d,.67*range,range))
      for(let k=0;k<4;k++)tex[at+44+k]=soleOpacity[k]*fade
      tex[at+48]=w;tex[at+49]=h
      tex[at+50]=room?.154:cast?fade*(.17+.168*T.MathUtils.smoothstep(sun.y,.11,.68)):0
      tex[at+51]=1/slope
      const tx=x+cx*dz+cz*dx/slope,tz=z-cx*dx+cz*dz/slope
      const a=w*dz,b=h*dx/slope,c=-w*dx,d=h*dz/slope
      if(step){
        const mid=step.d+cz,lo=mid-h*.5,hi=mid+h*.5
        const first=level(step,lo),last=level(step,hi),center=level(step,step.d)
        for(let k=first-1;k<=last;k++){
          if(k===center)continue
          const i=k<first?center:k
          const left=max(lo,i===0?lo:i===step.n?step.run:(i-1)*step.going-nosing)
          const right=min(hi,i===step.n?hi:i===step.n-1?step.run:i*step.going-nosing)
          const span=right-left,delta=(left+right)*.5-mid
          // Ignore sub-centimetre slivers at the ends of the penumbra.
          if(span<.008||mesh.count>=capacity)continue
          world.set(a,span*dx,0,tx+delta*dx,0,0,1,y+step.base+i*step.rise,
                    c,span*dz,0,tz+delta*dz,0,0,0,1)
          mesh.setMatrixAt(mesh.count,world)
          index.setXYZW(mesh.count++,row,matrix.elements[5],span/h,delta)
        }
        return
      }
      const ty=room?y:y+ground(tx,tz)-ground(x,z)
      const sx=room?0:ground(tx+a*.5,tz+c*.5)-ground(tx-a*.5,tz-c*.5)
      const sz=room?0:ground(tx+b*.5,tz+d*.5)-ground(tx-b*.5,tz-d*.5)
      world.set(a,b,0,tx,sx,sz,1,ty,c,d,0,tz,0,0,0,1)
      const n=mesh.count++
      mesh.setMatrixAt(n,world)
      if(stairs)index.setXYZW(n,row,matrix.elements[5],1,0)
      else index.setXY(n,row,matrix.elements[5])
    },
    finish(){
      if(mesh.count){
        mesh.visible=true
        if(stairs){
          index.clearUpdateRanges();index.addUpdateRange(0,mesh.count*stride)
          mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
        }
        index.needsUpdate=true
        mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
}
