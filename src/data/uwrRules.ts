import type {
  ChecklistItemTemplate,
  DatePreset,
  Facility,
  FacilityCategory,
  FacilitySubcategory,
  FinancialModel,
  PlannerStatus,
  PolishHoliday2027,
  PriorityTier,
  SortOption,
  VerificationStatus,
  WroclawDistrict,
} from '../types/facility';

/* -------------------------------------------------------------------------- */
/* Core UWr Legal Acts & Hard Constraints                                     */
/* -------------------------------------------------------------------------- */

export interface UwrLegalAct {
  id: string;
  title: string;
  scope: string;
}

export const UWR_LEGAL_ACTS: readonly UwrLegalAct[] = [
  {
    id: 'zarz-187-2022',
    title: 'Zarządzenie Rektora UWr nr 187/2022',
    scope:
      'Zasady ogólne organizacji praktyk zawodowych na UWr (§ 7 ust. 3 tryb nieodpłatny i odrębna umowa o wynagrodzenie, § 9 zaliczenie pracy/stażu, § 12 brak pokrywania opłat studenckich przez uczelnię).',
  },
  {
    id: 'zarz-109-2024',
    title: 'Zarządzenie Rektora UWr nr 109/2024',
    scope:
      'Standardy Ochrony Małoletnich (tzw. Ustawa Kamilka) — obowiązek zaświadczenia z KRK wyłącznie przy praktykach z udziałem osób małoletnich.',
  },
  {
    id: 'reg-wnhip-2023',
    title: 'Regulamin Praktyk WNHiP UWr (2023)',
    scope:
      'Zasady wydziałowe dla Wydziału Nauk Historycznych i Pedagogicznych dotyczące skierowań, umów dwustronnych i rozliczania dokumentacji.',
  },
  {
    id: 'reg-ips-2025',
    title: 'Regulamin Praktyk Instytutu Psychologii UWr (2025)',
    scope:
      'Szczegółowe wymogi dla IV roku jednolitych studiów magisterskich (psychologia kliniczna i zdrowia): min. 105 h zegarowych, maks. 8 h/dzień, 100% stacjonarnie, 1 placówka, zatrudniony psycholog-opiekun.',
  },
] as const;

export const UWR_LIMITS = {
  REQUIRED_HOURS: 105,
  MAX_HOURS_PER_DAY: 8,
  MIN_WORKING_DAYS: 14, // Math.ceil(105 / 8)
  WINDOW_START: '2027-02-01',
  WINDOW_END: '2027-09-30',
  MODE_REQUIRED: 'onsite' as const,
  SINGLE_SITE_REQUIRED: true as const,
} as const;

export const UWR_DEADLINES_2027 = {
  WINDOW_START: '2027-02-01',
  IPS_REGISTRATION: '2027-05-30',
  INTERNSHIP_COMPLETION: '2027-09-30',
  DOCUMENT_SETTLEMENT: '2027-10-15',
} as const;

export interface UwrTimelineMilestone {
  date: string;
  dateLabel: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
}

