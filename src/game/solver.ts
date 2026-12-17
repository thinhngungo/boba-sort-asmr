import { CupState, FlavorId } from './types';

export function isCupComplete(cup: CupState): boolean {
  if (cup.layers.length !== cup.capacity || cup.capacity === 0) return false;
  const first = cup.layers[0].flavor;
  return cup.layers.every((l) => l.flavor === first && !l.hidden);
}

export function isCupMonochrome(cup: CupState): boolean {
  if (cup.layers.length === 0) return true;
  const first = cup.layers[0].flavor;
  return cup.layers.every((l) => l.flavor === first);
}

export function getTopFlavor(cup: CupState): FlavorId | null {
  if (cup.layers.length === 0) return null;
  return cup.layers[cup.layers.length - 1].flavor;
}

export function getTopRunCount(cup: CupState): number {
  if (cup.layers.length === 0) return 0;
  const top = cup.layers[cup.layers.length - 1];
  let count = 1;
  for (let i = cup.layers.length - 2; i >= 0; i--) {
    const layer = cup.layers[i];
    if (layer.flavor === top.flavor && !layer.hidden) {
      count++;
    } else {
      break;
    }
  }
  return count;
}

export function canPour(from: CupState, to: CupState): boolean {
  if (from.layers.length === 0) return false;
  if (isCupComplete(from)) return false;
  if (to.layers.length >= to.capacity) return false;
  if (to.layers.length === 0) return true;
  return getTopFlavor(from) === getTopFlavor(to);
}

export function getPourAmount(from: CupState, to: CupState): number {
  if (!canPour(from, to)) return 0;
  const available = to.capacity - to.layers.length;
  return Math.min(getTopRunCount(from), available);
}

export function isBoardSolved(cups: CupState[]): boolean {
  return cups.every((c) => c.layers.length === 0 || isCupComplete(c));
}

export function hasAnyLegalMove(cups: CupState[]): boolean {
  for (let i = 0; i < cups.length; i++) {
    for (let j = 0; j < cups.length; j++) {
      if (i === j) continue;
      if (canPour(cups[i], cups[j])) {
        // Ignore pouring a pure monochrome cup into an empty cup (doesn't make progress)
        if (cups[j].layers.length === 0 && isCupMonochrome(cups[i])) continue;
        return true;
      }
    }
  }
  return false;
}

// Fast internal solver representation (ignores hidden flags so hints & generator know truth)
interface SimpleCup {
  colors: string[];
  capacity: number;
}

function toSimple(cups: CupState[]): SimpleCup[] {
  return cups.map((c) => ({
    colors: c.layers.map((l) => l.flavor),
    capacity: c.capacity,
  }));
}

function isSimpleComplete(c: SimpleCup): boolean {
  if (c.colors.length !== c.capacity) return false;
  const f = c.colors[0];
  for (let i = 1; i < c.colors.length; i++) {
    if (c.colors[i] !== f) return false;
  }
  return true;
}

function isSimpleMono(c: SimpleCup): boolean {
  if (c.colors.length <= 1) return true;
  const f = c.colors[0];
  for (let i = 1; i < c.colors.length; i++) {
    if (c.colors[i] !== f) return false;
  }
  return true;
}

function simpleTopRun(c: SimpleCup): number {
  if (c.colors.length === 0) return 0;
  const top = c.colors[c.colors.length - 1];
  let n = 1;
  for (let i = c.colors.length - 2; i >= 0; i--) {
    if (c.colors[i] === top) n++;
    else break;
  }
  return n;
}

function canonicalKey(cups: SimpleCup[]): string {
  return cups
    .map((c) => `${c.capacity}:${c.colors.join(',')}`)
    .sort()
    .join('|');
}

function isSimpleSolved(cups: SimpleCup[]): boolean {
  return cups.every((c) => c.colors.length === 0 || isSimpleComplete(c));
}

export interface SolverMove {
  fromIndex: number;
  toIndex: number;
}

/**
 * Heuristic DFS solver returning the first winning move (or null if unsolvable within budget).
 */
