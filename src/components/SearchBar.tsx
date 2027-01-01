import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  DATE_PRESETS_2027,
  UWR_LIMITS,
  WROCLAW_DISTRICTS,
} from '../data/uwrRules';
import { DEFAULT_MAX_DISTANCE_KM } from '../utils/filterAndSort';
import type {
  CityOption,
  FilterState,
  LocationScope,
  PriorityTier,
  WorkingDaysValidationResult,
  WroclawDistrict,
} from '../types/facility';

export interface SearchBarProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  cities: CityOption[];
  dateValidation: WorkingDaysValidationResult;
  totalMatching: number;
  totalFacilities: number;
}

const LOCATION_SCOPES: Array<{ id: LocationScope; label: string }> = [
  { id: 'all', label: 'Cały Dolny Śląsk' },
  { id: 'wroclaw', label: 'Tylko Wrocław' },
  { id: 'outside_wroclaw', label: 'Poza Wrocławiem' },
];

const PRIORITY_QUICK_PILLS: Array<{
  id: 'all' | PriorityTier;
  label: string;
}> = [
  { id: 'all', label: 'Wszystkie kliniczne' },
  { id: 1, label: 'Szpital – Psychiatria' },
  { id: 2, label: 'Inny oddział szpitalny' },
  { id: 3, label: 'CZP / Poradnia / Ośrodki' },
];

