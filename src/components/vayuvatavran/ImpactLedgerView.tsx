'use client';

import React, { useState } from 'react';
import type {
  AirQualityAssessment,
  HouseholdProfileId,
  ImpactMathEstimate,
  LanguageCode,
} from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { calculateHouseholdImpact } from '@/utils/impactMath';
import { getRoutineChecklistItems, type RoutineChecklistItem } from '@/data/familyGuidanceContent';
import { ButtonGroup, type ButtonGroupOption } from '@/components/m3e/ButtonGroup';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { WhatsAppShareLink } from '@/components/m3e/WhatsAppShareLink';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { ImpactStatCards } from '@/components/vayuvatavran/ImpactStatCards';
import {
  buildImpactShareText,
  buildWhatsAppShareUrl,
  useSpeechReader,
} from '@/utils/shareAndTts';

import { VoiceStatusBanner } from '@/components/vayuvatavran/VoiceStatusBanner';

interface ImpactLedgerViewProps {
  readonly assessment: AirQualityAssessment | null;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly completedHackIds: readonly string[];
  readonly onToggleHack: (id: string) => void;
  readonly sharedCommuteTrips: number;
  readonly onChangeCommuteTrips: (delta: number) => void;
}

type HorizonPeriod = 'today' | 'week';

function RoutineChecklistCard({
  heading,
  progressLabel,
  items,
  completedIds,
  onToggle,
}: {
  readonly heading: string;
  readonly progressLabel: string;
  readonly items: readonly RoutineChecklistItem[];
  readonly completedIds: readonly string[];
  readonly onToggle: (id: string) => void;
}): React.ReactElement {
  return (
    <TonalCard tone="surface-low" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m3e-card-heading">{heading}</h2>
        <span className="m3e-meta font-semibold text-[var(--md-sys-color-primary)]">
          {progressLabel}
        </span>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => {
          const checked = completedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggle(item.id)}
              aria-pressed={checked}
              className={`m3e-pressable w-full p-4 rounded-2xl flex items-center gap-3 text-left cursor-pointer ${
                checked
                  ? 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] font-semibold'
                  : 'bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]'
              }`}
            >
              <M3Icon name={checked ? 'check_box' : 'check_box_outline_blank'} filled={checked} size={22} />
              <span className="text-sm sm:text-base">{item.label}</span>
            </button>
          );
        })}
      </div>
    </TonalCard>
  );
}

function CommuteStepperCard({
  language,
  sharedCommuteTrips,
  assumptions,
  onChangeCommuteTrips,
}: {
  readonly language: LanguageCode;
  readonly sharedCommuteTrips: number;
  readonly assumptions: readonly string[];
  readonly onChangeCommuteTrips: (delta: number) => void;
}): React.ReactElement {
  const msgs = getMessages(language);
  return (
    <TonalCard tone="surface-low" className="space-y-5 flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center">
            <M3Icon name="directions_transit" filled size={22} />
          </div>
          <div>
            <h2 className="m3e-card-heading">{msgs.impact.ridesCardTitle}</h2>
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.impact.ridesCardSub}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onChangeCommuteTrips(-1)}
            disabled={sharedCommuteTrips <= 0}
            aria-label={msgs.impact.decreaseRidesAria}
            className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <M3Icon name="remove" size={20} />
          </button>
          <span className="text-3xl font-bold w-12 text-center">{sharedCommuteTrips}</span>
          <button
            type="button"
            onClick={() => onChangeCommuteTrips(1)}
            aria-label={msgs.impact.increaseRidesAria}
            className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center cursor-pointer"
          >
            <M3Icon name="add" size={20} />
          </button>
        </div>
      </div>

      <ExpandableCard
        title={msgs.impact.estimatesTitle}
        subtitle={msgs.impact.estimatesSub}
        tone="surface"
        icon={<M3Icon name="eco" filled size={20} className="text-[var(--md-sys-color-success)]" />}
      >
        <ul className="space-y-1.5 m3e-meta text-[var(--md-sys-color-on-surface-variant)] list-disc pl-4">
          {assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </ExpandableCard>
    </TonalCard>
  );
}

function resolveLedgerImpact(
  assessment: AirQualityAssessment | null,
  profile: HouseholdProfileId,
  routineCompletedCount: number,
  sharedCommuteTrips: number
): ImpactMathEstimate {
  if (assessment) {
    return calculateHouseholdImpact(assessment, profile, routineCompletedCount, sharedCommuteTrips);
  }
  return {
    inhaledPm25SavedUg: 0,
    exposureReductionPct: 0,
    commuteCo2SavedKg: Number((Math.max(0, sharedCommuteTrips) * 1.68).toFixed(1)),
    hasReliableInputs: false,
    assumptions: [
      'Exposure estimate is unavailable because live PM2.5 or forecast window data is currently offline.',
      'Commute CO2e avoided models replacing a 12 km solo petrol car trip (~1.68 kg CO2e).',
    ],
    hindiAssumptions: [
      'ताजा PM2.5 या पूर्वानुमान डेटा उपलब्ध न होने से धूल संपर्क अनुमान अभी उपलब्ध नहीं है।',
      'यात्रा CO2e बचत 12 km अकेली पेट्रोल कार तुलना (~1.68 kg CO2e) पर आधारित है।',
    ],
  };
}

