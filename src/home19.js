// Facade systems for a single residential bay. Mapped lots keep their
// recorded colours and openings. A street note is a tendency, not an address.
// No scene objects, additional material, texture or shared RNG consumption.
import profile from './house-profile.json'

const {min,max,round,sin,cos,PI,imul,hypot,abs}=Math
const pale=0xf2ede2,soft=0xe8e3da,slate=0x43484a,walnut=0x674434,oiled=0x886044
const arches=new Set(['9. maja','Milunke Savić','Radomira Bisića','Topličina','Dr Radmia Jovanovića','Kralja Petra prvog'])
const turned=new Set(['Ustanička','Vračarska','Topličina','Dimitrija Tucovića'])
const boards=new Set(['Milice Marković','Moravska','Čegarska','Njegoševa','Kneza Lazara'])
const whiteIron=new Set(['Humska','Dečanska','Miloja Jovanovića','Hilandarska','Cara Dušana','Kralja Aleksandra prvog','Pocerska','Vojvode Stepe','Resavska','Bojača'])
const timber=new Set(['Vuka Karadžića','Dragoševa','Skadarska','Jovana Dučića','Vojvode Stepe','Kralja Petra prvog'])
const street=s=>profile.houses[s.id]
const limeRow=id=>id===398400067||id===398400070
const roseRow=id=>id===397686884||id===397686886||id===397686888||id===397687325
// House-level finishes from the paired survey entries. Do not move a door,
// force an extra storey, alter a parcel outline or reseed a building.
export function site19(s){
  if(roseRow(s.id)){
    if(s.id===397686884||s.id===397686888)s.wallColor=s.id===397686884?0xcad6b6:0xc3d4b7
    s.railColour=0xf5efe4
    s.lamellae=false
  }
  switch(s.id){
    case -10405:
      s.railColour=0xf4efe7
      s.lamellae=true
      break
    case 398400067:
    case 398400070:
      s.skin=3
      s.wallColor=s.id===398400067?0xe7b95f:0xe5bd73
      s.railColour=0xf7f2e8
      s.lamellae=false
      break
    case -10821:
      s.railColour=0xf4efe7
      break
    case -754:
      // Inferred second two-storey frontage along the same side of
      // Drinska. The recorded sand-coloured house remains at -10821.
      s.wallColor=0xf5f2e8
      s.railColour=0x282728
      s.lamellae=false
      break
  }
}
// Deliberately decorrelate from seed%6, which selects the front-door bay.
const choice=s=>imul(s.seed^s.seed>>>16,0x7feb352d)>>>0
// The full-detail curb pass supersedes the older baked setback on these
// lots. Keep the same silhouette in the middle distance without repeating
// nearest-road probes while driving. Regenerate with the Node audit below.
// node homes19-check.cjs --measure-curbs
export const curbLimit19=new Set([398039643,398401912,398403229,398403230,398403233,
  684413895,-701,-1135,-2759,-2871,-3259,-3885,-4229,-4555,-5552,-6117,-8105,-9124,-9913,-10235])
const reduced=(r,s)=>s.id===398385714||r.lod===1&&curbLimit19.has(s.id)
const room=e=>{
  if(e.tight===undefined)return true
  if(e.tight)return false
  const [x,,z]=e.p(0,1,1)
  return (x-e.a[0])*e.nx+(z-e.a[1])*e.nz>.995
}

