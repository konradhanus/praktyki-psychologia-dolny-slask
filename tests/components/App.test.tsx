import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FacilitiesDataset } from '../../src/types/facility';

// Mock Leaflet-heavy map component for jsdom integration tests
vi.mock('../../src/components/FacilityMap', () => ({
  FacilityMap: ({
    facilities,
    onSelect,
  }: {
    facilities: Array<{ id: string; name: string }>;
    onSelect: (f: { id: string; name: string }) => void;
  }) => (
    <div data-testid="mock-facility-map">
      Mapa ({facilities.length})
      {facilities[0] && (
        <button type="button" onClick={() => onSelect(facilities[0])}>
          Otwórz z mapy
        </button>
      )}
    </div>
  ),
}));

import App from '../../src/App';

const MOCK_DATASET: FacilitiesDataset = {
  metadata: {
    version: '1.0.0',
    generated_at: '2027-01-01T16:00:00Z',
    last_verified_date: '2027-01-01',
    region: 'Województwo dolnośląskie',
    uwr_academic_year: '2026/2027',
    total_count: 2,
    rules_reference: ['Zarządzenie Rektora UWr nr 187/2022'],
  },
  facilities: [
    {
      id: 'wro-dczp-psych',
      name: 'Dolnośląskie Centrum Zdrowia Psychicznego',
      department_name: 'Oddział Psychiatrii Ogólnej',
      category: 'psychiatric_hospital',
      subcategories: ['psychiatria_calodobowa'],
      priority_tier: 1,
      city: 'Wrocław',
      is_wroclaw: true,
      district: 'Śródmieście',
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
        requires_wzw_b: 'do_potwierdzenia',
        requires_medical_clearance: true,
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
        email: 'praktyki@dczp.wroclaw.pl',
        phone: '+48 519 319 463',
        contact_form_url: null,
        application_instructions: 'Kontakt telefoniczny lub mailowy.',
      },
      verification: {
        status: 'verified_internship_page',
        website: 'https://dczp.wroclaw.pl',
        internship_page_url: 'https://dczp.wroclaw.pl/pracuj-z-nami/',
        source_urls: ['https://dczp.wroclaw.pl/pracuj-z-nami/'],
        last_verified_at: '2027-01-01',
        verification_notes: 'Zweryfikowano.',
      },
      summary_pl: 'Oddział całodobowy psychiatrii dorosłych we Wrocławiu.',
    },
    {
      id: 'wro-consilia-paid',
      name: 'CONSILIA Centrum Terapii',
      department_name: 'Program Psychologia w Praktyce',
      category: 'clinic_private_public',
      subcategories: ['psychoterapia_kliniczna'],
      priority_tier: 3,
      city: 'Wrocław',
      is_wroclaw: true,
      district: 'Krzyki',
      county: 'm. Wrocław',
      address: 'ul. Przykładowa 10',
      postal_code: '50-100',
      coordinates: { lat: 51.09, lng: 17.02, geocode_precision: 'street' },
      distance_from_wroclaw_km: 0,
      mode: 'onsite',
      supports_105h_single_site: true,
      psychologist_supervisor_confirmed: true,
      financial_model: 'student_pays',
      fee_details: '3675 zł brutto za 105 h',
      fee_amount_pln: 3675,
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
        type: 'continuous',
        available_months: [2, 3, 4, 5, 6, 7, 8, 9],
        lead_time_days: 7,
        lead_time_note: 'Nabór ciągły.',
      },
      contact: {
        department: 'Sekretariat',
        email: 'kontakt@psychoterapia.plus',
        phone: null,
        contact_form_url: null,
        application_instructions: 'Zgłoszenie mailowe.',
      },
      verification: {
        status: 'verified_internship_page',
        website: 'https://psychoterapia.plus',
        internship_page_url: 'https://psychoterapia.plus/praktyki-psychologiczne-wroclaw/',
        source_urls: ['https://psychoterapia.plus/praktyki-psychologiczne-wroclaw/'],
        last_verified_at: '2027-01-01',
        verification_notes: 'Zweryfikowano.',
      },
      summary_pl: 'Stacjonarny program 105h praktyk klinicznych.',
    },
  ],
};

describe('App end-to-end UI integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => MOCK_DATASET,
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads facilities, filters by search query, opens detail drawer, saves to Planner, and navigates to UWr Guide', async () => {
    render(<App />);

    // Wait for mocked facilities to appear
    await waitFor(() => {
      expect(
        screen.getAllByText('Oddział Psychiatrii Ogólnej').length,
      ).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Program Psychologia w Praktyce').length).toBeGreaterThan(0);

    // Search query narrows results
    const searchInput = screen.getByLabelText(/Szpital, oddział, miasto lub profil/i);
    fireEvent.change(searchInput, { target: { value: 'CONSILIA' } });
    expect(screen.queryByText('Oddział Psychiatrii Ogólnej')).toBeNull();
    expect(screen.getAllByText('Program Psychologia w Praktyce').length).toBeGreaterThan(0);

    // Open facility detail drawer
    fireEvent.click(screen.getAllByRole('button', { name: /Zobacz szczegóły/i })[0]);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getAllByText(/§ 12 Zarządzenia/i).length).toBeGreaterThan(0);

    // Save to Planner from inside drawer, then close
    fireEvent.click(
      within(dialog).getByRole('button', { name: /Zapisz w Planerze|Dodaj do Planera|Zapisz/i }),
    );
    fireEvent.keyDown(window, { key: 'Escape' });

    // Switch to Mój Planer tab and see saved facility
    fireEvent.click(screen.getByRole('tab', { name: /Planer/i }));
    expect(screen.getByText('CONSILIA Centrum Terapii')).toBeInTheDocument();

    // Switch to Przewodnik UWr tab and verify official IPS coordinator
    fireEvent.click(screen.getByRole('tab', { name: /Przewodnik UWr|Zasady UWr/i }));
    expect(screen.getAllByText(/dr Magdalena Nawrat/i).length).toBeGreaterThan(0);
  });
});
