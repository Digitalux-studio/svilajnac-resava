import {gunzipSync} from 'fflate'
import strip from '../assets/yard19.bin'

// The lettering ends before row 800. Leave the existing blue enamel tile
// at x=1470..1710 untouched, with plenty of padding for its mip levels.
// V19 also uses the vacant square between U.grill and U.poster.
export function dressFurniture(texture){
  const image=texture.image
  if(!image||image.width!==2048||image.height!==1024)return
  const page=document.createElement('canvas')
  page.width=image.width;page.height=image.height
  const ctx=page.getContext('2d',{alpha:false})
  if(!ctx)return
  ctx.drawImage(image,0,0)
  const src=gunzipSync(strip)
  const inset=1696*192,plane=inset+256*256
  if(src.length!==2*plane)throw Error('Veličina materijala za ograde')
  for(const [offset,stride,width,height,x,y] of [[0,1696,1440,192,0,832],[1440,1696,256,192,1792,832],[inset,256,256,256,1024,256]]){
    const dest=ctx.createImageData(width,height),data=dest.data
    for(let j=0,u=0;j<height;j++){
      let i=j*stride+offset
      for(let k=0;k<width;k++){
        const warmth=src[i+plane]-128
        const n=src[i++]
        data[u++]=n+warmth;data[u++]=n;data[u++]=n-warmth;data[u++]=255
      }
    }
    ctx.putImageData(dest,x,y)
  }
  // TextureLoader calls this callback before first use. Reuse its original
  // source and render state. No second texture, upload or draw pass.
  texture.image=page
}
export const finish11={
  ashlar:[1032,264,112,112],enamel:[1160,264,112,112],
  sill:[1032,392,112,112],leaves:[1160,392,112,112],
  slat:[8,840,304,176], zinc:[1224,840,208,176], diamond:[1800,840,240,176],
  cement:[648,840,304,176], coping:[648,874,304,46],
  board:Array.from({length:6},(_,i)=>[969+i*40,840,38,176]),
  pier:Array.from({length:4},(_,i)=>[649+i*76,840,74,176]),
  brick:Array.from({length:6},(_,i)=>[329+i*50,840,49,176])
}
