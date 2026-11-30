import React from 'react';

interface IsometricIconProps {
  id: string;
  className?: string;
}

/**
 * Hand-crafted 2.5D isometric miniature landmark SVGs (viewBox 0 0 140 136),
 * inspired by the Puttur City interactive map style: one signature architectural,
 * cultural, or natural element per place sitting over a soft elliptical ground shadow.
 */
export const IsometricIcon = React.memo(function IsometricIcon({ id, className }: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 140 136"
      className={className ? `iso-svg ${className}` : 'iso-svg'}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse
        className="iso-shadow"
        cx="70"
        cy="115"
        rx={id === 'perne' ? 46 : 36}
        ry={id === 'perne' ? 14 : 11}
      />
      {renderIsoLandmark(id)}
    </svg>
  );
});

function renderIsoLandmark(id: string): React.ReactNode {
  switch (id) {
    // ★ PERNE KSHETRA — Grand Kerala Temple Gopuram + Muchilot Bhagavathi Golden Crest
    case 'perne':
      return (
        <g>
          {/* Radiant golden temple aura */}
          <ellipse cx="70" cy="112" rx="50" ry="16" fill="#ffd166" opacity="0.34" />
          {/* Temple plinth (isometric base) */}
          <polygon points="24,99 70,118 116,99 70,82" fill="#f3dfc1" />
          <polygon points="24,99 70,118 70,124 24,105" fill="#d4b589" />
          <polygon points="116,99 70,118 70,124 116,105" fill="#b08b5b" />
          {/* Sanctum walls */}
          <polygon points="36,96 70,110 70,82 36,68" fill="#fff5e0" />
          <polygon points="104,96 70,110 70,82 104,68" fill="#e5cfa8" />
          {/* Sanctum doorway */}
          <polygon points="48,101 58,105 58,86 48,82" fill="#5e1414" />
          {/* Lower sloped Kerala roof */}
          <polygon points="26,72 70,90 114,72 70,54" fill="#b82924" />
          <polygon points="26,72 70,90 70,95 26,77" fill="#8b1e1e" />
          <polygon points="114,72 70,90 70,95 114,77" fill="#6b1212" />
          {/* Upper tier roof */}
          <polygon points="42,58 70,70 98,58 70,44" fill="#d9422b" />
          <polygon points="42,58 70,70 70,74 42,62" fill="#9e1b1b" />
          {/* Muchilot Bhagavathi Mudi / Crown crest */}
          <path d="M52,50 C52,32 61,20 70,12 C79,20 88,32 88,50 Z" fill="#c92a2a" stroke="#f5c451" strokeWidth="2.5" />
          <circle cx="70" cy="37" r="9.5" fill="#fff7d6" stroke="#e6a117" strokeWidth="2" />
          <text x="70" y="42" textAnchor="middle" fill="#8b1e1e" fontSize="14" fontWeight="800" fontFamily="serif">
            ॐ
          </text>
          {/* Golden Kalasha finial */}
          <circle cx="70" cy="9" r="4.5" fill="#ffd166" stroke="#8b1e1e" strokeWidth="1.5" />
          {/* Brass Deepam lamps flanking entrance */}
          <circle cx="33" cy="92" r="3.5" fill="#ffbe3b" />
          <circle cx="107" cy="92" r="3.5" fill="#ffbe3b" />
        </g>
      );

    // KASARAGOD — Bekal Fort Keyhole Coastal Bastion
    case 'kasaragod':
      return (
        <g>
          {/* Arabian Sea turquoise base */}
          <ellipse cx="70" cy="110" rx="44" ry="14" fill="#6bc1d8" opacity="0.7" />
          {/* Fort stone wall left & right */}
          <polygon points="34,98 70,112 70,76 34,62" fill="#c9683f" />
          <polygon points="106,98 70,112 70,76 106,62" fill="#9c4825" />
          {/* Circular bastion drum */}
          <ellipse cx="70" cy="64" rx="34" ry="13" fill="#e0895c" />
          <path d="M36,64 L36,78 A34,13 0 0,0 104,78 L104,64" fill="#b85830" />
          {/* Battlements */}
          <polygon points="42,58 50,61 50,53 42,50" fill="#a84924" />
          <polygon points="62,64 72,66 72,58 62,56" fill="#8c3b1b" />
          <polygon points="88,61 96,58 96,50 88,53" fill="#7d3215" />
          {/* Arched gate */}
          <path d="M48,103 L48,88 A6,6 0 0,1 60,92 L60,108 Z" fill="#4f1e0e" />
          {/* Flag */}
          <line x1="70" y1="54" x2="70" y2="30" stroke="#6b2711" strokeWidth="2.5" />
          <polygon points="70,30 88,36 70,42" fill="#f5b82e" />
        </g>
      );

    // MANGALORE — Striped Coastal Lighthouse & Port
    case 'mangalore':
      return (
        <g>
          <ellipse cx="70" cy="112" rx="42" ry="13" fill="#74c3d9" opacity="0.65" />
          {/* Base keeper house */}
          <polygon points="44,104 70,114 70,92 44,82" fill="#fff4e0" />
          <polygon points="96,104 70,114 70,92 96,82" fill="#d9c6a5" />
          <polygon points="40,83 70,94 100,83 70,72" fill="#c94a38" />
          {/* Striped Lighthouse Tower */}
          <polygon points="56,92 84,92 78,34 62,34" fill="#ffffff" stroke="#8b1e1e" strokeWidth="1.5" />
          <polygon points="59,74 81,74 80,62 60,62" fill="#c9342b" />
          <polygon points="61,50 79,50 78,40 62,40" fill="#c9342b" />
          {/* Lantern room & glow */}
          <polygon points="62,34 78,34 78,24 62,24" fill="#ffd166" />
          <polygon points="60,24 70,14 80,24" fill="#8b1e1e" />
          <polygon points="62,29 22,18 22,38" fill="#ffd166" opacity="0.45" />
          <polygon points="78,29 118,18 118,38" fill="#ffd166" opacity="0.45" />
        </g>
      );

    // PUTTUR — Sri Mahalingeshwara Temple (matching Puttur City iconic temple!)
    case 'puttur':
      return (
        <g>
          <polygon points="34,100 70,114 106,100 70,86" fill="#e8d8be" />
          <polygon points="40,97 70,109 70,84 40,72" fill="#d97336" />
          <polygon points="100,97 70,109 70,84 100,72" fill="#a84a1e" />
          <polygon points="34,74 70,88 106,74 70,60" fill="#c44727" />
          <polygon points="46,62 70,72 94,62 70,50" fill="#d97336" />
          <polygon points="54,50 70,57 86,50 70,34" fill="#e6a117" />
          <circle cx="70" cy="29" r="4" fill="#ffd166" stroke="#8b1e1e" strokeWidth="1.4" />
          <polygon points="52,102 60,105 60,91 52,88" fill="#4f1c10" />
        </g>
      );

    // BANGALORE — Vidhana Soudha Isometric Dome
    case 'bangalore':
      return (
        <g>
          <polygon points="24,98 70,116 70,84 24,66" fill="#ebd6bc" />
          <polygon points="116,98 70,116 70,84 116,66" fill="#c9ad88" />
          <polygon points="24,66 70,84 116,66 70,48" fill="#f7ead6" />
          {/* Columns */}
          <line x1="36" y1="74" x2="36" y2="100" stroke="#9e7b52" strokeWidth="3" />
          <line x1="48" y1="79" x2="48" y2="105" stroke="#9e7b52" strokeWidth="3" />
          <line x1="60" y1="84" x2="60" y2="110" stroke="#9e7b52" strokeWidth="3" />
          <line x1="82" y1="84" x2="82" y2="110" stroke="#85633e" strokeWidth="3" />
          <line x1="94" y1="79" x2="94" y2="105" stroke="#85633e" strokeWidth="3" />
          {/* Central Neo-Dravidian Dome */}
          <ellipse cx="70" cy="58" rx="22" ry="9" fill="#c9ad88" />
          <path d="M50,58 C50,30 90,30 90,58 Z" fill="#d4a36a" stroke="#85633e" strokeWidth="1.5" />
          <line x1="70" y1="22" x2="70" y2="34" stroke="#8b1e1e" strokeWidth="2.5" />
          <circle cx="70" cy="21" r="3.5" fill="#ffd166" />
        </g>
      );

    // MULLERIA — Rolling Malnad Hills & Plantation Gateway
    case 'mulleria':
      return (
        <g>
          <path d="M26,106 Q48,54 78,86 Q96,62 114,106 Z" fill="#3b945e" />
          <path d="M36,110 Q70,66 108,110 Z" fill="#236b3e" />
          {/* Winding hill road */}
          <path d="M62,112 Q68,94 78,82" stroke="#f7e3b2" strokeWidth="6" strokeLinecap="round" fill="none" />
          {/* Tall areca palm */}
          <path d="M46,96 Q44,68 48,48" stroke="#7a5230" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M48,48 Q34,42 30,52 M48,48 Q46,34 58,38 M48,48 Q62,44 64,54" stroke="#1f7a42" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      );

    // KUMBLA — Ananthapura Lake Temple (Isometric shrine on serene water)
    case 'kumbla':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="46" ry="15" fill="#6bc1d8" opacity="0.82" />
          <ellipse cx="70" cy="107" rx="34" ry="10" fill="#8fd6e8" opacity="0.6" />
          {/* Stone walkway */}
          <polygon points="28,108 48,102 52,106 32,112" fill="#d9c6a5" />
          {/* Lake shrine */}
          <polygon points="48,100 70,109 70,84 48,75" fill="#fff2d6" />
          <polygon points="92,100 70,109 70,84 92,75" fill="#dec59c" />
          <polygon points="40,78 70,90 100,78 70,54" fill="#c9462b" />
          <polygon points="52,62 70,70 88,62 70,42" fill="#e6a117" />
          <circle cx="70" cy="38" r="3.5" fill="#ffd166" />
        </g>
      );

    // BADIADKA — Arecanut & Spice Plantation Hills
    case 'badiadka':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="40" ry="13" fill="#4aa164" />
          {/* Twin slender areca palms */}
          <path d="M52,104 Q49,74 54,46" stroke="#80532c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M88,104 Q91,76 86,50" stroke="#80532c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M54,46 Q36,38 32,50 M54,46 Q50,30 64,34 M54,46 Q68,42 70,54" stroke="#1f7a42" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M86,50 Q70,42 68,54 M86,50 Q86,34 100,38 M86,50 Q104,46 106,58" stroke="#248f4d" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Golden areca clusters */}
          <circle cx="54" cy="53" r="4" fill="#e6a117" />
          <circle cx="86" cy="57" r="4" fill="#e6a117" />
        </g>
      );

    // UDUPI — Sri Krishna Matha Temple Car (Ratha)
    case 'udupi':
      return (
        <g>
          {/* Wooden chariot base */}
          <polygon points="38,96 70,110 102,96 70,82" fill="#9e5a2b" />
          <polygon points="38,96 70,110 70,102 38,88" fill="#7a4018" />
          {/* Big chariot wheels */}
          <circle cx="50" cy="106" r="9" fill="#d49b2a" stroke="#5e2e0d" strokeWidth="2.5" />
          <circle cx="90" cy="106" r="9" fill="#d49b2a" stroke="#5e2e0d" strokeWidth="2.5" />
          {/* Decorated red & gold canopy */}
          <polygon points="44,88 70,99 70,58 44,48" fill="#d93829" />
          <polygon points="96,88 70,99 70,58 96,48" fill="#a82419" />
          <polygon points="42,50 70,62 98,50 70,22" fill="#f5b82e" />
          <circle cx="70" cy="18" r="4" fill="#8b1e1e" />
        </g>
      );

    // KUNDAPURA — Coastal Backwaters & Traditional Fishing Boat
    case 'kundapura':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="44" ry="14" fill="#6bc1d8" opacity="0.78" />
          {/* Isometric wooden boat */}
          <path d="M30,94 L110,94 Q98,110 70,110 Q42,110 30,94 Z" fill="#9c5425" stroke="#5e2e0d" strokeWidth="1.8" />
          <path d="M40,94 L100,94 L94,88 L46,88 Z" fill="#c97a40" />
          {/* Crisp white sail */}
          <line x1="68" y1="90" x2="68" y2="34" stroke="#5e2e0d" strokeWidth="2.8" />
          <polygon points="68,36 102,78 68,84" fill="#fffdf7" stroke="#c9342b" strokeWidth="1.5" />
          <circle cx="44" cy="46" r="9" fill="#ffd166" />
        </g>
      );

    // KOLLURU — Mookambika Golden Spire & Kodachadri Peak
    case 'kolluru':
      return (
        <g>
          {/* Kodachadri green peak */}
          <polygon points="22,106 60,34 94,106" fill="#3a8a5c" />
          <polygon points="60,34 94,106 116,106 84,56" fill="#276944" />
          {/* Golden Temple Shrine in foreground */}
          <polygon points="48,108 74,118 74,90 48,80" fill="#d9422b" />
          <polygon points="100,108 74,118 74,90 100,80" fill="#9e2618" />
          <polygon points="44,82 74,94 104,82 74,52" fill="#f5b82e" />
          <circle cx="74" cy="48" r="4" fill="#ffd166" stroke="#8b1e1e" strokeWidth="1.5" />
        </g>
      );

    // DHARMASTHALA — Tall Tiered Manjunatha Gopuram
    case 'dharmasthala':
      return (
        <g>
          <polygon points="36,102 70,116 70,92 36,78" fill="#f2d6a7" />
          <polygon points="104,102 70,116 70,92 104,78" fill="#cfa972" />
          <polygon points="42,80 70,92 70,70 42,58" fill="#d96b38" />
          <polygon points="98,80 70,92 70,70 98,58" fill="#a84820" />
          <polygon points="48,60 70,70 70,50 48,40" fill="#e69128" />
          <polygon points="92,60 70,70 70,50 92,40" fill="#b86b16" />
          <polygon points="52,42 70,50 88,42 70,24" fill="#f5c451" />
          <circle cx="62" cy="24" r="3" fill="#8b1e1e" />
          <circle cx="70" cy="21" r="3.5" fill="#8b1e1e" />
          <circle cx="78" cy="24" r="3" fill="#8b1e1e" />
          <polygon points="50,107 60,111 60,94 50,90" fill="#5e1b10" />
        </g>
      );

    // KUKKE SUBHRAMANYA — Temple beneath Kumaraparvata Twin Peaks
    case 'kukke_subhramanya':
      return (
        <g>
          <polygon points="20,104 54,32 82,104" fill="#2d7a4f" />
          <polygon points="58,104 90,28 120,104" fill="#1f5e3b" />
          <polygon points="42,106 70,118 70,92 42,80" fill="#f5e1be" />
          <polygon points="98,106 70,118 70,92 98,80" fill="#d4b589" />
          <polygon points="36,82 70,96 104,82 70,62" fill="#c93b28" />
          <polygon points="50,68 70,76 90,68 70,50" fill="#f5b82e" />
        </g>
      );

    // SULLIA — Payaswini River curving through Malnad Hills
    case 'sullia':
      return (
        <g>
          <path d="M22,106 Q52,44 86,80 Q104,58 118,106 Z" fill="#3b945e" />
          <path d="M28,112 Q70,68 112,112 Z" fill="#246b3e" />
          <path d="M76,58 Q56,78 72,94 Q82,104 62,116" stroke="#6bc1d8" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M76,58 Q56,78 72,94 Q82,104 62,116" stroke="#b7e8f5" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    // MADIKERI — Raja's Seat Pavilion & Misty Coffee Hills
    case 'madikeri':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="44" ry="14" fill="#2f7d4e" />
          {/* Pavilion plinth */}
          <polygon points="42,102 70,113 98,102 70,91" fill="#e8d8be" />
          {/* Pillars */}
          <line x1="50" y1="98" x2="50" y2="72" stroke="#8b1e1e" strokeWidth="3.5" />
          <line x1="70" y1="106" x2="70" y2="78" stroke="#8b1e1e" strokeWidth="3.5" />
          <line x1="90" y1="98" x2="90" y2="72" stroke="#8b1e1e" strokeWidth="3.5" />
          {/* Domed terracotta pavilion roof */}
          <polygon points="38,74 70,86 102,74 70,48" fill="#c9462b" />
          <circle cx="70" cy="45" r="4" fill="#ffd166" />
          {/* Mist ribbon */}
          <path d="M28,102 Q70,94 112,102" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" fill="none" />
        </g>
      );

    // MYSORE — Mysore Palace Illuminated Royal Dome
    case 'mysore':
      return (
        <g>
          <polygon points="26,98 70,116 70,82 26,64" fill="#f7d58b" />
          <polygon points="114,98 70,116 70,82 114,64" fill="#d9aa52" />
          <polygon points="26,64 70,82 114,64 70,46" fill="#ffebb8" />
          {/* Palace arches */}
          <path d="M36,102 L36,86 A5,5 0 0,1 46,90 L46,106 Z" fill="#8b1e1e" />
          <path d="M52,108 L52,92 A5,5 0 0,1 62,96 L62,112 Z" fill="#8b1e1e" />
          <path d="M80,112 L80,96 A5,5 0 0,1 90,92 L90,108 Z" fill="#6b1212" />
          {/* Central Onion Dome */}
          <path d="M52,60 C52,32 88,32 88,60 Z" fill="#c9342b" stroke="#ffd166" strokeWidth="2" />
          <circle cx="70" cy="28" r="4.5" fill="#ffd166" />
          {/* Side turrets */}
          <polygon points="34,64 40,46 46,64" fill="#e6a117" />
          <polygon points="94,64 100,46 106,64" fill="#d48c10" />
        </g>
      );

    // MAIPADY — Historic Maipady Palace (Kerala sloped tiled roof)
    case 'maipady':
      return (
        <g>
          <polygon points="34,98 70,112 70,84 34,70" fill="#fff2db" />
          <polygon points="106,98 70,112 70,84 106,70" fill="#dfc49c" />
          <polygon points="26,74 70,92 114,74 70,46" fill="#b83b24" />
          <polygon points="44,102 52,105 52,90 44,87" fill="#6b2711" />
          <polygon points="56,106 64,109 64,94 56,91" fill="#6b2711" />
          <polygon points="78,109 86,106 86,91 78,94" fill="#521d0c" />
        </g>
      );

    // PERNE BUS STOP — Classic Red Bus & Temple Shelter
    case 'perne_bus_stop':
      return (
        <g>
          {/* Shelter roof */}
          <polygon points="36,70 74,84 106,70 68,56" fill="#b82924" />
          <line x1="44" y1="74" x2="44" y2="104" stroke="#6b4e3d" strokeWidth="3.5" />
          <line x1="96" y1="74" x2="96" y2="104" stroke="#6b4e3d" strokeWidth="3.5" />
          {/* Mini isometric bus */}
          <polygon points="48,102 74,112 74,94 48,84" fill="#e03a2d" />
          <polygon points="94,102 74,112 74,94 94,84" fill="#b32419" />
          <polygon points="48,84 74,94 94,84 68,74" fill="#fff2d6" />
          <polygon points="53,94 69,100 69,92 53,86" fill="#ccebf5" />
          <circle cx="56" cy="106" r="4" fill="#2d1a12" />
          <circle cx="84" cy="107" r="4" fill="#2d1a12" />
        </g>
      );

    // SEETHANGOLI — Market Crossroads Arch
    case 'seethangoli':
      return (
        <g>
          <polygon points="28,100 70,116 112,100 70,84" fill="#e8e2d0" />
          <path d="M40,95 L100,105 M40,105 L100,95" stroke="#7b2d7e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="70" cy="100" r="10" fill="#ffd166" stroke="#8b1e1e" strokeWidth="2.5" />
          {/* Signpost */}
          <line x1="70" y1="92" x2="70" y2="48" stroke="#5e3a24" strokeWidth="3.5" />
          <polygon points="70,54 98,58 92,66 70,64" fill="#246b35" />
          <polygon points="70,66 44,62 50,72 70,74" fill="#8b1e1e" />
        </g>
      );

    // PERLA — Kerala–Karnataka Border Welcome Arch
    case 'perla':
      return (
        <g>
          <polygon points="36,104 48,108 48,66 36,62" fill="#d97336" />
          <polygon points="92,108 104,104 104,62 92,66" fill="#a84a1e" />
          <path d="M34,64 Q70,32 106,64" stroke="#f5b82e" strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M34,64 Q70,32 106,64" stroke="#8b1e1e" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      );

    // UPPINANGADI — River Confluence (Sangama) & Shrine
    case 'uppinangadi':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="42" ry="13" fill="#6bc1d8" opacity="0.75" />
          <path d="M38,88 Q58,102 70,108 Q82,102 102,88" stroke="#3b9bb8" strokeWidth="7" strokeLinecap="round" fill="none" />
          <polygon points="52,96 70,104 70,82 52,74" fill="#fff2d6" />
          <polygon points="88,96 70,104 70,82 88,74" fill="#dec59c" />
          <polygon points="48,76 70,86 92,76 70,54" fill="#d97336" />
          <circle cx="70" cy="50" r="3.5" fill="#ffd166" />
        </g>
      );

    // CHERKALA — Arched River Bridge
    case 'cherkala':
      return (
        <g>
          <ellipse cx="70" cy="110" rx="42" ry="12" fill="#6bc1d8" opacity="0.78" />
          <polygon points="28,88 70,104 112,88 70,74" fill="#d9c6a5" />
          <path d="M34,92 Q52,78 70,102 Q88,78 106,92" stroke="#a84a28" strokeWidth="6" fill="none" />
          <line x1="30" y1="84" x2="110" y2="84" stroke="#7a2a12" strokeWidth="3" />
        </g>
      );

    // BOVIKANAM — Lush Coconut Grove
    case 'bovikanam':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="38" ry="12" fill="#46995e" />
          <path d="M70,106 Q66,76 72,48" stroke="#7a5230" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M72,48 Q50,40 42,54 M72,48 Q68,30 86,34 M72,48 Q94,42 98,58 M72,48 Q84,56 90,70" stroke="#1e733c" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="68" cy="54" r="4" fill="#c97a2b" />
          <circle cx="76" cy="55" r="4" fill="#b3651d" />
        </g>
      );

    // ULIYATHADUKA — Palm-lined Milestone Avenue
    case 'uliyathaduka':
      return (
        <g>
          <polygon points="36,112 62,76 78,76 104,112" fill="#7d6e63" />
          <line x1="70" y1="80" x2="70" y2="108" stroke="#fff7d6" strokeWidth="2.5" strokeDasharray="5 5" />
          <rect x="86" y="84" width="14" height="20" rx="7" fill="#fffdf7" stroke="#8b1e1e" strokeWidth="2.2" />
          <path d="M46,100 L46,66" stroke="#7a5230" strokeWidth="3" />
          <circle cx="46" cy="60" r="12" fill="#358f54" />
        </g>
      );

    // NELLIKATA — Green Countryside Hills
    case 'nellikata':
      return (
        <g>
          <path d="M26,108 Q70,58 114,108 Z" fill="#43995f" />
          <path d="M70,66 Q56,82 74,94 Q84,102 64,114" stroke="#e6c999" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="84" r="9" fill="#236b3e" />
          <circle cx="92" cy="86" r="10" fill="#236b3e" />
        </g>
      );

    // MANI — NH 75 Highway Fork Signpost
    case 'mani':
      return (
        <g>
          <ellipse cx="70" cy="108" rx="34" ry="11" fill="#e0d6c1" />
          <line x1="70" y1="106" x2="70" y2="44" stroke="#5e3a24" strokeWidth="4" />
          <polygon points="70,48 106,54 98,64 70,60" fill="#9e1b1b" />
          <polygon points="70,64 36,58 44,70 70,74" fill="#246b35" />
          <circle cx="70" cy="42" r="4.5" fill="#ffd166" />
        </g>
      );

    // NELLYADI — Ghat Foothill Gateway
    case 'nellyadi':
      return (
        <g>
          <polygon points="24,106 58,48 92,106" fill="#358f54" />
          <polygon points="56,106 86,58 116,106" fill="#236b3e" />
          <polygon points="34,108 106,108 98,96 42,96" fill="#9e1b1b" />
          <line x1="46" y1="102" x2="94" y2="102" stroke="#ffd166" strokeWidth="2.5" strokeDasharray="6 5" />
        </g>
      );

    // GUNDIYA — Shiradi Ghat Forest Checkpost & Pines
    case 'gundiya':
    default:
      return (
        <g>
          <polygon points="26,106 56,42 86,106" fill="#236b3e" />
          <polygon points="62,106 90,48 116,106" fill="#184d2c" />
          <polygon points="48,108 58,78 68,108" fill="#46a366" />
          <polygon points="74,108 86,74 98,108" fill="#358f54" />
          <path d="M30,94 Q70,84 110,94" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.6" fill="none" />
        </g>
      );
  }
}
