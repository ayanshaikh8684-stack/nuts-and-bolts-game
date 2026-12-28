import { BOARD_HEIGHT, BOARD_WIDTH, HoleDef, PlankDef } from './types';

/**
 * Checks whether a board coordinate lies within a rotated rectangular plank.
 * Positive padding expands the test area; negative shrinks it.
 */
export function isPointInsidePlank(
  px: number,
  py: number,
  plank: PlankDef,
  padding = 0,
): boolean {
  const dx = px - plank.cx;
  const dy = py - plank.cy;
  const rad = (-plank.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  const halfW = plank.width / 2 + padding;
  const halfH = plank.height / 2 + padding;

  if (Math.abs(lx) > halfW || Math.abs(ly) > halfH) return false;

  // Gentle corner rounding match so clipped corners don't falsely block.
  const cornerR = Math.min(halfH, plank.shape === 'bevel' ? 10 : 14);
  const innerX = Math.max(0, halfW - cornerR);
  const innerY = Math.max(0, halfH - cornerR);
  if (Math.abs(lx) > innerX && Math.abs(ly) > innerY) {
    const cx = Math.abs(lx) - innerX;
    const cy = Math.abs(ly) - innerY;
    return cx * cx + cy * cy <= cornerR * cornerR;
  }

  return true;
}

/**
 * Highest layer among remaining planks that explicitly own this hole.
 * Returns -1 when the hole is directly exposed on the backing pegboard.
 */
export function getHoleTopOwnerLayer(
  holeId: string,
  remainingPlanks: PlankDef[],
): number {
  let maxLayer = -1;
  for (const plank of remainingPlanks) {
    if (plank.holeIds.includes(holeId) && plank.layer > maxLayer) {
      maxLayer = plank.layer;
    }
  }
  return maxLayer;
}

/**
 * Returns the plank that is blocking a hole (an un-holed plank sitting above
 * the hole's highest owning layer), or null if the hole is accessible.
 */
export function getBlockingPlank(
  hole: HoleDef,
  remainingPlanks: PlankDef[],
): PlankDef | null {
  const ownerLayer = getHoleTopOwnerLayer(hole.id, remainingPlanks);
  let blocker: PlankDef | null = null;
  for (const plank of remainingPlanks) {
    if (plank.layer <= ownerLayer) continue;
    if (plank.holeIds.includes(hole.id)) continue;
    if (isPointInsidePlank(hole.x, hole.y, plank, 8)) {
      if (!blocker || plank.layer > blocker.layer) {
        blocker = plank;
      }
    }
  }
  return blocker;
}

export function isHoleBlocked(
  hole: HoleDef,
  remainingPlanks: PlankDef[],
): boolean {
  return getBlockingPlank(hole, remainingPlanks) !== null;
}

export function getPlankPinningHoles(
  plank: PlankDef,
  screwHoleIds: Set<string>,
): string[] {
  return plank.holeIds.filter((hid) => screwHoleIds.has(hid));
}

export function getHighestPlankAtScrew(
  holeId: string,
  remainingPlanks: PlankDef[],
): number {
  return getHoleTopOwnerLayer(holeId, remainingPlanks);
}

/**
 * Finds a visually clean, unobstructed coordinate on the pegboard to drill
 * a new extra empty hole when the player spends coins on "+ Hole".
 */
export function findBestExtraHolePosition(
  existingHoles: HoleDef[],
  remainingPlanks: PlankDef[],
): { x: number; y: number } {
  const minMarginX = 46;
  const minMarginY = 54;
  const minDistToHole = 52;

  let bestPos: { x: number; y: number } | null = null;
  let bestScore = -Infinity;

  // Candidate grid across the pegboard.
  const cols = [52, 104, 152, 180, 208, 256, 308];
  const rows = [62, 112, 162, 220, 278, 328, 378];

  for (const y of rows) {
    for (const x of cols) {
      if (
        x < minMarginX ||
        x > BOARD_WIDTH - minMarginX ||
        y < minMarginY ||
        y > BOARD_HEIGHT - minMarginY
      ) {
        continue;
      }

      let closestHole = Infinity;
      for (const h of existingHoles) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < closestHole) closestHole = d;
      }
      if (closestHole < minDistToHole) continue;

      let coveredByPlank = false;
      let minPlankDist = Infinity;
      for (const p of remainingPlanks) {
        if (isPointInsidePlank(x, y, p, 22)) {
          coveredByPlank = true;
        }
        const d = Math.hypot(p.cx - x, p.cy - y);
        if (d < minPlankDist) minPlankDist = d;
      }

      // Strongly prefer uncovered spots close enough to the action.
      const centerDist = Math.hypot(x - BOARD_WIDTH / 2, y - BOARD_HEIGHT / 2);
      const score =
        (coveredByPlank ? -1000 : 500) +
        Math.min(closestHole, 100) * 1.6 -
        centerDist * 0.45;

      if (score > bestScore) {
        bestScore = score;
        bestPos = { x, y };
      }
    }
  }

  // Fallback with looser spacing if board is extremely crowded.
  if (!bestPos) {
    for (let y = 50; y <= BOARD_HEIGHT - 50; y += 22) {
      for (let x = 44; x <= BOARD_WIDTH - 44; x += 22) {
        let closestHole = Infinity;
        for (const h of existingHoles) {
          const d = Math.hypot(h.x - x, h.y - y);
          if (d < closestHole) closestHole = d;
        }
        if (closestHole < 40) continue;
        const uncovered = !remainingPlanks.some((p) =>
          isPointInsidePlank(x, y, p, 12),
        );
        const score = (uncovered ? 500 : -200) + closestHole;
        if (score > bestScore) {
          bestScore = score;
          bestPos = { x, y };
        }
      }
    }
  }

  return bestPos ?? { x: 46, y: 54 };
}
