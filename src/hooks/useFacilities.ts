import { useCallback, useEffect, useState } from 'react';
import type { FacilitiesDataset, Facility } from '../types/facility';

export interface UseFacilitiesResult {
  dataset: FacilitiesDataset | null;
  facilities: Facility[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const DEFAULT_DATASET_URL = './data/placowki.json';

export function useFacilities(
  url: string = DEFAULT_DATASET_URL,
): UseFacilitiesResult {
  const [dataset, setDataset] = useState<FacilitiesDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const reload = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(
            `Nie udało się pobrać bazy placówek (HTTP ${response.status}).`,
          );
        }
        const json = (await response.json()) as Partial<FacilitiesDataset>;
        if (!json || !Array.isArray(json.facilities) || !json.metadata) {
          throw new Error(
            'Plik danych placowki.json ma nieprawidłową strukturę.',
          );
        }
        if (active) {
          setDataset(json as FacilitiesDataset);
          setLoading(false);
        }
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Wystąpił nieoczekiwany błąd podczas ładowania bazy placówek.';
        setError(message);
        setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, reloadToken]);

  return {
    dataset,
    facilities: dataset?.facilities ?? [],
    loading,
    error,
    reload,
  };
}
