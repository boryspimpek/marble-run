# Marble Run

Wyścig sześciu szklanych kulek po drewnianym torze – three.js + fizyka Rapier. Rozmowa po polsku, kod i napisy
po angielsku. Bez tekstu i muzyki, dźwięk = stukanie kulek. Cel: YouTube Short (kadr pionowy 1080×1920; czas może przekroczyć 1,5–2 min, ważniejsze, żeby kulki jechały wolno).
Użytkownikowi chodzi o REALISTYCZNE zachowanie kulek, grafika jest drugorzędna.

Przed projektowaniem nowego toru lub odcinka przeczytać `docs/zasady-trasy.md` (układ, spadki, boczne przeszkody, rytm, kamera).

## Jak to działa
- Fizyka liczona RAZ: `npm run bake` (`tools/bake.mjs`; symulacja `tools/sim.mjs`: Rapier, 960 kroków/s, CCD, kulki 22 mm
  ze szkła, materiały `MAT`; dźwięk `tools/audio.mjs` z kontaktów i odgłosów zabawek, wymaga ffmpeg) →
  `src/race/data/race.json` (kulki 120 kl./s, ruchome zabawki 60 kl./s, int16 base64, kolejność na mecie, `seed`)
  + `public/race.mp3`. Strona tylko odtwarza nagranie (`playback.js`): przewijanie, zrzuty i render dają ten sam wyścig.
- Fizyka jest chaotyczna: każda zmiana toru = inny wyścig. Po zmianie: `npm run bake -- --tries 27` (wiele prawdziwych
  wyścigów ze startem przesuniętym o ułamek mm, zostaje najciekawszy: wszyscy na mecie, zmiany lidera, ciasny finisz),
  przeczytać raport (LOST / STUCK z miejscem: odcinek/metr; czas w każdym odcinku).
- Tor = czyste dane, wspólne dla fizyki i obrazu: `geometry.js` (rynny „żółwiem” z kawałków, pozy `onRun`),
  `zones/*.js` (strefy), `course.js` (składa strefy, start, meta). Kawałki mają `tag` (kamera, światło, raport).
  Rzeczy na torze to obiekty `{ look, mat, pos, quat, shapes }` (układ: x do przodu, y w górę, z w prawo):
  `fixed` – nieruchome, `movers` – `pose(t)` (pociąg, bramka), `props` – prawdziwe ciała (pachołki) lub szlabany na
  zawiasie ze słabym silnikiem (`target(t)`), więc opadają na kulkę zamiast ją zgnieść. `sounds(T)` – odgłosy zabawek.
- SPADKI: wszędzie 1° (życzenie użytkownika: kulki nie mogą pędzić; mają ok. 0,3 m/s). Wyjątki: skocznia (12°, lądowanie 3°,
  potem 0,6 m pod górkę 3,5°; przerwa > 8,5 cm = nie dolatują), most linowy (śr. 3,5°), czarna dziura. Z konieczności trochę
  więcej: start 3° (30 cm, rozbieg na pachołki), pachołki 1,5/1,2°, polana 1,5°, spirala 1,5° i pętla planety 1,3° (tor musi
  zmieścić się sam pod sobą, ok. 4 cm na obrót).
- OPÓR TOCZENIA (`ROLLING` w `sim.mjs`, taki sam dla każdej kulki) daje stałą prędkość: 1° → ok. 0,33 m/s, 2° → ok. 0,8 m/s.
  Dotyk toru rozpoznawany po odległości (`contactDist`), bo silnik dla spokojnie toczącej się kulki zwraca siłę 0.
- Wolna kulka (1°) staje na byle czym: szczeliny desek tylko rysowane (`amp: 0`), przechyły zakrętów ≤ 2°, każdy styk torów
  równo lub o włos w dół (most linowy 1,5 mm niżej), kolejny tor nie węższy na początku niż poprzedni na końcu, przeszkody
  okrągłe i w ruchu (grzyby powoli się obracają, kłody zostawiają wolny pas przy płocie, młyn kręci się szybciej niż kulki).
- Wysokości są ciasne: blat biurka musi być ok. 20 cm nad torem przy kocu. Utratę wysokości bez spadku daje próg
  (wylot kłody → tor kosmiczny, 5 cm). Po zmianie długości/spadków sprawdzić `START_Y` (koniec mety ok. 0,2 m nad podłogą).
- Strefa 1 (wyścig): start → pachołki → nawrót z oponami → przejazd z pociągiem (kulki czekają na szlabanie) → bramki
  → skok nad autobusami → most.
