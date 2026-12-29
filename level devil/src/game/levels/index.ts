import type { LevelDef } from '../types';
import { ACT1_LEVELS } from './act1';
import { ACT2_LEVELS } from './act2';
import { ACT3_LEVELS } from './act3';
import { ACT4_LEVELS } from './act4';
import { ACT5_LEVELS } from './act5';

/**
 * Continuous stage registry (currently 50 handcrafted stages across 5 Acts).
 * Append additional Act arrays here to expand beyond 50 seamlessly.
 */
export const LEVELS: LevelDef[] = [
  ...ACT1_LEVELS,
  ...ACT2_LEVELS,
  ...ACT3_LEVELS,
  ...ACT4_LEVELS,
  ...ACT5_LEVELS,
];

export const TOTAL_LEVELS = LEVELS.length;

export function getLevel(id: number): LevelDef {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, id - 1));
  return LEVELS[idx];
}
