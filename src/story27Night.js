// Tuđi dug. All characters and the club Minus sedam are fictional.
// Only stable branch keys enter the V26 slot. Older checkpoints can have
// gaps: never make a player repeat an already paid scene after an upgrade.
const step=(title,x,z,action,brief,reward=0,extra={})=>({story:true,title,x,z,action,brief,reward,...extra})
export const home={title:'Tvoja kuća',story:true,x:-216.165,z:-6.149,eye:[-216.165,-6.149,-209.66,-4.37,1.9]}
export const jobs=[
 step('Poziv u 03.17',home.x,home.z,'Preslušaj poruku','Dva meseca od Luke imaš samo krvavu košulju u kesi. Noćas ti je zazvonio bratov broj.'),
 step('Autobuska stanica',-443.3,113,'Otvori kofer','Luka  ·  Kod stanice je ćaletov kofer. Uzmi svoju dnevnicu. Crnu kovertu ne diraj. To je Sovina lova.',1600,{prop:'case',fork:'envelope'}),
 step('Kraj perona',-409,139,'Uđi u auto','Ispod para su kokain i menica na tvoje ime. Neko je već prijavio kofer. Auto ti je kod perona.',0,{car:true}),
 step('Bulevar',-369.9,358.15,'Prođi kapiju','Vidan  ·  Luka mi je za stolom spiskao pola miliona. Čestitam, ti si mu jemac.',0,{gate:true}),
 step('Kružni tok',-188.32,540.61,'Prođi kapiju','Sara  ·  Prepoznajem glas sa prijave. Odrasla sam s njim. Pustiću ti ga kod platna.',0,{gate:true}),
 step('Vračarska',125,476.03,'Prođi kapiju','Luka  ·  Ja sam te prijavio. Dali su mi da biram. Ti u maricu ili ja nazad u podrum.',2200,{gate:true}),
 step('Traka broj 17',-40.09,302.52,'Pusti snimak','Sara  ·  Kod platna je traka iz kluba Minus sedam. Kad ode patrola, pusti je. Čućeš i mene.',0,{prop:'recorder',fork:'voice'}),
 step('Poslednja karta',-55.82,125.25,'Otvori pismo','Snimak  ·  „Luka, ako namestiš brata, brišem ti dug.“ Čuješ kako guta pljuvačku. „Važi.“',1800,{prop:'note',fork:'fare'}),
 step('Čiji si?',-5,14.8,'Javi se','Vidan  ·  Tvoj otac mi je bio ortak. Prva kamata od kluba platila je tvoju ekskurziju. Pitaj brata.',0,{fork:'choice',choice:true})
]
export const endings={
 truth:step('Crveni signal',-88.16,217.82,'Predaj Sari traku','Sara  ·  Dođi pre jutarnjih vesti. Čuće se i moje ime. Posle ovoga me više nema na radiju.',3200),
 deal:step('Poslednja isplata',-391,619,'Predaj traku','Vidan  ·  Na stanici te čeka lova. Luka je za tebe tražio manje. Valjda ste različiti na majku.',8400,{prop:'case'}),
 // West end of the crossing, on the footway, inside the original rails.
 bridge:step('Druga obala',-3544.45,1160.64,'Pusti poslednju poruku','Luka  ·  Uzmi auto. Kod starog mosta preko Morave ostavio sam ti telefon. Pređi na drugu obalu.',5200,{prop:'recorder'})
}
const alt={
 advance:{...jobs[2],brief:'Sova  ·  Pare si uzeo. Na kraju odbijam 3.200. Ispod je roba na tvoje ime. Patrola zna za auto kod perona.'},
 short:{...jobs[6],brief:'Sara  ·  Ognjen mi je dao original. Kod platna je druga strana trake. Na njoj sam ja. Pusti kad ode patrola.'},
 missing:{...jobs[7],brief:'Luka  ·  „Važi. Ali brata ostavi na miru.“ To je ceo snimak. Posle su me vratili u podrum. Pročitaj mi pismo.'},
 bought:{...jobs[7],brief:'Luka  ·  Prodao si baš onih sedamnaest sekundi koje bi me izvadile. Isti smo, jebiga. Ostalo ti je pismo.'},
 leak:{...jobs[7],brief:'Sara  ·  Pustio je moj glas u etar. Skinuli su me s programa. Luka je ostavio pismo na trgu.'},
 public:{...jobs[8],brief:'Sara  ·  Nađa je donela knjigu. Tvoj otac je otvorio klub. Luka zna odakle mu pare. Javi se.'},
 send:{...jobs[8],brief:'Luka  ·  Imam kartu. I očev spisak dužnika iz kluba. Ako mi još veruješ, javi se.'},
 sold:{...endings.truth,brief:'Sara  ·  Posle tvoje prodaje vratili su mi samo pet minuta programa. Donesi traku. Čitaću imena.'},
 boss:{...endings.deal,brief:'Vidan  ·  Sad ti držiš Sovinu knjigu? Dođi do železničke po prvi deo. Sledeći put ti plaćaš mene.'},
 detained:{...endings.bridge,brief:'Sova  ·  Priveden si, a ja sad plaćam i advokata. Skidam još 2.000. Telefon je na drugoj obali Morave.'}
}

