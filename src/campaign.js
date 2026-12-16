// Tuđi dug. The neighbourhood side stories remain available outside the campaign.
import {Story as Neighbours,distance} from './neighbors8.js'
import {beginPursuit,followPursuit,pursuitHint} from './campaignChase.js'
import {frontAt} from './retail.js'
import {storyPosition28,resumeRoom28} from './storyFloor28.js'
import {home,jobs,currentJob,readNight,decision,withheld,epilogue} from './story27Night.js'
import {newShift,readShift,journal,chapter,settle,settlePursuit,repay,shiftEnding} from './story27.js'
export {visits} from './neighbors8.js'

const {round,ceil,min,abs}=Math
const shop={id:'planeta-sport',title:'Planeta Sport',story:true,x:-118.01,z:191.73,eye:[-121.0,194.75,-116.905,190.62,1.92]}
const outfits=[
 {name:'Ponoć',color:0x21395a,price:0},
 {name:'Rđa',color:0xb54829,price:1200},
 {name:'Bor',color:0x327155,price:2400},
 {name:'Led',color:0xd7e2e9,price:4500},
 {name:'Višnja',color:0x792044,price:6800}
]
const total=jobs.length+1,saveKey='tudjiDug1'
const initial=()=>({version:1,cash:600,stash:0,owned:[0],outfit:0,step:0,choice:'',position:null,wanted:0,seconds:0,shift:newShift(),night:{}})
const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e9
const outfit=i=>Number.isInteger(i)&&i>=0&&i<outfits.length
function decode(raw){
 try{
   const p=JSON.parse(raw)
   if(!p||p.version!==1||!money(p.cash)||!money(p.stash)||!money(p.cash+p.stash)||
      !Array.isArray(p.owned)||!p.owned.every(outfit)||!p.owned.includes(0)||!p.owned.includes(p.outfit)||
      !Number.isInteger(p.step)||p.step<0||p.step>total||
      !(p.step>=jobs.length?['truth','deal','bridge'].includes(p.choice):p.choice==='')||
      !Number.isInteger(p.wanted)||p.wanted<0||p.wanted>3||!Number.isFinite(p.seconds)||p.seconds<0||p.seconds>90)return
   // A bad pose can be discarded independently of mission and inventory data.
   const a=p.position
   if(!a||![a.x,a.z,a.angle].every(Number.isFinite)||abs(a.x)>7000||abs(a.z)>7000)p.position=null
   p.shift=readShift(p.shift)
   p.night=readNight(p.night,p.step,p.choice)
   if(p.night?.road==='pending'&&(!p.wanted||!p.seconds))p.night.road='caught'
   if(p.shift?.box==='pending'&&(!p.wanted||!p.seconds))p.shift.box='lost'
   return p
 }catch{}
}
function readSave(read){
 try{
   const main=decode(read(saveKey))
   if(main?.shift&&main.night)return main
   const backup=decode(read(saveKey+'.bak'))
   const p=main||backup
   if(p&&!p.night){
     const same=backup?.night&&JSON.stringify(p)===JSON.stringify({...backup,night:undefined})
     p.night=same?backup.night:p.choice==='bridge'?{road:'caught'}:{}
   }
   // Do not combine a newer wallet with an older record of paid rewards.
   if(p&&!p.shift)p.shift=backup?.shift&&JSON.stringify(p)===JSON.stringify({...backup,shift:undefined})?backup.shift:newShift()
   return p
 }catch{}
}
export class Story extends Neighbours {
 constructor(read,write,play){
   super(read,write,play)
   this.read=read
   this.profile=readSave(read)
   this.hasSave=!!this.profile
   this.profile??=initial()
   this.home=home;this.shop=shop;this.outfits=outfits;this.total=total
 }
 reset(){
   this.pursuit?.stop()
   super.reset()
   this.active=false;this.pursuit=null;this.goalType='job'
 }
 get job(){return currentJob(this.profile)}
 get finished(){return this.profile.step===total}
 get wanted(){return this.pursuit?.level||0}
 get canChoose(){return this.active&&this.goalType==='job'&&!!this.job.fork&&!this.wanted&&!!this.atChoice}
 get ending(){return this.finished?[epilogue(this.profile),shiftEnding(this.profile)].filter(Boolean).join(' '):''}
 atDecision(g){
   return this.active&&g.mode==='free'&&this.goalType==='job'&&!g.driving&&!this.wanted&&
     !!this.job.fork&&distance(g.p,this.job)<=6
 }
 near(g,where){
   const t=where==='home'?home:where==='shop'?shop:null
   return !!(this.active&&t&&!g.driving&&distance(g.p,t)<7)
 }
 saveGame(g){
   if(!this.active||g.mode!=='free')return false
   const p=this.profile
   p.position=storyPosition28(g)
   p.wanted=this.wanted
   p.seconds=this.pursuit?.seconds||0
   const text=JSON.stringify(p)
   this.saving=false
   try{
     this.save(saveKey,text)
     this.saving=this.read(saveKey)===text
     // Mirror only a complete, read-back save. Switching app windows can
     // interrupt this copy without damaging the primary slot.
     if(this.saving){this.hasSave=true;this.save(saveKey+'.bak',text)}
   }catch{}
   if(!this.saving)this.say(g,'Čuvanje je blokirano. Napredak ostaje samo dok je igra otvorena.',6)
   return this.saving
 }
 resume(g){
   if(g.mode!=='free')return false
   this.reset()
   const p=this.profile,a=p.position
   // Let the physics world find safe ground on reload. Never teleport a
   // collider into another vehicle. Resume on foot with a car nearby.
   const arrived=a&&(resumeRoom28(g,a)||
     g.visit({eye:[a.x,a.z,a.x-6*Math.sin(a.angle),a.z-6*Math.cos(a.angle),1.55]}))
   if(!arrived)g.visit(home)
   this.active=this.live=this.focus=this.driver=true
   this.atChoice=false
   g.viewMode=1
   if((a?.car||this.job.gate)&&!g.nearCar&&g.cars.every(c=>distance(g.p,c)>12))g.recall()
   if(p.wanted&&p.seconds>0)this.pursuit=beginPursuit(g,p.wanted,p.seconds)
   if(!p.shift.track||!this.trackCase(g,p.shift.track,false))this.route(g,'job')
   this.saveGame(g)
   return true
 }
 route(g,where){
   if(!this.active||!['home','shop','job'].includes(where))return false
   this.profile.shift.track=''
   this.goalType=where
   this.atChoice=false
   g.destination=where==='home'?home:where==='shop'?shop:this.finished?null:this.job
   this.say(g,where==='job'?(this.ending||this.job.brief):where==='home'?'Kuća  ·  Ostavi novac u šteku ili promeni odeću.':'Garderoba  ·  Isprobaj novu kombinaciju ili obuci kupljenu.',7)
   return true
 }
 // A direct menu shortcut resumes the selected lead. Prefer an unfinished
 // interview chain to a fresh one when the player last chose the main job.
 followShift(g){
   if(!this.active||g.mode!=='free')return false
   const open=journal(this.profile).filter(row=>row.target)
   const row=open.find(r=>r.tracked)||open.find(r=>r.history.length)||open[0]
   if(row)return this.trackCase(g,row.key)
   this.say(g,shiftEnding(this.profile),8)
   return false
 }
 trackCase(g,key,save=true){
   if(!this.active||g.mode!=='free')return false
   const row=chapter(this.profile,key)
   if(!row?.target)return false
   this.goalType='cases';this.atChoice=false
   this.profile.shift.track=key
   g.destination=row.target
   this.say(g,row.title+'  ·  '+row.step.lead,6)
   if(save)this.saveGame(g)
   return true
 }
 payDebt(g){
   if(!this.active||g.mode!=='free')return false
   if(this.wanted)return this.reject(g,'Sačekaj kraj potere.')
   const amount=repay(this.profile)
   if(!amount)return this.reject(g,this.profile.shift.debt?'Nemaš dovoljno gotovine.':'Dug je otplaćen.')
   this.say(g,'Vraćeno Sovi  ·  '+amount+' RSD',3)
   this.play('bag');this.saveGame(g)
   return true
 }
 decide(g,key,room){
   if(!this.active||g.mode!=='free'||g.driving)return false
   if(this.wanted)return this.reject(g,'Sačekaj kraj potere na ulici.')
   // The exterior avatar stays at the entrance while Visit moves its own
   // camera. Both the storefront and the counter must match this choice.
   if(room){
     if(!room.ready||room.atDoor||!room.entry?.id||frontAt(g.p)?.id!==room.entry.id)return false
   }else{
     const row=chapter(this.profile)
     if(this.goalType!=='cases'||!row?.step?.point||g.destination!==row.step.point||
       distance(g.p,row.target)>4||row.step.options[0].key!==key)return false
   }
   const result=settle(this.profile,key,room?.entry.id)
   if(!result)return false
   const track=this.profile.shift.track
   if(track)this.trackCase(g,track,false)
   else this.route(g,'job')
   this.say(g,result.reply,9)
   this.play(result.complete?'win':result.payout?'bag':'checkpoint')
   if(result.heat)this.offense(g,result.heat)
   else this.saveGame(g)
   return result
 }
 earn(g,amount){
   const p=this.profile
   if(!this.active||!amount||!money(amount)||!money(p.cash+p.stash+amount))return false
   p.cash+=amount
   this.play('bag');this.saveGame(g)
   return true
 }
 reject(g,text){this.say(g,text,3.5);return false}
 bank(g,op,amount){
   if(!this.near(g,'home'))return this.reject(g,'Priđi kući peške.')
   if(this.wanted)return this.reject(g,'Sačekaj kraj potere.')
   const p=this.profile,deposit=op==='deposit'
   if(!deposit&&op!=='withdraw')return false
   const from=deposit?'cash':'stash',to=deposit?'stash':'cash'
   amount??=p[from]
   if(!amount||!money(amount)||p[from]<amount)return this.reject(g,'Nema dovoljno novca.')
   p[from]-=amount;p[to]+=amount
   this.say(g,(deposit?'U šteku':'Kod tebe')+'  ·  '+p[to]+' RSD',3)
   this.play('bag');this.saveGame(g)
   return true
 }
 wear(g,i){
   if(!this.active||!outfit(i))return false
   if(this.wanted)return this.reject(g,'Sačekaj kraj potere.')
   const p=this.profile,owned=p.owned.includes(i)
   if(!this.near(g,'shop')&&!(owned&&this.near(g,'home')))return this.reject(g,'Priđi prodavnici odeće peške.')
   if(!owned){
     if(p.cash<outfits[i].price)return this.reject(g,'Nemaš dovoljno gotovine.')
     p.cash-=outfits[i].price;p.owned.push(i)
   }
   p.outfit=i
   this.say(g,'Obučeno  ·  '+outfits[i].name,2.6)
   this.play('bag');this.saveGame(g)
   return true
 }
 offense(g,severity=1){
   if(!this.active||!Number.isFinite(severity)||severity<=0)return false
   const level=min(3,this.wanted+ceil(severity))
   if(this.pursuit)Object.assign(this.pursuit,{level,seconds:14+level*8})
   else this.pursuit=beginPursuit(g,level,14+level*8)
   this.saveGame(g)
   return true
 }
 advance(g,key){
   const p=this.profile,job=this.job
   if(!this.active||this.finished)return false
   let payout=job.reward,heat=0
   if(job.fork){
     if(!this.atDecision(g))return false
     const pick=decision(p).picks.find(o=>o.key===key)
     if(!pick||pick.blocked)return false
     if(job.choice){
       p.choice=key
       if(key==='bridge')p.night.road='pending'
       // The quoted amount is earned at the handover, never on the call.
     }else{
       p.night[job.fork]=key
       payout=pick.value
     }
     heat=pick.heat
   }else if(key!==undefined)return false
   else if(job.car)heat=p.night.envelope==='advance'?3:2
   else if(p.choice)payout-=withheld(p)
   payout=min(payout,1e9-p.stash-p.cash)
   p.cash+=payout
   p.step++
   // Turn from the front door to the first walkable segment of Ustanička.
   if(p.step===1&&!g.driving)g.p.angle=Math.atan2(g.p.x+219.05,g.p.z-4.4)
   this.play(this.finished?'win':'checkpoint')
   this.route(g,'job')
   if(payout)g.info((payout>0?'+':'−')+abs(payout)+' RSD  ·  '+job.title)
   if(heat)this.offense(g,heat)
   else this.saveGame(g)
   return true
 }
 choose(g,choice){
   return this.atDecision(g)&&this.advance(g,choice)
 }
 next(g,at=-1){
   if(!this.active)return super.next(g,at)
   this.route(g,'job')
 }
 drive(g){
   if(!this.active)return super.drive(g)
   return this.choose(g,decision(this.profile)?.picks[1].key)
 }
 abort(g){
   if(!this.active)return super.abort(g)
   this.cancel(g)
   this.say(g,this.saving?'Priča je sačuvana. Nastavi je iz glavnog menija.':'Povratak u slobodnu šetnju.',4)
 }
 cancel(g){
   if(this.active)this.saveGame(g)
   super.cancel(g)
 }
 action(g){
   if(!this.active)return super.action(g)
   if(this.goalType==='cases'){
     const row=chapter(this.profile)
     if(g.driving)return this.reject(g,'Zaustavi auto i izađi.')
     if(this.wanted)return this.reject(g,'Sačekaj kraj potere.')
     if(row?.step?.point&&distance(g.p,row.target)<=4)return this.decide(g,row.step.options[0].key)
     return this.reject(g,row?.step?.lead||'Izaberi trag u telefonu.')
   }
   const j=this.job
   if(this.goalType!=='job'||this.finished||distance(g.p,j)>6){
     for(const [target,event] of [['home','campaignHome'],['shop','campaignShop']]){
       if(this.near(g,target)){g.emit(event);return}
     }
     return this.reject(g,this.goalType==='job'?(this.ending||j.brief):'Prati oznaku na mapi.')
   }
   if(j.gate||j.car)return this.reject(g,j.gate?'Prođi tačku u autu.':'Uđi u auto kod stanice.')
   if(g.driving)return this.reject(g,'Zaustavi auto i izađi.')
   if(this.wanted)return this.reject(g,'Sačekaj kraj potere.')
   if(j.fork)return this.choose(g,decision(this.profile).picks[0].key)
   return this.advance(g)
 }
 tick(g,dt){
   if(!this.active)return super.tick(g,dt)
   const s=this.profile.shift
   if(s.clock>0){
     s.clock=Math.max(0,s.clock-dt)
     if(!s.clock){
       this.say(g,'Svedok je otišao. Andrej te još čeka na Trgu heroja.',6)
       this.saveGame(g)
     }
   }
   const j=this.job
   if(this.pursuit){
     const result=followPursuit(this.pursuit,g,dt)
     if(result){
       this.pursuit=null
       const box=settlePursuit(this.profile,result==='caught')
       const night=this.profile.night
       const bridge=night.road==='pending'
       if(bridge)night.road=result
       if(result==='caught'){
         const p=this.profile,fine=min(p.cash,650)
         p.cash-=fine
         this.say(g,'Zaustavljen  ·  Kazna '+fine+' RSD. '+(bridge?'Sova skida 2.000 za odbranu.':box||'Novac u šteku je siguran.'))
       }else this.say(g,box||'Patrola je odustala.',box?5:2.5)
       this.saveGame(g)
     }
   }
   if(this.goalType!=='job'||this.finished)return
   this.atChoice=j.fork&&!g.driving&&distance(g.p,j)<=6
   if(g.driving&&(j.car||j.gate)&&distance(g.p,j)<(j.car?12:14))this.advance(g)
 }
 hint(g){
   if(!this.active)return super.hint(g)
   const j=this.job,t=g.destination,away=this.goalType!=='job'
   const d=t?distance(g.p,t):0
   const chase=this.pursuit
   const timer=this.profile.shift.clock
   const level=chase?pursuitHint(chase):
     this.goalType==='cases'?'Druga smena':
     this.finished?'Tuđi dug  ·  Epilog':'Tuđi dug  ·  '+(this.profile.step+1)+' / '+total
   const prompt=this.goalType==='cases'?
     (g.driving?(d<15?'F  Izađi iz auta':'Prati oznaku'):chase?'Potera je u toku':
       t?.prop&&d<=4?'Y  '+chapter(this.profile).step.options[0].label:
       t?.id&&d<7?'E  Uđi u lokal':g.nearCar?'F  Uđi u auto':'Prati oznaku'):
     away&&this.near(g,this.goalType)?'Y  Otvori':
     this.finished&&!away?'Slobodan grad':
     !away&&j.gate?(g.driving?'Prođi kapiju':g.nearCar?'F  Uđi u auto':'V  Pozovi auto'):
     !away&&j.car?'F  Uđi u auto kod stanice':
     d>6?(g.nearCar&&!g.driving?'F  Uđi u auto':'Prati oznaku'):
     g.driving?'F  Izađi iz auta':chase?'Potera je u toku':
     j.fork?'Y  '+j.action+'  ·  Odluka':'Y  '+j.action
   return [level+(timer?'  ·  Tura '+ceil(timer)+' s':''),t?.title||'Svilajnac',chase?.caught>0?'Zaustavljanje  ·  '+ceil(chase.caught*20)+' %':
     (t?round(d)+' m   ·   ':'')+this.profile.cash+' RSD',prompt]
 }
}