function getLocalizedCityLabel(
  assessment: AirQualityAssessment | null,
  language: LanguageCode
): string {
  if (!assessment) return 'India';
  return language === 'hi' ? assessment.city.hindiName : assessment.city.name;
}

/**
 * Interactive My Habits view combining daily/weekly clean-air impact estimation,
 * household routine toggles, commute counter, audio readout, and WhatsApp sharing.
 */
export function ImpactLedgerView({
  assessment,
  profile,
  language,
  completedHackIds,
  onToggleHack,
  sharedCommuteTrips,
  onChangeCommuteTrips,
}: ImpactLedgerViewProps): React.ReactElement {
  const msgs = getMessages(language);
  const [period, setPeriod] = useState<HorizonPeriod>('today');
  const tts = useSpeechReader();

  const multiplier = period === 'week' ? 7 : 1;
  const routineItems = getRoutineChecklistItems(assessment, language);
  const routineCompletedCount = routineItems.filter((item) =>
    completedHackIds.includes(item.id)
  ).length;
  const impact = resolveLedgerImpact(assessment, profile, routineCompletedCount, sharedCommuteTrips);

  const localizedAssumptions =
    language === 'hi' && impact.hindiAssumptions ? impact.hindiAssumptions : impact.assumptions;
  const cityLabel = getLocalizedCityLabel(assessment, language);

  const shareText = buildImpactShareText({
    cityName: cityLabel,
    protectionPct: impact.exposureReductionPct,
    dustSavedUg: impact.inhaledPm25SavedUg * multiplier,
    co2SavedKg: impact.commuteCo2SavedKg * multiplier,
    completedCount: routineCompletedCount,
    sharedRides: sharedCommuteTrips * multiplier,
    period,
    language,
  });

  const periodOptions: readonly ButtonGroupOption<HorizonPeriod>[] = [
    { id: 'today', label: msgs.impact.todayTab },
    { id: 'week', label: msgs.impact.weekTab },
  ];

  return (
    <div className="space-y-6">
      {!assessment ? (
        <VoiceStatusBanner tone="info" message={msgs.workspace.unavailableBanner} className="p-4 text-sm" />
      ) : null}

      <TonalCard tone="surface-low" className="!p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-3 flex-1">
            <h1 className="m3e-page-heading">{msgs.impact.heading}</h1>
            <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.impact.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <ButtonGroup
                ariaLabel={msgs.impact.windowGroupAria}
                options={periodOptions}
                value={period}
                onChange={setPeriod}
              />
              <WhatsAppShareLink
                href={buildWhatsAppShareUrl(shareText)}
                ariaLabel={msgs.common.shareWhatsApp}
                label={msgs.common.shareWhatsApp}
                className="min-h-[46px] px-4 text-sm"
              />
              {tts.supported ? (
                <SpeechToggleButton
                  active={tts.activeId === 'impact-summary'}
                  onToggle={() => tts.toggleSpeak('impact-summary', shareText, language)}
                  listenLabel={msgs.common.listen}
                  stopLabel={msgs.common.stop}
                  className="min-h-[46px] px-4 text-sm"
                />
              ) : null}
            </div>
            {period === 'week' ? (
              <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
                {msgs.impact.weeklyPaceNote}
              </p>
            ) : null}
          </div>
          <div className="p-1.5 rounded-[28px] m3e-illustration-frame shadow-xs self-center md:self-auto shrink-0">
            <M3ExpressiveIllustration
              src="/images/routine-checklist-character-320.webp"
              alt={
                language === 'hi'
                  ? 'कैलेंडर पर रोज़ाना साफ हवा की आदतें टिक करते हुए पात्र'
                  : 'Smiling Indian character checking off clean-air daily habits on a calendar'
              }
              width={240}
              height={240}
              className="w-36 h-36 sm:w-40 sm:h-40"
              roundedClass="rounded-[22px]"
            />
          </div>
        </div>
      </TonalCard>

      <ImpactStatCards
        impact={impact}
        completedCount={routineCompletedCount}
        totalChecklistCount={routineItems.length}
        sharedCommuteTrips={sharedCommuteTrips}
        multiplier={multiplier}
        period={period}
        language={language}
      />

      <div className="m3e-habits-grid-container">
        <div className="m3e-habits-grid">
          <RoutineChecklistCard
            heading={msgs.impact.checklistHeading}
            progressLabel={msgs.impact.checklistProgress(routineCompletedCount, routineItems.length)}
            items={routineItems}
            completedIds={completedHackIds}
            onToggle={onToggleHack}
          />
          <CommuteStepperCard
            language={language}
            sharedCommuteTrips={sharedCommuteTrips}
            assumptions={localizedAssumptions}
            onChangeCommuteTrips={onChangeCommuteTrips}
          />
        </div>
      </div>
    </div>
  );
}
