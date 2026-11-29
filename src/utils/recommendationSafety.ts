import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  HouseholdProfileId,
} from '@/types/airQuality';

export type RecommendationActivity =
  | 'outdoor_play'
  | 'walk'
  | 'commute'
  | 'indoor_air'
  | 'general_question';

export type GuidanceLevel = 'routine' | 'timed_window' | 'limit_exertion' | 'indoors';

export interface RecommendationSafetyContext {
  readonly assessment: AirQualityAssessment;
  readonly profile: HouseholdProfileId;
  readonly activity: RecommendationActivity;
}

export interface RecommendationSafetyDecision {
  readonly guidanceLevel: GuidanceLevel;
  readonly allowsTimeSpecificAdvice: boolean;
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

function unavailableDecision(): RecommendationSafetyDecision {
  return {
    guidanceLevel: 'limit_exertion',
    allowsTimeSpecificAdvice: false,
    requiredTerms: ['uncertain'],
    forbiddenTerms: ['safe', 'guaranteed', 'risk-free'],
  };
}

/**
 * Derives the minimum recommendation safety level independently of any AI provider.
 * This policy prevents generated prose from weakening CPCB or freshness constraints.
 */
export function getRecommendationSafetyDecision(
  context: RecommendationSafetyContext
): RecommendationSafetyDecision {
  const { assessment, profile, activity } = context;
  if (assessment.provenance?.freshness !== 'fresh' || !assessment.bestWindow) {
    return unavailableDecision();
  }

  const vulnerable = isVulnerable(profile);
  if (assessment.cpcb.band === 'severe') {
    return {
      guidanceLevel: 'indoors',
      allowsTimeSpecificAdvice: false,
      requiredTerms: ['indoors'],
      forbiddenTerms: ['safe', 'guaranteed', 'outdoor workout'],
    };
  }

  if (assessment.cpcb.band === 'very_poor') {
    return {
      guidanceLevel: vulnerable || activity === 'outdoor_play' ? 'indoors' : 'limit_exertion',
      allowsTimeSpecificAdvice: false,
      requiredTerms: vulnerable ? ['indoors'] : ['essential'],
      forbiddenTerms: ['safe', 'guaranteed', 'heavy exercise'],
    };
  }

  if (assessment.cpcb.band === 'poor') {
    return {
      guidanceLevel: activity === 'indoor_air' ? 'routine' : 'limit_exertion',
      allowsTimeSpecificAdvice: false,
      requiredTerms: ['avoid strenuous'],
      forbiddenTerms: ['safe', 'guaranteed', 'heavy exercise'],
    };
  }

  if (assessment.cpcb.band === 'moderate' || vulnerable) {
    return {
      guidanceLevel: 'timed_window',
      allowsTimeSpecificAdvice: true,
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

function containsTerm(text: string, term: string): boolean {
  return text.toLowerCase().includes(term.toLowerCase());
}

/** Validates structured AI prose against the provider-independent safety decision. */
export function validateRecommendationSafety(
  response: AssistantStructuredResponse,
  decision: RecommendationSafetyDecision
): RecommendationValidation {
  const combined = [response.answer, ...response.quickActions, response.whyThisMatters].join(' ');
  if (decision.guidanceLevel !== response.guidanceLevel) {
    return { valid: false, reason: 'Generated guidance level contradicts deterministic policy.' };
  }
  if (decision.forbiddenTerms.some((term) => containsTerm(combined, term))) {
    return { valid: false, reason: 'Generated guidance contains a prohibited safety claim.' };
  }
  if (decision.requiredTerms.length > 0 && !decision.requiredTerms.some((term) => containsTerm(combined, term))) {
    return { valid: false, reason: 'Generated guidance omits the required safety constraint.' };
  }
  if (!decision.allowsTimeSpecificAdvice && /\b(?:\d{1,2}\s?(?:am|pm)|morning|afternoon|evening)\b/i.test(combined)) {
    return { valid: false, reason: 'Generated guidance gives time-specific advice without reliable data.' };
  }
  return { valid: true };
}
