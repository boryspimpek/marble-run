# Zasady dobrej trasy

Do projektowania następnych torów. Liczby pochodzą z gotowego filmu i z prób fizyki (kulki 22 mm, opór toczenia jak w `sim.mjs`).

## Układ
1. **Trasa zawraca i biegnie blisko siebie.** Prowadzący i ostatnia kulka są wtedy na sąsiednich odcinkach i mieszczą się w jednym
   pionowym kadrze. Bez przesady: najwyżej 3–4 odcinki obok siebie, potem zmiana miejsca.
2. **Nawroty jak tarasy albo jeden pod drugim, zależnie od spadku.** Metr toru obniża się o 1,7 cm przy 1° i o 5,2 cm przy 3°.
   Przy 1° odcinki muszą leżeć obok siebie, przy 3° po ok. 2 m toru jeden mieści się pod drugim.
3. **Widać następny cel.** Z każdej strefy widać wejście do kolejnej (jak otwór w kocu zza młyna).
4. **Krótkie tunele.** Kulki znikają najwyżej na 1–2 s, a wylot jest w tym samym ujęciu.

## Prędkość
5. **Kulki jadą spokojnie: średnio 0,3–0,4 m/s.** Pusty prosty tor daje 0,33 m/s przy 1°, 0,56 przy 2°, 0,74 przy 3°, 0,89 przy 4°
   (średnia z 2,7 m).
6. **Stromiej można tam, gdzie tor sam hamuje** (odbojniki, klapki) i gdzie większość kulek zostaje w kadrze. Bez tego 1°.
7. **Hamuje kształt toru, nigdy kod ani nagłe wzniesienie.** Każda kulka ma zwalniać tak samo, nie tylko pierwsza.

## Boczne przeszkody na prostych
Kulki mają odbijać się od boku do boku, a nie jechać w linii. Rozstawione na przemian z lewej i z prawej.
Próba: prosta 2,7 m, szerokość 14 cm, odstęp 30 cm, 4 przejazdy po 6 kulek na wariant; wszystkie dojechały.

| Spadek | Przeszkoda | Śr. prędkość | Rozciągnięcie stawki |
|---|---|---|---|
| 3° | brak | 0,74 m/s | 0,2 s |
| 3° | gumowe odbojniki, wystają 35 mm | 0,38 m/s | 5,5 s |
| 3° | gumowe odbojniki, wystają 50 mm | 0,24 m/s | 4,7 s |
| 3° | **sprężynujące klapki 70 mm, twardsze** | **0,35 m/s** | **1,7 s** |
| 2° | sprężynujące klapki 70 mm, miękkie | 0,29 m/s | 2,4 s |
| 1° | gumowe odbojniki, wystają 50 mm | 0,13 m/s | 13 s, kulki przystają |

8. **Najlepsze są sprężynujące klapki sięgające do połowy drogi**, na zawiasie przy ścianie, odchylone 40° z biegiem toru. Twardsza =
   nacisk 0,8 ciężaru kulki na koniec odgina ją o 45°, miękka = 0,4. Hamują prawie równo, więc stawka zostaje razem.
9. **Odbojniki tylko zaokrąglone i tylko od 2° w górę.** Środek łuku leży w ścianie lub za nią, żeby nie powstał kąt, w którym kulka
   staje. Łagodniejszy, dłuższy łuk (promień 8 cm zamiast 4) mniej rozciąga stawkę: 3,1 s zamiast 5,5 s.
10. **Po takim odcinku miejsce zbiórki** (zasada 12).

## Przeszkody i rytm
11. **Uczciwe przeszkody:** okrągłe, w ruchu, zawsze z wolną drogą. Zatrzymują na chwilę, nigdy na dobre.
12. **Zbieranie stawki** przed każdą dużą atrakcją: szlaban, bramka, winda. Kulki czekają na siebie, więc widać wszystkie.
13. **Na przemian szeroko i wąsko.** Szerokie miejsca mieszają kolejność, wąskie ją zamrażają. Ostatnie wyprzedzanie tuż przed metą.
14. **Rytm:** coś ciekawego co ok. 10 s, potem krótki oddech. Jedna główna atrakcja na strefę, najmocniejsza pod koniec.

## Kamera
15. **Przeszkodę projektuje się razem z ujęciem:** strona kamery ma niską ściankę, bez filarów i drzew na pierwszym planie.
16. **Ujęcia ogólne i cięcia** zamiast jazdy za pierwszą kulką. Ujęcie czeka na kulki z tyłu i pokazuje ich kłopoty.
17. **Łączenie:** przed cięciem widać już następny fragment toru, po cięciu jeszcze kawałek poprzedniego.
18. **Jeden kierunek jazdy w kolejnych ujęciach.** Na nawrocie oba odcinki są w jednym ujęciu, cięcie nie wypada na zakręcie.
19. **Część ujęć od przodu**, z kulkami jadącymi na widza, zwłaszcza przy wylotach z tuneli i na mecie.
20. **Na początku kilka widoków całej trasy**, zanim ruszy wyścig.

## Kolejność pracy
21. **Najpierw fizyka, potem wygląd.** W serii próbnych wyścigów (`npm run bake -- --tries 27`) prawie zawsze dojeżdżają wszystkie
    kulki (obecny tor: 64 z 72 wyścigów). Dopiero wtedy obraz i kamera.
