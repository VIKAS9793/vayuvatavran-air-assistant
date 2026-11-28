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

function getKidsTriage(assessment: AirQualityAssessment, isHighSmog: boolean, isModerate: boolean): OutdoorTriageCopy {
  const { cpcb, bestWindow } = assessment;
  let title = 'Outdoor park time is safe today';
  if (isHighSmog) title = 'Keep children’s games indoors today';
  else if (isModerate) title = `Plan outdoor play for ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`;

  return {
    title,
    hi: isHighSmog
      ? 'आज बच्चों का खेल घर के अंदर रखें'
      : `बच्चों को ${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के बीच ही बाहर भेजें`,
    summary: isHighSmog
      ? `Today’s air score (${cpcb.aqi}, ${cpcb.label}) can irritate growing lungs during active running. Pick indoor games.`
      : `Air is noticeably fresher between ${bestWindow.startHourLabel} and ${bestWindow.endHourLabel}.`,
    hindiSummary: isHighSmog
      ? `आज वायु स्तर (${cpcb.aqi}, ${cpcb.hindiLabel}) तेज भागदौड़ में बच्चों की सांस पर असर डाल सकता है। घर के अंदर खेलें।`
      : `${bestWindow.startHourLabel} से ${bestWindow.endHourLabel} के बीच हवा तुलनात्मक रूप से ज्यादा साफ रहती है।`,
  };
}

function getAsthmaTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const { cpcb } = assessment;
  return {
    title: isHighSmog ? 'Skip outdoor workouts; keep inhaler handy' : 'Do light errands only in cleaner hours',
    hi: isHighSmog ? 'बाहर व्यायाम न करें; इनहेलर साथ रखें' : 'केवल साफ हवा के समय हल्के काम करें',
    summary: isHighSmog
      ? `Higher ${cpcb.dominantLabel.toLowerCase()} today can trigger tightness. Wear a snug N95 mask if you must step out.`
      : 'Avoid standing near busy traffic signals during chilly morning and evening rush hours.',
    hindiSummary: isHighSmog
      ? 'आज धूल व धुंध सीने में जकड़न बढ़ा सकती है। बाहर जाना जरूरी हो तो फिटेड N95 मास्क पहनें।'
      : 'सुबह और शाम के ट्रैफिक पीक समय में भीड़भाड़ वाले चौराहों से बचें।',
  };
}

function getElderlyTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const { bestWindow } = assessment;
  return {
    title: isHighSmog ? 'Skip early morning walks; stretch inside' : `Move daily walk to ${bestWindow.startHourLabel}`,
    hi: isHighSmog ? 'सुबह की सैर टालें; घर के भीतर हल्का व्यायाम करें' : `टहलने का समय बदलकर ${bestWindow.startHourLabel} करें`,
    summary: isHighSmog
      ? 'Cooler air traps smoke and dust near ground level. Stretch at home or wait for cleaner hours.'
      : `Choosing today’s cleanest hours cuts dusty air breathed by around ${bestWindow.exposureReductionPct}%.`,
    hindiSummary: isHighSmog
      ? 'सुबह-शाम ठंडी हवा में धुआं जमीन के करीब अटक जाता है। घर के अंदर हल्का योग करें या साफ समय का इंतजार करें।'
      : `सबसे साफ समय में टहलने से गंदी हवा का असर करीब ${bestWindow.exposureReductionPct}% कम हो जाता है।`,
  };
}

function getCommuterTriage(assessment: AirQualityAssessment, isHighSmog: boolean): OutdoorTriageCopy {
  const { bestWindow } = assessment;
  return {
    title: isHighSmog ? 'Wear a snug N95 mask on road stretches' : 'Travel outside 6-9 AM and 7-10 PM haze',
    hi: isHighSmog ? 'सड़क यात्रा में फिटेड N95 मास्क पहनें' : 'सुबह/शाम पीक स्मॉग के बाहर यात्रा करें',
    summary: isHighSmog
      ? 'Traffic junctions trap extra exhaust fumes; a snug N95 mask filters fine street dust effectively.'
      : `Roads feel easiest to breathe around ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}.`,
    hindiSummary: isHighSmog
      ? 'ट्रैफिक जाम में गाड़ियों का धुआं ज्यादा रहता है; फिटेड N95 मास्क बारीक धूल से बचाता है।'
      : `${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के आसपास सड़कों पर सांस लेना अपेक्षाकृत आसान रहता है।`,
  };
}

function getGeneralTriage(assessment: AirQualityAssessment, isHighSmog: boolean, isModerate: boolean): OutdoorTriageCopy {
  const { cpcb, bestWindow } = assessment;
  let title = 'Great hours ahead for outdoor plans';
  if (isHighSmog) title = 'Move heavy exercise indoors today';
  else if (isModerate) title = `Step out between ${bestWindow.startHourLabel} and ${bestWindow.endHourLabel}`;

  return {
    title,
    hi: isHighSmog ? 'आज कठिन व्यायाम घर के अंदर करें' : `${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के बीच बाहर निकलें`,
    summary: isHighSmog
      ? `Air quality is ${cpcb.label} (${cpcb.aqi}): keeping strenuous workouts indoors gives your lungs a real break.`
      : `Fresher breeze around ${bestWindow.startHourLabel}-${bestWindow.endHourLabel} brings cleaner air.`,
    hindiSummary: isHighSmog
      ? `वायु स्तर ${cpcb.hindiLabel} (${cpcb.aqi}) है: भारी कसरत घर के भीतर करने से फेफड़ों को आराम मिलता है।`
      : `${bestWindow.startHourLabel}-${bestWindow.endHourLabel} के बीच चलती हवा वातावरण को ज्यादा साफ रखती है।`,
  };
}

