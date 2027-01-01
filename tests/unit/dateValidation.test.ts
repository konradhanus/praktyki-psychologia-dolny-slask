import { describe, expect, it } from 'vitest';
import type { Facility } from '../../src/types/facility';
import {
  facilityMatchesDateRange,
  formatPolishDateRange,
  validateDateRange,
} from '../../src/utils/dateValidation';

function makeSeasonalFacility(
  type: 'continuous' | 'seasonal' | 'do_potwierdzenia',
  availableMonths: number[],
): Facility {
  return {
    id: 'test-avail',
    name: 'Testowa Placówka',
    department_name: 'Oddział',
    category: 'psychiatric_hospital',
    subcategories: ['psychiatria_calodobowa'],
    priority_tier: 1,
    city: 'Wrocław',
    is_wroclaw: true,
    district: 'Krzyki',
    county: 'm. Wrocław',
    address: 'ul. Testowa 1',
    postal_code: '50-001',
    coordinates: { lat: 51.09, lng: 17.03, geocode_precision: 'street' },
    distance_from_wroclaw_km: 0,
    mode: 'onsite',
    supports_105h_single_site: true,
    psychologist_supervisor_confirmed: true,
    financial_model: 'free',
    fee_details: 'Bezpłatne',
    fee_amount_pln: 0,
    uwr_historical_site: false,
    requirements: {
      requires_uwr_agreement: true,
      requires_oc_nnw: true,
      requires_krk: false,
      requires_sanepid: false,
      requires_wzw_b: false,
      requires_medical_clearance: false,
      requires_own_coat_shoes: false,
      additional_notes: null,
    },
    availability: {
      type,
      available_months: availableMonths,
      lead_time_days: 14,
      lead_time_note: '14 dni',
    },
    contact: {
      department: 'Kadry',
      email: null,
      phone: null,
      contact_form_url: null,
      application_instructions: 'Kontakt.',
    },
    verification: {
      status: 'verified_general_contact',
      website: 'https://example.org',
      internship_page_url: null,
      source_urls: ['https://example.org'],
      last_verified_at: '2027-01-01',
      verification_notes: 'Test.',
    },
    summary_pl: 'Placówka testowa dla walidacji dostępności w wybranych miesiącach.',
  };
}

