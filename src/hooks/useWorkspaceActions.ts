'use client';

import { useCallback } from 'react';
import type {
  AirQualityAssessment,
  HouseholdProfileId,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import type { AssistantTurn } from '@/machines/appStateMachine';
import { getMessages } from '@/i18n/messages';
import { buildFamilyAdvisoryText } from '@/utils/shareAndTts';
import type { useStoredPreferences } from '@/hooks/useStoredPreferences';

interface UseWorkspaceActionsParams {
  readonly language: LanguageCode;
  readonly profile: HouseholdProfileId;
  readonly assessment: AirQualityAssessment | null;
  readonly updatePrefs: ReturnType<typeof useStoredPreferences>['updatePrefs'];
  readonly clearAssistant: () => void;
  readonly setToastMessage: (msg: string) => void;
  readonly executeAssistantQuery: (params: {
    readonly question?: string;
    readonly audio?: VoiceAudioPayload;
    readonly autoSpeakReply?: boolean;
    readonly stayOnCurrentView?: boolean;
  }) => Promise<AssistantTurn | null>;
}

/**
 * Encapsulates habit toggles, clipboard copy, chat reset, and text/voice assistant triggers
 * so VayuVatavranApp remains purely focused on layout composition.
 */
export function useWorkspaceActions(params: UseWorkspaceActionsParams) {
  const {
    language,
    profile,
    assessment,
    updatePrefs,
    clearAssistant,
    setToastMessage,
    executeAssistantQuery,
  } = params;
  const msgs = getMessages(language);

  const handleAskQuestion = useCallback(
    (question: string): Promise<AssistantTurn | null> => executeAssistantQuery({ question }),
    [executeAssistantQuery]
  );

  const handleAskVoice = useCallback(
    (audio: VoiceAudioPayload, stayOnCurrentView = false): Promise<AssistantTurn | null> =>
      executeAssistantQuery({ audio, autoSpeakReply: true, stayOnCurrentView }),
    [executeAssistantQuery]
  );

  const handleToggleHack = useCallback(
    (id: string) => {
      updatePrefs((prev) => ({
        ...prev,
        completedHackIds: prev.completedHackIds.includes(id)
          ? prev.completedHackIds.filter((item) => item !== id)
          : [...prev.completedHackIds, id],
      }));
      setToastMessage(msgs.workspace.habitSavedToast);
    },
    [msgs.workspace.habitSavedToast, setToastMessage, updatePrefs]
  );

  const handleCopyText = useCallback(
    (text: string) => {
      if (typeof navigator === 'undefined' || !navigator.clipboard) return;
      void navigator.clipboard.writeText(text).then(() => {
        setToastMessage(msgs.workspace.copiedToast);
      });
    },
    [msgs.workspace.copiedToast, setToastMessage]
  );

  const handleCopyAdvisory = useCallback(() => {
    if (!assessment) return;
    handleCopyText(buildFamilyAdvisoryText(assessment, profile, language));
  }, [assessment, handleCopyText, language, profile]);

  const handleClearChat = useCallback(() => {
    clearAssistant();
    setToastMessage(msgs.workspace.chatClearedToast);
  }, [clearAssistant, msgs.workspace.chatClearedToast, setToastMessage]);

  return {
    handleAskQuestion,
    handleAskVoice,
    handleToggleHack,
    handleCopyText,
    handleCopyAdvisory,
    handleClearChat,
  };
}
