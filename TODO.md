# Planownik: lista zadań

Wersja stabilna: 5.6, https://planownik.simon.vot.pl
Wersja testowa: 6.0-test, https://planownik.simon.vot.pl/test/ (osobne dane: przy pierwszym otwarciu kopiuje projekty z wersji stabilnej; osobne ustawienia synchronizacji)
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).

## Do sprawdzenia (wersja testowa 6.0)

- [ ] Zamykanie paneli Pokoje / Edycja przeciągnięciem w dół za uchwyt (albo stuknięciem w uchwyt)
- [ ] Edycja: ściany zaraz pod nazwą, Duplikuj, Usuń; reszta poniżej
- [ ] Rysowanie: Całe mieszkanie → Rysuj → kilka szkiców → Zamień na pokoje (kąty proste, odstęp = grubość ściany, wyrównanie ścian zewnętrznych)
- [ ] Meble: dodawanie w Edycji (sekcja Meble), przesuwanie i obrót na planie (pasek: Obróć 90°, Gotowe; Usuń tylko w widoku pokoju), przyklejanie do ścian i innych mebli
- [ ] Po akceptacji: przenieść do wersji stabilnej

## W toku

- [ ] **Uruchomić synchronizację na hostingu.** `sync.php` jest wgrany (public_html/planownik-sync/), ale https://simon.vot.pl zwraca 404 dla wszystkich plików (http działa). Do zrobienia: zgłoszenie do cyber_Folks (https ma korzystać z public_html) albo subdomena sync.simon.vot.pl z certyfikatem Let's Encrypt.

## Docelowo

- [ ] **Wnęka / wypust** w wybranej ścianie.
- [ ] Meble: ewentualnie szafki górne METOD, wymiary i kolory frontów.

## Zrobione

- [x] Plan wielu pokoi, ściany, kąty, drzwi i okna, PDF
- [x] Dalmierz Bosch PLR 30 C (komputer i telefon, Web Serial)
- [x] Wiele projektów, plik danych na komputerze, grubość ścian, balkon / ogród
- [x] Wersja na telefon, instalacja z Chrome, jasny i ciemny motyw
- [x] Wersja APK (PWABuilder, podpisana) + `.well-known/assetlinks.json`
- [x] 5.5: zielona kropka dalmierza; nowe przyciąganie pokoi i ścian
- [x] 5.6: synchronizacja projektów w aplikacji + serwer `sync.php` (plik z kluczem NIE jest w repozytorium)
- [x] 6.0-test: rysowanie pokoi, meble (łóżka 90/120/130/160, PAX 50/75/100 × 58/35, sofa, narożnik z szezlongiem, fotel, stoliki, stoły z krzesłami, biurko z krzesłem, METOD 20–80, narożna 128×60, blat, zlew, płyta, zmywarka i pralka w zabudowie, pralka, lodówka), zamykanie paneli gestem
