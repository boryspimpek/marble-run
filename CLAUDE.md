# Marble Run

Wyścig sześciu szklanych kulek po drewnianym torze – three.js + fizyka Rapier. Rozmowa po polsku, kod i napisy
po angielsku. Bez tekstu i muzyki, dźwięk = stukanie kulek. Cel: YouTube Short (kadr pionowy 1080×1920, < 1,5 min).
Użytkownikowi chodzi o REALISTYCZNE zachowanie kulek, grafika jest drugorzędna.

## Jak to działa
- Fizyka liczona RAZ: `npm run bake` (`tools/bake.mjs`, Rapier: 960 kroków/s, CCD, kulki 22 mm ze szkła, tarcie
  i odbicie wg materiałów `MAT`) → `src/race/data/race.json` (pozycje i obroty 120 kl./s, int16 base64, kolejność na mecie)
  + `public/race.mp3` (dźwięk syntetyzowany z kontaktów: szkło–szkło, szkło–drewno, kołki, lejek, toczenie; wymaga ffmpeg).
  Strona tylko odtwarza nagranie (`playback.js`), więc przewijanie, zrzuty i render dają ten sam wyścig.
  Fizyka i dźwięk są w `src/race/sim.js` (wspólne dla `bake.mjs` i strony). `npm run bake -- --track '{"startSlope":3}'`
  nadpisuje parametry `TRACK` z `track.js`.
- Fizyka jest chaotyczna: każda zmiana toru = inny wyścig, kulka może wylecieć. Po zmianie toru: `npm run bake`,
  przeczytać raport (kolejność, LOST), poprawiać, aż wszystkie dojadą.
- `src/race/track.js` – tor jako czyste dane (wspólny dla fizyki i obrazu): rynny „żółwiem” z kawałków (prosta / łuk,
  nachylenie i przechył wygładzane), przekrój U, kolizje = siatka trójkątów z `FIX_INTERNAL_EDGES`; kołki, lejek wirowy
  (`k` = jak długo kulki krążą), rura, bramka (`GATE`), odboje. Obecnie: bramka → zwężenie → 2 nawroty → plansza
  z kołkami → lejek → esy → meta (ok. 26 s – pierwszy fragment, reszta do zaprojektowania).
- `src/race/scene.js` – obraz (drewno z canvasu, plastikowy lejek, mosiężne kołki, stół, RoomEnvironment + słońce z cieniem).
- `src/race/autocam.js` – automatyczna kamera: patrzy na czołową grupę (postęp wzdłuż toru), od tyłu i z góry (w 9:16 tor
  idzie pionowo), nad lejkiem wyżej, omija zasłonięcia, na mecie stałe ujęcie ostatniej prostej. Funkcja t.
- `src/main.js` – strona: odtwarzacz (Spacja, ←/→ 2 s, Shift 0,1 s, Home, C – wolna kamera, H – sam obraz), ⚙ lil-gui
  (kamera, wygląd, tor – NIE zapisuje się; dobre wartości przepisać do kodu), `window.__stage.advanceTo(t)` dla narzędzi.
  ⚙ Track: suwaki parametrów `TRACK` + „re-run the race” – ta sama fizyka w Web Workerze (`bake.worker.js`, ok. 15 s),
  wynik identyczny z `npm run bake`; „copy values” daje JSON do `TRACK` albo do `--track`.

## Polecenia
- `npm run dev` – http://localhost:5173 (`?w=540` – mniejszy kadr, `?sound=0`, `?auto=0`).
- `npm run snap -- 2.6 9 25 [--w 540]` – zrzuty do `.snapshots/t<czas>.png`; po każdej zmianie obrazu obejrzeć.
- `npm run render [-- --w 1080 --fps 30 --from 0 --to 10]` – MP4 z dźwiękiem do `render/` (ffmpeg w PATH).
  Na Windows grafika przez kartę (ANGLE D3D11), gdzie indziej SwiftShader (wolno). Pierwszy raz: `npx playwright install chromium`.
- W kontenerze w chmurze: `CHROMIUM_PATH=/opt/pw-browsers/chromium` przed snap/render.
- Oszczędnie z tokenami: mało i małe zrzuty (`--w 360`), sklejać kilka w jedną siatkę.

## Konwencje
- Wszystko liczone z czasu t (nie z licznika klatek). Importy dodatków: `three/addons/...`.
- Najpierw sprawdzić zachowanie kulek (bake + raport), potem obraz.