- Strefa 2 (las): brama z książek → wahadłowe kłody (prawdziwe wahadła lekko popychane) → most linowy (łańcuch desek,
  `chains`; tor `ghost` = tylko linia dla postępu i kamery) → polana z grzybami → młyn → spirala (1¼ obrotu, r 25 cm) wokół domku na drzewie
  → wydrążona kłoda.
- Strefa 3 (kosmos, pod biurkiem za kocem w gwiazdy): otwór w kocu → pętla wokół planety → esy → dwa obracające się
  satelity (zawias z silnikiem, przepuszczają kulki po kolei) → czarna dziura (lejek `F`, `funnelSurface`; tor `V` =
  spirala-duch) → wyjazd na światło → meta na dywanie z trybunami (`view/finish.js`).
  `view/space.js` `mode(look)`: kiedy widać pokój, a kiedy samo niebo, i jak bardzo jest ciemno (światło, poświata).
  Niebo zależy tylko od kierunku patrzenia, więc przełączenia ścian nie widać. Tory z `space: true` mają własne światło
  i nie mają filarów.
- BEZ zwolnionego tempa (decyzja po uwagach użytkownika): wyglądało, jakby hamowała tylko pierwsza kulka, a reszta pędziła.
  Kulki zwalnia wyłącznie kształt toru i opór toczenia. `time.js` (oś filmu `toRace` / `toFilm`, wspólna dla strony i dźwięku)
  zostaje z pustą listą. `passes` w `race.json` = kiedy kolejne kulki wchodziły na dany `tag` (cięcia, światło stref).
- Dźwięk: stukanie na wierzchu, toczenie jako ciche tło (ok. −32 dB, pełna głośność przy 0,55 m/s – `target` w `audio.mjs`).
- Światło stref: `MOODS` w `scene.js` (poranek → ciepły las → kosmos → okno pokoju), zmiana wg `passes`.
- Finisz: zwężenie do jednego pasa i miękka ściana, więc kulki stają w kolejności; złote / srebrne / brązowe krawężniki
  i puchary, konfetti (`view/confetti.js`, wzór od t, dwa wystrzały: zwycięzca i ostatnia kulka), miś za trybunami.
  Pokój: `view/room.js`. Łuk z szachownicą stoi nad linią, bo kamera patrzy zza podium; ścianka na końcu jest niska, żeby nie zasłaniała zwycięzcy.
- `floorAt(x, z, y)`: pod biurkiem też jest tor, więc podawać y, inaczej filar liczy się od blatu i zasłania kadr.
- Ostateczny film: `render/marble-run-1080p60.mp4` (1080p, 60 kl./s, poza gitem). Ponowny render tylko na prośbę użytkownika.
- Rzeczy z `react: true` (grzyby) reagują na uderzenie: bake zapisuje `hits`, obraz używa `wobble(id, t)`.
  `railing: [od, do, wysokość?]` na torze = w obrazie niskie ściany (w lesie z poręczą; fizyka ma pełne), żeby było widać kulki.
- Styl: kreskówkowe zabawki (cel shading). `src/race/toon.js` – materiał z 3 stopniami światła i miejscami na wzory GLSL,
  paleta `PAL`, `ToyBuilder` (wiele części → jedna siatka, każda z własnym konturem). `src/race/post.js` – kontur
  (normalne / głębia / id obiektu), poświata, wygładzanie `ss`. `src/race/view/` – `marbles.js` (szklane kulki, wzór w środku
  przez załamanie promienia), `surfaces.js` (asfalt, deski, czarna dziura, podłoga – wzory liczone w shaderze, bez tekstur),
  `toys.js` (pachołki, klocki, drzewa, kredki). W shaderach krawędzie przez `aa()`; funkcja pod `aa` musi być ciągła
  (np. `abs(fract(x)-0.5)`, nie `fract(x)`), inaczej wychodzą kropkowane kreski.
- `src/race/scene.js` – składa obraz: rynny, filary z klocków, meble, światło (płaskie + słońce z cieniem); strefy rysują
  `view/<strefa>.js` (budowniczy na każdy `look`).
