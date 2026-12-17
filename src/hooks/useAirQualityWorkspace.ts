'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  CityLocation,
  HouseholdProfileId,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import { DEFAULT_CITY, isWithinIndiaBounds } from '@/data/indianCities';
import { getMessages } from '@/i18n/messages';
import { useCitySearch } from '@/hooks/useCitySearch';
import { speakNowText } from '@/utils/shareAndTts';
import {
  classifyGeolocationFailure,
  queryGeolocationPermissionStatus,
  requestPositionWithFallback,
} from '@/utils/geolocation';
import {
  areSameApproxLocation,
  loadPersistedCityRecord,
  resolveFallbackCity,
  savePersistedCityRecord,
  type CitySelectionSource,
} from '@/utils/cityPersistence';
import {
  INITIAL_ASSISTANT_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  workspaceReducer,
  type AssistantFailureCategory,
  type AssistantTurn,
  type NavTab,
  type WorkspaceEvent,
  type WorkspaceMachineState,
} from '@/machines/appStateMachine';

export type TelemetryOrigin = CitySelectionSource | 'restore' | 'boot';

interface UseAirQualityWorkspaceOptions {
  readonly initialAssessment: AirQualityAssessment | null;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly autoSpeakVoice: boolean;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly onShowToast: (message: string) => void;
}

function buildInitialWorkspaceState(
  initialAssessment: AirQualityAssessment | null
): WorkspaceMachineState {
  if (!initialAssessment) return INITIAL_WORKSPACE_STATE;
  return {
    ...INITIAL_WORKSPACE_STATE,
    status: initialAssessment.isCachedFallback ? 'cached_degraded' : 'assessed',
    assessment: initialAssessment,
    activeShape: initialAssessment.cpcb.m3Shape,
    previousShape: initialAssessment.cpcb.m3Shape,
    announcement: `${initialAssessment.city.name} air index is ${initialAssessment.cpcb.aqi}, ${initialAssessment.cpcb.label}.`,
  };
}

function buildGeolocatedCity(latitude: number, longitude: number): CityLocation {
  return {
    id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
    name: 'Detected Location',
    hindiName: 'आपका स्थान',
    state: 'India',
    latitude: Number(latitude.toFixed(4)),
    longitude: Number(longitude.toFixed(4)),
    landmarkKey: 'generic',
    isGeolocated: true,
  };
}

async function fetchCityAssessment(
  city: CityLocation,
  signal?: AbortSignal
): Promise<AirQualityAssessment> {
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

  const res = await fetch(`/api/air-quality?${params.toString()}`, {
    cache: 'no-store',
    signal,
  });
  const json = (await res.json()) as AirQualityAssessment & { error?: string };
  if (!res.ok) {
    throw new Error(json.error ?? 'Could not check air quality for this location.');
  }
  return json;
}

class AssistantClientError extends Error {
  readonly category: AssistantFailureCategory;
  readonly retryAfterSeconds?: number;

