// Ustanička 25. The footprint is six-sided with a return to the north.
// A low hip roof with intersecting planes instead of the default tall gable.
// Lengths are fitted to the game footprint. The building survey describes
// the tile, sheet-metal finish and openings, not the individual dimensions.
const {cos,sin,PI,hypot}=Math
const bronze=0x685b4e,bronzeCap=0x8a7968,stone=0xf0d2a0,shadow=0x85573f

export function marcicRoof(api,r,poly,edges,s){
  const {tile,trim,lod}=r,H=s.height
  const {p,len}=edges[1]
  const [a,b,c,d,e,f]=poly.map(([x,z])=>[x,H,z])
  const l=p(4.95,H+2.11,-6.58),u=p(len-5.67,H+2.11,-6.58)
  const y=p(3.78,H+1.39,-13.29),t=p(4.02,H+1.425,-10.24)
  const red=lod?0xe3b7a5:0xa2644a
  // Lay courses parallel to each eave. Individual triangles keep the
  // valley at the inside corner closed without adding a new material.
  const panel=(i,...vs)=>{
    const {ux,uz,nx,nz}=edges[i],[x,,z]=vs[0]
    const uv=vs.map(([a,b,c])=>[((a-x)*ux+(c-z)*uz)*.25,hypot((a-x)*nx+(c-z)*nz,b-H)*.25])
    for(let j=1;j<vs.length-1;j++)tile.face(vs[0],vs[j],vs[j+1],null,red,lod?[...uv[0],...uv[j],...uv[j+1]]:api.plain)
  }
  panel(0,a,b,l,t,y)
  panel(1,b,c,u,l)
  panel(2,c,d,u)
  panel(3,d,e,t,l,u)
  panel(4,e,f,y,t)
  panel(5,f,a,y)
  if(!lod)return true
  marcicFence(api,r,p,len,s)
  // A folded cap runs down each hip and over the short return.
  if(lod===2){
    function seam(a,b){
      const x=b[0]-a[0],z=b[2]-a[2],w=.093/hypot(x,z)
      const f=([u,v,t],k)=>[u-k*z*w,v+(k?.017:.086),t+k*x*w]
      trim.face(f(a,1),f(b,1),f(b,0),f(a,0),bronze)
      trim.face(f(a,0),f(b,0),f(b,-1),f(a,-1),bronzeCap)
    }
    for(const [m,n] of [[a,y],[b,l],[c,u],[d,u],[e,t],[f,y],[u,l],[l,t],[t,y]])seam(m,n)
    for(const {p,len} of edges){
      api.strip(trim,p,len*.5,H+.013,.295,len+.054,.062,.314,bronze)
    }
  }
  // The single dormer meets the hip about one metre back from its eave.
  const x=len*.5,v=-1.09,top=H+1.205,low=H+.326
  const {label,plain}=api
  trim.face(p(x-.79,low,v),p(x+.79,low,v),p(x+.79,top,v),p(x-.79,top,v),s.wallColor)
  for(const sign of [-1,1]){
    const w=x+sign*.79,a=p(w,low,v),b=p(w,top,v),c=p(w,top,-4.04)
    trim.face(...(sign<0?[a,b,c]:[a,c,b]),null,s.accent)
  }
  label(r.panes,p,x,H+.791,v+.022,.923,.633,r.atlas.rects.shutter)
  for(const u of [x-.497,x+.497])label(trim,p,u,H+.791,v+.045,.071,.642,plain,stone)
  const cap=(k,h,z)=>p(x-.928+k*.232,top+.131-.01*(k-4)**2+h,z)
  for(let k=0;k<8;k++){
    const a=cap(k,0,v+.138),b=cap(k+1,0,v+.138)
    trim.face(a,b,cap(k+1,0,-4.33),cap(k,0,-4.33),bronze)
    trim.face(cap(k,-.088,v+.138),cap(k+1,-.088,v+.138),b,a,bronzeCap)
    trim.face(cap(k,-.158,v),cap(k+1,-.158,v),cap(k+1,0,v),cap(k,0,v),bronze)
  }
  return true
}

