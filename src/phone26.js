import {nearbyLoot} from './encounter26.js'

const money=n=>n.toLocaleString('sr-Latn')+' RSD'
const $=id=>document.getElementById(id)
export function campaignUI(g,story,{setMenu,redraw}){
 // A cached pre-campaign shell can still launch an existing room.
 if(!$('phoneBtn26'))return {open(){},close(){},hud(){}}
 const panel=document.createElement('dialog')
 panel.id='phone26'
 panel.setAttribute('aria-labelledby','phoneTitle26')
 panel.innerHTML=`<header><div><small>SVILAJNAC　/　TUĐI DUG</small><h2 id="phoneTitle26">Telefon</h2></div>
   <button data-do="close" aria-label="Nazad u igru">×</button></header>
   <div class="body26"><section><div class="chips26"><div>Kod tebe<b></b></div><div>Štek<b></b></div></div>
   <h3></h3><p></p><div class="progress26"><i></i></div>
   <div class="nav26"><button data-do="job">Zadatak</button><button data-do="home">Kuća</button><button data-do="shop">Butik</button></div></section>
   <section><div id="detail26"></div><button data-do="save">Sačuvaj igru</button>
   <div id="save26" aria-live="polite"></div></section></div>`
 document.body.append(panel)
 const query=s=>panel.querySelector(s)
 let tab='job',active=false,current='',lastLoot=false
 function repaint(message=''){
   const p=story.profile,home=story.near(g,'home'),shop=story.near(g,'shop')
   const atHome=tab==='home'&&home,atShop=tab==='shop'&&shop
   $('phoneTitle26').textContent=atHome?'Tvoja kuća':atShop?'Planeta Sport':'Telefon'
   const values=panel.querySelectorAll('.chips26 b')
   values[0].textContent=money(p.cash);values[1].textContent=money(p.stash)
   query('h3').textContent=(story.finished?'Epilog':String(p.step+1).padStart(2,'0'))+'　'+story.job.title
   query('p').textContent=story.ending||story.job.brief
   query('.progress26 i').style.width=(p.step/story.total*100)+'%'
   for(const b of panel.querySelectorAll('.nav26 button'))b.setAttribute('aria-pressed',String(b.dataset.do===tab))
   const detail=$('detail26')
   detail.replaceChildren()
   function text(label){
     const p=document.createElement('p');p.textContent=label;detail.append(p)
   }
   function action(value,label,color,disabled=false){
     const b=document.createElement('button')
     b.dataset.do=value;b.textContent=label;b.disabled=disabled
     if(color!==undefined){b.className='swatch26';b.style.setProperty('--tint','#'+color.toString(16).padStart(6,'0'))}
     detail.append(b)
   }
   if(atHome){
     action('deposit','Ostavi novac u šteku',undefined,!p.cash)
     action('withdraw','Uzmi novac iz šteka',undefined,!p.stash)
   }
   if(atHome||atShop){
     story.outfits.forEach((o,i)=>{
       const owned=p.owned.includes(i)
       if(atHome&&!owned)return
       action('outfit'+i,o.name+'　'+(i===p.outfit?'Na tebi':owned?'Obuci':money(o.price)),o.color,i===p.outfit)
     })
   }else if(story.canChoose&&tab==='job'){
     action('truth','Daj snimak Sari')
     action('deal','Prodaj snimak Vidanu')
   }else{
     const dest=tab==='home'?story.home:tab==='shop'?story.shop:story.job
     const d=Math.round(Math.hypot(dest.x-g.p.x,dest.z-g.p.z))
     text(tab==='home'?'U kući možeš da skloniš novac i promeniš odeću.':tab==='shop'?'Planeta Sport · Kupi novu odeću ili obuci svoju.':story.finished?'Grad je otvoren za istraživanje.':story.job.action)
     if(tab!=='job'||!story.finished)action('route','Prati na mapi　'+d+' m')
     if(tab==='job')text('Y radnja · V pozovi auto · F uđi ili izađi · X udarac · Q napad · G uzmi novac')
   }
   $('save26').textContent=message||(story.saving?'Napredak se čuva na ovom uređaju.':'Čuvanje nije dostupno u ovom pregledaču.')
 }
 function close(){
   if(panel.open)panel.close()
   setMenu('')
 }
 function open(section='job'){
   if(!story.active||panel.open)return
   tab=section;setMenu('phone');repaint();panel.showModal()
 }
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onclick=e=>{
   const command=e.target.closest('button')?.dataset.do
   if(!command)return
   if(command==='close')return close()
   if(['home','job','shop'].includes(command)){tab=command;return repaint()}
   if(command==='save')return repaint(story.saveGame(g)?'Sačuvano na ovom uređaju.':'Čuvanje nije uspelo. Omogući podatke sajta.')
   if(command==='route'){story.route(g,tab);return close()}
   if(command==='truth'||command==='deal'){if(story.choose(g,command))return close()}
   if(command==='withdraw'||command==='deposit')story.bank(g,command)
   if(command.startsWith('outfit')&&story.wear(g,+command.slice(6))){redraw();return close()}
   repaint(story.subtitle)
 }
 $('phoneBtn26').onclick=()=>open()
 function hud(){
   const show=story.active&&g.mode==='free'
   if(active!==show){
     active=show
     $('phoneBtn26').hidden=!active
     $('hud').classList.toggle('story26',active)
     if(!show){$('take26').hidden=$('brawl26').hidden=true;lastLoot=false;current=''}
   }
   if(!show)return
   const loot=!!nearbyLoot(g)
   if(lastLoot!==loot){lastLoot=loot;$('take26').hidden=!loot}
   if($('brawl26').hidden!==!!g.driving)$('brawl26').hidden=!!g.driving
   const label=story.finished?'Nastavi · Epilog':story.hasSave?'Nastavi priču · '+(story.profile.step+1)+' / '+story.total:'Priča · Dva moguća kraja'
   if(current!==label){current=label;$('storyTag26').textContent=label}
 }
 return {open,close,hud}
}
