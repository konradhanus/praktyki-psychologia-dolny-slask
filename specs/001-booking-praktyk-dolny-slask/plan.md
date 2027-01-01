# Implementation Plan: Praktyki Psychologia UWr — Dolny Śląsk (Static PWA)

**Branch**: `001-booking-praktyk-dolny-slask` (integracja na `main`) | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

---

## Summary

Zbudowanie w 100% statycznej aplikacji PWA (zero backendu w produkcji) wzorowanej ergonomicznie na Booking.com dla studentów IV roku psychologii klinicznej i zdrowia UWr, umożliwiającej wyszukiwanie, filtrowanie z licznikami na żywo, eksplorację na mapie Leaflet (z klastrowaniem i hover-sync), sprawdzanie twardych wymogów formalnych UWr (105 h / max 8 h dziennie / stacjonarnie / 1 placówka / 3 modele finansowe), generowanie polskich e-maili aplikacyjnych oraz zarządzanie własnym Planerem CRM w `localStorage` (z eksportem/importem JSON). Dane placówek powstają w równoległym procesie głębokiego researchu wieloagentowego (Multi-Agent Swarm) z rygorystyczną walidacją JSON Schema (Ajv) w czasie budowania i CI.

---

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode), Node.js v24.x (wyłącznie build/test/CI — brak Node w produkcji)

**Primary Dependencies**:
- `react` 19 + `react-dom` 19
- `vite` (build tool z `base: './'`)
- `tailwindcss` (v4 lub v3 + PostCSS/Autoprefixer — czysta paleta kliniczna)
- `lucide-react` (spójny, czytelny zestaw ikon UI)
- `leaflet` + `leaflet.markercluster` (wraz z `@types/leaflet` i `@types/leaflet.markercluster` lub bezpiecznym wrapperem TS)
- `vite-plugin-pwa` (Workbox — generowanie Service Workera i `manifest.webmanifest`)
- `ajv` (walidacja `public/data/placowki.json` względem `schemas/placowki.schema.json`)

**Storage**:
- Katalog placówek: statyczny plik `public/data/placowki.json`
- Stan użytkownika: `window.localStorage` (`praktyki_uwr_planner_v1`, `praktyki_uwr_checklists_v1`, `praktyki_uwr_student_profile_v1`) + ręczny eksport/import JSON

**Testing**: `vitest` + `@testing-library/react` + `@testing-library/jest-dom` + `jsdom` + skrypt walidacji danych `scripts/validate-data.mjs`

**Target Platform**: Współczesne przeglądarki desktopowe i mobilne (Chrome, Edge, Firefox, Safari iOS/macOS) + instalowalne PWA; hosting statyczny FTP (Apache / LiteSpeed z `.htaccess`, Nginx lub GitHub Pages)

**Project Type**: Static-First Single Page Progressive Web App (frontend-only)

**Performance Goals**:
- Czas filtrowania/sortowania + przeliczania liczników fasetowych `< 50 ms`
- First Contentful Paint `< 1.5 s` na łączu 4G
- Płynne renderowanie mapy i klastrowania (60 fps) z leniwą aktualizacją rozmiaru (`invalidateSize`)

**Constraints**:
- Zero backendu, zero sekretów, zero płatnych API (darmowe kafelki OpenStreetMap)
- `base: './'` w Vite dla 100% przenośności na dowolny podkatalog lub domenę główną serwera FTP
- Rygorystyczna zgodność ze schematem `schemas/placowki.schema.json` (Zero Hallucinations)
- Środowisko deweloperskie Windows PowerShell 5.1 (`npm.cmd` / `npx.cmd`)

**Scale/Scope**: 60–110 zweryfikowanych placówek/oddziałów klinicznych w województwie dolnośląskim, 3 główne zakładki (`Wyszukiwarka`, `Mój Planer`, `Przewodnik UWr`), panel szczegółów (Drawer), pełne wsparcie offline.

---

## Constitution Check

| Zasada Konstytucji | Brama Weryfikacyjna (Gate) | Status Planu |
| --- | --- | --- |
| **I. Zero Halucynacji Danych** | Walidacja `schemas/placowki.schema.json` (Ajv) + wymóg `source_urls.length >= 1` + zakaz fikcyjnych danych + ręczny/automatyczny audyt shardów badawczych | PASS |
| **II. Architektura Static-First PWA** | `base: './'`, brak backendu, `public/.htaccess`, `vite-plugin-pwa` z cache dla `data/placowki.json`, `prebuild` uruchamiający `validate:data`, GitHub Actions CI | PASS |
| **III. Twarda Zgodność Formalna UWr** | Stałe `mode: "onsite"` i `supports_105h_single_site: true` w schemacie, walidator 2027 (14 dni roboczych / 105 h + święta PL 2027 + terminy 30.05 / 30.09 / 15.10), instrukcje dla 3 modeli finansowych, checklista KRK/sanepid, Przewodnik UWr z kontaktami IPS | PASS |
| **IV. Anti-Slop UI/UX** | Paleta kliniczna (navy `#0F2942`, teal/emerald `#0D7A6F`, light canvas `#F6F8FA`), ergonomia Booking.com (Split-View + mobile toggle), brak marketingowego szumu i fałszywych ocen, testy dostępności i responsywności | PASS |

