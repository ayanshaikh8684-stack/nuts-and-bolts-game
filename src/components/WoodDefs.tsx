import { WoodStyle } from '../game/types';

export interface WoodPalette {
  baseTop: string;
  baseBottom: string;
  edge: string;
  grainDark: string;
  grainLight: string;
  highlight: string;
  bore: string;
}

export const WOOD_PALETTES: Record<WoodStyle, WoodPalette> = {
  oak: {
    baseTop: '#c98e4b',
    baseBottom: '#a66d32',
    edge: '#6e4319',
    grainDark: '#7a4a1d',
    grainLight: '#e3b273',
    highlight: '#f2cb96',
    bore: '#4f2f12',
  },
  walnut: {
    baseTop: '#6c4932',
    baseBottom: '#4f3321',
    edge: '#2d1c11',
    grainDark: '#362114',
    grainLight: '#8a6247',
    highlight: '#a2785c',
    bore: '#22140c',
  },
  cherry: {
    baseTop: '#a84438',
    baseBottom: '#7e2d24',
    edge: '#4d1813',
    grainDark: '#5b1e18',
    grainLight: '#c9675a',
    highlight: '#df8276',
    bore: '#3d120e',
  },
  maple: {
    baseTop: '#dfb986',
    baseBottom: '#c69a63',
    edge: '#876135',
    grainDark: '#9e7442',
    grainLight: '#f0d4ac',
    highlight: '#fae6c6',
    bore: '#6b4a26',
  },
  pine: {
    baseTop: '#d7a959',
    baseBottom: '#b78637',
    edge: '#78541c',
    grainDark: '#8c6324',
    grainLight: '#ebd08a',
    highlight: '#f5dfa6',
    bore: '#5e4014',
  },
  teak: {
    baseTop: '#9c6638',
    baseBottom: '#764924',
    edge: '#472a13',
    grainDark: '#543218',
    grainLight: '#bb8553',
    highlight: '#d19c6c',
    bore: '#38200d',
  },
  olive: {
    baseTop: '#6b7e54',
    baseBottom: '#4e603b',
    edge: '#2f3b22',
    grainDark: '#384629',
    grainLight: '#899e70',
    highlight: '#a6ba8e',
    bore: '#252e1b',
  },
  rosewood: {
    baseTop: '#7d3a4b',
    baseBottom: '#5a2533',
    edge: '#36131d',
    grainDark: '#411824',
    grainLight: '#9f5769',
    highlight: '#ba7384',
    bore: '#2b0f17',
  },
  slatewood: {
    baseTop: '#566471',
    baseBottom: '#3e4a55',
    edge: '#242d35',
    grainDark: '#2c363f',
    grainLight: '#738391',
    highlight: '#93a3b1',
    bore: '#1c2329',
  },
  cedar: {
    baseTop: '#b96942',
    baseBottom: '#934c2b',
    edge: '#5d2d16',
    grainDark: '#6b351c',
    grainLight: '#d88b65',
    highlight: '#eba581',
    bore: '#492210',
  },
};

