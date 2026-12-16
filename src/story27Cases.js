// Druga smena. Five leads can be followed in any order, including after the
// original ending. All people, private arrangements and events are invented.
import {gold,coffee,bread,phone,desk,sound,sport,shoes,bags,apple,lemon,orange,cake,makeup,wood} from './cast27.js'

const meet=(id,lead,line,...options)=>({id,lead,line,options})
const choice=(key,label,reply,changes={})=>({key,label,reply,...changes})
const outside=(title,x,z,prop,lead,label,key,reply)=>({
 point:{story:true,title,x,z,prop},lead,options:[choice(key,label,reply)]
})
const has=(p,key)=>p.shift.log.includes(key)
// The marked foot route is 1.53 km. A sprint leaves a short margin to turn
// at the crossing and find the entrance. A car gives an easier delivery.
export const deliveryTime=240

export const cases=[
 {
   key:'ring',title:'Prazna kutija',
   teaser:'U prijavi za pljačku piše tvoje ime. Pljačka je zakazana za noćas.',
   steps:[
     meet(gold,'Pitaj Nađu za prsten s ugraviranim vratima.',
       p=>(p.step===10&&p.choice==='truth'?'Vidana su odveli. Sova i dalje radi. ':'Radila sam na garderobi u klubu Minus sedam. ')+
         'Sova mi briše dug ako odglumimo pljačku mog prstena u klubu. Već te je prijavio. Šta ćemo?',
       choice('refuse','Odbij ulogu. Stani uz Nađu.',
         'Dobro. Kopija prijave je kod fontane. Pogledaj ko tvrdi da te je video. Nemoj da mi spustiš slušalicu kad pročitaš.'),
       choice('play','Odglumi pljačku u klubu',
         'Prazna kutija je tvoja. Avans isto. Čestitam, sad duguješ Sovi. Ako te patrola zaustavi, gubiš još 800 za kutiju.',{cash:2200,debt:1200,heat:2})),
     outside('Fontana u čaršiji',-52.86,95.36,'note','Nađi kopiju prijave kraj fontane.',
       'Otvori prijavu','report',
       'Svedok je tvoj otac. Izjava je potpisana juče. Sedam godina posle sahrane. Preko potpisa smeđ krug od šolje.'),
     meet(coffee,'Pokaži Relji mrlju preko potpisa.',
       p=>has(p,'play')?
         'Tvoj deo je prošao. Sad ja treba da kažem da sam video tvog ćaleta u separeu. Na sahrani sam mu nosio krst.':
         'Tvoj ćale mi je ostao dužan dve kafe. Ja sam njemu ostao dužan istinu. Priznaću ko me je platio da ga vidim živog.',
       choice('witness','Uzmi Reljinu izjavu',
         'Idem pod svojim imenom. Odnesi prijavu Zori. Ona čak i u crnini nosi njegov prsten.'),
       choice('hush','Uzmi Sovin novac za ćutanje',
         'Jebiga. Toliko je dao i meni. Pitaj Zoru čiji prsten nosi. Ako progovoriš posle ovoga, Sova šalje patrolu.',{cash:1300,heat:1})),
     meet(bread,'Pitaj Zoru gde je završio prsten.',
       p=>has(p,'witness')?
         'Prsten je kod mene. Nađa je moja unuka. Ona je tražila da Sova sve stavi na papir. Sad imamo i Relju. Daj mi prijavu.':
         'Relja je ućutao. Nađa je rizikovala sve da Sova potpiše laž. Prsten je kod mene. Mogu pred sud i bez Relje.',
       choice('grandma','Daj Zori prijavu za sud',
         'Sutra idem da svedočim. Ako me pitaš jesam li se usrala, jesam. Spremila sam i crno odelo za svaki slučaj.',{cash:700,ally:true}),
       choice('receipt','Prodaj prijavu Sovi',
         'Za toliko si prodao moj glas? Ja sam više dala za cipele u kojima ću sad da stojim pred sudnicom.',{cash:2100,heat:2}))
   ]
 },
 {
   key:'tape',title:'Sedamnaesta sekunda',
   teaser:'Neko je skratio Lukino priznanje. Sara je dobila samo prvi deo.',
   steps:[
     meet(phone,'Pitaj Filipa ko je snimao Luku.',
       'Luka i ja smo delili sobu iznad kluba. Kad su ga odvukli, telefon je ostao kod mene. Irina zna čiji se glas čuje u pauzi. Sova plaća za njeno ime.',
       choice('listen','Sačuvaj ime izvora',
         'Kod platna je kasetofon. Preslušaj onih sedamnaest sekundi. Irina će te pitati šta se čuje dvaput.'),
       choice('source','Prodaj Irinino ime Sovi',
         'Stiglo je. Irina je već spakovala stan u dve kese. Ostala je kopija kod platna. Za original ćemo skupo platiti.',{cash:1400,heat:1})),
     outside('Bioskopsko platno',-41.47,303.52,'recorder','Preslušaj pauzu. Šta se čuje dvaput?',
       'Pusti poruku','recording',
       'Kašičica udari o šolju. Jedan zvižduk. Kašičica opet. „Još jednom, Luka. I pazi šta govoriš o bratu.“'),
     meet(desk,'Reci Irini šta se dvaput čuje u pauzi.',
       p=>(has(p,'source')?'Sova mi je poslao sliku mojih vrata. ':'Ovo su sedam puta presnimili. ')+
         'Hoću da znam šta ti je Filip dao. Šta se čuje dvaput?',
       choice('spoon','Kašičica o šolju',
         'Ognjen. Moj brat. Tako nam daje znak iza stakla u režiji. Pitaj ga za koga je snimao.',{cash:700}),
       choice('whistle','Zvižduk',
         'Jednom sam zviždnula. Htela sam da prekinu. Ognjen ima original. Možda te on još pogleda u oči.')),
     meet(sound,'Traži original od Ognjena.',
       p=>(has(p,'spoon')?'Irina me je odala. ':'Nije ti verovala, je l’ da? ')+
         'Luka kaže „važi“, pa „ali brata ostavi na miru“. Taj kraj sam isekao za Sovu. Prva rata za stan. Irinin stan.',
       choice('uncut','Predaj i Ognjenovo priznanje Sari',
         'Neka pusti sve. I deo gde me Sova pita koliko koštam. Sestra treba da zna odakle joj krov nad glavom.',{cash:950,ally:true}),
       choice('edit','Prodaj poslednju kopiju Sovi',
         'Sutra skidam pločicu s prezimenom sa vrata. Irina je ostavila ključ u sandučetu. Ti svoj deo možeš odmah da digneš.',{cash:2800,heat:2}))
   ]
 },
 {
   key:'jersey',title:'Trinaestica',
   teaser:'Finale Ponoćne lige počelo je u deset. Tiket je isplaćen u devet.',
   steps:[
     meet(sport,'Pitaj Emu za finale Ponoćne lige.',
       'Jesam, uzela sam pare da izgubimo. Onda sam izašla i dala im tri komada. Sova mi je posle pokazao dva tiketa. Obuci moj dres i pitaj Dejana.',
       choice('rust','Obuci Emin dres',
         'Trinaest. Isti broj smo nosili Dejan i ja. Samo ga pitaj koliko sam mu još dužna za promašeni penal.',{outfit:1}),
       choice('civil','Uzmi honorar umesto dresa',
         'To plaća Sova. Upisaće ti šeststo kamate. Ako te Dejan pita za dres, kaži mu koliko si dobio za moj obraz.',{cash:850,debt:600})),
     meet(shoes,'Pitaj Dejana ko je uplatio tiket.',
       p=>p.outfit===1?
         'Emin broj. Dobro. Bilo je nerešeno. Onda sam ja promašio penal. Pare su mi legle pre početka utakmice.':
         'Nisi u dresu. Ne znam ko te šalje, pa evo ti ono što sam rekao i ostalima. Ema nas je prodala. Pitaj Dunju.',
       choice('tickets','Uporedi oba tiketa',
         'Prvi je moj. Drugi glasi na tebe. Na oba pečat kluba Minus sedam. Dunja ih je našla u mojoj torbi.',{needsJersey:true,cash:1100}),
       choice('rumor','Odnesi Dunji Dejanovu priču',
         'Prenesi joj sve. Ako se opet zakune u sestru, reci joj da je meni ostalo samo da se zakunem u pare.')),
     meet(bags,'Pitaj Dunju za Dejanovu torbu.',
       p=>has(p,'tickets')?
         'Ema je moja sestra. Pare je vratila čim je videla tvoje ime. Dejan svoje još broji. Hoćeš li i ti da naplatiš poraz?':
         'Moja sestra je vratila pare. Dejan je svoje zadržao. Treći deo je tvoj. Ako ga uzmeš, skinuću bar ono što duguju ekipi.',
       choice('team','Daj ekipi spisak isplata',
         'Ema će prva pred komisiju. Nema više lige za nju. Jaknu ti šalje da imaš u čemu da sediš kraj nje.',{ally:true,outfit:3}),
       choice('bookie','Naplati tiket na svoje ime',
         'Ema je skinula tvoje ime sa spiska za povratak. Sova ga je odmah upisao na drugi spisak.',{cash:3200,debt:950,heat:1}))
   ]
 },
 {
   key:'run',title:'Poslednja tura',
   teaser:'Kofer je pun potvrda o uplati. Porodici su ostala četiri minuta da nađe svedoka.',
   steps:[
     meet(apple,'Pronađi Srđana i stari kofer.',
       'Majka je založila voćnjak da me izvadi iz kluba. Od tada je isti dug platila triput. Svedok čeka kod mog brata Andreja. Imaš četiri minuta.',
       choice('express','Kreni odmah · '+deliveryTime+' s napolju',
         'Ponesi kofer do Andreja. Svedok plaća 2.400 ako stigneš na vreme. Ako zakasniš, brat će te svejedno primiti.',{start:true}),
       choice('steady','Uzmi manje, idi bez roka',
         'Evo šta je ostalo od prošle berbe. Nek ide svedok. Andrej još ima priznanice.',{cash:750})),
     meet(lemon,'Predaj kofer Andreju na Trgu heroja.',
       p=>(p.shift.clock>0?'Stigao si. Potpis i pare su tu. ':has(p,'express')?'Ode svedok. Ništa od premije. ':'Srđan je digao ruke. ')+
         'Imam tri priznanice s istim brojem. Nosi ih majci. Ili da pokrijem tvoj dug iz njene koverte?',
       choice('stubs','Uzmi sve priznanice',
         'Vesna je htela da se zakune pred sudom da nas dvojica ne znamo ništa o klubu. A ja sam tamo brojao pare.'),
       choice('favor','Pokrij svoj dug Vesninim novcem',
         'Uzeo sam koliko je moglo. Ako je pitaš odakle pare, reći će ti da štedi za sahranu. Ja joj ovo neću reći.',{relief:1800})),
     meet(orange,'Odnesi Vesni vesti o voćnjaku.',
       p=>has(p,'stubs')?
         'Poznajem taj potpis. Tvoj otac je dolazio svake subote po kamatu. Znao je kako piješ sok. Znao je i koliko vredi moja zemlja.':
         'Andrej mi je javio za kovertu čim si otišao. Još imaš kofer. Daj mi ga za sud. Za tebe mi više ništa nije ostalo.',
       choice('orchard','Ostavi Vesni kofer za parnicu',
         'Znaš na koga ličiš kad spustiš pogled? Na njega. On nikad nije ovako gledao kad je uzimao novac.',{cash:1200,ally:true}),
       choice('broker','Prodaj kofer Sovinom čoveku',
         'Sutra beremo poslednji put. Javi svojima da dođu po jabuke. Pola voćnjaka ste već pojeli.',{cash:2900,heat:2}))
   ]
 },
 {
   key:'table',title:'Sto za šesnaest',
   teaser:'Petnaestoro je ostalo posle zatvaranja kluba. Za koga je Kosta postavio šesnaesti tanjir?',
   steps:[
     meet(cake,'Pitaj Kostu za poslednju noć u klubu.',
       'Kad su ugasili muziku, Vidan je zaključao vrata. Nas petnaest za stolom. Do jutra mu svi dugujemo. Za šesnaestim tanjirom sedi tvoj otac. Imam sliku.',
       choice('photo','Odnesi original Uni',
         'Gledaj ruku na njegovom ramenu. Una zna čija je. Tu ruku je i na venčanju držala.'),
       choice('copy','Prodaj sliku i zadrži kopiju',
         'Sova plaća. I piše ti dug za uslugu. Ostala je mutna kopija na telefonu. Pokaži Uni onu ruku.',{cash:1250,debt:800})),
     meet(makeup,'Pokaži Uni sliku iz kluba.',
       p=>(has(p,'photo')?'Burma se baš lepo vidi. ':'I na ovoj mrlji razaznajem burmu. ')+
         'Sova mi je bio muž. Tu noć sam ljudima prekrivala modrice za istu tu sliku. Reci Jovani ko je stajao iza tvog oca.',
       choice('name','Reci da je Una prepoznala Sovu',
         'Potpisaću. Ako opet krene da me zove „mala“, pustiću mu snimak razvoda. Tamo se najbolje čuje koliko me se plaši.'),
       choice('protect','Zadrži Unino ime za sebe',
         'Hvala. Daj Jovani crtež. Ako pita zašto su na naslonu dva šava, reci joj da jedan nije moj.',{cash:450})),
     meet(wood,'Pitaj Jovanu za šesnaestu stolicu.',
       p=>(has(p,'name')?'Una je potpisala. ':'Una je prepoznala šav. ')+
         'Stolice sam ja radila. Tvoj otac je u svojoj držao knjigu uplata. Sova je kupio dugove, ali zaboravio da odnese stolicu.',
       choice('seat','Predaj stolicu Nađi',
         'Knjiga je unutra. Nađa drži sastanak kad obiđeš sve. Ako poželiš da zauzmeš očevo mesto, seti se šta je radio.',{cash:1100,ally:true}),
       choice('auction','Prihvati Sovinu cenu za stolicu',
         'Neka je nosi. Sačuvala sam sliku poslednje strane. To će morati da bude dovoljno.',{cash:2800,heat:1}))
   ]
 }
]

