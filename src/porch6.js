// Surveyed facades and street-dependent styling. All surfaces reuse the
// standard wall, tile, window and trim streams.
const {min,max,hypot,floor,round}=Math
const pale=0xf1e6d2,iron=0x3c3935
const timber=new Set(['Hajduk Veljkova','Radomira Bisića','Jovana Jovanovića Zmaja','Humska','Njegoševa','Kosovska','Branka Radičevića'])
const white=new Set(['Karađorđeva','Radomira Bisića','Drinska','Kosovska','Dečanska','Vojvode Putnika','Bojača','Vojvode Stepe'])
const dark=new Set(['Mike Jovanovića Brade','27. marta','Prvog maja','Kamenička','Kosančićeva','Justina Popovića','Jovana Šarića'])
export function porchTraits(s,street,site,main){
  const k=s.seed>>>5
  s.main=main
  s.skyLight=(street==='Topličina'||street==='Drinska')&&k%4<2
  if(timber.has(street)&&k%4!==1)s.wood=true
  if(white.has(street))s.railColour=0xf5eada
  if(dark.has(street))s.railColour=0x3a4242
  if(street==='Stevana Sinđelića'&&k%3!==0)s.socle=0x793e35
  s.lamellae=street==='Justina Popovića'||s.houseType==='urban'&&k%4===1
  if(site){
    s.site=site
    s.floors=site.floors
    s.height=(site.height||s.base)+(s.floors-1)*s.level
    s.wallColor=site.wall;s.socle=site.base;s.finish=site.roof
    s.brick=!!site.brick;s.wood=!!site.wood;s.shutters=site.blind!==undefined
    s.skin=site.brick?1:site.facing?2:site.worn?6:0;s.dado=site.stone?2:0;s.age=site.patina
    s.houseType=site.brick?'brick':site.deep?'urban':site.worn?'classic':site.dual?'villa':'suburban'
    s.railColour=site.iron
  }
  s.entry=s.wood?k%3:s.houseType==='urban'?6+k%2:3+k%5
}
export function porchAtlas({paint,ctx,fill,fade,gradient,slat}){
  // Three timber, three PVC and two aluminium entrances with transoms,
  // kick plates, frosted safety glass and directional brushed grain.
  const frames=['#6d3d25','#8f5530','#633e2d','#efede3','#e4e6df','#bba58e','#3f4548','#55595d']
  for(let i=0;i<8;i++)paint('entry'+i,i*256,3328,256,252,(w,h)=>{
    const c=frames[i],metal=i>5,wood=i<3,handle=wood?'#c59c60':'#c1c5c0'
    fill('#201f20',0,0,w,h)
    fill(c,5,5,w-10,h-10)
    function panel(x,y,s,t,frost){
      fill('#322c27',x-3,y-1,s+6,t+3)
      if(frost){
        fill(fade('#5c7889','#1b1c1b',y,t),x,y,s,t)
        for(let u=x;u<x+s;u+=5)fill('#d8e0e531',u,y,2,t)
        ctx.globalCompositeOperation='destination-out'
        fill('#0006',x,y,s,t)
        ctx.globalCompositeOperation='source-over'
      }else{
        fill(c,x,y,s,t)
        slat(c,x+6,y+3,s-12,t-7)
      }
    }
    if(metal){
      if(i===6)panel(27,21,51,201,true)
      for(let y=34;y<=202;y+=34)fill('#141c22',i===6?87:14,y,i===6?152:226,1.47)
      if(i===7)for(let j=0;j<5;j++)panel(66,41+34*j,110,18,true)
    }else{
      const n=(i%3)+1
      for(let j=0;j<n;j++){
        const x=24+j*213/n
        panel(x,16,209/n-13,44,true)
        panel(x,73,209/n-13,wood?79:107,!(i%2))
        panel(x,wood?166:192,209/n-13,wood?55:30,false)
      }
    }
    if(wood)for(let j=0;j<130;j++){
      const x=11+(j*71)%230
      fill(j%3?'#100a091d':'#eedaba19',x,13+(j*7)%55,1.4,131+j%40)
    }
    fill(gradient('#100f0fa1','#d9e6e311',0,0,24,7),0,0,24,h)
    fill(fade('#08090aa9','#15151500',2,40),0,0,w,40)
    fill('#201c1b',205,106,15,metal?90:37)
    slat(handle,202,105,10,metal?87:35)
    if(!metal)slat(handle,178,108,32,5)
    fill('#39332c',202,127,5,5)
    fill(fade('#d8d2c3','#57554e',233,11),10,233,236,11)
  })
}
export function roller(api,r,e,s,x,y,w,h,k){
  const v=(s.seed%31+k*7+floor(y*5))%17
  if(!s.site&&v%5===0)return
  const closing=s.site?.blind??[.13,.27,.53,.16,.34,.93,.69,.98][v%8]
  const b=h*closing,modern=s.houseType==='urban',tone=s.site?.tone??(modern?5:s.wood?4:v===4?2:1)
  const {strip,label}=api,{trim,panes,atlas}=r
  const tint=s.site&&tone===0?0xce8f68:0xffffff
  label(panes,e.p,x,y-b*.5-.009,.145,w-.013,b,atlas.rects['shade'+tone],tint)
  if(r.lod<2)return
  const c=modern?0x55585b:s.wood?0x825137:s.site&&tone===0?0x874f33:s.ivory
  strip(trim,e.p,x,y+.038,.187,w+.16,.133,.162,c)
  strip(trim,e.p,x,y-b-.027,.162,w+.026,.032,.074,0x8b8374)
  if(w>1.55&&b>.45)strip(trim,e.p,x+w*.091,y-b*.5,.162,.042,b,.047,c)
}
export function cornice({strip},r,e,s){
  if(s.brick||e.len<3||s.houseType==='classic'||s.houseType==='urban')return
  const x=e.len*.5,H=s.height
  if(s.site||s.seed%3===0){
    strip(r.trim,e.p,x,H-.278,.147,e.len,.081,.168,s.ivory)
    strip(r.trim,e.p,x,H-.377,.071,e.len,.067,.073,s.ivory)
  }
  if(s.site?.scored||!s.site&&s.seed%14===1)for(let y=.684;y<H-.46;y+=.34)
    r.trim.face(e.p(0,y,.012),e.p(e.len,y,.012),e.p(e.len,y+.014,.012),e.p(0,y+.014,.012),0xa79685)
}
export function cottage(api,r,e,s){
  const {site,height:H}=s,{p,len}=e,{trim}=r
  const n=site.windows,full=r.lod===2
  if(full){
    cornice(api,r,e,s)
    api.downpipe(r,p,.127,H)
    if(site.ac)api.condenser(r,p,len*.5,2.81)
    api.strip(trim,p,len*.5,.428,.074,len,.048,.071,s.socle)
  }
  for(let i=0;i<n;i++){
    const x=(i+.5)*len/n,w=min(site.width,len/n-.62),h=1.482,top=2.634
    api.detailWindow(r,p,s,x,top-h*.5,w,h,12+i,false,full)
    if(site.blind)roller(api,r,e,s,x,top,w,h,i)
    if(full&&site.blooms){
      api.box(trim,p,x,1.189,.273,w*.83,.214,.309,0x9a5438)
      api.label(r.panes,p,x,1.335,.435,w*.79,.227,r.atlas.rects.hedgerow)
    }
  }
}
export function roofLight(r,e,a,b,H,rise){
  // Interpolate both eave and ridge. This follows skewed hip planes too.
  const {p,len}=e,amt=.685,u=.68
  const run=hypot(a[0]-b[0],a[2]-b[2])
  const width=.55/(len*(1-amt)+run*amt)
  const dy=.594/max(2.52,hypot(a[0]-e.a[0],a[2]-e.a[1],rise))
  const point=(t,v,offset)=>{
    const q=p(t*len,H,0)
    return [q[0]+(a[0]*(1-t)+b[0]*t-q[0])*v,H+v*rise+offset,q[2]+(a[2]*(1-t)+b[2]*t-q[2])*v]
  }
  const frame=(mesh,f,z,c,uv)=>{
    const l=u-f*width,t=u+f*width,d=amt-dy*f,h=amt+dy*f
    mesh.face(point(l,d,z),point(t,d,z),point(t,h,z),point(l,h,z),c,uv)
  }
  frame(r.trim,1.28,.034,iron)
  frame(r.trim,1.11,.071,0xa2a09c)
  frame(r.panes,1,.091,0xe1ebee,r.atlas.rects.glass0)
}
