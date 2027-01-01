# Praktyki Psychologia UWr — Dolny Śląsk: Konstytucja Projektu

**Projekt**: Wyszukiwarka i mapa miejsc obowiązkowych praktyk zawodowych z psychologii klinicznej i zdrowia dla studentów IV roku jednolitych studiów magisterskich w Instytucie Psychologii (Wydział Nauk Historycznych i Pedagogicznych, Uniwersytet Wrocławski) — województwo dolnośląskie.

Niniejsza Konstytucja stanowi nadrzędne źródło reguł architektonicznych, merytorycznych i jakościowych dla wszystkich prac badawczych, specyfikacji, kodu oraz procesów walidacji w repozytorium `praktyki-psychologia-dolny-slask`.

## Core Principles

### I. Zasada Zero Halucynacji Danych (Zero-Hallucination Data Policy — NON-NEGOTIABLE)

Każdy wpis placówki w pliku `public/data/placowki.json` MUSI pochodzić z rzeczywistej, udokumentowanej weryfikacji źródeł publicznych: oficjalnej strony internetowej podmiotu leczniczego/fundacji, Biuletynu Informacji Publicznej (BIP), wykazów NFZ / `czp.org.pl`, Rejestru Podmiotów Wykonujących Działalność Leczniczą (RPWDL) lub oficjalnych dokumentów Instytutu Psychologii UWr.

- **Kategoryczny zakaz wymyślania danych**: Zabronione jest generowanie lub zgadywanie numerów telefonów, adresów e-mail, imion i nazwisk zakładowych opiekunów praktyk, wysokości opłat, terminów rekrutacji ani adresów oddziałów.
- **Jawne oznaczanie braków**: Pola niepotwierdzone w źródłach publicznych MUSZĄ przyjmować wartości wymagane przez schemat `schemas/placowki.schema.json`:
  - `null` dla nieopublikowanych pól opcjonalnych (`contact.email`, `contact.phone`, `contact.contact_form_url`, `fee_amount_pln`, `availability.lead_time_days`, `verification.internship_page_url`, `requirements.additional_notes`);
  - `"do_potwierdzenia"` dla niepotwierdzonych opisów opłat (`fee_details`), trójstanowych flag wymagań (`requires_krk`, `requires_sanepid`, `requires_wzw_b`, `requires_medical_clearance`, `requires_own_coat_shoes`) oraz nieznanego trybu dostępności (`availability.type`);
  - `"unknown_verify"` dla niepotwierdzonego modelu finansowego (`financial_model`).
- **Śledzenie źródeł (`provenance`)**: Każda placówka MUSI zawierać co najmniej jeden aktywny, zweryfikowany adres URL w `verification.source_urls`, oficjalny adres `verification.website`, datę weryfikacji `verification.last_verified_at` (`YYYY-MM-DD`) oraz status `verification.status` (`"verified_internship_page"` lub `"verified_general_contact"`).
- **Wiarygodność geograficzna**: Współrzędne `coordinates` MUSZĄ mieścić się w granicach województwa dolnośląskiego (`lat`: `50.09..51.82`, `lng`: `14.81..17.80`) z uczciwie oznaczoną precyzją geokodowania (`"exact_building"` | `"street"` | `"city_verified"`).

### II. Architektura Static-First PWA (Zero-Backend Static Hosting)

Aplikacja jest w 100% statyczną aplikacją internetową typu Progressive Web App (Static-First PWA), zaprojektowaną do bezproblemowego wdrożenia na dowolnym standardowym hostingu współdzielonym (Apache / LiteSpeed / Nginx) poprzez proste wgranie katalogu `dist/` (np. przez FTP/SFTP) lub na GitHub Pages.

