# Domowa biblioteczka

Katalog własnych książek na danych z Open Library. Wyszukujesz książkę, odkładasz ją na jedną z trzech półek (Do przeczytania, Czytam, Przeczytane), a po przeczytaniu oceniasz ją gwiazdkami, wpisujesz datę ukończenia i notatkę. Po wejściu na stronę od razu widać propozycje książek losowego autora.

Projekt końcowy PIU, temat 3. Autorki: Sonia i Gabi.

## Uruchomienie

1. Otwórz folder projektu w VS Code.
2. Kliknij prawym przyciskiem `index.html` → **Open with Live Server**.

Aplikacja nie działa po otwarciu pliku bezpośrednio (`file://`), bo używa modułów JavaScript.

Wersja online: https://s246580.github.io/domowa-biblioteczka/

## Technologie

Tylko HTML, CSS i JavaScript ze standardu. Bez frameworków, bibliotek, npm, bundlerów i preprocesorów.

## API

[Open Library](https://openlibrary.org/developers/api), bez klucza, z obsługą CORS:

- wyszukiwanie: `https://openlibrary.org/search.json?q=…&limit=12&fields=key,title,author_name,cover_i,first_publish_year`
- okładki: `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg` (oraz `-L.jpg` dla ekranów o wysokiej gęstości)

## Główny scenariusz

1. Wejdź na stronę: pojawiają się propozycje książek losowego polskiego autora.
2. Wyszukaj „wiedzmin” i dodaj książkę na półkę „Do przeczytania”.
3. W zakładce „Moje półki” przenieś ją na „Czytam”.
4. Kliknij „Przeczytana”, wybierz ocenę, datę ukończenia i wpisz notatkę.
5. Odśwież stronę: półki, oceny i notatki zostają.
6. Wyłącz internet: wyszukiwarka pokazuje komunikat o błędzie, a półki i ostatnie wyniki wyszukiwania działają dalej z localStorage.

## Struktura plików

```
index.html
css/
  base.css             zmienne, motywy, nagłówek, zakładki, stopka
  search.css           widok Szukaj: formularz, stany, siatka wyników, karta książki
  shelves.css          półki, okno „Po przeczytaniu”, przełączanie widoków
js/
  app.js               start aplikacji
  api.js               zapytania do Open Library i pamięć ostatnich wyników
  search.js            widok Szukaj, propozycje na start
  store.js             stan półek: subscribe/notify, zapis w localStorage
  ui.js                półki, przełączanie widoków, formularz „Po przeczytaniu”
  components/
    star-rating.js     komponent <star-rating>
```

## localStorage

| Klucz | Co zawiera | Moduł |
|---|---|---|
| `biblioteczka-polki` | książki na półkach z oceną, datą ukończenia i notatką | `store.js` |
| `biblioteczka-cache` | ostatnie 10 wyników wyszukiwania | `api.js` |

## Mapa wymagań

| # | Technika | Pkt | Kto | Minimum | Na komplet | Pliki |
|---|---|---|---|---|---|---|
| 1 | HTML i formularz | 2 | Gabi | `header`, `nav`, `main`, `section`, `article`, `footer`; `alt` przy okładkach; formularz „Po przeczytaniu” w `<dialog>` z `label` przy każdym polu (`legend` przy ocenie) i walidacją HTML5 | hierarchia h1 → h2 → h3 → h4; walidacja dobrana do danych: `type="date"`, `required`, `max` = dziś, `maxlength="300"`, ocena 1-5 sprawdzana w JS; błędne pola wyróżnione przez `:user-invalid`; dane z formularza trafiają do store przez `finishBook()` | `index.html`, `css/shelves.css`, `js/ui.js` |
| 2 | Układ i responsywność | 2 | Gabi (półki, okno), Sonia (nagłówek, wyniki) | Grid (`.results`, `.shelves`, `.tabs`) i Flexbox (nagłówek, karty, półki, przyciski); mobile first; progi `@media` 768 px i 1100 px | układ sprawdzony od 360 px do szerokiego ekranu bez przewijania w poziomie (`minmax(0, 1fr)`, `min-width: 0`, `overflow-wrap`); okładki w proporcjach 2:3 nie rozjeżdżają układu; `srcset` z okładką `-L` dla ekranów 2x | `css/base.css`, `css/search.css`, `css/shelves.css`, `js/search.js` |
| 3 | Zmienne i animacje | 2 | Sonia | kolory, odstępy (`--space-1` … `--space-7`) i cienie w zmiennych CSS; `transition` na przyciskach, kartach, zakładkach i motywie; `@keyframes` | ciemny motyw zmienia tylko zmienne (`body:has(#theme-toggle:checked)`, bez JS); animacje czemuś służą: pojawienie się kart wyników po kolei (`card-in` z opóźnieniem `--delay`), stan ładowania (`pulse`), wejście nowej książki na półkę i otwarcie okna (`shelf-in`) | `css/base.css`, `css/search.css`, `css/shelves.css` |
| 4 | DOM, zdarzenia, localStorage | 2 | Gabi (półki, store), Sonia (wyniki, cache) | wyniki i półki renderowane z danych, w HTML są tylko puste kontenery i szablon karty; półki, oceny i notatki przetrwają odświeżenie | delegacja zdarzeń na listach (`#results`, `#shelves`, nagłówek); dane z API wstawiane przez `<template>` i `createElement`, tekst zawsze przez `textContent`; odczyt localStorage w `try/catch` z odrzuceniem uszkodzonych wpisów (`isValidBook`, `isValidReview`, `readCache`) | `js/ui.js`, `js/store.js`, `js/search.js`, `js/api.js` |
| 5 | Moduły i stan | 4 | Gabi | `<script type="module">`, kod w kilku modułach; store z subskrypcją zmian (wzorzec obserwatora: `subscribe`/`notify`) | moduły o jasnych rolach, bez zmiennych globalnych; stan zmieniany tylko przez metody store (`addBook`, `moveBook`, `finishBook`, `removeBook`); widok odświeża się w jednym miejscu, w `subscribe`; wyszukiwarka i półki połączone zdarzeniem `add-to-shelf` | `js/store.js`, `js/ui.js`, `js/app.js` |
| 6 | Fetch API | 4 | Sonia | dane z Open Library przez `fetch()` z `async/await` w osobnym module; błąd zapytania nie wywraca aplikacji | adres zależy od wpisanego zapytania, parametry przez `URLSearchParams`; widoczne stany: ładowanie, błąd, brak wyników; limit czasu przez `AbortController`; sprawdzanie `response.ok`; ostatnie wyniki zapamiętane w localStorage, bez powtórnych zapytań; propozycje książek na start | `js/api.js`, `js/search.js` |
| 7 | Web Components | 4 | Sonia | `<star-rating>` z Shadow DOM, użyty w formularzu „Po przeczytaniu” | `<template>`; `<slot>` z treścią zastępczą; ocena w atrybucie i właściwości `value` (`observedAttributes`, `attributeChangedCallback`, getter i setter); kliknięcie wysyła `CustomEvent('rating-change')` z `bubbles` i `composed`; nasłuchiwanie odpinane w `disconnectedCallback`; style zamknięte w komponencie, kolory ze zmiennych strony | `js/components/star-rating.js` |

## Podział pracy

- **Sonia:** wyszukiwarka i API, komponent `<star-rating>`, zmienne CSS, ciemny motyw i animacje, nagłówek i zakładki.
- **Gabi:** store i stan aplikacji, półki, formularz „Po przeczytaniu”, przełączanie widoków, responsywność półek.
- **Razem:** szkielet `index.html`, wygląd, README, testy.