export const lastCase={
 key:'sixteen',title:'Šesnaesti potpis',
 teaser:'Svih petnaest dužnika čeka da sedneš na očevo mesto.',
 steps:[
   meet(gold,'Vrati se Nađi. Večeras se sastaje Druga smena.',
     p=>(has(p,'grandma')?'Zora je došla u crnom. ':'Zorino mesto je prazno. ')+
       'Sova je otkupio dugove na sedam godina. Rok je istekao. Sve se vraća sinovima tvog oca. Luka se odrekao svog dela. Sad svi mi dugujemo tebi.',
     choice('release','Oprosti dugove i objavi knjigu',
       'Četvoro nas je odmah ustalo da svedoči. Ostali posle. Sova je prvi put zvao sa tuđeg broja. Niko se nije javio.',{consent:true,cash:4600}),
     choice('leave','Pocepaj svoj primerak i zatvori dug',
       'Sova zatvara tvoj račun. Ostalih petnaest ostaje kod njega. Daj mi obe polovine. Imam kome da ih pokažem.',{clear:true}),
     choice('inherit','Preuzmi naplatu',
       'Evo ti prva rata. Od mene je. Možeš li da mi izdaš potvrdu? Tvoj otac nikad nije hteo.',{cash:8800,heat:3}))
 ]
}
export const stories=[...cases,lastCase]

