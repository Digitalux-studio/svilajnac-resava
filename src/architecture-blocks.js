// Different apartment types along Svetog Save, Ustanička and the streets
// beyond the centre. The three levels of detail share the same roof lines.
import {marcicRoof,marcicBand,marcicWindow} from './marcic20.js'
const {cos,sin,PI,min,max,floor,round,ceil}=Math
const ivory=0xe8dfcb,iron=0x3e3c39,zinc=0x777671,glass=0x849195
const survey=new Map([
  [397300340,['mansard',0xebd9b9,0xc39c73]],
  [397301332,['pilaster',0xefbc96,0xdaab8b]],
  [397301333,['slab',0xdbba96,0xb68c6f]],
  [397301334,['slab',0xe3ceb2,0xbc906c]],
  [397301335,['slab',0xdacfb8,0xb87e67]],
  [397311029,['bank',0xc5c1b9,0xefe0a4]],
  [397311039,['market',0xe5e3da,0xc6c7c0]],
  [397311027,['twin',0xfffcf4,0xd2d6ce]],
  [397311032,['slab',0xf4ece1,0xe7aba1]],
  [397311023,['twin',0xf6f3eb,0xd2cebf]],
  [397311025,['twin',0xf5f1e9,0xd8d5c8]],
  [397312061,['slab',0xb9826f,0xafa394]],
  [397300994,['slab',0xf3ede7,0xd9cbc0]],
  [397317290,['frame',0xdbdbce,0x9b7e6a]],
  [397683653,['frame',0xe9e8e3,0x92989f]]
])
// Registered footprints share the same facade recipe at each distance.
// [storeys including street level, finish, plaster, trim, street wall]
const frontage7={
  397301801:[1,'hip',0xfff5df,0xe5cfac,3],
  397301802:[2,'hip',0xf6ede2,0xdec8ae,3],
  397301803:[2,'hip',0xeee8db,0xd3c3ad,4],
  397301804:[2,'hip',0xfcf6ea,0xd6c4af,0],
  397301806:[3,'hip',0xedebdf,0x9a7964,3],
  397301807:[2,'hip',0xecebe5,0xd0c5b8,0],
  397301808:[3,'flat',0xd5d5d2,0x737776,3],
  397301809:[2,'hip',0xfff5df,0xe0ab72,0],
  397304904:[2,'hip',0xe6d7be,0xb59e7d,1],
  397304905:[2,'flat',0xc9ab89,0x815c46,5],
  397304907:[4,'hip',0xd3b68e,0xede3cc,0],
  397311043:[1,'hip',0xe5cb90,0xa27152,1],
  397314693:[1,'hip',0xf5ecdf,0xd6c7ae,2],
  397314694:[3,'flat',0xf6e5dc,0xddd4c6,2],
  397317288:[2,'hip',0xf5dfad,0xfff6e2,0],
  397317289:[2,'flat',0xb2b5b6,0x747f87,3],
  397683657:[2,'hip',0xede1cd,0xd1b897,2],
  397312064:[2,'hip',0xf4e4ce,0xba9070,1]
}
const floors7={397311029:6,397311023:4,397311025:4,397312061:5,397300994:4,397683653:5}
export function blockPlan(s){
  const site=frontage7[s.id]
  if(site){
    const [floors,finish,wallColor,accent,side]=site
    const base=s.id===397311043?6.45:s.id===397301801?5.7:s.id===397314693?4.82:4.01
    Object.assign(s,{floors,finish,wallColor,accent,side,base,skin:0,block:'street7',height:base+s.level*(floors-1)})
    return
  }
  if(!s.apartment||s.model||s.mixed||s.court||s.blue||s.pharmacy||s.market)return
  const [block,paint,detail]=survey.get(s.id)||
    [['frame','slab','curve','cornice','terrace'][s.seed%5],s.wallColor,s.accent]
  s.block=block;s.accent=detail;s.wallColor=paint
  s.skin=0
  if(block==='bank'||block==='twin'||block==='market'||block==='pilaster'){
    s.floors=block==='market'?5:4
    s.height=s.base+s.level*(s.floors-1)
    s.finish='flat'
  }
  if(block==='frame'||block==='slab'||!s.simple||block==='mansard')s.finish='flat'
  if(floors7[s.id]){
    s.floors=floors7[s.id];s.height=s.base+s.level*(s.floors-1)
  }
}
function balcony(api,r,p,x,y,w,s,variant,accessories,rnd){
  const {trim,panes,lod,atlas}=r,{box,strip,label,plain,shadeBand}=api
  const l=x-w*.5,t=x+w*.5,full=lod===2
  const rounded=variant==='curve'||variant==='mansard'
  const infill=variant==='slab'||variant==='frame'||variant==='bank'
  const panel=variant==='terrace',d=rounded?1.241:1.042
  if(!full){
    label(panes,p,x,y+.571,d*.67,w,.983,infill?atlas.rects.rail1:atlas.rects.rail0)
    return
  }
  const rail=rounded||variant==='market'||variant==='pilaster'?0x303031:panel?0x62473c:0x696862
  const deck=rounded?0xe9e0cc:0xc7baac
  const wall=variant==='frame'?s.accent:variant==='slab'?s.ivory:0xd8c4a4
  const enclosing=accessories&&rnd()<.117&&!rounded
  shadeBand(trim,p,x,y-.095,.086,w,.43,s.wallColor)
  if(rounded){
    // The outer slab returns round both ends. The handrail uses the same
    // profile and returns to the wall rather than hanging in space.
    const a=min(.603,w*.177)
    const path=[[l,.052],[l,d-a],[l+.15*a,d-.41*a],[l+.46*a,d-.154*a],[l+a,d],
                [t-a,d],[t-.46*a,d-.154*a],[t-.15*a,d-.41*a],[t,d-a],[t,.052]]
    let prev
    const u=p(x,y+.109,.328),v=p(x,y-.128,.328)
    for(let [nx,nz] of path){
      if(prev){
        const [px,pz]=prev
        const q=h=>p(px,y+h,pz),g=h=>p(nx,y+h,nz)
        trim.face(q(-.128),g(-.128),g(.109),q(.109),deck,plain,[.625,.622,.991,.995])
        trim.face(q(.109),g(.109),u,null,deck)
        trim.face(g(-.128),q(-.128),v,null,deck,plain,.524)
        for(let h of [.224,1.098])trim.face(q(h),g(h),g(h+.054),q(h+.054),rail)
        const n=max(1,ceil((Math.abs(nx-px)+Math.abs(nz-pz))/.219))
        for(let j=0;j<n;j++){
          const a=j/n,b=a+.163/n
          const k=(f,h)=>p(px+(nx-px)*f,y+h,pz+(nz-pz)*f)
          trim.face(k(a,.127),k(b,.127),k(b,1.109),k(a,1.109),rail)
        }
      }
      prev=[nx,nz]
    }
    strip(trim,p,x,y+1.162,d+.026,w-2*a,.038,.088,rail)
    box(trim,p,x,y+.003,.117,w,.199,.246,deck,true)
  }else{
    box(trim,p,x,y-.003,d*.5,w+.109,.235,d+.053,deck,true)
    for(let a of [l,t]){
      // A light plaster pier and a darker return at the division between flats.
      const sign=a===l?1:-1
      if(infill){
        box(trim,p,a,y+1.524,d*.443,.116,3.09,d*.916,s.ivory,true)
        label(trim,p,a,y+1.525,d*.916,.076,2.956,plain,wall)
      }else{
        trim.face(p(a,y+.133,.046),p(a,y+.133,d),p(a,y+.882,d),p(a,y+.882,.046),wall)
        trim.face(p(a,y+.133,d),p(a,y+.133,.046),p(a,y+.882,.046),p(a,y+.882,d),wall)
        strip(trim,p,a+sign*.025,y+.572,d,.057,.968,.057,rail)
      }
    }
    if(infill){
      api.coated(r,p,s,l,t,y+.118,y+.927,d+.014,wall,variant==='frame'?3:0,.621,.986)
      strip(trim,p,x,y+.952,d+.062,w+.087,.061,.159,zinc)
      label(trim,p,x,y+.197,d+.036,w,.046,plain,0x81776c)
    }else{
      for(let k=0;k<3;k++)strip(trim,p,x,y+.337+k*.18,d,w,.058,.075,rail)
      const n=max(2,round(w/.766))
      for(let j=1;j<n;j++)label(trim,p,l+j*w/n,y+.577,d,.036,.966,plain,rail)
      strip(trim,p,x,y+.184,d+.045,w,.098,.127,rail)
    }
    if(enclosing){
      const n=max(2,round(w/1.028)),span=w/n
      strip(trim,p,x,y+1.013,d+.034,w,.114,.23,s.ivory)
      for(let i=0;i<n;i++){
        const u=l+(i+.5)*span
        label(panes,p,u,y+1.952,d-.066,span-.032,1.921,atlas.rects[(s.seed+i)%3?'casement2':'casement5'])
        label(trim,p,u-span*.5,y+1.941,d,.046,1.943,plain,ivory)
      }
    }else{
      strip(trim,p,x,y+1.088,d+.042,w+.086,.063,.091,rail)
      for(let j=1;j<=3;j++)label(trim,p,l+j*w/4,y+.971,d+.047,.036,.243,plain,rail)
    }
  }
  if(!enclosing&&accessories){
    const decor=rnd()
    if(decor<(variant==='mansard'?.753:.211)){
      const u=x+(rnd()-.5)*w*.472
      box(trim,p,u,y+.965,d+.064,.886,.18,.172,0x985440,true)
      label(panes,p,u,y+1.11,d+.171,.922,.19,atlas.rects.hedgerow)
      for(let j=-3;j<=3;j++){
        const k=u+j*.117,tip=y+1.163+.073*rnd()
        trim.face(p(k-.049,tip-.03,d+.193),p(k+.059,tip-.042,d+.194),p(k+.027,tip+.05,d+.196),p(k-.037,tip+.04,d+.198),j%2?0xc63440:0xe38b8a)
      }
    }else if(decor<.327&&w>2.456){
      // A small clothes horse and folded textiles over a handrail.
      const u=x+(rnd()-.5)*.97,z=d+.074
      for(let k=0;k<3;k++){
        const l=u+k*.366-.563,w=.317,h=.384+rnd()*.36
        const a=p(l,y+1.096,z),b=p(l+w,y+1.096,z)
        trim.face(p(l+.03,y+1.096-h,z+.035),p(l+w-.04,y+1.076-h,z+.045),b,a,[0xe6e0cf,0xb1c4c7,0x9a6966][k],plain,[.74,.69,1,1])
        trim.face(a,b,p(l+w,y+1.139,z-.131),p(l,y+1.139,z-.131),0xd3d3c9)
      }
    }else if(decor<.395&&w>2.654){
      const shade=(s.seed%4)+1,uv=atlas.rects['awning'+shade]
      if(uv){
        panes.face(p(l+.152,y+2.262,d+.13),p(t-.152,y+2.262,d+.13),p(t-.152,y+2.81,.03),p(l+.152,y+2.81,.03),0xffffff,uv)
        label(panes,p,x,y+2.167,d+.139,w-.309,.178,uv)
      }
    }
  }
}
// Only street sides carry the additional silhouettes and reveal trim.
// Colours and windows come out of the existing four building meshes.
function street7(api,r,e,s,i,bldg,shop,occupied,rnd){
  const {trim,panes,atlas,lod}=r,{box,strip,label,plain,storefront,condenser,downpipe}=api
  const {p,len:w}=e,{id,base,height:H,accent,level}=s,c=w*.5,full=lod===2
  const street=i===s.side||occupied
  const chapel=id===397301801,ornate=id===397311043,baker=id===397301808
  const blank=chapel||ornate
  const dark=0x524a42
  if(w<1.46)return
  if(ornate&&(street||i===0))marcicBand(api,r,e,s)
  if(street&&!occupied&&shop&&!blank)storefront(r,e,s,bldg.name,rnd)
  if(full&&street){
    downpipe(r,p,.16,H)
    strip(trim,p,c,H-.17,.27,w+.04,.21,.32,accent)
    strip(trim,p,c,H-.042,.34,w+.09,.088,.36,ivory)
    if(!blank)strip(trim,p,c,3.56,.22,w,.16,.28,accent)
  }
  if(street&&id===397317289){
    // The post bank has a segmented, gently bowed dark-glass upper floor.
    const n=7,x=j=>.37+(w-.74)*j/n,z=j=>.14+.63*sin(PI*j/n)
    const y=3.54
    for(let j=0;j<n;j++){
      const at=(k,h)=>p(x(k),h,z(k))
      panes.face(at(j,y),at(j+1,y),at(j+1,H),at(j,H),0x506c97,atlas.rects.glass0)
      trim.face(at(j+1,y),at(j,y),p(x(j),y),p(x(j+1),y),0x414c57)
      trim.face(at(j,H),at(j+1,H),p(x(j+1),H),p(x(j),H),0x737881)
      if(full)for(let h of [y,(H+y)*.5,H-.08])trim.face(at(j,h),at(j+1,h),at(j+1,h+.09),at(j,h+.09),0xb6bec2)
    }
    for(let j=0;j<=n;j++)box(trim,p,x(j),(H+y)*.5,z(j),j===0||j===n?.54:.087,H-y,.166,0xaab2b7)
    return
  }
  const bays=street?(ornate||chapel?3:baker?2:id===397317288?6:round(w/3.33)):round(w/4.15)
  const n=max(1,bays),step=w/n
  if(street&&blank){
    const plinth=ornate?1.48:.71
    strip(trim,p,c,plinth*.5,.08,w,plinth,.1,ornate?0xb58c5d:0xc5b79e)
    strip(trim,p,c,plinth,.18,w,.13,.24,accent)
    if(full)for(let j=0;j<=n;j++){
      const x=j===0?.26:j===n?w-.26:j*step
      strip(trim,p,x,(H+plinth)*.5,.156,.26,H-plinth,.19,accent)
      if(ornate&&(j===0||j===n))for(let k=0;k<11;k++)label(trim,p,x,plinth+.26+k*.399,.188,.47,.347,plain,ivory)
    }
  }
  if(street&&(baker||id===397301809||id===397301802||id===397314694)){
    const half=w*.261,peak=H+(baker?1.88:.93)
    const a=p(c-half,H-.13,.24),b=p(c+half,H-.13,.24),t=p(c,peak,.24)
    trim.face(a,b,t,null,s.wallColor)
    trim.face(p(c-half-.11,H-.06,.27),p(c,peak+.16,.27),p(c+half+.11,H-.06,.27),null,accent)
    trim.face(p(c-half-.11,H-.06,.26),p(c+half+.11,H-.06,.26),p(c,peak+.16,.26),null,accent)
    trim.face(p(c-half+.04,H-.025,.29),p(c+half-.04,H-.025,.29),p(c,peak-.032,.29),null,s.wallColor)
    if(baker)label(panes,p,c,H+.61,.325,.56,.73,atlas.rects.w14)
  }
  if(street&&id===397317288){
    for(let x of [w*.265,w*.735]){
      const h=H-.16,b=w*.134
      trim.face(p(x-b,h,.41),p(x+b,h,.41),p(x,H+1.07,.41),null,ivory)
      trim.face(p(x-b*.76,h+.115,.43),p(x+b*.76,h+.115,.43),p(x,H+.85,.43),null,0xe8ce94)
      strip(trim,p,x,h,.52,2*b+.15,.14,.56,ivory)
    }
    strip(trim,p,c,base,.91,w,.15,.97,ivory)
    strip(trim,p,c,base+.85,.9,w,.113,.22,ivory)
    if(full)for(let x=.27;x<w-.1;x+=.34)label(trim,p,x,base+.436,.84,.108,.8,plain,ivory)
  }
  for(let f=street&&!blank?1:0;f<s.floors;f++){
    const y=f?base+(f-1)*level:0
    if(street&&baker){
      const width=f===1?w-.06:w*.64,d=f===1?1.11:.94
      box(trim,p,c,y-.108,d*.5,width,.192,d,0xdad9cf,true)
      const rail=f===1?0x585b5b:0xdcdedb
      if(full){
        for(let h of [.09,.94])strip(trim,p,c,y+h,d,width,.052,.053,rail)
        for(let x=c-width*.5;x<c+width*.5;x+=.18)label(trim,p,x,y+.516,d-.014,.027,.88,plain,rail)
        for(let x of [c-width*.5,c+width*.5])box(trim,p,x,y+.93,d*.5,.051,.059,d,rail)
        if(f===1)condenser(r,p,c-.77,y+2.43,.04)
      }else label(panes,p,c,y+.49,d,width,.97,atlas.rects.rail0)
    }
    if(street&&id===397314694&&f===1){
      const u=(w-1.05)/5
      for(let k=0;k<5;k++)label(panes,p,.525+(k+.5)*u,y+1.49,.126,u-.084,2.18,atlas.rects.glass0)
      continue
    }
    for(let k=0;k<n;k++){
      const x=(k+.5)*step,width=min(step*.63,blank?1.83:baker?1.39:1.73)
      const height=blank?2.49:baker?2.24:1.61,mid=blank?(ornate?3.21:2.62):y+2.47-height*.5
      if(width<.63)continue
      const top=mid+height*.5
      label(panes,p,x,mid,.088,width,height,atlas.rects[blank?'w4':(k+f)%2?'w14':'w12'])
      const cornerSide=ornate&&i===0&&k===n-1
      if(street&&ornate||cornerSide)marcicWindow(api,r,p,x,width,mid,height,s,cornerSide)
      if(full&&(street||cornerSide)){
        for(let sign of [-1,1])strip(trim,p,x+sign*(width+.085)*.5,mid,.146,.091,height+.14,.143,blank&&!ornate?accent:ivory)
        strip(trim,p,x,mid-height*.5,.24,width+.38,.106,.25,accent)
        if(!ornate)strip(trim,p,x,top+.053,.168,width+.21,.101,.18,accent)
        if(chapel)for(let d of [-1,0,1])label(trim,p,x+d*.62,H-.81,.089,.31,.28,plain,dark)
        if(!blank&&(baker||id===397301804||id===397300994))label(panes,p,x,top-.53,.121,width,1.06,atlas.rects.shade0)
        if(id===397304907&&(k===1||k===n-2))balcony(api,r,p,x,y,step-.21,s,'frame',false,rnd)
      }
    }
  }
}
export function apartment(api,r,e,s,rank,i,bldg,shop,occupied,rnd){
  const {trim,panes,lod,atlas}=r,{box,strip,label,coated,plain,doorway,storefront,condenser,downpipe,shadeBand}=api
  const {height:H,base,level,seed,block,wallColor,accent}=s
  const {len:w,p}=e,c=w*.5
  if(block==='street7')return street7(api,r,e,s,i,bldg,shop,occupied,rnd)
  const front=rank===0||occupied,full=lod===2,rounding=block==='curve'||block==='mansard'
  if(shop&&!occupied)storefront(r,e,s,front?bldg.name:undefined,rnd)
  if(w<1.828)return
  const rich=front||rank===1||block==='mansard'&&w>19||block==='market'&&(i===0||i===6)
  const entrance=rank===0&&!shop&&w>5.361
  const stately=block==='pilaster',bank=block==='bank',stairs=block==='twin',market=block==='market'
  const n=stately&&w>27?10:stairs&&w>24?12:market&&w>21?8:max(1,min(22,round((w-.496)/(rounding?3.794:block==='terrace'?3.054:3.482))))
  const span=(w-.572)/n
  const center=j=>.286+(j+.5)*span
  const stair=rich&&n>=6&&!rounding&&!market&&!stairs&&!stately&&!bank&&block!=='terrace'?floor((n-1)*.5):-1
  const pair=j=>stairs&&n>=10&&(j===floor(n*.223)||j===n-1-floor(n*.223))
  const visibleBalcony=!stairs&&(front&&w>5.86||rank===1&&n>4||rank===2&&n>5&&w>25&&i%2===1||market&&[0,4,6].includes(i)||stately&&n>=6)
  if(full){
    if(!shop&&rich)downpipe(r,p,.182,H)
    strip(trim,p,c,H-.122,.309,w,.223,.374,ivory)
    strip(trim,p,c,H-.021,.349,w,.093,.147,zinc)
    if(!shop)strip(trim,p,c,.442,.061,w,.086,.106,s.socle)
    if(front||w>14.8){
      for(let u of [.213,w-.213]){
        const start=shop?base-.199:.434
        strip(trim,p,u,(start+H)*.5,.166,.306,H-start,.179,block==='frame'?accent:s.ivory)
      }
    }
    if(market&&w>5&&(shop||i===0||i===6)){
      // A shallow red pantile canopy above the glazing at Ustanička 19.
      const z=.934,h=base-.473
      r.tile.face(p(-.06,h,z),p(w+.067,h,z),p(w,base+.041),p(0,base+.041),0xf0bd9e,[0,0,w*.28,.312])
      trim.face(p(0,base-.034),p(w,base-.034),p(w,h-.081,z),p(0,h-.081,z),0x563f2e)
      strip(trim,p,c,h-.036,z+.093,w+.172,.153,.209,0x664b35)
    }
    if(bank&&shop&&w>6){
      coated(r,p,s,0,w,3.49,base,.127,0x595855,4,.775,.51)
      strip(trim,p,c,3.54,.57,w,.19,.58,ivory)
    }
    if(bank&&i===2){
      for(let t of [-1,1]){
        const k=c+t*span*1.44
        label(trim,p,k,(H+base)*.5,.021,span*1.14,H-base,plain,accent)
        strip(trim,p,k+t*span*.58,(H+base)*.5,.13,.102,H-base,.14,0x817a6d)
      }
      label(trim,p,c,(H+base)*.5,.023,span*.58,H-base,plain,0x656164)
    }
    if(stately&&n>=4){
      const start=shop?base-.248:.418
      for(let j of (n===10?[0,3,4,7,8,10]:[0,1,n-1,n])){
        const x=.286+j*span
        strip(trim,p,x,(start+H)*.5,.205,.376,H-start,.225,0xf6ebd5)
        for(let f=1;f<s.floors;f++){
          const y=base+(f-1)*level
          box(trim,p,x,y+.219,.162,.517,.197,.347,ivory)
          strip(trim,p,x,y+2.767,.314,.577,.273,.289,ivory)
        }
      }
      for(let h of [base,H-.466,H-.243])box(trim,p,c,h,.179,w+.303,.136,.423,0xf3ecd9)
    }
    if(stair>=0){
      const x=center(stair),lo=shop?base-.016:.456
      coated(r,p,s,x-span*.43,x+span*.43,lo,H-.172,.083,0x5a4c41,3,.733,.954)
      for(let u of [-1,1])strip(trim,p,x+u*span*.446,(lo+H)*.5,.267,.138,H-lo,.27,s.ivory)
    }
  }
  for(let f=shop?1:0;f<s.floors;f++){
    const y=f?base+(f-1)*level:0
    const filled=new Set()
    if(f&&full){
      strip(trim,p,c,y-.102,.164,w,.192,.181,block==='slab'?accent:ivory)
      if(front||rank===1)shadeBand(trim,p,c,y-.198,.019,w,.251,wallColor)
    }
    for(let j=0;j<n;j++){
      const x=center(j)
      if(!f&&entrance&&j===(stair>=0?stair:floor(n*.5))){
        doorway(r,p,s,x,e.tight?.081:.43,1,full&&!e.tight)
        if(full){
          if(e.len>9.145&&!e.tight)box(trim,p,x,2.998,.506,2.98,.188,1.241,accent,true)
          strip(trim,p,x,2.117,.189,.103,1.042,.106,0xcca375)
        }
        continue
      }
      if(pair(j)){
        const start=y+.012,center=(f?level:base)*.5+y
        const glassH=f?level-.143:base-.203
        strip(trim,p,x,center,.246,2.057,glassH+.051,.294,0x5a625e)
        label(panes,p,x,center,.403,1.816,glassH,atlas.rects.glass0,0xaff2f8)
        if(full){
          for(let u of [-.906,-.298,.298,.906])strip(trim,p,x+u,center,.382,.064,glassH,.108,0xece8dc)
          for(let y1 of [start+.051,center+.26])strip(trim,p,x,y1,.384,1.91,.082,.107,0xe6e1ce)
        }
        continue
      }
      if(j===stair){
        const h=min(2.78,f?level-.328:base-.377)
        const open=y+(f?1.427:1.644)
        label(panes,p,x,open,.156,span*.59,h,atlas.rects.glass1,0xcad0c7)
        if(full){
          for(let u of [-1,0,1])strip(trim,p,x+u*.291*span,open,.199,.062,h+.263,.146,iron)
          for(let v of [-.456,.486])strip(trim,p,x,open+v*h,.209,.619*span,.068,.123,0x857768)
        }
        continue
      }
      const regular=n>5?(j===1||j===n-2):j===n-1&&n>=2
      const extra=rounding&&n>=4&&(j===0||j===n-2||n>=8&&j===4)
      const slot=stately?f===s.floors-1&&(j===3||j===n-3):bank?i!==2&&(j===0||j===n-1):
        market?j===0||j===1||j===n-2||j===n-1:rounding?extra||n<4&&regular:regular||block==='terrace'&&j%5===2
      const bay=f>0&&visibleBalcony&&slot
      const expanded=bay&&rounding&&j+1<n&&!filled.has(j)
      const twin=filled.has(j)
      if(expanded)filled.add(j+1)
      const w=min(span-.466,bay?2.419:twin?2.278:block==='terrace'?2.131:stately?1.422:market&&j===floor(n/2)?1.173:1.877)
      if(w<.544)continue
      const h=bay?2.222:1.546,top=y+2.452,yc=top-h*.5
      // Rollers in the same stair bay tend to be fitted from the same series.
      const k=[4,6,12,14,16,18,18,12,16][floor(rnd()*9)]
      if(full&&rich){
        if(f&&(block==='frame'&&j%4===2||block==='cornice'&&j%3===1)){
          coated(r,p,s,x-span*.438,x+span*.438,y+.027,y+level-.231,.026,accent,block==='frame'?3:0,.86,.95)
        }
        label(trim,p,x,yc,.048,w+.201,h+.166,plain,0x554e46)
        for(let a of [-1,1])strip(trim,p,x+a*(w*.5+.053),yc,.141,.09,h+.163,.146,s.ivory)
        strip(trim,p,x,top+.044,.159,w+.247,.108,.164,s.ivory)
        strip(trim,p,x,top-h-.032,.194,w+.23,.078,.201,0xd9cfc0)
        if(block==='cornice'||stately){
          strip(trim,p,x,top+.163,.216,w+.374,.099,.229,ivory)
          strip(trim,p,x,top+.213,.248,.271,.146,.161,ivory)
        }
      }
      label(panes,p,x,yc,.083,w,h,atlas.rects['w'+k])
      if(bay){
        const width=expanded?span*1.923:span-.153,u=x+(expanded?span*.5:0)
        balcony(api,r,p,u,y,width,s,block,rich,rnd)
      }else if(full&&rich&&f&&!twin){
        if(stairs?(j+2*f)%5!==1:(j+f+seed)%5===1){
          const h0=stairs?1.04+.49*rnd():.332+rnd()*.826
          label(panes,p,x,top-h0*.5,.125,w,h0,atlas.rects['shade'+(seed%3)])
        }
        if(rnd()<(stairs?.06:.212))condenser(r,p,x+.426,y+.477,.043)
      }
    }
  }
}

