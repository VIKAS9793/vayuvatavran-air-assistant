'use client';

import React, { useCallback, useEffect, useReducer, useState } from 'react';
import type { AirQualityAssessment } from '@/types/airQuality';
import { DEFAULT_CITY } from '@/data/indianCities';
import { getMessages, loadMessages } from '@/i18n/messages';
import { resolveFallbackCity } from '@/utils/cityPersistence';
import { buildFamilyAdvisoryText, buildWhatsAppShareUrl, stopSpeaking } from '@/utils/shareAndTts';
import { INITIAL_UI_STATE, uiNavigationReducer, type NavTab } from '@/machines/appStateMachine';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { useAirQualityWorkspace } from '@/hooks/useAirQualityWorkspace';
import { useWorkspaceActions } from '@/hooks/useWorkspaceActions';
import { NavigationShell } from '@/components/m3e/NavigationShell';
import { Toast } from '@/components/m3e/Toast';
import { CompanionView } from '@/components/vayuvatavran/CompanionView';
import {
  WorkspaceErrorCard,
  WorkspaceTabContent,
} from '@/components/vayuvatavran/WorkspaceTabContent';
import { WorkspaceModalStack } from '@/components/vayuvatavran/WorkspaceModalStack';

interface VayuVatavranAppProps {
  readonly initialAssessment: AirQualityAssessment | null;
}

const INTRO_VIDEO_ID = process.env.NEXT_PUBLIC_INTRO_VIDEO_ID?.trim() || 'Fc_DZVrPsv4';

function isWorkspaceLoading(status: string): boolean {
  return status === 'booting' || status === 'locating_city' || status === 'fetching_telemetry';
}

interface AppViewportProps {
  readonly uiState: ReturnType<typeof uiNavigationReducer>;
  readonly dispatchUi: React.Dispatch<Parameters<typeof uiNavigationReducer>[1]>;
  readonly prefs: ReturnType<typeof useStoredPreferences>['prefs'];
  readonly updatePrefs: ReturnType<typeof useStoredPreferences>['updatePrefs'];
  readonly ws: ReturnType<typeof useAirQualityWorkspace>;
  readonly actions: ReturnType<typeof useWorkspaceActions>;
  readonly toastMessage: string | null;
  readonly onDismissToast: () => void;
  readonly onSelectTab: (tab: NavTab) => void;
}

function resolveDisplayCityName(
  city: AirQualityAssessment['city'],
  language: ReturnType<typeof useStoredPreferences>['prefs']['language']
): string {
  return language === 'hi' ? city.hindiName : city.name;
}

function buildAppRightPanel(
  uiState: ReturnType<typeof uiNavigationReducer>,
  prefs: ReturnType<typeof useStoredPreferences>['prefs'],
  ws: ReturnType<typeof useAirQualityWorkspace>,
  actions: ReturnType<typeof useWorkspaceActions>
): React.ReactNode {
  if (uiState.activeTab === 'companion') return undefined;
  return (
    <CompanionView
      compact
      state={ws.assistant}
      assessment={ws.workspace.assessment}
      language={prefs.language}
      onSubmitQuestion={(q) => actions.handleAskQuestion(q)}
      onSubmitVoice={(audio) => actions.handleAskVoice(audio, true)}
      onClearChat={actions.handleClearChat}
      onCopyText={actions.handleCopyText}
    />
  );
}

