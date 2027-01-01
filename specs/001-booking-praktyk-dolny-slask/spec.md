# Feature Specification: Wyszukiwarka i Mapa Praktyk z Psychologii Klinicznej i Zdrowia (UWr, Dolny Śląsk)

**Feature Branch**: `001-booking-praktyk-dolny-slask`

**Created**: 2027-01-01

**Status**: Approved Baseline

**Input**: Specyfikacja statycznej aplikacji PWA w ergonomii Booking.com do wyszukiwania, porównywania, planowania i formalnego rozliczania obowiązkowych praktyk zawodowych z psychologii klinicznej i zdrowia dla studentów IV roku jednolitych studiów magisterskich Instytutu Psychologii (WNHiP, Uniwersytet Wrocławski) na terenie Wrocławia i województwa dolnośląskiego.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Wyszukiwarka Booking-Style z Walidatorem Terminów 2027 (Priority: P1)

Jako student IV roku psychologii UWr chcę wpisać miasto, dzielnicę Wrocławia lub nazwę placówki/oddziału oraz wybrać planowane okno dat realizacji praktyki (od–do w 2027 r.), aby natychmiast sprawdzić, czy wybrany przedział pozwala wyrobić wymagane minimum 105 godzin zegarowych (przy limicie maks. 8 h/dzień) oraz które placówki pasują do mojego terminu i lokalizacji.

**Why this priority**: Pasek wyszukiwania z walidatorem dni roboczych 2027 stanowi główny punkt wejścia (ergonomia Booking.com) i chroni studenta przed wyborem terminu, który narusza twarde wymogi formalne UWr (105 h, 8 h/dzień, terminy 30.05 / 30.09 / 15.10.2027).

**Independent Test**: Otwórz aplikację, wpisz frazę w polu wyszukiwania (np. „Krzyki”, „psychiatria” lub „Wałbrzych”), wybierz zakres dat `2027-07-05` – `2027-07-23` i kliknij „Szukaj”; zweryfikuj przeliczenie dni roboczych (15 dni = maks. 120 h ≥ 105 h, status poprawny) oraz odfiltrowanie listy i mapy. Następnie wybierz zakres `2027-07-05` – `2027-07-16` (10 dni = maks. 80 h < 105 h) i potwierdź wyświetlenie czytelnego ostrzeżenia z informacją o brakujących dniach roboczych.

**Acceptance Scenarios**:

1. **Given** aplikacja jest otwarta na ekranie głównym, **When** student wpisuje frazę wyszukiwania (miasto, dzielnica, nazwa placówki, oddział lub podkategoria), **Then** wyniki filtrują się natychmiast (bez przeładowania strony) z uwzględnieniem polskich znaków diakrytycznych i bez rozróżniania wielkości liter.
2. **Given** student wybiera dowolny zakres dat `od–do` w dopuszczalnym oknie `2027-02-01` .. `2027-09-30` (lub klika preset: „Od lutego 2027”, „Semestr letni: luty–czerwiec 2027”, „Wakacje: lipiec–wrzesień 2027”), **When** kalkulator przelicza dni robocze z pominięciem sobót, niedziel oraz polskich dni ustawowo wolnych od pracy w 2027 r. (29.03 Poniedziałek Wielkanocny, 03.05 Konstytucja 3 Maja, 27.05 Boże Ciało), **Then** wyświetla dokładną liczbę dni roboczych, maksymalną możliwą liczbę godzin (`dni_robocze * 8 h`) oraz status zgodności (`>= 105 h` vs `< 105 h`).
3. **Given** wybrany zakres kończy się po `2027-09-30` lub zaczyna przed `2027-02-01`, **When** student zatwierdza daty, **Then** walidator wskazuje niezgodność z harmonogramem UWr 2027 (zakończenie praktyki maks. do `2027-09-30`).
4. **Given** wybrany zakres zaczyna się po `2027-05-30`, **When** walidator wyświetla podsumowanie terminu, **Then** pokazuje niebieski/bursztynowy komunikat przypominający, że niezależnie od wakacyjnego terminu praktyki **zgłoszenie w IPS UWr musi nastąpić najpóźniej do 2027-05-30**, a rozliczenie dokumentacji do **2027-10-15**.

---

### User Story 2 - Filtry Boczne z Licznikami na Żywo i Sortowanie (Priority: P1)

Jako student chcę zawężać listę zweryfikowanych placówek za pomocą precyzyjnych filtrów domenowych z dynamicznymi licznikami (liczba pasujących wyników przy każdej opcji) oraz sortować je według priorytetu klinicznego lub odległości, aby w kilka minut wytypować 3–5 najlepszych miejsc do wysłania aplikacji.