// The incenter keeps the chimney shaft and apron on a single pitch of
// the stepped roof and away from ridges, valleys and footprint cut-outs.
const flueStreets=new Set(['Jablanička','9. maja','Cara Dušana','Nikolaja Velimirovića','Kneza Lazara'])
export function flue19(r,s,axis){
  if(!r.lod||s.kind!=='house'||s.site?.deep)return null
  const k=choice(s)
  if(k%4!==1&&!flueStreets.has(street(s)))return null
  let best=.603,base
  function triangle(a,b,c){
    const dx=b[0]-a[0],dz=b[2]-a[2],x=c[0]-a[0],z=c[2]-a[2]
    const det=dx*z-dz*x
    const A=hypot(dx-x,dz-z),B=hypot(x,z),C=hypot(dx,dz),sum=A+B+C
    if(abs(det)<=sum*best)return
    const du=b[1]-a[1],dv=c[1]-a[1]
    const gx=(du*z-dv*dz)/det,gz=(dx*dv-x*du)/det
    if(gx*gx+gz*gz>1.21)return
    const center=i=>(a[i]*A+b[i]*B+c[i]*C)/sum
    base=[center(0),center(1),center(2),gx,gz]
    best=abs(det)/sum
  }
  function finish(){
    if(!base)return
    const {trim,lod}=r,[cx,cy,cz,gx,gz]=base
    const ring=(w,d,y,follow=false)=>[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>{
      const x=u*axis.ux+v*axis.nx,z=u*axis.uz+v*axis.nz
      return [cx+x,cy+y+(follow?gx*x+gz*z:0),cz+z]
    })
    function sides(a,b,tone){
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        trim.face(a[i],a[j],b[j],b[i],tone,undefined,[.76,.76,.99,.97])
      }
    }
    const y=.981+.093*((k>>>9)%4),tint=k%3===0?0xa89987:0xa75539
    const top=ring(.281,.223,y)
    sides(ring(.281,.223,-.052,true),top,tint)
    if(lod===1){trim.face(...top,tint);return}
    trim.face(...ring(.382,.326,.022,true),0x675d52)
    const cap=ring(.36,.299,y+.112)
    sides(ring(.36,.299,y-.008),cap,0xa79f91)
    trim.face(...cap,0x8d8376)
    const collar=ring(.13,.116,y+.282)
    sides(ring(.13,.116,y+.11),collar,0x80513e)
    trim.face(...collar,0x393432)
  }
  return {triangle,finish}
}

// Louvered folding leaves instead of a flat brown card on top of a roller
// shutter. The outer stile stands clear of the wall and casts a short shadow.
export function shutters19(api,r,e,s,x,y,w,h,index,pitch,main){
  if(s.brick||pitch-w<1.09||w<1.01||s.houseType==='urban'||reduced(r,s))return false
  const known=s.id===398385711
  if(s.site&&!known||e.tight&&!(known&&y-h>3.07))return false
  const k=choice(s)
  if(!known&&!(s.wood&&s.shutters&&s.seed%3===2)&&
    !(timber.has(street(s))&&(s.wood||k%4===1))&&
    !(s.wood&&!s.shutters&&k%11===2))return false
  const {trim,panes,atlas}=r,{p}=e
  const span=min(.679,(pitch-w)*.5-.175,w*.434),sill=y-h
  const frame=[walnut,0x5c4032,0x77543c,0x614737,0x564435][k%5]
  const tint=[0xf7d8bb,0xcac2b5,0xfff1dd,0xf3ede2,0xd4d1cd][k%5]
  for(const sign of [-1,1]){
    const ox=x+sign*(w*.5+.112),out=.184+.043*((index+(k>>>8)+sign+2)%4)
    const pt=(u,v,d=0)=>p(ox+sign*u,v,.132+u/span*(out-.132)+d)
    const l=sign<0?span:0,t=span-l
    panes.face(pt(l,sill),pt(t,sill),pt(t,y),pt(l,y),tint,atlas.rects.shutter)
    if(r.lod===1)continue
    const z=span-.052
    const a=pt(z,sill,.019),b=pt(span,sill,.019),c=pt(span,y,.019),d=pt(z,y,.019)
    trim.face(...(sign>0?[a,b,c,d]:[b,a,d,c]),frame)
    const f=pt(span,sill,-.056),g=pt(span,y,-.056)
    trim.face(...(sign>0?[b,f,g,c]:[f,b,c,g]),frame,api.plain,.67)
    trim.face(pt(l,y,.019),pt(t,y,.019),pt(t,y,-.056),pt(l,y,-.056),frame)
    if(main)for(const v of [sill+.154,y-.19]){
      const j=min(.184,span*.45),a=sign>0?0:j,b=j-a
      trim.face(pt(a,v,.016),pt(b,v,.016),pt(b,v+.042,.016),pt(a,v+.042,.016),0x403831)
    }
  }
  return true
}

