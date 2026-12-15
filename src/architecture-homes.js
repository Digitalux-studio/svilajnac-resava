export {balcony19,porch19,shutters19,site19} from './home19.js'
import {case19,frame19,flue19} from './home19.js'

// A compact kit of local housing details. It shares the four geometry
// streams with the rest of the city and does not create per-building meshes.
const {cos,sin,min,max,hypot,round,floor,abs,PI}=Math
const ivory=0xece5d8,paint=0xded2c0,black=0x353334,zinc=0x747674,wood=0x6d4931
const pick=(r,list)=>list[floor(r()*list.length)]

// For an L, Z or stepped plan, build short runs of ridge between the
// midpoints of interior diagonals. Every eave stays on its own wall. The
// previous single gable across an L could leave a two-storey blank wedge.
export function compoundRoof(r,poly,edges,s,triangles,capLine,tint){
  const {height:H}=s,{tile,lod,trim}=r
  const slope=.476+.138*((s.seed%13)/13)
  const flue=flue19(r,s,edges[s.main]||edges[0])
  const ids=new Map(poly.map((v,j)=>[v,j]))
  const nodes=new Map()
  const keyOf=(i,j)=>min(i,j)*poly.length+max(i,j)
  const outer=([x,z])=>[x,H,z]
  function med(a,b){
    const i=ids.get(a),j=ids.get(b)
    if(abs(i-j)===1||abs(i-j)===poly.length-1)return null
    const key=keyOf(i,j)
    if(nodes.has(key))return nodes.get(key)
    const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5
    let d=Infinity
    for(let e of edges){
      const dx=x-e.a[0],dz=z-e.a[1]
      const u=min(e.len,max(0,e.ux*dx+e.uz*dz))
      d=min(d,hypot(dx-e.ux*u,dz-e.uz*u))
    }
    const top=[x,H+min(4.15,d*slope),z]
    nodes.set(key,top)
    return top
  }
  function pitch(a,b,c,d=null){
    if(flue){
      flue.triangle(a,b,c)
      if(d)flue.triangle(a,c,d)
    }
    let tx=b[0]-a[0],tz=b[2]-a[2]
    const l=hypot(tx,tz)||1
    tx/=l;tz/=l
    const uv=pt=>[(pt[0]*tx+pt[2]*tz)*.25,(-pt[0]*tz+pt[2]*tx)*-.277]
    const coords=lod?[...uv(a),...uv(b),...uv(c),...(d?uv(d):[])]:undefined
    tile.face(a,b,c,d,tint,coords,[.91,.92,1.05,.98])
  }
  for(const triangle of triangles){
    const q=triangle.map(outer),m=triangle.map((v,i)=>med(v,triangle[(i+1)%3]))
    const shared=Number(!!m[0])+Number(!!m[1])+Number(!!m[2])
    if(shared===1){
      const i=m.findIndex(Boolean),j=(i+1)%3,k=(i+2)%3
      pitch(q[k],q[i],m[i]);pitch(q[j],q[k],m[i])
      capLine(q[k],m[i])
    }else if(shared===2){
      const i=m.indexOf(null),j=(i+1)%3,k=(i+2)%3
      pitch(q[i],q[j],m[j],m[k]);pitch(m[k],m[j],q[k])
      capLine(m[j],m[k])
    }else if(shared===3){
      for(let i=0;i<3;i++){
        const j=(i+1)%3
        pitch(m[i],q[j],m[j]);capLine(m[i],m[j])
      }
      pitch(m[0],m[1],m[2])
    }else pitch(q[0],q[1],q[2])
  }
  flue?.finish()
  if(lod!==2)return
  // One shared mitre for each corner. Fixed extensions protruded through
  // valleys on L-shaped lots and left daylight on obtuse outside corners.
  // Cap even a needle-shaped lot at the old 0.309 × sqrt(2) reach.
  const rim=edges.map((e,i)=>{
    const q=edges[(i+edges.length-1)%edges.length]
    const x=e.nx+q.nx,z=e.nz+q.nz
    const t=min(.309/max(.001,1+e.nx*q.nx+e.nz*q.nz),
      min(.437,min(e.len,q.len)*.41)/max(.001,hypot(x,z)))
    return (y,f=1)=>[e.a[0]+x*t*f,H-y,e.a[1]+z*t*f]
  })
  for(let i=0;i<edges.length;i++){
    const {p,len}=edges[i],a=rim[i],b=rim[(i+1)%edges.length]
    const al=a(.134),bl=b(.134),ar=a(.25),br=b(.25)
    tile.face(al,bl,p(len,H),p(0,H),tint,[0,0,len*.25,.088])
    trim.face(ar,br,bl,al,0x503c2c)
    trim.face(p(0,H-.25),p(len,H-.25),br,ar,0x463329)
    trim.face(a(.226,1.038),b(.226,1.038),b(.144,1.038),a(.144,1.038),zinc)
  }
}

