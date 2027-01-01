import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  HelpCircle,
  Info,
  Mail,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  User,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildFacilityChecklist,
  CATEGORY_LABELS,
  FINANCIAL_MODEL_GUIDES,
  PLANNER_STATUS_LABELS,
  PRIORITY_LABELS,
  SUBCATEGORY_LABELS,
  UWR_KRK_INFO,
  VERIFICATION_STATUS_LABELS,
} from '../data/uwrRules';
import type {
  ChecklistStepCategory,
  DateRange,
  Facility,
  FinancialModel,
  PlannerEntry,
  PlannerStatus,
  PriorityTier,
  StudentProfileV1,
  TriStateRequirement,
} from '../types/facility';
import {
  facilityMatchesDateRange,
  formatPolishDate,
  formatPolishDateRange,
  validateDateRange,
} from '../utils/dateValidation';
import { generateApplicationEmail } from '../utils/emailGenerator';

export interface FacilityDetailDrawerProps {
  facility: Facility | null;
  dateRange: DateRange;
  isShortlisted: boolean;
  plannerEntry?: PlannerEntry;
  checklistState: Record<string, boolean>;
  studentProfile: StudentProfileV1;
  onClose: () => void;
  onToggleShortlist: (facilityId: string) => void;
  onStatusChange: (facilityId: string, status: PlannerStatus) => void;
  onNotesChange: (facilityId: string, notes: string) => void;
  onToggleChecklistItem: (facilityId: string, itemId: string) => void;
  onUpdateStudentProfile: (profile: StudentProfileV1) => void;
}

const PLANNER_STATUS_ORDER: readonly PlannerStatus[] = [
  'do_sprawdzenia',
  'wyslano_maila',
  'w_trakcie_ustalen',
  'skierowanie_zlozone',
  'przyjeta',
  'odrzucona',
];

const POLISH_MONTHS_SHORT: readonly string[] = [
  'Sty',
  'Lut',
  'Mar',
  'Kwi',
  'Maj',
  'Cze',
  'Lip',
  'Sie',
  'Wrz',
  'Paź',
  'Lis',
  'Gru',
];

const CHECKLIST_CATEGORY_LABELS: Record<ChecklistStepCategory, string> = {
  uwr_formal: 'Formalności UWr',
  financial: 'Finanse',
  medical_krk: 'Medyczne / KRK',
  settlement: 'Rozliczenie',
};

function getPriorityBadgeClasses(tier: PriorityTier): string {
  switch (tier) {
    case 1:
      return 'bg-navy-900 text-white border-navy-900';
    case 2:
      return 'bg-navy-100 text-navy-900 border-navy-900/20';
    case 3:
      return 'bg-slate-100 text-slate-800 border-slate-300';
  }
}

function getFinancialToneClasses(model: FinancialModel): {
  card: string;
  badge: string;
  accentText: string;
} {
  switch (model) {
    case 'free':
      return {
        card: 'border-emerald-clinical/30 bg-emerald-clinical-soft/50',
        badge: 'bg-emerald-clinical text-white',
        accentText: 'text-emerald-clinical-dark',
      };
    case 'employer_pays':
      return {
        card: 'border-navy-900/25 bg-navy-50',
        badge: 'bg-navy-900 text-white',
        accentText: 'text-navy-900',
      };
    case 'student_pays':
      return {
        card: 'border-amber-clinical/35 bg-amber-clinical-soft/65',
        badge: 'bg-amber-clinical text-white',
        accentText: 'text-amber-clinical',
      };
    case 'unknown_verify':
      return {
        card: 'border-slate-300 bg-slate-50',
        badge: 'bg-slate-700 text-white',
        accentText: 'text-slate-700',
      };
  }
}

