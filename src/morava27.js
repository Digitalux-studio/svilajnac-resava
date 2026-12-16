// Visual model of the old Velika Morava crossing. The 2024 rail project
// (ID01283, general arrangement) gives the span order from Markovac to
// Svilajnac. Portal shapes, finishes and spacing of trim are illustrative.
// The game retains its road, sleepers, pavement, barriers and travel rules.
import {trackRoutes} from './rail11.js'
const axis=trackRoutes.find(t=>t.id===256921571).path
const [x,z]=axis[0],[endX,endZ]=axis.at(-1)
const length=Math.hypot(endX-x,endZ-z)
const dx=(endX-x)/length,dz=(endZ-z)/length
// Keep the shorter fourth span on the Svilajnac bank. The short approaches
// and spaces between portals absorb the difference from the mapped length.
const first=(length-4*61.50-3)/2
const spans=[61.5,61.5,61.5,59.6].map((size,i)=>[first+62.5*i,size])

// The four generic rail props still supply the original colliders and AO.
// Their two rigid runs per side are replaced by the graded rails below.
export const moravaRail27=({x,z})=>
  x===-3492.25&&z===1115.08||x===-3486.83&&z===1123.18||
  x===-3388.12&&z===1045.36||x===-3382.71&&z===1053.45

// Linear colours, packed in the terrain's existing normalized stamp and
// shore attributes. This surface has no ground decals or riverbank blend.
const umber=[.19,.108,.069],oxide=[.224,.089,.042],edge=[.282,.199,.128]
const dark=[.073,.052,.042],web=[.14,.094,.071],old=[.156,.135,.111]
const stone=[.208,.188,.158],rail=[.238,.204,.158]
const red=[.43,.038,.014],yellow=[.83,.486,.057]