**Why this priority**: Baza obejmuje kilkadziesiąt zróżnicowanych placówek (szpitale psychiatryczne, oddziały somatyczne, CZP NFZ, ośrodki uzależnień, hospicja, poradnie prywatne i publiczne). Bez fasetowych filtrów z licznikami student nie oceni szybko wymogów takich jak KRK, sanepid czy model finansowy.

**Independent Test**: Zaznacz kolejno filtry: Priorytet 1, Lokalizacja = Wrocław → dzielnica Krzyki, Model finansowy = Bezpłatne; zweryfikuj aktualizację liczników w pozostałych grupach filtrów, licznika łącznego, listy kart, mapy oraz poprawność działania przycisku „Wyczyść wszystkie filtry”.

**Acceptance Scenarios**:

1. **Given** wyświetlona jest pełna baza placówek, **When** student korzysta z lewego panelu filtrów (desktop) lub szuflady filtrów (mobile), **Then** dostępne są filtry z licznikami na żywo dla:
   - **Priorytetu klinicznego**: Priorytet 1 (Szpitale i oddziały psychiatryczne), Priorytet 2 (Inne oddziały szpitalne z psychologiem), Priorytet 3 (CZP NFZ, poradnie, uzależnienia, hospicja, neuropsychiatria);
   - **Kategorii głównej** (7 wartości ze schematu `category`);
   - **Profilu klinicznego / podkategorii** (15 wartości ze schematu `subcategories`, np. psychiatria całodobowa, dzieci i młodzież, psychogeriatria/Alzheimer, onkologia, neurologia, uzależnienia);
   - **Lokalizacji**: Cały Dolny Śląsk / Tylko Wrocław (z filtrem 5 dzielnic: Krzyki, Fabryczna, Psie Pole, Śródmieście, Stare Miasto) / Poza Wrocławiem + suwak maksymalnej odległości od Wrocławia (`distance_from_wroclaw_km`);
   - **Modelu finansowego**: Bezpłatne (`free`), Wynagradzane przez placówkę (`employer_pays`), Odpłatne przez studenta (`student_pays`), Do potwierdzenia (`unknown_verify`);
   - **Wymagań formalnych i medycznych**: „Bez wymogu KRK (`requires_krk === false`)”, „Tylko z potwierdzonym opiekunem psychologiem”, „Bez wymogu sanepidu”, „Historyczne miejsca praktyk UWr (`uwr_historical_site`)”, „Zweryfikowana podstrona praktyk (`verified_internship_page`)”.
2. **Given** wybrano zestaw filtrów, **When** student zmienia kryterium sortowania, **Then** lista sortuje się deterministycznie według wybranej opcji:
   - Priorytet kliniczny (domyślne: `priority_tier` rosnąco, następnie `uwr_historical_site` true najpierw, następnie `distance_from_wroclaw_km` rosnąco, następnie alfabetycznie);
   - Najbliżej Wrocławia (`distance_from_wroclaw_km` rosnąco);
   - Model finansowy (wynagradzane → bezpłatne → do potwierdzenia → odpłatne);
   - Historyczne miejsca UWr najpierw;
   - Nazwa A–Z (wg `pl-PL`).
3. **Given** aktywne są filtry, **When** student usuwa pojedynczy aktywny tag (chip) nad listą lub klika „Wyczyść filtry”, **Then** stan filtrów natychmiast się aktualizuje, a lista i mapa odświeżają wyniki.

---

### User Story 3 - Widok Split-View (Desktop) i Przełącznik Lista/Mapa (Mobile) z Hover-Sync (Priority: P1)

Jako student chcę jednocześnie przeglądać listę placówek i ich rozmieszczenie geograficzne na mapie Wrocławia i Dolnego Śląska, aby ocenić realny dojazd i szybko zlokalizować konkretny oddział.

**Why this priority**: Ergonomia typu Booking.com opiera się na ścisłym sprzężeniu listy i mapy (geografia dojazdu ma kluczowe znaczenie przy 14+ dniach codziennych praktyk stacjonarnych).

**Independent Test**: Na ekranie desktop (`>= 1024px`) najedź kursorem na kartę placówki — zweryfikuj wizualne podświetlenie odpowiadającego markera na mapie Leaflet. Na widoku mobilnym (`375px`) przełącz zakładkę Lista ↔ Mapa i zweryfikuj poprawne przerysowanie kafelków i klastrów (bez szarego obszaru mapy).

**Acceptance Scenarios**:

