import type {
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
} from '@/types/airQuality';

export interface IndoorDefenseTip {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly iconName: string;
  readonly details: string;
}

export interface RoutineChecklistItem {
  readonly id: string;
  readonly label: string;
}

export interface HouseholdProfileDescriptor {
  readonly id: HouseholdProfileId;
  readonly enLabel: string;
  readonly hiLabel: string;
  readonly iconName: string;
}

export const HOUSEHOLD_PROFILES: readonly HouseholdProfileDescriptor[] = [
  { id: 'general', enLabel: 'General Family', hiLabel: 'सामान्य परिवार', iconName: 'groups' },
  { id: 'kids', enLabel: 'Kids & Infants', hiLabel: 'बच्चे व शिशु', iconName: 'child_care' },
  { id: 'asthma', enLabel: 'Asthma / Sensitive', hiLabel: 'अस्थमा / संवेदनशील', iconName: 'pulmonology' },
  { id: 'elderly', enLabel: 'Elderly Care', hiLabel: 'बुजुर्ग देखभाल', iconName: 'elderly' },
  { id: 'commuter', enLabel: 'Daily Commuter', hiLabel: 'दैनिक यात्री', iconName: 'directions_transit' },
];

/**
 * Returns localized quick-starter questions tailored to everyday Indian family routines.
 */
export function getQuickFamilyPrompts(language: LanguageCode, variant: 'home' | 'chat' | 'voice'): readonly string[] {
  if (language === 'hi') {
    if (variant === 'voice') {
      return [
        'क्या आज मेरा बच्चा बाहर खेल सकता है?',
        'बुजुर्गों के टहलने का सबसे अच्छा समय कब है?',
        'आज घर के अंदर हवा कैसे साफ रखें?',
      ];
    }
    if (variant === 'chat') {
      return [
        'क्या आज मेरा बच्चा बाहर खेल सकता है?',
        'आज ऑफिस और स्कूल यात्रा की योजना कैसे बनाऊं?',
        'बिना एयर प्यूरीफायर के कमरे की हवा कैसे सुधारें?',
      ];
    }
    return [
      'क्या आज मेरा बच्चा बाहर खेल सकता है?',
      'आज ऑफिस जाने की योजना कैसे बनाऊं?',
      'अभी घर की हवा साफ करने के लिए क्या करूं?',
      'मेरे परिवार के लिए आज की दिनचर्या बनाएं',
    ];
  }

  if (variant === 'voice') {
    return [
      'Can kids play outside right now?',
      'When should elders go for a walk today?',
      'How can I keep home air clean today?',
    ];
  }
  if (variant === 'chat') {
    return [
      'Can my child play outside today?',
      'How should I plan my commute?',
      'How do I keep indoor air clean cheaply?',
    ];
  }
  return [
    'Can my child play outside today?',
    'How should I plan my commute?',
    'What can I do at home right now?',
    'Create a simple daily plan for my family',
  ];
}

interface LocalizedTipTemplate {
  readonly id: string;
  readonly badge: (pct: number | null) => string;
  readonly iconName: string;
  readonly en: { readonly title: string; readonly subtitle: string; readonly details: string };
  readonly hi: { readonly title: string; readonly subtitle: string; readonly details: string };
}

