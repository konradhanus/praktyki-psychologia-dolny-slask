# KlinikaPraktyk — Praktyki Psychologia UWr (Dolny Śląsk)

Statyczna aplikacja internetowa **PWA** (bez backendu w produkcji) w ergonomii wzorowanej na Booking.com do wyszukiwania, porównywania na mapie i planowania **obowiązkowych praktyk zawodowych z psychologii klinicznej i zdrowia** dla studentów IV roku jednolitych studiów magisterskich Instytutu Psychologii (Wydział Nauk Historycznych i Pedagogicznych, Uniwersytet Wrocławski) na terenie Wrocławia i województwa dolnośląskiego.

---

## Zweryfikowana baza placówek (stan na `2027-01-01`)

Wszystkie wpisy w [`public/data/placowki.json`](public/data/placowki.json) przeszły dwuetapową weryfikację źródeł publicznych (oficjalne strony placówek, BIP, NFZ/RPWDL), geokodowanie przez OSM Nominatim oraz automatyczną bramkę `scripts/validate-db.mjs --check-urls` (**0 błędów schematu, 0 martwych linków**):

| Metryka | Stan zweryfikowany |
| --- | --- |
| **Łączna liczba unikalnych placówek / oddziałów** | **88** (100% stacjonarnie, min. 105 h w 1 placówce) |
| **Zasięg geograficzny** | **54** we Wrocławiu (wszystkie 5 dzielnic: Krzyki 20, Psie Pole 12, Śródmieście 11, Fabryczna 7, Stare Miasto 4) + **34** w 24 innych miastach Dolnego Śląska (**25 miast łącznie**) |
| **Priorytety kliniczne** | **25** Priorytet 1 (szpitale i oddziały psychiatryczne) · **32** Priorytet 2 (inne oddziały szpitalne z psychologiem) · **31** Priorytet 3 (CZP NFZ, uzależnienia, hospicja, neuropsychiatria, poradnie) |
| **Modele finansowe** | **8** bezpłatnych (`free`) · **10** odpłatnych po stronie studenta (`student_pays`) · **0** wynagradzanych (`employer_pays`) · **70** do potwierdzenia (`unknown_verify`) |
| **Poziom weryfikacji i źródła** | **36** oficjalnych podstron praktyk (`verified_internship_page`) · **52** zweryfikowane kontakty ogólne (`verified_general_contact`) · **294** sprawdzone unikalne URL-e (**0 martwych**) |
| **Kwalifikacja UWr i geokodowanie** | **29** historycznych miejsc praktyk UWr · **84/88** potwierdzony opiekun psycholog · **88/88** precyzja geokodowania `exact_building` |

---

## Zgodność formalna z regulaminami UWr

Logika walidacji terminów, filtry, checklista dokumentów oraz zakładka **Przewodnik UWr** są oparte bezpośrednio na obowiązujących aktach uczelnianych:

- **Zarządzenie Rektora UWr nr 187/2022** w sprawie organizacji praktyk zawodowych
- **Zarządzenie Rektora UWr nr 109/2024** (Standardy Ochrony Małoletnich — Ustawa Kamilka / KRK)
- **Regulamin Praktyk WNHiP UWr (2023)**
- **Regulamin Praktyk Instytutu Psychologii UWr (2025)**

### Twarde wymogi wbudowane w aplikację i schemat bazy
- **Wymiar godzinowy**: minimum **105 godzin zegarowych**, maksymalnie **8 godzin dziennie** (tj. min. **14 dni roboczych**, ok. 3 tygodnie). Kalkulator w wyszukiwarce automatycznie wyklucza weekendy oraz polskie dni ustawowo wolne od pracy w 2027 r. (Poniedziałek Wielkanocny `29.03.2027`, Święto Konstytucji `03.05.2027`, Boże Ciało `27.05.2027`).
- **Tryb realizacji**: wyłącznie **100% stacjonarnie** (`mode: "onsite"` — oferty zdalne/online są odrzucane przez schemat walidacji).
- **Jedna placówka**: brak możliwości dzielenia 105 h między dwie placówki (`supports_105h_single_site: true`).
- **Opiekun zakładowy**: zatrudniony w placówce psycholog pełniący rolę opiekuna praktyk.
- **Kluczowe terminy IPS UWr na rok 2027**:
  - `01.02.2027` — otwarcie okna realizacji (semestr letni / wakacje),
  - **`30.05.2027`** — nieprzekraczalny termin zgłoszenia/rejestracji praktyki w IPS UWr (dotyczy również praktyk wakacyjnych!),
  - **`30.09.2027`** — ostateczny termin zakończenia realizacji 105 godzin,
  - **`15.10.2027`** — rozliczenie dokumentacji u uczelnianego opiekuna praktyk IPS.
