// Launcher artwork. The initial, sunset, cupola and church follow title12.webp.
// Render at build time only. No browser canvas, system fonts or native libraries.
const {writeFileSync,mkdirSync}=require('node:fs')
const {join}=require('node:path')
const {deflateSync,crc32}=require('node:zlib')

function uint(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,payload=Buffer.alloc(0)){
  const data=Buffer.concat([Buffer.from(type),payload])
  return Buffer.concat([uint(payload.length),data,uint(crc32(data))])
}
function png(size,scanlines){
  const header=Buffer.concat([uint(size),uint(size),Buffer.from([8,2,0,0,0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(scanlines,{level:9})),chunk('IEND')])
}

// Straight edges and cubic Bezier curves in a 512-unit drawing.
function path(...commands){
  const points=[]
  for(const cmd of commands){
    if(cmd.length===2){points.push(cmd);continue}
    const [x,y]=points.at(-1),[a,b,c,d,e,f]=cmd
    for(let i=1;i<=24;i++){
      const t=i/24,u=1-t
      points.push([x*u**3+3*a*t*u*u+3*c*t*t*u+e*t**3,y*u**3+3*b*t*u*u+3*d*t*t*u+f*t**3])
    }
  }
  return points
}
const initial=path([71,428],[141,425],[136,462],[135,470,136,473,144,472],
  [153,471,158,466,160,449],[162,432,157,430,142,421],[104,400],
  [82,388,79,372,85,338],[90,298,119,278,159,276],[201,273,238,281,239,311],
  [240,323,238,334,236,348],[169,351],[172,326],[174,313,157,314,154,326],
  [149,345,152,349,163,355],[207,380],[232,394,234,407,228,447],
  [222,488,190,511,146,512],[95,515,66,499,71,457])
  .map(([x,y])=>[252+(x-155)*1.49,287+(y-394)*1.09])
const sky=path([0,260],[0,224],[32,224],[53,197],[75,220],[75,183],[93,162],[110,183],
  [110,206],[117,206],[117,160],[112,160],[112,154],[116,154],
  [116,137,125,125,141,122],[141,114],[146,114],[146,122],
  [161,125,171,136,171,154],[176,154],[176,160],[171,160],
  [171,203],[202,186],[220,205],[323,205],[345,178],[369,194],
  [369,150],[363,150],[363,143],[369,143],[365,134],[368,124],
  [381,112],[388,93],[388,88],[382,88],[382,84],[388,84],[388,77],
  [392,77],[392,84],[398,84],[398,88],[392,88],[392,93],
  [400,112],[413,124],[416,134],[412,143],[418,143],[418,150],
  [412,150],[412,208],[430,188],[446,208],[466,197],[488,224],[512,224],[512,260])

function draw(size,scale){
  const aa=4,w=size*aa,buf=new Uint32Array(w*w)
  const s=scale*w/512,o=(w-s*512)/2
  function fade(a,b,t){
    t=Math.max(0,Math.min(1,t))
    const v=k=>Math.round((a>>k&255)*(1-t)+(b>>k&255)*t)
    return v(16)<<16|v(8)<<8|v(0)
  }
  const dusk=y=>y<143?fade(0xfff6ba,0xffad54,(y-33)/110):fade(0xffad54,0xff4368,(y-143)/88)
  const ink=0x23142e
  for(let i=0;i<w;i++){
    const y=(i+.5-o)/s
    const base=y<224?fade(0x101a2b,0x53213d,(y+32)/256):fade(ink,0x101623,(y-252)/230)
    buf.fill(base,i*w,(i+1)*w)
    const dx=Math.sqrt(233**2-(y-256)**2)
    if(y<=230&&dx>0){
      const stripe=(y>172&&y<175)||(y>193&&y<198)
      buf.fill(stripe?fade(dusk(y),ink,.47):dusk(y),i*w+Math.round(w/2-dx*s),i*w+Math.round(w/2+dx*s))
    }
  }
  // Even-odd scan conversion, with horizontal edges excluded.
  function fill(points,paint,ox=0,oy=0){
    const rows=[]
    let [a,b]=points.at(-1)
    for(const [c,d] of points){
      const y0=Math.max(0,Math.round(o+s*(Math.min(b,d)+oy)))
      const y1=Math.min(w,Math.round(o+s*(Math.max(b,d)+oy)))
      for(let i=y0;i<y1;i++){
        const x=o+s*(a+ox)+(i+.5-o-s*(b+oy))*(c-a)/(d-b)
        const row=rows[i]??=[]
        row.push(Math.max(0,Math.min(w,Math.round(x))))
      }
      a=c;b=d
    }
    rows.forEach((row,i)=>{
      row.sort((a,b)=>a-b)
      const color=typeof paint==='function'?paint((i+.5-o)/s-oy):paint
      for(let j=0;j<row.length;j+=2)buf.fill(color,i*w+row[j],i*w+row[j+1])
    })
  }
  fill(sky,ink)
  for(let x=123;x<=163;x+=9)fill([[x,164],[x+5,164],[x+5,176],[x,176]],dusk)
  fill(path([382,164],[382,153,399,153,399,164],[399,175,382,175,382,164]),dusk)
  fill([[386,181],[398,181],[398,197],[386,197]],dusk)
  // Layered dark outline and berry red extrusion from the title treatment.
  for(const dy of [0,19])for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    fill(initial,0x160f22,Math.cos(a)*8,dy+Math.sin(a)*8)
  }
  for(const dy of [18,9,0])fill(initial,dy===18?0xc72d5b:0x42192e,0,dy)
  fill(initial,y=>y<292?fade(0xfffdf3,0xfff7dc,(y-145)/147):fade(0xfff7dc,0xffcc81,(y-292)/121))
  fill(path([124,464],[175,442,331,419,406,431],[329,434,198,457,124,464]),0xff416b)

  // Downsample each size separately and encode opaque RGB with PNG Sub filtering.
  const rows=Buffer.alloc(size*(1+size*3))
  let i=0
  for(let y=0;y<w;y+=aa){
    rows[i++]=1
    let r=0,g=0,b=0
    for(let x=0;x<w;x+=aa){
      let rr=0,gg=0,bb=0
      for(let j=0;j<aa;j++)for(let k=0;k<aa;k++){
        const c=buf[(y+j)*w+x+k]
        rr+=c>>16;gg+=c>>8&255;bb+=c&255
      }
      rr=Math.round(rr/(aa*aa));gg=Math.round(gg/(aa*aa));bb=Math.round(bb/(aa*aa))
      rows[i++]=rr-r;rows[i++]=gg-g;rows[i++]=bb-b
      r=rr;g=gg;b=bb
    }
  }
  return png(size,rows)
}

module.exports=outDir=>{
  mkdirSync(outDir,{recursive:true})
  for(const [file,size,scale] of [['icon-192',192,1],['icon-512',512,1],
    ['icon-maskable',512,.82],['apple-touch-icon',180,1]]){
    writeFileSync(join(outDir,file+'.png'),draw(size,scale))
  }
}
