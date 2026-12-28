import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPlankPinningHoles, isHoleBlocked } from '../game/geometry';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DustParticle,
  FallingPlankState,
  FloatingCoin,
  HIT_RADIUS,
  HOLE_RADIUS,
  HintMove,
  HoleDef,
  PlankDef,
  SCREW_RADIUS,
} from '../game/types';
import { WOOD_PALETTES, WoodDefs } from './WoodDefs';

export interface FlyingScrewAnim {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  toHoleId: string;
  startedAt: number;
  duration: number;
}

interface GameBoardProps {
  holes: HoleDef[];
  remainingPlanks: PlankDef[];
  screwHoleIds: Set<string>;
  selectedHoleId: string | null;
  hint: HintMove | null;
  screwFinish: 'steel' | 'brass' | 'copper' | 'titanium';
  shakeHoleId: string | null;
  shakeNonce: number;
  fallingPlanks: FallingPlankState[];
  floatingCoins: FloatingCoin[];
  dustParticles: DustParticle[];
  wobblePlankMap: Record<string, { pivotX: number; pivotY: number; dir: number; startedAt: number }>;
  flyingScrew: FlyingScrewAnim | null;
  onSelectScrew: (holeId: string) => void;
  onMoveScrew: (fromHoleId: string, toHoleId: string) => void;
  onInvalidMove: (holeId: string, reason: 'blocked-screw' | 'blocked-hole' | 'occupied') => void;
  onDeselect: () => void;
}

function getBevelPath(w: number, h: number, c = 10): string {
  const hw = w / 2;
  const hh = h / 2;
  const ch = Math.min(c, hw * 0.4, hh * 0.45);
  return [
    `M ${-hw + ch} ${-hh}`,
    `L ${hw - ch} ${-hh}`,
    `L ${hw} ${-hh + ch}`,
    `L ${hw} ${hh - ch}`,
    `L ${hw - ch} ${hh}`,
    `L ${-hw + ch} ${hh}`,
    `L ${-hw} ${hh - ch}`,
    `L ${-hw} ${-hh + ch}`,
    'Z',
  ].join(' ');
}

