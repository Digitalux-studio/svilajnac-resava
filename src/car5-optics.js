// Lower half of the reflection sheet, drawn once. Chrome and lens cells
// keep their spacing through motion thanks to the card's normal mip chain.
// No billboard is added: the images live on curved panels in the car mesh.
export function opticalSheet(c){
  c.save()
  c.translate(0,512)
  const fill=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
  const grad=(v,...colors)=>{
    const g=c.createLinearGradient(...v)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  const disk=(x,y,r,col)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
  const lens=(x,y,r,colors)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    disk(x,y,r,g)
  }
  const path=(pts,t,k=0)=>{
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    if(k){c.lineWidth=k;c.strokeStyle=t;c.stroke()}
    else{c.fillStyle=t;c.fill()}
  }
  const turn=Math.PI*2
  fill(0,0,1024,512,'#10141a')
  // A stepped alloy rim, ventilated rotor, locking bolts and tyre bead.
  c.save();c.translate(256,256)
  lens(0,0,245,['#1a1c1e','#18181b','#212225','#141619','#2b3034','#292b30','#191b20'])
  for(let i=0;i<126;i++){
    c.rotate(turn/126)
    fill(-3,220,4,20,'#34373b')
    fill(-2,223,2,17,'#202226')
    if(i%21<12)fill(-3,196,6,12,'#3d4146')
  }
  const steel=grad([-137,-111,136,121],'#343d47','#c1c7cd','#6c767e','#e8eaeb','#737d85')
  for(const [r,col] of [[182,'#111316'],[177,steel],[169,'#cfd2da'],[164,'#303338'],[146,'#15191d'],[136,'#50535a'],[131,'#64707b'],[90,'#343c44']])disk(0,0,r,col)
  for(let i=0;i<45;i++){
    c.rotate(turn/45)
    disk(0,123,2.4,'#26272a');disk(2,106,2.4,'#23242a')
  }
  for(let i=0;i<5;i++){
    c.rotate(turn/5)
    for(let k of [-1,1]){
      c.save();c.scale(k,1)
      path([1,22,15,22,58,157,29,162,2,85],'#23292f')
      path([-2,28,8,25,48,160,29,163,7,79],grad([0,29,24,164],'#8b9196','#e5ebee','#aab3bb','#f1f3f5'))
      path([8,28,48,160],'#f1f3f3',2);c.restore()
    }
  }
  disk(0,0,40,steel);disk(0,0,18,'#222a30')
  path([-12,-8,0,10,12,-8],'#c2c7d6',5)
  for(let i=0;i<5;i++){c.rotate(turn/5);disk(0,28,6,'#31373d');disk(0,28,4,'#a0a5ae')}
  c.restore()
  c.translate(512,0)
  // Front projector pods, central baffles and a warm amber side reflector.
  fill(0,0,512,128,grad([0,0,0,128],'#11151b','#4e606f','#10151f','#070c16','#4a5963','#0d1217'))
  for(let i=0;i<8;i++)fill(244+26*i,42,23,62,grad([0,42,0,104],'#232b36','#7395a9','#293446','#060a0e'))
  for(let i=0;i<4;i++){
    const x=250+i*47
    lens(x+14,71,36,['#faffff','#79a4df98','#5980b122','#668ccc00'])
    path([x,82,x+8,59,x+33,59,x+25,82],'#eef7ff')
  }
  for(const x of [71,167]){
    disk(x,71,52,'#070a12')
    disk(x,71,48,grad([0,22,0,119],'#161c22','#42454a','#d4dce3','#313235','#bbbbbf'))
    lens(x,71,44,['#6dbfff','#41608a','#112238','#080d15','#252930'])
    lens(x,71,34,['#ffffff','#d0efff','#4d78af','#193950','#6ea1c9','#98cdff'])
    disk(x-9,63,5,'#fff')
    path([x-35,67,x-24,49,x-4,45,x+19,47,x+32,62],'#e5fbff',4)
  }
  for(let j=0;j<5;j++)fill(468+j*6,65,3,24,'#f6a342')
  const day=[16,16,442,16,484,25,456,59]
  path(day,'#98dcffa8',24);path(day,'#ffffff',12)
  // Curved rear lamp with a folded light pipe, ribbed lens and reflector cells.
  c.translate(0,128)
  fill(0,0,512,128,grad([0,0,0,128],'#1b0c14','#b72028','#300813','#630915','#100a10'))
  for(let i=0;i<68;i++){
    const x=12+7*i
    path([x,109,x+22,53],i%2?'#bd1127':'#6c0c16',3)
  }
  for(let j=0;j<2;j++)for(let i=0;i<48;i++)fill(12+i*10,88+10*j,6,4,j?'#9e2531':'#da3534')
  const arc=[8,24,452,24,493,45,463,88,351,88]
  path(arc,'#db0e1d',35);path(arc,'#fe1b21',17);path(arc,'#ff6e51',5)
  fill(0,8,512,4,'#e9bdad82');fill(13,113,460,3,'#ec867e66')
  // Hexagonal intake inserts. The dark bore, raised rim and underside
  // reflection are baked together so distant grilles resolve to graphite.
  c.translate(0,128)
  fill(0,0,512,128,'#20232a')
  for(let j=-1;j<9;j++)for(let i=0;i<26;i++){
    const x=21*i+(j%2)*10.5,y=j*17
    path([x-9,y-4,x,y-10,x+9,y-4,x+9,y+5,x,y+10,x-9,y+4],'#070809')
    path([x-9,y+5,x,y+10,x+9,y+5],'#505861',2)
  }
  c.translate(0,128)
  fill(0,0,512,128,grad([0,8,0,128],'#121418','#243044','#141618','#14181d'))
  for(let i=0;i<66;i++)fill(i*8,17,3,96,'#343940')
  path([9,35,496,35,439,90,147,90],'#a71825',30)
  path([9,35,496,35,439,90,147,90],'#ff3426',8)
  c.restore()
}