describe('validateDateRange (UWr 2027 working-days rules)', () => {
  it('validates the exact 14 working days boundary (112h >= 105h)', () => {
    // Mon 2027-07-05 .. Thu 2027-07-22 => 18 calendar days, 4 weekend days => 14 working days
    const res = validateDateRange({ from: '2027-07-05', to: '2027-07-22' });
    expect(res.isValidOrder).toBe(true);
    expect(res.isWithinUwrWindow).toBe(true);
    expect(res.workingDays).toBe(14);
    expect(res.maxPossibleHours).toBe(112);
    expect(res.meets105hRequirement).toBe(true);
    expect(res.missingWorkingDays).toBe(0);
    expect(res.recommendedDailyHours).toBe(7.5);
    expect(res.selectedMonths).toEqual([7]);
  });

  it('rejects 13 working days (104h < 105h) and reports 1 missing working day', () => {
    // Mon 2027-07-05 .. Wed 2027-07-21 => 13 working days = 104h
    const res = validateDateRange({ from: '2027-07-05', to: '2027-07-21' });
    expect(res.isValidOrder).toBe(true);
    expect(res.isWithinUwrWindow).toBe(true);
    expect(res.workingDays).toBe(13);
    expect(res.maxPossibleHours).toBe(104);
    expect(res.meets105hRequirement).toBe(false);
    expect(res.missingWorkingDays).toBe(1);
    expect(res.recommendedDailyHours).toBeNull();
  });

  it('excludes Polish 2027 weekday holidays: Easter Monday (2027-03-29), May 3 (2027-05-03), Corpus Christi (2027-05-27)', () => {
    // Mon 2027-03-22 .. Fri 2027-04-09 = 15 weekdays minus Easter Monday (2027-03-29) = 14 working days
    const easterRes = validateDateRange({ from: '2027-03-22', to: '2027-04-09' });
    expect(easterRes.workingDays).toBe(14);
    expect(easterRes.excludedHolidays).toEqual([
      { date: '2027-03-29', name: 'Poniedziałek Wielkanocny' },
    ]);
    expect(easterRes.meets105hRequirement).toBe(true);

    // Full May 2027: 21 Mon-Fri days minus 2027-05-03 (Mon) and 2027-05-27 (Thu) = 19 working days
    const mayRes = validateDateRange({ from: '2027-05-01', to: '2027-05-31' });
    expect(mayRes.workingDays).toBe(19);
    expect(mayRes.excludedHolidays.map((h) => h.date)).toEqual([
      '2027-05-03',
      '2027-05-27',
    ]);

    // 14 weekdays including Corpus Christi (2027-05-27) => only 13 working days => fails 105h!
    const corpusShort = validateDateRange({ from: '2027-05-17', to: '2027-06-03' });
    expect(corpusShort.workingDays).toBe(13);
    expect(corpusShort.meets105hRequirement).toBe(false);
    expect(corpusShort.excludedHolidays).toEqual([
      { date: '2027-05-27', name: 'Boże Ciało' },
    ]);
  });

  it('rejects ranges outside the 2027-02-01..2027-09-30 UWr window', () => {
    const tooEarly = validateDateRange({ from: '2027-01-15', to: '2027-02-15' });
    expect(tooEarly.isValidOrder).toBe(true);
    expect(tooEarly.isWithinUwrWindow).toBe(false);

    const tooLate = validateDateRange({ from: '2027-09-10', to: '2027-10-05' });
    expect(tooLate.isValidOrder).toBe(true);
    expect(tooLate.isWithinUwrWindow).toBe(false);
  });

  it('handles inverted or malformed dates safely', () => {
    const inverted = validateDateRange({ from: '2027-08-20', to: '2027-08-01' });
    expect(inverted.isValidOrder).toBe(false);
    expect(inverted.workingDays).toBe(0);
    expect(inverted.meets105hRequirement).toBe(false);

    const nonExistent = validateDateRange({ from: '2027-02-30', to: '2027-03-20' });
    expect(nonExistent.isValidOrder).toBe(false);
  });

  it('flags ranges after IPS registration deadline 2027-05-30 for summer reminders', () => {
    const summer = validateDateRange({ from: '2027-07-01', to: '2027-09-30' });
    expect(summer.startsAfterRegistrationDeadline).toBe(true);
    expect(summer.overlapsAfterRegistrationDeadline).toBe(true);
    expect(summer.selectedMonths).toEqual([7, 8, 9]);

    const springOnly = validateDateRange({ from: '2027-02-01', to: '2027-05-28' });
    expect(springOnly.startsAfterRegistrationDeadline).toBe(false);
    expect(springOnly.overlapsAfterRegistrationDeadline).toBe(false);

    const straddling = validateDateRange({ from: '2027-05-17', to: '2027-06-15' });
    expect(straddling.startsAfterRegistrationDeadline).toBe(false);
    expect(straddling.overlapsAfterRegistrationDeadline).toBe(true);
  });

  it('formats Polish date ranges cleanly', () => {
    expect(
      formatPolishDateRange({ from: '2027-07-05', to: '2027-07-23' }),
    ).toBe('05.07.2027 – 23.07.2027');
  });
});

describe('facilityMatchesDateRange', () => {
  it('matches continuous and do_potwierdzenia facilities for any range', () => {
    const continuous = makeSeasonalFacility('continuous', [2, 3, 4, 5, 6, 7, 8, 9]);
    const unknown = makeSeasonalFacility('do_potwierdzenia', []);
    expect(
      facilityMatchesDateRange(continuous, { from: '2027-07-01', to: '2027-07-31' }),
    ).toBe(true);
    expect(
      facilityMatchesDateRange(unknown, { from: '2027-02-01', to: '2027-02-26' }),
    ).toBe(true);
  });

  it('matches seasonal facilities only when months overlap (or available_months is empty)', () => {
    const summerOnly = makeSeasonalFacility('seasonal', [7, 8, 9]);
    expect(
      facilityMatchesDateRange(summerOnly, { from: '2027-07-05', to: '2027-07-23' }),
    ).toBe(true);
    expect(
      facilityMatchesDateRange(summerOnly, { from: '2027-02-01', to: '2027-03-31' }),
    ).toBe(false);

    const seasonalEmpty = makeSeasonalFacility('seasonal', []);
    expect(
      facilityMatchesDateRange(seasonalEmpty, { from: '2027-02-01', to: '2027-03-31' }),
    ).toBe(true);
  });
});