- **Trzy w pełni wspierane modele finansowe**:
  1. **Bezpłatne (`free`)** — § 7 ust. 3 Zarz. 187/2022 + Deklaracja (Zał. nr 5).
  2. **Wynagradzane przez placówkę (`employer_pays`)** — odrębna umowa o wynagrodzenie obok Umowy UWr (§ 7 ust. 3) **LUB** zaliczenie pracy/płatnego stażu na podstawie wniosku do Dziekana (Zał. nr 6, § 9) złożonego **PRZED rozpoczęciem**.
  3. **Odpłatne po stronie studenta (`student_pays`)** — § 12 Zarz. 187/2022 (UWr nie pokrywa opłat; placówka nadal podpisuje Umowę Zał. nr 3, zapewnia opiekuna psychologa oraz potwierdza Dziennik, Zaświadczenie Zał. nr 7 i ankietę).
- **Kontakty organizacyjne IPS UWr**:
  - Skierowania i Umowy (Zał. nr 3): **dr Magdalena Nawrat** (pok. 36).
  - Opiekunowie praktyk klinicznych i zdrowia: **mgr Karolina Olejnik** (stacjonarne A–K), **dr Joanna Krawczyk** (stacjonarne L–Ż), **dr Małgorzata Włodarczyk** (niestacjonarne).
  - KRK (wyłącznie przy pracy z małoletnimi, opłata 30 zł): Sąd Okręgowy we Wrocławiu, **ul. Podwale 30, pok. 90**.

---

## Architektura Static-First PWA i GitHub Spec Kit

Projekt powstał w podejściu **Spec-Driven Development** (GitHub Spec Kit) oraz **Zero-Hallucination Data Policy**:

- **Konstytucja projektu**: [`.specify/memory/constitution.md`](.specify/memory/constitution.md)
- **Specyfikacja 001**: [`specs/001-booking-praktyk-dolny-slask/`](specs/001-booking-praktyk-dolny-slask/) (`spec.md`, `data-model.md`, `plan.md`, `tasks.md`)
- **Kontrakt danych JSON Schema**: [`schemas/placowki.schema.json`](schemas/placowki.schema.json)
- **Zweryfikowana baza placówek**: `public/data/placowki.json` (każdy rekord zawiera zweryfikowane `source_urls` i datę sprawdzenia; brak wymyślonych telefonów, maili ani stawek)
- **Stack**: React 19 + TypeScript (strict) + Vite 7 (`base: './'`) + Tailwind CSS 4 + Leaflet + MarkerCluster + `vite-plugin-pwa` (Workbox) + Vitest + Ajv
- **Prywatność**: zero backendu, zero cookies śledzących — Mój Planer (CRM), checklisty dokumentów oraz profil podpisu do generatora maili zapisywane są wyłącznie w `localStorage` z możliwością eksportu i importu kopii zapasowej w formacie JSON.

---

## Wdrożenie przez FTP na zwykły serwer hostingowy

Aplikacja buduje się do w 100% statycznego katalogu `dist/` (nie wymaga Node.js ani PHP na serwerze docelowym). Dzięki konfiguracji `base: './'` działa bez żadnych zmian zarówno w **domenie głównej** (`https://twojadomena.pl/`), jak i w **dowolnym podkatalogu** (`https://twojadomena.pl/praktyki/`).

### Hosting Apache / LiteSpeed (SeoHost, OVH, CyberFolks, cPanel, LH.pl, home.pl)