// Exposed ring beams and reinforced jambs. Keep columns between bays,
// clear of driveways. The seam and occasional form-tie marks are part of
// the near trim batch, not decals or extra geometries.
export function frame19(api,r,e,s,rank,count,pitch,garage){
  const {p,len}=e,{trim}=r,{label,plain}=api
  const {height:H,base,level}=s
  const k=choice(s),tone=[0xb3ada3,0xaba599,0xa79e93,0xbab4aa][k%4]
  const joint=0x827d73,post=.236+.018*((k>>>6)%4),main=rank===0
  for(let j=0;j<s.floors;j++){
    const crown=j===s.floors-1,top=crown?H-.087:base+j*level+.068
    const bottom=top-(crown?.263:.24)
    trim.face(p(0,bottom,.067),p(len,bottom,.067),p(len,top,.067),p(0,top,.067),tone,plain,[.8,.82,1,.94])
    if(rank===2)continue
    label(trim,p,len*.5,bottom+.027,.074,len,.015,plain,joint)
    if(main)for(let u=1.33+(k%9)*.101;u<len-.41;u+=2.397){
      label(trim,p,u,(top+bottom)*.5,.077,.018,top-bottom-.005,plain,joint)
      label(trim,p,u+.11,bottom+.106,.078,.037,.037,plain,0x6c685f)
    }
  }
  if(rank===2)return
  function pier(x){
    const a=x-post*.5,b=x+post*.5
    trim.face(p(a,.43,.052),p(b,.43,.052),p(b,H-.16,.052),p(a,H-.16,.052),tone,plain,[.74,.88,.99,.83])
    if(!main)return
    label(trim,p,b-.017,H*.5+.138,.061,.018,H-.6,plain,0x938b80)
    for(let y=1.474;y<H-.472;y+=level){
      label(trim,p,x,y,.058,post,.021,plain,joint)
      label(trim,p,x-.025,y+.116,.061,.029,.042,plain,0x837d71)
    }
  }
  pier(post*.5);pier(len-post*.5)
  if(main&&count>1&&pitch>2.57){
    const first=(len-count*pitch)*.5
    for(let i=1;i<count;i++){
      if(garage&&i===count-1)continue
      if(count<4||i%2===k%2)pier(first+i*pitch)
    }
  }
}

// The structural lintel is exposed on unfinished block buildings. On
// rendered houses the narrow outer band turns into the existing frame.
// The pane, shade, sill, hinges and window box each keep their own depth.
export function case19(api,r,e,s,x,y,w,h,index){
  if(e.tight||s.site?.windows||w<1.04||s.id===398385714)return
  const {p}=e,{trim}=r,{label,strip,plain}=api
  const k=choice(s),sill=y-h,formal=s.houseType==='classic'
  if(s.brick){
    const tone=k%2===0?0xaea79b:0xa9a295
    strip(trim,p,x,y+.125,.093,w+.503,.217,.111,tone)
    label(trim,p,x,y+.227,.099,w+.51,.019,plain,0x847b70)
  }else if(!formal&&s.houseType!=='urban'&&!s.wood&&!timber.has(street(s))&&k%4!==1){
    const tone=k%5===0?0x746e67:s.ivory
    const edge=s.houseType==='villa'?.185:.149
    for(const sign of [-1,1]){
      const l=x+sign*(w*.5+.075),u=x+sign*(w*.5+edge)
      const a=p(l,sill,.126),b=p(u,sill,.173)
      const c=p(u,y+.141,.173),d=p(l,y+.053,.126)
      const m=p(u,sill,.014),n=p(u,y+.141,.014)
      if(sign===1){
        trim.face(a,b,c,d,tone,plain,[.77,.91,.96,.83])
        trim.face(b,m,n,c,tone,plain,.72)
      }else{
        trim.face(b,a,d,c,tone,plain,[.91,.77,.83,.96])
        trim.face(m,b,c,n,tone,plain,.72)
      }
    }
    const span=w*.5
    trim.face(p(x-span-.075,y+.053,.126),p(x+span+.075,y+.053,.126),
      p(x+span+edge,y+.141,.173),p(x-span-edge,y+.141,.173),tone)
    strip(trim,p,x,y+.165,.181,w+2*edge+.033,.049,.195,tone)
  }
  // A cellar vent sits below the stone joint, never in the glass, a
  // garage or the plinth of a double terrace. Leave alternate bays solid.
  if(sill>1.9||sill<.84||s.site||s.brick||s.seed%3===0||index%2!==k%2||k%4===0)return
  const span=min(.731,w*.407)
  label(trim,p,x,.232,.082,span+.084,.25,plain,0xb6ab99)
  label(trim,p,x,.232,.092,span,.191,plain,0x332e2a)
  for(const j of [-1,0,1])label(trim,p,x+j*span*.264,.232,.1,.026,.194,plain,0x948977)
  strip(trim,p,x,.356,.132,span+.124,.039,.147,s.socle)
}

