import {employee} from './cast27.js'
import {chapter,journal,meeting,summary,shiftEnding} from './story27.js'
import {decision,epilogue,statement,withheld} from './story27Night.js'

const money=n=>n.toLocaleString('sr-Latn')+' RSD'
function add(parent,tag,name,text){
 const el=document.createElement(tag)
 if(name)el.className=name
 if(text)el.textContent=text
 parent.append(el)
 return el
}
function button(parent,command,label,caption='',style='',disabled=false){
 const b=add(parent,'button',style,label)
 b.type='button';b.dataset.do=command;b.disabled=disabled
 if(caption)add(b,'small','',caption)
 return b
}
const distance=(g,target)=>Math.round(Math.hypot(target.x-g.p.x,target.z-g.p.z))+' m'
const progress=r=>r.finished?'Završeno':r.locked?'Zaključano':(r.history.length+1)+' / '+r.total
function details(story,o){
 return [o.payout?'+'+money(o.payout):'',o.debt?'Dug +'+money(o.debt):'',
   o.credit?'Dug −'+money(o.credit):'',o.outfit?'Odeća · '+story.outfits[o.outfit].name:'',
   o.ally?'Saveznik':'',o.heat?'★'.repeat(o.heat)+' Potera':'',o.blocked||''].filter(Boolean).join('   ·   ')
}
function note(container,story,message='',result=false){
 const s=story.profile.shift
 const data=message||(!story.saving?'Čuvanje nije dostupno. Napredak važi dok je igra otvorena.':
   (s.clock?'Poslednja tura · '+Math.ceil(s.clock)+' s na ulici':s.box==='pending'?'Patrola traži kutiju · Premija 800 RSD':
     result?'Odluka je sačuvana na ovom uređaju.':''))
 if(!data)return
 const status=add(container,'div','status27',data)
 status.setAttribute('role','status')
}

export function showJournal(container,g,story,key,message){
 const p=story.profile,t=summary(p)
 const row=key&&chapter(p,key)
 const header=add(container,'div','balance27')
 add(header,'b','',t.complete+' / '+t.count+' rešeno')
 add(header,'span','',t.allies+' / 5 saveznika')
 add(header,'span',t.debt?'risk27':'','Dug · '+money(t.debt))
 if(row){
   add(container,'h3','',row.title+'   ·   '+progress(row))
   if(row.target){
     add(container,'p','',row.step.lead)
     button(container,'lead-'+row.key,'Prati · '+row.target.title,
       [row.target.address,distance(g,row.target),row.target.id?'E  ·  Uđi i priđi pultu':'Y  ·  '+row.step.options[0].label].filter(Boolean).join('   ·   '),'gold27')
   }
   if(!row.history.length)add(container,'p','',row.teaser)
   if(row.locked)add(container,'p','','Završi svih pet priča. Za javno svedočenje trebaju ti četiri saveznika i izmiren dug Sovi.')
   if(row.key==='ring'&&['lost','safe'].includes(p.shift.box))add(container,'p','',p.shift.box==='safe'?'Kutija je kod tebe. Premija je isplaćena.':'Patrola je oduzela kutiju. Nema premije.')
   if(row.key==='run'&&p.shift.fast)add(container,'p','','Svedok je stigao da potpiše. Premija za brzu dostavu je isplaćena.')
   const history=add(container,'div','history27')
   for(const entry of row.history.reverse()){
     const li=add(history,'div','')
     add(li,'b','',entry.name+'  ·  '+entry.label)
     add(li,'p','',entry.reply)
   }
   button(container,'cases','‹  Sve priče')
 }else{
   add(container,'p','',t.finished?shiftEnding(p):'Petnaest bivših radnika kluba Minus sedam otplaćuje istu noć. Izaberi trag. Nađi ih na dnevnom poslu i priđi pultu.')
   const list=add(container,'div','leads27')
   for(const r of journal(p)){
     const clue=r.target?r.target.title+'  ·  '+distance(g,r.target):r.finished?'Pročitaj ishod':'Reši svih pet priča'
     const b=button(list,'peek-'+r.key,r.title,clue,r.tracked?'selected27':'')
     add(b,'b','',r.tracked?'Pratiš':progress(r))
   }
 }
 const footer=add(container,'div','buttons27')
 button(footer,'job','‹  Telefon')
 if(t.debt)button(footer,'pay','Vrati '+money(Math.min(t.debt,p.cash)),'Kod tebe · '+money(p.cash),'',!p.cash||!!story.wanted)
 note(container,story,message)
 return ['Druga smena','Tuđi dug  /  Izmišljena priča']
}

