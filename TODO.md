# Planownik: lista zadań

Aktualna wersja: 5.4 (15.12.2026), https://planownik.simon.vot.pl
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).

## Następna wersja

- [ ] **Zielona kropka przy połączonym dalmierzu** (przycisk „Dalmierz” na telefonie). Przyczyna: reguła `#bBt3 .dot{background:#b8c2da}` jest silniejsza niż `.bt.on .dot`, więc kropka zostaje szara. Poprawka: `#bBt3.on .dot{background:#3ddc84}`.
- [ ] **Lepsze przyklejanie pokoi na telefonie.** Próg przyciągania to 12 px ekranu, za mało dla palca. Na ekranach dotykowych zwiększyć do ok. 24–30 px, także przy rozciąganiu ścian.

## Docelowo

- [ ] **Rysowanie planu palcem**: szkic obrysu pokoju, który aplikacja prostuje do kątów prostych.
- [ ] **Gotowe kształty do przeciągania** na obszar roboczy (prostokąt, L, T, U, korytarz), żeby szybko ułożyć wstępny układ mieszkania.
- [ ] **Wnęka / wypust** w wybranej ścianie.
- [ ] **Meble**: szafy IKEA PAX, meble kuchenne IKEA METOD, stół z krzesłami itp.
- [ ] Synchronizacja projektów między telefonem a komputerem (np. przez Dysk Google).

## Zrobione

- [x] Plan wielu pokoi, ściany, kąty, drzwi i okna, PDF
- [x] Dalmierz Bosch PLR 30 C (komputer i telefon, Web Serial)
- [x] Wiele projektów, plik danych na komputerze, grubość ścian, balkon / ogród
- [x] Wersja na telefon, instalacja z Chrome, jasny i ciemny motyw
- [x] Wersja APK (PWABuilder, podpisana) + `.well-known/assetlinks.json`, otwiera się bez paska adresu, dalmierz działa
