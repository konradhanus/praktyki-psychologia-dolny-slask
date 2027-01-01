import { describe, expect, it } from 'vitest';
import type { Facility } from '../../src/types/facility';
import { generateApplicationEmail } from '../../src/utils/emailGenerator';

const BASE_FACILITY: Facility = {
  id: 'wro-psych',
  name: 'Dolnośląskie Centrum Zdrowia Psychicznego',
  department_name: 'Oddział Psychiatrii Ogólnej',
  category: 'psychiatric_hospital',
  subcategories: ['psychiatria_calodobowa'],
  priority_tier: 1,
  city: 'Wrocław',
  is_wroclaw: true,
  district: 'Psie Pole',
  county: 'm. Wrocław',
  address: 'Wybrzeże Korzeniowskiego 18',
  postal_code: '50-226',
  coordinates: { lat: 51.12, lng: 17.03, geocode_precision: 'exact_building' },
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
    email: 'praktyki@dczp.wroclaw.pl',
    phone: '71 776 62 00',
    contact_form_url: null,
    application_instructions: 'Wyślij maila.',
  },
  verification: {
    status: 'verified_internship_page',
    website: 'https://dczp.wroclaw.pl',
    internship_page_url: 'https://dczp.wroclaw.pl/praktyki',
    source_urls: ['https://dczp.wroclaw.pl/praktyki'],
    last_verified_at: '2027-01-01',
    verification_notes: 'Zweryfikowano.',
  },
  summary_pl: 'Oddział psychiatryczny całodobowy we Wrocławiu.',
};

const RANGE = { from: '2027-07-05', to: '2027-07-23' };

describe('generateApplicationEmail', () => {
  it('generates a clean Polish email for a free facility without asking redundant fee or medical questions', () => {
    const draft = generateApplicationEmail(BASE_FACILITY, RANGE, {
      schemaVersion: 1,
      fullName: 'Anna Nowak',
      phone: '+48 600 100 200',
      studyMode: 'stacjonarne',
    });

    expect(draft.to).toBe('praktyki@dczp.wroclaw.pl');
    expect(draft.subject).toContain('Oddział Psychiatrii Ogólnej');
    expect(draft.subject).toContain('105 h');
    expect(draft.body).toContain('05.07.2027 – 23.07.2027');
    expect(draft.body).toContain('Deklaracja praktyk nieodpłatnych');
    expect(draft.body).toContain('Anna Nowak');
    expect(draft.body).toContain('+48 600 100 200');
    expect(draft.body).not.toContain('czy odbycie praktyk w Państwa placówce jest bezpłatne');
    expect(draft.mailtoUrl).toMatch(/^mailto:praktyki@dczp\.wroclaw\.pl\?subject=/);
  });

  it('tailors content for student_pays including fee amount and Zał. nr 3 confirmation', () => {
    const paid: Facility = {
      ...BASE_FACILITY,
      financial_model: 'student_pays',
      fee_amount_pln: 3675,
      fee_details: '3675 zł brutto',
    };
    const draft = generateApplicationEmail(paid, RANGE);
    expect(draft.body).toContain('3675 zł');
    expect(draft.body).toContain('Umowę o organizacji praktyk (Zał. nr 3)');
  });

  it('tailors content for employer_pays referencing pre-start UWr formalities', () => {
    const employerPaid: Facility = {
      ...BASE_FACILITY,
      financial_model: 'employer_pays',
    };
    const draft = generateApplicationEmail(employerPaid, RANGE);
    expect(draft.body).toContain('wynagrodzeniem');
    expect(draft.body).toContain('przed rozpoczęciem');
  });

  it('asks about fees, psychologist supervisor, KRK, and medical formalities ONLY when unconfirmed', () => {
    const unconfirmed: Facility = {
      ...BASE_FACILITY,
      financial_model: 'unknown_verify',
      psychologist_supervisor_confirmed: false,
      requirements: {
        ...BASE_FACILITY.requirements,
        requires_krk: 'do_potwierdzenia',
        requires_sanepid: 'do_potwierdzenia',
        requires_wzw_b: 'do_potwierdzenia',
      },
      contact: {
        ...BASE_FACILITY.contact,
        email: null,
      },
    };
    const draft = generateApplicationEmail(unconfirmed, RANGE, {
      schemaVersion: 1,
      fullName: '',
      phone: '',
      studyMode: 'niestacjonarne',
    });

    expect(draft.to).toBeNull();
    expect(draft.mailtoUrl).toBeNull();
    expect(draft.body).toContain('niestacjonarnych');
    expect(draft.body).toContain('opłatą po stronie studenta');
    expect(draft.body).toContain('zatrudniony w Państwa placówce psycholog');
    expect(draft.body).toContain('Krajowego Rejestru Karnego (KRK)');
    expect(draft.body).toContain('orzeczenie sanitarno-epidemiologiczne');
    expect(draft.body).toContain('[Imię i nazwisko]');
  });
});
