# Data Model: Praktyki Psychologia UWr — Dolny Śląsk

**Feature Branch**: `001-booking-praktyk-dolny-slask`  
**Schema Source of Truth**: [`schemas/placowki.schema.json`](../../schemas/placowki.schema.json)  
**Runtime Dataset Path**: `public/data/placowki.json`

---

## 1. Statyczny Kontrakt Danych (`public/data/placowki.json`)

Plik `public/data/placowki.json` jest jedynym źródłem prawdy dla katalogu placówek w aplikacji. Jego struktura jest rygorystycznie wymuszana przez JSON Schema Draft-07 (`schemas/placowki.schema.json`) oraz walidator uruchamiany przed każdym buildem (`scripts/validate-data.mjs`).

### 1.1 Obiekt Główny (`FacilitiesDataset`)

| Pole | Typ | Wymagane | Opis i ograniczenia |
| --- | --- | --- | --- |
| `metadata` | `DatasetMetadata` | Tak | Metadane wersji, weryfikacji i podstawy prawnej zbioru. |
| `facilities` | `Facility[]` | Tak | Tablica zweryfikowanych placówek (`minItems: 1`). Wszystkie `id` muszą być unikalne; `facilities.length === metadata.total_count`. |

### 1.2 Metadane Zbioru (`DatasetMetadata`)

| Pole | Typ | Wymagane | Format / Reguła |
| --- | --- | --- | --- |
| `version` | `string` | Tak | Wersja semantyczna zbioru (np. `"1.0.0"`). |
| `generated_at` | `string` | Tak | ISO 8601 ze strefą czasową (np. `"2027-01-01T18:00:00Z"`). |
| `last_verified_date` | `string` | Tak | Najnowsza data weryfikacji w formacie `YYYY-MM-DD`. |
| `region` | `string` | Tak | Obszar geograficzny (np. `"Województwo dolnośląskie"`). |
| `uwr_academic_year` | `string` | Tak | Rok akademicki UWr (np. `"2026/2027"`). |
| `total_count` | `integer` | Tak | Całkowita liczba rekordów (`>= 1`), musi być równa `facilities.length`. |
| `rules_reference` | `string \| string[]` | Tak | Podstawy prawne UWr (Zarządzenie Rektora 187/2022, 109/2024, Regulamin WNHiP 2023, Regulamin IPS UWr 2025). |

### 1.3 Rekord Placówki (`Facility`)

Wszystkie 26 pól poniżej są **wymagane** (`additionalProperties: false`).

#### Identyfikacja i klasyfikacja kliniczna

