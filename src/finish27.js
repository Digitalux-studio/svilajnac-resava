// Rebuild from the full-detail facade recipes with node finish27.test.cjs --write.
// The architecture generator is only needed by that offline tool.
import {data} from './layout.js'
import table from '../data/finish27.bin'

const roofs=[null,'clay','flat','metal']
const count=table[0]|table[1]<<8
const cache=new Map()

// The five named volumes in landmarks.js are separate from data.buildings.
// Use the main exterior finish where several storeys have different colours.
const landmarks=new Map([
  ['prestige',{color:0xe4bf7e,roof:'clay',brick:false}],
  ['dome',{color:0xe5d8c3,roof:'clay',brick:true}],
  ['museum',{color:0xe4e4de,roof:'flat',brick:false}],
  ['town',{color:0xe2b7a9,roof:'clay',brick:false}],
  ['church',{color:0xf3e8cd,roof:'clay',brick:false}]
])

export function finish27(a){
  if(!a)return null
  const {id,key}=a
  if(typeof key==='string')return landmarks.get(key)??null
  if(!Number.isInteger(id)||id<0||id>=count||count!==data.buildings.length||data.buildings[id][0]!==key)return null
  // Each parcel uses one little-endian word. The low three bits hold the
  // roof and brick flag, the rest index the shared lossless RGB palette.
  const i=2+id*2,code=table[i]|table[i+1]<<8
  if(cache.has(code))return cache.get(code)
  const j=2+2*count+3*(code>>>3),roof=roofs[code&3]
  if(!roof||j+2>=table.length)return null
  const color=table[j]<<16|table[j+1]<<8|table[j+2]
  const result={color,roof,brick:!!(code&4)}
  cache.set(code,result)
  return result
}
