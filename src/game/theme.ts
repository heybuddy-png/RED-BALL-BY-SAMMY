import type { ThemeId } from './types';

/**
 * Color & Graphics Configuration
 * ------------------------------
 * Want to customize the look of the game? Edit any hex color below!
 * Every level picks one of these themes (meadow, timber, canyon, citadel).
 */
export interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  cloudColor: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  groundFill: string;
  groundDark: string;
  groundHighlight: string;
  grassTop: string;
  grassLip: string;
  blockFill: string;
  blockBorder: string;
  blockHighlight: string;
  movingFill: string;
  movingTrim: string;
  movingAccent: string;
  trackColor: string;
  spikeFill: string;
  spikeShade: string;
  spikeBase: string;
  waterTint: string;
  accentHex: string;
}

/** Colors for the playable Red Ball hero character. */
export const BALL_COLORS = {
  /** Main bright red body color */
  core: '#E83232',
  /** Darker shaded red rim at the bottom */
  shadow: '#9E1414',
  /** Warm orange-red bounce light on the lower curve */
  bounceLight: '#FF6B4A',
  /** Crisp outer ink outline */
  outline: '#590C0C',
  /** Glossy top highlight reflection */
  gloss: 'rgba(255, 255, 255, 0.72)',
  /** Subtle rolling stripe so you can see the ball spin! */
  stripe: 'rgba(130, 14, 14, 0.28)',
  /** Eye whites & pupils */
  eyeWhite: '#FFFFFF',
  eyePupil: '#1F2937',
  mouth: '#590C0C',
};

/** Colors for collectibles, flags, and springs. */
export const PROP_COLORS = {
  starFill: '#FACC15',
  starStroke: '#B45309',
  starGlow: 'rgba(250, 204, 21, 0.45)',
  springPad: '#10B981',
  springPadTop: '#6EE7B7',
  springCoil: '#475569',
  poleWood: '#6B4226',
  poleCap: '#F59E0B',
  flagDark: '#1E293B',
  flagLight: '#FFFFFF',
  checkpointIdle: '#94A3B8',
  checkpointActive: '#22C55E',
};

/** Four vibrant sky & terrain palettes — one for each level. */
export const THEMES: Record<ThemeId, ThemePalette> = {
  meadow: {
    skyTop: '#3BA3F5',
    skyMid: '#8ED3FC',
    skyBottom: '#E6F6FF',
    sunColor: '#FFF5B8',
    sunGlow: 'rgba(255, 232, 130, 0.36)',
    cloudColor: 'rgba(255, 255, 255, 0.9)',
    hillFar: '#86CBEB',
    hillMid: '#68B87E',
    hillNear: '#479E5C',
    groundFill: '#8B5A3C',
    groundDark: '#633C24',
    groundHighlight: '#A97452',
    grassTop: '#48C24A',
    grassLip: '#2D8F30',
    blockFill: '#7C5840',
    blockBorder: '#4E3423',
    blockHighlight: '#9C7256',
    movingFill: '#2F5572',
    movingTrim: '#1B364A',
    movingAccent: '#F59E0B',
    trackColor: 'rgba(30, 58, 82, 0.35)',
    spikeFill: '#E2E8F0',
    spikeShade: '#64748B',
    spikeBase: '#DC2626',
    waterTint: 'rgba(56, 189, 248, 0.25)',
    accentHex: '#E83232',
  },
  timber: {
    skyTop: '#4B8ED1',
    skyMid: '#A6D0E8',
    skyBottom: '#FFEAC2',
    sunColor: '#FFE599',
    sunGlow: 'rgba(255, 198, 102, 0.42)',
    cloudColor: 'rgba(255, 250, 240, 0.88)',
    hillFar: '#9BB7C9',
    hillMid: '#8CA36A',
    hillNear: '#657F49',
    groundFill: '#7B543A',
    groundDark: '#523421',
    groundHighlight: '#9E6E4E',
    grassTop: '#6DB33F',
    grassLip: '#4A8226',
    blockFill: '#8A6648',
    blockBorder: '#573E29',
    blockHighlight: '#B08764',
    movingFill: '#5B4636',
    movingTrim: '#3A2B20',
    movingAccent: '#FBBF24',
    trackColor: 'rgba(80, 56, 36, 0.35)',
    spikeFill: '#E2E8F0',
    spikeShade: '#475569',
    spikeBase: '#DC2626',
    waterTint: 'rgba(245, 158, 11, 0.2)',
    accentHex: '#D97706',
  },
  canyon: {
    skyTop: '#4968C4',
    skyMid: '#9EB3F2',
    skyBottom: '#FFD7C4',
    sunColor: '#FFE8D4',
    sunGlow: 'rgba(255, 188, 148, 0.38)',
    cloudColor: 'rgba(255, 242, 236, 0.86)',
    hillFar: '#8D98C8',
    hillMid: '#6E7BAA',
    hillNear: '#4D5C82',
    groundFill: '#6B6370',
    groundDark: '#47414B',
    groundHighlight: '#8D8494',
    grassTop: '#4FA89A',
    grassLip: '#317A6F',
    blockFill: '#5D667A',
    blockBorder: '#383E4C',
    blockHighlight: '#7E8AA3',
    movingFill: '#334155',
    movingTrim: '#1E293B',
    movingAccent: '#38BDF8',
    trackColor: 'rgba(30, 41, 59, 0.36)',
    spikeFill: '#F1F5F9',
    spikeShade: '#475569',
    spikeBase: '#EF4444',
    waterTint: 'rgba(129, 140, 248, 0.22)',
    accentHex: '#4F46E5',
  },
  citadel: {
    skyTop: '#352A6E',
    skyMid: '#9E476E',
    skyBottom: '#FFAD75',
    sunColor: '#FFD599',
    sunGlow: 'rgba(255, 138, 80, 0.45)',
    cloudColor: 'rgba(255, 214, 194, 0.72)',
    hillFar: '#6C4268',
    hillMid: '#513154',
    hillNear: '#3B2340',
    groundFill: '#4F485C',
    groundDark: '#322D3C',
    groundHighlight: '#6E6580',
    grassTop: '#D95B5B',
    grassLip: '#9E3434',
    blockFill: '#575066',
    blockBorder: '#332E3D',
    blockHighlight: '#7A718E',
    movingFill: '#3B304D',
    movingTrim: '#231B30',
    movingAccent: '#FB923C',
    trackColor: 'rgba(255, 196, 150, 0.35)',
    spikeFill: '#F8FAFC',
    spikeShade: '#64748B',
    spikeBase: '#FF3B3B',
    waterTint: 'rgba(251, 146, 60, 0.22)',
    accentHex: '#E11D48',
  },
};
