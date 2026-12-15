const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
process.chdir(__dirname)
const test=false
const src=f=>fs.readFileSync(f,'utf8')
let css=''
for(const [name,font,weight] of [['Mono','ibm-plex-mono',500],['Barlow','barlow',600],['Barlow','barlow',700],['Condensed','barlow-condensed',800],['Condensed','barlow-condensed',900]]){
 for(const subset of ['latin','latin-ext']){
   const file='node_modules/@fontsource/'+font+'/files/'+font+'-'+subset+'-'+weight+'-normal.woff2'
   css+='@font-face{font-family:'+name+';font-weight:'+weight+';font-style:normal;font-display:swap;src:url(data:font/woff2;base64,'+fs.readFileSync(file).toString('base64')+') format("woff2");unicode-range:'+(subset==='latin'?'U+0000-00FF,U+2000-206F,U+20AC':'U+0100-024F,U+1E00-1EFF')+'}\n'
 }
}
let bundle=esbuild.buildSync({loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.bin':'binary'},entryPoints:['src/main.js'],write:false,bundle:true,minify:true,format:'iife',target:'es2022',legalComments:'inline',define:{__TEST__:String(test)}}).outputFiles[0].text
const legal=(src('THIRD_PARTY.txt')+'\n'+src('IZVORI.md')).replace(/--/g,'- -')
let html=src('game.html').replace('__LOGO12__','data:image/webp;base64,'+fs.readFileSync('assets/title12.webp').toString('base64')).replace('<!--ATLAS-->',()=>src('atlas.html')).replace('/*FONTS*/',()=>css).replace('/*CSS*/',()=>src('src/game.css')+src('src/atlas.css')+src('src/polish.css')+src('src/patrol10.css')+src('src/touch21.css')+src('src/profili21.css')).replace('/*GAME*/',()=>bundle.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+legal+'\n-->'
fs.mkdirSync('public',{recursive:true})
if(test)throw Error('Only release builds are supported here')
if(process.argv.includes('--verify')){
 const assert=require('node:assert/strict'),crypto=require('node:crypto')
 const js=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'))
 // Compare the embedded game to this checkout's build, even after a source change.
 const sha256=value=>crypto.createHash('sha256').update(value).digest('hex')
 assert.equal(sha256(js),sha256(bundle.replace(/<\/script/gi,'<\\/script')),'Incomplete game script')
 new (require('node:vm').Script)(js,{filename:'game.js'})
 assert(js.includes('touchDrive21')&&js.includes('walk21'),'Analog touch controls')
 assert(html.includes('#hud #touch [data-key=KeyS]')&&!html.includes('#hud #touch [data-key=KeyW]'),'Brake-only pedal layout')
 for(const s of ['id="stick"','id="pads"','id="home"','OpenStreetMap','WorldCover','Mapzen','data:font/woff2'])assert(html.includes(s),s)
 for(const s of ['window.qa=','__LOGO12__','/*GAME*/','/*CSS*/','/*FONTS*/','<!--ATLAS-->'])assert(!html.includes(s),s)
 console.log('Verified V21 release')
}
fs.writeFileSync('public/index.html',html)
console.log('Svilajnac V21',Buffer.byteLength(html),'bytes')