function buildGoogleMapsUrl(facility: Facility): string {
  const destination =
    facility.coordinates.geocode_precision === 'exact_building'
      ? `${facility.coordinates.lat},${facility.coordinates.lng}`
      : `${facility.address}, ${facility.postal_code} ${facility.city}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

function extractDialablePhone(phone: string): string | null {
  const match = phone.match(/\+?\d[\d\s\-()]{6,}\d/);
  if (!match) return null;
  const cleaned = match[0].replace(/[^\d+]/g, '');
  return cleaned.length >= 7 ? cleaned : null;
}

function formatSourceUrlLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    const raw = `${parsed.hostname.replace(/^www\./, '')}${path}`;
    return raw.length > 62 ? `${raw.slice(0, 59)}…` : raw;
  } catch {
    return url;
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function RequirementStatusBadge({ value }: { value: TriStateRequirement }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold text-navy-900">
        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-navy-800" aria-hidden="true" />
        Wymagane
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-clinical-soft px-2 py-0.5 text-xs font-semibold text-emerald-clinical-dark">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-clinical" aria-hidden="true" />
        Nie wymagane
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-clinical-soft px-2 py-0.5 text-xs font-semibold text-amber-clinical">
      <HelpCircle className="h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
      Do potwierdzenia
    </span>
  );
}

export function FacilityDetailDrawer({
  facility,
  dateRange,
  isShortlisted,
  plannerEntry,
  checklistState,
  studentProfile,
  onClose,
  onToggleShortlist,
  onStatusChange,
  onNotesChange,
  onToggleChecklistItem,
  onUpdateStudentProfile,
}: FacilityDetailDrawerProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const emailCopyTimerRef = useRef<number | null>(null);

  const [profileExpanded, setProfileExpanded] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [copiedMail, setCopiedMail] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const generatedDraft = useMemo(() => {
    if (!facility) return null;
    return generateApplicationEmail(facility, dateRange, studentProfile);
  }, [facility, dateRange, studentProfile]);

  const checklistSteps = useMemo(() => {
    if (!facility) return [];
    return buildFacilityChecklist(facility);
  }, [facility]);

  const dateValidation = useMemo(() => validateDateRange(dateRange), [dateRange]);

  const matchesDateRange = useMemo(() => {
    if (!facility) return true;
    return facilityMatchesDateRange(facility, dateRange);
  }, [facility, dateRange]);

  // Keep editable subject & body synced when facility, date range, or student profile changes
  useEffect(() => {
    if (!generatedDraft) return;
    setEmailSubject(generatedDraft.subject);
    setEmailBody(generatedDraft.body);
  }, [generatedDraft]);

  // Reset scroll & focus drawer when opening or switching facility
  useEffect(() => {
    if (!facility) return;
    scrollContainerRef.current?.scrollTo({ top: 0 });
    drawerRef.current?.focus();
    setCopiedMail(false);
    setCopiedAddress(false);
  }, [facility?.id]);

  // Close on Escape key & lock body scroll while open
  useEffect(() => {
    if (!facility) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [facility, onClose]);

  // Clear copy feedback timers on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (emailCopyTimerRef.current !== null) window.clearTimeout(emailCopyTimerRef.current);
    };
  }, []);

  if (!facility) {
    return null;
  }

  const financialGuide = FINANCIAL_MODEL_GUIDES[facility.financial_model];
  const financialTone = getFinancialToneClasses(facility.financial_model);
  const completedSteps = checklistSteps.filter((step) => checklistState[step.id] === true).length;
  const totalSteps = checklistSteps.length;
  const checklistPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const recipientEmail = facility.contact.email?.trim() || null;
  const dynamicMailtoUrl = recipientEmail
    ? `mailto:${recipientEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`
    : null;

  const isEmailEdited =
    generatedDraft !== null &&
    (emailSubject !== generatedDraft.subject || emailBody !== generatedDraft.body);

  const dialablePhone = facility.contact.phone
    ? extractDialablePhone(facility.contact.phone)
    : null;

  const googleMapsUrl = buildGoogleMapsUrl(facility);

  const locationLine = facility.is_wroclaw
    ? `Wrocław${facility.district ? ` · ${facility.district}` : ''} · ${facility.address}, ${facility.postal_code}`
    : `${facility.city} (${facility.county}) · ${facility.address}, ${facility.postal_code} · ${facility.distance_from_wroclaw_km} km od Wrocławia`;

  const krkNeedsAttention =
    facility.requirements.requires_krk === true ||
    facility.requirements.requires_krk === 'do_potwierdzenia';

  const handleCopyEmail = async () => {
    const fullText = `Temat: ${emailSubject}\n\n${emailBody}`;
    const ok = await copyTextToClipboard(fullText);
    if (ok) {
      setCopiedMail(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedMail(false), 2000);
    }
  };

  const handleCopyRecipient = async () => {
    if (!recipientEmail) return;
    const ok = await copyTextToClipboard(recipientEmail);
    if (ok) {
      setCopiedAddress(true);
      if (emailCopyTimerRef.current !== null) window.clearTimeout(emailCopyTimerRef.current);
      emailCopyTimerRef.current = window.setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const handleResetTemplate = () => {
    if (!generatedDraft) return;
    setEmailSubject(generatedDraft.subject);
    setEmailBody(generatedDraft.body);
  };

  const handleProfilePatch = (patch: Partial<Omit<StudentProfileV1, 'schemaVersion'>>) => {
    onUpdateStudentProfile({
      schemaVersion: 1,
      fullName: patch.fullName ?? studentProfile.fullName,
      phone: patch.phone ?? studentProfile.phone,
      studyMode: patch.studyMode ?? studentProfile.studyMode,
    });
  };

  const availableMonthsSet = new Set(facility.availability.available_months);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-950/55 backdrop-blur-[1px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-drawer-title"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-canvas shadow-2xl focus:outline-none sm:max-w-2xl sm:border-l sm:border-border-subtle"
      >
        {/* (a) Sticky Header */}
        <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface/95 px-4 py-3.5 backdrop-blur-xs sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClasses(facility.priority_tier)}`}
                >
                  {PRIORITY_LABELS[facility.priority_tier].short}
                </span>
                <span className="inline-flex items-center rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  {CATEGORY_LABELS[facility.category]}
                </span>
                {facility.uwr_historical_site && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-clinical/30 bg-emerald-clinical-soft px-2 py-0.5 text-[11px] font-semibold text-emerald-clinical-dark">
                    <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                    Historyczne miejsce UWr
                  </span>
                )}
              </div>

              <h2
                id="facility-drawer-title"
                className="mt-2 text-lg leading-snug font-bold text-navy-900 sm:text-xl"
              >
                {facility.name}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-slate-700">
                {facility.department_name}
              </p>
              <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-clinical" aria-hidden="true" />
                <span>{locationLine}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij szczegóły placówki"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-slate-600 transition-colors hover:bg-navy-50 hover:text-navy-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle/80 pt-3">
            <button
              type="button"
              onClick={() => onToggleShortlist(facility.id)}
              aria-pressed={isShortlisted}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isShortlisted
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-border-subtle bg-surface text-navy-900 hover:border-navy-700 hover:bg-navy-50'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isShortlisted ? 'fill-rose-600 text-rose-600' : 'text-slate-500'}`}
                aria-hidden="true"
              />
              {isShortlisted ? 'Zapisano w Planerze' : 'Dodaj do Planera'}
            </button>

            {isShortlisted && (
              <div className="flex flex-1 items-center gap-2 sm:flex-initial">
                <label
                  htmlFor="drawer-planner-status"
                  className="text-xs font-medium text-slate-600"
                >
                  Status:
                </label>
                <select
                  id="drawer-planner-status"
                  value={plannerEntry?.status ?? 'do_sprawdzenia'}
                  onChange={(e) =>
                    onStatusChange(facility.id, e.target.value as PlannerStatus)
                  }
                  className="min-w-0 flex-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-navy-700 sm:w-52 sm:flex-initial"
                >
                  {PLANNER_STATUS_ORDER.map((status) => (
                    <option key={status} value={status}>
                      {PLANNER_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          className="kp-scrollbar flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {/* (b) Quick Action Bar */}
          <section aria-label="Szybkie akcje zewnętrzne">
            <div className="flex flex-wrap gap-2">
              {facility.verification.internship_page_url && (
                <a
                  href={facility.verification.internship_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-clinical px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-clinical-dark"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Strona praktyk
                  <ExternalLink className="h-3.5 w-3.5 opacity-90" aria-hidden="true" />
                </a>
              )}

              <a
                href={facility.verification.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/20 bg-surface px-3.5 py-2 text-xs font-semibold text-navy-900 shadow-xs transition-colors hover:bg-navy-50"
              >
                <Globe className="h-4 w-4 text-navy-700" aria-hidden="true" />
                Strona placówki
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </a>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
              >
                <Navigation className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
                Nawiguj w Google Maps
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </a>
            </div>

            {/* Facility Summary & Clinical Suitability Strip */}
            <div className="mt-3 rounded-xl border border-border-subtle bg-surface p-4">
              <p className="text-sm leading-relaxed text-slate-700">
                {facility.summary_pl}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-navy-50 px-2 py-1 text-xs font-medium text-navy-900">
                  <Building2 className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                  100% stacjonarnie · 105 h (1 placówka)
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    facility.psychologist_supervisor_confirmed
                      ? 'bg-emerald-clinical-soft text-emerald-clinical-dark'
                      : 'bg-amber-clinical-soft text-amber-clinical'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {facility.psychologist_supervisor_confirmed
                    ? 'Zespół psychologów potwierdzony'
                    : 'Opiekun psycholog: do potwierdzenia'}
                </span>
              </div>

              {facility.subcategories.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border-subtle/70 pt-3">
                  {facility.subcategories.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-full border border-border-subtle bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {SUBCATEGORY_LABELS[sub]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Inline Personal Notes when Shortlisted */}
            {isShortlisted && (
              <div className="mt-3 rounded-xl border border-emerald-clinical/30 bg-surface p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="drawer-planner-notes"
                    className="text-xs font-semibold text-navy-900"
                  >
                    Twoje notatki w Planerze (zapisywane lokalnie)
                  </label>
                  {plannerEntry?.updatedAt && (
                    <span className="text-[11px] text-slate-500">
                      Aktualizacja: {formatPolishDate(plannerEntry.updatedAt.slice(0, 10))}
                    </span>
                  )}
                </div>
                <textarea
                  id="drawer-planner-notes"
                  rows={2}
                  value={plannerEntry?.notes ?? ''}
                  onChange={(e) => onNotesChange(facility.id, e.target.value)}
                  placeholder="Np. nazwisko psychologa-opiekuna, data telefonu, uwagi z kadr..."
                  className="mt-1.5 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-clinical focus:bg-surface"
                />
              </div>
            )}
          </section>

          {/* (c) Sekcja Finansowa i Formalna UWr */}
          <section
            aria-labelledby="section-financial-heading"
            className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="section-financial-heading"
                className="flex items-center gap-2 text-base font-bold text-navy-900"
              >
                <Wallet className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
                Sekcja finansowa i formalna UWr
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${financialTone.badge}`}
              >
                {financialGuide.shortLabel}
                {facility.fee_amount_pln !== null &&
                  ` · ${facility.fee_amount_pln.toLocaleString('pl-PL')} zł`}
              </span>
            </div>

            <div className={`mt-3 rounded-lg border p-3.5 ${financialTone.card}`}>
              <p className={`text-sm font-bold ${financialTone.accentText}`}>
                {financialGuide.title}
              </p>
              <p className="mt-1 text-xs font-semibold text-navy-900">
                Podstawa prawna UWr: <span className="font-normal">{financialGuide.legalBasis}</span>
              </p>

              <div className="mt-2.5 rounded-md border border-border-subtle/80 bg-surface/90 p-2.5 text-xs text-slate-700">
                <span className="font-semibold text-navy-900">Ustalenia dla tej placówki: </span>
                {facility.fee_details}
                {facility.fee_amount_pln !== null && (
                  <span className="ml-1.5 inline-flex items-center rounded bg-amber-clinical-soft px-1.5 py-0.5 font-semibold text-amber-clinical tabular-nums">
                    {facility.fee_amount_pln.toLocaleString('pl-PL')} zł
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                {financialGuide.summary}
              </p>

              <div className="mt-3">
                <p className="text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
                  Wymagane załączniki UWr
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {financialGuide.requiredAnnexes.map((annex) => (
                    <span
                      key={annex}
                      className="inline-flex items-center gap-1 rounded-md border border-navy-900/15 bg-surface px-2 py-1 text-xs font-semibold text-navy-900"
                    >
                      <FileText className="h-3 w-3 text-emerald-clinical" aria-hidden="true" />
                      {annex}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3.5">
              <p className="text-xs font-semibold text-navy-900">
                Ścieżka formalna krok po kroku dla tego modelu:
              </p>
              <ol className="mt-2 space-y-2">
                {financialGuide.requiredSteps.map((step, index) => (
                  <li key={step} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-100 text-[11px] font-bold text-navy-900 tabular-nums">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* (d) Wymogi Placówki, Dostępność, Kontakt i Weryfikacja */}
          <section
            aria-labelledby="section-requirements-heading"
            className="space-y-4 rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
          >
            <h3
              id="section-requirements-heading"
              className="flex items-center gap-2 text-base font-bold text-navy-900"
            >
              <Stethoscope className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
              Wymogi placówki, kontakt i weryfikacja
            </h3>

            {/* 2-Column Requirements Grid */}
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                Wymogi formalne i sanitarno-medyczne
              </p>
              <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">Ubezpieczenie OC + NNW</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_oc_nnw} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">Umowa UWr (Zał. nr 3)</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_uwr_agreement} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">KRK (Ustawa Kamilka)</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_krk} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">Badania Sanepid</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_sanepid} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">Szczepienie WZW B</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_wzw_b} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                  <dt className="text-xs font-medium text-slate-700">Zaświadczenie lekarskie</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_medical_clearance} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2 sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-700">Własny fartuch i obuwie zmienne</dt>
                  <dd>
                    <RequirementStatusBadge value={facility.requirements.requires_own_coat_shoes} />
                  </dd>
                </div>
              </dl>

              {/* KRK Wrocław Note when true or do_potwierdzenia */}
              {krkNeedsAttention && (
                <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-amber-clinical/35 bg-amber-clinical-soft/75 p-3 text-xs text-slate-800">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-clinical" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-navy-900">
                      Informacja o zaświadczeniu KRK (Ustawa Kamilka — Zarz. 109/2024):
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      Wymagane wyłącznie przy kontakcie z małoletnimi. We Wrocławiu wydawane w{' '}
                      <strong className="font-semibold">
                        Sądzie Okręgowym, ul. Podwale 30, pok. 90
                      </strong>{' '}
                      (opłata <strong className="font-semibold">{UWR_KRK_INFO.feePln} zł</strong>).
                    </p>
                  </div>
                </div>
              )}

              {facility.requirements.additional_notes && (
                <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-navy-900/15 bg-navy-50 p-3 text-xs text-slate-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-navy-900">Dodatkowe wymogi placówki: </span>
                    {facility.requirements.additional_notes}
                  </div>
                </div>
              )}
            </div>

            {/* Availability & Lead Time */}
            <div className="border-t border-border-subtle pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  <Calendar className="h-3.5 w-3.5 text-emerald-clinical" aria-hidden="true" />
                  Dostępność i wyprzedzenie zgłoszeń
                </p>
                <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                  {facility.availability.type === 'continuous'
                    ? 'Nabór ciągły (cały rok)'
                    : facility.availability.type === 'seasonal'
                      ? 'Nabór sezonowy'
                      : 'Terminy: do potwierdzenia'}
                </span>
              </div>

              {facility.availability.available_months.length > 0 && (
                <div className="mt-2.5">
                  <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
                    {POLISH_MONTHS_SHORT.map((label, idx) => {
                      const monthNumber = idx + 1;
                      const isAvailable = availableMonthsSet.has(monthNumber);
                      return (
                        <span
                          key={label}
                          title={isAvailable ? `${label} — przyjmowanie praktykantów` : `${label} — brak standardowego naboru`}
                          className={`rounded-md py-1 text-center text-[11px] font-semibold ${
                            isAvailable
                              ? 'bg-emerald-clinical-soft text-emerald-clinical-dark ring-1 ring-emerald-clinical/25'
                              : 'bg-canvas text-slate-400'
                          }`}
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                  {!matchesDateRange && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-clinical">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Wybrany zakres dat ({formatPolishDateRange(dateRange)}) nie pokrywa się ze standardowymi miesiącami naboru tej placówki.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs text-slate-700">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                <div>
                  {facility.availability.lead_time_days !== null && (
                    <span className="font-semibold text-navy-900">
                      Zalecane wyprzedzenie: ok. {facility.availability.lead_time_days} dni ·{' '}
                    </span>
                  )}
                  <span>{facility.availability.lead_time_note}</span>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="border-t border-border-subtle pt-4">
              <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                Kontakt do rejestracji praktyk
              </p>

              <div className="mt-2 rounded-lg border border-border-subtle bg-navy-50/70 p-3.5">
                <p className="text-sm font-bold text-navy-900">{facility.contact.department}</p>

                <div className="mt-2.5 space-y-2 text-xs">
                  {recipientEmail ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${recipientEmail}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-emerald-clinical-dark underline-offset-2 hover:underline"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-emerald-clinical" aria-hidden="true" />
                        <span className="break-all">{recipientEmail}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyRecipient}
                        className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-canvas"
                      >
                        {copiedAddress ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-clinical" aria-hidden="true" />
                            Skopiowano
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Kopiuj adres
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <p className="flex items-center gap-1.5 text-slate-600">
                      <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      Brak bezpośredniego adresu e-mail na oficjalnej stronie (użyj telefonu, formularza lub strony placówki).
                    </p>
                  )}

                  {facility.contact.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                      {dialablePhone ? (
                        <a
                          href={`tel:${dialablePhone}`}
                          className="font-semibold text-navy-900 underline-offset-2 hover:underline"
                        >
                          {facility.contact.phone}
                        </a>
                      ) : (
                        <span className="font-semibold text-navy-900">
                          {facility.contact.phone}
                        </span>
                      )}
                    </div>
                  )}

                  {facility.contact.contact_form_url && (
                    <div>
                      <a
                        href={facility.contact.contact_form_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-navy-900/20 bg-surface px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-navy-100"
                      >
                        Formularz kontaktowy placówki
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-3 rounded-md border border-border-subtle bg-surface p-2.5 text-xs leading-relaxed text-slate-700">
                  <span className="font-semibold text-navy-900">Jak aplikować: </span>
                  {facility.contact.application_instructions}
                </div>
              </div>
            </div>

            {/* Verification & Official Sources */}
            <div className="border-t border-border-subtle pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-clinical" aria-hidden="true" />
                  Weryfikacja i oficjalne źródła
                </p>
                <span className="text-[11px] font-medium text-slate-500">
                  Sprawdzono: {formatPolishDate(facility.verification.last_verified_at)}
                </span>
              </div>

              <div className="mt-2 rounded-lg border border-border-subtle bg-canvas p-3 text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    facility.verification.status === 'verified_internship_page'
                      ? 'bg-emerald-clinical-soft text-emerald-clinical-dark'
                      : 'bg-navy-100 text-navy-900'
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {VERIFICATION_STATUS_LABELS[facility.verification.status]}
                </span>

                <p className="mt-2 leading-relaxed text-slate-700">
                  {facility.verification.verification_notes}
                </p>

                {facility.verification.source_urls.length > 0 && (
                  <ul className="mt-2.5 space-y-1 border-t border-border-subtle/80 pt-2">
                    {facility.verification.source_urls.map((url) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-navy-700 underline-offset-2 hover:text-emerald-clinical-dark hover:underline"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{formatSourceUrlLabel(url)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* (e) Interaktywna Checklista Formalności UWr */}
          <section
            aria-labelledby="section-checklist-heading"
            className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="section-checklist-heading"
                className="flex items-center gap-2 text-base font-bold text-navy-900"
              >
                <ClipboardCheck className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
                Checklista formalności UWr
              </h3>
              <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-bold text-navy-900 tabular-nums">
                {completedSteps} / {totalSteps} kroków ({checklistPercent}%)
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-600">
              Lista wygenerowana dla tej placówki — postęp zapisuje się automatycznie w Twojej przeglądarce.
            </p>

            {/* Progress Bar */}
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-navy-100"
              role="progressbar"
              aria-valuenow={completedSteps}
              aria-valuemin={0}
              aria-valuemax={totalSteps}
              aria-label={`Postęp checklisty formalności UWr: ${completedSteps} z ${totalSteps} kroków`}
            >
              <div
                className="h-full rounded-full bg-emerald-clinical transition-all duration-300"
                style={{ width: `${checklistPercent}%` }}
              />
            </div>

            <ul className="mt-4 space-y-2">
              {checklistSteps.map((step) => {
                const checked = checklistState[step.id] === true;
                return (
                  <li key={step.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                        checked
                          ? 'border-emerald-clinical/35 bg-emerald-clinical-soft/45'
                          : 'border-border-subtle bg-canvas hover:border-navy-700/35 hover:bg-surface'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleChecklistItem(facility.id, step.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-clinical"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-xs font-semibold leading-snug ${
                              checked ? 'text-slate-500 line-through' : 'text-navy-900'
                            }`}
                          >
                            {step.title}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {step.detail}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-border-subtle">
                            {CHECKLIST_CATEGORY_LABELS[step.category]}
                          </span>
                          {step.needsVerification && (
                            <span className="rounded bg-amber-clinical-soft px-1.5 py-0.5 text-[10px] font-semibold text-amber-clinical">
                              Potwierdź w placówce
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* (f) Generator Gotowego Maila Aplikacyjnego */}
          <section
            aria-labelledby="section-email-heading"
            className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="section-email-heading"
                className="flex items-center gap-2 text-base font-bold text-navy-900"
              >
                <Mail className="h-4 w-4 text-emerald-clinical" aria-hidden="true" />
                Generator gotowego maila aplikacyjnego
              </h3>
              <span className="rounded-md bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-900">
                Termin: {formatPolishDateRange(dateRange)}
              </span>
            </div>

            {!dateValidation.meets105hRequirement && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-clinical/35 bg-amber-clinical-soft/75 p-2.5 text-xs text-slate-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-clinical" aria-hidden="true" />
                <span>
                  Wybrany termin ma tylko{' '}
                  <strong className="font-semibold">{dateValidation.workingDays} dni roboczych</strong>{' '}
                  (maks. {dateValidation.maxPossibleHours} h). Do spełnienia wymogu 105 h UWr potrzeba min. 14 dni roboczych.
                </span>
              </div>
            )}

            {/* Collapsible Student Signature Fields */}
            <div className="mt-3 rounded-lg border border-border-subtle bg-canvas">
              <button
                type="button"
                onClick={() => setProfileExpanded((prev) => !prev)}
                aria-expanded={profileExpanded}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-semibold text-navy-900 hover:bg-navy-50/70"
              >
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-navy-700" aria-hidden="true" />
                  <span>
                    Twój podpis w mailu:{' '}
                    <span className="font-normal text-slate-600">
                      {studentProfile.fullName.trim() || '[Imię i nazwisko]'} · studia{' '}
                      {studentProfile.studyMode}
                    </span>
                  </span>
                </span>
                {profileExpanded ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                )}
              </button>

              {profileExpanded && (
                <div className="grid grid-cols-1 gap-3 border-t border-border-subtle p-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="student-profile-name"
                      className="block text-[11px] font-semibold text-slate-700"
                    >
                      Imię i nazwisko
                    </label>
                    <input
                      id="student-profile-name"
                      type="text"
                      value={studentProfile.fullName}
                      onChange={(e) => handleProfilePatch({ fullName: e.target.value })}
                      placeholder="np. Anna Kowalska"
                      className="mt-1 w-full rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-profile-phone"
                      className="block text-[11px] font-semibold text-slate-700"
                    >
                      Telefon (opcjonalnie)
                    </label>
                    <input
                      id="student-profile-phone"
                      type="tel"
                      value={studentProfile.phone}
                      onChange={(e) => handleProfilePatch({ phone: e.target.value })}
                      placeholder="np. +48 600 000 000"
                      className="mt-1 w-full rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-profile-mode"
                      className="block text-[11px] font-semibold text-slate-700"
                    >
                      Tryb studiów
                    </label>
                    <select
                      id="student-profile-mode"
                      value={studentProfile.studyMode}
                      onChange={(e) =>
                        handleProfilePatch({
                          studyMode: e.target.value as StudentProfileV1['studyMode'],
                        })
                      }
                      className="mt-1 w-full rounded-md border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="stacjonarne">Stacjonarne</option>
                      <option value="niestacjonarne">Niestacjonarne</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Recipient line */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Odbiorca:{' '}
                {recipientEmail ? (
                  <strong className="font-semibold text-navy-900">{recipientEmail}</strong>
                ) : (
                  <span className="font-medium text-amber-clinical">
                    Brak opublikowanego e-maila na stronie placówki
                  </span>
                )}
              </span>

              {isEmailEdited && (
                <button
                  type="button"
                  onClick={handleResetTemplate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Przywróć szablon
                </button>
              )}
            </div>

            {/* Editable Subject */}
            <div className="mt-2.5">
              <label
                htmlFor="email-draft-subject"
                className="block text-xs font-semibold text-navy-900"
              >
                Temat wiadomości
              </label>
              <input
                id="email-draft-subject"
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-clinical focus:bg-surface"
              />
            </div>

            {/* Editable Body */}
            <div className="mt-3">
              <label
                htmlFor="email-draft-body"
                className="block text-xs font-semibold text-navy-900"
              >
                Treść wiadomości (możesz edytować przed skopiowaniem)
              </label>
              <textarea
                id="email-draft-body"
                rows={12}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2.5 text-xs leading-relaxed text-slate-800 focus:border-emerald-clinical focus:bg-surface"
              />
            </div>

            {/* Copy & Mailto Action Bar */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors ${
                  copiedMail
                    ? 'bg-emerald-clinical-dark'
                    : 'bg-navy-900 hover:bg-navy-800'
                }`}
              >
                {copiedMail ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Skopiowano!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Kopiuj mail
                  </>
                )}
              </button>

              {dynamicMailtoUrl ? (
                <a
                  href={dynamicMailtoUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-clinical bg-emerald-clinical-soft px-4 py-2 text-xs font-semibold text-emerald-clinical-dark transition-colors hover:bg-emerald-clinical hover:text-white"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Otwórz w programie pocztowym (mailto:)
                </a>
              ) : (
                <div className="flex-1 rounded-lg border border-amber-clinical/30 bg-amber-clinical-soft/65 px-3 py-2 text-xs text-slate-800">
                  Placówka nie publikuje bezpośredniego adresu e-mail — skopiuj treść powyżej i użyj{' '}
                  {facility.contact.contact_form_url ? (
                    <a
                      href={facility.contact.contact_form_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-navy-900 underline"
                    >
                      formularza kontaktowego
                    </a>
                  ) : facility.contact.phone ? (
                    <span className="font-semibold text-navy-900">
                      kontaktu telefonicznego ({facility.contact.phone})
                    </span>
                  ) : (
                    <span className="font-semibold text-navy-900">
                      oficjalnej strony placówki
                    </span>
                  )}
                  .
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default FacilityDetailDrawer;
