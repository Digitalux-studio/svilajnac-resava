const fs=require('node:fs')
const esbuild=require('esbuild')
const {zipSync,strToU8}=require('fflate')

// Only include files from this build. Old hashed scripts, standalone builds,
// local configuration, development sources and credentials stay out.
module.exports=async function pack(out,list,html){
  const version=html.match(/data-release="([a-f0-9]+)"/)[1]
  const files=['/index.html',...list]
  const bundle=await esbuild.build({
    entryPoints:['server/host.cjs'],bundle:true,platform:'node',target:'node22',format:'cjs',
    write:false,minify:true,legalComments:'inline',loader:{'.bin':'binary'},
    define:{'process.env.WS_NO_BUFFER_UTIL':'true','process.env.WS_NO_UTF_8_VALIDATE':'true'},
    plugins:[{name:'release',setup(build){
      build.onResolve({filter:/^resava:release$/},()=>({path:'release',namespace:'memory'}))
      build.onLoad({filter:/.*/,namespace:'memory'},()=>({loader:'json',contents:JSON.stringify({files,version})}))
    }}]
  })
  const zip={
    'server.cjs':bundle.outputFiles[0].contents,
    'Pokreni-server.cmd':strToU8(fs.readFileSync('server/start.cmd','utf8').replace(/\r?\n/g,'\r\n')),
    'Uputstvo.txt':fs.readFileSync('server/Uputstvo.txt'),
    'Licences.txt':strToU8(['THIRD_PARTY.txt','IZVORI.md','node_modules/ws/LICENSE'].map(f=>fs.readFileSync(f,'utf8')).join('\n'))
  }
  for(const file of files){
    const data=file==='/index.html'?strToU8(html.replace('<body data-release=', '<body data-mini="1" data-release=')):fs.readFileSync(out+file)
    zip['public'+file]=[data,{level:file.endsWith('.js')||file.endsWith('.html')?5:0}]
  }
  const packed=zipSync(zip,{level:5})
  fs.writeFileSync(out+'/mini-server.zip',packed)
  console.log('Mini-server',version,'·',packed.length,'bytes')
}
