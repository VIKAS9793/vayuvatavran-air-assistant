'use client';

import React, { useRef } from 'react';
import type {
  ActionTriageItem,
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
} from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { buildPersonalizedTriage, calculateHouseholdImpact } from '@/utils/impactMath';
import { ButtonGroup, type ButtonGroupOption } from '@/components/m3e/ButtonGroup';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { PromptChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { HeroAtmosphereCanvas } from '@/components/vayuvatavran/HeroAtmosphereCanvas';
import { DiurnalCleanWindow } from '@/components/vayuvatavran/DiurnalCleanWindow';
import { useSpeechReader } from '@/utils/shareAndTts';

interface TodayPulseViewProps {
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly profile: HouseholdProfileId;
  readonly onChangeProfile: (p: HouseholdProfileId) => void;
  readonly language: LanguageCode;
  readonly completedActionsCount: number;
  readonly sharedCommuteTrips: number;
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

function renderTriageIcon(cat: ActionTriageItem['category']): React.ReactElement {
  switch (cat) {
    case 'outdoor':
      return <M3Icon name="directions_walk" filled size={24} />;
    case 'commute':
      return <M3Icon name="directions_transit" filled size={24} />;
    case 'home':
      return <M3Icon name="home" filled size={24} />;
  }
}

export function TodayPulseView({
  assessment,
  activeShape,
  isLoading,
  profile,
  onChangeProfile,
  language,
  completedActionsCount,
  sharedCommuteTrips,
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
  const isHi = language === 'hi';
  const windowRef = useRef<HTMLDivElement>(null);
  const tts = useSpeechReader();

  const jumpToWindow = () => {
    windowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const profileOptions: readonly ButtonGroupOption<HouseholdProfileId>[] = isHi
    ? [
        { id: 'general', label: 'सामान्य परिवार', icon: <M3Icon name="groups" filled={profile === 'general'} size={18} /> },
        { id: 'kids', label: 'बच्चे व शिशु', icon: <M3Icon name="child_care" filled={profile === 'kids'} size={18} /> },
        { id: 'asthma', label: 'अस्थमा / संवेदनशील', icon: <M3Icon name="pulmonology" filled={profile === 'asthma'} size={18} /> },
        { id: 'elderly', label: 'बुजुर्ग देखभाल', icon: <M3Icon name="elderly" filled={profile === 'elderly'} size={18} /> },
        { id: 'commuter', label: 'दैनिक यात्री', icon: <M3Icon name="directions_transit" filled={profile === 'commuter'} size={18} /> },
      ]
    : [
        { id: 'general', label: 'General Family', icon: <M3Icon name="groups" filled={profile === 'general'} size={18} /> },
        { id: 'kids', label: 'Kids & Infants', icon: <M3Icon name="child_care" filled={profile === 'kids'} size={18} /> },
        { id: 'asthma', label: 'Asthma / Sensitive', icon: <M3Icon name="pulmonology" filled={profile === 'asthma'} size={18} /> },
        { id: 'elderly', label: 'Elderly Care', icon: <M3Icon name="elderly" filled={profile === 'elderly'} size={18} /> },
        { id: 'commuter', label: 'Daily Commuter', icon: <M3Icon name="directions_transit" filled={profile === 'commuter'} size={18} /> },
      ];

  const triage = assessment ? buildPersonalizedTriage(assessment, profile) : [];
  const impact = assessment
    ? calculateHouseholdImpact(
        assessment,
        profile,
        Math.max(1, completedActionsCount),
        Math.max(1, sharedCommuteTrips)
      )
    : null;

  const quickPrompts = isHi
    ? [
        'क्या आज मेरा बच्चा बाहर खेल सकता है?',
        'आज ऑफिस जाने की योजना कैसे बनाऊं?',
        'अभी घर की हवा साफ करने के लिए क्या करूं?',
        'मेरे परिवार के लिए आज की दिनचर्या बनाएं',
      ]
    : [
        'Can my child play outside today?',
        'How should I plan my commute?',
        'What can I do at home right now?',
        'Create a simple daily plan for my family',
      ];

  return (
    <div className="space-y-6">
      <HeroAtmosphereCanvas
        assessment={assessment}
        activeShape={activeShape}
        isLoading={isLoading}
        language={language}
        onOpenWhySheet={onOpenWhySheet}
        onOpenVoiceSheet={onOpenVoiceSheet}
        onJumpToWindow={jumpToWindow}
        onOpenCompanion={onOpenCompanion}
        onCopyAdvisory={onCopyAdvisory}
        whatsAppHref={whatsAppHref}
        introVideoId={introVideoId}
        onOpenVideoGuide={onOpenVideoGuide}
      />

      {/* Household Personalization Selector */}
      <section aria-label="Who is in your household" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="m3e-card-heading">
            {isHi ? 'आप किसके लिए देख रहे हैं?' : 'Who are you planning for today?'}
          </h2>
          <span className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
            {isHi ? 'तुरंत अपडेट' : 'Updates tips live'}
          </span>
        </div>
        <ButtonGroup
          ariaLabel="Household needs"
          options={profileOptions}
          value={profile}
          onChange={onChangeProfile}
        />
      </section>

      {/* Big Visual 24-Hour Air Forecast */}
      {assessment ? (
        <div ref={windowRef}>
          <DiurnalCleanWindow assessment={assessment} language={language} />
        </div>
      ) : null}

      {/* 3-Card Household Action Plan + Clear Everyday Impact */}
      {assessment && impact ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <h2 className="m3e-section-heading">
                {isHi ? 'आज के 3 आसान कदम' : 'Today’s 3 easy steps for your family'}
              </h2>
              <div className="flex items-center gap-2">
                {tts.supported ? (
                  <button
                    type="button"
                    onClick={() => {
                      const stepsText = triage
                        .map((item, i) =>
                          isHi
                            ? `कदम ${i + 1}: ${item.hindiTitle}। ${item.hindiSummary}`
                            : `Step ${i + 1}: ${item.title}. ${item.summary}`
                        )
                        .join(' ');
                      tts.toggleSpeak('today-steps', stepsText, language);
                    }}
                    aria-pressed={tts.activeId === 'today-steps'}
                    className={`m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                      tts.activeId === 'today-steps'
                        ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                        : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                    }`}
                  >
                    <M3Icon
                      name={tts.activeId === 'today-steps' ? 'volume_off' : 'volume_up'}
                      filled
                      size={16}
                    />
                    <span>
                      {tts.activeId === 'today-steps'
                        ? isHi
                          ? 'रोकें'
                          : 'Stop'
                        : isHi
                        ? 'सुनें'
                        : 'Listen'}
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onNavigateIndoor}
                  className="m3e-pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <span>{isHi ? 'घर के उपाय' : 'Home Tips'}</span>
                  <M3Icon name="arrow_forward" size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {triage.map((item) => (
                <TonalCard
                  key={item.id}
                  tone={item.tone}
                  className="flex flex-col justify-between gap-4 !p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] flex items-center justify-center">
                        {renderTriageIcon(item.category)}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)]">
                        {isHi ? item.hindiImpactBadge : item.impactBadge}
                      </span>
                    </div>

                    {item.category === 'commute' ? (
                      <M3ExpressiveIllustration
                        src="/images/commute-metro-walk.jpg"
                        alt="Masked Indian commuter walking toward an elevated Metro train away from road traffic"
                        width={260}
                        height={140}
                        className="h-24 w-full"
                        roundedClass="rounded-2xl"
                      />
                    ) : null}

                    <h3 className="m3e-card-heading leading-snug">
                      {isHi ? item.hindiTitle : item.title}
                    </h3>
                    <p className="m3e-supporting opacity-85">
                      {isHi ? item.hindiSummary : item.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onAskPrompt(
                        isHi
                          ? `${item.hindiTitle}: इसके बारे में आसान तरीके से बताएं`
                          : `How can my family follow this easily: ${item.title}`
                      )
                    }
                    className="m3e-pressable self-start inline-flex items-center gap-1.5 text-xs font-bold underline-offset-4 hover:underline cursor-pointer"
                  >
                    <M3Icon name="auto_awesome" filled size={15} />
                    <span>{isHi ? 'और सुझाव लें' : 'Get tailored steps'}</span>
                  </button>
                </TonalCard>
              ))}
            </div>
          </div>

          {/* Clear Everyday Why & Impact Card */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <TonalCard tone="surface" className="flex-1 flex flex-col justify-between gap-4 !p-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-sm font-bold text-[var(--md-sys-color-primary)]">
                  <M3Icon name="auto_awesome" filled size={18} />
                  <span>{isHi ? 'इससे परिवार को क्या लाभ होगा' : 'How this helps your family'}</span>
                </div>

                <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
                  {isHi
                    ? `आज ${assessment.cpcb.dominantLabel} का असर ज्यादा है। ऊपर दिए आसान बदलाव अपनाने से परिवार करीब ${impact.exposureReductionPct}% कम गंदी हवा सांस में लेगा और हर यात्रा में लगभग ${impact.commuteCo2SavedKg} kg धुआं बचेगा।`
                    : `Today's main concern is ${assessment.cpcb.dominantLabel.toLowerCase()} (Air Index ${assessment.cpcb.aqi}). Following these 3 steps can lower the dusty air your family breathes by roughly ${impact.exposureReductionPct}% and prevent about ${impact.commuteCo2SavedKg} kg of vehicle pollution per commute.`}
                </p>

                <ExpandableCard
                  title={isHi ? 'यह अनुमान कैसे निकला?' : 'How we work this out'}
                  subtitle={isHi ? 'सरल विवरण देखें' : 'Simple explanation'}
                  tone="surface-high"
                  icon={<M3Icon name="verified_user" filled size={20} className="text-[var(--md-sys-color-secondary)]" />}
                >
                  <ul className="space-y-2 m3e-meta text-[var(--md-sys-color-on-surface-variant)] list-disc pl-4">
                    <li>{assessment.dataSourceLabel}</li>
                    {impact.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </ExpandableCard>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)] pt-2 border-t border-[var(--md-sys-color-outline-variant)]/40">
                <M3Icon name="info" size={16} className="shrink-0" />
                <span>
                  {isHi
                    ? 'यह दैनिक सुरक्षा सलाह है, डॉक्टर की सलाह का विकल्प नहीं।'
                    : 'Helpful everyday guidance, not a substitute for a doctor.'}
                </span>
              </div>
            </TonalCard>
          </div>
        </div>
      ) : null}

      {/* Inline Family Prompt Starters */}
      <TonalCard tone="surface-low" className="!p-5 sm:!p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <M3Icon name="auto_awesome" filled size={20} className="text-[var(--md-sys-color-primary)]" />
            <span>
              {isHi
                ? 'तुरंत सवाल पूछें'
                : 'Quick questions parents ask'}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCompanion}
            className="text-xs font-semibold text-[var(--md-sys-color-primary)] hover:underline cursor-pointer"
          >
            {isHi ? 'पूरा सहायक खोलें →' : 'Open full assistant →'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {quickPrompts.map((prompt) => (
            <PromptChip
              key={prompt}
              label={prompt}
              onClick={() => onAskPrompt(prompt)}
            />
          ))}
        </div>
      </TonalCard>
    </div>
  );
}
