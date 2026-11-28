import type { LanguageCode } from '@/types/airQuality';

export interface UiMessages {
  readonly common: {
    readonly listen: string;
    readonly stop: string;
    readonly stopAudio: string;
    readonly shareWhatsApp: string;
    readonly closePanelAria: string;
  };
  readonly nav: {
    readonly brandTagline: string;
    readonly watchDemo: string;
    readonly watchDemoShort: string;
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
    readonly askByVoice: string;
    readonly whyNumbersBtn: string;
    readonly copyAdvisory: string;
    readonly shareAdvisoryAria: string;
    readonly askScheduleAria: string;
    readonly airIndexLabel: string;
    readonly fineDustLabel: string;
    readonly coarseDustLabel: string;
    readonly mainCauseLabel: string;
    readonly breezeLabel: (kmh: number) => string;
    readonly humidityLabel: (pct: number) => string;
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
    readonly closeExplanationAria: string;
  };
  readonly forecast: {
    readonly kicker: string;
    readonly heading: (start: string, end: string) => string;
    readonly scoreLabel: (aqi: number) => string;
    readonly dustLabel: (pm25: number) => string;
    readonly cleanerBadge: string;
    readonly checkHourLabel: string;
    readonly nowBtn: string;
    readonly cleanestBtn: string;
    readonly svgTitle: string;
    readonly svgDesc: string;
  };
  readonly today: {
    readonly planningTitle: string;
    readonly liveUpdatesHint: string;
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
    readonly summary: (cityName: string, aqi: number, bandLabel: string) => string;
    readonly listenAllTips: string;
    readonly doneToday: string;
    readonly markDoneToday: string;
    readonly tipSpoken: (index: number, title: string, subtitle: string) => string;
  };
  readonly impact: {
    readonly heading: string;
    readonly subtitle: string;
    readonly todayTab: string;
    readonly weekTab: string;
    readonly cleanerAirLabel: string;
    readonly checkOffHint: string;
    readonly lessDustLabel: (ug: number) => string;
    readonly pollutionAvoidedLabel: string;
    readonly ridesCountSuffix: string;
    readonly habitsPracticedLabel: string;
    readonly stepsTickedLabel: string;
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
    readonly spokenQuestionFallback: string;
    readonly habitSavedToast: string;
    readonly copiedToast: string;
    readonly chatClearedToast: string;
    readonly errorTitle: string;
    readonly retryMumbai: string;
  };
}

