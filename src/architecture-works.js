// Named road-side and industrial buildings, modelled in metres.
// All signs are plain text set here. Photographs are references only.
const {min,max,sin,cos,hypot,PI,round,floor,abs}=Math
const brass=0x8f6935,red=0x972637,solid=0x761925,brick=0x873f34,cream=0xf3e9d6
const milk=0xf1eee8,zinc=0x707373,grey=0x898782,iron=0x393d40,white=0xffffff
const works=new Map([
  [397661528,{name:'ALFA',sub:'T E C H N I C S',id:5,front:2,h:11.661,side:0xbbbcb7,frame:0x535c63,flat:true}],
  [397661529,{name:'VOĆAR',sub:'S V I L A J N A C',id:6,front:2,h:9.855,side:0xe8ecea,frame:0x428575,flat:false}],
  [397661530,{name:'KONTI',sub:'S V I L A J N A C',id:7,front:3,h:8.254,side:0xd6d9d5,frame:0x22534e,flat:true}],
  [1353228400,{name:'REGENT',sub:'L I G H T I N G',id:0,front:1,h:10.81,side:0xc8cbcc,frame:0x303338,flat:true}],
  [380402580,{name:'S.H.E.',sub:'Superior Heating Elements',id:1,front:3,h:9.422,side:0xb8baba,frame:0xe9bc21,flat:true}],
  [380402583,{name:'VS LIGHTING',sub:'SOLUTIONS',id:2,front:2,h:12.954,side:0xbbbec0,frame:0x848888,flat:true}],
  [1353414836,{name:'HDT',sub:'D & P',id:3,front:1,h:7.891,side:0xc5c1b8,frame:0x4f6570,flat:false}],
  [380409048,{name:'Koleman',sub:'FOODS',id:4,front:3,h:7.432,side:0xdad9d0,frame:0x7c4443,flat:true}]
])
export const worksSite=id=>works.get(id)
export function worksAtlas({paint,text,fill,fade,ctx}){
  for(const {name,sub,id}of works.values())paint('works'+id,id*184,3200,184,112,(w,h)=>{
    const color=['#ffffff','#1c2c37','#38404b','#364652','#804042','#3d474f','#316143','#68312c'][id]
    fill(id===0?'#303338':id===1?'#edbc21':'#eaeae6',0,0,w,h)
    text(name,w*.5,h*.408,w-26,id===2?42:58,color,'Arial')
    text(sub,w*.5,h*.776,w-49,id===0?21:20,color,'Arial')
    fill(fade('#fffffe11','#24180e19',0,h),0,0,w,h)
  })
  paint('inn',1472,3200,336,112,(w,h)=>{
    fill('#5c2616',0,0,w,h)
    fill(fade('#f6cf45','#dab248',0,h),7,7,w-14,h-14)
    text('DRUMSKI RAJ',w*.5,46,w-28,42,'#6e211e','Georgia')
    text('S V I L A J N A C',w*.5,82,w-64,19,'#483a2a')
  })
  paint('innShade',1808,3200,240,112,(w,h)=>{
    fill('#f7f0de',0,0,w,h)
    for(let j=3;j<w;j+=14){
      fill('#b79776',j,0,1.7,h)
      fill('#bead91',j+5,0,1.27,h)
      fill('#97836368',j+7,0,2.8,h)
    }
    fill(fade('#391f123d','#ffffed17',0,h),0,0,w,h)
    ctx.strokeStyle='#9c8e70';ctx.lineWidth=1.7;ctx.strokeRect(3,0,w-6,h+5)
  })
}
export function buildWorks(api,r,poly,edges,s,scales){
  const {strip,box,label,coated,plain,roof}=api
  const {lod,wall,panes,trim}=r
  const {rects:uv}=r.atlas
  const site=works.get(s.id),{front,h:H,id,side,frame}=site
  const full=lod===2,regent=id===0,heating=id===1,vs=id===2
  s={...s,finish:site.flat?'flat':'gable',wallColor:side,accent:zinc,height:H,age:37,mixed:false}
  function cargo(p,x,d){
    const width=3.464
    box(trim,p,x,2.055,d+.106,width+.378,4.19,.251,iron)
    label(panes,p,x,2.048,d+.253,width,3.967,uv.garage,0xe2e3db)
    if(!full)return
    for(let t of [-1,1]){
      const u=x+t*1.873
      strip(trim,p,u,2.051,d+.393,.149,4.103,.328,0x383c40)
      box(trim,p,x+t*1.643,.518,d+.562,.116,1.063,.145,0xdeac31,true)
      for(let y of [.342,.71])strip(trim,p,x+t*1.643,y,d+.642,.123,.147,.023,iron)
    }
    box(trim,p,x,4.223,d+.754,4.267,.179,1.599,0x77797a,true)
    for(let m=-1;m<=1;m++)label(panes,p,x+.964*m,2.221,d+.286,.785,.413,uv.glass0,0x9a9e9e)
  }
  function office(p,start,end,z,stories){
    const h=(H-.536)/stories,n=max(2,round((end-start)/(vs?1.684:2.42)))
    const pitch=(end-start)/n
    for(let f=0;f<stories;f++){
      const y=f*h+(stories===3?1.888:2.362)
      for(let k=0;k<n;k++){
        const x=start+(k+.5)*pitch
        if(regent&&k%6===3)continue
        const w=vs?pitch-.128:regent?pitch*.504:pitch-.105
        const height=regent?1.602:heating?1.653:1.381
        label(trim,p,x,y,z+.081,w+.179,height+.172,plain,regent?0x363639:0x757776)
        label(panes,p,x,y,z+.094,w,height,uv[vs||heating?'casement3':'glass0'],k%4===0?0xbdbfbd:0xe3e4de)
        if(full){
          strip(trim,p,x,y+height*.5+.027,z+.153,w+.175,.085,.135,regent?iron:milk)
          strip(trim,p,x,y-height*.5-.02,z+.198,w+.167,.085,.166,regent?iron:milk)
        }
      }
    }
  }
  for(let [i,e]of edges.entries()){
    const {len:w,p}=e,c=w*.5,main=i===front,occupied=s.assigned?.has(i)
    if(!lod){
      wall.face(p(0,-.167),p(w,-.167),p(w,H),p(0,H),main&&regent?frame:side,plain,[.571,.571,.936,.936])
      continue
    }
    coated(r,p,s,0,w,-.18,.722,0,0x8e8d89,0,.489,.774)
    coated(r,p,s,0,w,.722,H,0,side,4,.731,.997,i*.355)
    strip(trim,p,c,H-.142,.177,w,.277,.225,regent&&main?frame:0x777d7e)
    if(heating)strip(trim,p,c,H-1.463,.074,w,1.002,.089,frame)
    if(full&&w>3.128){
      for(let u=.192;u<w;u+=7.323)strip(trim,p,u,H*.5,.087,.098,H,.097,0x888c8d)
      for(let v=.612;v<H-.476;v+=1.587)label(trim,p,c,v,.024,w,.039,plain,0x979999)
      strip(trim,p,c,.568,.154,w,.149,.179,0x74736c)
      for(let x of [.152,w-.161])strip(trim,p,x,H*.5,.192,.203,H,.204,0xb1b2b0)
    }
    if(full&&regent&&i===2){
      // The dark steel stair at the end of the office elevation is a strong
      // landmark in the public photographs of the northern business park.
      const x0=1.081,x1=7.479,d=1.842
      for(let x of [x0,x1])for(let z of [.328,d])box(trim,p,x,H*.5,z,.162,H+.47,.155,iron,true)
      for(let j=0;j<4;j++){
        const a=H*j/4,b=H*(j+1)/4
        const start=j%2?x1-.812:x0+.804,end=j%2?x0+.804:x1-.812
        const z=j%2?d:.975
        box(trim,p,j%2?x0+.391:x1-.391,b,.995,1.022,.193,1.751,zinc,true)
        for(let k=0;k<13;k++){
          const x=start+(end-start)*k/13,y=a+(b-a)*(k+.478)/13
          strip(trim,p,x,y,z,.404,.065,.853,0x686f72)
          if(k%3===0)label(trim,p,x,y+.492,z+.054,.041,.984,plain,iron)
        }
        for(let t of [0,.956]){
          const l=j%2?b:a,h=j%2?a:b,u=min(start,end),v=max(start,end)
          trim.face(p(u,l+t,z+.071),p(v,h+t,z+.071),p(v,h+t+.091,z+.071),p(u,l+t+.091,z+.071),iron)
        }
      }
      box(trim,p,(x0+x1)*.5,H+.486,1.047,x1-x0+.46,.183,2.426,zinc,true)
    }
    if(main&&!occupied){
      let signX=c,signY=H-1.221
      if(regent){
        const lo=w*.181,hi=w*.869
        coated(r,p,s,0,w,.459,H,.204,frame,0,.587,.946)
        coated(r,p,s,lo,hi,.688,H-.833,.216,0xe0dfd8,0,.84,.965)
        office(p,.47,lo-.42,.235,2)
        office(p,lo+.622,hi-.611,.235,2)
        office(p,hi+.21,w-.263,.235,2)
        for(let x of [w*.205,w*.53,w*.83]){
          box(trim,p,x,4.417,.471,3.344,8.24,.713,frame)
          for(let f of [2.166,6.45])label(panes,p,x,f,.879,2.579,3.798,uv.glass0)
          box(trim,p,x,4.213,1.47,4.12,.389,2.462,iron,true)
          if(full){
            for(let u of [-1,0,1])strip(trim,p,x+u*1.199,3.899,.951,.079,7.38,.124,iron)
            for(let t of [-1,1])strip(trim,p,x+t*.131,1.51,.99,.056,.885,.136,0xc1b9ab)
          }
        }
        signX=w*.94
        signY=H-1.094
      }else if(heating){
        for(let v of [1.486,H-.968])strip(trim,p,c,v,.137,w,v>4?1.735:2.352,.166,frame)
        office(p,.534,w-.543,.141,2)
        if(full){
          box(trim,p,c,2.011,.526,5.336,4.064,1.104,zinc)
          label(panes,p,c,1.839,1.104,4.728,3.64,uv.glass0)
          box(trim,p,c,4.115,2.137,12.843,.353,4.419,0xc2c3be,true)
          // Keep the canopy overhang, pull the two posts clear of the service lane.
          for(let t of [-1,1])box(trim,p,c+5.862*t,2.079,3.117,.262,4.112,.268,zinc,true)
        }
      }else if(vs){
        const d=w*.36
        coated(r,p,s,0,d,.585,H,.162,0xc9cccc,4,.648,.94)
        office(p,.761,d-.694,.155,3)
        signX=d*.225;signY=H-.961
        for(let j=0;j<5;j++)cargo(p,d+8.67+10.267*j,.11)
        if(full){
          box(trim,p,d+28.6,5.644,2.141,57.113,.369,4.339,zinc,true)
          for(let j=0;j<=5;j++)box(trim,p,d+2.84+10.29*j,2.781,4,.197,5.642,.194,zinc,true)
        }
      }else if(id===5){
        coated(r,p,s,.014,w-.014,.57,H-.143,.102,0xe0e1df,4,.621,.92)
        office(p,.724,w-.724,.136,3)
        for(let j=0;j<=4;j++)strip(trim,p,.214+j*(w-.428)*.25,H*.5,.442,.394,H,.479,frame)
        for(let y of [.334,3.769,7.458,H-.146])strip(trim,p,c,y,.439,w,.344,.452,frame)
        box(trim,p,c,2.112,.474,7.964,4.082,1.063,frame)
        label(panes,p,c,1.842,1.036,6.812,3.591,uv.glass0)
        if(full)for(let k=-2;k<=2;k++)strip(trim,p,c+k*1.354,1.878,1.102,.081,3.51,.104,frame)
        box(trim,p,c,3.996,1.663,10.14,.437,3.717,zinc,true)
        signX=c;signY=H-1.317
      }else if(id===6){
        // White insulated cold store with a long suspended dock roof, as
        // seen across the orchard on Voćar's public aerial photograph.
        const a=.782,b=w-.812,span=b-a,n=7,pitch=span/n,z=2.907
        coated(r,p,s,a,b,.513,4.873,.131,0xaaaaa2,0,.638,.671)
        const left=p(a,4.673,z),right=p(b,4.673,z)
        const backL=p(a,4.987,.02),backR=p(b,4.987,.02)
        trim.face(left,right,backR,backL,0x93aaa8)
        trim.face(right,left,backL,backR,0x718482)
        strip(trim,p,c,4.605,z,span,.165,.13,0x50847b)
        if(full)box(trim,p,c,.463,.848,span,.927,1.692,0x989692)
        for(let k=0;k<n;k++){
          const x=a+(k+.5)*pitch
          strip(trim,p,x,2.71,.224,3.846,3.607,.16,iron)
          label(panes,p,x,2.706,.26,3.492,3.314,uv.garage,k%3?0xcdd5d2:frame)
          if(!full)continue
          for(let dx of [-.78,0,.78])label(panes,p,x+dx,2.478,.308,.674,.382,uv.glass0,0x72817a)
          for(let dir of [-1,1])strip(trim,p,x+1.297*dir,.63,1.752,.233,.552,.163,iron)
          const u=x-pitch*.5+.117
          box(trim,p,u,2.648,.299,.301,4.682,.492,0xc9c6ba)
          for(let d of [0,.047]){
            const a0=p(u+d,8.628,.12),a1=p(u+d,4.707,z)
            const a2=p(u+d+.063,4.707,z),a3=p(u+d+.063,8.628,.12)
            trim.face(a0,a1,a2,a3,0x56686a)
          }
          label(panes,p,x-pitch*.339,2.81,.296,1.044,1.168,uv.casement3)
        }
        signX=w*.35;signY=H-1.589
      }else if(id===7){
        const width=w*.36
        coated(r,p,s,.171,width,.321,H-.211,.218,0x384341,4,.668,.965)
        office(p,.729,width-.564,.257,2)
        for(let j=0;j<3;j++)cargo(p,width+(j+.53)*(w-width)/3,.086)
        strip(trim,p,c,H-.617,.339,w,.846,.378,frame)
        strip(trim,p,(w+width)*.5,H-1.139,.204,w-width,.18,.119,milk)
        for(let x of [.528,width-.444])box(trim,p,x,H*.5,.366,.57,H+.134,.425,milk,true)
        signX=width*.5;signY=H-.835
      }else{
        const lo=w*.146,hi=w*.649
        coated(r,p,s,lo,hi,.348,H-.274,.171,frame,4,.769,.957)
        office(p,lo+.512,hi-.497,.193,2)
        cargo(p,w*.788,.197)
        signX=lo+(hi-lo)*.5;signY=H-.814
      }
      const sw=regent?5.632:heating?6.331:vs?6.294:id===5?6.472:4.662
      box(trim,p,signX,signY,.398,sw+.165,sw*.362,.24,regent?frame:0xd7d5cf)
      label(panes,p,signX,signY,.537,sw,sw*.353,uv['works'+id])
    }else if(!occupied&&w>11.7){
      if(vs&&i===1)office(p,.326,w-.214,.119,3)
      else if((heating&&i===0||regent&&i===3||(!vs&&i===front+1))&&w>26.274){
        const n=max(1,round(w/23.462))
        for(let j=0;j<n;j++)cargo(p,w*(j+.5)/n,.161)
        for(let j=0;j<w/7-1;j++)label(panes,p,j*7+4.339,H-2.863,.161,4.344,.868,uv.casement3)
      }else if(full){
        for(let x=4.92;x<w-3;x+=8.626)label(panes,p,x,H-2.31,.076,3.21,.667,uv.casement3)
      }
    }
  }
  roof(r,poly,edges,s)
  if(full&&site.flat){
    const side=edges[front]
    const stations=max(2,floor(side.len/10.347)),depth=max(...poly.map(([x,z])=>-(x-side.a[0])*side.nx-(z-side.a[1])*side.nz))
    if(depth>18)for(let j=1;j<stations;j++)for(let k=0;k<2;k++){
      const x=j*side.len/stations,d=-depth*(.239+k*.48)
      // The stepped plan of the food works has smaller wings.
      if(id===4&&(k||j===1))continue
      box(trim,side.p,x,H+.151,d,2.851,.361,1.633,zinc,true)
      box(trim,side.p,x,H+.365,d,2.716,.156,1.523,0xd3d8d2,true)
    }
  }
}

