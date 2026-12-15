# Svilajnac · Operacija Resava

## Grad i teren

Osnova je izvedena baza **data/city.bin** u formatu gzip + UTF-8 JSON, dostupna pod [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Sadrži prilagođene podatke © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) preuzete preko Overpass-a. Vreme izvornog preseka je 12. decembar 2026. u 21:49:46 UTC. Granica je [relacija 6322162](https://www.openstreetmap.org/relation/6322162).

[Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) obezbeđuje dodatne otiske krovova izvedene iz snimaka. Korišćen je deo za Srbiju, ključ 120233112 iz [indeksa skupa](https://bfppub.blob.core.windows.net/%24web/2026-08-13/dataset-links.csv). Tekst [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/) je u THIRD_PARTY.txt. Prednost su dobili OSM obrisi. Preklapanja sa njima i otisci koji ulaze u puteve ili vodu su filtrirani.

Reljef je resamplovan i izglađen iz [Mapzen Terrain Tiles / Skadi N44E021](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N44/N44E021.hgt.gz). [Atribucije](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) su priložene u THIRD_PARTY.txt. SRTM data courtesy of the U.S. Geological Survey. Produced using Copernicus data and information funded by the European Union – EU-DEM layers. Triangulacija, nagibi obala i visinski pomaci su prilagođeni igri. Visine se ne mogu koristiti za merenja na terenu.

Osnova terena za V6 je [Global Ensemble Digital Terrain Model 30m (GEDTM30), v1.2.0](https://doi.org/10.5281/zenodo.18887460), Yufeng Ho i Tom Hengl, OpenGeoHub, 2026, pod licencom [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Upotrebljen je [izvorni sloj od približno 30 m](https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif) koji autori navode uz publikaciju. Obrada za igru obuhvata isecanje, projekciju, filtriranje, relativne kote, prilagođavanje javnih objekata i kompresiju. Sloj je procena visine tla na osnovu više izvora. Autori ga preporučuju za testiranje. Podaci u igri nisu namenjeni geodetskim merenjima.

Kartografski podaci © [OpenStreetMap doprinosioci](https://www.openstreetmap.org/copyright) pod [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Izvod iz adresnog registra potiče od [Republičkog geodetskog zavoda](https://data.gov.rs/sr/datasets/adresni-registar/), preko [projekta uvoza adresa Srbije](https://wiki.openstreetmap.org/wiki/Serbia/Projekti/Adresni_registar). Za izradu su korišćeni upiti Overpass od 13. decembra 2026. i geometrija karte od 12. decembra. Fotografije i imenici služe kao reference. Sadržaj tuđih stranica i fotografije se ne učitavaju u igri.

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