| Pole | Typ | Reguły walidacji |
| --- | --- | --- |
| `id` | `string` | Unikalny identyfikator kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`, dł. 3–120). |
| `name` | `string` | Oficjalna nazwa podmiotu leczniczego / instytucji (`minLength: 2`). |
| `department_name` | `string` | Nazwa konkretnego oddziału, poradni lub komórki klinicznej (`minLength: 2`). |
| `category` | `FacilityCategory` | Enum (7 wartości): `"psychiatric_hospital"` \| `"hospital_ward"` \| `"czp_nfz"` \| `"addiction_center"` \| `"hospice_palliative"` \| `"neuropsychiatry_rehab"` \| `"clinic_private_public"`. |
| `subcategories` | `FacilitySubcategory[]` | Niepusta tablica unikalnych wartości (`minItems: 1`) z 15-elementowego słownika: `"psychiatria_calodobowa"`, `"psychiatria_dzienna"`, `"psychiatria_dzieci_mlodziezy"`, `"psychogeriatria_alzheimer"`, `"neurologia"`, `"onkologia"`, `"rehabilitacja"`, `"ginekologia_poloznictwo"`, `"pediatria"`, `"somatyka"`, `"czp"`, `"uzaleznienia"`, `"hospicjum"`, `"poradnia_zp"`, `"psychoterapia_kliniczna"`. |
| `priority_tier` | `1 \| 2 \| 3` | `1` = szpital/oddział psychiatryczny; `2` = inny oddział szpitalny z psychologiem; `3` = CZP NFZ / poradnia / uzależnienia / hospicjum / neuropsychiatria. |

#### Lokalizacja i geokodowanie

| Pole | Typ | Reguły walidacji |
| --- | --- | --- |
| `city` | `string` | Nazwa miejscowości (`minLength: 2`). |
| `is_wroclaw` | `boolean` | `true` wyłącznie dla Wrocławia. |
| `district` | `WroclawDistrict \| null` | Dla Wrocławia jedna z 5 dzielnic: `"Krzyki"` \| `"Fabryczna"` \| `"Psie Pole"` \| `"Śródmieście"` \| `"Stare Miasto"` (lub `null` w wyjątkowych przypadkach); dla `is_wroclaw === false` **MUSI być `null`**. |
| `county` | `string` | Powiat (np. `"m. Wrocław"`, `"wałbrzyski"`, `"jeleniogórski"`). |
| `address` | `string` | Ulica i numer budynku (`minLength: 2`). |
| `postal_code` | `string` | Polski kod pocztowy (`^\d{2}-\d{3}$`). |
| `coordinates` | `Coordinates` | `{ lat: 50.09..51.82, lng: 14.81..17.80, geocode_precision: "exact_building" \| "street" \| "city_verified" }`. |
| `distance_from_wroclaw_km` | `number` | `0` dla `is_wroclaw === true`; liczba `> 0` dla `is_wroclaw === false`. |

#### Zgodność formalna UWr i finanse

| Pole | Typ | Reguły walidacji |
| --- | --- | --- |
| `mode` | `"onsite"` | Stała wartość `"onsite"`. Praktyki online są blokowane przez schemat. |
| `supports_105h_single_site` | `true` | Stała wartość `true`. Brak podziału 105 h na dwie placówki. |
| `psychologist_supervisor_confirmed` | `boolean` | `true`, jeśli źródła publiczne wprost potwierdzają zatrudnionego psychologa/zespół psychologów; `false` wymaga potwierdzenia przy aplikacji. |
| `financial_model` | `FinancialModel` | `"free"` \| `"employer_pays"` \| `"student_pays"` \| `"unknown_verify"`. |
| `fee_details` | `string` | Niepusty opis faktyczny warunków finansowych albo dokładnie `"do_potwierdzenia"`. |
| `fee_amount_pln` | `number \| null` | Kwota w PLN (`>= 0`) jeśli publicznie znana (np. dla `student_pays` lub `free` = `0`), w przeciwnym razie `null`. |
| `uwr_historical_site` | `boolean` | `true`, jeśli placówka jest udokumentowanym historycznym miejscem praktyk klinicznych studentów UWr. |

#### Wymagania formalne i medyczne (`requirements`)

Typ pomocniczy: `TriStateRequirement = boolean | "do_potwierdzenia"`.

| Pole | Typ | Znaczenie |
| --- | --- | --- |
| `requires_uwr_agreement` | `boolean` | Wymóg podpisania Umowy o organizacji praktyk (Zał. nr 3 UWr). |
| `requires_oc_nnw` | `boolean` | Wymóg ubezpieczenia OC + NNW studenta. |
| `requires_krk` | `TriStateRequirement` | Zaświadczenie z KRK (Ustawa Kamilka, 30 PLN) — `true` dla pracy z małoletnimi, `false` gdy wyłącznie dorośli, `"do_potwierdzenia"` gdy niejednoznaczne. |
| `requires_sanepid` | `TriStateRequirement` | Badania / orzeczenie do celów sanitarno-epidemiologicznych. |
| `requires_wzw_b` | `TriStateRequirement` | Szczepienie przeciw WZW typu B. |
| `requires_medical_clearance` | `TriStateRequirement` | Zaświadczenie lekarskie o zdolności do odbycia praktyk. |
| `requires_own_coat_shoes` | `TriStateRequirement` | Własny fartuch medyczny i obuwie zmienne. |
| `additional_notes` | `string \| null` | Dodatkowe zweryfikowane wymogi (np. zaświadczenie o statusie studenta, CV, list motywacyjny) lub `null`. |

#### Dostępność (`availability`)

| Pole | Typ | Znaczenie |
| --- | --- | --- |
| `type` | `"continuous" \| "seasonal" \| "do_potwierdzenia"` | Tryb przyjmowania praktykantów. |
| `available_months` | `number[]` | Tablica unikalnych numerów miesięcy `1..12` (może być pusta `[]` dla `"do_potwierdzenia"`). |
| `lead_time_days` | `integer \| null` | Zalecane wyprzedzenie aplikacji w dniach (`>= 0`) lub `null`. |
| `lead_time_note` | `string` | Zwięzła, faktyczna wskazówka dot. wyprzedzenia zgłoszenia (niepusta). |

#### Kontakt (`contact`)

| Pole | Typ | Reguły |
| --- | --- | --- |
| `department` | `string` | Dział/komórka przyjmująca zgłoszenia (np. „Dział Kadr i Szkoleń”, „Sekretariat Kliniki”). |
| `email` | `string \| null` | Zweryfikowany adres e-mail (`^[^@\s]+@[^@\s]+\.[^@\s]+$`) albo `null`. |
| `phone` | `string \| null` | Zweryfikowany numer telefonu (`minLength: 5`) albo `null`. |
| `contact_form_url` | `string \| null` | Link `https://...` do oficjalnego formularza zgłoszeniowego albo `null`. |
| `application_instructions` | `string` | Faktyczny opis procedury zgłoszenia ze źródeł publicznych (niepusty). |

