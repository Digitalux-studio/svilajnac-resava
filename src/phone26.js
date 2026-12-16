import {nearbyLoot} from './encounter26.js'
import {employee} from './cast27.js'
import {showJournal,showCounter,showDecision,showFile} from './story27View.js'
import {summary} from './story27.js'
import {withheld} from './story27Night.js'

const money=n=>n.toLocaleString('sr-Latn')+' RSD'
const $=id=>document.getElementById(id)
// Read media queries at draw time, including a device rotation mid-dialogue.
const framing={
 get portraitFraming(){return matchMedia('(max-width:770px) and (orientation:portrait)').matches},
 get compact(){return matchMedia('(max-height:520px) and (orientation:landscape)').matches}
}
export function campaignUI(g,story,{setMenu,redraw}){
 // A cached pre-campaign shell can still launch an existing room.
 if(!$('phoneBtn26'))return {open(){},close(){},hud(){},talk(room,got,collect){if(!got)collect?.()}}
 const panel=document.createElement('dialog')
 panel.id='phone26'
 panel.setAttribute('aria-labelledby','phoneTitle26')
 panel.innerHTML=`<header><div><small>SVILAJNAC　/　TUĐI DUG</small><h2 id="phoneTitle26">Telefon</h2></div>
   <button data-do="close" aria-label="Nazad u igru">×</button></header>
   <section id="shift27" hidden></section>
   <div class="body26"><section><div class="chips26"><div>Kod tebe<b></b></div><div>Štek<b></b></div></div>
   <h3></h3><p></p><div class="progress26"><i></i></div>
   <div class="nav26"><button data-do="job">Zadatak</button><button data-do="home">Kuća</button><button data-do="shop">Butik</button></div>
   <button data-do="cases">Druga smena <small></small></button></section>
   <section><div id="detail26"></div><button data-do="save">Sačuvaj igru</button>
   <div id="save26" aria-live="polite"></div></section></div>`
 document.body.append(panel)
 const query=s=>panel.querySelector(s)
 let tab='job',active=false,current='',lastLoot=false,ctx=null,selected=''
 function repaint(message=''){
   if(tab==='decision'&&!story.atDecision(g))tab='job'
   const night=tab==='decision'||tab==='file'
   const other=tab==='cases'||tab==='staff'||night
   if(ctx){
     const frame=tab==='staff'?framing:null
     if(ctx.room.conversation!==frame){ctx.room.conversation=frame;redraw()}
   }
   const area=$('shift27')
   panel.scrollTop=0
   panel.classList.toggle('counter27',tab==='staff')
   panel.classList.toggle('journal27',tab==='cases')
   panel.classList.toggle('night27',night)
   area.replaceChildren();area.hidden=!other
   query('.body26').hidden=other
   if(other){
     const [title,kicker]=tab==='staff'?showCounter(area,g,story,ctx,message):
       tab==='decision'?showDecision(area,story,message):
       tab==='file'?showFile(area,story):showJournal(area,g,story,selected,message)
     $('phoneTitle26').textContent=title
     query('header small').textContent=kicker
     return
   }
   query('header small').textContent='SVILAJNAC　/　TUĐI DUG'
   const p=story.profile,home=story.near(g,'home'),shop=story.near(g,'shop')
   const totals=summary(p)
   query('[data-do="cases"] small').textContent=(totals.finished?'Epilog':totals.complete+' / '+totals.count+' priča')+
     (totals.debt?'  ·  Dug '+money(totals.debt):'  ·  15 likova')+'   ›'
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
   }else if(story.atDecision(g)&&tab==='job'){
     action('decision',story.job.action+' · Odluka')
   }else{
     const dest=tab==='home'?story.home:tab==='shop'?story.shop:story.job
     const d=Math.round(Math.hypot(dest.x-g.p.x,dest.z-g.p.z))
     text(tab==='home'?'U kući možeš da skloniš novac i promeniš odeću.':tab==='shop'?'Planeta Sport · Kupi novu odeću ili obuci svoju.':story.finished?'Grad je otvoren za istraživanje.':story.job.action)
     if(tab!=='job'||!story.finished)action('route','Prati na mapi　'+d+' m')
     if(tab==='job')text('Y radnja · V pozovi auto · F uđi ili izađi')
   }
   if(tab==='job'){
     const debt=withheld(p)
     action('file',story.finished?'Ishod i odluke':debt?'Odbitak na kraju · '+money(debt):'Dosije · Minus sedam')
   }
   $('save26').textContent=message||(story.saving?'Napredak se čuva na ovom uređaju.':'Čuvanje nije dostupno u ovom pregledaču.')
 }
 function close(){
   if(panel.open)panel.close()
   if(ctx)ctx.room.conversation=null
   ctx=null;selected=''
   setMenu('')
 }
 function open(section='job'){
   if(!story.active||panel.open)return
   tab=section;setMenu('phone');repaint();panel.showModal()
   return true
 }
 function talk(room,got,collect,exit){
   if(panel.open||!room?.ready||room.atDoor||!employee(room.entry.id))return
   ctx={room,got,collect,exit}
   tab='staff';setMenu('phone');repaint();panel.showModal()
 }
 function finishRoute(){
   const exit=ctx?.exit
   close();exit?.()
 }
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onclick=e=>{
   const b=e.target.closest('button'),command=b?.dataset.do
   if(!command||b.disabled||!panel.open||!panel.contains(b))return
   if(command==='close')return close()
   if(command==='exit')return finishRoute()
   if(command==='souvenir'&&ctx&&!ctx.got){const collect=ctx.collect;close();return collect()}
   if(command==='ask'&&ctx){ctx.personal=ctx.personal?'':'answer';return repaint()}
   if(command==='personal'&&ctx){ctx.personal='greeting';return repaint()}
   if(command==='answer'&&ctx){ctx.personal='answer';return repaint()}
   if(!story.active)return
   if(command==='cases'){tab='cases';selected='';return repaint()}
   if(command.startsWith('peek-')){selected=command.slice(5);return repaint()}
   if(command.startsWith('lead-')){
     if(story.trackCase(g,command.slice(5)))return finishRoute()
     return repaint('Ovaj trag više nije dostupan.')
   }
   if(command==='pay'){story.payDebt(g);return repaint(story.subtitle)}
   if(command.startsWith('accept-')&&ctx&&!ctx.result){
     const result=story.decide(g,command.slice(7),ctx.room)
     if(!result)return repaint('Priđi pultu i proveri uslove za ovu odluku.')
     ctx.result=result
     if(result.outfit)redraw()
     return repaint()
   }
   if(['home','job','shop'].includes(command)){tab=command;return repaint()}
   if(command==='save')return repaint(story.saveGame(g)?'Sačuvano na ovom uređaju.':'Čuvanje nije uspelo. Omogući podatke sajta.')
   if(command==='route'){story.route(g,tab);story.saveGame(g);return finishRoute()}
   if(command==='decision'||command==='file'){tab=command;return repaint()}
   if(tab==='decision'&&command.startsWith('pick-')){
     if(story.choose(g,command.slice(5)))return close()
     return repaint('Proveri uslove i priđi mestu odluke.')
   }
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
   const label=story.finished?'Nastavi · Epilog':story.hasSave?'Nastavi · '+(story.profile.step+1)+' / '+story.total:'10 poglavlja · 3 kraja'
   const count=story.profile.shift.log.length
   if(current!==label+count){
     current=label+count;$('storyTag26').textContent=label
     $('shiftTag27').textContent=count===18?'Ishod · 18 / 18':count?'Nastavi · '+count+' / 18':'15 likova · 18 tragova'
   }
 }
 return {open,close,hud,talk}
}