- **Zero backendu w produkcji**: Środowisko produkcyjne NIE wymaga Node.js, serwera aplikacyjnego, bazy danych ani kluczy API po stronie serwera.
- **Konfiguracja hostingu statycznego**: Build Vite używa względnych ścieżek (`base: './'`), a pakiet produkcyjny zawiera `public/.htaccess` zapewniający poprawne nagłówki cache (krótki cache / rewalidacja dla `placowki.json` i `sw.js`, długi immutable cache dla zhashowanych assetów) oraz obsługę routingu SPA bez błędów 404.
- **Twarda brama walidacji danych (Schema Gate)**: Plik `public/data/placowki.json` MUSI przejść walidację przeciwko `schemas/placowki.schema.json` (Ajv) oraz kontrolę spójności (`total_count === facilities.length`, unikalność `id`) przed KAŻDYM buildem produkcyjnym (`validate:data`) oraz w potoku CI GitHub Actions. Błąd walidacji przerywa budowanie.
- **Offline i prywatność (`localStorage`)**: Service Worker (`vite-plugin-pwa`) buforuje powłokę aplikacji i bazę `placowki.json`, umożliwiając przeglądanie i planowanie bez dostępu do sieci. Dane użytkownika (Planer/Shortlista, statusy rekrutacji, checklisty dokumentów, notatki) są przechowywane wyłącznie lokalnie w `localStorage` z możliwością eksportu i importu kopii zapasowej w formacie JSON. Brak trackerów i zewnętrznej analityki.

### III. Twarda Zgodność Formalna z UWr (NON-NEGOTIABLE)

Logika wyszukiwania, filtry, walidator terminów, panel szczegółów placówki oraz przewodnik formalny MUSZĄ być w 100% zgodne z aktualnymi aktami prawnymi Uniwersytetu Wrocławskiego dla obowiązkowych praktyk zawodowych z psychologii klinicznej i zdrowia (IV rok jednolitych studiów magisterskich, Instytut Psychologii, Wydział Nauk Historycznych i Pedagogicznych):
- **Zarządzenie Rektora UWr nr 187/2022** w sprawie organizacji praktyk zawodowych;
- **Zarządzenie Rektora UWr nr 109/2024** (wdrożenie Standardów Ochrony Małoletnich — tzw. Ustawa Kamilka);
- **Regulamin Praktyk WNHiP UWr (2023)**;
- **Regulamin Praktyk Instytutu Psychologii UWr (2025)**.

#### Zasady niepodlegające negocjacji (Hard Constraints)
1. **Wymiar godzinowy**: Minimum **105 godzin zegarowych**, maksymalnie **8 godzin dziennie** (tj. minimum **14 dni roboczych**, ok. 3 tygodnie).
2. **Tryb wyłącznie stacjonarny**: `mode: "onsite"` — 100% obecności w placówce. Oferty zdalne, online, webinary i kursy są bezwzględnie odrzucane i nie mogą trafić do bazy.
3. **Jedna placówka**: `supports_105h_single_site: true` — całych 105 godzin nie wolno dzielić między dwie różne placówki.
4. **Opiekun zakładowy będący psychologiem**: Placówka MUSI zatrudniać psychologa pełniącego rolę zakładowego opiekuna praktyk (`psychologist_supervisor_confirmed`).

#### Harmonogram i walidacja terminów na rok 2027
- **Zgłoszenie / rejestracja praktyki w IPS UWr**: nieprzekraczalny termin do **2027-05-30**.
- **Zakończenie realizacji praktyki**: nieprzekraczalny termin do **2027-09-30**.
- **Rozliczenie dokumentacji u opiekuna praktyk IPS**: nieprzekraczalny termin do **2027-10-15**.
- **Dopuszczalne okno realizacji w aplikacji**: `2027-02-01` .. `2027-09-30` (preferowane okna: od lutego 2027 w trakcie semestru letniego lub w okresie wakacyjnym lipiec–wrzesień 2027). Dowolny zakres `from–to` wybrany przez studenta w tym przedziale jest walidowany pod kątem liczby dni roboczych (z wyłączeniem weekendów i polskich dni ustawowo wolnych od pracy w 2027 r.) pod kątem spełnienia warunku $\text{dni\_robocze} \times 8\text{ h} \ge 105\text{ h}$ (tj. $\ge 14$ dni roboczych).

