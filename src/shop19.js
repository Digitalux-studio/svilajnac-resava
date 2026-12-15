// ID-specific fittings only. Existing map labels and entrances remain the
// authority. The photos and the extent of each interpretation are in IZVORI-LOKALI19.md.
const white=0xffffff,brass=0xb48b50
export const profiles19={
  'auto-skola-semafor-398034273':{
    detail:'semafor',display:[10,-1,-1],awning:false,blade:false
  },
  'hotel-san-marko-5168721023':{
    detail:'san',paint:[0x393e40,0xfdfdfa,0x373d42,0x595d60],finish:'metal',
    awning:false,blade:true,display:[51,14],room:54
  },
  'divine-park':{
    detail:'divine',paint:[0x252f32,0xefdbb3,0x343c41,0x70675e],finish:'metal',
    awning:false,blade:false,display:[51,14,51],room:52
  },
  'etno-kafana-trajko':{
    detail:'trajko',paint:[0xe2c696,0x38271f,0x50372a,0xd9bd92],cloth:0x204b90,
    awning:true,display:[14,51,3,51],room:53
  },
  'mara-restoran':{detail:'mara',display:[51,3],room:54},
  'braca-ilic-kriva':{detail:'ilic'},
  'braca-ilic-ustanicka':{detail:'ilic'},
  'lidl-1434005096':{detail:'supermarket',display:[8,12,46,8,12,8,46,8]},
  'tehnomedia-14201040887':{detail:'media',panel:0x39393c},
  'pepco-14201040888':{detail:'pepco',panel:0x46484b,display:[36,37,39,38,1,36]},
  'sinsay-14201040889':{detail:'fashion',panel:0x303035},
  'sopharmacy-14201040885':{detail:'apothecary',panel:0x505155,display:[2,25,2,25,2,2]}
}

export function lettering19(o,text,fill,fg){
  if(o.detail==='san'){
    text('San Marko',142,41,49,fg,'Georgia,serif','italic 700',231)
    fill(269,14,2,52,fg)
    text('SOBE',329,28,26,fg,'Arial',700,101,3)
    text('RESTAURANT',330,56,16,fg,'Arial',600,103,.4)
  }else if(o.detail==='divine'){
    text('HOTEL',200,18,16,fg,'Arial',500,110,5)
    text('DIVINE PARK',200,51,35,fg,'Georgia,serif',500,314,5)
    for(const x of [28,270])fill(x,18,102,1.6,fg)
  }else if(o.detail==='trajko'){
    text('КАФАНА',200,19,18,fg,'Georgia,serif',700,170,4)
    for(const x of [33,277])fill(x,18,90,2,fg)
    text('ТРАЈКО',200,51,43,fg,'Georgia,serif',700,273,5)
  }else if(o.detail==='mara'){
    text('RESTORAN',200,20,15,fg,'Arial',600,155,4)
    text('MARA',200,51,43,fg,'Georgia,serif',700,220,4)
    for(const x of [27,295])fill(x,44,78,2,fg)
  }else return false
  return true
}

// The last 400x80 cell is separate from V11's icon row. The production
// atlas remains 2030x1972. No image files, textures or material changes.
export function print19(art,crop,fill,text,shade,dot,columns,slot){
  const x=slot%columns*400,y=640+Math.floor(slot/columns)*80
  art.departments=['APOTEKA','TELEVIZORI','TELEFONI'].map((label,i)=>
    crop(x+i%2*120,y+Math.floor(i/2)*40,120,40,()=>{
      fill(0,0,120,40,i?'#bf1566':'#117663')
      text(label,60,21,16,'#fff','Arial',800,106,.4)
    }))
  // A matched pair of small printed produce cards. No prices, dates or offers.
  art.produce=[0,1].map(i=>crop(x+120+60*i,y+40,60,40,()=>{
    fill(0,0,60,40,'#f5f0db')
    fill(0,0,60,8,'#0d437d')
    fill(0,31,60,9,'#edd833')
    fill(0,30,60,1,'#d82523')
    for(const [u,v,r] of [[18,23,8],[31,18,9],[42,23,7],[29,23,8]]){
      dot(u,v,r,i?'#e79018':'#c42317')
      dot(u-1.4,v-1.5,r*.8,i?'#ffa426':'#e33620')
      dot(u-3,v-3,1.7,'#ffe8b785')
      fill(u-1,v-r-2,2,4,'#47411d')
      dot(u+3,v-r,2,'#537528')
    }
  }))
  art.fashion=crop(x+240,y,80,80,()=>{
    fill(0,0,80,80,'#18191a')
    for(const [i,label] of ['WOMEN','KIDS','MEN','HOME'].entries())
      text(label,40,15+i*17,13,'#faf9f5','Arial',700,63,1)
  })
  art.checks=crop(x+320,y,80,80,()=>{
    fill(0,0,80,80,'#efdac4')
    for(let j=0;j<80;j+=16){
      fill(j+3,0,8,80,'#a51f24b2')
      fill(0,j+3,80,8,'#a51f24b2')
      fill(j+3,0,16,80,shade(j+3,0,16,0,['#210b0c55','#eedfc900','#210b0c45']))
    }
    fill(0,0,80,80,shade(0,0,0,80,['#4218086a','#d8b29800','#3b21144b']))
  })
}

