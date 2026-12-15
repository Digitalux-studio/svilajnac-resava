// North-facing garden facade at Radomira Bisića 6. The entrance and
// collision outline stay on the original parcel. See IZVORI20.md.
// The walls, projections and roofs use the same batches as the neighbours.
const {PI,cos,sin}=Math
const plaster=0xf5cc68, chalk=0xfff7df, oak=0x633827, brass=0xc09750
export function bayHouse(api,r,e,s){
 const {box,label,coated,condenser,edge,downpipe}=api
 const {panes,wall,tile,trim,lod,atlas}=r,{p,len:L}=e,H=s.height
 const full=lod===2
 coated(r,p,s,0,L,-.22,H,0,plaster,0,.7,.94)
 const band=(f,w,y,z,d,h,c)=>box(trim,f,w/2,y,z,w,h,d,c)
 function arch(f,x,y,radius,depth,tone){
   const n=full?14:7
   const arc=(i,w,d)=>f(x-w*cos(PI*i/n),y+w*sin(PI*i/n),d)
   for(let i=0;i<n;i++){
     trim.face(arc(i+1,radius,depth),arc(i,radius,depth),f(x,y,depth),null,tone)
     trim.face(arc(i+1,radius,depth+.034),arc(i+1,radius+.108,depth+.034),arc(i,radius+.108,depth+.034),arc(i,radius,depth+.034),chalk)
     if(full&&i%3===1)trim.face(f(x,y,depth+.011),arc(i+.18,radius,depth+.011),arc(i,radius,depth+.011),null,0xb29d81)
   }
 }
 function window(f,x,y,w,h,blind){
   box(trim,f,x,y,.046,w+.22,h+.21,.113,chalk)
   label(panes,f,x,y,.111,w,h,atlas.rects[blind?'shade1':'glass0'],blind?0xfff9ed:0xc7d5dd)
   if(!blind)box(trim,f,x,y,.135,.064,h,.077,chalk)
   box(trim,f,x,y-h/2-.095,.099,w+.39,.11,.32,chalk)
   box(trim,f,x,y+h/2+.09,.096,w+.25,.146,.131,chalk)
 }
 if(lod){
   roseBorder20(trim,p,L,full)
   for(const y of [s.base-.41,s.base-.16,H-.24])band(p,L,y,.065,.14,.133,chalk)
   band(p,L,.39,.062,.15,.85,0x967454)
   band(p,L,H-.085,.115,.26,.154,oak)
   for(const x of [L*.364,L*.502,L*.64]){
     window(p,x,2.03,1.64,1.45,x<L*.6)
     window(p,x,s.base+1.29,1.52,1.28,x>L*.46)
   }
   if(full){
     condenser(r,p,L*.433,H-1.81,.07)
     for(const x of [.17,L-.17])downpipe(r,p,x,H)
   }
 }
 for(const x of [L*.173,L*.827]){
   const half=2.56,apothem=1.13,deck=H+.34
   const pt=(i,y,m=1)=>p(x-half*cos(i*PI/3)*m,y,apothem*sin(i*PI/3)*m)
   for(let i=0;i<6;i++){
     const top=pt(i,deck,1.1),next=pt(i+1,deck,1.1)
     tile.face(top,next,p(x,deck+2.24,0),null,lod?0xbd9589:0xb35c38,[0,0,1.53,0,.765,1.38])
     if(i>=3)continue
     const a=pt(i,0),b=pt(i+1,0)
     const {p:f,len:w}=edge([a[0],a[2]],[b[0],b[2]])
     coated(r,f,s,0,w,-.16,deck,-.005,plaster,0,.64,1)
     if(!lod)continue
     band(f,w,.37,.034,.15,.81,0x9b7357)
     band(f,w,deck-.084,.066,.24,.18,oak)
     for(const y of [s.base-.39,s.base-.16,deck-.3])band(f,w,y,.066,.176,.126,chalk)
     // Open lower loggia and square piers with a darker inner return.
     const floor=.38,ww=w-.405,ceiling=s.base-.39
     label(trim,f,w*.5,(floor+ceiling)/2,.025,ww,ceiling-floor,api.plain,0x645749)
     label(trim,f,w*.5,(floor+ceiling)/2-.15,.032,ww-.076,ceiling-floor-.32,api.plain,0x837160)
     box(trim,f,w*.46,1.89,.048,ww*.73,2.18,.031,0x685545)
     label(panes,f,w*.46,1.89,.083,ww*.69,2.075,atlas.rects.glass0,0xa18f73)
     label(trim,f,w*.46,1.89,.094,.053,2.126,api.plain,oak)
     box(trim,f,w*.5,ceiling-.187,.056,ww,.091,.109,0xa89273)
     for(const xx of [.132,w-.132])
        box(trim,f,xx,(ceiling+floor)/2,.073,.231,ceiling-floor,.152,plaster)
     band(f,w,floor,.115,.233,.139,chalk)
     band(f,w,floor+.85,.139,.171,.098,chalk)
     band(f,w,floor+.927,.151,.179,.055,0x493734)
     const bars=full?Math.max(3,Math.round(ww/.23)):3
     for(let j=1;j<=bars;j++){
       const xx=.205+j*ww/(bars+1)
       box(trim,f,xx,floor+.432,.131,.075,.741,.083,chalk)
       if(full)box(trim,f,xx,floor+.365,.131,.122,.247,.117,chalk)
     }
     const y=s.base+.015,h=1.73,rad=(w-.45)/2
     box(trim,f,w/2,y+h*.5,.017,rad*2,h,.05,0x443a30)
     arch(f,w/2,y+h,rad,.052,0x493b32)
     label(panes,f,w/2,y+.98,.06,rad*1.3,1.21,atlas.rects.glass0,0x70645a)
     for(const u of [.142,w-.142]){
       box(trim,f,u,y+h/2,.073,.217,h,.178,plaster)
       box(trim,f,u,y+h,.078,.28,.118,.237,chalk)
     }
     band(f,w,y+.09,.145,.285,.193,chalk)
     band(f,w,y+.894,.163,.202,.134,chalk)
     band(f,w,y+.986,.167,.181,.055,0x493734)
     const n=full?Math.round(w/.217):4
     for(let j=1;j<n;j++){
       box(trim,f,j*w/n,y+.5,.16,.087,.69,.101,chalk)
       if(full)box(trim,f,j*w/n,y+.4,.155,.129,.246,.142,chalk)
     }
   }
   if(lod)box(trim,p,x,deck+2.33,0,.093,.51,.095,brass,true)
 }
}

