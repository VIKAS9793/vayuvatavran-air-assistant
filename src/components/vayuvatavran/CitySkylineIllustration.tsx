'use client';

import React, { useId } from 'react';
import type { CityLandmarkKey } from '@/types/airQuality';

interface CitySkylineIllustrationProps {
  readonly landmarkKey: CityLandmarkKey;
  readonly height?: number;
  readonly className?: string;
}

interface LandmarkArt {
  readonly solid: React.ReactNode;
  readonly cutouts?: React.ReactNode;
}

/**
 * Returns architecturally authentic silhouette shapes (inside safe X range 24..236 on a 260x132 viewBox)
 * plus optional SVG mask cutouts so sky gradient and distant mist shine naturally through arches and jali windows.
 */
function buildLandmarkArt(landmarkKey: CityLandmarkKey): LandmarkArt {
  switch (landmarkKey) {
    case 'mumbai':
      return {
        solid: (
          <g>
            {/* Bandra-Worli Sea Link Pylon & Stay Cables (Left, fully inside safe frame) */}
            <g stroke="var(--aqi-accent)" strokeLinecap="round" opacity="0.4">
              <line x1="20" y1="100" x2="54" y2="54" strokeWidth="1.2" />
              <line x1="34" y1="100" x2="54" y2="54" strokeWidth="1.1" />
              <line x1="54" y1="54" x2="72" y2="100" strokeWidth="1.2" />
              <line x1="54" y1="54" x2="84" y2="100" strokeWidth="1.1" />
              <path d="M50 100 L54 50 L58 100 Z" fill="var(--aqi-accent)" stroke="none" />
            </g>

            {/* Taj Mahal Palace Dome & Wing (Right) */}
            <g transform="translate(182, 46)" fill="var(--aqi-accent)" opacity="0.52">
              <rect x="4" y="24" width="48" height="30" rx="2" />
              <path d="M16 24 Q28 4 40 24 Z" />
              <line x1="28" y1="3" x2="28" y2="9" stroke="var(--aqi-accent)" strokeWidth="2" />
              <path d="M5 24 Q9 15 13 24 Z" />
              <path d="M43 24 Q47 15 51 24 Z" />
            </g>

            {/* Gateway of India Centerpiece (Indo-Saracenic Arch & 4 Chhatri Turrets) */}
            <g transform="translate(80, 28)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="4" y="70" width="92" height="6" rx="1.5" />
              <rect x="10" y="34" width="80" height="37" rx="2" />
              <rect x="8" y="30" width="84" height="5" rx="1.5" />
              <rect x="20" y="20" width="60" height="11" rx="1.5" />
              {/* Central Indo-Saracenic crown pediment */}
              <path d="M34 20 C38 10, 44 6, 50 6 C56 6, 62 10, 66 20 Z" />
              <circle cx="50" cy="4" r="2" />
              {/* Flanking corner Chhatri turrets */}
              <rect x="10" y="16" width="11" height="55" rx="1.5" />
              <path d="M8 16 Q15.5 6 23 16 Z" />
              <line x1="15.5" y1="4" x2="15.5" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.6" />
              <rect x="79" y="16" width="11" height="55" rx="1.5" />
              <path d="M77 16 Q84.5 6 92 16 Z" />
              <line x1="84.5" y1="4" x2="84.5" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.6" />
              {/* Inner pilasters */}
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
      };

    case 'delhi':
      return {
        solid: (
          <g>
            {/* Qutub Minar Tapered Ringed Sandstone Spire (Left) */}
            <g transform="translate(38, 24)" fill="var(--aqi-accent)" opacity="0.56">
              <polygon points="8,76 22,76 18,12 12,12" />
              <rect x="8" y="25" width="14" height="2.6" rx="1" />
              <rect x="7" y="42" width="16" height="2.6" rx="1" />
              <rect x="6" y="59" width="18" height="2.8" rx="1" />
              <path d="M12 12 Q15 6 18 12 Z" />
            </g>

            {/* Lotus Temple Blooming White Petals (Right) */}
            <g transform="translate(182, 58)" fill="var(--aqi-accent)" opacity="0.56">
              <path d="M14 42 C7 28, 9 16, 20 12 C23 20, 25 31, 26 42 Z" />
              <path d="M38 42 C45 28, 43 16, 32 12 C29 20, 27 31, 26 42 Z" />
              <path d="M19 42 C19 23, 22 9, 26 3 C30 9, 33 23, 33 42 Z" />
              <path d="M5 42 C0 32, 3 24, 11 20 C13 28, 15 36, 18 42 Z" />
              <path d="M47 42 C52 32, 49 24, 41 20 C39 28, 37 36, 34 42 Z" />
            </g>

            {/* India Gate Centerpiece */}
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
      };

    case 'kolkata':
      return {
        solid: (
          <g>
            {/* Victoria Memorial Marble Dome & Angel Silhouette (Right) */}
            <g transform="translate(178, 44)" fill="var(--aqi-accent)" opacity="0.46">
              <rect x="6" y="34" width="54" height="20" rx="2" />
              <rect x="22" y="24" width="22" height="11" rx="1" />
              <path d="M23 24 Q33 5 43 24 Z" />
              <line x1="33" y1="3" x2="33" y2="9" stroke="var(--aqi-accent)" strokeWidth="1.8" />
              <path d="M8 34 Q13 23 18 34 Z" />
              <path d="M48 34 Q53 23 58 34 Z" />
            </g>

            {/* Howrah Bridge True Balanced Cantilever Steel Truss */}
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
              {/* Twin Pylon Towers */}
              <line x1="58" y1="12" x2="58" y2="70" strokeWidth="3.6" />
              <line x1="162" y1="12" x2="162" y2="70" strokeWidth="3.6" />
              {/* Cantilever Span Chord */}
              <path d="M10 70 L58 12 L94 36 L126 36 L162 12 L210 70" strokeWidth="2.8" />
              {/* Pratt Truss Diagonals & Hangers */}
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
      };

    case 'bengaluru':
      return {
        solid: (
          <g>
            {/* Lalbagh & Cubbon Park Lush Rain Trees Flanking Both Sides */}
            <g fill="var(--aqi-accent)" opacity="0.62">
              <circle cx="42" cy="86" r="15" />
              <circle cx="57" cy="90" r="11" />
              <circle cx="216" cy="86" r="15" />
              <circle cx="201" cy="90" r="11" />
            </g>

            {/* Vidhana Soudha Neo-Dravidian Granite Facade */}
            <g transform="translate(56, 30)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="4" y="66" width="140" height="6" rx="1.5" />
              <rect x="18" y="42" width="112" height="25" rx="2" />
              <rect x="40" y="34" width="68" height="33" rx="1.5" />
              {/* Stepped Dravidian Dome & Corner Cupolas */}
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
      };

    case 'jaipur':
      return {
        solid: (
          <g>
            {/* Aravalli Ridge Horizon */}
            <path
              d="M0 98 L40 72 L86 84 L136 64 L188 82 L226 62 L260 80 L260 112 L0 112 Z"
              fill="var(--aqi-accent)"
              opacity="0.24"
            />
            {/* Hawa Mahal 5-Storey Honeycomb Pyramid */}
            <g transform="translate(76, 22)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="8" y="64" width="92" height="17" rx="1.5" />
              <rect x="14" y="49" width="80" height="16" rx="1.5" />
              <rect x="22" y="35" width="64" height="15" rx="1.5" />
              <rect x="30" y="22" width="48" height="14" rx="1.5" />
              <rect x="40" y="10" width="28" height="13" rx="1.5" />
              {/* Curved Rajput Bangla Domes */}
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
      };

    case 'hyderabad':
      return {
        solid: (
          <g>
            {/* Charminar Monument (4 Fluted Minarets + Balconies + Arch) */}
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
      };

    case 'chennai':
      return {
        solid: (
          <g>
            {/* Marina Lighthouse (Left, safely inside x=40..56) */}
            <g fill="var(--aqi-accent)" opacity="0.56">
              <polygon points="40,100 54,100 51,50 43,50" />
              <rect x="42" y="44" width="10" height="6" rx="1" />
              <path d="M42 44 L47 38 L52 44 Z" />
            </g>

            {/* Dravidian Temple Gopuram */}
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

            {/* Coastal Coconut Palm Silhouette (Right, safely inside x=190..226) */}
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
      };

    case 'agra':
      return {
        solid: (
          <g>
            {/* Taj Mahal Marble Ensemble */}
            <g transform="translate(52, 24)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="6" y="70" width="144" height="7" rx="1.5" />
              <rect x="40" y="40" width="76" height="31" rx="1.5" />
              <rect x="62" y="34" width="32" height="37" rx="1.5" />
              {/* Onion Dome + Drum + Lotus Finial */}
              <rect x="62" y="27" width="32" height="8" rx="1" />
              <path d="M60 27 C57 14, 69 5, 78 3 C87 5, 99 14, 96 27 Z" />
              <line x1="78" y1="-3" x2="78" y2="5" stroke="var(--aqi-accent)" strokeWidth="1.9" />
              {/* Flanking Chhatri Cupolas */}
              <path d="M46 40 Q52.5 30 59 40 Z" />
              <path d="M97 40 Q103.5 30 110 40 Z" />
              {/* 4 Framing Marble Minarets */}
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
      };

    case 'lucknow':
      return {
        solid: (
          <g>
            {/* Rumi Darwaza & Bara Imambara */}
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
      };

    case 'pune':
      return {
        solid: (
          <g>
            {/* Sahyadri Western Ghats Plateau Horizon */}
            <path
              d="M0 98 L44 64 L96 76 L176 74 L220 58 L260 80 L260 112 L0 112 Z"
              fill="var(--aqi-accent)"
              opacity="0.24"
            />
            {/* Shaniwar Wada Maratha Fortified Delhi Darwaza Gatehouse */}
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
      };

    case 'ahmedabad':
      return {
        solid: (
          <g>
            {/* Atal Sabarmati Bridge Parabolic Arch Rib */}
            <g transform="translate(24, 44)" stroke="var(--aqi-accent)" fill="none" opacity="0.52">
              <path d="M4 54 Q106 8 208 54" strokeWidth="3" />
              <path d="M4 54 Q106 24 208 54" strokeWidth="1.6" />
            </g>
            {/* Sidi Saiyyed Mosque Frame + Tree-of-Life Tracery */}
            <g transform="translate(88, 28)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="6" y="66" width="72" height="6" rx="1.5" />
              <rect x="10" y="20" width="64" height="47" rx="2" />
              <path d="M22 20 L42 10 L62 20 Z" />
            </g>
            {/* Carved Tree-of-Life Branches Rendered Crisp Above Mask Opening */}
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
      };

    case 'kochi':
      return {
        solid: (
          <g>
            {/* Backwater Coconut Palms (Safely Inside 32..226) */}
            <g stroke="var(--aqi-accent)" strokeLinecap="round" fill="none" opacity="0.6">
              <path d="M42 100 Q36 70 46 46" strokeWidth="3.2" />
              <path d="M46 46 Q30 40 24 50 M46 46 Q38 33 50 33 M46 46 Q60 40 66 49" strokeWidth="2" />
              <path d="M214 100 Q220 72 208 48" strokeWidth="3.2" />
              <path
                d="M208 48 Q194 42 188 51 M208 48 Q204 35 216 35 M208 48 Q224 42 230 52"
                strokeWidth="2"
              />
            </g>
            {/* Kochi Cantilever Chinese Fishing Nets */}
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
      };

    case 'punjab':
      return {
        solid: (
          <g>
            {/* Harmandir Sahib (Golden Temple Pavilion) Over Amrit Sarovar Reflection */}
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
              {/* Lotus-crested Sikh Central Dome & Corner Chhatris */}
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
      };

    case 'chandigarh':
      return {
        solid: (
          <g>
            {/* Shivalik Foothills Behind Capitol Complex */}
            <path
              d="M0 98 L46 72 L106 84 L166 68 L224 80 L260 72 L260 112 L0 112 Z"
              fill="var(--aqi-accent)"
              opacity="0.22"
            />
            {/* Capitol Palace Parabolic Concrete Canopy (Left) */}
            <g transform="translate(36, 56)" fill="var(--aqi-accent)" opacity="0.52">
              <rect x="4" y="24" width="52" height="18" rx="1.5" />
              <path d="M2 24 Q30 14 58 24 L54 20 Q30 10 6 20 Z" />
            </g>
            {/* Iconic Le Corbusier Open Hand Monument (Center) */}
            <g transform="translate(96, 20)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="6" y="74" width="68" height="6" rx="1.5" />
              <rect x="33" y="42" width="12" height="33" rx="1.5" />
              <path d="M39 43 C21 36, 17 22, 34 15 C42 12, 54 14, 62 21 L67 27 L49 28 L64 34 L56 41 C50 43, 44 43, 39 43 Z" />
            </g>
            {/* Sukhna Lake Water Ripples (Right) */}
            <g stroke="var(--aqi-accent)" strokeLinecap="round" opacity="0.54">
              <line x1="176" y1="86" x2="224" y2="86" strokeWidth="2.4" />
              <line x1="184" y1="93" x2="218" y2="93" strokeWidth="1.8" />
            </g>
          </g>
        ),
      };

    case 'northeast':
      return {
        solid: (
          <g>
            {/* Assam Hills & Tea Terraces */}
            <path
              d="M0 96 Q54 64 114 76 Q172 88 214 62 Q242 54 260 72 L260 112 L0 112 Z"
              fill="var(--aqi-accent)"
              opacity="0.26"
            />
            {/* Multi-span Saraighat Truss Over Brahmaputra */}
            <g stroke="var(--aqi-accent)" fill="none" opacity="0.86">
              <line x1="14" y1="84" x2="246" y2="84" strokeWidth="3" />
              {[28, 78, 128, 178].map((sx) => (
                <g key={sx} strokeWidth="2">
                  <polygon points={`${sx},84 ${sx + 25},58 ${sx + 50},84`} />
                  <line x1={sx + 25} y1="58" x2={sx + 25} y2="84" />
                </g>
              ))}
            </g>
            {/* Kamakhya Curved Dome Shrine */}
            <g transform="translate(100, 22)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="12" y="28" width="36" height="18" rx="1.5" />
              <path d="M14 28 C16 14, 24 7, 30 5 C36 7, 44 14, 46 28 Z" />
              <line x1="30" y1="0" x2="30" y2="6" stroke="var(--aqi-accent)" strokeWidth="2" />
            </g>
          </g>
        ),
      };

    case 'himalayas':
      return {
        solid: (
          <g>
            {/* Snow-Peaked Himalayan Range */}
            <path
              d="M0 100 L42 46 L76 74 L118 24 L158 68 L200 32 L236 72 L260 54 L260 112 L0 112 Z"
              fill="var(--aqi-accent)"
              opacity="0.34"
            />
            {/* Himalayan Wood-and-Stone Pagoda Sanctuary */}
            <g transform="translate(82, 34)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="28" y="42" width="40" height="24" rx="2" />
              <path d="M18 42 Q48 33 78 42 Z" />
              <path d="M24 31 Q48 22 72 31 Z" />
              <path d="M32 20 Q48 11 64 20 Z" />
              <circle cx="48" cy="11" r="2.8" />
            </g>
            {/* Flanking Cedar Deodar Pines */}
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
      };

    case 'odisha':
      return {
        solid: (
          <g>
            {/* Konark Sun Chariot Spoked Wheel (Left, Safely Inside x=36..82) */}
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
            {/* Kalinga Rekha Deul Temple Spire + Pidha Mandapa Hall */}
            <g transform="translate(94, 20)" fill="var(--aqi-accent)" opacity="0.88">
              <rect x="14" y="54" width="56" height="26" rx="2" />
              <path d="M20 54 C20 32, 30 15, 42 8 C54 15, 64 32, 64 54 Z" />
              <ellipse cx="42" cy="8" rx="8.5" ry="3.8" />
              <line x1="42" y1="0" x2="42" y2="6" stroke="var(--aqi-accent)" strokeWidth="2.1" />
              <polygon points="66,80 66,56 88,42 110,56 110,80" />
            </g>
          </g>
        ),
      };

    case 'generic':
    default:
      return {
        solid: (
          <g>
            {/* Sanchi Great Stupa & Eastern Torana Gateway */}
            <g transform="translate(66, 26)" fill="var(--aqi-accent)" opacity="0.86">
              <rect x="6" y="70" width="116" height="6" rx="1.5" />
              <path d="M26 70 C26 26, 102 26, 102 70 Z" />
              <rect x="56" y="25" width="16" height="8" rx="1" />
              <line x1="64" y1="18" x2="64" y2="25" stroke="var(--aqi-accent)" strokeWidth="2.3" />
              {/* Sculpted Torana Archway Pillars */}
              <rect x="16" y="42" width="4.5" height="30" rx="1" />
              <rect x="40" y="42" width="4.5" height="30" rx="1" />
              <path d="M10 45 Q30 40 50 45 L50 49 Q30 44 10 49 Z" />
              <path d="M12 53 Q30 48 48 53 L48 56 Q30 51 12 56 Z" />
            </g>
          </g>
        ),
      };
  }
}

/**
 * Editorial SVG Indian City & State Skyline paired dynamically to selected city/state
 * and rendered with real SVG architectural cutout masks + live M3 Expressive AQI palette.
 */
export function CitySkylineIllustration({
  landmarkKey,
  height = 118,
  className = '',
}: CitySkylineIllustrationProps): React.ReactElement {
  const uid = useId();
  const gradId = `sky-${landmarkKey}-${uid}`;
  const maskId = `cut-${landmarkKey}-${uid}`;
  const art = buildLandmarkArt(landmarkKey);

  return (
    <svg
      key={landmarkKey}
      viewBox="0 0 260 132"
      width="100%"
      height={height}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={`rounded-2xl overflow-hidden m3e-view-enter ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--aqi-horizon-top)" />
          <stop offset="100%" stopColor="var(--aqi-horizon-bottom)" />
        </linearGradient>

        {art.cutouts ? (
          <mask id={maskId}>
            <rect width="260" height="132" fill="#fff" />
            {art.cutouts}
          </mask>
        ) : null}
      </defs>

      <rect width="260" height="132" fill={`url(#${gradId})`} />

      {/* Warm Indian Sun / Haze Disc Inside Safe Bounds */}
      <g className="m3e-sun-breathe">
        <circle cx="206" cy="34" r="22" fill="var(--aqi-accent)" opacity="0.2" />
        <circle cx="206" cy="34" r="12" fill="var(--aqi-accent)" opacity="0.38" />
      </g>

      {/* Subtle Distant Indian Civic Skyline Contour */}
      <path
        d="M0 100 L14 100 L14 74 L30 74 L30 88 L46 88 L46 66 L62 66 L62 96 L194 96 L194 68 L210 68 L210 84 L226 84 L226 58 L244 58 L244 88 L260 88 L260 132 L0 132 Z"
        fill="var(--aqi-accent)"
        opacity="0.16"
      />

      {/* Authentic Regional / State / City Landmark Centerpiece */}
      <g mask={art.cutouts ? `url(#${maskId})` : undefined}>{art.solid}</g>

      {/* Gently Drifting Foreground Atmospheric Breeze Wave */}
      <path
        d="M-12 112 Q65 98 130 111 T272 106 L272 132 L-12 132 Z"
        fill="var(--aqi-accent)"
        opacity="0.3"
        className="m3e-drift-slow"
      />
    </svg>
  );
}