1. Zbuduj pakiet produkcyjny lokalnie (albo pobierz gotowy artefakt `klinikapraktyk-dist` z zakładki **GitHub Actions**):
   ```bash
   npm run build:strict
   ```
2. Otwórz klienta FTP/SFTP (np. **FileZilla** lub WinSCP) i **włącz wyświetlanie plików ukrytych** (w FileZilla: menu *Serwer → Wymuś wyświetlanie ukrytych plików*), aby nie pominąć pliku `.htaccess`.
3. Prześlij **całą zawartość** katalogu `dist/` do wybranego folderu na serwerze (np. `public_html/` dla domeny głównej lub `public_html/praktyki/` dla podkatalogu):
   - `index.html`
   - `.htaccess` *(kluczowy plik z regułami cache, MIME `.webmanifest`, kompresją i SPA fallback)*
   - `manifest.webmanifest`, `sw.js`, `workbox-*.js`
   - `favicon.svg`, `logo.svg`
   - katalogi `assets/`, `data/`, `icons/`
4. Otwórz stronę pod adresem **HTTPS** (wymagane przez przeglądarki do rejestracji Service Workera i instalacji PWA).

### Hosting Nginx (opcjonalnie)

Jeśli wdrażasz `dist/` na serwerze Nginx (gdzie `.htaccess` nie jest używany), dodaj do bloku `server`:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}

location ~* ^/(index\.html|sw\.js|registerSW\.js|manifest\.webmanifest)$ {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}

location = /data/placowki.json {
    add_header Cache-Control "public, max-age=300, must-revalidate";
}

location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
}
```

---

## Aktualizacja bazy placówek bez przebudowywania aplikacji

Dane placówek znajdują się w osobnym statycznym pliku `data/placowki.json` (z 5-minutowym cache HTTP oraz strategią `StaleWhileRevalidate` w Service Workerze). Aby zaktualizować adres, telefon, opłatę lub dodać nową placówkę **bez ponownego budowania całej aplikacji**:

1. Zaktualizuj plik `public/data/placowki.json` (pamiętaj o aktualizacji `metadata.total_count` oraz `metadata.last_verified_date` i podaniu prawdziwych `source_urls`).
2. Uruchom lokalną bramkę walidacji schematu i reguł UWr:
   ```bash
   npm run validate:db
   ```
   *(Opcjonalnie sprawdź również żywotność wszystkich adresów URL: `npm run validate:db:urls`)*
3. Po komunikacie `[PASS]` wgraj sam zaktualizowany plik `public/data/placowki.json` przez FTP w miejsce `data/placowki.json` na serwerze. Przeglądarki automatycznie pobiorą świeżą wersję w tle przy kolejnej wizycie.

---

## Komendy deweloperskie

> **Uwaga (Windows PowerShell 5.1)**: jeśli domyślna polityka wykonywania skryptów blokuje `npm.ps1`, używaj `npm.cmd` i `npx.cmd` zamiast `npm` i `npx`.

| Komenda | Opis |
| --- | --- |
| `npm install` | Instalacja zależności (Node.js ≥ 22 / 24) |
| `npm run dev` | Lokalny serwer deweloperski Vite |
| `npm run validate:db` | Rygorystyczna walidacja `public/data/placowki.json` (Ajv + granice Dolnego Śląska + reguły UWr + statystyki pokrycia) |
| `npm run validate:db:urls` | Walidacja bazy + równoległe sprawdzenie HTTP wszystkich linków źródłowych |
| `npm run typecheck` | Kontrola typów TypeScript (`tsc --noEmit`) |
| `npm run test` | Zestaw testów jednostkowych i komponentowych Vitest |
| `npm run build` | Kompilacja TypeScript + build statycznego PWA do `dist/` |
| `npm run build:strict` | Walidacja bazy (`validate:db`) + pełny build produkcyjny `dist/` |
| `npm run preview` | Podgląd produkcyjnego buildu `dist/` lokalnie |
| `npm run generate:icons` | Ponowne wygenerowanie ikon PNG PWA z wektorowego znaku KlinikaPraktyk |
