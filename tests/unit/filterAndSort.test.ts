import { describe, expect, it } from 'vitest';
import type { Facility } from '../../src/types/facility';
import {
  computeFacetCounts,
  DEFAULT_FILTERS,
  filterFacilities,
  getAvailableCities,
  sortFacilities,
} from '../../src/utils/filterAndSort';

const BASE: Facility = {
  id: 'base-1',
  name: 'Szpital Psychiatryczny Wrocław',
  department_name: 'Oddział Psychiatrii Dorosłych',
  category: 'psychiatric_hospital',
  subcategories: ['psychiatria_calodobowa'],
  priority_tier: 1,
  city: 'Wrocław',
  is_wroclaw: true,
  district: 'Krzyki',
  county: 'm. Wrocław',
  address: 'ul. Kliniczna 1',
  postal_code: '50-001',
  coordinates: { lat: 51.09, lng: 17.03, geocode_precision: 'exact_building' },
  distance_from_wroclaw_km: 0,
  mode: 'onsite',
  supports_105h_single_site: true,
  psychologist_supervisor_confirmed: true,
  financial_model: 'free',
  fee_details: 'Bezpłatne',
  fee_amount_pln: 0,
  uwr_historical_site: true,
  requirements: {
    requires_uwr_agreement: true,
    requires_oc_nnw: true,
    requires_krk: false,
    requires_sanepid: true,
    requires_wzw_b: true,
    requires_medical_clearance: true,
    requires_own_coat_shoes: true,
    additional_notes: null,
  },
  availability: {
    type: 'continuous',
    available_months: [2, 3, 4, 5, 6, 7, 8, 9],
    lead_time_days: 30,
    lead_time_note: '30 dni',
  },
  contact: {
    department: 'Dział Kadr',
    email: 'praktyki@szpital.pl',
    phone: '71 000 00 00',
    contact_form_url: null,
    application_instructions: 'E-mail.',
  },
  verification: {
    status: 'verified_internship_page',
    website: 'https://example.org',
    internship_page_url: 'https://example.org/praktyki',
    source_urls: ['https://example.org/praktyki'],
    last_verified_at: '2027-01-01',
    verification_notes: 'Zweryfikowane.',
  },
  summary_pl: 'Oddział psychiatryczny całodobowy dla dorosłych.',
};

