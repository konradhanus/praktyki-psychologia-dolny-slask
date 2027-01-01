import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  MapPin,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FINANCIAL_MODEL_LABELS,
  PLANNER_STATUS_LABELS,
  PRIORITY_LABELS,
} from '../data/uwrRules';
import type {
  ChecklistsStoreV1,
  Facility,
  FinancialModel,
  ImportBackupMode,
  ImportBackupResult,
  PlannerEntry,
  PlannerStatus,
  PlannerStoreV1,
} from '../types/facility';
import { formatPolishDate } from '../utils/dateValidation';
import { getChecklistProgress } from '../utils/storage';

export interface PlannerViewProps {
  facilities: Facility[];
  plannerStore: PlannerStoreV1;
  checklistsStore: ChecklistsStoreV1;
  onOpenFacility: (facility: Facility) => void;
  onStatusChange: (facilityId: string, status: PlannerStatus) => void;
  onNotesChange: (facilityId: string, notes: string) => void;
  onRemove: (facilityId: string) => void;
  onExportJson: () => string;
  onImportJson: (raw: string, mode: ImportBackupMode) => ImportBackupResult;
  onGoToSearch: () => void;
}

const STATUS_PIPELINE_ORDER: readonly PlannerStatus[] = [
  'do_sprawdzenia',
  'wyslano_maila',
  'w_trakcie_ustalen',
  'skierowanie_zlozone',
  'przyjeta',
  'odrzucona',
];

const STATUS_VISUALS: Record<
  PlannerStatus,
  { dot: string; chipBg: string; chipBorder: string; selectAccent: string }
> = {
  do_sprawdzenia: {
    dot: 'bg-slate-400',
    chipBg: 'bg-slate-100 text-slate-800',
    chipBorder: 'border-slate-300',
    selectAccent: 'border-slate-300 bg-surface text-slate-800',
  },
  wyslano_maila: {
    dot: 'bg-sky-600',
    chipBg: 'bg-sky-50 text-sky-900',
    chipBorder: 'border-sky-200',
    selectAccent: 'border-sky-300 bg-sky-50/60 text-sky-950',
  },
  w_trakcie_ustalen: {
    dot: 'bg-amber-clinical',
    chipBg: 'bg-amber-clinical-soft text-amber-clinical',
    chipBorder: 'border-amber-clinical/35',
    selectAccent: 'border-amber-clinical/40 bg-amber-clinical-soft/50 text-navy-900',
  },
  skierowanie_zlozone: {
    dot: 'bg-navy-700',
    chipBg: 'bg-navy-100 text-navy-900',
    chipBorder: 'border-navy-900/20',
    selectAccent: 'border-navy-700/40 bg-navy-50 text-navy-900',
  },
  przyjeta: {
    dot: 'bg-emerald-clinical',
    chipBg: 'bg-emerald-clinical-soft text-emerald-clinical-dark',
    chipBorder: 'border-emerald-clinical/35',
    selectAccent: 'border-emerald-clinical/50 bg-emerald-clinical-soft/60 text-emerald-clinical-dark',
  },
  odrzucona: {
    dot: 'bg-rose-500',
    chipBg: 'bg-rose-50 text-rose-800',
    chipBorder: 'border-rose-200',
    selectAccent: 'border-rose-300 bg-rose-50/60 text-rose-900',
  },
};

function getFinancialBadgeClasses(model: FinancialModel): string {
  switch (model) {
    case 'free':
      return 'bg-emerald-clinical-soft text-emerald-clinical-dark border-emerald-clinical/25';
    case 'employer_pays':
      return 'bg-navy-100 text-navy-900 border-navy-900/20';
    case 'student_pays':
      return 'bg-amber-clinical-soft text-amber-clinical border-amber-clinical/30';
    case 'unknown_verify':
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Nie udało się odczytać wybranego pliku.'));
    reader.readAsText(file, 'utf-8');
  });
}

interface FeedbackBannerState {
  tone: 'success' | 'error';
  message: string;
}

