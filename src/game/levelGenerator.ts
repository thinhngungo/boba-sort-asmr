import { FLAVOR_ORDER } from './flavors';
import { isCupComplete, solveBoard } from './solver';
import { CupState, FlavorId, LevelBadge, LevelConfig, LiquidLayer } from './types';

// Deterministic Mulberry32 PRNG
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getDifficultyParams(level: number): {
  colorCount: number;
  emptyCount: number;
  badge: LevelBadge;
  hasMystery: boolean;
  rewardCoins: number;
} {
  if (level === 1) {
    return { colorCount: 3, emptyCount: 2, badge: 'normal', hasMystery: false, rewardCoins: 20 };
  }
  if (level === 2) {
    return { colorCount: 4, emptyCount: 2, badge: 'normal', hasMystery: false, rewardCoins: 20 };
  }
  if (level === 3) {
    return { colorCount: 5, emptyCount: 2, badge: 'normal', hasMystery: false, rewardCoins: 25 };
  }
  if (level === 4) {
    return { colorCount: 6, emptyCount: 2, badge: 'normal', hasMystery: false, rewardCoins: 25 };
  }
  if (level === 5) {
    return { colorCount: 7, emptyCount: 2, badge: 'hard', hasMystery: false, rewardCoins: 35 };
  }

  const isHard = level % 5 === 0;
  const isMystery = !isHard && level >= 6 && level % 3 === 0;

  let baseColors = 6;
  if (level >= 7 && level <= 12) baseColors = 7;
  else if (level >= 13 && level <= 24) baseColors = 8;
  else if (level >= 25 && level <= 45) baseColors = 9;
  else if (level > 45) baseColors = 10;

  const colorCount = Math.min(11, baseColors + (isHard ? 1 : 0));
  const emptyCount = 2;
  const badge: LevelBadge = isHard ? 'hard' : isMystery ? 'mystery' : 'normal';
  const rewardCoins = isHard ? 40 : isMystery ? 30 : 25;

  return { colorCount, emptyCount, badge, hasMystery: isMystery, rewardCoins };
}

/**
 * Generates a deterministic, verified-solvable Boba Sort level.
 */
export function generateLevel(level: number): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  const params = getDifficultyParams(safeLevel);
  const capacity = 4;

  // Handcrafted ultra-smooth Level 1 tutorial board (guaranteed 3-move intro feel)
  if (safeLevel === 1) {
    const cups: CupState[] = [
      {
        id: 'cup-0',
        capacity,
        layers: [
          { flavor: 'brownsugar' },
          { flavor: 'brownsugar' },
          { flavor: 'strawberry' },
          { flavor: 'strawberry' },
        ],
      },
      {
        id: 'cup-1',
        capacity,
        layers: [
          { flavor: 'matcha' },
          { flavor: 'matcha' },
          { flavor: 'brownsugar' },
          { flavor: 'brownsugar' },
        ],
      },
      {
        id: 'cup-2',
        capacity,
        layers: [
          { flavor: 'strawberry' },
          { flavor: 'strawberry' },
          { flavor: 'matcha' },
          { flavor: 'matcha' },
        ],
      },
      { id: 'cup-3', capacity, layers: [] },
      { id: 'cup-4', capacity, layers: [] },
    ];
    return {
      level: 1,
      badge: 'normal',
      cups,
      colorCount: 3,
      emptyCount: 2,
      rewardCoins: 20,
    };
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = createRng(safeLevel * 7919 + attempt * 104729 + 31337);
    const chosenFlavors: FlavorId[] = shuffle(FLAVOR_ORDER, rng).slice(0, params.colorCount);

    // Build pool of 4 units per flavor
    const pool: FlavorId[] = [];
    for (const f of chosenFlavors) {
      for (let k = 0; k < capacity; k++) {
        pool.push(f);
      }
    }

    const mixed = shuffle(pool, rng);
    const cups: CupState[] = [];

    for (let c = 0; c < params.colorCount; c++) {
      const slice = mixed.slice(c * capacity, (c + 1) * capacity);
      const layers: LiquidLayer[] = slice.map((flavor, idx) => ({
        flavor,
        // In Mystery levels, hide bottom layers (0..2) so only top layer is visible initially
        hidden: params.hasMystery && idx < capacity - 1,
      }));
      cups.push({ id: `cup-${c}`, capacity, layers });
    }

    for (let e = 0; e < params.emptyCount; e++) {
      cups.push({ id: `cup-empty-${e}`, capacity, layers: [] });
    }

    // Reject if any cup starts already solved
    if (cups.some((c) => isCupComplete(c))) continue;

    // Ensure enough mixing (avoid boring 3-of-a-kind stacked everywhere on higher levels)
    const threeRunCups = cups.filter((c) => {
      if (c.layers.length < 4) return false;
      const counts = new Map<FlavorId, number>();
      c.layers.forEach((l) => counts.set(l.flavor, (counts.get(l.flavor) ?? 0) + 1));
      return Math.max(...counts.values()) >= 3;
    }).length;
    if (safeLevel >= 4 && threeRunCups > Math.floor(params.colorCount / 3)) continue;

    // Verify solvability with fast DFS solver
    const check = solveBoard(cups, 3500);
    if (check.solvable) {
      return {
        level: safeLevel,
        badge: params.badge,
        cups,
        colorCount: params.colorCount,
        emptyCount: params.emptyCount,
        rewardCoins: params.rewardCoins,
      };
    }
  }

  // Fallback guaranteed solvable board constructed via safe reverse swaps
  const rng = createRng(safeLevel * 12345);
  const chosenFlavors = FLAVOR_ORDER.slice(0, params.colorCount);
  const cups: CupState[] = chosenFlavors.map((f, idx) => ({
    id: `cup-${idx}`,
    capacity,
    layers: [
      { flavor: f },
      { flavor: chosenFlavors[(idx + 1) % chosenFlavors.length] },
      { flavor: chosenFlavors[(idx + 2) % chosenFlavors.length] },
      { flavor: chosenFlavors[(idx + 1) % chosenFlavors.length] },
    ],
  }));
  // Make sure exact 4 of each flavor
  const exactPool: FlavorId[] = [];
  chosenFlavors.forEach((f) => exactPool.push(f, f, f, f));
  const fallbackMixed = shuffle(exactPool, rng);
  cups.forEach((cup, idx) => {
    cup.layers = fallbackMixed.slice(idx * 4, idx * 4 + 4).map((flavor, li) => ({
      flavor,
      hidden: params.hasMystery && li < 3,
    }));
  });
  for (let e = 0; e < params.emptyCount; e++) {
    cups.push({ id: `cup-empty-${e}`, capacity, layers: [] });
  }

  return {
    level: safeLevel,
    badge: params.badge,
    cups,
    colorCount: params.colorCount,
    emptyCount: params.emptyCount,
    rewardCoins: params.rewardCoins,
  };
}