const EN_MESSAGES: UiMessages = {
  common: {
    listen: 'Listen',
    stop: 'Stop',
    stopAudio: 'Stop Audio',
    shareWhatsApp: 'Share on WhatsApp',
    closePanelAria: 'Close panel',
  },
  nav: {
    brandTagline: 'वायु-वातावरण · Family Air Guide',
    watchDemo: 'Watch Demo',
    watchDemoShort: 'Watch Demo',
    skipToContent: 'Skip to main content',
    lightThemeLabel: 'Light',
    darkThemeLabel: 'Dark',
    switchToLightAria: 'Switch to light theme',
    switchToDarkAria: 'Switch to dark theme',
    toggleLangText: 'हिं',
    toggleLangAria: 'Toggle English or Hindi language',
    citiesLabel: 'Cities:',
    searchIndiaBtn: '+ Search India',
    useGpsBtn: 'Use GPS',
    findingGpsBtn: 'Finding...',
    useGpsAria: 'Use my location in India',
    defaultSourceLabel: 'Live local air check · Official India scale',
  },
  hero: {
    displayTitle: 'Breathe easier today.',
    bestTimeLabel: (start, end) => `Best time: ${start}-${end}`,
    askByVoice: 'Ask by Voice',
    whyNumbersBtn: 'What these numbers mean',
    copyAdvisory: 'Copy Advisory',
    shareAdvisoryAria: 'Share advisory on WhatsApp',
    askScheduleAria: 'Ask VayuVatavran for schedule tips',
    airIndexLabel: 'Air Index',
    fineDustLabel: 'Fine dust (PM2.5): ',
    coarseDustLabel: 'Coarse dust (PM10): ',
    mainCauseLabel: 'Main cause: ',
    breezeLabel: (kmh) => `Breeze ${kmh} km/h`,
    humidityLabel: (pct) => `Humidity ${pct}%`,
    cityTodayLabel: (cityName) => `${cityName} Today`,
    cityGpsLabel: (cityName) => `${cityName} (GPS)`,
    loadingHeading: 'Checking your city’s air right now...',
    loadingSub: 'Finding today’s safest outdoor hours for your family',
    audioSummary: ({ cityName, aqi, bandLabel, headline, start, end }) =>
      `In ${cityName}, today's air quality score is ${aqi}, which is ${bandLabel}. ${headline} Today's cleanest hours are ${start} to ${end}.`,
  },
  scale: {
    title: 'India Air Quality Scale',
    hint: 'Tap any level to see what it means',
    closeExplanationAria: 'Close level explanation',
  },
  forecast: {
    kicker: 'Today’s Air Forecast: Best Time to Step Out',
    heading: (start, end) => `Best hours to open windows & walk: ${start} - ${end}`,
    scoreLabel: (aqi) => `Score ${aqi}`,
    dustLabel: (pm25) => `Dust ${pm25}`,
    cleanerBadge: 'CLEANER HOURS',
    checkHourLabel: 'Check hour:',
    nowBtn: 'Now',
    cleanestBtn: 'Cleanest',
    svgTitle: '24-hour air quality curve',
    svgDesc: 'Visualizes hourly Indian AQI score changes and highlights the cleanest daytime hours.',
  },
  today: {
    planningTitle: 'Who are you planning for today?',
    liveUpdatesHint: 'Updates tips live',
    stepsTitle: 'Today’s 3 easy steps for your family',
    homeTipsBtn: 'Home Tips',
    tailoredStepsBtn: 'Get tailored steps',
    tailoredPrompt: (title) => `How can my family follow this easily: ${title}`,
    howHelpsTitle: 'How this helps your family',
    howHelpsBody: ({ dominantLabel, aqi, exposurePct, co2Kg }) =>
      `Today's main concern is ${dominantLabel.toLowerCase()} (Air Index ${aqi}). Following these 3 steps can lower the dusty air your family breathes by roughly ${exposurePct}% and prevent about ${co2Kg} kg of vehicle pollution per commute.`,
    howWorkedOutTitle: 'How we work this out',
    howWorkedOutSub: 'Simple explanation',
    doctorDisclaimer: 'Helpful everyday guidance, not a substitute for a doctor.',
    quickStartersTitle: 'Quick questions parents ask',
    openFullAssistant: 'Open full assistant →',
    stepSpoken: (index, title, summary) => `Step ${index}: ${title}. ${summary}`,
  },
  indoor: {
    eyebrow: 'Today’s Home Air Checklist',
    shutHeadline: (start) => `Keep windows shut for now, open at ${start}`,
    safeHeadline: (start, end) => `Safe to open windows during ${start}-${end}`,
    summary: (cityName, aqi, bandLabel) =>
      `Today's air score in ${cityName} is ${aqi} (${bandLabel}). These practical zero-cost and budget steps keep dust and smoke out of your rooms.`,
    listenAllTips: 'Listen to all home tips',
    doneToday: 'Done today ✓',
    markDoneToday: 'Mark done today',
    tipSpoken: (index, title, subtitle) => `Tip ${index}: ${title}. ${subtitle}`,
  },
  impact: {
    heading: 'My Habits & Family Impact',
    subtitle: 'Tick off the habits you practiced today to see how much cleaner your home air gets.',
    todayTab: 'Today',
    weekTab: '7-Day Estimate',
    cleanerAirLabel: 'Cleaner Air Protection',
    checkOffHint: 'Check off habits below to track',
    lessDustLabel: (ug) => `~${ug} µg less dust breathed`,
    pollutionAvoidedLabel: 'Vehicle Pollution Avoided',
    ridesCountSuffix: 'Metro, bus, or shared rides',
    habitsPracticedLabel: 'Habits Practiced',
    stepsTickedLabel: 'steps ticked today',
    checklistHeading: 'Today’s family air checklist',
    ridesCardTitle: 'Metro or shared rides taken',
    ridesCardSub: 'Saves ~1.68 kg pollution per 12 km ride',
    decreaseRidesAria: 'Decrease shared rides',
    increaseRidesAria: 'Increase shared rides',
    estimatesTitle: 'How estimates are worked out',
    estimatesSub: 'Habit-based estimate (not a medical device)',
  },
  companion: {
    heading: 'Ask VayuVatavran',
    scoreLine: (cityName, aqi) => `${cityName} · Score ${aqi}`,
    initializingLine: 'Checking local air...',
    clearChatAria: 'Clear conversation',
    emptyPrompt:
      'Ask anything about kids playing outside, school travel, cooking smoke, or airing out rooms. Replies fit your city right now.',
    geminiBadge: 'Gemini Air Guide',
    localBadge: 'Smart Local Guide',
    copyResponseAria: 'Copy response',
    shareWhatsAppAria: 'Share answer on WhatsApp',
    shareWhatsAppTitle: 'Share on WhatsApp',
    listenAnswerAria: 'Read answer aloud',
    stopAnswerAria: 'Stop reading answer',
    whyMattersTitle: 'Why this helps today',
    synthesizingVoice: 'Listening to your voice & preparing guidance...',
    synthesizingText: 'Preparing simple tips for your family...',
    voiceListening: 'Listening...',
    sendVoice: 'Send Voice',
    cancelVoice: 'Cancel',
    micTitle: 'Speak in Indian English, Hindi, Hinglish, Marathi, Tamil...',
    stopRecordingAria: 'Stop recording and send',
    speakQuestionAria: 'Speak question in any Indian language',
    inputPlaceholder: 'Ask about today’s air...',
    inputAria: 'Ask VayuVatavran',
    sendAria: 'Send question',
    inlineSilenceNotice: 'Did not hear speech clearly. Tap mic and speak closer.',
    micUnavailableError: 'Microphone recording is unavailable in this browser.',
    micPermissionBlockedError: 'Microphone permission blocked. Allow mic access or type below.',
  },
  voice: {
    sheetTitle: 'Ask by Voice in Any Indian Language',
    sheetSubtitle:
      'Speak naturally in Indian English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali, or Punjabi',
    stopRecordingAria: 'Stop recording and get answer',
    startSpeakingAria: 'Tap to start speaking',
    openingMic: 'Opening microphone...',
    tapMicPrompt: 'Tap the big microphone to speak',
    examplePrompt: 'Example: "Mera beta 5 saal ka hai, can he play outside this evening?"',
    listeningStatus: 'Listening... speak naturally',
    doneGetAnswer: 'Done, Get Answer',
    cancel: 'Cancel',
    analyzingTitle: 'Listening & preparing family advice...',
    silenceRetry: 'We did not catch any speech. Tap the mic above and speak slightly closer.',
    autoSpeakStatus: (enabled) => `Auto-read answer aloud: ${enabled ? 'ON' : 'OFF'}`,
    youAskedLabel: 'You asked:',
    listenAgain: 'Listen',
    startersHeading: 'Or tap a common question (zero typing)',
    noMicSupportError: 'Microphone recording is unavailable in this browser.',
    micDeniedError:
      'Microphone permission was declined. Allow mic access in your browser or tap a quick question below.',
    micStartError: 'Could not start microphone. Check your mic or tap a quick question below.',
    answerFailedError: 'Could not get an answer right now. Please try speaking again.',
  },
  sheets: {
    cityTitle: 'Pick any city or town in India',
    citySubtitle: 'See today’s air quality and cleanest outdoor hours for your neighborhood',
    citySearchPlaceholder: 'Search Indian city (e.g. Delhi, Jaipur, Patna...)',
    searchingText: 'Searching Indian cities...',
    noCityFound: 'No matching Indian city found. Try another spelling or pick below.',
    citiesFoundTitle: 'Indian Cities Found',
    popularCitiesTitle: 'Popular Indian Cities & States',
    whyTitle: 'What is in your air today',
    whyScorePrefix: (score) => `Score: ${score}`,
    whyExplainer:
      'Your overall Air Quality Index (0 to 500 on India’s official scale) reflects whichever dust or gas level is highest in your area right now.',
    videoTitle: 'VayuVatavran Family Walkthrough',
    videoSubtitle: 'See live air quality checks, Indian voice queries, and home air tips in action',
  },
  workspace: {
    telemetryUpdatedToast: (cityName) => `Updated air check for ${cityName}`,
    gpsUnsupportedToast: 'GPS is not supported in this browser. Pick any Indian city.',
    gpsOutsideIndiaToast:
      'Your GPS location is outside India. VayuVatavran currently supports India only.',
    gpsDeniedToast: 'Location permission declined, showing Mumbai',
    gpsUnavailableToast: 'Device GPS unavailable, showing Mumbai',
    spokenQuestionFallback: 'Spoken voice question',
    habitSavedToast: 'Today’s habit saved',
    copiedToast: 'Copied to clipboard!',
    chatClearedToast: 'Conversation cleared',
    errorTitle: 'Unable to check air quality right now',
    retryMumbai: 'Retry Mumbai Air Check',
  },
};

