'use client';

import { useEffect, useState } from 'react';
import type { CityLocation } from '@/types/airQuality';

export interface CitySearchState {
  readonly cityQuery: string;
  readonly setCityQuery: (query: string) => void;
  readonly searchingCities: boolean;
  readonly visibleSearchResults: readonly CityLocation[];
}

/**
 * Debounced India city autocomplete search hook backed by `/api/air-quality?q=`.
 */
export function useCitySearch(): CitySearchState {
  const [cityQuery, setCityQuery] = useState('');
  const [citySearchResults, setCitySearchResults] = useState<readonly CityLocation[]>([]);
  const [searchingCities, setSearchingCities] = useState(false);

  useEffect(() => {
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingCities(true);
      try {
        const res = await fetch(`/api/air-quality?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const json = (await res.json()) as { results?: CityLocation[] };
          setCitySearchResults(json.results ?? []);
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          setCitySearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchingCities(false);
        }
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery]);

  return {
    cityQuery,
    setCityQuery,
    searchingCities,
    visibleSearchResults: cityQuery.trim().length >= 2 ? citySearchResults : [],
  };
}
