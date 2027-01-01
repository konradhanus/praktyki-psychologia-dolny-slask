import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FINANCIAL_MODEL_LABELS,
  SUBCATEGORY_LABELS,
  VERIFICATION_STATUS_LABELS,
  WROCLAW_DISTRICTS,
} from '../data/uwrRules';
import type {
  FacetCounts,
  FacilityCategory,
  FacilitySubcategory,
  FilterState,
  FinancialModel,
  KrkFilter,
  SanepidFilter,
  VerificationStatus,
  WroclawDistrict,
} from '../types/facility';

export interface FilterSidebarProps {
  filters: FilterState;
  facetCounts: FacetCounts;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  activeFilterCount: number;
  mobileOpen: boolean;
  onMobileClose: () => void;
  totalMatching: number;
}

const CATEGORIES_ORDER: readonly FacilityCategory[] = [
  'psychiatric_hospital',
  'hospital_ward',
  'czp_nfz',
  'addiction_center',
  'hospice_palliative',
  'neuropsychiatry_rehab',
  'clinic_private_public',
];

const SUBCATEGORIES_ORDER: readonly FacilitySubcategory[] = [
  'psychiatria_calodobowa',
  'psychiatria_dzienna',
  'psychiatria_dzieci_mlodziezy',
  'psychogeriatria_alzheimer',
  'neurologia',
  'onkologia',
  'rehabilitacja',
  'uzaleznienia',
  'czp',
  'poradnia_zp',
  'psychoterapia_kliniczna',
  'hospicjum',
  'pediatria',
  'ginekologia_poloznictwo',
  'somatyka',
];

const FINANCIAL_ORDER: readonly FinancialModel[] = [
  'free',
  'employer_pays',
  'student_pays',
  'unknown_verify',
];

const FINANCIAL_DOT_CLASS: Record<FinancialModel, string> = {
  free: 'bg-emerald-clinical',
  employer_pays: 'bg-blue-600',
  student_pays: 'bg-rose-600',
  unknown_verify: 'bg-slate-400',
};

const VERIFICATION_ORDER: readonly VerificationStatus[] = [
  'verified_internship_page',
  'verified_general_contact',
];

function toggleArrayItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function FilterSidebar({
  filters,
  facetCounts,
  onChange,
  onReset,
  activeFilterCount,
  mobileOpen,
  onMobileClose,
  totalMatching,
}: FilterSidebarProps) {
  const [showAllSubcategories, setShowAllSubcategories] = useState(false);

  // Close mobile drawer on Escape & lock scroll
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onMobileClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onMobileClose]);

  const visibleSubcategories = showAllSubcategories
    ? SUBCATEGORIES_ORDER
    : SUBCATEGORIES_ORDER.slice(0, 6);

  const filterContent = (
    <div className="divide-y divide-border-subtle">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-navy-900" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-navy-900">
            Filtruj placówki
          </h2>
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-emerald-clinical hover:bg-emerald-clinical-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Wyczyść
          </button>
        )}
      </div>

      {/* 1. Financial model */}
      <fieldset className="px-4 py-3.5">
        <legend className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
          Model finansowy
        </legend>
        <div className="space-y-2">
          {FINANCIAL_ORDER.map((model) => {
            const checked = filters.financialModels.includes(model);
            const count = facetCounts.financialModels[model];
            return (
              <label
                key={model}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChange({
                        financialModels: toggleArrayItem(
                          filters.financialModels,
                          model,
                        ),
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${FINANCIAL_DOT_CLASS[model]}`}
                    aria-hidden="true"
                  />
                  <span className={checked ? 'font-semibold text-navy-900' : ''}>
                    {FINANCIAL_MODEL_LABELS[model]}
                  </span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  ({count})
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 2. Typ placówki (categories) */}
      <fieldset className="px-4 py-3.5">
        <legend className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
          Typ placówki
        </legend>
        <div className="space-y-2">
          {CATEGORIES_ORDER.map((cat) => {
            const checked = filters.categories.includes(cat);
            const count = facetCounts.categories[cat];
            return (
              <label
                key={cat}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChange({
                        categories: toggleArrayItem(filters.categories, cat),
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span className={checked ? 'font-semibold text-navy-900' : ''}>
                    {CATEGORY_LABELS[cat]}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] font-medium text-slate-400 tabular-nums">
                  ({count})
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 3. Formal requirements & qualification */}
      <div className="space-y-4 px-4 py-3.5">
        <div>
          <h3 className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
            Wymogi formalne i UWr
          </h3>

          {/* KRK */}
          <div className="mb-3 space-y-1.5" role="radiogroup" aria-label="Filtr KRK">
            <p className="text-[11px] font-semibold text-slate-600">
              Zaświadczenie KRK (Ustawa Kamilka)
            </p>
            {(
              [
                { id: 'any', label: 'Wszystkie placówki', count: null },
                {
                  id: 'no_krk',
                  label: 'Bez wymogu KRK (tylko dorośli)',
                  count: facetCounts.krkNo,
                },
                {
                  id: 'requires_krk',
                  label: 'Wymaga KRK (małoletni, 30 zł)',
                  count: facetCounts.krkYes,
                },
              ] as Array<{ id: KrkFilter; label: string; count: number | null }>
            ).map((opt) => (
              <label
                key={opt.id}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="kp-krk-filter"
                    checked={filters.krkFilter === opt.id}
                    onChange={() => onChange({ krkFilter: opt.id })}
                    className="h-3.5 w-3.5 border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span
                    className={
                      filters.krkFilter === opt.id
                        ? 'font-semibold text-navy-900'
                        : ''
                    }
                  >
                    {opt.label}
                  </span>
                </span>
                {opt.count !== null && (
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    ({opt.count})
                  </span>
                )}
              </label>
            ))}
          </div>

          {/* Sanepid */}
          <div className="mb-3 space-y-1.5" role="radiogroup" aria-label="Filtr Sanepid">
            <p className="text-[11px] font-semibold text-slate-600">
              Orzeczenie sanitarne (Sanepid)
            </p>
            {(
              [
                { id: 'any', label: 'Wszystkie', count: null },
                {
                  id: 'no_sanepid',
                  label: 'Bez wymogu Sanepidu',
                  count: facetCounts.sanepidNo,
                },
                {
                  id: 'requires_sanepid',
                  label: 'Wymaga Sanepid',
                  count: facetCounts.sanepidYes,
                },
              ] as Array<{ id: SanepidFilter; label: string; count: number | null }>
            ).map((opt) => (
              <label
                key={opt.id}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="kp-sanepid-filter"
                    checked={filters.sanepidFilter === opt.id}
                    onChange={() => onChange({ sanepidFilter: opt.id })}
                    className="h-3.5 w-3.5 border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span
                    className={
                      filters.sanepidFilter === opt.id
                        ? 'font-semibold text-navy-900'
                        : ''
                    }
                  >
                    {opt.label}
                  </span>
                </span>
                {opt.count !== null && (
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    ({opt.count})
                  </span>
                )}
              </label>
            ))}
          </div>

          {/* UWr historical & psychologist supervisor toggles */}
          <div className="space-y-2 border-t border-slate-100 pt-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters.onlyUwrHistorical}
                  onChange={(e) =>
                    onChange({ onlyUwrHistorical: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                />
                <span
                  className={
                    filters.onlyUwrHistorical
                      ? 'font-semibold text-navy-900'
                      : ''
                  }
                >
                  W bazie dotychczasowych miejsc UWr
                </span>
              </span>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                ({facetCounts.uwrHistorical})
              </span>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters.onlySupervisorConfirmed}
                  onChange={(e) =>
                    onChange({ onlySupervisorConfirmed: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                />
                <span
                  className={
                    filters.onlySupervisorConfirmed
                      ? 'font-semibold text-navy-900'
                      : ''
                  }
                >
                  Potwierdzony psycholog-opiekun
                </span>
              </span>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                ({facetCounts.supervisorConfirmed})
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 4. Profil kliniczny (subcategories, collapsible) */}
      <fieldset className="px-4 py-3.5">
        <legend className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
          Profil kliniczny
        </legend>
        <div className="space-y-2">
          {visibleSubcategories.map((sub) => {
            const checked = filters.subcategories.includes(sub);
            const count = facetCounts.subcategories[sub];
            return (
              <label
                key={sub}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChange({
                        subcategories: toggleArrayItem(
                          filters.subcategories,
                          sub,
                        ),
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span className={checked ? 'font-semibold text-navy-900' : ''}>
                    {SUBCATEGORY_LABELS[sub]}
                  </span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  ({count})
                </span>
              </label>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowAllSubcategories((prev) => !prev)}
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:text-emerald-clinical"
        >
          {showAllSubcategories ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              Zwiń listę profili
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              Pokaż wszystkie profile ({SUBCATEGORIES_ORDER.length})
            </>
          )}
        </button>
      </fieldset>

      {/* 5. Wrocław districts (when relevant) */}
      {filters.locationScope !== 'outside_wroclaw' && (
        <fieldset className="px-4 py-3.5">
          <legend className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
            Dzielnica Wrocławia
          </legend>
          <div className="space-y-2">
            {WROCLAW_DISTRICTS.map((district) => {
              const checked = filters.districts.includes(district);
              const count = facetCounts.districts[district];
              return (
                <label
                  key={district}
                  className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          districts: toggleArrayItem<WroclawDistrict>(
                            filters.districts,
                            district,
                          ),
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                    />
                    <span className={checked ? 'font-semibold text-navy-900' : ''}>
                      {district}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* 6. Source verification status & monthly availability */}
      <fieldset className="px-4 py-3.5">
        <legend className="mb-2 text-xs font-bold tracking-wide text-navy-900 uppercase">
          Weryfikacja i dostępność
        </legend>
        <div className="space-y-2">
          {VERIFICATION_ORDER.map((status) => {
            const checked = filters.verificationStatuses.includes(status);
            const count = facetCounts.verificationStatuses[status];
            return (
              <label
                key={status}
                className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-navy-900"
              >
                <span className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChange({
                        verificationStatuses: toggleArrayItem(
                          filters.verificationStatuses,
                          status,
                        ),
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
                  />
                  <span className={checked ? 'font-semibold text-navy-900' : ''}>
                    {VERIFICATION_STATUS_LABELS[status]}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] font-medium text-slate-400 tabular-nums">
                  ({count})
                </span>
              </label>
            );
          })}

          <label className="mt-2 flex cursor-pointer items-start gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-700 hover:text-navy-900">
            <input
              type="checkbox"
              checked={filters.filterByAvailableMonths}
              onChange={(e) =>
                onChange({ filterByAvailableMonths: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-clinical focus:ring-emerald-clinical"
            />
            <span>
              Uwzględnij miesięczną dostępność naboru z wybranego terminu
            </span>
          </label>
        </div>
      </fieldset>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside
        aria-label="Filtry boczne"
        className="hidden w-72 shrink-0 lg:block xl:w-80"
      >
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-xl border border-border-subtle bg-surface shadow-2xs kp-scrollbar">
          {filterContent}
        </div>
      </aside>

      {/* Mobile slide-over filter drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Panel filtrów"
        >
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-[1px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border-subtle bg-navy-900 px-4 py-3 text-white">
              <span className="font-display text-sm font-bold">
                Filtry wyszukiwania
              </span>
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Zamknij panel filtrów"
                className="rounded-lg p-1.5 text-slate-200 hover:bg-navy-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto kp-scrollbar">
              {filterContent}
            </div>
            <div className="border-t border-border-subtle bg-surface p-3">
              <button
                type="button"
                onClick={onMobileClose}
                className="w-full rounded-lg bg-navy-900 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-800"
              >
                Pokaż wyniki ({totalMatching})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
