import {
  BookOpen,
  Download,
  Heart,
  Search,
  WifiOff,
} from 'lucide-react';
import type { AppTab } from '../types/facility';

export interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  shortlistCount: number;
  isOnline: boolean;
  canInstall: boolean;
  onInstall: () => void;
  totalFacilitiesCount?: number;
}

export function Header({
  activeTab,
  onTabChange,
  shortlistCount,
  isOnline,
  canInstall,
  onInstall,
  totalFacilitiesCount,
}: HeaderProps) {
  const tabs: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: typeof Search;
    badge?: number;
  }> = [
    {
      id: 'search',
      label: 'Wyszukiwarka',
      shortLabel: 'Szukaj',
      icon: Search,
    },
    {
      id: 'planner',
      label: 'Mój Planer',
      shortLabel: 'Planer',
      icon: Heart,
      badge: shortlistCount,
    },
    {
      id: 'guide',
      label: 'Przewodnik UWr',
      shortLabel: 'Zasady UWr',
      icon: BookOpen,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-navy-800 bg-navy-900 text-white shadow-xs">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
          {/* Brand identity */}
          <button
            type="button"
            onClick={() => onTabChange('search')}
            className="flex items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-95 focus-visible:outline-emerald-clinical"
          >
            <img
              src="./logo.svg"
              alt="Logo KlinikaPraktyk"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg bg-white p-1 shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-extrabold tracking-tight text-white sm:text-lg">
                  KlinikaPraktyk
                </span>
                {typeof totalFacilitiesCount === 'number' &&
                  totalFacilitiesCount > 0 && (
                    <span className="hidden rounded-full border border-white/15 bg-navy-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 md:inline-flex">
                      {totalFacilitiesCount} placówek
                    </span>
                  )}
              </div>
              <p className="truncate text-[11px] text-slate-300 sm:text-xs">
                Psychologia UWr · Dolny Śląsk
              </p>
            </div>
          </button>

          {/* Desktop / Tablet navigation tabs */}
          <nav
            aria-label="Nawigacja główna"
            className="order-3 flex w-full items-center gap-1 border-t border-navy-800 pt-2 sm:order-2 sm:w-auto sm:border-t-0 sm:pt-0"
            role="tablist"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-3.5 sm:text-sm ${
                    isActive
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-200 hover:bg-navy-800 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-emerald-clinical' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className={`ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-emerald-clinical text-white'
                          : 'bg-emerald-clinical/90 text-white'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Status & PWA install action */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            {!isOnline && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-clinical/20 px-2.5 py-1 text-xs font-semibold text-amber-200"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Tryb offline — baza w pamięci</span>
                <span className="md:hidden">Offline</span>
              </span>
            )}

            {canInstall && (
              <button
                type="button"
                onClick={onInstall}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-clinical/80 bg-emerald-clinical px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-clinical-dark"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Zainstaluj aplikację</span>
                <span className="sm:hidden">Zainstaluj</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
