# Svilajnac u igri V27

U igri se može obići **137 imenovanih ulica** i istražiti **9 218 zamišljenih enterijera**. Položaji puteva, obrisi mnogih zgrada i oblik doline potiču iz geografskih podataka. Izgled fasada je delom procenjen. Prostorije, vrata i nameštaj osmišljeni su za igru i ne prikazuju unutrašnjost stvarnih privatnih objekata.

U nastavku su [ulice i adrese](#ulice-zgrade-i-adrese), [Kriva čaršija](#kriva-čaršija-i-trgovi), [reljef](#reljef-i-nagibi), [mostovi](#mostovi-na-resavi-i-velikoj-moravi), [enterijeri](#zgrade-i-enterijeri) i [provere](#kako-ponoviti-proveru). Poreklo podataka i uslovi korišćenja navedeni su u [IZVORI.md](IZVORI.md).

## Kako čitati kartu

Početak lokalne mreže je kod Mare Resavkinje, na 44,2346402° N i 21,196597° E. U azimutnoj ekvidistantnoj projekciji (AEQD) mera je metar. Osa X ide na istok, Z na jug. Visina nula odgovara referenci od 101,51 m. U sledećim tabelama visine terena su apsolutne, a stepenice i platoi mereni su u odnosu na okolnu podlogu.

### Ulice, zgrade i adrese

Osnova [karte grada](data/city.bin) je presek od 12. decembra 2026. u 21 h 49 min 46 s UTC, preuzet preko Overpass-a za [Svilajnac, relacija 6322162](https://www.openstreetmap.org/relation/6322162). Podaci © [saradnici OpenStreetMap-a](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dopuna obrisa krovova potiče iz [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Srbija, polje `120233112`, CDLA Permissive 2.0. Za poreklo adresa videti [Adresni registar RGZ-a](https://data.gov.rs/sr/datasets/adresni-registar/) i [opis uvoza u OpenStreetMap](https://wiki.openstreetmap.org/wiki/Serbia/Projekti/Adresni_registar).

| Šta se broji u V27 | Rezultat |
| --- | ---: |
| Imenovane ulice u [obilasku](src/street-tour.json) | 137 |
| Različita imena u [mreži igre](src/layout.js), sa prilazima i okolinom | 158 |
| Sve deonice mreže, uključujući neimenovane | 9 959 |
| Osnove zgrada u registru | 9 215 |
| Od toga [standardni modeli i posebno oblikovani objekti](finish27.test.cjs) | 9 192 i 23 |
| Osnove označene kao kuće | 5 969 |

Za adrese su korišćeni i upiti Overpass od 13. decembra 2026. Poređenje sa ranijim registrom igre obuhvatilo je identifikator, položaj, kategoriju i poligon. Negativne oznake su identifikatori dodeljeni u igri. Broj spratova, oblik krova i izgled fasade zavise i od pravila za pojedinu vrstu objekta i položaja prema ulici.

U ranijoj proveri dolaska obuhvaćeno je **137 ulica, 7 454 kadra registra, 5 057 pretraga adresa i 179 imenovanih lokala**. Sve početne tačke obilaska ležale su do 7,1 mm od odgovarajuće ose *unutar modela*. Kod 15 kadrova registra, 253 adrese i šest lokala igra je pronašla slobodno mesto do 1,30 m od zadatog. Nijedan od ispitanih krajnjih položaja nije presekao prepreku. Uspešan dolazak ne garantuje da se cela fasada vidi iza drveća i drugih objekata.

### Dva proširena prolaza

U Ulici 27. marta raniji model je između objekta `397316213` i asfalta ostavljao samo 0,235 m. U Dositejevoj je kod Gimnazije `397299564` ostajalo 0,243 m. Igraču je za prolaz potrebno najmanje 0,68 m. Posle korekcije arkade sa četiri izloga i školskog ulaza, [test hodanja](streets27.test.cjs) proverava obe putanje u oba smera, u koracima do 4,6 cm. Proverava se i podloga na 34 cm levo i desno od centra igrača.

| Ulica | Razmak do fasade u kontrolnoj tački | Dužina ispitane putanje u jednom smeru |
| --- | ---: | ---: |
| 27. marta | 1,003 m | 14,36 m |
| Dositejeva | 0,943 m | 17,78 m |

Na oba poteza igrač prolazi bez sudara. Razmaci važe za prikaz u igri. Test ne obuhvata celokupnu dužinu svih trotoara.

### Vizuelne provere u Street View-u

Raniji pregled obuhvatio je početne kadrove za svih 137 ulica. U 117 ulica prikaz je pomogao u proceni karaktera ulice. Za ostalih 20 ulica ni dodatni pokušaji nisu dali dovoljno pouzdanu potvrdu.

To su Alekse Šantića, Andre Gavrilovića, Beljanička, Branka Miljkovića, Divčibarska, Dunavska, Đerdapska, Đurđevdanska, Fruškogorska, Gornjačka, Mike Alasa, Mike Antića, Miodraga Marjanovića, Pavla Savića, Pop Lukina, Solunska, Šumadijska, Vinogradarska, Zlatarska i Železnička.

Za neke od tih ulica postoje i drugi izvori. [List 4A opštinskog plana](https://svilajnac.rs/files/4A.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf) pokazuje priključak na Alekse Šantića kod tačke 154 i prilaz Velikoj Moravi uz Đurđevdansku. U Ulici Branka Miljkovića profil 24a predviđa 5 m kolovoza, a model koristi 4,4 m. Na kraku koji igra naziva Andre Gavrilovića plan navodi Branka Radičevića. Za današnju širinu i naziv potrebna je novija potvrda. [Opštinski glasnik iz 2014.](https://svilajnac.rs/files/edokumenti/sluzbeni-glasnici/2014/Sluzbeni_glasnik_br._13_-_25.12.2014.pdf#page=89) opisuje spratnost dve zgrade u Pop Lukinoj, ali ne utvrđuje njihov današnji izgled.

Za V27 je ručno pregledan [trg kod Mare](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.2345084,21.1965262&heading=22) u četiri smera na panorami iz avgusta 2025. Posmatrani su sitan mobilijar, kontrast ploča, orezane sadnice i terasa. Veza otvara lokaciju, a datum dostupne panorame može da se promeni. Fotografije i panorame Google-a nisu uključene u igru. Broj kadrova lokalnog registra označava položaje kamere u igri. Pojedinačan izgled svih fasada ostaje neproveren.

## Kriva čaršija i trgovi

[Opštinski prikaz obnove od 19. jula 2023.](https://svilajnac.rs/svilajnac/info/REKONSTRUISANA-KRIVA-%C4%8CA%C5%A0RIJA) opisuje rasvetu, zelenilo, fontanu i najavljene radove. Odvodnjavanje pešačke zone dokumentuju [ACO, prva faza](https://www.aco.rs/reference/kriva-carsija-svilajnac) i [pregled za 2023.](https://www.aco.rs/o-nama/retrospektiva/2023). Za prepoznavanje spomenika i trgova korišćeni su [lokalna pešačka tura](https://dozivisvilajnac.rs/tours/walk-tour), [fotografija Mare na Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mara_Resavkinja_monument,_Svilajnac_1.JPG) i [fotografije Nikole Tomića iz 2024.](https://www.telegraf.rs/vesti/srbija/4006029-mara-resavkinja-mit-ili-stvarnost-senka-koja-je-oblikovala-istoriju-svilajnca).

U igri se od Mare (0, 0) ide ka fontani (−55,43 m, 109,34 m) i spomeniku Stevanu Sinđeliću (−57,90 m, 127,26 m). Devet deonica sa imenom Kriva čaršija iz pet linijskih objekata ima ukupno **299,62 m**. Zbir uključuje ogranke i zato je duži od jedne šetnje. Površina po temenima [poligona šetališta](src/promenade.json) iznosi **4 286,86 m²**.

- [Raspored u modelu](src/promenade.js) ima 25 svetiljki, 9 mesta za sedenje, 24 stubića, 6 bicikala i 13 odvodnih traka ukupne dužine 430,86 m. [Geometrija traka](src/carsija27.js) podeljena je na delove do 3 m da bi pratila pad popločanja.
- [Trg](src/trg27.js), [kamene površine](src/terrain.js) i [terasa kod Prestiža](src/maraTerrace27.js) autorske su interpretacije. Terasa ima dva suncobrana, četiri stola, osam stolica i dve žardinjere.
- Od 304 [izloga u gradu](src/retail.js) za 76 je najbliža imenovana deonica Krive čaršije. To obuhvata 32 objekta i 41 imenovani lokal. Tačke prilaza za 37 imenovanih lokala leže unutar poligona šetališta. Blizina ose ne utvrđuje poštansku adresu. Primer za koji postoji potvrda adrese je [Zlatara Braća Ilić, Kriva čaršija 4](https://www.zlatarabracailic.com/kontakt/).

## Reljef i nagibi

Osnova je [GEDTM30 v1.2.0, Yufeng Ho i Tom Hengl, OpenGeoHub, 2026](https://zenodo.org/records/18887460), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lokalni isečak [sloja za period 2006–2015](https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif) ima 576 × 360 piksela, WGS84 i visine u metrima prema EGM2008. Izvor ima korak jedne ugaone sekunde, nominalno 30 m. Autori ovo izdanje preporučuju za testiranje. [Mapzen/Skadi N44E021](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N44/N44E021.hgt.gz) služi za dodatnu proveru smera nagiba uz [atribucije izvora](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Za vizuelni kontekst istočnih obronaka pregledana je [Karta Kraljevine Srbije, list Ž4 Svilajnac, 1893, Narodna biblioteka Srbije](https://digitalna.nb.rs/view/URN%3ANB%3ARS%3ASD_1108D3E562D8EDDCC3C28C471A6AD4C2?virtuelne=NBS%2FKarte%2Fsrbija). Kartu je izradilo Geografsko odeljenje Glavnog đeneralštaba. Jedan centimetar na izvorniku odgovara rastojanju od 750 m. Kote i geometrija igre računaju se iz savremenih podataka.

[Visinska mreža](data/relief.bin) ima 569 × 457 čvorova na 16 m. [Čitanje po trouglovima](src/elevation.js) koristi dijagonalu severozapad–jugoistok. Zapis u centimetrima i gušća interpolacija ne povećavaju tačnost izvornog snimanja. Visine su u istoj razmeri kao horizontalna rastojanja. Na celoj mreži raspon je 91,32–239,16 m. U krugu od 750 m oko Mare, na 6 909 čvorova, raspon je svega 98,94–102,06 m. Ovi brojevi prethode lokalnom oblikovanju platoa, korita, mostova i stepeništa.

V27 manje zaglađuje padine, a u dolini ublažava zaostala izdignuća od krovova. Prilagođavanje metodom najmanjih kvadrata ograničava poprečni nagib puteva i razlike između uglova temelja. Broj osnova sa razlikom većom od 1,50 m pao je sa 93 na 7. Najveća razlika je 2,52 m, ranije 5,49 m. Tri pojasa udaljenih obrisa u [hills.bin](data/hills.bin) ostala su ista.

### Poređenje istih osa u V26 i V27

Na 81 107 položaja sa razmakom do 4 m merena je visina osnovnog terena. Krajevi susednih deonica mogu da se ponove. Raspon je razlika najviše i najniže tačke istog imena. Najveći apsolutni uzdužni nagib meren je na 32 m u smeru deonice, a poprečni na 2 m upravno na nju.

| Ulica | Raspon visina V27 | Uzdužni V26 → V27 | Poprečni V26 → V27 |
| --- | ---: | ---: | ---: |
| Kopaonička | 61,86 m | 12,59 → 15,86 % | 10,14 → 5,01 % |
| Homoljska | 64,63 m | 11,97 → 11,40 % | 15,08 → 5,52 % |
| Fruškogorska | 64,21 m | 14,03 → 16,46 % | 8,66 → 4,83 % |
| Bulinjak | 25,61 m | 18,14 → 17,36 % | 21,05 → 9,10 % |

Nagib utiče i na [prikaz vodova](src/furniture.js). Na 1 383 raspona u igri svaki kraj prati visinu i ugao svog stuba. Kod stuba `3857` u Homoljskoj ranije je jedan kraj ostajao 1,53 m ispod, a sledeći 1,43 m iznad nivoa prihvata. [Provera spojeva](wires27.test.cjs) meri oba nivoa prikaza vodova i sva tri nivoa stubova. Na 11 356 provera krajeva najveće odstupanje centra od prihvata sada iznosi 0,252 mm. To je mera uklapanja geometrije u igri.

### Kontrola visina i preostala odstupanja

Iz [opštinskog plana generalne regulacije](https://svilajnac.rs/e-dokumenti/prva-izmena-i-dopuna-plana-generalne-regulacije-za-naselje-svilajnac) u proveru je ušlo 278 kota sa [lista 4A](https://svilajnac.rs/files/4A.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf), 10 sa [4B](https://svilajnac.rs/files/4B.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf) i 8 sa [4V](https://svilajnac.rs/files/4V.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf). Posle transformacije iz EPSG 3909 u WGS84 udaljenost do uzorkovane ose iznosi najviše 7 m, uz medijanu 1,41 m.

| Apsolutna razlika na 296 tačaka | V26 | V27 |
| --- | ---: | ---: |
| Prosek | 0,760 m | 0,645 m |
| Medijana | 0,482 m | 0,356 m |
| 95. percentil | 2,385 m | 1,942 m |

Plan može predviđati buduće radove. Razlike mogu poticati i od visinskog sistema ili položaja tačke. Najveće odstupanje ostaje kod tačke 354 u ulici Dragana Joksimovića Belog. Plan daje 99,50 m, GEDTM30 110,94 m, Skadi 110,72 m i V27 111,18 m. Oba izvora visina podržavaju viši teren. U igri je sačuvana padina. Kod vode tačke 64 i 167 odstupaju oko 5 m. Kote iz plana služe samo za proveru.

### Škole i Topoljar

U modelu je školski plato kod (−260,37 m, 399,16 m) **1,503 m iznad** referentnog puta. Dve kontrolne tačke Poljoprivredne škole su u ravni puta. Prilaz Topoljaru dobija **4 m visine na 40 m**. To su lokalna prilagođavanja visine za igru.

## Mostovi na Resavi i Velikoj Moravi

### Resava i kej

Kod školskog kompleksa na Resavi korigovani su prilazi uz ogradu između [mosta](src/most14.js) i [keja](src/quayBridge17.js). Na 12 usmerenih putanja između kapije, stepeništa, keja i grada provereno je 23 128 položaja na razmaku do 5 cm. [Test](terrain27.test.cjs) prati promene visine i proverava prolaz igrača uz ogradu.

### Stari drumsko-železnički most preko Velike Morave

Na prilazu iz pravca Markovca V27 prikazuje [novi model starog mosta](src/morava27.js). [Tehnički opis iz februara 2024.](https://www.ekologija.gov.rs/sites/default/files/inline-files/Zahtev%20za%20odlu%C4%8Divanje%20PU%C5%BDS%20Svilajnac.pdf#page=38) i [crtež postojećeg stanja](https://www.ekologija.gov.rs/sites/default/files/inline-files/Zahtev%20za%20odlu%C4%8Divanje%20PU%C5%BDS%20Svilajnac.pdf#page=49) za most ID01283 daju tip čelične rešetke i raspored raspona. Tri raspona imaju po **61,50 m**, a četvrti, uz svilajnačku obalu, **59,60 m**.

U igri [put](https://www.openstreetmap.org/way/146454581) i [kolosek](https://www.openstreetmap.org/way/256921571) dele tri tačke na osi dužine **250,63 m**. Zbir raspona je 244,10 m. Ostatak otpada na krajnje delove i razmake između raspona. Kolovoz, šine i pravila kretanja zadržani su iz prethodnog modela. Novi model ima rešetke, poprečne veze iznad kolovoza, tri stuba ispod mosta i ograde koje prate nagib. Boje, detalji portala i razmaci sitnih elemenata su procene.

[Provera mosta](morava27.test.cjs) meri sva četiri raspona u oba nivoa detalja. U fizičkom modelu Rapier provereno je **3 765 položaja** na tri putanje, sa korakom do 20 cm. Oblik automobila proveren je po sredini, a oblik pešaka na 3,96 m sa svake strane ose. Nije bilo preseka sa preprekama u igri. Iz tih rezultata se ne može zaključiti kakav je sada režim saobraćaja ili stanje stvarnog mosta.

## Zgrade i enterijeri

### Šta se može obići

U režimu **Slobodna šetnja** priđi peške vidljivoj fasadi na manje od 4,7 m i okreni se ka njoj. Kada se pojavi ponuda za obilazak, pritisni **E** ili dodirni **Uđi**. Kod lokala ponuda može biti u prikazu izloga. Tokom obilaska **E** vodi na sledeću stanicu, a u zgradi sa samo jednom stanicom upravlja svetlom. **F** vraća igrača napolje. [Obilazak](src/roomGallery27.js) se pokreće van aktivnih zadataka.

| Obuhvat modela | Broj | Šta obuhvata |
| --- | ---: | --- |
| Građevinski objekti u [igri](src/cityIndex27.js) | 9 223 | 9 215 osnova registra i 8 zasebno postavljenih objekata |
| Otvoreni objekti | 4 | Pijaca, tribine, nadstrešnica i kapija |
| Zatvoreni objekti | 9 219 | Svi preostali objekti, uključujući već opremljen NIS `1082292215` |
| Zamišljeni enterijeri za obilazak | 9 218 | Zatvorene zgrade osim NIS-a |
| Etaže u obilasku | 11 904 | Prizemlja i viši spratovi |
| Osnove po etažama | 11 910 | Svaka etaža bez podele ili pojedinačno krilo |
| Stanice obilaska | 11 913 | Po jedna za svaku osnovu i tri dodatne za uske spojeve |

Na dva tlocrta delovi zgrade povezani su izrazito uskim spojem. U modelu `-6652` razmak između uglova osnove iznosi 0,408 m u prizemlju i na prvom spratu. U prizemnom modelu `-6777` iznosi 0,591 m. To su razmaci pre dodavanja debljine zidova. Pošto igrači ne mogu da prođu kroz te spojeve, [obilazak](src/roomTour27.js) nudi zasebnu stanicu sa druge strane svakog od njih. Tako oba dela ostaju dostupna uz očuvan oblik fasade.

### Kako nastaju prostorije

[Pravila rasporeda](src/floorPlan27.js) uzimaju oblik osnove, spratnost, visinu prozora i namenu objekta u igri. Ista osnova dobija ponovljiv raspored pregrada, vrata, svetiljki i [nameštaja](src/roomProps27.js). Ugao spoljnog zida i položaj nameštaja utiču na to gde može da se prođe. Ako za vrata nema mesta, taj deo pregrade ostaje otvoren. Nameštaj može da se razlikuje po spratovima.

Kod osam zgrada [pravila za više spratove](src/wings27.js) prate uvučene fasade i odvojena krila. Od ukupno 13 viših etaža u toj grupi, 11 ima osnovu različitu od prizemlja. [Geometrijska provera](wings27.test.cjs) poredi njihove ivice s horizontalnim presecima spoljašnjih modela. [Provera enterijera](roomShell27.test.cjs) obuhvata svih 19 delova tih etaža. Ispod svake od 173 svetiljke pronađen je pod. Kroz svih 257 otvora prošao je probni zrak i u 3D prikazu i u proračunu prepreka.

### Šta potvrđuju testovi

U [testu obilaska](roomTour27.test.cjs) za svaku od 9 218 zgrada pronađena je fasada koja se može izabrati. Na svih 11 913 stanica provereni su početni položaj i kretanje. U **57 485 proba** igrač je prošao kroz vrata po liniji dužine 92 cm. To su lokalne provere. Test ne prati jednu neprekidnu putanju od ulice do svake prostorije. Spratovi i zasebna krila biraju se komandom.

U režimu **Disaster** [isti raspored](src/roomShell27.js) prilagođava se oštećenju zida. U zasebnoj probi na svakoj zgradi otvor je postavljen na sredinu najduže strane prizemlja, na visinu od 1,5 m. Proveren je 3D model svih 9 219 zatvorenih objekata. Svih 37 845 unutrašnjih vrata prizemlja imalo je slobodan prolaz u rasporedu pre i posle tog kontakta.

U detaljnom prikazu svakog od 9 218 prizemlja sa zamišljenim enterijerom ostala je vidljiva bar jedna grupa predmeta. U 866 šupa i dva lokala preostala je samo zidna oprema. Koji će predmeti ostati zavisi od položaja otvora i kasnijih oštećenja.

## Kako ponoviti proveru

Za pogled na izabranu ulicu dodaj odgovarajući nastavak adresi igre i ponovo učitaj stranicu.

| Prizor | Nastavak adrese |
| --- | --- |
| Kriva čaršija | `#kadar=14` |
| Vračarska, objekat 397685200 | `#kadar=15&metar=355.633,656.084,216.7628` |
| Homoljska, pogled uzbrdo | `#kadar=92&metar=2111.657,-2178.419,97.825` |
| Fruškogorska, pogled nizbrdo | `#kadar=109&metar=2276.63,-1406.456,207.4049` |

Iz korena projekta sa instaliranim zavisnostima možeš proveriti teren, ulice, mostove, popločanje, vodove, zelenilo i spoljne modele.

```sh
node --test --test-concurrency=2 terrain27.test.cjs streets27.test.cjs carsija27.test.cjs mara27.test.cjs morava27.test.cjs wires27.test.cjs wings27.test.cjs pruning27.test.cjs finish27.test.cjs
```

Za brzu proveru enterijera pokreni `node --test roomTour27.test.cjs roomShell27.test.cjs`. Potpuna provera uključuje sve zgrade i spratove. U PowerShell-u je pokreću sledeće komande.

```powershell
$env:ALL_ROOMS27 = '1'
node --test --test-concurrency=1 roomTour27.test.cjs roomShell27.test.cjs
Remove-Item Env:ALL_ROOMS27
```

Testovi proveravaju podatke, trouglove modela i kretanje na procesoru. Za procenu prikaza i brzine na konkretnom uređaju potrebno je pokrenuti igru. Istorijska poređenja sa prethodnim izdanjima i planskim kotama izvedena su odvojeno od ovih testova.
