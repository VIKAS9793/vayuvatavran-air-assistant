'use client';

import React, { useCallback, useEffect, useReducer, useState } from 'react';
import type { AirQualityAssessment, VoiceAudioPayload } from '@/types/airQuality';
import { DEFAULT_CITY } from '@/data/indianCities';
import { buildFamilyAdvisoryText, buildWhatsAppShareUrl, stopSpeaking } from '@/utils/shareAndTts';
import {
  INITIAL_UI_STATE,
  uiNavigationReducer,
  type AssistantTurn,
  type NavTab,
} from '@/machines/appStateMachine';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { useAirQualityWorkspace } from '@/hooks/useAirQualityWorkspace';
import { NavigationShell } from '@/components/m3e/NavigationShell';
import { ExpressiveButton } from '@/components/m3e/ExpressiveButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { Toast } from '@/components/m3e/Toast';
import { TodayPulseView } from '@/components/vayuvatavran/TodayPulseView';
import { IndoorDefenseView } from '@/components/vayuvatavran/IndoorDefenseView';
import { CompanionView } from '@/components/vayuvatavran/CompanionView';
import { ImpactLedgerView } from '@/components/vayuvatavran/ImpactLedgerView';
import { IntroVideoSheet } from '@/components/vayuvatavran/IntroVideoSheet';
import { VoiceQuerySheet } from '@/components/vayuvatavran/VoiceQuerySheet';
import { CitySelectorSheet } from '@/components/vayuvatavran/CitySelectorSheet';
import { PollutantBreakdownSheet } from '@/components/vayuvatavran/PollutantBreakdownSheet';

interface VayuVatavranAppProps {
  readonly initialAssessment: AirQualityAssessment | null;
}

const INTRO_VIDEO_ID = process.env.NEXT_PUBLIC_INTRO_VIDEO_ID?.trim() || 'Fc_DZVrPsv4';

/**
 * Root client shell composing persisted family preferences, workspace air telemetry,
 * Material 3 Expressive adaptive navigation, and specialized contextual drawers.
 */
