'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { getIndoorDefenseTips } from '@/data/familyGuidanceContent';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { useSpeechReader } from '@/utils/shareAndTts';

interface IndoorDefenseViewProps {
  readonly assessment: AirQualityAssessment;
  readonly language: LanguageCode;
  readonly completedHackIds: readonly string[];
  readonly onToggleHack: (id: string) => void;
}

export function IndoorDefenseView({
  assessment,
  language,
  completedHackIds,
  onToggleHack,
}: IndoorDefenseViewProps): React.ReactElement {
  const isHi = language === 'hi';
  const { cpcb, bestWindow } = assessment;
  const shouldSealNow = cpcb.aqi >= 150;
  const tts = useSpeechReader();
  const hacks = getIndoorDefenseTips(assessment, language);

  return (
    <div className="space-y-6">
      {/* Dominant Objective Banner + Blended 2D Cozy Indian Home Illustration */}
      <TonalCard tone={shouldSealNow ? 'tertiary' : 'secondary'} className="!p-6 sm:!p-7">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <M3Icon name="shield" filled size={18} />
              <span>{isHi ? 'घर की हवा साफ रखने के उपाय' : 'Today’s Home Air Checklist'}</span>
            </div>

            <h1 className="m3e-page-heading">
              {shouldSealNow
                ? isHi
                  ? `अभी खिड़कियां बंद रखें, ${bestWindow.startHourLabel} पर खोलें`
                  : `Keep windows shut for now, open at ${bestWindow.startHourLabel}`
                : isHi
                ? `हवा बेहतर है, ${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के बीच ताजी हवा लें`
                : `Safe to open windows during ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`}
            </h1>

            <p className="m3e-body opacity-90">
              {isHi
                ? `${assessment.city.hindiName} में अभी हवा का स्तर ${cpcb.aqi} (${cpcb.hindiLabel}) है। नीचे दिए गए सस्ते घरेलू उपाय घर की हवा साफ रखने में तुरंत मदद करते हैं।`
                : `Today's air score in ${assessment.city.name} is ${cpcb.aqi} (${cpcb.label}). These practical zero-cost and budget steps keep dust and smoke out of your rooms.`}
            </p>

            {tts.supported ? (
              <div className="pt-1">
                <SpeechToggleButton
                  active={tts.activeId === 'indoor-checklist'}
                  onToggle={() => {
                    const text = hacks
                      .map((h, i) =>
                        isHi ? `उपाय ${i + 1}: ${h.title}। ${h.subtitle}` : `Tip ${i + 1}: ${h.title}. ${h.subtitle}`
                      )
                      .join(' ');
                    tts.toggleSpeak('indoor-checklist', text, language);
                  }}
                  listenLabel={isHi ? 'सभी घरेलू उपाय सुनें' : 'Listen to all home tips'}
                  stopLabel={isHi ? 'आवाज़ रोकें' : 'Stop audio'}
                  inactiveToneClass="bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)]"
                  className="min-h-[42px] px-4 text-sm"
                />
              </div>
            ) : null}
          </div>

          <div className="md:col-span-5">
            <div className="p-1.5 rounded-[26px] bg-[#FAF8F5] dark:bg-[#2a272b] shadow-xs">
              <M3ExpressiveIllustration
                src="/images/indoor-cozy-home.jpg"
                alt="Sunlit Indian home interior with indoor plants, floor mop, and kitchen exhaust hood"
                width={480}
                height={360}
                className="h-44 sm:h-52 w-full"
                roundedClass="rounded-[20px]"
              />
            </div>
          </div>
        </div>
      </TonalCard>

      {/* Expandable Progressive Disclosure IAQ Hacks */}
      <div className="space-y-3.5">
        {hacks.map((hack) => {
          const checked = completedHackIds.includes(hack.id);
          return (
            <ExpandableCard
              key={hack.id}
              title={hack.title}
              subtitle={hack.subtitle}
              badge={hack.badge}
              icon={
                <M3Icon
                  name={hack.iconName}
                  filled={checked}
                  size={22}
                  className="text-[var(--md-sys-color-primary)]"
                />
              }
              tone={checked ? 'secondary' : 'surface-low'}
            >
              <div className="space-y-4">
                <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
                  {hack.details}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleHack(hack.id)}
                    className={`m3e-pressable min-h-[44px] px-5 rounded-full inline-flex items-center gap-2 text-sm font-semibold cursor-pointer ${
                      checked
                        ? 'bg-[var(--md-sys-color-success)] text-[var(--md-sys-color-on-success)]'
                        : 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                    }`}
                  >
                    <M3Icon name="check_circle" filled={checked} size={18} />
                    <span>
                      {checked
                        ? isHi
                          ? 'आज पूरा किया गया ✓'
                          : 'Done today ✓'
                        : isHi
                        ? 'इसे अपनी आदत में जोड़ें'
                        : 'Mark done today'}
                    </span>
                  </button>

                  {tts.supported ? (
                    <SpeechToggleButton
                      active={tts.activeId === hack.id}
                      onToggle={() => tts.toggleSpeak(hack.id, `${hack.title}. ${hack.details}`, language)}
                      listenLabel={isHi ? 'सुनें' : 'Listen'}
                      stopLabel={isHi ? 'रोकें' : 'Stop'}
                      className="min-h-[44px] px-4 text-sm"
                    />
                  ) : null}
                </div>
              </div>
            </ExpandableCard>
          );
        })}
      </div>
    </div>
  );
}
