import {directory} from './retail.js'
import {employee,gold} from './cast27.js'
import {cases,stories,lastCase,deliveryTime,afterword} from './story27Cases.js'

// Save only stable choice ids. References to shops, replies and routes always
// come from the current game. A branch is committed together with its payout.
const index=new Map(),locations=new Map()
for(const entry of directory){
 const person=employee(entry.id)
 if(person)locations.set(entry.id,{
   id:entry.id,story:true,x:entry.x,z:entry.z,eye:entry.eye,unit:entry.unit,
   title:person.name+' · '+entry.name,address:entry.address
 })
}
for(const file of stories)for(const step of file.steps){
 for(const option of step.options)index.set(option.key,{file,step,option})
}

export const newShift=()=>({v:1,log:[],debt:0,clock:0,fast:false,box:'',track:''})
const seen=(s,k)=>s.log.includes(k)
const done=(s,step)=>step.options.find(o=>seen(s,o.key))
const next=(s,file)=>file.steps.find(step=>!done(s,step))
const unlocked=(s,file)=>file!==lastCase||cases.every(f=>!next(s,f))
const votes=s=>s.log.reduce((n,k)=>n+Number(!!index.get(k).option.ally),0)
const tracked=s=>stories.find(f=>f.key===s.track)
const cashLimit=1e9

// Validate not just the set of keys but their order, including the finale.
// Missing or broken extension data must not discard a legacy main campaign.
export function readShift(data){
 if(data===undefined)return newShift()
 if(!data||data.v!==1||!Array.isArray(data.log)||data.log.length>index.size||
    !Number.isSafeInteger(data.debt)||data.debt<0||
    !Number.isFinite(data.clock)||data.clock<0||data.clock>deliveryTime||
    typeof data.fast!=='boolean'||typeof data.track!=='string'||
    !['','pending','safe','lost'].includes(data.box))return
 const s=newShift()
 let limit=0
 for(const key of data.log){
   const r=index.get(key)
   if(!r||next(s,r.file)!==r.step||!unlocked(s,r.file))return
   if(r.option.consent&&votes(s)<4)return
   limit=r.option.clear?0:Math.max(0,limit+(r.option.debt||0)-(r.option.relief||0))
   s.log.push(key)
 }
 if(data.debt>limit||seen(s,'release')&&data.debt>0)return
 if(!!data.box!==seen(s,'play')||data.box==='pending'&&seen(s,'report'))return
 const delivered=seen(s,'stubs')||seen(s,'favor')
 if((data.clock||data.fast)&&!seen(s,'express')||data.clock&&delivered||data.fast&&!delivered)return
 if(data.track){
   s.track=data.track
   const f=tracked(s)
   if(!f||!next(s,f)||!unlocked(s,f))return
 }
 return {...s,debt:data.debt,clock:data.clock,fast:data.fast,box:data.box}
}

export function summary(p){
 const s=p.shift
 return {
   allies:votes(s),complete:cases.filter(f=>!next(s,f)).length,count:cases.length,
   finished:!next(s,lastCase),debt:s.debt,seconds:Math.ceil(s.clock)
 }
}

function describe(p,file){
 const s=p.shift,step=next(s,file),locked=!unlocked(s,file)
 const history=file.steps.flatMap(part=>{
   const prior=done(s,part),o=prior&&terms(p,prior)
   return o?[{name:employee(part.id)?.name||part.point.title,label:o.label,reply:o.reply}]:[]
 })
 const target=!locked&&step?(step.point||locations.get(step.id)):null
 return {
   key:file.key,title:file.title,teaser:file.teaser,total:file.steps.length,
   history,locked,target,finished:!step,step,tracked:s.track===file.key
 }
}
export const journal=p=>stories.map(f=>describe(p,f))
export function chapter(p,key=p.shift.track){
 const file=stories.find(f=>f.key===key)
 if(file)return describe(p,file)
}

function terms(p,option){
 const s=p.shift
 // Backing a witness after selling their name still costs a patrol.
 // The holder of the documents also remembers an earlier private deal.
 if(option.key==='grandma'&&seen(s,'hush'))option={...option,cash:0,heat:1,label:'Daj Zori prijavu bez honorara',
   reply:'Relja ćuti. Honorara više nema. Po mene je stigla patrola. Ti gledaj kako ćeš kući.'}
 if(option.key==='uncut'&&(p.night?.voice==='sell'||seen(s,'source')))option={...option,cash:0,heat:1}
 if(option.key==='bookie'&&seen(s,'rumor'))option={...option,cash:2100}
 if(option.key==='orchard'&&seen(s,'favor'))option={...option,cash:0,
   reply:'Hvala ti za kofer. Nagrada je već otišla na tvoj dug. Andrej ti je rekao odakle, zar ne?'}
 return option
}

