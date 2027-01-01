import { buildFacilityChecklist } from '../data/uwrRules';
import type {
  ChecklistProgress,
  ChecklistsStoreV1,
  Facility,
  ImportBackupMode,
  ImportBackupResult,
  PlannerBackupV1,
  PlannerEntry,
  PlannerStatus,
  PlannerStoreV1,
  StudentProfileV1,
} from '../types/facility';

export const PLANNER_STORAGE_KEY = 'praktyki_uwr_planner_v1';
export const CHECKLISTS_STORAGE_KEY = 'praktyki_uwr_checklists_v1';
export const STUDENT_PROFILE_STORAGE_KEY = 'praktyki_uwr_student_profile_v1';
export const BACKUP_APP_ID = 'praktyki-psychologia-dolny-slask';

const VALID_PLANNER_STATUSES = new Set<PlannerStatus>([
  'do_sprawdzenia',
  'wyslano_maila',
  'w_trakcie_ustalen',
  'skierowanie_zlozone',
  'przyjeta',
  'odrzucona',
]);

export function createEmptyPlannerStore(): PlannerStoreV1 {
  return { schemaVersion: 1, entries: {} };
}

export function createEmptyChecklistsStore(): ChecklistsStoreV1 {
  return { schemaVersion: 1, byFacility: {} };
}

export function createDefaultStudentProfile(): StudentProfileV1 {
  return {
    schemaVersion: 1,
    fullName: '',
    phone: '',
    studyMode: 'stacjonarne',
  };
}

function getLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function safeReadJson<T>(key: string): T | null {
  const storage = getLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  const storage = getLocalStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizePlannerStore(raw: unknown): PlannerStoreV1 | null {
  if (!isRecord(raw) || raw.schemaVersion !== 1 || !isRecord(raw.entries)) {
    return null;
  }
  const entries: Record<string, PlannerEntry> = {};
  for (const [id, entry] of Object.entries(raw.entries)) {
    if (!isRecord(entry)) return null;
    if (
      typeof entry.facilityId !== 'string' ||
      entry.facilityId.trim() === '' ||
      !VALID_PLANNER_STATUSES.has(entry.status as PlannerStatus) ||
      typeof entry.notes !== 'string' ||
      typeof entry.addedAt !== 'string' ||
      typeof entry.updatedAt !== 'string'
    ) {
      return null;
    }
    entries[id] = {
      facilityId: entry.facilityId,
      status: entry.status as PlannerStatus,
      notes: entry.notes,
      addedAt: entry.addedAt,
      updatedAt: entry.updatedAt,
    };
  }
  return { schemaVersion: 1, entries };
}

function sanitizeChecklistsStore(raw: unknown): ChecklistsStoreV1 | null {
  if (!isRecord(raw) || raw.schemaVersion !== 1 || !isRecord(raw.byFacility)) {
    return null;
  }
  const byFacility: Record<string, Record<string, boolean>> = {};
  for (const [facilityId, checklist] of Object.entries(raw.byFacility)) {
    if (!isRecord(checklist)) return null;
    const cleanChecklist: Record<string, boolean> = {};
    for (const [itemId, done] of Object.entries(checklist)) {
      if (typeof done !== 'boolean') return null;
      cleanChecklist[itemId] = done;
    }
    byFacility[facilityId] = cleanChecklist;
  }
  return { schemaVersion: 1, byFacility };
}

function sanitizeStudentProfile(raw: unknown): StudentProfileV1 | null {
  if (!isRecord(raw) || raw.schemaVersion !== 1) return null;
  if (
    typeof raw.fullName !== 'string' ||
    typeof raw.phone !== 'string' ||
    (raw.studyMode !== 'stacjonarne' && raw.studyMode !== 'niestacjonarne')
  ) {
    return null;
  }
  return {
    schemaVersion: 1,
    fullName: raw.fullName,
    phone: raw.phone,
    studyMode: raw.studyMode,
  };
}

/* -------------------------------------------------------------------------- */
/* Planner CRM Store Operations                                               */
/* -------------------------------------------------------------------------- */

export function loadPlannerStore(): PlannerStoreV1 {
  const parsed = safeReadJson<unknown>(PLANNER_STORAGE_KEY);
  return sanitizePlannerStore(parsed) ?? createEmptyPlannerStore();
}

export function savePlannerStore(store: PlannerStoreV1): boolean {
  return safeWriteJson(PLANNER_STORAGE_KEY, store);
}

export function toggleShortlist(facilityId: string): {
  store: PlannerStoreV1;
  saved: boolean;
} {
  const current = loadPlannerStore();
  const nextEntries = { ...current.entries };
  if (nextEntries[facilityId]) {
    delete nextEntries[facilityId];
  } else {
    const now = new Date().toISOString();
    nextEntries[facilityId] = {
      facilityId,
      status: 'do_sprawdzenia',
      notes: '',
      addedAt: now,
      updatedAt: now,
    };
  }
  const store: PlannerStoreV1 = { schemaVersion: 1, entries: nextEntries };
  const saved = savePlannerStore(store);
  return { store, saved };
}

export function setPlannerStatus(
  facilityId: string,
  status: PlannerStatus,
): { store: PlannerStoreV1; saved: boolean } {
  const current = loadPlannerStore();
  const now = new Date().toISOString();
  const existing = current.entries[facilityId];
  const nextEntries: Record<string, PlannerEntry> = {
    ...current.entries,
    [facilityId]: {
      facilityId,
      status,
      notes: existing?.notes ?? '',
      addedAt: existing?.addedAt ?? now,
      updatedAt: now,
    },
  };
  const store: PlannerStoreV1 = { schemaVersion: 1, entries: nextEntries };
  const saved = savePlannerStore(store);
  return { store, saved };
}

export function setPlannerNotes(
  facilityId: string,
  notes: string,
): { store: PlannerStoreV1; saved: boolean } {
  const current = loadPlannerStore();
  const now = new Date().toISOString();
  const existing = current.entries[facilityId];
  const nextEntries: Record<string, PlannerEntry> = {
    ...current.entries,
    [facilityId]: {
      facilityId,
      status: existing?.status ?? 'do_sprawdzenia',
      notes,
      addedAt: existing?.addedAt ?? now,
      updatedAt: now,
    },
  };
  const store: PlannerStoreV1 = { schemaVersion: 1, entries: nextEntries };
  const saved = savePlannerStore(store);
  return { store, saved };
}

export function removeFromShortlist(facilityId: string): {
  store: PlannerStoreV1;
  saved: boolean;
} {
  const current = loadPlannerStore();
  if (!current.entries[facilityId]) {
    return { store: current, saved: true };
  }
  const nextEntries = { ...current.entries };
  delete nextEntries[facilityId];
  const store: PlannerStoreV1 = { schemaVersion: 1, entries: nextEntries };
  const saved = savePlannerStore(store);
  return { store, saved };
}

/* -------------------------------------------------------------------------- */
/* Checklist Store Operations                                                 */
/* -------------------------------------------------------------------------- */

export function loadChecklistsStore(): ChecklistsStoreV1 {
  const parsed = safeReadJson<unknown>(CHECKLISTS_STORAGE_KEY);
  return sanitizeChecklistsStore(parsed) ?? createEmptyChecklistsStore();
}

export function saveChecklistsStore(store: ChecklistsStoreV1): boolean {
  return safeWriteJson(CHECKLISTS_STORAGE_KEY, store);
}

export function toggleChecklistItem(
  facilityId: string,
  itemId: string,
): { store: ChecklistsStoreV1; saved: boolean } {
  const current = loadChecklistsStore();
  const prevFacilityMap = current.byFacility[facilityId] ?? {};
  const nextFacilityMap: Record<string, boolean> = {
    ...prevFacilityMap,
    [itemId]: !prevFacilityMap[itemId],
  };
  const store: ChecklistsStoreV1 = {
    schemaVersion: 1,
    byFacility: {
      ...current.byFacility,
      [facilityId]: nextFacilityMap,
    },
  };
  const saved = saveChecklistsStore(store);
  return { store, saved };
}

export function getChecklistProgress(
  facility: Facility,
  store?: ChecklistsStoreV1,
): ChecklistProgress {
  const activeStore = store ?? loadChecklistsStore();
  const steps = buildFacilityChecklist(facility);
  const doneMap = activeStore.byFacility[facility.id] ?? {};
  const total = steps.length;
  const completed = steps.filter((s) => doneMap[s.id] === true).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

/* -------------------------------------------------------------------------- */
/* Student Profile Operations                                                 */
/* -------------------------------------------------------------------------- */

export function loadStudentProfile(): StudentProfileV1 {
  const parsed = safeReadJson<unknown>(STUDENT_PROFILE_STORAGE_KEY);
  return sanitizeStudentProfile(parsed) ?? createDefaultStudentProfile();
}

export function saveStudentProfile(
  patch: Partial<Omit<StudentProfileV1, 'schemaVersion'>>,
): { profile: StudentProfileV1; saved: boolean } {
  const current = loadStudentProfile();
  const profile: StudentProfileV1 = {
    schemaVersion: 1,
    fullName: patch.fullName ?? current.fullName,
    phone: patch.phone ?? current.phone,
    studyMode: patch.studyMode ?? current.studyMode,
  };
  const saved = safeWriteJson(STUDENT_PROFILE_STORAGE_KEY, profile);
  return { profile, saved };
}

/* -------------------------------------------------------------------------- */
/* Backup JSON Export / Import                                                */
/* -------------------------------------------------------------------------- */

export function exportBackupJson(): string {
  const backup: PlannerBackupV1 = {
    app: BACKUP_APP_ID,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    planner: loadPlannerStore(),
    checklists: loadChecklistsStore(),
    studentProfile: loadStudentProfile(),
  };
  return JSON.stringify(backup, null, 2);
}

export function importBackupJson(
  raw: string,
  mode: ImportBackupMode = 'replace',
): ImportBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'Nieprawidłowy format JSON — sprawdź, czy wybrany plik nie jest uszkodzony.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Plik kopii zapasowej musi zawierać obiekt JSON.' };
  }

  if (parsed.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      error: 'Ten plik nie pochodzi z aplikacji KlinikaPraktyk (niezgodny identyfikator aplikacji).',
    };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Nieobsługiwana wersja schematu kopii zapasowej: ${String(parsed.schemaVersion)}.`,
    };
  }

  const incomingPlanner = sanitizePlannerStore(parsed.planner);
  if (!incomingPlanner) {
    return {
      ok: false,
      error: 'Sekcja „planner” w pliku kopii zapasowej ma nieprawidłową strukturę lub statusy.',
    };
  }

  const incomingChecklists = sanitizeChecklistsStore(parsed.checklists);
  if (!incomingChecklists) {
    return {
      ok: false,
      error: 'Sekcja „checklists” w pliku kopii zapasowej ma nieprawidłową strukturę.',
    };
  }

  const incomingProfile =
    parsed.studentProfile !== undefined
      ? sanitizeStudentProfile(parsed.studentProfile)
      : null;
  if (parsed.studentProfile !== undefined && !incomingProfile) {
    return {
      ok: false,
      error: 'Sekcja „studentProfile” w pliku kopii zapasowej ma nieprawidłowy format.',
    };
  }

  let finalPlanner: PlannerStoreV1;
  let finalChecklists: ChecklistsStoreV1;

  if (mode === 'merge') {
    const existingPlanner = loadPlannerStore();
    const mergedEntries: Record<string, PlannerEntry> = { ...existingPlanner.entries };
    for (const [id, entry] of Object.entries(incomingPlanner.entries)) {
      const current = mergedEntries[id];
      if (!current || entry.updatedAt >= current.updatedAt) {
        mergedEntries[id] = entry;
      }
    }
    finalPlanner = { schemaVersion: 1, entries: mergedEntries };

    const existingChecklists = loadChecklistsStore();
    const mergedByFacility: Record<string, Record<string, boolean>> = {
      ...existingChecklists.byFacility,
    };
    for (const [facilityId, checklist] of Object.entries(incomingChecklists.byFacility)) {
      mergedByFacility[facilityId] = {
        ...(mergedByFacility[facilityId] ?? {}),
        ...checklist,
      };
    }
    finalChecklists = { schemaVersion: 1, byFacility: mergedByFacility };
  } else {
    finalPlanner = incomingPlanner;
    finalChecklists = incomingChecklists;
  }

  const plannerOk = savePlannerStore(finalPlanner);
  const checklistsOk = saveChecklistsStore(finalChecklists);
  if (incomingProfile) {
    saveStudentProfile(incomingProfile);
  }

  if (!plannerOk || !checklistsOk) {
    return {
      ok: false,
      error: 'Nie udało się zapisać zaimportowanych danych w pamięci przeglądarki (localStorage).',
    };
  }

  return {
    ok: true,
    importedCount: Object.keys(incomingPlanner.entries).length,
    checklistCount: Object.keys(incomingChecklists.byFacility).length,
  };
}
