// Fictional adults. The shop id is only the location of an encounter.
// Keep the look number stable across dialogue, room rebuilds and save files.
const staff=new Map()
function cast(id,look,name,role,greeting,question,answer){
 staff.set(id,Object.freeze({id,look,name,role,greeting,question,answer}))
 return id
}

export const gold=cast('braca-ilic-kriva',0,'Nađa','Zlatarka',
 'Pogledaj ovaj prsten iznutra. Ovde je neko ugravirao sitna vrata.',
 'Šta je iza tih vrata?',
 'Još jedna, manja. Deda mi je govorio da pravi majstor uvek ostavi nešto samo za onog ko nosi prsten.')
export const coffee=cast('ex-caffe',1,'Relja','Konobar',
 'Za stolom do prozora možeš da čuješ ceo grad. I kad nikog nema.',
 'Šta ti čuješ?',
 'Odvod zveči kao kusur. Gore neko vežba skale. A kad utihne aparat za kafu, čujem svoje misli. Zato stalno kuvam.')
export const bread=cast('milanovic-kriva-43',2,'Zora','Pekarka',
 'Ovaj hleb s dva reza je za prvu smenu. Onaj s jednim je moj.',
 'Zašto samo jedan rez?',
 'Moj pokojni muž je tako znao koji sme da načne vruć. Ruka mi još svako jutro sama povuče nož.')
export const sound=cast('tehnomedia-14201040887',3,'Ognjen','Prodavac tehnike',
 'Tražiš slušalice? Na ove se čuje kako pevač udahne pred refren.',
 'Sviraš nešto?',
 'Bubnjeve. Komšija odozdo je umeo metlom da mi drži ritam. Otkad se odselio, sve žurim.')
export const desk=cast('mts',4,'Irina','Savetnica',
 'Otkad imam telefon, pamtim samo jedan broj. I taj više ne radi.',
 'Čiji je broj?',
 'Bakin. Na njenom fiksnom je poslednja cifra zapinjala. Dok se brojčanik vrati, smislim šta da joj se pohvalim.')
export const phone=cast('yettel-13056315016',5,'Filip','Savetnik',
 'Staklo na ekranu mi je naprslo tačno preko lica na slici.',
 'Ko je na slici?',
 'Ja na prvom polumaratonu. Na cilju sam izgledao gore nego sad sa pukotinom.')
export const sport=cast('planeta-sport',6,'Ema','Prodavačica sportske opreme',
 'Ako biraš dres, imam jedan bez broja. Tako sam i ja počela.',
 'Za koji si broj igrala?',
 'Za trinaesticu. Ostale su ga izbegavale pa sam uvek prva dobijala dres. I prva išla na pranje.')
export const shoes=cast('metro-obuca',7,'Dejan','Prodavac obuće',
 'Ko god uđe, prvo proba desnu. A ljudi se žale da ih žulja leva.',
 'A ti koju prvo probaš?',
 'Obe. Onda otplešem dva brza i jedan spor. Subotom podučavam tango u sali preko reke.')
export const bags=cast('opposite',8,'Dunja','Prodavačica torbi',
 'Čim uhvatim malo vremena, šijem torbe za pozorište.',
 'Koja ti je najdraža?',
 'Jedna se pred publikom pretvara u psa. Svi se smeju, a ja svaki put strepim hoće li rep da iskoči.')
export const apple=cast('lidl-1434005096',9,'Srđan','Radnik u prodaji',
 'Crvena jabuka, zelen list. To mi je prva tetovaža.',
 'Ima neku priču?',
 'Ćerka mi nacrtala za rođendan. Čak sam i ono njeno obrnuto S ostavio. Kaže da sad moram i krušku.')
export const orange=cast('gomex-1159124521',10,'Vesna','Kasirka',
 'Na pauzi ljuštim pomorandžu u jednom potezu. Danas mi je rekord.',
 'Pa koliki je rekord?',
 'Do poda, s visine ramena! Unuk će mi izmeriti kad se vrati iz škole. Veruje samo metru.')
export const lemon=cast('aman-plus',11,'Andrej','Kasir',
 'Mogu da pogodim koliko limun ima koštica. To mi je bio prvi nastup.',
 'Baviš se mađioničarskim trikovima?',
 'Subotom na rođendanima. Šest godina već vadim isti novčić iza nečijeg uva. Čekam da me neko pita otkud mi sitno.')
export const makeup=cast('alexandar-cosmetics',12,'Una','Šminkerka',
 'Svi mi traže nijansu zalaska. Ponesi mi sliku svog, pa da probamo.',
 'Kako izgleda tvoj zalazak?',
 'Ljubičast iznad mosta. Jednom sam promašila boju pa je mlada tražila da tako našminkam i kumu.')
export const cake=cast('bonbon',13,'Kosta','Poslastičar',
 'Imam poslednji komad torte. Nekako je uvek najveći.',
 'Kako ti to uspe?',
 'Prvi komad sečem za sebe. Odsečem tanak da me prođe želja. Poslednji obično ipak ja pojedem.')
export const wood=cast('matis-13618725395',14,'Jovana','Dizajnerka nameštaja',
 'Zamisli prvo ko ti sedi za stolom. Veličinu ćemo lako.',
 'Kakav je tvoj sto?',
 'Okrugao. Za svaki praznik dodam jednu rasparenu stolicu. Ko dođe s puta, da zna da ima gde.')

export const employee=id=>staff.get(id)
