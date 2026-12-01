'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { getIndoorDefenseTips } from '@/data/familyGuidanceContent';
import { getMessages } from '@/i18n/messages';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { useSpeechReader } from '@/utils/shareAndTts';

interface IndoorDefenseViewProps {
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly completedHackIds: readonly string[];
  readonly onToggleHack: (id: string) => void;
}

function getIndoorHeadline(
  bestWindow: AirQualityAssessment['bestWindow'],
  shouldSealNow: boolean,
  isVeryHighSmog: boolean,
  messages: ReturnType<typeof getMessages>
): string {
  if (isVeryHighSmog || !bestWindow) return messages.indoor.unavailableHeadline;
  if (shouldSealNow) return messages.indoor.shutHeadline(bestWindow.startHourLabel);
  return messages.indoor.safeHeadline(bestWindow.startHourLabel, bestWindow.endHourLabel);
}

function resolveIndoorCityName(assessment: AirQualityAssessment | null, language: LanguageCode): string {
  if (!assessment) return 'India';
  return language === 'hi' ? assessment.city.hindiName : assessment.city.name;
}

function resolveIndoorBandLabel(
  assessment: AirQualityAssessment | null,
  language: LanguageCode,
  msgs: ReturnType<typeof getMessages>
): string {
  if (!assessment) return msgs.dataStatus.unavailable;
  return language === 'hi' ? assessment.cpcb.hindiLabel : assessment.cpcb.label;
}

function resolveUsableIndoorWindow(assessment: AirQualityAssessment | null) {
  if (!assessment || assessment.provenance?.freshness !== 'fresh') return null;
  if (assessment.cpcb.aqi >= 301) return null;
  return assessment.bestWindow;
}

function buildIndoorBannerContext(
  assessment: AirQualityAssessment | null,
  language: LanguageCode,
  msgs: ReturnType<typeof getMessages>
) {
  const aqi = assessment?.cpcb.aqi ?? null;
  const isVeryHighSmog = aqi !== null && aqi >= 301;
  const usableWindow = resolveUsableIndoorWindow(assessment);
  const shouldSealNow = aqi === null || aqi >= 150 || !usableWindow;
  const cityName = resolveIndoorCityName(assessment, language);
  const bandLabel = resolveIndoorBandLabel(assessment, language, msgs);

  return {
    aqi,
    shouldSealNow,
    headline: getIndoorHeadline(usableWindow, shouldSealNow, isVeryHighSmog, msgs),
    summaryText: aqi === null ? msgs.workspace.unavailableBanner : msgs.indoor.summary(cityName, aqi, bandLabel),
  };
}

/**
 * Low-cost practical indoor air checklist tailored to live city CPCB NAQI and cleanly aired hours.
 */
export function IndoorDefenseView({
  assessment,
  language,
  completedHackIds,
  onToggleHack,
}: IndoorDefenseViewProps): React.ReactElement {
  const msgs = getMessages(language);
  const tts = useSpeechReader();
  const hacks = getIndoorDefenseTips(assessment, language);
  const ctx = buildIndoorBannerContext(assessment, language, msgs);

  return (
    <div className="space-y-6">
      <TonalCard tone={ctx.shouldSealNow ? 'tertiary' : 'secondary'} className="!p-6 sm:!p-7">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <M3Icon name="shield" filled size={18} />
              <span>{msgs.indoor.eyebrow}</span>
            </div>

            <h1 className="m3e-page-heading">{ctx.headline}</h1>
            <p className="m3e-body opacity-90">{ctx.summaryText}</p>

            {tts.supported ? (
              <div className="pt-1">
                <SpeechToggleButton
                  active={tts.activeId === 'indoor-checklist'}
                  onToggle={() => {
                    const text = hacks
                      .map((h, i) => msgs.indoor.tipSpoken(i + 1, h.title, h.subtitle))
                      .join(' ');
                    tts.toggleSpeak('indoor-checklist', text, language);
                  }}
                  listenLabel={msgs.indoor.listenAllTips}
                  stopLabel={msgs.common.stopAudio}
                  inactiveToneClass="bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)]"
                  className="min-h-[42px] px-4 text-sm"
                />
              </div>
            ) : null}
          </div>

          <div className="md:col-span-5">
            <div className="p-1.5 rounded-[26px] m3e-illustration-frame shadow-xs">
              <M3ExpressiveIllustration
                src="/images/indoor-cozy-home-960.webp"
                alt={
                  language === 'hi'
                    ? 'इनडोर पौधों, गीले पोंछे और रसोई एग्जॉस्ट हुड वाला साफ भारतीय घर'
                    : 'Sunlit Indian home interior with indoor plants, floor mop, and kitchen exhaust hood'
                }
                width={480}
                height={360}
                className="h-44 sm:h-52 w-full"
                roundedClass="rounded-[20px]"
              />
            </div>
          </div>
        </div>
      </TonalCard>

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
                    <span>{checked ? msgs.indoor.doneToday : msgs.indoor.markDoneToday}</span>
                  </button>

                  {tts.supported ? (
                    <SpeechToggleButton
                      active={tts.activeId === hack.id}
                      onToggle={() => tts.toggleSpeak(hack.id, `${hack.title}. ${hack.details}`, language)}
                      listenLabel={msgs.common.listen}
                      stopLabel={msgs.common.stop}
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