function ScrewGraphic({
  finish,
  rotation = 0,
  lifted = false,
  blocked = false,
  selected = false,
  hinted = false,
  lastPin = false,
}: {
  finish: 'steel' | 'brass' | 'copper' | 'titanium';
  rotation?: number;
  lifted?: boolean;
  blocked?: boolean;
  selected?: boolean;
  hinted?: boolean;
  lastPin?: boolean;
}) {
  const r = SCREW_RADIUS;
  const slotColor =
    finish === 'brass'
      ? '#4d320a'
      : finish === 'copper'
        ? '#3f1b0c'
        : '#242c34';
  const slotHighlight =
    finish === 'brass'
      ? 'rgba(255, 245, 200, 0.5)'
      : finish === 'copper'
        ? 'rgba(255, 224, 198, 0.45)'
        : 'rgba(255, 255, 255, 0.48)';

  return (
    <g
      style={{
        transform: `translateY(${lifted ? -11 : 0}px) scale(${lifted ? 1.13 : 1})`,
        transition: 'transform 165ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      filter={lifted ? 'url(#nb-screw-lifted-shadow)' : 'url(#nb-screw-shadow)'}
    >
      {/* Hint pulsing halo */}
      {hinted && (
        <circle
          cx={0}
          cy={0}
          r={r + 7}
          fill="none"
          stroke="#fbbf24"
          strokeWidth={3}
          filter="url(#nb-glow-gold)"
          className="animate-nb-pulse-ring"
        />
      )}

      {/* Selected glowing ring */}
      {selected && !hinted && (
        <circle
          cx={0}
          cy={0}
          r={r + 5.5}
          fill="rgba(251, 191, 36, 0.16)"
          stroke="#fcd34d"
          strokeWidth={2.5}
        />
      )}

      {/* Subtle amber dashed halo when this is the final screw holding a plank */}
      {lastPin && !selected && !blocked && !hinted && (
        <circle
          cx={0}
          cy={0}
          r={r + 4.5}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={1.8}
          strokeDasharray="4 3"
          opacity={0.78}
        />
      )}

      {/* Outer machined bevel rim */}
      <circle
        cx={0}
        cy={0}
        r={r}
        fill={`url(#nb-screw-rim-${finish})`}
        stroke={blocked ? '#3f1d1d' : 'rgba(22, 14, 8, 0.55)'}
        strokeWidth={1}
      />

      {/* Rotating inner head & Phillips cross */}
      <g
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: lifted ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' : 'transform 210ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <circle cx={0} cy={0} r={r - 2.6} fill={`url(#nb-screw-${finish})`} />

        {/* Subtle lathe ring */}
        <circle
          cx={0}
          cy={0}
          r={r - 5.2}
          fill="none"
          stroke="rgba(255,255,255,0.26)"
          strokeWidth={0.8}
        />

        {/* Specular arc */}
        <path
          d={`M ${-r * 0.55} ${-r * 0.25} A ${r * 0.62} ${r * 0.62} 0 0 1 ${r * 0.22} ${-r * 0.58}`}
          fill="none"
          stroke="rgba(255,255,255,0.52)"
          strokeWidth={1.8}
          strokeLinecap="round"
        />

        {/* Recessed Phillips cross drive */}
        <g transform="rotate(14)">
          <rect
            x={-2.9}
            y={-10.2}
            width={5.8}
            height={20.4}
            rx={1.7}
            fill={slotColor}
          />
          <rect
            x={-10.2}
            y={-2.9}
            width={20.4}
            height={5.8}
            rx={1.7}
            fill={slotColor}
          />
          {/* Cross center bevel highlight */}
          <path
            d="M -2.2 -9.4 L 2.2 -9.4 M -9.4 -2.2 L -9.4 2.2"
            stroke={slotHighlight}
            strokeWidth={0.9}
            strokeLinecap="round"
          />
          <circle cx={0} cy={0} r={2.6} fill="rgba(0,0,0,0.28)" />
        </g>
      </g>

      {/* Soft dark tint if screw is pinned beneath a higher plank */}
      {blocked && (
        <circle
          cx={0}
          cy={0}
          r={r}
          fill="rgba(20, 12, 8, 0.26)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1}
        />
      )}
    </g>
  );
}

function PlankBody({
  plank,
  holesById,
  isTopLayer,
}: {
  plank: PlankDef;
  holesById: Map<string, HoleDef>;
  isTopLayer: boolean;
}) {
  const pal = WOOD_PALETTES[plank.wood];
  const hw = plank.width / 2;
  const hh = plank.height / 2;
  const isBevel = plank.shape === 'bevel';
  const bevelPath = isBevel ? getBevelPath(plank.width, plank.height, 9) : '';
  const rad = (-plank.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const localHoles = plank.holeIds
    .map((hid) => holesById.get(hid))
    .filter((h): h is HoleDef => Boolean(h))
    .map((h) => {
      const dx = h.x - plank.cx;
      const dy = h.y - plank.cy;
      return {
        id: h.id,
        lx: dx * cos - dy * sin,
        ly: dx * sin + dy * cos,
      };
    });

  return (
    <g filter={isTopLayer ? 'url(#nb-plank-shadow-high)' : 'url(#nb-plank-shadow)'}>
      {/* Extruded 3D bottom thickness edge */}
      <g transform="translate(0, 5.5)">
        {isBevel ? (
          <path d={bevelPath} fill={pal.edge} />
        ) : (
          <rect
            x={-hw}
            y={-hh}
            width={plank.width}
            height={plank.height}
            rx={Math.min(hh, 11)}
            fill={pal.edge}
          />
        )}
      </g>

      {/* Main plank face */}
      {isBevel ? (
        <>
          <path
            d={bevelPath}
            fill={`url(#nb-wood-${plank.wood})`}
            stroke={pal.edge}
            strokeWidth={1.1}
          />
          <path
            d={bevelPath}
            fill={`url(#nb-grain-${plank.wood})`}
            opacity={0.9}
          />
          <path
            d={getBevelPath(plank.width - 3, plank.height - 3, 8)}
            fill="none"
            stroke={pal.highlight}
            strokeOpacity={0.38}
            strokeWidth={1.1}
          />
        </>
      ) : (
        <>
          <rect
            x={-hw}
            y={-hh}
            width={plank.width}
            height={plank.height}
            rx={Math.min(hh, 11)}
            fill={`url(#nb-wood-${plank.wood})`}
            stroke={pal.edge}
            strokeWidth={1.1}
          />
          <rect
            x={-hw}
            y={-hh}
            width={plank.width}
            height={plank.height}
            rx={Math.min(hh, 11)}
            fill={`url(#nb-grain-${plank.wood})`}
            opacity={0.9}
          />
          {/* Top specular bevel */}
          <rect
            x={-hw + 2}
            y={-hh + 1.5}
            width={plank.width - 4}
            height={plank.height - 4}
            rx={Math.max(4, Math.min(hh, 11) - 2)}
            fill="none"
            stroke={pal.highlight}
            strokeOpacity={0.38}
            strokeWidth={1.1}
          />
        </>
      )}

      {/* Drilled plank holes with inner wood bore rim */}
      {localHoles.map((lh) => (
        <g key={lh.id} transform={`translate(${lh.lx}, ${lh.ly})`}>
          <circle r={HOLE_RADIUS + 2.2} fill={pal.highlight} opacity={0.35} />
          <circle r={HOLE_RADIUS + 0.6} fill={pal.bore} />
          <circle r={HOLE_RADIUS - 1.2} fill="url(#nb-hole-fill)" />
        </g>
      ))}
    </g>
  );
}

export function GameBoard({
  holes,
  remainingPlanks,
  screwHoleIds,
  selectedHoleId,
  hint,
  screwFinish,
  shakeHoleId,
  shakeNonce,
  fallingPlanks,
  floatingCoins,
  dustParticles,
  wobblePlankMap,
  flyingScrew,
  onSelectScrew,
  onMoveScrew,
  onInvalidMove,
  onDeselect,
}: GameBoardProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragState, setDragState] = useState<{
    holeId: string;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    moved: boolean;
  } | null>(null);
  const [animNow, setAnimNow] = useState(() => performance.now());
  const skipClickRef = useRef(false);

  const hasActiveAnim =
    Boolean(flyingScrew) ||
    Object.keys(wobblePlankMap).length > 0;

  useEffect(() => {
    if (!hasActiveAnim) return;
    let rafId = 0;
    const step = (now: number) => {
      setAnimNow(now);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hasActiveAnim]);

  const holesById = useMemo(
    () => new Map(holes.map((h) => [h.id, h])),
    [holes],
  );

  const sortedPlanks = useMemo(
    () => [...remainingPlanks].sort((a, b) => a.layer - b.layer),
    [remainingPlanks],
  );

  const maxLayer = useMemo(
    () => remainingPlanks.reduce((m, p) => Math.max(m, p.layer), 0),
    [remainingPlanks],
  );

  // Identify screws that are the final remaining pin on any active plank.
  const lastPinHoleIds = useMemo(() => {
    const s = new Set<string>();
    for (const p of remainingPlanks) {
      const pins = getPlankPinningHoles(p, screwHoleIds);
      if (pins.length === 1) s.add(pins[0]);
    }
    return s;
  }, [remainingPlanks, screwHoleIds]);

  const screenToBoard = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  }, []);

  const findClosestHole = useCallback(
    (x: number, y: number, maxRadius = HIT_RADIUS + 8): HoleDef | null => {
      let best: HoleDef | null = null;
      let bestDist = maxRadius;
      for (const h of holes) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = h;
        }
      }
      return best;
    },
    [holes],
  );

  const handleHoleTap = useCallback(
    (hole: HoleDef) => {
      const occupied = screwHoleIds.has(hole.id);
      const blocked = isHoleBlocked(hole, remainingPlanks);

      if (occupied) {
        if (blocked) {
          onInvalidMove(hole.id, 'blocked-screw');
          return;
        }
        if (selectedHoleId === hole.id) {
          onDeselect();
        } else {
          onSelectScrew(hole.id);
        }
        return;
      }

      // Empty hole tapped
      if (selectedHoleId) {
        if (blocked) {
          onInvalidMove(hole.id, 'blocked-hole');
          return;
        }
        onMoveScrew(selectedHoleId, hole.id);
      } else if (blocked) {
        onInvalidMove(hole.id, 'blocked-hole');
      }
    },
    [screwHoleIds, remainingPlanks, selectedHoleId, onInvalidMove, onDeselect, onSelectScrew, onMoveScrew],
  );

  const handleScrewPointerDown = (e: React.PointerEvent, hole: HoleDef) => {
    const blocked = isHoleBlocked(hole, remainingPlanks);
    if (blocked) return; // Let click handler show the blocked shake cleanly.
    const pos = screenToBoard(e.clientX, e.clientY);
    if (!pos) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setDragState({
      holeId: hole.id,
      startX: pos.x,
      startY: pos.y,
      curX: pos.x,
      curY: pos.y,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const pos = screenToBoard(e.clientX, e.clientY);
    if (!pos) return;
    const moved =
      dragState.moved ||
      Math.hypot(pos.x - dragState.startX, pos.y - dragState.startY) > 10;
    setDragState((prev) => (prev ? { ...prev, curX: pos.x, curY: pos.y, moved } : null));
  };

  const handlePointerUp = () => {
    if (!dragState) return;
    const ds = dragState;
    setDragState(null);

    skipClickRef.current = true;
    window.setTimeout(() => {
      skipClickRef.current = false;
    }, 120);

    if (!ds.moved) {
      const tapped = holesById.get(ds.holeId);
      if (tapped) handleHoleTap(tapped);
      return;
    }

    const target = findClosestHole(ds.curX, ds.curY, HIT_RADIUS + 14);
    if (!target || target.id === ds.holeId) {
      return;
    }
    if (screwHoleIds.has(target.id)) {
      onInvalidMove(target.id, isHoleBlocked(target, remainingPlanks) ? 'blocked-screw' : 'occupied');
      return;
    }
    if (isHoleBlocked(target, remainingPlanks)) {
      onInvalidMove(target.id, 'blocked-hole');
      return;
    }
    onMoveScrew(ds.holeId, target.id);
  };

  const flyProgress = flyingScrew
    ? Math.min(1, Math.max(0, (animNow - flyingScrew.startedAt) / flyingScrew.duration))
    : 0;
  const flyEase = 1 - Math.pow(1 - flyProgress, 3);

  const hintFromHole = hint ? holesById.get(hint.fromHoleId) : null;
  const hintToHole = hint ? holesById.get(hint.toHoleId) : null;

  return (
    <div className="pegboard-frame relative flex h-full w-full items-center justify-center rounded-2xl p-2 sm:p-2.5">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        className="h-full max-h-full w-full touch-none select-none overflow-visible rounded-xl"
        role="application"
        aria-label="Nuts and Bolts puzzle board"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDragState(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget && selectedHoleId) {
            onDeselect();
          }
        }}
      >
        <WoodDefs />

        {/* Pegboard backing surface */}
        <g
          onClick={() => {
            if (selectedHoleId) onDeselect();
          }}
        >
          <rect
            x={0}
            y={0}
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            rx={14}
            fill="url(#nb-board-base)"
          />
          <rect
            x={0}
            y={0}
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            rx={14}
            fill="url(#nb-board-grain)"
          />
          <rect
            x={0}
            y={0}
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            rx={14}
            fill="url(#nb-board-light)"
          />
          {/* Subtle inner carved recess border */}
          <rect
            x={7}
            y={7}
            width={BOARD_WIDTH - 14}
            height={BOARD_HEIGHT - 14}
            rx={10}
            fill="none"
            stroke="rgba(78, 52, 28, 0.25)"
            strokeWidth={1.5}
          />
          {/* Corner brass rivets */}
          {[
            [18, 18],
            [BOARD_WIDTH - 18, 18],
            [18, BOARD_HEIGHT - 18],
            [BOARD_WIDTH - 18, BOARD_HEIGHT - 18],
          ].map(([rx, ry], idx) => (
            <g key={idx} transform={`translate(${rx}, ${ry})`}>
              <circle r={5.5} fill="rgba(40,22,10,0.35)" cy={1} />
              <circle r={5} fill="url(#nb-rivet)" />
              <line x1={-2.5} y1={-1.5} x2={2.5} y2={1.5} stroke="rgba(68,42,10,0.55)" strokeWidth={1.1} />
            </g>
          ))}
        </g>

        {/* Backing pegboard holes (always drawn under planks) */}
        <g>
          {holes.map((hole) => {
            const occupied = screwHoleIds.has(hole.id);
            const blocked = isHoleBlocked(hole, remainingPlanks);
            const isHintTo = hint?.toHoleId === hole.id;
            const highlightEmpty = Boolean(selectedHoleId) && !occupied && !blocked;
            return (
              <g key={hole.id} transform={`translate(${hole.x}, ${hole.y})`}>
                <circle r={HOLE_RADIUS + 2.5} fill="rgba(255, 240, 210, 0.35)" />
                <circle
                  r={HOLE_RADIUS}
                  fill={hole.isExtra ? 'url(#nb-hole-extra)' : 'url(#nb-hole-fill)'}
                />
                {highlightEmpty && (
                  <circle
                    r={HOLE_RADIUS + 4}
                    fill="rgba(16, 185, 129, 0.16)"
                    stroke="#10b981"
                    strokeWidth={2.2}
                    strokeDasharray="4 3"
                  />
                )}
                {isHintTo && (
                  <circle
                    r={HOLE_RADIUS + 6.5}
                    fill="rgba(251, 191, 36, 0.18)"
                    stroke="#fbbf24"
                    strokeWidth={3}
                    filter="url(#nb-glow-gold)"
                    className="animate-nb-pulse-ring"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Remaining overlapping wooden planks sorted bottom -> top */}
        <g>
          {sortedPlanks.map((plank) => {
            const wobble = wobblePlankMap[plank.id];
            let wobbleAngle = 0;
            let pivotX = plank.cx;
            let pivotY = plank.cy;
            if (wobble) {
              const elapsed = (animNow - wobble.startedAt) / 1000;
              if (elapsed < 0.72) {
                wobbleAngle = Math.sin(elapsed * 22) * Math.exp(-elapsed * 5.2) * 3.8 * wobble.dir;
                pivotX = wobble.pivotX;
                pivotY = wobble.pivotY;
              }
            }
            return (
              <g
                key={plank.id}
                transform={
                  wobbleAngle !== 0
                    ? `rotate(${wobbleAngle}, ${pivotX}, ${pivotY})`
                    : undefined
                }
              >
                <g transform={`translate(${plank.cx}, ${plank.cy}) rotate(${plank.angle})`}>
                  <PlankBody
                    plank={plank}
                    holesById={holesById}
                    isTopLayer={plank.layer === maxLayer && maxLayer > 0}
                  />
                </g>
              </g>
            );
          })}
        </g>

        {/* Empty-hole interactive overlays rendered ABOVE planks owned by that hole
            (so you can tap an empty drilled hole inside an unblocked plank too!) */}
        <g>
          {holes.map((hole) => {
            const occupied = screwHoleIds.has(hole.id);
            if (occupied) return null;
            const blocked = isHoleBlocked(hole, remainingPlanks);
            const isHintTo = hint?.toHoleId === hole.id;
            const highlightEmpty = Boolean(selectedHoleId) && !blocked;
            const isShaking = shakeHoleId === hole.id;
            return (
              <g
                key={`empty-${hole.id}-${isShaking ? shakeNonce : 0}`}
                transform={`translate(${hole.x}, ${hole.y})`}
                className={blocked ? 'cursor-not-allowed' : selectedHoleId ? 'cursor-pointer' : 'cursor-default'}
                onClick={(e) => {
                  e.stopPropagation();
                  if (skipClickRef.current) return;
                  handleHoleTap(hole);
                }}
              >
                <g className={isShaking ? 'animate-nb-shake' : undefined}>
                  {highlightEmpty && (
                    <circle
                      r={HOLE_RADIUS + 4}
                      fill="rgba(16, 185, 129, 0.2)"
                      stroke="#10b981"
                      strokeWidth={2.4}
                      strokeDasharray="4 3"
                    />
                  )}
                  {isHintTo && (
                    <circle
                      r={HOLE_RADIUS + 6.5}
                      fill="rgba(251, 191, 36, 0.22)"
                      stroke="#fbbf24"
                      strokeWidth={3}
                      filter="url(#nb-glow-gold)"
                      className="animate-nb-pulse-ring"
                    />
                  )}
                </g>
                {/* Generous touch target */}
                <circle r={HIT_RADIUS} fill="transparent" />
              </g>
            );
          })}
        </g>

        {/* Seated screws (above all planks they own) */}
        <g>
          {holes.map((hole) => {
            if (!screwHoleIds.has(hole.id)) return null;
            if (flyingScrew && flyingScrew.toHoleId === hole.id && flyProgress < 1) {
              return null;
            }
            const isDraggingThis = dragState?.holeId === hole.id && dragState.moved;
            if (isDraggingThis) return null;

            const blocked = isHoleBlocked(hole, remainingPlanks);
            const selected = selectedHoleId === hole.id;
            const hinted = hint?.fromHoleId === hole.id;
            const lastPin = lastPinHoleIds.has(hole.id);
            const isShaking = shakeHoleId === hole.id;

            return (
              <g
                key={`screw-${hole.id}-${isShaking ? shakeNonce : 0}`}
                transform={`translate(${hole.x}, ${hole.y})`}
                className={blocked ? 'cursor-not-allowed' : 'cursor-pointer'}
                onPointerDown={(e) => handleScrewPointerDown(e, hole)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (skipClickRef.current) return;
                  handleHoleTap(hole);
                }}
              >
                <g className={isShaking ? 'animate-nb-shake' : undefined}>
                  <ScrewGraphic
                    finish={screwFinish}
                    rotation={selected ? 140 : 0}
                    lifted={selected}
                    blocked={blocked}
                    selected={selected}
                    hinted={hinted}
                    lastPin={lastPin}
                  />
                </g>
                {/* Accessible >=48px touch target */}
                <circle r={HIT_RADIUS} fill="transparent" />
              </g>
            );
          })}
        </g>

        {/* Falling detached planks (rAF physics) */}
        <g className="pointer-events-none">
          {fallingPlanks.map((fp) => (
            <g
              key={`fall-${fp.plank.id}-${fp.startedAt}`}
              transform={`translate(${fp.x}, ${fp.y}) rotate(${fp.angle})`}
              opacity={fp.opacity}
            >
              <PlankBody
                plank={fp.plank}
                holesById={holesById}
                isTopLayer
              />
            </g>
          ))}
        </g>

        {/* Hint curved dashed directional arrow */}
        {hintFromHole && hintToHole && (
          <g className="pointer-events-none">
            {(() => {
              const mx = (hintFromHole.x + hintToHole.x) / 2;
              const my = (hintFromHole.y + hintToHole.y) / 2 - 28;
              return (
                <>
                  <path
                    d={`M ${hintFromHole.x} ${hintFromHole.y} Q ${mx} ${my} ${hintToHole.x} ${hintToHole.y}`}
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeDasharray="7 6"
                    filter="url(#nb-glow-gold)"
                    opacity={0.95}
                  />
                  <circle cx={hintToHole.x} cy={hintToHole.y} r={5} fill="#fde047" />
                </>
              );
            })()}
          </g>
        )}

        {/* Flying screw arc animation */}
        {flyingScrew && flyProgress < 1 && (
          <g
            className="pointer-events-none"
            transform={`translate(${
              flyingScrew.fromX + (flyingScrew.toX - flyingScrew.fromX) * flyEase
            }, ${
              flyingScrew.fromY +
              (flyingScrew.toY - flyingScrew.fromY) * flyEase -
              Math.sin(flyProgress * Math.PI) * 34
            })`}
          >
            <ScrewGraphic
              finish={screwFinish}
              rotation={flyProgress * 420}
              lifted={flyProgress < 0.88}
            />
          </g>
        )}

        {/* Active pointer drag screw */}
        {dragState?.moved && (
          <g
            className="pointer-events-none"
            transform={`translate(${dragState.curX}, ${dragState.curY})`}
          >
            <ScrewGraphic finish={screwFinish} rotation={165} lifted selected />
          </g>
        )}

        {/* Sawdust & sparkle particles */}
        <g className="pointer-events-none">
          {dustParticles.map((p) => (
            <circle
              key={p.id}
              cx={p.x}
              cy={p.y}
              r={p.size}
              fill={p.color}
              opacity={p.alpha}
            />
          ))}
        </g>

        {/* Floating coin reward popups */}
        <g className="pointer-events-none">
          {floatingCoins.map((fc) => (
            <g key={fc.id} transform={`translate(${fc.x}, ${fc.y})`}>
              <g className="animate-nb-float-up">
                <rect
                  x={-26}
                  y={-13}
                  width={52}
                  height={24}
                  rx={12}
                  fill="rgba(34, 22, 12, 0.86)"
                  stroke="#fbbf24"
                  strokeWidth={1.4}
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="#fde047"
                >
                  +{fc.amount}
                </text>
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
