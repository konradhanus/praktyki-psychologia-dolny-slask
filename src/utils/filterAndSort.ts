import {
  CATEGORY_LABELS,
  SUBCATEGORY_LABELS,
  UWR_LIMITS,
  WROCLAW_DISTRICTS,
} from '../data/uwrRules';
import type {
  CityOption,
  FacetCounts,
  Facility,
  FacilityCategory,
  FacilitySubcategory,
  FilterState,
  FinancialModel,
  PriorityTier,
  SortOption,
  VerificationStatus,
  WroclawDistrict,
} from '../types/facility';
import { facilityMatchesDateRange } from './dateValidation';

export const DEFAULT_MAX_DISTANCE_KM = 200;

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  dateRange: {
    from: UWR_LIMITS.WINDOW_START,
    to: UWR_LIMITS.WINDOW_END,
  },
  filterByAvailableMonths: true,
  priorityTiers: [],
  categories: [],
  subcategories: [],
  locationScope: 'all',
  districts: [],
  selectedCity: null,
  maxDistanceKm: DEFAULT_MAX_DISTANCE_KM,
  financialModels: [],
  krkFilter: 'any',
  sanepidFilter: 'any',
  verificationStatuses: [],
  onlySupervisorConfirmed: false,
  onlyUwrHistorical: false,
  sortBy: 'priority_default',
};

const ALL_PRIORITIES: readonly PriorityTier[] = [1, 2, 3];
const ALL_CATEGORIES: readonly FacilityCategory[] = [
  'psychiatric_hospital',
  'hospital_ward',
  'czp_nfz',
  'addiction_center',
  'hospice_palliative',
  'neuropsychiatry_rehab',
  'clinic_private_public',
];
const ALL_SUBCATEGORIES: readonly FacilitySubcategory[] = [
  'psychiatria_calodobowa',
  'psychiatria_dzienna',
  'psychiatria_dzieci_mlodziezy',
  'psychogeriatria_alzheimer',
  'neurologia',
  'onkologia',
  'rehabilitacja',
  'ginekologia_poloznictwo',
  'pediatria',
  'somatyka',
  'czp',
  'uzaleznienia',
  'hospicjum',
  'poradnia_zp',
  'psychoterapia_kliniczna',
];
const ALL_FINANCIAL_MODELS: readonly FinancialModel[] = [
  'free',
  'employer_pays',
  'student_pays',
  'unknown_verify',
];
const ALL_VERIFICATION_STATUSES: readonly VerificationStatus[] = [
  'verified_internship_page',
  'verified_general_contact',
];

const FINANCIAL_SORT_RANK: Record<FinancialModel, number> = {
  employer_pays: 0,
  free: 1,
  unknown_verify: 2,
  student_pays: 3,
};

/**
 * Lowercases and strips Polish diacritics (including ł -> l) for forgiving search.
 */
