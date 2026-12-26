# Škraba & Tedy

Kreslená hra v štýle starej digihry „Ну, погоди!". Škraba púšťa Tedyho po štyroch šmýkačkách a pán Fazuľka ho chytá do koša.
Stačí otvoriť `index.html` (jeden súbor, bez internetu). Hrá sa na šírku.

- **Mobil:** štyri červené tlačidlá v rohoch
- **Počítač:** Q/A vľavo hore/dole, P/L vpravo hore/dole, šípky alebo numerická klávesnica 7/1/9/3, medzerník = pauza
- Chytený Tedy = 1 bod, spadnutý = krížik, tri krížiky = koniec. Keď vykúka pes, krížik je len polovičný. Pri 200 a každých 500 bodoch sa krížiky zmažú.
- **Hra A** používa naraz tri smery, **Hra B** všetky štyri a je rýchlejšia.

## Ikona na ploche
Na https://sobrudolph.github.io/skraba-tedy/ ťukni na **Na plochu** (iPhone: Safari → Zdieľať → Pridať na plochu, Android: Chrome → Inštalovať).
Hra sa z plochy otvorí na celú obrazovku, funguje aj bez internetu a po každej zmene na GitHube sa sama aktualizuje.

## Zostavenie
Postavy sú vystrihnuté z pôvodných kresieb v `kresby/`, okolie je dokreslené programom. Treba Python s `opencv-python`, `numpy` a `Pillow` (a písmo Comic Sans z Windows).

    python src/vystrihni.py
    python src/dokresli.py
    python src/smiech.py
    python src/ikona.py
    python src/zloz.py

Samotná hra je v `src/hra.js`, vzhľad stránky v `src/sablona.html`.