#### Trzy w pełni wspierane modele finansowe (`financial_model`)
1. `free` (**Bezpłatne**): Standardowy tryb praktyki nieodpłatnej zgodnie z **§ 7 ust. 3 Zarządzenia nr 187/2022** z dołączeniem **Deklaracji** (Zał. nr 5).
2. `employer_pays` (**Wynagradzane przez placówkę / staż płatny**): Dwie dopuszczalne ścieżki prawne:
   - zawarcie równoległej, odrębnej umowy cywilnoprawnej/o wynagrodzenie obok uczelnianej Umowy o organizacji praktyk (**§ 7 ust. 3 Zarządzenia nr 187/2022**), LUB
   - zaliczenie pracy zawodowej / płatnego stażu na poczet praktyki na podstawie **wniosku do Dziekana (Zał. nr 6, § 9)** złożonego obowiązkowo **PRZED rozpoczęciem** praktyki.
3. `student_pays` (**Odpłatne po stronie studenta**): Zgodnie z **§ 12 Zarządzenia nr 187/2022** UWr nie finansuje opłat pobieranych przez placówki. Student uiszcza opłatę bezpośrednio placówce, natomiast placówka nadal MUSI podpisać **Umowę o organizacji praktyk (Zał. nr 3)**, zapewnić zatrudnionego psychologa jako opiekuna zakładowego oraz poświadczyć Dziennik praktyk, Zaświadczenie (Zał. nr 7) i ankietę ewaluacyjną.
4. `unknown_verify` (**Do potwierdzenia**): Brak jednoznacznej informacji na stronach publicznych — aplikacja wyświetla wyraźne oznaczenie i automatycznie dołącza pytanie o ewentualną odpłatność w generatorze e-maila.

#### Formalności, dokumenty i koszty poboczne
- **Dokumenty obowiązkowe (każda placówka)**:
  - Ubezpieczenie **OC + NNW** (`requires_oc_nnw`);
  - **Skierowanie** (1 egzemplarz — data wystawienia **NIE może być późniejsza** niż data rozpoczęcia praktyki);
  - **Umowa o organizacji praktyk** (Zał. nr 3 — **2 egzemplarze drukowane dwustronnie**, `requires_uwr_agreement`);
  - **Program praktyk z psychologii klinicznej i zdrowia** (**2 egzemplarze drukowane dwustronnie**);
  - **Deklaracja** (Zał. nr 5 — przy trybie nieodpłatnym);
  - **Dziennik praktyk**;
  - **Zaświadczenie o odbyciu praktyk** (Zał. nr 7);
  - **2 ankiety ewaluacyjne** (studenta oraz zakładowego opiekuna praktyk).
- **Zaświadczenie o niekaralności z KRK (`requires_krk`)**: Wymagane **WYŁĄCZNIE** w placówkach pracujących z osobami małoletnimi (Ustawa Kamilka, Zarządzenie Rektora UWr nr 109/2024; opłata skarbowa **30 PLN**; punkt KRK we Wrocławiu: Sąd Okręgowy, **ul. Podwale 30, pok. 90**).
- **Wymagania szpitalno-sanitarne**: Książeczka/orzeczenie do celów sanitarno-epidemiologicznych (`requires_sanepid`), szczepienie przeciw WZW B (`requires_wzw_b`), zaświadczenie lekarskie o zdolności (`requires_medical_clearance`), własny fartuch medyczny i obuwie zmienne (`requires_own_coat_shoes`).

#### Kontakty organizacyjne Instytutu Psychologii UWr
- **Koordynator podpisujący skierowania i umowy**: **dr Magdalena Nawrat** (pok. 36, Instytut Psychologii UWr).
- **Uczelniani opiekunowie praktyk (psychologia kliniczna i zdrowia)**:
  - Studia stacjonarne (nazwiska **A–K**): **mgr Karolina Olejnik**;
  - Studia stacjonarne (nazwiska **L–Ż**): **dr Joanna Krawczyk**;
  - Studia niestacjonarne: **dr Małgorzata Włodarczyk**.