export function PlannerView({
  facilities,
  plannerStore,
  checklistsStore,
  onOpenFacility,
  onStatusChange,
  onNotesChange,
  onRemove,
  onExportJson,
  onImportJson,
  onGoToSearch,
}: PlannerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusFilter, setStatusFilter] = useState<PlannerStatus | 'all'>('all');
  const [importMode, setImportMode] = useState<ImportBackupMode>('merge');
  const [feedback, setFeedback] = useState<FeedbackBannerState | null>(null);

  const facilityMap = useMemo(() => {
    const map = new Map<string, Facility>();
    for (const f of facilities) {
      map.set(f.id, f);
    }
    return map;
  }, [facilities]);

  const savedItems = useMemo(() => {
    const items: Array<{ entry: PlannerEntry; facility: Facility }> = [];
    for (const entry of Object.values(plannerStore.entries)) {
      const facility = facilityMap.get(entry.facilityId);
      if (facility) {
        items.push({ entry, facility });
      }
    }
    return items.sort((a, b) => b.entry.updatedAt.localeCompare(a.entry.updatedAt));
  }, [plannerStore.entries, facilityMap]);

  const statusCounts = useMemo(() => {
    const counts: Record<PlannerStatus, number> = {
      do_sprawdzenia: 0,
      wyslano_maila: 0,
      w_trakcie_ustalen: 0,
      skierowanie_zlozone: 0,
      przyjeta: 0,
      odrzucona: 0,
    };
    for (const { entry } of savedItems) {
      counts[entry.status] += 1;
    }
    return counts;
  }, [savedItems]);

  const visibleItems = useMemo(() => {
    if (statusFilter === 'all') return savedItems;
    return savedItems.filter(({ entry }) => entry.status === statusFilter);
  }, [savedItems, statusFilter]);

  const handleExport = () => {
    const payload = onExportJson();
    const filename = `klinikapraktyk-planer-${getTodayIsoDate()}.json`;
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback({
      tone: 'success',
      message: `Pobrano kopię zapasową (${filename}) zawierającą zapisane placówki, notatki i checklisty UWr.`,
    });
  };

  const handleTriggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const raw = await readFileAsText(file);
      const result = onImportJson(raw, importMode);
      if (result.ok) {
        const modeLabel = importMode === 'merge' ? 'połączono z istniejącymi' : 'zastąpiono obecne dane';
        setFeedback({
          tone: 'success',
          message: `Zaimportowano pomyślnie (${modeLabel}): ${result.importedCount} placówek w Planerze i ${result.checklistCount} checklist.`,
        });
      } else {
        setFeedback({
          tone: 'error',
          message: result.error,
        });
      }
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Nie udało się odczytać wybranego pliku JSON.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Wybierz plik kopii zapasowej JSON do zaimportowania"
      />

      {/* Top Toolbar */}
      <section className="rounded-xl border border-border-subtle bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-5 w-5 text-emerald-clinical" aria-hidden="true" />
              <h2 className="text-xl font-bold text-navy-900">
                Planer Praktyk (Twój mini-CRM)
              </h2>
              <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-bold text-navy-900 tabular-nums">
                {savedItems.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Śledź status zgłoszeń, zapisuj kontakty do psychologów-opiekunów i pilnuj checklisty UWr. Wszystkie dane przechowywane są lokalnie w przeglądarce.
            </p>
          </div>

          {/* Export / Import Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/20 bg-surface px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-50"
            >
              <Download className="h-4 w-4 text-navy-700" aria-hidden="true" />
              Eksportuj notatki (JSON)
            </button>

            <div className="flex items-center rounded-lg border border-border-subtle bg-canvas p-0.5">
              <div
                role="group"
                aria-label="Tryb importu kopii zapasowej"
                className="flex items-center"
              >
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  aria-pressed={importMode === 'merge'}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                    importMode === 'merge'
                      ? 'bg-surface text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Połącz
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  aria-pressed={importMode === 'replace'}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                    importMode === 'replace'
                      ? 'bg-surface text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Zastąp
                </button>
              </div>

              <button
                type="button"
                onClick={handleTriggerImport}
                className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Importuj (JSON)
              </button>
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.tone === 'success'
                ? 'border-emerald-clinical/35 bg-emerald-clinical-soft text-emerald-clinical-dark'
                : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2">
              {feedback.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="font-medium leading-relaxed">{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Zamknij komunikat"
              className="shrink-0 rounded p-0.5 hover:bg-black/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Pipeline Summary Chips & Status Filter Pills */}
        {savedItems.length > 0 && (
          <div className="mt-4 space-y-3 border-t border-border-subtle pt-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {STATUS_PIPELINE_ORDER.map((status) => {
                const style = STATUS_VISUALS[status];
                const count = statusCounts[status];
                return (
                  <div
                    key={status}
                    className={`rounded-lg border px-3 py-2 ${style.chipBorder} ${style.chipBg}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
                      <span className="text-base font-bold tabular-nums">{count}</span>
                    </div>
                    <p className="mt-1 truncate text-[11px] font-semibold">
                      {PLANNER_STATUS_LABELS[status]}
                    </p>
                  </div>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Filtruj zapisane placówki według statusu"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                aria-pressed={statusFilter === 'all'}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === 'all'
                    ? 'border-navy-900 bg-navy-900 text-white'
                    : 'border-border-subtle bg-canvas text-slate-700 hover:bg-navy-50'
                }`}
              >
                Wszystkie ({savedItems.length})
              </button>

              {STATUS_PIPELINE_ORDER.map((status) => {
                const active = statusFilter === status;
                const count = statusCounts[status];
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(active ? 'all' : status)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-emerald-clinical bg-emerald-clinical text-white'
                        : 'border-border-subtle bg-canvas text-slate-700 hover:bg-navy-50'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : STATUS_VISUALS[status].dot}`}
                      aria-hidden="true"
                    />
                    {PLANNER_STATUS_LABELS[status]} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Empty State when Shortlist is Empty */}
      {savedItems.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border-subtle bg-surface px-6 py-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-900">
            <ClipboardList className="h-6 w-6 text-emerald-clinical" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-navy-900">
            Twój Planer jest jeszcze pusty
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Kliknij ikonę serca przy wybranych szpitalach, oddziałach lub poradniach w wyszukiwarce, aby śledzić wysłane maile, notować ustalenia z kadr i odhaczać formalności UWr.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToSearch}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-clinical px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-clinical-dark"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Przejdź do wyszukiwarki placówek
            </button>
            <button
              type="button"
              onClick={handleTriggerImport}
              className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-navy-900 transition-colors hover:bg-navy-50"
            >
              <Upload className="h-4 w-4 text-navy-700" aria-hidden="true" />
              Wczytaj kopię JSON
            </button>
          </div>
        </section>
      ) : visibleItems.length === 0 ? (
        <section className="rounded-xl border border-border-subtle bg-surface px-6 py-10 text-center shadow-xs">
          <p className="text-sm font-semibold text-navy-900">
            Brak zapisanych placówek ze statusem „{PLANNER_STATUS_LABELS[statusFilter as PlannerStatus]}”.
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="mt-3 inline-flex items-center rounded-lg border border-navy-900/20 bg-navy-50 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-100"
          >
            Pokaż wszystkie zapisane ({savedItems.length})
          </button>
        </section>
      ) : (
        /* Saved Facility CRM Cards */
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visibleItems.map(({ entry, facility }) => {
            const progress = getChecklistProgress(facility, checklistsStore);
            const statusStyle = STATUS_VISUALS[entry.status];
            const locationMeta = facility.is_wroclaw
              ? `Wrocław${facility.district ? ` · ${facility.district}` : ''}`
              : `${facility.city} · ${facility.distance_from_wroclaw_km} km od Wrocławia`;

            return (
              <article
                key={facility.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4 shadow-xs transition-shadow hover:shadow-sm sm:p-5"
              >
                <div>
                  {/* Card Top Meta Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-900">
                        {PRIORITY_LABELS[facility.priority_tier].short}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getFinancialBadgeClasses(facility.financial_model)}`}
                      >
                        {FINANCIAL_MODEL_LABELS[facility.financial_model]}
                        {facility.fee_amount_pln !== null &&
                          ` (${facility.fee_amount_pln.toLocaleString('pl-PL')} zł)`}
                      </span>
                    </div>

                    <span className="text-[11px] text-slate-500">
                      Zmieniono: {formatPolishDate(entry.updatedAt.slice(0, 10))}
                    </span>
                  </div>

                  {/* Facility Name & Ward */}
                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenFacility(facility)}
                      className="text-left text-base font-bold text-navy-900 transition-colors hover:text-emerald-clinical-dark hover:underline"
                    >
                      {facility.name}
                    </button>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 sm:text-sm">
                      {facility.department_name}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-clinical" aria-hidden="true" />
                      <span>
                        {locationMeta} · {facility.address}
                      </span>
                    </p>
                  </div>

                  {/* Interactive Status & Checklist Row */}
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-border-subtle bg-canvas p-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`planner-status-${facility.id}`}
                        className="block text-[11px] font-semibold text-slate-600"
                      >
                        Status aplikacji
                      </label>
                      <select
                        id={`planner-status-${facility.id}`}
                        value={entry.status}
                        onChange={(e) =>
                          onStatusChange(facility.id, e.target.value as PlannerStatus)
                        }
                        className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${statusStyle.selectAccent}`}
                      >
                        {STATUS_PIPELINE_ORDER.map((status) => (
                          <option key={status} value={status}>
                            {PLANNER_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col justify-center">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">Checklista UWr</span>
                        <span className="font-bold text-navy-900 tabular-nums">
                          {progress.completed} / {progress.total} ({progress.percent}%)
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-navy-100"
                        role="progressbar"
                        aria-valuenow={progress.completed}
                        aria-valuemin={0}
                        aria-valuemax={progress.total}
                        aria-label={`Postęp checklisty dla ${facility.name}: ${progress.completed} z ${progress.total}`}
                      >
                        <div
                          className="h-full rounded-full bg-emerald-clinical transition-all duration-300"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Editable Personal Notes */}
                  <div className="mt-3.5">
                    <label
                      htmlFor={`planner-notes-${facility.id}`}
                      className="block text-xs font-semibold text-navy-900"
                    >
                      Notatki własne
                    </label>
                    <textarea
                      id={`planner-notes-${facility.id}`}
                      rows={3}
                      value={entry.notes}
                      onChange={(e) => onNotesChange(facility.id, e.target.value)}
                      placeholder="Np. nazwisko psychologa-opiekuna, data telefonu, uwagi z kadr..."
                      className="mt-1 w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-clinical focus:bg-surface"
                    />
                  </div>
                </div>

                {/* Card Footer Buttons */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenFacility(facility)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Szczegóły i generator maila
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(facility.id)}
                    aria-label={`Usuń ${facility.name} z Planera`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Usuń
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PlannerView;
