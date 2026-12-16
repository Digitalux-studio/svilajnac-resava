'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const pkg={}
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
  export {town27} from './src/cityIndex27.js'
  export {windows28,panes28,otherGlass28,replaced28} from './src/glazing28.js'
  export {entrances28} from './src/entrances28.js'
  export {windowRecords28,roofWindows28} from './src/windowRecords28.js'
`},bundle:true,platform:'node',format:'cjs',target:'node20',loader:{'.bin':'binary'},write:false}).outputFiles[0].text
new Function('module','exports','require',code)(pkg,{},require)
const {town27,windows28,panes28,windowRecords28,entrances28,otherGlass28,roofWindows28,replaced28}=pkg.exports
const {items}=town27(),out=[items.length&255,items.length>>8]
const extra=new Uint8Array(Math.ceil(items.length/8))
let retired=0,behindDoor=0,projected=0,roof=0,total=0,largest=0,empty=0,frames=0,survey=0,models=0,homes=0,missing=0
const bad=[]
for(const a of items){
 const panes=panes28(a),n=panes.length
 if(entrances28(a).length){homes++;if(!n)empty++}
 if(!a.kind){
   const records=windowRecords28(a),f=windows28(a),m=f.filter(w=>w.model&&!w.roof).length
   const q=otherGlass28(a),skylights=roofWindows28(a),old=replaced28(a)
   if(q.length)extra[a.id>>>3]|=1<<(a.id&7)
   retired+=old.length;behindDoor+=old.filter(o=>o.door).length
   projected+=q.length;roof+=skylights.length
   assert.equal(q.filter(w=>w.roof).length,skylights.length)
   assert.equal(m+old.length,records.length)
   survey+=records.length;models+=m;frames+=f.length
   if(m<records.length){
     missing+=records.length-m
     bad.push([a.key,records.length-m,records.length])
   }
 }
 assert(n<32768)
 if(n<128)out.push(n)
 else out.push((n&127)|128,n>>7)
 largest=Math.max(largest,n);total+=n
}
const dest='data/paneOffsets28.bin',data=Buffer.from([...out,...extra])
console.log({homes,total,largest,frames,empty,survey,models,retired,behindDoor,projected,roof,bytes:data.length})
if(bad.length)console.log('Occluded by doorway or another opening',bad.length,bad.sort((a,b)=>b[1]-a[1]).slice(0,8))
if(process.argv.includes('--check'))assert.deepEqual(fs.readFileSync(dest),data)
else fs.writeFileSync(dest,data)