#### Weryfikacja i pochodzenie (`verification`) oraz opis (`summary_pl`)

| Pole | Typ | Reguły |
| --- | --- | --- |
| `verification.status` | `"verified_internship_page" \| "verified_general_contact"` | Czy znaleziono dedykowaną podstronę o praktykach studenckich, czy zweryfikowano oficjalny kontakt podmiotu. |
| `verification.website` | `string` | Oficjalna strona główna placówki (`^https?://\S+$`). |
| `verification.internship_page_url` | `string \| null` | Bezpośredni link do podstrony praktyk/staży lub `null`. |
| `verification.source_urls` | `string[]` | Co najmniej 1 unikalny, zweryfikowany adres URL (`minItems: 1`). |
| `verification.last_verified_at` | `string` | Data weryfikacji `YYYY-MM-DD`. |
| `verification.verification_notes` | `string` | Krótka notatka audytowa (co potwierdzono, a co wymaga kontaktu). |
| `summary_pl` | `string` | 2–3 rzeczowe zdania po polsku opisujące profil kliniczny i zakres placówki (`minLength: 10`). |

---

## 2. Modele Stanu Lokalnego (`localStorage`)

Wszystkie dane wprowadzone przez studenta przechowywane są wyłącznie w `window.localStorage` z jawnym wersjonowaniem kluczy.

### 2.1 Klucz `praktyki_uwr_planner_v1`

Przechowuje obiekt `PlannerStoreV1`:

```ts
export type PlannerStatus =
  | 'do_sprawdzenia'
  | 'wyslano_maila'
  | 'w_trakcie_ustalen'
  | 'skierowanie_zlozone'
  | 'przyjeta'
  | 'odrzucona';

export interface PlannerEntry {
  facilityId: string;
  status: PlannerStatus;
  notes: string;
  addedAt: string;   // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface PlannerStoreV1 {
  schemaVersion: 1;
  entries: Record<string, PlannerEntry>;
}
```

### 2.2 Klucz `praktyki_uwr_checklists_v1`