// The segmental arch is open below the curve. Its front and shaded
// intrados meet on the same rim, so the opening reads from the side too.
function arch({trim},p,l,u,top,spring,depth,tone){
  const mid=(l+u)*.5,r=(u-l)*.5,rise=top-spring-.079
  const at=i=>[mid-r*cos(PI*i/8),spring+rise*sin(PI*i/8)]
  let [a,b]=at(0)
  for(let i=1;i<=8;i++){
    const [c,d]=at(i)
    const m=p(a,b,depth),n=p(c,d,depth)
    trim.face(m,n,p(c,top,depth),p(a,top,depth),tone,undefined,[.88,.88,1,1])
    trim.face(m,p(a,b,depth-.18),p(c,d,depth-.18),n,tone,undefined,.61)
    a=c;b=d
  }
}

function column(api,r,p,u,z,lo,hi,tone,base,width){
  api.box(r.trim,p,u,(hi+lo)*.5,z,width,hi-lo,width,tone,true)
  api.box(r.trim,p,u,lo+.173,z,width+.064,.346,width+.064,base,true)
  api.box(r.trim,p,u,hi-.149,z,width+.093,.104,width+.093,tone,true)
}

// Replace, never overlay, the existing awning. All supports are outside
// the stair envelope of ±0.935 m. Keep the lean-to within the old canopy.
export function porch19(api,r,e,s,x,pitch,rail,garage,path){
  if(rail||s.brick||pitch<2.76||!room(e)||s.site?.windows||s.site?.deep||reduced(r,s))return false
  const name=street(s),k=choice(s),formal=s.houseType==='classic'
  const arcade=arches.has(name)&&(name==='Dr Radmia Jovanovića'||k%3!==1)
  const classic=formal&&s.seed%2===1
  const lean=!arcade&&!classic&&(boards.has(name)||timber.has(name)||s.wood&&k%3===0)
  const flat=!arcade&&!classic&&!lean&&(s.houseType==='urban'||s.houseType==='villa')&&k%4<2
  if(!(arcade||classic||lean||flat))return false
  const half=min(1.572,pitch*.5-.144,x-.132,e.len-x-.132)
  if(half<1.192)return false
  const {trim,tile,lod}=r,{p}=e,{box,strip}=api,l=x-half,u=x+half
  const band=flat?slate:lean?walnut:s.ivory
  const ledge=flat?2.834:arcade?2.927:2.819
  const z=1.002
  if(classic&&!arcade){
    const a=p(l,ledge,z),b=p(u,ledge,z),mid=p(x,3.191,z)
    trim.face(a,b,mid,null,s.ivory)
    tile.face(a,mid,p(x,3.191,-.028),p(l,ledge,-.028),0xe6bca3,[0,0,half*.25,.256])
    tile.face(mid,b,p(u,ledge,-.028),p(x,3.191,-.028),0xe6bca3,[0,0,half*.25,.256])
    if(lod===2)trim.face(p(l+.167,ledge+.047,z+.014),p(u-.167,ledge+.047,z+.014),p(x,3.085,z+.014),null,s.accent)
  }else if(!flat){
    // Clay tiles, end bargeboards, zinc drip edge.
    const q=p(l,ledge,z),t=p(u,ledge,z),a=p(l,3.135,-.018),b=p(u,3.135,-.018)
    tile.face(q,t,b,a,0xe9c6b0,[0,0,half*.5,.266])
    if(lod===2){
      trim.face(q,a,p(l,ledge,-.018),null,band)
      trim.face(t,p(u,ledge,-.018),b,null,band)
      strip(trim,p,x,ledge+.009,z+.052,2*half+.044,.074,.101,0x726864)
    }
  }
  if(lod===1){
    // A single fascia matches the near silhouette from across the road.
    strip(trim,p,x,ledge-.048,z,2*half,.134,z,band)
    for(let sign of [-1,1])api.label(trim,p,x+sign*(half-.122),ledge*.5,z-.055,arcade?.233:.123,ledge,api.plain,band)
    return true
  }
  box(trim,p,x,ledge-.044,z*.5,2*half,.119,z,band,true)
  for(let sign of [-1,1]){
    const pos=x+sign*(half-.122)
    if(flat){
      // A blade wall at one end, with the opposite side open.
      if(sign===(x<e.len*.5?-1:1)){
        box(trim,p,pos,(ledge-.09)*.5,.503,.187,ledge-.09,.836,s.socle,true)
        strip(trim,p,pos,1.358,.944,.132,2.715,.088,s.ivory)
      }
    }else if(lean){
      box(trim,p,pos,1.383,.854,.118,2.766,.116,band,true)
      box(trim,p,pos,.21,.854,.204,.42,.215,s.socle,true)
      const a=pos,b=pos-sign*.499
      trim.face(p(min(a,b),sign>0?2.599:2.146,.91),p(max(a,b),sign>0?2.146:2.599,.91),
        p(max(a,b),sign>0?2.283:2.736,.91),p(min(a,b),sign>0?2.736:2.283,.91),oiled)
    }else column(api,r,p,pos,.862,0,ledge-.071,band,s.socle,arcade?.213:.182)
  }
  if(arcade)arch(r,p,l+.204,u-.204,ledge-.089,2.289,.954,band)
  if(flat)strip(trim,p,x,ledge-.101,1.017,2*half+.012,.024,.095,s.ivory)
  return true
}

