import type {
  ActionTriageItem,
  AirQualityAssessment,
  HouseholdProfileId,
  ImpactMathEstimate,
} from '@/types/airQuality';

interface OutdoorTriageCopy {
  readonly title: string;
  readonly hi: string;
  readonly summary: string;
  readonly hindiSummary: string;
}

function windowRange(assessment: AirQualityAssessment): string | null {
  if (assessment.provenance?.freshness !== 'fresh') return null;
  const window = assessment.bestWindow;
  return window ? `${window.startHourLabel}-${window.endHourLabel}` : null;
}

function getKidsTriage(
  assessment: AirQualityAssessment,
  isHighSmog: boolean,
  isModerate: boolean
): OutdoorTriageCopy {
  const { cpcb } = assessment;
  const range = windowRange(assessment);
  let title = 'Wait for a reliable cleaner-air forecast';
  let hi = 'विश्वसनीय साफ हवा का पूर्वानुमान मिलने तक प्रतीक्षा करें';
  let summary = 'A reliable cleaner-air window is not available right now.';
  let hindiSummary = 'अभी विश्वसनीय साफ हवा का समय उपलब्ध नहीं है।';
  if (isHighSmog) {
    title = 'Keep children’s games indoors today';
    hi = 'आज बच्चों का खेल घर के अंदर रखें';
    summary = `Today’s air score (${cpcb.aqi}, ${cpcb.label}) can irritate growing lungs during active running. Pick indoor games.`;
    hindiSummary = `आज वायु स्तर (${cpcb.aqi}, ${cpcb.hindiLabel}) तेज भागदौड़ में बच्चों की सांस पर असर डाल सकता है। घर के अंदर खेलें।`;
  } else if (range) {
    title = isModerate ? `Plan outdoor play for ${range}` : `Use the cleaner forecast window for outdoor play: ${range}`;
    hi = `बच्चों को ${range} के बीच ही बाहर भेजें`;
    summary = `Air is comparatively fresher between ${range}.`;
    hindiSummary = `${range} के बीच हवा तुलनात्मक रूप से ज्यादा साफ रह सकती है।`;
  }
  return {
    title,
    hi,
    summary,
    hindiSummary,
  };
}

function getAsthmaTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const { cpcb } = assessment;
  const hasWindow = Boolean(windowRange(assessment));
  let title = 'Keep activity light until a cleaner window is reliable';
  let summary = 'Avoid time-specific outdoor plans until the forecast is reliable.';
  let hindiSummary = 'पूर्वानुमान विश्वसनीय होने तक समय-विशेष की बाहरी योजना न बनाएं।';
  if (isHighSmog) {
    title = 'Skip outdoor workouts; keep prescribed support handy';
    summary = `Higher ${cpcb.dominantLabel.toLowerCase()} today can irritate sensitive airways. Avoid strenuous outdoor activity.`;
    hindiSummary = 'आज धूल व धुंध संवेदनशील सांस की नलियों को परेशान कर सकती है। बाहर कठिन व्यायाम न करें।';
  } else if (hasWindow) {
    title = 'Do light errands only in cleaner hours';
    summary = 'Avoid standing near busy traffic signals during chilly morning and evening rush hours.';
    hindiSummary = 'सुबह और शाम के ट्रैफिक पीक समय में भीड़भाड़ वाले चौराहों से बचें।';
  }
  return {
    title,
    hi: isHighSmog ? 'बाहर व्यायाम न करें; डॉक्टर की बताई सहायता साथ रखें' : 'केवल साफ हवा के समय हल्के काम करें',
    summary,
    hindiSummary,
  };
}

function getElderlyTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const bestWindow = assessment.provenance?.freshness === 'fresh' ? assessment.bestWindow : null;
  const range = windowRange(assessment);
  let title = 'Wait for a reliable cleaner-air window before walking';
  let hi = 'विश्वसनीय साफ हवा का समय मिलने तक सैर टालें';
  let summary = 'A reliable cleaner-air window is not available, so no exposure estimate is shown.';
  let hindiSummary = 'विश्वसनीय साफ हवा का समय उपलब्ध नहीं है, इसलिए असर का अनुमान नहीं दिखाया गया है।';
  if (isHighSmog) {
    title = 'Skip early morning walks; stretch inside';
    hi = 'सुबह की सैर टालें; घर के भीतर हल्का व्यायाम करें';
    summary = 'Cooler air can trap smoke and dust near ground level. Stretch at home or wait for a better window.';
    hindiSummary = 'सुबह-शाम ठंडी हवा में धुआं जमीन के करीब अटक सकता है। घर के अंदर हल्का योग करें या साफ समय का इंतजार करें।';
  } else if (range) {
    title = `Move daily walk to ${range}`;
    hi = `टहलने का समय बदलकर ${range} करें`;
    summary = bestWindow
      ? `Choosing today’s cleaner hours is estimated to reduce dusty air exposure by around ${bestWindow.exposureReductionPct}%.`
      : summary;
    hindiSummary = bestWindow
      ? `सबसे साफ समय में टहलने से गंदी हवा का असर करीब ${bestWindow.exposureReductionPct}% कम होने का अनुमान है।`
      : hindiSummary;
  }
  return {
    title,
    hi,
    summary,
    hindiSummary,
  };
}

function getCommuterTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const range = windowRange(assessment);
  let title = 'Keep road travel essential until the forecast is reliable';
  let summary = 'Avoid time-specific travel claims until the forecast is reliable.';
  let hindiSummary = 'पूर्वानुमान विश्वसनीय होने तक समय-विशेष की यात्रा सलाह नहीं दी गई है।';
  if (isHighSmog) {
    title = 'Wear a snug N95 mask on road stretches';
    summary = 'Traffic junctions can trap extra exhaust fumes. Use a well-fitted mask for essential road travel.';
    hindiSummary = 'ट्रैफिक जाम में गाड़ियों का धुआं ज्यादा रहता है। जरूरी यात्रा में अच्छी तरह फिट मास्क पहनें।';
  } else if (range) {
    title = `Plan road travel near ${range}`;
    summary = `Road travel is comparatively easier around ${range}.`;
    hindiSummary = `${range} के आसपास सड़कों पर सांस लेना अपेक्षाकृत आसान रह सकता है।`;
  }
  return {
    title,
    hi: isHighSmog ? 'सड़क यात्रा में अच्छी तरह फिट N95 मास्क पहनें' : 'विश्वसनीय साफ समय में यात्रा की योजना बनाएं',
    summary,
    hindiSummary,
  };
}

function getGeneralTriage(
  assessment: AirQualityAssessment,
  isHighSmog: boolean,
  isModerate: boolean
): OutdoorTriageCopy {
  const { cpcb } = assessment;
  const range = windowRange(assessment);
  let title = 'Wait for a reliable cleaner-air forecast';
  let hi = 'विश्वसनीय साफ हवा का पूर्वानुमान मिलने तक प्रतीक्षा करें';
  let summary = 'A reliable cleaner-air window is not available right now.';
  let hindiSummary = 'अभी विश्वसनीय साफ हवा का समय उपलब्ध नहीं है।';
  if (isHighSmog) {
    title = 'Move heavy exercise indoors today';
    hi = 'आज कठिन व्यायाम घर के अंदर करें';
    summary = `Air quality is ${cpcb.label} (${cpcb.aqi}): keep strenuous workouts indoors to reduce exposure.`;
    hindiSummary = `वायु स्तर ${cpcb.hindiLabel} (${cpcb.aqi}) है: भारी कसरत घर के भीतर करने से संपर्क कम होगा।`;
  } else if (range) {
    title = isModerate ? `Step out between ${range}` : `Prefer outdoor plans around ${range}`;
    hi = `${range} के बीच बाहर निकलें`;
    summary = `Comparatively cleaner air is forecast around ${range}.`;
    hindiSummary = `${range} के बीच हवा तुलनात्मक रूप से ज्यादा साफ रह सकती है।`;
  }
  return {
    title,
    hi,
    summary,
    hindiSummary,
  };
}

/**
 * Computes transparent habit-based estimates only when PM2.5 and forecast inputs exist.
 * Missing environmental inputs produce an unavailable estimate, never a fabricated zero claim.
 */
