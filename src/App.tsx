import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Columns2,
  Filter,
  List,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
  SearchX,
  X,
} from 'lucide-react';
import { FacilityCard } from './components/FacilityCard';
import { FacilityDetailDrawer } from './components/FacilityDetailDrawer';
import { FacilityMap } from './components/FacilityMap';
import { FilterSidebar } from './components/FilterSidebar';
import { Header } from './components/Header';
import { PlannerView } from './components/PlannerView';
import { PwaBanner } from './components/PwaBanner';
import { SearchBar } from './components/SearchBar';
import { UwrGuideView } from './components/UwrGuideView';
import {
  CATEGORY_LABELS,
  FINANCIAL_MODEL_LABELS,
  PRIORITY_LABELS,
  SORT_OPTION_LABELS,
  SUBCATEGORY_LABELS,
  VERIFICATION_STATUS_LABELS,
} from './data/uwrRules';
import { useFacilities } from './hooks/useFacilities';
import { usePlanner } from './hooks/usePlanner';
import { usePwaStatus } from './hooks/usePwaStatus';
import type {
  AppTab,
  Facility,
  FilterState,
  PlannerStoreV1,
  SortOption,
  StudentProfileV1,
  ViewMode,
} from './types/facility';
import { validateDateRange } from './utils/dateValidation';
import {
  computeFacetCounts,
  DEFAULT_FILTERS,
  DEFAULT_MAX_DISTANCE_KM,
  filterFacilities,
  getAvailableCities,
  sortFacilities,
} from './utils/filterAndSort';

const SORT_OPTIONS_ORDER: readonly SortOption[] = [
  'priority_default',
  'distance_asc',
  'verification_desc',
  'lead_time_asc',
  'financial_best',
  'uwr_historical_first',
  'name_asc',
];

function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  count += filters.priorityTiers.length;
  count += filters.categories.length;
  count += filters.subcategories.length;
  if (filters.locationScope !== 'all') count += 1;
  count += filters.districts.length;
  if (filters.selectedCity) count += 1;
  if (filters.maxDistanceKm < DEFAULT_MAX_DISTANCE_KM) count += 1;
  count += filters.financialModels.length;
  if (filters.krkFilter !== 'any') count += 1;
  if (filters.sanepidFilter !== 'any') count += 1;
  count += filters.verificationStatuses.length;
  if (filters.onlySupervisorConfirmed) count += 1;
  if (filters.onlyUwrHistorical) count += 1;
  if (!filters.filterByAvailableMonths) count += 1;
  return count;
}

interface ActiveChip {
  key: string;
  label: string;
  onRemove: () => void;
}

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return true;
    }
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    setIsDesktop(mql.matches);
    const handler = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  return isDesktop;
}