// Ground-floor porch in Vojvode Putnika. The left opening is backed
// by translucent glass bricks. Keep the right one clear of the stair.
function glassPorch(api,r,p,s,l,u,y,door){
  const {trim,panes,atlas}=r
  const a=l+.137,b=door-1.226,c=u-.137,mid=(a+b)*.5,top=y-.113
  if(b-a<1.34||c-b<2.38)return
  if(r.lod===1){
    api.label(trim,p,mid,1.572,.086,.926,2.034,api.plain,0x90a7a0)
    for(const pos of [a,b,c])api.label(trim,p,pos,top*.5,.948,.22,top,api.plain,s.ivory)
    return
  }
  for(const pos of [a,b,c])column(api,r,p,pos,.876,0,top,s.ivory,s.socle,.219)
  arch(r,p,a+.105,b-.105,top,2.442,.96,s.ivory)
  arch(r,p,b+.105,c-.105,top,2.295,.96,s.ivory)
  api.box(trim,p,mid,1.571,.051,.948,2.038,.096,0xc3c6bd)
  for(let i=0;i<4;i++)for(let j=0;j<9;j++){
    const x=mid+(i-1.5)*.221,v=1.571+(j-4)*.218
    const col=[0xadc8c3,0x94b1b0,0xb2c8c8,0xabbcb8][(i*7+j*3+(j>>1))%4]
    api.label(panes,p,x,v,.109,.21,.209,atlas.rects.glass0,col)
    trim.face(p(x-.096,v+.051,.113),p(x+.073,v+.084,.113),p(x+.081,v+.095,.113),
      p(x-.096,v+.092,.113),0xd7e9e4)
    api.label(trim,p,x-.091,v-.017,.115,.012,.157,api.plain,0x91b0a8)
  }
}

// A low hanging terracotta trough. The leaves spill over the front edge
// and the flower heads face different ways across the length of the pot.
function pelargonium(api,r,p,x,y,index){
  const {trim,panes,atlas}=r
  const pot=index%2?0x965038:0xa36446
  api.box(trim,p,x,y+.803,1.108,1.147,.208,.194,pot,true)
  api.strip(trim,p,x,y+.895,1.226,1.175,.049,.209,0xc3835a)
  api.label(panes,p,x,y+.958,1.244,1.181,.223,atlas.rects.hedgerow)
  const flowers=[0xb03144,0xe7b2a6,0xc93139,0xd86773]
  for(let i=0;i<11;i++){
    const k=i*7+index*5
    const u=x-.525+i*.104,v=y+1.027+sin(k*1.6)*.052,z=1.245+.043*cos(i+index)
    const col=flowers[(i+index*3)%4]
    if(i%2===0){
      const d=.115+.081*cos(k)
      trim.face(p(u-.065,v-.029,z),p(u-.026,v-.184-d,1.261),
        p(u+.072,v-.126,1.283),null,0x4d7235)
    }
    trim.face(p(u-.059,v-.047,z),p(u+.056,v-.026,z+.012),p(u+.052,v+.04,z),
      p(u-.032,v+.052,z-.016),col)
    trim.face(p(u-.037,v+.021,z+.016),p(u+.032,v+.028,z+.019),
      p(u+.011,v+.097,z-.052),null,0xeb8f90)
  }
}

