'use client';

import React, { useEffect, useReducer, useState, useSyncExternalStore } from 'react';
import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  CityLocation,
  HouseholdProfileId,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import {
  DEFAULT_CITY,
  INDIAN_CITY_PRESETS,
  getLandmarkCaption,
  isWithinIndiaBounds,
} from '@/data/indianCities';
import {
  buildFamilyAdvisoryText,
  buildWhatsAppShareUrl,
  speakNowText,
  stopSpeaking,
} from '@/utils/shareAndTts';
import {
  INITIAL_ASSISTANT_STATE,
  INITIAL_UI_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  uiNavigationReducer,
  workspaceReducer,
  type AssistantTurn,
} from '@/machines/appStateMachine';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';
import { NavigationShell } from '@/components/m3e/NavigationShell';
import { BottomSheet, SearchField } from '@/components/m3e/Overlays';
import { ExpressiveButton } from '@/components/m3e/ExpressiveButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { Toast } from '@/components/m3e/Toast';
import { TodayPulseView } from '@/components/vayuvatavran/TodayPulseView';
import { IndoorDefenseView } from '@/components/vayuvatavran/IndoorDefenseView';
import { CompanionView } from '@/components/vayuvatavran/CompanionView';
import { ImpactLedgerView } from '@/components/vayuvatavran/ImpactLedgerView';
import { IntroVideoSheet } from '@/components/vayuvatavran/IntroVideoSheet';
import { VoiceQuerySheet } from '@/components/vayuvatavran/VoiceQuerySheet';

interface StoredPrefs {
  readonly theme: 'light' | 'dark';
  readonly language: LanguageCode;
  readonly profile: HouseholdProfileId;
  readonly completedHackIds: readonly string[];
  readonly sharedCommuteTrips: number;
  readonly autoSpeakVoice: boolean;
}

const PREFS_KEY = 'vayuvatavran:prefs:v2';

