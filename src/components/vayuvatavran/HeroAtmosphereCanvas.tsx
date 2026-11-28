'use client';

import React, { useState } from 'react';
import type { AirQualityAssessment, CpcbBand, LanguageCode } from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { CPCB_BAND_META } from '@/utils/cpcbAqi';
import { MorphingShape, LoadingIndicator } from '@/components/m3e/MorphingShape';
import { AqiStatusChip } from '@/components/m3e/Chips';
import { SplitButton } from '@/components/m3e/ExpressiveButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';
import { useSpeechReader } from '@/utils/shareAndTts';

interface HeroAtmosphereCanvasProps {
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly language: LanguageCode;
  readonly onOpenWhySheet: () => void;
  readonly onOpenVoiceSheet: () => void;
  readonly onJumpToWindow: () => void;
  readonly onOpenCompanion: () => void;
  readonly onCopyAdvisory: () => void;
  readonly whatsAppHref: string;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
}

const BAND_SWATCH_STYLES: Record<string, string> = {
  good: 'bg-[#146c43] text-white',
  satisfactory: 'bg-[#2f6b20] text-white',
  moderate: 'bg-[#825500] text-white',
  poor: 'bg-[#b34900] text-white',
  very_poor: 'bg-[#ba1a1a] text-white',
  severe: 'bg-[#7a146b] text-white',
};

