import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  MapPin,
  Printer,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  FINANCIAL_MODEL_GUIDES,
  POLISH_HOLIDAYS_2027,
  UWR_IPS_CONTACTS,
  UWR_KRK_INFO,
  UWR_LEGAL_ACTS,
  UWR_LIMITS,
  UWR_REQUIRED_DOCUMENTS,
  UWR_TIMELINE_2027,
} from '../data/uwrRules';
import type { FinancialModel } from '../types/facility';
import { formatPolishDate } from '../utils/dateValidation';

export interface UwrGuideViewProps {
  onGoToSearch?: () => void;
}

const THREE_FINANCIAL_MODELS: readonly FinancialModel[] = [
  'free',
  'employer_pays',
  'student_pays',
];

const QUICK_NAV_LINKS = [
  { id: 'uwr-timeline', label: 'Oś czasu 2027' },
  { id: 'uwr-rules', label: 'Wymagania i akty prawne' },
  { id: 'uwr-financial', label: '3 Modele finansowe' },
  { id: 'uwr-documents', label: 'Dokumenty i wydruk' },
  { id: 'uwr-contacts', label: 'Opiekunowie IPS' },
  { id: 'uwr-krk', label: 'KRK (Ustawa Kamilka)' },
] as const;

function getTimelineBadge(severity: 'info' | 'warning' | 'critical'): {
  pill: string;
  cardBorder: string;
  dot: string;
  label: string;
} {
  switch (severity) {
    case 'critical':
      return {
        pill: 'bg-rose-100 text-rose-900 border-rose-200',
        cardBorder: 'border-l-rose-600',
        dot: 'bg-rose-600',
        label: 'Termin nieprzekraczalny',
      };
    case 'warning':
      return {
        pill: 'bg-amber-clinical-soft text-amber-clinical border-amber-clinical/30',
        cardBorder: 'border-l-amber-clinical',
        dot: 'bg-amber-clinical',
        label: 'Kluczowy termin',
      };
    case 'info':
      return {
        pill: 'bg-emerald-clinical-soft text-emerald-clinical-dark border-emerald-clinical/30',
        cardBorder: 'border-l-emerald-clinical',
        dot: 'bg-emerald-clinical',
        label: 'Otwarcie okna',
      };
  }
}

function getFinancialCardStyle(model: FinancialModel): {
  header: string;
  badge: string;
  border: string;
} {
  switch (model) {
    case 'free':
      return {
        header: 'bg-emerald-clinical-soft/75 border-b border-emerald-clinical/20',
        badge: 'bg-emerald-clinical text-white',
        border: 'border-emerald-clinical/30',
      };
    case 'employer_pays':
      return {
        header: 'bg-navy-50 border-b border-navy-900/15',
        badge: 'bg-navy-900 text-white',
        border: 'border-navy-900/25',
      };
    case 'student_pays':
      return {
        header: 'bg-amber-clinical-soft/80 border-b border-amber-clinical/25',
        badge: 'bg-amber-clinical text-white',
        border: 'border-amber-clinical/35',
      };
    case 'unknown_verify':
      return {
        header: 'bg-slate-100 border-b border-slate-200',
        badge: 'bg-slate-700 text-white',
        border: 'border-slate-300',
      };
  }
}