const cream=0xf0e6d0
// Follow the inside of the mapped walk. The margin varies from 0.28 to
// 0.87 m, so an axis parallel to the house would cut across the paving.
function marcicFence({label,strip,box,plain},{trim,lod},base,len,s){
  const p=(x,y,z)=>base(x,y,.104+.039*x+.62*z)
  const posts=[1.73,5.45,10.79,len-.51],iron=0x292826
  const urn=(x,y,r)=>p(x,y,r)
  for(const x of posts){
    box(trim,p,x,.666,0,.338,1.421,.299,s.wallColor)
    box(trim,p,x,1.39,0,.435,.111,.352,stone)
    if(lod!==2)continue
    label(trim,p,x,1.238,.157,.339,.157,plain,shadow)
    for(let k of [-1,0,1]){
      label(trim,p,x+k*.108,1.255,.164,.082,.076,plain,stone)
      label(trim,p,x+k*.108-.023,1.236,.168,.032,.046,plain,shadow)
    }
    const at=(i,h,w)=>urn(x+w*sin(PI*i/4),h,w*cos(PI*i/4))
    for(let i=0;i<8;i++){
      const j=i+1
      trim.face(at(i,1.445,.066),at(j,1.445,.066),at(j,1.642,.154),at(i,1.642,.154),cream)
      trim.face(at(i,1.642,.154),at(j,1.642,.154),p(x,1.725,0),null,stone)
    }
  }
  for(let j=1;j<posts.length;j++){
    const l=posts[j-1]+.154,u=posts[j]-.154,w=u-l,x=(l+u)*.5
    const n=lod===2?Math.round(w/.232):8
    const top=k=>1.124+.167*sin(k*PI/n)
    const gate=j===2,low=gate?.129:.346
    if(!gate)box(trim,p,x,.131,0,w,.377,.178,s.socle)
    strip(trim,p,x,low,.034,w,.056,.065,iron)
    for(let k=0;k<n;k++){
      const a=l+w*k/n,b=l+w*(k+1)/n
      trim.face(p(a,top(k),.03),p(b,top(k+1),.03),p(b,top(k+1)+.051,.03),p(a,top(k)+.051,.03),iron)
      if(lod<2||k%3===0)label(trim,p,a,(low+top(k))*.5,.013,.023,top(k)-low,plain,iron)
      if(lod!==2)continue
      for(const sign of [-1,1]){
        const t=k+sign*2
        if(t<0||t>n)continue
        const v=l+w*t/n
        trim.face(p(a-.008,low,0),p(a+.008,low,0),p(v+.008,top(t),0),p(v-.008,top(t),0),iron)
      }
    }
    if(gate)label(trim,p,x,.714,.041,.077,1.201,plain,iron)
  }
}
export function marcicBand(api,r,e,s){
  const {trim}=r,{p,len}=e,H=s.height
  const {strip,label,plain}=api
  strip(trim,p,len*.5,H-.274,.211,len,.084,.247,shadow)
  strip(trim,p,len*.5,H-.229,.25,len,.055,.254,s.accent)
  if(r.lod!==2)return
  for(let j=0;j<11;j++){
    label(trim,p,len*.5,1.699+j*.399,.022,len,.021,plain,0xb99970)
  }
  const n=Math.round(len/.288)
  for(let j=0;j<n;j++)label(trim,p,len*(j+.5)/n,H-.363,.16,.113,.101,plain,cream)
}
export function marcicWindow(api,r,p,x,w,mid,h,s,side){
  const {trim,panes,atlas,lod}=r,{strip,label,plain}=api
  const a=w*.5,top=mid+h*.5,sill=mid-h*.5,H=s.height
  const drop=.795
  label(panes,p,x,top-drop*.5,.113,w,drop,atlas.rects.shade4)
  const n=lod===2?12:8
  const arch=(j,d,v)=>p(x-(a+d)*cos(j*PI/n),top+(a+d)*sin(j*PI/n),v)
  for(let m=0;m<n;m++){
    trim.face(p(x,top,.113),arch(m+1,0,.113),arch(m,0,.113),null,0x7c5843)
    trim.face(arch(m,0,.185),arch(m+1,0,.185),arch(m+1,.126,.185),arch(m,.126,.185),cream)
  }
  trim.face(p(x-1.45,H-.97,.26),p(x+1.45,H-.97,.26),p(x,H-.38,.26),null,s.accent)
  trim.face(p(x-1.136,H-.904,.274),p(x+1.136,H-.904,.274),p(x,H-.48,.274),null,s.wallColor)
  strip(trim,p,x,H-.999,.34,2.977,.125,.348,s.accent)
  if(lod!==2)return
  strip(trim,p,x,top-drop,.134,w,.045,.063,bronze)
  for(let j=1;j<=8;j++){
    const y=j*.097
    label(trim,p,x,top+y,.117,2*Math.sqrt(a*a-y*y),.015,plain,0x624231)
  }
  const key=top+a
  trim.face(p(x-.092,key-.173,.222),p(x+.092,key-.173,.222),p(x+.137,key+.151,.222),p(x-.137,key+.151,.222),stone)
  for(let k of [-1,1]){
    const u=x+k*(a+.261)
    strip(trim,p,u,H-1.439,.198,.179,.614,.212,shadow)
    strip(trim,p,u,H-1.274,.24,.236,.286,.25,s.accent)
    strip(trim,p,u,H-1.137,.305,.292,.111,.314,shadow)
    strip(trim,p,u,H-1.202,.274,.212,.058,.197,stone)
  }
  strip(trim,p,x,H-1.063,.355,2.914,.046,.251,stone)
  strip(trim,p,x,sill-.132,.193,w+.227,.119,.202,shadow)
  if(side){
    const y=sill+.113
    label(trim,p,x,y+.212,.206,w,.418,plain,0x5c5349)
    for(let j=-4;j<=4;j++){
      const u=x+j*w/9
      label(trim,p,u,y+.201,.239,.069,.436,plain,cream)
      label(trim,p,u,y+.163,.251,.124,.138,plain,cream)
    }
    strip(trim,p,x,y+.442,.303,w+.179,.121,.258,cream)
    strip(trim,p,x,y-.013,.298,w+.179,.123,.253,stone)
  }
}
