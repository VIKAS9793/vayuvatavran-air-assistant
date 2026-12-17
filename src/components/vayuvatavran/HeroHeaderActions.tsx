'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { WhatsAppShareLink } from '@/components/m3e/WhatsAppShareLink';
import { SplitButton } from '@/components/m3e/ExpressiveButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { useSpeechReader } from '@/utils/shareAndTts';

interface HeroHeaderActionsProps {
  readonly assessment: AirQualityAssessment;
  readonly language: LanguageCode;
  readonly primaryActionTitle?: string;
  readonly whatsAppHref: string;
  readonly introVideoId?: string;
  readonly onCopyAdvisory: () => void;
  readonly onJumpToWindow: () => void;
  readonly onOpenCompanion: () => void;
  readonly onOpenVoiceSheet: () => void;
  readonly onOpenWhySheet: () => void;
  readonly onOpenVideoGuide?: () => void;
}

function getFreshBestWindow(assessment: AirQualityAssessment): AirQualityAssessment['bestWindow'] {
  if (assessment.provenance?.freshness !== 'fresh' || assessment.cpcb.aqi >= 201) {
    return null;
  }
  return assessment.bestWindow;
}

function buildHeroViewCopy(
  assessment: AirQualityAssessment,
  language: LanguageCode,
  primaryActionTitle: string | undefined,
  msgs: ReturnType<typeof getMessages>
) {
  const { cpcb, city } = assessment;
  const bestWindow = getFreshBestWindow(assessment);
  let bestStart = bestWindow?.startHourLabel ?? '';
  if (bestWindow?.dayLabel === 'Tomorrow') {
    bestStart = `${language === 'hi' ? 'कल ' : 'Tomorrow '}${bestWindow.startHourLabel}`;
  }
  const bestEnd = bestWindow?.endHourLabel ?? '';
  const localizedCity = language === 'hi' ? city.hindiName : city.name;
  const bandLabel = language === 'hi' ? cpcb.hindiLabel : cpcb.label;
  const headline = language === 'hi' ? cpcb.hindiHeadline : cpcb.healthHeadline;

  return {
    bestWindow,
    bestStart,
    bestEnd,
    cityBadgeLabel: city.isGeolocated
      ? msgs.hero.cityGpsLabel(city.name)
      : msgs.hero.cityTodayLabel(localizedCity),
    headline,
    resolvedActionTitle: primaryActionTitle ?? headline,
    audioSummary: msgs.hero.audioSummary({
      cityName: localizedCity,
      aqi: cpcb.aqi,
      bandLabel,
      headline,
      start: bestStart,
      end: bestEnd,
    }),
  };
}

/**
 * Top editorial hero row featuring localized summary controls, narration/share pills,
 * key CTAs, and the framed Indian family artwork.
 */
export function HeroHeaderActions({
  assessment,
  language,
  primaryActionTitle,
  whatsAppHref,
  introVideoId,
  onCopyAdvisory,
  onJumpToWindow,
  onOpenCompanion,
  onOpenVoiceSheet,
  onOpenWhySheet,
  onOpenVideoGuide,
}: HeroHeaderActionsProps): React.ReactElement {
  const msgs = getMessages(language);
  const tts = useSpeechReader();
  const copy = buildHeroViewCopy(assessment, language, primaryActionTitle, msgs);

  return (
    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
      <div className="flex-1 min-w-0 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] text-xs font-semibold">
            <M3Icon name="auto_awesome" filled size={15} className="text-[var(--md-sys-color-primary)]" />
            <span>{copy.cityBadgeLabel}</span>
          </div>

          <button
            type="button"
            onClick={onCopyAdvisory}
            className="m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--md-sys-color-surface-container-lowest)]"
          >
            <M3Icon name="content_copy" size={14} />
            <span>{msgs.hero.copyAdvisory}</span>
          </button>

          <WhatsAppShareLink
            href={whatsAppHref}
            ariaLabel={msgs.hero.shareAdvisoryAria}
            label={msgs.common.shareWhatsApp}
            className="px-3 py-1.5 text-xs"
          />

          {tts.supported ? (
            <SpeechToggleButton
              active={tts.activeId === 'hero-advisory'}
              onToggle={() => tts.toggleSpeak('hero-advisory', copy.audioSummary, language)}
              listenLabel={msgs.common.listen}
              stopLabel={msgs.common.stopAudio}
              inactiveToneClass="bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
              className="px-3 py-1.5 text-xs"
            />
          ) : null}

          {introVideoId && onOpenVideoGuide ? (
            <button
              type="button"
              onClick={onOpenVideoGuide}
              className="m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-xs font-semibold cursor-pointer"
            >
              <M3Icon name="play_circle" filled size={15} />
              <span>{msgs.nav.watchDemoShort}</span>
            </button>
          ) : null}
        </div>

        <div className="text-xs font-bold uppercase tracking-wider opacity-80">
          {msgs.today.primaryActionKicker}
        </div>
        <h1 className="m3e-page-heading">{copy.resolvedActionTitle}</h1>
        <p className="m3e-body opacity-95 max-w-2xl">{copy.headline}</p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <SplitButton
            variant="filled"
            primaryLabel={
              copy.bestWindow
                ? msgs.hero.bestTimeLabel(copy.bestStart, copy.bestEnd)
                : msgs.hero.bestTimeUnavailable
            }
            primaryIcon={<M3Icon name="schedule" filled size={18} />}
            onPrimaryClick={onJumpToWindow}
            secondaryAriaLabel={msgs.hero.askScheduleAria}
            onSecondaryClick={onOpenCompanion}
          />

          <button
            type="button"
            onClick={onOpenVoiceSheet}
            className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] inline-flex items-center gap-2 text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs"
          >
            <M3Icon name="mic" filled size={18} />
            <span>{msgs.hero.askByVoice}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWhySheet}
            className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] inline-flex items-center gap-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <M3Icon name="info" size={18} />
            <span>{msgs.hero.whyNumbersBtn}</span>
          </button>
        </div>
      </div>

      <div className="hidden sm:block shrink-0 p-1.5 rounded-[28px] m3e-illustration-frame shadow-sm">
        <M3ExpressiveIllustration
          src="/images/hero-indian-family-560.webp"
          alt={
            language === 'hi'
              ? 'इनडोर पौधों के पास खड़ा भारतीय परिवार'
              : 'Multi-generational Indian family standing together near potted indoor plants'
          }
          width={280}
          height={210}
          className="w-44 h-36 md:w-48 md:h-36"
          roundedClass="rounded-[22px]"
          priority
        />
      </div>
    </div>
  );
}
