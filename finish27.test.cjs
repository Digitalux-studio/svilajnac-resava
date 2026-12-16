// node --test finish27.test.cjs     read-only comparison with the current city
// node finish27.test.cjs --write   rebuild exterior finishes and storey profiles
'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const esbuild=require('esbuild')
const src=path.join(__dirname,'src')
const out=path.join(__dirname,'data','finish27.bin')
const profiles=path.join(__dirname,'data','storeys27.bin')
const source=name=>fs.readFileSync(path.join(src,name),'utf8').replace(/\r\n/g,'\n')
const opts={bundle:true,write:false,platform:'node',format:'cjs',target:'node20',
  loader:{'.bin':'binary','.jpg':'empty','.webp':'empty','.png':'empty'}}
function load(result){
  const mod={exports:{}}
  new Function('module','require','exports',result.outputFiles[0].text)(mod,require,mod.exports)
  return mod.exports
}

// Probe actual style selection immediately before mesh generation. Changes
// are in-memory only and never appear in either browser or server code.
const probe={name:'read-style',setup(build){
  build.onLoad({filter:/[\\/](buildings|architecture-public|architecture-works)\.js$/},({path:file})=>{
    const name=path.basename(file)
    let code=source(name)
    if(name==='buildings.js'){
      const start=code.indexOf('function buildOne(r,bldg){')
      const end=code.indexOf('  if(style.block&&blockRoof',start)
      const stop=code.lastIndexOf('  for(let i=0;i<edges.length;i++){',end)
      assert.ok(start>0&&end>stop&&stop>start&&code.slice(stop,end).includes('elevation(r,shallowEdge'))
      code=code.slice(0,stop)+'  r.style=style\n'+code.slice(stop)
      code=code.replace('function buildOne(r,bldg){','export function buildOne(r,bldg){')
      // The produce hall is an open metal structure with no style object.
      const shell=code.match(/  const shell=0x[^\n]+,screen=0x[^\n]+/)
      assert.ok(shell)
      code=code.replace(shell[0],shell[0]+"\n  r.style={wallColor:shell,industrial:true,finish:'gable'}")
    }else{
      const assign=/  s=\{\.\.\.s,[^}]*?wallColor:[^}]+\}/g
      assert.equal(code.match(assign)?.length,name==='architecture-public.js'?1:2)
      code=code.replace(assign,'$&\n  r.style=s')
    }
    return {contents:code,loader:'js'}
  })
}}
async function survey(){
  // Reuse the actual exclusion list and conversion of lots, including
  // shops, orientation, the street profile and the corrected polygons.
  const world=source('world.js')
  const lists=world.match(/^const custom13=.+/m)
  const loop=world.match(/^ for\(let \[id,x,z,points,kind,floors,front,name\] of data\.buildings\)\{[^]*?^ \}/m)
  assert.ok(lists&&loop&&loop[0].includes('byBuilding.get(id)'))
  const contents=[
    "import {data,pairs,nearest,outside} from './layout.js'",
    "import {byBuilding} from './retail.js'",
    "import {cultureKeys14} from './kultura14.js'",
    "import {postKeys14} from './posta14.js'",
    "import {schoolKeys13} from './schools13.js'",
    "import pumpLots from './pump-lots.json'",
    "import {buildOne} from './buildings.js'",
    "const rows=[],cell=()=>({b:rows})",
    lists[0],loop[0],
    "export {buildOne,rows,nearest,outside}",
    "export const ids=data.buildings.map(b=>b[0])"
  ].join('\n')
  return load(await esbuild.build({...opts,stdin:{resolveDir:src,contents},plugins:[probe]}))
}

// Run the actual full-detail geometry callbacks with empty texture coordinates.
// Assert the recorded pigment survives tessellation and that a sloping tile
// face exists for each clay roof. Small canopies do not count as a main roof.
function rendered({rows,buildOne,nearest,outside},t){
  const result=new Map(),uv=[0,0,.125,.125]
  result.profile=new Map()
  const atlas={rects:new Proxy({}, {get:()=>uv}),signName:()=> 'sign0'}
  let id,current,pigment,tiles,brick,faces=0
  function material(kind){
    return {face(a,b,c,d,color){
      faces++
      if(!current)current=finish(id,r.style)
      if(!pigment&&(kind==='wall'||id===397313711)){
        pigment=typeof color==='number'?color===current.color:
          typeof color==='string'&&parseInt(color.slice(1),16)===current.color
      }
      if(kind==='wall'&&a[1]===.415&&c[1]===1.14)brick=this.coating?.[2]===1
      if(kind==='tile'){
        const area=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))*.5
        if(area>1)tiles=true
      }
    }}
  }
  const r={lot:{nearest,outside},setback:new WeakMap(),lod:2,atlas,trim:material('trim'),wall:material('wall'),panes:material('panes'),tile:material('tile')}
  for(const b of rows){
    id=b.id
    r.style=current=null
    pigment=tiles=false
    brick=undefined
    buildOne(r,b)
    const {floors,level,base,height,commercial}=r.style
    if(floors&&base&&height){
      result.profile.set(id,[floors|(commercial?128:0),Math.round(Math.min(12.75,base)*20),
        Math.round(Math.min(12.75,level||3.1)*20),Math.round(Math.min(25.5,height)*10)])
    }
    assert.ok(pigment,'Nedostaje boja fasade '+id)
    assert.equal(current.roof==='clay',tiles,'Pokriće krova '+id)
    if(brick!==undefined)assert.equal(current.brick,brick,'Vidljiva opeka '+id)
    result.set(id,current)
  }
  t.diagnostic(rows.length+' modela, '+faces+' površina')
  return result
}