const has=(p,key)=>p.shift.log.includes(key)
export function currentJob(p){
 const {step,choice,night:n}=p
 if(step===2&&n.envelope==='advance')return alt.advance
 if(step===6&&has(p,'uncut'))return alt.short
 if(step===7){
   if(n.voice==='sell')return alt.leak
   if(has(p,'uncut'))return alt.missing
   if(has(p,'edit'))return alt.bought
 }
 if(step===8){
   if(has(p,'release'))return alt.public
   if(n.fare==='send')return alt.send
 }
 if(choice==='deal'&&has(p,'inherit'))return alt.boss
 if(choice==='truth'&&n.voice==='sell')return alt.sold
 if(choice==='bridge'&&n.road==='caught')return alt.detained
 return jobs[step]||endings[choice]
}

const forks={
 envelope:{
   title:'Crna koverta',image:'bill',mark:'MINUS SEDAM',seal:'AVANS',
   speaker:'Sova',line:'Tu je tvojih 1.600. Crna koverta je moja. Otvori je i na kraju noći daćeš mi 3.200. Bio ti brat živ ili mrtav.',
   actions:[
     ['wage','Uzmi samo dnevnicu','Ne duguješ Sovi ni dinar za kofer.',1600],
     ['advance','Otvori i crnu kovertu','Odbitak 3.200 na kraju. Jača potera kod perona.',4000]
   ]
 },
 voice:{
   title:'Druga strana trake',image:'tape',mark:'TONSKA PROBA',seal:'B • 17',
   speaker:'Sara',line:'„Pet soma po večeri.“ To sam ja. Vodila sam program dok su dole lomili ljude za dug. Sova hoće moj glas pre emisije.',
   actions:[
     ['guard','Sačuvaj Sarino priznanje','Sara zadržava emisiju. Otvara se put do mosta.',0],
     ['sell','Prodaj Sarin glas Sovi','Sara gubi emisiju. Ognjen je može izvući.',2800,1]
   ]
 },
 fare:{
   title:'Jedna karta',image:'ticket',mark:'BEZ POVRATKA',seal:'01',
   speaker:'Luka',line:'Ćale je krio pare u postavi kaputa. Ostalo je 1.800. Treba mi još šeststo za noćni bus. Niko drugi mi se ne javlja.',
   actions:[
     ['keep','Zadrži očev novac','Luka ostaje u gradu. Može mu pomoći Druga smena.',1800],
     ['send','Plati Lukinu kartu','Daješ očevih 1.800 i još 600 iz džepa. Luka odlazi.',-600]
   ]
 },
 choice:{
   title:'Ko uzima traku?',image:'line',mark:'DOLAZNI POZIV',seal:'03.17',
   speaker:'Vidan',line:'U pola četiri ide prva pesma. Ili će Sara pre nje pročitati imena ili ćeš meni doneti traku. Šta si odlučio, mali?',
   actions:[
     ['truth','Sari u etar','Sva imena idu uživo. I Lukino.'],
     ['deal','Vidanu za keš','Na železničkoj te čeka isplata za ćutanje.',0,2],
     ['bridge','S Lukom preko Morave','Stari most · 4,2 km. Privođenje košta još 2.000.',0,3]
   ]
 }
}

const fields=['envelope','voice','fare']
const action=(field,key)=>forks[field]?.actions.find(row=>row[0]===key)
export function readNight(raw,step,choice){
 if(raw===undefined&&choice!=='bridge')return {}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return
 const n={}
 for(const [field,key] of Object.entries(raw)){
   if(field==='road'){
     if(choice!=='bridge'||!['pending','caught','escaped'].includes(key)||step===10&&key==='pending')return
   }else if(!fields.includes(field)||!action(field,key)||step<=jobs.findIndex(j=>j.fork===field))return
   n[field]=key
 }
 if(choice==='bridge'&&!n.road)return
 return n
}

