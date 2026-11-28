import React from 'react';
import type { CityLandmarkKey } from '@/types/airQuality';
import type { LandmarkArt } from './types';

type MetroLandmarkKey = Extract<CityLandmarkKey, 'mumbai' | 'delhi' | 'kolkata' | 'bengaluru'>;

export const METRO_SKYLINES: Record<MetroLandmarkKey, LandmarkArt> = {
  mumbai: {
    solid: (
      <g>
        {/* Bandra-Worli Sea Link Pylon & Stay Cables */}
        <g stroke="var(--aqi-accent)" strokeLinecap="round" opacity="0.4">
          <line x1="20" y1="100" x2="54" y2="54" strokeWidth="1.2" />
          <line x1="34" y1="100" x2="54" y2="54" strokeWidth="1.1" />
          <line x1="54" y1="54" x2="72" y2="100" strokeWidth="1.2" />
          <line x1="54" y1="54" x2="84" y2="100" strokeWidth="1.1" />
          <path d="M50 100 L54 50 L58 100 Z" fill="var(--aqi-accent)" stroke="none" />
        </g>

        {/* Taj Mahal Palace Dome & Wing */}
        <g transform="translate(182, 46)" fill="var(--aqi-accent)" opacity="0.52">
          <rect x="4" y="24" width="48" height="30" rx="2" />
          <path d="M16 24 Q28 4 40 24 Z" />
          <line x1="28" y1="3" x2="28" y2="9" stroke="var(--aqi-accent)" strokeWidth="2" />
          <path d="M5 24 Q9 15 13 24 Z" />
          <path d="M43 24 Q47 15 51 24 Z" />
        </g>

        {/* Gateway of India Centerpiece */}
        <g transform="translate(80, 28)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="4" y="70" width="92" height="6" rx="1.5" />
          <rect x="10" y="34" width="80" height="37" rx="2" />
          <rect x="8" y="30" width="84" height="5" rx="1.5" />
          <rect x="20" y="20" width="60" height="11" rx="1.5" />
          <path d="M34 20 C38 10, 44 6, 50 6 C56 6, 62 10, 66 20 Z" />
          <circle cx="50" cy="4" r="2" />
          <rect x="10" y="16" width="11" height="55" rx="1.5" />
          <path d="M8 16 Q15.5 6 23 16 Z" />
          <line x1="15.5" y1="4" x2="15.5" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.6" />
          <rect x="79" y="16" width="11" height="55" rx="1.5" />
          <path d="M77 16 Q84.5 6 92 16 Z" />
          <line x1="84.5" y1="4" x2="84.5" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.6" />
          <rect x="29" y="23" width="6" height="48" rx="1" />
          <path d="M28 23 Q32 16 36 23 Z" />
          <rect x="65" y="23" width="6" height="48" rx="1" />
          <path d="M64 23 Q68 16 72 23 Z" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(80, 28)" fill="#000">
        <path d="M36 72 L36 47 C36 37, 45 31, 50 29 C55 31, 64 37, 64 47 L64 72 Z" />
        <path d="M21 72 L21 53 C21 48, 24 45, 26.5 44 C29 45, 32 48, 32 53 L32 72 Z" />
        <path d="M68 72 L68 53 C68 48, 71 45, 73.5 44 C76 45, 79 48, 79 53 L79 72 Z" />
      </g>
    ),
  },

  delhi: {
    solid: (
      <g>
        {/* Qutub Minar */}
        <g transform="translate(38, 24)" fill="var(--aqi-accent)" opacity="0.56">
          <polygon points="8,76 22,76 18,12 12,12" />
          <rect x="8" y="25" width="14" height="2.6" rx="1" />
          <rect x="7" y="42" width="16" height="2.6" rx="1" />
          <rect x="6" y="59" width="18" height="2.8" rx="1" />
          <path d="M12 12 Q15 6 18 12 Z" />
        </g>

        {/* Lotus Temple */}
        <g transform="translate(182, 58)" fill="var(--aqi-accent)" opacity="0.56">
          <path d="M14 42 C7 28, 9 16, 20 12 C23 20, 25 31, 26 42 Z" />
          <path d="M38 42 C45 28, 43 16, 32 12 C29 20, 27 31, 26 42 Z" />
          <path d="M19 42 C19 23, 22 9, 26 3 C30 9, 33 23, 33 42 Z" />
          <path d="M5 42 C0 32, 3 24, 11 20 C13 28, 15 36, 18 42 Z" />
          <path d="M47 42 C52 32, 49 24, 41 20 C39 28, 37 36, 34 42 Z" />
        </g>

        {/* India Gate */}
        <g transform="translate(90, 26)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="4" y="70" width="72" height="6" rx="1.5" />
          <rect x="11" y="18" width="58" height="53" rx="1.5" />
          <rect x="7" y="13" width="66" height="5.5" rx="1.5" />
          <rect x="16" y="7" width="48" height="6.5" rx="1.5" />
          <rect x="27" y="3" width="26" height="4.5" rx="1.2" />
          <path d="M34 3 Q40 -2 46 3 Z" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(90, 26)" fill="#000">
        <path d="M27 72 L27 39 C27 26, 33 21, 40 21 C47 21, 53 26, 53 39 L53 72 Z" />
        <rect x="16" y="32" width="6" height="11" rx="3" />
        <rect x="58" y="32" width="6" height="11" rx="3" />
      </g>
    ),
  },

  kolkata: {
    solid: (
      <g>
        {/* Victoria Memorial */}
        <g transform="translate(178, 44)" fill="var(--aqi-accent)" opacity="0.46">
          <rect x="6" y="34" width="54" height="20" rx="2" />
          <rect x="22" y="24" width="22" height="11" rx="1" />
          <path d="M23 24 Q33 5 43 24 Z" />
          <line x1="33" y1="3" x2="33" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.8" />
          <path d="M8 34 Q13 23 18 34 Z" />
          <path d="M48 34 Q53 23 58 34 Z" />
        </g>

        {/* Howrah Bridge Balanced Cantilever Truss */}
        <g
          transform="translate(20, 28)"
          stroke="var(--aqi-accent)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
          opacity="0.88"
        >
          <line x1="2" y1="70" x2="218" y2="70" strokeWidth="3.2" />
          <line x1="58" y1="12" x2="58" y2="70" strokeWidth="3.6" />
          <line x1="162" y1="12" x2="162" y2="70" strokeWidth="3.6" />
          <path d="M10 70 L58 12 L94 36 L126 36 L162 12 L210 70" strokeWidth="2.8" />
          <line x1="34" y1="41" x2="34" y2="70" strokeWidth="1.8" />
          <line x1="34" y1="41" x2="58" y2="70" strokeWidth="1.6" />
          <line x1="58" y1="12" x2="76" y2="70" strokeWidth="1.6" />
          <line x1="76" y1="24" x2="76" y2="70" strokeWidth="1.8" />
          <line x1="94" y1="36" x2="94" y2="70" strokeWidth="1.8" />
          <line x1="94" y1="36" x2="110" y2="70" strokeWidth="1.6" />
          <line x1="126" y1="36" x2="110" y2="70" strokeWidth="1.6" />
          <line x1="126" y1="36" x2="126" y2="70" strokeWidth="1.8" />
          <line x1="144" y1="24" x2="144" y2="70" strokeWidth="1.8" />
          <line x1="162" y1="12" x2="144" y2="70" strokeWidth="1.6" />
          <line x1="186" y1="41" x2="186" y2="70" strokeWidth="1.8" />
          <line x1="186" y1="41" x2="162" y2="70" strokeWidth="1.6" />
        </g>
      </g>
    ),
  },

  bengaluru: {
    solid: (
      <g>
        {/* Lalbagh Canopy */}
        <g fill="var(--aqi-accent)" opacity="0.62">
          <circle cx="42" cy="86" r="15" />
          <circle cx="57" cy="90" r="11" />
          <circle cx="216" cy="86" r="15" />
          <circle cx="201" cy="90" r="11" />
        </g>

        {/* Vidhana Soudha */}
        <g transform="translate(56, 30)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="4" y="66" width="140" height="6" rx="1.5" />
          <rect x="18" y="42" width="112" height="25" rx="2" />
          <rect x="40" y="34" width="68" height="33" rx="1.5" />
          <rect x="54" y="23" width="40" height="12" rx="1.5" />
          <path d="M58 23 C61 8, 87 8, 90 23 Z" />
          <line x1="74" y1="2" x2="74" y2="9" stroke="var(--aqi-accent)" strokeWidth="2" />
          <rect x="22" y="32" width="14" height="11" rx="1" />
          <path d="M21 32 Q29 21 37 32 Z" />
          <rect x="112" y="32" width="14" height="11" rx="1" />
          <path d="M111 32 Q119 21 127 32 Z" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(56, 30)" fill="#000">
        {[46, 56, 66, 76, 86, 96].map((px) => (
          <rect key={px} x={px} y="41" width="4.5" height="24" rx="1" />
        ))}
      </g>
    ),
  },
};