// Decorations live inside one fixed pane, clear of the sliding entrance.
// At middle distance keep broad films, cornices and signs for continuity.
export function display19({o,art,plane,face,box,x,dx,sill,top,i,n,item,hi,leftSide}){
  if(dx<.63)return
  const outer=leftSide?i===0:i===n-1
  const mid=x+dx*.5
  switch(o.detail){
    case 'semafor':{
      // Classroom privacy film, wholly below the existing learner plate
      // and pinstripes. The door, map name and V11 lettering stay intact.
      const h=.968-sill
      if(h>.1){
        plane(x+.032,sill+.028,.118,dx-.064,h-.028,0xa1b2b1,art.panel,.11)
        if(hi){
          plane(x+.041,.899,.123,dx-.082,.032,0xdee6e1,art.trim,.16)
          for(let j=0;j<4;j++)plane(x+dx*(.07+.23*j),.792,.121,dx*.12,.02,0xe4e4d8)
        }
      }
      if(hi&&outer&&top>2.31){
        box(x+.046,top-.23,.11,dx-.092,.168,.06,0xe2dace,art.trim)
        for(let j=0;j<4;j++)plane(x+.06,top-.069-j*.039,.174,dx-.12,.009,0x827f75)
      }
      break
    }
    case 'media': {
      // The computer display carries its own label. Don't advertise an
      // unrelated department on a bay just because it is on a corner.
      if(item===26||item===7)plane(x+.026,2.71,.127,dx-.052,.328,white,art.departments[item===26?1:2],.34)
      else plane(x+.026,2.71,.127,dx-.052,.328,o.base,art.trim,.42)
      plane(x+.026,sill+.039,.124,dx-.052,.135,o.base,art.trim,.18)
      if(hi)plane(x+.044,2.726,.13,dx-.088,.008,0xffc2d7)
      break
    }
    case 'fashion':
      if(outer&&!leftSide){
        const span=Math.min(dx*.75,.91)
        plane(mid-span*.5,1.146,.133,span,1.185,white,art.fashion,.19)
        if(hi)for(const t of [-1,1])plane(mid+span*t*.36,2.33,.121,.007,.32,0x606064)
      }
      plane(x+.038,sill+.033,.12,dx-.076,.202,o.base,art.trim)
      break
    case 'apothecary': {
      const lo=sill+.058,y=lo+.397,sign=leftSide?-1:1
      const rise=sign*(i-(n-1)*.5)*.045
      const a=y+rise-sign*.0225,b=y+rise+sign*.0225
      face([x,lo,.122],[x+dx,lo,.122],[x+dx,b,.122],[x,a,.122],0xcde8dc,art.panel,.08)
      face([x,a,.122],[x+dx,b,.122],[x+dx,b+.062,.122],[x,a+.062,.122],o.base,art.trim,.12)
      break
    }
    case 'pepco':
      plane(x+.033,sill+.034,.12,dx-.066,.263,o.base,art.trim,.15)
      if(hi)plane(x+.033,sill+.305,.121,dx-.066,.012,white,art.blank,.24)
      break
    case 'supermarket':
      if(leftSide?i===n-1:i===0){
        const span=Math.min(dx-.15,1.37)
        if(hi){
          box(mid-span*.5,2.216,.114,span,.025,.026,0x999e9e,art.aluminium)
          for(const k of [-1,1])plane(mid+k*span*.39,2.24,.121,.008,top-2.32,0x5a5a5b)
        }
        for(let k=0;k<2;k++){
          const u=mid-span*.5+span*.5*k
          plane(u+.016,1.641,.132,span*.5-.032,.577,white,art.produce[k],.17)
        }
      }
      break
    case 'divine':
      if(hi)for(const dir of [-1,1]){
        const u=mid+dir*(dx*.5-.065)
        plane(u-.012,sill+.06,.126,.024,top-sill-.18,white,art.gilt,.08)
      }
      break
    case 'san':
      plane(x+.035,sill+.022,.119,dx-.07,.125,0x43474a,art.trim)
      if(hi){
        plane(x+.037,.989,.124,dx-.074,.023,0xbfc2ba,art.aluminium)
        plane(x+.037,1.033,.124,dx-.074,.012,0xbfc2ba,art.aluminium)
      }
      break
    case 'trajko':
      // A short gathered curtain on the two side windows. Do not place
      // loose chairs, tables or a terrace on the public footway.
      if(outer){
        const span=Math.min(dx*.79,1.32),u=mid-span*.5
        for(let j=0;j<3;j++)plane(u+span*j/3,sill+.058,.134,span/3,.36,white,art.checks,.05)
        if(hi){
          box(u-.028,sill+.416,.126,span+.056,.027,.026,brass,art.gilt)
          const lo=sill-.095
          box(u,lo,.164,span,.19,.172,0x923a2f,art.wood)
          box(u-.018,lo+.17,.159,span+.036,.04,.196,0xb55742,art.trim)
          for(let j=0;j<14;j++){
            const cx=u+span*(j+.5)/14,cy=lo+.19,v=.256+.036*Math.sin(j)
            const tx=cx+.047*Math.sin(j*17),ty=cy+.111+.048*(1+Math.cos(j*7.3))
            const mid=(tx+cx)*.5,m=(cy+ty)*.5
            face([cx-.028,cy,v],[mid+.061,m,v+.03],[tx,ty,v-.022],[mid-.035,m,v],
              [0x485324,0x87a039,0x586731,0x7d884a][j%4],art.plaster)
            face([cx-.024,cy,v+.044],[mid+.053,m,v+.06],[tx-.043,ty-.022,v+.051],[mid-.04,m,v+.053],
              [0x778a3d,0x50682a,0x3f5834][j%3],art.plaster)
            if(j%3===1){
              face([tx-.039,ty-.012,v],[tx-.009,ty-.052,v+.015],[tx+.034,ty-.008,v],[tx,ty+.034,v+.014],j%2?0xd8443e:0xf2cf76,art.plaster)
              plane(tx-.012,ty-.017,v+.019,.025,.021,0xffed9b)
            }
          }
        }
      }
      break
    case 'ilic':
      if(hi)for(const sign of [-1,1]){
        const u=mid+sign*(dx*.5-.073)
        plane(u-.011,sill+.12,.123,.022,top-sill-.245,white,art.gilt,.07)
      }
      plane(x+.045,top-.167,.128,dx-.09,.081,0x654530,art.wood)
      if(hi)plane(x+.052,top-.174,.129,dx-.104,.012,0xffd996,art.blank,1.12)
      break
    case 'mara':
      if(hi)box(x+.048,sill+.071,.119,dx-.096,.054,.048,brass,art.gilt)
      break
  }
}

