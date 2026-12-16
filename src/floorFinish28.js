// One choice for the tread mesh, the room floor and their footfalls.
import {usage27} from './floorPlan27.js'
const stairs=new Set(['house','old','apartment','dorm','hotel'])
const parquet=new Set(['house','apartment','hotel','dorm','lobby'])
export const timberStair28=kind=>stairs.has(kind)
export const parquet28=use=>parquet.has(use)
export function stepSurface28(walk){
 const inside=walk.inside,profile=walk.plan?.profile
 if(!inside||!profile||inside.height<.07)return 'step'
 if(inside.onStair)return timberStair28(profile.kind)?'stairStep28':'stoneStep28'
 return parquet28(usage27(profile,inside.floor))?'oakStep28':'stoneStep28'
}
