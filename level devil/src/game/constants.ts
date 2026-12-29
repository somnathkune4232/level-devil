import type { ActPalette } from './types';

/** Tile size in logical pixels. */
export const T = 40;
/** Logical chamber width in tiles. */
export const COLS = 28;
/** Logical chamber height in tiles. */
export const ROWS = 16;
/** Logical chamber dimensions in pixels (1120 x 640, ~16:9). */
export const WORLD_W = COLS * T;
export const WORLD_H = ROWS * T;

/** Fixed simulation step (120 Hz for crisp, tunnel-free physics). */
export const FIXED_DT = 1 / 120;

/** Player hitbox (fits smoothly in 40px gaps and 80px corridors). */
export const PLAYER_W = 22;
export const PLAYER_H = 32;

/** Horizontal movement tuning (px/s and px/s^2). */
export const MAX_RUN = 272;
export const GROUND_ACCEL = 2900;
export const GROUND_DECEL = 3400;
export const AIR_ACCEL = 2300;
export const AIR_DECEL = 1850;

/** Vertical movement & jump tuning. */
export const GRAVITY = 1560;
export const FALL_GRAVITY = 2040;
export const APEX_VY = 78;
export const APEX_GRAV_MULT = 0.72;
export const MAX_FALL = 760;
export const JUMP_VEL = 598;
export const JUMP_CUT_MULT = 0.5;
export const JUMP_CUT_MIN_VY = 165;

/** Feel-good input forgiveness. */
export const COYOTE_TIME = 0.09;
export const JUMP_BUFFER = 0.115;

/** Default spring launch impulse. */
export const DEFAULT_SPRING_VEL = 835;

/** Door visual & trigger dimensions. */
export const DOOR_W = 36;
export const DOOR_H = 54;

/** Respawn & continuous-transition timing. */
export const DEATH_RESPAWN_DELAY = 0.44;
export const DEATH_QUICK_RETRY = 0.16;
export const WIN_HOLD_DELAY = 0.18;
export const TRANSITION_DURATION = 0.34;

/** Number of deaths on a single stage before the optional SKIP pill appears. */
export const SKIP_DEATH_THRESHOLD = 8;