// The two beds sit between the bays. Shared wall trim provides vertex
// colours, light and shadow. Geometry shrinks to a few crowns at mid LOD.
function roseBorder20(trim,p,L,full){
  let state=13726
  const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  function crown(x,y,z,w,h,t,b,light){
    const n=full?6:4
    const rim=k=>p(x+w*cos(2*PI*k/n+t),y,z+w*sin(2*PI*k/n+t))
    const top=p(x,y+h,z),base=p(x,y-h,z)
    for(let i=0;i<n;i++){
      trim.face(rim(i+1),rim(i),top,null,i%3?light:b)
      trim.face(rim(i),rim(i+1),base,null,b)
    }
  }
  const blooms=[[0x8b2230,0xe54150],[0xb77812,0xffdc53],[0xad3a56,0xf77888]]
  for(let i=0;i<10;i++){
    const x=L*.5+(i-4.5)*.635+(i<5?-.87:.87),z=.68+.07*cos(i*1.48)
    const y=.54+.094*sin(i*3.84)
    crown(x,y,z,.396,.59,i,0x48642d,0x91a84f)
    const [dark,light]=blooms[(i*17+1)%3]
    for(let k=0;k<(full?5:2);k++){
      const a=k*2.399+i,v=x+.337*cos(a),u=z+.312*sin(a)
      const h=1.08+.46*r()
      if(full)crown(v,h-.32,u,.199,.389,a,0x42672c,0x8da849)
      crown(v,h,u,full?.096:.159,.112,a,dark,light)
    }
  }
}