function offer(p,base){
 const s=p.shift,option=terms(p,base)
 let blocked=''
 if(option.consent){
   if(votes(s)<4)blocked='Potrebna su četiri saveznika.'
   else if(s.debt)blocked='Prvo otplati dug Sovi preko telefona.'
 }
 if(option.needsJersey&&p.outfit!==1)blocked='Potreban je dres Rđa.'
 if(option.relief&&!s.debt&&option.key==='favor')blocked='Nemaš dug kod Sove.'
 const extra=s.clock>0&&['stubs','favor'].includes(option.key)?2400:0
 return {
   ...option,blocked,extra,credit:option.clear?s.debt:Math.min(s.debt,option.relief||0),
   payout:Math.min(cashLimit-p.cash-p.stash,(option.cash||0)+extra)
 }
}

// The same employee can give directions before their scene and remember the
// player's choice afterwards. Nađa also hosts the final meeting.
export function meeting(p,id){
 if(!employee(id))return
 const s=p.shift
 const file=id===gold&&unlocked(s,lastCase)?lastCase:
   cases.find(f=>f.steps.some(part=>part.id===id))
 const info=describe(p,file),step=info.step
 if(step?.id===id)return {
   ...info,line:typeof step.line==='function'?step.line(p):step.line,
   options:step.options.map(o=>offer(p,o))
 }
 const part=file.steps.find(a=>a.id===id)
 const past=done(s,part)
 const line=info.finished?afterword(p,id):past&&terms(p,past).reply
 return {...info,line:line||'Prvo proveri ovaj trag. Posle ćemo pričati nasamo.',options:[]}
}

export function settle(p,key,id){
 const record=index.get(key),s=p.shift
 if(!record||record.step.id!==id||next(s,record.file)!==record.step||
    !unlocked(s,record.file)||s.box==='pending')return
 const o=offer(p,record.option)
 if(o.blocked)return
 s.log.push(key)
 p.cash+=o.payout
 s.debt+=(o.debt||0)-o.credit
 if(o.outfit){
   if(!p.owned.includes(o.outfit))p.owned.push(o.outfit)
   p.outfit=o.outfit
 }
 if(o.start)s.clock=deliveryTime
 if(key==='stubs'||key==='favor'){s.fast=o.extra>0;s.clock=0}
 if(key==='play')s.box='pending'
 const file=record.file
 const complete=!next(s,file)
 s.track=complete?(file!==lastCase&&unlocked(s,lastCase)?lastCase.key:''):file.key
 return {...o,complete,title:file.title}
}

export function settlePursuit(p,caught){
 if(p.shift.box!=='pending')return ''
 p.shift.box=caught?'lost':'safe'
 if(caught)return 'Kutija je oduzeta. Premija je izgubljena.'
 const amount=Math.min(800,cashLimit-p.stash-p.cash)
 p.cash+=amount
 return 'Sačuvana kutija  ·  +'+amount+' RSD'
}

export function repay(p){
 const amount=Math.min(p.cash,p.shift.debt)
 p.cash-=amount
 p.shift.debt-=amount
 return amount
}
export function shiftEnding(p){
 const s=p.shift
 if(seen(s,'release'))return p.choice==='truth'?
   'Druga smena čita imena u etru. Petnaestoro izlazi iz duga. Kraj telefona petnaest praznih koverti.':
   p.choice==='bridge'?'Nađa je otvorila knjigu pred svima. Petnaest dugova je precrtano. Očev potpis ostaje.':
   p.choice==='deal'?'Snimak si prodao. Nađa je objavila knjigu bez njega. Tvoj potpis je odmah ispod očevog.':
   'Nađa je objavila knjigu. Sada cela smena stoji iza Luke. Otvoren ti je put do mosta.'
 if(seen(s,'leave'))return 'Sova je precrtao tvoj dug. Nađa sastavlja pocepan papir da bi zaustavila prodaju ostalih petnaest.'
 if(seen(s,'inherit'))return p.choice==='truth'?
   'Dok Vidana vode, na vratima ti stoji prvi dužnik. U ruci mu je koverta s tvojim prezimenom.':
   'Sova je ostavio spisak za naplatu. Na vrhu je ime tvog brata. Ispod njega petnaest ljudi koje si gledao u oči.'
 return ''
}