export function SearchBar({
  filters,
  onChange,
  cities,
  dateValidation,
  totalMatching,
  totalFacilities,
}: SearchBarProps) {
  const showWroclawDistricts = filters.locationScope !== 'outside_wroclaw';
  const showRadiusSlider = filters.locationScope !== 'wroclaw';
  const activeSingleDistrict =
    filters.districts.length === 1 ? filters.districts[0] : '';

  const filteredCities = cities.filter((c) => {
    if (filters.locationScope === 'wroclaw') return c.distanceKm === 0;
    if (filters.locationScope === 'outside_wroclaw') return c.distanceKm > 0;
    return true;
  });

  function handleScopeChange(scope: LocationScope) {
    const patch: Partial<FilterState> = { locationScope: scope };
    if (scope === 'wroclaw') {
      patch.selectedCity = null;
    } else if (scope === 'outside_wroclaw') {
      patch.districts = [];
      if (filters.selectedCity === 'Wrocław') {
        patch.selectedCity = null;
      }
    }
    onChange(patch);
  }

  function handleDistrictSelect(value: string) {
    if (!value) {
      onChange({ districts: [] });
      return;
    }
    onChange({
      districts: [value as WroclawDistrict],
      locationScope: 'wroclaw',
      selectedCity: null,
    });
  }

  function handleCitySelect(value: string) {
    if (!value) {
      onChange({ selectedCity: null });
      return;
    }
    if (value === 'Wrocław') {
      onChange({ selectedCity: 'Wrocław', locationScope: 'wroclaw' });
    } else {
      onChange({
        selectedCity: value,
        districts: [],
        locationScope:
          filters.locationScope === 'wroclaw' ? 'all' : filters.locationScope,
      });
    }
  }

  function handlePriorityQuickPill(pill: 'all' | PriorityTier) {
    if (pill === 'all') {
      onChange({ priorityTiers: [] });
      return;
    }
    const isOnlyThisSelected =
      filters.priorityTiers.length === 1 && filters.priorityTiers[0] === pill;
    onChange({ priorityTiers: isOnlyThisSelected ? [] : [pill] });
  }

  const isDateFullyValid =
    dateValidation.isValidOrder &&
    dateValidation.isWithinUwrWindow &&
    dateValidation.meets105hRequirement;

  return (
    <section
      aria-label="Wyszukiwarka miejsc praktyk i walidator terminu 2027"
      className="border-b border-navy-800 bg-navy-900 pb-6 pt-5 text-white"
    >
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        {/* Concise clinical heading + UWr constraints summary */}
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Znajdź miejsce obowiązkowych praktyk klinicznych
            </h1>
            <p className="mt-1 text-xs text-slate-200 sm:text-sm">
              IV rok psychologii UWr · min. {UWR_LIMITS.REQUIRED_HOURS} h
              zegarowych · maks. {UWR_LIMITS.MAX_HOURS_PER_DAY} h/dzień · 100%
              stacjonarnie w jednej placówce · opiekun psycholog
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-lg border border-white/15 bg-navy-800/80 px-3 py-1.5 text-xs text-slate-200 md:self-auto">
            <Clock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>
              Rejestracja IPS: <strong className="text-white">30.05.2027</strong>{' '}
              · Rozliczenie: <strong className="text-white">15.10.2027</strong>
            </span>
          </div>
        </div>

        {/* Main Booking-style search controls panel */}
        <div className="mt-4 rounded-xl border border-amber-clinical/60 bg-white p-3 text-slate-900 shadow-md sm:p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {/* 1. Free-text query */}
            <div className="lg:col-span-4">
              <label
                htmlFor="kp-search-query"
                className="mb-1 block text-[11px] font-bold tracking-wide text-navy-900 uppercase"
              >
                Szpital, oddział, miasto lub profil
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="kp-search-query"
                  type="text"
                  value={filters.query}
                  onChange={(e) => onChange({ query: e.target.value })}
                  placeholder="Np. psychiatria, Krzyki, onkologia, Wałbrzych..."
                  className="w-full rounded-lg border border-border-subtle bg-canvas py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-clinical focus:bg-white focus:outline-none"
                />
                {filters.query && (
                  <button
                    type="button"
                    onClick={() => onChange({ query: '' })}
                    aria-label="Wyczyść frazę wyszukiwania"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Location scope segmented control */}
              <div
                className="mt-2.5 flex rounded-lg border border-border-subtle bg-canvas p-0.5"
                role="group"
                aria-label="Zakres lokalizacji"
              >
                {LOCATION_SCOPES.map((scope) => {
                  const active = filters.locationScope === scope.id;
                  return (
                    <button
                      key={scope.id}
                      type="button"
                      onClick={() => handleScopeChange(scope.id)}
                      className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                        active
                          ? 'bg-navy-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      {scope.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. District, City & Radius */}
            <div className="lg:col-span-4">
              <span className="mb-1 flex items-center gap-1 text-[11px] font-bold tracking-wide text-navy-900 uppercase">
                <MapPin className="h-3.5 w-3.5 text-emerald-clinical" aria-hidden="true" />
                Lokalizacja i zasięg od Wrocławia
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {showWroclawDistricts && (
                  <div>
                    <label htmlFor="kp-district-select" className="sr-only">
                      Dzielnica Wrocławia
                    </label>
                    <select
                      id="kp-district-select"
                      value={activeSingleDistrict}
                      onChange={(e) => handleDistrictSelect(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-2.5 text-sm text-slate-900 focus:border-emerald-clinical focus:bg-white focus:outline-none"
                    >
                      <option value="">
                        {filters.districts.length > 1
                          ? `Dzielnice (${filters.districts.length})`
                          : 'Wszystkie dzielnice Wr.'}
                      </option>
                      {WROCLAW_DISTRICTS.map((district) => (
                        <option key={district} value={district}>
                          Wrocław · {district}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={showWroclawDistricts ? '' : 'sm:col-span-2'}>
                  <label htmlFor="kp-city-select" className="sr-only">
                    Wybierz miasto
                  </label>
                  <select
                    id="kp-city-select"
                    value={filters.selectedCity ?? ''}
                    onChange={(e) => handleCitySelect(e.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-2.5 text-sm text-slate-900 focus:border-emerald-clinical focus:bg-white focus:outline-none"
                  >
                    <option value="">Wszystkie miasta</option>
                    {filteredCities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.count})
                        {c.distanceKm > 0 ? ` · ${c.distanceKm} km` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {showRadiusSlider ? (
                <div className="mt-2.5 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="kp-radius-slider"
                      className="flex items-center gap-1 font-medium text-slate-700"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      Promień od Wrocławia
                    </label>
                    <span className="font-bold text-navy-900 tabular-nums">
                      {filters.maxDistanceKm >= DEFAULT_MAX_DISTANCE_KM
                        ? `Cały region (≤ ${DEFAULT_MAX_DISTANCE_KM} km)`
                        : `≤ ${filters.maxDistanceKm} km`}
                    </span>
                  </div>
                  <input
                    id="kp-radius-slider"
                    type="range"
                    min={0}
                    max={DEFAULT_MAX_DISTANCE_KM}
                    step={5}
                    value={filters.maxDistanceKm}
                    onChange={(e) =>
                      onChange({ maxDistanceKm: Number(e.target.value) })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-emerald-clinical"
                  />
                </div>
              ) : (
                <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-border-subtle bg-navy-50 px-3 py-2 text-xs text-navy-900">
                  <MapPin className="h-3.5 w-3.5 text-emerald-clinical" aria-hidden="true" />
                  <span>Wyświetlane wyłącznie placówki w granicach Wrocławia (0 km).</span>
                </div>
              )}
            </div>

            {/* 3. Date Range & Presets 2027 */}
            <div className="lg:col-span-4">
              <span className="mb-1 flex items-center gap-1 text-[11px] font-bold tracking-wide text-navy-900 uppercase">
                <Calendar
                  className="h-3.5 w-3.5 text-emerald-clinical"
                  aria-hidden="true"
                />
                Planowany termin praktyk (2027)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="kp-date-from"
                    className="sr-only"
                  >
                    Data rozpoczęcia
                  </label>
                  <input
                    id="kp-date-from"
                    type="date"
                    min={UWR_LIMITS.WINDOW_START}
                    max={UWR_LIMITS.WINDOW_END}
                    value={filters.dateRange.from}
                    onChange={(e) =>
                      onChange({
                        dateRange: { ...filters.dateRange, from: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-2 text-sm text-slate-900 tabular-nums focus:border-emerald-clinical focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="kp-date-to"
                    className="sr-only"
                  >
                    Data zakończenia
                  </label>
                  <input
                    id="kp-date-to"
                    type="date"
                    min={UWR_LIMITS.WINDOW_START}
                    max={UWR_LIMITS.WINDOW_END}
                    value={filters.dateRange.to}
                    onChange={(e) =>
                      onChange({
                        dateRange: { ...filters.dateRange, to: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-border-subtle bg-canvas px-2.5 py-2 text-sm text-slate-900 tabular-nums focus:border-emerald-clinical focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick 2027 presets */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DATE_PRESETS_2027.map((preset) => {
                  const isActive =
                    filters.dateRange.from === preset.from &&
                    filters.dateRange.to === preset.to;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.description}
                      onClick={() =>
                        onChange({
                          dateRange: { from: preset.from, to: preset.to },
                        })
                      }
                      className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'border-emerald-clinical bg-emerald-clinical text-white'
                          : 'border-border-subtle bg-canvas text-slate-700 hover:border-navy-700 hover:text-navy-900'
                      }`}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live UWr 105h Validator Banner */}
          <div
            role="status"
            aria-live="polite"
            className={`mt-3 flex flex-col gap-1.5 rounded-lg border px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between ${
              isDateFullyValid
                ? 'border-emerald-clinical/30 bg-emerald-clinical-soft text-emerald-clinical-dark'
                : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2">
              {isDateFullyValid ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-clinical"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
              )}
              <div className="leading-snug">
                {!dateValidation.isValidOrder ? (
                  <span className="font-semibold">
                    Nieprawidłowy zakres dat — data końcowa nie może być wcześniejsza niż data rozpoczęcia.
                  </span>
                ) : !dateValidation.isWithinUwrWindow ? (
                  <span className="font-semibold">
                    Wybrany termin wykracza poza okno UWr 2027 (01.02.2027 – 30.09.2027). Zakończenie praktyk musi nastąpić do 30.09.2027.
                  </span>
                ) : !dateValidation.meets105hRequirement ? (
                  <span className="font-semibold">
                    Za krótki termin na 105 h: {dateValidation.workingDays} dni
                    roboczych (maks. {dateValidation.maxPossibleHours} h przy 8
                    h/dzień). Brakuje min. {dateValidation.missingWorkingDays}{' '}
                    {dateValidation.missingWorkingDays === 1
                      ? 'dnia roboczego'
                      : 'dni roboczych'}
                    .
                  </span>
                ) : (
                  <span>
                    <strong className="font-bold">
                      {dateValidation.workingDays} dni roboczych · maks.{' '}
                      {dateValidation.maxPossibleHours} h ≥ 105 h
                    </strong>
                    {dateValidation.recommendedDailyHours !== null && (
                      <span className="ml-1.5 text-slate-700">
                        (wystarczy ok. {dateValidation.recommendedDailyHours}{' '}
                        h/dzień)
                      </span>
                    )}
                    {dateValidation.excludedHolidays.length > 0 && (
                      <span className="ml-1.5 text-slate-600">
                        · wyłączone święta PL 2027:{' '}
                        {dateValidation.excludedHolidays
                          .map((h) => h.name)
                          .join(', ')}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>

            {(dateValidation.startsAfterRegistrationDeadline ||
              dateValidation.overlapsAfterRegistrationDeadline) && (
              <div className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-clinical/35 bg-amber-clinical-soft px-2.5 py-1 text-[11px] font-semibold text-amber-950">
                <Info className="h-3.5 w-3.5 shrink-0 text-amber-clinical" aria-hidden="true" />
                <span>
                  Zgłoś praktykę w IPS najpóźniej do 30.05.2027 (także wakacyjną)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Quick priority pills + live results count */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Szybki filtr priorytetu klinicznego"
          >
            {PRIORITY_QUICK_PILLS.map((pill) => {
              const isActive =
                pill.id === 'all'
                  ? filters.priorityTiers.length === 0
                  : filters.priorityTiers.length === 1 &&
                    filters.priorityTiers[0] === pill.id;
              return (
                <button
                  key={String(pill.id)}
                  type="button"
                  onClick={() => handlePriorityQuickPill(pill.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-emerald-clinical bg-emerald-clinical text-white'
                      : 'border-white/20 bg-navy-800/80 text-slate-200 hover:border-white/40 hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-200 tabular-nums">
            Pasujące miejsca:{' '}
            <strong className="text-white">{totalMatching}</strong> z{' '}
            {totalFacilities}
          </p>
        </div>
      </div>
    </section>
  );
}