  constructor(
    category: AssistantFailureCategory,
    message: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.category = category;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfterHeader(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const parsed = Number.parseInt(headerValue, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

async function parseAssistantErrorResponse(
  res: Response,
  language: LanguageCode
): Promise<AssistantClientError> {
  const msgs = getMessages(language);
  const errJson = (await res.json().catch(() => ({}))) as {
    error?: string;
    category?: AssistantFailureCategory;
    retryAfterSeconds?: number;
  };
  const retryAfter = errJson.retryAfterSeconds ?? parseRetryAfterHeader(res.headers.get('Retry-After'));
  if (res.status === 429) {
    return new AssistantClientError(
      'rate_limited',
      msgs.companion.rateLimitedError(retryAfter),
      retryAfter
    );
  }
  if (res.status >= 500 || errJson.category === 'provider_error') {
    return new AssistantClientError(
      'provider_error',
      errJson.error ?? msgs.companion.providerError
    );
  }
  return new AssistantClientError(
    errJson.category ?? 'error',
    errJson.error ?? msgs.companion.providerError
  );
}

async function postAssistantQuery(params: {
  readonly question?: string;
  readonly audio?: VoiceAudioPayload;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly city: CityLocation;
  readonly observedAtLabel?: string;
  readonly sourceLabel?: string;
}): Promise<AssistantTurn> {
  const msgs = getMessages(params.language);
  const { observedAtLabel, sourceLabel, ...requestBody } = params;
  let res: Response;
  try {
    res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });
  } catch {
    throw new AssistantClientError('network_error', msgs.companion.networkError);
  }

  if (!res.ok) {
    throw await parseAssistantErrorResponse(res, params.language);
  }

  const payload = (await res.json()) as AssistantStructuredResponse;
  const questionLabel =
    payload.transcript?.trim() ||
    params.question?.trim() ||
    msgs.workspace.spokenQuestionFallback;

  return {
    id: `turn-${Date.now()}`,
    question: questionLabel,
    cityId: params.city.id,
    cityName: params.language === 'hi' ? params.city.hindiName : params.city.name,
    observedAtLabel,
    sourceLabel,
    response: payload,
    timestampLabel: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

type LoadCityTelemetryFn = (
  city: CityLocation,
  announceToast?: boolean,
  origin?: TelemetryOrigin
) => Promise<void>;

function isRequestSuperseded(
  requestSeq: number,
  cityRequestSeqRef: React.RefObject<number>,
  isMountedRef: React.RefObject<boolean>
): boolean {
  return !isMountedRef.current || requestSeq !== cityRequestSeqRef.current;
}

function restoreActiveOrFallback(
  assessmentRef: React.RefObject<AirQualityAssessment | null>,
  dispatchWorkspace: React.Dispatch<WorkspaceEvent>,
  loadCityTelemetry: LoadCityTelemetryFn
): void {
  if (assessmentRef.current) {
    dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: assessmentRef.current });
    return;
  }
  void loadCityTelemetry(resolveFallbackCity(), false, 'boot');
}

function mapGeoFailureToToast(
  err: unknown,
  language: LanguageCode,
  activeCityName?: string
): string {
  const msgs = getMessages(language);
  const kind = classifyGeolocationFailure(err);
  if (kind === 'unsupported') return msgs.workspace.gpsUnsupportedToast;
  if (kind === 'denied') {
    return activeCityName
      ? msgs.workspace.gpsDeniedKeepCityToast(activeCityName)
      : msgs.workspace.gpsDeniedToast;
  }
  return activeCityName
    ? msgs.workspace.gpsUnavailableKeepCityToast(activeCityName)
    : msgs.workspace.gpsUnavailableToast;
}

function shouldSkipSilentRedundantGeo(
  mode: 'manual' | 'silent',
  currentCity: CityLocation | undefined,
  detectedCity: CityLocation
): boolean {
  return Boolean(
    mode === 'silent' && currentCity?.isGeolocated && areSameApproxLocation(currentCity, detectedCity)
  );
}

interface IndiaGeolocationFlowParams {
  readonly mode: 'manual' | 'silent';
  readonly language: LanguageCode;
  readonly requestSeq: number;
  readonly cityRequestSeqRef: React.RefObject<number>;
  readonly isMountedRef: React.RefObject<boolean>;
  readonly assessmentRef: React.RefObject<AirQualityAssessment | null>;
  readonly dispatchWorkspace: React.Dispatch<WorkspaceEvent>;
  readonly loadCityTelemetry: LoadCityTelemetryFn;
  readonly onShowToast: (msg: string) => void;
}

async function runIndiaGeolocationFlow(params: IndiaGeolocationFlowParams): Promise<void> {
  const {
    mode,
    language,
    requestSeq,
    cityRequestSeqRef,
    isMountedRef,
    assessmentRef,
    dispatchWorkspace,
    loadCityTelemetry,
    onShowToast,
  } = params;

  if (mode === 'manual') {
    dispatchWorkspace({ type: 'START_GEOLOCATION' });
  }

  try {
    const coords = await requestPositionWithFallback();
    if (isRequestSuperseded(requestSeq, cityRequestSeqRef, isMountedRef)) return;

    if (!isWithinIndiaBounds(coords.latitude, coords.longitude)) {
      if (mode === 'manual') {
        onShowToast(getMessages(language).workspace.gpsOutsideIndiaToast);
        restoreActiveOrFallback(assessmentRef, dispatchWorkspace, loadCityTelemetry);
      }
      return;
    }

    const detectedCity = buildGeolocatedCity(coords.latitude, coords.longitude);
    if (shouldSkipSilentRedundantGeo(mode, assessmentRef.current?.city, detectedCity)) return;
    await loadCityTelemetry(detectedCity, mode === 'manual', 'gps');
  } catch (err) {
    if (isRequestSuperseded(requestSeq, cityRequestSeqRef, isMountedRef)) return;
    if (mode === 'manual') {
      const currentCity = assessmentRef.current?.city ?? resolveFallbackCity();
      const activeCityName = language === 'hi' ? currentCity.hindiName : currentCity.name;
      onShowToast(mapGeoFailureToToast(err, language, activeCityName));
      restoreActiveOrFallback(assessmentRef, dispatchWorkspace, loadCityTelemetry);
    }
  }
}

function persistAndAnnounceCity(params: {
  readonly origin: TelemetryOrigin;
  readonly announceToast: boolean;
  readonly nextAssessment: AirQualityAssessment;
  readonly languageRef: React.RefObject<LanguageCode>;
  readonly onShowToastRef: React.RefObject<(msg: string) => void>;
}): void {
  const { origin, announceToast, nextAssessment, languageRef, onShowToastRef } = params;
  if (origin === 'manual' || origin === 'gps') {
    savePersistedCityRecord(nextAssessment.city, origin);
  }
  if (!announceToast) return;
  const activeLanguage = languageRef.current;
  const localizedName =
    activeLanguage === 'hi' ? nextAssessment.city.hindiName : nextAssessment.city.name;
  onShowToastRef.current(getMessages(activeLanguage).workspace.telemetryUpdatedToast(localizedName));
}

async function executeCityTelemetryLoad(params: {
  readonly city: CityLocation;
  readonly announceToast: boolean;
  readonly origin: TelemetryOrigin;
  readonly controller: AbortController;
  readonly requestSeq: number;
  readonly cityRequestSeqRef: React.RefObject<number>;
  readonly isMountedRef: React.RefObject<boolean>;
  readonly assessmentRef: React.RefObject<AirQualityAssessment | null>;
  readonly languageRef: React.RefObject<LanguageCode>;
  readonly onShowToastRef: React.RefObject<(msg: string) => void>;
  readonly dispatchWorkspace: React.Dispatch<WorkspaceEvent>;
}): Promise<void> {
  const {
    city,
    announceToast,
    origin,
    controller,
    requestSeq,
    cityRequestSeqRef,
    isMountedRef,
    assessmentRef,
    languageRef,
    onShowToastRef,
    dispatchWorkspace,
  } = params;

  dispatchWorkspace({ type: 'START_FETCH', cityName: city.name });
  try {
    const nextAssessment = await fetchCityAssessment(city, controller.signal);
    if (controller.signal.aborted) return;
    if (isRequestSuperseded(requestSeq, cityRequestSeqRef, isMountedRef)) return;

    dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: nextAssessment });
    persistAndAnnounceCity({
      origin,
      announceToast,
      nextAssessment,
      languageRef,
      onShowToastRef,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    if (isRequestSuperseded(requestSeq, cityRequestSeqRef, isMountedRef)) return;

    const message =
      err instanceof Error ? err.message : 'Unable to check live air conditions right now.';
    const previousAssessment = assessmentRef.current;
    if (previousAssessment) {
      onShowToastRef.current(message);
      dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: previousAssessment });
      return;
    }
    dispatchWorkspace({ type: 'TELEMETRY_ERROR', message });
  }
}

