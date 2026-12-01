'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { LoadingIndicator } from '@/components/m3e/MorphingShape';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';
import { HeroHeaderActions } from '@/components/vayuvatavran/HeroHeaderActions';
import { HeroScorePanel } from '@/components/vayuvatavran/HeroScorePanel';

interface HeroAtmosphereCanvasProps {
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly language: LanguageCode;
  readonly primaryActionTitle?: string;
  readonly onRefreshTelemetry?: () => void;
  readonly onOpenWhySheet: () => void;
  readonly onOpenVoiceSheet: () => void;
  readonly onJumpToWindow: () => void;
  readonly onOpenCompanion: () => void;
  readonly onCopyAdvisory: () => void;
  readonly whatsAppHref: string;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
}

/**
 * Primary Material 3 Expressive atmospheric hero canvas uniting morphing CPCB score verdict,
 * provenance disclosure, primary protective action, and quick narration/voice CTAs.
 */
export function HeroAtmosphereCanvas({
  assessment,
  activeShape,
  isLoading,
  language,
  primaryActionTitle,
  onRefreshTelemetry,
  onOpenWhySheet,
  onOpenVoiceSheet,
  onJumpToWindow,
  onOpenCompanion,
  onCopyAdvisory,
  whatsAppHref,
  introVideoId,
  onOpenVideoGuide,
}: HeroAtmosphereCanvasProps): React.ReactElement {
  const msgs = getMessages(language);

  if (isLoading && !assessment) {
    return (
      <section className="rounded-[34px] p-8 sm:p-10 bg-[var(--md-sys-color-surface-container)] min-h-[300px] flex flex-col items-center justify-center text-center gap-5">
        <LoadingIndicator
          size={64}
          label={language === 'hi' ? 'स्थानीय वायु गुणवत्ता जांची जा रही है' : 'Checking local air quality'}
        />
        <div>
          <h1 className="m3e-page-heading">{msgs.hero.loadingHeading}</h1>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)] mt-2">
            {msgs.hero.loadingSub}
          </p>
        </div>
      </section>
    );
  }

  if (!assessment) {
    return <div />;
  }

  return (
    <section
      aria-label={language === 'hi' ? 'वर्तमान वायु गुणवत्ता सारांश' : 'Current air quality summary'}
      className="relative overflow-hidden rounded-[34px] p-5 sm:p-7 lg:p-8 bg-[var(--aqi-container)] text-[var(--aqi-on-container)] m3e-effects-transition shadow-sm space-y-5"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 opacity-25">
        <CitySkylineIllustration landmarkKey={assessment.city.landmarkKey} height={150} />
      </div>

      <HeroScorePanel
        assessment={assessment}
        activeShape={activeShape}
        isLoading={isLoading}
        language={language}
        onRefresh={onRefreshTelemetry}
        onOpenWhySheet={onOpenWhySheet}
      />

      <HeroHeaderActions
        assessment={assessment}
        language={language}
        primaryActionTitle={primaryActionTitle}
        whatsAppHref={whatsAppHref}
        introVideoId={introVideoId}
        onCopyAdvisory={onCopyAdvisory}
        onJumpToWindow={onJumpToWindow}
        onOpenCompanion={onOpenCompanion}
        onOpenVoiceSheet={onOpenVoiceSheet}
        onOpenWhySheet={onOpenWhySheet}
        onOpenVideoGuide={onOpenVideoGuide}
      />
    </section>
  );
}