Przechowuje postęp formalnej checklisty per placówka (`ChecklistsStoreV1`):

```ts
export interface ChecklistsStoreV1 {
  schemaVersion: 1;
  /** facilityId -> { [checklistItemId]: boolean } */
  byFacility: Record<string, Record<string, boolean>>;
}
```

Kanoniczne identyfikatory kroków checklisty (generowane dynamicznie z `Facility`):
- `contact_confirmed`: „Potwierdzono przyjęcie na min. 105 h stacjonarnie (1 placówka) i opiekuna psychologa”
- `uwr_ips_registration`: „Zgłoszono praktykę w IPS UWr (najpóźniej do 30.05.2027)”
- `financial_doc`: krok zależny od `financial_model`:
  - `free`: „Przygotowano Deklarację praktyk nieodpłatnych (Zał. nr 5, § 7 ust. 3)”
  - `employer_pays`: „Ustalono odrębną umowę o wynagrodzenie (§ 7 ust. 3) LUB złożono wniosek do Dziekana (Zał. nr 6, § 9) PRZED rozpoczęciem”
  - `student_pays`: „Potwierdzono koszt opłaty (§ 12 — płatne przez studenta) oraz podpisanie Umowy UWr (Zał. nr 3)”
  - `unknown_verify`: „Potwierdzono warunki finansowe z placówką (bezpłatne / płatne / wynagradzane)”
- `uwr_referral`: „Odebrano Skierowanie podpisane przez dr Magdalenę Nawrat (pok. 36, 1 egz., data ≤ data rozpoczęcia)”
- `uwr_agreement_program`: „Wydrukowano dwustronnie Umowę o organizacji praktyk (Zał. nr 3, 2 egz.) i Program praktyk klinicznych (2 egz.)”
- `oc_nnw`: „Wykupiono aktualne ubezpieczenie OC + NNW na cały okres praktyk”
- `krk` *(tylko gdy `requires_krk !== false`)*: „Uzyskano zaświadczenie z KRK (Ustawa Kamilka, 30 PLN, Sąd Okręgowy ul. Podwale 30 pok. 90)” *(lub weryfikacja gdy `"do_potwierdzenia"`)*
- `sanepid` *(gdy `requires_sanepid !== false`)*: „Orzeczenie/książeczka sanitarno-epidemiologiczna”
- `wzw_b` *(gdy `requires_wzw_b !== false`)*: „Potwierdzenie szczepienia WZW B”
- `medical_clearance` *(gdy `requires_medical_clearance !== false`)*: „Zaświadczenie lekarskie o zdolności do praktyk”
- `coat_shoes` *(gdy `requires_own_coat_shoes !== false`)*: „Własny fartuch medyczny i obuwie zmienne”
- `settlement`: „Rozliczono Dziennik praktyk, Zaświadczenie (Zał. nr 7) i 2 ankiety u opiekuna IPS (do 15.10.2027)”

### 2.3 Klucz `praktyki_uwr_student_profile_v1`

Opcjonalne, lokalne dane pomocnicze dla generatora e-maili (nieobowiązkowe):

```ts
export interface StudentProfileV1 {
  schemaVersion: 1;
  fullName: string;
  phone: string;
  studyMode: 'stacjonarne' | 'niestacjonarne';
}
```

### 2.4 Format Eksportu i Importu (`PlannerBackupV1`)

Plik pobierany pod nazwą `planer-praktyki-uwr-YYYY-MM-DD.json`:

```ts
export interface PlannerBackupV1 {
  app: 'praktyki-psychologia-dolny-slask';
  schemaVersion: 1;
  exportedAt: string; // ISO 8601
  planner: PlannerStoreV1;
  checklists: ChecklistsStoreV1;
  studentProfile?: StudentProfileV1;
}
```

