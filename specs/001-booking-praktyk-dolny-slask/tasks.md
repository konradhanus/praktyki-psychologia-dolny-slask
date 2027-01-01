---
description: "Detailed actionable task breakdown for 001-booking-praktyk-dolny-slask"
---

# Tasks: Praktyki Psychologia UWr — Dolny Śląsk (Static PWA)

**Input**: Design documents in `specs/001-booking-praktyk-dolny-slask/` (`spec.md`, `data-model.md`, `plan.md`) oraz kontrakt `schemas/placowki.schema.json`.  
**Prerequisites**: Konstytucja w `.specify/memory/constitution.md` zatwierdzona.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Zadanie równoległe (oddzielne pliki, brak blokujących zależności).
- **[Story]**: Powiązanie z User Story (`US1`–`US8`) z `spec.md`.
- Uwaga środowiskowa (Windows PowerShell 5.1): używać `npm.cmd` / `npx.cmd`.

---

## Phase 1: Spec Kit, Repo & Data Contract (Completed by Wave 1 Architect)

**Purpose**: Inicjalizacja repozytorium Git/GitHub, Spec Kit, Konstytucji, specyfikacji 001 oraz kontraktu JSON Schema.

- [x] T001 Skonfigurować gałąź `main`, repozytorium GitHub `praktyki-psychologia-dolny-slask` i `.gitignore`
- [x] T002 Zainicjalizować GitHub Spec Kit i spisać Konstytucję w `.specify/memory/constitution.md`
- [x] T003 [P] Utworzyć rygorystyczny schemat danych w `schemas/placowki.schema.json`
- [x] T004 [P] Spisać `specs/001-booking-praktyk-dolny-slask/spec.md`, `data-model.md`, `plan.md`, `tasks.md`

---

## Phase 2: Deep Web Research & Verified Dataset Compilation (Wave 1–2)

**Purpose**: Zbudowanie w 100% zweryfikowanej, wolnej od halucynacji bazy placówek w `public/data/placowki.json`.

- [ ] T005 [P] Przeprowadzić weryfikację webową szpitali i oddziałów psychiatrycznych we Wrocławiu (shard `wro-psychiatria`)
- [ ] T006 [P] Przeprowadzić weryfikację webową oddziałów somatycznych szpitali we Wrocławiu z psychologiem (shard `wro-somatyczne`)
- [ ] T007 [P] Przeprowadzić weryfikację webową szpitali psychiatrycznych i oddziałów na Dolnym Śląsku poza Wrocławiem (shard `ds-psychiatria`)
- [ ] T008 [P] Przeprowadzić weryfikację webową CZP NFZ, ośrodków uzależnień, hospicjów, centrów Alzheimera i klinik na Dolnym Śląsku (shard `wro-ds-czp-kliniki`)
- [ ] T009 Scalić 4 shardy badawcze, usunąć duplikaty, zweryfikować współrzędne (Dolny Śląsk) i linki źródłowe oraz wygenerować `public/data/placowki.json` (depends on T005–T008)

**Checkpoint**: `public/data/placowki.json` gotowy do twardej walidacji Ajv.

---

## Phase 3: Foundational App Infrastructure & Schema Gate

**Purpose**: Szkielet Vite + React 19 + TypeScript + Tailwind + PWA + bramka walidacji danych + podstawowe typy i stałe domenowe.

