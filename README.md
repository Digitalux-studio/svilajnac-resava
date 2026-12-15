# Svilajnac · Operacija Resava

**[Pokreni igru u pregledaču](https://svilajnac-resava.vercel.app/)**  ·  [Odmah za volan](https://svilajnac-resava.vercel.app/#voznja)

V21 je 3D igra za pregledač. Kreni u slobodnu vožnju kod Mare Resavkinje ili izaberi šetnju kroz Krivu čaršiju. Grad je u razmeri 1 prema 1. Deo fasada i dvorišta je procenjen.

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
- **M** ili dodir male mape bira sledeću zonu. U svojoj slobodnoj zoni sa aktivnim relejem peške biraj opremu brojevima **1–6** ili dugmetom **V**. Na raspolaganju su dva kratka i četiri duga izmišljena impulsna uređaja. **Klik**, **Q** ili **◉** pokreće impuls. Štit se obnavlja posle osam sekundi bez štete. Oštećenja auta ostaju do kraja meča.

Online režim je za prijatelje. [PeerJS Cloud](https://peerjs.com/peerserver.html) povezuje pregledače preko WebRTC-a. Igra koristi Google i Metered STUN za pronalaženje direktne veze. IP adresa može biti vidljiva drugom učesniku. Neke mreže sprečavaju povezivanje. Domaćin vodi meč u memoriji i treba da drži igru otvorenu, ekran uključen i vezu aktivnom. Pauza ne zaustavlja sat. Ako domaćin izađe, meč se završava. Rezultati se ne čuvaju na serveru. Za veću grupu biraj računar sa stabilnom odlaznom vezom kao domaćina.

Ako šalješ poziv sa telefona, vrati se u igru posle slanja i sačekaj da se u sobi pojavi nadimak gosta. Gost može i da nalepi celu pozivnicu u **Kod ili link**, pa izabere **Uđi u sobu**. Ako ostane u pregledaču aplikacije za poruke, probajte isti link u Chrome-u ili Safariju.

#### Opcioni TURN relej

Vercel funkcija `api/ice.js` preuzima podešavanja za [Metered Open Relay](https://www.metered.ca/tools/openrelay/). Za aktivaciju koristi produkcijske promenljive `METERED_DOMAIN` (samo ime domena sa završetkom `.metered.live`) i `METERED_TURN_API_KEY` (tajna vrednost za jednu TURN pristupnicu igre). Glavni ključ naloga nije potreban. Klijenti dobijaju samo WebRTC parametre za povezivanje. Relej može da troši mesečnu kvotu. Bez konfiguracije ili u slučaju prekida servisa igra pokušava direktno povezivanje.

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

Svaka izmena poslata na granu `main` pokreće Vercel. Kada se `npm run build` i objava foldera `public` uspešno završe, osveži [isti link za igru](https://svilajnac-resava.vercel.app/) na telefonu ili računaru.

## Sadržaj

- `src/` sadrži simulaciju, iscrtavanje, komande i interfejs.
- `assets/` sadrži materijale, modele, osvetljenje i slike.
- `data/` sadrži obrađene geografske podatke. `city.bin` je gzip JSON.
- `game.html` i `atlas.html` su šabloni koje objedinjuje `build.cjs`.

Pogledaj [izvore podataka i materijala](IZVORI.md) i [licence korišćenih biblioteka i resursa](THIRD_PARTY.txt).
