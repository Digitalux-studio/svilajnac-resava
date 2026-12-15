import {park} from './drive5.js'
// Story state uses simulation seconds. Art animation can continue in a preview
// without advancing a save or awarding a checkpoint.
const {sin,cos,atan2,hypot,PI,min,max}=Math
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const cinema={x:-46.14,z:307.03,yaw:2.30,w:3.12,h:1.61,y:1.334,goal:[-41.47,303.52]}
export const visits=[
 {id:'mina',name:'Mina i Žuća',place:'Trg Stevana Sinđelića',x:-54.4,z:122,eye:[-55.82,125.25,-54.95,122,.87]},
 {id:'iva',name:'Vanja i Iva',place:'Mara Resavkinja',x:-5.8,z:8.22,eye:[-5.65,11.46,-5.8,8.22,1.02]},
 {id:'rade',name:'Rade i golubovi',place:'Fontana u čaršiji',x:-51.15,z:99,eye:[-52.86,95.36,-51.25,98.6,.85]},
 {id:'kino',name:'Projekcija u osam',place:'Centar za kulturu',x:cinema.goal[0],z:cinema.goal[1],eye:[-40.74,302.21,cinema.x,cinema.z,1.36]}
]
export const lost={story:true,x:-48.95,z:122.86,title:'Žućina loptica'}
const relay=[
 {...visits[2],title:'Rade · rolna filma'},
 {...visits[0],title:'Mina · zvučnik'},
 {x:-83.2,z:203.8,title:'Saša · produžni kabl'},
 {...visits[3],title:'Pusti film kod platna'}
]
for(const target of relay)target.story=true
const delivery=[
  [-369.9,358.15,'Prirodnjački centar'],[-188.32,540.61,'Kružni tok'],[66.46,812.84,'Hajduk Veljkova'],
  [136.06,680.81,'Trg heroja'],[125,476.03,'Opština'],[38.1,374.62,'Svetog Save'],
  [-30.03,297.53,'Parkiraj uz trotoar'],[...cinema.goal,'Odnesi projektor do platna']
].map(([x,z,title])=>({x,z,title,story:true}))
const starts=['Žuća je opet zavukao lopticu iza žardinjere. Vidiš li je odatle?',
 'Hoćeš s nama? Kad ti bacim loptu, vrati je tati. Tri puta zaredom!',
 'Ovaj beli se vraća već šest godina. Uzmi žito i sačekaj da ti priđe.',
 'Do projekcije imaš 95 sekundi. Preuzmi film, zvučnik i kabl pa stiži do platna!']
const ends=['Mina  ·  Vidi kako maše! Doneću zvučnik za večeras.',
 'Iva  ·  Tri! Tata i ja ćemo da razvučemo platno.',
 'Rade  ·  Eno ga! Njegov deda je na filmu koji večeras puštamo.']