export function solveBoard(
  cups: CupState[],
  maxNodes = 4500
): { solvable: boolean; firstMove: SolverMove | null } {
  const start = toSimple(cups);
  if (isSimpleSolved(start)) {
    return { solvable: true, firstMove: null };
  }

  const visited = new Set<string>();
  visited.add(canonicalKey(start));
  let nodes = 0;

  interface MoveCandidate {
    i: number;
    j: number;
    amount: number;
    score: number;
  }

  function dfs(state: SimpleCup[], depth: number): SolverMove | null {
    if (nodes++ > maxNodes || depth > 90) return null;

    const candidates: MoveCandidate[] = [];
    let usedEmptyTarget = false;

    for (let i = 0; i < state.length; i++) {
      const from = state[i];
      if (from.colors.length === 0 || isSimpleComplete(from)) continue;
      const topColor = from.colors[from.colors.length - 1];
      const run = simpleTopRun(from);
      const fromMono = isSimpleMono(from);

      for (let j = 0; j < state.length; j++) {
        if (i === j) continue;
        const to = state[j];
        if (to.colors.length >= to.capacity) continue;

        const isEmpty = to.colors.length === 0;
        if (isEmpty) {
          if (fromMono) continue; // Pointless move
          if (usedEmptyTarget) continue; // Symmetry pruning
        } else {
          if (to.colors[to.colors.length - 1] !== topColor) continue;
        }

        const space = to.capacity - to.colors.length;
        const amount = Math.min(run, space);

        // Avoid partial splits into non-empty cup unless it fills target completely
        if (!isEmpty && amount < run && to.colors.length + amount < to.capacity) {
          continue;
        }

        let score = 0;
        if (!isEmpty) {
          const toMono = isSimpleMono(to);
          if (toMono && to.colors.length + amount === to.capacity) {
            score += 100; // Completes a cup!
          } else if (toMono) {
            score += 55 + amount * 5;
          } else {
            score += 25 + amount * 4;
          }
          if (amount === from.colors.length) {
            score += 20; // Frees a whole cup
          } else if (amount === run) {
            score += 12; // Clears a color run cleanly
          }
        } else {
          usedEmptyTarget = true;
          score += 10 + run * 2;
        }

        candidates.push({ i, j, amount, score });
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    for (const move of candidates) {
      const next: SimpleCup[] = state.map((c) => ({
        colors: c.colors.slice(),
        capacity: c.capacity,
      }));
      const topColor = next[move.i].colors[next[move.i].colors.length - 1];
      for (let k = 0; k < move.amount; k++) {
        next[move.i].colors.pop();
        next[move.j].colors.push(topColor);
      }

      if (isSimpleSolved(next)) {
        return { fromIndex: move.i, toIndex: move.j };
      }

      const key = canonicalKey(next);
      if (visited.has(key)) continue;
      visited.add(key);

      const res = dfs(next, depth + 1);
      if (res) {
        return depth === 0 ? { fromIndex: move.i, toIndex: move.j } : res;
      }
    }

    return null;
  }

  const firstMove = dfs(start, 0);
  return { solvable: firstMove !== null, firstMove };
}

/**
 * Finds the best hint move for the current player board.
 * Prefers full solver path, falls back to best greedy legal move if search budget exceeded.
 */
export function getSmartHint(cups: CupState[]): SolverMove | null {
  const solved = solveBoard(cups, 3500);
  if (solved.firstMove) {
    // Ensure the move is actually legal with visible layers
    const { fromIndex, toIndex } = solved.firstMove;
    if (canPour(cups[fromIndex], cups[toIndex])) {
      return solved.firstMove;
    }
  }

  // Fallback greedy hint
  let best: { fromIndex: number; toIndex: number; score: number } | null = null;
  for (let i = 0; i < cups.length; i++) {
    for (let j = 0; j < cups.length; j++) {
      if (i === j) continue;
      if (!canPour(cups[i], cups[j])) continue;
      if (cups[j].layers.length === 0 && isCupMonochrome(cups[i])) continue;
      const amt = getPourAmount(cups[i], cups[j]);
      let score = amt * 10;
      if (cups[j].layers.length > 0 && isCupMonochrome(cups[j])) score += 35;
      if (cups[j].layers.length + amt === cups[j].capacity && isCupMonochrome(cups[j])) {
        score += 80;
      }
      if (!best || score > best.score) {
        best = { fromIndex: i, toIndex: j, score };
      }
    }
  }

  return best ? { fromIndex: best.fromIndex, toIndex: best.toIndex } : null;
}