1. **Given** ekran desktop (`>= 1024px`), **When** użytkownik ogląda widok „Wyszukiwarka”, **Then** może przełączać tryb wyświetlania: `Split (Lista + Mapa)` (domyślny), `Tylko lista`, `Tylko mapa`.
2. **Given** ekran mobilny (`< 1024px`), **When** użytkownik korzysta z aplikacji, **Then** widoczny jest wyraźny przełącznik `Lista` / `Mapa` oraz przycisk `Filtry (N)` otwierający dostępny panel filtrów.
3. **Given** mapa Leaflet z `leaflet.markercluster` wyświetla przefiltrowane placówki, **When** markery są renderowane, **Then** są zakodowane kolorystycznie według `priority_tier` (Priorytet 1 = głęboki granat, Priorytet 2 = turkus/szmaragd, Priorytet 3 = stalowy niebieski/grafit) z czytelną legendą oraz ikoną klastra z liczbą obiektów.
4. **Given** widok Split-View jest aktywny, **When** student najeżdża kursorem na kartę placówki, **Then** odpowiedni marker na mapie zostaje podświetlony (stan aktywny / powiększony pierścień); a gdy student najeżdża lub klika marker na mapie, odpowiednia karta zostaje wyróżniona, a popup na mapie pokazuje nazwę, oddział, model finansowy, odległość i przycisk „Otwórz szczegóły”.
5. **Given** użytkownik przegląda karty na liście, **When** patrzy na pojedynczą kartę, **Then** bez klikania widzi: oficjalną nazwę, oddział, miasto/dzielnicę i km od Wrocławia, odznakę priorytetu, odznakę modelu finansowego (w tym kwotę PLN przy `student_pays`, jeśli znana), odznakę `100% stacjonarnie`, status potwierdzenia opiekuna psychologa, odznakę `KRK` (jeśli dotyczy małoletnich), `Historyczne UWr` (jeśli true), status weryfikacji, przycisk zapisu do Planera oraz przycisk „Szczegóły i aplikacja”.

---

### User Story 4 - Panel Szczegółów Placówki (Facility Detail Drawer) z Instrukcją Prawną UWr i Checklistą (Priority: P1)

Jako student chcę otworzyć pełną kartę wybranej placówki, aby zobaczyć zweryfikowane dane kontaktowe, źródła weryfikacji, konkretne wymagania sanitarno-prawne oraz dedykowaną instrukcję formalną UWr dopasowaną do modelu finansowego tej placówki, a także odhaczać na bieżąco skompletowane dokumenty.

**Why this priority**: Różne placówki mają różne wymagania (KRK dla dzieci, sanepid/WZW B w szpitalach, inne załączniki UWr przy praktyce bezpłatnej, wynagradzanej i odpłatnej). Precyzyjna checklista per placówka zapobiega błędom formalnym, które mogłyby uniemożliwić zaliczenie praktyk.

**Independent Test**: Otwórz panel szczegółów kolejno dla placówki `free`, `student_pays` oraz `employer_pays` (lub `unknown_verify`); zweryfikuj wyświetlenie odmiennej, poprawnej instrukcji prawnej UWr (odpowiednie paragrafy Zarządzenia 187/2022 i numery załączników), zaznacz 3 pozycje na checkliście, przeładuj stronę i potwierdź zachowanie stanu w `localStorage`.

**Acceptance Scenarios**:

1. **Given** student klika kartę placówki lub przycisk „Szczegóły”, **When** otwiera się panel boczny (Drawer / modal z blokadą tła i obsługą klawisza `Escape`), **Then** wyświetla:
   - pełną nazwę, oddział, adres, kod pocztowy, powiat/dzielnicę, odległość i link „Pokaż w Google Maps / OpenStreetMap”;
   - opis merytoryczny (`summary_pl`), profil kliniczny (`subcategories`) i twarde potwierdzenia zgodności UWr (stacjonarnie, min. 105 h w jednej placówce, status potwierdzenia opiekuna psychologa);
   - **Dedykowany blok prawny UWr dla `financial_model`**:
     - `free`: § 7 ust. 3 Zarz. 187/2022 + Deklaracja (Zał. nr 5) + Umowa (Zał. nr 3, 2 egz. dwustronnie) + Skierowanie (1 egz., data nie późniejsza niż start) + Program praktyk (2 egz. dwustronnie);
     - `employer_pays`: dwie ścieżki — równoległa odrębna umowa o wynagrodzenie obok Umowy UWr (§ 7 ust. 3) LUB wniosek do Dziekana o zaliczenie pracy/płatnego stażu złożony **PRZED rozpoczęciem** (Zał. nr 6, § 9);
     - `student_pays`: § 12 Zarz. 187/2022 (UWr nie pokrywa opłaty, student opłaca bezpośrednio), z wyraźnym przypomnieniem o obowiązkowej Umowie o organizacji praktyk (Zał. nr 3), zatrudnionym psychologu-opiekunie oraz podpisaniu Dziennika, Zaświadczenia (Zał. nr 7) i ankiety;
     - `unknown_verify`: komunikat o konieczności dopytania przed złożeniem dokumentów (wraz z odwołaniem do powyższych trybów);
   - sekcję wymagań (`OC + NNW`, `Umowa UWr`, `KRK` z informacją o opłacie 30 PLN i punkcie KRK ul. Podwale 30 pok. 90 — wyświetlane jako wymagane tylko gdy `requires_krk === true`, lub jako do potwierdzenia gdy `"do_potwierdzenia"`, `Sanepid`, `WZW B`, `Badania lekarskie`, `Fartuch i obuwie`, `additional_notes`);
   - dane kontaktowe (`department`, klikalny `email`, klikalny `phone`, link do `contact_form_url`, `application_instructions`) oraz sekcję przejrzystości źródeł (`website`, `internship_page_url`, lista `source_urls`, `last_verified_at`, `verification_notes`).
