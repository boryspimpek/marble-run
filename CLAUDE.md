# Marble Run

Wyścig sześciu szklanych kulek po drewnianym torze – three.js + fizyka Rapier. Rozmowa po polsku, kod i napisy
po angielsku. Bez tekstu i muzyki, dźwięk = stukanie kulek. Cel: YouTube Short (kadr pionowy 1080×1920; czas może przekroczyć 1,5–2 min, ważniejsze, żeby kulki jechały wolno).
Użytkownikowi chodzi o REALISTYCZNE zachowanie kulek, grafika jest drugorzędna.

Przed projektowaniem nowego toru lub odcinka przeczytać `docs/zasady-trasy.md` (układ, spadki, boczne przeszkody, rytm, kamera).

## Dziesięć filmów
`src/race/film.js` – wybór filmu: strona `?film=race`, narzędzia `-- --film race`; domyślny jest pierwszy na liście (`pirates`). Wspólne: fizyka,
silnik kamery, styl, kulki (`lineup.js`). Osobne: tor, ujęcia, scena, nagranie `data/<film>.json` (+ mały `data/<film>.js`, bo Vite nie
umie importu JSON z atrybutem w `import()`), dźwięk `public/<film>.mp3`.
- **`race`** – długi wyścig przez trzy strefy; opis poniżej („Jak to działa").
- **`night`** (`src/race/night/`) – nocny las, ok. 30 s całego filmu, ok. 6 m toru. `course.js`: start przy domku (bramka 3,4 s) → 6
  sprężynujących liści na 3° (rodzaj `flap` w `sim.mjs`: zawias ze sprężyną) → nawrót → rozwidlenie wokół karuzeli na pniu (kręci się,
  więc nikt pod nią nie staje) → most zwodzony (`movers`, opada OD kulek; `BRIDGE_AT` tak, żeby zdążyli prawie wszyscy) → dziupla
  wielkiego drzewa: 6 korzeni-półek, 5°, co ok. 5 cm → wylot między korzeniami → meta przy ognisku. Liście gęściej niż co 17 cm
  rozciągają stawkę do 5 s.
  `scene.js` – noc: słaby księżyc z cieniem + lampki (`lamp`, PointLight bez cieni), świecące rzeczy w budowniczym `g`; drzewo
  (`treeShell` w `toys.js`) budzi się, gdy opada most; muchomory przy torze mety zapalają się kolorem kulki, która przy nich stanęła.
  `shots.js` – od nawrotu do drzewa kulki jadą w lewo, kamera stoi przed lasem.
- **`candy`** (`src/race/candy/`) – zwariowana fabryka słodyczy na stole urodzinowym, w dzień, ok. 28 s. `course.js`: start (bramka `OPEN`
  4 s) → prawdziwa pętla (r 6,2 cm, za nią wielki donut) → lizakowe koło podnoszące kulki (`props`, silnik) → 8 schodków z ciastek →
  skok na galaretce → plansza pinballa (żelki + 4 kręcące się donuty) → paszcza potwora: zęby trzymają wszystkich do `BURP`, dlatego
  finisz jest zawsze ciasny → język → meta → miętówka (`MINT`) obraca się przy zwężeniu przed podium; bez niej dwie kulki klinują się
  obok siebie w co drugim wyścigu → świeczki zapalają się kolorem kulki. Tu spadki są większe niż 1° z konieczności (pętla, schodki, plansza).
  `monster.js` – potwór (oczy, beknięcie), `surfaces.js` – lukier, język, galaretka. Próby (`--tries`) liczą tu też 2,5 s po mecie.
- **`xmas`** (`src/race/xmas/`) – zimowe miasteczko pod choinką, zmierzch, ok. 26 s. `course.js`: start przy chatce → sanki (`movers`:
  `sled(t)` jedzie po `hill`, klapy `tailgate` / `nose`; hamują łagodnie, kulki opierają się o przód) → staw (`ice`, pary łyżwiarzy,
  bałwanki) → prezent: płyta zbiera wszystkich do `LID`, odchyla się i w `BOING` wyrzuca ich prostopadle do siebie → korytko → wielka
  śnieżka (`props`, lekka, prawdziwe ciało) goni ich i klinuje się w bramie węższej od niej → meta, bombka jak `MINT` → podium.
  Kto nie zdąży do prezentu przed `LID`, zostaje (ok. 15 z 27 prób w komplecie). `scene.js`: teren `groundAt` układa się sam pod torem
  (`bed`), więc nie ma filarów; po zmianie toru nic nie trzeba poprawiać.
- **`sand`** (`src/race/sand/`) – piaskownica w ogrodzie, słońce, ok. 25 s (jedyny film poza pokojem: trawnik, płot i niebo są w `scene.js`).
  `course.js`: start na zamku z piasku → kręty rowek → koparka (`movers` `scoop`: `GRAB` podnosi, obraca się, w `DUMP` wysypuje; ramię
  w obrazie liczone z położenia łyżki) → trzęsące się sito → krety (`mole`, wysuwają się i podrzucają kulki) → 40 klocków domina
  (`props`, prawdziwe ciała, każdy na własnym poziomym stopniu) obok toru; popycha je krab w `TIP`, ostatni pada na przycisk, brama otwiera
  się w `GATE`. `GATE` to czas ZMIERZONY – po zmianie klocków lub trasy sprawdzić, kiedy przewraca się ostatni. Próby: 25 z 27 w komplecie.
- **`cars`** (`src/race/cars/`) – miasteczko autek na dywanie z ulicami (pokój, dzień), ok. 31 s. `course.js`: start na dachu garażu → kubeł,
  który śmieciarka w `LIFT` podnosi i wysypuje na siebie → ulica: rondo (autobus, traktory, autka krążą) i obracająca się koparka → wóz
  strażacki trzyma wszystkich, w `LOWER` opuszcza drabinę → laweta: w `DRIVE` rusza, cofa do mety i w `UNLOAD` wysypuje kulki → pachołki →
  meta, koło samochodowe (jak `MINT`) → podium. Kto nie zdąży przed `LIFT` / `DRIVE`, zostaje (15 z 27 prób w komplecie).
  Obrót ruchomej rzeczy (`pose`) musi być ciągły w t: zmiana znaku kwaternionu to dla silnika nagły obrót, który wystrzeliwuje kulki.
- **Cztery filmy na wspólnym zestawie `src/race/kit/`** (`course.js`: `createKit`, `thrower` – taca wyrzucająca kulki, `hinged`, `track`;
  `scene.js`: `createStage` – światło, rynny, start, meta, widownia, rozrzucanie rzeczy; `shots.js`: `shotKit`, `ending`). Nowy film zaczynać
  od niego. Każdy ma `course.js`, `shots.js`, `scene.js`, `toys.js`. Dodatki toru (`extras`) nie mogą nadpisywać `at` (miejsce).
  - **`pirates`** – wanna z pianą, ok. 33 s: mydlana zjeżdżalnia → kołyszący się statek → armata strzela kulkami po jednej → ośmiornica →
    wir, ktoś wyciąga korek → rura → meta z kaczkami. 21 z 27 prób w komplecie.
  - **`dino`** – dolina dinozaurów, ok. 24 s: grzbiet diplodoka → paszcza T-reksa (`BITE`) → triceratops podrzuca (`TOSS`) → wąwóz z głazem
    (`ROCK.wait`) → wulkan (`ERUPT`) → lawa → gniazdo. 27 z 27.
  - **`kitchen`** – szalony kucharz, ok. 26 s: toster (`POP`) → ciasto, goni wałek → misa z mieszadłem (korek wypada w `DROP`) → spaghetti →
    patelnia (`FLIP`) → obrus i talerz. 26 z 27.
  - **`fair`** – wesołe miasteczko nocą, ok. 28 s: kolejka → diabelski młyn zabiera po dwie kulki (progi `sill1/2`, `BOARD`) → filiżanki →
    młot siłacza (`HIT`) → dom strachów → meta z fajerwerkami. 16 z 27. Ziemia leży na `Y0` = 0,17.
  Próg wysokości 6–7,5 mm wysuwany z podłogi dzieli stawkę bez ściskania kulek. Otwór lejka ≥ 57 mm (w mniejszym kulki tworzą łuk i stają).

## Jazda na sankach (osobna seria, bez kulek)
Widok z pierwszej osoby, czerwone rękawiczki, styl malowanej bajki (zimowy zmierzch). Etap 1 = szkic z klocków i podpisów. `src/sled/track.js` –
trasa jako lista odcinków; kształt i prędkość liczone razem z grawitacji (lot = prawdziwa parabola). `src/sled/scene.js` – obraz jako funkcja t,
spojrzenia w bok w `glances`; `app.js` + `sled.html` – strona (`npm run dev` → `/sled.html`). `node tools/sled.mjs [--snap 1 8 14]` – raport trasy,
strona w jednym pliku `.sled/index.html`, zrzuty `.snapshots/sled.png`. Nie używa bake, Rapiera ani osi czasu kamery.
Trasa zatwierdzona przez użytkownika. USTALONY WYGLĄD (etap 2, zaczyna się dopiero, gdy użytkownik wgra modele i tekstury):
- Bajkowe kształty i kolory z namacalną fakturą (jak animacja 3D). BEZ konturów i BEZ cel shadingu (`toon.js` / `post.js` są dla kulek).
- Stylizowane tekstury (Freestylized, 1K–2K: kolor, normal, height, roughness): lód z pęknięciami, śnieg, deski, kora. Lód i kora drzewa = parallax
  (blisko sanek, dalej przejście w normal map), reszta normal map. Tekstur Freestylized nie wrzucać do gita przed przeczytaniem licencji.
- Modele: las z Quaternius Stylized Nature MegaKit, drobiazgi z Kenney Holiday Kit (oba CC0); postacie w kodzie, wielkie drzewo na końcu.
- Spójność: jeden wspólny shader dla wszystkiego (miękkie przejście w cień, cienie niebieskofioletowe, światła ciepłe, jasna krawędź od nieba,
  jedna paleta, śnieg sam na górnych powierzchniach), potem na cały obraz mgła, poświata, korekcja kolorów, winieta, rozmycie ruchu.
- Kolejność: najpierw odcinek `drop` na gotowo (3–4 rundy poprawek), pokazać, dopiero potem reszta trasy, na końcu dźwięk.

## Kadrowanie ręczne (oś czasu)
Użytkownik sam ustawia kamerę na pasku pod obrazem: `src/editor.js` (przeciągnięcie obrazu = ustawianie kadru, K / dwuklik na osi = zapis
klatki, potem Glide / Hold + cut / Auto film). Klatki: `public/<film>.camera.json` (zapis od razu przez serwer dev, `vite.config.js`),
liczy je `src/race/camtrack.js`; `autocam.at` daje im pierwszeństwo przed `shots.js`, więc działają też w snap, render i dźwięku.
NIE nadpisywać ani nie kasować tego pliku – to praca użytkownika. Las rozstawia się (`hides`) tylko według automatycznych ujęć, żeby
drzewa nie skakały podczas kadrowania. Po skończonym kadrowaniu `npm run bake` (dźwięk słychać od kamery), potem render.
Klatki mają stałe czasy: po zmianie toru lub `seed` trzeba je ustawić od nowa.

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
- `src/main.js` – strona: odtwarzacz (Spacja, ←/→ 2 s, Shift 0,1 s, ↑/↓ poprzednie / następne ujęcie lub klatka, Home, K – zapis kadru, Delete, Ctrl+Z, Esc – koniec kadrowania, C – wolna kamera, H – sam obraz), ⚙ lil-gui
  (wygląd – NIE zapisuje się; dobre wartości przepisać do kodu), `window.__stage.advanceTo(t)` dla narzędzi.

## Polecenia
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
