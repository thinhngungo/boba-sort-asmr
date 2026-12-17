import { AdStats, PlayerSave } from '../game/types';

const SAVE_KEY = 'boba_sort_asmr_save_v1';
const AD_STATS_KEY = 'boba_sort_asmr_ad_stats_v1';

export const DEFAULT_SAVE: PlayerSave = {
  currentLevel: 1,
  coins: 50,
  removeAds: false,
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
  colorblindMode: false,
  activeTheme: 'cafe-cream',
  unlockedThemes: ['cafe-cream'],
  activeCupStyle: 'boba-classic',
  unlockedCupStyles: ['boba-classic'],
  extraCupTokens: 1, // 1 free starter extra cup so player learns its value!
  hintTokens: 2, // 2 free starter hints
  totalLevelsCleared: 0,
  attAsked: false,
};

export const DEFAULT_AD_STATS: AdStats = {
  bannerImpressions: 0,
  interstitialViews: 0,
  rewardedViews: 0,
  estimatedRevenueUsd: 0,
};

export function loadSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedThemes: parsed.unlockedThemes?.length
        ? parsed.unlockedThemes
        : ['cafe-cream'],
      unlockedCupStyles: parsed.unlockedCupStyles?.length
        ? parsed.unlockedCupStyles
        : ['boba-classic'],
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function resetAllProgress(): PlayerSave {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(AD_STATS_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_SAVE };
}

export function loadAdStats(): AdStats {
  try {
    const raw = localStorage.getItem(AD_STATS_KEY);
    if (!raw) return { ...DEFAULT_AD_STATS };
    return { ...DEFAULT_AD_STATS, ...(JSON.parse(raw) as Partial<AdStats>) };
  } catch {
    return { ...DEFAULT_AD_STATS };
  }
}

export function persistAdStats(stats: AdStats): void {
  try {
    localStorage.setItem(AD_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}