- [ ] T010 Zainicjalizować projekt w `package.json`, `tsconfig.json`, `vite.config.ts` (`base: './'`, `vite-plugin-pwa`), `index.html` i `src/index.css` (paleta kliniczna navy/emerald/light canvas)
- [ ] T011 [P] Zaimplementować skrypt walidacji danych `scripts/validate-data.mjs` (Ajv przeciwko `schemas/placowki.schema.json`, unikalność `id`, `metadata.total_count === facilities.length`, reguły `onsite`/`105h`) i podpiąć jako `validate:data` oraz `prebuild` w `package.json`
- [ ] T012 [P] Utworzyć konfigurację hostingu statycznego `public/.htaccess` (MIME, kompresja, `Cache-Control`, nagłówki bezpieczeństwa)
- [ ] T013 [P] Zaprojektować autorskie logo `public/favicon.svg` i wygenerować ikony PWA (`public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) przez `scripts/generate-icons.mjs`
- [ ] T014 [P] Zdefiniować typy TypeScript w `src/types/facility.ts`, `src/types/filters.ts`, `src/types/planner.ts`
- [ ] T015 [P] Zdefiniować polskie etykiety domenowe w `src/data/labels.ts` oraz stałe prawne UWr 2027, święta PL 2027 i kontakty IPS w `src/data/uwrRules.ts`
- [ ] T016 Zaimplementować hook ładowania danych `src/hooks/useFacilities.ts` oraz hook stanu sieci `src/hooks/useOnlineStatus.ts`

**Checkpoint**: `npm.cmd run validate:data` i `npx.cmd tsc --noEmit` przechodzą bez błędów; fundament aplikacji gotowy.

---

## Phase 4: User Story 1 — Wyszukiwarka Booking-Style & Walidator 2027 (Priority: P1) 🎯 MVP

**Goal**: Pasek wyszukiwania z natychmiastowym dopasowaniem lokalizacji/nazwy oraz kalkulatorem dni roboczych 2027 (105 h / maks. 8 h dziennie / święta PL 2027 / terminy IPS).

**Independent Test**: Testy jednostkowe `tests/unit/dateValidator.test.ts` i testy komponentowe `tests/components/SearchBar.test.tsx`.

- [ ] T017 [P] [US1] Zaimplementować moduł `src/lib/dateValidator.ts` (dni robocze, święta PL 2027: 29.03, 03.05, 27.05, walidacja `>= 14` dni / `105 h`, okno `2027-02-01..2027-09-30`, alert rejestracji `2027-05-30`, gotowe presety okien)
- [ ] T018 [P] [US1] Napisać testy jednostkowe w `tests/unit/dateValidator.test.ts` (wszystkie warunki brzegowe 13 vs 14 dni, święta, odwrócone daty, okno poza 2027)
- [ ] T019 [US1] Zbudować komponent `src/components/SearchBar.tsx` (ergonomia Booking.com: pole tekstowe, zakres dat `od–do`, presety, wizualny status walidacji 105 h i alerty terminów IPS) (depends on T017)

---

## Phase 5: User Story 2 — Filtry Fasetowe z Licznikami na Żywo i Sortowanie (Priority: P1) 🎯 MVP

**Goal**: Deterministyczne filtrowanie wielowymiarowe z dynamicznymi licznikami przy każdej opcji oraz sortowanie kliniczne.

**Independent Test**: Testy jednostkowe `tests/unit/filterEngine.test.ts` sprawdzające normalizację polskich znaków, filtry fasetowe, liczniki i wszystkie tryby sortowania.

- [ ] T020 [P] [US2] Zaimplementować silnik filtrowania, liczników na żywo i sortowania w `src/lib/filterEngine.ts` (normalizacja PL, priorytety 1/2/3, 7 kategorii, 15 podkategorii, Wrocław + 5 dzielnic, suwak km, 4 modele finansowe, KRK, sanepid, opiekun psycholog, historyczne UWr, dostępność w wybranych miesiącach)
- [ ] T021 [P] [US2] Napisać testy jednostkowe w `tests/unit/filterEngine.test.ts`
- [ ] T022 [US2] Zbudować komponent `src/components/FilterSidebar.tsx` (panel boczny na desktopie + wysuwana szuflada z przyciskiem „Zastosuj” na mobile) (depends on T020)
- [ ] T023 [US2] Zbudować komponent `src/components/ActiveFilterChips.tsx` (aktywne tagi z usuwaniem pojedynczym/zbiorczym, licznik wyników, selektor sortowania i przełącznik widoku Split/Lista/Mapa) (depends on T020)

---

## Phase 6: User Story 3 — Widok Split-View (Desktop) & Przełącznik Lista/Mapa z Leaflet Hover-Sync (Priority: P1) 🎯 MVP

**Goal**: Karty placówek oraz interaktywna mapa Dolnego Śląska z klastrowaniem i dwukierunkową synchronizacją hover/klik.

**Independent Test**: Weryfikacja w przeglądarce na 1440px (Split-View + hover-sync) i 375px (przełącznik Lista/Mapa + poprawne `invalidateSize()`).

- [ ] T024 [P] [US3] Zbudować komponent karty `src/components/FacilityCard.tsx` (zwięzły układ kliniczny: nazwa, oddział, miasto/dzielnica/km, odznaki priorytetu, modelu finansowego, KRK, historyczne UWr, status weryfikacji, przycisk Planera i otwarcia szczegółów)
- [ ] T025 [P] [US3] Zbudować komponent mapy `src/components/FacilityMap.tsx` (Leaflet + `leaflet.markercluster`, kolorowe markery wg `priority_tier`, legenda, obsługa `hoveredFacilityId` / `selectedFacilityId`, popup z przyciskiem „Szczegóły”, przycisk „Dopasuj widok”, bezpieczna obsługa offline i `ResizeObserver` / `invalidateSize`)
- [ ] T026 [US3] Zintegrować układ Split-View (desktop) i przełącznik Lista/Mapa (mobile) w `src/App.tsx` i `src/components/Header.tsx` (depends on T019, T022, T023, T024, T025)

**Checkpoint**: Działające MVP wyszukiwarki, filtrów, listy i mapy z hover-sync.

---

## Phase 7: User Story 4 — Panel Szczegółów Placówki z Instrukcją Prawną UWr i Checklistą (Priority: P1)

**Goal**: Pełna karta informacyjna placówki z dynamiczną instrukcją dla modelu finansowego, źródłami weryfikacji i interaktywną checklistą w `localStorage`.

**Independent Test**: Test komponentowy `tests/components/FacilityDrawer.test.tsx` (3 modele finansowe, KRK warunkowo, zapis checklisty).

- [ ] T027 [P] [US4] Zaimplementować generator dynamicznej checklisty per placówka w `src/lib/checklistBuilder.ts`
- [ ] T028 [P] [US4] Zaimplementować warstwę trwałego zapisu `src/lib/storage.ts` (odczyt/zapis `localStorage` dla Planera, checklist i profilu studenta + bezpieczna obsługa `QuotaExceededError`)
- [ ] T029 [US4] Zbudować panel boczny `src/components/FacilityDrawer.tsx` (dane adresowe i linki mapowe, blok prawny UWr dla `free`/`employer_pays`/`student_pays`/`unknown_verify`, siatka wymagań w tym KRK ul. Podwale 30 pok. 90, dane kontaktowe, sekcja źródeł weryfikacji, interaktywna checklista, obsługa klawisza `Escape` i hash URL `#placowka/<id>`) (depends on T027, T028)
- [ ] T030 [US4] Napisać testy komponentowe dla `FacilityDrawer` w `tests/components/FacilityDrawer.test.tsx` (depends on T029)

---

## Phase 8: User Story 5 — Generator Polskiego E-maila Aplikacyjnego (Priority: P2)

**Goal**: Kontekstowy generator formalnej wiadomości aplikacyjnej po polsku z kopiowaniem do schowka i linkiem `mailto:`.

**Independent Test**: Testy jednostkowe `tests/unit/emailGenerator.test.ts` obejmujące wszystkie `financial_model`, niepotwierdzone wymagania i przypadek `email: null`.

- [ ] T031 [P] [US5] Zaimplementować generator wiadomości i budowanie URL `mailto:` w `src/lib/emailGenerator.ts`
- [ ] T032 [P] [US5] Napisać testy jednostkowe w `tests/unit/emailGenerator.test.ts`
- [ ] T033 [US5] Zbudować panel `src/components/EmailGeneratorPanel.tsx` (edycja danych studenta, podgląd na żywo, „Kopiuj temat”, „Kopiuj treść” z toastem, „Otwórz w programie pocztowym” z obsługą `email: null`) i osadzić w `FacilityDrawer.tsx` (depends on T029, T031)

---

## Phase 9: User Story 6 — Mój Planer / Shortlista CRM + Eksport/Import JSON (Priority: P2)

**Goal**: Pełny lokalny CRM do zarządzania aplikacjami do placówek z bezpiecznym eksportem i importem kopii zapasowej JSON.

**Independent Test**: Testy jednostkowe `tests/unit/storage.test.ts` (dodawanie, zmiana statusu, notatki, roundtrip eksport→import, odrzucanie uszkodzonego JSON).

- [ ] T034 [P] [US6] Zaimplementować eksport i walidowany import `PlannerBackupV1` (tryb scalenia i zastąpienia) w `src/lib/storage.ts` oraz hook `src/hooks/usePlanner.ts`
- [ ] T035 [P] [US6] Napisać testy jednostkowe w `tests/unit/storage.test.ts`
- [ ] T036 [US6] Zbudować zakładkę `src/components/PlannerView.tsx` (podsumowanie statusów pipeline, filtrowanie po statusie, edycja statusu i notatek, pasek postępu checklisty, eksport/import JSON z komunikatami błędów i sukcesu) i podpiąć w `src/App.tsx` (depends on T034)

---

## Phase 10: User Story 7 — Przewodnik Formalny UWr (Priority: P2)

**Goal**: Przejrzysta zakładka referencyjna z pełnym zestawem zasad UWr, osią czasu 2027, dokumentami, tabelą modeli finansowych, KRK i kontaktami IPS.

**Independent Test**: Weryfikacja obecności wszystkich kluczowych aktów prawnych, terminów i kontaktów IPS w `UwrGuideView`.

- [ ] T037 [P] [US7] Zbudować zakładkę `src/components/UwrGuideView.tsx` na bazie `src/data/uwrRules.ts` (4 twarde zasady, oś czasu 2027, porównanie 3 modeli finansowych, komplet dokumentów z liczbą egzemplarzy i drukiem dwustronnym, instrukcja KRK 30 PLN ul. Podwale 30 pok. 90, kontakty: dr Magdalena Nawrat pok. 36, mgr Karolina Olejnik A–K, dr Joanna Krawczyk L–Ż, dr Małgorzata Włodarczyk) i podpiąć w `src/App.tsx`

---

## Phase 11: User Story 8 — PWA Offline, CI & Final QA Gate (Priority: P3)

**Goal**: Weryfikacja pracy offline, instalowalności PWA, jakości kodu, dokumentacji wdrożeniowej FTP i automatycznego CI.

- [ ] T038 [P] [US8] Skonfigurować Workbox / `vite-plugin-pwa` w `vite.config.ts` (precache app shell + runtime cache dla `data/placowki.json`, poprawne ikony w `manifest.webmanifest`) oraz baner offline w `src/components/Header.tsx`
- [ ] T039 [P] Napisać test integralności bazy `tests/unit/datasetIntegrity.test.ts` (weryfikacja `public/data/placowki.json` w ramach zestawu testów Vitest)
- [ ] T040 [P] Utworzyć potok GitHub Actions `.github/workflows/ci.yml` (`npm.cmd ci`, `validate:data`, `tsc --noEmit`, `vitest run`, `npm.cmd run build`)
- [ ] T041 [P] Napisać kompletną dokumentację projektu i instrukcję wdrożenia FTP/Apache/GitHub Pages w `README.md`
- [ ] T042 Uruchomić pełną bramę QA: `npm.cmd run validate:data`, `npx.cmd tsc --noEmit`, `npm.cmd run test`, `npm.cmd run build` oraz zweryfikować działającą aplikację w przeglądarce (desktop 1440px, mobile 375px, tryb offline, mapa, Planer, Przewodnik UWr) (depends on T009, T030, T033, T036, T037, T038, T039)

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Spec Kit & Schema)** → wykonana pierwsza, dostarcza kontrakt dla wszystkich dalszych faz.
- **Phase 2 (Swarm Research)** i **Phase 3 (Foundational App)** mogą postępować równolegle; **T009** (finalne `public/data/placowki.json`) zamyka bramkę walidacji przed końcowym QA (**T042**).
- **Phase 4–7 (P1 Core / MVP)** zależą od **Phase 3**; ich moduły domenowe (`dateValidator`, `filterEngine`, `checklistBuilder`, `storage`) można realizować równolegle (`[P]`).
- **Phase 8–10 (P2 Features)** budują na `FacilityDrawer` i `storage` oraz integrują zakładki `Mój Planer` i `Przewodnik UWr`.
- **Phase 11 (PWA, CI & QA)** zamyka projekt pełną weryfikacją automatyczną i wizualną.

### MVP Checkpoint
Po ukończeniu Faz 1–7 aplikacja stanowi w pełni działające MVP (wyszukiwarka 2027, filtry z licznikami, Split-View z mapą Leaflet + hover-sync, szczegóły placówki z instrukcją UWr i checklistą). Fazy 8–11 dopełniają produkt o generator maili, Planer CRM z eksportem/importem, Przewodnik UWr, tryb PWA offline i CI.