// Kneza Miloša 36. The street block and the long dining wing share an
// outline, but have individual hip roofs and a different number of floors.
export function buildInn(api,r,poly,edges,s,scales){
  const {box,strip,label,coated,plain,roof,edge}=api
  const {lod,wall,panes,tile,trim}=r,{rects:uv}=r.atlas
  const full=lod===2,H=7.368,h=3.859
  const e=edges[0],w=e.len,m=w*.5
  const n=edges[5]
  const onSide=(poly[3][0]-n.a[0])*n.ux+(poly[3][1]-n.a[1])*n.uz
  const mid=n.p(onSide,0),join=[mid[0],mid[2]]
  const core=[poly[0],poly[1],poly[2],join],wing=[poly[3],poly[4],poly[5],join]
  s={...s,industrial:false,kind:'civic',public:true,finish:'hip',wallColor:red,height:H,age:41,accent:cream,mixed:false}
  for(let [lot,top]of [[core,H],[wing,h]]){
    const lines=lot.map((a,i)=>edge(a,lot[(i+1)%4]))
    roof(r,lot,lines,{...s,height:top})
    for(let [j,line]of lines.entries()){
      const p=line.p,length=line.len,center=length/2
      const count=max(1,round(length/3.922))
      if(!lod){
        wall.face(p(0,-.126),p(length,-.126),p(length,top),p(0,top),red,[0,0,count,top===h?1:2],[.562,.562,.976,.976])
        continue
      }
      coated(r,p,s,0,length,-.174,.281,0,solid,0,.38,.78)
      coated(r,p,s,0,length,.281,top-.764,0,red,0,.75,.981)
      coated(r,p,s,0,length,top-.764,top,0,red,0,.992,.63)
      if(top===H&&j===0)continue
      if(full){
        strip(trim,p,center,top-.163,.222,length,.207,.284,zinc)
        strip(trim,p,center,top-.332,.117,length,.143,.155,cream)
        if(top===H)strip(trim,p,center,3.799,.113,length,.196,.172,cream)
      }
      if(top===h&&j===3)continue
      for(let k=0;k<count;k++){
        const x=length*(k+.5)/count
        if(top===H){
          label(trim,p,x,5.446,.068,1.857,1.992,plain,milk)
          label(panes,p,x,5.465,.087,1.608,1.763,uv['w'+[4,14,16,18][k%4]])
          if(full)strip(trim,p,x,4.549,.198,1.902,.089,.204,cream)
          if(j!==2)continue
        }
        label(trim,p,x,1.794,.073,3.053,1.692,plain,milk)
        for(let l=-1;l<=1;l++)label(panes,p,x+l*.951,1.781,.106,.914,1.481,uv.glass1,0x9e9687)
        if(full)strip(trim,p,x,.933,.168,3.15,.098,.182,cream)
      }
    }
  }
  if(!lod)return
  const clearance=scales?.[0]??1
  const p=(x,y,z=0)=>e.p(x,y,z*max(.286,clearance))
  function arch(x,y,z,a,b,d,col,base){
    const point=(j,k=0,dz=0)=>p(x-(a+k)*cos(j*PI/12),y+(b+k)*sin(j*PI/12),z+dz)
    for(let j=0;j<12;j++){
      trim.face(point(j+1,0,-.036),point(j,0,-.036),p(x,y-.016,z-.036),null,base)
      trim.face(point(j,0),point(j+1,0),point(j+1,d),point(j,d),col,plain,[.82,.84,1,.994])
    }
  }
  function ring(x,y,z,radius,inner,col,fill){
    const q=(j,a)=>p(x+a*cos(j*PI/10),y+a*sin(j*PI/10),z)
    for(let j=0;j<20;j++){
      trim.face(q(j,inner),q(j,radius),q(j+1,radius),q(j+1,inner),col)
      trim.face(p(x,y,z),q(j,inner),q(j+1,inner),null,fill)
    }
  }
  function baluster(x,y,z,width){
    strip(trim,p,x,y,z,width,.075,.124,cream)
    strip(trim,p,x,y+.58,z+.029,width+.031,.065,.133,cream)
    if(!full)return
    const n=max(2,round(width/.19)),span=width/n
    for(let i=0;i<n;i++){
      const a=x-width*.5+(i+.5)*span
      for(let t of [-1,1]){
        let k=a-.063*t,u=a+.063*t
        trim.face(p(k,y+.321,z),p(u,y+.321,z),p(a+.029*t,y+.321+.289*t,z),p(a-.029*t,y+.321+.289*t,z),milk)
      }
      label(trim,p,a,y+.423,z+.019,.112,.062,plain,cream)
    }
  }
  function pediment(x,y,z,width,height,col,interior){
    const l=x-width*.5,t=x+width*.5
    trim.face(p(l,y,z),p(t,y,z),p(x,y+height,z),null,col)
    trim.face(p(l+.246,y+.037,z+.024),p(t-.246,y+.037,z+.024),p(x,y+height-.133,z+.024),null,interior)
  }
  // Stepped upper silhouette with a raised centre and two rounded cheeks.
  for(const [width,top]of [[w*.721,8.056],[w*.547,8.661],[w*.407,9.007]]){
    box(trim,p,m,(H+top)*.5,-.156,width,top-H,.312,red,true)
    box(trim,p,m,top,.014,width+.149,.108,.463,cream,true)
    for(let side of [-1,1])strip(trim,p,m+side*width*.5,(top+H)*.5,.124,.086,top-H,.159,cream)
  }
  arch(m,8.874,.135,.986,.794,.121,cream,red)
  for(let sign of [-1,1]){
    const outer=m+sign*w*.46,width=w*.106
    for(let j=0;j<7;j++){
      const q=k=>outer-width*(k/7)*sign
      const v=k=>H+.62*(k/7)**2
      const i=sign===-1?j:j+1,t=sign===-1?j+1:j
      trim.face(p(q(i),H,.087),p(q(t),H,.087),p(q(t),v(t),.087),p(q(i),v(i),.087),red)
      trim.face(p(q(i),v(i),.109),p(q(t),v(t),.109),p(q(t),v(t)+.095,.109),p(q(i),v(i)+.095,.109),cream)
    }
  }
  ring(m,7.676,.178,.649,.51,cream,0x2c363c)
  for(let [y,width]of [[3.747,w],[6.527,w],[H,w],[8.018,w*.718]])
    strip(trim,p,m,y,.145,width,.113,.172,cream)
  const portal=3.69
  // Recessed glazed door, masonry archivolt and lanterns.
  const z=.718
  box(trim,p,m,1.835,.328,portal,3.703,.671,red,true)
  label(panes,p,m,1.017,z+.008,2.389,1.936,uv.glass0,0x87847b)
  arch(m,1.968,z+.134,1.188,1.331,.146,milk,0x26313a)
  arch(m,1.968,z+.167,.497,.481,.049,milk,0x304448)
  for(let side of [-1,1]){
    for(let x of [m+side*.489,m+side*1.245])strip(trim,p,x,1.03,z+.209,.102,1.937,.179,milk)
    for(let y of [.21,.826,1.41,1.974])strip(trim,p,m+side*.874,y,z+.197,.671,.062,.139,milk)
    strip(trim,p,m+side*.371,1.028,z+.259,.056,.392,.117,brass)
    strip(trim,p,m+side*.844,2.397,z+.163,.061,.879,.074,milk)
    const x=m+side*1.636
    if(full)for(let j=0;j<10;j++)box(trim,p,x,.241+j*.356,z+.012,.389,.317,.208,cream)
    strip(trim,p,x,2.076,z+.272,.179,.476,.154,iron)
    strip(trim,p,x,2.081,z+.287,.115,.306,.076,0xf2e9cd)
  }
  strip(trim,p,m,1.987,z+.201,2.396,.096,.119,milk)
  strip(trim,p,m,2.839,z+.194,.057,.819,.127,milk)
  // Balcony, pediment and tiled cap in front of the larger round window.
  for(let y of [3.704,6.614])box(trim,p,m,y,.496,4.133,.203,1.088,cream,true)
  label(panes,p,m,5.189,.141,1.942,2.513,uv.casement1)
  for(let sign of [-1,1]){
    const x=m+sign*1.613
    box(trim,p,x,5.16,.841,.199,2.936,.214,milk,true)
    box(trim,p,x,4.252,.873,.534,.966,.291,red,true)
    for(let y of [3.831,4.734,6.552])box(trim,p,x,y,.875,.589,.144,.377,milk,true)
  }
  baluster(m,4.054,.994,2.757)
  pediment(m,6.691,.976,3.993,1.333,milk,red)
  ring(m,7.164,1.023,.426,.322,cream,red)
  const a=p(m-2.07,6.696,1),b=p(m+2.07,6.696,1),peak=p(m,8.066,1)
  tile.face(a,peak,p(m,8.066,-.364),p(m-2.07,6.696,-.364),0xe9ae8d,[0,0,.674,.381])
  tile.face(peak,b,p(m+2.07,6.696,-.364),p(m,8.066,-.364),0xe9ae8d,[0,0,.674,.381])
  for(let dir of [-1,1]){
    const start=m+dir*1.891,end=m+dir*(m-.511),span=abs(end-start),center=(start+end)*.5
    const x0=center-span*.5,x1=center+span*.5
    for(let k=0;k<3;k++){
      const u=x0+span*(k+.5)/3
      label(trim,p,u,5.64,.099,1.362,1.773,plain,milk)
      label(trim,p,u,4.422,.097,1.262,.641,plain,solid)
      label(panes,p,u,5.668,.132,1.146,1.59,uv.glass0,0x847a71)
      strip(trim,p,u,5.734,.179,.036,1.522,.062,iron)
      strip(trim,p,u,4.801,.198,1.332,.106,.195,milk)
      pediment(u,6.57,.162,1.849,.503,milk,red)
      baluster(u,4.107,.217,1.229)
    }
    for(let j=0;j<2;j++){
      const x=x0+(j+.5)*span*.5
      const l=x-span*.25+.041,t=x+span*.25-.041
      panes.face(p(l,2.546,1.53),p(t,2.546,1.53),p(t,3.524,.082),p(l,3.524,.082),white,uv.innShade)
      trim.face(p(l,3.51,.074),p(t,3.51,.074),p(t,2.532,1.519),p(l,2.532,1.519),0xd7cdbd)
      label(panes,p,x,2.474,1.541,t-l,.173,uv.innShade)
      if(full)for(let k=0;k<18;k++){
        const u=l+(k+.5)*(t-l)/18
        trim.face(p(u-.079,2.417,1.547),p(u-.041,2.353,1.544),p(u+.042,2.353,1.544),p(u+.076,2.417,1.547),milk)
      }
    }
    label(trim,p,center,1.601,.088,span,1.538,plain,milk)
    for(let k=0;k<6;k++)label(panes,p,x0+(k+.5)*span/6,1.626,.118,span/6-.072,1.244,uv.glass1,0x6d5147)
    if(full){
      // Painted iron terrace fencing with flower boxes.
      for(let y of [.128,.859])strip(trim,p,center,y,1.495,span,.064,.098,iron)
      for(let j=0;j<22;j++)label(trim,p,x0+span*j/21,.504,1.497,.033,.804,plain,iron)
      for(let k=0;k<6;k++){
        const u=x0+(k+.5)*span/6
        box(trim,p,u,.894,1.534,.829,.147,.231,solid,true)
        label(panes,p,u,1.047,1.632,.867,.183,uv.hedgerow,0xb1b48c)
        for(let j=-2;j<=2;j++)label(trim,p,u+j*.155,1.064+cos(k+j)*.048,1.657,.092,.089,plain,j%2===0?0xcd324b:0x962235)
      }
      const u=m+dir*(m-.166)
      for(let j=0;j<11;j++)box(trim,p,u,3.891+j*.322,.085,.36,.281,.187,cream)
    }
  }
  if(full){
    const g=edges[1]
    box(trim,g.p,3.254,3.949,.135,3.977,1.238,.222,solid)
    label(panes,g.p,3.254,3.949,.261,3.793,1.16,uv.inn)
  }
}