### IV. Anti-Slop UI/UX i Ergonomia Kliniczna (Booking-Style Utility)

Interfejs użytkownika ma charakter profesjonalnego, spokojnego narzędzia roboczego wzorowanego na ergonomii Booking.com, a nie strony marketingowej:

- **Czytelna hierarchia informacji**: Pasek wyszukiwania (miejsce + zakres dat 2027 z walidacją godzin + szybki przycisk), lewy panel filtrów z licznikami na żywo, widok podzielony Lista + Mapa (Desktop Split-View) oraz przełącznik Lista / Mapa + szuflada filtrów na urządzeniach mobilnych.
- **Spokojna paleta kliniczna i wysoki kontrast (WCAG AA)**: Głęboki granat kliniczny (navy `#0F2942` / `#163A5F`), medyczny szmaragd/turkus (teal/emerald `#0D7A6F` / `#0F766E`), jasne płótno tła (`#F6F8FA` / `#FFFFFF`), wyraźne obramowania i czytelne etykiety statusów.
- **Zakaz AI-Slop**: Brak zbędnych gradientów neonowych, brak sztucznych sekcji marketingowych (hero slogans, fałszywych opinii, fikcyjnych ocen gwiazdkowych), brak niepotwierdzonych liczb. Każda odznaka i metryka na karcie odpowiada rzeczywistemu polu ze schematu `placowki.schema.json`.
- **Dostępność i obsługa klawiaturą**: Semantyczny HTML, atrybuty ARIA na szufladach/filtrach/zakładkach, widoczny focus ring, pełna responsywność od `360px` (mobile) do `1440px+` (desktop).

## Standardy Jakości i Bramy Weryfikacyjne (Quality Gates)

Przed każdym mergem na gałąź `main` oraz przed wdrożeniem produkcyjnym projekt MUSI spełniać wszystkie poniższe bramy:

1. **Walidacja danych JSON Schema**: `npm.cmd run validate:data` przechodzi z kodem wyjścia `0` (Ajv przeciwko `schemas/placowki.schema.json` + test unikalności `id` + zgodność `metadata.total_count` + brak niedozwolonych trybów online).
2. **Kontrola typów TypeScript**: `npx.cmd tsc --noEmit` bez żadnych błędów.
3. **Testy automatyczne (Vitest)**: Testy jednostkowe i komponentowe obejmujące walidator dni roboczych 2027 (wraz ze świętami), silnik filtrowania i sortowania, generator e-maili (dla wszystkich modeli finansowych i przypadku `email: null`), logikę Planera / eksportu-importu `localStorage` oraz spójność bazy placówek.
4. **Build produkcyjny PWA**: `npm.cmd run build` generuje kompletny, samowystarczalny katalog `dist/` (z `manifest.webmanifest`, Service Workerem, ikonami PNG/SVG, `.htaccess` i `data/placowki.json`).
5. **Audyt CI (GitHub Actions)**: Automatyczny workflow `.github/workflows/ci.yml` uruchamia walidację danych, typecheck, testy i build przy każdym pushu i Pull Requeście.

## Governance

- Niniejsza Konstytucja ma pierwszeństwo nad wszystkimi dokumentami pomocniczymi, planami i implementacjami w repozytorium.
- Wszelkie zmiany kontraktu danych w `schemas/placowki.schema.json` wymagają jednoczesnej aktualizacji `specs/001-booking-praktyk-dolny-slask/data-model.md`, typów TypeScript w `src/types/` oraz skryptu walidacyjnego.
- Odstępstwa od zasad UWr (Zasada III) lub Zasady Zero Halucynacji (Zasada I) są niedopuszczalne i blokują akceptację zmian.
- Aktualizacja Konstytucji wymaga podbicia wersji semantycznej (`MAJOR.MINOR.PATCH`) oraz odnotowania daty ostatniej zmiany.

**Version**: 1.0.0 | **Ratified**: 2027-01-01 | **Last Amended**: 2027-01-01
