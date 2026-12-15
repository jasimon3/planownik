# Planownik: publikacja i instalacja na telefonie

Repozytorium: https://github.com/jasimon3/planownik

| Plik | Do czego służy |
| --- | --- |
| `index.html`, `app.js` | aplikacja (ten sam kod co Planownik.html na komputerze) |
| `manifest.json` | nazwa i ikona aplikacji, potrzebne do instalacji |
| `sw.js` | praca bez internetu |
| `tools/make_icons.py` | rysuje ikony PNG podczas publikacji |
| `.github/workflows/pages.yml` | automatyczna publikacja po każdej zmianie |
| `CNAME` | adres planownik.simon.vot.pl |

## 1. Publikacja (jednorazowe ustawienie)

1. W repozytorium wejdź w **Settings → Pages**.
2. W **Build and deployment → Source** wybierz **GitHub Actions**.
3. Każda zmiana wrzucona do repozytorium publikuje się sama po około minucie (postęp widać w zakładce **Actions**).

## 2. Adres planownik.simon.vot.pl

Plik `CNAME` z tym adresem jest już w paczce.

1. W panelu hostingu, w strefie DNS domeny **simon.vot.pl** dodaj rekord: typ **CNAME**, nazwa **planownik**, wartość **TWOJ-LOGIN.github.io.** (z kropką na końcu, jeśli panel tego wymaga).
2. Na GitHubie w **Settings → Pages → Custom domain** wpisz `planownik.simon.vot.pl` i kliknij **Save**.
3. Gdy GitHub sprawdzi domenę (do kilkudziesięciu minut), zaznacz **Enforce HTTPS**. Bez https instalacja na telefonie nie zadziała.

## 3. Instalacja na telefonie z Androidem

1. Otwórz adres aplikacji w **Chrome**.
2. Menu ⋮ → **Zainstaluj aplikację** (albo **Dodaj do ekranu głównego**). Opcja „Zainstaluj aplikację” jest też w menu Plik samego Planownika.
3. Na ekranie głównym pojawi się ikona Planownika. Aplikacja otwiera się we własnym oknie i działa bez internetu.

## 4. Dalmierz Bosch PLR 30 C na telefonie

1. Zamknij MeasureOn i Floor Plan Creator, żeby nie zajmowały dalmierza.
2. Sparuj dalmierz w **Ustawienia → Połączone urządzenia → Sparuj nowe urządzenie**.
3. W Planowniku: **Pokoje → Połącz dalmierz** i wybierz dalmierz z listy.
4. Wymagany jest Chrome w wersji 138 lub nowszej (Ustawienia Chrome → Chrome — informacje).

## 5. Dane na telefonie

- Projekty zapisują się w samej aplikacji, na tym telefonie. Dane z telefonu i z komputera są osobne.
- Przenoszenie projektów między urządzeniami: **Plik → Zapisz kopię wszystkich projektów** na jednym, potem **Plik → Wczytaj kopię** na drugim. Wczytanie dodaje nowe projekty i aktualizuje starsze wersje, niczego nie kasuje.
- Na komputerze możesz dalej korzystać z pliku `Planownik.html` i pliku danych `planownik-dane.json` albo otwierać wersję z internetu (wtedy też da się ją zainstalować jako aplikację na komputerze).

## 6. Aktualizacje

Nowe wersje wrzuca Claude bezpośrednio do repozytorium; publikacja dzieje się sama. Telefon pobierze ją przy najbliższym otwarciu aplikacji z dostępem do internetu.

## Obsługa na telefonie

- Dolny pasek: **Pokoje** (lista, ustawienia projektu, dalmierz), **Plan**, **Edycja** (wymiary, drzwi i okna wybranego pokoju).
- Plan: przesuwanie jednym palcem, przybliżanie dwoma palcami.
- Podwójne stuknięcie pokoju otwiera go w widoku pomieszczenia.
- Ściany, drzwi i okna przeciąga się palcem tak jak myszką.
- PDF / Drukuj jest w menu **Plik**.