// The house can face two streets. A quieter treatment on the side elevation
// makes the door, the front gate and the planted edge legible from the road.
export function dwelling(api,r,e,s,rank,count,pitch,door,rail,garage){
  if(s.brick&&e.len>1.56&&r.lod===2)frame19(api,r,e,s,rank,count,pitch,garage)
  if(r.lod<2||e.len<2.724||rank===2)return
  const {trim,panes,atlas}=r,{strip,box,label,coated,plain,shadeBand}=api
  const {height:H,base,wallColor,seed,houseType:style,ivory:light}=s
  const {p,len:w}=e,c=w*.5
  const main=!rank,formal=style==='classic',modern=style==='urban',villa=style==='villa'
  const line=s.wood?wood:0x646663,finish=seed%3===0?s.accent:s.socle
  if(formal&&!s.brick){
    const step=min(.424,w*.071)
    for(let k of [-1,1]){
      const u=c+k*(c-step*.5)
      strip(trim,p,u,H*.5,.056,step,H-.298,.073,light)
      if(main&&count<=5)for(let j=0;j<min(11,floor((H-.91)/.335));j++){
        label(trim,p,u,.665+j*.335,.068,step,.031,plain,s.socle)
        label(trim,p,u,.69+j*.335,.071,step,.018,plain,ivory)
      }
    }
    strip(trim,p,c,H-.279,.141,w,.171,.19,light)
    strip(trim,p,c,H-.443,.101,w,.091,.112,light)
    shadeBand(trim,p,c,H-.491,.025,w,.194,wallColor)
    if(s.floors>1){
      strip(trim,p,c,base-.097,.155,w,.152,.18,light)
      label(trim,p,c,base-.233,.046,w,.054,plain,finish)
    }
    if(seed%4===1&&w>6){
      for(let j=0;j<6;j++)label(trim,p,c,.818+j*.343,.012,w-.7,.013,plain,finish)
    }
  }else if((villa||modern)&&!s.brick){
    // Painted bays and narrow strips of timber or clinker over the insulation.
    const each=modern?2:3
    if(main&&!garage&&pitch>2.811){
      const x=door,left=max(.094,x-pitch*.46),right=min(w-.094,x+pitch*.46)
      const high=s.floors>1&&!rail?H-.217:base-.189
      coated(r,p,s,left,right,.429,high,.023,modern?0x745949:finish,modern?5:2,.611,.926)
      if(villa){
        for(let u of [left,right])strip(trim,p,u,high*.5+.101,.092,.105,high-.315,.111,light)
      }
    }
    if(s.floors>1){
      strip(trim,p,c,base-.031,.18,w,.242,.194,modern?0x9d9d98:light)
      shadeBand(trim,p,c,base-.161,.026,w,.287,wallColor)
      if(!rail&&main)for(let j=0;j<count;j+=each){
        const x=c+(j-(count-1)*.5)*pitch
        coated(r,p,s,x-pitch*.453,x+pitch*.453,base+.11,H-.191,.018,finish,modern?5:0,.83,.943)
      }
    }else{
      strip(trim,p,c,H-.267,.204,w,.225,.216,light)
      label(trim,p,c,H-.412,.019,w,.057,plain,finish)
    }
  }else if(!s.brick&&s.floors>1&&seed%3===1){
    strip(trim,p,c,base-.035,.135,w,.137,.144,paint)
    label(trim,p,c,base-.154,.039,w,.052,plain,s.socle)
  }
  if(garage&&main){
    const x=c+(count-1)*pitch*.5
    for(let t of [-1,1])strip(trim,p,x+(min(3.53,pitch-.134)*.5+.035)*t,1.212,.167,.099,2.361,.159,finish)
  }
  if(main&&!e.tight){
    // Frosted porch light, dark mailbox slot, push button and door handle.
    const left=door<c?1:-1,u=door+.838*left
    box(trim,p,u,2.327,.112,.16,.28,.183,black)
    label(trim,p,u,2.321,.212,.114,.201,plain,0xdecca7)
    strip(trim,p,u,1.712,.147,.135,.266,.137,0x897b6e)
    strip(trim,p,u,1.739,.155,.098,.046,.01,0xebd7b4)
    strip(trim,p,u,1.667,.159,.045,.039,.012,black)
    strip(trim,p,door+.392,1.442,.188,.034,.211,.082,0x78684f)
    // A small separate utility cabinet below the first bay.
    if(w>5.18&&seed%3===0&&!garage&&seed%7!==0&&!s.site?.dual){
      const x=door<c?w-.689:.72
      box(trim,p,x,.724,.102,.474,.514,.153,0xb9b1a3)
      label(trim,p,x,.733,.183,.371,.441,plain,0x776f62)
      label(trim,p,x,.722,.19,.347,.397,plain,0xb0aea2)
      label(trim,p,x+.126,.722,.195,.026,.056,plain,0x292b2a)
    }
  }
}
export function homeWindow(api,r,e,s,x,y,w,h,index,main,door){
  const {panes,trim,atlas}=r,{strip,box,label,plain}=api
  const {p}=e,style=s.houseType,formal=style==='classic',modern=style==='urban'
  const sill=y-h,shade=(s.seed%31+index*7+floor(y*5))%17
  if(main&&!door)case19(api,r,e,s,x,y,w,h,index)
  if(formal&&!s.brick&&!door){
    strip(trim,p,x,y+.135,.179,w+.371,.121,.186,s.ivory)
    strip(trim,p,x,y+.224,.146,w+.28,.054,.151,s.ivory)
    if(shade%3===0)strip(trim,p,x,y+.15,.187,.152,.201,.184,s.ivory)
  }else if(modern&&!door){
    for(let dir of [-1,1])strip(trim,p,x+(w*.5+.117)*dir,y-h*.5,.149,.113,h+.201,.152,0x54534f)
    strip(trim,p,x,sill-.016,.256,w+.399,.089,.26,0x575856)
  }
  if(main&&!e.tight&&!door&&!s.brick&&shade%5===1&&w>1.14){
    const span=min(.961,w-.12)
    box(trim,p,x,sill+.074,.228,span,.156,.207,0x894631,true)
    strip(trim,p,x,sill+.161,.352,span+.038,.034,.251,0xc27651)
    label(panes,p,x,sill+.247,.352,span-.043,.158,atlas.rects.hedgerow)
    const color=shade%2?0xb44147:0xc57c93
    for(let j=0;j<8;j++){
      const u=x+span*(.11*j-.392),v=sill+.289+sin(j*4)*.039
      trim.face(p(u-.059,v-.01,.364),p(u+.058,v-.01,.361),p(u+.028,v+.081,.34),p(u-.048,v+.069,.352),color)
    }
  }
}

