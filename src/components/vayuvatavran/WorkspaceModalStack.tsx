'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type {
  AirQualityAssessment,
  CityLocation,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import type { ActiveSheet, AssistantTurn } from '@/machines/appStateMachine';

const CitySelectorSheet = dynamic(
  () => import('@/components/vayuvatavran/CitySelectorSheet').then((m) => m.CitySelectorSheet),
  { loading: () => null }
);
const PollutantBreakdownSheet = dynamic(
  () =>
    import('@/components/vayuvatavran/PollutantBreakdownSheet').then(
      (m) => m.PollutantBreakdownSheet
    ),
  { loading: () => null }
);
const IntroVideoSheet = dynamic(
  () => import('@/components/vayuvatavran/IntroVideoSheet').then((m) => m.IntroVideoSheet),
  { loading: () => null }
);
const VoiceQuerySheet = dynamic(
  () => import('@/components/vayuvatavran/VoiceQuerySheet').then((m) => m.VoiceQuerySheet),
  { loading: () => null }
);

interface WorkspaceModalStackProps {
  readonly activeSheet: ActiveSheet;
  readonly onCloseSheet: () => void;
  readonly language: LanguageCode;
  readonly activeCity: CityLocation;
  readonly assessment: AirQualityAssessment | null;
  readonly cityQuery: string;
  readonly onCityQueryChange: (q: string) => void;
  readonly searchingCities: boolean;
  readonly searchResults: readonly CityLocation[];
  readonly onSelectCity: (city: CityLocation) => void;
  readonly onRefreshTelemetry?: () => void;
  readonly videoId: string;
  readonly autoSpeakVoice: boolean;
  readonly onToggleAutoSpeak: () => void;
  readonly onSubmitAudio: (audio: VoiceAudioPayload) => Promise<AssistantTurn | null>;
  readonly onSubmitSuggestedText: (question: string) => Promise<AssistantTurn | null>;
}

/**
 * Dynamically loaded modal sheet stack hosting city search, pollutant breakdown,
 * demo video, and voice query overlays.
 */
export function WorkspaceModalStack({
  activeSheet,
  onCloseSheet,
  language,
  activeCity,
  assessment,
  cityQuery,
  onCityQueryChange,
  searchingCities,
  searchResults,
  onSelectCity,
  onRefreshTelemetry,
  videoId,
  autoSpeakVoice,
  onToggleAutoSpeak,
  onSubmitAudio,
  onSubmitSuggestedText,
}: WorkspaceModalStackProps): React.ReactElement {
  return (
    <>
      {activeSheet === 'city' ? (
        <CitySelectorSheet
          open
          onClose={onCloseSheet}
          language={language}
          activeCity={activeCity}
          cityQuery={cityQuery}
          onCityQueryChange={onCityQueryChange}
          searchingCities={searchingCities}
          searchResults={searchResults}
          onSelectCity={onSelectCity}
        />
      ) : null}

      {activeSheet === 'why' ? (
        <PollutantBreakdownSheet
          open
          onClose={onCloseSheet}
          assessment={assessment}
          language={language}
          onRefresh={onRefreshTelemetry}
        />
      ) : null}

      {activeSheet === 'video' ? (
        <IntroVideoSheet
          open
          onClose={onCloseSheet}
          videoId={videoId}
          language={language}
        />
      ) : null}

      {activeSheet === 'voice' ? (
        <VoiceQuerySheet
          open
          onClose={onCloseSheet}
          assessment={assessment}
          language={language}
          autoSpeak={autoSpeakVoice}
          onToggleAutoSpeak={onToggleAutoSpeak}
          onSubmitAudio={onSubmitAudio}
          onSubmitSuggestedText={onSubmitSuggestedText}
        />
      ) : null}
    </>
  );
}