- KAMERA = montaż z cięciami (życzenie użytkownika: ujęcia ogólne, widać też kulki z tyłu i ich kłopoty na przeszkodach, dużo
  ujęć od przodu, gdy kulki jadą na widza; widz nie może się pogubić). `src/race/shots.js` – lista ujęć: miejsca względem toru
  (`at(tag, wzdłuż, w prawo, w górę)`), czasy względem wyścigu (`T(tag, k)` = kiedy k-ta kulka wjechała na odcinek, z `passes`
  w `race.json`), więc lista pasuje do każdego przejazdu. Film idzie zawsze do przodu wzdłuż toru. `src/race/autocam.js` –
  silnik: każde ujęcie liczone osobno (ostre cięcie, gładki ruch w środku), funkcja t. `hides(x, z, r, y)` – czy rzecz w tym
  miejscu zasłoniłaby kulki (las i zabawki na biurku same się rozstawiają według kamery). `inside: 1` = ujęcie w kosmosie.
  Ujęcie `dive`: szeroko z pokoju, potem kamera wlatuje przez otwór w kocu za kulkami.
  ŁĄCZENIE (życzenie użytkownika): przed cięciem widać już następny fragment toru, po cięciu jeszcze kawałek poprzedniego. Od łąki do
  otworu w kocu kamera stoi po jednej stronie, kulki jadą zawsze w prawo (łąka → młyn → ślimak → kłoda → spadek).
- Przed startem (`START.open`, 7,4 s) film pokazuje cały tor; pociąg, młyn i kłody naprawdę już się ruszają.
- Dźwięk słychać stamtąd, gdzie stoi kamera, więc po zmianie ujęć `npm run bake` (ten sam `seed` = ten sam wyścig).
- Wybór wyścigu (`score` w `sim.mjs`): zmiany lidera, ciasny finisz, zwarta stawka (więcej kulek w kadrze).
- `src/main.js` – strona: odtwarzacz (Spacja, ←/→ 2 s, Shift 0,1 s, ↑/↓ poprzednie / następne ujęcie, Home, C – wolna kamera, H – sam obraz), ⚙ lil-gui
  (wygląd – NIE zapisuje się; dobre wartości przepisać do kodu), `window.__stage.advanceTo(t)` dla narzędzi.

## Drugi tor: zima (`?course=winter`)
- Wybór toru: `src/race/pick.js` (`?course=winter` na stronie, `--course winter` lub `COURSE=winter` w narzędziach:
  `npm run bake -- --course winter --tries 27`, `npm run snap -- --course winter ...`, `npm run render -- --course winter`).
  Dane `src/race/data/winter.json`, dźwięk `public/winter.mp3`, film `render/marble-run-winter-1080p60.mp4`. Bez parametru = tor zabawek.
- Kod w `src/race/winter/` (`course.js`, `zones/`, `view/`, `shots.js`, `scene.js`); meta, pokój i konfetti wspólne z torem zabawek.
- Strefy: góra (budka startowa ze światłami, slalom 3° z flagami na sprężynie – `hinge.k`, rodzaj `spring` w `sim.mjs`,
  dwa nawroty, przejazd sań z reniferami jak pociąg, skocznia) → wioska (pole śnieżne 2° z kręcącymi się bałwankami w
  rzędach 3/2, przerwy ≥ 5 cm; lodowa jaskinia z dzwonkami na wolnym zawiasie tuż za ścianą – sięgają 6 mm w pas;
  spirala wokół choinki; prezenty) → lodowisko (lejek jak czarna dziura) → meta.
- Lekcje: przerwa 22–44 mm między przeszkodami klinuje dwie kulki; dzwonek/wahadło wiszące w pasie lub pchane silnikiem
  przytrzymuje wolną kulkę przy ścianie (STUCK). Wybrany wyścig: seed 9.

## Polecenia
- `VITE_COURSE=winter npm run build` – statyczna strona w `dist/` (względne ścieżki, tor też z `#winter` / `#toys`); tak powstał artefakt do oglądania w aplikacji Claude.
- `npm run dev` – http://localhost:5173 (`?w=540` – mniejszy kadr, `?sound=0`, `?auto=0`).
- `npm run snap -- 2.6 9 25 [--w 540] [--ss 2] [--grid]` – zrzuty do `.snapshots/t<czas>.png`, `--grid` skleja je w
  `.snapshots/grid.png`; po każdej zmianie obrazu obejrzeć. `-- --cuts [jump exit] --grid --cols 9` – każde ujęcie (lub podane) na
  początku, w środku i na końcu.
- `npm run render [-- --w 1080 --fps 30 --ss 2 --from 0 --to 10]` – MP4 z dźwiękiem do `render/` (ffmpeg w PATH).
  Na Windows grafika przez kartę (ANGLE D3D11), gdzie indziej SwiftShader (wolno). Pierwszy raz: `npx playwright install chromium`.
- W kontenerze w chmurze: `CHROMIUM_PATH=/opt/pw-browsers/chromium` przed snap/render.
- Oszczędnie z tokenami: mało i małe zrzuty (`--w 360 --grid`).

## Konwencje
- Wszystko liczone z czasu t (nie z licznika klatek). Importy dodatków: `three/addons/...`.
- Najpierw sprawdzić zachowanie kulek (bake + raport), potem obraz.
