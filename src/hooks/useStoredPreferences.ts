'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { HouseholdProfileId, LanguageCode } from '@/types/airQuality';

export interface StoredPrefs {
  readonly theme: 'light' | 'dark';
  readonly language: LanguageCode;
  readonly profile: HouseholdProfileId;
  readonly completedHackIds: readonly string[];
  readonly sharedCommuteTrips: number;
  readonly habitsDateIst: string;
  readonly autoSpeakVoice: boolean;
}

const PREFS_KEY = 'vayuvatavran:prefs:v2';

function getTodayIstDate(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Start with zero pre-checked habits or fake trips until the family logs real actions.
const DEFAULT_PREFS: StoredPrefs = {
  theme: 'light',
  language: 'en',
  profile: 'general',
  completedHackIds: [],
  sharedCommuteTrips: 0,
  habitsDateIst: getTodayIstDate(),
  autoSpeakVoice: true,
};

let cachedRawPrefs: string | null = null;
let cachedParsedPrefs: StoredPrefs = DEFAULT_PREFS;
const prefsListeners = new Set<() => void>();

function readPrefsSnapshot(): StoredPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    if (raw === cachedRawPrefs) return cachedParsedPrefs;
    cachedRawPrefs = raw;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const todayIst = getTodayIstDate();
    const sameDay = parsed.habitsDateIst === todayIst;
    cachedParsedPrefs = {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'hi' ? 'hi' : 'en',
      profile: parsed.profile ?? 'general',
      completedHackIds:
        sameDay && Array.isArray(parsed.completedHackIds) ? parsed.completedHackIds : [],
      sharedCommuteTrips:
        sameDay && typeof parsed.sharedCommuteTrips === 'number'
          ? Math.max(0, parsed.sharedCommuteTrips)
          : 0,
      habitsDateIst: todayIst,
      autoSpeakVoice:
        typeof parsed.autoSpeakVoice === 'boolean' ? parsed.autoSpeakVoice : true,
    };
    return cachedParsedPrefs;
  } catch {
    return DEFAULT_PREFS;
  }
}

function getPrefsServerSnapshot(): StoredPrefs {
  return DEFAULT_PREFS;
}

function subscribePrefs(cb: () => void): () => void {
  prefsListeners.add(cb);
  return () => prefsListeners.delete(cb);
}

/** Updates persisted user preferences and notifies all subscribed components. */
function updateStoredPrefs(updater: (prev: StoredPrefs) => StoredPrefs): void {
  const next: StoredPrefs = {
    ...updater(readPrefsSnapshot()),
    habitsDateIst: getTodayIstDate(),
  };
  try {
    const serialized = JSON.stringify(next);
    cachedRawPrefs = serialized;
    cachedParsedPrefs = next;
    window.localStorage.setItem(PREFS_KEY, serialized);
  } catch {
    cachedParsedPrefs = next;
  }
  for (const listener of prefsListeners) listener();
}

/**
 * React 19 SSR-safe hook backed by `useSyncExternalStore` for persisted family preferences.
 */
export function useStoredPreferences(): {
  readonly prefs: StoredPrefs;
  readonly updatePrefs: (updater: (prev: StoredPrefs) => StoredPrefs) => void;
} {
  const prefs = useSyncExternalStore(
    subscribePrefs,
    readPrefsSnapshot,
    getPrefsServerSnapshot
  );

  const updatePrefs = useCallback(
    (updater: (prev: StoredPrefs) => StoredPrefs) => {
      updateStoredPrefs(updater);
    },
    []
  );

  return { prefs, updatePrefs };
}
