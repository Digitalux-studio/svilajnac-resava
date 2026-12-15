// Small-scale garden details. The numbers are stable data.props indices,
// checked against the corresponding streets in yard19-check.cjs.
import {finish11 as F} from './yard11.js'
import {cue20,flowering20,plaster20} from './fence20.js'

const {sin,cos,PI,min,max,round}=Math
export const breezeBlock=new Set([6429,7211,6618,7214,7217,5541,6870])
export const forged=new Set([6201,6926,5950,5391,7219,6630,6946,7220,7191])
export const lowBrick=new Set([7194,6419])
const privet=new Set([6272,6692,6763,7215])
const rose=new Set([5767,6906])

// A planted pier has no exposed underside. Omit its top too when it
// terminates underneath a wider coping stone.
export function planted(b,x,y,w,h,d,colour,uv,lid=true){
  const l=x-w*.5,r=x+w*.5,u=y-h*.5,v=y+h*.5,z=d*.5
  const a=[l,u,z],c=[r,u,z],e=[r,v,z],g=[l,v,z]
  const A=[l,u,-z],C=[r,u,-z],E=[r,v,-z],G=[l,v,-z]
  b.face(a,c,e,g,colour,uv)
  b.face(C,A,G,E,colour,uv)
  b.face(A,a,g,G,colour,uv,.89)
  b.face(c,C,E,e,colour,uv,.91)
  if(lid)b.face(g,e,E,G,colour,uv)
}

// A foundation split into bay-sized segments avoids stretching a plank-
// length patch of weathering over the full width of a large lot.
export function footing(b,d,w,h,bays,seed,plaster,cap){
  const brick=lowBrick.has(seed),stone=seed===6926
  const tint=brick?0xd58b6a:stone?0xdad5c5:plaster20(seed,plaster,true)
  // Short courses have their own aspect ratio. The tall stone swatch
  // belongs on the jambs, where the blocks keep their proportions.
  const uv=brick||stone?F.sill:F.cement
  const step=w/bays,bottom=-.092,top=h-.018,front=.097
  for(let i=0;i<bays;i++){
    const x=step*(i+.5)-w*.5
    b.front(x,(bottom+top)/2,front,step,top-bottom,tint,uv)
    if(d===2)b.front(x,(bottom+top)/2,-front,step,top-bottom,tint,uv)
  }
  if(d===1)b.front(0,(bottom+top)/2,-front,w,top-bottom,tint,uv)
  // A shared coping covers the upper edge. No underside underground.
  // Short end faces overlap the jambs. Preserve them for the close view.
  if(d===2)for(const x of [-w*.5,w*.5])
    b.face([x,bottom,-front],[x,bottom,front],[x,top,front],[x,top,-front],tint,F.pier[0],.8)
  if(d===1)b.bent(0,h+.023,.112,w,.046,0,-.221,cap,F.coping)
  else planted(b,0,h,w,.046,.221,cap,F.coping)
}

// Open concrete screens. The openings are geometry, including in the
// middle LOD. No alpha test or transparent quads over the garden.
export function concreteScreen(b,d,w,entry,seed){
  const bays=max(1,round(w/2.11)),pitch=w/bays,h=1.26
  const cue=cue20(seed),tone=cue==='whiteScreen'?0xfffdf0:[0xd3cbc0,0xe4dccd,0xe2dfd3][seed%3]
  if(!d){
    b.front(0,.243,0,w,.52,tone,F.cement)
    b.front(0,.99,0,w,.4,tone,F.cement)
    return
  }
  footing(b,d,w,.25,bays,seed,0xbcb6a8,tone)
  for(let i=0;i<=bays;i++){
    const x=i*pitch-w*.5
    if(!(i===0&&entry===-1||i===bays&&entry===1)){
      if(d===1)b.front(x,.614,.06,.145,1.344,tone,F.pier[seed%4])
      else{
        planted(b,x,.614,.145,1.344,.156,tone,F.pier[(seed+i)%4],false)
        b.bent(x,1.315,.1,.19,.052,0,-.2,0xc3bdae,F.coping)
      }
    }
    if(i===bays||pitch<.24)continue
    const span=pitch-.14,mid=x+pitch/2,y0=.29,dy=(h-y0)/3
    if(cue==='concrete'){
      for(let i=0;i<4;i++){
        const step=(h-y0)/4,y=y0+step*(i+.5)
        if(d===1)b.front(mid,y,.052,span,step-.008,tone,F.cement)
        else b.bent(mid,y+step*.49,.052,span,step-.008,0,-.104,tone,F.cement)
      }
      continue
    }
    const count=max(1,round(span/.433)),step=span/count
    for(let j=0;j<=3;j++){
      const y=y0+dy*j
      if(d===1)b.front(mid,y,.052,span,.071,tone,F.coping)
      else b.bent(mid,y+.036,.052,span,.072,0,-.104,tone,F.coping)
      if(j===3)break
      // Alternate tilted ribs to leave rows of trapezoidal apertures.
      const bottom=y+.034,top=y+dy-.034
      for(let a=0;a<count;a++){
        const cx=x+.07+step*(a+.5),k=(j%2?-.16:.16)*step
        const l=cx-k,r=cx+k,radius=min(.04,step*.22)
        b.face([l-radius,bottom,.052],[l+radius,bottom,.052],[r+radius,top,.052],[r-radius,top,.052],tone,F.pier[1])
        if(d===2)for(const off of [-radius,radius])
          b.face([l+off,bottom,.052],[l+off,bottom,-.052],[r+off,top,-.052],[r+off,top,.052],tone,F.pier[0],.72)
      }
    }
  }
}

