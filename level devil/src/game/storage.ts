import type { LevelProgress, SaveData } from './types';

const STORAGE_KEY = 'dare_devil_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    currentLevel: 1,
    highestUnlocked: 1,
    totalDeaths: 0,
    totalTime: 0,
    muted: false,
    freeSelect: false,
    levels: {},
  };
}

export function getLevelProgress(save: SaveData, id: number): LevelProgress {
  return (
    save.levels[id] ?? {
      cleared: false,
      skipped: false,
      deaths: 0,
      bestTime: null,
    }
  );
}

export function loadSave(totalLevels: number): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') return createDefaultSave();
    const base = createDefaultSave();
    const current = Math.max(1, Math.min(totalLevels, Number(parsed.currentLevel) || 1));
    const highest = Math.max(current, Math.min(totalLevels, Number(parsed.highestUnlocked) || 1));
    return {
      version: 1,
      currentLevel: current,
      highestUnlocked: highest,
      totalDeaths: Math.max(0, Math.floor(Number(parsed.totalDeaths) || 0)),
      totalTime: Math.max(0, Number(parsed.totalTime) || 0),
      muted: Boolean(parsed.muted),
      freeSelect: Boolean(parsed.freeSelect),
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : base.levels,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
