import * as T from 'three'

// Survey reference: OpenStreetMap ways 397316542–545. Projected into the
// same local AEQD frame as the rest of the city. The geometry is world-space.
const poolSites=[
  [-333.51,204.92,49.22,25.48,-.7452],
  [-339.245,238.25,21.44,11.94,-.708],
  [-367.45,210.98,9.32,9.07,-.772]
]
const {sin,cos,PI}=Math

// Reuse city LODs and wind rather than duplicating tree materials.
export function plantPoolGrounds(cell,ground){
  const [cx,cz,,,a]=poolSites[0]
  let seed=134379
  function plant(u,v,h,k=0,style){
    const x=cx+u*cos(a)+v*sin(a),z=cz+v*cos(a)-u*sin(a)
    cell(x,z).plants.push({x,z,y:ground(x,z),h,k,seed:seed++,style,screen:k<3})
  }
  for(let i=0;i<10;i++){
    const u=-29.1+i*5.97
    plant(u,-21.95+.48*sin(i*4),5.52+1.52*cos(i*3.7),i%4===0?1:0)
    plant(u+.9,-22.4,.91+.24*cos(i),3,i%3?'round':'burgundy-round')
    for(let j=0;j<3;j++)plant(u-1+j*.65,-21.19+.3*cos(j),.29+.12*sin(i*2+j),4)
  }
  for(let i=0;i<7;i++){
    const v=-20.3+i*5.31
    plant(34.85+.63*cos(i),v,8.28+2.24*sin(i),i===1||i===4?1:0)
    plant(34.03,v+1.59,1.51+.32*cos(i),3)
  }
  for(let u of [-28,-20,-12,5,15,26]){
    plant(u,43.39+1.18*cos(u),6.69+1.26*sin(u))
    plant(u+1.57,42.42,1.3,3,'round')
    plant(u+2.16,42,.34,4)
  }
  for(let v of [21,26,31]){
    plant(-35.32,v,5.36+.76*sin(v),0,'round')
    plant(-34.37,v+1.32,1.14,3,'burgundy-round')
  }
}