export function portal19({o,art,plane,box,d0,d1,door,top,fieldL,fieldR}){
  if(o.detail==='media'){
    for(const x of [fieldL-.237,fieldR]){
      for(let j=1;j<8;j++)plane(x,.388*j,.181,.235,.008,0x1c1e20)
    }
    plane(d0+.042,2.711,.124,d1-d0-.084,.326,white,o.tag,.56)
  }else if(o.detail==='apothecary'){
    plane(d0+.042,2.711,.124,d1-d0-.084,.326,white,art.departments[0],.41)
  }else if(o.detail==='san'||o.detail==='divine'){
    // Narrow projecting dark steel head and aluminium flashing.
    box(fieldL,top-.118,.144,fieldR-fieldL,.095,.271,0x2e3439,art.trim)
    plane(fieldL,top-.033,.417,fieldR-fieldL,.014,0xb5baba,art.aluminium)
    plane(door-.309,top-.11,.419,.618,.011,0xffeac9,art.blank,1.1)
  }else if(o.detail==='ilic'||o.detail==='mara'){
    for(const x of [d0,d1])plane(x-.018,.167,.177,.015,top-.234,white,art.gilt,.16)
    box(d0,2.175,.142,d1-d0,.059,.055,o.frame,art.wood)
    plane(d0,2.183,.199,d1-d0,.011,white,art.gilt,.22)
  }
}