export function HeroAtmosphereCanvas({
  assessment,
  activeShape,
  isLoading,
  language,
  onOpenWhySheet,
  onOpenVoiceSheet,
  onJumpToWindow,
  onOpenCompanion,
  onCopyAdvisory,
  whatsAppHref,
  introVideoId,
  onOpenVideoGuide,
}: HeroAtmosphereCanvasProps): React.ReactElement {
  const isHi = language === 'hi';
  const [inspectedBand, setInspectedBand] = useState<CpcbBand | null>(null);
  const tts = useSpeechReader();

  if (isLoading && !assessment) {
    return (
      <section className="rounded-[34px] p-8 sm:p-10 bg-[var(--md-sys-color-surface-container)] min-h-[300px] flex flex-col items-center justify-center text-center gap-5">
        <LoadingIndicator size={64} label="Checking local air quality" />
        <div>
          <h1 className="m3e-page-heading">
            {isHi ? 'ताजा हवा की जांच हो रही है...' : 'Checking your city’s air right now...'}
          </h1>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)] mt-2">
            {isHi
              ? 'आपके परिवार के लिए सबसे साफ समय निकाल रहे हैं'
              : 'Finding today’s safest outdoor hours for your family'}
          </p>
        </div>
      </section>
    );
  }

  if (!assessment) {
    return <div />;
  }

  const { cpcb, pollutants, weather, city, bestWindow } = assessment;
  const inspectedMeta = inspectedBand
    ? CPCB_BAND_META.find((b) => b.band === inspectedBand) ?? null
    : null;

  return (
    <section
      aria-label="Current air quality summary"
      className="relative overflow-hidden rounded-[34px] p-5 sm:p-7 lg:p-8 bg-[var(--aqi-container)] text-[var(--aqi-on-container)] m3e-effects-transition shadow-sm space-y-6"
    >
      {/* Subtle Background Skyline Accent */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 opacity-25">
        <CitySkylineIllustration landmarkKey={city.landmarkKey} height={150} />
      </div>

      {/* Top Editorial Header Row (Spacious, never cramped beside narrow drawer) */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex-1 min-w-0 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] text-xs font-semibold">
              <M3Icon name="auto_awesome" filled size={15} className="text-[var(--md-sys-color-primary)]" />
              <span>
                {city.isGeolocated
                  ? isHi
                    ? `${city.name} (आपका स्थान)`
                    : `${city.name} (GPS)`
                  : isHi
                  ? `${city.hindiName} लाइव स्थिति`
                  : `${city.name} Today`}
              </span>
            </div>

            <button
              type="button"
              onClick={onCopyAdvisory}
              className="m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--md-sys-color-surface-container-lowest)]"
            >
              <M3Icon name="content_copy" size={14} />
              <span>{isHi ? 'कॉपी करें' : 'Copy Advisory'}</span>
            </button>

            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isHi ? 'व्हाट्सऐप पर सलाह साझा करें' : 'Share advisory on WhatsApp'}
              className="m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1b7a43] text-white text-xs font-semibold cursor-pointer hover:brightness-110"
            >
              <M3Icon name="share" filled size={14} />
              <span>{isHi ? 'व्हाट्सऐप शेयर' : 'WhatsApp'}</span>
            </a>

            {tts.supported ? (
              <button
                type="button"
                onClick={() => {
                  const summary = isHi
                    ? `${city.hindiName} में आज हवा का स्तर ${cpcb.aqi}, यानी ${cpcb.hindiLabel} है। ${cpcb.hindiHeadline} साफ हवा का सबसे अच्छा समय ${bestWindow.startHourLabel} से ${bestWindow.endHourLabel} तक है।`
                    : `In ${city.name}, today's air quality score is ${cpcb.aqi}, which is ${cpcb.label}. ${cpcb.healthHeadline} Today's cleanest hours are ${bestWindow.startHourLabel} to ${bestWindow.endHourLabel}.`;
                  tts.toggleSpeak('hero-advisory', summary, language);
                }}
                aria-pressed={tts.activeId === 'hero-advisory'}
                className={`m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  tts.activeId === 'hero-advisory'
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                    : 'bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-lowest)]'
                }`}
              >
                <M3Icon
                  name={tts.activeId === 'hero-advisory' ? 'volume_off' : 'volume_up'}
                  filled
                  size={15}
                />
                <span>
                  {tts.activeId === 'hero-advisory'
                    ? isHi
                      ? 'रोकें'
                      : 'Stop Audio'
                    : isHi
                    ? 'सुनें'
                    : 'Listen'}
                </span>
              </button>
            ) : null}

            {introVideoId && onOpenVideoGuide ? (
              <button
                type="button"
                onClick={onOpenVideoGuide}
                className="m3e-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-xs font-semibold cursor-pointer"
              >
                <M3Icon name="play_circle" filled size={15} />
                <span>{isHi ? 'डेमो वीडियो' : 'Watch Demo'}</span>
              </button>
            ) : null}
          </div>

          <h1 className="m3e-display">
            {isHi ? 'साफ सांस, सुरक्षित दिन।' : 'Breathe easier today.'}
          </h1>

          <p className="m3e-body opacity-95 max-w-2xl">
            {isHi ? cpcb.hindiHeadline : cpcb.healthHeadline}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <SplitButton
              variant="filled"
              primaryLabel={
                isHi
                  ? `साफ समय: ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`
                  : `Best time: ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`
              }
              primaryIcon={<M3Icon name="schedule" filled size={18} />}
              onPrimaryClick={onJumpToWindow}
              secondaryAriaLabel="Ask VayuVatavran for schedule tips"
              onSecondaryClick={onOpenCompanion}
            />

            <button
              type="button"
              onClick={onOpenVoiceSheet}
              className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] inline-flex items-center gap-2 text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs"
            >
              <M3Icon name="mic" filled size={18} />
              <span>{isHi ? 'बोलकर पूछें' : 'Ask by Voice'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenWhySheet}
              className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)] inline-flex items-center gap-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <M3Icon name="info" size={18} />
              <span>{isHi ? 'विस्तार से जानें' : 'What these numbers mean'}</span>
            </button>
          </div>
        </div>

        {/* Softly Framed Warm 2D Indian Family Illustration (Consistent in Light & Dark Mode) */}
        <div className="hidden sm:block shrink-0 p-1.5 rounded-[28px] bg-[#FAF8F5] dark:bg-[#2a272b] shadow-sm">
          <M3ExpressiveIllustration
            src="/images/hero-indian-family.jpg"
            alt="Multi-generational Indian family standing together near potted indoor plants"
            width={280}
            height={210}
            className="w-44 h-36 md:w-48 md:h-36"
            roundedClass="rounded-[22px]"
          />
        </div>
      </div>

      {/* Full-Width State-Machine Morphing Air Quality Score Card */}
      <div className="relative z-10 rounded-[28px] bg-[var(--md-sys-color-surface-container-lowest)]/94 text-[var(--md-sys-color-on-surface)] p-5 sm:p-6 backdrop-blur-sm shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* FSM-Driven M3 Expressive Morphing Emblem */}
          <div className="shrink-0 flex flex-col items-center">
            <MorphingShape
              shape={activeShape}
              size={138}
              fill="var(--aqi-accent)"
            >
              <div className="text-center text-[var(--aqi-on-accent)]">
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-90">
                  {isHi ? 'एयर स्कोर' : 'Air Index'}
                </div>
                <div className="text-4xl sm:text-[44px] font-extrabold leading-none tracking-tight mt-0.5">
                  {cpcb.aqi}
                </div>
              </div>
            </MorphingShape>
          </div>

          {/* Plain-Language Air Details */}
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <AqiStatusChip
                label={isHi ? cpcb.hindiLabel : cpcb.label}
                rangeLabel={cpcb.rangeLabel}
                iconKey={cpcb.iconKey}
              />
              {isLoading ? <LoadingIndicator size={26} label="Updating air check" /> : null}
            </div>

            <div className="flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-1.5 text-sm">
              <div>
                <span className="opacity-70">{isHi ? 'बारीक धूल (PM2.5): ' : 'Fine dust (PM2.5): '}</span>
                <strong className="font-bold">{pollutants.pm25} µg/m³</strong>
              </div>
              <div>
                <span className="opacity-70">{isHi ? 'मोटी धूल (PM10): ' : 'Coarse dust (PM10): '}</span>
                <strong className="font-bold">{pollutants.pm10} µg/m³</strong>
              </div>
              <div>
                <span className="opacity-70">{isHi ? 'मुख्य कारण: ' : 'Main cause: '}</span>
                <strong className="font-bold">{cpcb.dominantLabel}</strong>
              </div>
            </div>

            {/* Everyday Weather Feel */}
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
                <M3Icon name="air" size={15} />
                {isHi ? `हवा ${weather.windSpeedKmh} km/h` : `Breeze ${weather.windSpeedKmh} km/h`}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
                <M3Icon name="water_drop" size={15} />
                {isHi ? `नमी ${weather.humidityPct}%` : `Humidity ${weather.humidityPct}%`}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
                <M3Icon name="thermostat" size={15} />
                {weather.temperatureC}°C
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 6 Official India Air Scale Pills (Zero Single-Letter Truncation) */}
        <div className="pt-4 border-t border-[var(--md-sys-color-outline-variant)]/40 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
            <span>{isHi ? 'भारत का आधिकारिक वायु स्तर स्केल' : 'India Air Quality Scale'}</span>
            <span className="normal-case font-normal opacity-80">
              {isHi ? 'अर्थ जानने के लिए किसी भी स्तर पर टैप करें' : 'Tap any level to see what it means'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {CPCB_BAND_META.map((band) => {
              const isActive = band.band === cpcb.band;
              const isInspected = band.band === inspectedBand;
              return (
                <button
                  key={band.band}
                  type="button"
                  aria-pressed={isInspected}
                  onClick={() =>
                    setInspectedBand((prev) => (prev === band.band ? null : band.band))
                  }
                  className={`m3e-pressable rounded-xl px-2.5 py-2 text-center cursor-pointer ${
                    BAND_SWATCH_STYLES[band.band]
                  } ${
                    isActive
                      ? 'ring-2 ring-offset-2 ring-[var(--md-sys-color-on-surface)] scale-[1.03] shadow-sm font-bold'
                      : isInspected
                      ? 'ring-2 ring-[var(--md-sys-color-primary)] opacity-100'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="text-xs leading-tight font-semibold whitespace-nowrap">
                    {isHi ? band.hindiLabel : band.label}
                  </div>
                  <div className="text-[11px] opacity-90">{band.rangeLabel}</div>
                </button>
              );
            })}
          </div>

          {inspectedMeta ? (
            <div className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3">
              <div>
                <strong className="font-bold">
                  {isHi ? inspectedMeta.hindiLabel : inspectedMeta.label} ({inspectedMeta.rangeLabel}):
                </strong>{' '}
                {isHi ? inspectedMeta.hindiHeadline : inspectedMeta.healthHeadline}
              </div>
              <button
                type="button"
                aria-label="Close level explanation"
                onClick={() => setInspectedBand(null)}
                className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <M3Icon name="close" size={16} />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
