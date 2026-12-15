# Planownik: lista zadań

Aktualna wersja: 5.6 (16.12.2026), https://planownik.simon.vot.pl
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).

## W toku

- [ ] **Uruchomić synchronizację na hostingu.** `sync.php` jest wgrany (public_html/planownik-sync/), ale https://simon.vot.pl zwraca 404 dla wszystkich plików (http działa). Do zrobienia: zgłoszenie do cyber_Folks (https ma korzystać z public_html) albo subdomena sync.simon.vot.pl z certyfikatem Let's Encrypt. Potem w aplikacji: Plik → Synchronizacja (adres + klucz) na komputerze i telefonie.

## Docelowo

- [ ] **Rysowanie planu palcem**: szkic obrysu pokoju, który aplikacja prostuje do kątów prostych.
- [ ] **Gotowe kształty do przeciągania** na obszar roboczy (prostokąt, L, T, U, korytarz), żeby szybko ułożyć wstępny układ mieszkania.
- [ ] **Wnęka / wypust** w wybranej ścianie.
- [ ] **Meble**: szafy IKEA PAX, meble kuchenne IKEA METOD, stół z krzesłami itp.

## Zrobione

- [x] Plan wielu pokoi, ściany, kąty, drzwi i okna, PDF
- [x] Dalmierz Bosch PLR 30 C (komputer i telefon, Web Serial)
- [x] Wiele projektów, plik danych na komputerze, grubość ścian, balkon / ogród
- [x] Wersja na telefon, instalacja z Chrome, jasny i ciemny motyw
- [x] Wersja APK (PWABuilder, podpisana) + `.well-known/assetlinks.json`, otwiera się bez paska adresu, dalmierz działa
- [x] 5.5: zielona kropka przy połączonym dalmierzu; nowe przyciąganie pokoi i ścian, mocniejsze przy dotyku
- [x] 5.6: synchronizacja projektów w aplikacji (Plik → Synchronizacja), serwer `sync.php` (scalanie po czasie zmiany, usunięcia, 30 kopii zapasowych). Plik `sync.php` z kluczem NIE jest w repozytorium.
