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
        'Exposure estimate unavailable because current PM2.5 or forecast window data is missing.',
        'Commute estimate assumes one 12 km shared or public-transit substitution avoids about 1.68 kg CO2e.',
      ],
    };
  }

  const pm25 = Math.max(5, assessment.pollutants.pm25 ?? 5);
  const windowSavingsFraction = Math.max(0.12, (assessment.bestWindow?.exposureReductionPct ?? 0) / 100);
  const activityReductionUg = completedActionsCount > 0 ? 1.5 * pm25 * windowSavingsFraction : 0;
  const isSensitive = profile === 'kids' || profile === 'elderly' || profile === 'asthma';
  const indoorHours = isSensitive ? 10 : 8;
  const indoorMitigationUg = completedActionsCount >= 2 ? 0.45 * indoorHours * pm25 * (0.68 - 0.42) : 0;
  const totalUgSaved = Math.round(activityReductionUg + indoorMitigationUg);
  const baselineDailyDoseUg = Math.max(1, 10.8 * pm25 * 0.68 + 1.5 * pm25);

  return {
    inhaledPm25SavedUg: totalUgSaved,
    exposureReductionPct: Math.min(65, Math.round((totalUgSaved / baselineDailyDoseUg) * 100)),
    commuteCo2SavedKg,
    hasReliableInputs: true,
    assumptions: [
      'Active outdoor breathing takes in about 3x more air per hour than resting indoors.',
      'Closing windows during haze, wet-mopping, and running kitchen exhaust are modeled as lowering indoor dust entry.',
      'Taking Metro, bus, or carpool instead of a solo 12 km trip is modeled as avoiding about 1.68 kg CO2e per ride.',
    ],
  };
}

/** Produces three context-aware daily family action steps from CPCB telemetry. */
export function buildPersonalizedTriage(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId
): readonly ActionTriageItem[] {
  const { cpcb } = assessment;
  const bestWindow = assessment.provenance?.freshness === 'fresh' ? assessment.bestWindow : null;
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
  let homeTitle = 'Damp mop and wait for a reliable window before airing rooms';
  let homeHindiTitle = 'खाना बनाते समय एग्जॉस्ट चलाएं; विश्वसनीय समय मिलने तक खिड़कियां बंद रखें';
  if (isHighSmog) {
    homeTitle = 'Run kitchen exhaust; wait for a reliable window to air rooms';
  } else if (bestWindow) {
    homeTitle = `Open windows ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}; damp mop`;
    homeHindiTitle = `खाना बनाते समय एग्जॉस्ट चलाएं; ${bestWindow.startHourLabel} पर खिड़की खोलें`;
  }
  return [
    {
      id: 'triage-outdoor',
      category: 'outdoor',
      title: outdoor.title,
      hindiTitle: outdoor.hi,
      summary: outdoor.summary,
      hindiSummary: outdoor.hindiSummary,
      impactBadge: bestWindow ? `${bestWindow.exposureReductionPct}% cleaner timing estimate` : 'Forecast unavailable',
      hindiImpactBadge: bestWindow ? `${bestWindow.exposureReductionPct}% साफ समय का अनुमान` : 'पूर्वानुमान उपलब्ध नहीं',
      tone: 'tertiary',
    },
    {
      id: 'triage-commute',
      category: 'commute',
      title: isHighSmog ? 'Combine errands; take Metro or shared ride' : 'Pick Metro, bus, or carpool for longer rides',
      hindiTitle: isHighSmog ? 'अनावश्यक वाहन यात्रा रोकें; मेट्रो या शेयर राइड चुनें' : 'सार्वजनिक या साझा परिवहन चुनें',
      summary: 'Swapping one 12 km solo drive for Metro or bus is modeled as avoiding about 1.68 kg CO2e and cuts roadside smoke.',
      hindiSummary: '12 km की अकेली कार या बाइक यात्रा की जगह मेट्रो या बस लेने से लगभग 1.68 kg CO2e बचने का अनुमान है।',
      impactBadge: '1.68 kg CO2e / trip estimate',
      hindiImpactBadge: '1.68 kg CO2e / यात्रा का अनुमान',
      tone: 'primary',
    },
    {
      id: 'triage-home',
      category: 'home',
      title: homeTitle,
      hindiTitle: homeHindiTitle,
      summary: 'Skip incense smoke indoors and use a damp mop instead of a dry broom so settled dust is less likely to become airborne.',
      hindiSummary: 'घर के अंदर अगरबत्ती या धूप से बचें और सूखे झाड़ू की जगह गीले पोंछे से सफाई करें।',
      impactBadge: 'Indoor dust estimate explained below',
      hindiImpactBadge: 'घरेलू धूल का अनुमान नीचे समझाया गया है',
      tone: 'secondary',
    },
  ];
}
