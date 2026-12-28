import { DAILY_STREAK_REWARDS, SaveData, STARTING_COINS } from './types';

const STORAGE_KEY = 'nuts_and_bolts_save_v1';

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getTodayKey(prev);
}

export function getDefaultSave(): SaveData {
  return {
    coins: STARTING_COINS,
    currentLevel: 1,
    unlockedLevel: 1,
    muted: false,
    levels: {},
    daily: {
      lastClaimDate: null,
      streak: 0,
    },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = getDefaultSave();
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      currentLevel: typeof parsed.currentLevel === 'number' && parsed.currentLevel >= 1 ? Math.floor(parsed.currentLevel) : 1,
      unlockedLevel: typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1 ? Math.floor(parsed.unlockedLevel) : 1,
      muted: Boolean(parsed.muted),
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      daily: {
        lastClaimDate: typeof parsed.daily?.lastClaimDate === 'string' ? parsed.daily.lastClaimDate : null,
        streak: typeof parsed.daily?.streak === 'number' && parsed.daily.streak >= 0 ? Math.floor(parsed.daily.streak) : 0,
      },
    };
  } catch {
    return getDefaultSave();
  }
}

export function persistSaveData(save: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

export function canClaimDailyBonus(save: SaveData, now = new Date()): boolean {
  return save.daily.lastClaimDate !== getTodayKey(now);
}

export function getNextDailyStreak(save: SaveData, now = new Date()): number {
  const today = getTodayKey(now);
  const yesterday = getYesterdayKey(now);
  if (save.daily.lastClaimDate === today) {
    return Math.max(1, save.daily.streak);
  }
  if (save.daily.lastClaimDate === yesterday) {
    return save.daily.streak + 1;
  }
  return 1;
}

export function getDailyRewardForStreak(streak: number): number {
  const idx = Math.min(Math.max(0, streak - 1), DAILY_STREAK_REWARDS.length - 1);
  return DAILY_STREAK_REWARDS[idx];
}
