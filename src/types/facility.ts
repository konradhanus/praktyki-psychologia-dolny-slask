/**
 * Core TypeScript contract for KlinikaPraktyk (Praktyki Psychologia UWr — Dolny Śląsk).
 * Mirrors schemas/placowki.schema.json 1:1 plus UI, filter, date-validation, checklist,
 * email-generator, and localStorage Planner CRM contracts.
 */

export type FacilityCategory =
  | 'psychiatric_hospital'
  | 'hospital_ward'
  | 'czp_nfz'
  | 'addiction_center'
  | 'hospice_palliative'
  | 'neuropsychiatry_rehab'
  | 'clinic_private_public';

export type FacilitySubcategory =
  | 'psychiatria_calodobowa'
  | 'psychiatria_dzienna'
  | 'psychiatria_dzieci_mlodziezy'
  | 'psychogeriatria_alzheimer'
  | 'neurologia'
  | 'onkologia'
  | 'rehabilitacja'
  | 'ginekologia_poloznictwo'
  | 'pediatria'
  | 'somatyka'
  | 'czp'
  | 'uzaleznienia'
  | 'hospicjum'
  | 'poradnia_zp'
  | 'psychoterapia_kliniczna';

export type PriorityTier = 1 | 2 | 3;

export type WroclawDistrict =
  | 'Krzyki'
  | 'Fabryczna'
  | 'Psie Pole'
  | 'Śródmieście'
  | 'Stare Miasto';

export type GeocodePrecision = 'exact_building' | 'street' | 'city_verified';

export interface Coordinates {
  lat: number;
  lng: number;
  geocode_precision: GeocodePrecision;
}

export type FinancialModel =
  | 'free'
  | 'employer_pays'
  | 'student_pays'
  | 'unknown_verify';

export type TriStateRequirement = boolean | 'do_potwierdzenia';

export interface FacilityRequirements {
  requires_uwr_agreement: boolean;
  requires_oc_nnw: boolean;
  requires_krk: TriStateRequirement;
  requires_sanepid: TriStateRequirement;
  requires_wzw_b: TriStateRequirement;
  requires_medical_clearance: TriStateRequirement;
  requires_own_coat_shoes: TriStateRequirement;
  additional_notes: string | null;
}

export type AvailabilityType = 'continuous' | 'seasonal' | 'do_potwierdzenia';

export interface FacilityAvailability {
  type: AvailabilityType;
  available_months: number[];
  lead_time_days: number | null;
  lead_time_note: string;
}

export interface FacilityContact {
  department: string;
  email: string | null;
  phone: string | null;
  contact_form_url: string | null;
  application_instructions: string;
}

export type VerificationStatus =
  | 'verified_internship_page'
  | 'verified_general_contact';

export interface FacilityVerification {
  status: VerificationStatus;
  website: string;
  internship_page_url: string | null;
  source_urls: string[];
  last_verified_at: string;
  verification_notes: string;
}

export interface Facility {
  id: string;
  name: string;
  department_name: string;
  category: FacilityCategory;
  subcategories: FacilitySubcategory[];
  priority_tier: PriorityTier;
  city: string;
  is_wroclaw: boolean;
  district: WroclawDistrict | null;
  county: string;
  address: string;
  postal_code: string;
  coordinates: Coordinates;
  distance_from_wroclaw_km: number;
  mode: 'onsite';
  supports_105h_single_site: true;
  psychologist_supervisor_confirmed: boolean;
  financial_model: FinancialModel;
  fee_details: string;
  fee_amount_pln: number | null;
  uwr_historical_site: boolean;
  requirements: FacilityRequirements;
  availability: FacilityAvailability;
  contact: FacilityContact;
  verification: FacilityVerification;
  summary_pl: string;
}

export interface DatasetMetadata {
  version: string;
  generated_at: string;
  last_verified_date: string;
  region: string;
  uwr_academic_year: string;
  total_count: number;
  rules_reference: string | string[];
}

export interface FacilitiesDataset {
  metadata: DatasetMetadata;
  facilities: Facility[];
}

/* -------------------------------------------------------------------------- */
/* UI, Filtering, Sorting & Date Validation Types                             */
/* -------------------------------------------------------------------------- */

export type AppTab = 'search' | 'planner' | 'guide';

export type ViewMode = 'split' | 'list' | 'map';

export type LocationScope = 'all' | 'wroclaw' | 'outside_wroclaw';

