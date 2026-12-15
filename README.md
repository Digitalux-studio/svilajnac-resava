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
