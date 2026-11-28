import React from 'react';
import type { CityLandmarkKey } from '@/types/airQuality';
import type { LandmarkArt } from './types';

type RegionalLandmarkKey = Extract<
  CityLandmarkKey,
  'kochi' | 'punjab' | 'chandigarh' | 'northeast' | 'himalayas' | 'odisha' | 'generic'
>;

export const REGIONAL_SKYLINES: Record<RegionalLandmarkKey, LandmarkArt> = {
  kochi: {
    solid: (
      <g>
        <g stroke="var(--aqi-accent)" strokeLinecap="round" fill="none" opacity="0.6">
          <path d="M42 100 Q36 70 46 46" strokeWidth="3.2" />
          <path d="M46 46 Q30 40 24 50 M46 46 Q38 33 50 33 M46 46 Q60 40 66 49" strokeWidth="2" />
          <path d="M214 100 Q220 72 208 48" strokeWidth="3.2" />
          <path
            d="M208 48 Q194 42 188 51 M208 48 Q204 35 216 35 M208 48 Q224 42 230 52"
            strokeWidth="2"
          />
        </g>
        <g stroke="var(--aqi-accent)" strokeLinecap="round" fill="none" opacity="0.88">
          <line x1="62" y1="96" x2="134" y2="96" strokeWidth="2.8" />
          <line x1="104" y1="96" x2="112" y2="54" strokeWidth="3" />
          <line x1="126" y1="96" x2="112" y2="54" strokeWidth="2.6" />
          <path d="M68 70 L112 54 L178 30" strokeWidth="3" />
          <path d="M112 54 L170 46" strokeWidth="2.2" />
          <line x1="178" y1="30" x2="158" y2="66" strokeWidth="1.5" />
          <line x1="178" y1="30" x2="196" y2="66" strokeWidth="1.5" />
          <path
            d="M158 66 Q177 88 196 66"
            strokeWidth="2.2"
            fill="var(--aqi-accent)"
            fillOpacity="0.24"
          />
          <line x1="72" y1="70" x2="72" y2="85" strokeWidth="1.5" />
          <circle cx="72" cy="87" r="3.5" fill="var(--aqi-accent)" />
          <line x1="84" y1="65" x2="84" y2="82" strokeWidth="1.5" />
          <circle cx="84" cy="84" r="3" fill="var(--aqi-accent)" />
        </g>
      </g>
    ),
  },

  punjab: {
    solid: (
      <g>
        <g transform="translate(64, 24)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="4" y="70" width="124" height="5" rx="1.5" />
          <line
            x1="12"
            y1="80"
            x2="120"
            y2="80"
            stroke="var(--aqi-accent)"
            strokeWidth="2"
            opacity="0.48"
          />
          <rect x="26" y="38" width="80" height="33" rx="2" />
          <path d="M48 38 C48 19, 59 12, 66 10 C73 12, 84 19, 84 38 Z" />
          <line x1="66" y1="3" x2="66" y2="11" stroke="var(--aqi-accent)" strokeWidth="2.1" />
          <path d="M28 38 Q33.5 26 39 38 Z" />
          <path d="M93 38 Q98.5 26 104 38 Z" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(64, 24)" fill="#000">
        {[34, 48, 62, 76, 90].map((ax) => (
          <path
            key={ax}
            d={`M${ax} 69 L${ax} 54 Q${ax + 4} 48 ${ax + 8} 54 L${ax + 8} 69 Z`}
          />
        ))}
      </g>
    ),
  },

  chandigarh: {
    solid: (
      <g>
        <path
          d="M0 98 L46 72 L106 84 L166 68 L224 80 L260 72 L260 112 L0 112 Z"
          fill="var(--aqi-accent)"
          opacity="0.22"
        />
        <g transform="translate(36, 56)" fill="var(--aqi-accent)" opacity="0.52">
          <rect x="4" y="24" width="52" height="18" rx="1.5" />
          <path d="M2 24 Q30 14 58 24 L54 20 Q30 10 6 20 Z" />
        </g>
        <g transform="translate(96, 20)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="6" y="74" width="68" height="6" rx="1.5" />
          <rect x="33" y="42" width="12" height="33" rx="1.5" />
          <path d="M39 43 C21 36, 17 22, 34 15 C42 12, 54 14, 62 21 L67 27 L49 28 L64 34 L56 41 C50 43, 44 43, 39 43 Z" />
        </g>
        <g stroke="var(--aqi-accent)" strokeLinecap="round" opacity="0.54">
          <line x1="176" y1="86" x2="224" y2="86" strokeWidth="2.4" />
          <line x1="184" y1="93" x2="218" y2="93" strokeWidth="1.8" />
        </g>
      </g>
    ),
  },

  northeast: {
    solid: (
      <g>
        <path
          d="M0 96 Q54 64 114 76 Q172 88 214 62 Q242 54 260 72 L260 112 L0 112 Z"
          fill="var(--aqi-accent)"
          opacity="0.26"
        />
        <g stroke="var(--aqi-accent)" fill="none" opacity="0.86">
          <line x1="14" y1="84" x2="246" y2="84" strokeWidth="3" />
          {[28, 78, 128, 178].map((sx) => (
            <g key={sx} strokeWidth="2">
              <polygon points={`${sx},84 ${sx + 25},58 ${sx + 50},84`} />
              <line x1={sx + 25} y1="58" x2={sx + 25} y2="84" />
            </g>
          ))}
        </g>
        <g transform="translate(100, 22)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="12" y="28" width="36" height="18" rx="1.5" />
          <path d="M14 28 C16 14, 24 7, 30 5 C36 7, 44 14, 46 28 Z" />
          <line x1="30" y1="0" x2="30" y2="6" stroke="var(--aqi-accent)" strokeWidth="2" />
        </g>
      </g>
    ),
  },

  himalayas: {
    solid: (
      <g>
        <path
          d="M0 100 L42 46 L76 74 L118 24 L158 68 L200 32 L236 72 L260 54 L260 112 L0 112 Z"
          fill="var(--aqi-accent)"
          opacity="0.34"
        />
        <g transform="translate(82, 34)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="28" y="42" width="40" height="24" rx="2" />
          <path d="M18 42 Q48 33 78 42 Z" />
          <path d="M24 31 Q48 22 72 31 Z" />
          <path d="M32 20 Q48 11 64 20 Z" />
          <circle cx="48" cy="11" r="2.8" />
        </g>
        <g fill="var(--aqi-accent)" opacity="0.72">
          {[36, 56, 186, 206].map((tx, i) => (
            <g key={i} transform={`translate(${tx}, ${i % 2 === 0 ? 52 : 60})`}>
              <polygon points="9,0 2,16 16,16" />
              <polygon points="9,10 0,28 18,28" />
              <polygon points="9,20 -2,39 20,39" />
            </g>
          ))}
        </g>
      </g>
    ),
  },

  odisha: {
    solid: (
      <g>
        <g transform="translate(36, 48)" stroke="var(--aqi-accent)" fill="none" opacity="0.68">
          <circle cx="22" cy="22" r="19" strokeWidth="3" />
          <circle cx="22" cy="22" r="4.5" fill="var(--aqi-accent)" />
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="22"
              y1="3"
              x2="22"
              y2="41"
              strokeWidth="1.9"
              transform={`rotate(${deg} 22 22)`}
            />
          ))}
        </g>
        <g transform="translate(94, 20)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="14" y="54" width="56" height="26" rx="2" />
          <path d="M20 54 C20 32, 30 15, 42 8 C54 15, 64 32, 64 54 Z" />
          <ellipse cx="42" cy="8" rx="8.5" ry="3.8" />
          <line x1="42" y1="0" x2="42" y2="6" stroke="var(--aqi-accent)" strokeWidth="2.1" />
          <polygon points="66,80 66,56 88,42 110,56 110,80" />
        </g>
      </g>
    ),
  },

  generic: {
    solid: (
      <g>
        <g transform="translate(66, 26)" fill="var(--aqi-accent)" opacity="0.86">
          <rect x="6" y="70" width="116" height="6" rx="1.5" />
          <path d="M26 70 C26 26, 102 26, 102 70 Z" />
          <rect x="56" y="25" width="16" height="8" rx="1" />
          <line x1="64" y1="18" x2="64" y2="25" stroke="var(--aqi-accent)" strokeWidth="2.3" />
          <rect x="16" y="42" width="4.5" height="30" rx="1" />
          <rect x="40" y="42" width="4.5" height="30" rx="1" />
          <path d="M10 45 Q30 40 50 45 L50 49 Q30 44 10 49 Z" />
          <path d="M12 53 Q30 48 48 53 L48 56 Q30 51 12 56 Z" />
        </g>
      </g>
    ),
  },
};
