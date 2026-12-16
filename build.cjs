const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const assert=require('node:assert/strict'),crypto=require('node:crypto')
process.chdir(__dirname)
const standalone=process.argv.includes('--standalone'),verify=process.argv.includes('--verify')
const read=f=>fs.readFileSync(f,'utf8')
const hash=value=>crypto.createHash('sha256').update(value).digest('hex').slice(0,20)
const out='public',files=new Set(),binary={},images=[],skies=[[],[],[]]
const skyNames=['day','gold','dusk']
const write=(file,data)=>{
 fs.writeFileSync(path.join(out,file),data)
 files.add('/'+file)
 return '/'+file
}
function asset(name,bytes){
 const ext=path.extname(name)
 return write('static/'+path.basename(name,ext)+'-'+hash(bytes)+ext,bytes)
}
function url(file,type){
 const data=fs.readFileSync(file)
 return standalone?'data:'+type+';base64,'+data.toString('base64'):asset(file,data)
}
function fonts(){
 let css=''
 for(const [name,font,weight] of [['Mono','ibm-plex-mono',500],['Barlow','barlow',600],['Barlow','barlow',700],['Condensed','barlow-condensed',800],['Condensed','barlow-condensed',900]]){
   for(const subset of ['latin','latin-ext']){
     const file='node_modules/@fontsource/'+font+'/files/'+font+'-'+subset+'-'+weight+'-normal.woff2'
     css+='@font-face{font-family:'+name+';font-weight:'+weight+';font-style:normal;font-display:swap;src:url('+url(file,'font/woff2')+') format("woff2");unicode-range:'+(subset==='latin'?'U+0000-00FF,U+2000-206F,U+20AC':'U+0100-024F,U+1E00-1EFF')+'}\n'
   }
 }
 return css
}
// Keep the exact source bytes. Images go through the browser's native cache.
// Map/mesh imports stay synchronous inside the game after the parallel reads.
const webAssets={name:'web-assets',setup(build){
 build.onLoad({filter:/\.(bin|webp|jpg|png)$/},({path:file})=>{
   const name=path.basename(file),ext=path.extname(file),id=path.basename(file,ext)
   const sky=skyNames.indexOf(id),ref=asset(name,fs.readFileSync(file))
   let expression=JSON.stringify(ref)
   if(sky>=0)skies[sky].push(ref)
   else if(ext==='.bin'){
     assert(!Object.hasOwn(binary,name),'Ambiguous resource '+name)
     binary[name]=ref
     expression='binary22['+JSON.stringify(name)+']'
   }else if(!id.startsWith('tour'))images.push(ref)
   return {contents:'export default '+expression,loader:'js'}
 })
}}
async function build(){
 fs.mkdirSync(out+'/static',{recursive:true})
 const bundle={write:false,bundle:true,minify:true,format:'iife',target:'es2022',legalComments:'inline'}
 const socket=(await esbuild.build({...bundle,entryPoints:['src/arenaSocketWorker.js']})).outputFiles[0].text
 const define={__TEST__:'false',__ARENA_WORKER__:JSON.stringify(socket)}
 const result=await esbuild.build({
   loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.bin':'binary'},
   plugins:standalone?[]:[webAssets],entryPoints:['src/main.js'],...bundle,define
 })
 const game=result.outputFiles[0].text
 let script=game,css=fonts()+['game','atlas','polish','patrol10','touch21','profili21','resava26','story27'].map(n=>read('src/'+n+'.css')).join('\n')
 let html=read('game.html')
 if(standalone)html=html.replace(/<!--WEB-->[\s\S]*?<!--\/WEB-->/g,'')
 else{
   html=html.replace(/<!--\/?WEB-->/g,'')
   css+='\n'+read('app.css')
   const entry=asset('game.js','window.resavaBytes.then(binary22=>{delete window.resavaBytes;\n'+game+'\n}).catch(window.resavaError);\n')
   const ordered=Object.fromEntries(Object.entries(binary).sort(([a],[b])=>a.localeCompare(b,'en')))
   const lobby=await esbuild.build({...bundle,define,plugins:[webAssets],entryPoints:['src/early.js']})
   const launcher=asset('lobby.js',lobby.outputFiles[0].contents)
   const film='assets/svilajnac27.mp4'
   // A user-initiated stream, intentionally outside the offline manifest,
   // preload queue and LAN zip. Only thumbnails are part of the game.
   const clip=fs.existsSync(film)?asset(film,fs.readFileSync(film)):''
   if(clip)files.delete(clip)
   html=html.replace('__FILM27__',clip).replace('__FILMPOSTER27__',()=>url('assets/film27.webp','image/webp'))
   const poster=asset('resava-menu.jpg',fs.readFileSync('src/resava-menu.jpg'))
   const config={entry,launcher,poster,binary:ordered,images:images.sort(),skies:skies.map(s=>s.sort())}
   script=read('app.js').replace('/*FILES*/',()=>JSON.stringify(config))
   require('./icons.cjs')(out)
   for(const icon of ['icon-192','icon-512','icon-maskable','apple-touch-icon'])files.add('/'+icon+'.png')
   write('manifest.webmanifest',read('manifest.webmanifest'))
 }
 const legal=(read('THIRD_PARTY.txt')+'\n'+read('IZVORI.md')).replace(/--/g,'- -')
 html=html.replace('__LOGO12__',()=>url('assets/title12.webp','image/webp')).replace('<!--ATLAS-->',()=>read('atlas.html'))
  .replace('__ROOMPOSTER27__',()=>url('assets/sprat28.webp','image/webp'))
  .replace('__MATCHPOSTER28__',()=>url('assets/ulaz28.webp','image/webp'))
  .replace('__CUTPOSTER27__',()=>url('assets/proboj27.webp','image/webp'))
  .replace('__KANAL27__',()=>url('assets/kanal27.mp4','video/mp4'))
  .replace('/*FONTS*/','').replace('/*CSS*/',()=>css).replace('/*GAME*/',()=>script.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+legal+'\n-->'
 if(!standalone){
   const list=[...files].sort()
   const worker=read('app-worker.js')
   const release=hash(html+worker+list.map(f=>hash(fs.readFileSync(out+f))).join(''))
   html=html.replace('<body>','<body data-release="'+release+'">')
   write('sw.js','const release='+JSON.stringify(release)+',files='+JSON.stringify(list)+'\n'+worker)
   console.log('Release',release,'·',list.length,'offline files')
 }
 if(verify){
   const vm=require('node:vm')
   const js=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'))
   assert.equal(hash(js),hash(script.replace(/<\/script/gi,'<\\/script')),'Incomplete game script')
   for(const code of [game,js])new vm.Script(code)
   assert(game.includes('touchDrive21')&&game.includes('walk21'),'Analog touch controls')
   assert(html.includes('#hud #touch [data-key=KeyS]')&&!html.includes('#hud #touch [data-key=KeyW]'),'Brake-only pedal layout')
   for(const s of ['id="stick"','id="pads"','id="home"','OpenStreetMap','WorldCover','Mapzen','woff2'])assert(html.includes(s),s)
   for(const s of ['window.qa=','__LOGO12__','__FILM27__','__FILMPOSTER27__','__ROOMPOSTER27__','__MATCHPOSTER28__','__CUTPOSTER27__','__KANAL27__','/*GAME*/','/*CSS*/','/*FONTS*/','<!--ATLAS-->','/*FILES*/'])assert(!html.includes(s)&&!game.includes(s),s)
   if(!standalone){
     new vm.Script(read(out+'/sw.js'))
     const app=JSON.parse(read(out+'/manifest.webmanifest'))
     assert.equal(app.display,'fullscreen')
     assert.equal(app.start_url,'/')
     for(const icon of app.icons)assert(files.has(icon.src))
     assert(html.includes('rel="manifest"')&&html.includes('data-release=')&&html.length<300000)
     assert(binary['city.bin']&&skies.every(set=>set.length===2))
     for(const file of files)assert(fs.statSync(out+file).size>0)
   }
   console.log('Verified release')
 }
 const file=standalone?'standalone.html':'index.html'
 write(file,html)
 if(!standalone)await require('./server/pack.cjs')(out,[...files].filter(f=>f!=='/index.html'&&f!=='/sw.js').sort(),html)
 console.log(file,Buffer.byteLength(html),'bytes')
}
build().catch(error=>{console.error(error);process.exitCode=1})
