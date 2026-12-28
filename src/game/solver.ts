import { isHoleBlocked } from './geometry';
import { HintMove, HoleDef, PlankDef } from './types';

interface SolverState {
  screwMask: bigint;
  plankMask: bigint;
}

/**
 * Deterministic breadth-first + greedy-prioritized solver that finds the next
 * optimal valid move (fromHoleId -> toHoleId) to clear all remaining planks.
 */
export function solveLevel(
  holes: HoleDef[],
  remainingPlanks: PlankDef[],
  screwHoleIds: string[],
  maxNodes = 12000,
): HintMove[] | null {
  if (remainingPlanks.length === 0) return [];

  const holeIndex = new Map<string, number>();
  holes.forEach((h, i) => holeIndex.set(h.id, i));

  // Precompute plank hole bitmasks
  const plankHoleMasks: bigint[] = remainingPlanks.map((p) => {
    let m = 0n;
    for (const hid of p.holeIds) {
      const idx = holeIndex.get(hid);
      if (idx !== undefined) m |= 1n << BigInt(idx);
    }
    return m;
  });

  // Precompute which planks block each hole (when plank is still active and above owner).
  const blockerMasks: bigint[] = holes.map((hole) => {
    let m = 0n;
    remainingPlanks.forEach((p, pIdx) => {
      if (isHoleBlocked(hole, [p])) {
        // Only treat p as blocking if p is strictly above the hole's owner layer.
        // We compute the exact dynamic blocking check per state below for accuracy.
        m |= 1n << BigInt(pIdx);
      }
    });
    return m;
  });

  let startScrewMask = 0n;
  for (const hid of screwHoleIds) {
    const idx = holeIndex.get(hid);
    if (idx !== undefined) startScrewMask |= 1n << BigInt(idx);
  }
  const startPlankMask = (1n << BigInt(remainingPlanks.length)) - 1n;

  const isHoleAccessible = (hIdx: number, plankMask: bigint): boolean => {
    const possibleBlockers = blockerMasks[hIdx] & plankMask;
    if (possibleBlockers === 0n) return true;

    let maxOwnerLayer = -1;
    const hBit = 1n << BigInt(hIdx);
    for (let pIdx = 0; pIdx < remainingPlanks.length; pIdx++) {
      if ((plankMask & (1n << BigInt(pIdx))) === 0n) continue;
      if ((plankHoleMasks[pIdx] & hBit) !== 0n) {
        const layer = remainingPlanks[pIdx].layer;
        if (layer > maxOwnerLayer) maxOwnerLayer = layer;
      }
    }

    for (let pIdx = 0; pIdx < remainingPlanks.length; pIdx++) {
      if ((possibleBlockers & (1n << BigInt(pIdx))) === 0n) continue;
      if (remainingPlanks[pIdx].layer > maxOwnerLayer) {
        return false;
      }
    }
    return true;
  };

  // Prune planks that already start with 0 screws (defensive)
  const dropUnpinned = (sMask: bigint, pMask: bigint): bigint => {
    let nextP = pMask;
    for (let pIdx = 0; pIdx < remainingPlanks.length; pIdx++) {
      const bit = 1n << BigInt(pIdx);
      if ((nextP & bit) === 0n) continue;
      if ((plankHoleMasks[pIdx] & sMask) === 0n) {
        nextP &= ~bit;
      }
    }
    return nextP;
  };

  const countBits = (mask: bigint): number => {
    let c = 0;
    let m = mask;
    while (m > 0n) {
      m &= m - 1n;
      c++;
    }
    return c;
  };

  // Score states to prioritize fewer remaining planks and screws on active planks.
  const heuristic = (pMask: bigint, sMask: bigint): number => {
    let activePins = 0;
    for (let pIdx = 0; pIdx < remainingPlanks.length; pIdx++) {
      if ((pMask & (1n << BigInt(pIdx))) === 0n) continue;
      activePins += countBits(plankHoleMasks[pIdx] & sMask);
    }
    return countBits(pMask) * 10 + activePins;
  };

  const initialP = dropUnpinned(startScrewMask, startPlankMask);
  if (initialP === 0n) return [];

  const startKey = `${startScrewMask.toString(36)}:${initialP.toString(36)}`;
  const visited = new Set<string>([startKey]);

  interface QueueNode extends SolverState {
    depth: number;
    score: number;
    parent: number;
    moveFrom: number;
    moveTo: number;
  }

  const nodes: QueueNode[] = [
    {
      screwMask: startScrewMask,
      plankMask: initialP,
      depth: 0,
      score: heuristic(initialP, startScrewMask),
      parent: -1,
      moveFrom: -1,
      moveTo: -1,
    },
  ];

  // Bucketed priority queue (best-first leaning toward short solutions)
  const buckets: Map<number, number[]> = new Map();
  const pushBucket = (score: number, idx: number) => {
    let list = buckets.get(score);
    if (!list) {
      list = [];
      buckets.set(score, list);
    }
    list.push(idx);
  };
  const popBest = (): number | null => {
    let minKey = Infinity;
    for (const k of buckets.keys()) {
      if (k < minKey) minKey = k;
    }
    if (minKey === Infinity) return null;
    const list = buckets.get(minKey)!;
    const idx = list.pop()!;
    if (list.length === 0) buckets.delete(minKey);
    return idx;
  };

  pushBucket(nodes[0].score, 0);

  let explored = 0;

  while (explored < maxNodes) {
    const nodeIdx = popBest();
    if (nodeIdx === null) break;
    explored++;

    const cur = nodes[nodeIdx];
    const fromHoles: number[] = [];
    const toHoles: number[] = [];
    let activeMask = 0n;
    for (let pIdx = 0; pIdx < remainingPlanks.length; pIdx++) {
      if ((cur.plankMask & (1n << BigInt(pIdx))) !== 0n) {
        activeMask |= plankHoleMasks[pIdx];
      }
    }

    for (let hIdx = 0; hIdx < holes.length; hIdx++) {
      if (!isHoleAccessible(hIdx, cur.plankMask)) continue;
      const bit = 1n << BigInt(hIdx);
      if ((cur.screwMask & bit) !== 0n) {
        // Only consider pulling screws that actually pin an active plank
        // (unless we need to clear a screw blocking something — all screws on active planks are preferred)
        fromHoles.push(hIdx);
      } else {
        toHoles.push(hIdx);
      }
    }

    // Prefer moving screws OFF planks to empty holes that are NOT on active planks
    const orderedFrom = [...fromHoles].sort((a, b) => {
      const aOn = (activeMask & (1n << BigInt(a))) !== 0n ? 0 : 1;
      const bOn = (activeMask & (1n << BigInt(b))) !== 0n ? 0 : 1;
      return aOn - bOn;
    });
    const orderedTo = [...toHoles].sort((a, b) => {
      const aOff = (activeMask & (1n << BigInt(a))) === 0n ? 0 : 1;
      const bOff = (activeMask & (1n << BigInt(b))) === 0n ? 0 : 1;
      return aOff - bOff;
    });

    for (const f of orderedFrom) {
      const fBit = 1n << BigInt(f);
      // Skip moving an already-idle screw to another already-idle empty hole
      const fActive = (activeMask & fBit) !== 0n;

      for (const t of orderedTo) {
        const tBit = 1n << BigInt(t);
        const tActive = (activeMask & tBit) !== 0n;
        if (!fActive && !tActive) continue;

        const nextS = (cur.screwMask & ~fBit) | tBit;
        const nextP = dropUnpinned(nextS, cur.plankMask);

        const nextIdx = nodes.length;
        if (nextP === 0n) {
          // Reconstruct path
          const path: HintMove[] = [
            { fromHoleId: holes[f].id, toHoleId: holes[t].id },
          ];
          let p = nodeIdx;
          while (p > 0) {
            const n = nodes[p];
            path.push({
              fromHoleId: holes[n.moveFrom].id,
              toHoleId: holes[n.moveTo].id,
            });
            p = n.parent;
          }
          return path.reverse();
        }

        const key = `${nextS.toString(36)}:${nextP.toString(36)}`;
        if (visited.has(key)) continue;
        visited.add(key);

        const nextDepth = cur.depth + 1;
        // Weight combines remaining work + slight depth cost for short hints.
        const score = heuristic(nextP, nextS) * 2 + nextDepth;
        nodes.push({
          screwMask: nextS,
          plankMask: nextP,
          depth: nextDepth,
          score,
          parent: nodeIdx,
          moveFrom: f,
          moveTo: t,
        });
        pushBucket(score, nextIdx);
      }
    }
  }

  return null;
}

export function getBestHint(
  holes: HoleDef[],
  remainingPlanks: PlankDef[],
  screwHoleIds: string[],
): HintMove | null {
  const path = solveLevel(holes, remainingPlanks, screwHoleIds, 14000);
  if (path && path.length > 0) return path[0];
  return null;
}
