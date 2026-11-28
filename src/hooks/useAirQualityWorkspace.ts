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
  INITIAL_ASSISTANT_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  workspaceReducer,
  type AssistantTurn,
  type NavTab,
  type WorkspaceEvent,
  type WorkspaceMachineState,
} from '@/machines/appStateMachine';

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

async function postAssistantQuery(params: {
  readonly question?: string;
  readonly audio?: VoiceAudioPayload;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly assessment: AirQualityAssessment;
}): Promise<AssistantTurn> {
  const res = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error ?? 'Could not get a response right now. Please try again.');
  }

  const payload = (await res.json()) as AssistantStructuredResponse;
  const msgs = getMessages(params.language);
  const questionLabel =
    payload.transcript?.trim() ||
    params.question?.trim() ||
    msgs.workspace.spokenQuestionFallback;

  return {
    id: `turn-${Date.now()}`,
    question: questionLabel,
    response: payload,
    timestampLabel: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function requestIndiaGeolocation(params: {
  readonly language: LanguageCode;
  readonly assessmentRef: React.RefObject<AirQualityAssessment | null>;
  readonly dispatchWorkspace: React.Dispatch<WorkspaceEvent>;
  readonly loadCityTelemetry: (city: CityLocation, announce?: boolean) => Promise<void>;
  readonly onShowToast: (msg: string) => void;
}): void {
  const { language, assessmentRef, dispatchWorkspace, loadCityTelemetry, onShowToast } = params;
  const msgs = getMessages(language);

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onShowToast(msgs.workspace.gpsUnsupportedToast);
    return;
  }

  dispatchWorkspace({ type: 'START_GEOLOCATION' });
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (!isWithinIndiaBounds(pos.coords.latitude, pos.coords.longitude)) {
        onShowToast(msgs.workspace.gpsOutsideIndiaToast);
        if (assessmentRef.current) {
          dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: assessmentRef.current });
        } else {
          void loadCityTelemetry(DEFAULT_CITY);
        }
        return;
      }
      void loadCityTelemetry(buildGeolocatedCity(pos.coords.latitude, pos.coords.longitude), true);
    },
    (geoErr) => {
      onShowToast(
        geoErr.code === 1 ? msgs.workspace.gpsDeniedToast : msgs.workspace.gpsUnavailableToast
      );
      void loadCityTelemetry(DEFAULT_CITY);
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
  );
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
  const msgs = getMessages(language);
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
  useEffect(() => {
    assessmentRef.current = workspace.assessment;
  }, [workspace.assessment]);

  const initialBootHandledRef = useRef(Boolean(initialAssessment));
  const telemetryAbortRef = useRef<AbortController | null>(null);

  const loadCityTelemetry = useCallback(
    async (city: CityLocation, announceToast = false) => {
      telemetryAbortRef.current?.abort();
      const controller = new AbortController();
      telemetryAbortRef.current = controller;

      dispatchWorkspace({ type: 'START_FETCH', cityName: city.name });
      try {
        const nextAssessment = await fetchCityAssessment(city, controller.signal);
        if (controller.signal.aborted) return;

        dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: nextAssessment });
        if (announceToast) {
          const localizedName =
            language === 'hi' ? nextAssessment.city.hindiName : nextAssessment.city.name;
          onShowToast(msgs.workspace.telemetryUpdatedToast(localizedName));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error ? err.message : 'Unable to check live air conditions right now.';
        const previousAssessment = assessmentRef.current;
        if (previousAssessment) {
          onShowToast(message);
          dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: previousAssessment });
        } else {
          dispatchWorkspace({ type: 'TELEMETRY_ERROR', message });
        }
      }
    },
    [language, msgs.workspace, onShowToast]
  );

  useEffect(() => {
    if (!initialBootHandledRef.current) {
      initialBootHandledRef.current = true;
      void loadCityTelemetry(DEFAULT_CITY);
    }
  }, [loadCityTelemetry]);

  const handleLocateMe = useCallback(() => {
    requestIndiaGeolocation({
      language,
      assessmentRef,
      dispatchWorkspace,
      loadCityTelemetry,
      onShowToast,
    });
  }, [language, loadCityTelemetry, onShowToast]);

  const executeAssistantQuery = useCallback(
    async (params: {
      readonly question?: string;
      readonly audio?: VoiceAudioPayload;
      readonly autoSpeakReply?: boolean;
      readonly stayOnCurrentView?: boolean;
    }): Promise<AssistantTurn | null> => {
      const currentAssessment = assessmentRef.current;
      if (!currentAssessment) return null;

      dispatchAssistant({ type: 'SUBMIT_QUESTION', isVoice: Boolean(params.audio) });
      if (!params.stayOnCurrentView && typeof window !== 'undefined' && window.innerWidth < 1280) {
        onSelectTab('companion');
      }

      try {
        const turn = await postAssistantQuery({
          question: params.question,
          audio: params.audio,
          profile,
          language,
          assessment: currentAssessment,
        });
        dispatchAssistant({ type: 'RESPONSE_SUCCESS', turn });

        if (params.autoSpeakReply && autoSpeakVoice) {
          speakNowText(
            turn.id,
            `${turn.response.answer}. ${turn.response.quickActions.join('. ')}`,
            turn.response.detectedLanguageCode ?? language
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
    },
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
