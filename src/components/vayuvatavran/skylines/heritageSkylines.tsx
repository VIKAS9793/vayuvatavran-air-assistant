import React from 'react';
import type { CityLandmarkKey } from '@/types/airQuality';
import type { LandmarkArt } from './types';

type HeritageLandmarkKey = Extract<
  CityLandmarkKey,
  'jaipur' | 'hyderabad' | 'chennai' | 'agra' | 'lucknow' | 'pune' | 'ahmedabad'
>;

export const HERITAGE_SKYLINES: Record<HeritageLandmarkKey, LandmarkArt> = {
  jaipur: {
    solid: (
      <g>
        <path
          d="M0 98 L40 72 L86 84 L136 64 L188 82 L226 62 L260 80 L260 112 L0 112 Z"
          fill="var(--aqi-accent)"
          opacity="0.24"
        />
        <g transform="translate(76, 22)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="8" y="64" width="92" height="17" rx="1.5" />
          <rect x="14" y="49" width="80" height="16" rx="1.5" />
          <rect x="22" y="35" width="64" height="15" rx="1.5" />
          <rect x="30" y="22" width="48" height="14" rx="1.5" />
          <rect x="40" y="10" width="28" height="13" rx="1.5" />
          <path d="M12 49 Q21 40 30 49 Z" />
          <path d="M78 49 Q87 40 96 49 Z" />
          <path d="M21 35 Q33 25 45 35 Z" />
          <path d="M63 35 Q75 25 87 35 Z" />
          <path d="M39 10 Q54 -1 69 10 Z" />
          <circle cx="54" cy="3" r="1.8" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(76, 22)" fill="#000">
        {[16, 29, 42, 55, 68, 81].map((xPos) => (
          <path
            key={`b-${xPos}`}
            d={`M${xPos} 78 L${xPos} 70 Q${xPos + 2.8} 66 ${xPos + 5.6} 70 L${xPos + 5.6} 78 Z`}
          />
        ))}
        {[22, 36, 50, 64, 78].map((xPos) => (
          <path
            key={`m-${xPos}`}
            d={`M${xPos} 61 L${xPos} 54 Q${xPos + 2.8} 50 ${xPos + 5.6} 54 L${xPos + 5.6} 61 Z`}
          />
        ))}
        {[34, 48, 62, 74].map((xPos) => (
          <circle key={`t-${xPos}`} cx={xPos + 2} cy={41} r={2.5} />
        ))}
      </g>
    ),
  },

  hyderabad: {
    solid: (
      <g>
        <g transform="translate(78, 22)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="14" y="76" width="76" height="6" rx="1.5" />
          <rect x="20" y="40" width="64" height="37" rx="1.5" />
          <rect x="18" y="35" width="68" height="5" rx="1" />
          <rect x="25" y="28" width="54" height="7" rx="1" />
          {[
            { x: 14, y: 12, w: 9 },
            { x: 29, y: 16, w: 7 },
            { x: 68, y: 16, w: 7 },
            { x: 81, y: 12, w: 9 },
          ].map((m, idx) => (
            <g key={idx}>
              <rect x={m.x} y={m.y} width={m.w} height={82 - m.y - 4} rx="2" />
              <rect x={m.x - 1.5} y={m.y + 10} width={m.w + 3} height="2.4" rx="1" />
              <rect x={m.x - 1.5} y={m.y + 21} width={m.w + 3} height="2.4" rx="1" />
              <path
                d={`M${m.x - 1} ${m.y} Q${m.x + m.w / 2} ${m.y - 9} ${m.x + m.w + 1} ${m.y} Z`}
              />
            </g>
          ))}
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(78, 22)" fill="#000">
        <path d="M36 77 L36 52 C36 44, 45 39, 52 37 C59 39, 68 44, 68 52 L68 77 Z" />
        {[33, 44, 55, 66].map((wx) => (
          <rect key={wx} x={wx} y="30" width="5" height="4" rx="2" />
        ))}
      </g>
    ),
  },

  chennai: {
    solid: (
      <g>
        <g fill="var(--aqi-accent)" opacity="0.56">
          <polygon points="40,100 54,100 51,50 43,50" />
          <rect x="42" y="44" width="10" height="6" rx="1" />
          <path d="M42 44 L47 38 L52 44 Z" />
        </g>
        <g transform="translate(84, 24)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="8" y="64" width="76" height="16" rx="1.5" />
          <rect x="14" y="51" width="64" height="14" rx="1.5" />
          <rect x="20" y="39" width="52" height="13" rx="1.5" />
          <rect x="25" y="28" width="42" height="12" rx="1.5" />
          <rect x="30" y="18" width="32" height="11" rx="1.5" />
          <path d="M29 18 C29 7, 63 7, 63 18 Z" />
          {[36, 41, 46, 51, 56].map((kx) => (
            <line
              key={kx}
              x1={kx}
              y1="3"
              x2={kx}
              y2="9"
              stroke="var(--aqi-accent)"
              strokeWidth="1.7"
            />
          ))}
        </g>
        <g transform="translate(192, 50)" stroke="var(--aqi-accent)" strokeLinecap="round" opacity="0.62">
          <path d="M16 52 Q20 30 14 14" strokeWidth="3.2" fill="none" />
          <path
            d="M14 14 Q2 10 -2 20 M14 14 Q4 3 16 3 M14 14 Q26 8 30 20 M14 14 Q22 18 24 27"
            strokeWidth="2"
            fill="none"
          />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(84, 24)" fill="#000">
        <rect x="37" y="58" width="18" height="22" rx="1" />
      </g>
    ),
  },

  agra: {
    solid: (
      <g>
        <g transform="translate(52, 24)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="6" y="70" width="144" height="7" rx="1.5" />
          <rect x="40" y="40" width="76" height="31" rx="1.5" />
          <rect x="62" y="34" width="32" height="37" rx="1.5" />
          <rect x="62" y="27" width="32" height="8" rx="1" />
          <path d="M60 27 C57 14, 69 5, 78 3 C87 5, 99 14, 96 27 Z" />
          <line x1="78" y1="-3" x2="78" y2="5" stroke="var(--aqi-accent)" strokeWidth="1.9" />
          <path d="M46 40 Q52.5 30 59 40 Z" />
          <path d="M97 40 Q103.5 30 110 40 Z" />
          {[12, 25, 124, 137].map((mx, i) => (
            <g key={i}>
              <polygon points={`${mx},70 ${mx + 7},70 ${mx + 5.5},24 ${mx + 1.5},24`} />
              <rect x={mx - 1} y="38" width="9" height="2" rx="1" />
              <rect x={mx} y="53" width="7" height="2" rx="1" />
              <path d={`M${mx + 0.5} 24 Q${mx + 3.5} 18 ${mx + 6.5} 24 Z`} />
            </g>
          ))}
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(52, 24)" fill="#000">
        <path d="M68 72 L68 50 C68 43, 73 39, 78 38 C83 39, 88 43, 88 50 L88 72 Z" />
        <rect x="47" y="48" width="9" height="19" rx="4" />
        <rect x="100" y="48" width="9" height="19" rx="4" />
      </g>
    ),
  },

  lucknow: {
    solid: (
      <g>
        <g transform="translate(64, 24)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="6" y="70" width="120" height="6" rx="1.5" />
          <rect x="12" y="34" width="108" height="37" rx="2" />
          <path d="M36 34 C40 16, 92 16, 96 34 Z" />
          <rect x="57" y="10" width="18" height="10" rx="2" />
          <path d="M55 10 Q66 0 77 10 Z" />
          <line x1="66" y1="-2" x2="66" y2="3" stroke="var(--aqi-accent)" strokeWidth="1.9" />
          <rect x="18" y="18" width="12" height="17" rx="1.5" />
          <path d="M16 18 Q24 8 32 18 Z" />
          <rect x="102" y="18" width="12" height="17" rx="1.5" />
          <path d="M100 18 Q108 8 116 18 Z" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(64, 24)" fill="#000">
        <path d="M46 72 L46 49 C46 38, 56 30, 66 28 C76 30, 86 38, 86 49 L86 72 Z" />
        <rect x="20" y="48" width="12" height="22" rx="6" />
        <rect x="100" y="48" width="12" height="22" rx="6" />
      </g>
    ),
  },

  pune: {
    solid: (
      <g>
        <path
          d="M0 98 L44 64 L96 76 L176 74 L220 58 L260 80 L260 112 L0 112 Z"
          fill="var(--aqi-accent)"
          opacity="0.24"
        />
        <g transform="translate(68, 28)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="4" y="66" width="116" height="7" rx="1.5" />
          <rect x="8" y="28" width="24" height="39" rx="6" />
          <rect x="92" y="28" width="24" height="39" rx="6" />
          <rect x="30" y="34" width="64" height="33" rx="1.5" />
          <rect x="40" y="18" width="44" height="17" rx="1.5" />
          {[10, 18, 26, 42, 52, 62, 72, 94, 102, 110].map((cx) => {
            const top = cx < 30 || cx > 86 ? 28 : 18;
            const peak = cx < 30 || cx > 86 ? 20 : 10;
            return (
              <path
                key={cx}
                d={`M${cx} ${top} L${cx} ${top - 5} Q${cx + 2.8} ${peak} ${cx + 5.6} ${top - 5} L${cx + 5.6} ${top} Z`}
              />
            );
          })}
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(68, 28)" fill="#000">
        <path d="M49 67 L49 46 Q62 36 75 46 L75 67 Z" />
      </g>
    ),
  },

  ahmedabad: {
    solid: (
      <g>
        <g transform="translate(24, 44)" stroke="var(--aqi-accent)" fill="none" opacity="0.52">
          <path d="M4 54 Q106 8 208 54" strokeWidth="3" />
          <path d="M4 54 Q106 24 208 54" strokeWidth="1.6" />
        </g>
        <g transform="translate(88, 28)" fill="var(--aqi-accent)" opacity="0.88">
          <rect x="6" y="66" width="72" height="6" rx="1.5" />
          <rect x="10" y="20" width="64" height="47" rx="2" />
          <path d="M22 20 L42 10 L62 20 Z" />
        </g>
        <g
          transform="translate(88, 28)"
          stroke="var(--aqi-accent)"
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
          opacity="0.92"
        >
          <path d="M42 63 Q42 46 28 38 M42 63 Q42 46 56 38 M42 52 Q42 37 42 32" />
        </g>
      </g>
    ),
    cutouts: (
      <g transform="translate(88, 28)" fill="#000">
        <path d="M20 63 L20 44 C20 30, 64 30, 64 44 L64 63 Z" />
      </g>
    ),
  },
};