// Rails follow a three-sided path around the slab. Each profile uses
// the same step, deck depth and end points at both non-distant levels.
function railing(api,r,p,kind,tone,origin,z,ux,uz,width,y){
  const {trim}=r
  const point=(u,v,d=0)=>p(origin+ux*u-uz*d,y+v,z+uz*u+ux*d)
  const band=(bottom,top,depth,color)=>{
    trim.face(point(0,bottom,depth),point(width,bottom,depth),point(width,top,depth),point(0,top,depth),color)
    trim.face(point(0,top,depth),point(width,top,depth),point(width,top,-depth),point(0,top,-depth),color)
  }
  const stone=kind===1,wood=kind===2
  const count=stone?max(1,round(width/.292)):wood?max(1,round(width/.205)):max(1,round(width/.777))
  const step=width/count
  if(kind===4){
    band(.129,.179,.035,tone)
    band(.908,.945,.028,tone)
    band(1.022,1.083,.042,tone)
    for(let i=0;i<count;i++){
      const a=i*step,m=a+step*.5
      trim.face(point(a-.018,.091),point(a+.018,.091),point(a+.018,1.042),point(a-.018,1.042),tone)
      let lo=point(m+step*.439,.545),hi=point(m+step*.439-.033,.545)
      for(let k=1;k<=10;k++){
        const v=cos(k*PI*.2),t=sin(k*PI*.2)
        const b=point(m+v*step*.439,.545+t*.399),c=point(m+v*(step*.439-.033),.545+t*.363)
        trim.face(lo,b,c,hi,tone)
        lo=b;hi=c
      }
      trim.face(point(m-.011,.139),point(m+.011,.139),point(m+.011,.931),point(m-.011,.931),tone)
    }
  }else if(stone){
    band(.055,.228,.096,tone)
    band(.962,1.103,.102,tone)
    for(let i=0;i<count;i++){
      const u=(i+.5)*step
      const span=min(.085,step*.4)
      // Turned vase contour. Narrow neck, wider belly, moulded foot.
      let a=point(u-span,.22),b=point(u+span,.22)
      for(const [v,w] of [[.365,.61],[.522,1],[.81,.45],[.97,.97]]){
        const l=point(u-span*w,v),h=point(u+span*w,v)
        trim.face(a,b,h,l,tone,api.plain,[.69,.9,.98,.82])
        a=l;b=h
      }
    }
  }else if(wood){
    band(.22,.304,.026,walnut)
    band(.827,.894,.026,walnut)
    band(1,1.078,.063,oiled)
    for(let i=0;i<count;i++){
      const a=i*step,b=a+min(.154,step*.765),bottom=.111+(i%2)*.013
      const color=i%3?strongTone(tone):tone
      const c=point(a,bottom,.043),d=point(b,bottom,.043)
      trim.face(c,d,point(b,1.012,.043),point(a,1.012,.043),color,api.plain,[.7,.75,.97,.86])
    }
  }else{
    band(.137,.189,.03,tone)
    band(.91,.945,.027,tone)
    band(1.029,1.078,.036,tone)
    for(let i=0;i<count;i++){
      const a=i*step,b=a+step,m=a+step*.5
      const start=point(a,.542)
      // Diamond pickets, plus a structural post at each joint.
      trim.face(point(a-.019,.13),point(a+.019,.13),point(a+.019,1.036),point(a-.019,1.036),tone)
      let lo=start,hi=point(a+.047,.542)
      for(const [u,v,o,t] of [[m,.169,0,.05],[b,.542,-.047,0],[m,.929,0,-.05],[a,.542,.047,0]]){
        const q=point(u,v),j=point(u+o,v+t)
        trim.face(lo,q,j,hi,tone)
        lo=q;hi=j
      }
    }
  }
}
function strongTone(color){
  return color===walnut?0x78533c:color===0x734539?0x895948:0x725243
}