2. **Given** student jest w panelu szczegółów placówki, **When** odhacza pozycje interaktywnej checklisty dokumentów (dynamicznie zbudowanej na podstawie `requirements` i `financial_model` placówki), **Then** postęp (np. `4/9 gotowe`) zapisuje się natychmiast w `localStorage` pod kluczem tej placówki i przetrwa odświeżenie przeglądarki.

---

### User Story 5 - Generator Polskiego E-maila Aplikacyjnego (Priority: P2)

Jako student chcę jednym kliknięciem wygenerować kulturalnego, konkretnego e-maila po polsku do wybranej placówki, zawierającego moje planowane daty, wymóg 105 godzin stacjonarnie, pytanie o opiekuna psychologa oraz kwestie specyficzne dla tej placówki (np. niepotwierdzone opłaty lub sanepid), aby bez straty czasu skopiować wiadomość lub otworzyć ją w kliencie pocztowym (`mailto:`).

**Why this priority**: Aplikowanie wymaga wysyłki zapytań do wielu działów kadr i ordynatorów; dobrze sformułowany szablon uwzględniający wymogi formalne UWr znacząco zwiększa odsetek szybkich, konkretnych odpowiedzi.

**Independent Test**: W panelu szczegółów placówki z uzupełnionym `contact.email` uzupełnij opcjonalne pola studenta (imię i nazwisko, numer telefonu), zweryfikuj podgląd tematu i treści maila (z datami z wyszukiwarki, nazwą oddziału i odpowiednim akapitem dla modelu finansowego), kliknij „Kopiuj treść” (potwierdzenie toast) oraz zweryfikuj poprawny link `mailto:`. Następnie przetestuj placówkę z `contact.email === null` i potwierdź bezpieczny fallback (przycisk `mailto:` nieaktywny z wyjaśnieniem, nadal działa kopiowanie tekstu i link do formularza/telefonu).

**Acceptance Scenarios**:

1. **Given** student otwiera sekcję „Generator e-maila” w panelu szczegółów placówki, **When** zmienia opcjonalne dane nadawcy (Imię i nazwisko, telefon, wybrany zakres dat), **Then** temat i treść wiadomości aktualizują się na żywo po polsku, w formalnym tonie akademickim (IV rok jednolitych studiów magisterskich, Instytut Psychologii UWr, psychologia kliniczna i zdrowia, 105 h zegarowych, stacjonarnie w jednej placówce, podpisanie Umowy o organizacji praktyk UWr, opieka zatrudnionego psychologa).
2. **Given** placówka ma pola w stanie `"unknown_verify"` lub `"do_potwierdzenia"` (np. opłata, KRK, badania/sanepid), **When** generowana jest treść wiadomości, **Then** szablon automatycznie dopisuje zwięzłe, konkretne pytania doprecyzowujące wyłącznie o te niepotwierdzone elementy (bez pytania o rzeczy już potwierdzone).
3. **Given** wiadomość jest gotowa, **When** student klika „Kopiuj temat” lub „Kopiuj treść”, **Then** tekst trafia do schowka systemowego z potwierdzeniem wizualnym, a kliknięcie „Otwórz w programie pocztowym” uruchamia poprawnie zakodowany URL `mailto:<email>?subject=...&body=...`.

---

### User Story 6 - Mój Planer / Shortlista CRM z Eksportem i Importem JSON (Priority: P2)

Jako student chcę dodawać wybrane placówki do własnej shortlisty, śledzić etap rekrutacji w każdej z nich (np. wysłano maila, w trakcie ustaleń, złożono skierowanie), dopisywać notatki z rozmów telefonicznych oraz wyeksportować lub zaimportować swój Planer jako plik JSON, aby mieć pełną kontrolę nad procesem bez zakładania konta.

**Why this priority**: Proces rekrutacji na praktyki kliniczne trwa często kilka tygodni i obejmuje kontakt z 5–15 placówkami równolegle; lekki lokalny CRM z backupem JSON rozwiązuje problem rozproszonych arkuszy i notatek na telefonie/laptopie.

