// Street-facing facades, built on the actual town polygons. Building-specific
// observations and sources are documented in ZGRADE.md. No photographic
// imagery or street-view pixels are part of the scene.
const {cos,sin,min,max,floor,round,PI}=Math
const warm=0xece5d8,white=0xf5f3ec,plum=0x683f35,sand=0xd5c6ad,
  iron=0x393c3d,bronze=0x84633f,zinc=0x717779,blue=0x91bac9,black=0x252727

export function publicAtlas({paint,ctx,text,fill,fade,gradient,path,rnd}){
  const boards=[
    ['СРЕДЊА ШКОЛА','СВИЛАЈНАЦ'],['РЕСАВСКА БИБЛИОТЕКА','СВИЛАЈНАЦ'],
    ['СТАЦИОНАР','ДОМ ЗДРАВЉА СВИЛАЈНАЦ'],['ДОМ ЗДРАВЉА','СВИЛАЈНАЦ'],
    ['ОСНОВНИ СУД У ДЕСПОТОВЦУ','СУДСКА ЈЕДИНИЦА У СВИЛАЈНЦУ'],['ВАТРОГАСЦИ','СВИЛАЈНАЦ'],
    ['ПОЉОПРИВРЕДНО-ВЕТЕРИНАРСКА','ШКОЛА СА ДОМОМ УЧЕНИКА'],
    ['ОШ „ЈОВАН ЈОВАНОВИЋ ЗМАЈ“','СВИЛАЈНАЦ'],
    ['ПУ „ДЕЧЈА РАДОСТ“','СВИЛАЈНАЦ'],['ДОМ УЧЕНИКА','СВИЛАЈНАЦ']
  ]
  boards.forEach(([top,bottom],i)=>paint('civ'+i,i%8*256,2816+floor(i/8)*80,256,80,(w,h)=>{
    const bg=['#a88c58','#1d4787','#826e43','#ecf1ec','#96483c','#942727','#4f3b2b','#e2e4e7','#fff0db','#416369'][i]
    const ink=['#322517','#ffffff','#ffe4a9','#1c4052','#f0d594','#ffd24e','#f7ddb3','#202c34','#72502a','#fff9f1'][i]
    fill(bg,0,0,w,h)
    fill(fade('#ffffff23','#11111923',0,h),0,0,w,h)
    ctx.strokeStyle=ink;ctx.lineWidth=1.05;ctx.strokeRect(8,7,w-16,h-14)
    text(top,128,31,227,i===4||i===6?20:24,ink,'Arial')
    text(bottom,128,55,223,14,ink,'Arial')
  }))
  for(let i=0;i<6;i++)paint('casement'+i,224*i,2976,224,224,(w,h)=>{
    const trim=['#4c2d24','#f4ece0','#a39987','#d1d3cc','#403b37','#dfe1d7'][i]
    const base=['#394146','#4b666d','#58717c','#3f5d6c','#353736','#716f69'][i]
    fill('#44413b',0,0,w,h)
    fill(fade(base,'#171d24',0,h),7,6,w-14,h-12)
    for(let k=0;k<12;k++){
      const x=k*18-13
      fill('#f8f0dc11',x,45,2+rnd()*11,h)
      if(k%2===1)fill('#151c2820',x+7,65,8,h)
    }
    fill(fade('#081015aa','#00000000',8,58),7,7,w-14,56)
    fill(gradient('#1310167f','#11101700',8,0,37,0),6,8,38,h-16)
    if(i===5){
      for(let k=0;k<21;k++){
        fill('#e5decf',7,6+k*6,w-14,5.3)
        fill('#766a5b',7,11+k*6,w-14,1.1)
      }
      fill(fade('#17191591','#13161400',131,24),7,131,w-14,24)
    }
    ctx.save();ctx.globalCompositeOperation='destination-out'
    fill('#0007',9,7,w-18,h-14);ctx.restore()
    function beam(x,y,a,b){
      fill('#1a1d20a0',x-2,y-1,a+5,b+4)
      fill(trim,x,y,a,b)
      fill('#fff7e34d',x,y,a,1.7)
      fill('#fff7e348',x+1,y,1.2,b)
    }
    for(let x of [5,w-15])beam(x,3,10,h-6)
    for(let y of [5,h-14,i===3?47:64])beam(5,y,w-10,9)
    if(i!==3)beam(i===2?78:106,8,11,h-16)
    if(i<2||i===4)beam(5,138,w-10,5.5)
    if(i===0||i===4){
      for(let k of [0,1])fill('#af915d',104+k*16,114,3,16)
    }
  })
  paint('firebay',1344,2976,352,224,(w,h)=>{
    fill('#6e201a',0,0,w,h)
    for(let j=0;j<4;j++){
      const x=8+j*84
      fill(fade('#ae3028','#871b12',0,h),x,7,82,h-14)
      fill('#db5f4a',x,7,2,h-14)
      fill('#481818',x+6,83,71,57);fill(fade('#526064','#27282c',87,49),x+9,87,65,49)
      fill('#f3eee399',x+13,94,61,2)
      fill('#621810',x+5,151,70,47)
      fill('#9e241a',x+7,154,67,44)
    }
    text('В А Т Р О Г А С Ц И',w*.5,47,w-36,28,'#f9d96e')
  })
  paint('hedgerow',1696,2976,352,224,(w,h)=>{
    fill(fade('#556731','#29391d',0,h),0,0,w,h)
    for(let j=0;j<2100;j++){
      const x=rnd()*w,y=rnd()*h,a=rnd()*6.28,b=2+rnd()*8
      const col=['#59783c','#768b46','#3c4e28','#435527','#a2a457','#465f35'][floor(rnd()*6)]
      ctx.beginPath();ctx.ellipse(x,y,b,b*.48,a,0,6.284);ctx.fillStyle=col;ctx.fill()
      path('#251f1529',[x,y,x+b*cos(a),y+b*sin(a),x,y+4])
    }
    fill(fade('#fff78316','#13210d97',0,h),0,0,w,h)
  })
  // Half-closed residential blinds and a pair of painted slatted shutters.
  for(let i=0;i<6;i++)paint('shade'+i,512+i*256,2896,256,80,(w,h)=>{
    const c=['#e1dcd1','#eeedea','#bc9c7a','#6e8373','#6e4735','#696d74'][i]
    fill(c,0,0,w,h)
    for(let y=3;y<h;y+=5.2){
      fill('#312c2a88',0,y,w,1.22)
      fill('#f6f4e899',0,y+1.25,w,1.08)
    }
    fill(fade('#131217a1','#10121800',0,18),0,0,w,18)
    fill('#51423747',0,h-6,w,3)
    fill('#77776c',127,h-6,9,3)
  })
}