const money=n=>n.toLocaleString('sr-Latn')
export function withheld(p){
 return (p.night.envelope==='advance'?3200:0)+(p.night.road==='caught'?2000:0)
}
function bridgeBlock(p){
 if(has(p,'release'))return ''
 if(p.night.fare!=='send')return 'Treba Lukina karta ili javno svedočenje Druge smene.'
 if(p.night.voice!=='guard'&&!has(p,'uncut'))return 'Treba Ognjenov original ili svedočenje Druge smene.'
 return ''
}
export function decision(p){
 const field=jobs[p.step]?.fork,scene=forks[field]
 if(!scene)return
 const finish=field==='choice'
 const picks=scene.actions.map(([key,label,hint,base,heat=0])=>{
   const amount=finish?endings[key].reward-withheld(p):base
   const value=Math.min(amount,1e9-p.cash-p.stash)
   let blocked=key==='bridge'?bridgeBlock(p):''
   if(value<0&&p.cash<-value)blocked='Treba još '+money(-value-p.cash)+' RSD u džepu.'
   if(key==='bridge'&&!blocked&&has(p,'release')&&p.night.fare!=='send')hint='Nađa je kupila kartu. Privođenje košta još 2.000.'
   return {key,label,hint,blocked,value,heat}
 })
 return {...scene,field,finish,picks}
}

// Store choices and the one outstanding pursuit, never a copy of the UI.
// A later shop visit can add a coda but cannot revise the original ending.
export function epilogue(p){
 const {voice,fare,road}=p.night
 if(p.choice==='bridge'){
   if(road==='caught')return 'Luka je već dao iskaz. Čitaš ga na telefonu. Pod „organizator“ je tvoje ime. Pod „svedok saradnik“ njegovo.'
   if(voice==='sell')return 'Preko mosta čeka Luka. Pušta ti Sarin glas. „Ovo si prodao Sovi. Koliko si tražio za mene?“ Autobus odlazi bez tebe.'
   return 'S druge obale Luka ti šalje sliku ključa od kluba. „Dug je prebijen. Sad je pola naše.“ U pozadini čuješ bravu podruma.'
 }
 if(p.choice==='deal'){
   if(fare==='send')return 'Pare su na broju. Luka šalje sliku praznog sedišta do sebe. „I tebi sam kupio kartu, budalo.“ Posle toga broj više ne radi.'
   return 'U koverti je i Lukin sat. Još radi. U 03.17 budi te alarm koji je navio da te upozori.'
 }
 if(voice==='sell')return 'Sara stiže da pročita spisak pre nego što joj ugase mikrofon. Vidana odvode. Na njenom mestu sutradan čitaš ime novog urednika. Sova.'
 if(fare==='send')return 'Vidan je priveden. Iz noćnog busa Luka u etru priznaje i ono što na traci fali. Kad kaže „moj brat je čist“, Sara pusti reklame.'
 return 'Vidana i Luku odvode istim kolima. U nedelju odneseš bratu čiste stvari. Stražar ti vrati kesu. „Ne prima te.“'
}

export function statement(p){
 const rows=[]
 const n=p.night
 if(n.envelope)rows.push(n.envelope==='advance'?
   ['Sova','Otvorio si crnu kovertu. Rata za avans je 3.200 RSD.']:
   ['Sova','Uzeo si dnevnicu i ostavio crnu kovertu.'])
 if(n.voice)rows.push(n.voice==='sell'?
   ['Sara','Sova je dobio moj glas. Javio mi je otkaz uživo.']:
   ['Sara','Sačuvao si traku. Večeras mogu da govorim u svoje ime.'])
 if(n.fare)rows.push(n.fare==='send'?
   ['Luka','Platio si mi kartu. Hvala što si se javio kad niko nije hteo.']:
   ['Luka','Zadržao si i ono iz kaputa. Od oca nam je ostao samo dug.'])
 if(p.choice)rows.push(['Traka',action('choice',p.choice)[1]+'.'])
 if(n.road)rows.push(['Most',n.road==='caught'?'Priveden si. Sova odbija još 2.000 RSD za odbranu.':
   n.road==='pending'?'Patrola ti je za petama.':'Izmakao si patroli. Nema dodatnog odbitka.'])
 return rows
}
