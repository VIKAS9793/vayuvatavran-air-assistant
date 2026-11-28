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

/**
 * Builds localized, low-cost indoor air defense tips synced with today's cleanest ventilation window.
 */
export function getIndoorDefenseTips(
  assessment: AirQualityAssessment,
  language: LanguageCode
): readonly IndoorDefenseTip[] {
  const isHi = language === 'hi';
  const { bestWindow } = assessment;

  return [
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
}

/**
 * Returns daily family checklist habits tracked on the My Habits impact ledger.
 */
export function getRoutineChecklistItems(
  assessment: AirQualityAssessment,
  language: LanguageCode
): readonly RoutineChecklistItem[] {
  const isHi = language === 'hi';
  return [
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
}
