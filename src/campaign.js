// Tuđi dug. The neighbourhood side stories remain available outside the campaign.
import {Story as Neighbours,distance} from './neighbors8.js'
import {beginPursuit,followPursuit} from './campaignChase.js'
export {visits} from './neighbors8.js'

const {round,ceil,min,abs}=Math
const home={title:'Tvoja kuća',story:true,x:-216.165,z:-6.149,eye:[-216.165,-6.149,-209.66,-4.37,1.9]}
const shop={id:'planeta-sport',title:'Planeta Sport',story:true,x:-118.01,z:191.73,eye:[-121.0,194.75,-116.905,190.62,1.92]}
const outfits=[
 {name:'Ponoć',color:0x21395a,price:0},
 {name:'Rđa',color:0xb54829,price:1200},
 {name:'Bor',color:0x327155,price:2400},
 {name:'Led',color:0xd7e2e9,price:4500},
 {name:'Višnja',color:0x792044,price:6800}
]
const job=(title,x,z,action,brief,reward=0,extra={})=>({story:true,title,x,z,action,brief,reward,...extra})
const jobs=[
 job('Poslednji poziv',home.x,home.z,'Preslušaj poruku','U 03.17 zove te brat Luka. Već dva meseca se ne javlja.'),
 job('Autobuska stanica',-443.3,113,'Otvori kofer','Luka  ·  Dođi peške do stanice. U tatinom koferu je tvoja dnevnica. Oprosti mi.',1600,{prop:'case'}),
 job('Kraj perona',-409,139,'Uđi u auto','U koferu su droga i račun s tvojim potpisom. Telefon zvoni. Nađi auto kod perona.',0,{car:true}),
 job('Bulevar',-369.9,358.15,'Prođi kapiju','Sara  ·  Tvoj potpis je neko kopirao. Patrola je već iza tebe!',0,{gate:true}),
 job('Kružni tok',-188.32,540.61,'Prođi kapiju','Sara  ·  Zvao me je Vidan. Kaže da mu duguješ pola miliona. Otkud sad to?',0,{gate:true}),
 job('Vračarska',125,476.03,'Prođi kapiju','Luka  ·  Pristao sam na jednu vožnju. Sad hoće da platiš i za mene.',2200,{gate:true}),
 job('Traka broj 17',-40.09,302.52,'Pusti snimak','Sara  ·  Kod platna je snimak. Pusti ga kad se potera završi.',0,{prop:'recorder'}),
 job('Krv nije voda',-55.82,125.25,'Pročitaj poruku','Glas sa trake  ·  Luka, ako namestiš brata, brišem ti dug.  /  Luka  ·  Važi.',1800,{prop:'note'}),
 job('Čija je priča?',-5,14.8,'Izaberi kraj','Luka  ·  Sramota me je. Snimak možeš dati Sari za emisiju ili ga prodati Vidanu. Ti odluči.',0,{choice:true})
]
const endings={
 truth:job('Glas uživo',-88.16,217.82,'Predaj snimak Sari','Sara  ·  U programu smo za pet minuta. Dolaziš? Luka je pristao da priča.',3200),
 deal:job('Poslednja isplata',-391,619,'Prihvati novac','Vidan  ·  Čekam te kod železničke. Brat te je prodao za manje. Nadam se da vrediš više.',8400,{prop:'case'})
}
const epilogues={
 truth:'Kraj  ·  Luka je sve priznao u etru. Vidan je uhapšen. Sutradan te brat prvi put zove da pita kako si.',
 deal:'Kraj  ·  Pare su tu. Lukin broj više ne postoji. Na vratima je novi račun sa tvojim potpisom.'
}
const total=jobs.length+1,saveKey='tudjiDug1'
const initial=()=>({version:1,cash:600,stash:0,owned:[0],outfit:0,step:0,choice:'',position:null,wanted:0,seconds:0})
const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e9
const outfit=i=>Number.isInteger(i)&&i>=0&&i<outfits.length
function decode(raw){
 try{
   const p=JSON.parse(raw)
   if(!p||p.version!==1||!money(p.cash)||!money(p.stash)||!money(p.cash+p.stash)||
      !Array.isArray(p.owned)||!p.owned.every(outfit)||!p.owned.includes(0)||!p.owned.includes(p.outfit)||
      !Number.isInteger(p.step)||p.step<0||p.step>total||
      !(p.step>=jobs.length?['truth','deal'].includes(p.choice):p.choice==='')||
      !Number.isInteger(p.wanted)||p.wanted<0||p.wanted>3||!Number.isFinite(p.seconds)||p.seconds<0||p.seconds>90)return
   // A bad pose can be discarded independently of mission and inventory data.
   const a=p.position
   if(!a||![a.x,a.z,a.angle].every(Number.isFinite)||abs(a.x)>7000||abs(a.z)>7000)p.position=null
   return p
 }catch{}
}
function readSave(read){
 try{return decode(read(saveKey))||decode(read(saveKey+'.bak'))}catch{}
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
 get job(){return jobs[this.profile.step]||endings[this.profile.choice]}
 get finished(){return this.profile.step===total}
 get wanted(){return this.pursuit?.level||0}
 get canChoose(){return this.active&&this.goalType==='job'&&!!this.job.choice&&!this.wanted&&!!this.atChoice}
 get ending(){return this.finished?epilogues[this.profile.choice]:''}
 near(g,where){
   const t=where==='home'?home:where==='shop'?shop:null
   return !!(this.active&&t&&!g.driving&&distance(g.p,t)<7)
 }
 saveGame(g){
   if(!this.active||g.mode!=='free')return false
   const p=this.profile
   p.position={x:g.p.x,z:g.p.z,angle:g.p.angle,car:!!g.driving}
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
   if(!a||!g.visit({eye:[a.x,a.z,a.x-6*Math.sin(a.angle),a.z-6*Math.cos(a.angle),1.55]}))g.visit(home)
   this.active=this.live=this.focus=this.driver=true
   this.atChoice=false
   g.viewMode=1
   if((a?.car||this.job.gate)&&!g.nearCar&&g.cars.every(c=>distance(g.p,c)>12))g.recall()
   if(p.wanted&&p.seconds>0)this.pursuit=beginPursuit(g,p.wanted,p.seconds)
   this.route(g,'job')
   this.saveGame(g)
   return true
 }
 route(g,where){
   if(!this.active||!['home','shop','job'].includes(where))return false
   this.goalType=where
   this.atChoice=false
   g.destination=where==='home'?home:where==='shop'?shop:this.finished?null:this.job
   this.say(g,where==='job'?(this.ending||this.job.brief):where==='home'?'Kuća  ·  Ostavi novac u šteku ili promeni odeću.':'Garderoba  ·  Isprobaj novu kombinaciju ili obuci kupljenu.',7)
   return true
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
 advance(g){
   const p=this.profile,job=this.job
   if(this.finished)return false
   p.cash+=min(job.reward,1e9-p.stash-p.cash)
   p.step++
   // Turn from the front door to the first walkable segment of Ustanička.
   if(p.step===1&&!g.driving)g.p.angle=Math.atan2(g.p.x+219.05,g.p.z-4.4)
   this.play(this.finished?'win':'checkpoint')
   if(job.car||job.choice&&p.choice==='deal')this.offense(g,2)
   this.route(g,'job')
   if(job.reward)g.info('+'+job.reward+' RSD  ·  '+job.title)
   this.saveGame(g)
   return true
 }
 choose(g,choice){
   if(!this.active||!this.job.choice||this.wanted||this.goalType!=='job'||g.driving||
      distance(g.p,this.job)>6||!['truth','deal'].includes(choice))return false
   this.profile.choice=choice
   return this.advance(g)
 }
 next(g,at=-1){
   if(!this.active)return super.next(g,at)
   this.route(g,'job')
 }
 drive(g){
   if(!this.active)return super.drive(g)
   return this.choose(g,'deal')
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
   if(j.choice)return this.choose(g,'truth')
   return this.advance(g)
 }
 tick(g,dt){
   if(!this.active)return super.tick(g,dt)
   const j=this.job
   if(this.pursuit){
     const result=followPursuit(this.pursuit,g,dt)
     if(result){
       this.pursuit=null
       if(result==='caught'){
         const p=this.profile,fine=min(p.cash,650)
         p.cash-=fine
         this.say(g,'Zaustavljen  ·  Kazna '+fine+' RSD. Novac u šteku je siguran.')
       }else this.say(g,'Patrola je odustala.',2.5)
       this.saveGame(g)
     }
   }
   if(this.goalType!=='job'||this.finished)return
   this.atChoice=j.choice&&!g.driving&&distance(g.p,j)<=6
   if(g.driving&&(j.car||j.gate)&&distance(g.p,j)<(j.car?12:14))this.advance(g)
 }
 hint(g){
   if(!this.active)return super.hint(g)
   const j=this.job,t=g.destination,away=this.goalType!=='job'
   const d=t?distance(g.p,t):0
   const chase=this.pursuit
   const level=chase?'★'.repeat(chase.level)+' Potera  ·  '+ceil(chase.seconds)+' s':
     this.finished?'Tuđi dug  ·  Epilog':'Tuđi dug  ·  '+(this.profile.step+1)+' / '+total
   const prompt=away&&this.near(g,this.goalType)?'Y  Otvori':
     this.finished&&!away?'Slobodan grad':
     !away&&j.gate?(g.driving?'Prođi kapiju':g.nearCar?'F  Uđi u auto':'V  Pozovi auto'):
     !away&&j.car?'F  Uđi u auto kod stanice':
     d>6?(g.nearCar&&!g.driving?'F  Uđi u auto':'Prati oznaku'):
     g.driving?'F  Izađi iz auta':chase?'Potera je u toku':
     j.choice?'Y  Istina  ·  L  Novac':'Y  '+j.action
   return [level,t?.title||'Svilajnac',chase?.caught>0?'Zaustavljanje  ·  '+ceil(chase.caught*20)+' %':
     (t?round(d)+' m   ·   ':'')+this.profile.cash+' RSD',prompt]
 }
}