**Independent Test**: Dodaj 2 placówki do Planera, zmień status pierwszej na `wyslano_maila` i dodaj notatkę, wyeksportuj plik `.json`, wyczyść Planer, zaimportuj wyeksportowany plik i zweryfikuj pełne odtworzenie wpisów, statusów, notatek i checklist.

**Acceptance Scenarios**:

1. **Given** student przegląda kartę na liście lub panel szczegółów, **When** klika „Dodaj do Planera”, **Then** placówka pojawia się w zakładce „Mój Planer” ze statusem początkowym `do_sprawdzenia`, a licznik w nagłówku aplikacji aktualizuje się na żywo.
2. **Given** student znajduje się w zakładce „Mój Planer”, **When** zmienia status placówki w pipeline (`do_sprawdzenia` → `wyslano_maila` → `w_trakcie_ustalen` → `skierowanie_zlozone` → `przyjeta` / `odrzucona`) lub wpisuje notatkę, **Then** zmiany są natychmiast zapisywane w `localStorage` wraz ze znacznikiem czasu `updatedAt` i można filtrować Planer według statusu.
3. **Given** student chce przenieść Planer między komputerem a telefonem, **When** klika „Eksportuj JSON”, **Then** pobierany jest plik `planer-praktyki-uwr-YYYY-MM-DD.json` zawierający wersję schematu, wpisy Planera, notatki oraz stan checklist.
4. **Given** student wgrywa plik JSON poprzez „Importuj JSON”, **When** plik jest poprawny, **Then** aplikacja waliduje strukturę, pokazuje podsumowanie (liczba placówek/checklist) i pozwala scalić lub nadpisać stan; a gdy plik jest uszkodzony lub niezgodny, wyświetla czytelny komunikat błędu bez naruszania obecnych danych.

---

### User Story 7 - Przewodnik Formalny UWr (Priority: P2)

Jako student chcę mieć w jednej, przejrzystej zakładce komplet oficjalnych zasad UWr, osi czasu 2027, listy dokumentów (wraz z liczbą egzemplarzy i wymogiem druku dwustronnego), opisów trzech modeli finansowych oraz danych kontaktowych koordynatora i opiekunów IPS, aby nie szukać tych informacji po rozproszonych PDF-ach.

**Why this priority**: Jednoznaczna, wierna regulaminom ściąga formalna zmniejsza ryzyko odrzucenia dokumentacji przez IPS UWr lub przegapienia terminu rejestracji 30.05.2027.

**Independent Test**: Otwórz zakładkę „Przewodnik UWr” i zweryfikuj obecność wszystkich wymaganych terminów (`2027-05-30`, `2027-09-30`, `2027-10-15`), wymogów (`105 h`, `8 h/dzień`, stacjonarnie, 1 placówka, opiekun psycholog), 3 modeli finansowych (z paragrafami Zarz. 187/2022), kompletu dokumentów, danych KRK (30 PLN, ul. Podwale 30 pok. 90, Zarz. 109/2024) oraz nazwisk kadry IPS (dr Magdalena Nawrat pok. 36, mgr Karolina Olejnik A–K, dr Joanna Krawczyk L–Ż, dr Małgorzata Włodarczyk).

**Acceptance Scenarios**:

1. **Given** student przechodzi do zakładki „Przewodnik UWr”, **When** przegląda sekcje przewodnika, **Then** ma natychmiastowy dostęp do: (a) Karty 4 twardych reguł (105 h / max 8 h dziennie / 100% stacjonarnie / 1 placówka + opiekun psycholog), (b) Osi czasu 2027 (`2027-02-01`, `2027-05-30`, `2027-09-30`, `2027-10-15`), (c) Porównania 3 modeli finansowych (`free`, `employer_pays`, `student_pays`), (d) Listy dokumentów z liczbą egzemplarzy i wymogiem druku dwustronnego, (e) Instrukcji KRK (Ustawa Kamilka, tylko dla małoletnich, 30 PLN, Sąd Okręgowy ul. Podwale 30 pok. 90) i kosztów medycznych, (f) Kontaktu w Instytucie Psychologii UWr.

---

### User Story 8 - Statyczne PWA, Praca Offline i Tożsamość Wizualna (Priority: P3)

Jako student korzystający z aplikacji w drodze na uczelnię lub w szpitalu (często przy słabym zasięgu) chcę zainstalować aplikację na telefonie lub komputerze oraz przeglądać bazę placówek, mój Planer i Przewodnik UWr całkowicie offline.

**Why this priority**: Tryb PWA offline oraz lekka dystrybucja statyczna na dowolny hosting FTP są filarem architektury produktu.

**Independent Test**: Zbuduj produkcyjny `dist/`, uruchom `vite preview`, odwiedź aplikację, zweryfikuj rejestrację Service Workera i poprawny `manifest.webmanifest` z ikonami, następnie w DevTools przełącz sieć w tryb `Offline`, odśwież stronę i zweryfikuj działanie listy placówek, filtrów, Planera, generatora maili i Przewodnika UWr oraz wyświetlenie banera offline.

