'use client';

import React from 'react';
import type {
  AirQualityAssessment,
  CityLocation,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import type { ActiveSheet, AssistantTurn } from '@/machines/appStateMachine';
import { CitySelectorSheet } from '@/components/vayuvatavran/CitySelectorSheet';
import { PollutantBreakdownSheet } from '@/components/vayuvatavran/PollutantBreakdownSheet';
import { IntroVideoSheet } from '@/components/vayuvatavran/IntroVideoSheet';
import { VoiceQuerySheet } from '@/components/vayuvatavran/VoiceQuerySheet';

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
  readonly videoId: string;
  readonly autoSpeakVoice: boolean;
  readonly onToggleAutoSpeak: () => void;
  readonly onSubmitAudio: (audio: VoiceAudioPayload) => Promise<AssistantTurn | null>;
  readonly onSubmitSuggestedText: (question: string) => Promise<AssistantTurn | null>;
}

/**
 * Isolated modal sheet stack hosting city search, pollutant breakdown, walkthrough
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
  videoId,
  autoSpeakVoice,
  onToggleAutoSpeak,
  onSubmitAudio,
  onSubmitSuggestedText,
}: WorkspaceModalStackProps): React.ReactElement {
  return (
    <>
      <CitySelectorSheet
        open={activeSheet === 'city'}
        onClose={onCloseSheet}
        language={language}
        activeCity={activeCity}
        cityQuery={cityQuery}
        onCityQueryChange={onCityQueryChange}
        searchingCities={searchingCities}
        searchResults={searchResults}
        onSelectCity={onSelectCity}
      />

      <PollutantBreakdownSheet
        open={activeSheet === 'why'}
        onClose={onCloseSheet}
        assessment={assessment}
        language={language}
      />

      <IntroVideoSheet
        open={activeSheet === 'video'}
        onClose={onCloseSheet}
        videoId={videoId}
        language={language}
      />

      <VoiceQuerySheet
        open={activeSheet === 'voice'}
        onClose={onCloseSheet}
        assessment={assessment}
        language={language}
        autoSpeak={autoSpeakVoice}
        onToggleAutoSpeak={onToggleAutoSpeak}
        onSubmitAudio={onSubmitAudio}
        onSubmitSuggestedText={onSubmitSuggestedText}
      />
    </>
  );
}