/** Five rich, high-contrast, tactile Act palettes (10 continuous stages each). */
export const ACT_PALETTES: Record<1 | 2 | 3 | 4 | 5, ActPalette> = {
  1: {
    act: 1,
    title: 'SUNBAKED STAGE',
    motif: 'arches',
    outerBg: '#2B130D',
    bgTop: '#F4BE6E',
    bgBottom: '#DC833E',
    bgAccent: 'rgba(130, 52, 22, 0.13)',
    beamColor: 'rgba(255, 245, 214, 0.14)',
    stencilColor: 'rgba(92, 34, 16, 0.12)',
    blockFill: '#492016',
    blockDark: '#30140D',
    blockTop: '#964526',
    blockEdge: '#240D08',
    blockMortar: 'rgba(255, 198, 138, 0.06)',
    shadowColor: 'rgba(72, 24, 10, 0.28)',
    crumbleFill: '#7D3E22',
    crumbleEdge: '#F0A44B',
    hazardCore: '#220E0A',
    hazardEdge: '#FFF4DF',
    hazardTip: '#E02824',
    moteColor: 'rgba(255, 244, 210, 0.55)',
    accent: '#E8322A',
  },
  2: {
    act: 2,
    title: 'RUST FOUNDRY',
    motif: 'gears',
    outerBg: '#1D1210',
    bgTop: '#E99F5F',
    bgBottom: '#BF5B34',
    bgAccent: 'rgba(66, 26, 16, 0.15)',
    beamColor: 'rgba(255, 230, 185, 0.12)',
    stencilColor: 'rgba(54, 20, 14, 0.14)',
    blockFill: '#2F1F1B',
    blockDark: '#1F1311',
    blockTop: '#B05A30',
    blockEdge: '#140B09',
    blockMortar: 'rgba(245, 172, 112, 0.06)',
    shadowColor: 'rgba(42, 16, 10, 0.32)',
    crumbleFill: '#6A3A26',
    crumbleEdge: '#F29B4B',
    hazardCore: '#1B110F',
    hazardEdge: '#FFF2DC',
    hazardTip: '#EB2F26',
    moteColor: 'rgba(255, 212, 150, 0.6)',
    accent: '#F06428',
  },
  3: {
    act: 3,
    title: 'VERDIGRIS VAULT',
    motif: 'vault',
    outerBg: '#101C1E',
    bgTop: '#9BD0C2',
    bgBottom: '#558E88',
    bgAccent: 'rgba(18, 48, 52, 0.14)',
    beamColor: 'rgba(238, 255, 246, 0.15)',
    stencilColor: 'rgba(16, 44, 48, 0.13)',
    blockFill: '#1B2D30',
    blockDark: '#111E20',
    blockTop: '#568B82',
    blockEdge: '#0B1416',
    blockMortar: 'rgba(180, 238, 224, 0.06)',
    shadowColor: 'rgba(12, 34, 38, 0.28)',
    crumbleFill: '#3D5F5B',
    crumbleEdge: '#E8C26A',
    hazardCore: '#171012',
    hazardEdge: '#FFF8EC',
    hazardTip: '#F03228',
    moteColor: 'rgba(236, 255, 244, 0.55)',
    accent: '#E8B84B',
  },
  4: {
    act: 4,
    title: 'CRIMSON CIRCUS',
    motif: 'circus',
    outerBg: '#1C0A10',
    bgTop: '#F0936E',
    bgBottom: '#BA4149',
    bgAccent: 'rgba(72, 14, 28, 0.13)',
    beamColor: 'rgba(255, 236, 200, 0.14)',
    stencilColor: 'rgba(66, 12, 26, 0.14)',
    blockFill: '#2E111B',
    blockDark: '#1E0A11',
    blockTop: '#8F3144',
    blockEdge: '#13050A',
    blockMortar: 'rgba(255, 198, 178, 0.06)',
    shadowColor: 'rgba(52, 10, 20, 0.32)',
    crumbleFill: '#6B2836',
    crumbleEdge: '#F7C266',
    hazardCore: '#18070B',
    hazardEdge: '#FFF5E4',
    hazardTip: '#FFCC33',
    moteColor: 'rgba(255, 236, 185, 0.6)',
    accent: '#F5B841',
  },
  5: {
    act: 5,
    title: "DEVIL'S KILN",
    motif: 'kiln',
    outerBg: '#140809',
    bgTop: '#F7A942',
    bgBottom: '#B82B1E',
    bgAccent: 'rgba(64, 10, 10, 0.16)',
    beamColor: 'rgba(255, 240, 175, 0.16)',
    stencilColor: 'rgba(56, 8, 8, 0.15)',
    blockFill: '#210E10',
    blockDark: '#140708',
    blockTop: '#C94B1E',
    blockEdge: '#0B0304',
    blockMortar: 'rgba(255, 148, 72, 0.07)',
    shadowColor: 'rgba(42, 6, 6, 0.35)',
    crumbleFill: '#5B2218',
    crumbleEdge: '#FFBE44',
    hazardCore: '#120506',
    hazardEdge: '#FFF8E2',
    hazardTip: '#FFD036',
    moteColor: 'rgba(255, 224, 120, 0.72)',
    accent: '#FFB830',
  },
};

export const ACTS = [
  { act: 1 as const, range: [1, 10] as const, title: ACT_PALETTES[1].title },
  { act: 2 as const, range: [11, 20] as const, title: ACT_PALETTES[2].title },
  { act: 3 as const, range: [21, 30] as const, title: ACT_PALETTES[3].title },
  { act: 4 as const, range: [31, 40] as const, title: ACT_PALETTES[4].title },
  { act: 5 as const, range: [41, 50] as const, title: ACT_PALETTES[5].title },
];
