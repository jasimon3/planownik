# Planownik: lista zadań

Wersja główna: 6.1 (16.12.2026), https://planownik.simon.vot.pl (pliki: index.html, app1.js, app2.js)
Wersja testowa: 6.2-test, https://planownik.simon.vot.pl/test/ (osobne dane, klucz `planownik.v2-test2`)
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).
Synchronizacja: https://sync.simon.vot.pl/planownik_sync/sync.php (klucz tylko w pliku na serwerze i w aplikacjach)

## Hosting (cyber_Folks) – notatki

- Katalog domowy każdej subdomeny: `~/domains/simon.vot.pl/public_html/nazwa_subdomeny/`
- `planownik.simon.vot.pl` = rekord CNAME na `jasimon3.github.io.` (aplikacja na GitHub Pages) – nie zakładać takiej subdomeny w cyber_Folks.
- Serwery synchronizacji aplikacji: subdomena `sync.simon.vot.pl`, każda aplikacja we własnym folderze z własnym kluczem. Planownik: `~/domains/simon.vot.pl/public_html/sync/planownik_sync/sync.php`.
- Nowa subdomena potrzebuje własnego certyfikatu Let's Encrypt (certyfikat simon.vot.pl jej nie obejmuje).
- https://simon.vot.pl (domena główna) zwraca 404 dla wszystkich plików, http działa.

## W testach (6.2-test)

- [ ] Wnęki i wypusty przypisane do ściany (od / szerokość / głębokość), przeciąganie na planie, „Zamień na zwykłe ściany”
- [ ] Usunięty przycisk „+ Ściana”
- [ ] Elementy budowlane w katalogu: ścianka działowa (grubość = ściany działowe), słup, pion / szacht
- [ ] Pomiar ściany z oknem / drzwiami odcinkami (A1 → okno → A2), dalmierz przechodzi sam dalej
- [ ] Po akceptacji: przenieść do wersji głównej (6.2)

## Odrzucone

- Górne szafki METOD – na planie z góry nachodzą na dolne, więc nic nie wnoszą; miałyby sens dopiero w ewentualnym widoku 3D.

## Zrobione

- [x] Plan wielu pokoi, ściany, kąty, drzwi i okna, PDF
- [x] Dalmierz Bosch PLR 30 C (komputer i telefon, Web Serial)
- [x] Wiele projektów, plik danych na komputerze, grubość ścian, balkon / ogród
- [x] Wersja na telefon, instalacja z Chrome, jasny i ciemny motyw
- [x] Wersja APK (PWABuilder, podpisana) + `.well-known/assetlinks.json`
- [x] 5.5: zielona kropka dalmierza; nowe przyciąganie pokoi i ścian
- [x] 5.6: synchronizacja projektów w aplikacji + serwer `sync.php` (plik z kluczem NIE jest w repozytorium)
- [x] 6.1: rysowanie pokoi palcem; meble; pasek mebla na planie (wymiary, obrót, duplikuj obok); zamykanie paneli gestem; zakładka Wymiary
- [x] Synchronizacja uruchomiona na sync.simon.vot.pl (16.12.2026); dokładniejsza diagnoza błędów połączenia