**Acceptance Scenarios**:

1. **Given** użytkownik odwiedził aplikację w przeglądarce obsługującej PWA, **When** przechodzi w tryb offline i odświeża stronę, **Then** powłoka aplikacji i `public/data/placowki.json` ładują się z pamięci podręcznej Service Workera, a dyskretny baner informuje o trybie offline (i ewentualnym braku nowych kafelków mapy OSM).
2. **Given** przeglądarka obsługuje instalację PWA, **When** sprawdzany jest `manifest.webmanifest`, **Then** zawiera polską nazwę, `short_name`, `display: "standalone"`, kolory motywu (granat kliniczny `#0F2942`), tło `#F6F8FA` oraz pełny zestaw ikon wygenerowanych z autorskiego logo SVG (`192x192`, `512x512`, `maskable`, `apple-touch-icon`).

---

### Edge Cases

- **Brak wyników dla kombinacji filtrów**: Wyświetlony zostaje czytelny stan pusty z liczbą aktywnych filtrów oraz pojedynczym przyciskiem „Wyczyść wszystkie filtry”, a mapa zachowuje widok regionu Dolnego Śląska bez błędów `fitBounds`.
- **Zakres dat za krótki lub poza oknem 2027**:
  - `from > to`: walidator wyświetla komunikat błędu „Data końcowa nie może być wcześniejsza niż data początkowa” i nie zawiesza kalkulatora.
  - Zakres z `< 14` dniami roboczymi (np. 13 dni roboczych = 104 h < 105 h): walidator pokazuje status ostrzegawczy (czerwony/bursztynowy) z podaniem dokładnie brakującej liczby dni roboczych (`14 - dniRobocze`).
  - Zakres zahaczający o dni wolne w 2027 r. (29.03, 03.05, 27.05): kalkulator wymienia nazwy wyłączonych świąt, aby student rozumiał, dlaczego dany 3-tygodniowy okres ma np. 14 zamiast 15 dni roboczych.