/**
 * Habit-based clean-air and emission savings estimator.
 * Computed in deterministic code so numbers remain transparent and consistent.
 */
export function calculateHouseholdImpact(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId,
  completedActionsCount: number,
  sharedCommuteTrips: number
): ImpactMathEstimate {
  const pm25 = Math.max(5, assessment.pollutants.pm25);
  const windowSavingsFraction = Math.max(
    0.12,
    assessment.bestWindow.exposureReductionPct / 100
  );

  const activityReductionUg =
    completedActionsCount > 0 ? 1.5 * pm25 * windowSavingsFraction : 0;

  const isSensitive = profile === 'kids' || profile === 'elderly' || profile === 'asthma';
  const indoorHours = isSensitive ? 10 : 8;
  const indoorMitigationUg =
    completedActionsCount >= 2 ? 0.45 * indoorHours * pm25 * (0.68 - 0.42) : 0;

  const totalUgSaved = Math.round(activityReductionUg + indoorMitigationUg);
  const baselineDailyDoseUg = Math.max(1, 10.8 * pm25 * 0.68 + 1.5 * pm25);
  const reductionPct = Math.min(65, Math.round((totalUgSaved / baselineDailyDoseUg) * 100));
  const commuteCo2SavedKg = Number((Math.max(0, sharedCommuteTrips) * 1.68).toFixed(1));

  return {
    inhaledPm25SavedUg: totalUgSaved,
    exposureReductionPct: reductionPct,
    commuteCo2SavedKg,
    assumptions: [
      'Active outdoor breathing takes in about 3x more air per hour than resting indoors.',
      'Closing windows during morning/night haze, wet-mopping, and running kitchen exhaust cut indoor dust buildup by roughly a third.',
      'Taking the Metro, bus, or carpool instead of a solo 12 km car or bike trip avoids roughly 1.68 kg of carbon emissions per ride.',
    ],
  };
}

/**
 * Produces 3 context-aware daily family action steps tailored to city NAQI and household profile.
 */
export function buildPersonalizedTriage(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId
): readonly ActionTriageItem[] {
  const { cpcb, bestWindow } = assessment;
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

  return [
    {
      id: 'triage-outdoor',
      category: 'outdoor',
      title: outdoor.title,
      hindiTitle: outdoor.hi,
      summary: outdoor.summary,
      hindiSummary: outdoor.hindiSummary,
      impactBadge: `${bestWindow.exposureReductionPct}% cleaner timing`,
      hindiImpactBadge: `${bestWindow.exposureReductionPct}% साफ समय`,
      tone: 'tertiary',
    },
    {
      id: 'triage-commute',
      category: 'commute',
      title: isHighSmog
        ? 'Combine errands; take Metro or shared ride'
        : 'Pick Metro, bus, or carpool for longer rides',
      hindiTitle: isHighSmog
        ? 'अनावश्यक वाहन यात्रा रोकें; मेट्रो या शेयर राइड चुनें'
        : 'सार्वजनिक या साझा परिवहन चुनें',
      summary:
        'Swapping one 12 km solo drive for Metro or bus saves about 1.68 kg of tailpipe pollution and cuts roadside smoke.',
      hindiSummary:
        '12 km की अकेली कार/बाइक यात्रा की जगह मेट्रो या बस लेने से ~1.68 kg धुआं बचता है और सड़क की धूल कम लगती है।',
      impactBadge: '1.68 kg CO2 saved / trip',
      hindiImpactBadge: '1.68 kg कम धुआं / यात्रा',
      tone: 'primary',
    },
    {
      id: 'triage-home',
      category: 'home',
      title: isHighSmog
        ? `Run kitchen exhaust; air rooms at ${bestWindow.startHourLabel}`
        : `Open windows ${bestWindow.startHourLabel}-${bestWindow.endHourLabel}; damp mop`,
      hindiTitle: `खाना बनाते समय एग्जॉस्ट चलाएं; ${bestWindow.startHourLabel} पर खिड़की खोलें`,
      summary:
        'Skip incense smoke indoors and wipe floors with a wet mop instead of a dry broom so settled dust stays down.',
      hindiSummary:
        'घर के अंदर अगरबत्ती/धूप से बचें और सूखे झाड़ू की जगह गीले पोंछे से सफाई करें ताकि धूल हवा में न उड़े।',
      impactBadge: '38% less indoor dust',
      hindiImpactBadge: '38% कम घरेलू धूल',
      tone: 'secondary',
    },
  ];
}