export default function App() {
  const { dataset, facilities, loading, error, reload } = useFacilities();
  const planner = usePlanner();
  const pwa = usePwaStatus();
  const isDesktop = useIsDesktop();

  const [activeTab, setActiveTab] = useState<AppTab>('search');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [desktopView, setDesktopView] = useState<ViewMode>('split');
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleTabChange = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      // ignore in jsdom
    }
  }, []);

  const [hoveredFacilityId, setHoveredFacilityId] = useState<string | null>(
    null,
  );
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    null,
  );

  // Restore deep-linked facility from URL hash (#placowka/<id>) once dataset loads
  useEffect(() => {
    if (facilities.length === 0) return;
    const match = /^#placowka\/([a-z0-9-]+)$/i.exec(window.location.hash);
    if (match) {
      const targetId = match[1];
      if (facilities.some((f) => f.id === targetId)) {
        setSelectedFacilityId(targetId);
      }
    }
  }, [facilities]);

  const handleOpenFacility = useCallback((facility: Facility) => {
    setSelectedFacilityId(facility.id);
    try {
      window.history.replaceState(null, '', `#placowka/${facility.id}`);
    } catch {
      // ignore history errors in restricted environments
    }
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedFacilityId(null);
    try {
      if (window.location.hash.startsWith('#placowka/')) {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search,
        );
      }
    } catch {
      // ignore history errors
    }
  }, []);

  const handleFilterChange = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      dateRange: prev.dateRange,
      sortBy: prev.sortBy,
    }));
  }, []);

  const handleInstallClick = useCallback(() => {
    void pwa.promptInstall();
  }, [pwa]);

  const handleUpdateStudentProfile = useCallback(
    (profile: StudentProfileV1) => {
      planner.updateStudentProfile({
        fullName: profile.fullName,
        phone: profile.phone,
        studyMode: profile.studyMode,
      });
    },
    [planner],
  );

  const dateValidation = useMemo(
    () => validateDateRange(filters.dateRange),
    [filters.dateRange],
  );

  const cities = useMemo(() => getAvailableCities(facilities), [facilities]);

  const facetCounts = useMemo(
    () => computeFacetCounts(facilities, filters),
    [facilities, filters],
  );

  const visibleFacilities = useMemo(() => {
    const filtered = filterFacilities(facilities, filters);
    return sortFacilities(filtered, filters.sortBy);
  }, [facilities, filters]);

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters),
    [filters],
  );

  const selectedFacility = useMemo(
    () =>
      selectedFacilityId
        ? (facilities.find((f) => f.id === selectedFacilityId) ?? null)
        : null,
    [facilities, selectedFacilityId],
  );

  const plannerStoreSnapshot: PlannerStoreV1 = useMemo(
    () => ({
      schemaVersion: 1,
      entries: planner.entries,
    }),
    [planner.entries],
  );

  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    if (filters.query.trim()) {
      chips.push({
        key: 'query',
        label: `Szukaj: „${filters.query.trim()}”`,
        onRemove: () => handleFilterChange({ query: '' }),
      });
    }
    if (filters.locationScope === 'wroclaw') {
      chips.push({
        key: 'scope-wro',
        label: 'Tylko Wrocław',
        onRemove: () => handleFilterChange({ locationScope: 'all' }),
      });
    } else if (filters.locationScope === 'outside_wroclaw') {
      chips.push({
        key: 'scope-out',
        label: 'Poza Wrocławiem',
        onRemove: () => handleFilterChange({ locationScope: 'all' }),
      });
    }
    for (const d of filters.districts) {
      chips.push({
        key: `district-${d}`,
        label: `Wrocław · ${d}`,
        onRemove: () =>
          handleFilterChange({
            districts: filters.districts.filter((x) => x !== d),
          }),
      });
    }
    if (filters.selectedCity) {
      chips.push({
        key: `city-${filters.selectedCity}`,
        label: `Miasto: ${filters.selectedCity}`,
        onRemove: () => handleFilterChange({ selectedCity: null }),
      });
    }
    if (filters.maxDistanceKm < DEFAULT_MAX_DISTANCE_KM) {
      chips.push({
        key: 'distance',
        label: `≤ ${filters.maxDistanceKm} km od Wrocławia`,
        onRemove: () =>
          handleFilterChange({ maxDistanceKm: DEFAULT_MAX_DISTANCE_KM }),
      });
    }
    for (const tier of filters.priorityTiers) {
      chips.push({
        key: `tier-${tier}`,
        label: PRIORITY_LABELS[tier].short,
        onRemove: () =>
          handleFilterChange({
            priorityTiers: filters.priorityTiers.filter((t) => t !== tier),
          }),
      });
    }
    for (const cat of filters.categories) {
      chips.push({
        key: `cat-${cat}`,
        label: CATEGORY_LABELS[cat],
        onRemove: () =>
          handleFilterChange({
            categories: filters.categories.filter((c) => c !== cat),
          }),
      });
    }
    for (const sub of filters.subcategories) {
      chips.push({
        key: `sub-${sub}`,
        label: SUBCATEGORY_LABELS[sub],
        onRemove: () =>
          handleFilterChange({
            subcategories: filters.subcategories.filter((s) => s !== sub),
          }),
      });
    }
    for (const model of filters.financialModels) {
      chips.push({
        key: `fin-${model}`,
        label: FINANCIAL_MODEL_LABELS[model],
        onRemove: () =>
          handleFilterChange({
            financialModels: filters.financialModels.filter((m) => m !== model),
          }),
      });
    }
    if (filters.krkFilter === 'no_krk') {
      chips.push({
        key: 'krk-no',
        label: 'Bez wymogu KRK',
        onRemove: () => handleFilterChange({ krkFilter: 'any' }),
      });
    } else if (filters.krkFilter === 'requires_krk') {
      chips.push({
        key: 'krk-yes',
        label: 'Wymaga KRK (małoletni)',
        onRemove: () => handleFilterChange({ krkFilter: 'any' }),
      });
    }
    if (filters.sanepidFilter === 'no_sanepid') {
      chips.push({
        key: 'san-no',
        label: 'Bez Sanepidu',
        onRemove: () => handleFilterChange({ sanepidFilter: 'any' }),
      });
    } else if (filters.sanepidFilter === 'requires_sanepid') {
      chips.push({
        key: 'san-yes',
        label: 'Wymaga Sanepid',
        onRemove: () => handleFilterChange({ sanepidFilter: 'any' }),
      });
    }
    if (filters.onlyUwrHistorical) {
      chips.push({
        key: 'uwr-hist',
        label: 'Baza UWr',
        onRemove: () => handleFilterChange({ onlyUwrHistorical: false }),
      });
    }
    if (filters.onlySupervisorConfirmed) {
      chips.push({
        key: 'sup-ok',
        label: 'Psycholog potwierdzony',
        onRemove: () => handleFilterChange({ onlySupervisorConfirmed: false }),
      });
    }
    for (const st of filters.verificationStatuses) {
      chips.push({
        key: `ver-${st}`,
        label: VERIFICATION_STATUS_LABELS[st],
        onRemove: () =>
          handleFilterChange({
            verificationStatuses: filters.verificationStatuses.filter(
              (s) => s !== st,
            ),
          }),
      });
    }

    return chips;
  }, [filters, handleFilterChange]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        shortlistCount={planner.shortlistCount}
        isOnline={pwa.isOnline}
        canInstall={pwa.canInstall}
        onInstall={handleInstallClick}
        totalFacilitiesCount={facilities.length}
      />

      <PwaBanner
        isOnline={pwa.isOnline}
        canInstall={pwa.canInstall}
        onInstall={handleInstallClick}
      />

      {planner.storageWarning && (
        <div
          role="alert"
          className="border-b border-amber-clinical/30 bg-amber-clinical-soft px-3 py-2 text-xs text-amber-950 sm:px-6"
        >
          <div className="mx-auto max-w-[1440px]">
            <strong>Uwaga:</strong> przeglądarka zablokowała zapis w{' '}
            <code>localStorage</code> (np. tryb prywatny). Użyj funkcji{' '}
            <strong>Eksportuj notatki (JSON)</strong> w zakładce Mój Planer,
            aby zachować swoje dane.
          </div>
        </div>
      )}

      {/* TAB 1: SEARCH & MAP */}
      {activeTab === 'search' && (
        <main className="flex-1 pb-20 lg:pb-10">
          <SearchBar
            filters={filters}
            onChange={handleFilterChange}
            cities={cities}
            dateValidation={dateValidation}
            totalMatching={visibleFacilities.length}
            totalFacilities={facilities.length}
          />

          <div className="mx-auto max-w-[1440px] px-3 pt-5 sm:px-6">
            {/* Error loading dataset */}
            {error && !loading && (
              <div
                role="alert"
                className="mx-auto max-w-2xl rounded-xl border border-rose-200 bg-rose-50 p-6 text-center shadow-2xs"
              >
                <AlertCircle
                  className="mx-auto h-9 w-9 text-rose-600"
                  aria-hidden="true"
                />
                <h2 className="mt-3 font-display text-base font-bold text-rose-950">
                  Nie udało się wczytać bazy placówek
                </h2>
                <p className="mt-1.5 text-sm text-rose-800">{error}</p>
                <button
                  type="button"
                  onClick={reload}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-800"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Spróbuj ponownie
                </button>
              </div>
            )}

            {/* Main workspace: Sidebar + Results/Map */}
            {!error && (
              <div className="flex items-start gap-5">
                <FilterSidebar
                  filters={filters}
                  facetCounts={facetCounts}
                  onChange={handleFilterChange}
                  onReset={handleResetFilters}
                  activeFilterCount={activeFilterCount}
                  mobileOpen={mobileFiltersOpen}
                  onMobileClose={() => setMobileFiltersOpen(false)}
                  totalMatching={visibleFacilities.length}
                />

                <div className="min-w-0 flex-1">
                  {/* Results control toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 shadow-2xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Mobile filter button */}
                      <button
                        type="button"
                        onClick={() => setMobileFiltersOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/20 bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy-900 transition-colors hover:bg-navy-100 lg:hidden"
                      >
                        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                        Filtry
                        {activeFilterCount > 0 && (
                          <span className="rounded-full bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>

                      <p className="text-xs font-medium text-slate-600 sm:text-sm">
                        {loading ? (
                          <span>Wczytywanie zweryfikowanej bazy...</span>
                        ) : (
                          <>
                            Znaleziono{' '}
                            <strong className="font-bold text-navy-900 tabular-nums">
                              {visibleFacilities.length}
                            </strong>{' '}
                            z{' '}
                            <span className="tabular-nums">
                              {facilities.length}
                            </span>{' '}
                            placówek
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Sort selector */}
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor="kp-sort-select"
                          className="hidden text-xs font-semibold text-slate-500 sm:inline"
                        >
                          Sortuj:
                        </label>
                        <select
                          id="kp-sort-select"
                          value={filters.sortBy}
                          onChange={(e) =>
                            handleFilterChange({
                              sortBy: e.target.value as SortOption,
                            })
                          }
                          className="rounded-lg border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs font-semibold text-navy-900 focus:border-emerald-clinical focus:bg-white focus:outline-none"
                        >
                          {SORT_OPTIONS_ORDER.map((opt) => (
                            <option key={opt} value={opt}>
                              {SORT_OPTION_LABELS[opt]}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Desktop view switcher: Split | Lista | Mapa */}
                      <div
                        className="hidden items-center rounded-lg border border-border-subtle bg-canvas p-0.5 lg:inline-flex"
                        role="group"
                        aria-label="Tryb widoku wyników"
                      >
                        {(
                          [
                            {
                              id: 'split',
                              label: 'Split',
                              icon: Columns2,
                              title: 'Widok Split (Lista + Mapa)',
                            },
                            {
                              id: 'list',
                              label: 'Lista',
                              icon: List,
                              title: 'Widok Lista',
                            },
                            {
                              id: 'map',
                              label: 'Mapa',
                              icon: MapIcon,
                              title: 'Pełna Mapa',
                            },
                          ] as Array<{
                            id: ViewMode;
                            label: string;
                            icon: typeof Columns2;
                            title: string;
                          }>
                        ).map((mode) => {
                          const Icon = mode.icon;
                          const active = desktopView === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              title={mode.title}
                              onClick={() => setDesktopView(mode.id)}
                              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                active
                                  ? 'bg-navy-900 text-white shadow-2xs'
                                  : 'text-slate-600 hover:text-navy-900'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              {mode.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Active filter chips bar */}
                  {activeChips.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {activeChips.map((chip) => (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={chip.onRemove}
                          className="inline-flex items-center gap-1 rounded-full border border-navy-900/15 bg-white px-2.5 py-1 text-xs font-medium text-navy-900 shadow-2xs transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-900"
                        >
                          <span>{chip.label}</span>
                          <X className="h-3 w-3 opacity-70" aria-hidden="true" />
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-emerald-clinical hover:bg-emerald-clinical-soft"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Wyczyść wszystkie
                      </button>
                    </div>
                  )}

                  {/* Loading skeleton */}
                  {loading && (
                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="space-y-3 lg:col-span-6">
                        {[1, 2, 3, 4].map((idx) => (
                          <div
                            key={idx}
                            className="h-44 animate-pulse rounded-xl border border-border-subtle bg-white p-4"
                          >
                            <div className="h-4 w-32 rounded bg-slate-200" />
                            <div className="mt-3 h-5 w-3/4 rounded bg-slate-200" />
                            <div className="mt-2 h-3.5 w-1/2 rounded bg-slate-100" />
                            <div className="mt-5 flex gap-2">
                              <div className="h-5 w-20 rounded bg-slate-100" />
                              <div className="h-5 w-24 rounded bg-slate-100" />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden h-[540px] animate-pulse rounded-xl border border-border-subtle bg-slate-200/70 lg:col-span-6 lg:block" />
                    </div>
                  )}

                  {/* Empty state */}
                  {!loading && visibleFacilities.length === 0 && (
                    <div className="mt-4 rounded-xl border border-border-subtle bg-surface px-6 py-12 text-center shadow-2xs">
                      <SearchX
                        className="mx-auto h-10 w-10 text-slate-400"
                        aria-hidden="true"
                      />
                      <h2 className="mt-3 font-display text-base font-bold text-navy-900">
                        Brak placówek dla wybranych filtrów
                      </h2>
                      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                        Spróbuj poszerzyć promień od Wrocławia, zmienić model
                        finansowy lub wyczyścić aktywne filtry.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-800"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Wyczyść filtry
                      </button>
                    </div>
                  )}

                  {/* Active Results: Single-mount Desktop OR Mobile view */}
                  {!loading && visibleFacilities.length > 0 && (
                    <div className="mt-4">
                      {isDesktop ? (
                        <>
                          {desktopView === 'split' && (
                            <div className="grid grid-cols-12 items-start gap-4">
                              <div className="col-span-6 space-y-3 xl:col-span-6">
                                {visibleFacilities.map((facility) => {
                                  const entry = planner.getEntry(facility.id);
                                  return (
                                    <FacilityCard
                                      key={facility.id}
                                      facility={facility}
                                      isHovered={
                                        hoveredFacilityId === facility.id
                                      }
                                      isSelected={
                                        selectedFacilityId === facility.id
                                      }
                                      isShortlisted={Boolean(entry)}
                                      plannerStatus={entry?.status}
                                      onHover={setHoveredFacilityId}
                                      onSelect={handleOpenFacility}
                                      onToggleShortlist={planner.toggleShortlist}
                                    />
                                  );
                                })}
                              </div>
                              <div className="sticky top-20 col-span-6 h-[calc(100vh-6.5rem)] xl:col-span-6">
                                <FacilityMap
                                  facilities={visibleFacilities}
                                  hoveredFacilityId={hoveredFacilityId}
                                  selectedFacilityId={selectedFacilityId}
                                  isOnline={pwa.isOnline}
                                  onHover={setHoveredFacilityId}
                                  onSelect={handleOpenFacility}
                                />
                              </div>
                            </div>
                          )}

                          {desktopView === 'list' && (
                            <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
                              {visibleFacilities.map((facility) => {
                                const entry = planner.getEntry(facility.id);
                                return (
                                  <FacilityCard
                                    key={facility.id}
                                    facility={facility}
                                    isHovered={
                                      hoveredFacilityId === facility.id
                                    }
                                    isSelected={
                                      selectedFacilityId === facility.id
                                    }
                                    isShortlisted={Boolean(entry)}
                                    plannerStatus={entry?.status}
                                    onHover={setHoveredFacilityId}
                                    onSelect={handleOpenFacility}
                                    onToggleShortlist={planner.toggleShortlist}
                                  />
                                );
                              })}
                            </div>
                          )}

                          {desktopView === 'map' && (
                            <div className="h-[calc(100vh-14rem)] min-h-[540px]">
                              <FacilityMap
                                facilities={visibleFacilities}
                                hoveredFacilityId={hoveredFacilityId}
                                selectedFacilityId={selectedFacilityId}
                                isOnline={pwa.isOnline}
                                onHover={setHoveredFacilityId}
                                onSelect={handleOpenFacility}
                              />
                            </div>
                          )}
                        </>
                      ) : mobileView === 'list' ? (
                        <div className="space-y-3">
                          {visibleFacilities.map((facility) => {
                            const entry = planner.getEntry(facility.id);
                            return (
                              <FacilityCard
                                key={facility.id}
                                facility={facility}
                                isHovered={hoveredFacilityId === facility.id}
                                isSelected={selectedFacilityId === facility.id}
                                isShortlisted={Boolean(entry)}
                                plannerStatus={entry?.status}
                                onHover={setHoveredFacilityId}
                                onSelect={handleOpenFacility}
                                onToggleShortlist={planner.toggleShortlist}
                              />
                            );
                          })}
                        </div>
                      ) : (
                        <div className="h-[72vh] min-h-[440px]">
                          <FacilityMap
                            facilities={visibleFacilities}
                            hoveredFacilityId={hoveredFacilityId}
                            selectedFacilityId={selectedFacilityId}
                            isOnline={pwa.isOnline}
                            onHover={setHoveredFacilityId}
                            onSelect={handleOpenFacility}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Booking-style Mobile Floating Map / List Toggle */}
          {!isDesktop &&
            !loading &&
            !error &&
            visibleFacilities.length > 0 &&
            !selectedFacility &&
            !mobileFiltersOpen && (
              <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
                <button
                  type="button"
                  onClick={() =>
                    setMobileView((v) => (v === 'list' ? 'map' : 'list'))
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-navy-900 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-transform active:scale-95"
                >
                  {mobileView === 'list' ? (
                    <>
                      <MapIcon
                        className="h-4 w-4 text-emerald-400"
                        aria-hidden="true"
                      />
                      Pokaż mapę
                    </>
                  ) : (
                    <>
                      <List
                        className="h-4 w-4 text-emerald-400"
                        aria-hidden="true"
                      />
                      Pokaż listę
                    </>
                  )}
                </button>
              </div>
            )}
        </main>
      )}

      {/* TAB 2: MY PLANNER / SHORTLIST CRM */}
      {activeTab === 'planner' && (
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-6 sm:px-6">
          <PlannerView
            facilities={facilities}
            plannerStore={plannerStoreSnapshot}
            checklistsStore={planner.checklists}
            onOpenFacility={handleOpenFacility}
            onStatusChange={planner.setStatus}
            onNotesChange={planner.setNotes}
            onRemove={planner.removeFromShortlist}
            onExportJson={planner.exportBackup}
            onImportJson={planner.importBackup}
            onGoToSearch={() => handleTabChange('search')}
          />
        </main>
      )}

      {/* TAB 3: UWR FORMAL GUIDE */}
      {activeTab === 'guide' && (
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-6 sm:px-6">
          <UwrGuideView onGoToSearch={() => handleTabChange('search')} />
        </main>
      )}

      {/* GLOBAL FACILITY DETAIL DRAWER */}
      <FacilityDetailDrawer
        facility={selectedFacility}
        dateRange={filters.dateRange}
        isShortlisted={
          selectedFacility ? planner.isShortlisted(selectedFacility.id) : false
        }
        plannerEntry={
          selectedFacility ? planner.getEntry(selectedFacility.id) : undefined
        }
        checklistState={
          selectedFacility
            ? (planner.checklists.byFacility[selectedFacility.id] ?? {})
            : {}
        }
        studentProfile={planner.studentProfile}
        onClose={handleCloseDrawer}
        onToggleShortlist={planner.toggleShortlist}
        onStatusChange={planner.setStatus}
        onNotesChange={planner.setNotes}
        onToggleChecklistItem={planner.toggleChecklistItem}
        onUpdateStudentProfile={handleUpdateStudentProfile}
      />

      {/* SUBTLE CLINICAL FOOTER */}
      <footer className="border-t border-border-subtle bg-surface py-5 text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-semibold text-navy-900">
              KlinikaPraktyk
            </strong>{' '}
            · Praktyki z psychologii klinicznej i zdrowia (IV rok IPS UWr) ·
            Zarządzenia Rektora UWr 187/2022 i 109/2024, Regulamin WNHiP 2023,
            IPS 2025.
          </p>
          <p className="shrink-0 tabular-nums">
            {dataset?.metadata ? (
              <>
                Baza v{dataset.metadata.version} · Ostatnia weryfikacja:{' '}
                <strong className="text-slate-700">
                  {dataset.metadata.last_verified_date}
                </strong>
              </>
            ) : (
              'Tryb statyczny PWA · dane Planera zapisywane lokalnie'
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