function outdoorTiles(){
  // Offset rows of pale pavers, warm aggregate and darkened seams.
  const n=256,pixels=new Uint8Array(n*n*4)
  let state=19487
  const noise=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const shade=Array.from({length:128},()=>186+noise()*28)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const row=y>>4,u=(x+(row%2)*16)%256
    const k=4*(x+n*y),a=u%32,b=y%16
    const tile=shade[(u>>5)+row*8]
    const stain=3*cos(x*.147+y*.196)+3*sin(y*.098)+2*sin(y*.098+x*.074)
    const color=tile+stain+noise()*8-(a===0||b===0?48:a===31||b===15?10:0)
    pixels[k]=color
    pixels[k+1]=color-6
    pixels[k+2]=color-14
    pixels[k+3]=255
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

function waterMaterial(clock){
  // A shallow optical layer. Refraction moves the tile grid, lane ends and
  // caustics together while the environment reflects about the perturbed normal.
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.125,metalness:.12,envMapIntensity:1.35})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uPoolT=clock
    shader.vertexShader='varying vec2 vPoolUV;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPoolUV=uv;')
    shader.fragmentShader='varying vec2 vPoolUV;uniform float uPoolT;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvP=vPoolUV;
        float tP=uPoolT;
        bool lapPool=uvP.x<35.;
        vec2 qP=mat2(.8,.6,-.6,.8)*uvP;
        vec2 waveA=sin(uvP*vec2(5.3,8.1)+1.25*sin(qP.yx*4.+tP*.72)+tP*vec2(.68,-1.1));
        vec2 waveB=sin(qP*vec2(10.5,6.)+sin(uvP.yx*7.7+tP*.55)+tP*vec2(-.92,.71));
        vec2 waveC=cos(qP.yx*12.+2.*waveB+uvP.yx*.5-tP);
        vec2 ripples=.52*waveA+.34*waveB+.14*waveC;
        if(uvP.x>145.){
          vec2 impact=uvP-vec2(160.,-2.315);
          impact.x-=2.7*clamp(floor(impact.x/2.7+.5),-1.,1.);
          float radius=length(impact);
          ripples+=impact/(radius+.02)*sin(24.*radius-5.*tP)*exp(-1.25*radius);
          diffuseColor.rgb+=vec3(.5,.7,.72)*exp(-7.*radius)*(.8+.25*waveA.x);
        }
        vec2 tilePos=(uvP+ripples*.065)*5.;
        vec2 tileSeam=abs(fract(tilePos)-.5);
        float aa=min(.49,max(fwidth(tilePos).x,fwidth(tilePos).y));
        float grout=smoothstep(.485-aa*.6,.496+aa*.6,max(tileSeam.x,tileSeam.y));
        float fleck=1.-smoothstep(.015,.31,abs(waveA.x+.63*waveB.x-.62*waveC.y));
        float lightLine=1.-smoothstep(.015,.23,abs(waveA.y-.6*waveB.y+.79*waveC.x));
        float caustic=(fleck+lightLine)*(.42+.09*waveB.y)*(1.-aa);
        if(lapPool){
          vec2 pP=abs(uvP+ripples*.093);
          float lineP=abs(mod(pP.y,3.185)-1.5925);
          float fadeP=min(.4,fwidth(pP.y)*.85+.014);
          float swimLine=1.-smoothstep(.125-fadeP,.125+fadeP,lineP);
          float capP=1.-smoothstep(.115-fadeP,.115+fadeP,abs(pP.x-22.65));
          swimLine=max(swimLine*(1.-smoothstep(22.54,22.76,pP.x)),
            capP*(1.-smoothstep(.43,.51,lineP)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.14,.21,.35),swimLine*.95);
          diffuseColor.rgb*=.74+.26*smoothstep(0.,1.38,min(24.62-pP.x,12.75-pP.y));
        }
        diffuseColor.rgb*=1.+caustic+.12*waveA.x-.105*grout;
        if(lapPool){
          // Reflect the two poolside windbreaks in the local water frame.
          // An analytic intersection replaces an off-screen reflection pass.
          vec3 rayP=normalize(vViewPosition)*mat3(viewMatrix);
          vec2 away=mat2(.73494,-.67813,.67813,.73494)*(-rayP.xz)+.04*ripples;
          float screenX=(33.03-uvP.x)/max(.001,away.x);
          float screenZ=(24.5+uvP.y)/max(.001,-away.y);
          float hit=min(screenX,screenZ);
          vec2 edge=uvP+hit*away;
          float mirror=(1.-smoothstep(1.36,2.21,hit*(rayP.y+.035*ripples.y)))
            *smoothstep(-33.,-32.,edge.x)*(1.-smoothstep(14.,15.,edge.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.119,.091),mirror*.48);
        }
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+mat3(viewMatrix)*vec3(ripples.x,0.,ripples.y)*.075);
      `).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.17+.11*ripples.x;')
  }
  return mat
}

export function createPools(){
  const root=new T.Group()
  root.name='Gradski bazeni i Hala sportova'
  const clock={value:0}
  root.userData.update=time=>{clock.value=time}
  const batches=[]
  function material(name,mat,shadow=true){
    const b={name,mat,shadow,p:[],color:[],uv:[],ind:[]}
    batches.push(b)
    return b
  }
  const paint=material('Arhitektura i oprema',new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.035,side:T.DoubleSide}))
  const metal=material('Staklo i metal',new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.56,envMapIntensity:1.27,side:T.DoubleSide}))
  const stone=material('Plato',new T.MeshStandardMaterial({map:outdoorTiles(),vertexColors:true,roughness:.74}),false)
  const water=material('Bazeni',waterMaterial(clock),false)
  const colors=new Map()
  function rgb(hex){
    if(!colors.has(hex))colors.set(hex,new T.Color(hex))
    return colors.get(hex)
  }
  // Accumulate directly into indexed material batches. No temporary submeshes.
  let ox=0,oz=0,ca=1,sa=0
  function local(x,z,a,build){
    const ox0=ox,oz0=oz,c=ca,s=sa
    ox+=c*x+s*z
    oz+=c*z-s*x
    ca=c*cos(a)-s*sin(a)
    sa=s*cos(a)+c*sin(a)
    build()
    ox=ox0;oz=oz0;ca=c;sa=s
  }
  function face(b,tint,p,q,r,s){
    const start=b.p.length/3,col=rgb(tint)
    for(const [x,y,z] of s?[p,q,r,s]:[p,q,r]){
      b.p.push(ox+ca*x+sa*z,y,oz+ca*z-sa*x)
      b.color.push(col.r,col.g,col.b)
      if(b===stone){
        const u=b.p[b.p.length-3]-poolSites[0][0],v=b.p[b.p.length-1]-poolSites[0][1]
        b.uv.push((.73494*u+.67813*v)*.42,(-.67813*u+.73494*v)*.42)
      }
      else if(b===water)b.uv.push(x+(tint===0x1895c7?0:tint===0x36bdd0?80:160),z)
    }
    b.ind.push(start,start+1,start+2)
    if(s)b.ind.push(start,start+2,start+3)
  }
  function slab(b,col,x,z,w,d,y){
    const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2
    face(b,col,[l,y,f],[r,y,f],[r,y,n],[l,y,n])
  }
  function box(col,x,y,z,w,h,d,b=paint){
    const l=x-w/2,r=x+w/2,bot=y-h/2,top=y+h/2,n=z-d/2,f=z+d/2
    const a=[l,bot,f],c=[r,bot,f],e=[r,bot,n],g=[l,bot,n]
    const j=[l,top,f],k=[r,top,f],m=[r,top,n],u=[l,top,n]
    face(b,col,a,c,k,j);face(b,col,c,e,m,k);face(b,col,e,g,u,m);face(b,col,g,a,j,u)
    face(b,col,j,k,m,u)
    if(bot>.065)face(b,col,a,g,e,c)
  }
  function rail(col,p,q,r,b=metal,n=5){
    const a=new T.Vector3(...p),end=new T.Vector3(...q),axis=end.clone().sub(a).normalize()
    const h=new T.Vector3().crossVectors(axis,Math.abs(axis.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize()
    const up=new T.Vector3().crossVectors(axis,h)
    let prevA,prevB
    for(let i=0;i<=n;i++){
      const ang=2*PI*i/n
      const v=h.clone().multiplyScalar(r*cos(ang)).addScaledVector(up,r*sin(ang))
      const u0=a.clone().add(v).toArray(),u1=end.clone().add(v).toArray()
      if(i)face(b,col,prevA,u0,u1,prevB)
      prevA=u0;prevB=u1
    }
  }
  const ivory=0xf6f5e9,alum=0xcad1cd,iron=0x4c5861,ink=0x233844
  function ladder(x,z,side){
    local(x,z,side<0?PI:0,()=>{
      for(let u of [-.295,.295]){
        let pt=[u,.125,-.32]
        for(let i=0;i<=6;i++){
          const a=PI*(1-i/6),next=[u,.68+.4*sin(a),.12+.44*cos(a)]
          rail(0xe1edf0,pt,next,.028,metal,5)
          pt=next
        }
        rail(alum,pt,[u,.22,.56],.028)
      }
      box(0xd1e3eb,0,.196,-.305,.6,.034,.07,metal)
    })
  }
  // Deck drain and fitted coping at the lap pool. The smaller splash
  // pool, unlike the lap pool, has a raised blue ceramic surround.
  function pool(index,w,d){
    const W=w/2,D=d/2
    const surface=[0x1895c7,0x36bdd0,0x60ccdc][index]
    slab(water,surface,0,0,w+.015,d+.015,index===2?.289:.137)
    for(let i=0;i<4;i++){
      const dist=i%2?W:D,len=i%2?d:w
      local(sin(i*PI/2)*dist,cos(i*PI/2)*dist,i*PI/2,()=>{
        const width=len+(i%2?0:1.22)
        if(index===2){
          box(0x1a87af,0,.227,.304,width,.236,.606)
          box(0x78d3e9,0,.36,.295,width,.058,.63)
          box(0x0c609c,0,.293,.61,width,.054,.018)
          for(let j=1;j<Math.round(width/.28);j++){
            slab(paint,0x529ab3,width*(j/Math.round(width/.28)-.5),.295,.009,.627,.391)
          }
        }else{
          box(0x528db1,0,.142,.303,width,.046,.608)
          // Contiguous strips share edges instead of stacking coplanar
          // decals. This keeps the narrow grating stable in aerial views.
          const strip=(col,a,b)=>slab(paint,col,0,(a+b)*.5,width,b-a,.167)
          strip(ivory,0,.229)
          for(let j=0;j<7;j++){
            const u=.229+j*.039
            strip(0xb3bdb9,u,u+.009)
            strip(ivory,u+.009,u+.039)
          }
          strip(ivory,.502,.568)
          strip(0x7fa0ae,.568,.585)
          strip(ivory,.585,.61)
        }
      })
    }
    if(index===0){
      for(let side of [-1,1])for(let x of [-20,0,20])ladder(x,D*side,side)
      for(let i=0;i<8;i++){
        const z=(i-3.5)*d/8
        box(0x93a6b1,-W-.42,.185,z,.48,.055,.45,metal)
        rail(alum,[-W-.42,.2,z],[-W-.27,.708,z],.106,metal,8)
        box(ivory,-W-.32,.729,z,.65,.083,.605)
        slab(paint,0x549fca,-W-.32,z,.62,.565,.772)
        for(let s of [-.207,.207])rail(alum,[-W-.16,.7,z+s],[-W-.065,.444,z+s],.023)
        rail(alum,[-W-.065,.444,z-.207],[-W-.065,.444,z+.207],.023)
      }
    }else if(index===1){
      ladder(-W*.64,D,1)
      ladder(W*.52,-D,-1)
    }else{
      // Three spouts, with impact points shared with the ripple shader.
      for(let x of [-2.7,0,2.7]){
        rail(alum,[x,.38,-D-.32],[x,1.22,-D-.32],.061,metal,8)
        rail(alum,[x,1.22,-D-.32],[x,1.31,-D+.16],.064,metal,8)
        const arc=t=>[x,1.31+.38*t-1.42*t*t,-D+.16+2.06*t]
        for(let i=0;i<9;i++)rail(i%3===0?0xb4e5e9:0xd2f2f0,arc(i/9),arc((i+1)/9),.041+i*.002,paint,4)
        for(let i=0;i<18;i++){
          const u=x+.174*cos(i*2.4),v=-2.315+.17*sin(i*2.4)
          face(paint,ivory,[u-.045,.293,v],[u+.058,.293,v],[u+.064*cos(i),.352+.052*sin(i*3),v+.032])
        }
      }
    }
  }
  poolSites.forEach(([x,z,w,d,a],i)=>local(x,z,a,()=>pool(i,w,d)))
  // Static furniture uses the two architecture batches, including the
  // folded cloth. A light contact stain stays when shadows are disabled.
  function stain(x,z,w,d){
    const corner=(i,s)=>[x+(i===1||i===2?1:-1)*w*s,.133,z+(i<2?1:-1)*d*s]
    slab(stone,0xbdbdb6,x,z,w*.69,d*.69,.133)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(stone,0xbdbdb6,corner(i,.345),corner(i,.59),corner(j,.59),corner(j,.345))
      const light=rgb(0xf9fafa)
      for(const k of [stone.color.length-9,stone.color.length-6])light.toArray(stone.color,k)
    }
  }
  function lounger(x,z,a,i){
    local(x,z,a,()=>{
      const h=.136,y=.433,H=i%4===0?.56:.36
      stain(0,-.116,.72,1.74)
      for(let u of [-.295,.295]){
        for(let v of [-.56,.56]){
          face(paint,ivory,[u,h,v],[u,h,v+.068],[u,y,v*.69+.069],[u,y,v*.69])
        }
        face(paint,0xcdd1c8,[u,y,-.59],[u,y,.71],[u,y-.058,.72],[u,y-.058,-.59])
      }
      slab(paint,ivory,0,.06,.69,1.32,y)
      face(paint,ivory,[-.345,y,.72],[.345,y,.72],[.345,y-.09,.72],[-.345,y-.09,.72])
      const back=(x,t,offset=0)=>[x,y+H*t+offset,-.595-.57*t+offset]
      face(paint,ivory,back(-.346,0),back(.346,0),back(.346,1),back(-.346,1))
      for(let u of [-.32,.32])face(paint,0xcdd1c8,back(u,0),back(u,1),back(u,1,-.048),back(u,0,-.048))
      if(i%7===2||i%11===3){
        const towel=[0xeba153,0x27a6ae,0x4780b7,0xa94c4a,0x149791,0x286691][i%6]
        slab(paint,towel,0,.08,.51,1.14,y+.004)
        for(let z of [.38,.445])slab(paint,ivory,0,z,.51,.025,y+.008)
      }
      for(let j=0;j<6;j++){
        const t=.18+.14*j
        face(paint,0x9fa8a3,back(-.25,t,.003),back(.25,t,.003),back(.25,t+.018,.003),back(-.25,t+.018,.003))
      }
    })
  }
  function sunshade(x,z,tint,r=1.42){
    local(x,z,-.12,()=>{
      box(0xc4c6bd,0,.15,0,.48,.16,.48)
      rail(alum,[0,.21,0],[0,2.91,0],.042,metal,7)
      const tip=[0,2.855,0],n=10
      const ring=(i,size,y)=>[r*size*sin(i*2*PI/n),y,r*size*cos(i*2*PI/n)]
      for(let i=0;i<n;i++){
        const c=i%2?tint:rgb(tint).clone().multiplyScalar(.855).getHex()
        const a=ring(i,.36,2.71),b=ring(i+1,.36,2.71),u=ring(i,1,2.34),v=ring(i+1,1,2.34)
        face(paint,c,tip,a,b)
        face(paint,c,a,u,v,b)
        face(paint,tint,u,ring(i,1,2.22),ring(i+1,1,2.22),v)
        face(paint,0xf1f5ef,ring(i,1.001,2.22),ring(i,1.001,2.19),ring(i+1,1.001,2.19),ring(i+1,1.001,2.22))
        if(i%2===0)rail(0xf0eadd,[0,2.31,0],ring(i,.89,2.37),.009,paint,4)
      }
    })
  }
  function bench(x,z,a){
    local(x,z,a,()=>{
      for(let u of [-.69,.69]){
        rail(alum,[u,.04,.23],[u,.56,-.035],.042)
        rail(alum,[u,.04,-.23],[u,.995,-.23],.042)
        box(alum,u,.455,0,.051,.05,.5,metal)
      }
      for(let j=0;j<3;j++)box(0xe4e7de,0,.516,-.138+.138*j,1.89,.05,.125)
      for(let h of [.766,.943])box(0xe7e5de,0,h,-.175,1.89,.14,.048)
    })
  }
  function lamp(x,z){
    local(x,z,.38,()=>{
      box(iron,0,.36,0,.15,.6,.15,metal)
      rail(0x475860,[0,.45,0],[0,3.86,0],.048,metal,7)
      rail(iron,[-.33,3.44,0],[.33,3.44,0],.039)
      for(let x of [-.33,.33]){
        rail(iron,[x,3.44,0],[x,3.57,0],.06)
        const pt=(i,j)=>[x+.17*cos(i*PI/3)*sin(PI*j/5),3.73+.19*cos(PI*j/5),.17*sin(i*PI/3)*sin(PI*j/5)]
        for(let i=0;i<6;i++)for(let j=0;j<5;j++){
          const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1)
          if(j===0)face(paint,ivory,a,c,d)
          else if(j===4)face(paint,ivory,a,b,c)
          else face(paint,ivory,a,b,c,d)
        }
      }
    })
  }
  function canopy(x,z){
    local(x,z,PI/2,()=>{
      stain(0,0,2.66,2.82)
      box(0xe5e6dd,0,.38,0,2.22,.36,1.85)
      box(0xfffef3,0,.628,0,2.196,.134,1.83)
      for(const s of [-1,1]){
        box(0xeff0ed,.55*s,.756,-.65,.91,.125,.39)
        for(const f of [-1,1]){
          const u=1.31*s,v=1.31*f
          box(ivory,u,1.32,v,.068,2.4,.068)
          for(let j=0;j<5;j++){
            const a=(j-2)*.166,b=a+.166
            const cloth=(q,h,t)=>[u-s*(q+.333)*t,h,v-f*(.095+.035*sin(q*20))]
            const col=j%2?0xf3ede1:0xddd9cc
            face(paint,col,cloth(a,2.5,1),cloth(a,1.23,.15),cloth(b,1.23,.15),cloth(b,2.5,1))
            face(paint,col,cloth(a,1.23,.15),cloth(a,.19,.6),cloth(b,.19,.6),cloth(b,1.23,.15))
          }
        }
      }
      for(let i=0;i<4;i++)local(0,0,i*PI/2,()=>{
        face(paint,ivory,[-1.43,2.54,1.43],[1.43,2.54,1.43],[0,2.99,0])
        face(paint,0xeee8dc,[-1.43,2.54,1.43],[1.43,2.54,1.43],[1.43,2.37,1.43],[-1.43,2.37,1.43])
      })
    })
  }
  function cafeTable(x,z,i){
    local(x,z,i*.47,()=>{
      stain(0,0,1.02,1.02)
      rail(iron,[0,.14,0],[0,.874,0],.046)
      for(let j=0;j<12;j++){
        const p=a=>[.474*cos(PI*a/6),.881,.474*sin(PI*a/6)]
        face(paint,ivory,[0,.881,0],p(j),p(j+1))
      }
      for(let j=0;j<4;j++)local(0,0,j*PI/2,()=>{
        const c=[0x36a4b1,0xebad37,0xcc4841,0x525456,ivory][(j+3*i)%5]
        for(let side of [-.178,.178]){
          rail(iron,[side,.13,.96],[side,1.01,.96],.017,metal,3)
          rail(iron,[side,.13,.55],[side,.565,.55],.017,metal,3)
        }
        slab(paint,c,0,.757,.41,.412,.579)
        for(let y of [.739,.865])face(paint,c,[-.213,y,.943],[.213,y,.943],[.213,y+.11,.943],[-.213,y+.11,.943])
      })
    })
  }
  function windScreen(x,z,a,len){
    local(x,z,a,()=>{
      const n=Math.ceil(len/2.53)
      for(let i=0;i<=n;i++){
        const u=len*(i/n-.5),v=u+len/n
        box(0x405849,u,.91,0,.064,2.57,.064,metal)
        if(i<n){
          const green=[0x337155,0x326e51,0x3a7756,0x376f52][i%4]
          if(len<50&&(i===4||i===10)){
            for(let j=0;j<=11;j++){
              const p=u+(v-u)*j/11
              box(0x86928b,p,.981,0,.028,2.191,.037,metal)
            }
            for(let h of [.16,1.13,2.031])box(alum,(u+v)*.5,h,0,v-u,.043,.042,metal)
            continue
          }
          face(paint,green,[u,-.3,0],[v,-.3,0],[v,2.073,0],[u,2.073,0])
          face(paint,0x285740,[u,.094,.007],[v,.094,.007],[v,.246,.007],[u,.246,.007])
        }
      }
      box(0x365442,0,2.094,0,len,.045,.048,metal)
    })
  }
  local(poolSites[0][0],poolSites[0][1],poolSites[0][4],()=>{
    // One continuous deck: the three basins retain their original angles.
    // Cut the three holes into the pavers to prevent water/deck flicker in
    // elevated or long shots. Extend each skirt down to the underlying DEM.
    const border=[[-33,-18.4],[32.5,-18.4],[32.5,39.4],[-33,39.4],
      [-33,10],[-41,10],[-41,-18.4]].map(([u,v])=>new T.Vector2(u,v))
    const apertures=poolSites.map(([cx,cz,w,d,a])=>{
      const t=a-poolSites[0][4]
      const x=cx-ox,z=cz-oz
      return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>{
        const u=i*w/2,v=j*d/2
        return new T.Vector2(ca*x-sa*z+u*cos(t)+v*sin(t),sa*x+ca*z-u*sin(t)+v*cos(t))
      })
    })
    const points=border.concat(...apertures).map(p=>[p.x,.126,p.y])
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(border,apertures)){
      face(stone,0xf9fafa,points[a],points[c],points[b])
    }
    for(let i=0;i<border.length;i++){
      const a=points[i],b=points[(i+1)%border.length]
      face(paint,0xaea69b,a,b,[b[0],-.44,b[2]],[a[0],-.44,a[2]])
    }
    for(let i=0;i<46;i++){
      const x=(i-22.5)*1.02
      lounger(x,-16.23+.059*cos(i*7),.053*sin(i*2.1),i)
    }
    for(let j=0;j<5;j++)canopy(-35.79,6.46-j*3.41)
    for(let i=0;i<8;i++)cafeTable(-33.36-3.18*(i%2),-9.34-2.391*Math.floor(i/2),i)
    sunshade(-38.961,-11.647,ivory,2.05)
    sunshade(-38.961,-16.32,0xd6d1be,2.05)
    windScreen(0,-24.5,0,66)
    windScreen(33.03,-4.65,-PI/2,39.7)
    windScreen(33.03,28.99,-PI/2,21.04)
    for(let z of [-10.57,-8.72,-6.87,-5.02,5.02,6.87,8.72,10.57]){
      lounger(30.21,z,-PI/2,Math.abs(Math.round(z*4)))
      lounger(30.21,z+.836,-PI/2+.024,Math.abs(Math.round(z*3)))
    }
    for(let x of [-27.41,-24.87,-19.59,-16.99,-13.14]){
      lounger(x,37.476,PI+.025,Math.abs(Math.round(x)))
      lounger(x+1.01,37.456,PI-.04,Math.abs(Math.round(x*2)))
    }
    // Personal effects on the deck and the starting blocks.
    for(let [x,y,z,col] of [[-24.93,.772,-1.59,0xbc3638],[-24.93,.772,7.92,0x297699],
      [-25.661,.126,4.795,0xb83634],[-24.947,.126,36.27,0xc9d9dd],[-38.154,1.237,14,0x58ae98]]){
      rail(col,[x,y,z],[x,y+.223,z],.041,paint,7)
      rail(ivory,[x,y+.223,z],[x,y+.251,z],.029,paint,7)
      box(col,x,y+.259,z,.036,.019,.036)
    }
    for(let [x,z,r,tint] of [[-28,29.86,.316,0xf39a32],[-27.71,28.97,.382,0x259aba],[-13.8,26,.38,0xe08488]]){
      const pt=i=>[x+r*cos(i*PI/8),.225,z+r*sin(i*PI/8)]
      for(let i=0;i<16;i++)rail(i%4?tint:ivory,pt(i),pt(i+1),.104,paint,5)
    }
    for(let x of [-10.51,-29.164]){
      sunshade(x,24.63,x< -20?ivory:0x487aa5,1.61)
      cafeTable(x,26.317,4)
    }
    sunshade(29.84,0,0x853594,1.38)
    for(let x of [-29.31,30.43]){
      for(let z of [-14.26,16.56,35.22]){
        box(0xdfb230,x,.566,z,.48,.86,.48)
        box(0x796631,x,1.009,z,.504,.064,.504)
        slab(paint,0x4c452d,x,z,.363,.35,1.046)
      }
    }
    for(let x of [-23.39,-17.8,-11.4,12.75,19.4]){
      lounger(x-.57,16.34,PI+.055,Math.abs(Math.round(x)))
      lounger(x+.52,16.15,PI-.04,Math.abs(Math.round(x))+1)
    }
    for(let x of [-28,-8,5,26])lamp(x,18.34)
    for(let x of [-15,-7,5,15.92])bench(x,17.19,PI)
    slab(stone,0xe9eae7,-4.1,46.54,5.05,15.42,.062)
    slab(stone,0xe9eae7,-39.93,36.42,14.78,3.1,.059)
    for(let i=0;i<17;i++)lounger(9+i*1.14,36.75-.04*i,PI+.04,i+6)
    for(let x of [-24.65,-20.65,-16.65,-12.65])sunshade(x,35.6,x< -18?0x2f829b:ivory,1.385)
  })

  // Stroke lettering is drawn into the same batch as the facade. It does
  // not depend on an installed font, browser canvas or a texture loader.
  const glyph={
    'Х':['0,0 1,1','0,1 1,0'],'А':['0,0 .5,1 1,0','.2,.4 .8,.4'],
    'Л':['0,0 .22,1 1,1 1,0'],'С':['0.97,0.87 0.76,1 0.23,1 0,0.78 0,0.22 0.23,0 0.76,0 0.97,0.13'],
    'П':['0,0 0,1 1,1 1,0'],'Р':['0,0 0,1 .75,1 1,.85 1,.62 .78,.48 0,.48'],
    'О':['.23,0 0,.21 0,.79 .23,1 .77,1 1,.79 1,.21 .77,0 .23,0'],
    'Т':['0,1 1,1','.5,1 .5,0'],'В':['0,0 0,1 .75,1 .95,.85 .95,.68 .74,.53 0,.53','.74,.53 1,.37 1,.16 .75,0 0,0'],
    'И':['0,1 0,0 1,1 1,0'],'Ј':['1,1 1,.2 .8,0 .22,0 0,.18'],
    'Н':['0,1 0,0','1,1 1,0','0,.53 1,.53'],'Ц':['0,1 0,0 1,0 1,1','1,0 1.14,0 1.14,-.19']
  }
  function sign(text,height,y,z,col){
    const step=height*.89
    for(let i=0;i<text.length;i++)for(const stroke of glyph[text[i]]||[]){
      let prior
      for(const point of stroke.split(' ')){
        const [u,v]=point.split(',').map(Number)
        const x=(i-(text.length-1)/2)*step+height*.625*(u-.5),h=y+height*(v-.5)
        if(prior){
          const [a,b]=prior,dx=x-a,dy=h-b,scale=height*.066/Math.hypot(dx,dy)
          const X=dx*scale,Y=dy*scale
          face(paint,col,[a+Y-X*.4,b-X-Y*.4,z],[x+Y+X*.4,h-X+Y*.4,z],
            [x-Y+X*.4,h+X+Y*.4,z],[a-Y-X*.4,b+X-Y*.4,z])
        }
        prior=[x,h]
      }
    }
  }
  const pane=[0x384d58,0x304451,0x537080,0x476271,0x354e58,0x435864]
  function band(x,y,z,w,h,n,seed){
    box(ink,x,y,z,w,h,.125)
    const low=y-h*.5+.059,high=y+h*.5-.059
    for(let j=0;j<n;j++){
      const u=x-w/2+w*j/n+.05,r=u+w/n-.096
      const color=pane[(seed+j*3)%pane.length]
      face(metal,color,[u,low,z+.068],[r,low,z+.068],[r,high,z+.068],[u,high,z+.068])
      face(paint,0xb8c5bf,[u-.032,low,z+.073],[u-.011,low,z+.073],[u-.011,high,z+.073],[u-.032,high,z+.073])
    }
  }
  function entry(x,z){
    band(x,1.64,z,6.84,3.15,6,3)
    box(alum,x,2.485,z+.11,6.84,.109,.11,metal)
    for(let d of [-1,1]){
      box(0xe4ded3,x+d*3.55,1.72,z+.07,.24,3.4,.26)
      for(let a of [1,-1])box(0xd6dfdd,x+d*1.09+a*.119,1.24,z+.146,.04,.83,.068,metal)
    }
    box(iron,x,3.21,z+.88,7.46,.21,2.25,metal)
    box(0xdee3db,x,3.36,z+.88,7.64,.155,2.39)
    box(0x775042,x,3.28,z+2.074,7.72,.17,.074)
    for(let t of [-3,3])rail(alum,[x+t,3.39,z+1.91],[x+t,4.41,z+.104],.032)
    for(let i=0;i<3;i++)box(0xc4c3b8,x,.044+i*.029,z+.715-i*.192,7.92-i*.275,.114,1.95-i*.384)
    slab(stone,0xeaeae7,x,z+4.23,8.1,5.5,.067)
  }
  for(const b of batches)b.lots27=[null,b.p.length]
  // The small synthetic house -10634 ran into the deck. Keep its original
  // footprint and turn its pool-facing side into a shaded service counter.
  local(poolSites[0][0],poolSites[0][1],poolSites[0][4],()=>{
    box(0xb2aea5,-35.675,-.155,14.48,5.35,.542,8.96)
    slab(stone,0xf9fafa,-35.675,14.48,5.35,8.96,.126)
    local(-41.255,13.85,PI/2-.014,()=>{
      box(0xe2dfd2,0,1.455,0,9.15,3.58,6.23)
      box(0x859393,0,.18,0,9.24,.49,6.3)
      box(0x7d817c,0,3.26,0,9.49,.16,6.55)
      box(0xd6d6c9,0,3.381,0,9.46,.095,6.53)
      box(iron,0,3.444,0,8.97,.064,6.041,metal)
      box(0xacc1bd,0,3.49,0,8.87,.043,5.96)
      for(const side of [-1,1]){
        local(side*4.574,0,side*PI/2,()=>{
          band(1.17,1.71,.02,2.331,1.15,3,2)
          box(ivory,1.17,1.097,.14,2.51,.078,.298)
          box(alum,-2.93,1.598,.047,.093,3.36,.08,metal)
        })
      }
      local(0,-3.117,PI,()=>{
        band(-1.845,1.87,.04,3.868,1.096,4,3)
        band(2.55,1.206,.039,1.41,2.339,2,1)
      })
      band(-3.27,1.327,3.155,1.54,2.414,2,2)
      band(1,1.912,3.176,5.476,1.381,4,3)
      box(0x9f7550,1,.659,3.227,5.54,1.03,.206)
      for(let i=0;i<33;i++){
        const u=-1.686+.168*i
        face(paint,0x724f3a,[u,.18,3.337],[u+.015,.18,3.337],[u+.015,1.179,3.337],[u,1.179,3.337])
      }
      box(0xe3ddd0,1,1.184,3.444,5.75,.107,.708)
      for(let i=0;i<12;i++){
        const u=-4.59+.765*i
        const cloth=i%2?0xf5eddb:0x5b8b93
        face(paint,cloth,[u,2.98,3.127],[u+.765,2.98,3.127],[u+.765,2.6,4.927],[u,2.6,4.927])
        face(paint,cloth,[u,2.6,4.927],[u+.765,2.6,4.927],[u+.765,2.41,4.927],[u,2.41,4.927])
      }
      for(let x of [-4.452,4.452])box(ivory,x,1.367,4.796,.071,2.538,.07)
    })
    cafeTable(-35,11.88,2)
    cafeTable(-35,15.05,3)
  })

  for(const b of batches)b.lots27.push(-10634,b.p.length)
  // Sports hall 397316542, near-flat metal roof with the 160 m² roof light.
  local(-393.45,248.93,-.712,()=>{
    const render=0xc8c6be,top=0xf1efe6,terracotta=0xb26a4e
    box(render,0,5.255,0,58.88,10.56,36.64)
    box(0x747779,0,.27,0,59.13,.58,36.82)
    box(0xebe9e0,0,10.5,0,59.52,.35,37.28)
    for(let side of [-1,1]){
      local(0,18.32*side,side<0?PI:0,()=>{
        box(0xb0afa9,0,7.08,.043,58.98,6.38,.122)
        band(0,7.18,.138,58.37,1.55,56,side+1)
        box(0x94a1a0,0,6.36,.178,58.75,.084,.202,metal)
        box(top,0,8.04,.139,58.69,.116,.274)
        for(let i=0;i<29;i++){
          const x=-29.05+i*2.075
          const wide=i%7===0
          box(wide?0xe2ded2:0x986441,x,5.33,.164,wide?.338:.159,9.92,.293)
          if(!wide)box(0xb48053,x,5.27,.322,.128,9.85,.049)
          if(wide)rail(0x909796,[x+.207,.25,.28],[x+.207,10.37,.28],.077,metal,6)
        }
        for(let i=0;i<14;i++){
          const x=-26.975+i*4.15
          if(i===3||i===11||i===6||i===12){
            band(x+1.045,1.647,.068,1.69,2.935,2,i)
            box(top,x+1.045,3.224,.461,1.988,.153,1.052)
          }else if(i%3!==1){
            band(x-1.04,2.38,.054,1.7,1.06,2,i)
            band(x+1.04,2.38,.054,1.7,1.06,2,i+2)
          }else{
            box(0x707a7b,x-.985,1.31,.055,1.42,.94,.12,metal)
            for(let j=0;j<6;j++)box(0xb6b8ad,x-.985,1+j*.138,.166,1.476,.037,.103,metal)
          }
        }
        box(iron,0,10.67,.308,59.62,.131,.178,metal)
      })
      local(side*29.44,0,side*PI/2,()=>{
        // Road end and service end use related but distinct bays.
        const front=side<0
        box(top,0,5.3,.074,36.72,9.96,.162)
        for(let i=0;i<3;i++){
          const y=1.93+i*3.37
          band(0,y,.156,35.77,1.58,28,3+i)
          box(0xdddacf,0,y-.866,.251,35.98,.153,.385)
          box(0xe7e7dd,0,y+.874,.328,36.09,.198,.659)
        }
        for(let i=0;i<9;i++){
          const x=(i-4)*4.456
          box(i%4===0?terracotta:0xdbd9d1,x,5.31,.291,i%4===0?.469:.19,9.927,.33)
        }
        for(let s of [-1,1]){
          box(terracotta,s*6.596,1.925,.239,3.95,2.77,.338)
          for(let j=0;j<4;j++)box(0x8d5039,s*6.596,.93+.68*j,.416,3.95,.026,.02)
          box(alum,s*17.96,5.31,.376,.16,10.03,.094,metal)
        }
        box(0x929897,0,1.967,.312,8.232,3.65,.37)
        entry(0,.489)
        const width=front?13.18:11.39
        box(0x734534,0,5.201,.591,width+.131,1.702,.247)
        box(0x253945,0,5.201,.729,width,1.477,.054)
        if(front)sign('ХАЛА СПОРТОВА',.924,5.183,.773,ivory)
        else sign('СВИЛАЈНАЦ',.959,5.19,.773,ivory)
      })
    }
    for(let side of [-1,1]){
      const z=side*18.66
      face(metal,0x9caaad,[-29.77,10.74,z],[29.77,10.74,z],[29.77,11.625,0],[-29.77,11.625,0])
      for(let x of [-29.767,29.767])face(paint,0xe7e8dd,[x,10.61,z],[x,10.61,0],[x,11.625,0])
      for(let j=0;j<42;j++){
        const x=-29.31+j*1.43
        face(metal,0x677478,[x,10.765,z],[x+.043,10.765,z],[x+.043,11.653,0],[x,11.653,0])
      }
      for(let x of [-23.45,23.45]){
        box(0x646f70,x,11.263,side*8,3.1,.314,1.935,metal)
        box(0xb8bcb5,x,11.765,side*8,2.94,.889,1.775)
        for(let j=0;j<5;j++)box(0x6c7978,x,11.692,side*(7.276+j*.305),2.64,1.102,.097,metal)
      }
    }
    box(0x50595b,0,11.67,0,40.27,.48,4.18)
    for(let side of [-1,1]){
      const z=2.025*side
      face(metal,0xa3bac0,[-20,11.922,z],[20,11.922,z],[20,12.682,0],[-20,12.682,0])
      for(let x of [-20,20])face(paint,0x9ba6a3,[x,11.89,z],[x,11.89,0],[x,12.682,0])
      for(let j=0;j<=24;j++)rail(0x566569,[-20+j*40/24,11.945,z],[-20+j*40/24,12.697,0],.055,metal,4)
    }
    box(alum,0,12.696,0,40.12,.072,.147,metal)
  })

  for(let b of batches){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
    if(b.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    b.lots27.push(397316542,b.p.length);geo.userData.lots27=b.lots27
    geo.setIndex(b.ind)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,b.mat)
    mesh.name=b.name
    mesh.castShadow=b.shadow
    mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}