// The penthouse and three different attic forms use a mitred inner contour.
// Offset distance tapers at the very short returns in mapped shop courtyards.
export function blockRoof(api,r,poly,edges,s){
  if(s.id===397311043&&edges.length===6)return marcicRoof(api,r,poly,edges,s)
  const {trim,wall,lod,panes,atlas}=r
  const {label,strip,box,plain,terrace,edge,coated}=api
  const {block,height:H}=s
  const copper=block==='mansard',raised=block==='twin',tile=block==='market'||block==='bank'
  if(block==='pilaster'){
    terrace(r,poly,H,0x85715e)
    if(lod)for(let {p,len:w}of edges){
      strip(trim,p,w*.5,H+.044,.266,w+.083,.243,.358,0xe5d6ba)
      strip(trim,p,w*.5,H+1.093,.16,w+.112,.168,.395,0xeeddc7)
      if(lod===2){
        const n=max(1,round(w/2.91))
        for(let j=0;j<=n;j++){
          const x=w*j/n
          box(trim,p,x,H+.578,.037,.314,1.064,.272,0xf4e8cf,true)
          box(trim,p,x,H+1.138,.048,.42,.181,.487,ivory,true)
        }
        const slots=max(1,round(w/.354))
        for(let k=0;k<slots;k++){
          const x=w*(k+.5)/slots
          for(let sign of [-1,1]){
            const y=H+.561
            const a=x+.051*sign,b=x-.051*sign
            trim.face(p(a,y+.431*sign,.098),p(b,y+.431*sign,.098),p(x-.101*sign,y,.098),p(x+.101*sign,y,.098),0xebe3cc)
          }
        }
      }
    }
    return true
  }
  if(!copper&&!raised&&!tile)return false
  const h=raised?2.794:copper?2.91:2.363
  const color=copper?0x415956:tile?0x8a543d:0xe5dfd3
  const upper=poly.map(([x,z],j)=>{
    const e=edges[j],a=edges[(j+edges.length-1)%edges.length]
    const offset=min(raised?1.675:1.264,e.len*.215,a.len*.215)/max(.483,1+e.nx*a.nx+e.nz*a.nz)
    return [x-offset*(e.nx+a.nx),z-offset*(e.nz+a.nz)]
  })
  terrace(r,upper,H+h,raised?0x838078:color)
  const peak=a=>[a[0],H+h,a[1]]
  for(let i=0;i<edges.length;i++){
    const {len:w,p}=edges[i],a=upper[i],b=upper[(i+1)%upper.length]
    const inset=edge(a,b)
    if(!inset)continue
    if(raised){
      trim.face(p(0,H),p(w,H),[b[0],H,b[1]],[a[0],H,a[1]],0x847970)
      const q=inset.p,d=inset.len
      coated(r,q,s,0,d,H,H+h,.02,color,0,.658,.975)
      if(lod){
        const n=max(1,round(d/3.182))
        const span=d/n
        for(let j=0;j<n;j++){
          const x=(j+.5)*span
          label(panes,q,x,H+1.496,.093,min(1.651,span-.255),1.482,atlas.rects['w'+[12,18,14][j%3]])
          if(lod===2)strip(trim,q,x,H+.709,.156,min(1.779,span-.179),.083,.121,0xbab9b2)
        }
        strip(trim,q,d*.5,H+h,.221,d+.257,.163,.331,zinc)
        strip(trim,p,w*.5,H+.184,.17,w,.418,.38,0xe7ded3)
        strip(trim,p,w*.5,H+.922,.114,w,.056,.086,zinc)
        if(lod===2)for(let j=.16;j<w;j+=1.053)label(trim,p,j,H+.681,.121,.045,.572,plain,iron)
      }
      continue
    }
    const roof=tile&&lod?r.tile:trim
    roof.face(p(0,H),p(w,H),peak(b),peak(a),tile&&lod?0xf0bfaa:color,lod?[0,0,w/4,.724]:plain,[.69,.69,.95,.95])
    if(!lod||w<3.56)continue
    strip(trim,p,w*.5,H-.07,.298,w+.068,.203,.359,copper?0x405552:0x9b8375)
    if(copper&&lod===2){
      for(let u=1.32;u<w-1.32;u+=.56)
        trim.face(p(u,H,.029),p(u+.033,H,.029),p(u+.033,H+h,-1.223),p(u,H+h,-1.223),0x2c433f)
    }
    const n=copper?(w>=32?6:3):max(1,round((w-2.36)/4.679)),span=(w-2.65)/n
    for(let j=0;j<n;j++){
      const x=1.325+(j+.5)*span
      const width=min(copper?2.921:1.749,span-.311)
      const z=-.122
      if(width<.822)continue
      const frame=copper?0x536d66:0xe5d3b5
      box(trim,p,x,H+1.018,-.708,width,.985,1.137,frame,true)
      label(panes,p,x,H+1.033,z+.045,width-.18,.947,copper?atlas.rects.glass0:atlas.rects['w'+[4,6,14][(j+1)%3]])
      strip(trim,p,x,H+.513,z+.128,width+.12,.106,.194,frame)
      if(copper){
        const a=width*.5-.073,b=.851,level=H+1.485
        const q=(i,d=0,back=0)=>p(x-(a+d)*cos(PI*i/12),level+(b+d)*sin(PI*i/12),z+.078+back)
        for(let k=0;k<12;k++){
          trim.face(p(x,level,z+.019),q(k+1,0,-.037),q(k,0,-.037),null,0x35454b)
          trim.face(q(k,0),q(k+1,0),q(k+1,.116),q(k,.116),0x739084)
          trim.face(q(k,.116),q(k+1,.116),q(k+1,.116,-1.011),q(k,.116,-1.011),color)
        }
        for(let k of [-1,0,1]){
          const height=k===0?1.759:1.634
          strip(trim,p,x+k*a*.51,H+.536+height*.5,z+.099,.063,height,.077,0x7e9e98)
        }
        strip(trim,p,x,level,z+.091,width-.057,.075,.084,frame)
      }else box(trim,p,x,H+1.581,z-.468,width+.191,.187,1.228,0x87604b,true)
    }
  }
  return true
}
