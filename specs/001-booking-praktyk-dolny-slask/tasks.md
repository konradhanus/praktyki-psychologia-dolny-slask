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

## Phase 1: Spec Kit, Repo & Data Contract (Completed)

**Purpose**: Inicjalizacja repozytorium Git/GitHub, Spec Kit, Konstytucji, specyfikacji 001 oraz kontraktu JSON Schema.

- [x] T001 Skonfigurować gałąź `main`, repozytorium GitHub `praktyki-psychologia-dolny-slask` i `.gitignore`
- [x] T002 Zainicjalizować GitHub Spec Kit i spisać Konstytucję w `.specify/memory/constitution.md`
- [x] T003 [P] Utworzyć rygorystyczny schemat danych w `schemas/placowki.schema.json`
- [x] T004 [P] Spisać `specs/001-booking-praktyk-dolny-slask/spec.md`, `data-model.md`, `plan.md`, `tasks.md`

---

## Phase 2: Deep Web Research & Verified Dataset Compilation (Completed — 88 Facilities)

**Purpose**: Zbudowanie w 100% zweryfikowanej, wolnej od halucynacji bazy placówek w `public/data/placowki.json`.

- [x] T005 [P] Przeprowadzić weryfikację webową i niezależny audyt szpitali i oddziałów psychiatrycznych we Wrocławiu (shard `wro-psychiatria`, 20 pozycji)
- [x] T006 [P] Przeprowadzić weryfikację webową i niezależny audyt oddziałów somatycznych szpitali we Wrocławiu z psychologiem (shard `wro-somatyczne`, 20 pozycji)
- [x] T007 [P] Przeprowadzić weryfikację webową i niezależny audyt szpitali psychiatrycznych i oddziałów na Dolnym Śląsku poza Wrocławiem (shard `ds-psychiatria`, 26 pozycji po audycie)
- [x] T008 [P] Przeprowadzić weryfikację webową i niezależny audyt CZP NFZ, ośrodków uzależnień, hospicjów, centrów Alzheimera i klinik na Dolnym Śląsku (shard `wro-ds-czp-kliniki`, 25 pozycji po audycie)
- [x] T009 Scalić 4 zaudytowane shardy badawcze, usunąć 3 pary duplikatów międzyshardowych, ulepszyć geokodowanie OSM Nominatim do 88/88 `exact_building`, zweryfikować 294 unikalne URL-e (0 martwych) oraz zapisać `public/data/placowki.json` (88 placówek: 54 Wrocław + 34 Dolny Śląsk, 25 miast)

**Checkpoint**: `public/data/placowki.json` przeszedł `scripts/validate-db.mjs --check-urls` (`[PASS]`, exit 0).

---

## Phase 3: Foundational App Infrastructure & Schema Gate (Completed)

**Purpose**: Szkielet Vite + React 19 + TypeScript + Tailwind + PWA + bramka walidacji danych + podstawowe typy i stałe domenowe.

