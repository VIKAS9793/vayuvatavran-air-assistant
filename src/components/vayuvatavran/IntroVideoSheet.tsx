'use client';

import React from 'react';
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
  const isHi = language === 'hi';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isHi ? 'VayuVatavran डेमो गाइड' : 'VayuVatavran Family Walkthrough'}
      subtitle={
        isHi
          ? 'सुबह-शाम के स्मॉग से बचें और साफ हवा का सही समय जानें'
          : 'See live air quality checks, Indian voice queries, and home air tips in action'
      }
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
