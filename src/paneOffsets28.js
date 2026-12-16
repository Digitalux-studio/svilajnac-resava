// Prefix counts in town27 order. One or two bytes per house on disk,
// one pair of integer reads to validate even a dense late-join frame.
import source from '../data/paneOffsets28.bin'
const offsets=new Uint32Array(1+(source[0]|source[1]<<8))
for(let i=1,j=2;i<offsets.length;i++){
 const n=source[j++]
 offsets[i]=offsets[i-1]+(n<128?n:(n&127)|(source[j++]<<7))
}
export const paneTotal28=offsets[offsets.length-1]
export const paneOffset28=id=>offsets[id]
const flags=source.length-Math.ceil((offsets.length-1)/8)
export const hasPanels28=id=>!!(source[flags+(id>>>3)]&1<<(id&7))