export function balcony19(api,r,e,s,x,y,w,door,garage,pitch){
  if(w<3.55||w>19.9||s.brick||s.site?.deep||s.lamellae||reduced(r,s))return false
  const name=street(s),k=choice(s),paint=s.seed%6===4?s.ivory:s.wallColor
  const floral=roseRow(s.id),wrought=s.id===-754
  const metal=floral||wrought||limeRow(s.id)||s.id===-8089||s.id===-10821
  const stone=!metal&&(turned.has(name)&&(s.site?s.railColour>0xd0d0d0:k%5<3)||
    !s.site&&s.houseType==='villa'&&k%5===2)
  const wood=!stone&&!metal&&(boards.has(name)&&(s.site?s.wood:k%4!==3)||!s.site&&s.wood&&k%4===2)
  const diamond=metal||!stone&&!wood&&(whiteIron.has(name)&&(s.site?s.railColour>0xd0d0d0:k%4<3)||
    !s.site&&k%7===1||s.id===-8585)
  const vaulted=(arches.has(name)&&!garage&&s.seed%6!==3&&w>=6.4&&
    (s.id===-8585||k%3===2)&&s.floors===2)
  if(!(stone||wood||diamond||vaulted))return false
  if(e.tight)return false
  const kind=stone?1:wood?2:wrought?4:3
  const {trim,lod}=r,{p}=e,{box}=api,l=x-w*.5,u=x+w*.5
  const tone=s.railColour||(stone?pale:wood?walnut:whiteIron.has(name)?soft:k%5?slate:s.ivory)
  const z=1.006
  box(trim,p,x,y-.029,.523,w+.12,.187,1.126,paint,true)
  if(s.id===-8089&&y===s.base)glassPorch(api,r,p,s,l,u,y,door)
  if(wrought&&y===s.base&&!garage&&room(e)&&u-door>3.13){
    const a=door+1.126,width=u-a
    box(trim,p,(u+a)*.5,.312,.523,width+.12,.187,1.126,paint,true)
    if(lod===1)api.label(r.panes,p,(u+a)*.5,.961,z,width,1.01,r.atlas.rects.rail0,tone)
    else{
      railing(api,r,p,kind,tone,a,z,1,0,width,.401)
      railing(api,r,p,kind,tone,a,.068,0,1,z-.068,.401)
      railing(api,r,p,kind,tone,u,z,0,-1,z-.068,.401)
      for(const pos of [a,u])box(trim,p,pos,.96,z,.071,1.101,.07,tone,true)
    }
  }
  if(lod===1){
    api.label(r.panes,p,x,y+.565,z,w,1.01,r.atlas.rects.rail0,tone)
    if(stone)api.label(trim,p,x,y+1.051,z+.095,w,.117,api.plain,tone)
    return true
  }
  railing(api,r,p,kind,tone,l,z,1,0,w,y)
  railing(api,r,p,kind,tone,l,.068,0,1,z-.068,y)
  railing(api,r,p,kind,tone,u,z,0,-1,z-.068,y)
  if(floral){
    const count=s.id===397686886||s.id===397686888?4:3
    for(let i=0;i<count;i++){
      const offset=(i+.5)*w/count
      pelargonium(api,r,p,l+offset+.13*sin(i+s.id%5),y,i+s.id%4)
    }
  }
  const thick=stone?.202:wood?.118:.075
  const piers=stone?max(1,round(w/3.396)):1
  for(let i=0;i<=piers;i++){
    const q=l+i*w/piers
    box(trim,p,q,y+.58,z,thick,1.064,thick,tone,true)
    if(stone)box(trim,p,q,y+1.128,z,.248,.079,.249,tone,true)
  }
  if(vaulted&&y===s.base){
    // Align each opening with the windows below. Keep the floor free in
    // front of every threshold. The fascia runs back into the eave.
    const total=max(2,round(w/pitch)),top=s.height-.245
    const span=(w-.217)/total
    const left=l+.1085
    const spring=top-.635
    box(trim,p,x,top-.024,.586,w,.127,1.041,s.ivory,true)
    for(let i=0;i<=total;i++){
      const a=left+i*span
      box(trim,p,a,(top+y)*.5,.906,.242,top-y,.25,s.ivory,true)
      box(trim,p,a,spring,.906,.322,.142,.322,s.ivory,true)
      if(i<total)arch(r,p,a+.116,a+span-.116,top-.075,spring,1.007,s.ivory)
    }
  }
  // The original game already supplies paired posts on this seed group.
  // Do not duplicate them, or put new piers in a driveway or a short bay.
  if((stone||wood)&&room(e)&&!garage&&y===s.base&&w>=6.6&&
    !(s.seed%5===0&&w>7.9)&&(!s.site?.dual||s.id===398400570)&&min(door-l,u-door)>1.37){
    for(const q of [l+.157,u-.157])column(api,r,p,q,.892,s.site?.dual?.415:0,y-.107,s.ivory,s.socle,.207)
  }
  return true
}
