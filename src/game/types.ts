export type FlavorId =
  | 'matcha'
  | 'strawberry'
  | 'brownsugar'
  | 'taro'
  | 'mango'
  | 'blueberry'
  | 'peach'
  | 'sesame'
  | 'melon'
  | 'cherry'
  | 'yuzu'
  | 'mocha';

export interface FlavorDef {
  id: FlavorId;
  name: string;
  topColor: string;
  bottomColor: string;
  highlight: string;
  topping: 'pearls' | 'bubbles' | 'specks' | 'stars';
  toppingColor: string;
  symbol: string; // Colorblind accessibility badge
}

export interface LiquidLayer {
  flavor: FlavorId;
  hidden?: boolean; // Mystery "?" mode: reveals once uncovered
}

export interface CupState {
  id: string;
  layers: LiquidLayer[]; // index 0 = bottom, layers.length - 1 = top
  capacity: number; // default 4, extra booster cup can start at 4
  isExtra?: boolean;
}

export type LevelBadge = 'normal' | 'mystery' | 'hard';

export interface LevelConfig {
  level: number;
  badge: LevelBadge;
  cups: CupState[];
  colorCount: number;
  emptyCount: number;
  rewardCoins: number;
}

export interface MoveRecord {
  fromIndex: number;
  toIndex: number;
  count: number;
  flavor: FlavorId;
  revealedFromIndex: boolean;
}

export interface PourAnimationState {
  fromIndex: number;
  toIndex: number;
  flavor: FlavorId;
  count: number;
  fromRect: { x: number; y: number; width: number; height: number };
  toRect: { x: number; y: number; width: number; height: number };
  direction: 'left' | 'right';
}

export type ThemeId = 'cafe-cream' | 'matcha-garden' | 'sakura-dusk' | 'midnight-boba';
export type CupStyleId = 'boba-classic' | 'mason-jar' | 'potion-flask';

export interface PlayerSave {
  currentLevel: number;
  coins: number;
  removeAds: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  colorblindMode: boolean;
  activeTheme: ThemeId;
  unlockedThemes: ThemeId[];
  activeCupStyle: CupStyleId;
  unlockedCupStyles: CupStyleId[];
  extraCupTokens: number;
  hintTokens: number;
  totalLevelsCleared: number;
  attAsked: boolean;
}

export interface AdStats {
  bannerImpressions: number;
  interstitialViews: number;
  rewardedViews: number;
  estimatedRevenueUsd: number;
}
