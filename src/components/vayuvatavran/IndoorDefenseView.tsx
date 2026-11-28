'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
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

  const hacks = [
    {
      id: 'hack-ventilation',
      title: isHi
        ? `केवल ${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के बीच खिड़कियां खोलें`
        : `Air out rooms strictly during ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`,
      subtitle: isHi
        ? 'सुबह और देर शाम के स्मॉग के दौरान बाहरी खिड़कियां बंद रखें।'
        : 'Keep outer doors and windows shut during chilly morning and night haze.',
      badge: `${bestWindow.exposureReductionPct}% fresher air`,
      iconName: 'air',
      details: isHi
        ? 'सर्दियों की ठंड में सुबह और शाम धुंध जमीन के करीब फंसी रहती है। दोपहर में धूप व हवा चलने पर 25 मिनट आमने-सामने की खिड़कियां खोलकर घर की हवा ताजा करें।'
        : 'Winter chill traps haze low to the ground at dawn and night. Opening opposite windows for 25 minutes during the warmer afternoon clears stuffy air without letting peak outside smoke inside.',
    },
    {
      id: 'hack-damp-mop',
      title: isHi ? 'सूखे झाड़ू की जगह गीला पोंछा लगाएं' : 'Damp mop floors instead of dry sweeping',
      subtitle: isHi
        ? 'सूखा झाड़ू फर्श की बारीक धूल को फिर से हवा में उड़ाता है।'
        : 'Dry brooms lift settled floor dust back into the air children breathe.',
      badge: '38% less indoor dust',
      iconName: 'cleaning_services',
      details: isHi
        ? 'खासकर छोटे बच्चों वाले घरों में नम कपड़े या गीले मॉप से सफाई करने से फर्श की धूल दोबारा सांस की ऊंचाई तक नहीं उड़ती।'
        : 'Wiping with a damp cloth or wet mop traps fine floor dust so it never floats back up to sitting and playing height.',
    },
    {
      id: 'hack-kitchen-exhaust',
      title: isHi
        ? 'तड़का व खाना बनाते समय एग्जॉस्ट फैन चलाएं'
        : 'Run kitchen exhaust and cover pans while cooking',
      subtitle: isHi
        ? 'तेज तड़के व तलने से रसोई में धुआं और तेल के कण तेजी से बढ़ते हैं।'
        : 'Sizzling tadka and frying quickly fill closed rooms with cooking smoke.',
      badge: 'Cuts kitchen smoke',
      iconName: 'kitchen',
      details: isHi
        ? 'गैस जलाने से 2 मिनट पहले चिमनी या एग्जॉस्ट चालू करें, कड़ाही पर ढक्कन रखें और खाना बनने के 10 मिनट बाद तक फैन चलने दें।'
        : 'Switch on your chimney or exhaust fan 2 minutes before lighting the stove, keep lids on pans, and leave the fan running for 10 minutes after cooking.',
    },
    {
      id: 'hack-no-indoor-smoke',
      title: isHi
        ? 'खराब हवा वाले दिनों में अगरबत्ती, धूप व कॉइल से बचें'
        : 'Skip incense sticks and smoke coils on hazy days',
      subtitle: isHi
        ? 'बंद कमरे में धूप या कॉइल का धुआं अंदर ही अटक जाता है।'
        : 'Smoke from burning sticks gets trapped inside when outer windows are shut.',
      badge: 'Smoke-free home',
      iconName: 'smoke_free',
      details: isHi
        ? 'जब बाहर की हवा खराब हो तो कमरे बंद रहते हैं। ऐसे में अगरबत्ती या मच्छर कॉइल की जगह बिना धुएं वाले जाली या लिक्विड विकल्प चुनें।'
        : 'When winter windows stay closed, burning smoke lingers for hours. Use window mesh screens or smoke-free mosquito options until outside air clears.',
    },
    {
      id: 'hack-diy-filter',
      title: isHi
        ? 'कम खर्च में कमरे के पंखे से साफ हवा का जुगाड़'
        : 'Budget room-fan air filter trick (under Rs 2,000)',
      subtitle: isHi
        ? 'महंगे प्यूरीफायर के बिना रात में बेडरूम की हवा साफ रखने का आसान तरीका।'
        : 'Simple bedroom dust catcher without buying an expensive air purifier.',
      badge: 'Low-cost home tip',
      iconName: 'mode_fan',
      details: isHi
        ? 'एक सामान्य चौकोर पंखे के पीछे की तरफ रिप्लेसमेंट एयर फिल्टर पैड टेप से लगाकर रात में बंद कमरे में चलाने से सोते समय धुंध से काफी राहत मिलती है।'
        : 'Tape a replacement room filter pad cleanly onto the back intake of a regular square table fan. Running it gently in a closed bedroom overnight catches heavy floating dust.',
    },
  ];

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
                <button
                  type="button"
                  onClick={() => {
                    const text = hacks
                      .map((h, i) =>
                        isHi ? `उपाय ${i + 1}: ${h.title}। ${h.subtitle}` : `Tip ${i + 1}: ${h.title}. ${h.subtitle}`
                      )
                      .join(' ');
                    tts.toggleSpeak('indoor-checklist', text, language);
                  }}
                  aria-pressed={tts.activeId === 'indoor-checklist'}
                  className={`m3e-pressable inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full text-sm font-semibold cursor-pointer ${
                    tts.activeId === 'indoor-checklist'
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                      : 'bg-[var(--md-sys-color-surface-container-lowest)]/90 text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  <M3Icon
                    name={tts.activeId === 'indoor-checklist' ? 'volume_off' : 'volume_up'}
                    filled
                    size={18}
                  />
                  <span>
                    {tts.activeId === 'indoor-checklist'
                      ? isHi
                        ? 'आवाज़ रोकें'
                        : 'Stop audio'
                      : isHi
                      ? 'सभी घरेलू उपाय सुनें'
                      : 'Listen to all home tips'}
                  </span>
                </button>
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
                    <button
                      type="button"
                      onClick={() => tts.toggleSpeak(hack.id, `${hack.title}. ${hack.details}`, language)}
                      aria-pressed={tts.activeId === hack.id}
                      className={`m3e-pressable min-h-[44px] px-4 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer ${
                        tts.activeId === hack.id
                          ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                          : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                      }`}
                    >
                      <M3Icon
                        name={tts.activeId === hack.id ? 'volume_off' : 'volume_up'}
                        filled
                        size={17}
                      />
                      <span>
                        {tts.activeId === hack.id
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
            </ExpandableCard>
          );
        })}
      </div>
    </div>
  );
}
