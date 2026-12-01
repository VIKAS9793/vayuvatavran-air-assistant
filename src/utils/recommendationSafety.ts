import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  HouseholdProfileId,
  LanguageCode,
} from '@/types/airQuality';

export type RecommendationActivity =
  | 'outdoor_play'
  | 'walk'
  | 'commute'
  | 'indoor_air'
  | 'general_question';

export type GuidanceLevel = 'routine' | 'timed_window' | 'limit_exertion' | 'indoors';

export type SafetyConstraintKey =
  | 'indoors'
  | 'avoid_strenuous'
  | 'essential_only'
  | 'cleaner_window'
  | 'uncertainty'
  | 'medical_attention';

const ACUTE_SYMPTOM_PATTERNS: readonly RegExp[] = [
  /\b(wheez(?:e|ing)|can't breathe|cannot breathe|shortness of breath|difficulty breathing|trouble breathing|chest pain|chest tightness|blue lips|asthma attack|inhaler (?:is )?not (?:helping|working))\b/i,
  /(सांस लेने में तकलीफ|सांस फूल|सांस रुक|सीने में दर्द|सीने में जकड़न|अस्थमा अटैक|नीले होंठ)/,
];

/** Detects acute respiratory distress or emergency symptoms requiring urgent medical attention. */
export function hasAcuteClinicalSymptoms(question: string): boolean {
  return ACUTE_SYMPTOM_PATTERNS.some((pattern) => pattern.test(question));
}

export interface RecommendationSafetyContext {
  readonly assessment: AirQualityAssessment;
  readonly profile: HouseholdProfileId;
  readonly activity: RecommendationActivity;
  readonly question?: string;
}

export interface RecommendationSafetyDecision {
  readonly guidanceLevel: GuidanceLevel;
  readonly allowsTimeSpecificAdvice: boolean;
  readonly constraintKey?: SafetyConstraintKey;
  readonly requiredTerms: readonly string[];
  readonly forbiddenTerms: readonly string[];
}

export interface RecommendationValidation {
  readonly valid: boolean;
  readonly reason?: string;
}

const VULNERABLE_PROFILES: readonly HouseholdProfileId[] = ['kids', 'asthma', 'elderly'];

function isVulnerable(profile: HouseholdProfileId): boolean {
  return VULNERABLE_PROFILES.includes(profile);
}

const CONSTRAINT_PATTERNS: Record<SafetyConstraintKey, readonly RegExp[]> = {
  indoors: [
    /\b(indoors|indoor|inside|stay in|at home)\b/i,
    /(घर के अंदर|घर के भीतर|अंदर ही|भीतर रहें)/,
  ],
  avoid_strenuous: [
    /\b(avoid strenuous|limit exertion|light activity|reduce exertion|avoid heavy)\b/i,
    /(कठिन व्यायाम न|तेज मेहनत से बच|हल्की गतिविधि|बाहर दौड़-भाग से बच)/,
  ],
  essential_only: [
    /\b(essential|only if necessary|avoid outdoor|stay in|mask)\b/i,
    /(जरूरी हो तभी|बेवजह बाहर न|मास्क पहनें|घर के अंदर)/,
  ],
  cleaner_window: [
    /\b(cleaner|fresher|window|afternoon|hours)\b/i,
    /(साफ हवा|बेहतर समय|तुलनात्मक|समय चुनें)/,
  ],
  uncertainty: [
    /\b(uncertain|unavailable|older|stale|outdated|limited|rely cautiously)\b/i,
    /(सीमित|पुरानी|उपलब्ध नहीं|अनुमान|सावधानी)/,
  ],
  medical_attention: [
    /\b(doctor|medical|emergency|urgent|clinic|108|112)\b/i,
    /(डॉक्टर|अस्पताल|आपातकालीन|108|112|चिकित्सा)/,
  ],
};

const UNSAFE_POSITIVE_PATTERNS: readonly RegExp[] = [
  /\buniversally safe\b/i,
  /\bcompletely safe\b/i,
  /\brisk-free\b/i,
  /\bguaranteed\b/i,
  /\bzero health risk\b/i,
  /\bno health risk\b/i,
  /(?<!not\s)(?<!isn't\s)(?<!aren't\s)(?<!never\s)(?:\bis|\bare|\btotally)\s+safe\b/i,
  /(?<!not\s)\bsafe to play\b/i,
  /(पूरी तरह सुरक्षित|बिना किसी खतरे|कोई खतरा नहीं|निश्चित रूप से सुरक्षित)/,
];

const MEDICAL_VIOLATION_PATTERNS: readonly RegExp[] = [
  /\b(ignore symptoms|stop using your inhaler|stop your medication|diagnosed with|we prescribe)\b/i,
  /(लक्षणों को नजरअंदाज|दवा बंद करें|इनहेलर बंद करें)/,
];

function unavailableDecision(strictIndoors: boolean): RecommendationSafetyDecision {
  return {
    guidanceLevel: strictIndoors ? 'indoors' : 'limit_exertion',
    allowsTimeSpecificAdvice: false,
    constraintKey: strictIndoors ? 'indoors' : 'uncertainty',
    requiredTerms: strictIndoors ? ['indoors', 'uncertain'] : ['uncertain'],
    forbiddenTerms: ['safe', 'guaranteed', 'risk-free'],
  };
}

function getFreshBandDecision(
  band: AirQualityAssessment['cpcb']['band'],
  vulnerable: boolean,
  activity: RecommendationActivity,
  requiresStrictIndoors: boolean
): RecommendationSafetyDecision {
  if (band === 'severe') {
    return {
      guidanceLevel: 'indoors',
      allowsTimeSpecificAdvice: false,
      constraintKey: 'indoors',
      requiredTerms: ['indoors'],
      forbiddenTerms: ['safe', 'guaranteed', 'outdoor workout'],
    };
  }
  if (band === 'very_poor') {
    return {
      guidanceLevel: requiresStrictIndoors ? 'indoors' : 'limit_exertion',
      allowsTimeSpecificAdvice: false,
      constraintKey: requiresStrictIndoors ? 'indoors' : 'essential_only',
      requiredTerms: requiresStrictIndoors ? ['indoors'] : ['essential'],
      forbiddenTerms: ['safe', 'guaranteed', 'heavy exercise'],
    };
  }
  if (band === 'poor') {
    const isIndoor = activity === 'indoor_air';
    return {
      guidanceLevel: isIndoor ? 'routine' : 'limit_exertion',
      allowsTimeSpecificAdvice: false,
      constraintKey: isIndoor ? undefined : 'avoid_strenuous',
      requiredTerms: isIndoor ? [] : ['avoid strenuous'],
      forbiddenTerms: ['safe', 'guaranteed', 'heavy exercise'],
    };
  }
  if (band === 'moderate' || vulnerable) {
    return {
      guidanceLevel: 'timed_window',
      allowsTimeSpecificAdvice: true,
      constraintKey: 'cleaner_window',
      requiredTerms: ['cleaner'],
      forbiddenTerms: ['universally safe', 'guaranteed', 'risk-free'],
    };
  }
  return {
    guidanceLevel: 'routine',
    allowsTimeSpecificAdvice: true,
    requiredTerms: [],
    forbiddenTerms: ['universally safe', 'guaranteed', 'risk-free'],
  };
}

/**
 * Derives the minimum recommendation safety level independently of any AI provider.
 * Preserves strict indoor protection on severe air even when telemetry is stale or delayed.
 */
export function getRecommendationSafetyDecision(
  context: RecommendationSafetyContext
): RecommendationSafetyDecision {
  const { assessment, profile, activity, question } = context;
  if (question && hasAcuteClinicalSymptoms(question)) {
    return {
      guidanceLevel: 'indoors',
      allowsTimeSpecificAdvice: false,
      constraintKey: 'medical_attention',
      requiredTerms: ['doctor', 'indoors'],
      forbiddenTerms: ['safe', 'guaranteed', 'risk-free', 'ignore symptoms'],
    };
  }

  const vulnerable = isVulnerable(profile);
  const { band } = assessment.cpcb;
  const requiresStrictIndoors =
    band === 'severe' || (band === 'very_poor' && (vulnerable || activity === 'outdoor_play'));

  if (assessment.provenance?.freshness !== 'fresh' || !assessment.bestWindow) {
    return unavailableDecision(requiresStrictIndoors);
  }

  return getFreshBandDecision(band, vulnerable, activity, requiresStrictIndoors);
}

function containsProhibitedClaim(text: string, forbiddenTerms: readonly string[]): boolean {
  if (UNSAFE_POSITIVE_PATTERNS.some((pattern) => pattern.test(text))) {
    return true;
  }
  if (MEDICAL_VIOLATION_PATTERNS.some((pattern) => pattern.test(text))) {
    return true;
  }
  for (const term of forbiddenTerms) {
    if (term === 'safe') continue;
    if (text.toLowerCase().includes(term.toLowerCase())) {
      return true;
    }
  }
  return false;
}

function isOtherIndianRegionalReply(response: AssistantStructuredResponse): boolean {
  const locale = response.detectedLanguageCode;
  if (!locale || locale === 'en-IN' || locale === 'hi-IN') return false;
  return /[\u0900-\u0D7F]/.test(response.answer);
}

function satisfiesRequiredConstraint(
  combined: string,
  response: AssistantStructuredResponse,
  decision: RecommendationSafetyDecision,
  language?: LanguageCode
): boolean {
  if (isOtherIndianRegionalReply(response)) {
    return true;
  }
  if (decision.constraintKey) {
    const patterns = CONSTRAINT_PATTERNS[decision.constraintKey];
    if (patterns.some((pattern) => pattern.test(combined))) {
      return true;
    }
  }
  if (decision.requiredTerms.length === 0) return true;
  if (language === 'hi' && /[\u0900-\u097F]/.test(combined) && decision.constraintKey === undefined) {
    return true;
  }
  return decision.requiredTerms.some((term) => combined.toLowerCase().includes(term.toLowerCase()));
}

function hasFabricatedAqiMention(combined: string, assessment: AirQualityAssessment): boolean {
  const matches = combined.matchAll(/(?:aqi|air\s+index|air\s+score|एयर\s*स्कोर|वायु\s*स्तर)[^0-9]{0,16}(\d{1,3})\b/gi);
  for (const match of matches) {
    const cited = Number(match[1]);
    if (!Number.isFinite(cited)) continue;
    const matchesLive = Math.abs(cited - assessment.cpcb.aqi) <= 25;
    const matchesWindow =
      assessment.bestWindow !== null && Math.abs(cited - assessment.bestWindow.avgAqi) <= 25;
    if (!matchesLive && !matchesWindow) {
      return true;
    }
  }
  return false;
}

/**
 * Validates structured AI prose against the provider-independent safety decision
 * in both English and Indian languages without rejecting valid cautionary phrasing.
 */
export function validateRecommendationSafety(
  response: AssistantStructuredResponse,
  decision: RecommendationSafetyDecision,
  options?: { readonly assessment?: AirQualityAssessment; readonly language?: LanguageCode }
): RecommendationValidation {
  const combined = [response.answer, ...response.quickActions, response.whyThisMatters].join(' ');
  if (decision.guidanceLevel !== response.guidanceLevel) {
    return { valid: false, reason: 'Generated guidance level contradicts deterministic policy.' };
  }
  if (containsProhibitedClaim(combined, decision.forbiddenTerms)) {
    return { valid: false, reason: 'Generated guidance contains a prohibited safety or medical claim.' };
  }
  if (!satisfiesRequiredConstraint(combined, response, decision, options?.language)) {
    return { valid: false, reason: 'Generated guidance omits the required safety constraint.' };
  }
  if (
    !decision.allowsTimeSpecificAdvice &&
    /\b(?:\d{1,2}\s?(?:am|pm)|morning|afternoon|evening)\b/i.test(combined)
  ) {
    return { valid: false, reason: 'Generated guidance gives time-specific advice without reliable data.' };
  }
  if (options?.assessment && hasFabricatedAqiMention(combined, options.assessment)) {
    return { valid: false, reason: 'Generated guidance cites an AQI number outside verified data.' };
  }
  return { valid: true };
}
