'use client';

import React from 'react';
import type {
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import type { AssistantMachineState, NavTab } from '@/machines/appStateMachine';
import { getMessages } from '@/i18n/messages';
import { TodayPulseView } from '@/components/vayuvatavran/TodayPulseView';
import { IndoorDefenseView } from '@/components/vayuvatavran/IndoorDefenseView';
import { CompanionView } from '@/components/vayuvatavran/CompanionView';
import { ImpactLedgerView } from '@/components/vayuvatavran/ImpactLedgerView';
import type { M3ShapeName } from '@/design/shapes';

interface WorkspaceTabContentProps {
  readonly activeTab: NavTab;
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly profile: HouseholdProfileId;
  readonly language: LanguageCode;
  readonly completedHackIds: readonly string[];
  readonly sharedCommuteTrips: number;
  readonly assistant: AssistantMachineState;
  readonly whatsAppHref: string;
  readonly introVideoId: string;
  readonly onChangeProfile: (profile: HouseholdProfileId) => void;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly onOpenWhySheet: () => void;
  readonly onOpenVoiceSheet: () => void;
  readonly onOpenVideoGuide: () => void;
  readonly onCopyAdvisory: () => void;
  readonly onCopyText: (text: string) => void;
  readonly onAskQuestion: (question: string) => void;
  readonly onSubmitVoice: (audio: VoiceAudioPayload) => Promise<unknown>;
  readonly onClearChat: () => void;
  readonly onToggleHack: (id: string) => void;
  readonly onChangeCommuteTrips: (delta: number) => void;
}

/**
 * Switches between the 4 consolidated family air-guidance destinations while keeping
 * VayuVatavranApp concise and cleanly separated by responsibility.
 */
export function WorkspaceTabContent({
  activeTab,
  assessment,
  activeShape,
  isLoading,
  profile,
  language,
  completedHackIds,
  sharedCommuteTrips,
  assistant,
  whatsAppHref,
  introVideoId,
  onChangeProfile,
  onSelectTab,
  onOpenWhySheet,
  onOpenVoiceSheet,
  onOpenVideoGuide,
  onCopyAdvisory,
  onCopyText,
  onAskQuestion,
  onSubmitVoice,
  onClearChat,
  onToggleHack,
  onChangeCommuteTrips,
}: WorkspaceTabContentProps): React.ReactElement | null {
  if (activeTab === 'today') {
    return (
      <TodayPulseView
        assessment={assessment}
        activeShape={activeShape}
        isLoading={isLoading}
        profile={profile}
        onChangeProfile={onChangeProfile}
        language={language}
        completedActionsCount={completedHackIds.length}
        sharedCommuteTrips={sharedCommuteTrips}
        onAskPrompt={onAskQuestion}
        onOpenWhySheet={onOpenWhySheet}
        onOpenVoiceSheet={onOpenVoiceSheet}
        onNavigateIndoor={() => onSelectTab('indoor')}
        onOpenCompanion={() => onSelectTab('companion')}
        onCopyAdvisory={onCopyAdvisory}
        whatsAppHref={whatsAppHref}
        introVideoId={introVideoId}
        onOpenVideoGuide={onOpenVideoGuide}
      />
    );
  }

  if (activeTab === 'companion') {
    return (
      <CompanionView
        state={assistant}
        assessment={assessment}
        language={language}
        onSubmitQuestion={onAskQuestion}
        onSubmitVoice={onSubmitVoice}
        onClearChat={onClearChat}
        onCopyText={onCopyText}
      />
    );
  }

  if (!assessment) return null;

  if (activeTab === 'indoor') {
    return (
      <IndoorDefenseView
        assessment={assessment}
        language={language}
        completedHackIds={completedHackIds}
        onToggleHack={onToggleHack}
      />
    );
  }

  if (activeTab === 'impact') {
    return (
      <ImpactLedgerView
        assessment={assessment}
        profile={profile}
        language={language}
        completedHackIds={completedHackIds}
        onToggleHack={onToggleHack}
        sharedCommuteTrips={sharedCommuteTrips}
        onChangeCommuteTrips={onChangeCommuteTrips}
      />
    );
  }

  return null;
}

export function WorkspaceErrorCard({
  language,
  errorMessage,
  onRetry,
}: {
  readonly language: LanguageCode;
  readonly errorMessage: string | null;
  readonly onRetry: () => void;
}): React.ReactElement {
  const msgs = getMessages(language);
  return (
    <div className="rounded-[28px] bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] p-8 space-y-4">
      <h1 className="m3e-section-heading">{msgs.workspace.errorTitle}</h1>
      <p className="m3e-body">{errorMessage}</p>
      <button
        type="button"
        onClick={onRetry}
        className="m3e-pressable inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold cursor-pointer"
      >
        <span>{msgs.workspace.retryMumbai}</span>
      </button>
    </div>
  );
}