export function calculateHouseholdImpact(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId,
  completedActionsCount: number,
  sharedCommuteTrips: number
): ImpactMathEstimate {
  const commuteCo2SavedKg = Number((Math.max(0, sharedCommuteTrips) * 1.68).toFixed(1));
  const hasReliableInputs =
    assessment.provenance?.freshness === 'fresh' &&
    assessment.pollutants.pm25 !== null &&
    assessment.bestWindow !== null;
  if (!hasReliableInputs) {
    return {
      inhaledPm25SavedUg: 0,
      exposureReductionPct: 0,
      commuteCo2SavedKg,
      hasReliableInputs: false,
      assumptions: [
        'Exposure estimate is unavailable because current PM2.5 or forecast window data is incomplete or stale.',
        'Commute CO2e avoided assumes replacing a 12 km solo petrol car trip (~140 g CO2e/km) with public or shared transit (net estimate ~1.68 kg CO2e). Two-wheelers emit substantially less per km.',
      ],
      hindiAssumptions: [
        'ताजा PM2.5 या पूर्वानुमान डेटा अधूरा या पुराना होने के कारण संपर्क कमी का अनुमान उपलब्ध नहीं है।',
        'यात्रा CO2e बचत अनुमान 12 km अकेली पेट्रोल कार (~140 g/km) की जगह मेट्रो/साझा वाहन पर आधारित है (~1.68 kg CO2e)। दुपहिया वाहन में उत्सर्जन कम होता है।',
      ],
    };
  }

  const normalizedActions = Math.min(4, Math.max(0, completedActionsCount));
  const pm25 = Math.max(5, assessment.pollutants.pm25 ?? 5);
  const windowSavingsFraction = Math.max(
    0,
    (assessment.bestWindow?.exposureReductionPct ?? 0) / 100
  );
  const outdoorShiftShare = normalizedActions === 0 ? 0 : Math.min(1, normalizedActions / 2);
  const activityReductionUg = 1.5 * pm25 * windowSavingsFraction * outdoorShiftShare;
  const isSensitive = profile === 'kids' || profile === 'elderly' || profile === 'asthma';
  const indoorHours = isSensitive ? 10 : 8;
  const indoorProgressShare = normalizedActions / 4;
  const indoorMitigationUg = 0.45 * indoorHours * pm25 * (0.68 - 0.42) * indoorProgressShare;
  const totalUgSaved = Math.round(activityReductionUg + indoorMitigationUg);
  const baselineDailyDoseUg = Math.max(1, 10.8 * pm25 * 0.68 + 1.5 * pm25);

  return {
    inhaledPm25SavedUg: totalUgSaved,
    exposureReductionPct: Math.min(65, Math.round((totalUgSaved / baselineDailyDoseUg) * 100)),
    commuteCo2SavedKg,
    hasReliableInputs: true,
    assumptions: [
      'Calculated estimate (not measured personal dose): compares an active 1-hour outdoor block (~1.5 m3 air breathed) shifted to the cleanest 3-hour forecast window.',
      'Indoor actions (closing hazy outer windows, damp mopping, kitchen exhaust) scale proportionally across 4 daily steps assuming an adult indoor ventilation rate of ~0.45 m3/h and modelled I/O drop from 0.68 to 0.42.',
      'Commute CO2e avoided (1.68 kg/trip) models replacing a 12 km solo petrol car trip (~140 g CO2e/km); transit emissions vary by route and vehicle type.',
    ],
    hindiAssumptions: [
      'गणना आधारित अनुमान (प्रत्यक्ष मेडिकल माप नहीं): 1 घंटे की बाहरी गतिविधि (~1.5 m3 सांस) को दिन के सबसे साफ 3-घंटे के पूर्वानुमान समय में बदलने पर आधारित।',
      'घर के 4 सुरक्षा कदमों (खिड़की प्रबंधन, गीला पोंछा, रसोई एग्जॉस्ट, व्यायाम समय) पर 0.45 m3/घंटा वयस्क सांस दर और 0.68 से 0.42 इनडोर-आउटडोर अनुपात से आनुपातिक अनुमान।',
      'यात्रा CO2e बचत (~1.68 kg/यात्रा) 12 km अकेली पेट्रोल कार की जगह मेट्रो/बस या कारपूल मानकर जोड़ी गई है; असल बचत वाहन के अनुसार अलग हो सकती है।',
    ],
  };
}