export function* morava27(i,detail,ground,pos,attr,mesh){
  const colors=[],{faces}=mesh
  // s follows the common track/road axis. Height is relative to the
  // sloping surface under each vertex. Do not drape a second time.
  function face(a,b,c,d,color,tone=1){
    const n=attr.length,R=Math.round(32767*color[0]*tone)
    const G=Math.round(32767*color[1]*tone),B=Math.round(255*color[2]*tone)
    for(const [s,y,v] of [a,b,c,d]){
      const X=x+s*dx-v*dz,Z=z+s*dz+v*dx
      pos.push(X,ground(X,Z)+y,Z)
      attr.push(25);colors.push(R,G,B)
    }
    faces.push(n,n+1,n+2,n,n+2,n+3)
  }
  // axis 2 = side, 1 = ceiling, 0 = transverse portal. Exposed chords
  // have real depth, with only the silhouette on the far terrain pass.
  function bar(a,b,width,depth,axis,color,solid=false){
    const u=(axis+1)%3,v=(axis+2)%3
    const l=b[u]-a[u],h=b[v]-a[v],r=.5*width/Math.hypot(l,h)
    function corner(p,j,k){
      const q=p.slice()
      q[u]-=h*r*j;q[v]+=l*r*j;q[axis]+=depth*.5*k
      return q
    }
    const A=corner(a,-1,-1),B=corner(b,-1,-1)
    const C=corner(b,1,-1),D=corner(a,1,-1)
    face(A,B,C,D,color)
    if(!detail&&!solid)return
    const E=corner(a,-1,1),F=corner(b,-1,1)
    const G=corner(b,1,1),H=corner(a,1,1)
    face(H,G,F,E,color,.91)
    face(A,E,F,B,color,.68);face(D,C,G,H,color,1.18)
    if(solid){face(A,D,H,E,dark);face(B,F,G,C,dark)}
  }
  function curtain(a,b,v,lo,hi,color){
    face([a,lo,v],[b,lo,v],[b,hi,v],[a,hi,v],color)
  }
  function pier(s){
    // Rounded ends on the masonry below the deck. Terminate below the
    // existing water plane on both sides, including at the shoreline.
    const rim=[[-1.12,-4.28],[-.78,-5.09],[0,-5.43],[.78,-5.09],[1.12,-4.28],
      [1.12,4.28],[.78,5.09],[0,5.43],[-.78,5.09],[-1.12,4.28]]
    for(let j=0;j<rim.length;j++){
      const [a,u]=rim[j],[b,v]=rim[(j+1)%rim.length]
      face([s+a,-3,u],[s+b,-3,v],[s+b,-.5,v],[s+a,-.5,u],stone,.78+.045*(j%4))
    }
    bar([s,-.51,-5.56],[s,-.51,5.56],.36,2.54,0,stone,true)
  }
  const half=4.96
  function portal(s,dir,H,paint){
    bar([s,H-.13,-half],[s,H-.13,half],.47,.29,0,paint,true)
    for(const side of [-1,1]){
      const v=half*side
      bar([s,-.1,v],[s,H,v],.37,.36,2,paint,true)
      bar([s,H-1.62,v],[s,H-.22,v-side*1.52],.25,.23,0,web)
      if(!detail)continue
      bar([s,H-.58,v],[s,H-.58,0],.125,.16,0,edge)
      // Oblique ochre and red portal markings, outside the footway.
      const X=s+dir*.194,V=v+side*.16,U=v-side*.16
      for(let j=0;j<8;j++){
        const y=.44+j*.192
        face([X,y,U],[X,y+.192,U],[X,y+.352,V],[X,y+.16,V],j%2?red:yellow)
      }
    }
    if(detail)for(let j=0;j<14;j++){
      const a=half*(j/7-1),b=half*((j+1)/7-1)
      bar([s,H-(j%2?.56:.24),a],[s,H-(j%2?.24:.56),b],.061,.079,0,web)
    }
  }
  // Two neighbouring 128 m terrain batches each own two complete spans.
  // The existing renderer loads terrain farther than the whole crossing,
  // even on mobile. No separate objects, texture uploads or frame updates.
  const start=i===-28?0:2
  for(let k=start;k<start+2;k++){
    const [a,size]=spans[k],end=a+size,H=k===3?6.98:7.19
    const paint=k===3?old:umber
    const from=k?a-.5:0,to=k===3?length:end+.5
    if(k)pier(from)
    portal(a,-1,H,paint);portal(end,1,H,paint)
    for(let j=0;j<10;j++){
      const s=a+size*j/10,t=a+size*(j+1)/10
      const l=j===0?from:s,r=j===9?to:t
      // Existing pavement, asphalt and rail tops are left untouched.
      face([l,-.49,-5.05],[l,-.49,5.05],[r,-.49,5.05],[r,-.49,-5.05],dark)
      for(const side of [-1,1]){
        const v=half*side
        curtain(l,r,side*5.05,-.50,.068,web)
        bar([l,.183,v],[r,.183,v],.355,.34,2,paint)
        bar([s,H,v],[t,H,v],.35,.36,2,paint)
        const lo=.25,hi=H-.07
        bar([s,j%2?hi:lo,v],[t,j%2?lo:hi,v],.307,.24,2,(k+j)%4===1?oxide:paint)
        if(j)bar([s,.17,v],[s,H,v],.15,.153,2,web)
        const u=side*4.835
        for(const y of [.68,1.19])curtain(l,r,u,y-.035,y+.035,rail)
        if(!detail)continue
        for(let n=0;n<3;n++){
          const m=l+(r-l)*n/3
          curtain(m-.038,m+.038,u,.324,1.22,rail)
        }
        const lip=side*5.072
        face([l,-.48,side*5.05],[r,-.48,side*5.05],[r,-.366,lip],[l,-.366,lip],oxide)
        // A shallow return to catch sunlight at the top of the handrail.
        face([l,1.225,u-.063],[l,1.225,u+.063],[r,1.225,u+.063],[r,1.225,u-.063],rail)
        if(j){
          const y=j%2?hi:lo,d=j%2?-1:1
          const near=side*4.795
          face([s-.65,y,near],[s+.65,y,near],[s+.28,y+d*.63,near],[s-.28,y+d*.63,near],paint,1.15)
        }
      }
      const y=H-.128
      if(j)bar([s,y,-half],[s,y,half],.183,.195,0,web)
      for(const v of [-half,half])bar([s,y,v],[t,y,-v],.131,.113,1,j%2?old:web)
      if(detail&&j===4)yield
    }
    yield
  }
  const base=mesh.shore.length
  const decal=new Int16Array(attr.length*2),shore=new Uint8Array(attr.length)
  decal.set(mesh.decal);shore.set(mesh.shore)
  for(let j=base,k=0;j<attr.length;j++){
    decal[j*2]=colors[k++];decal[j*2+1]=colors[k++];shore[j]=colors[k++]
  }
  mesh.decal=decal;mesh.shore=shore
}
