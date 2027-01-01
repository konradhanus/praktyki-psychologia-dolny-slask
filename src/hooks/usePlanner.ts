import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ChecklistProgress,
  ChecklistsStoreV1,
  Facility,
  ImportBackupMode,
  ImportBackupResult,
  PlannerEntry,
  PlannerStatus,
  PlannerStoreV1,
  StudentProfileV1,
} from '../types/facility';
import {
  CHECKLISTS_STORAGE_KEY,
  exportBackupJson,
  getChecklistProgress,
  importBackupJson,
  loadChecklistsStore,
  loadPlannerStore,
  loadStudentProfile,
  PLANNER_STORAGE_KEY,
  removeFromShortlist as removeFromShortlistStorage,
  saveStudentProfile as saveStudentProfileStorage,
  setPlannerNotes as setPlannerNotesStorage,
  setPlannerStatus as setPlannerStatusStorage,
  STUDENT_PROFILE_STORAGE_KEY,
  toggleChecklistItem as toggleChecklistItemStorage,
  toggleShortlist as toggleShortlistStorage,
} from '../utils/storage';

export interface UsePlannerResult {
  entries: Record<string, PlannerEntry>;
  entriesList: PlannerEntry[];
  shortlistCount: number;
  isShortlisted: (facilityId: string) => boolean;
  getEntry: (facilityId: string) => PlannerEntry | undefined;
  toggleShortlist: (facilityId: string) => void;
  setStatus: (facilityId: string, status: PlannerStatus) => void;
  setNotes: (facilityId: string, notes: string) => void;
  removeFromShortlist: (facilityId: string) => void;
  checklists: ChecklistsStoreV1;
  toggleChecklistItem: (facilityId: string, itemId: string) => void;
  isChecklistItemDone: (facilityId: string, itemId: string) => boolean;
  getProgress: (facility: Facility) => ChecklistProgress;
  studentProfile: StudentProfileV1;
  updateStudentProfile: (
    patch: Partial<Omit<StudentProfileV1, 'schemaVersion'>>,
  ) => void;
  exportBackup: () => string;
  importBackup: (raw: string, mode?: ImportBackupMode) => ImportBackupResult;
  storageWarning: boolean;
}

export function usePlanner(): UsePlannerResult {
  const [plannerStore, setPlannerStore] = useState<PlannerStoreV1>(() =>
    loadPlannerStore(),
  );
  const [checklistsStore, setChecklistsStore] = useState<ChecklistsStoreV1>(
    () => loadChecklistsStore(),
  );
  const [studentProfile, setStudentProfile] = useState<StudentProfileV1>(() =>
    loadStudentProfile(),
  );
  const [storageWarning, setStorageWarning] = useState<boolean>(false);

  // Sync across tabs if user updates Planner in another tab
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === PLANNER_STORAGE_KEY || event.key === null) {
        setPlannerStore(loadPlannerStore());
      }
      if (event.key === CHECKLISTS_STORAGE_KEY || event.key === null) {
        setChecklistsStore(loadChecklistsStore());
      }
      if (event.key === STUDENT_PROFILE_STORAGE_KEY || event.key === null) {
        setStudentProfile(loadStudentProfile());
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleShortlist = useCallback((facilityId: string) => {
    const { store, saved } = toggleShortlistStorage(facilityId);
    setPlannerStore(store);
    if (!saved) setStorageWarning(true);
  }, []);

  const setStatus = useCallback((facilityId: string, status: PlannerStatus) => {
    const { store, saved } = setPlannerStatusStorage(facilityId, status);
    setPlannerStore(store);
    if (!saved) setStorageWarning(true);
  }, []);

  const setNotes = useCallback((facilityId: string, notes: string) => {
    const { store, saved } = setPlannerNotesStorage(facilityId, notes);
    setPlannerStore(store);
    if (!saved) setStorageWarning(true);
  }, []);

  const removeFromShortlist = useCallback((facilityId: string) => {
    const { store, saved } = removeFromShortlistStorage(facilityId);
    setPlannerStore(store);
    if (!saved) setStorageWarning(true);
  }, []);

  const toggleChecklistItem = useCallback(
    (facilityId: string, itemId: string) => {
      const { store, saved } = toggleChecklistItemStorage(facilityId, itemId);
      setChecklistsStore(store);
      if (!saved) setStorageWarning(true);
    },
    [],
  );

  const isChecklistItemDone = useCallback(
    (facilityId: string, itemId: string): boolean =>
      checklistsStore.byFacility[facilityId]?.[itemId] === true,
    [checklistsStore],
  );

  const getProgress = useCallback(
    (facility: Facility): ChecklistProgress =>
      getChecklistProgress(facility, checklistsStore),
    [checklistsStore],
  );

  const updateStudentProfile = useCallback(
    (patch: Partial<Omit<StudentProfileV1, 'schemaVersion'>>) => {
      const { profile, saved } = saveStudentProfileStorage(patch);
      setStudentProfile(profile);
      if (!saved) setStorageWarning(true);
    },
    [],
  );

  const exportBackup = useCallback(() => exportBackupJson(), []);

  const importBackup = useCallback(
    (raw: string, mode: ImportBackupMode = 'replace'): ImportBackupResult => {
      const result = importBackupJson(raw, mode);
      if (result.ok) {
        setPlannerStore(loadPlannerStore());
        setChecklistsStore(loadChecklistsStore());
        setStudentProfile(loadStudentProfile());
        setStorageWarning(false);
      }
      return result;
    },
    [],
  );

  const entriesList = useMemo(
    () =>
      Object.values(plannerStore.entries).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
    [plannerStore.entries],
  );

  const isShortlisted = useCallback(
    (facilityId: string) => Boolean(plannerStore.entries[facilityId]),
    [plannerStore.entries],
  );

  const getEntry = useCallback(
    (facilityId: string) => plannerStore.entries[facilityId],
    [plannerStore.entries],
  );

  return {
    entries: plannerStore.entries,
    entriesList,
    shortlistCount: entriesList.length,
    isShortlisted,
    getEntry,
    toggleShortlist,
    setStatus,
    setNotes,
    removeFromShortlist,
    checklists: checklistsStore,
    toggleChecklistItem,
    isChecklistItemDone,
    getProgress,
    studentProfile,
    updateStudentProfile,
    exportBackup,
    importBackup,
    storageWarning,
  };
}
