// Two ornamental elevations of the pale corner cottage. Preserve the original
// doorway and gate position, keep pilasters tight to the street boundary.
export function corner19(api,r,e,s,main,doorX){
  const {box,strip,detailWindow,doorway}=api
  const {trim,lod}=r,{len:L,p}=e,H=s.height
  const stone=0xdedbd1,lime=0xe8e4d9,grain=0xbab6a8,wood=0x624b39
  const row=(y,z,w,d,c)=>strip(trim,p,L/2,y,z,L,w,d,c)
  row(H-.20,.114,.16,.126,grain)
  row(H-.09,.185,.13,.172,lime)
  row(.57,.093,.082,.096,stone)
  const columns=main?5:3
  const step=(L-1.02)/columns
  const bay=main?Math.max(0,Math.min(columns-1,Math.floor((doorX-.51)/step))):-1
  if(main){
    if(lod===2)r.lot?.access?.(p(doorX,.02,.14),false)
    doorway(r,p,s,doorX,.084,0,false)
  }
  for(let i=0;i<columns;i++){
    const x=.51+(i+.5)*step
    if(bay===i||main&&Math.abs(x-doorX)<1.56)continue
    const y=1.81,h=1.89,w=Math.min(1.19,step-.592)
    detailWindow(r,p,s,x,y,w,h,(i%2)?9:8,false,lod===2)
    if(lod!==2)continue
    // Wooden transom and two casements set into the surround.
    strip(trim,p,x,y+.415,.106,w,.082,.054,wood)
    strip(trim,p,x,y,.107,.068,h,.059,wood)
    for(const a of [-1,1]){
      const t=x+a*(w*.5+.118)
      box(trim,p,t,y,.052,.106,h+.28,.083,lime)
      box(trim,p,t,2.87,.083,.16,.113,.118,stone)
      box(trim,p,t,.765,.083,.176,.169,.117,grain)
      // Paired scrolls and lozenge in the stucco panel.
      for(let j=0;j<3;j++)strip(trim,p,x+a*(.19+.109*j),3.046+.046*(j%2),.124,.133,.055,.063,stone)
    }
    box(trim,p,x,2.962,.074,w+.508,.067,.128,grain)
    box(trim,p,x,3.18,.102,w+.584,.094,.158,lime)
    trim.face(p(x-.139,3.071,.135),p(x,2.991,.135),p(x+.139,3.071,.135),p(x,3.159,.135),lime)
  }
  for(let t of [.226,L-.226]){
    box(trim,p,t,H/2,.055,.419,H-.212,.093,stone)
    if(lod!==2)continue
    for(let j=0;j<9;j++)strip(trim,p,t,.788+j*.294,.108,.418,.014,.010,grain)
    box(trim,p,t,H-.45,.085,.502,.108,.127,lime)
  }
  if(lod===2){
    row(H-.317,.085,.036,.064,lime)
    const n=Math.round(L/.332)
    for(let j=0;j<n;j++)strip(trim,p,(j+.5)*L/n,H-.257,.144,.118,.075,.066,stone)
  }
}
