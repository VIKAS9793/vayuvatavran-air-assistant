import type { LanguageCode } from '@/types/airQuality';

export interface UiMessages {
  readonly common: {
    readonly listen: string;
    readonly stop: string;
    readonly stopAudio: string;
    readonly shareWhatsApp: string;
    readonly closePanelAria: string;
  };
  readonly dataStatus: {
    readonly fresh: string;
    readonly stale: string;
    readonly unavailable: string;
    readonly measured: string;
    readonly modelEstimated: string;
    readonly forecast: string;
    readonly cached: string;
    readonly staleKind: string;
    readonly detailsLabel: string;
    readonly providerLabel: string;
    readonly observedAtLabel: string;
    readonly forecastAtLabel: string;
    readonly refreshedAtLabel: string;
    readonly resolutionLabel: string;
    readonly sourceBasisLabel: string;
    readonly measuredBasisText: string;
    readonly modelBasisText: string;
    readonly stationResolutionText: string;
    readonly coordinateResolutionText: string;
    readonly cityResolutionText: string;
    readonly unknownResolutionText: string;
    readonly refreshBtn: string;
    readonly ageLabel: (minutes: number) => string;
  };
  readonly nav: {
    readonly brandTagline: string;
    readonly watchDemo: string;
    readonly watchDemoShort: string;
    readonly watchDemoAria: string;
    readonly clearSearchAria: string;
    readonly primaryNavAria: string;
    readonly viewsNavAria: string;
    readonly skipToContent: string;
    readonly lightThemeLabel: string;
    readonly darkThemeLabel: string;
    readonly switchToLightAria: string;
    readonly switchToDarkAria: string;
    readonly toggleLangText: string;
    readonly toggleLangAria: string;
    readonly citiesLabel: string;
    readonly searchIndiaBtn: string;
    readonly useGpsBtn: string;
    readonly findingGpsBtn: string;
    readonly useGpsAria: string;
    readonly defaultSourceLabel: string;
  };
  readonly hero: {
    readonly displayTitle: string;
    readonly bestTimeLabel: (start: string, end: string) => string;
    readonly bestTimeUnavailable: string;
    readonly askByVoice: string;
    readonly whyNumbersBtn: string;
    readonly copyAdvisory: string;
    readonly shareAdvisoryAria: string;
    readonly askScheduleAria: string;
    readonly airIndexLabel: string;
    readonly fineDustLabel: string;
    readonly coarseDustLabel: string;
    readonly mainCauseLabel: string;
    readonly breezeLabel: (kmh: number | null) => string;
    readonly humidityLabel: (pct: number | null) => string;
    readonly cityTodayLabel: (cityName: string) => string;
    readonly cityGpsLabel: (cityName: string) => string;
    readonly loadingHeading: string;
    readonly loadingSub: string;
    readonly audioSummary: (p: {
      readonly cityName: string;
      readonly aqi: number;
      readonly bandLabel: string;
      readonly headline: string;
      readonly start: string;
      readonly end: string;
    }) => string;
  };
  readonly scale: {
    readonly title: string;
    readonly hint: string;
    readonly currentBadge: string;
    readonly closeExplanationAria: string;
  };
  readonly forecast: {
    readonly kicker: string;
    readonly heading: (start: string, end: string) => string;
    readonly unavailable: string;
    readonly scoreLabel: (aqi: number) => string;
    readonly dustLabel: (pm25: number) => string;
    readonly windLabel: (kmh: number | null) => string;
    readonly cleanerBadge: string;
    readonly checkHourLabel: string;
    readonly nowBtn: string;
    readonly cleanestBtn: string;
    readonly svgTitle: string;
    readonly svgDesc: string;
  };
  readonly today: {
    readonly planningTitle: string;
    readonly planningGroupAria: string;
    readonly liveUpdatesHint: string;
    readonly primaryActionKicker: string;
    readonly stepsTitle: string;
    readonly homeTipsBtn: string;
    readonly tailoredStepsBtn: string;
    readonly tailoredPrompt: (title: string) => string;
    readonly howHelpsTitle: string;
    readonly howHelpsBody: (p: {
      readonly dominantLabel: string;
      readonly aqi: number;
      readonly exposurePct: number;
      readonly co2Kg: number;
    }) => string;
    readonly unavailableEstimate: string;
    readonly howWorkedOutTitle: string;
    readonly howWorkedOutSub: string;
    readonly doctorDisclaimer: string;
    readonly quickStartersTitle: string;
    readonly openFullAssistant: string;
    readonly stepSpoken: (index: number, title: string, summary: string) => string;
  };
  readonly indoor: {
    readonly eyebrow: string;
    readonly shutHeadline: (start: string) => string;
    readonly safeHeadline: (start: string, end: string) => string;
    readonly unavailableHeadline: string;
    readonly summary: (cityName: string, aqi: number, bandLabel: string) => string;
    readonly listenAllTips: string;
    readonly doneToday: string;
    readonly markDoneToday: string;
    readonly tipSpoken: (index: number, title: string, subtitle: string) => string;
  };
  readonly impact: {
    readonly heading: string;
    readonly subtitle: string;
    readonly windowGroupAria: string;
    readonly todayTab: string;
    readonly weekTab: string;
    readonly cleanerAirLabel: string;
    readonly checkOffHint: string;
    readonly unavailableEstimate: string;
    readonly lessDustLabel: (ug: number) => string;
    readonly pollutionAvoidedLabel: string;
    readonly ridesCountSuffix: string;
    readonly habitsPracticedLabel: string;
    readonly stepsTickedLabel: string;
    readonly stepsTickedWeekLabel: string;
    readonly checklistProgress: (done: number, total: number) => string;
    readonly calculatedEstimateTag: string;
    readonly userReportedTag: string;
    readonly weeklyPaceNote: string;
    readonly checklistHeading: string;
    readonly ridesCardTitle: string;
    readonly ridesCardSub: string;
    readonly decreaseRidesAria: string;
    readonly increaseRidesAria: string;
    readonly estimatesTitle: string;
    readonly estimatesSub: string;
  };
  readonly companion: {
    readonly heading: string;
    readonly scoreLine: (cityName: string, aqi: number) => string;
    readonly initializingLine: string;
    readonly clearChatAria: string;
    readonly emptyPrompt: string;
    readonly geminiBadge: string;
    readonly localBadge: string;
    readonly fallbackBannerTitle: string;
    readonly fallbackBannerBody: string;
    readonly rateLimitedError: (retrySeconds?: number) => string;
    readonly networkError: string;
    readonly providerError: string;
    readonly retryBtn: string;
    readonly copyResponseAria: string;
    readonly shareWhatsAppAria: string;
    readonly shareWhatsAppTitle: string;
    readonly listenAnswerAria: string;
    readonly stopAnswerAria: string;
    readonly whyMattersTitle: string;
    readonly synthesizingVoice: string;
    readonly synthesizingText: string;
    readonly voiceListening: string;
    readonly sendVoice: string;
    readonly cancelVoice: string;
    readonly micTitle: string;
    readonly stopRecordingAria: string;
    readonly speakQuestionAria: string;
    readonly inputPlaceholder: string;
    readonly inputAria: string;
    readonly sendAria: string;
    readonly inlineSilenceNotice: string;
    readonly micUnavailableError: string;
    readonly micPermissionBlockedError: string;
    readonly ttsUnsupportedNotice: string;
  };
  readonly voice: {
    readonly sheetTitle: string;
    readonly sheetSubtitle: string;
    readonly stopRecordingAria: string;
    readonly startSpeakingAria: string;
    readonly openingMic: string;
    readonly tapMicPrompt: string;
    readonly examplePrompt: string;
    readonly listeningStatus: string;
    readonly doneGetAnswer: string;
    readonly cancel: string;
    readonly analyzingTitle: string;
    readonly silenceRetry: string;
    readonly autoSpeakStatus: (enabled: boolean) => string;
    readonly youAskedLabel: string;
    readonly listenAgain: string;
    readonly startersHeading: string;
    readonly noMicSupportError: string;
    readonly micDeniedError: string;
    readonly micStartError: string;
    readonly answerFailedError: string;
  };
  readonly sheets: {
    readonly cityTitle: string;
    readonly citySubtitle: string;
    readonly citySearchPlaceholder: string;
    readonly searchingText: string;
    readonly noCityFound: string;
    readonly citiesFoundTitle: string;
    readonly popularCitiesTitle: string;
    readonly whyTitle: string;
    readonly whyScorePrefix: (score: number) => string;
    readonly whyExplainer: string;
    readonly videoTitle: string;
    readonly videoSubtitle: string;
  };
  readonly workspace: {
    readonly telemetryUpdatedToast: (cityName: string) => string;
    readonly gpsUnsupportedToast: string;
    readonly gpsOutsideIndiaToast: string;
    readonly gpsDeniedToast: string;
    readonly gpsUnavailableToast: string;
    readonly gpsDeniedKeepCityToast: (cityName: string) => string;
    readonly gpsUnavailableKeepCityToast: (cityName: string) => string;
    readonly spokenQuestionFallback: string;
    readonly habitSavedToast: string;
    readonly copiedToast: string;
    readonly chatClearedToast: string;
    readonly errorTitle: string;
    readonly unavailableBanner: string;
    readonly retryCityBtn: (cityName: string) => string;
    readonly retryMumbai: string;
  };
}

import { EN_MESSAGES } from './messages.en';

let hiMessages: UiMessages | null = null;

/** Load the Hindi dictionary on demand so the default English path does not parse both locales. */
export async function loadMessages(language: LanguageCode): Promise<UiMessages> {
  if (language === 'en') return EN_MESSAGES;
  if (!hiMessages) {
    const hindiLocale = await import('./messages.hi');
    hiMessages = hindiLocale.HI_MESSAGES;
  }
  return hiMessages;
}

/** Return the active dictionary, falling back to English until a lazy locale finishes loading. */
export function getMessages(language: LanguageCode): UiMessages {
  return language === 'hi' && hiMessages ? hiMessages : EN_MESSAGES;
}
