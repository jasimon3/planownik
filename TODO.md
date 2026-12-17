# Planownik: lista zadań

Wersja główna: 6.4 (17.12.2026), https://planownik.simon.vot.pl (pliki: index.html, app1.js, app2.js)
Wersja testowa: https://planownik.simon.vot.pl/test/ (osobne dane, klucz `planownik.v2-test2`; obecnie = 6.3). Na prośbę właściciela drobne zmiany mogą iść od razu do głównej.
Aplikacja Android (APK): pakiet `pl.vot.simon.planownik.twa`, zbudowana w PWABuilder. Klucz podpisu przechowuje właściciel (nie w repozytorium).
Synchronizacja: https://sync.simon.vot.pl/planownik_sync/sync.php (klucz tylko w pliku na serwerze i w aplikacjach)

## Hosting (cyber_Folks) – notatki

- Katalog domowy każdej subdomeny: `~/domains/simon.vot.pl/public_html/nazwa_subdomeny/`
- `planownik.simon.vot.pl` = rekord CNAME na `jasimon3.github.io.` (aplikacja na GitHub Pages) – nie zakładać takiej subdomeny w cyber_Folks.
- Serwery synchronizacji aplikacji: subdomena `sync.simon.vot.pl`, każda aplikacja we własnym folderze z własnym kluczem. Planownik: `~/domains/simon.vot.pl/public_html/sync/planownik_sync/sync.php`.
- Nowa subdomena potrzebuje własnego certyfikatu Let's Encrypt (certyfikat simon.vot.pl jej nie obejmuje).
- https://simon.vot.pl (domena główna) zwraca 404 dla wszystkich plików, http działa.

## Docelowo

- (brak – nowe pomysły najpierw w wersji testowej)

## Odrzucone

- Górne szafki METOD – na planie z góry nachodzą na dolne, więc nic nie wnoszą; miałyby sens dopiero w ewentualnym widoku 3D.
- Przycisk „+ Ściana” – zbędny przy rysowaniu palcem i wnękach (usunięty w 6.2).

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
- [x] 6.2: wnęki i wypusty przy ścianie (przeciąganie, zamiana na zwykłe ściany); elementy budowlane (ścianka działowa, słup, pion / szacht); pomiar ściany z oknem / drzwiami odcinkami z dalmierza
- [x] 6.2: link przywracania synchronizacji (#sync=…), okno synchronizacji po utracie danych przeglądarki
- [x] 6.3: wybór wielu mebli naraz (pola wyboru, liczba sztuk, wyszukiwarka); komody HEMNES 8 szuflad, LILLBERGET 3 i 6 szuflad; stoły bez przyciągania; krzesła o stałym rozmiarze (dłuższy stół = więcej krzeseł), biurko z krzesłem stałej wielkości

- [x] 6.4: komody w Salonie, szafka RTV, regał (książki z góry), szafka nocna, biurko z laptopem i lampką; łazienka (szafka z umywalką 120×40, umywalka, WC ze stelażem, bidet, kabina 80×80, wanny); okna 1–3 skrzydłowe z linią otwarcia i wnęką okienną; pomiar dalmierzem do zaznaczonego pola; odległości mebla do ścian; strefy otwierania mebli; lista mebli bez wyszukiwarki; sw v9 (zawsze najnowsze pliki); kolejne: krzesło, telewizor na meblu, własny mebel, kabina półokrągła, 1–2 komory/umywalki, wyszukiwarka mebli, globalna wnęka okienna 20 cm, edycja okna po stuknięciu, drzwi balkonowe, parapet, widok 3D (przycisk „3D”, w trybie pokoju od razu ten pokój; sofa L, krzesła przy stołach, wanna i kabina narożna, ściany zewnętrzne grubsze o wnękę okienną); 3D w aplikacji (okrojona biblioteka Three.js w częściach v3d/, budowane przez tools/build_v3d.py, zapamiętywane przez service worker; części 8 i 12 wgrane ręcznie 17.12.2026); detale 3D: książki na regale, szuflady i uchwyty, szczelina drzwi PAX, poduszki i kołdra, poduchy sofy, blat szafek kuchennych; fotel biurowy; krzesła wsunięte i odsunięte z kolizją; szafki narożne 128 (lewa/prawa) i 88×88 ze zlewem; palniki, piekarnik, zlewy i umywalki 1–2 w 3D; kolumna prysznicowa z wyborem ściany; front regału w 2D

## Gra „Wyścig RC” (osobny program)

Osobny plik HTML (plan mieszkania i klucz w środku – tylko u właściciela, NIE w repozytorium). Silnik 3D pobierany z planownik.simon.vot.pl (v3d.js + v3d/). Rekordy i duchy: `gra.php` obok `sync.php` (z kluczem, NIE w repozytorium). Wersja w Planowniku (Plik → Wyścig RC, katalog `gra/`) zostaje jak jest.

Zrobione (18.12.2026): 2 tory, 2 okrążenia, bramki na prawym pasie (tam i z powrotem osobno), buggy w skali ~1:24, kolory graczy (żółty, czerwony, zielony, niebieski), auto-drift przy szybkim skręcie + ręczny, pełne ściany i sufit za autem, kamera nie wchodzi w ściany, zapamiętane imiona, przejście do kuchni dodane w grze.

Do zrobienia:
- Kamera nisko (ok. 15 cm, tuż nad autkiem) jako trzeci widok
- POPRAWIĆ: wpisane imię nie pojawia się na liście wyboru imion (sprawdzić zapis gra.names przy Start, odczyt po pobraniu rekordów z serwera i pamięć pliku otwieranego z Pobranych na Androidzie)
- Ocenić na telefonie nowy model jazdy (drift po szerokim łuku, kontra kół, ślady opon) i ustawić domyślne wartości suwaków „Jazda…”
- Krzesła na cienkich nóżkach (3D i kolizje) – tor może przebiegać między nogami krzeseł i za krzesłem biurowym (sypialnia, drugi pokój)

## Pomysły do rozważenia

- Wpisywanie odległości mebla od ściany (odległości już się wyświetlają)
- Zaznaczanie i przesuwanie kilku mebli naraz
- Ostatnio używane meble na górze listy
- Krótki samouczek przy pierwszym uruchomieniu
- Drzwi bezpośrednio na ścianie wnęki (teraz: „Zamień na zwykłe ściany” i drzwi na nowej ścianie)
- Ponowne złączenie rozbitych ścian w wnękę (teraz tylko Cofnij)
- Spacer po mieszkaniu w 3D (joystick + rozglądanie się palcem)
