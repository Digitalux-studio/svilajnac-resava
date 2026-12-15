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

### Otvori na telefonu

Skeniraj QR kod kamerom telefona. Prvo otvaranje preuzima oko 38 MB.

<img src="Svilajnac-QR.png" alt="QR kod za otvaranje igre Svilajnac u pregledaču" width="184">

## Lokalno pokretanje

Koristi Node.js 22 ili 24 i pregledač sa WebGL 2. Iz korena projekta pokreni

```sh
npm ci
npm run build
```

Otvori `public/index.html`. To je samostalna igra od oko 38 MB. Komanda `npm test` proverava da li je ceo JavaScript paket ispravno ugrađen, sintaksu, komande i oznake izvora.

## Automatska objava

Svaka izmena poslata na granu `main` pokreće Vercel. Kada se `npm run build` i objava foldera `public` uspešno završe, osveži [isti link za igru](https://svilajnac-resava.vercel.app/) na telefonu ili računaru.

## Sadržaj

- `src/` sadrži simulaciju, iscrtavanje, komande i interfejs.
- `assets/` sadrži materijale, modele, osvetljenje i slike.
- `data/` sadrži obrađene geografske podatke. `city.bin` je gzip JSON.
- `game.html` i `atlas.html` su šabloni koje objedinjuje `build.cjs`.

Pogledaj [izvore podataka i materijala](IZVORI.md) i [licence korišćenih biblioteka i resursa](THIRD_PARTY.txt).