Walidacja przy imporcie sprawdza `app === 'praktyki-psychologia-dolny-slask'`, `schemaVersion === 1`, poprawność typów wpisów oraz dopuszczalne wartości `PlannerStatus`. Nieznane `facilityId` (np. po usunięciu rekordu w nowej wersji bazy) są bezpiecznie pomijane z komunikatem dla użytkownika.

---

## 3. Model Kalendarza i Walidacji Dni Roboczych 2027

### 3.1 Twarde Stałe UWr 2027

| Stała | Wartość | Podstawa |
| --- | --- | --- |
| `REQUIRED_HOURS` | `105` | Regulamin IPS UWr 2025 |
| `MAX_HOURS_PER_DAY` | `8` | Regulamin IPS UWr 2025 |
| `MIN_WORKING_DAYS` | `14` (`Math.ceil(105 / 8)`) | Regulamin IPS UWr 2025 |
| `WINDOW_START` | `"2027-02-01"` | Preferowane okno od lutego 2027 |
| `IPS_REGISTRATION_DEADLINE` | `"2027-05-30"` | Harmonogram IPS UWr 2027 |
| `INTERNSHIP_END_DEADLINE` | `"2027-09-30"` | Harmonogram IPS UWr 2027 |
| `SETTLEMENT_DEADLINE` | `"2027-10-15"` | Harmonogram IPS UWr 2027 |

### 3.2 Polskie Dni Ustawowo Wolne od Pracy w 2027 r. (w oknie realizacji i całym roku)

Wielkanoc w 2027 r. wypada **28 marca 2027** (niedziela).

| Data (`YYYY-MM-DD`) | Dzień tygodnia | Święto | Wpływ na dni robocze w oknie `02–09.2027` |
| --- | --- | --- | --- |
| `2027-01-01` | piątek | Nowy Rok | poza oknem |
| `2027-01-06` | środa | Święto Trzech Króli | poza oknem |
| `2027-03-28` | niedziela | Wielkanoc (I dzień) | weekend |
| `2027-03-29` | **poniedziałek** | **Poniedziałek Wielkanocny** | **wyłączony dzień roboczy** |
| `2027-05-01` | sobota | Święto Pracy | weekend |
| `2027-05-03` | **poniedziałek** | **Święto Konstytucji 3 Maja** | **wyłączony dzień roboczy** |
| `2027-05-16` | niedziela | Zielone Świątki | weekend |
| `2027-05-27` | **czwartek** | **Boże Ciało** | **wyłączony dzień roboczy** |
| `2027-08-15` | niedziela | Wniebowzięcie NMP | weekend |
| `2027-11-01` | poniedziałek | Wszystkich Świętych | poza oknem |
| `2027-11-11` | czwartek | Narodowe Święto Niepodległości | poza oknem |
| `2027-12-24` | piątek | Wigilia Bożego Narodzenia | poza oknem |
| `2027-12-25` | sobota | Boże Narodzenie (I dzień) | poza oknem |
| `2027-12-26` | niedziela | Boże Narodzenie (II dzień) | poza oknem |

### 3.3 Struktura Wyniku Walidatora (`WorkingDaysValidationResult`)

```ts
export interface WorkingDaysValidationResult {
  isValidOrder: boolean;          // from <= to
  isWithinUwrWindow: boolean;     // from >= 2027-02-01 && to <= 2027-09-30
  calendarDays: number;
  workingDays: number;
  maxPossibleHours: number;       // workingDays * 8
  meets105hRequirement: boolean;  // workingDays >= 14
  missingWorkingDays: number;     // Math.max(0, 14 - workingDays)
  recommendedDailyHours: number | null; // ceil(105 / workingDays * 10) / 10 if valid
  excludedHolidays: Array<{ date: string; name: string }>;
  startsAfterRegistrationDeadline: boolean; // from > 2027-05-30
  selectedMonths: number[];       // unikalne miesiące 1..12 pokrywane przez zakres
}
```
