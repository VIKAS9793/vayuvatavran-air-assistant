'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  CityLocation,
  HouseholdProfileId,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import { DEFAULT_CITY, isWithinIndiaBounds } from '@/data/indianCities';
import { speakNowText } from '@/utils/shareAndTts';
import {
  INITIAL_ASSISTANT_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  workspaceReducer,
  type AssistantTurn,
  type NavTab,
} from '@/machines/appStateMachine';

interface UseAirQualityWorkspaceOptions {
  readonly initialAssessment: AirQualityAssessment | null;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly autoSpeakVoice: boolean;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly onShowToast: (message: string) => void;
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

  const [cityQuery, setCityQuery] = useState('');
  const [citySearchResults, setCitySearchResults] = useState<readonly CityLocation[]>([]);
  const [searchingCities, setSearchingCities] = useState(false);

  const assessmentRef = useRef<AirQualityAssessment | null>(workspace.assessment);
  useEffect(() => {
    assessmentRef.current = workspace.assessment;
  }, [workspace.assessment]);

  const initialBootHandledRef = useRef(Boolean(initialAssessment));

  const loadCityTelemetry = useCallback(
    async (city: CityLocation, announceToast = false) => {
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
          onShowToast(
            language === 'hi'
              ? `${json.city.hindiName} की ताजा हवा स्थिति अपडेट हुई`
              : `Updated air check for ${json.city.name}`
          );
        }
      } catch (err) {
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
    [language, onShowToast]
  );

  useEffect(() => {
    if (!initialBootHandledRef.current) {
      initialBootHandledRef.current = true;
      void loadCityTelemetry(DEFAULT_CITY);
    }
  }, [loadCityTelemetry]);

  useEffect(() => {
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      return;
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

  const handleLocateMe = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onShowToast('GPS is not supported in this browser. Pick any Indian city.');
      return;
    }

    dispatchWorkspace({ type: 'START_GEOLOCATION' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!isWithinIndiaBounds(pos.coords.latitude, pos.coords.longitude)) {
          onShowToast(
            language === 'hi'
              ? 'आपका GPS स्थान भारत से बाहर है। अभी यह सेवा केवल भारत के शहरों के लिए उपलब्ध है।'
              : 'Your GPS location is outside India. VayuVatavran currently supports India only.'
          );
          const previousAssessment = assessmentRef.current;
          if (previousAssessment) {
            dispatchWorkspace({ type: 'TELEMETRY_SUCCESS', assessment: previousAssessment });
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
            ? language === 'hi'
              ? 'लोकेशन अनुमति बंद है, मुंबई दिखाया जा रहा है'
              : 'Location permission declined, showing Mumbai'
            : language === 'hi'
            ? 'डिवाइस GPS उपलब्ध नहीं है, मुंबई दिखाया जा रहा है'
            : 'Device GPS unavailable, showing Mumbai';
        onShowToast(msg);
        void loadCityTelemetry(DEFAULT_CITY);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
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

      const isVoice = Boolean(params.audio);
      dispatchAssistant({ type: 'SUBMIT_QUESTION', isVoice });

      if (!params.stayOnCurrentView && typeof window !== 'undefined' && window.innerWidth < 1280) {
        onSelectTab('companion');
      }

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: params.question,
            audio: params.audio,
            profile,
            language,
            assessment: currentAssessment,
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
          (language === 'hi' ? 'आवाज़ से पूछा गया सवाल' : 'Spoken voice question');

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

        if (params.autoSpeakReply && autoSpeakVoice) {
          speakNowText(
            turn.id,
            `${payload.answer}. ${payload.quickActions.join('. ')}`,
            payload.detectedLanguageCode ?? language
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
    visibleSearchResults: cityQuery.trim().length >= 2 ? citySearchResults : [],
    loadCityTelemetry,
    handleLocateMe,
    executeAssistantQuery,
  };
}