// A continuous arched upper rail and grouped ironwork. The stems follow
// the same arch at middle and near range to keep a stable silhouette.
export function archHeight(t,seed){
  const scallop=seed===7194||cue20(seed)==='archWhite'||cue20(seed)==='wave'
  return (scallop?.14:.126)*sin(PI*t)*(scallop?cos(2*PI*t):1)
}
export function arch(b,d,l,span,y,seed,bar,stems){
  const n=max(5,round(span/.34))
  const at=t=>y+archHeight(t,seed)
  for(let i=0;i<n;i++)bar(l+span*i/n,at(i/n),l+span*(i+1)/n,at((i+1)/n),.034,-.014)
  if(d!==2||span<.84)return
  const count=max(1,round(span/1.22))
  for(let i=0;i<count;i++){
    const f=(Math.floor((i+.5)*stems/count)+.5)/stems
    const center=l+f*span,v=at(f)-.304
    // Back-to-back scrolls below the bow, with a shared central clamp.
    for(const s of [-1,1]){
      let x=center,y=v-.11
      for(const [dx,dy] of [[.118,.003],[.122,.077],[.071,.124],[.026,.092],[.038,.042]]){
        const u=center+s*dx,w=v+dy
        bar(x,y,u,w,.019,.039)
        x=u;y=w
      }
    }
    b.front(center,v-.11,.041,.061,.049,0xb69a6a)
  }
}

// Hedges stay behind the fence plane, clear of jambs and sliding leaves.
// The front, clipped crown and end facets are all shaded in the same batch.
function clippedHedge(b,d,w,seed){
  const n=max(2,round((w-.56)/.71)),step=(w-.56)/n,L=-w*.5+.28
  const tall=seed===7215||seed===6272
  const height=i=>(tall?1.418:1.163)+.071*sin(seed+i*1.57)+.029*cos(i*2.41)
  const leaf=[0x99bf63,0xa8cc69,0x8dba61,0x9bb75d]
  for(let i=0;i<n;i++){
    const x=L+step*i,r=x+step,a=height(i),u=height(i+1)
    const c=leaf[(i+seed)%4],z=-.3,t=-.36
    const A=[x,.088,z],B=[r,.088,z],C=[r,u-.117,z],D=[x,a-.117,z]
    const E=[r,u,t],G=[x,a,t],H=[x,a-.023,-.596],I=[r,u-.023,-.596]
    b.face(A,B,C,D,c,F.leaves)
    b.face(D,C,E,G,c,F.leaves)
    b.face(G,E,I,H,c,F.leaves)
    b.face(H,I,[r,.088,-.596],[x,.088,-.596],c,F.leaves,.85)
    if(!i)b.face(A,D,H,[x,.088,-.596],c,F.leaves,.82)
    if(i===n-1)b.face(B,C,I,[r,.088,-.596],c,F.leaves,.77)
    if(d<2)continue
    for(let j=0;j<6;j++){
      const f=(j+.5)/6,p=x+step*f,y=a+(u-a)*f-.045+.018*sin(seed+i+3*j)
      const hue=leaf[(j+seed+i)%4],q=j%2?.047:-.047
      b.face([p,y-.076,z],[p+q,y,z+.029],[p+q*.89,y+.072,t],[p-q,y+.034,t],hue,F.leaves)
    }
  }
}

function climbingRose(b,d,w,seed,entry){
  const mid=-(entry||1)*(w*.5-.79)
  const stem=0x506431,green=[0x96ba51,0x91b75d,0x638642]
  for(let i=0;i<3;i++){
    const x=mid+(i-1)*.262,y=1.16+.155*sin(i*1.73+seed)
    const z=-.381
    b.face([mid-.013,.044,z],[mid+.013,.044,z],[x+.012,y,z],[x-.012,y,z],stem)
    for(let j=1;j<=6;j++){
      const f=j/6,px=mid+(x-mid)*f,py=y*f
      const dir=j%2?1:-1,dx=(.063+.016*cos(j+seed))*dir
      b.face([px,py,z],[px+dx,py+.011,z+.023],[px+1.56*dx,py+.098,z-.01],[px+dx*.35,py+.071,z-.047],green[(seed+j+i)%3],F.leaves)
      if(d===2)b.face([px,py,z],[px-dx,py+.006,z+.012],[px-dx*1.4,py+.104,z+.043],[px-dx*.21,py+.068,z+.01],green[(seed+j+i+1)%3],F.leaves)
      if(j<4||j===5&&i!==1)continue
      const cx=px+dx*.31,cy=py+.032,cz=z+.013
      const petals=d===2?5:3
      for(let k=0;k<petals;k++){
        const angle=2*PI*k/petals+i,dx=.043*cos(angle),dy=.043*sin(angle)
        b.face([cx,cy,cz+.032],[cx+dx-dy*.61,cy+dy+dx*.61,cz],
               [cx+dx+dy*.61,cy+dy-dx*.61,cz],null,k%2?0xff647b:0xce2346)
      }
    }
  }
}

export function garden(b,d,w,seed,entry,style){
  if(!d||w<2.12||style==='church7'||style==='plava'||breezeBlock.has(seed))return
  const open=style==='ivory'||style==='green'||style==='lace'||style==='ironpost'||style==='lozenge'
  if(flowering20(seed))climbingRose(b,d,w,seed,entry)
  else if(privet.has(seed)||open&&seed%13===4)clippedHedge(b,d,w,seed)
  else if(rose.has(seed)||open&&seed%17===11)climbingRose(b,d,w,seed,entry)
}