function buildTipTemplates(start: string, end: string): readonly LocalizedTipTemplate[] {
  return [
    {
      id: 'hack-ventilation',
      badge: (pct) => (pct === null ? 'Forecast unavailable' : `${pct}% fresher air estimate`),
      iconName: 'air',
      en: {
        title: `Air out rooms strictly during ${start}-${end}`,
        subtitle: 'Keep outer doors and windows shut during chilly morning and night haze.',
        details:
          'Winter chill traps haze low to the ground at dawn and night. Opening opposite windows for 25 minutes during the warmer afternoon clears stuffy air without letting peak outside smoke inside.',
      },
      hi: {
        title: `केवल ${start}-${end} के बीच खिड़कियां खोलें`,
        subtitle: 'सुबह और देर शाम के स्मॉग के दौरान बाहरी खिड़कियां बंद रखें।',
        details:
          'सर्दियों की ठंड में सुबह और शाम धुंध जमीन के करीब फंसी रहती है। दोपहर में धूप व हवा चलने पर 25 मिनट आमने-सामने की खिड़कियां खोलकर घर की हवा ताजा करें।',
      },
    },
    {
      id: 'hack-damp-mop',
      badge: () => 'Traps settled dust',
      iconName: 'cleaning_services',
      en: {
        title: 'Damp mop floors instead of dry sweeping',
        subtitle: 'Dry brooms lift settled floor dust back into the air children breathe.',
        details:
          'Wiping with a damp cloth or wet mop traps settled floor dust so it is less likely to re-enter sitting and playing height.',
      },
      hi: {
        title: 'सूखे झाड़ू की जगह गीला पोंछा लगाएं',
        subtitle: 'सूखा झाड़ू फर्श की बारीक धूल को फिर से हवा में उड़ाता है।',
        details:
          'खासकर छोटे बच्चों वाले घरों में नम कपड़े या गीले मॉप से सफाई करने से फर्श की धूल दोबारा सांस की ऊंचाई तक नहीं उड़ती।',
      },
    },
    {
      id: 'hack-kitchen-exhaust',
      badge: () => 'Cuts kitchen smoke',
      iconName: 'kitchen',
      en: {
        title: 'Run kitchen exhaust and cover pans while cooking',
        subtitle: 'Sizzling tadka and frying quickly fill closed rooms with cooking smoke.',
        details:
          'Switch on your chimney or exhaust fan 2 minutes before lighting the stove, keep lids on pans, and leave the fan running for 10 minutes after cooking.',
      },
      hi: {
        title: 'तड़का व खाना बनाते समय एग्जॉस्ट फैन चलाएं',
        subtitle: 'तेज तड़के व तलने से रसोई में धुआं और तेल के कण तेजी से बढ़ते हैं।',
        details:
          'गैस जलाने से 2 मिनट पहले चिमनी या एग्जॉस्ट चालू करें, कड़ाही पर ढक्कन रखें और खाना बनने के 10 मिनट बाद तक फैन चलने दें।',
      },
    },
    {
      id: 'hack-no-indoor-smoke',
      badge: () => 'Smoke-free home',
      iconName: 'smoke_free',
      en: {
        title: 'Skip incense sticks and smoke coils on hazy days',
        subtitle: 'Smoke from burning sticks gets trapped inside when outer windows are shut.',
        details:
          'When winter windows stay closed, burning smoke lingers for hours. Use window mesh screens or smoke-free mosquito options until outside air clears.',
      },
      hi: {
        title: 'खराब हवा वाले दिनों में अगरबत्ती, धूप व कॉइल से बचें',
        subtitle: 'बंद कमरे में धूप या कॉइल का धुआं अंदर ही अटक जाता है।',
        details:
          'जब बाहर की हवा खराब हो तो कमरे बंद रहते हैं। ऐसे में अगरबत्ती या मच्छर कॉइल की जगह बिना धुएं वाले जाली या लिक्विड विकल्प चुनें।',
      },
    },
    {
      id: 'hack-diy-filter',
      badge: () => 'Optional filtration tip',
      iconName: 'mode_fan',
      en: {
        title: 'Box-fan with MERV-13 / HEPA filter pad (verify motor airflow)',
        subtitle: 'Can help capture coarse and fine room dust when sealed properly; supervise while running.',
        details:
          'Only attach a proper HVAC/HEPA replacement pad sealed flush around a sturdy box fan intake so air passes through the media rather than around edges. Stop immediately if the fan motor runs hot or strains.',
      },
      hi: {
        title: 'सही फिटेड HEPA/MERV फिल्टर पैड के साथ बॉक्स फैन (सावधानी सहित)',
        subtitle: 'सीधी सील होने पर बंद कमरे की धूल छानने में मददगार; चलाते समय पंखे की जांच रखें।',
        details:
          'केवल उचित HEPA या MERV फिल्टर पैड को बॉक्स फैन के पिछले हिस्से पर किनारे सील करके लगाएं। यदि पंखे की मोटर ज्यादा गरम हो या आवाज बदले तो तुरंत बंद करें।',
      },
    },
  ];
}

export const ROUTINE_HABIT_IDS = [
  'hack-ventilation',
  'hack-damp-mop',
  'hack-kitchen-exhaust',
  'hack-outdoor-shift',
] as const;

/** Counts completed daily routine habits consistently across Today and My Habits views. */
export function countCompletedRoutineHabits(completedHackIds: readonly string[]): number {
  const routineSet = new Set<string>(ROUTINE_HABIT_IDS);
  return completedHackIds.filter((id) => routineSet.has(id)).length;
}

/**
 * Builds localized, low-cost indoor air defense tips synced with today's cleanest ventilation window.
 */
export function getIndoorDefenseTips(
  assessment: AirQualityAssessment | null,
  language: LanguageCode
): readonly IndoorDefenseTip[] {
  const isElevatedSmog = (assessment?.cpcb.aqi ?? 0) >= 201;
  const usableWindow =
    assessment && assessment.provenance?.freshness === 'fresh' && !isElevatedSmog
      ? assessment.bestWindow
      : null;
  const startHourLabel = usableWindow?.startHourLabel ?? 'a reliable window';
  const endHourLabel = usableWindow?.endHourLabel ?? 'is available';
  const exposureReductionPct = usableWindow?.exposureReductionPct ?? null;
  return buildTipTemplates(startHourLabel, endHourLabel).map((tpl) => ({
    id: tpl.id,
    badge: tpl.badge(exposureReductionPct),
    iconName: tpl.iconName,
    ...tpl[language],
  }));
}

/**
 * Returns daily family checklist habits tracked on the My Habits impact ledger.
 */
export function getRoutineChecklistItems(
  assessment: AirQualityAssessment | null,
  language: LanguageCode
): readonly RoutineChecklistItem[] {
  const isHi = language === 'hi';
  const isElevatedSmog = (assessment?.cpcb.aqi ?? 0) >= 201;
  const usableWindow =
    assessment && assessment.provenance?.freshness === 'fresh' && !isElevatedSmog
      ? assessment.bestWindow
      : null;
  let ventilationLabel = 'Kept outer windows shut when outside haze is elevated';
  if (isHi) {
    ventilationLabel = 'बाहर धुंध अधिक होने पर खिड़कियां बंद रखीं';
    if (usableWindow) {
      ventilationLabel = `केवल साफ समय (${usableWindow.startHourLabel}-${usableWindow.endHourLabel}) में खिड़कियां खोलीं`;
    }
  } else if (usableWindow) {
    ventilationLabel = `Aired rooms during ${usableWindow.startHourLabel}-${usableWindow.endHourLabel} only`;
  }
  return [
    {
      id: 'hack-ventilation',
      label: ventilationLabel,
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
}