// A return visit reflects both the local outcome and the main campaign.
// Even when every debt is forgiven, what people already lost stays lost.
const aftermath=new Map([
 [coffee,['grandma','Zora mi je držala čašu na sudu. Da sam je ja držao, pola bi mi završilo na košulji.',
   'Sova mi je našao drugu smenu u klubu. U petak počinjem. Ovog puta sedim ispred zaključanih vrata.']],
 [bread,['grandma','Ušli smo zajedno. Kad su ga pitali ko ga je platio, Relja je prvi put rekao svoje ime bez zamuckivanja.',
   'Prodala sam prsten. Izgleda da je advokatu ipak više stalo do zlata nego do moje reči.']],
 [phone,['uncut','Luka mi je poslao tačku. To nam je još iz podruma. Znači da diše.',
   'Promenio sam bravu. Pola noći svejedno sedim u jakni i čekam korake.']],
 [desk,['uncut','Brat mi je ostavio ključ. Ostajem ovde dok traje suđenje. Bar jedan od nas mora da prespava noć.',
   'U stanu sada spavaju drugi. Još mi stižu računi za vodu. Ognjen kaže da je tako bolje za oboje.']],
 [sound,['uncut','Bubnjeve sam prodao za advokata. Kad zatvorim oči, čujem onu kašičicu. Uvek dva puta.',
   'Isplaćen si. Ja sad radim noćnu. Kad neko kaže da me zove sestra, ruke mi se ukoče.']],
 [sport,['team','Doživotna zabrana. Nema više utakmica za mene. Ima treninga. Dunja mi je već našla salu.',
   'Na prijavi za sledeću sezonu precrtali su nas obe. Ti si bar naplatio tiket.']],
 [shoes,['team','Prvi put su me pitali šta sam uradio s parama. Nije im bilo smešno kad sam rekao da sam ih opet stavio na tiket.',
   'Tebi je bar ostalo nešto od dobitka. Mene iz kuće isprate tek kad izvrnem džepove.']],
 [bags,['team','Zašila sam džepove na toj torbi. Ema neće da je baci. Kaže da je u njoj nosila i medalje.',
   'Tvoj džep sam ostavila prazan. Za sledeći tiket. Donesi ga nekom drugom.']],
 [apple,['orchard','Zaustavili smo prodaju do presude. Obećao sam ćerki da ćemo saditi kruške. Nadam se da nisam slagao.',
   'Na kapiji je oglas. Skinem ga kad ćerka dođe da bere jabuke. Pita me zašto više ne rastu za nas.']],
 [lemon,['favor','Majka zna za novac. Vratila mi je praznu kovertu za rođendan. Od tada je svuda nosim.',
   'Svaka priznanica je dokaz i protiv mene. Nisam spavao otkad sam ih dao, ali bar više ne brojim tuđe rate.']],
 [orange,['orchard','Svakog jutra mi neki čovek ponudi lepe pare da povučem tužbu. Od juče dolaze dvojica.',
   'Pustili su nas da oberemo poslednji rod. Prvi put mi je žao što su jabuke poranile.']],
 [cake,['seat','Ponovo smo seli za isti sto. Ovog puta leđima uza zid. Niko nije hteo da se slika.',
   'Prodali su stolicu na licitaciji za više nego što svi mi zaradimo za godinu. Toliko vredi samo korica te knjige.']],
 [makeup,['name','Jutros sam našla burmu na otiraču. Otišla sam pravo na sud. Danas mi više ne treba puder.',
   'Još jednom su me pitali ko je na slici. Ćutala sam, kao što smo se dogovorili. Sova mi je poslao cveće.']],
 [wood,['seat','Nađa je uzela knjigu. Stolicu su mi vratili. Od onda na njoj stoji samo veš.',
   'Zvali su me da naruče još petnaest istih stolica. Odbila sam. Spavam kod sestre.']]
])
export function afterword(p,id){
 if(id===gold){
   if(has(p,'inherit'))return 'Evo me, prva u redu. Koliko mi ovog meseca računaš kamatu?'
   if(has(p,'leave'))return 'Spojila sam obe polovine. Ispod tvog imena vidi se i moj dug. On još nije precrtan.'
   if(has(p,'release'))return 'Kamata je stala. Kad me Sova juče pozvao, javila sam se. Ćutao je on.'
   return has(p,'grandma')?'Zora je pred sud otišla u crnom. „Čisto da ih podsetim čija sam udovica.“ Vrati se kad nađeš ostale.':
     'Zora je prodala prsten. Ja još čuvam kutiju. Vrati se kad čuješ i ostale.'
 }
 if(id===coffee&&has(p,'hush'))return 'Zora me više ne pozdravlja. Rekao sam da nisam video ništa. Jesmo li sad kvit?'
 if(id===bread&&has(p,'grandma')&&has(p,'hush'))return 'Relja se nije pojavio. Od prvog do zadnjeg pitanja gledala sam čoveka koji ga je platio da ćuti.'
 if(id===desk&&has(p,'source'))return 'Zbog tebe su mi na vratima čitali prezime. Sad sam ga skinula i sa sandučeta. Više ti ništa ne dugujem.'
 if(id===sound&&p.night?.voice==='sell'&&has(p,'uncut'))return 'Sara se javila. Obojica smo je prodali, samo što sam ja posle morao malo i da svedočim.'
 if(id===phone&&p.step===10){
   if(p.choice==='bridge')return p.night?.road==='caught'?'Luka je potpisao iskaz još pre puta. Znao je da će pustiti samo jednog od vas.':
     'Luka me je pitao bih li opet radio za njega. Prekinuo sam. Ne ulazim više u taj podrum.'
   if(p.choice==='deal')return 'Zvao je Luka jednom. Pitao je jesi li prebrojao. Posle toga mi se više nije javio.'
 }
 const [key,yes,no]=aftermath.get(id)
 return has(p,key)?yes:no
}
