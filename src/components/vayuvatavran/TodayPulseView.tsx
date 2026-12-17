'use client';

import React, { useRef } from 'react';
import type {
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
} from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { getMessages } from '@/i18n/messages';
import { buildPersonalizedTriage, calculateHouseholdImpact } from '@/utils/impactMath';
import { HOUSEHOLD_PROFILES, getQuickFamilyPrompts } from '@/data/familyGuidanceContent';
import { ButtonGroup, type ButtonGroupOption } from '@/components/m3e/ButtonGroup';
import { TonalCard } from '@/components/m3e/TonalCard';
import { PromptChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { HeroAtmosphereCanvas } from '@/components/vayuvatavran/HeroAtmosphereCanvas';
import { DiurnalCleanWindow } from '@/components/vayuvatavran/DiurnalCleanWindow';
import { TriageStepGrid } from '@/components/vayuvatavran/TriageStepGrid';
import { HouseholdImpactSummary } from '@/components/vayuvatavran/HouseholdImpactSummary';

interface TodayPulseViewProps {
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly profile: HouseholdProfileId;
  readonly onChangeProfile: (p: HouseholdProfileId) => void;
  readonly language: LanguageCode;
  readonly completedActionsCount: number;
  readonly sharedCommuteTrips: number;
  readonly onRefreshTelemetry?: () => void;
  readonly onAskPrompt: (prompt: string) => void;
  readonly onOpenWhySheet: () => void;
  readonly onOpenVoiceSheet: () => void;
  readonly onNavigateIndoor: () => void;
  readonly onOpenCompanion: () => void;
  readonly onCopyAdvisory: () => void;
  readonly whatsAppHref: string;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
}

function getPrimaryActionTitle(
  firstStep: ReturnType<typeof buildPersonalizedTriage>[number] | undefined,
  language: LanguageCode
): string | undefined {
  if (!firstStep) return undefined;
  return language === 'hi' ? firstStep.hindiTitle : firstStep.title;
}

/**
 * Action-first Today dashboard prioritizing current AQI verdict, primary recommended action,
 * household profile selector, 3 supporting precautions, cleaner-air window, and Ask Vayu starters.
 */
export function TodayPulseView({
  assessment,
  activeShape,
  isLoading,
  profile,
  onChangeProfile,
  language,
  completedActionsCount,
  sharedCommuteTrips,
  onRefreshTelemetry,
  onAskPrompt,
  onOpenWhySheet,
  onOpenVoiceSheet,
  onNavigateIndoor,
  onOpenCompanion,
  onCopyAdvisory,
  whatsAppHref,
  introVideoId,
  onOpenVideoGuide,
}: TodayPulseViewProps): React.ReactElement {
  const msgs = getMessages(language);
  const windowRef = useRef<HTMLDivElement>(null);

  const profileOptions: readonly ButtonGroupOption<HouseholdProfileId>[] = HOUSEHOLD_PROFILES.map(
    (item) => ({
      id: item.id,
      label: language === 'hi' ? item.hiLabel : item.enLabel,
      icon: <M3Icon name={item.iconName} filled={profile === item.id} size={18} />,
    })
  );

  const triage = assessment ? buildPersonalizedTriage(assessment, profile) : [];
  const primaryActionTitle = getPrimaryActionTitle(triage[0], language);
  const routineCount = Math.min(4, completedActionsCount);
  const impact = assessment
    ? calculateHouseholdImpact(assessment, profile, routineCount, sharedCommuteTrips)
    : null;

  const quickPrompts = getQuickFamilyPrompts(language, 'home');

  return (
    <div className="space-y-6">
      <HeroAtmosphereCanvas
        assessment={assessment}
        activeShape={activeShape}
        isLoading={isLoading}
        language={language}
        primaryActionTitle={primaryActionTitle}
        onRefreshTelemetry={onRefreshTelemetry}
        onOpenWhySheet={onOpenWhySheet}
        onOpenVoiceSheet={onOpenVoiceSheet}
        onJumpToWindow={() => {
          const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          windowRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }}
        onOpenCompanion={onOpenCompanion}
        onCopyAdvisory={onCopyAdvisory}
        whatsAppHref={whatsAppHref}
        introVideoId={introVideoId}
        onOpenVideoGuide={onOpenVideoGuide}
      />

      <section aria-label={msgs.today.planningGroupAria} className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="m3e-card-heading">{msgs.today.planningTitle}</h2>
          <span className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
            {msgs.today.liveUpdatesHint}
          </span>
        </div>
        <ButtonGroup
          ariaLabel={msgs.today.planningGroupAria}
          options={profileOptions}
          value={profile}
          onChange={onChangeProfile}
        />
      </section>

      {assessment && impact ? (
        <div className="m3e-today-layout">
          <TriageStepGrid
            triage={triage}
            language={language}
            onAskPrompt={onAskPrompt}
            onNavigateIndoor={onNavigateIndoor}
          />
          <HouseholdImpactSummary
            assessment={assessment}
            impact={impact}
            language={language}
          />
        </div>
      ) : null}

      {assessment ? (
        <div ref={windowRef}>
          <DiurnalCleanWindow key={assessment.city.id} assessment={assessment} language={language} />
        </div>
      ) : null}

      <TonalCard tone="surface-low" className="m3e-inline-ask-card !p-5 sm:!p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <M3Icon name="auto_awesome" filled size={20} className="text-[var(--md-sys-color-primary)]" />
            <span>{msgs.today.quickStartersTitle}</span>
          </div>
          <button
            type="button"
            onClick={onOpenCompanion}
            className="min-h-[40px] px-2 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:underline cursor-pointer"
          >
            {msgs.today.openFullAssistant}
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {quickPrompts.map((prompt) => (
            <PromptChip key={prompt} label={prompt} onClick={() => onAskPrompt(prompt)} />
          ))}
        </div>
      </TonalCard>
    </div>
  );
}