export type KrkFilter = 'any' | 'no_krk' | 'requires_krk';

export type SanepidFilter = 'any' | 'requires_sanepid' | 'no_sanepid';

export type SortOption =
  | 'priority_default'
  | 'distance_asc'
  | 'verification_desc'
  | 'lead_time_asc'
  | 'financial_best'
  | 'uwr_historical_first'
  | 'name_asc';

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

export interface PolishHoliday2027 {
  date: string; // YYYY-MM-DD
  name: string;
  weekday: string;
  inInternshipWindow: boolean;
}

export interface DatePreset {
  id: string;
  label: string;
  shortLabel: string;
  from: string;
  to: string;
  description: string;
}

export interface WorkingDaysValidationResult {
  isValidOrder: boolean;
  isWithinUwrWindow: boolean;
  calendarDays: number;
  workingDays: number;
  maxPossibleHours: number;
  meets105hRequirement: boolean;
  missingWorkingDays: number;
  recommendedDailyHours: number | null;
  excludedHolidays: Array<{ date: string; name: string }>;
  startsAfterRegistrationDeadline: boolean;
  overlapsAfterRegistrationDeadline: boolean;
  selectedMonths: number[];
}

export interface FilterState {
  query: string;
  dateRange: DateRange;
  filterByAvailableMonths: boolean;
  priorityTiers: PriorityTier[];
  categories: FacilityCategory[];
  subcategories: FacilitySubcategory[];
  locationScope: LocationScope;
  districts: WroclawDistrict[];
  selectedCity: string | null;
  maxDistanceKm: number;
  financialModels: FinancialModel[];
  krkFilter: KrkFilter;
  sanepidFilter: SanepidFilter;
  verificationStatuses: VerificationStatus[];
  onlySupervisorConfirmed: boolean;
  onlyUwrHistorical: boolean;
  sortBy: SortOption;
}

export interface FacetCounts {
  priorityTiers: Record<PriorityTier, number>;
  categories: Record<FacilityCategory, number>;
  subcategories: Record<FacilitySubcategory, number>;
  districts: Record<WroclawDistrict, number>;
  cities: Record<string, number>;
  financialModels: Record<FinancialModel, number>;
  locationScope: Record<LocationScope, number>;
  verificationStatuses: Record<VerificationStatus, number>;
  krkNo: number;
  krkYes: number;
  sanepidYes: number;
  sanepidNo: number;
  uwrHistorical: number;
  supervisorConfirmed: number;
}

export interface CityOption {
  city: string;
  count: number;
  distanceKm: number;
}

/* -------------------------------------------------------------------------- */
/* Planner CRM, Checklists & Email Generator Types                            */
/* -------------------------------------------------------------------------- */

export type PlannerStatus =
  | 'do_sprawdzenia'
  | 'wyslano_maila'
  | 'w_trakcie_ustalen'
  | 'skierowanie_zlozone'
  | 'przyjeta'
  | 'odrzucona';

export interface PlannerEntry {
  facilityId: string;
  status: PlannerStatus;
  notes: string;
  addedAt: string;
  updatedAt: string;
}

export interface PlannerStoreV1 {
  schemaVersion: 1;
  entries: Record<string, PlannerEntry>;
}

export interface ChecklistsStoreV1 {
  schemaVersion: 1;
  byFacility: Record<string, Record<string, boolean>>;
}

export interface StudentProfileV1 {
  schemaVersion: 1;
  fullName: string;
  phone: string;
  studyMode: 'stacjonarne' | 'niestacjonarne';
}

export interface PlannerBackupV1 {
  app: 'praktyki-psychologia-dolny-slask';
  schemaVersion: 1;
  exportedAt: string;
  planner: PlannerStoreV1;
  checklists: ChecklistsStoreV1;
  studentProfile?: StudentProfileV1;
}

export type ImportBackupMode = 'replace' | 'merge';

export type ImportBackupResult =
  | { ok: true; importedCount: number; checklistCount: number }
  | { ok: false; error: string };

export interface ChecklistProgress {
  completed: number;
  total: number;
  percent: number;
}

export type ChecklistStepCategory = 'uwr_formal' | 'financial' | 'medical_krk' | 'settlement';

export interface ChecklistItemTemplate {
  id: string;
  title: string;
  detail: string;
  category: ChecklistStepCategory;
  needsVerification?: boolean;
}

export interface EmailDraft {
  to: string | null;
  subject: string;
  body: string;
  mailtoUrl: string | null;
}