---

## Static Hosting & Deployment Strategy

1. **Ścieżki względne (`base: './'`)**: Konfiguracja `vite.config.ts` ustawia `base: './'`, dzięki czemu cały `dist/` można wgrać zarówno w katalog główny domeny (`https://domena.pl/`), jak i w podkatalog (`https://domena.pl/praktyki/`), bez przebudowywania.
2. **Brak routingu serwerowego wymagającego rewrite'ów dla zakładek**: Nawigacja zakładek (`Wyszukiwarka`, `Mój Planer`, `Przewodnik UWr`) oraz głębokie linki do placówek (`#placowka/<id>`) opierają się na stanie aplikacji / URL hash (`window.location.hash`), co gwarantuje 0 błędów 404 na każdym hostingu statycznym (nawet bez `mod_rewrite`).
3. **Konfiguracja `public/.htaccess` (Apache / LiteSpeed)**:
   - Kompresja Gzip/Brotli (`mod_deflate`) dla `.html`, `.js`, `.css`, `.json`, `.svg`, `.webmanifest`.
   - Poprawne typy MIME (`application/manifest+json` dla `.webmanifest`, `application/json` dla `.json`).
   - Polityka nagłówków `Cache-Control`:
     - `index.html`, `sw.js`, `manifest.webmanifest`: `no-cache, must-revalidate` (natychmiastowe wykrywanie nowych wydań).
     - `data/placowki.json`: `public, max-age=300, must-revalidate` (świeże aktualizacje bazy).
     - `assets/*` (zhashowane przez Vite): `public, max-age=31536000, immutable`.
   - Podstawowe nagłówki bezpieczeństwa: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
4. **Gotowość FTP**: Po `npm.cmd run build` wystarczy przesłać zawartość katalogu `dist/` na serwer docelowy (lub wdrożyć artefakt przez GitHub Pages).

---

## Multi-Agent Swarm Research & Verification Workflow

Proces tworzenia projektu jest zorganizowany w 4 spójne fale robocze (Swarm Waves):

```text
Wave 1 (Parallel)
├── spec-architect         → Git/GitHub, Spec Kit, Konstytucja, specs/001/*, schemas/placowki.schema.json
├── wro-psychiatria        → Głęboki research: szpitale i oddziały psychiatryczne Wrocław (shard JSON)
├── wro-somatyczne         → Głęboki research: oddziały somatyczne szpitali Wrocław z psychologiem (shard JSON)
├── ds-psychiatria         → Głęboki research: szpitale psychiatryczne i oddziały Dolny Śląsk (shard JSON)
└── wro-ds-czp-kliniki     → Głęboki research: CZP NFZ, uzależnienia, hospicja, Alzheimer, kliniki (shard JSON)
        │
        ▼
Wave 2 (Data Merge & QA Gate)
└── data-curator           → Scalenie 4 shardów, deduplikacja po nazwie/adresie/oddziale, weryfikacja
                             współrzędnych i linków, zapis public/data/placowki.json, test Ajv Schema Gate
        │
        ▼
Wave 3 (Frontend Architecture & Implementation)
├── app-core-builder       → Scaffold Vite + React 19 + TS + Tailwind + PWA + domena (dateValidator,
│                            filterEngine, emailGenerator, plannerStorage, uwrGuideData) + ikony SVG/PNG
└── ui-map-builder         → Layout Booking-style, SearchBar 2027, FilterSidebar + MobileDrawer,
                             SplitView + Leaflet/MarkerCluster Hover-Sync, FacilityDrawer, Planner, Guide
        │
        ▼
Wave 4 (Verification, Polish & CI)
└── qa-verifier            → Testy jednostkowe/komponentowe Vitest, walidacja danych, tsc, build PWA,
                             weryfikacja renderowania w przeglądarce (desktop + mobile + offline), CI yml
```

---

## Project Structure

### Documentation (this feature)

```text
specs/001-booking-praktyk-dolny-slask/
├── spec.md              # Pełna specyfikacja funkcjonalna (US1–US8, FR, SC, Edge Cases)
├── data-model.md        # Kontrakt placowki.json, localStorage, eksport JSON, kalendarz 2027
├── plan.md              # Ten plik — architektura techniczna, hosting statyczny, Swarm workflow
└── tasks.md             # Podział na zadania wdrożeniowe z zależnościami i oznaczeniami [P]
```

### Source Code (repository root)