export function normalizePolish(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchHaystack(facility: Facility): string {
  const parts: string[] = [
    facility.name,
    facility.department_name,
    facility.city,
    facility.district ?? '',
    facility.county,
    facility.address,
    facility.summary_pl,
    CATEGORY_LABELS[facility.category],
    ...facility.subcategories.map((s) => `${s} ${SUBCATEGORY_LABELS[s]}`),
  ];
  return normalizePolish(parts.join(' '));
}

type FacetKey =
  | 'priorityTiers'
  | 'categories'
  | 'subcategories'
  | 'locationScope'
  | 'districts'
  | 'selectedCity'
  | 'financialModels'
  | 'krkFilter'
  | 'sanepidFilter'
  | 'verificationStatuses'
  | 'onlySupervisorConfirmed'
  | 'onlyUwrHistorical';

function matchesFilters(
  facility: Facility,
  filters: FilterState,
  queryTokens: string[],
  ignoreFacet?: FacetKey,
): boolean {
  if (queryTokens.length > 0) {
    const haystack = buildSearchHaystack(facility);
    for (const token of queryTokens) {
      if (!haystack.includes(token)) return false;
    }
  }

  if (
    filters.filterByAvailableMonths &&
    !facilityMatchesDateRange(facility, filters.dateRange)
  ) {
    return false;
  }

  if (facility.distance_from_wroclaw_km > filters.maxDistanceKm) {
    return false;
  }

  if (
    ignoreFacet !== 'priorityTiers' &&
    filters.priorityTiers.length > 0 &&
    !filters.priorityTiers.includes(facility.priority_tier)
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'categories' &&
    filters.categories.length > 0 &&
    !filters.categories.includes(facility.category)
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'subcategories' &&
    filters.subcategories.length > 0 &&
    !filters.subcategories.some((sub) => facility.subcategories.includes(sub))
  ) {
    return false;
  }

  if (ignoreFacet !== 'locationScope') {
    if (filters.locationScope === 'wroclaw' && !facility.is_wroclaw) {
      return false;
    }
    if (filters.locationScope === 'outside_wroclaw' && facility.is_wroclaw) {
      return false;
    }
  }

  if (
    ignoreFacet !== 'districts' &&
    filters.districts.length > 0 &&
    (!facility.district || !filters.districts.includes(facility.district))
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'selectedCity' &&
    filters.selectedCity &&
    normalizePolish(facility.city) !== normalizePolish(filters.selectedCity)
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'financialModels' &&
    filters.financialModels.length > 0 &&
    !filters.financialModels.includes(facility.financial_model)
  ) {
    return false;
  }

  if (ignoreFacet !== 'krkFilter') {
    if (
      filters.krkFilter === 'no_krk' &&
      facility.requirements.requires_krk !== false
    ) {
      return false;
    }
    if (
      filters.krkFilter === 'requires_krk' &&
      facility.requirements.requires_krk !== true
    ) {
      return false;
    }
  }

  if (ignoreFacet !== 'sanepidFilter') {
    if (
      filters.sanepidFilter === 'requires_sanepid' &&
      facility.requirements.requires_sanepid !== true
    ) {
      return false;
    }
    if (
      filters.sanepidFilter === 'no_sanepid' &&
      facility.requirements.requires_sanepid !== false
    ) {
      return false;
    }
  }

  if (
    ignoreFacet !== 'verificationStatuses' &&
    filters.verificationStatuses.length > 0 &&
    !filters.verificationStatuses.includes(facility.verification.status)
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'onlySupervisorConfirmed' &&
    filters.onlySupervisorConfirmed &&
    !facility.psychologist_supervisor_confirmed
  ) {
    return false;
  }

  if (
    ignoreFacet !== 'onlyUwrHistorical' &&
    filters.onlyUwrHistorical &&
    !facility.uwr_historical_site
  ) {
    return false;
  }

  return true;
}

function tokenizeQuery(query: string): string[] {
  const normalized = normalizePolish(query);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

/**
 * Filters facilities by all active criteria in FilterState.
 */
export function filterFacilities(
  facilities: Facility[],
  filters: FilterState,
): Facility[] {
  const queryTokens = tokenizeQuery(filters.query);
  return facilities.filter((facility) =>
    matchesFilters(facility, filters, queryTokens),
  );
}

function verificationRank(facility: Facility): number {
  return facility.verification.status === 'verified_internship_page' ? 0 : 1;
}

function compareNameAndId(a: Facility, b: Facility): number {
  const byName = a.name.localeCompare(b.name, 'pl');
  if (byName !== 0) return byName;
  const byDept = a.department_name.localeCompare(b.department_name, 'pl');
  if (byDept !== 0) return byDept;
  return a.id.localeCompare(b.id, 'en');
}

function comparePriorityDefault(a: Facility, b: Facility): number {
  if (a.priority_tier !== b.priority_tier) {
    return a.priority_tier - b.priority_tier;
  }
  if (a.is_wroclaw !== b.is_wroclaw) {
    return a.is_wroclaw ? -1 : 1;
  }
  const byVer = verificationRank(a) - verificationRank(b);
  if (byVer !== 0) return byVer;
  if (a.uwr_historical_site !== b.uwr_historical_site) {
    return a.uwr_historical_site ? -1 : 1;
  }
  if (a.psychologist_supervisor_confirmed !== b.psychologist_supervisor_confirmed) {
    return a.psychologist_supervisor_confirmed ? -1 : 1;
  }
  if (a.distance_from_wroclaw_km !== b.distance_from_wroclaw_km) {
    return a.distance_from_wroclaw_km - b.distance_from_wroclaw_km;
  }
  return compareNameAndId(a, b);
}

/**
 * Deterministically sorts facilities without mutating the input array.
 */
export function sortFacilities(
  facilities: Facility[],
  sortBy: SortOption,
): Facility[] {
  const copy = [...facilities];

  copy.sort((a, b) => {
    switch (sortBy) {
      case 'priority_default':
        return comparePriorityDefault(a, b);

      case 'distance_asc': {
        if (a.distance_from_wroclaw_km !== b.distance_from_wroclaw_km) {
          return a.distance_from_wroclaw_km - b.distance_from_wroclaw_km;
        }
        return comparePriorityDefault(a, b);
      }

      case 'verification_desc': {
        const byVer = verificationRank(a) - verificationRank(b);
        if (byVer !== 0) return byVer;
        if (a.psychologist_supervisor_confirmed !== b.psychologist_supervisor_confirmed) {
          return a.psychologist_supervisor_confirmed ? -1 : 1;
        }
        if (a.uwr_historical_site !== b.uwr_historical_site) {
          return a.uwr_historical_site ? -1 : 1;
        }
        return comparePriorityDefault(a, b);
      }

      case 'lead_time_asc': {
        const aDays = a.availability.lead_time_days ?? Number.POSITIVE_INFINITY;
        const bDays = b.availability.lead_time_days ?? Number.POSITIVE_INFINITY;
        if (aDays !== bDays) return aDays - bDays;
        return comparePriorityDefault(a, b);
      }

      case 'financial_best': {
        const byRank =
          FINANCIAL_SORT_RANK[a.financial_model] -
          FINANCIAL_SORT_RANK[b.financial_model];
        if (byRank !== 0) return byRank;
        if (a.financial_model === 'student_pays' && b.financial_model === 'student_pays') {
          const aFee = a.fee_amount_pln ?? Number.POSITIVE_INFINITY;
          const bFee = b.fee_amount_pln ?? Number.POSITIVE_INFINITY;
          if (aFee !== bFee) return aFee - bFee;
        }
        return comparePriorityDefault(a, b);
      }

      case 'uwr_historical_first': {
        if (a.uwr_historical_site !== b.uwr_historical_site) {
          return a.uwr_historical_site ? -1 : 1;
        }
        return comparePriorityDefault(a, b);
      }

      case 'name_asc':
        return compareNameAndId(a, b);
    }
  });

  return copy;
}

/**
 * Computes Booking.com-style cross-facet counts:
 * Each filter group's counts reflect ALL other active filters while ignoring
 * the group itself, so users see truthful option counts before toggling.
 */
export function computeFacetCounts(
  facilities: Facility[],
  filters: FilterState,
): FacetCounts {
  const queryTokens = tokenizeQuery(filters.query);

  const priorityTiers = Object.fromEntries(
    ALL_PRIORITIES.map((p) => [p, 0]),
  ) as Record<PriorityTier, number>;
  const categories = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, 0]),
  ) as Record<FacilityCategory, number>;
  const subcategories = Object.fromEntries(
    ALL_SUBCATEGORIES.map((s) => [s, 0]),
  ) as Record<FacilitySubcategory, number>;
  const districts = Object.fromEntries(
    WROCLAW_DISTRICTS.map((d) => [d, 0]),
  ) as Record<WroclawDistrict, number>;
  const cities: Record<string, number> = {};
  const financialModels = Object.fromEntries(
    ALL_FINANCIAL_MODELS.map((m) => [m, 0]),
  ) as Record<FinancialModel, number>;
  const locationScope = {
    all: 0,
    wroclaw: 0,
    outside_wroclaw: 0,
  };
  const verificationStatuses = Object.fromEntries(
    ALL_VERIFICATION_STATUSES.map((v) => [v, 0]),
  ) as Record<VerificationStatus, number>;

  let krkNo = 0;
  let krkYes = 0;
  let sanepidYes = 0;
  let sanepidNo = 0;
  let uwrHistorical = 0;
  let supervisorConfirmed = 0;

  for (const f of facilities) {
    if (matchesFilters(f, filters, queryTokens, 'priorityTiers')) {
      priorityTiers[f.priority_tier] += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'categories')) {
      categories[f.category] += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'subcategories')) {
      for (const sub of f.subcategories) {
        subcategories[sub] += 1;
      }
    }
    if (matchesFilters(f, filters, queryTokens, 'locationScope')) {
      locationScope.all += 1;
      if (f.is_wroclaw) {
        locationScope.wroclaw += 1;
      } else {
        locationScope.outside_wroclaw += 1;
      }
    }
    if (matchesFilters(f, filters, queryTokens, 'districts')) {
      if (f.district) {
        districts[f.district] += 1;
      }
    }
    if (matchesFilters(f, filters, queryTokens, 'selectedCity')) {
      cities[f.city] = (cities[f.city] ?? 0) + 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'financialModels')) {
      financialModels[f.financial_model] += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'krkFilter')) {
      if (f.requirements.requires_krk === false) krkNo += 1;
      if (f.requirements.requires_krk === true) krkYes += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'sanepidFilter')) {
      if (f.requirements.requires_sanepid === true) sanepidYes += 1;
      if (f.requirements.requires_sanepid === false) sanepidNo += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'verificationStatuses')) {
      verificationStatuses[f.verification.status] += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'onlySupervisorConfirmed')) {
      if (f.psychologist_supervisor_confirmed) supervisorConfirmed += 1;
    }
    if (matchesFilters(f, filters, queryTokens, 'onlyUwrHistorical')) {
      if (f.uwr_historical_site) uwrHistorical += 1;
    }
  }

  return {
    priorityTiers,
    categories,
    subcategories,
    districts,
    cities,
    financialModels,
    locationScope,
    verificationStatuses,
    krkNo,
    krkYes,
    sanepidYes,
    sanepidNo,
    uwrHistorical,
    supervisorConfirmed,
  };
}

/**
 * Returns unique cities with counts and minimum distance from Wrocław,
 * sorted with Wrocław first, then by count desc, distance asc, and name asc.
 */
export function getAvailableCities(facilities: Facility[]): CityOption[] {
  const map = new Map<string, CityOption>();

  for (const f of facilities) {
    const existing = map.get(f.city);
    if (!existing) {
      map.set(f.city, {
        city: f.city,
        count: 1,
        distanceKm: f.distance_from_wroclaw_km,
      });
    } else {
      existing.count += 1;
      if (f.distance_from_wroclaw_km < existing.distanceKm) {
        existing.distanceKm = f.distance_from_wroclaw_km;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.distanceKm === 0 && b.distanceKm !== 0) return -1;
    if (b.distanceKm === 0 && a.distanceKm !== 0) return 1;
    if (b.count !== a.count) return b.count - a.count;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return a.city.localeCompare(b.city, 'pl');
  });
}