const fitted=new Map([
  // type, index of principal wall, eaves, wall and plinth colours
  [397299564,['gym',7,9.61,0xeeeae0,0x9d6550]],
  [397478424,['library',3,5.574,0xe6b0a3,0x8b7667]],
  [397367005,['hospital',1,5.124,0xebe9e0,0x8cb4c1]],
  [397642721,['fire',3,7.965,0xd8b891,0x867569]],
  [397367011,['clinic',4,11.32,0xe6e7e1,0x989e9c]],
  [397300993,['court',2,11.552,0xc7c6bb,0x817871]],
  [397300338,['high',2,11.465,0xe6d5ab,0x97846c]],
  [397300339,['wing',3,7.694,0xe6d9b7,0x97846c]],
  [397317276,['primary',12,11.459,0xe8e6df,0x898784]],
  [397298367,['farm',1,9.65,0xe4dab1,0x99795c]],
  [397308934,['dorm',0,10.46,0xc3daa1,0x995541]],
  [397319800,['garden',9,7.13,0xe8d9bd,0x9c7566]],
  [397319801,['garden',9,7.13,0xe8d9bd,0x9c7566]],
  [1562777468,['silk',5,23.121,0x858382,0x38333b]]
])
export function publicSite(id){return fitted.get(id)}