// A softened crown and textured side returns are more convincing seen
// obliquely than freestanding upright planes along the side of the path.
export function hedge(api,r,p,x,w,rnd){
  const {trim,panes,atlas}=r,{box,strip}=api
  // Vary bed length and crown while keeping the section count stable.
  const growth=rnd(),h=.413+growth*.397,c=max(3,round(w/.365))
  w*=.743+.254*abs(cos(x*.735+growth*4))
  const stone=growth<.43
  box(trim,p,x,.108,.485,w,.194,.614,stone?0x938a7a:0x865942)
  strip(trim,p,x,.197,.82,w+.047,.065,.659,stone?0xb4aa95:0xaa704e)
  const left=x-w*.5
  for(let j=0;j<c;j++){
    const l=left+j*w/c,t=left+(j+1)*w/c
    const ht=v=>h+.051*cos(v*2.68+x)+.036*sin(v*1.367)-.078*(2*v/c-1)**2
    const a=p(l,ht(j),.718),b=p(t,ht(j+1),.718)
    const d=p(l,ht(j)+.061,.351),e=p(t,ht(j+1)+.061,.351)
    const col=growth>.72?0xdee6d0:j%4===0?0xdfdfdd:0xf0e8cf
    const [x0,y0,x1,y1]=atlas.rects.hedgerow
    const u=x0+(x1-x0)*(j%3)/3,uv=[u,y0,u+(x1-x0)/3,y1]
    panes.face(p(l,.187,.767),p(t,.187,.767),b,a,col,uv,[.62,.64,1,1])
    panes.face(a,b,e,d,0xe9ebcf,uv)
    panes.face(d,e,p(t,.154,.288),p(l,.154,.288),col,uv)
    if(!j)panes.face(p(l,.187,.288),p(l,.187,.767),a,d,col,uv)
    if(j===c-1)panes.face(p(t,.187,.767),p(t,.187,.288),e,b,col,uv)
    if(j%3===1)for(let k=0;k<4;k++){
      const y=ht(j)+.068+rnd()*.061,m=l+(.18+.208*k)*(t-l)
      const color=k===3?(stone?0xc4a078:0x9b5256):[0x5b6c2f,0x657c32,0x8f813b][k]
      trim.face(p(m-.113,y-.154,.764),p(m+.081,y-.152,.739),p(m+.108*rnd(),y,.611),null,color)
    }
  }
}

