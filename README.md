# Svilajnac · Operacija Resava

**[Pokreni igru u pregledaču](https://svilajnac-resava.vercel.app/)**  ·  [Odmah za volan](https://svilajnac-resava.vercel.app/#voznja)

V26 je 3D igra za pregledač. Instaliraj je sa sajta ili igraj iz pregledača. Grad je u razmeri 1 prema 1. Deo fasada i dvorišta je procenjen.

### Tuđi dug

Otvaraš poruku brata koji je nestao. Deset etapa vodi do izbora između dva završetka. Pritisni **Y** za radnju ili otvori **Telefon** tasterom **C**. Na telefonu biraš zadatak, kuću ili prodavnicu odeće. Peške priđi odredištu i upotrebi **Y**. U kući ostavljaš novac u šteku i oblačiš kupljenu garderobu. Ulični sukobi sa odraslim prolaznicima privlače policiju.

Napredak se čuva lokalno na uređaju po završetku etape i pri izlasku. Ručno čuvanje je u telefonu. Ako promeniš uređaj ili obrišeš podatke sajta, ta pozicija ti neće biti dostupna. Nastavljaš peške blizu poslednje sačuvane pozicije.

## Kako se igra

Na telefonu okreni ekran vodoravno.

- **Peške** pomeraj desnu palicu u smeru kretanja. Kamera prati tvoj smer. Za slobodan pogled prevuci prstom preko praznog dela ekrana.
- **U kolima** pomeri desnu palicu nagore za gas, levo ili desno za skretanje. Ukoso istovremeno ubrzavaš i skrećeš. Jačina gasa zavisi od otklona palice.
- **Koči** je levo i ima prednost nad gasom. Za rikverc pusti kočnicu i povuci palicu nadole. Auto prvo stane, pa krene unazad.

Na računaru koristi WASD, miš za pogled, F za auto, B za kameru, razmak za ručnu kočnicu ili skok i M za mapu. Esc otvara pauzu.

U podešavanjima uključi brojač FPS-a. Za poređenje računara izaberi **Full HD** i **Maksimum**, pa ponovi istu vožnju po suvom i nakon kiše. **Filmski** uključuje dodatne efekte. **Mirni FHD** zadržava rezoluciju i postavlja početnu granicu od 30 FPS.

### Disaster · Minut do ponoći

[Otvori lobi](https://svilajnac-resava.vercel.app/#soba=), unesi nadimak, izaberi trajanje i klikni **Napravi sobu**. Kopiraj link prijateljima ili im pošalji osam znakova koda. Izaberite tim pre nego što domaćin pokrene partiju. Novi gosti mogu ući do početka meča. Za stara tri talasa izaberi **Igraj sam**.

U virtuelnom gradu svi satovi stali su na 23.59. Policija vraća zajednički gradski signal, a Gerila želi svoj radio. Svaka strana ima 15 mesta i još 10 dronova. Botovi popunjavaju slobodna mesta i menjaju igrače koji odu. Posle isključenja povratak traje 20 sekundi.

- **Prvi prenos** traje do 15 minuta. Na početku timovi imaju po tri zone. **Cela frekvencija** traje do 30 minuta, sa po šest zona.
- Stani u krug da ga povežeš. Protivnik u krugu zaustavlja preuzimanje. Isključen relej ubrzava preuzimanje do popravke. Prvi tim koji kontroliše sve zone pobeđuje. Na isteku odlučuju zone, zatim timska isključenja. Ako su oba rezultata jednaka, meč je nerešen.
- **M** ili dodir male mape bira sledeću zonu. U svojoj slobodnoj zoni sa aktivnim relejem peške biraj jednu od šest vrsta opreme brojevima **1–6** ili dugmetom **V**. Dodir na mobilnom koristi pomoć pri ciljanju.
- Paviljon, spomenik i automobil kod svake od 12 zona su privremeni objekti u režimu Disaster. Igrači dele njihovo stanje oštećenja. Kad se objekat sruši, prolaz se otvara. Nova partija obnavlja sve objekte. Originalni objekti grada ostaju sačuvani.

**Javni server** je početni izbor na [glavnoj adresi igre](https://svilajnac-resava.vercel.app/#soba=). Svaki uređaj ostvaruje sopstvenu šifrovanu WebSocket vezu sa serverom u Frankfurtu. Igrači mogu biti na različitim mrežama. Kod počinje brojem **1**. Otvaranje linka ili unos koda bira vrstu veze. QR kod nastaje u samoj igri.

Server računa partiju i kad domaćin meča izađe. Pre početka meča izlazak domaćina zatvara sobu. Mesto posle gubitka veze ostaje rezervisano do 25 sekundi. Vrati se u isti prozor, bez osvežavanja. Koristi nadimak i podeli kod samo sa saigračima. Podaci o učesnicima i toku meča ostaju u memoriji servera do kraja partije ili ponovnog pokretanja servera.

Server prima do četiri sobe po 30 igrača. To je ograničenje prijema, a brzina igre zavisi od opterećenja. [Render Free](https://render.com/docs/free) može uspavati servis posle 15 minuta neaktivnosti. U tom slučaju prvo povezivanje može trajati oko minut. Sačekaj u lobiju. Ako je javni server zauzet, izaberi **Direktno P2P** ili preuzmi mini-server.

**Direktno P2P** koristi [PeerJS Cloud](https://peerjs.com/peerserver.html) za spajanje pregledača i Google i Cloudflare STUN za pronalaženje direktne veze. IP adresa može biti vidljiva drugom učesniku. Neke mreže sprečavaju povezivanje. Domaćin vodi meč u memoriji i treba da drži igru otvorenu, ekran uključen i vezu aktivnom. Pauza ne zaustavlja sat. Ako domaćin izađe, meč se završava.

Ako šalješ poziv sa telefona, vrati se u igru posle slanja i sačekaj da se u sobi pojavi nadimak gosta. Gost može i da nalepi celu pozivnicu u **Kod ili link**, pa izabere **Uđi u sobu**. Ako ostane u pregledaču aplikacije za poruke, probajte isti link u Chrome-u ili Safariju.

U novijim pregledačima na HTTPS-u igra čuva mesto pri kratkom prekidu P2P veze do 24 sekunde. Vrati se u isti prozor. Zatvaranje ili osvežavanje stranice briše ključ za nastavak.

### Mini-server na računaru

Za telefone na istoj kućnoj mreži [preuzmi mini-server](https://svilajnac-resava.vercel.app/mini-server.zip) i raspakuj ceo ZIP. Na Windowsu uz Node.js 22 ili 24 pokreni **Pokreni-server.cmd**. Na drugim sistemima u folderu paketa pokreni `node server.cjs 192.168.1.10` uz privatnu IPv4 adresu svog računara umesto primera. Bez adrese se pokreće samo za probu na istom računaru.

1. Otvori link iz prozora servera na računaru ili telefonu i izaberi **Napravi sobu**.
2. Prijatelji skeniraju **QR kod** iz sobe ili na istoj adresi servera unose osam znakova. Taj kod važi samo na tom serveru.
3. Sačekaj nadimke i izaberi **Pokreni partiju**. Ostavite računar uključen i prozor servera otvoren.

Jedan proces vodi jednu sobu, računa igru 20 puta u sekundi i šalje stanje 10 puta u sekundi. Server vodi i botove i dronove bez pokretanja 3D prikaza. Svi pregledači, uključujući domaćina, su klijenti. Posle prekida mesto je sačuvano do 25 sekundi u istom prozoru. Izlazak domaćina pre početka zatvara sobu. Tokom partije ostali mogu igrati i nakon njegovog izlaska. Gašenjem servera sa Ctrl+C stanje se briše.

Lokalni HTTP i WebSocket rade bez interneta i bez posrednika. Koristi ih samo na pouzdanoj mreži. Računar mora biti dostupan telefonima na odabranom portu (podrazumevano 4173). Program ne menja zaštitni zid niti postavke rutera. Za igru preko interneta dostupan je javni P2P lobi. Ako već imaš svoj javni HTTPS server, mini-server može raditi i iza obrnutog proksija sa podrškom za WSS. Prosledi isti Host, Origin i WebSocket nadogradnju na /match, postavi RESAVA_ORIGIN na svoj tačan HTTPS origin bez završne kose crte i pokreni `node server.cjs` samo na 127.0.0.1. Ne izlaži nešifrovani lokalni port internetu.

Paket se gradi komandom `npm run build` u `public/mini-server.zip`. ZIP se preuzima samo na zahtev. Nije u PWA kešu. Uz igru i izvršni JS sadrži uputstvo i licence.

### Instalacija na telefonu

Skeniraj QR kod ili otvori [igru](https://svilajnac-resava.vercel.app/) u pregledaču. Sačekaj da se prvi put učita preko interneta.

- **Android** — Dodirni žuto dugme za instalaciju u vrhu menija. Ako ga pregledač ne ponudi, u Chrome meniju izaberi *Dodaj na početni ekran* pa *Instaliraj*.
- **iPhone** — U Safariju izaberi *Podeli* → *Dodaj na početni ekran*. Uključi *Otvori kao veb-aplikaciju* ako se pojavi.

Pokreni igru sa ikone. Igra traži vodoravni prikaz preko celog ekrana. Prikaz sistemskih traka zavisi od uređaja. Za veći FPS izaberi **Telefon** i **Maksimum**. Sačuvani izbor 30 ili 60 FPS ostaje na snazi dok ga ne promeniš.

Prvo otvaranje čuva grad, sve teksture i osvetljenja u pozadini. Posle uspešnog čuvanja možeš igrati i bez mreže. Ako telefon obriše podatke sajta, ponovi prvo otvaranje uz internet vezu. Za nove verzije otvori igru ponovo dok imaš internet.

<img src="Svilajnac-QR.png" alt="QR kod za otvaranje igre Svilajnac u pregledaču" width="184">

## Lokalno pokretanje

Koristi Node.js 22 ili 24 i pregledač sa WebGL 2. Iz korena projekta pokreni

```sh
npm ci
npm run build
```

Pokreni lokalni HTTP server iz foldera `public`, na primer pomoću `python -m http.server 8080 --bind 127.0.0.1 --directory public` iz korena projekta. Otvori [lokalnu igru](http://127.0.0.1:8080/). Za instalaciju na telefonu koristi javni HTTPS link iznad.

Za samostalni HTML koji se pokreće dvoklikom koristi `node build.cjs --standalone` i otvori `public/standalone.html`. To izdanje radi bez servera. Komanda `npm test` proverava veb izdanje, manifest, spisak fajlova za čuvanje, komande i oznake izvora.

## Automatska objava

Javni server je zaseban Node.js proces. Na Render Free koristi javni repozitorijum, `npm ci --no-fund --no-audit`, `node server/internet.cjs` i proveru `/healthz`. Jedna instanca služi sve sobe preko `/match`. Objavu novog serverskog koda proveri posebno u Renderu. Ponovno pokretanje zatvara aktivne partije. Za test na istom računaru koristi `node server/internet.cjs` bez promenljivih za javno slušanje.

Svaka izmena poslata na granu `main` pokreće Vercel. Kada se `npm run build` i objava foldera `public` uspešno završe, osveži [isti link za igru](https://svilajnac-resava.vercel.app/) na telefonu ili računaru.

## Sadržaj

- `src/` sadrži simulaciju, iscrtavanje, komande i interfejs.
- `assets/` sadrži materijale, modele, osvetljenje i slike.
- `data/` sadrži obrađene geografske podatke. `city.bin` je gzip JSON.
- `game.html` i `atlas.html` su šabloni koje objedinjuje `build.cjs`.

Pogledaj [izvore podataka i materijala](IZVORI.md) i [licence korišćenih biblioteka i resursa](THIRD_PARTY.txt).