- **Placówka bez opublikowanego e-maila (`contact.email === null`)**: Karta i panel szczegółów wyraźnie pokazują „Brak e-maila w źródłach — sprawdź formularz/telefon”; w generatorze maila przycisk `mailto:` jest wyłączony z podpowiedzią, natomiast kopiowanie gotowej treści (np. do wklejenia w formularz kontaktowy) działa w pełni.
- **Brak sieci przy korzystaniu z mapy**: Gdy kafelki OpenStreetMap nie mogą zostać pobrane offline, aplikacja wyświetla nienachalną informację w obszarze mapy i sugeruje przełączenie na Widok Listy, nie rzucając nieobsłużonych wyjątków.
- **Uszkodzony lub złośliwy plik JSON podczas importu Planera**: Import odrzuca plik bez modyfikowania aktualnego stanu w `localStorage` i wyświetla konkretny powód błędu (np. „Nieprawidłowy format JSON” lub „Nieobsługiwana wersja pliku kopii zapasowej”).
- **Przepełnienie lub blokada `localStorage` (np. tryb prywatny / `QuotaExceededError`)**: Aplikacja przechwytuje wyjątki zapisu, zachowuje stan w pamięci bieżącej sesji i ostrzega użytkownika o konieczności użycia „Eksportuj JSON”.
- **Długie nazwy szpitali i oddziałów na małych ekranach (`360px`)**: Karty, chipy filtrów i nagłówek zawijają tekst bez poziomego przepełnienia (`overflow-x: hidden` / `min-w-0 break-words`).

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Baza zweryfikowanych placówek)**: System MUST ładować bazę placówek z pliku statycznego `./data/placowki.json` zgodnego z rygorystycznym schematem `schemas/placowki.schema.json`, bez wywołań backendowych.
- **FR-002 (Wyszukiwanie pełnotekstowe PL)**: System MUST umożliwiać wyszukiwanie po nazwie placówki, nazwie oddziału, mieście, dzielnicy, powiecie, podkategoriach i opisie z normalizacją polskich znaków diakrytycznych.
- **FR-003 (Walidator terminów 2027)**: System MUST walidować wybrany przedział dat w oknie `2027-02-01..2027-09-30` względem dni roboczych z uwzględnieniem polskich dni ustawowo wolnych w 2027 r., sprawdzając warunek `dni_robocze * 8 >= 105` (min. 14 dni roboczych) i ostrzegając o terminach IPS (`2027-05-30`, `2027-09-30`, `2027-10-15`).
- **FR-004 (Filtry fasetowe z licznikami na żywo)**: System MUST udostępniać filtry wielokrotnego wyboru (priorytet, kategoria, podkategoria, lokalizacja/dzielnica Wrocławia, suwak km od Wrocławia, model finansowy, wymagania KRK/sanepid/opiekun/UWr historyczne/status weryfikacji, dostępność w wybranym terminie) z dynamicznie przeliczanymi licznikami pasujących placówek.
- **FR-005 (Sortowanie)**: System MUST obsługiwać sortowanie wyników według priorytetu klinicznego (domyślne), odległości od Wrocławia, modelu finansowego, historycznych miejsc UWr oraz nazwy A–Z (`pl-PL`).
- **FR-006 (Mapa interaktywna Leaflet)**: System MUST renderować mapę Dolnego Śląska w Leaflet (kafelki OSM) z klastrowaniem markerów (`leaflet.markercluster`), kodowaniem kolorów wg `priority_tier`, legendą oraz przyciskiem dopasowania widoku do aktualnych wyników.
- **FR-007 (Hover-Sync Lista ↔ Mapa)**: System MUST synchronizować stan podświetlenia (`hoveredFacilityId`) oraz wyboru (`selectedFacilityId`) pomiędzy kartami na liście a markerami na mapie w widoku Split-View.
- **FR-008 (Responsywność Desktop/Mobile)**: System MUST oferować na desktopie tryby `Split` / `Lista` / `Mapa` oraz na mobile przełącznik `Lista` / `Mapa` i wysuwany panel filtrów bez utraty stanu wyszukiwania.
- **FR-009 (Panel Szczegółów Placówki)**: System MUST prezentować w panelu szczegółów wszystkie zweryfikowane atrybuty placówki, w tym źródła (`source_urls`), datę weryfikacji (`last_verified_at`), notatki weryfikacyjne i linki zewnętrzne otwierane z `rel="noopener noreferrer"`.
- **FR-010 (Dynamiczna instrukcja prawna UWr)**: System MUST wyświetlać w panelu szczegółów instrukcję dopasowaną dokładnie do `financial_model` placówki (`free`, `employer_pays`, `student_pays`, `unknown_verify`) z poprawnymi odwołaniami do Zarządzenia nr 187/2022 i załączników (Zał. nr 3, 5, 6, 7).
- **FR-011 (Interaktywna checklista dokumentów)**: System MUST generować dla każdej placówki spersonalizowaną checklistę kroków formalnych (uwzględniającą `requires_krk`, `requires_sanepid`, `requires_wzw_b`, `requires_medical_clearance`, `requires_own_coat_shoes` oraz `financial_model`) i zapisywać jej stan w `localStorage`.
- **FR-012 (Generator e-maila po polsku)**: System MUST generować formalny e-mail aplikacyjny w języku polsku dostosowany do placówki, wybranego zakresu dat i brakujących/niepotwierdzonych pól, z obsługą kopiowania do schowka oraz linkiem `mailto:` (z bezpiecznym fallbackiem przy `email: null`).
- **FR-013 (Mój Planer / Shortlista CRM)**: System MUST umożliwiać dodawanie/usuwanie placówek do Planera, zarządzanie 6-etapowym statusem rekrutacji, edycję notatek własnych oraz przegląd postępu checklist dla zapisanych placówek.
- **FR-014 (Eksport i Import JSON)**: System MUST umożliwiać eksport stanu Planera i checklist do pliku JSON oraz ich import z walidacją struktury i wyborem trybu (scalenie lub zastąpienie).
- **FR-015 (Przewodnik UWr)**: System MUST zawierać dedykowaną zakładkę „Przewodnik UWr” obejmującą całość reguł UWr 2022–2025, oś czasu 2027, tabelę modeli finansowych, wykaz dokumentów (z liczbą egzemplarzy i drukiem dwustronnym), instrukcję KRK (ul. Podwale 30 pok. 90, 30 PLN) i dane kontaktowe IPS (dr Magdalena Nawrat pok. 36, mgr Karolina Olejnik A–K, dr Joanna Krawczyk L–Ż, dr Małgorzata Włodarczyk).
- **FR-016 (PWA Offline i Ikony)**: System MUST dostarczać poprawny `manifest.webmanifest`, Service Worker (`vite-plugin-pwa`), wykrywanie stanu offline (`navigator.onLine`) oraz komplet autorskich ikon (SVG + PNG 192/512/maskable/apple-touch-icon).
- **FR-017 (Walidacja Schematu przed Buildem)**: Skrypt `validate:data` MUST weryfikować `public/data/placowki.json` względem `schemas/placowki.schema.json`, sprawdzać unikalność `id`, zgodność `metadata.total_count === facilities.length` oraz brak jakichkolwiek placówek niespełniających reguł UWr (`mode === "onsite"`, `supports_105h_single_site === true`).

### Key Entities

