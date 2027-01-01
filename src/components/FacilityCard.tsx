import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronRight,
  Heart,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FINANCIAL_MODEL_LABELS,
  PLANNER_STATUS_LABELS,
  PRIORITY_LABELS,
} from '../data/uwrRules';
import type {
  Facility,
  FinancialModel,
  PlannerStatus,
  PriorityTier,
} from '../types/facility';

export interface FacilityCardProps {
  facility: Facility;
  isHovered: boolean;
  isSelected: boolean;
  isShortlisted: boolean;
  plannerStatus?: PlannerStatus;
  onHover: (facilityId: string | null) => void;
  onSelect: (facility: Facility) => void;
  onToggleShortlist: (facilityId: string) => void;
}

const PRIORITY_BORDER: Record<PriorityTier, string> = {
  1: 'border-l-navy-900',
  2: 'border-l-emerald-clinical',
  3: 'border-l-[#1D5B9E]',
};

const PRIORITY_BADGE: Record<PriorityTier, string> = {
  1: 'bg-navy-100 text-navy-900 border-navy-900/15',
  2: 'bg-emerald-clinical-soft text-emerald-clinical-dark border-emerald-clinical/25',
  3: 'bg-sky-50 text-[#1D5B9E] border-[#1D5B9E]/20',
};

function getFinancialBadgeStyle(model: FinancialModel): string {
  switch (model) {
    case 'free':
      return 'bg-emerald-clinical-soft text-emerald-clinical-dark border-emerald-clinical/30';
    case 'employer_pays':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'student_pays':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'unknown_verify':
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getFinancialBadgeText(facility: Facility): string {
  if (facility.financial_model === 'student_pays') {
    if (facility.fee_amount_pln !== null && facility.fee_amount_pln > 0) {
      return `Odpłatne · ${facility.fee_amount_pln.toLocaleString('pl-PL')} zł`;
    }
    return 'Odpłatne (student)';
  }
  return FINANCIAL_MODEL_LABELS[facility.financial_model];
}

export function FacilityCard({
  facility,
  isHovered,
  isSelected,
  isShortlisted,
  plannerStatus,
  onHover,
  onSelect,
  onToggleShortlist,
}: FacilityCardProps) {
  const locationText = facility.is_wroclaw
    ? `Wrocław${facility.district ? ` · ${facility.district}` : ''}`
    : `${facility.city} · ${facility.distance_from_wroclaw_km} km od Wrocławia`;

  return (
    <article
      onMouseEnter={() => onHover(facility.id)}
      onMouseLeave={() => onHover(null)}
      className={`group relative rounded-xl border border-l-4 bg-surface p-4 transition-all ${
        PRIORITY_BORDER[facility.priority_tier]
      } ${
        isSelected
          ? 'border-emerald-clinical ring-2 ring-emerald-clinical/30 shadow-md'
          : isHovered
            ? 'border-navy-700 bg-navy-50/40 shadow-sm'
            : 'border-border-subtle shadow-2xs hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      {/* Top metadata & financial badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
              PRIORITY_BADGE[facility.priority_tier]
            }`}
          >
            {PRIORITY_LABELS[facility.priority_tier].short}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {CATEGORY_LABELS[facility.category]}
          </span>
          {facility.uwr_historical_site && (
            <span className="inline-flex items-center gap-1 rounded-md border border-navy-900/20 bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy-900">
              <Building2 className="h-3 w-3 text-navy-700" aria-hidden="true" />
              Baza UWr
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${getFinancialBadgeStyle(
              facility.financial_model,
            )}`}
          >
            {getFinancialBadgeText(facility)}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleShortlist(facility.id);
            }}
            aria-pressed={isShortlisted}
            aria-label={
              isShortlisted
                ? `Usuń ${facility.name} z Mojego Planera`
                : `Zapisz ${facility.name} w Moim Planerze`
            }
            title={isShortlisted ? 'Zapisano w Planerze' : 'Zapisz w Planerze'}
            className={`rounded-lg border p-1.5 transition-colors ${
              isShortlisted
                ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'border-border-subtle bg-white text-slate-400 hover:border-slate-300 hover:text-rose-500'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isShortlisted ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Main title & department */}
      <div className="mt-2.5">
        <button
          type="button"
          onClick={() => onSelect(facility)}
          className="block w-full text-left focus-visible:outline-emerald-clinical"
        >
          <p className="text-xs font-semibold text-navy-800 group-hover:text-navy-900">
            {facility.name}
          </p>
          <h3 className="mt-0.5 font-display text-[15px] leading-snug font-bold text-slate-900 group-hover:text-emerald-clinical-dark">
            {facility.department_name}
          </h3>
        </button>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-emerald-clinical"
              aria-hidden="true"
            />
            {locationText}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="truncate text-slate-500">
            {facility.address}, {facility.postal_code}
          </span>
        </div>
      </div>

      {/* Compact formal & clinical chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {facility.requirements.requires_krk === true ? (
          <span className="inline-flex items-center gap-1 rounded border border-amber-clinical/35 bg-amber-clinical-soft px-2 py-0.5 text-amber-950">
            <ShieldAlert className="h-3 w-3 text-amber-clinical" aria-hidden="true" />
            KRK 30 zł (małoletni)
          </span>
        ) : facility.requirements.requires_krk === false ? (
          <span className="inline-flex items-center gap-1 rounded border border-emerald-clinical/25 bg-emerald-clinical-soft/70 px-2 py-0.5 text-emerald-clinical-dark">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Bez KRK
          </span>
        ) : (
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
            KRK: do potw.
          </span>
        )}

        {facility.requirements.requires_sanepid === true && (
          <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700">
            Sanepid
          </span>
        )}
        {facility.requirements.requires_sanepid === false && (
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
            Bez Sanepidu
          </span>
        )}

        {facility.psychologist_supervisor_confirmed ? (
          <span className="inline-flex items-center gap-1 rounded border border-emerald-clinical/25 bg-white px-2 py-0.5 text-emerald-clinical-dark">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Psycholog ✓
          </span>
        ) : (
          <span className="rounded border border-amber-clinical/30 bg-amber-clinical-soft/60 px-2 py-0.5 text-amber-900">
            Opiekun: do potw.
          </span>
        )}

        {isShortlisted && plannerStatus && (
          <span className="rounded border border-navy-900/20 bg-navy-900 px-2 py-0.5 text-white">
            Planer: {PLANNER_STATUS_LABELS[plannerStatus]}
          </span>
        )}
      </div>

      {/* Summary */}
      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
        {facility.summary_pl}
      </p>

      {/* Footer: verification provenance + primary CTA */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <BadgeCheck
            className={`h-3.5 w-3.5 shrink-0 ${
              facility.verification.status === 'verified_internship_page'
                ? 'text-emerald-clinical'
                : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <span className="font-medium text-slate-600">
            {facility.verification.status === 'verified_internship_page'
              ? 'Strona praktyk'
              : 'Oficjalny kontakt'}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums">
            {facility.verification.last_verified_at}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(facility)}
          className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-navy-800"
        >
          Zobacz szczegóły
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