const FIXTURES: Facility[] = [
  BASE,
  {
    ...BASE,
    id: 'wro-paid-clinic',
    name: 'Consilia Centrum Terapii',
    department_name: 'Program Psychologia w Praktyce',
    category: 'clinic_private_public',
    subcategories: ['psychoterapia_kliniczna', 'poradnia_zp'],
    priority_tier: 3,
    district: 'Śródmieście',
    financial_model: 'student_pays',
    fee_details: '3675 zł brutto za 105h',
    fee_amount_pln: 3675,
    uwr_historical_site: false,
    requirements: {
      ...BASE.requirements,
      requires_krk: false,
      requires_sanepid: false,
    },
    availability: {
      type: 'continuous',
      available_months: [2, 3, 4, 5, 6, 7, 8, 9],
      lead_time_days: 7,
      lead_time_note: '7 dni',
    },
    verification: {
      ...BASE.verification,
      status: 'verified_internship_page',
    },
  },
  {
    ...BASE,
    id: 'wro-kids-hospital',
    name: 'Klinika Psychiatrii Dzieci',
    department_name: 'Oddział Dziecięcy',
    category: 'hospital_ward',
    subcategories: ['psychiatria_dzieci_mlodziezy', 'pediatria'],
    priority_tier: 2,
    district: 'Fabryczna',
    financial_model: 'employer_pays',
    fee_details: 'Staż z wynagrodzeniem',
    fee_amount_pln: null,
    uwr_historical_site: true,
    requirements: {
      ...BASE.requirements,
      requires_krk: true,
      requires_sanepid: true,
    },
    availability: {
      type: 'seasonal',
      available_months: [7, 8, 9],
      lead_time_days: 45,
      lead_time_note: '45 dni',
    },
    verification: {
      ...BASE.verification,
      status: 'verified_general_contact',
    },
  },
  {
    ...BASE,
    id: 'walbrzych-psych',
    name: 'Szpital Specjalistyczny Wałbrzych',
    department_name: 'Oddział Psychiatryczny',
    category: 'psychiatric_hospital',
    subcategories: ['psychiatria_calodobowa'],
    priority_tier: 1,
    city: 'Wałbrzych',
    is_wroclaw: false,
    district: null,
    county: 'm. Wałbrzych',
    coordinates: { lat: 50.77, lng: 16.28, geocode_precision: 'street' },
    distance_from_wroclaw_km: 78,
    psychologist_supervisor_confirmed: false,
    financial_model: 'unknown_verify',
    fee_details: 'do_potwierdzenia',
    fee_amount_pln: null,
    uwr_historical_site: false,
    requirements: {
      ...BASE.requirements,
      requires_krk: 'do_potwierdzenia',
      requires_sanepid: 'do_potwierdzenia',
    },
    availability: {
      type: 'do_potwierdzenia',
      available_months: [],
      lead_time_days: null,
      lead_time_note: 'do_potwierdzenia',
    },
    verification: {
      ...BASE.verification,
      status: 'verified_general_contact',
    },
  },
  {
    ...BASE,
    id: 'jelenia-gora-czp',
    name: 'CZP Jelenia Góra',
    department_name: 'Punkt Zgłoszeniowy',
    category: 'czp_nfz',
    subcategories: ['czp'],
    priority_tier: 3,
    city: 'Jelenia Góra',
    is_wroclaw: false,
    district: null,
    county: 'm. Jelenia Góra',
    coordinates: { lat: 50.9, lng: 15.73, geocode_precision: 'street' },
    distance_from_wroclaw_km: 112,
    financial_model: 'free',
    fee_details: 'Bezpłatne',
    fee_amount_pln: 0,
    uwr_historical_site: false,
    requirements: {
      ...BASE.requirements,
      requires_krk: false,
      requires_sanepid: false,
    },
    availability: {
      type: 'continuous',
      available_months: [2, 3, 4, 5, 6, 7, 8, 9],
      lead_time_days: 14,
      lead_time_note: '14 dni',
    },
    verification: {
      ...BASE.verification,
      status: 'verified_internship_page',
    },
  },
];

describe('filterFacilities', () => {
  it('supports Polish diacritic-insensitive multi-token search', () => {
    const walbrzych = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      query: 'walbrzych',
    });
    expect(walbrzych.map((f) => f.id)).toEqual(['walbrzych-psych']);

    const srodmiescie = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      query: 'srodmiescie terapia',
    });
    expect(srodmiescie.map((f) => f.id)).toEqual(['wro-paid-clinic']);
  });

  it('filters by financial_model, KRK, and Sanepid accurately', () => {
    const paid = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      financialModels: ['student_pays'],
    });
    expect(paid.map((f) => f.id)).toEqual(['wro-paid-clinic']);

    const noKrk = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      krkFilter: 'no_krk',
    });
    // Excludes requires_krk: true AND requires_krk: 'do_potwierdzenia'
    expect(noKrk.map((f) => f.id)).toEqual([
      'base-1',
      'wro-paid-clinic',
      'jelenia-gora-czp',
    ]);

    const yesKrk = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      krkFilter: 'requires_krk',
    });
    expect(yesKrk.map((f) => f.id)).toEqual(['wro-kids-hospital']);

    const noSanepid = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      sanepidFilter: 'no_sanepid',
    });
    expect(noSanepid.map((f) => f.id)).toEqual([
      'wro-paid-clinic',
      'jelenia-gora-czp',
    ]);
  });

  it('filters by Wrocław district, specific city, and radius slider', () => {
    const krzyki = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      districts: ['Krzyki'],
    });
    expect(krzyki.map((f) => f.id)).toEqual(['base-1']);

    const within90kmOutside = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      locationScope: 'outside_wroclaw',
      maxDistanceKm: 90,
    });
    expect(within90kmOutside.map((f) => f.id)).toEqual(['walbrzych-psych']);

    const byCity = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      selectedCity: 'Jelenia Góra',
    });
    expect(byCity.map((f) => f.id)).toEqual(['jelenia-gora-czp']);
  });

  it('includes far Lower Silesian sites (>150 km, e.g. Sieniawka 155 km) under DEFAULT_FILTERS', () => {
    const sieniawka: Facility = {
      ...BASE,
      id: 'ds-sieniawka-155',
      city: 'Sieniawka',
      is_wroclaw: false,
      district: null,
      distance_from_wroclaw_km: 155,
    };
    const res = filterFacilities([...FIXTURES, sieniawka], DEFAULT_FILTERS);
    expect(res.some((f) => f.id === 'ds-sieniawka-155')).toBe(true);
  });

  it('filters seasonal availability by chosen dateRange when enabled', () => {
    const febOnly = filterFacilities(FIXTURES, {
      ...DEFAULT_FILTERS,
      dateRange: { from: '2027-02-01', to: '2027-03-31' },
      filterByAvailableMonths: true,
    });
    // wro-kids-hospital is seasonal [7, 8, 9] so excluded in Feb-Mar
    expect(febOnly.some((f) => f.id === 'wro-kids-hospital')).toBe(false);
    expect(febOnly).toHaveLength(4);
  });
});

