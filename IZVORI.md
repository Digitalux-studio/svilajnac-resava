# Svilajnac · Operacija Resava

Ovaj dokument navodi izvore podataka, autore i licence. [Grad u V28](GRAD27.md) opisuje mere, obuhvat modela, postupak provere i poznata odstupanja.

## Karta, zgrade i adrese

[Ulazi](data/entrances28.bin) i [stepeništa](data/stairs28.bin) su izvedeni podaci pod istom licencom ODbL 1.0 kao osnove iz baze grada. Položaje stvaraju [proračun ulaza](makeEntrances28.cjs) i [proračun stepenica](makeStairs28.cjs) za kretanje kroz izmišljene prostorije. [Položaji okana](data/windows28.bin) nastaju iz geometrije prozora u igri. [Redosled za mrežnu partiju](data/paneOffsets28.bin) određuje [generator](makePaneOffsets28.cjs) iz gotovih modela. [Prohodnost prostorija](data/roomAccess28.json) uključuje korekcije za vrata i podeste. Sličice [stepenica](assets/sprat28.webp) i [ulaza](assets/ulaz28.webp) su kadrovi iz igre.

[Izvedena baza grada](data/city.bin) je JSON u kodiranju UTF-8, kompresovan pomoću gzip-a. Dostupna je pod licencom [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Sadrži prilagođene podatke © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) preuzete kroz [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API). Presek je od 12. decembra 2026. u 21 h 49 min 46 s UTC. Granica je [relacija 6322162](https://www.openstreetmap.org/relation/6322162).

Dodatni obrisi krovova potiču iz skupa [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), deo za Srbiju sa ključem `120233112` iz [indeksa skupa](https://bfppub.blob.core.windows.net/%24web/2026-08-13/dataset-links.csv). Prednost imaju obrisi iz OpenStreetMap-a. Prilikom obrade odbačeni su preklopljeni obrisi i oni koji ulaze u puteve ili vodu. Tekst licence [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/) priložen je u [THIRD_PARTY.txt](THIRD_PARTY.txt).

Podaci o adresama potiču iz [Adresnog registra Republičkog geodetskog zavoda](https://data.gov.rs/sr/datasets/adresni-registar/) preko [projekta uvoza adresa u OpenStreetMap](https://wiki.openstreetmap.org/wiki/Serbia/Projekti/Adresni_registar). Za izvod su korišćeni upiti Overpass od 13. decembra 2026. i geometrija karte od 12. decembra. Za podatke iz OpenStreetMap-a važi [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Reljef

[Visinska mreža V27](data/relief.bin) izvedena je iz skupa [Global Ensemble Digital Terrain Model 30m, GEDTM30 v1.2.0](https://doi.org/10.5281/zenodo.18887460), Yufeng Ho i Tom Hengl, OpenGeoHub, 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Korišćen je [sloj procenjene visine tla za period 2006–2015](https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif). Obrada obuhvata isecanje, promenu projekcije, filtriranje, uzorkovanje na 16 m, prilagođavanje nagiba ulicama i temeljima, prevođenje u relativne visine i kompresiju. Autori skupa ovo izdanje preporučuju za testiranje.

[Mapzen Terrain Tiles / Skadi N44E021](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N44/N44E021.hgt.gz) korišćen je za ranije modele reljefa i proveru smera nagiba u V27. [Atribucije izvora](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) priložene su u [THIRD_PARTY.txt](THIRD_PARTY.txt).

SRTM data courtesy of the U.S. Geological Survey. Produced using Copernicus data and information funded by the European Union – EU-DEM layers.

Kontrolne kote su iz [izmena Plana generalne regulacije za naselje Svilajnac](https://svilajnac.rs/e-dokumenti/prva-izmena-i-dopuna-plana-generalne-regulacije-za-naselje-svilajnac), sa listova [4A](https://svilajnac.rs/files/4A.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf), [4B](https://svilajnac.rs/files/4B.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf) i [4V](https://svilajnac.rs/files/4V.%20Saobracajno%20resenje%20sa%20regulacijom%20i%20nivelacijom.pdf). Korišćene su za poređenje. Visine u igri nisu pogodne za geodetska merenja.

## Most i gradski detalji

Za [stari most na Velikoj Moravi](src/morava27.js) položaj je izveden iz OSM geometrije [puta 146454581](https://www.openstreetmap.org/way/146454581) i [koloseka 256921571](https://www.openstreetmap.org/way/256921571). Tip rešetke i redosled raspona potiču iz dokumentacije za sanaciju mosta ID01283 iz februara 2024. godine. Ministarstvo zaštite životne sredine objavilo je [tehnički opis](https://www.ekologija.gov.rs/sites/default/files/inline-files/Zahtev%20za%20odlu%C4%8Divanje%20PU%C5%BDS%20Svilajnac.pdf#page=38) i [crtež postojećeg stanja](https://www.ekologija.gov.rs/sites/default/files/inline-files/Zahtev%20za%20odlu%C4%8Divanje%20PU%C5%BDS%20Svilajnac.pdf#page=49). Konstrukcija u igri izrađena je programski. Izgled portala, boje i detalji ograda su procene.

Uređenje Krive čaršije oslanja se na [prikaz obnove opštine Svilajnac](https://svilajnac.rs/svilajnac/info/REKONSTRUISANA-KRIVA-%C4%8CA%C5%A0RIJA), [ACO prikaz prve faze](https://www.aco.rs/reference/kriva-carsija-svilajnac) i [pregled radova 2023.](https://www.aco.rs/o-nama/retrospektiva/2023). Za izgled trgova korišćeni su i [lokalna pešačka tura](https://dozivisvilajnac.rs/tours/walk-tour) i [fotografija spomenika Mari Resavkinji](https://commons.wikimedia.org/wiki/File:Mara_Resavkinja_monument,_Svilajnac_1.JPG).

[Istorijska karta Svilajnca iz 1893. godine](https://digitalna.nb.rs/view/URN%3ANB%3ARS%3ASD_1108D3E562D8EDDCC3C28C471A6AD4C2?virtuelne=NBS%2FKarte%2Fsrbija) iz fonda Narodne biblioteke Srbije poslužila je za orijentaciju na istočnim obroncima. Ručni pregled [trga u Google Street View-u](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=44.2345084,21.1965262&heading=22) pomogao je u proceni rasporeda mobilijara i zelenila. Fotografije, panorame i tehnički crteži korišćeni su kao vizuelne reference. Igra ih ne uključuje u svoje modele.

## Enterijeri, materijali zgrada i efekti

Rasporedi [prostorija](src/floorPlan27.js), [krila zgrada](src/wings27.js), [nameštaja](src/roomProps27.js) i [rasvete](src/roomDecor27.js) izrađeni su za igru. Osnovu čine poligoni iz karte i spoljašnji modeli zgrada. Rasporedi ne potiču iz snimaka privatnih prostorija ili građevinskih planova njihovih vlasnika.

Iz postojećih modela igre izvedeni su [visinski profili spratova](data/storeys27.bin) i [tabela boja fasada i vrsta krovova](data/finish27.bin). [Provera tabela](finish27.test.cjs) poredi podatke sa geometrijom i materijalima u generatorima zgrada.

Teksture dima i drobljenog materijala u `data/flow27.bin` i `data/chips27.bin` nastaju pomoću [skripte za izradu tekstura](src/bake27.py). Zvukovi urušavanja, lomljenja kamena i metala sintetizuju se u [modulu za zvuk](src/collapseAudio27.js).

## Likovi

Projekat koristi [osnovnu mrežu i oblike MakeHuman](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data), [težine skeleta](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/rigs/default_weights.mhw) i [zvanični sistemski paket sa odećom, kosom, kožom, obrvama, trepavicama i očima](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). Autori obuhvataju Manuel Bastioni, Data Collection AB, Joel Palmius, Jonas Hauquier i MakeHuman Community. [Objašnjenje licence resursa](https://static.makehumancommunity.org/mpfb/faq/build_other_chargen.html) i [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Materijali i osvetljenje

Prerađeni materijali i neba sa [Poly Haven](https://polyhaven.com/license) koriste CC0. U ovom izdanju nalaze se prilagođene teksture i smanjene mape osvetljenja.

- Jenelle van Heerden i Sergej Majboroda • [asphalt_04](https://polyhaven.com/a/asphalt_04)
- Charlotte Baglioni • [grass_ground](https://polyhaven.com/a/grass_ground), [brick_pavement_03](https://polyhaven.com/a/brick_pavement_03), [concrete_pavement_02](https://polyhaven.com/a/concrete_pavement_02)
- Rob Tuytel • [brown_mud_02](https://polyhaven.com/a/brown_mud_02), [white_plaster_rough_01](https://polyhaven.com/a/white_plaster_rough_01), [tree_bark_03](https://polyhaven.com/a/tree_bark_03)
- Stephan Seeliger • [roof_tiles](https://polyhaven.com/a/roof_tiles)
- Rico Cilliers • [tree_small_02](https://polyhaven.com/a/tree_small_02)
- Rico Cilliers i Rob Tuytel • [fir_tree_01](https://polyhaven.com/a/fir_tree_01), [grass_medium_01](https://polyhaven.com/a/grass_medium_01)
- Greg Zaal i Jarod Guest • [kloofendal_38d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky), [qwantani_late_afternoon_puresky](https://polyhaven.com/a/qwantani_late_afternoon_puresky), [qwantani_dusk_2_puresky](https://polyhaven.com/a/qwantani_dusk_2_puresky)

Licence biblioteka Three.js, Rapier, fflate i fontova IBM Plex Mono, Barlow i Barlow Condensed nalaze se u THIRD_PARTY.txt.

## Dodatni sloj vegetacije na obodu grada

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium

Zanaga D., Van De Kerchove R., Daems D. i saradnici (2022). [ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Izvor i opis proizvoda • [ESA WorldCover](https://esa-worldcover.org/en/data-access).

- [Kategorije zemljišta, N42E021](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N42E021_Map.tif)
- [Sentinel-2 godišnji kompozit NDVI, N44E021](https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/ndvi/2021/N44/ESA_WorldCover_10m_2021_v200_N44E021_NDVI.tif)

Za mapu su korišćeni izrezi, preslikani na lokalnu mrežu 1104 × 880. Godišnja medijana vegetacijskog indeksa je kvantizovana za nijansiranje terena. Klasifikacija pokrivača je iskorišćena za približan raspored drveća i šiblja izvan užeg centra. Fajl data/land.bin sadrži ova dva transformisana sloja pod CC BY 4.0. Fajl data/groves.bin čuva izvedene pozicije prilagođene putevima i objektima na karti, uz istu atribuciju i uslove baze grada. Pokrivenost iz 2021. može odstupati od današnjeg stanja.