// Bespoke meshes skip buildOne. Keep the main visible wall or, for open
// structures, the canopy fascia. Confirm that each material still exists in
// its own generator so removed tints cannot silently become stale.
const models=[
  ['schools13.js',[
    [397317276,0xedeae1,'metal'],[397298367,0xe9c874,'metal'],[397308934,0xc5ca9e,'metal'],
    [684416619,0xe9c874,'clay']]],
  ['posta14.js',[[397300819,0xf5ecdb,'clay']]],
  ['kultura14.js',[[397300820,0xe6d6c3,'metal']]],
  ['station.js',[[397304220,0xc7bca4,'flat']]],
  ['topoljar13.js',[[397308359,0xfff4dc,'clay']]],
  ['pools.js',[[397316542,0xc8c6be,'metal'],[-10634,0xe2dfd2,'flat']]],
  ['dino13.js',[[397317285,0xc6b8a6,'flat'],[397317286,0xc6b8a6,'flat']]],
  ['hitna18.js',[[397367009,0xf9f7ef,'clay'],[397475612,0xe0cda7,'clay']]],
  ['landmarks.js',[[397369133,0xb39c72,'clay'],[398033592,0xaf2730,'clay']]],
  ['nis18.js',[[1082292215,0xc2c3bf,'flat']]],
  ['fuel4.js',[
    [1387813188,0x92989c,'flat'],[397659707,0x92989c,'flat'],[-4425,0x92989c,'flat'],
    [-4796,0xbdbebd,'flat'],[1097238029,0x00865c,'metal'],[1387813937,0x98b985,'clay']]]
]
function specialModels(){
  const result=new Map()
  for(const [file,values] of models){
    const code=source(file).toLowerCase()
    for(const [id,color,roof] of values){
      assert.ok(code.includes('0x'+color.toString(16).padStart(6,'0')),file+' '+id)
      result.set(id,{color,roof,brick:false})
    }
  }
  return result
}
function finish(id,s){
  assert.ok(s,'Missing style for '+id)
  const raw=s.wallColor
  if(typeof raw==='string')assert.match(raw,/^#[0-9a-f]{6}$/i)
  const color=typeof raw==='string'?parseInt(raw.slice(1),16):raw
  assert.ok(Number.isInteger(color)&&color>=0&&color<=0xffffff)
  assert.ok(['hip','gable','flat','streetPitch'].includes(s.finish))
  // These precede the generic roof path in blockRoof() and roof().
  const metal=s.block==='mansard'||id===397312690
  const tiles=s.court||s.block==='market'||s.block==='bank'
  const roof=metal?'metal':tiles?'clay':s.finish==='flat'?'flat':s.industrial?'metal':'clay'
  // The wall shader also applies exposed brick to skin 1 on assigned lots.
  return {color,roof,brick:!!s.brick||s.skin===1}
}
function encode(rows){
  assert.ok(rows.length<65536)
  const colors=new Map(),rgb=[],index=Buffer.alloc(2+rows.length*2)
  index.writeUInt16LE(rows.length)
  for(const [i,{color,roof,brick}] of rows.entries()){
    if(!colors.has(color)){
      colors.set(color,colors.size)
      rgb.push(color>>16,(color>>8)&255,color&255)
    }
    const type={clay:1,flat:2,metal:3}[roof]
    assert.ok(type&&colors.size<=8192)
    index.writeUInt16LE((colors.get(color)<<3)|(brick?4:0)|type,2+i*2)
  }
  return Buffer.concat([index,Buffer.from(rgb)])
}

test('Svi završni materijali odgovaraju trenutno iscrtanim parcelama',async t=>{
  const city=await survey(),{ids}=city,special=specialModels()
  const styles=rendered(city,t)
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(styles.size+special.size,ids.length)
  const rows=ids.map(id=>{
    assert.notEqual(styles.has(id),special.has(id),String(id))
    return special.get(id)??styles.get(id)
  })
  const bytes=encode(rows)
  const stacks=Buffer.from(ids.flatMap(id=>styles.profile.get(id)||[0,0,0,0]))
  if(process.argv.includes('--write')&&(!fs.existsSync(profiles)||!fs.readFileSync(profiles).equals(stacks)))fs.writeFileSync(profiles,stacks)
  assert.ok(fs.readFileSync(profiles).equals(stacks),'Ponovo pokreni node finish27.test.cjs --write')
  t.diagnostic(styles.profile.size+' visinskih profila za unutrašnjost, '+stacks.length+' B')
  if(process.argv.includes('--write')&&(!fs.existsSync(out)||!fs.readFileSync(out).equals(bytes)))fs.writeFileSync(out,bytes)
  assert.ok(fs.readFileSync(out).equals(bytes),'Ponovo pokreni node finish27.test.cjs --write')
  const reader=esbuild.buildSync({...opts,metafile:true,entryPoints:[path.join(src,'finish27.js')]})
  assert.ok(!Object.keys(reader.metafile.inputs).some(file=>file.endsWith('/buildings.js')||file.includes('/architecture-')))
  const {finish27}=load(reader)
  for(const [id,key] of ids.entries())assert.deepEqual(finish27({id,key}),rows[id],String(key))
  for(const a of [null,{}, {id:-1,key:ids[0]},{id:1,key:ids[0]},{id:ids.length,key:'jet'}]){
    assert.equal(finish27(a),null)
  }
  const landmarks=source('landmarks.js')
  for(const key of ['prestige','dome','museum','town','church']){
    const f=finish27({key})
    assert.ok(landmarks.includes('0x'+f.color.toString(16)))
    assert.equal(f.roof,key==='museum'?'flat':'clay')
  }
  t.diagnostic(styles.size+' standardnih i '+special.size+' posebna modela, '+bytes.length+' B')
})