- **FacilitiesDataset (`public/data/placowki.json`)**: Główny plik danych zawierający `metadata` (wersja, daty weryfikacji, rok akademicki, podstawa prawna, liczba rekordów) oraz tablicę `facilities`.
- **Facility**: Pojedynczy zweryfikowany podmiot / oddział kliniczny na Dolnym Śląsku (26 wymaganych pól, w tym dane lokalizacyjne, współrzędne, profil kliniczny, model finansowy, wymagania sanitarno-prawne, dostępność, kontakt i źródła weryfikacji).
- **SearchFilterState**: Bieżący stan wyszukiwarki, przedziału dat 2027, aktywnych filtrów fasetowych, kryterium sortowania i trybu widoku.
- **PlannerEntry**: Zapisana przez studenta placówka w Planerze (identyfikator `facilityId`, status pipeline, notatka własna, data dodania i modyfikacji).
- **FacilityChecklistState**: Mapa identyfikatorów kroków formalnych (`boolean`) przypisana do `facilityId` w `localStorage`.
- **PlannerBackupV1**: Wersjonowany dokument JSON eksportu/importu łączący `plannerEntries`, `checklists` oraz opcjonalny profil nadawcy do generatora maili.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (Integralność danych)**: 100% rekordów w `public/data/placowki.json` przechodzi walidację `schemas/placowki.schema.json` (0 błędów Ajv), ma co najmniej jeden zweryfikowany URL w `source_urls`, znajduje się w granicach Dolnego Śląska i spełnia warunki `mode: "onsite"` oraz `supports_105h_single_site: true`.
- **SC-002 (Skala i pokrycie bazy)**: Baza zawiera co najmniej 60 zweryfikowanych, unikalnych jednostek/oddziałów pokrywających wszystkie 3 priorytety (Wrocław + min. 10 miast Dolnego Śląska), w tym zweryfikowane historyczne miejsca praktyk UWr oraz placówki reprezentujące różne modele finansowe.
- **SC-003 (Szybkość interakcji)**: Filtrowanie, sortowanie i przeliczanie liczników na żywo wykonuje się w `< 50 ms` na zbiorze do 500 placówek bez zauważalnych przycięć UI.
- **SC-004 (Poprawność kalkulatora 2027)**: 100% przypadków testowych dla dni roboczych 2027 (w tym święta 29.03, 03.05, 27.05, granica 13 vs 14 dni roboczych, granice `2027-02-01` i `2027-09-30` oraz przypomnienie `2027-05-30`) przechodzi testy jednostkowe Vitest.
- **SC-005 (Statyczna przenośność)**: Katalog `dist/` wygenerowany przez `npm.cmd run build` działa bez żadnych błędów w konsoli po wystawieniu z podkatalogu i z katalogu głównego dowolnego serwera plików statycznych (zero bezwzględnych ścieżek `/assets/...` psujących podkatalogi dzięki `base: './'`).
- **SC-006 (Gotowość PWA i Offline)**: Aplikacja przechodzi rejestrację Service Workera, zawiera komplet ikon manifestu i zachowuje pełną funkcjonalność listy, filtrów, Planera, generatora maili oraz Przewodnika UWr po przełączeniu przeglądarki w tryb Offline.
- **SC-007 (Dostępność i ergonomia)**: Brak błędów poziomego przewijania na szerokości `360px` i `1440px`, kontrast tekstu co najmniej WCAG AA (4.5:1 dla tekstu zwykłego), pełna obsługa klawiatury dla zakładek, filtrów i szuflady szczegółów (`Escape`).
- **SC-008 (Jakość inżynierska)**: 0 błędów `tsc --noEmit`, 100% zielonych testów Vitest, 0 błędów builda Vite oraz działający pipeline GitHub Actions CI.

---

## Assumptions

- Grupa docelowa to studenci IV roku psychologii (studia stacjonarne i niestacjonarne) Uniwersytetu Wrocławskiego realizujący obowiązkowe praktyki kliniczne i zdrowia w roku 2027 na terenie województwa dolnośląskiego.
- Kafelki mapy pochodzą z publicznych serwerów OpenStreetMap (z wymaganym atrybutem `© OpenStreetMap contributors`) i nie wymagają płatnych kluczy API; w trybie offline aplikacja bezpiecznie degraduje mapę, utrzymując pełną funkcjonalność widoku listy.
- Brak systemu kont użytkowników i synchronizacji w chmurze w wersji v1 jest świadomą decyzją architektoniczną (Zasada II Konstytucji — Zero-Backend Static-First PWA i pełna prywatność), rekompensowaną przez eksport/import JSON.
- Aktualizacja danych placówek po wdrożeniu odbywa się poprzez edycję `public/data/placowki.json`, uruchomienie walidacji `npm.cmd run validate:data` i ponowne wgranie statycznego buildu `dist/`.
