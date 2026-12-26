# Škraba & Tedy

Kreslená 3D naháňačka. Mačka Škraba ukradla pánovi Fazuľkovi medvedíka Tedyho a on ju naháňa po uliciach.

## Ako hrať

Otvor `index.html` v prehliadači. Internet netreba.

| Pohyb | Počítač | Mobil |
| --- | --- | --- |
| Uhnúť, na križovatke zabočiť | ← → | potiahnuť do strany |
| Skok | ↑ alebo medzerník | potiahnuť hore |
| Šmyk | ↓ | potiahnuť dolu |
| Zmena pohľadu (3D) | C | tlačidlo so šípkami vpravo hore |
| Prepnúť 2D a 3D | V | tlačidlo 2D / 3D vpravo hore |
| Pauza | P | tlačidlo vpravo hore |

Na obrazovke sú dole aj priesvitné tlačidlá pre palce: vľavo ← →, vpravo Skok a Šmyk.

### 2D plošinovka

Drž → alebo ← a pán Fazuľka beží. Dlhšie podržaný skok je vyšší. Dá sa skákať na balkóny, lešenie, debny, strechy áut aj ľuďom na hlavy, markíza odráža ako trampolína a škatule s fazuľkami sa rozbíjajú hlavou zdola. Jamy treba preskočiť, popod prádlo sa šmýka. Na plošine ↓ znamená zoskočiť nižšie. Životy, metre a fazuľky sa prepnutím nestratia.

Pán Fazuľka má 3 životy a rátajú sa metre bez pádu. Keď zoberie psa, beží chvíľu rýchlejšie a rozráža prekážky. Za plný ukazovateľ fazuliek sa preťahuje so Škrabou o Tedyho a môže získať život. Čím viac nahnevaných ľudí beží za ním, tým viac fazuliek dostáva.

## Úpravy

Zdrojový kód je v priečinku `src`. Súbor `index.html` sa z neho skladá takto (treba Node.js):

```
cd src
npm install
npm run postav
```