export function WoodDefs() {
  const styles = Object.keys(WOOD_PALETTES) as WoodStyle[];

  return (
    <defs>
      {/* Pegboard backing birch wood surface */}
      <linearGradient id="nb-board-base" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#dfcaa8" />
        <stop offset="48%" stopColor="#d1b58b" />
        <stop offset="100%" stopColor="#be9d70" />
      </linearGradient>

      <radialGradient id="nb-board-light" cx="35%" cy="22%" r="85%">
        <stop offset="0%" stopColor="rgba(255, 246, 224, 0.42)" />
        <stop offset="55%" stopColor="rgba(255, 238, 204, 0.08)" />
        <stop offset="100%" stopColor="rgba(62, 38, 18, 0.24)" />
      </radialGradient>

      <pattern id="nb-board-grain" width="120" height="80" patternUnits="userSpaceOnUse">
        <path
          d="M0 10 Q30 6 60 11 T120 9 M0 24 Q40 28 80 22 T120 25 M0 40 Q35 35 70 42 T120 39 M0 56 Q25 60 65 54 T120 58 M0 71 Q45 67 90 73 T120 70"
          fill="none"
          stroke="rgba(116, 79, 42, 0.11)"
          strokeWidth="1.2"
        />
        <path
          d="M0 17 Q50 14 90 19 T120 16 M0 32 Q30 34 65 30 T120 33 M0 49 Q40 46 80 51 T120 48 M0 64 Q35 67 75 62 T120 65"
          fill="none"
          stroke="rgba(255, 242, 214, 0.2)"
          strokeWidth="0.9"
        />
      </pattern>

      {/* Recessed pegboard hole inner shadow */}
      <radialGradient id="nb-hole-fill" cx="42%" cy="38%" r="60%">
        <stop offset="0%" stopColor="#120c08" />
        <stop offset="68%" stopColor="#261910" />
        <stop offset="90%" stopColor="#463120" />
        <stop offset="100%" stopColor="#6c4d32" />
      </radialGradient>

      <radialGradient id="nb-hole-extra" cx="42%" cy="38%" r="60%">
        <stop offset="0%" stopColor="#1a120a" />
        <stop offset="66%" stopColor="#2f2013" />
        <stop offset="92%" stopColor="#5c4128" />
        <stop offset="100%" stopColor="#8c6842" />
      </radialGradient>

      {/* Wood plank face gradients & grain streak overlays */}
      {styles.map((style) => {
        const pal = WOOD_PALETTES[style];
        return (
          <g key={style}>
            <linearGradient id={`nb-wood-${style}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={pal.highlight} stopOpacity="0.95" />
              <stop offset="14%" stopColor={pal.baseTop} />
              <stop offset="78%" stopColor={pal.baseBottom} />
              <stop offset="100%" stopColor={pal.edge} />
            </linearGradient>
            <pattern
              id={`nb-grain-${style}`}
              width="90"
              height="44"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 6 Q24 3 48 7 T90 5 M0 15 Q30 19 60 14 T90 16 M0 26 Q22 22 45 27 T90 25 M0 35 Q34 39 68 34 T90 36"
                fill="none"
                stroke={pal.grainDark}
                strokeWidth="1.25"
                strokeOpacity="0.34"
              />
              <path
                d="M0 10 Q28 12 58 9 T90 11 M0 21 Q25 18 52 22 T90 20 M0 31 Q26 29 56 32 T90 30 M0 40 Q32 37 64 41 T90 39"
                fill="none"
                stroke={pal.grainLight}
                strokeWidth="0.9"
                strokeOpacity="0.28"
              />
              <ellipse
                cx="30"
                cy="22"
                rx="9"
                ry="2.2"
                fill="none"
                stroke={pal.grainDark}
                strokeWidth="0.7"
                strokeOpacity="0.2"
              />
            </pattern>
          </g>
        );
      })}

      {/* Metallic screw finishes */}
      <radialGradient id="nb-screw-steel" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="32%" stopColor="#d4dce3" />
        <stop offset="68%" stopColor="#8d9aa7" />
        <stop offset="92%" stopColor="#56626d" />
        <stop offset="100%" stopColor="#353f47" />
      </radialGradient>
      <radialGradient id="nb-screw-rim-steel" cx="30%" cy="25%" r="72%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#a9b4be" />
        <stop offset="100%" stopColor="#46515b" />
      </radialGradient>

      <radialGradient id="nb-screw-brass" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor="#fff4be" />
        <stop offset="32%" stopColor="#f0c75e" />
        <stop offset="68%" stopColor="#bc8829" />
        <stop offset="92%" stopColor="#7a5213" />
        <stop offset="100%" stopColor="#4d3209" />
      </radialGradient>
      <radialGradient id="nb-screw-rim-brass" cx="30%" cy="25%" r="72%">
        <stop offset="0%" stopColor="#fff6cc" />
        <stop offset="50%" stopColor="#d4a03a" />
        <stop offset="100%" stopColor="#65410c" />
      </radialGradient>

      <radialGradient id="nb-screw-copper" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor="#ffe4cc" />
        <stop offset="34%" stopColor="#e39463" />
        <stop offset="68%" stopColor="#a95a33" />
        <stop offset="92%" stopColor="#6c341a" />
        <stop offset="100%" stopColor="#421d0d" />
      </radialGradient>
      <radialGradient id="nb-screw-rim-copper" cx="30%" cy="25%" r="72%">
        <stop offset="0%" stopColor="#ffebd9" />
        <stop offset="50%" stopColor="#c47244" />
        <stop offset="100%" stopColor="#5a2912" />
      </radialGradient>

      <radialGradient id="nb-screw-titanium" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor="#eef2ff" />
        <stop offset="34%" stopColor="#b9c3d4" />
        <stop offset="68%" stopColor="#6c7a91" />
        <stop offset="92%" stopColor="#424d5e" />
        <stop offset="100%" stopColor="#262e39" />
      </radialGradient>
      <radialGradient id="nb-screw-rim-titanium" cx="30%" cy="25%" r="72%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="50%" stopColor="#8996ab" />
        <stop offset="100%" stopColor="#353f4e" />
      </radialGradient>

      {/* Brass corner rivets */}
      <radialGradient id="nb-rivet" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stopColor="#ffefb3" />
        <stop offset="55%" stopColor="#c99539" />
        <stop offset="100%" stopColor="#614011" />
      </radialGradient>

      {/* Shadows */}
      <filter id="nb-plank-shadow" x="-18%" y="-24%" width="136%" height="165%">
        <feDropShadow dx="0" dy="5" stdDeviation="4.2" floodColor="#1a0f07" floodOpacity="0.46" />
      </filter>

      <filter id="nb-plank-shadow-high" x="-20%" y="-28%" width="140%" height="175%">
        <feDropShadow dx="0" dy="8" stdDeviation="6.5" floodColor="#120904" floodOpacity="0.52" />
      </filter>

      <filter id="nb-screw-shadow" x="-30%" y="-30%" width="160%" height="175%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#100904" floodOpacity="0.58" />
      </filter>

      <filter id="nb-screw-lifted-shadow" x="-45%" y="-45%" width="190%" height="220%">
        <feDropShadow dx="0" dy="11" stdDeviation="5.5" floodColor="#0e0703" floodOpacity="0.62" />
      </filter>

      <filter id="nb-glow-gold" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#fbbf24" floodOpacity="0.95" />
      </filter>
    </defs>
  );
}