export function UwrGuideView({ onGoToSearch }: UwrGuideViewProps = {}) {
  const windowHolidays2027 = POLISH_HOLIDAYS_2027.filter((h) => h.inInternshipWindow);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Compendium Header & Quick Jump Navigation */}
      <section className="rounded-xl border border-navy-900/15 bg-navy-900 px-5 py-6 text-white shadow-xs sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Kompendium formalne · IV rok Psychologia Kliniczna i Zdrowia UWr
            </div>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight sm:text-2xl">
              Zasady, terminy 2027 i dokumenty praktyk w Instytucie Psychologii UWr
            </h2>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-200 sm:text-sm">
              Opracowane na podstawie Zarządzeń Rektora UWr nr 187/2022 i 109/2024 oraz Regulaminów Praktyk WNHiP (2023) i IPS UWr (2025).
            </p>
          </div>

          {onGoToSearch && (
            <button
              type="button"
              onClick={onGoToSearch}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-emerald-clinical px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-clinical-dark md:self-center"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Szukaj placówki
            </button>
          )}
        </div>

        <nav
          aria-label="Spis sekcji przewodnika UWr"
          className="mt-5 flex flex-wrap gap-1.5 border-t border-white/15 pt-4"
        >
          {QUICK_NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </section>

      {/* 1. Oś czasu i terminy 2027 */}
      <section
        id="uwr-timeline"
        aria-labelledby="uwr-timeline-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3
              id="uwr-timeline-heading"
              className="flex items-center gap-2 text-lg font-bold text-navy-900"
            >
              <CalendarCheck2 className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
              Oś czasu i terminy obowiązkowe 2027
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Pamiętaj: termin rejestracji do 30.05.2027 obowiązuje także studentów planujących praktyki w wakacje (lipiec–wrzesień).
            </p>
          </div>
        </div>

        <ol className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {UWR_TIMELINE_2027.map((milestone) => {
            const tone = getTimelineBadge(milestone.severity);
            return (
              <li
                key={milestone.date}
                className={`rounded-xl border border-border-subtle border-l-4 bg-canvas p-4 ${tone.cardBorder}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 tabular-nums">
                    <span className={`h-2.5 w-2.5 rounded-full ${tone.dot}`} aria-hidden="true" />
                    {milestone.dateLabel}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone.pill}`}
                  >
                    {tone.label}
                  </span>
                </div>
                <h4 className="mt-2 text-sm font-bold text-navy-900">{milestone.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {milestone.description}
                </p>
              </li>
            );
          })}
        </ol>

        {/* 2027 Public Holidays inside Window */}
        <div className="mt-4 rounded-lg border border-border-subtle bg-navy-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
            <Calendar className="h-4 w-4 text-navy-700" aria-hidden="true" />
            Dni ustawowo wolne od pracy w oknie luty–wrzesień 2027 (wyłączone z dni roboczych):
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {windowHolidays2027.map((holiday) => (
              <span
                key={holiday.date}
                className="rounded-md border border-border-subtle bg-surface px-2 py-1 text-[11px] text-slate-700"
              >
                <strong className="font-semibold text-navy-900 tabular-nums">
                  {formatPolishDate(holiday.date)}
                </strong>{' '}
                ({holiday.weekday}) — {holiday.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Twarde wymagania regulaminowe + 4 Akty prawne */}
      <section
        id="uwr-rules"
        aria-labelledby="uwr-rules-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <h3
          id="uwr-rules-heading"
          className="flex items-center gap-2 text-lg font-bold text-navy-900"
        >
          <Scale className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
          Twarde wymagania regulaminowe i podstawa prawna
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <Clock className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Wymiar całkowity
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-navy-900 tabular-nums">
              {UWR_LIMITS.REQUIRED_HOURS} h zegarowych
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Minimalny wymiar obowiązkowych praktyk specjalnościowych (nie lekcyjnych).
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <AlertTriangle className="h-4 w-4 text-amber-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Limit dzienny
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-navy-900 tabular-nums">
              Maks. {UWR_LIMITS.MAX_HOURS_PER_DAY} h / dzień
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Nie można wpisać do Dziennika więcej niż 8 godzin zegarowych jednego dnia.
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <Calendar className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Minimalny czas trwania
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-navy-900 tabular-nums">
              Min. {UWR_LIMITS.MIN_WORKING_DAYS} dni roboczych
            </p>
            <p className="mt-1 text-xs text-slate-600">
              14 × 8 h = 112 h (≥ 105 h). Liczone wyłącznie dni robocze bez świąt.
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <Building2 className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Tryb realizacji
              </span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-navy-900">Wyłącznie stacjonarnie</p>
            <p className="mt-1 text-xs text-slate-600">
              Praktyki zdalne i online nie spełniają wymogu regulaminu IPS UWr.
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <ShieldCheck className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Liczba placówek
              </span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-navy-900">Jedna placówka</p>
            <p className="mt-1 text-xs text-slate-600">
              Całość 105 godzin musi zostać zrealizowana w jednym podmiocie (bez dzielenia).
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 text-navy-900">
              <UserCheck className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Opiekun zakładowy
              </span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-navy-900">Zatrudniony psycholog</p>
            <p className="mt-1 text-xs text-slate-600">
              Funkcję zakładowego opiekuna musi pełnić psycholog pracujący w danej placówce.
            </p>
          </div>
        </div>

        {/* 4 Legal Acts */}
        <div className="mt-6 border-t border-border-subtle pt-5">
          <h4 className="text-sm font-bold text-navy-900">
            Obowiązujące akty prawne UWr (4 dokumenty źródłowe)
          </h4>
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {UWR_LEGAL_ACTS.map((act, index) => (
              <li
                key={act.id}
                className="flex items-start gap-3 rounded-lg border border-border-subtle bg-navy-50/60 p-3.5"
              >
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-900 text-xs font-bold text-white tabular-nums">
                  {index + 1}
                </span>
                <div>
                  <p className="text-xs font-bold text-navy-900 sm:text-sm">{act.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{act.scope}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. 3 Modele Finansowe UWr */}
      <section
        id="uwr-financial"
        aria-labelledby="uwr-financial-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <h3
          id="uwr-financial-heading"
          className="flex items-center gap-2 text-lg font-bold text-navy-900"
        >
          <Wallet className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
          3 Modele finansowe praktyk na UWr (Zarządzenie Rektora nr 187/2022)
        </h3>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          Niezależnie od modelu finansowego zawsze obowiązuje wymiar 105 h stacjonarnie w jednej placówce oraz opieka zatrudnionego psychologa.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {THREE_FINANCIAL_MODELS.map((model) => {
            const guide = FINANCIAL_MODEL_GUIDES[model];
            const style = getFinancialCardStyle(model);

            return (
              <article
                key={model}
                className={`flex flex-col overflow-hidden rounded-xl border bg-surface ${style.border}`}
              >
                <div className={`p-4 ${style.header}`}>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                  >
                    {guide.shortLabel}
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-navy-900 sm:text-base">
                    {guide.title}
                  </h4>
                  <p className="mt-1.5 text-xs font-semibold text-navy-800">
                    {guide.legalBasis}
                  </p>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-xs leading-relaxed text-slate-700">{guide.summary}</p>

                    <div className="mt-3">
                      <p className="text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
                        Kluczowe kroki formalne
                      </p>
                      <ol className="mt-2 space-y-2">
                        {guide.requiredSteps.map((step, idx) => (
                          <li
                            key={step}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                          >
                            <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-navy-100 text-[10px] font-bold text-navy-900 tabular-nums">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-border-subtle pt-3">
                    <p className="text-[11px] font-semibold text-slate-600">Wymagane załączniki:</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {guide.requiredAnnexes.map((annex) => (
                        <span
                          key={annex}
                          className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-semibold text-navy-900"
                        >
                          {annex}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Highlight box for unknown_verify */}
        <div className="mt-4 rounded-lg border border-border-subtle bg-canvas p-3.5 text-xs text-slate-700">
          <span className="font-bold text-navy-900">
            Co gdy placówka nie podaje opłat na stronie?{' '}
          </span>
          {FINANCIAL_MODEL_GUIDES.unknown_verify.summary}
        </div>
      </section>

      {/* 4. Komplet dokumentów i zasady wydruku */}
      <section
        id="uwr-documents"
        aria-labelledby="uwr-documents-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <h3
          id="uwr-documents-heading"
          className="flex items-center gap-2 text-lg font-bold text-navy-900"
        >
          <FileCheck2 className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
          Komplet dokumentów i zasady wydruku
        </h3>

        {/* Critical Print & Date Traps Callout */}
        <div className="mt-4 rounded-xl border border-amber-clinical/35 bg-amber-clinical-soft/80 p-4">
          <div className="flex items-start gap-3">
            <Printer className="mt-0.5 h-5 w-5 shrink-0 text-amber-clinical" aria-hidden="true" />
            <div>
              <h4 className="text-sm font-bold text-navy-900">
                3 najczęstsze błędy formalne — sprawdź przed wizytą w pok. 36!
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-800">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
                  <span>
                    <strong className="font-bold text-navy-900">Skierowanie (1 egz.):</strong> data wystawienia{' '}
                    <strong className="font-bold text-navy-900">NIE MOŻE być późniejsza</strong> niż data rozpoczęcia praktyki.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
                  <span>
                    <strong className="font-bold text-navy-900">Umowa o organizacji praktyk (Zał. nr 3):</strong> dokładnie{' '}
                    <strong className="font-bold text-navy-900">2 egzemplarze wydrukowane DWUSTRONNIE</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
                  <span>
                    <strong className="font-bold text-navy-900">Program praktyk z psychologii klinicznej i zdrowia:</strong> dokładnie{' '}
                    <strong className="font-bold text-navy-900">2 egzemplarze wydrukowane DWUSTRONNIE</strong>.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Documents Table (Desktop) / Stacked Cards (Mobile) */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-navy-50 text-navy-900">
                <th scope="col" className="px-4 py-3 font-bold">
                  Dokument
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Liczba egz.
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Zasada wydruku
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Kiedy
                </th>
                <th scope="col" className="px-4 py-3 font-bold">
                  Uwagi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle bg-surface">
              {UWR_REQUIRED_DOCUMENTS.map((doc) => {
                const isDuplex = doc.printRule.toUpperCase().includes('DWUSTRONNY');
                const isDateCritical = doc.id === 'skierowanie';
                return (
                  <tr key={doc.id} className="align-top hover:bg-canvas/70">
                    <td className="px-4 py-3 font-semibold text-navy-900">
                      <span className="inline-flex items-start gap-2">
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-clinical" aria-hidden="true" />
                        <span>{doc.name}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {doc.copies}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          isDuplex
                            ? 'bg-navy-900 text-white'
                            : 'bg-canvas text-slate-700 ring-1 ring-border-subtle'
                        }`}
                      >
                        {doc.printRule}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      <span className={isDateCritical ? 'font-bold text-rose-800' : ''}>
                        {doc.when}
                      </span>
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-slate-600">{doc.notes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Opiekunowie praktyk IPS UWr */}
      <section
        id="uwr-contacts"
        aria-labelledby="uwr-contacts-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 shadow-xs sm:p-6"
      >
        <h3
          id="uwr-contacts-heading"
          className="flex items-center gap-2 text-lg font-bold text-navy-900"
        >
          <Users className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
          Opiekunowie i koordynacja praktyk w IPS UWr
        </h3>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          Skierowania i Umowy (Zał. nr 3) podpisuje koordynator w pok. 36; rozliczenia dokumentów do 15.10.2027 dokonujesz u opiekuna przypisanego do Twojego trybu i nazwiska.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {UWR_IPS_CONTACTS.map((person, idx) => {
            const isCoordinator = idx === 0;
            return (
              <div
                key={person.name}
                className={`rounded-xl border p-4 ${
                  isCoordinator
                    ? 'border-emerald-clinical/35 bg-emerald-clinical-soft/40'
                    : 'border-border-subtle bg-canvas'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-navy-900 sm:text-base">{person.name}</h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isCoordinator
                        ? 'bg-emerald-clinical text-white'
                        : 'bg-navy-100 text-navy-900'
                    }`}
                  >
                    {isCoordinator ? 'Koordynator · pok. 36' : 'Opiekun IPS'}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-700">{person.role}</p>
                <p className="mt-2 rounded-md border border-border-subtle/80 bg-surface px-3 py-2 text-xs font-semibold text-navy-900">
                  {person.scope}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-clinical" aria-hidden="true" />
                  <span>{person.location}</span>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Zaświadczenie KRK — Ustawa Kamilka */}
      <section
        id="uwr-krk"
        aria-labelledby="uwr-krk-heading"
        className="scroll-mt-32 sm:scroll-mt-24 rounded-xl border border-amber-clinical/35 bg-surface p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="uwr-krk-heading"
              className="flex items-center gap-2 text-lg font-bold text-navy-900"
            >
              <ShieldAlert className="h-5 w-5 text-amber-clinical" aria-hidden="true" />
              Zaświadczenie z KRK — Ustawa Kamilka
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {UWR_KRK_INFO.legalBasis}
            </p>
          </div>
          <span className="rounded-full bg-amber-clinical px-3 py-1 text-xs font-bold text-white tabular-nums">
            Opłata skarbowa: {UWR_KRK_INFO.feePln} zł
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-amber-clinical/30 bg-amber-clinical-soft/65 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-clinical">
              Kiedy jest wymagane?
            </p>
            <p className="mt-1.5 text-sm font-bold leading-snug text-navy-900">
              {UWR_KRK_INFO.whenRequired}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              {UWR_KRK_INFO.note}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-navy-50/75 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-navy-700">
              Gdzie uzyskać we Wrocławiu?
            </p>
            <p className="mt-1.5 text-sm font-bold text-navy-900">
              {UWR_KRK_INFO.wroclawOfficeName}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-navy-800">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-clinical" aria-hidden="true" />
              <span>{UWR_KRK_INFO.wroclawAddress}</span>
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Opłata wynosi <strong className="font-semibold text-navy-900">{UWR_KRK_INFO.feePln} zł</strong> (zaświadczenie papierowe w punkcie informacyjnym). W wyszukiwarce placówek możesz odfiltrować oddziały niewymagające KRK.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default UwrGuideView;