// Zero pre-checked habits or fake trips: starts clean until user logs real actions.
const DEFAULT_PREFS: StoredPrefs = {
  theme: 'light',
  language: 'en',
  profile: 'general',
  completedHackIds: [],
  sharedCommuteTrips: 0,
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
    cachedParsedPrefs = {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'hi' ? 'hi' : 'en',
      profile: parsed.profile ?? 'general',
      completedHackIds: Array.isArray(parsed.completedHackIds)
        ? parsed.completedHackIds
        : [],
      sharedCommuteTrips:
        typeof parsed.sharedCommuteTrips === 'number'
          ? Math.max(0, parsed.sharedCommuteTrips)
          : 0,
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

function updateStoredPrefs(updater: (prev: StoredPrefs) => StoredPrefs): void {
  const next = updater(readPrefsSnapshot());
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

interface VayuVatavranAppProps {
  readonly initialAssessment: AirQualityAssessment | null;
}

const INTRO_VIDEO_ID = process.env.NEXT_PUBLIC_INTRO_VIDEO_ID?.trim() || 'Fc_DZVrPsv4';

export function VayuVatavranApp({
  initialAssessment,
}: VayuVatavranAppProps): React.ReactElement {
  const prefs = useSyncExternalStore(
    subscribePrefs,
    readPrefsSnapshot,
    getPrefsServerSnapshot
  );

  const [workspace, dispatchWorkspace] = useReducer(
    workspaceReducer,
    initialAssessment
      ? {
          ...INITIAL_WORKSPACE_STATE,
          status: initialAssessment.isCachedFallback ? 'cached_degraded' : 'assessed',
          assessment: initialAssessment,
          activeShape: initialAssessment.cpcb.m3Shape,
          previousShape: initialAssessment.cpcb.m3Shape,
          announcement: `${initialAssessment.city.name} air index is ${initialAssessment.cpcb.aqi}, ${initialAssessment.cpcb.label}.`,
        }
      : INITIAL_WORKSPACE_STATE
  );

  const [assistant, dispatchAssistant] = useReducer(
    assistantReducer,
    INITIAL_ASSISTANT_STATE
  );

  const [uiState, dispatchUi] = useReducer(uiNavigationReducer, INITIAL_UI_STATE);
  const { activeTab, activeSheet } = uiState;
  const citySheetOpen = activeSheet === 'city';
  const whySheetOpen = activeSheet === 'why';
  const videoSheetOpen = activeSheet === 'video';
  const voiceSheetOpen = activeSheet === 'voice';
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cityQuery, setCityQuery] = useState('');
  const [citySearchResults, setCitySearchResults] = useState<readonly CityLocation[]>([]);
  const [searchingCities, setSearchingCities] = useState(false);

  const activeCity = workspace.assessment?.city ?? DEFAULT_CITY;
  const activeBand = workspace.assessment?.cpcb.band ?? 'satisfactory';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-aqi-band', activeBand);
  }, [prefs.theme, activeBand]);

  useEffect(() => {
    if (!initialAssessment) {
      void loadCityTelemetry(DEFAULT_CITY);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingCities(true);
      try {
        const res = await fetch(`/api/air-quality?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const json = (await res.json()) as { results?: CityLocation[] };
          setCitySearchResults(json.results ?? []);
        }
      } catch {
        setCitySearchResults([]);
      } finally {
        setSearchingCities(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [cityQuery]);

  const visibleSearchResults = cityQuery.trim().length >= 2 ? citySearchResults : [];

  async function loadCityTelemetry(city: CityLocation, announceToast = false) {
    dispatchWorkspace({ type: 'START_FETCH', cityName: city.name });
    try {
      const params = new URLSearchParams({
        id: city.id,
        lat: city.latitude.toString(),
        lon: city.longitude.toString(),
        geolocated: city.isGeolocated ? 'true' : 'false',
      });
      if (!city.isGeolocated) {
        params.set('name', city.name);
        params.set('state', city.state);
      }

      const res = await fetch(`/api/air-quality?${params.toString()}`);
      const json = (await res.json()) as AirQualityAssessment & { error?: string };

      if (!res.ok) {
        throw new Error(json.error ?? 'Could not check air quality for this location.');
      }

      dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: json });
      if (announceToast) {
        setToastMessage(
          prefs.language === 'hi'
            ? `${json.city.hindiName} की ताजा हवा स्थिति अपडेट हुई`
            : `Updated air check for ${json.city.name}`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to check live air conditions right now.';
      if (workspace.assessment) {
        setToastMessage(message);
        dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: workspace.assessment });
      } else {
        dispatchWorkspace({ type: 'TELEMETRY_ERROR', message });
      }
    }
  }

  function handleLocateMe() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setToastMessage('GPS is not supported in this browser. Pick any Indian city.');
      return;
    }

    dispatchWorkspace({ type: 'START_GEOLOCATION' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!isWithinIndiaBounds(pos.coords.latitude, pos.coords.longitude)) {
          setToastMessage(
            prefs.language === 'hi'
              ? 'आपका GPS स्थान भारत से बाहर है। अभी यह सेवा केवल भारत के शहरों के लिए उपलब्ध है।'
              : 'Your GPS location is outside India. VayuVatavran currently supports India only.'
          );
          if (workspace.assessment) {
            dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: workspace.assessment });
          } else {
            void loadCityTelemetry(DEFAULT_CITY);
          }
          return;
        }
        const geoCity: CityLocation = {
          id: `gps-${pos.coords.latitude.toFixed(2)}-${pos.coords.longitude.toFixed(2)}`,
          name: 'Detected Location',
          hindiName: 'आपका स्थान',
          state: 'India',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          landmarkKey: 'generic',
          isGeolocated: true,
        };
        void loadCityTelemetry(geoCity, true);
      },
      (geoErr) => {
        const msg =
          geoErr.code === 1
            ? prefs.language === 'hi'
              ? 'लोकेशन अनुमति बंद है, मुंबई दिखाया जा रहा है'
              : 'Location permission declined, showing Mumbai'
            : prefs.language === 'hi'
            ? 'डिवाइस GPS उपलब्ध नहीं है, मुंबई दिखाया जा रहा है'
            : 'Device GPS unavailable, showing Mumbai';
        setToastMessage(msg);
        void loadCityTelemetry(DEFAULT_CITY);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
  }

  async function executeAssistantQuery(params: {
    readonly question?: string;
    readonly audio?: VoiceAudioPayload;
    readonly autoSpeakReply?: boolean;
    readonly stayOnCurrentView?: boolean;
  }): Promise<AssistantTurn | null> {
    if (!workspace.assessment) return null;
    const isVoice = Boolean(params.audio);
    dispatchAssistant({ type: 'SUBMIT_QUESTION', isVoice });

    if (!params.stayOnCurrentView && typeof window !== 'undefined' && window.innerWidth < 1280) {
      dispatchUi({ type: 'SELECT_TAB', tab: 'companion' });
    }

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: params.question,
          audio: params.audio,
          profile: prefs.profile,
          language: prefs.language,
          assessment: workspace.assessment,
        }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errJson.error ?? 'Could not get a response right now. Please try again.'
        );
      }

      const payload = (await res.json()) as AssistantStructuredResponse;
      const questionLabel =
        payload.transcript?.trim() ||
        params.question?.trim() ||
        (prefs.language === 'hi' ? 'आवाज़ से पूछा गया सवाल' : 'Spoken voice question');

      const turn: AssistantTurn = {
        id: `turn-${Date.now()}`,
        question: questionLabel,
        response: payload,
        timestampLabel: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      dispatchAssistant({ type: 'RESPONSE_SUCCESS', turn });

      if (params.autoSpeakReply && prefs.autoSpeakVoice) {
        speakNowText(
          turn.id,
          `${payload.answer}. ${payload.quickActions.join('. ')}`,
          payload.detectedLanguageCode ?? prefs.language
        );
      }

      return turn;
    } catch (err) {
      dispatchAssistant({
        type: 'RESPONSE_ERROR',
        message: err instanceof Error ? err.message : 'Assistant unavailable.',
      });
      return null;
    }
  }

  function handleAskQuestion(question: string): Promise<AssistantTurn | null> {
    return executeAssistantQuery({ question });
  }

  function handleAskVoice(
    audio: VoiceAudioPayload,
    stayOnCurrentView = false
  ): Promise<AssistantTurn | null> {
    return executeAssistantQuery({
      audio,
      autoSpeakReply: true,
      stayOnCurrentView,
    });
  }

  function handleToggleHack(id: string) {
    updateStoredPrefs((prev) => {
      const exists = prev.completedHackIds.includes(id);
      const nextIds = exists
        ? prev.completedHackIds.filter((item) => item !== id)
        : [...prev.completedHackIds, id];
      return { ...prev, completedHackIds: nextIds };
    });
    setToastMessage(
      prefs.language === 'hi' ? 'आज की आदत अपडेट हुई' : 'Today’s habit saved'
    );
  }

  function handleCopyText(text: string) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(text).then(() => {
      setToastMessage(
        prefs.language === 'hi' ? 'संदेश कॉपी हो गया!' : 'Copied to clipboard!'
      );
    });
  }

  function handleCopyAdvisory() {
    if (!workspace.assessment) return;
    handleCopyText(buildFamilyAdvisoryText(workspace.assessment, prefs.profile, prefs.language));
  }

  const familyWhatsAppHref = workspace.assessment
    ? buildWhatsAppShareUrl(
        buildFamilyAdvisoryText(workspace.assessment, prefs.profile, prefs.language)
      )
    : 'https://wa.me/';

  const isLoading =
    workspace.status === 'booting' ||
    workspace.status === 'locating_city' ||
    workspace.status === 'fetching_telemetry';

  const rightPanel = (
    <CompanionView
      compact
      state={assistant}
      assessment={workspace.assessment}
      language={prefs.language}
      onSubmitQuestion={(q) => void handleAskQuestion(q)}
      onSubmitVoice={(audio) => handleAskVoice(audio, true)}
      onClearChat={() => {
        dispatchAssistant({ type: 'CLEAR_HISTORY' });
        setToastMessage(prefs.language === 'hi' ? 'चैट साफ किया गया' : 'Conversation cleared');
      }}
      onCopyText={handleCopyText}
    />
  );

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {workspace.announcement}
      </div>

      <NavigationShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          stopSpeaking();
          dispatchUi({ type: 'SELECT_TAB', tab });
        }}
        city={activeCity}
        onSelectCityPreset={(preset) => void loadCityTelemetry(preset, true)}
        activeShape={workspace.activeShape}
        theme={prefs.theme}
        onToggleTheme={() =>
          updateStoredPrefs((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
        language={prefs.language}
        onToggleLanguage={() => {
          stopSpeaking();
          updateStoredPrefs((prev) => ({
            ...prev,
            language: prev.language === 'en' ? 'hi' : 'en',
          }));
        }}
        onOpenCitySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'city' })}
        onLocateMe={handleLocateMe}
        isLocating={workspace.status === 'locating_city'}
        updatedAtLabel={workspace.assessment?.updatedAtLabel ?? 'Live'}
        sourceLabel={
          workspace.assessment?.dataSourceLabel ?? 'Live local air check · Official India scale'
        }
        introVideoId={INTRO_VIDEO_ID}
        onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
        rightPanel={activeTab !== 'companion' ? rightPanel : undefined}
      >
        {workspace.status === 'error' && !workspace.assessment ? (
          <div className="rounded-[28px] bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] p-8 space-y-4">
            <h1 className="m3e-section-heading">Unable to check air quality right now</h1>
            <p className="m3e-body">{workspace.errorMessage}</p>
            <ExpressiveButton
              onClick={() => void loadCityTelemetry(DEFAULT_CITY, true)}
              icon={<M3Icon name="refresh" size={18} />}
            >
              Retry Mumbai Air Check
            </ExpressiveButton>
          </div>
        ) : null}

        {activeTab === 'today' ? (
          <TodayPulseView
            assessment={workspace.assessment}
            activeShape={workspace.activeShape}
            isLoading={isLoading}
            profile={prefs.profile}
            onChangeProfile={(p) => {
              updateStoredPrefs((prev) => ({ ...prev, profile: p }));
              dispatchWorkspace({ type: 'SET_PROFILE', profile: p });
            }}
            language={prefs.language}
            completedActionsCount={prefs.completedHackIds.length}
            sharedCommuteTrips={prefs.sharedCommuteTrips}
            onAskPrompt={(prompt) => void handleAskQuestion(prompt)}
            onOpenWhySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'why' })}
            onOpenVoiceSheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'voice' })}
            onNavigateIndoor={() => dispatchUi({ type: 'SELECT_TAB', tab: 'indoor' })}
            onOpenCompanion={() => dispatchUi({ type: 'SELECT_TAB', tab: 'companion' })}
            onCopyAdvisory={handleCopyAdvisory}
            whatsAppHref={familyWhatsAppHref}
            introVideoId={INTRO_VIDEO_ID}
            onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
          />
        ) : null}

        {activeTab === 'indoor' && workspace.assessment ? (
          <IndoorDefenseView
            assessment={workspace.assessment}
            language={prefs.language}
            completedHackIds={prefs.completedHackIds}
            onToggleHack={handleToggleHack}
          />
        ) : null}

        {activeTab === 'companion' ? (
          <CompanionView
            state={assistant}
            assessment={workspace.assessment}
            language={prefs.language}
            onSubmitQuestion={(q) => void handleAskQuestion(q)}
            onSubmitVoice={(audio) => handleAskVoice(audio)}
            onClearChat={() => {
              dispatchAssistant({ type: 'CLEAR_HISTORY' });
              setToastMessage(prefs.language === 'hi' ? 'चैट साफ किया गया' : 'Conversation cleared');
            }}
            onCopyText={handleCopyText}
          />
        ) : null}

        {activeTab === 'impact' && workspace.assessment ? (
          <ImpactLedgerView
            assessment={workspace.assessment}
            profile={prefs.profile}
            language={prefs.language}
            completedHackIds={prefs.completedHackIds}
            onToggleHack={handleToggleHack}
            sharedCommuteTrips={prefs.sharedCommuteTrips}
            onChangeCommuteTrips={(d) =>
              updateStoredPrefs((prev) => ({
                ...prev,
                sharedCommuteTrips: Math.max(0, prev.sharedCommuteTrips + d),
              }))
            }
          />
        ) : null}
      </NavigationShell>

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />

      {/* City Selection & India-Only Search Bottom Sheet */}
      <BottomSheet
        open={citySheetOpen}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        title={prefs.language === 'hi' ? 'अपना भारतीय शहर चुनें' : 'Pick any city or town in India'}
        subtitle={
          prefs.language === 'hi'
            ? 'भारत के किसी भी शहर की ताजा हवा देखें'
            : 'See today’s air quality and cleanest outdoor hours for your neighborhood'
        }
      >
        <div className="space-y-5">
          <SearchField
            value={cityQuery}
            onChange={setCityQuery}
            placeholder={
              prefs.language === 'hi'
                ? 'शहर खोजें (उदा. दिल्ली, जयपुर, पटना...)'
                : 'Search Indian city (e.g. Delhi, Jaipur, Patna...)'
            }
            ariaLabel="Search Indian cities"
          />

          {searchingCities ? (
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              Searching Indian cities...
            </p>
          ) : null}

          {!searchingCities && cityQuery.trim().length >= 2 && visibleSearchResults.length === 0 ? (
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {prefs.language === 'hi'
                ? 'भारत में कोई मिलता हुआ शहर नहीं मिला।'
                : 'No matching Indian city found. Try another spelling or pick below.'}
            </p>
          ) : null}

          {visibleSearchResults.length > 0 ? (
            <div className="space-y-2">
              <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                Indian Cities Found
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visibleSearchResults.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      dispatchUi({ type: 'CLOSE_SHEET' });
                      setCityQuery('');
                      void loadCityTelemetry(c, true);
                    }}
                    className="m3e-pressable p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-primary-container)] text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <M3Icon name="location_on" filled size={18} className="text-[var(--md-sys-color-primary)] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{c.name}</div>
                      <div className="text-xs opacity-75 truncate">{c.state}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              {prefs.language === 'hi' ? 'प्रमुख भारतीय शहर और राज्य' : 'Popular Indian Cities & States'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {INDIAN_CITY_PRESETS.map((preset) => {
                const selected = activeCity.id === preset.id || activeCity.name === preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      dispatchUi({ type: 'CLOSE_SHEET' });
                      void loadCityTelemetry(preset, true);
                    }}
                    className={`m3e-pressable p-2.5 rounded-2xl text-left cursor-pointer flex items-center gap-3 ${
                      selected
                        ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold shadow-xs'
                        : 'bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)]'
                    }`}
                  >
                    <div className="w-[76px] h-12 shrink-0 rounded-xl overflow-hidden bg-[var(--aqi-container)]">
                      <CitySkylineIllustration landmarkKey={preset.landmarkKey} height={48} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {prefs.language === 'hi' ? preset.hindiName : preset.name}
                      </div>
                      <div className="text-xs opacity-80 truncate">{preset.state}</div>
                      <div className="text-[10px] opacity-70 truncate">
                        {getLandmarkCaption(preset.landmarkKey, prefs.language)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </BottomSheet>

      {/* Plain-Language Numbers Breakdown Sheet */}
      <BottomSheet
        open={whySheetOpen}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        title={prefs.language === 'hi' ? 'हवा में क्या मिला है' : 'What is in your air today'}
        subtitle={workspace.assessment?.dataSourceLabel}
      >
        {workspace.assessment ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {workspace.assessment.cpcb.subIndices.map((sub) => (
                <div
                  key={sub.pollutant}
                  className="rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3.5"
                >
                  <div className="text-xs opacity-75 font-semibold">{sub.label}</div>
                  <div className="text-xl font-bold mt-0.5">
                    {sub.concentration} <span className="text-xs font-normal">{sub.unit}</span>
                  </div>
                  <div className="text-xs font-semibold text-[var(--md-sys-color-primary)] mt-1">
                    {prefs.language === 'hi' ? `स्तर: ${sub.subIndex}` : `Score: ${sub.subIndex}`}
                  </div>
                </div>
              ))}
            </div>
            <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
              {prefs.language === 'hi'
                ? 'आपकी मुख्य वायु गुणवत्ता संख्या (0 से 500 के बीच) इन 6 कणों और गैसों में सबसे अधिक प्रभावित घटक से तय होती है।'
                : 'Your overall Air Quality Index (0 to 500 on India’s official scale) reflects whichever dust or gas level is highest in your area right now.'}
            </p>
          </div>
        ) : null}
      </BottomSheet>

      <IntroVideoSheet
        open={videoSheetOpen}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        videoId={INTRO_VIDEO_ID}
        language={prefs.language}
      />

      <VoiceQuerySheet
        open={voiceSheetOpen}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        assessment={workspace.assessment}
        language={prefs.language}
        autoSpeak={prefs.autoSpeakVoice}
        onToggleAutoSpeak={() =>
          updateStoredPrefs((prev) => ({
            ...prev,
            autoSpeakVoice: !prev.autoSpeakVoice,
          }))
        }
        onSubmitAudio={(audio) => handleAskVoice(audio, true)}
        onSubmitSuggestedText={(q) =>
          executeAssistantQuery({
            question: q,
            autoSpeakReply: true,
            stayOnCurrentView: true,
          })
        }
      />
    </>
  );
}
