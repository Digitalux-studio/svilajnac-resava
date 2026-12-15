// Pop Lukina. Two unassigned shop buildings, with a short return facing
// the street and narrower bays in the passage. The listings document the
// local joinery, not a tenant or a house number. See IZVORI-TRAGOVI20.md.
const first=397302252,second=397302253
export function lukina20(id,index,alreadyShop){
  if(id===first){
    if(index===4)return 'front'
    if(alreadyShop&&(index===1||index===2))return 'passage'
  }
  if(id===second){
    if(index===7)return 'front'
    if(alreadyShop&&(index===4||index===0))return 'passage'
  }
}

// The 64 x 96 gap between awning4 and rail1 in the city atlas.
// Partial coverage in the alpha channel keeps the existing glass reflection.
export function fabric20({paint,ctx,fill,fade}){
  paint('curtain20',1472,2000,64,96,(w,h)=>{
    fill(fade('#575451','#e6ddcf',0,h),0,0,w,h)
    for(let u=0;u<w;u++){
      const phase=u*.78+Math.sin(u*.21)*.65
      const v=Math.round(179+27*Math.sin(phase)+11*Math.sin(phase*2.1))
      fill('rgb('+v+','+(v-7)+','+(v-19)+')',u,0,1,h)
    }
    fill(fade('#16181cb8','#29262000',0,27),0,0,w,27)
    fill(fade('#35332f00','#34322c55',55,h-55),0,55,w,h-55)
    for(const y of [8,85,88])fill('#ede4d651',0,y,w,1)
    ctx.globalCompositeOperation='destination-out'
    fill('#0007',0,0,w,h)
  })
}

export function popBay20({box,strip,label},r,e,s,mode,door,j,x,w,doorW){
  const {trim,panes,atlas:{rects}}=r,hi=r.lod===2
  // Use the same setback as the original ground-floor entrance throughout,
  // including the transom above 3.07 m on the narrow lane.
  const p=(u,y,v=0)=>{const q=e.p(u,0,v);q[1]=y;return q}
  const left=x-w*.5,right=x+w*.5,small=s.id===second,outer=mode==='front'
  const frame=small?0x57453d:j===1?0x453e38:0x694a3b
  const joint=0x352f2a,edge=0x89725c,stone=small?0xa89d8c:0xbbad9b
  const sill=small?.35:.273,rail=2.437,head=Math.min(3.184,s.base-.81)
  const line=(x,y,z,w,h,col)=>strip(trim,p,x,y,z,w,h,.047,col)
  const panel=(x,y,w,h,uv,c)=>label(panes,p,x,y,.093,w,h,rects[uv],c)
  const post=(u,b,t,a=.066)=>{
    if(hi)box(trim,p,u,(b+t)*.5,.115,a,t-b,.084,frame)
    else line(u,(b+t)*.5,.157,a,t-b,frame)
  }
  const top=(a,b)=>{
    panel((a+b)*.5,(rail+head)*.5,b-a,head-rail,small?'glass2':'glass0',0xc9c3b8)
  }
  if(hi)box(trim,p,x,(head+.025)*.5,.025,w+.105,head+.025,.093,joint)
  else line(x,head*.5,.073,w+.104,head,joint)
  const display=(a,b,side)=>{
    const count=Math.max(1,Math.round((b-a)/(outer?2.4:1.77))),dx=(b-a)/count
    for(let k=0;k<count;k++){
      const lo=a+dx*k,mid=lo+dx*.5
      // Curtains gather at a jamb. Split the glass itself so there is no
      // coplanar decal or transparent surface to sort in the narrow passage.
      const rightPull=outer?k===count-1:side===1
      const amount=outer?k===0?(small?.31:.71):k===count-1?(small?.68:.33):0
        :!small&&j===1?((rightPull?k+1===count:k===0)?1:rightPull?.49:.24)
        :k===0&&side<0?(small?.57:.4):0
      const panelY=(sill+rail)*.5,span=amount*dx
      const cell=outer&&k===count-2?'display5':(j+k+side+3)%3?'display6':'glass2'
      if(span)panel(rightPull?lo+dx-span*.5:lo+span*.5,panelY,span,rail-sill,
        'curtain20',small?0xdfdfca:k%2?0xf4eadb:0xffffff)
      if(amount<1)panel(mid+(rightPull?-span:span)*.5,panelY,dx-span,rail-sill,cell,0xddd3c2)
      top(lo,lo+dx)
      if(k)post(lo,sill,head)
      if(hi){
        line(mid,sill+.021,.134,dx,.042,frame)
        line(mid,rail-.037,.129,dx,.038,joint)
      }
    }
    const mid=(a+b)*.5,span=b-a
    if(hi)box(trim,p,mid,sill*.5,.082,span,sill,.169,stone)
    else line(mid,sill*.5,.158,span,sill,stone)
    line(mid,sill,.188,span,.047,edge)
  }
  if(door){
    // Reuse the original bay centre, door width and reveal. The ceramic
    // threshold has less projection than the former full concrete step.
    const a=x-doorW*.5,b=x+doorW*.5
    display(left,a,-1);display(b,right,1);top(a,b)
    post(a,.084,head,.096);post(b,.084,head,.096)
    panel(x,(rail+.116)*.5,doorW,rail-.116,'glass1',0xa9a6a1)
    line(x,.219,.143,doorW,.218,frame)
    if(hi){
      line(x,.324,.155,doorW,.021,edge)
      const span=doorW+.14
      box(trim,p,x,.052,.111,span,.109,.223,stone)
      line(x,.098,.225,span,.02,0xd5c9b4)
      for(let k=1;k<5;k++)line(x+span*(k*.2-.5),.054,.224,.008,.077,edge)
      const u=b-.142
      for(const h of [.82,1.231])box(trim,p,u,h,.149,.025,.029,.095,edge)
      box(trim,p,u,1.026,.193,.03,.445,.034,0xbaa78f)
      if(doorW>1.7)post(a+doorW*.34,.326,rail,.054)
    }
  }else display(left,right,1)
  for(const u of [left,right])post(u,.079,head,.094)
  line(x,rail,.16,w,.084,frame)
  line(x,head,.163,w+.123,.099,frame)
  if(hi){
    line(x,rail+.041,.164,w,.013,edge)
    line(x,head+.066,.195,w+.189,.049,stone)
    line(x,head-.054,.121,w,.041,joint)
    if(outer){
      // Pale rendered surround and a thin weather lip above the side windows.
      const width=w+.371
      box(trim,p,x,head+.212,.078,width,.247,.161,0xd3c3ac)
      line(x,head+.349,.233,width+.058,.037,0x766758)
      for(const u of [left-.118,right+.118]){
        box(trim,p,u,head*.5,.052,.133,head+.178,.119,0xcdbea8)
        line(u,.156,.132,.148,.323,stone)
      }
    }
  }
}