// Common approaches to domestic outbuildings. Reserve the lightest frontage
// for broad clinker doors, otherwise keep the existing roll-up shutter.
export function yardGate(api,r,e,s,x,w,h){
  const {strip,label,plain,coated}=api
  const {p}=e,{trim,panes,atlas,lod}=r
  const style=s.seed%7
  const color=[0xbabab1,0x916b46,0x8a7c6b,0xae9c8e,0x526354,0x7e8483,0xa79e96][style]
  if(style===1||style===4||style===5){
    coated(r,p,s,x-w*.5,x+w*.5,.041,h,.111,color,style===1?5:4,.45,1)
    if(lod>1){
      const line=style===1?0x604730:0x464a46
      strip(trim,p,x,h*.5,.167,.058,h,.133,line)
      strip(trim,p,x,.936,.184,.252,.038,.076,0xb1a58f)
      for(let t of [-1,1])for(let y of [.259,h-.36]){
        const u=x+t*(w*.5-.225)
        label(trim,p,u,y,.164,.377,.052,plain,line)
      }
    }
  }else{
    label(panes,p,x,h*.5,.112,w,h,atlas.rects.garage,style===3?0x948e85:style===6?0xaca18e:0xf1efeb)
    if(style===0&&lod>1)for(let j=-1;j<=1;j++)label(panes,p,x+j*w*.248,h*.718,.127,w*.218,.299,atlas.rects.glass0,0xadaea8)
  }
  if(lod>1){
    for(let t of [-1,1])strip(trim,p,x+t*(w*.5+.056),h*.5,.168,.121,h,.179,0x797264)
    strip(trim,p,x,h+.048,.221,w+.291,.177,.247,zinc)
  }
}

export function workshop(api,r,e,s,rank,i){
  const {trim,panes,atlas,lod}=r,{strip,label,box,plain,coated}=api
  const {len:w,p}=e,c=w*.5,H=s.height,full=lod>1,main=rank===0
  const tone=[0x69433c,0x7d817f,0x516579,0x686e64,0xa48e75,0x867573][s.seed%6]
  if(w<1.49)return
  if(full){
    strip(trim,p,c,H-.068,.266,w,.206,.399,tone)
    strip(trim,p,c,H-.239,.211,w,.144,.235,zinc)
    strip(trim,p,c,.655,.105,w,.162,.118,0x867e76)
    if(main||w>13)for(let j=.218;j<w;j+=6.741)strip(trim,p,j,H*.5,.104,.169,H,.136,tone)
    if(s.seed%4===1||s.seed%4===0)coated(r,p,s,0,w,H-1.013,H-.217,.028,tone,4,.95,.741)
  }
  const n=max(1,min(8,round(w/10.538))),pitch=w/n
  if(main&&w>4.83){
    const count=min(n,4)
    for(let j=0;j<count;j++){
      const x=c+(j-(count-1)*.5)*pitch,span=min(pitch-.747,4.873)
      const top=min(H-1.043,3.987)
      label(trim,p,x,top*.502,.111,span+.187,top+.081,plain,black)
      label(panes,p,x,top*.5,.156,span,top,atlas.rects.garage,j%2===1?0xadacaa:0xd1cec8)
      if(!full)continue
      for(let t of [-1,1])strip(trim,p,x+t*(span*.5+.064),top*.5,.281,.178,top,.187,tone)
      const d=e.tight?.228:s.seed%3===0?.754:.413
      box(trim,p,x,top+.088,d,span+.58,.174,d*2.031,tone,true)
      if(s.seed%3)for(let u of [-.295,0,.295])label(panes,p,x+u*span,top*.574,.182,span*.207,.467,atlas.rects.glass0)
      if(pitch>8.67){
        strip(trim,p,x+span*.5+1.036,1.166,.154,1.298,2.35,.167,tone)
        label(panes,p,x+span*.5+1.036,1.138,.18,1.111,2.116,atlas.rects.d1)
      }
    }
  }
  if(!main||H>6.15){
    for(let j=0;j<n;j++){
      const y=main?H-1.484:min(H-1.592,3.661),x=(j+.5)*pitch
      const span=min(pitch-.42,6.141)
      if(span<1.086)continue
      const count=span>3.4?3:1
      if(full)strip(trim,p,x,y,.135,span+.183,1.189,.129,0x858270)
      for(let k=0;k<count;k++)label(panes,p,x+span*(k/count+.5/count-.5),y,.158,span/count,1.047,atlas.rects.casement3)
    }
  }
}