function AppViewport({
  uiState,
  dispatchUi,
  prefs,
  updatePrefs,
  ws,
  actions,
  toastMessage,
  onDismissToast,
  onSelectTab,
  onRefreshTelemetry,
}: AppViewportProps & { readonly onRefreshTelemetry: () => void }): React.ReactElement {
  const msgs = getMessages(prefs.language);
  const activeCity = ws.workspace.assessment?.city ?? DEFAULT_CITY;
  const activeCityName = resolveDisplayCityName(activeCity, prefs.language);
  const needsErrorRetry = ws.workspace.status === 'error' && !ws.workspace.assessment;
  const retryCity = needsErrorRetry ? resolveFallbackCity() : activeCity;
  const retryCityName = resolveDisplayCityName(retryCity, prefs.language);
  const familyWhatsAppHref = ws.workspace.assessment
    ? buildWhatsAppShareUrl(
        buildFamilyAdvisoryText(ws.workspace.assessment, prefs.profile, prefs.language)
      )
    : 'https://wa.me/';

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {ws.workspace.announcement}
      </div>

      <NavigationShell
        activeTab={uiState.activeTab}
        onSelectTab={onSelectTab}
        city={activeCity}
        onSelectCityPreset={(preset) => void ws.loadCityTelemetry(preset, true)}
        activeShape={ws.workspace.activeShape}
        theme={prefs.theme}
        onToggleTheme={() =>
          updatePrefs((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }))
        }
        language={prefs.language}
        onToggleLanguage={() => {
          stopSpeaking();
          updatePrefs((prev) => ({ ...prev, language: prev.language === 'en' ? 'hi' : 'en' }));
        }}
        onOpenCitySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'city' })}
        onLocateMe={ws.handleLocateMe}
        isLocating={ws.workspace.status === 'locating_city'}
        updatedAtLabel={ws.workspace.assessment?.updatedAtLabel ?? 'Live'}
        sourceLabel={ws.workspace.assessment?.dataSourceLabel ?? msgs.nav.defaultSourceLabel}
        provenance={ws.workspace.assessment?.provenance}
        onRefreshTelemetry={onRefreshTelemetry}
        isModalOpen={uiState.activeSheet !== 'none'}
        introVideoId={INTRO_VIDEO_ID}
        onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
        rightPanel={buildAppRightPanel(uiState, prefs, ws, actions)}
      >
        {needsErrorRetry ? (
          <WorkspaceErrorCard
            language={prefs.language}
            cityName={retryCityName}
            errorMessage={ws.workspace.errorMessage}
            onRetry={() => void ws.loadCityTelemetry(retryCity, true, 'restore')}
          />
        ) : null}

        <WorkspaceTabContent
          activeTab={uiState.activeTab}
          assessment={ws.workspace.assessment}
          activeShape={ws.workspace.activeShape}
          isLoading={isWorkspaceLoading(ws.workspace.status)}
          profile={prefs.profile}
          language={prefs.language}
          completedHackIds={prefs.completedHackIds}
          sharedCommuteTrips={prefs.sharedCommuteTrips}
          assistant={ws.assistant}
          whatsAppHref={familyWhatsAppHref}
          introVideoId={INTRO_VIDEO_ID}
          onChangeProfile={(profile) => {
            updatePrefs((prev) => ({ ...prev, profile }));
            ws.dispatchWorkspace({ type: 'SET_PROFILE', profile });
          }}
          onSelectTab={onSelectTab}
          onOpenWhySheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'why' })}
          onOpenVoiceSheet={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'voice' })}
          onOpenVideoGuide={() => dispatchUi({ type: 'OPEN_SHEET', sheet: 'video' })}
          onCopyAdvisory={actions.handleCopyAdvisory}
          onCopyText={actions.handleCopyText}
          onRefreshTelemetry={onRefreshTelemetry}
          onAskQuestion={(q) => actions.handleAskQuestion(q)}
          onSubmitVoice={(audio) => actions.handleAskVoice(audio)}
          onClearChat={actions.handleClearChat}
          onToggleHack={actions.handleToggleHack}
          onChangeCommuteTrips={(d) =>
            updatePrefs((prev) => ({
              ...prev,
              sharedCommuteTrips: Math.max(0, prev.sharedCommuteTrips + d),
            }))
          }
        />
      </NavigationShell>

      <Toast message={toastMessage} onDismiss={onDismissToast} />

      <WorkspaceModalStack
        activeSheet={uiState.activeSheet}
        onCloseSheet={() => dispatchUi({ type: 'CLOSE_SHEET' })}
        language={prefs.language}
        activeCity={activeCity}
        assessment={ws.workspace.assessment}
        cityQuery={ws.cityQuery}
        onCityQueryChange={ws.setCityQuery}
        searchingCities={ws.searchingCities}
        searchResults={ws.visibleSearchResults}
        onSelectCity={(city) => void ws.loadCityTelemetry(city, true)}
        onRefreshTelemetry={onRefreshTelemetry}
        videoId={INTRO_VIDEO_ID}
        autoSpeakVoice={prefs.autoSpeakVoice}
        onToggleAutoSpeak={() =>
          updatePrefs((prev) => ({ ...prev, autoSpeakVoice: !prev.autoSpeakVoice }))
        }
        onSubmitAudio={(audio) => actions.handleAskVoice(audio, true)}
        onSubmitSuggestedText={(q) =>
          ws.executeAssistantQuery({ question: q, autoSpeakReply: true, stayOnCurrentView: true })
        }
      />
      <span className="sr-only" data-active-city={activeCityName} />
    </>
  );
}

/**
 * Root client shell composing persisted family preferences, workspace air telemetry,
 * Material 3 Expressive adaptive navigation, tab views, and modal drawers.
 */
export function VayuVatavranApp({
  initialAssessment,
}: VayuVatavranAppProps): React.ReactElement {
  const { prefs, updatePrefs } = useStoredPreferences();
  const [, refreshLocale] = useState(0);

  useEffect(() => {
    let active = true;
    void loadMessages(prefs.language).then(() => {
      if (active) refreshLocale((value) => value + 1);
    });
    return () => {
      active = false;
    };
  }, [prefs.language]);
  const [uiState, dispatchUi] = useReducer(uiNavigationReducer, INITIAL_UI_STATE);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSelectTab = useCallback((tab: NavTab) => {
    stopSpeaking();
    dispatchUi({ type: 'SELECT_TAB', tab });
  }, []);

  const ws = useAirQualityWorkspace({
    initialAssessment,
    profile: prefs.profile,
    language: prefs.language,
    autoSpeakVoice: prefs.autoSpeakVoice,
    onSelectTab: handleSelectTab,
    onShowToast: setToastMessage,
  });

  const activeBand = ws.workspace.assessment?.cpcb.band ?? 'satisfactory';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-aqi-band', activeBand);
    root.lang = prefs.language;
  }, [prefs.theme, prefs.language, activeBand]);

  const clearAssistant = useCallback(
    () => ws.dispatchAssistant({ type: 'CLEAR_HISTORY' }),
    [ws]
  );

  const handleRefreshTelemetry = useCallback(() => {
    const target = ws.workspace.assessment?.city ?? resolveFallbackCity();
    void ws.loadCityTelemetry(target, true, 'restore');
  }, [ws]);

  const actions = useWorkspaceActions({
    language: prefs.language,
    profile: prefs.profile,
    assessment: ws.workspace.assessment,
    updatePrefs,
    clearAssistant,
    setToastMessage,
    executeAssistantQuery: ws.executeAssistantQuery,
  });

  return (
    <AppViewport
      uiState={uiState}
      dispatchUi={dispatchUi}
      prefs={prefs}
      updatePrefs={updatePrefs}
      ws={ws}
      actions={actions}
      toastMessage={toastMessage}
      onDismissToast={() => setToastMessage(null)}
      onSelectTab={handleSelectTab}
      onRefreshTelemetry={handleRefreshTelemetry}
    />
  );
}
