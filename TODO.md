# Planownik: lista zadań

Wersja główna: 6.1 (16.12.2026), https://planownik.simon.vot.pl (pliki: index.html, app1.js, app2.js)
Wersja testowa: https://planownik.simon.vot.pl/test/ (osobne dane; obecnie taka sama jak główna, do kolejnych testów)
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).

## Hosting (cyber_Folks) – notatki

- Katalog domowy każdej subdomeny: `~/domains/simon.vot.pl/public_html/nazwa_subdomeny/`
- `planownik.simon.vot.pl` = rekord CNAME na `jasimon3.github.io.` (aplikacja na GitHub Pages) – nie zakładać takiej subdomeny w cyber_Folks.
- Serwery synchronizacji aplikacji: subdomena `sync.simon.vot.pl`, każda aplikacja we własnym folderze z własnym kluczem, np. `~/domains/simon.vot.pl/public_html/sync/planownik/sync.php` → https://sync.simon.vot.pl/planownik/sync.php
- https://simon.vot.pl (domena główna) zwraca 404 dla wszystkich plików, http działa.

## W toku

- [ ] **Uruchomić synchronizację na hostingu.** Subdomena sync.simon.vot.pl + certyfikat Let's Encrypt, `sync.php` w `public_html/sync/planownik/`, test https://sync.simon.vot.pl/planownik/sync.php, potem w aplikacji: Plik → Synchronizacja (ten adres + klucz) najpierw na komputerze, potem na telefonie.

## Docelowo

- [ ] **Wnęka / wypust** w wybranej ścianie.
- [ ] Meble: ewentualnie szafki górne METOD.

## Zrobione

- [x] Plan wielu pokoi, ściany, kąty, drzwi i okna, PDF
- [x] Dalmierz Bosch PLR 30 C (komputer i telefon, Web Serial)
- [x] Wiele projektów, plik danych na komputerze, grubość ścian, balkon / ogród
- [x] Wersja na telefon, instalacja z Chrome, jasny i ciemny motyw
- [x] Wersja APK (PWABuilder, podpisana) + `.well-known/assetlinks.json`
- [x] 5.5: zielona kropka dalmierza; nowe przyciąganie pokoi i ścian
- [x] 5.6: synchronizacja projektów w aplikacji + serwer `sync.php` (plik z kluczem NIE jest w repozytorium)
- [x] 6.1: rysowanie pokoi palcem; meble (łóżka 90/120/140/160, PAX 50/75/100 × 58/35, sofa, narożnik z szezlongiem L/P, fotel, stoliki, stoły z krzesłami, biurko z krzesłem, METOD 20–80, narożna 128×60, blat, zlew, płyta, zmywarki 60/45 w zabudowie i wolnostojące, pralka w zabudowie i wolnostojąca, lodówka); pasek mebla na planie (wymiary, obrót, duplikuj obok); zamykanie paneli gestem; zakładka Wymiary; jednorazowe przeniesienie projektów z wersji testowej
