import type { LevelRecord, SaveData } from './types';

/**
 * LocalStorage Persistence
 * ------------------------
 * Saves unlocked levels, best stars, best clear times, and mute setting
 * directly in the player's browser. No account or backend required!
 */
const STORAGE_KEY = 'red_ball_bounce_save_v1';

export function createDefaultSaveData(): SaveData {
  return {
    unlockedLevel: 1,
    records: {},
    muted: false,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1
          ? Math.floor(parsed.unlockedLevel)
          : 1,
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      muted: Boolean(parsed.muted),
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors (e.g., private browsing quota restrictions)
  }
}

export function getLevelRecord(data: SaveData, levelId: number): LevelRecord {
  return (
    data.records[levelId] ?? {
      completed: false,
      bestStars: 0,
      bestTime: null,
    }
  );
}
