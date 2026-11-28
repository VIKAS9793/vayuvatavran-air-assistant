'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import { BottomSheet } from '@/components/m3e/Overlays';
import type { LanguageCode } from '@/types/airQuality';

interface IntroVideoSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly videoId: string;
  readonly language: LanguageCode;
}

/**
 * On-demand privacy-enhanced YouTube embed (only rendered when NEXT_PUBLIC_INTRO_VIDEO_ID is configured).
 */
export function IntroVideoSheet({
  open,
  onClose,
  videoId,
  language,
}: IntroVideoSheetProps): React.ReactElement | null {
  if (!videoId) return null;
  const msgs = getMessages(language);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={msgs.sheets.videoTitle}
      subtitle={msgs.sheets.videoSubtitle}
      closeAriaLabel={msgs.common.closePanelAria}
    >
      <div className="aspect-video w-full overflow-hidden rounded-[22px] bg-black shadow-md">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`}
          title="VayuVatavran Family Air Guide Demo"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    </BottomSheet>
  );
}
