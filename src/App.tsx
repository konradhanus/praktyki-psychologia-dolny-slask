import { Building2, CalendarCheck2, ShieldCheck } from 'lucide-react';
import { UWR_DEADLINES_2027, UWR_LIMITS } from './data/uwrRules';

export default function App() {
  return (
    <div className="min-h-screen bg-canvas text-slate-900">
      <header className="border-b border-border-subtle bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <img
              src="./logo.svg"
              alt="KlinikaPraktyk"
              className="h-9 w-9 rounded-lg bg-white p-1"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight">KlinikaPraktyk</h1>
              <p className="text-xs text-slate-200">
                Praktyki Psychologia Kliniczna i Zdrowia · IV rok UWr · Dolny Śląsk
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-clinical px-3 py-1 text-xs font-semibold text-white">
            Static PWA Ready
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <section className="rounded-xl border border-border-subtle bg-surface p-6 shadow-xs">
          <h2 className="text-xl font-bold text-navy-900">
            Fundament aplikacji gotowy na dane zweryfikowane (Wave 2) i interfejs (Wave 3)
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Zgodność z regulaminami Instytutu Psychologii UWr (2025), WNHiP (2023) oraz Zarządzeniami Rektora nr 187/2022 i 109/2024.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border-subtle bg-navy-50 p-4">
              <div className="flex items-center gap-2 text-navy-900">
                <ShieldCheck className="h-5 w-5 text-emerald-clinical" />
                <span className="text-sm font-semibold">Wymiar i tryb</span>
              </div>
              <p className="mt-2 text-xs text-slate-700">
                Min. {UWR_LIMITS.REQUIRED_HOURS} h (maks. {UWR_LIMITS.MAX_HOURS_PER_DAY} h/dzień, min.{' '}
                {UWR_LIMITS.MIN_WORKING_DAYS} dni roboczych), 100% stacjonarnie, 1 placówka.
              </p>
            </div>

            <div className="rounded-lg border border-border-subtle bg-navy-50 p-4">
              <div className="flex items-center gap-2 text-navy-900">
                <CalendarCheck2 className="h-5 w-5 text-emerald-clinical" />
                <span className="text-sm font-semibold">Terminy IPS 2027</span>
              </div>
              <p className="mt-2 text-xs text-slate-700">
                Rejestracja do {UWR_DEADLINES_2027.IPS_REGISTRATION} · Koniec do{' '}
                {UWR_DEADLINES_2027.INTERNSHIP_COMPLETION} · Rozliczenie do{' '}
                {UWR_DEADLINES_2027.DOCUMENT_SETTLEMENT}.
              </p>
            </div>

            <div className="rounded-lg border border-border-subtle bg-navy-50 p-4">
              <div className="flex items-center gap-2 text-navy-900">
                <Building2 className="h-5 w-5 text-emerald-clinical" />
                <span className="text-sm font-semibold">Zero Halucynacji</span>
              </div>
              <p className="mt-2 text-xs text-slate-700">
                Baza <code className="font-mono">public/data/placowki.json</code> walidowana przez Ajv przed wdrożeniem.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
