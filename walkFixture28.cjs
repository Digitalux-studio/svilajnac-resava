'use strict'
const pkg={exports:{}}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {Game,initPhysics} from './src/simulation.js'
  export {blocks} from './src/collision.js'
  export {mapRoute,pedestrianIndex} from './src/walk-route.js'
  export {town27} from './src/cityIndex27.js'
  export {windows28,panes28,paneAt28} from './src/glazing28.js'
  export {otherGlass28,replaced28} from './src/glazing28.js'
  export {panelCut28,panelHit28} from './src/panelPlane28.js'
  export {glassView28} from './src/glassView28.js'
  export {exterior28} from './src/walkDisplay28.js'
  export {createMatch} from './src/arenaRules.js'
  export {droneSpace} from './src/droneSpace.js'
  export {fleet} from './src/layout.js'
  export {windowRecords28,roofWindows28} from './src/windowRecords28.js'
  export {entrances28} from './src/entrances28.js'
  export {floorRadar28} from './src/floorRadar28.js'
  export {roomAudio28} from './src/roomAudio28.js'
  export {stepSurface28} from './src/floorFinish28.js'
  export {ground} from './src/layout.js'
  export {layout28} from './src/interior28.js'
  export {footStep28,passage28} from './src/passage28.js'
  export {entranceView28,pinEntrance28,address28} from './src/doorView28.js'
  export {steerStair28} from './src/stairSteer28.js'
  export {createStructures} from './src/destruction26.js'
  export {portals28,portalView28} from './src/portalView28.js'
  export {cityWear27} from './src/cityWear27.js'
  export {walkDisplay28,approach28} from './src/walkDisplay28.js'
  export * as T from 'three'
`},platform:'node',target:'node20',bundle:true,format:'cjs',write:false,
 loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}).outputFiles[0].text
new Function('module','exports','require','matchMedia',code)(pkg,pkg.exports,require,()=>({matches:false}))
const {town27,entrances28}=pkg.exports
const {items,lookup}=town27(),get=key=>items[lookup.get(key)],hero=get(397685200)
const door=entrances28(hero)[0]
const point=(d,t,side=0)=>({x:d.x+t*d.nx+side*d.u,z:d.z+t*d.nz+side*d.v})
module.exports={...pkg.exports,items,get,hero,door,point}