export const side=[
 // name, x, z, yaw, costume, action, local line
 ['Saša',-83.2,203.8,.48,4,'wave','Čuvam kabl za bioskop. Zadnji put smo struju pozajmili od poslastičara.'],
 ['Milica',-34.3,68.9,-2.95,5,'inspect','Brojim pupoljke. Ova sadnica je moja prva otkako sam se vratila u grad.'],
 ['Vuk',-62.8,133.8,2.31,6,'photo','Tražim isti ugao kao na dedinoj razglednici. Senka mu pada tačno do postamenta.'],
 ['Sanja',-24.22,34.28,-1.49,9,'chat','Otkad se ovde sastajemo, subotom ne pravimo kafu kod kuće.'],
 ['Bojan',-25.47,34.43,1.77,12,'chat','Sanja me uči znakovnom jeziku. Danas vežbamo kako da naručim dve kafe.'],
 ['Dora',-350.8,363.1,2.65,3,'photo','Pravim album za brata. Najviše voli otiske stopala dinosaurusa.'],
 ['Nenad',-103,383,-1.3,16,'inspect','Ćerka je sakrila kesten ovde jesenas. Tražim gde je niklo drvce.'],
 ['Mila',-358,228,2.43,7,'watch','Brat prvi put pliva do druge strane bazena. Obećala sam da ću brojati zaveslaje.'],
 ['Dušan',-43.4,93.25,-.94,2,'photo','Snimao sam venčanje ovde pre četrdeset godina. Isti izlog je još tu.'],
 ['Jelena',-45.02,304.13,1.76,15,'wave','Kao mala sam gledala filmove s poslednjeg reda. Večeras ja puštam film.'],
 ['Svetlana',-98,97,2.71,11,'chat','Danas sam prvi put prodala sve jabuke s našeg imanja.'],
 ['Žarko',-97.4,95.94,-.52,10,'chat','Od poslednje gajbe jabuka kuvam sok za celu ulicu.']
]
const hobbies=[
 ['Aleksa','photo','Snimam ulicu za druga u Kanadi. Poslednji put je bio ovde kao dete.'],
 ['Jana','inspect','Pravim herbarijum za školu. Još mi nedostaje list lipe.'],
 ['Marko','wave','Obećao sam da ću sačekati drugare pa zajedno idemo do hale.'],
 ['Teodora','photo','Našla sam stari aparat u ormaru. Danas trošim zadnjih pet snimaka.'],
 ['Pavle','inspect','Ispao mi je privezak sa srećnim brojem. Moram da ga nađem pre utakmice.'],
 ['Nataša','wave','Čekam sestru iz Beograda. Prepoznaću je po crvenom koferu.'],
 ['Luka','photo','Pravim foto-dnevnik. U decembru ću ponoviti isti kadar sa snegom.'],
 ['Ana','watch','Čekam miran trenutak da zapamtim boje za akvarel.'],
 ['Stefan','watch','Tata se kladio da neću prepešačiti ceo grad. Ostala mi je još jedna ulica.'],
 ['Tanja','chat','Meni je ovo najbolji sto. Baš ovde sam upoznala muža.'],
 ['Nikola','chat','Vežbam tekst za sutrašnju predstavu. Uvek zaboravim prvu rečenicu.'],
 ['Vera','wave','Čekam prijateljicu iz školske klupe. Prošlo je trideset godina.']
]
const later=[
 'Poslao sam mu prvu fotografiju. Prepoznao je kuću po kapiji!',
 'U presu idu po dva lista. Drugi je za drugaricu iz klupe.',
 'Ekipa javlja da im fali jedan za basket. Znao sam da će me zvati.',
 'Prvi snimak sam obećala baki. Ona me je naučila da razvijam fotografije.',
 'Našao sam ga ispod patike. Obećavam da više neću trčati do utakmice.',
 'Upravo mi je pisala. Autobus je stigao, a kofer je ovog puta plav.',
 'Trebaće mi isti kadar u svako doba godine. Drži mi palčeve sa snegom!',
 'Na kraju sam zapamtila samo tri boje. Dovoljno za prvu skicu.',
 'Dogovor je bio do sumraka. Još imam fore za jednu limunadu.',
 'Naručio je dva kolača i oba pojeo od treme. Još ga zadirkujem.',
 'Setio sam se! Počinje sa „Jednom davno na obali Resave…“',
 'Eno je! I dalje nosi onu narukvicu sa ekskurzije.'
]
const names=[
 'Aleksa Marko Pavle Luka Stefan Nikola Sava Filip Igor Milan Mateja Dušan Dragan Zoran Miloš Branko'.split(' '),
 'Jana Teodora Anja Nataša Ana Tanja Vera Marija Olja Nada Dara Renata Lela Maja Sanja Marina'.split(' ')
]
const surnames='Petrović Nikolić Stojanović Stanić Kostić Marković Tomić Bojić Pavlović Radić Stanković Simić Radović Jovanović Janković Lukić'.split(' ')
export function localize(a){
 const set=a.seated?8:0,idx=set+2*((a.id>>>5)%(a.seated?2:4))+(a.look&1)
 const [,job,line]=hobbies[idx]
 const seed=Math.imul(a.id,2654435761)>>>0
 const name=names[a.look&1][seed&15]+' '+surnames[seed>>>16&15]
 Object.assign(a,{name,job,line,againLine:later[idx]})
 return a
}
const activeCount=bits=>(bits&1)+((bits>>1)&1)+((bits>>2)&1)
export class Story {
 constructor(read,write,play){
   this.seen=new Set();this.play=play;this.save=write;this.best=+read('relayTime8')||0
   this.bestDrive=+read('truckTime8')||0
   this.bits=+read('relay8')&15
   this.reset()
 }
 reset(){
   Object.assign(this,{idx:-1,step:0,passes:0,calm:0,focus:false,live:false,until:-1,actor:null,walker:null,arrived:false,subtitle:'',screen:false,driver:false,fright:0,again:false})
 }
 next(g,at=-1){
   if(this.live)return this.say(g,'Štafeta je u toku. Prati oznaku ili pritisni U za prekid.')
   let i=at
   if(i<0){
     const max=(this.bits&7)===7?4:3
     if(this.bits===7&&this.idx===3)i=0
     if(i<0)for(let j=1;j<=max;j++){i=(this.idx+j)%max;if(!(this.bits&1<<i)||this.bits===15)break}
   }
   if(!g.visit(visits[i]))return false
   this.reset();this.idx=i;this.arrival=g.t;this.arrived=true;this.focus=true
   this.screen=i===3&&!!(this.bits&8)
   this.play('select');return true
 }
 say(g,s,n=5){this.subtitle=s;this.until=g.t+n}
 finish(g){
   this.bits|=1<<this.idx;this.save('relay8',this.bits);this.again=false
   this.say(g,ends[this.idx],5);this.play('win');this.step=0
   if(g.destination===lost)g.destination=null
 }
 cancel(g){
   if(g.destination?.story)g.destination=null
   this.reset()
 }
 abort(g){
   this.cancel(g);this.next(g,3);this.focus=true;this.retry=true
   this.say(g,'Projekcija je odložena. Pokušaj ponovo kad budeš spreman.')
 }
 repeat(g){
   if(g.driving||this.live||this.idx<0||this.idx>2||!(this.bits&1<<this.idx))return
   const idx=this.idx;this.next(g,idx);this.again=true;this.action(g)
 }
 drive(g){
   if(this.live||this.idx!==3||g.driving||(this.bits&7)!==7)return
   const c=g.cars[0]
   park(c);Object.assign(c,{x:-429.48,z:292.932,angle:-2.2674353398789453})
   g.place(c);g.enter(c);g.solids.sync(c.x,c.z);g.world.step()
   g.viewMode=0;g.held={};g.emit('travel',visits[3])
   this.driver=true;this.screen=false;this.live=true;this.step=0;this.left=165;this.start=g.t
   this.cargo=c;this.lastCrash=g.lastCrash
   g.destination=delivery[0];this.play('bag')
   this.say(g,'Mina čeka kod platna. Prođi šest tačaka i parkiraj. Udarac dodaje 5 sekundi.',6)
 }
 result(g){
   const time=+((this.driver?165:95)-this.left).toFixed(2)
   const field=this.driver?'bestDrive':'best'
   this.bits|=8;this.save('relay8',this.bits)
   this[field]=min(time,this[field]||Infinity);this.save(this.driver?'truckTime8':'relayTime8',this[field])
   this.cancel(g);this.next(g,3);this.play('win')
   this.say(g,'Svetla se gase!  ·  '+time+' s  ·  Rekord '+this[field]+' s',7)
 }
 parked(g){
   return distance(this.cargo,delivery[6])<10&&hypot(this.cargo.speed,this.cargo.side)<.6&&
     (g.driving===this.cargo||!g.driving&&distance(g.p,this.cargo)<3.9)
 }
 action(g){
   if(g.driving&&!this.live)return
   if(this.live){
     if(this.driver){
       if(this.step===7&&!g.driving&&distance(g.p,delivery[7])<4.6)this.result(g)
       else if(this.step===6&&this.parked(g)){
          this.step=7;this.play('bag');g.destination=delivery[7]
          this.say(g,'Projektor je spreman. Izađi iz auta i pusti film na platnu.',3)
       }
       return
     }
     if(distance(g.p,relay[this.step])>4.6)return this.say(g,'Prati oznaku do sledeće stanice.',2)
     if(g.driving&&Math.abs(g.driving.speed)>.6)return this.say(g,'Zaustavi auto.',2)
     if(++this.step===relay.length)this.result(g)
     else{this.play('bag');g.destination=relay[this.step]}
     return
   }
   if(this.idx===3&&(this.bits&7)===7){
     if(!this.next(g,2))return
     this.idx=3;this.step=0;this.live=true;this.left=95;this.start=g.t;this.screen=false
     g.destination=relay[0];return
   }
   const i=this.idx,v=i===0&&this.walker||visits[i],near=v&&distance(g.p,v)<5.8
   if(i===0&&this.step===1){
     if(distance(g.p,lost)>1.65)return this.say(g,'Žuća gleda prema žutoj loptici kraj žardinjere.',3)
     this.play('bag');this.step=2;g.destination=null;return
   }
   if(!near||i>2){
     const a=this.actor
     if(a&&distance(a,g.p)<2.8){
       const follow=this.seen.has(a.id)&&a.againLine
       this.say(g,a.name+'  ·  '+(follow||a.line),5.8)
       this.seen.add(a.id);this.play('select')
     }
     return
   }
   if(!this.focus)this.arrival=g.t
   this.focus=true
   if(!this.again&&(this.bits&1<<i))return this.say(g,ends[i])
   if(!this.step){
     this.say(g,starts[i],4);this.play('select')
     this.step=1;this.start=g.t;this.calm=0;this.phase=0
     if(i===0)g.destination=lost
     return
   }
   if(!i&&this.step===2){
      if(distance(g.p,v)>3.65)return this.say(g,'Priđi Mini i Žući.',2)
      this.finish(g);return
   }
   if(i===1){
     if(this.step===2)return
     if(this.phase<.52||this.phase>.88)return this.say(g,'Sačekaj da ti lopta dođe u ruke.',1)
     this.step=2;this.returned=g.t;this.play('pass');this.until=0
   }
 }
 tick(g,dt){
   if(this.live){
     if(this.driver){
       if(g.lastCrash!==this.lastCrash){
         this.lastCrash=g.lastCrash;this.start-=5;this.say(g,'Udarac  ·  5 s za proveru opreme',2)
       }
       const n=this.step
       if(n<6&&g.driving===this.cargo&&distance(this.cargo,delivery[n])<13){
         this.step++;this.play('checkpoint')
       }
       g.destination=delivery[this.step]
     }
     this.left=(this.driver?165:95)-(g.t-this.start)
     if(this.left<=0)this.abort(g)
     else if(!this.driver&&g.destination!==relay[this.step])g.destination=relay[this.step]
     return
   }
   if(g.driving){if(this.idx!==-1)this.cancel(g);return}
   if(this.idx!==-1&&distance(g.p,visits[this.idx])>12)this.cancel(g)
   if(this.idx<0){
     this.idx=visits.findIndex((v,i)=>(i!==3||(this.bits&7)===7)&&distance(g.p,i===0&&this.walker||v)<5.5)
     if(this.idx===3)this.screen=!!(this.bits&8)
   }
   if(this.idx<0||!this.step)return
   const d=distance(g.p,visits[this.idx])
   if(this.idx===1){
     if(this.step===1){
       const phase=((g.t-this.start)/3.5)%1
       if(phase>=.52&&(this.phase||0)<.52)this.play('pass')
       this.phase=phase
     }else if(g.t-this.returned>1.03){
       if(++this.passes===3)this.finish(g)
       else{this.step=1;this.start=g.t-.3;this.phase=.085}
     }
   }
   if(this.idx===2){
     const fast=g.sprint||g.lift>.01||g.onFootSpeed>2.4||d<1.6
     if(fast)this.fright=g.t+2.6
     this.calm=(g.t<this.fright||d>4.9||g.onFootSpeed>.32)?0:this.calm+dt
     if(this.calm>=4.3)this.finish(g)
   }
 }
 hint(g){
   const v=visits[this.idx],done=this.bits&1<<this.idx
   if(this.live){
     if(this.driver){
       const target=delivery[this.step],d=distance(g.p,target),n=this.step
       const prompt=n===6&&this.parked(g)?'Y  Preuzmi projektor':
         n<7&&g.driving!==this.cargo?(distance(g.p,this.cargo)<3.9?'F  Uđi u auto sa projektorom':'Vrati se do auta sa projektorom'):
         n===6&&d<10?'Zaustavi auto':n===7?(g.driving?'F  Izađi iz auta':d<4.6?'Y  Pusti film':'Priđi platnu'):''
       return ['Dostava   ·   '+Math.ceil(this.left)+' s',target.title,'Etapa '+(n+1)+' / 8   ·   '+Math.round(d)+' m   ·   U prekid',prompt]
     }
     const target=relay[this.step],d=distance(g.p,target)
     return ['Projekcija u osam  ·  '+Math.ceil(this.left)+' s',target.title,'Stanica '+(this.step+1)+' / 4   ·   '+Math.round(d)+' m    ·    U prekid',d<4.6?'Y  '+(this.step===3?'Pusti film':'Preuzmi'):'']
   }
   if(!v){
     if(this.actor&&!g.driving)return ['Komšiluk',this.actor.name,'Slobodna šetnja','Y  Razgovaraj']
     return
   }
   const i=this.idx,d=distance(g.p,i===0&&this.walker||v)
   const title='Komšijska štafeta   ·   '+activeCount(this.bits)+' / 3'
   if(i===3)return ['Projekcija u osam',this.screen?'Bioskop na otvorenom':'Štafeta kroz čaršiju',this.best||this.bestDrive?'Peške '+(this.best||'—')+' s   ·   Kolima '+(this.bestDrive||'—')+' s':'Biraš ko prevozi projektor','Y  Peške 95 s   ·   L  Kolima 165 s']
   if(done&&!this.again)return [title,v.name,'Završeno  ·  R ponovi priču',(this.bits===7||i===2&&this.bits===15)?'N  Projekcija u osam':'N  Sledeća priča']
   if(!this.step)return [title,v.name,v.place,d<5.8?'Y  '+['Pitaj Minu','Pridruži se igri','Uzmi zrnevlje'][i]:'Priđi bliže']
   if(!i){
     const pick=this.step===1,r=pick?distance(g.p,lost):d
     return [title,pick?'Pronađi lopticu':'Vrati se do Mine',v.place,r<(pick?1.65:3.65)?(pick?'Y  Pokupi lopticu':'Y  Daj Žući lopticu'):(pick?'Žuta loptica':'Mina')+'   ·   '+r.toFixed(1)+' m']
   }
   if(i===1)return [title,'Tri dodavanja','Uspešno   '+this.passes+' / 3',d>=5.8?'Vrati se bliže Ivi':this.step===2?'Dobar pas!':this.phase>=.52&&this.phase<=.88?'Y  Vrati loptu sada!':'Sačekaj loptu']
   return [title,'Beli golub',Math.min(100,Math.round(this.calm/4.3*100))+' %   ·   Miruj pored jata',d<1.6?'Odmakni se korak':d>4.9?'Priđi bliže':g.t<this.fright?'Ptice se vraćaju…':'Miruj još '+Math.ceil(4.3-this.calm)+' s']
 }
}