function isDockedAssistantHidden(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const aside = document.querySelector('.workspace-assistant');
  if (aside) {
    return window.getComputedStyle(aside).display === 'none';
  }
  return window.innerWidth < 1392;
}

async function executeAssistantTurn(params: {
  readonly question?: string;
  readonly audio?: VoiceAudioPayload;
  readonly autoSpeakReply?: boolean;
  readonly stayOnCurrentView?: boolean;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly autoSpeakVoice: boolean;
  readonly assessmentRef: React.RefObject<AirQualityAssessment | null>;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly onShowToast?: (msg: string) => void;
  readonly dispatchAssistant: React.Dispatch<Parameters<typeof assistantReducer>[1]>;
}): Promise<AssistantTurn | null> {
  const currentAssessment = params.assessmentRef.current;
  if (!currentAssessment) return null;

  params.dispatchAssistant({ type: 'SUBMIT_QUESTION', isVoice: Boolean(params.audio) });
  if (!params.stayOnCurrentView && isDockedAssistantHidden()) {
    params.onSelectTab('companion');
  }

  try {
    const turn = await postAssistantQuery({
      question: params.question,
      audio: params.audio,
      profile: params.profile,
      language: params.language,
      city: currentAssessment.city,
      observedAtLabel: currentAssessment.updatedAtLabel,
      sourceLabel: currentAssessment.provenance?.provider ?? currentAssessment.dataSourceLabel,
    });
    params.dispatchAssistant({ type: 'RESPONSE_SUCCESS', turn });

    if (params.autoSpeakReply && params.autoSpeakVoice) {
      const msgs = getMessages(params.language);
      const notifyTtsFailure = () => params.onShowToast?.(msgs.companion.ttsUnsupportedNotice);
      const spokenText = [turn.response.answer, ...turn.response.quickActions]
        .filter((s) => s.trim().length > 0)
        .join('. ');
      const spoken = speakNowText(
        turn.id,
        spokenText,
        turn.response.detectedLanguageCode ?? params.language,
        notifyTtsFailure
      );
      if (!spoken) {
        notifyTtsFailure();
      }
    }
    return turn;
  } catch (err) {
    const msgs = getMessages(params.language);
    const category: AssistantFailureCategory =
      err instanceof AssistantClientError ? err.category : 'network_error';
    const retryAfterSeconds =
      err instanceof AssistantClientError ? err.retryAfterSeconds : undefined;
    params.dispatchAssistant({
      type: 'RESPONSE_ERROR',
      category,
      retryAfterSeconds,
      message: err instanceof Error ? err.message : msgs.companion.providerError,
    });
    return null;
  }
}