// A single large button owns each offer, its price and its consequences.
// No choice is committed until the game validates the current location again.
export function showDecision(container,story,message){
 const p=story.profile,fork=decision(p)
 const layout=add(container,'div','fork27')
 const scene=add(layout,'div','testimony27')
 const paper=add(scene,'div','evidence27 '+fork.image+'27')
 paper.setAttribute('aria-hidden','true')
 add(paper,'b','',fork.mark);add(paper,'span','',fork.seal)
 add(scene,'b','',fork.speaker)
 add(scene,'p','dialogue27','„'+fork.line+'“')
 const amount=withheld(p)
 add(scene,'div','wallet27',fork.finish&&amount?'Uračunat odbitak od '+money(amount):'Kod tebe · '+money(p.cash))
 const picks=add(layout,'div','answers27')
 for(const o of fork.picks){
   const b=button(picks,'pick-'+o.key,o.label,'',o.heat?'danger27':'',!!o.blocked)
   const value=o.value?(o.value<0?'−':'+')+money(Math.abs(o.value)):'Bez isplate'
   const tag=(fork.finish?'Na kraju  ':'')+value+(o.heat?'   ·   '+'★'.repeat(o.heat)+' Potera':'')
   add(b,'small',o.value<0?'risk27':'reward27',o.blocked?'Zaključano':tag)
   add(b,'small','',o.blocked||o.hint)
 }
 if(message||!story.saving)note(container,story,message)
 return [fork.title,'Tuđi dug  /  '+(p.step+1)+' od '+story.total+'  /  Fikcija']
}

export function showFile(container,story){
 const p=story.profile,finished=story.finished,fee=withheld(p)
 const b=add(container,'div','balance27')
 add(b,'b','','Kod tebe · '+money(p.cash))
 if(fee)add(b,'span','risk27',(finished?'Odbijeno':'Odbitak na kraju')+' · '+money(fee))
 add(container,'p','dialogue27',finished?epilogue(p):
   'Minus sedam. Privatni klub bez table. Vidan drži stolove, Sova pozajmljuje pare. Poslednje mesto gde su videli Luku.')
 const coda=shiftEnding(p)
 if(coda)add(container,'p','',coda)
 const history=add(container,'div','history27')
 for(const [speaker,text] of statement(p).reverse()){
   const li=add(history,'div','')
   add(li,'b','',speaker)
   add(li,'p','',text)
 }
 const footer=add(container,'div','buttons27')
 button(footer,'close',finished?'Nastavi u gradu':'Nazad u igru')
 button(footer,'job','Telefon')
 button(footer,'cases','Druga smena')
 if(!story.saving)note(container,story)
 return [finished?story.job.title:'Dosije · Minus sedam',finished?'Tuđi dug  /  Epilog':'Tuđi dug  /  Fikcija']
}

export function showCounter(container,g,story,ctx,message){
 const {room,got,personal,result}=ctx
 const person=employee(room.entry.id),id=person.id
 const row=story.active?meeting(story.profile,id):null
 const visiting=story.active&&id===story.shop.id
 const text=personal==='answer'?person.answer:personal==='greeting'?person.greeting:result?.reply||row?.line||person.greeting
 const name=story.active&&!personal?result?.title||row.title:person.role
 const label=add(container,'div','speaker27')
 add(label,'b','',name)
 if(story.active)add(label,'span','',money(story.profile.cash))
 add(container,'p','dialogue27','„'+text+'“')
 const actions=add(container,'div','answers27')
 if(result){
   const sum=details(story,result)
   if(sum)add(actions,'div',result.heat?'risk27':'reward27',sum)
   const next=chapter(story.profile)
   if(next?.target)add(actions,'div','hint27',next.target.title+'  ·  '+next.step.lead)
   button(actions,ctx.exit?'exit':'close',ctx.exit?'Na ulicu':'Završi razgovor',result.heat?'Potera počinje po izlasku':result.complete&&!next?'Priča je završena':'Sledeći trag je na mapi','gold27')
 }else if(personal==='greeting'){
   button(actions,'answer',person.question)
   button(actions,'ask','‹  Vrati se na trag')
 }else if(personal){
   button(actions,'ask','‹  Nastavi razgovor')
 }else if(row){
   if(story.wanted){
     button(actions,ctx.exit?'exit':'close','Završi razgovor','Potera je u toku. Vrati se kad se završi.')
   }else if(row.options.length){
     for(const o of row.options){
       button(actions,'accept-'+o.key,o.label,details(story,o),o.heat?'danger27':'',!!o.blocked)
     }
   }else if(row.target){
     button(actions,'lead-'+row.key,'Prati · '+row.target.title,row.step.lead,'gold27')
   }else{
     button(actions,'cases','Dnevnik · Druga smena')
   }
 }else{
   button(actions,'ask',person.question)
 }
 const footer=add(container,'div','buttons27')
 if(row&&!personal&&!result)button(footer,'personal','Lični razgovor')
 if(visiting&&!story.wanted)button(footer,'shop','Izaberi odeću')
 if(!got)button(footer,'souvenir','Preuzmi · '+room.item)
 if(row){
   if(story.profile.shift.debt&&!story.wanted){
     const pay=Math.min(story.profile.cash,story.profile.shift.debt)
     button(footer,'pay','Vrati Sovi '+money(pay),'','',!pay)
   }
   note(container,story,message,!!result)
 }else add(container,'div','status27','Pokreni „Tuđi dug“ iz menija za posebnu priču sa ovim likom.')
 return [person.name,(row?person.role:'Slobodna šetnja')+'  /  Izmišljeni lik']
}