export const UWR_TIMELINE_2027: readonly UwrTimelineMilestone[] = [
  {
    date: '2027-02-01',
    dateLabel: 'Od 1 lutego 2027',
    title: 'Otwarcie preferowanego okna realizacji',
    description:
      'Możliwość rozpoczęcia praktyk w trakcie semestru letniego (minimum 105 h zegarowych, maks. 8 h dziennie, 100% stacjonarnie w jednej placówce).',
    severity: 'info',
  },
  {
    date: '2027-05-30',
    dateLabel: 'Do 30 maja 2027',
    title: 'Nieprzekraczalny termin rejestracji praktyki w IPS UWr',
    description:
      'Należy zgłosić wybraną placówkę w Instytucie Psychologii — dotyczy również praktyk zaplanowanych na okres wakacyjny (lipiec–wrzesień). Data na Skierowaniu nie może być późniejsza niż data rozpoczęcia praktyki.',
    severity: 'critical',
  },
  {
    date: '2027-09-30',
    dateLabel: 'Do 30 września 2027',
    title: 'Ostateczny termin zakończenia realizacji 105 godzin',
    description:
      'Wszystkie 105 godzin zegarowych praktyki stacjonarnej musi zostać zrealizowane najpóźniej do końca września 2027 r.',
    severity: 'warning',
  },
  {
    date: '2027-10-15',
    dateLabel: 'Do 15 października 2027',
    title: 'Rozliczenie kompletu dokumentów u opiekuna IPS',
    description:
      'Złożenie podpisanego Dziennika praktyk, Zaświadczenia (Zał. nr 7) oraz 2 ankiet ewaluacyjnych u przypisanego uczelnianego opiekuna praktyk.',
    severity: 'critical',
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Official Polish Public Holidays in 2027 (Easter Sunday = 2027-03-28)       */
/* -------------------------------------------------------------------------- */

export const POLISH_HOLIDAYS_2027: readonly PolishHoliday2027[] = [
  { date: '2027-01-01', name: 'Nowy Rok', weekday: 'piątek', inInternshipWindow: false },
  { date: '2027-01-06', name: 'Święto Trzech Króli', weekday: 'środa', inInternshipWindow: false },
  { date: '2027-03-28', name: 'Wielkanoc (I dzień)', weekday: 'niedziela', inInternshipWindow: true },
  { date: '2027-03-29', name: 'Poniedziałek Wielkanocny', weekday: 'poniedziałek', inInternshipWindow: true },
  { date: '2027-05-01', name: 'Święto Pracy', weekday: 'sobota', inInternshipWindow: true },
  { date: '2027-05-03', name: 'Święto Konstytucji 3 Maja', weekday: 'poniedziałek', inInternshipWindow: true },
  { date: '2027-05-16', name: 'Zielone Świątki', weekday: 'niedziela', inInternshipWindow: true },
  { date: '2027-05-27', name: 'Boże Ciało', weekday: 'czwartek', inInternshipWindow: true },
  { date: '2027-08-15', name: 'Wniebowzięcie NMP', weekday: 'niedziela', inInternshipWindow: true },
  { date: '2027-11-01', name: 'Wszystkich Świętych', weekday: 'poniedziałek', inInternshipWindow: false },
  { date: '2027-11-11', name: 'Narodowe Święto Niepodległości', weekday: 'czwartek', inInternshipWindow: false },
  { date: '2027-12-24', name: 'Wigilia Bożego Narodzenia', weekday: 'piątek', inInternshipWindow: false },
  { date: '2027-12-25', name: 'Boże Narodzenie (I dzień)', weekday: 'sobota', inInternshipWindow: false },
  { date: '2027-12-26', name: 'Boże Narodzenie (II dzień)', weekday: 'niedziela', inInternshipWindow: false },
] as const;

export const DATE_PRESETS_2027: readonly DatePreset[] = [
  {
    id: 'from-feb-2027',
    label: 'Od lutego 2027 (semestr letni)',
    shortLabel: 'Od lutego 2027',
    from: '2027-02-01',
    to: '2027-06-30',
    description: 'Okno semestru letniego (luty–czerwiec 2027) z dużym zapasem dni roboczych.',
  },
  {
    id: 'summer-2027',
    label: 'Wakacje 2027 (lipiec–wrzesień)',
    shortLabel: 'Wakacje 2027',
    from: '2027-07-01',
    to: '2027-09-30',
    description: 'Okres wakacyjny — pamiętaj o rejestracji praktyki w IPS UWr do 30.05.2027.',
  },
  {
    id: 'full-window-2027',
    label: 'Całe okno do deadlinu UWr (luty–wrzesień)',
    shortLabel: 'Całe okno UWr',
    from: '2027-02-01',
    to: '2027-09-30',
    description: 'Pełny dopuszczalny termin realizacji praktyki do 30.09.2027.',
  },
  {
    id: 'compact-3w-jul-2027',
    label: 'Kompaktowe 3 tygodnie (lipiec 2027)',
    shortLabel: '3 tyg. · lipiec',
    from: '2027-07-05',
    to: '2027-07-23',
    description: '15 dni roboczych (maks. 120 h ≥ 105 h) — minimalny blok 3-tygodniowy.',
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Three UWr Financial Models + Unknown Verification Guide                    */
/* -------------------------------------------------------------------------- */

export interface FinancialModelGuide {
  model: FinancialModel;
  title: string;
  shortLabel: string;
  legalBasis: string;
  summary: string;
  requiredSteps: string[];
  requiredAnnexes: string[];
}

export const FINANCIAL_MODEL_GUIDES: Record<FinancialModel, FinancialModelGuide> = {
  free: {
    model: 'free',
    title: 'Praktyka bezpłatna (standardowy tryb UWr)',
    shortLabel: 'Bezpłatne',
    legalBasis: '§ 7 ust. 3 Zarządzenia Rektora UWr nr 187/2022 + Deklaracja (Zał. nr 5)',
    summary:
      'Placówka nie pobiera opłat od studenta ani nie wypłaca wynagrodzenia. Obowiązuje standardowy komplet dokumentów UWr wraz z Deklaracją o nieodpłatności.',
    requiredSteps: [
      'Uzyskaj wstępną zgodę placówki na min. 105 h stacjonarnie pod opieką zatrudnionego psychologa.',
      'Zarejestruj praktykę w IPS UWr najpóźniej do 30.05.2027.',
      'Odbierz Skierowanie (1 egz. — data wystawienia nie może być późniejsza niż start praktyki) podpisane przez dr Magdalenę Nawrat (pok. 36).',
      'Wydrukuj dwustronnie po 2 egzemplarze Umowy o organizacji praktyk (Zał. nr 3) i Programu praktyk z psychologii klinicznej i zdrowia oraz dołącz Deklarację (Zał. nr 5).',
      'Po zakończeniu rozlicz Dziennik praktyk, Zaświadczenie (Zał. nr 7) i 2 ankiety ewaluacyjne u opiekuna IPS do 15.10.2027.',
    ],
    requiredAnnexes: ['Zał. nr 3 (Umowa)', 'Zał. nr 5 (Deklaracja)', 'Zał. nr 7 (Zaświadczenie)'],
  },
  employer_pays: {
    model: 'employer_pays',
    title: 'Praktyka lub staż wynagradzany przez placówkę',
    shortLabel: 'Wynagradzane',
    legalBasis:
      '§ 7 ust. 3 (odrębna umowa o wynagrodzenie) LUB § 9 + Zał. nr 6 (wniosek do Dziekana PRZED rozpoczęciem) Zarządzenia nr 187/2022',
    summary:
      'Dwie w pełni legalne ścieżki na UWr: równoległa umowa o wynagrodzenie obok uczelnianej Umowy o organizacji praktyk albo zaliczenie płatnego stażu / pracy zawodowej przez Dziekana WNHiP.',
    requiredSteps: [
      'Ścieżka A (§ 7 ust. 3): podpisz z placówką standardową Umowę o organizacji praktyk UWr (Zał. nr 3, 2 egz. dwustronnie) oraz równoległą, odrębną umowę o wynagrodzenie bezpośrednio między Tobą a placówką.',
      'Ścieżka B (§ 9, Zał. nr 6): jeśli realizujesz płatny staż lub pracujesz na stanowisku zgodnym z programem praktyk klinicznych, złóż wniosek do Dziekana WNHiP (Zał. nr 6) OBOWIĄZKOWO PRZED rozpoczęciem praktyki.',
      'Potwierdź, że w placówce zatrudniony jest psycholog pełniący funkcję opiekuna i zrealizujesz min. 105 h stacjonarnie.',
      'Rozlicz wymagane potwierdzenia (Dziennik, Zaświadczenie Zał. nr 7 / zaświadczenie o zatrudnieniu i ankiety) w terminie do 15.10.2027.',
    ],
    requiredAnnexes: [
      'Zał. nr 3 (Ścieżka A) LUB Zał. nr 6 — Wniosek do Dziekana PRZED startem (Ścieżka B)',
      'Zał. nr 7 (Zaświadczenie)',
    ],
  },
  student_pays: {
    model: 'student_pays',
    title: 'Praktyka odpłatna po stronie studenta',
    shortLabel: 'Odpłatne (student)',
    legalBasis: '§ 12 Zarządzenia Rektora UWr nr 187/2022 (UWr nie pokrywa opłat)',
    summary:
      'Zgodnie z § 12 Zarządzenia nr 187/2022 Uniwersytet Wrocławski nie finansuje opłat pobieranych przez placówki. Student pokrywa opłatę bezpośrednio, ale pełna ścieżka formalna UWr nadal obowiązuje.',
    requiredSteps: [
      'Sprawdź dokładną kwotę i zasady płatności bezpośrednio w placówce (UWr nie refunduje kosztów — § 12).',
      'Upewnij się przed wpłatą, że placówka podpisze uczelnianą Umowę o organizacji praktyk (Zał. nr 3, 2 egz. dwustronnie), zapewni zatrudnionego psychologa jako opiekuna oraz potwierdzi 105 h stacjonarnie.',
      'Odbierz Skierowanie (1 egz., data nie późniejsza niż data rozpoczęcia) u dr Magdaleny Nawrat (pok. 36) i zgłoś praktykę w IPS do 30.05.2027.',
      'Po odbyciu praktyk uzyskaj podpisy opiekuna zakładowego w Dzienniku praktyk, na Zaświadczeniu (Zał. nr 7) oraz w ankiecie ewaluacyjnej i rozlicz w IPS do 15.10.2027.',
    ],
    requiredAnnexes: ['Zał. nr 3 (Umowa — nadal obowiązkowa!)', 'Zał. nr 7 (Zaświadczenie)'],
  },
  unknown_verify: {
    model: 'unknown_verify',
    title: 'Warunki finansowe nieopublikowane — wymagają potwierdzenia',
    shortLabel: 'Do potwierdzenia',
    legalBasis: 'Zarządzenie Rektora UWr nr 187/2022 (§ 7 ust. 3 / § 9 / § 12)',
    summary:
      'Placówka nie opublikowała na stronie jednoznacznej informacji o odpłatności lub bezpłatności praktyk. Zapytaj o to w pierwszym e-mailu lub rozmowie telefonicznej.',
    requiredSteps: [
      'Użyj wbudowanego generatora e-maila — automatycznie zawiera pytanie o ewentualne opłaty za realizację 105 h praktyk.',
      'Jeśli praktyka okaże się bezpłatna → zastosuj tryb § 7 ust. 3 + Deklaracja (Zał. nr 5).',
      'Jeśli placówka pobiera opłatę → pamiętaj o § 12 (opłata po stronie studenta, ale nadal wymagana Umowa Zał. nr 3 i psycholog-opiekun).',
      'Jeśli placówka oferuje wynagrodzenie → zastosuj odrębną umowę (§ 7 ust. 3) lub wniosek do Dziekana PRZED startem (Zał. nr 6, § 9).',
    ],
    requiredAnnexes: ['Zał. nr 3 (Umowa)', 'Zał. nr 5 lub Zał. nr 6 (zależnie od ustaleń)', 'Zał. nr 7'],
  },
};

/* -------------------------------------------------------------------------- */
/* Required Formalities, KRK & IPS UWr Contacts                               */
/* -------------------------------------------------------------------------- */

export interface UwrDocumentItem {
  id: string;
  name: string;
  copies: string;
  printRule: string;
  when: string;
  notes: string;
}

export const UWR_REQUIRED_DOCUMENTS: readonly UwrDocumentItem[] = [
  {
    id: 'oc-nnw',
    name: 'Ubezpieczenie OC + NNW studenta',
    copies: '1 polisa (do okazania)',
    printRule: 'Elektronicznie lub wydruk',
    when: 'Przed rozpoczęciem praktyki',
    notes: 'Obowiązkowe przez cały okres realizacji 105 h (obejmujące praktyki w podmiotach leczniczych).',
  },
  {
    id: 'skierowanie',
    name: 'Skierowanie na praktyki zawodowe',
    copies: '1 egzemplarz',
    printRule: 'Wydruk jednostronny',
    when: 'Przed rozpoczęciem — data wystawienia NIE MOŻE być późniejsza niż data startu!',
    notes: 'Podpisuje koordynator praktyk IPS UWr: dr Magdalena Nawrat (pok. 36).',
  },
  {
    id: 'umowa',
    name: 'Umowa o organizacji praktyk (Zał. nr 3)',
    copies: '2 egzemplarze',
    printRule: 'DRUK DWUSTRONNY obowiązkowy',
    when: 'Przed rozpoczęciem praktyki',
    notes: 'Jeden egzemplarz dla placówki, jeden dla UWr. Podpisuje dr Magdalena Nawrat (pok. 36) i dyrekcja placówki.',
  },
  {
    id: 'program',
    name: 'Program praktyk z psychologii klinicznej i zdrowia',
    copies: '2 egzemplarze',
    printRule: 'DRUK DWUSTRONNY obowiązkowy',
    when: 'Przed rozpoczęciem (załącznik do Umowy)',
    notes: 'Stanowi merytoryczną podstawę zadań realizowanych u zakładowego opiekuna psychologa.',
  },
  {
    id: 'deklaracja',
    name: 'Deklaracja praktyk nieodpłatnych (Zał. nr 5)',
    copies: '1 egzemplarz',
    printRule: 'Wydruk standardowy',
    when: 'Przed rozpoczęciem (przy trybie bezpłatnym § 7 ust. 3)',
    notes: 'Przy zaliczaniu pracy/płatnego stażu zastępowana wnioskiem do Dziekana (Zał. nr 6, § 9) składanym PRZED startem.',
  },
  {
    id: 'dziennik',
    name: 'Dziennik praktyk',
    copies: '1 egzemplarz',
    printRule: 'Wypełniany na bieżąco',
    when: 'W trakcie praktyki → rozliczenie do 15.10.2027',
    notes: 'Dokumentuje min. 105 h zegarowych (maks. 8 h/dzień) poświadczonych przez psychologa-opiekuna.',
  },
  {
    id: 'zaswiadczenie',
    name: 'Zaświadczenie o odbyciu praktyk (Zał. nr 7)',
    copies: '1 egzemplarz',
    printRule: 'Pieczęć placówki + podpis opiekuna',
    when: 'Po zakończeniu → rozliczenie do 15.10.2027',
    notes: 'Potwierdza zrealizowanie programu, liczby godzin i ocenę zakładowego opiekuna.',
  },
  {
    id: 'ankiety',
    name: 'Ankiety ewaluacyjne (student + opiekun zakładowy)',
    copies: '2 ankiety',
    printRule: 'Zgodnie z formularzem IPS',
    when: 'Po zakończeniu → rozliczenie do 15.10.2027',
    notes: 'Komplet 2 ankiet wymagany do wpisu zaliczenia u uczelnianego opiekuna praktyk.',
  },
] as const;

export const UWR_KRK_INFO = {
  legalBasis: 'Zarządzenie Rektora UWr nr 109/2024 (Standardy Ochrony Małoletnich — Ustawa Kamilka)',
  whenRequired: 'WYŁĄCZNIE w placówkach pracujących z osobami małoletnimi (dzieci i młodzież poniżej 18 r.ż.).',
  feePln: 30,
  wroclawOfficeName: 'Punkt Informacyjny Krajowego Rejestru Karnego — Sąd Okręgowy we Wrocławiu',
  wroclawAddress: 'ul. Podwale 30, pok. 90, 50-040 Wrocław',
  note: 'Dla oddziałów przyjmujących wyłącznie dorosłych pacjentów zaświadczenie z KRK nie jest wymagane.',
} as const;

export interface IpsContact {
  name: string;
  role: string;
  scope: string;
  location: string;
}

export const UWR_IPS_CONTACTS: readonly IpsContact[] = [
  {
    name: 'dr Magdalena Nawrat',
    role: 'Koordynator praktyk IPS UWr',
    scope: 'Podpisywanie Skierowań oraz Umów o organizacji praktyk (Zał. nr 3)',
    location: 'Instytut Psychologii UWr, pok. 36 (ul. Dawida 1, Wrocław)',
  },
  {
    name: 'mgr Karolina Olejnik',
    role: 'Uczelniany opiekun praktyk klinicznych i zdrowia',
    scope: 'Studia stacjonarne — studenci o nazwiskach A–K',
    location: 'Instytut Psychologii UWr',
  },
  {
    name: 'dr Joanna Krawczyk',
    role: 'Uczelniany opiekun praktyk klinicznych i zdrowia',
    scope: 'Studia stacjonarne — studenci o nazwiskach L–Ż',
    location: 'Instytut Psychologii UWr',
  },
  {
    name: 'dr Małgorzata Włodarczyk',
    role: 'Uczelniany opiekun praktyk klinicznych i zdrowia',
    scope: 'Studia niestacjonarne (wszystkie nazwiska)',
    location: 'Instytut Psychologii UWr',
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Polish UI Display Labels                                                   */
/* -------------------------------------------------------------------------- */

export const WROCLAW_DISTRICTS: readonly WroclawDistrict[] = [
  'Krzyki',
  'Fabryczna',
  'Psie Pole',
  'Śródmieście',
  'Stare Miasto',
] as const;

export const PRIORITY_LABELS: Record<PriorityTier, { short: string; full: string }> = {
  1: {
    short: 'Priorytet 1 · Psychiatria',
    full: 'Priorytet 1 — Szpitale i oddziały psychiatryczne',
  },
  2: {
    short: 'Priorytet 2 · Oddział szpitalny',
    full: 'Priorytet 2 — Inne oddziały szpitalne z psychologiem',
  },
  3: {
    short: 'Priorytet 3 · CZP / Poradnie / Ośrodki',
    full: 'Priorytet 3 — CZP NFZ, uzależnienia, hospicja, neuropsychiatria, poradnie',
  },
};

export const CATEGORY_LABELS: Record<FacilityCategory, string> = {
  psychiatric_hospital: 'Szpital / oddział psychiatryczny',
  hospital_ward: 'Oddział szpitalny (somatyczny)',
  czp_nfz: 'Centrum Zdrowia Psychicznego (CZP NFZ)',
  addiction_center: 'Ośrodek terapii uzależnień',
  hospice_palliative: 'Hospicjum / opieka paliatywna',
  neuropsychiatry_rehab: 'Neuropsychiatria / rehabilitacja / Alzheimer',
  clinic_private_public: 'Poradnia / centrum psychoterapii',
};

export const SUBCATEGORY_LABELS: Record<FacilitySubcategory, string> = {
  psychiatria_calodobowa: 'Psychiatria całodobowa',
  psychiatria_dzienna: 'Oddział dzienny psychiatryczny',
  psychiatria_dzieci_mlodziezy: 'Psychiatria dzieci i młodzieży',
  psychogeriatria_alzheimer: 'Psychogeriatria / choroba Alzheimera',
  neurologia: 'Neurologia / neuropsychologia',
  onkologia: 'Onkologia / psychoonkologia',
  rehabilitacja: 'Rehabilitacja kliniczna',
  ginekologia_poloznictwo: 'Ginekologia i położnictwo',
  pediatria: 'Pediatria',
  somatyka: 'Oddziały somatyczne / interna',
  czp: 'CZP (Punkt Zgłoszeniowo-Koordynacyjny)',
  uzaleznienia: 'Terapia uzależnień',
  hospicjum: 'Opieka hospicyjna i paliatywna',
  poradnia_zp: 'Poradnia Zdrowia Psychicznego (PZP)',
  psychoterapia_kliniczna: 'Psychoterapia kliniczna',
};

export const FINANCIAL_MODEL_LABELS: Record<FinancialModel, string> = {
  free: 'Bezpłatne',
  employer_pays: 'Wynagradzane przez placówkę',
  student_pays: 'Odpłatne (student)',
  unknown_verify: 'Opłaty: do potwierdzenia',
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  verified_internship_page: 'Zweryfikowana podstrona praktyk',
  verified_general_contact: 'Zweryfikowany oficjalny kontakt',
};

export const PLANNER_STATUS_LABELS: Record<PlannerStatus, string> = {
  do_sprawdzenia: 'Do sprawdzenia',
  wyslano_maila: 'Wysłano zapytanie',
  w_trakcie_ustalen: 'W trakcie ustaleń',
  skierowanie_zlozone: 'Skierowanie / Umowa w toku',
  przyjeta: 'Miejsce potwierdzone',
  odrzucona: 'Odrzucone / brak miejsc',
};

export const SORT_OPTION_LABELS: Record<SortOption, string> = {
  priority_default: 'Priorytet kliniczny (szpital · psychiatria · Wrocław)',
  distance_asc: 'Najbliżej Wrocławia',
  verification_desc: 'Najwyższy poziom weryfikacji',
  lead_time_asc: 'Najkrótszy czas wyprzedzenia zgłoszenia',
  financial_best: 'Najkorzystniejsze finansowo',
  uwr_historical_first: 'Historyczne miejsca praktyk UWr',
  name_asc: 'Nazwa A–Z',
};

/* -------------------------------------------------------------------------- */
/* Dynamic Per-Facility Checklist Template Builder                            */
/* -------------------------------------------------------------------------- */

export function buildFacilityChecklist(facility: Facility): ChecklistItemTemplate[] {
  const steps: ChecklistItemTemplate[] = [
    {
      id: 'contact_confirmed',
      title: 'Potwierdzono przyjęcie na min. 105 h stacjonarnie i opiekuna psychologa',
      detail: facility.psychologist_supervisor_confirmed
        ? 'Placówka ma potwierdzony zespół psychologów — uzgodnij termin (min. 14 dni roboczych, maks. 8 h/dzień) w jednej placówce.'
        : 'Upewnij się przy kontakcie, że zakładowym opiekunem będzie zatrudniony psycholog oraz potwierdź wymiar min. 105 h stacjonarnie.',
      category: 'uwr_formal',
      needsVerification: !facility.psychologist_supervisor_confirmed,
    },
    {
      id: 'uwr_ips_registration',
      title: 'Zgłoszono praktykę w Instytucie Psychologii UWr (do 30.05.2027)',
      detail: 'Obowiązkowy termin rejestracji w IPS dotyczy także praktyk wakacyjnych (lipiec–wrzesień 2027).',
      category: 'uwr_formal',
    },
  ];

  // Financial model specific checklist item
  if (facility.financial_model === 'free') {
    steps.push({
      id: 'financial_doc',
      title: 'Przygotowano Deklarację praktyk nieodpłatnych (Zał. nr 5, § 7 ust. 3)',
      detail: 'Standardowy dokument UWr potwierdzający bezpłatny charakter praktyk.',
      category: 'financial',
    });
  } else if (facility.financial_model === 'employer_pays') {
    steps.push({
      id: 'financial_doc',
      title: 'Ustalono odrębną umowę o wynagrodzenie (§ 7 ust. 3) LUB wniosek do Dziekana (Zał. nr 6, § 9)',
      detail: 'Jeśli wnioskujesz o zaliczenie pracy/płatnego stażu (Zał. nr 6), wniosek do Dziekana złóż OBOWIĄZKOWO PRZED startem.',
      category: 'financial',
    });
  } else if (facility.financial_model === 'student_pays') {
    steps.push({
      id: 'financial_doc',
      title: 'Potwierdzono opłatę (§ 12 — płatne przez studenta) i podpisanie Umowy UWr (Zał. nr 3)',
      detail: `UWr nie pokrywa opłat za praktyki (${facility.fee_details}). Upewnij się przed wpłatą, że placówka podpisze Umowę Zał. nr 3 i zaświadczenia.`,
      category: 'financial',
    });
  } else {
    steps.push({
      id: 'financial_doc',
      title: 'Potwierdzono warunki finansowe z placówką (bezpłatne / odpłatne / wynagradzane)',
      detail: 'Warunki opłat nie są opublikowane online — potwierdź mailowo i dobierz właściwy załącznik (Zał. nr 5 / Zał. nr 6 / § 12).',
      category: 'financial',
      needsVerification: true,
    });
  }

  steps.push(
    {
      id: 'uwr_referral',
      title: 'Odebrano Skierowanie podpisane przez dr Magdalenę Nawrat (pok. 36, 1 egz.)',
      detail: 'UWAGA: data wystawienia Skierowania NIE MOŻE być późniejsza niż data rozpoczęcia praktyki.',
      category: 'uwr_formal',
    },
    {
      id: 'uwr_agreement_program',
      title: 'Wydrukowano DWUSTRONNIE Umowę (Zał. nr 3, 2 egz.) i Program praktyk (2 egz.)',
      detail: 'Podpisuje dr Magdalena Nawrat (pok. 36) oraz osoba upoważniona w placówce.',
      category: 'uwr_formal',
    },
    {
      id: 'oc_nnw',
      title: 'Wykupiono ważne ubezpieczenie OC + NNW na cały okres praktyk',
      detail: 'Wymagane przez UWr i placówki medyczne przed pierwszym dniem dyżuru/obecności.',
      category: 'uwr_formal',
    },
  );

  // Conditional KRK (ONLY when working with minors or do_potwierdzenia)
  if (facility.requirements.requires_krk === true) {
    steps.push({
      id: 'krk',
      title: 'Uzyskano zaświadczenie z KRK (Ustawa Kamilka, 30 PLN)',
      detail: `${UWR_KRK_INFO.wroclawOfficeName}, ${UWR_KRK_INFO.wroclawAddress}. Wymagane przy kontakcie z małoletnimi (Zarz. 109/2024).`,
      category: 'medical_krk',
    });
  } else if (facility.requirements.requires_krk === 'do_potwierdzenia') {
    steps.push({
      id: 'krk',
      title: 'Potwierdzić wymóg KRK (Ustawa Kamilka — tylko jeśli kontakt z małoletnimi)',
      detail: `Jeżeli na oddziale mają kontakt z pacjentami < 18 r.ż., wymagane zaświadczenie KRK (30 PLN, ${UWR_KRK_INFO.wroclawAddress}).`,
      category: 'medical_krk',
      needsVerification: true,
    });
  }

  if (facility.requirements.requires_sanepid !== false) {
    steps.push({
      id: 'sanepid',
      title:
        facility.requirements.requires_sanepid === true
          ? 'Przygotowano orzeczenie/książeczkę sanitarno-epidemiologiczną'
          : 'Potwierdzić wymóg orzeczenia sanitarno-epidemiologicznego',
      detail: 'Wymóg częsty na oddziałach szpitalnych — sprawdź ważność badań przed startem.',
      category: 'medical_krk',
      needsVerification: facility.requirements.requires_sanepid === 'do_potwierdzenia',
    });
  }

  if (facility.requirements.requires_wzw_b !== false) {
    steps.push({
      id: 'wzw_b',
      title:
        facility.requirements.requires_wzw_b === true
          ? 'Przygotowano potwierdzenie szczepienia przeciw WZW B'
          : 'Potwierdzić wymóg szczepienia WZW B',
      detail: 'Karta szczepień lub wynik przeciwciał anty-HBs (jeśli wymaga dział kadr/epidemiologii).',
      category: 'medical_krk',
      needsVerification: facility.requirements.requires_wzw_b === 'do_potwierdzenia',
    });
  }

  if (facility.requirements.requires_medical_clearance !== false) {
    steps.push({
      id: 'medical_clearance',
      title:
        facility.requirements.requires_medical_clearance === true
          ? 'Uzyskano zaświadczenie lekarskie o zdolności do praktyk'
          : 'Potwierdzić wymóg zaświadczenia lekarskiego o zdolności',
      detail: 'Badanie medycyny pracy / lekarza uprawnionego (jeśli wymagane przez placówkę).',
      category: 'medical_krk',
      needsVerification: facility.requirements.requires_medical_clearance === 'do_potwierdzenia',
    });
  }

  if (facility.requirements.requires_own_coat_shoes !== false) {
    steps.push({
      id: 'coat_shoes',
      title:
        facility.requirements.requires_own_coat_shoes === true
          ? 'Przygotowano własny fartuch medyczny i obuwie zmienne'
          : 'Potwierdzić wymóg własnego fartucha i obuwia zmiennego',
      detail: 'Standardowy wymóg sanitarny na oddziałach szpitalnych.',
      category: 'medical_krk',
      needsVerification: facility.requirements.requires_own_coat_shoes === 'do_potwierdzenia',
    });
  }

  steps.push({
    id: 'settlement',
    title: 'Rozliczono Dziennik praktyk, Zaświadczenie (Zał. nr 7) i 2 ankiety (do 15.10.2027)',
    detail:
      'Złóż komplet u opiekuna IPS: mgr Karolina Olejnik (stacj. A–K), dr Joanna Krawczyk (stacj. L–Ż) lub dr Małgorzata Włodarczyk (niestacj.).',
    category: 'settlement',
  });

  return steps;
}