function attachAutoGeolocationWatcher(params: {
  readonly isMountedRef: React.RefObject<boolean>;
  readonly autoGpsStartedRef: React.RefObject<boolean>;
  readonly manualSelectionCountRef: React.RefObject<number>;
  readonly onRunSilentGeo: () => void;
}): () => void {
  const { isMountedRef, autoGpsStartedRef, manualSelectionCountRef, onRunSilentGeo } = params;
  let cleanedUp = false;
  let activeStatus: PermissionStatus | null = null;

  const triggerSilentGeo = () => {
    if (cleanedUp || autoGpsStartedRef.current || !isMountedRef.current) return;
    if (manualSelectionCountRef.current > 0) return;
    if (loadPersistedCityRecord()?.source === 'manual') return;
    autoGpsStartedRef.current = true;
    onRunSilentGeo();
  };

  const onPermissionChange = () => {
    if (activeStatus?.state === 'granted') {
      triggerSilentGeo();
    }
  };

  void queryGeolocationPermissionStatus().then((status) => {
    if (cleanedUp || !isMountedRef.current || !status) return;
    activeStatus = status;
    if (status.state === 'granted') {
      triggerSilentGeo();
    }
    status.addEventListener('change', onPermissionChange);
  });

  return () => {
    cleanedUp = true;
    activeStatus?.removeEventListener('change', onPermissionChange);
  };
}

interface WorkspaceRuntimeRefs {
  readonly telemetryAbortRef: React.RefObject<AbortController | null>;
  readonly cityRequestSeqRef: React.RefObject<number>;
  readonly manualSelectionCountRef: React.RefObject<number>;
  readonly isMountedRef: React.RefObject<boolean>;
  readonly autoGpsStartedRef: React.RefObject<boolean>;
  readonly assessmentRef: React.RefObject<AirQualityAssessment | null>;
  readonly languageRef: React.RefObject<LanguageCode>;
  readonly onShowToastRef: React.RefObject<(msg: string) => void>;
}

function dispatchGeolocationRun(params: {
  readonly mode: 'manual' | 'silent';
  readonly refs: WorkspaceRuntimeRefs;
  readonly dispatchWorkspace: React.Dispatch<WorkspaceEvent>;
  readonly loadCityTelemetry: LoadCityTelemetryFn;
}): void {
  const { mode, refs, dispatchWorkspace, loadCityTelemetry } = params;
  if (mode === 'manual') {
    refs.manualSelectionCountRef.current += 1;
  }
  const requestSeq = refs.cityRequestSeqRef.current + 1;
  refs.cityRequestSeqRef.current = requestSeq;

  void runIndiaGeolocationFlow({
    mode,
    language: refs.languageRef.current,
    requestSeq,
    cityRequestSeqRef: refs.cityRequestSeqRef,
    isMountedRef: refs.isMountedRef,
    assessmentRef: refs.assessmentRef,
    dispatchWorkspace,
    loadCityTelemetry,
    onShowToast: refs.onShowToastRef.current,
  });
}

function bootstrapWorkspaceMount(params: {
  readonly ssrAssessment: AirQualityAssessment | null;
  readonly refs: WorkspaceRuntimeRefs;
  readonly dispatchWorkspace: React.Dispatch<WorkspaceEvent>;
  readonly loadCityTelemetry: LoadCityTelemetryFn;
}): () => void {
  const { ssrAssessment, refs, dispatchWorkspace, loadCityTelemetry } = params;
  refs.isMountedRef.current = true;

  const persisted = loadPersistedCityRecord();
  if (!ssrAssessment) {
    void loadCityTelemetry(persisted?.city ?? DEFAULT_CITY, false, persisted ? 'restore' : 'boot');
  } else if (persisted && persisted.city.id !== ssrAssessment.city.id) {
    void loadCityTelemetry(persisted.city, false, 'restore');
  }

  let cleanupWatcher = () => {};
  if (persisted?.source !== 'manual') {
    cleanupWatcher = attachAutoGeolocationWatcher({
      isMountedRef: refs.isMountedRef,
      autoGpsStartedRef: refs.autoGpsStartedRef,
      manualSelectionCountRef: refs.manualSelectionCountRef,
      onRunSilentGeo: () =>
        dispatchGeolocationRun({ mode: 'silent', refs, dispatchWorkspace, loadCityTelemetry }),
    });
  }

  return () => {
    refs.isMountedRef.current = false;
    refs.autoGpsStartedRef.current = false;
    refs.telemetryAbortRef.current?.abort();
    cleanupWatcher();
  };
}

