// Runs in the small HTML shell, before Three.js or the map have loaded.
(function start({binary,images,skies,entry,launcher,poster}){
 const $=id=>document.getElementById(id)
 const button=$('installGame'),dialog=$('installHelp'),status=$('cacheStatus')
 const mini=document.body.dataset.mini==='1'
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
 let install=null
 function draw(){
   button.hidden=mini||installed()
   button.classList.toggle('available',!!install)
   $('installText').textContent=ios?
     'U Safariju izaberi Podeli, zatim Dodaj na početni ekran. Uključi Otvori kao veb-aplikaciju ako je ponuđeno i potvrdi Dodaj.':
     matchMedia('(pointer:coarse)').matches?'U Chrome-u otvori meni ⋮, izaberi Dodaj na početni ekran, pa Instaliraj.':
     'U Chrome-u ili Edge-u klikni na ikonu za instalaciju u adresnoj traci ili izaberi instalaciju ove stranice iz menija pregledača.'
   $('installNative').hidden=!install
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();install=event;draw()})
 window.addEventListener('appinstalled',()=>{install=null;button.hidden=true;dialog.close()})
 async function ask(){
   if(!install){if(!dialog.open)dialog.showModal();return}
   const prompt=install;install=null
   try{
     if(dialog.open)dialog.close()
     await prompt.prompt()
     const result=await prompt.userChoice
     if(result.outcome==='accepted'){button.hidden=true;return}
   }catch{if(!dialog.open)dialog.showModal()}
   draw()
 }
 button.onclick=$('installNative').onclick=ask
 $('closeInstall').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 draw()
 function failed(){
   window.resavaParty?.failed()
   document.querySelector('#loading span').textContent='Preuzimanje nije završeno. Proveri vezu i pokušaj ponovo.'
   $('retryGame').hidden=false
 }
 $('retryGame').onclick=()=>location.reload()
 window.resavaError=failed
 let started=false
 function loadCity(){
 if(started)return
 started=true
 $('loading').hidden=false
 $('home').hidden=$('toolbar').hidden=$('shade').hidden=true
 // Start the independent binary reads before parsing the engine. Keep
 // image URLs intact so the browser can reuse the decoded textures.
 let done=0
 const total=Object.keys(binary).length
 window.resavaBytes=Promise.all(Object.entries(binary).map(async ([key,url])=>{
   const response=await fetch(url)
   if(!response.ok)throw Error('Missing map resource '+key)
   const bytes=new Uint8Array(await response.arrayBuffer())
   if($('retryGame').hidden)document.querySelector('#loading span').textContent='Učitavam podatke grada · '+(++done)+' / '+total
   return [key,bytes]
 })).then(entries=>Object.fromEntries(entries))
 window.resavaBytes.catch(failed)
 const script=document.createElement('script')
 script.src=entry;script.fetchPriority='high';script.onerror=failed
 document.head.append(script)
 let sky=1
 try{sky=Number(localStorage.getItem('resava.sun')??1)}catch{}
 const chosen=skies[sky]||skies[1]
 for(const url of [...images,...chosen]){
   const link=document.createElement('link')
   link.rel='preload';link.as=url.endsWith('.bin')?'fetch':'image'
   link.crossOrigin='anonymous';link.href=url;document.head.append(link)
 }
 }
 // Installation also works for players who only open the lobby.
 if(mini)loadCity()
 else{
   window.resavaLoadCity=loadCity
   $('screen').style.background='url("'+poster+'") 68% center / cover no-repeat'
   const script=document.createElement('script')
   script.src=launcher;script.fetchPriority='high';script.onerror=loadCity
   document.head.append(script)
 }
 window.addEventListener('load',async()=>{
   if(mini){status.textContent='Mini-server · '+location.host;return}
   if(!('serviceWorker' in navigator)){status.textContent='Za igranje je potrebna internet veza.';return}
   try{
     const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
     const offline=()=>{status.textContent='Solo igra je spremna i bez interneta. Za multiplayer je potrebna veza.'}
     const watch=worker=>{
       if(!worker)return
       const update=()=>{
         if(worker.state==='activated')offline()
         if(worker.state==='redundant')status.textContent='Čuvanje nije uspelo. Proveri vezu i slobodan prostor.'
       }
       worker.addEventListener('statechange',update);update()
     }
     reg.addEventListener('updatefound',()=>watch(reg.installing))
     if(reg.installing||reg.waiting)watch(reg.installing||reg.waiting)
     else if(reg.active)offline()
   }catch{status.textContent='Čuvanje nije dostupno. Za sada igraj uz internet vezu.'}
 },{once:true})
})(/*FILES*/)
