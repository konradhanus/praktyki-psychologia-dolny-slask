import { beforeEach, describe, expect, it } from 'vitest';
import type { Facility } from '../../src/types/facility';
import {
  exportBackupJson,
  getChecklistProgress,
  importBackupJson,
  loadChecklistsStore,
  loadPlannerStore,
  loadStudentProfile,
  PLANNER_STORAGE_KEY,
  removeFromShortlist,
  saveStudentProfile,
  setPlannerNotes,
  setPlannerStatus,
  toggleChecklistItem,
  toggleShortlist,
} from '../../src/utils/storage';

const SAMPLE_FACILITY: Facility = {
  id: 'wro-test-1',
  name: 'Szpital Testowy',
  department_name: 'Oddział Psychiatrii',
  category: 'psychiatric_hospital',
  subcategories: ['psychiatria_calodobowa'],
  priority_tier: 1,
  city: 'Wrocław',
  is_wroclaw: true,
  district: 'Krzyki',
  county: 'm. Wrocław',
  address: 'ul. Testowa 5',
  postal_code: '50-001',
  coordinates: { lat: 51.09, lng: 17.03, geocode_precision: 'street' },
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
    requires_sanepid: false,
    requires_wzw_b: false,
    requires_medical_clearance: false,
    requires_own_coat_shoes: false,
    additional_notes: null,
  },
  availability: {
    type: 'continuous',
    available_months: [2, 3, 4, 5, 6, 7, 8, 9],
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
  summary_pl: 'Przykładowa placówka do testów trwałości Planera i checklist.',
};

describe('Planner & Checklist localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('performs shortlist CRUD cleanly', () => {
    expect(Object.keys(loadPlannerStore().entries)).toHaveLength(0);

    const added = toggleShortlist('wro-test-1');
    expect(added.saved).toBe(true);
    expect(added.store.entries['wro-test-1'].status).toBe('do_sprawdzenia');

    setPlannerStatus('wro-test-1', 'wyslano_maila');
    setPlannerNotes('wro-test-1', 'Oddzwonić w piątek do działu kadr.');

    const reloaded = loadPlannerStore();
    expect(reloaded.entries['wro-test-1'].status).toBe('wyslano_maila');
    expect(reloaded.entries['wro-test-1'].notes).toBe(
      'Oddzwonić w piątek do działu kadr.',
    );

    removeFromShortlist('wro-test-1');
    expect(loadPlannerStore().entries['wro-test-1']).toBeUndefined();
  });

  it('persists checklist items and computes progress', () => {
    const initial = getChecklistProgress(SAMPLE_FACILITY);
    expect(initial.completed).toBe(0);
    expect(initial.total).toBeGreaterThan(0);

    toggleChecklistItem('wro-test-1', 'contact_confirmed');
    toggleChecklistItem('wro-test-1', 'oc_nnw');

    const after = getChecklistProgress(SAMPLE_FACILITY);
    expect(after.completed).toBe(2);
    expect(after.percent).toBe(Math.round((2 / after.total) * 100));

    // Toggle off
    toggleChecklistItem('wro-test-1', 'oc_nnw');
    expect(loadChecklistsStore().byFacility['wro-test-1'].oc_nnw).toBe(false);
    expect(getChecklistProgress(SAMPLE_FACILITY).completed).toBe(1);
  });

  it('exports and imports valid JSON backups (replace and merge)', () => {
    setPlannerStatus('wro-test-1', 'w_trakcie_ustalen');
    setPlannerNotes('wro-test-1', 'Rozmowa telefoniczna OK');
    toggleChecklistItem('wro-test-1', 'uwr_ips_registration');
    saveStudentProfile({ fullName: 'Jan Kowalski', studyMode: 'niestacjonarne' });

    const json = exportBackupJson();

    window.localStorage.clear();
    expect(Object.keys(loadPlannerStore().entries)).toHaveLength(0);

    const res = importBackupJson(json, 'replace');
    expect(res).toEqual({ ok: true, importedCount: 1, checklistCount: 1 });
    expect(loadPlannerStore().entries['wro-test-1'].status).toBe('w_trakcie_ustalen');
    expect(loadChecklistsStore().byFacility['wro-test-1'].uwr_ips_registration).toBe(true);
    expect(loadStudentProfile().fullName).toBe('Jan Kowalski');
    expect(loadStudentProfile().studyMode).toBe('niestacjonarne');

    // Merge mode preserves existing entry for another facility
    setPlannerStatus('other-site', 'przyjeta');
    const mergeRes = importBackupJson(json, 'merge');
    expect(mergeRes.ok).toBe(true);
    expect(loadPlannerStore().entries['other-site'].status).toBe('przyjeta');
    expect(loadPlannerStore().entries['wro-test-1'].status).toBe('w_trakcie_ustalen');
  });

  it('rejects malformed or incompatible backup JSON without corrupting existing data', () => {
    setPlannerStatus('wro-test-1', 'przyjeta');

    expect(importBackupJson('{bad json').ok).toBe(false);
    expect(importBackupJson(JSON.stringify({ app: 'other-app', schemaVersion: 1 })).ok).toBe(false);
    expect(
      importBackupJson(
        JSON.stringify({
          app: 'praktyki-psychologia-dolny-slask',
          schemaVersion: 2,
          planner: { schemaVersion: 1, entries: {} },
          checklists: { schemaVersion: 1, byFacility: {} },
        }),
      ).ok,
    ).toBe(false);
    expect(
      importBackupJson(
        JSON.stringify({
          app: 'praktyki-psychologia-dolny-slask',
          schemaVersion: 1,
          planner: {
            schemaVersion: 1,
            entries: {
              x: {
                facilityId: 'x',
                status: 'INVALID_STATUS',
                notes: '',
                addedAt: '2027-01-01',
                updatedAt: '2027-01-01',
              },
            },
          },
          checklists: { schemaVersion: 1, byFacility: {} },
        }),
      ).ok,
    ).toBe(false);

    // Existing valid store must remain untouched!
    expect(loadPlannerStore().entries['wro-test-1'].status).toBe('przyjeta');
  });

  it('recovers gracefully when localStorage contains corrupted JSON', () => {
    window.localStorage.setItem(PLANNER_STORAGE_KEY, 'not-valid-json{{{');
    expect(loadPlannerStore()).toEqual({ schemaVersion: 1, entries: {} });
  });
});