/**
 * Manages India air-quality telemetry fetching, GPS geolocation checks, debounced
 * city search, and grounded Gemini text/voice assistant turns.
 */
export function useAirQualityWorkspace({
  initialAssessment,
  profile,
  language,
  autoSpeakVoice,
  onSelectTab,
  onShowToast,
}: UseAirQualityWorkspaceOptions) {
  const [workspace, dispatchWorkspace] = useReducer(
    workspaceReducer,
    initialAssessment,
    buildInitialWorkspaceState
  );
  const [assistant, dispatchAssistant] = useReducer(
    assistantReducer,
    INITIAL_ASSISTANT_STATE
  );
  const { cityQuery, setCityQuery, searchingCities, visibleSearchResults } = useCitySearch();

  const assessmentRef = useRef<AirQualityAssessment | null>(workspace.assessment);
  const languageRef = useRef(language);
  const onShowToastRef = useRef(onShowToast);
  useEffect(() => {
    assessmentRef.current = workspace.assessment;
    languageRef.current = language;
    onShowToastRef.current = onShowToast;
  }, [workspace.assessment, language, onShowToast]);

  const initialAssessmentRef = useRef(initialAssessment);
  const telemetryAbortRef = useRef<AbortController | null>(null);
  const cityRequestSeqRef = useRef(0);
  const manualSelectionCountRef = useRef(0);
  const isMountedRef = useRef(true);
  const autoGpsStartedRef = useRef(false);

  const loadCityTelemetry = useCallback<LoadCityTelemetryFn>(
    (city, announceToast = false, origin = 'manual') => {
      if (origin === 'manual') {
        manualSelectionCountRef.current += 1;
      }
      const requestSeq = cityRequestSeqRef.current + 1;
      cityRequestSeqRef.current = requestSeq;

      telemetryAbortRef.current?.abort();
      const controller = new AbortController();
      telemetryAbortRef.current = controller;

      return executeCityTelemetryLoad({
        city,
        announceToast,
        origin,
        controller,
        requestSeq,
        cityRequestSeqRef,
        isMountedRef,
        assessmentRef,
        languageRef,
        onShowToastRef,
        dispatchWorkspace,
      });
    },
    []
  );

  useEffect(
    () =>
      bootstrapWorkspaceMount({
        ssrAssessment: initialAssessmentRef.current,
        refs: {
          telemetryAbortRef,
          cityRequestSeqRef,
          manualSelectionCountRef,
          isMountedRef,
          autoGpsStartedRef,
          assessmentRef,
          languageRef,
          onShowToastRef,
        },
        dispatchWorkspace,
        loadCityTelemetry,
      }),
    [loadCityTelemetry]
  );

  const handleLocateMe = useCallback(() => {
    dispatchGeolocationRun({
      mode: 'manual',
      refs: {
        telemetryAbortRef,
        cityRequestSeqRef,
        manualSelectionCountRef,
        isMountedRef,
        autoGpsStartedRef,
        assessmentRef,
        languageRef,
        onShowToastRef,
      },
      dispatchWorkspace,
      loadCityTelemetry,
    });
  }, [loadCityTelemetry]);

  const executeAssistantQuery = useCallback(
    (params: {
      readonly question?: string;
      readonly audio?: VoiceAudioPayload;
      readonly autoSpeakReply?: boolean;
      readonly stayOnCurrentView?: boolean;
    }): Promise<AssistantTurn | null> =>
      executeAssistantTurn({
        ...params,
        profile,
        language,
        autoSpeakVoice,
        assessmentRef,
        onSelectTab,
        onShowToast: onShowToastRef.current,
        dispatchAssistant,
      }),
    [autoSpeakVoice, language, onSelectTab, profile]
  );

  return {
    workspace,
    dispatchWorkspace,
    assistant,
    dispatchAssistant,
    cityQuery,
    setCityQuery,
    searchingCities,
    visibleSearchResults,
    loadCityTelemetry,
    handleLocateMe,
    executeAssistantQuery,
  };
}
