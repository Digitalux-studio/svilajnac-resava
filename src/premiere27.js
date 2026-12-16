import photoTop15 from '../assets/tour15-topPark.webp'
import image14_0 from '../assets/tour17-most.webp'
import image14_1 from '../assets/tour14-posta.webp'
import image14_2 from '../assets/tour14-kultura.webp'
import image14_3 from '../assets/tour15-park.webp'
import tour15 from './tour15.json'
import image13_0 from '../assets/tour13-dino.webp'
import image13_1 from '../assets/tour13-bazen.webp'
import image13_2 from '../assets/tour13-topoljar.webp'
import image13_3 from '../assets/tour16-osnovna.webp'
import image13_4 from '../assets/tour13-poljoprivredna.webp'

const $=id=>document.getElementById(id)
export function tourHeader27(home){
 $('edition27').hidden=!home
 $('tourKicker27').textContent=home?'Svilajnac   /   V28':'Svilajnac   /   Slobodna šetnja'
 $('tourTitle').textContent=home?'Od ulice do sprata':'Deset lokacija'
 $('tourPanel').scrollTop=0
}

// The small web lobby can show the same film and photos as the 3D menu.
// Reuse decoded thumbnails and hand controls to the engine once it starts.
export function mountTour27({visit,explore,matchWalk,breach,muted}){
 $('explore27').onclick=explore
 $('walkMatch28').onclick=matchWalk
 $('breach27').onclick=breach
 const cards=$('tourCards')
 const photos=[image14_0,image14_1,image14_2,image14_3,image13_0,image13_1,image13_2,image13_3,image13_4,photoTop15]
 for(const [i,place] of tour15.slice(0,photos.length).entries()){
   const button=cards.children[i]||document.createElement('button')
   if(!button.parentNode){
     button.dataset.visit=place.id
     button.innerHTML='<img loading="lazy" decoding="async" src="'+photos[i]+'" alt=""><b>'+String(i+1).padStart(2,'0')+'</b><span><small>'+place.tag+'</small>'+place.name+'</span><svg><use href="#arrow"/></svg>'
     cards.append(button)
   }
   button.onclick=()=>visit(i)
 }
 const play=$('playFilm27'),dialog=$('theater27'),video=$('film27')
 if(!play?.dataset.src||document.body.dataset.mini)return
 const available=()=>{
   play.hidden=!navigator.onLine
   $('tourLabel27').textContent=play.hidden?'Obilazak':'Trejler i obilazak'
 }
 available()
 window.addEventListener('offline',available)
 window.addEventListener('online',available)
 const failed=()=>{
   if(!dialog.open||!video.hasAttribute('src'))return
   video.hidden=true;$('filmInfo27').hidden=false
 }
 play.onclick=()=>{
   dialog.showModal()
   $('filmInfo27').hidden=true;video.hidden=false
   video.muted=muted()
   video.src=play.dataset.src
   video.play().catch(e=>{if(e.name==='NotSupportedError')failed()})
 }
 video.onerror=failed
 $('stopFilm27').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onclose=()=>{
   video.pause();video.removeAttribute('src');video.load()
   if(!$('tourPanel').hidden)play.focus({preventScroll:true})
 }
 return ()=>{
   window.removeEventListener('offline',available)
   window.removeEventListener('online',available)
   if(dialog.open)dialog.close()
 }
}