describe('sortFacilities', () => {
  it('sorts priority_default with Tier 1 + Wrocław + verified_internship_page first', () => {
    const sorted = sortFacilities(FIXTURES, 'priority_default');
    expect(sorted.map((f) => f.id)).toEqual([
      'base-1',           // Tier 1, Wrocław, verified_internship_page
      'walbrzych-psych',  // Tier 1, outside Wrocław
      'wro-kids-hospital',// Tier 2, Wrocław
      'wro-paid-clinic',  // Tier 3, Wrocław
      'jelenia-gora-czp', // Tier 3, outside Wrocław
    ]);
  });

  it('sorts by distance_asc, lead_time_asc, verification_desc, and financial_best without mutating input', () => {
    const snapshot = FIXTURES.map((f) => f.id);

    const byLead = sortFacilities(FIXTURES, 'lead_time_asc');
    expect(byLead.map((f) => f.id)).toEqual([
      'wro-paid-clinic',  // 7 days
      'jelenia-gora-czp', // 14 days
      'base-1',           // 30 days
      'wro-kids-hospital',// 45 days
      'walbrzych-psych',  // null -> last
    ]);

    const byFinance = sortFacilities(FIXTURES, 'financial_best');
    expect(byFinance[0].id).toBe('wro-kids-hospital'); // employer_pays
    expect(byFinance[byFinance.length - 1].id).toBe('wro-paid-clinic'); // student_pays

    const byDistance = sortFacilities(FIXTURES, 'distance_asc');
    expect(byDistance[byDistance.length - 1].id).toBe('jelenia-gora-czp'); // 112 km

    expect(FIXTURES.map((f) => f.id)).toEqual(snapshot);
  });
});

describe('computeFacetCounts & getAvailableCities', () => {
  it('computes Booking.com cross-facet counts truthfully', () => {
    const counts = computeFacetCounts(FIXTURES, {
      ...DEFAULT_FILTERS,
      financialModels: ['free'],
    });

    // financialModels facet ignores its own filter so user sees all other financial options
    expect(counts.financialModels.free).toBe(2);
    expect(counts.financialModels.student_pays).toBe(1);
    expect(counts.financialModels.employer_pays).toBe(1);
    expect(counts.financialModels.unknown_verify).toBe(1);

    // categories facet DOES respect the active financialModels: ['free'] filter
    expect(counts.categories.psychiatric_hospital).toBe(1);
    expect(counts.categories.czp_nfz).toBe(1);
    expect(counts.categories.clinic_private_public).toBe(0);
    expect(counts.krkNo).toBe(2);
    expect(counts.krkYes).toBe(0);
  });

  it('lists Wrocław first in getAvailableCities', () => {
    const cities = getAvailableCities(FIXTURES);
    expect(cities[0]).toEqual({ city: 'Wrocław', count: 3, distanceKm: 0 });
    expect(cities.map((c) => c.city)).toEqual([
      'Wrocław',
      'Wałbrzych',
      'Jelenia Góra',
    ]);
  });
});