- [x] T010 Zainicjalizować projekt w `package.json`, `tsconfig.json`, `vite.config.ts` (`base: './'`, `vite-plugin-pwa`), `index.html` i `src/index.css` (paleta kliniczna `#0F2C4C` / `#0D8A72` / `#F6F8FA` / `#C97A10`)
- [x] T011 [P] Zaimplementować skrypt walidacji danych `scripts/validate-db.mjs` (Ajv + `ajv-formats` przeciwko `schemas/placowki.schema.json`, unikalność `id` i `(name+department+address)`, granice Dolnego Śląska, `is_wroclaw`, reguły `onsite`/`105h`, `--check-urls` z rozróżnieniem `BOT_WALL` i `TLS_WARNING`, statystyki pokrycia) i podpiąć jako `validate:db` oraz `build:strict` w `package.json`
- [x] T012 [P] Utworzyć konfigurację hostingu statycznego `public/.htaccess` (MIME `.webmanifest`, kompresja, `Cache-Control`, nagłówki bezpieczeństwa, SPA fallback)
- [x] T013 [P] Zaprojektować autorskie logo `public/logo.svg` i `public/favicon.svg` oraz wygenerować ikony PWA (`public/icons/icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `apple-touch-icon.png`) przez `scripts/generate-icons.mjs`
- [x] T014 [P] Zdefiniować kompletny kontrakt typów TypeScript w `src/types/facility.ts`
- [x] T015 [P] Zdefiniować polskie etykiety domenowe, stałe prawne UWr 2027, 14 świąt PL 2027, 4 modele finansowe, dokumenty, KRK i kontakty IPS w `src/data/uwrRules.ts`
- [x] T016 Zaimplementować hook ładowania danych `src/hooks/useFacilities.ts` oraz hook stanu PWA/sieci `src/hooks/usePwaStatus.ts`

**Checkpoint**: `npm.cmd run validate:db` i `npx.cmd tsc --noEmit` przechodzą bez błędów; fundament aplikacji gotowy.

---

## Phase 4: User Story 1 — Wyszukiwarka Booking-Style & Walidator 2027 (Priority: P1) 🎯 MVP (Completed)

**Goal**: Pasek wyszukiwania z natychmiastowym dopasowaniem lokalizacji/nazwy oraz kalkulatorem dni roboczych 2027 (105 h / maks. 8 h dziennie / święta PL 2027 / terminy IPS).

- [x] T017 [P] [US1] Zaimplementować moduł `src/utils/dateValidation.ts` (dni robocze, święta PL 2027: 29.03, 03.05, 27.05, walidacja `>= 14` dni / `105 h`, okno `2027-02-01..2027-09-30`, alert rejestracji `2027-05-30`, presety okien, dopasowanie sezonowe)
- [x] T018 [P] [US1] Napisać testy jednostkowe w `tests/unit/dateValidation.test.ts` (9 testów: granica 13 vs 14 dni, święta 2027, odwrócone daty, okno poza 2027, przypomnienie 30.05, dostępność sezonowa)
- [x] T019 [US1] Zbudować komponent `src/components/SearchBar.tsx` (ergonomia Booking.com: fraza, zakres lokalizacji, dzielnice Wrocławia, miasta, suwak 0–150 km, zakres dat `od–do` + presety, live walidator 105 h, szybkie pigułki priorytetów)

---

## Phase 5: User Story 2 — Filtry Fasetowe z Licznikami na Żywo i Sortowanie (Priority: P1) 🎯 MVP (Completed)

**Goal**: Deterministyczne filtrowanie wielowymiarowe z dynamicznymi licznikami krzyżowymi przy każdej opcji oraz sortowanie kliniczne.

- [x] T020 [P] [US2] Zaimplementować silnik filtrowania, liczników krzyżowych na żywo (`computeFacetCounts`) i 7 trybów sortowania w `src/utils/filterAndSort.ts`
- [x] T021 [P] [US2] Napisać testy jednostkowe w `tests/unit/filterAndSort.test.ts` (8 testów: normalizacja PL, finanse, KRK/Sanepid, dzielnice/miasta/promień, sortowanie, cross-facet counts)
- [x] T022 [US2] Zbudować komponent `src/components/FilterSidebar.tsx` (panel boczny na desktopie + wysuwana szuflada mobilna z Escape i blokadą scrollu)
- [x] T023 [US2] Zaimplementować pasek aktywnych chipów filtrów, selektor sortowania i przełącznik widoku `Split / Lista / Mapa` w `src/App.tsx`

---

## Phase 6: User Story 3 — Widok Split-View (Desktop) & Przełącznik Lista/Mapa z Leaflet Hover-Sync (Priority: P1) 🎯 MVP (Completed)

**Goal**: Karty placówek oraz interaktywna mapa Dolnego Śląska z klastrowaniem i dwukierunkową synchronizacją hover/klik.

- [x] T024 [P] [US3] Zbudować komponent karty `src/components/FacilityCard.tsx` (akcent priorytetu, badge modelu finansowego z kwotą PLN, KRK/Sanepid/UWr/Psycholog, status Planera, weryfikacja, hover-sync)
- [x] T025 [P] [US3] Zbudować komponent mapy `src/components/FacilityMap.tsx` (Leaflet + `leaflet.markercluster`, kafelki CartoDB Voyager, kolorowe markery SVG wg kategorii, O(1) hover & cluster highlight sync, popup z przyciskiem „Zobacz szczegóły”, `ResizeObserver` `invalidateSize()`, legenda, „Dopasuj widok”)
- [x] T026 [US3] Zintegrować układ Split-View (desktop), mobilny pływający przełącznik `Pokaż mapę / Pokaż listę` i nawigację w `src/App.tsx` oraz `src/components/Header.tsx`

**Checkpoint**: Działające MVP wyszukiwarki, filtrów, listy i mapy z hover-sync.

---

## Phase 7: User Story 4 — Panel Szczegółów Placówki z Instrukcją Prawną UWr i Checklistą (Priority: P1) (Completed)

**Goal**: Pełna karta informacyjna placówki z dynamiczną instrukcją dla modelu finansowego, źródłami weryfikacji i interaktywną checklistą w `localStorage`.

- [x] T027 [P] [US4] Zaimplementować generator dynamicznej checklisty per placówka (`buildFacilityChecklist`) w `src/data/uwrRules.ts` + testy w `tests/unit/uwrRules.test.ts`
- [x] T028 [P] [US4] Zaimplementować warstwę trwałego zapisu `src/utils/storage.ts` (bezpieczna obsługa `localStorage` dla Planera, checklist i profilu studenta)
- [x] T029 [US4] Zbudować panel boczny `src/components/FacilityDetailDrawer.tsx` (sticky header, szybkie linki Google Maps/strony, instrukcja prawna UWr per model finansowy, siatka wymagań w tym KRK ul. Podwale 30 pok. 90, kontakt, źródła weryfikacji, interaktywna checklista z paskiem postępu, `Escape` i hash `#placowka/<id>`)
- [x] T030 [US4] Napisać test integracyjny UI obejmujący otwieranie `FacilityDetailDrawer`, weryfikację § 12, zapisywanie do Planera i nawigację zakładek w `tests/components/App.test.tsx`

---

## Phase 8: User Story 5 — Generator Polskiego E-maila Aplikacyjnego (Priority: P2) (Completed)

**Goal**: Kontekstowy generator formalnej wiadomości aplikacyjnej po polsku z kopiowaniem do schowka i linkiem `mailto:`.

- [x] T031 [P] [US5] Zaimplementować generator wiadomości i budowanie URL `mailto:` w `src/utils/emailGenerator.ts`
- [x] T032 [P] [US5] Napisać testy jednostkowe w `tests/unit/emailGenerator.test.ts` (4 testy: `free`, `student_pays`, `employer_pays`, `unknown_verify` + `email: null`)
- [x] T033 [US5] Zintegrować edytor danych nadawcy, podgląd na żywo, przycisk „Kopiuj mail” (z potwierdzeniem i fallbackiem) oraz link `mailto:` w `src/components/FacilityDetailDrawer.tsx`

---

## Phase 9: User Story 6 — Mój Planer / Shortlista CRM + Eksport/Import JSON (Priority: P2) (Completed)

**Goal**: Pełny lokalny CRM do zarządzania aplikacjami do placówek z bezpiecznym eksportem i importem kopii zapasowej JSON.

- [x] T034 [P] [US6] Zaimplementować eksport i walidowany import `PlannerBackupV1` (tryb `merge` i `replace`) w `src/utils/storage.ts` oraz reaktywny hook `src/hooks/usePlanner.ts`
- [x] T035 [P] [US6] Napisać testy jednostkowe w `tests/unit/storage.test.ts` (5 testów: CRUD, checklista, roundtrip eksport/import, odrzucanie uszkodzonego JSON, odzyskiwanie z zepsutego `localStorage`)
- [x] T036 [US6] Zbudować zakładkę `src/components/PlannerView.tsx` (6-etapowy pipeline, filtry statusów, notatki, postęp checklisty, eksport/import JSON) i podpiąć w `src/App.tsx`

---

## Phase 10: User Story 7 — Przewodnik Formalny UWr (Priority: P2) (Completed)

**Goal**: Przejrzysta zakładka referencyjna z pełnym zestawem zasad UWr, osią czasu 2027, dokumentami, tabelą modeli finansowych, KRK i kontaktami IPS.

- [x] T037 [P] [US7] Zbudować zakładkę `src/components/UwrGuideView.tsx` (oś czasu 2027, 4 akty prawne, 3 modele finansowe, tabela dokumentów z drukiem dwustronnym, KRK ul. Podwale 30 pok. 90, kontakty: dr Magdalena Nawrat pok. 36, mgr Karolina Olejnik A–K, dr Joanna Krawczyk L–Ż, dr Małgorzata Włodarczyk) i podpiąć w `src/App.tsx`

---

## Phase 11: User Story 8 — PWA Offline, CI & Final QA Gate (Priority: P3)

**Goal**: Weryfikacja pracy offline, instalowalności PWA, jakości kodu, dokumentacji wdrożeniowej FTP i automatycznego CI.

- [x] T038 [P] [US8] Skonfigurować Workbox / `vite-plugin-pwa` w `vite.config.ts` (precache app shell + `StaleWhileRevalidate` dla `data/placowki.json`, pełny polski `manifest.webmanifest`) oraz komponenty `src/components/PwaBanner.tsx` i `src/components/Header.tsx`
- [x] T039 [P] Zweryfikować integralność finalnej bazy `public/data/placowki.json` (88 placówek, 294 URL-e, 0 błędów) za pomocą `scripts/validate-db.mjs --check-urls`
- [x] T040 [P] Utworzyć potok GitHub Actions `.github/workflows/ci.yml` (`npm ci`, `validate:db`, `tsc --noEmit`, `npm test`, `npm run build`, weryfikacja i upload artefaktu `dist/`)
- [x] T041 [P] Napisać kompletną dokumentację projektu, statystyki bazy i instrukcję wdrożenia FTP/Apache/Nginx w `README.md`
- [x] T042 Przeprowadzić niezależną końcową weryfikację E2E w przeglądarce (`qa-verifier`: commit `5d7e382` — `validate:db` 88/88 `[PASS]`, Vitest 33/33, `build:strict` OK, headless Chrome desktop 1440×900 + mobile 390×844 + subpath `/subpath/` 0 błędów konsoli/HTTP, OSM tiles, walidator dat, filtry, Drawer/checklista/mail, Planer + reload `localStorage`, Przewodnik UWr, manifest/SW, GitHub Actions CI green)