const HI_MESSAGES: UiMessages = {
  common: {
    listen: 'सुनें',
    stop: 'रोकें',
    stopAudio: 'रोकें',
    shareWhatsApp: 'व्हाट्सऐप शेयर',
    closePanelAria: 'पैनल बंद करें',
  },
  nav: {
    brandTagline: 'वायु-वातावरण · परिवार सुरक्षा',
    watchDemo: 'डेमो वीडियो देखें',
    watchDemoShort: 'डेमो वीडियो',
    skipToContent: 'मुख्य सामग्री पर जाएं',
    lightThemeLabel: 'Light',
    darkThemeLabel: 'Dark',
    switchToLightAria: 'लाइट थीम चुनें',
    switchToDarkAria: 'डार्क थीम चुनें',
    toggleLangText: 'EN',
    toggleLangAria: 'English और हिंदी भाषा बदलें',
    citiesLabel: 'शहर:',
    searchIndiaBtn: '+ अन्य शहर',
    useGpsBtn: 'मेरा स्थान',
    findingGpsBtn: 'खोज रहे...',
    useGpsAria: 'मेरा भारतीय स्थान चुनें',
    defaultSourceLabel: 'ताजा स्थानीय हवा स्थिति · भारत मानक',
  },
  hero: {
    displayTitle: 'साफ सांस, सुरक्षित दिन।',
    bestTimeLabel: (start, end) => `साफ समय: ${start}-${end}`,
    askByVoice: 'बोलकर पूछें',
    whyNumbersBtn: 'विस्तार से जानें',
    copyAdvisory: 'कॉपी करें',
    shareAdvisoryAria: 'व्हाट्सऐप पर सलाह साझा करें',
    askScheduleAria: 'साफ समय के लिए VayuVatavran से पूछें',
    airIndexLabel: 'एयर स्कोर',
    fineDustLabel: 'बारीक धूल (PM2.5): ',
    coarseDustLabel: 'मोटी धूल (PM10): ',
    mainCauseLabel: 'मुख्य कारण: ',
    breezeLabel: (kmh) => `हवा ${kmh} km/h`,
    humidityLabel: (pct) => `नमी ${pct}%`,
    cityTodayLabel: (cityName) => `${cityName} लाइव स्थिति`,
    cityGpsLabel: (cityName) => `${cityName} (आपका स्थान)`,
    loadingHeading: 'ताजा हवा की जांच हो रही है...',
    loadingSub: 'आपके परिवार के लिए सबसे साफ समय निकाल रहे हैं',
    audioSummary: ({ cityName, aqi, bandLabel, headline, start, end }) =>
      `${cityName} में आज हवा का स्तर ${aqi}, यानी ${bandLabel} है। ${headline} साफ हवा का सबसे अच्छा समय ${start} से ${end} तक है।`,
  },
  scale: {
    title: 'भारत का आधिकारिक वायु स्तर स्केल',
    hint: 'अर्थ जानने के लिए किसी भी स्तर पर टैप करें',
    closeExplanationAria: 'स्तर विवरण बंद करें',
  },
  forecast: {
    kicker: 'अगले 24 घंटे का हवा पूर्वानुमान',
    heading: (start, end) => `खिड़की खोलने व बाहर टहलने का श्रेष्ठ समय: ${start} - ${end}`,
    scoreLabel: (aqi) => `स्तर ${aqi}`,
    dustLabel: (pm25) => `धूल ${pm25}`,
    cleanerBadge: 'साफ हवा समय',
    checkHourLabel: 'समय चुनें:',
    nowBtn: 'अभी',
    cleanestBtn: 'साफ समय',
    svgTitle: '24 घंटे का हवा ग्राफ',
    svgDesc: 'अगले 24 घंटे के वायु स्तर और दिन के सबसे साफ समय को दर्शाता है।',
  },
  today: {
    planningTitle: 'आप किसके लिए देख रहे हैं?',
    liveUpdatesHint: 'तुरंत अपडेट',
    stepsTitle: 'आज के 3 आसान कदम',
    homeTipsBtn: 'घर के उपाय',
    tailoredStepsBtn: 'और सुझाव लें',
    tailoredPrompt: (title) => `${title}: इसके बारे में आसान तरीके से बताएं`,
    howHelpsTitle: 'इससे परिवार को क्या लाभ होगा',
    howHelpsBody: ({ dominantLabel, exposurePct, co2Kg }) =>
      `आज ${dominantLabel} का असर ज्यादा है। ऊपर दिए आसान बदलाव अपनाने से परिवार करीब ${exposurePct}% कम गंदी हवा सांस में लेगा और हर यात्रा में लगभग ${co2Kg} kg धुआं बचेगा।`,
    howWorkedOutTitle: 'यह अनुमान कैसे निकला?',
    howWorkedOutSub: 'सरल विवरण देखें',
    doctorDisclaimer: 'यह दैनिक सुरक्षा सलाह है, डॉक्टर की सलाह का विकल्प नहीं।',
    quickStartersTitle: 'तुरंत सवाल पूछें',
    openFullAssistant: 'पूरा सहायक खोलें →',
    stepSpoken: (index, title, summary) => `कदम ${index}: ${title}। ${summary}`,
  },
  indoor: {
    eyebrow: 'घर की हवा साफ रखने के उपाय',
    shutHeadline: (start) => `अभी खिड़कियां बंद रखें, ${start} पर खोलें`,
    safeHeadline: (start, end) => `हवा बेहतर है, ${start}-${end} के बीच ताजी हवा लें`,
    summary: (cityName, aqi, bandLabel) =>
      `${cityName} में अभी हवा का स्तर ${aqi} (${bandLabel}) है। नीचे दिए गए सस्ते घरेलू उपाय घर की हवा साफ रखने में तुरंत मदद करते हैं।`,
    listenAllTips: 'सभी घरेलू उपाय सुनें',
    doneToday: 'आज पूरा किया गया ✓',
    markDoneToday: 'इसे अपनी आदत में जोड़ें',
    tipSpoken: (index, title, subtitle) => `उपाय ${index}: ${title}। ${subtitle}`,
  },
  impact: {
    heading: 'मेरी साफ-हवा आदतें और असर',
    subtitle: 'आज किए गए अपने कदमों को टिक करें और परिवार की सुरक्षा देखें।',
    todayTab: 'आज',
    weekTab: 'इस सप्ताह (7 दिन)',
    cleanerAirLabel: 'साफ हवा सुरक्षा',
    checkOffHint: 'नीचे आदतें टिक करें',
    lessDustLabel: (ug) => `लगभग ${ug} µg कम धूल`,
    pollutionAvoidedLabel: 'बचाया गया वाहन धुआं',
    ridesCountSuffix: 'मेट्रो / बस / साझा यात्राएं',
    habitsPracticedLabel: 'पूरे किए गए कदम',
    stepsTickedLabel: 'आज के सक्रिय सुरक्षा कदम',
    checklistHeading: 'आज की सुरक्षित दिनचर्या',
    ridesCardTitle: 'मेट्रो / साझा यात्रा जोड़ें',
    ridesCardSub: 'हर 12 km सवारी पर ~1.68 kg धुआं बचता है',
    decreaseRidesAria: 'साझा यात्रा कम करें',
    increaseRidesAria: 'साझा यात्रा बढ़ाएं',
    estimatesTitle: 'यह अनुमान कैसे बनता है',
    estimatesSub: 'आदतों पर आधारित आकलन (मेडिकल यंत्र नहीं)',
  },
  companion: {
    heading: 'VayuVatavran से पूछें',
    scoreLine: (cityName, aqi) => `${cityName} · स्तर ${aqi}`,
    initializingLine: 'तैयार हो रहा है...',
    clearChatAria: 'चैट साफ करें',
    emptyPrompt:
      'बच्चों के बाहर खेलने, यात्रा या घर की सफाई के बारे में कोई भी सवाल पूछें। सलाह आज के स्थानीय स्तर पर आधारित होगी।',
    geminiBadge: 'Gemini परिवार गाइड',
    localBadge: 'स्थानीय हवा गाइड',
    copyResponseAria: 'सलाह कॉपी करें',
    shareWhatsAppAria: 'व्हाट्सऐप पर साझा करें',
    shareWhatsAppTitle: 'व्हाट्सऐप पर साझा करें',
    listenAnswerAria: 'सलाह सुनें',
    stopAnswerAria: 'आवाज़ रोकें',
    whyMattersTitle: 'यह क्यों मायने रखता है',
    synthesizingVoice: 'आपका बोलकर पूछा सवाल समझ रहे हैं...',
    synthesizingText: 'आपके परिवार के लिए सलाह तैयार हो रही है...',
    voiceListening: 'सुन रहे हैं...',
    sendVoice: 'भेजें',
    cancelVoice: 'रद्द',
    micTitle: 'बोलकर पूछें (हिंदी/इंग्लिश/Hinglish/मराठी/तमिल...)',
    stopRecordingAria: 'बोलना रोकें और भेजें',
    speakQuestionAria: 'अपनी भाषा में बोलकर पूछें',
    inputPlaceholder: 'आज की हवा के बारे में पूछें...',
    inputAria: 'VayuVatavran से पूछें',
    sendAria: 'सवाल भेजें',
    inlineSilenceNotice: 'आवाज़ साफ नहीं आई। माइक दबाकर थोड़ा पास से बोलें।',
    micUnavailableError: 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है।',
    micPermissionBlockedError: 'माइक अनुमति नहीं मिली। कृपया ब्राउज़र में माइक चालू करें।',
  },
  voice: {
    sheetTitle: 'अपनी भाषा में बोलकर पूछें',
    sheetSubtitle:
      'हिंदी, इंग्लिश, Hinglish, मराठी, தமிழ், తెలుగు, বাংলা या गुजराती में सीधे सवाल पूछें',
    stopRecordingAria: 'रिकॉर्डिंग रोकें और उत्तर पाएं',
    startSpeakingAria: 'बोलना शुरू करने के लिए टैप करें',
    openingMic: 'माइक तैयार हो रहा है...',
    tapMicPrompt: 'बोलने के लिए माइक बटन दबाएं',
    examplePrompt: 'उदाहरण: "मेरा बेटा 5 साल का है, क्या शाम को पार्क जा सकता है?"',
    listeningStatus: 'सुन रहे हैं... बोलिए',
    doneGetAnswer: 'हो गया, उत्तर सुनें',
    cancel: 'रद्द करें',
    analyzingTitle: 'आपकी बात समझ रहे हैं...',
    silenceRetry: 'आवाज़ साफ सुनाई नहीं दी। माइक के पास थोड़ा स्पष्ट बोलकर फिर कोशिश करें।',
    autoSpeakStatus: (enabled) => `उत्तर अपने आप सुनाएं: ${enabled ? 'चालू' : 'बंद'}`,
    youAskedLabel: 'आपने पूछा:',
    listenAgain: 'फिर सुनें',
    startersHeading: 'या सीधे एक सवाल चुनें',
    noMicSupportError: 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है।',
    micDeniedError:
      'माइक की अनुमति बंद है। ब्राउज़र बार में माइक की अनुमति दें या नीचे सवाल चुनें।',
    micStartError: 'माइक शुरू नहीं हो सका। कृपया माइक जांचें या नीचे सवाल चुनें।',
    answerFailedError: 'सवाल का उत्तर अभी नहीं मिल सका। कृपया दोबारा बोलें।',
  },
  sheets: {
    cityTitle: 'अपना भारतीय शहर चुनें',
    citySubtitle: 'भारत के किसी भी शहर की ताजा हवा देखें',
    citySearchPlaceholder: 'शहर खोजें (उदा. दिल्ली, जयपुर, पटना...)',
    searchingText: 'भारतीय शहर खोजे जा रहे हैं...',
    noCityFound: 'भारत में कोई मिलता हुआ शहर नहीं मिला।',
    citiesFoundTitle: 'मिले भारतीय शहर',
    popularCitiesTitle: 'प्रमुख भारतीय शहर और राज्य',
    whyTitle: 'हवा में क्या मिला है',
    whyScorePrefix: (score) => `स्तर: ${score}`,
    whyExplainer:
      'आपकी मुख्य वायु गुणवत्ता संख्या (0 से 500 के बीच) इन 6 कणों और गैसों में सबसे अधिक प्रभावित घटक से तय होती है।',
    videoTitle: 'VayuVatavran डेमो गाइड',
    videoSubtitle: 'सुबह-शाम के स्मॉग से बचें और साफ हवा का सही समय जानें',
  },
  workspace: {
    telemetryUpdatedToast: (cityName) => `${cityName} की ताजा हवा स्थिति अपडेट हुई`,
    gpsUnsupportedToast: 'इस ब्राउज़र में GPS उपलब्ध नहीं है। कृपया भारतीय शहर चुनें।',
    gpsOutsideIndiaToast:
      'आपका GPS स्थान भारत से बाहर है। अभी यह सेवा केवल भारत के शहरों के लिए उपलब्ध है।',
    gpsDeniedToast: 'लोकेशन अनुमति बंद है, मुंबई दिखाया जा रहा है',
    gpsUnavailableToast: 'डिवाइस GPS उपलब्ध नहीं है, मुंबई दिखाया जा रहा है',
    spokenQuestionFallback: 'आवाज़ से पूछा गया सवाल',
    habitSavedToast: 'आज की आदत अपडेट हुई',
    copiedToast: 'संदेश कॉपी हो गया!',
    chatClearedToast: 'चैट साफ किया गया',
    errorTitle: 'ताजा हवा जानकारी अभी उपलब्ध नहीं है',
    retryMumbai: 'मुंबई की हवा दोबारा जांचें',
  },
};

const MESSAGE_MAP: Record<LanguageCode, UiMessages> = {
  en: EN_MESSAGES,
  hi: HI_MESSAGES,
};

/**
 * Returns typed localized UI strings for the active language (`'en' | 'hi'`),
 * removing scattered inline bilingual ternaries across React components.
 */
export function getMessages(language: LanguageCode): UiMessages {
  return MESSAGE_MAP[language];
}
