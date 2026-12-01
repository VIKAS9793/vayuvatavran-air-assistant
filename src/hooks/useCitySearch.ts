'use client';

import { useEffect, useMemo, useState } from 'react';
import { INDIAN_CITY_PRESETS } from '@/data/indianCities';
import type { CityLocation } from '@/types/airQuality';

export interface CitySearchState {
  readonly cityQuery: string;
  readonly setCityQuery: (query: string) => void;
  readonly searchingCities: boolean;
  readonly visibleSearchResults: readonly CityLocation[];
}

function matchLocalPresets(trimmedQuery: string): readonly CityLocation[] {
  const lower = trimmedQuery.toLowerCase();
  return INDIAN_CITY_PRESETS.filter(
    (c) =>
      c.name.toLowerCase().includes(lower) ||
      c.hindiName.toLowerCase().includes(lower) ||
      c.state.toLowerCase().includes(lower)
  );
}

/**
 * Debounced India city autocomplete search hook combining instant local preset matching
 * with remote `/api/air-quality?q=` Open-Meteo IN results.
 */
export function useCitySearch(): CitySearchState {
  const [cityQuery, setCityQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<readonly CityLocation[]>([]);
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
          setRemoteResults(json.results ?? []);
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          setRemoteResults([]);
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

  const visibleSearchResults = useMemo(() => {
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) return [];
    const localMatches = matchLocalPresets(trimmed);
    const seen = new Set(localMatches.map((c) => `${c.name.toLowerCase()}|${c.state.toLowerCase()}`));
    const dedupedRemote = remoteResults.filter(
      (c) => !seen.has(`${c.name.toLowerCase()}|${c.state.toLowerCase()}`)
    );
    return [...localMatches, ...dedupedRemote].slice(0, 6);
  }, [cityQuery, remoteResults]);

  return {
    cityQuery,
    setCityQuery,
    searchingCities,
    visibleSearchResults,
  };
}
