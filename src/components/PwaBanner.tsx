import { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';

export interface PwaBannerProps {
  isOnline: boolean;
  canInstall: boolean;
  onInstall: () => void;
}

export function PwaBanner({ isOnline, canInstall, onInstall }: PwaBannerProps) {
  const [installDismissed, setInstallDismissed] = useState(false);

  if (!isOnline) {
    return (
      <div
        role="status"
        className="border-b border-amber-clinical/30 bg-amber-clinical-soft px-3 py-2 text-xs text-amber-950 sm:px-6"
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-2">
          <WifiOff
            className="h-4 w-4 shrink-0 text-amber-clinical"
            aria-hidden="true"
          />
          <p>
            <strong>Pracujesz w trybie offline.</strong> Baza placówek, Twój
            Planer, generator maili oraz Przewodnik UWr działają z pamięci
            lokalnej przeglądarki.
          </p>
        </div>
      </div>
    );
  }

  if (!canInstall || installDismissed) {
    return null;
  }

  return (
    <div className="border-b border-border-subtle bg-navy-50 px-3 py-2 text-xs text-navy-900 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Download
            className="h-4 w-4 shrink-0 text-emerald-clinical"
            aria-hidden="true"
          />
          <span>
            <strong>Zainstaluj KlinikaPraktyk jako aplikację</strong> — szybki
            dostęp z ekranu głównego i praca również offline.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onInstall}
            className="rounded-md bg-emerald-clinical px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-emerald-clinical-dark"
          >
            Zainstaluj
          </button>
          <button
            type="button"
            onClick={() => setInstallDismissed(true)}
            aria-label="Zamknij baner instalacji"
            className="rounded p-1 text-slate-500 hover:bg-navy-100 hover:text-navy-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
