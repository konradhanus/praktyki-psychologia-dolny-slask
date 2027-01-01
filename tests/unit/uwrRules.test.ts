import { describe, expect, it } from 'vitest';
import {
  buildFacilityChecklist,
  FINANCIAL_MODEL_GUIDES,
  POLISH_HOLIDAYS_2027,
  UWR_DEADLINES_2027,
  UWR_IPS_CONTACTS,
  UWR_KRK_INFO,
  UWR_LIMITS,
} from '../../src/data/uwrRules';
import type { Facility } from '../../src/types/facility';

const SAMPLE_FACILITY: Facility = {
  id: 'sample-hospital-wroclaw',
  name: 'Przykładowy Szpital Kliniczny',
  department_name: 'Oddział Psychiatrii Dorosłych',
  category: 'psychiatric_hospital',
  subcategories: ['psychiatria_calodobowa'],
  priority_tier: 1,
  city: 'Wrocław',
  is_wroclaw: true,
  district: 'Krzyki',
  county: 'm. Wrocław',
  address: 'ul. Przykładowa 1',
  postal_code: '50-001',
  coordinates: { lat: 51.09, lng: 17.03, geocode_precision: 'street' },
  distance_from_wroclaw_km: 0,
  mode: 'onsite',
  supports_105h_single_site: true,
  psychologist_supervisor_confirmed: true,
  financial_model: 'free',
  fee_details: 'Bezpłatne na podstawie umowy UWr',
  fee_amount_pln: 0,
  uwr_historical_site: true,
  requirements: {
    requires_uwr_agreement: true,
    requires_oc_nnw: true,
    requires_krk: false,
    requires_sanepid: true,
    requires_wzw_b: 'do_potwierdzenia',
    requires_medical_clearance: false,
    requires_own_coat_shoes: true,
    additional_notes: null,
  },
  availability: {
    type: 'continuous',
    available_months: [2, 3, 4, 5, 6, 7, 8, 9],
    lead_time_days: 30,
    lead_time_note: 'Min. 30 dni przed rozpoczęciem.',
  },
  contact: {
    department: 'Dział Kadr',
    email: null,
    phone: null,
    contact_form_url: null,
    application_instructions: 'Kontakt przez oficjalną stronę placówki.',
  },
  verification: {
    status: 'verified_general_contact',
    website: 'https://example.org',
    internship_page_url: null,
    source_urls: ['https://example.org'],
    last_verified_at: '2027-01-01',
    verification_notes: 'Fixture testowy.',
  },
  summary_pl: 'Przykładowy oddział kliniczny do testów jednostkowych szablonu checklisty.',
};

describe('UWr regulatory constants & checklist builder', () => {
  it('enforces hard UWr 2027 limits and deadlines', () => {
    expect(UWR_LIMITS.REQUIRED_HOURS).toBe(105);
    expect(UWR_LIMITS.MAX_HOURS_PER_DAY).toBe(8);
    expect(UWR_LIMITS.MIN_WORKING_DAYS).toBe(14);
    expect(UWR_DEADLINES_2027.IPS_REGISTRATION).toBe('2027-05-30');
    expect(UWR_DEADLINES_2027.INTERNSHIP_COMPLETION).toBe('2027-09-30');
    expect(UWR_DEADLINES_2027.DOCUMENT_SETTLEMENT).toBe('2027-10-15');
  });

  it('includes exact 2027 Polish weekday holidays in Feb-Sep window', () => {
    const holidayDates = new Set(POLISH_HOLIDAYS_2027.map((h) => h.date));
    expect(holidayDates.has('2027-03-29')).toBe(true); // Poniedziałek Wielkanocny
    expect(holidayDates.has('2027-05-03')).toBe(true); // Konstytucja 3 Maja
    expect(holidayDates.has('2027-05-27')).toBe(true); // Boże Ciało
    expect(POLISH_HOLIDAYS_2027).toHaveLength(14);
  });

  it('contains all IPS UWr contacts and KRK details', () => {
    const names = UWR_IPS_CONTACTS.map((c) => c.name);
    expect(names).toContain('dr Magdalena Nawrat');
    expect(names).toContain('mgr Karolina Olejnik');
    expect(names).toContain('dr Joanna Krawczyk');
    expect(names).toContain('dr Małgorzata Włodarczyk');
    expect(UWR_KRK_INFO.feePln).toBe(30);
    expect(UWR_KRK_INFO.wroclawAddress).toContain('Podwale 30');
  });

  it('covers all 4 financial models with legal references', () => {
    expect(FINANCIAL_MODEL_GUIDES.free.legalBasis).toContain('§ 7 ust. 3');
    expect(FINANCIAL_MODEL_GUIDES.employer_pays.legalBasis).toContain('§ 9');
    expect(FINANCIAL_MODEL_GUIDES.student_pays.legalBasis).toContain('§ 12');
    expect(FINANCIAL_MODEL_GUIDES.unknown_verify.legalBasis).toContain('187/2022');
  });

  it('omits KRK checklist step for adult-only facilities and includes it when requires_krk is true', () => {
    const adultChecklist = buildFacilityChecklist(SAMPLE_FACILITY);
    expect(adultChecklist.some((item) => item.id === 'krk')).toBe(false);
    expect(adultChecklist.some((item) => item.id === 'sanepid')).toBe(true);
    expect(adultChecklist.some((item) => item.id === 'medical_clearance')).toBe(false);

    const minorsFacility: Facility = {
      ...SAMPLE_FACILITY,
      financial_model: 'student_pays',
      requirements: {
        ...SAMPLE_FACILITY.requirements,
        requires_krk: true,
      },
    };
    const minorsChecklist = buildFacilityChecklist(minorsFacility);
    const krkStep = minorsChecklist.find((item) => item.id === 'krk');
    expect(krkStep).toBeDefined();
    expect(krkStep?.detail).toContain('Podwale 30');
    const finStep = minorsChecklist.find((item) => item.id === 'financial_doc');
    expect(finStep?.title).toContain('§ 12');
  });
});
