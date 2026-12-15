import rows from './gardens19.json'
import {ground} from './layout.js'

// x, z, height, flora family, crown style, owner fence index, optional seed.
// Negative owners are verge groups. Values <= -1000 encode -(1000+streetId).
// A separate range keeps every pre-existing plant seed and avenue stable.
// The offline setbacks include foliage width. Do not scatter on load.
const styles=[undefined,'round','burgundy','burgundy-round']
export function gardens19(cell){
  for(let i=0;i<rows.length;i++){
    const [x,z,h,k,style,,seed=2900000+i]=rows[i]
    cell(x,z).plants.push({x,z,h,k,y:ground(x,z),style:styles[style],seed})
  }
  return rows.length
}