export function buildPublic(api,r,b,poly,edges,s,scales){
  const {box,strip,label,coated,plain,roof,downpipe,shallowEdge,condenser,edge}=api
  const {lod,wall,tile,panes,trim}=r,{rects:uv}=r.atlas
  const [type,main,H,finish,socle]=fitted.get(s.id)
  const full=lod===2
  s={...s,kind:'civic',public:true,height:H,wallColor:finish,socle,
    finish:['clinic','silk','primary','farm','garden'].includes(type)?'flat':'hip',
    seed:s.seed,industrial:false,ivory:warm,age:type==='fire'?156:72}
  const occ=i=>!!s.assigned?.has(i)
  const fen=(p,x,y,z,w,h,k=0,col=0xffffff)=>label(panes,p,x,y,z,w,h,uv['casement'+k],col)
  function plaque(p,k,x,y,z,w,h){
    if(!full)return
    box(trim,p,x,y,z+.017,w+.048,h+.046,.058,0x625b50)
    label(panes,p,x,y,z+.058,w,h,uv['civ'+k])
  }
  function oval(p,x,y,z,a,b,col){
    for(let j=0;j<16;j++){
      const point=i=>p(x+a*cos(i*PI/8),y+b*sin(i*PI/8),z)
      trim.face(p(x,y,z),point(j),point(j+1),null,col)
    }
  }
  function arch(p,x,y,z,a,b,band,col,fill){
    const n=a>1?12:8
    const q=(i,d,t=0)=>p(x-(a+d)*cos(PI*i/n),y+(b+d)*sin(PI*i/n),z+t)
    for(let j=0;j<n;j++){
      if(fill)trim.face(p(x,y-.013,z-.009),q(j+1,0,-.009),q(j,0,-.009),null,fill)
      trim.face(q(j,0),q(j+1,0),q(j+1,band),q(j,band),col,plain,[.78,.78,1,1])
      if(full)trim.face(q(j+1,0),q(j,0),q(j,0,-.075),q(j+1,0,-.075),col,plain,.68)
    }
  }
  function flag(p,x,y,z,h){
    if(!full)return
    const tip=p(x,y+h,z+h*.61)
    const tl=p(x-.029,y,z),tr=p(x+.029,y,z)
    trim.face(tl,tr,tip,null,iron)
    const q=(j,k)=>p(x+j*.263,y+h-.082-k*.183+sin(j*2)*.031,z+h*.61+sin(j*1.8)*.108)
    for(let i=0;i<4;i++)for(let k=0;k<3;k++){
      const col=[0xc23838,0x22457c,0xf4efe6][k]
      trim.face(q(i,k+1),q(i+1,k+1),q(i+1,k),q(i,k),col)
      trim.face(q(i,k),q(i+1,k),q(i+1,k+1),q(i,k+1),col)
    }
  }

  function heritageWindow(p,x,y,z,w,h,variant){
    const clinic=variant==='hospital',book=variant==='library',fire=variant==='fire'
    const lining=clinic?0xe9ece5:book?0xf4d3bf:fire?0xf4d9ac:0xf7f2e7
    const top=y+h,c=y+h*.5
    if(!full)return fen(p,x,c,z+.085,w,h,clinic?1:0)
    if(book){
      // Slightly projecting mouldings sit on an inset panel. Horizontal
      // grooves stop at the stepped outer frame of each of the seven lights.
      strip(trim,p,x,top+.412,z+.122,w+.429,.743,.146,lining)
      label(trim,p,x,top+.403,z+.144,w+.177,.526,plain,0xd69d8e)
      strip(trim,p,x,top+.419,z+.173,w+.102,.46,.037,0xeab5a5)
      box(trim,p,x,top+.815,z+.136,w+.516,.11,.299,lining)
      oval(p,x,top+.43,z+.194,.169,.176,lining)
      oval(p,x,top+.43,z+.21,.104,.105,0xc18a73)
      for(let dir of [-1,1]){
        strip(trim,p,x+dir*.272,top+.425,z+.195,.181,.047,.046,lining)
        strip(trim,p,x+dir*(w*.5+.153),c,z+.11,.097,h+.043,.138,lining)
      }
      label(trim,p,x,y-.459,z+.108,w+.187,.543,plain,lining)
      label(trim,p,x,y-.459,z+.126,w+.029,.414,plain,0xcb9483)
      label(trim,p,x,y-.459,z+.145,w-.021,.336,plain,0xe7b199)
    }
    const dark=clinic?0xa9a59a:0x574637
    label(trim,p,x,c,z+.035,w+.282,h+.226,plain,dark)
    for(let dir of [-1,1]){
      const u=x+dir*(w*.5+.065)
      strip(trim,p,u,c,z+.144,.116,h+.14,.138,lining)
      trim.face(p(u-.056*dir,y,z+.044),p(u-.056*dir,y,z+.143),p(u-.056*dir,top,z+.143),p(u-.056*dir,top,z+.044),lining,plain,.7)
    }
    fen(p,x,c,z+.08,w,h,clinic?1:0)
    if(clinic||book||fire){
      strip(trim,p,x,top+.026,z+.172,w+.274,.115,.213,lining)
      if(clinic){
        strip(trim,p,x,top+.182,z+.094,w+.452,.234,.134,blue)
        arch(p,x,top+.287,z+.127,w*.5+.204,.095,.024,blue,blue)
      }
      if(fire){
        box(trim,p,x,top+.171,z+.112,w+.458,.088,.229,lining)
        strip(trim,p,x,top+.142,z+.236,.173,.232,.075,lining)
      }
    }else{
      const rise=variant==='arched'?.51:.218
      arch(p,x,top-.017,z+.137,w*.5,rise,.122,lining,plum)
      arch(p,x,top-.011,z+.142,w*.5-.068,rise*.72,.041,plum,0x303439)
      strip(trim,p,x,top+rise*.36,z+.144,.06,rise*.82,.025,plum)
    }
    box(trim,p,x,y-.052,z+.122,w+.39,.125,.282,lining)
    if(!clinic)strip(trim,p,x,y-.16,z+.118,w+.121,.086,.116,lining)
  }
  function triple(p,c,z,y){
    for(let k=-1;k<=1;k++)heritageWindow(p,c+k*1.57,y,z,1.04,2.238,'arched')
  }
  function period(p,i,len){
    const c=len/2,front=i===main,porch=type==='gym'&&i===3
    const rosé=type==='library',clinic=type==='hospital',gym=type==='gym'
    const mould=rosé?0xf5d3bf:clinic?white:warm
    if(full&&!(type==='gym'&&i>=2&&i<=4)){
      if(len>8&&!occ(i))downpipe(r,p,gym&&i===6?.458:.184,H)
      const courses=gym?9:rosé?11:0
      for(let j=1;j<=courses;j++){
        const y=j*(gym?.384:.409)+.495
        strip(trim,p,c,y,.015,len,.021,.016,gym?0xc5bdb0:0xbd8173)
        label(trim,p,c,y-.022,.016,len,.018,plain,mould)
      }
      for(let sign of [-1,1])strip(trim,p,c+sign*(c-.288),H*.5+.166,.093,.354,H-.371,.095,mould)
      for(let [y,d,h] of [[.526,.068,.096],[H-.502,.105,.068],[H-.37,.191,.158],[H-.206,.287,.162],[H-.07,.434,.134]])
        strip(trim,p,c,y,d,y<2.8?len-.195:len+.123,h,d+.08,y>H-.16?zinc:mould)
      if(gym||type==='fire'){
        strip(trim,p,c,H*.5-.202,.166,len,.156,.181,mould)
        strip(trim,p,c,H*.5-.087,.243,len,.079,.261,mould)
      }
    }
    if(gym&&front){
      const core=7.364,z=.194
      box(trim,p,c,H*.5+.121,.067,core,H+.261,.229,0xe6e1d5,true)
      for(let f=0;f<2;f++){
        const y=1.046+f*4.443
        triple(p,c,z,y)
        for(let side of [-1,1]){
          const bank=(len-core)*.5
          for(let j=0;j<3;j++){
            const x=c+side*(core*.5+bank*(j+.5)/3)
            heritageWindow(p,x,y,.004,1.659,2.64,'school')
          }
        }
      }
      if(full){
        for(let side of [-1,1]){
          const u=c+side*(core*.5-.258)
          box(trim,p,u,H*.5,.241,.573,H,.27,white)
          for(const [y,w,h] of [[.326,.676,.652],[.747,.756,.159],[H-.873,.661,.226],[H-.631,.807,.216]])
            box(trim,p,u,y,.312,w,h,.256,mould)
        }
        arch(p,c,3.118,z+.074,2.87,1.306,.163,white)
        strip(trim,p,c,4.846,.388,core+.135,.119,.224,warm)
        for(let j=-2;j<=2;j++)strip(trim,p,c+j*1.042,8.878,.349,.152,.436,.214,white)
        flag(p,c-2.75,3.669,.434,1.669)
        plaque(p,0,c,4.696,.409,1.73,.512)
      }
      box(trim,p,c,H+.307,.072,core+.52,.813,.642,0xece7da,true)
      strip(trim,p,c,H+.704,.472,core+.77,.133,.674,warm)
      for(let j of [-1,1]){
        box(trim,p,c+j*core*.472,H+.753,.079,.438,.823,.492,warm,true)
        box(trim,p,c+j*core*.472,H+1.18,.079,.574,.132,.532,zinc,true)
      }
      return
    }
    if(rosé&&front){
      const pier=7.356
      for(let j=-3;j<=3;j++){
        const x=c+j*2.391+(j<=-2?-.658:j>=2?.658:0)
        heritageWindow(p,x,1.438,0,1.294,2.412,'library')
        if(full){
          // The listed Isaković house has perforated vents over the
          // architraves, supported on a pair of profiled brackets.
          label(trim,p,x,4.922,.064,.991,.221,plain,0x674f47)
          for(let j=-3;j<=3;j++)label(trim,p,x+j*.143,4.922,.081,.031,.226,plain,mould)
          label(trim,p,x,4.924,.086,1.006,.034,plain,mould)
          for(let sig of [-1,1]){
            const u=x+sig*.784
            strip(trim,p,u,4.447,.218,.129,.382,.214,mould)
            strip(trim,p,u,4.539,.256,.186,.111,.217,0xe8b3a4)
          }
        }
      }
      for(let sign of [-1,1])for(let off of [0,.332]){
        const u=c+sign*(pier*.519+off)
        strip(trim,p,u,2.949,.159,.242,4.721,.179,mould)
        if(full)box(trim,p,u,4.85,.112,.376,.212,.214,mould)
      }
      box(trim,p,c,H+.201,.043,pier+.983,.797,.492,0xe2a89b,true)
      strip(trim,p,c,H+.53,.349,pier+1.21,.129,.619,mould)
      arch(p,c,H+.562,.366,2.34,.935,.165,mould,0xdfa592)
      if(full){
        oval(p,c,H+.882,.399,.589,.589,mould)
        oval(p,c,H+.882,.412,.436,.436,0xc28a78)
        oval(p,c,H+.882,.425,.349,.349,0xebbea6)
        for(let j of [-1,1]){
          box(trim,p,c+j*3.76,H+.475,-.024,.404,1.032,.744,mould,true)
          box(trim,p,c+j*3.76,H+1.073,-.024,.553,.195,.77,0xe6baab,true)
        }
        plaque(p,1,c,1.043,.211,1.518,.456)
      }
      return
    }
    if(clinic&&front){
      for(let j=0;j<4;j++)for(let dir of [-1,1])heritageWindow(p,c+dir*(5.42+j*3.602),1.176,0,1.476,2.514,'hospital')
      box(trim,p,c,H*.5,.32,7.731,H,.707,white,true)
      for(let dir of [-1,1])heritageWindow(p,c+dir*2.383,1.176,.675,1.283,2.51,'hospital')
      box(trim,p,c,2.212,.728,2.397,3.262,.218,warm)
      label(panes,p,c,1.937,.853,1.912,2.686,uv.d1)
      fen(p,c,3.501,.866,1.944,.436,1)
      strip(trim,p,c,3.914,.976,2.572,.196,.361,blue)
      box(trim,p,c,.246,.718,7.73,.493,.094,blue)
      plaque(p,2,c+3.291,1.702,.75,.676,.36)
      for(let j=0;j<4;j++)box(trim,p,c,.081+j*.149,1.222-j*.159,2.999,.155,1.36-j*.294,0xc8c3b9)
      const a=p(c-4.1,H-.176,.897),b=p(c+4.1,H-.176,.897),tip=p(c,H+2.265,.897)
      trim.face(a,b,tip,null,white)
      tile.face(a,tip,p(c,H+2.265,-4.738),p(c-4.1,H-.176,-4.738),0xf6c7ae,[0,0,1,1])
      tile.face(tip,b,p(c+4.1,H-.176,-4.738),p(c,H+2.265,-4.738),0xf6c7ae,[0,0,1,1])
      for(let sign of [-1,1]){
        let v=c+sign*4.09
        trim.face(p(min(c,v),H+(sign===-1?-.26:2.169),.923),p(max(c,v),H+(sign===-1?2.169:-.26),.923),
          p(max(c,v),H+(sign===-1?2.34:-.09),.923),p(min(c,v),H+(sign===-1?-.09:2.34),.923),blue)
      }
      oval(p,c,H+.873,.919,.508,.508,0xc1cecd)
      oval(p,c,H+.873,.93,.386,.386,white)
      oval(p,c,H+.873,.94,.29,.29,iron)
      return
    }
    if(type==='fire'&&front){
      const left=len*.81
      for(let j=0;j<4;j++){
        let x=left*(j+.5)/4
        for(let f=0;f<2;f++){
          if(j!==2)heritageWindow(p,x,1.049+3.806*f,0,1.798,2.025,'fire')
          else{
            label(panes,p,x,1.426+3.983*f,.121,1.742,2.545,uv.d0)
            box(trim,p,x,2.876+3.976*f,.129,2.131,.204,.278,warm)
          }
        }
        if(j===2){
          box(trim,p,x,4.057,.563,3.518,.209,1.241,0xc3aa8b,true)
          const q=(a,b,d=0)=>p(a,b,d+1.109)
          strip(trim,q,x,5.161,.072,3.447,.067,.113,iron)
          if(full){
            for(let i=-8;i<=8;i++)label(trim,q,x+i*.201,4.662,.053,.044,1.01,plain,iron)
            for(let dir of [-1,1]){
              box(trim,q,x+dir*1.061,4.705,.163,.83,.218,.235,plum,true)
              label(panes,q,x+dir*1.061,4.935,.256,.884,.278,uv.hedgerow)
            }
          }
        }
      }
      box(trim,p,left+(len-left)/2,1.623,.045,len-left-.176,3.24,.16,0x644836)
      label(panes,p,left+(len-left)/2,1.59,.139,len-left-.518,3.123,uv.firebay)
      return
    }
    if(porch||rosé&&i===0){
      const w=porch?1.727:3.548
      if(porch){
        for(let j=-1.5;j<2;j++)heritageWindow(p,c+j*2.149,.372,0,w,2.461,'school')
      }else{
        fen(p,c,1.825,.127,w,2.651,2)
        arch(p,c,3.126,.176,w*.5,.645,.262,mould,0x4d4842)
        plaque(p,1,c+3.054,2.156,.04,1.614,.554)
      }
      for(let j=0;j<3;j++)box(trim,p,c,.075+j*.144,.431-j*.134,w+1.12,.145,.926-.227*j,0x9e8e7d)
      return
    }
    const n=max(1,round((len-.288)/(gym?2.747:clinic?3.172:3.696)))
    if(gym&&(i===2||i===4)){
      for(let j=0;j<2;j++)heritageWindow(p,len*(j+.5)/2,.781,.041,1.447,2.344,'school')
      return
    }
    if(gym&&len<8&&i!==5)return
    for(let j=0;j<n;j++)for(let f=0;f<(gym||type==='fire'?2:1);f++){
      if(occ(i)&&f===0)continue
      const x=(j+.5)*len/n,w=min(len/n-.688,clinic?1.414:1.492)
      if(w<.65)continue
      if(gym&&i===0&&j>0&&j<n-1){
        label(trim,p,x,2.442+f*4.26,.044,w,2.634,plain,0xdedbd0)
        label(trim,p,x,2.422+f*4.26,.055,w-.112,2.523,plain,finish)
      }else heritageWindow(p,x,1.176+f*(gym?4.365:3.879),0,w,type==='fire'?1.915:2.448,type)
    }
  }

  function development(p,i,w){
    // SilkView is modelled in its intended form. Three dark clinker floors,
    // two grey floors, curved corner loggias, and a light-framed top storey.
    const c=w/2,street=i===5||i===9,turn=i===6||i===7||i===8
    const n=max(1,round(w/(street?3.379:3.401))),pitch=w/n
    const shell=street?0x463e3f:0xb5ada6
    for(let f=0;f<6;f++){
      const y=4.096+f*3.169
      const band=f<3?shell:f<5?0x817d79:0x353338
      coated(r,p,s,0,w,y,y+3.169,.031,turn?warm:band,street&&f<3?3:0,.982,.77)
      if(f===0||f===3||f===5){
        strip(trim,p,c,y-.044,.239,w+.03,.323,.274,white)
        if(full){
          strip(trim,p,c,y+.136,.329,w+.028,.083,.363,white)
          label(trim,p,c,y+.205,.047,w,.054,plain,0xb4aba1)
        }
      }
      if(turn){
        // Hold the white corner slab level over the chamfered window bay.
        const a=i===6?.357:i===7?.122:.111
        if(i===7||i===6)fen(p,c,y+1.484,.072,w-a,2.311,4)
        box(trim,p,c,y+.046,.487,w+.259,.156,1.105,white,true)
        for(let t of [0,1])strip(trim,p,c,y+.238+t*.842,1.035,w+.226,.046,.079,iron)
        if(full){
          for(let j=0;j<=round(w/.153);j++)label(trim,p,j*w/round(w/.153),y+.662,1.045,.031,.84,plain,black)
        }else label(panes,p,c,y+.662,1.036,w,.874,uv.rail0)
        continue
      }
      for(let j=0;j<n;j++){
        const x=(j+.5)*pitch,bal=street&&(j+(i===5?1:0))%3===2
        const height=bal||f===5?2.272:1.618,span=min(pitch-.556,bal?2.331:1.551)
        if(span<.661)continue
        if(street&&f<3&&j%3===1)coated(r,p,s,x-pitch*.5,x+pitch*.5,y+.103,y+3.138,.061,0xa39a8e,0,.97,.75)
        strip(trim,p,x,y+2.478-height/2,.118,span+.162,height+.172,.116,warm)
        fen(p,x,y+2.478-height/2,.129,span,height,4,0xe9e4d2)
        if(full&&street){
          strip(trim,p,x,y+2.572,.197,span+.239,.051,.202,white)
          strip(trim,p,x,y+2.384-height,.223,span+.214,.064,.217,warm)
        }
        if((bal||f===5&&street)&&full){
          strip(trim,p,x,y+.133,.594,pitch-.115,.116,.544,white)
          strip(trim,p,x,y+1.174,.556,pitch-.163,.053,.087,iron)
          strip(trim,p,x,y+.254,.556,pitch-.163,.053,.087,iron)
          for(let k=-8;k<=8;k++)label(trim,p,x+(pitch-.265)*k/16,y+.718,.558,.034,.939,plain,iron)
        }
        if(street&&f<3)strip(trim,p,j*pitch+.1,y+1.513,.17,.139,3.126,.201,white)
      }
      if(street)for(let u of [.186,w-.186])strip(trim,p,u,y+1.584,.189,.212,3.171,.182,white)
    }
    if(!occ(i)&&w>.212){
      for(let j=0;j<n;j++){
        const x=(j+.5)*pitch,span=pitch-.119
        if(!turn||w>1.12){
          label(panes,p,x,1.942,.096,span,3.451,uv.glass0,0xb89f82)
          strip(trim,p,x,2.971,.146,span,.096,.128,black)
          strip(trim,p,x,1.846,.169,.083,3.427,.113,black)
        }
        strip(trim,p,j*pitch+.074,1.866,.184,.185,3.721,.192,black)
      }
    }
    box(trim,p,c,H+.067,.036,w,.19,.49,black,true)
  }
  function campus(e,i){
    const {len:w,p}=e,c=w*.5,front=i===main,assigned=occ(i)
    const clinic=type==='clinic',court=type==='court',farm=type==='farm',dorm=type==='dorm'
    const primary=type==='primary',garden=type==='garden',high=type==='high'||type==='wing'
    const floors=type==='wing'||garden?2:3
    const dy=H/floors
    const wide=front||w>18.21
    if(w<1.69)return
    if(full){
      if(w>13&&!assigned)downpipe(r,p,.149,H)
      box(trim,p,c,H-.136,.088,w,.224,.316,clinic||primary?0x52595b:0x726257)
      strip(trim,p,c,H-.283,.204,w,.088,.21,white)
    }
    if(farm&&i<2){
      // The long sports hall on Kralja Petra has an almost blank street
      // elevation. Its upper strip admits light from the campus side only.
      if(full){
        for(let x of [.32,w-.32])strip(trim,p,x,H*.5,.087,.242,H,.105,0xe5deae)
        if(!assigned)strip(trim,p,c,.658,.064,w,.193,.093,0x9f9271)
      }
      return
    }
    if(garden){
      coated(r,p,s,0,w,0,H-.26,.024,0xe5cfac,3,.66,.99)
      for(let k=0;k<2;k++)strip(trim,p,c,k*dy+.472,.08,w,.115,.118,warm)
    }
    const n=max(1,round((w-.414)/(court?3.951:clinic?1.518:primary?2.777:dorm?3.592:3.173)))
    const pitch=(w-.414)/n
    const entry=front&&w>8.12||farm&&i===10
    const portal=entry&&!assigned
    const range=clinic?5:primary?3:2
    const start=floor((n-range)/2),end=start+range
    for(let f=0;f<floors;f++){
      const y=f*dy
      if(court||clinic){
        const slate=court?0x615953:0x718494
        strip(trim,p,c,y+.113,.166,w,.225,.174,court?0xc7c2b7:slate)
        if(f>0||!assigned){
          if(court)coated(r,p,s,.11,w-.11,y+.261,y+dy-.111,.08,0x594e44,0,.6,.81)
          else if(f<2)strip(trim,p,c,y+dy-.087,.194,w,.16,.224,slate)
        }
      }
      if(assigned&&!f)continue
      for(let j=0;j<n;j++){
        if(!f&&portal&&j>=start&&j<end)continue
        if(dorm&&j%5===2&&f!==1)continue
        if(!wide&&w<9.41&&(j+1)%3===0)continue
        const x=.207+(j+.5)*pitch
        const span=court?pitch-.283:clinic?pitch-.154:min(pitch-.42,primary?1.789:high?2.296:2.118)
        if(span<.443)continue
        const height=court?2.114:clinic?1.777:primary?2.024:high?2.063:dorm?1.364:1.728
        const sill=y+(court?.911:clinic?1.077:high?.986:1.018)
        const frame=primary&&!f?[0xb65f4e,0xd2ae43,0x7ca469,0x6b9dad,0xba6a6a][floor(j/2)%5]:
          farm?0x72544b:clinic?0xc1ccd1:dorm?0xf5ecc6:court?0xbcb3a4:0xe5e5dd
        const g=court?.204:.128
        const glaze=court?3:clinic?3:high?1:2
        if(primary&&f===0){
          strip(trim,p,x,sill+height*.5,.093,span+.54,height+.749,.118,frame)
        }
        if(full&&wide){
          label(trim,p,x,sill+height*.5,g-.028,span+.171,height+.198,plain,0x676966)
          for(let dir of [-1,1])
            strip(trim,p,x+(span+.056)*.5*dir,sill+height*.5,g+.038,.072,height+.124,.165,frame)
          strip(trim,p,x,sill+height+.041,g+.041,span+.174,.078,.127,frame)
          strip(trim,p,x,sill-.037,g+.143,span+.154,.085,.179,frame)
          if(court)strip(trim,p,x+pitch*.5,y+dy*.5,.414,.291,dy,.414,0xbebfb9)
        }
        if(court){
          for(let u of [-.333,0,.333])fen(p,x+u*span,sill+height*.5,g,span*.335,height,3,j%3===0?0xc1c8cb:0xd7d1c8)
          if(full)strip(trim,p,x,y+.093,.417,pitch,.286,.401,0xcecbc2)
        }else{
          fen(p,x,sill+height*.5,g,span,height,glaze,(j+f)%4===0?0xc3c5bf:0xecebea)
          if(full&&clinic)strip(trim,p,x,sill-.397,.113,span,.613,.119,(j+f)%5===1?0xc6d0d4:0x9eaeb6)
          if(full&&wide&&f>0&&(clinic?j%6===f+1:high&&j%8===f+2))condenser(r,p,x,y+.437,.19)
        }
        if(dorm&&f&&j%3===1){
          box(trim,p,x,y+.564,.51,2.398,1.107,1.074,0xeacb6a,true)
          strip(trim,p,x,y+1.143,1.077,2.472,.113,1.109,warm)
        }
      }
    }
    if(portal){
      const x=.207+pitch*(start+end)*.5,span=min(w-.657,range*pitch+.286)
      const col=garden?0xab643a:primary?0x9e6159:clinic?0x708295:0xb5ab9c
      box(trim,p,x,1.733,.188,span,3.447,.389,col)
      for(let j=0;j<4;j++)fen(p,x+span*(j-1.5)*.236,1.734,.414,span*.23,2.761,3)
      for(let t of [-1,1])strip(trim,p,x+t*.124,1.448,.516,.047,.538,.144,iron)
      const z=e.tight?.652:1.626
      box(trim,p,x,3.266,z/2,span+.597,.282,z+.041,col,true)
      strip(trim,p,x,3.394,z+.089,span+.691,.126,.179,zinc)
      if(!e.tight){
        for(let a of [-1,1])box(trim,p,x+a*(span*.5-.214),1.625,z-.164,.183,3.248,.165,col,true)
        for(let j=0;j<2;j++)box(trim,p,x,.082+j*.152,.677-.146*j,span,.172,1.426-.289*j,0x948f87)
      }
      const k=clinic?3:court?4:farm?6:primary?7:garden?8:dorm?9:0
      const panel=primary?4.017:clinic?3.135:court?2.513:2.227
      plaque(p,k,x,3.475+.134*panel,z+.051,panel,panel*.268)
      if(court||primary)flag(p,x-span*.399,3.413,z,1.472)
    }
  }

  const periodStyle=['gym','library','hospital','fire'].includes(type)
  for(let i=0;i<edges.length;i++){
    const wallEdge=edges[i],clearance=scales?.[i]
    // Apply a single setback to the entire elevation. A two-storey
    // pilaster must stay vertical even on streets with a narrow footway.
    const factor=clearance<1?max(.175,clearance):1
    const e=factor<1?{...wallEdge,tight:true,p:(x,y,d=0)=>wallEdge.p(x,y,d>0?d*factor:d)}:wallEdge
    const {len:w,p}=e
    if(!lod){
      const count=max(1,round(w/(type==='silk'?3.24:3.064)))
      wall.face(p(0,-.181),p(w,-.181),p(w,type==='gym'&&i>=2&&i<=4?4.262:H),p(0,type==='gym'&&i>=2&&i<=4?4.262:H),finish,
        type==='farm'&&i<2?plain:[0,0,count,max(1,floor(H/3.159))],[.47,.47,.95,.95])
      continue
    }
    const wallTop=type==='gym'&&i>=2&&i<=4?4.262:H
    const y=periodStyle?.523:.47
    coated(r,p,s,0,w,-.17,y,0,socle,type==='library'?2:0,.234,.869)
    coated(r,p,s,0,w,y,1.473,0,finish,type==='fire'?6:0,.764,.985)
    coated(r,p,s,0,w,1.473,wallTop-.681,0,finish,type==='fire'?6:0,.985,.921)
    coated(r,p,s,0,w,wallTop-.681,wallTop,0,finish,type==='fire'?6:0,.921,.414)
    if(type==='silk')development(p,i,w)
    else if(periodStyle){
      if(!occ(i))period(p,i,w)
      else if(H>6.72)for(let j=0;j<round(w/3.6);j++){
        heritageWindow(p,w*(j+.5)/round(w/3.6),H-3.263,.044,1.592,2.144,'fire')
      }
    }else campus(e,i)
  }
  function cover(points,top,finish='hip'){
    const line=points.map((a,j)=>edge(a,points[(j+1)%points.length]))
    roof(r,points,line,{...s,height:top,finish,mixed:false,model:null})
  }
  if(type==='gym'&&edges.length===8){
    cover([poly[0],poly[1],poly[6],poly[7]],H)
    // The courtyard porch only rises to the intermediate landing.
    const base=4.262
    for(let j=2;j<=4;j++){
      const {len:w,p}=edges[j]
      if(lod)strip(trim,p,w/2,base,.19,w+.229,.186,.251,zinc)
    }
    const rear=edge(poly[2],poly[5])
    coated(r,rear.p,s,0,rear.len,base,H,0,finish,0,.68,.985)
    if(lod){
      for(let j=0;j<3;j++)heritageWindow(rear.p,rear.len*(j+.5)/3,5.546,.025,1.526,2.658,'school')
      strip(trim,rear.p,rear.len*.5,H-.076,.374,rear.len+.327,.181,.417,zinc)
    }
    const front=edges[3],mid=front.len*.5,tip=front.p(mid,base+1.927,.368)
    const rearTip=rear.p(rear.len*.5,base+1.927,-.288)
    const a=front.p(-.316,base,.368),d=front.p(front.len+.316,base,.368)
    const h=rear.p(-.316,base,-.312),k=rear.p(rear.len+.316,base,-.312)
    trim.face(a,d,tip,null,finish)
    tile.face(a,tip,rearTip,h,0xe7a685,lod?[0,0,1.285,1.895]:plain)
    tile.face(tip,d,k,rearTip,0xe7a685,lod?[0,0,1.285,1.895]:plain)
    for(let u of [-.316,front.len+.316]){
      const l=min(u,mid),r=max(u,mid),y=l===mid?base+1.927:base,z=r===mid?base+1.927:base
      trim.face(front.p(l,y-.082,.39),front.p(r,z-.082,.39),front.p(r,z+.069,.39),front.p(l,y+.069,.39),plum)
    }
    if(full){
      const p=edges[7].p
      for(let k of [.18,.35,.67,.86]){
        const x=edges[7].len*k
        box(trim,p,x,H+3.446,-7.731,.734,2.855,.616,0xb29686,true)
        box(trim,p,x,H+4.944,-7.731,.926,.151,.781,iron,true)
      }
    }
  }else if(type==='fire'&&edges.length===6){
    const f=edges[3],q=f.p(f.len,-.1,-edges[2].len)
    const outer=[q[0],q[2]]
    cover([poly[3],poly[4],outer,poly[2]],H,'hip')
    cover([poly[5],poly[0],poly[1],outer],H,'hip')
  }else if(type==='silk'){
    cover(poly,H,'flat')
  }else if(type==='farm'&&edges.length===11){
    cover(poly,H,'flat')
    const {p,len}=edges[1]
    const a=p(0,H+.238),b=p(len,H+.238)
    const c=p(len,H+.939,-9.876),d=p(0,H+.939,-9.876)
    const e=p(0,H+.238,-19.561),f=p(len,H+.238,-19.561)
    trim.face(a,b,c,d,0x919593)
    trim.face(d,c,f,e,0x84898a)
    trim.face(e,a,d,null,finish)
    trim.face(b,f,c,null,finish)
  }else cover(poly,H,s.finish)
}