/** Produces three context-aware daily family action steps from CPCB telemetry. */
export function buildPersonalizedTriage(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId
): readonly ActionTriageItem[] {
  const { cpcb } = assessment;
  const isVeryHighSmog = cpcb.aqi >= 301;
  const bestWindow =
    assessment.provenance?.freshness === 'fresh' && !isVeryHighSmog
      ? assessment.bestWindow
      : null;
  const isHighSmog = cpcb.aqi >= 201;
  const isModerate = cpcb.aqi >= 101 && cpcb.aqi < 201;
  const outdoorBuilders: Record<HouseholdProfileId, () => OutdoorTriageCopy> = {
    kids: () => getKidsTriage(assessment, isHighSmog, isModerate),
    asthma: () => getAsthmaTriage(assessment, isHighSmog),
    elderly: () => getElderlyTriage(assessment, isHighSmog),
    commuter: () => getCommuterTriage(assessment, isHighSmog),
    general: () => getGeneralTriage(assessment, isHighSmog, isModerate),
  };
  const outdoor = outdoorBuilders[profile]();
  let homeTitle = 'Keep outer windows shut during haze; damp mop settled dust';
  let homeHindiTitle = 'बाहरी धुंध में खिड़कियां बंद रखें; रसोई एग्जॉस्ट और गीला पोंछा अपनाएं';
  if (isVeryHighSmog) {
    homeTitle = 'Keep windows sealed; run kitchen exhaust & damp-mop indoors';
    homeHindiTitle = 'खिड़कियां बंद रखें; रसोई एग्जॉस्ट चलाएं और गीला पोंछा लगाएं';
  } else if (isHighSmog) {
    homeTitle = 'Keep outer windows closed; run kitchen exhaust & damp mop';
  } else if (bestWindow) {
    homeTitle = `Open windows ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}; damp mop`;
    homeHindiTitle = `खाना बनाते समय एग्जॉस्ट चलाएं; ${bestWindow.startHourLabel} पर खिड़की खोलें`;
  }
  let impactBadge = 'Forecast unavailable';
  let hindiImpactBadge = 'पूर्वानुमान उपलब्ध नहीं';
  if (bestWindow) {
    impactBadge = `${bestWindow.exposureReductionPct}% cleaner timing estimate`;
    hindiImpactBadge = `${bestWindow.exposureReductionPct}% साफ समय का अनुमान`;
  } else if (isVeryHighSmog) {
    impactBadge = 'Stay indoors';
    hindiImpactBadge = 'घर के अंदर रहें';
  }
  return [
    {
      id: 'triage-outdoor',
      category: 'outdoor',
      title: outdoor.title,
      hindiTitle: outdoor.hi,
      summary: outdoor.summary,
      hindiSummary: outdoor.hindiSummary,
      impactBadge,
      hindiImpactBadge,
      tone: 'tertiary',
    },
    {
      id: 'triage-commute',
      category: 'commute',
      title: isHighSmog ? 'Combine errands; take Metro or shared ride' : 'Pick Metro, bus, or carpool for longer rides',
      hindiTitle: isHighSmog ? 'अनावश्यक वाहन यात्रा रोकें; मेट्रो या शेयर राइड चुनें' : 'सार्वजनिक या साझा परिवहन चुनें',
      summary: 'Swapping a 12 km solo petrol car drive for Metro or carpool is estimated to avoid ~1.68 kg CO2e and reduce curbside exhaust exposure.',
      hindiSummary: '12 km की अकेली पेट्रोल कार यात्रा की जगह मेट्रो या बस चुनने से ~1.68 kg CO2e उत्सर्जन कम होने का अनुमान है।',
      impactBadge: '~1.68 kg CO2e estimate',
      hindiImpactBadge: '~1.68 kg CO2e अनुमान',
      tone: 'primary',
    },
    {
      id: 'triage-home',
      category: 'home',
      title: homeTitle,
      hindiTitle: homeHindiTitle,
      summary: 'Avoid indoor incense smoke and use a damp mop instead of a dry broom so settled floor dust stays out of breathing air.',
      hindiSummary: 'घर के अंदर अगरबत्ती या धूप से बचें और सूखे झाड़ू की जगह गीले पोंछे से सफाई करें।',
      impactBadge: 'How estimated below',
      hindiImpactBadge: 'गणना का तरीका नीचे देखें',
      tone: 'secondary',
    },
  ];
}
