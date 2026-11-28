'use client';

import React, { useState } from 'react';
import type {
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
} from '@/types/airQuality';
import { calculateHouseholdImpact } from '@/utils/impactMath';
import { ButtonGroup, type ButtonGroupOption } from '@/components/m3e/ButtonGroup';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import {
  buildImpactShareText,
  buildWhatsAppShareUrl,
  useSpeechReader,
} from '@/utils/shareAndTts';

interface ImpactLedgerViewProps {
  readonly assessment: AirQualityAssessment;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly completedHackIds: readonly string[];
  readonly onToggleHack: (id: string) => void;
  readonly sharedCommuteTrips: number;
  readonly onChangeCommuteTrips: (delta: number) => void;
}

type HorizonPeriod = 'today' | 'week';

export function ImpactLedgerView({
  assessment,
  profile,
  language,
  completedHackIds,
  onToggleHack,
  sharedCommuteTrips,
  onChangeCommuteTrips,
}: ImpactLedgerViewProps): React.ReactElement {
  const isHi = language === 'hi';
  const [period, setPeriod] = useState<HorizonPeriod>('today');
  const tts = useSpeechReader();

  const multiplier = period === 'week' ? 7 : 1;
  const impact = calculateHouseholdImpact(
    assessment,
    profile,
    completedHackIds.length,
    sharedCommuteTrips
  );

  const shareText = buildImpactShareText({
    cityName: isHi ? assessment.city.hindiName : assessment.city.name,
    protectionPct: impact.exposureReductionPct,
    dustSavedUg: impact.inhaledPm25SavedUg * multiplier,
    co2SavedKg: impact.commuteCo2SavedKg * multiplier,
    completedCount: completedHackIds.length,
    sharedRides: sharedCommuteTrips * multiplier,
    period,
    language,
  });
  const whatsAppHref = buildWhatsAppShareUrl(shareText);

  const periodOptions: readonly ButtonGroupOption<HorizonPeriod>[] = [
    { id: 'today', label: isHi ? 'आज' : 'Today' },
    { id: 'week', label: isHi ? 'इस सप्ताह (7 दिन)' : '7-Day Estimate' },
  ];

  const routineItems = [
    {
      id: 'hack-ventilation',
      label: isHi
        ? `केवल साफ समय (${assessment.bestWindow.startHourLabel}-${assessment.bestWindow.endHourLabel}) में खिड़कियां खोलीं`
        : `Aired rooms during ${assessment.bestWindow.startHourLabel}-${assessment.bestWindow.endHourLabel} only`,
    },
    {
      id: 'hack-damp-mop',
      label: isHi ? 'गीले पोंछे से घर की सफाई की' : 'Damp mopped instead of dry sweeping',
    },
    {
      id: 'hack-kitchen-exhaust',
      label: isHi ? 'खाना बनाते समय एग्जॉस्ट चलाया' : 'Ran kitchen exhaust while cooking',
    },
    {
      id: 'hack-outdoor-shift',
      label: isHi ? 'कठिन व्यायाम घर के भीतर या दोपहर में किया' : 'Moved workouts indoors or to cleaner hours',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Character Routine Illustration */}
      <TonalCard tone="surface-low" className="!p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-3 flex-1">
            <h1 className="m3e-page-heading">
              {isHi ? 'मेरी साफ-हवा आदतें और असर' : 'My Habits & Family Impact'}
            </h1>
            <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
              {isHi
                ? 'आज किए गए अपने कदमों को टिक करें और परिवार की सुरक्षा देखें।'
                : 'Tick off the habits you practiced today to see how much cleaner your home air gets.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <ButtonGroup
                ariaLabel="Impact time window"
                options={periodOptions}
                value={period}
                onChange={setPeriod}
              />

              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="m3e-pressable min-h-[46px] px-4 rounded-full bg-[#1b7a43] text-white inline-flex items-center gap-2 text-sm font-semibold cursor-pointer hover:brightness-110"
              >
                <M3Icon name="share" filled size={18} />
                <span>{isHi ? 'व्हाट्सऐप शेयर' : 'Share on WhatsApp'}</span>
              </a>

              {tts.supported ? (
                <button
                  type="button"
                  onClick={() => tts.toggleSpeak('impact-summary', shareText, language)}
                  aria-pressed={tts.activeId === 'impact-summary'}
                  className={`m3e-pressable min-h-[46px] px-4 rounded-full inline-flex items-center gap-2 text-sm font-semibold cursor-pointer ${
                    tts.activeId === 'impact-summary'
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                      : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  <M3Icon
                    name={tts.activeId === 'impact-summary' ? 'volume_off' : 'volume_up'}
                    filled
                    size={18}
                  />
                  <span>
                    {tts.activeId === 'impact-summary'
                      ? isHi
                        ? 'रोकें'
                        : 'Stop'
                      : isHi
                      ? 'सुनें'
                      : 'Listen'}
                  </span>
                </button>
              ) : null}
            </div>
          </div>
          <div className="p-1.5 rounded-[28px] bg-[#FAF8F5] dark:bg-[#2a272b] shadow-xs self-center md:self-auto shrink-0">
            <M3ExpressiveIllustration
              src="/images/routine-checklist-character.jpg"
              alt="Smiling Indian character checking off clean-air daily habits on a calendar"
              width={240}
              height={240}
              className="w-36 h-36 sm:w-40 sm:h-40"
              roundedClass="rounded-[22px]"
            />
          </div>
        </div>
      </TonalCard>

      {/* Big Impact Statement Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <TonalCard tone="secondary" className="!p-6 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">
            {isHi ? 'साफ हवा सुरक्षा' : 'Cleaner Air Protection'}
          </div>
          <div className="m3e-display">
            {impact.exposureReductionPct > 0 ? `-${impact.exposureReductionPct}%` : '0%'}
          </div>
          <p className="m3e-supporting opacity-85">
            {completedHackIds.length === 0
              ? isHi
                ? 'नीचे आदतें टिक करें'
                : 'Check off habits below to track'
              : isHi
              ? `लगभग ${impact.inhaledPm25SavedUg * multiplier} µg कम धूल`
              : `~${impact.inhaledPm25SavedUg * multiplier} µg less dust breathed`}
          </p>
        </TonalCard>

        <TonalCard tone="primary" className="!p-6 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">
            {isHi ? 'बचाया गया वाहन धुआं' : 'Vehicle Pollution Avoided'}
          </div>
          <div className="m3e-display">
            {(impact.commuteCo2SavedKg * multiplier).toFixed(1)} kg
          </div>
          <p className="m3e-supporting opacity-85">
            {sharedCommuteTrips * multiplier}{' '}
            {isHi ? 'मेट्रो / बस / साझा यात्राएं' : 'Metro, bus, or shared rides'}
          </p>
        </TonalCard>

        <TonalCard tone="tertiary" className="!p-6 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider opacity-80">
            {isHi ? 'पूरे किए गए कदम' : 'Habits Practiced'}
          </div>
          <div className="m3e-display">{completedHackIds.length}</div>
          <p className="m3e-supporting opacity-85">
            {isHi ? 'आज के सक्रिय सुरक्षा कदम' : 'steps ticked today'}
          </p>
        </TonalCard>
      </div>

      {/* Interactive Checklist & Shared Commute Stepper */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <TonalCard tone="surface-low" className="space-y-4">
          <h2 className="m3e-card-heading">
            {isHi ? 'आज की सुरक्षित दिनचर्या' : 'Today’s family air checklist'}
          </h2>
          <div className="space-y-2.5">
            {routineItems.map((item) => {
              const checked = completedHackIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleHack(item.id)}
                  aria-pressed={checked}
                  className={`m3e-pressable w-full p-4 rounded-2xl flex items-center gap-3 text-left cursor-pointer ${
                    checked
                      ? 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] font-semibold'
                      : 'bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  <M3Icon
                    name={checked ? 'check_box' : 'check_box_outline_blank'}
                    filled={checked}
                    size={22}
                  />
                  <span className="text-sm sm:text-base">{item.label}</span>
                </button>
              );
            })}
          </div>
        </TonalCard>

        <TonalCard tone="surface-low" className="space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] flex items-center justify-center">
                <M3Icon name="directions_transit" filled size={22} />
              </div>
              <div>
                <h2 className="m3e-card-heading">
                  {isHi ? 'मेट्रो / साझा यात्रा जोड़ें' : 'Metro or shared rides taken'}
                </h2>
                <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
                  {isHi ? 'हर 12 km सवारी पर ~1.68 kg धुआं बचता है' : 'Saves ~1.68 kg pollution per 12 km ride'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onChangeCommuteTrips(-1)}
                disabled={sharedCommuteTrips <= 0}
                aria-label="Decrease shared rides"
                className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <M3Icon name="remove" size={20} />
              </button>
              <span className="text-3xl font-bold w-12 text-center">
                {sharedCommuteTrips}
              </span>
              <button
                type="button"
                onClick={() => onChangeCommuteTrips(1)}
                aria-label="Increase shared rides"
                className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center cursor-pointer"
              >
                <M3Icon name="add" size={20} />
              </button>
            </div>
          </div>

          <ExpandableCard
            title={isHi ? 'यह अनुमान कैसे बनता है' : 'How estimates are worked out'}
            subtitle={isHi ? 'आदतों पर आधारित आकलन (मेडिकल यंत्र नहीं)' : 'Habit-based estimate (not a medical device)'}
            tone="surface"
            icon={<M3Icon name="eco" filled size={20} className="text-[var(--md-sys-color-success)]" />}
          >
            <ul className="space-y-1.5 m3e-meta text-[var(--md-sys-color-on-surface-variant)] list-disc pl-4">
              {impact.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </ExpandableCard>
        </TonalCard>
      </div>
    </div>
  );
}
