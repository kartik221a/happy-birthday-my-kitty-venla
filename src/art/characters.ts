import { C } from "./palette";

/**
 * Illustrated characters — Kartik & Venla.
 *
 * Tasteful illustrated placeholder designs: layered SVGs (hair behind,
 * body, head with blink frames) that stay consistent across every scene.
 * Replace the SVG strings here with reference-photo-based art later —
 * the layer system stays the same.
 */

const svgWrap = (w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

// ---------------------------------------------------------------------------
// VENLA — standing
// ---------------------------------------------------------------------------

const venlaBodySVG = svgWrap(
  200,
  480,
  `<defs>
    <linearGradient id="vd" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4c1a2e"/>
      <stop offset="0.5" stop-color="#3c1220"/>
      <stop offset="1" stop-color="#250a16"/>
    </linearGradient>
  </defs>
  <!-- shoes -->
  <rect x="80" y="436" width="18" height="26" rx="8" fill="#160a10"/>
  <rect x="102" y="436" width="18" height="26" rx="8" fill="#160a10"/>
  <!-- dress -->
  <path d="M100,96 C87,97 79,102 75,111 C68,150 58,240 48,438 L152,438 C142,240 132,150 125,111 C121,102 113,97 100,96 Z" fill="url(#vd)"/>
  <!-- skirt fold shadows -->
  <path d="M86,150 C80,240 72,340 66,430" stroke="#200812" stroke-width="3" fill="none" opacity="0.5"/>
  <path d="M114,150 C120,240 128,340 134,430" stroke="#200812" stroke-width="3" fill="none" opacity="0.5"/>
  <path d="M100,160 C100,260 100,350 100,432" stroke="#200812" stroke-width="2" fill="none" opacity="0.35"/>
  <!-- hem gold trim -->
  <path d="M48,438 L152,438" stroke="${C.gold}" stroke-width="2.5" opacity="0.5"/>
  <!-- arms clasped -->
  <path d="M79,116 C73,142 82,178 95,206" stroke="#34101c" stroke-width="15" fill="none" stroke-linecap="round"/>
  <path d="M121,116 C127,142 118,178 105,206" stroke="#34101c" stroke-width="15" fill="none" stroke-linecap="round"/>
  <ellipse cx="99" cy="212" rx="11" ry="8" fill="${C.skinVenla}"/>
  <ellipse cx="101" cy="216" rx="9" ry="6" fill="${C.skinVenlaShade}" opacity="0.5"/>
  <!-- collar -->
  <path d="M91,96 L100,110 L109,96 L109,90 L91,90 Z" fill="${C.ivory}" opacity="0.85"/>
  <!-- necklace -->
  <circle cx="100" cy="116" r="5.5" fill="none" stroke="${C.gold}" stroke-width="1.4" opacity="0.9"/>
  <path d="M97,121 L100,129 L103,121 Z" fill="${C.goldBright}"/>
  <!-- waist ribbon -->
  <path d="M77,148 Q100,156 123,148" stroke="${C.gold}" stroke-width="2.4" fill="none" opacity="0.55"/>
  <!-- rim lights -->
  <path d="M76,110 C69,150 59,250 49,434" stroke="${C.moon}" stroke-width="2.6" fill="none" opacity="0.3"/>
  <path d="M124,110 C131,150 141,250 151,434" stroke="${C.ember}" stroke-width="2.6" fill="none" opacity="0.24"/>
  `
);

const venlaHairBackSVG = svgWrap(
  150,
  280,
  `<defs>
    <linearGradient id="vhb" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#221620"/>
      <stop offset="1" stop-color="#120a10"/>
    </linearGradient>
  </defs>
  <path d="M75,8 C42,26 28,78 30,140 C32,198 42,244 58,272 L94,272 C110,244 120,198 122,140 C124,78 108,26 75,8 Z" fill="url(#vhb)"/>
  <path d="M55,60 C48,110 50,180 58,244" stroke="${C.hairVenlaHi}" stroke-width="2" fill="none" opacity="0.5"/>
  <path d="M95,60 C102,110 100,180 92,244" stroke="${C.hairVenlaHi}" stroke-width="2" fill="none" opacity="0.5"/>
  <path d="M75,40 C72,110 74,190 78,258" stroke="${C.hairVenlaHi}" stroke-width="1.6" fill="none" opacity="0.35"/>
  `
);

const venlaHeadBase = (eyesOpen: boolean) =>
  svgWrap(
    170,
    210,
    `
  <defs>
    <linearGradient id="vhf" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.hairVenla}"/>
      <stop offset="1" stop-color="#0e080c"/>
    </linearGradient>
  </defs>
  <!-- neck -->
  <rect x="74" y="140" width="22" height="42" rx="9" fill="${C.skinVenla}"/>
  <path d="M74,150 L96,150 L96,168 L74,168 Z" fill="${C.skinVenlaShade}" opacity="0.4"/>
  <!-- face -->
  <ellipse cx="85" cy="106" rx="30" ry="36" fill="${C.skinVenla}"/>
  <path d="M60,116 C60,140 72,152 85,152 C98,152 110,140 110,116 C110,136 98,148 85,148 C72,148 60,136 60,116 Z" fill="${C.skinVenlaShade}" opacity="0.28"/>
  <!-- blush -->
  <ellipse cx="66" cy="122" rx="8" ry="4" fill="#c98a7a" opacity="0.2"/>
  <ellipse cx="104" cy="122" rx="8" ry="4" fill="#c98a7a" opacity="0.2"/>
  ${
    eyesOpen
      ? `<!-- eyes open -->
  <path d="M61,108 Q70,101 80,108 Q70,115 61,108 Z" fill="#2a161c"/>
  <circle cx="71" cy="107" r="1.6" fill="#f5ead2"/>
  <path d="M90,108 Q100,101 110,108 Q100,115 90,108 Z" fill="#2a161c"/>
  <circle cx="100" cy="107" r="1.6" fill="#f5ead2"/>`
      : `<!-- eyes closed -->
  <path d="M62,109 Q70,115 79,109" stroke="#2a161c" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M91,109 Q100,115 109,109" stroke="#2a161c" stroke-width="2" fill="none" stroke-linecap="round"/>`
  }
  <!-- brows -->
  <path d="M61,97 Q70,92 80,98" stroke="#3a2530" stroke-width="2" fill="none" opacity="0.8" stroke-linecap="round"/>
  <path d="M90,98 Q100,92 110,97" stroke="#3a2530" stroke-width="2" fill="none" opacity="0.8" stroke-linecap="round"/>
  <!-- nose & lips -->
  <path d="M85,112 L83,124" stroke="${C.skinVenlaShade}" stroke-width="1.6" opacity="0.6" stroke-linecap="round"/>
  <path d="M77,134 Q85,130 93,134 Q85,142 77,134 Z" fill="#a25b6a" opacity="0.9"/>
  <!-- hair curtain -->
  <path d="M85,36 C53,36 35,64 37,108 C39,142 48,172 58,192 L68,172 C59,146 56,112 63,88 C71,64 99,64 107,88 C114,112 111,146 102,172 L112,192 C122,172 131,142 133,108 C135,64 117,36 85,36 Z" fill="url(#vhf)"/>
  <path d="M85,40 L85,62" stroke="#0c0709" stroke-width="2" opacity="0.8"/>
  <path d="M62,66 C55,94 56,130 64,164" stroke="${C.hairVenlaHi}" stroke-width="1.8" fill="none" opacity="0.55"/>
  <path d="M108,66 C115,94 114,130 106,164" stroke="${C.hairVenlaHi}" stroke-width="1.8" fill="none" opacity="0.55"/>
  `
);

export const venlaHeadOpenSVG = venlaHeadBase(true);
export const venlaHeadClosedSVG = venlaHeadBase(false);

// ---------------------------------------------------------------------------
// KARTIK — standing
// ---------------------------------------------------------------------------

const kartikBodySVG = svgWrap(
  200,
  480,
  `<defs>
    <linearGradient id="kc" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1e222b"/>
      <stop offset="0.6" stop-color="#151820"/>
      <stop offset="1" stop-color="#0e1015"/>
    </linearGradient>
  </defs>
  <!-- legs -->
  <rect x="79" y="340" width="17" height="112" fill="#12151b"/>
  <rect x="104" y="340" width="17" height="112" fill="#12151b"/>
  <rect x="76" y="450" width="24" height="16" rx="6" fill="#0c0e12"/>
  <rect x="102" y="450" width="24" height="16" rx="6" fill="#0c0e12"/>
  <!-- coat -->
  <path d="M100,94 C87,94 78,100 74,110 L70,150 L67,358 L133,358 L130,150 L126,110 C122,100 113,94 100,94 Z" fill="url(#kc)"/>
  <path d="M100,110 L100,356" stroke="#0a0c10" stroke-width="2.4" opacity="0.8"/>
  <!-- waistcoat -->
  <path d="M84,100 L100,158 L116,100 L110,96 L100,104 L90,96 Z" fill="${C.waistcoat}"/>
  <circle cx="100" cy="166" r="2.2" fill="${C.gold}" opacity="0.85"/>
  <circle cx="100" cy="180" r="2.2" fill="${C.gold}" opacity="0.85"/>
  <circle cx="100" cy="194" r="2.2" fill="${C.gold}" opacity="0.85"/>
  <!-- collar -->
  <path d="M90,94 L100,106 L110,94 L110,88 L90,88 Z" fill="${C.ivory}" opacity="0.9"/>
  <!-- arms: left in pocket, right relaxed -->
  <path d="M76,114 C70,146 70,182 78,214" stroke="#171a21" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M124,114 C131,144 130,178 124,204" stroke="#171a21" stroke-width="14" fill="none" stroke-linecap="round"/>
  <ellipse cx="125" cy="212" rx="8" ry="9" fill="${C.skinKartik}"/>
  <!-- pocket watch chain -->
  <path d="M112,168 C112,186 108,198 106,206" stroke="${C.gold}" stroke-width="1.3" fill="none" opacity="0.7"/>
  <circle cx="106" cy="210" r="2.6" fill="${C.goldBright}" opacity="0.9"/>
  <!-- rim lights -->
  <path d="M75,112 C70,160 68,260 68,354" stroke="${C.moon}" stroke-width="2.4" fill="none" opacity="0.3"/>
  <path d="M125,112 C130,160 132,260 132,354" stroke="${C.ember}" stroke-width="2.4" fill="none" opacity="0.22"/>
  `
);

const kartikHeadBase = (eyesOpen: boolean) =>
  svgWrap(
    170,
    210,
    `
  <!-- neck -->
  <rect x="72" y="136" width="26" height="46" rx="10" fill="${C.skinKartik}"/>
  <path d="M72,148 L98,148 L98,166 L72,166 Z" fill="${C.skinKartikShade}" opacity="0.45"/>
  <!-- face -->
  <ellipse cx="85" cy="104" rx="31" ry="35" fill="${C.skinKartik}"/>
  <path d="M58,112 C58,136 70,150 85,150 C100,150 112,136 112,112 C112,132 100,146 85,146 C70,146 58,132 58,112 Z" fill="${C.skinKartikShade}" opacity="0.3"/>
  ${
    eyesOpen
      ? `<path d="M62,102 Q71,96 80,102 Q71,108 62,102 Z" fill="#1c1210"/>
  <circle cx="72" cy="101" r="1.5" fill="#f5ead2"/>
  <path d="M90,102 Q99,96 108,102 Q99,108 90,102 Z" fill="#1c1210"/>
  <circle cx="100" cy="101" r="1.5" fill="#f5ead2"/>`
      : `<path d="M63,103 Q71,109 80,103" stroke="#1c1210" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M90,103 Q99,109 108,103" stroke="#1c1210" stroke-width="2" fill="none" stroke-linecap="round"/>`
  }
  <!-- brows -->
  <path d="M60,91 Q71,85 82,92" stroke="#241a14" stroke-width="2.6" fill="none" opacity="0.85" stroke-linecap="round"/>
  <path d="M88,92 Q99,85 110,91" stroke="#241a14" stroke-width="2.6" fill="none" opacity="0.85" stroke-linecap="round"/>
  <!-- nose & smile -->
  <path d="M85,102 L82,118" stroke="${C.skinKartikShade}" stroke-width="1.8" opacity="0.6" stroke-linecap="round"/>
  <path d="M74,132 Q85,139 96,132" stroke="#6d4a3a" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.9"/>
  <!-- glasses -->
  <circle cx="67" cy="103" r="12" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity="0.8"/>
  <circle cx="103" cy="103" r="12" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity="0.8"/>
  <path d="M79,102 L91,102" stroke="${C.gold}" stroke-width="1.5" opacity="0.8"/>
  <path d="M55,101 L50,104" stroke="${C.gold}" stroke-width="1.3" opacity="0.6"/>
  <path d="M115,101 L120,104" stroke="${C.gold}" stroke-width="1.3" opacity="0.6"/>
  <!-- hair -->
  <path d="M85,34 C56,34 40,56 39,90 C39,102 42,114 46,122 C50,96 60,74 85,72 C110,74 120,96 124,122 C128,114 131,102 131,90 C130,56 114,34 85,34 Z" fill="${C.hairKartik}"/>
  <path d="M56,60 C62,52 72,46 84,46" stroke="#2c2830" stroke-width="2.4" fill="none" opacity="0.8"/>
  <path d="M46,96 C46,108 48,118 52,126" stroke="${C.hairKartik}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M124,96 C124,108 122,118 118,126" stroke="${C.hairKartik}" stroke-width="10" fill="none" stroke-linecap="round"/>
  `
);

export const kartikHeadOpenSVG = kartikHeadBase(true);
export const kartikHeadClosedSVG = kartikHeadBase(false);

// ---------------------------------------------------------------------------
// AURORA FINALE — sitting, seen from behind, shoulder to shoulder
// ---------------------------------------------------------------------------

const kartikSitSVG = svgWrap(
  230,
  240,
  `<defs>
    <linearGradient id="ks" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d212b"/>
      <stop offset="1" stop-color="#0c0e13"/>
    </linearGradient>
  </defs>
  <!-- torso -->
  <path d="M55,232 C53,178 66,128 100,116 C134,128 147,178 145,232 Z" fill="url(#ks)"/>
  <!-- arm holding cigarette (outer, his left) -->
  <path d="M144,158 C154,150 161,142 165,134" stroke="#171a21" stroke-width="12" fill="none" stroke-linecap="round"/>
  <circle cx="166" cy="131" r="6" fill="${C.skinKartik}"/>
  <path d="M166,129 L182,116" stroke="#d8cfc0" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="183" cy="115" r="2" fill="#ff7a3d"/>
  <!-- head -->
  <circle cx="100" cy="92" r="27" fill="${C.hairKartik}"/>
  <path d="M76,86 C80,70 90,62 102,62" stroke="#2c2830" stroke-width="2" fill="none" opacity="0.7"/>
  <!-- aurora rim light -->
  <path d="M78,74 C84,66 92,62 100,62 C114,62 124,70 127,84" stroke="#4fd8c0" stroke-width="2.4" fill="none" opacity="0.5"/>
  <path d="M57,178 C62,140 74,120 92,114" stroke="#4fd8c0" stroke-width="2.2" fill="none" opacity="0.35"/>
  `
);

const venlaSitSVG = svgWrap(
  230,
  240,
  `<defs>
    <linearGradient id="vs" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#47182a"/>
      <stop offset="1" stop-color="#1e0a13"/>
    </linearGradient>
    <linearGradient id="vsh" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#241624"/>
      <stop offset="1" stop-color="#100a0e"/>
    </linearGradient>
  </defs>
  <!-- torso, leaning slightly toward Kartik -->
  <path d="M62,232 C58,184 66,140 96,120 C128,132 146,180 148,232 Z" fill="url(#vs)"/>
  <!-- long hair down the back -->
  <path d="M92,74 C76,84 72,110 74,150 C76,186 82,214 90,234 L116,234 C124,214 128,186 128,150 C130,110 124,84 108,74 C104,72 98,72 92,74 Z" fill="url(#vsh)"/>
  <path d="M84,110 C82,150 84,196 90,228" stroke="${C.hairVenlaHi}" stroke-width="1.8" fill="none" opacity="0.5"/>
  <path d="M112,110 C116,150 114,196 108,228" stroke="${C.hairVenlaHi}" stroke-width="1.8" fill="none" opacity="0.5"/>
  <!-- arm holding cigarette (outer, her right) -->
  <path d="M64,164 C54,156 47,148 43,140" stroke="#34101c" stroke-width="11" fill="none" stroke-linecap="round"/>
  <circle cx="42" cy="137" r="5.5" fill="${C.skinVenla}"/>
  <path d="M42,135 L26,122" stroke="#d8cfc0" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="25" cy="121" r="1.9" fill="#ff7a3d"/>
  <!-- head with hair -->
  <circle cx="98" cy="88" r="26" fill="${C.hairVenla}"/>
  <path d="M76,80 C82,66 92,60 102,61" stroke="${C.hairVenlaHi}" stroke-width="2" fill="none" opacity="0.7"/>
  <!-- aurora rim light -->
  <path d="M76,72 C82,64 90,60 100,60 C112,60 122,68 125,80" stroke="#4fd8c0" stroke-width="2.4" fill="none" opacity="0.5"/>
  <path d="M144,186 C140,152 130,130 112,120" stroke="#4fd8c0" stroke-width="2.2" fill="none" opacity="0.35"/>
  `
);

export const characterArt = {
  venla: {
    body: venlaBodySVG,
    hairBack: venlaHairBackSVG,
    headOpen: venlaHeadOpenSVG,
    headClosed: venlaHeadClosedSVG,
  },
  kartik: {
    body: kartikBodySVG,
    hairBack: null,
    headOpen: kartikHeadOpenSVG,
    headClosed: kartikHeadClosedSVG,
  },
  kartikSit: kartikSitSVG,
  venlaSit: venlaSitSVG,
} as const;