```text
F:\Github\praktyki\
├── .github/
│   └── workflows/
│       └── ci.yml                       # Walidacja schematu, tsc, Vitest, build PWA
├── .specify/
│   └── memory/
│       └── constitution.md              # Konstytucja projektu (4 filary)
├── schemas/
│   └── placowki.schema.json             # Rygorystyczny kontrakt JSON Schema Draft-07
├── scripts/
│   ├── validate-data.mjs                # Bramka Ajv + unikalność id + total_count + reguły UWr
│   └── generate-icons.mjs               # Generowanie ikon PNG PWA z autorskiego logo SVG
├── public/
│   ├── .htaccess                        # Reguły Apache/LiteSpeed dla hostingu statycznego
│   ├── data/
│   │   └── placowki.json                # Zweryfikowana baza placówek Dolnego Śląska
│   ├── favicon.svg                      # Autorskie logo SVG (kliniczny znak nawigacji/psychologii)
│   └── icons/
│       ├── icon-192.png
│       ├── icon-512.png
│       ├── icon-maskable-512.png
│       └── apple-touch-icon.png
├── src/
│   ├── main.tsx                         # Punkt wejścia + rejestracja PWA SW
│   ├── App.tsx                          # Główny layout, nawigacja zakładek, stan globalny
│   ├── index.css                        # Tailwind + tokeny palety klinicznej + style Leaflet
│   ├── types/
│   │   ├── facility.ts                  # Typy 1:1 ze schematem placowki.schema.json
│   │   ├── filters.ts                   # Typy stanu filtrów, sortowania i liczników fasetowych
│   │   └── planner.ts                   # Typy Planera, checklist i kopii zapasowej JSON
│   ├── data/
│   │   ├── labels.ts                    # Polskie etykiety kategorii, podkategorii, statusów i dzielnic
│   │   └── uwrRules.ts                  # Stałe UWr 2027, święta PL 2027, instrukcje finansowe, kontakty IPS
│   ├── lib/
│   │   ├── dateValidator.ts             # Kalkulator dni roboczych 2027 i walidator 105 h / 8 h dziennie
│   │   ├── filterEngine.ts              # Wyszukiwanie PL, filtry fasetowe, live counts, sortowanie
│   │   ├── emailGenerator.ts            # Generator formalnego maila PL + URL mailto:
│   │   ├── checklistBuilder.ts          # Dynamiczna checklista per placówka (KRK, sanepid, finanse)
│   │   └── storage.ts                   # Bezpieczna obsługa localStorage + eksport/import JSON
│   ├── hooks/
│   │   ├── useFacilities.ts             # Pobieranie i stan ładowania ./data/placowki.json
│   │   ├── usePlanner.ts                # Reaktywny stan Planera i checklist
│   │   └── useOnlineStatus.ts           # Wykrywanie trybu offline dla banera PWA
│   └── components/
│       ├── Header.tsx                   # Nawigacja zakładek, logo, licznik Planera, wskaźnik offline
│       ├── SearchBar.tsx                # Pasek Booking-style + picker dat 2027 + presety + badge walidacji
│       ├── FilterSidebar.tsx            # Panel filtrów z licznikami na żywo (desktop + mobile drawer)
│       ├── ActiveFilterChips.tsx        # Chipy aktywnych filtrów + selektor sortowania + przełącznik widoku
│       ├── FacilityCard.tsx             # Zwięzła, kliniczna karta placówki z badge'ami i hover-sync
│       ├── FacilityMap.tsx              # Mapa Leaflet + MarkerCluster + legenda + hover/select sync
│       ├── FacilityDrawer.tsx           # Panel szczegółów placówki + instrukcja UWr + checklista + email
│       ├── EmailGeneratorPanel.tsx      # Edytor pól nadawcy, podgląd maila, kopiuj i mailto:
│       ├── PlannerView.tsx              # Zakładka Mój Planer (pipeline, notatki, eksport/import JSON)
│       └── UwrGuideView.tsx             # Zakładka Przewodnik UWr (zasady, oś czasu, dokumenty, kontakty)
├── tests/
│   ├── unit/
│   │   ├── dateValidator.test.ts
│   │   ├── filterEngine.test.ts
│   │   ├── emailGenerator.test.ts
│   │   ├── storage.test.ts
│   │   └── datasetIntegrity.test.ts
│   └── components/
│       ├── SearchBar.test.tsx
│       └── FacilityDrawer.test.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

**Structure Decision**: Zastosowano układ pojedynczego projektu frontendowego (Single Project Static PWA) w katalogu głównym repozytorium z wydzielonym katalogiem `schemas/` (wspólny kontrakt dla agentów badawczych i CI) oraz `scripts/` (narzędzia build-time). Eliminuje to zbędną złożoność monorepo przy zachowaniu czystej separacji warstwy domenowej (`src/lib/`), danych (`public/data/`), komponentów UI (`src/components/`) i testów (`tests/`).

---

## Complexity Tracking

Brak naruszeń Konstytucji Projektu. Wszystkie wybrane komponenty (Leaflet + MarkerCluster, `vite-plugin-pwa`, Ajv) są bezpośrednio uzasadnione wymaganiami funkcjonalnymi i pracują w 100% po stronie klienta / czasu budowania.