export function VayuVatavranApp({
  initialAssessment,
}: VayuVatavranAppProps): React.ReactElement {
  const { prefs, updatePrefs } = useStoredPreferences();
  const [uiState, dispatchUi] = useReducer(uiNavigationReducer, INITIAL_UI_STATE);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSelectTab = useCallback((tab: NavTab) => {
    stopSpeaking();
    dispatchUi({ type: 'SELECT_TAB', tab });
  }, []);

  const handleShowToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const {
    workspace,
    dispatchWorkspace,
    assistant,
    dispatchAssistant,
    cityQuery,
    setCityQuery,
    searchingCities,
    visibleSearchResults,
    loadCityTelemetry,
    handleLocateMe,
    executeAssistantQuery,
  } = useAirQualityWorkspace({
    initialAssessment,
    profile: prefs.profile,
    language: prefs.language,
    autoSpeakVoice: prefs.autoSpeakVoice,
    onSelectTab: handleSelectTab,
    onShowToast: handleShowToast,
  });

  const { activeTab, activeSheet } = uiState;
  const activeCity = workspace.assessment?.city ?? DEFAULT_CITY;
  const activeBand = workspace.assessment?.cpcb.band ?? 'satisfactory';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-aqi-band', activeBand);
  }, [prefs.theme, activeBand]);

  const handleAskQuestion = useCallback(
    (question: string): Promise<AssistantTurn | null> => {
      return executeAssistantQuery({ question });
    },
    [executeAssistantQuery]
  );

  const handleAskVoice = useCallback(
    (audio: VoiceAudioPayload, stayOnCurrentView = false): Promise<AssistantTurn | null> => {
      return executeAssistantQuery({
        audio,
        autoSpeakReply: true,
        stayOnCurrentView,
      });
    },
    [executeAssistantQuery]
  );

  const handleToggleHack = useCallback(
    (id: string) => {
      updatePrefs((prev) => {
        const exists = prev.completedHackIds.includes(id);
        const nextIds = exists
          ? prev.completedHackIds.filter((item) => item !== id)
          : [...prev.completedHackIds, id];
        return { ...prev, completedHackIds: nextIds };
      });
      setToastMessage(
        prefs.language === 'hi' ? 'आज की आदत अपडेट हुई' : 'Today’s habit saved'
      );
    },
    [prefs.language, updatePrefs]
  );

  const handleCopyText = useCallback(
    (text: string) => {
      if (typeof navigator === 'undefined' || !navigator.clipboard) return;
      void navigator.clipboard.writeText(text).then(() => {
        setToastMessage(
          prefs.language === 'hi' ? 'संदेश कॉपी हो गया!' : 'Copied to clipboard!'
        );
      });
    },
    [prefs.language]
  );

  const handleCopyAdvisory = useCallback(() => {
    if (!workspace.assessment) return;
    handleCopyText(buildFamilyAdvisoryText(workspace.assessment, prefs.profile, prefs.language));
  }, [handleCopyText, prefs.language, prefs.profile, workspace.assessment]);

  const handleClearChat = useCallback(() => {
    dispatchAssistant({ type: 'CLEAR_HISTORY' });
    setToastMessage(prefs.language === 'hi' ? 'चैट साफ किया गया' : 'Conversation cleared');
  }, [dispatchAssistant, prefs.language]);

  const familyWhatsAppHref = workspace.assessment
    ? buildWhatsAppShareUrl(
        buildFamilyAdvisoryText(workspace.assessment, prefs.profile, prefs.language)
      )
    : 'https://wa.me/';

  const isLoading =
    workspace.status === 'booting' ||
    workspace.status === 'locating_city' ||
    workspace.status === 'fetching_telemetry';

  const rightPanel = (
    <CompanionView
      compact
      state={assistant}
      assessment={workspace.assessment}
      language={prefs.language}
      onSubmitQuestion={(q) => void handleAskQuestion(q)}
      onSubmitVoice={(audio) => handleAskVoice(audio, true)}
      onClearChat={handleClearChat}
      onCopyText={handleCopyText}
    />
  );

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {workspace.announcement}
      </div>

      <NavigationShell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        city={activeCity}
        onSelectCityPreset={(preset) => void loadCityTelemetry(preset, true)}
        activeShape={workspace.activeShape}
        theme={prefs.theme}
        onToggleTheme={() =>
          updatePrefs((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
        language={prefs.language}
        onToggleLanguage={() => {
          stopSpeaking();
          updatePrefs((prev) => ({
            ...prev,
            language: prev.language === 'en' ? 'hi' : 'en',
          }));
        }}
        onOpenCitySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'city' })}
        onLocateMe={handleLocateMe}
        isLocating={workspace.status === 'locating_city'}
        updatedAtLabel={workspace.assessment?.updatedAtLabel ?? 'Live'}
        sourceLabel={
          workspace.assessment?.dataSourceLabel ?? 'Live local air check · Official India scale'
        }
        introVideoId={INTRO_VIDEO_ID}
        onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
        rightPanel={activeTab !== 'companion' ? rightPanel : undefined}
      >
        {workspace.status === 'error' && !workspace.assessment ? (
          <div className="rounded-[28px] bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] p-8 space-y-4">
            <h1 className="m3e-section-heading">Unable to check air quality right now</h1>
            <p className="m3e-body">{workspace.errorMessage}</p>
            <ExpressiveButton
              onClick={() => void loadCityTelemetry(DEFAULT_CITY, true)}
              icon={<M3Icon name="refresh" size={18} />}
            >
              Retry Mumbai Air Check
            </ExpressiveButton>
          </div>
        ) : null}

        {activeTab === 'today' ? (
          <TodayPulseView
            assessment={workspace.assessment}
            activeShape={workspace.activeShape}
            isLoading={isLoading}
            profile={prefs.profile}
            onChangeProfile={(p) => {
              updatePrefs((prev) => ({ ...prev, profile: p }));
              dispatchWorkspace({ type: 'SET_PROFILE', profile: p });
            }}
            language={prefs.language}
            completedActionsCount={prefs.completedHackIds.length}
            sharedCommuteTrips={prefs.sharedCommuteTrips}
            onAskPrompt={(prompt) => void handleAskQuestion(prompt)}
            onOpenWhySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'why' })}
            onOpenVoiceSheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'voice' })}
            onNavigateIndoor={() => handleSelectTab('indoor')}
            onOpenCompanion={() => handleSelectTab('companion')}
            onCopyAdvisory={handleCopyAdvisory}
            whatsAppHref={familyWhatsAppHref}
            introVideoId={INTRO_VIDEO_ID}
            onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
          />
        ) : null}

        {activeTab === 'indoor' && workspace.assessment ? (
          <IndoorDefenseView
            assessment={workspace.assessment}
            language={prefs.language}
            completedHackIds={prefs.completedHackIds}
            onToggleHack={handleToggleHack}
          />
        ) : null}

        {activeTab === 'companion' ? (
          <CompanionView
            state={assistant}
            assessment={workspace.assessment}
            language={prefs.language}
            onSubmitQuestion={(q) => void handleAskQuestion(q)}
            onSubmitVoice={(audio) => handleAskVoice(audio)}
            onClearChat={handleClearChat}
            onCopyText={handleCopyText}
          />
        ) : null}

        {activeTab === 'impact' && workspace.assessment ? (
          <ImpactLedgerView
            assessment={workspace.assessment}
            profile={prefs.profile}
            language={prefs.language}
            completedHackIds={prefs.completedHackIds}
            onToggleHack={handleToggleHack}
            sharedCommuteTrips={prefs.sharedCommuteTrips}
            onChangeCommuteTrips={(d) =>
              updatePrefs((prev) => ({
                ...prev,
                sharedCommuteTrips: Math.max(0, prev.sharedCommuteTrips + d),
              }))
            }
          />
        ) : null}
      </NavigationShell>

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />

      <CitySelectorSheet
        open={activeSheet === 'city'}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        language={prefs.language}
        activeCity={activeCity}
        cityQuery={cityQuery}
        onCityQueryChange={setCityQuery}
        searchingCities={searchingCities}
        searchResults={visibleSearchResults}
        onSelectCity={(city) => void loadCityTelemetry(city, true)}
      />

      <PollutantBreakdownSheet
        open={activeSheet === 'why'}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        assessment={workspace.assessment}
        language={prefs.language}
      />

      <IntroVideoSheet
        open={activeSheet === 'video'}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        videoId={INTRO_VIDEO_ID}
        language={prefs.language}
      />

      <VoiceQuerySheet
        open={activeSheet === 'voice'}
        onClose={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        assessment={workspace.assessment}
        language={prefs.language}
        autoSpeak={prefs.autoSpeakVoice}
        onToggleAutoSpeak={() =>
          updatePrefs((prev) => ({
            ...prev,
            autoSpeakVoice: !prev.autoSpeakVoice,
          }))
        }
        onSubmitAudio={(audio) => handleAskVoice(audio, true)}
        onSubmitSuggestedText={(q) =>
          executeAssistantQuery({
            question: q,
            autoSpeakReply: true,
            stayOnCurrentView: true,
          })
        }
      />
    </>
  );
}
