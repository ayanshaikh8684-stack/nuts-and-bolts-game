import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Gift,
  Grid3X3,
  Lightbulb,
  PlusCircle,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { FlyingScrewAnim, GameBoard } from './components/GameBoard';
import { DailyBonusModal, LevelSelectModal, WinModal } from './components/Modals';
import {
  findBestExtraHolePosition,
  getPlankPinningHoles,
} from './game/geometry';
import { LEVELS } from './game/levels';
import { getBestHint } from './game/solver';
import { sound } from './game/sound';
import {
  canClaimDailyBonus,
  getDailyRewardForStreak,
  getNextDailyStreak,
  getTodayKey,
  loadSaveData,
  persistSaveData,
} from './game/storage';
import {
  BOARD_HEIGHT,
  COINS_PER_PLANK,
  COSTS,
  DustParticle,
  FallingPlankState,
  FloatingCoin,
  HintMove,
  HoleDef,
  MAX_EXTRA_HOLES,
  PlankDef,
  SaveData,
  UndoEntry,
  WinSummary,
} from './game/types';

function computeStars(moves: number, parMoves: number): number {
  if (moves <= parMoves) return 3;
  if (moves <= parMoves + 4) return 2;
  return 1;
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    sound.setMuted(loaded.muted);
    return loaded;
  });

  const levelIndex = Math.min(Math.max(0, save.currentLevel - 1), LEVELS.length - 1);
  const level = LEVELS[levelIndex];

  const [extraHoles, setExtraHoles] = useState<HoleDef[]>([]);
  const [remainingPlankIds, setRemainingPlankIds] = useState<string[]>(() =>
    level.planks.map((p) => p.id),
  );
  const [screwHoleIds, setScrewHoleIds] = useState<string[]>(() => [...level.initialScrews]);
  const [selectedHoleId, setSelectedHoleId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [plankCoinsEarned, setPlankCoinsEarned] = useState(0);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [hint, setHint] = useState<HintMove | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'warn' | 'good' } | null>(null);
  const [shakeHoleId, setShakeHoleId] = useState<string | null>(null);
  const [shakeNonce, setShakeNonce] = useState(0);

  const [fallingPlanks, setFallingPlanks] = useState<FallingPlankState[]>([]);
  const [floatingCoins, setFloatingCoins] = useState<FloatingCoin[]>([]);
  const [dustParticles, setDustParticles] = useState<DustParticle[]>([]);
  const [wobblePlankMap, setWobblePlankMap] = useState<
    Record<string, { pivotX: number; pivotY: number; dir: number; startedAt: number }>
  >({});
  const [flyingScrew, setFlyingScrew] = useState<FlyingScrewAnim | null>(null);

  const [winSummary, setWinSummary] = useState<WinSummary | null>(null);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [showDailyBonus, setShowDailyBonus] = useState(false);
  const [justClaimedDaily, setJustClaimedDaily] = useState<number | null>(null);
  const [confettiActive, setConfettiActive] = useState(false);

  const idCounterRef = useRef(1);
  const msgTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const flyTimerRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);

  // Persist save changes to localStorage
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  const allHoles = useMemo(
    () => [...level.holes, ...extraHoles],
    [level.holes, extraHoles],
  );

  const remainingPlanks = useMemo(() => {
    const active = new Set(remainingPlankIds);
    return level.planks.filter((p) => active.has(p.id));
  }, [level.planks, remainingPlankIds]);

  const screwSet = useMemo(() => new Set(screwHoleIds), [screwHoleIds]);

  const showNotice = useCallback(
    (text: string, tone: 'info' | 'warn' | 'good' = 'info', durationMs = 2000) => {
      if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
      setMessage({ text, tone });
      msgTimerRef.current = window.setTimeout(() => {
        setMessage(null);
      }, durationMs);
    },
    [],
  );

  const spawnDust = useCallback(
    (x: number, y: number, count: number, colors: string[]) => {
      const now = performance.now();
      const created: DustParticle[] = [];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 42 + Math.random() * 115;
        created.push({
          id: idCounterRef.current++,
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 1.8 + Math.random() * 3.2,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.92,
          life: now,
          maxLife: 420 + Math.random() * 260,
        });
      }
      setDustParticles((prev) => [...prev, ...created]);
    },
    [],
  );

  const spawnFloatingCoin = useCallback((x: number, y: number, amount: number) => {
    const id = idCounterRef.current++;
    setFloatingCoins((prev) => [...prev, { id, x, y, amount }]);
    window.setTimeout(() => {
      setFloatingCoins((prev) => prev.filter((c) => c.id !== id));
    }, 980);
  }, []);

  // Single rAF loop for falling planks & sawdust particles
  const hasDynamicPhysics = fallingPlanks.length > 0 || dustParticles.length > 0;
  useEffect(() => {
    if (!hasDynamicPhysics) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;

      setFallingPlanks((prev) => {
        if (prev.length === 0) return prev;
        const next: FallingPlankState[] = [];
        for (const fp of prev) {
          const vy = fp.vy + 1320 * dt;
          const x = fp.x + fp.vx * dt;
          const y = fp.y + vy * dt;
          const angle = fp.angle + fp.vAngle * dt;
          const elapsed = (now - fp.startedAt) / 1000;
          const opacity = y > BOARD_HEIGHT + 20 ? Math.max(0, 1 - (y - (BOARD_HEIGHT + 20)) / 140) : 1;
          if (opacity > 0.02 && elapsed < 2.2) {
            next.push({ ...fp, x, y, vy, angle, opacity });
          }
        }
        return next;
      });

      setDustParticles((prev) => {
        if (prev.length === 0) return prev;
        const next: DustParticle[] = [];
        for (const p of prev) {
          const age = now - p.life;
          if (age >= p.maxLife) continue;
          const t = age / p.maxLife;
          next.push({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            vy: p.vy + 220 * dt,
            alpha: (1 - t) * 0.9,
          });
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasDynamicPhysics]);

  const clearTimers = useCallback(() => {
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    };
  }, [clearTimers]);

  const loadLevelState = useCallback(
    (levelId: number) => {
      clearTimers();
      const target = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      setExtraHoles([]);
      setRemainingPlankIds(target.planks.map((p) => p.id));
      setScrewHoleIds([...target.initialScrews]);
      setSelectedHoleId(null);
      setMoves(0);
      setPlankCoinsEarned(0);
      setUndoStack([]);
      setHint(null);
      setMessage(null);
      setShakeHoleId(null);
      setFallingPlanks([]);
      setFloatingCoins([]);
      setDustParticles([]);
      setWobblePlankMap({});
      setFlyingScrew(null);
      setWinSummary(null);
      setConfettiActive(false);
    },
    [clearTimers],
  );

  const handleSelectLevel = useCallback(
    (levelId: number) => {
      sound.playClick();
      setSave((prev) => ({ ...prev, currentLevel: levelId }));
      loadLevelState(levelId);
    },
    [loadLevelState],
  );

  const handleRestart = useCallback(() => {
    sound.playClick();
    loadLevelState(level.id);
    showNotice(`Level ${level.id} reset`, 'info', 1400);
  }, [level.id, loadLevelState, showNotice]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const muted = !prev.muted;
      sound.setMuted(muted);
      if (!muted) sound.playClick();
      return { ...prev, muted };
    });
  }, []);

  const handleSelectScrew = useCallback((holeId: string) => {
    sound.playUnscrew();
    setSelectedHoleId(holeId);
  }, []);

  const handleDeselect = useCallback(() => {
    if (!selectedHoleId) return;
    sound.playClick();
    setSelectedHoleId(null);
  }, [selectedHoleId]);

  const handleInvalidMove = useCallback(
    (holeId: string, reason: 'blocked-screw' | 'blocked-hole' | 'occupied') => {
      sound.playInvalid();
      setShakeHoleId(holeId);
      setShakeNonce((n) => n + 1);
      if (reason === 'blocked-screw') {
        showNotice('Screw blocked by a plank above', 'warn', 2100);
      } else if (reason === 'blocked-hole') {
        showNotice('Hole blocked by a plank above', 'warn', 2100);
      } else {
        showNotice('Hole is occupied', 'warn', 1900);
      }
    },
    [showNotice],
  );

  const handleMoveScrew = useCallback(
    (fromHoleId: string, toHoleId: string) => {
      if (winSummary) return;

      const byId = new Map(allHoles.map((h) => [h.id, h]));
      const fromHole = byId.get(fromHoleId);
      const toHole = byId.get(toHoleId);
      if (!fromHole || !toHole) return;

      // Save undo snapshot
      setUndoStack((prev) => [
        ...prev,
        {
          screwHoleIds: [...screwHoleIds],
          remainingPlankIds: [...remainingPlankIds],
          moves,
        },
      ]);

      // Clear hint & selection
      setHint(null);
      setSelectedHoleId(null);
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);

      // Animate screw flying from source hole to destination hole
      setFlyingScrew({
        fromX: fromHole.x,
        fromY: fromHole.y,
        toX: toHole.x,
        toY: toHole.y,
        toHoleId,
        startedAt: performance.now(),
        duration: 215,
      });
      if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
      flyTimerRef.current = window.setTimeout(() => {
        setFlyingScrew(null);
      }, 240);

      sound.playScrewIn();
      spawnDust(toHole.x, toHole.y, 7, ['#e5d3b3', '#cbb089', '#fde68a']);

      const nextScrewsArr = screwHoleIds.filter((id) => id !== fromHoleId);
      nextScrewsArr.push(toHoleId);
      const nextScrewSet = new Set(nextScrewsArr);
      const nextMoves = moves + 1;

      setScrewHoleIds(nextScrewsArr);
      setMoves(nextMoves);

      // Determine which planks fall & which drop down to 1 remaining pin (wobble!)
      const activeSet = new Set(remainingPlankIds);
      const fallen: PlankDef[] = [];
      const stillRemaining: string[] = [];
      const now = performance.now();
      const newWobbles: Record<string, { pivotX: number; pivotY: number; dir: number; startedAt: number }> = {};

      for (const p of level.planks) {
        if (!activeSet.has(p.id)) continue;
        const prevPins = getPlankPinningHoles(p, screwSet);
        const nextPins = getPlankPinningHoles(p, nextScrewSet);
        if (nextPins.length === 0) {
          fallen.push(p);
        } else {
          stillRemaining.push(p.id);
          if (nextPins.length === 1 && prevPins.length > nextPins.length) {
            const pivot = byId.get(nextPins[0]);
            if (pivot) {
              const dir = fromHole.x >= pivot.x ? 1 : -1;
              newWobbles[p.id] = { pivotX: pivot.x, pivotY: pivot.y, dir, startedAt: now };
            }
          }
        }
      }

      if (Object.keys(newWobbles).length > 0) {
        setWobblePlankMap((prev) => ({ ...prev, ...newWobbles }));
        window.setTimeout(() => {
          setWobblePlankMap((prev) => {
            const copy = { ...prev };
            for (const k of Object.keys(newWobbles)) delete copy[k];
            return copy;
          });
        }, 760);
      }

      if (fallen.length > 0) {
        setRemainingPlankIds(stillRemaining);
        sound.playWoodFall();

        const bonusCoins = fallen.length * COINS_PER_PLANK;
        setPlankCoinsEarned((c) => c + bonusCoins);
        setSave((prev) => ({ ...prev, coins: prev.coins + bonusCoins }));

        const newFalling: FallingPlankState[] = fallen.map((p, idx) => {
          const offset = fromHole.x - p.cx;
          const dir = offset === 0 ? (idx % 2 === 0 ? 1 : -1) : Math.sign(offset);
          spawnDust(p.cx, p.cy, 12, ['#d8b98a', '#b68955', '#f3dfb6']);
          spawnFloatingCoin(p.cx, Math.max(54, p.cy - 18), COINS_PER_PLANK);
          return {
            plank: p,
            x: p.cx,
            y: p.cy,
            vx: dir * (34 + Math.random() * 44),
            vy: -75 - Math.random() * 40,
            angle: p.angle,
            vAngle: dir * (95 + Math.random() * 75),
            opacity: 1,
            startedAt: now,
          };
        });

        setFallingPlanks((prev) => [...prev, ...newFalling]);

        if (fallen.length === 1 && stillRemaining.length > 0) {
          showNotice(`Plank freed! +${bonusCoins} coins`, 'good', 1700);
        } else if (stillRemaining.length > 0) {
          showNotice(`${fallen.length} planks freed! +${bonusCoins} coins`, 'good', 1800);
        }
      }

      // Check win condition
      if (stillRemaining.length === 0) {
        const totalPlankCoins = plankCoinsEarned + fallen.length * COINS_PER_PLANK;
        const stars = computeStars(nextMoves, level.parMoves);
        const existing = save.levels[level.id];
        const isFirstClear = !existing?.completed;
        const clearBonus = isFirstClear ? 20 + stars * 10 : 10;
        const bestStars = Math.max(stars, existing?.bestStars ?? 0);
        const bestMoves = existing?.bestMoves ? Math.min(existing.bestMoves, nextMoves) : nextMoves;
        const isNewBest = !existing || stars > existing.bestStars || nextMoves < existing.bestMoves;

        setSave((prev) => ({
          ...prev,
          coins: prev.coins + clearBonus,
          unlockedLevel: Math.min(LEVELS.length, Math.max(prev.unlockedLevel, level.id + 1)),
          levels: {
            ...prev.levels,
            [level.id]: {
              completed: true,
              bestStars,
              bestMoves,
            },
          },
        }));

        winTimerRef.current = window.setTimeout(() => {
          sound.playWin();
          sound.playCoin();
          setConfettiActive(true);
          setWinSummary({
            levelId: level.id,
            levelName: level.name,
            moves: nextMoves,
            parMoves: level.parMoves,
            stars,
            bestStars,
            isNewBest,
            isFirstClear,
            plankCoins: totalPlankCoins,
            clearBonus,
            totalEarned: totalPlankCoins + clearBonus,
          });
        }, 560);
      }
    },
    [
      allHoles,
      level,
      moves,
      plankCoinsEarned,
      remainingPlankIds,
      save.levels,
      screwHoleIds,
      screwSet,
      showNotice,
      spawnDust,
      spawnFloatingCoin,
      winSummary,
    ],
  );

  const handleUndo = useCallback(() => {
    if (winSummary || remainingPlanks.length === 0) return;
    if (undoStack.length === 0) {
      sound.playInvalid();
      showNotice('Nothing to undo', 'info', 1400);
      return;
    }
    if (save.coins < COSTS.UNDO) {
      sound.playInvalid();
      showNotice(`Need ${COSTS.UNDO} coins for Undo`, 'warn', 1800);
      return;
    }
    const last = undoStack[undoStack.length - 1];
    sound.playClick();
    setSave((prev) => ({ ...prev, coins: prev.coins - COSTS.UNDO }));
    setUndoStack((prev) => prev.slice(0, -1));
    setScrewHoleIds(last.screwHoleIds);
    setRemainingPlankIds(last.remainingPlankIds);
    setMoves(last.moves);
    setSelectedHoleId(null);
    setHint(null);
    setFallingPlanks([]);
    setFlyingScrew(null);
    showNotice('Move undone', 'info', 1300);
  }, [remainingPlanks.length, save.coins, showNotice, undoStack, winSummary]);

  const handleHint = useCallback(() => {
    if (winSummary || remainingPlanks.length === 0) return;
    if (save.coins < COSTS.HINT) {
      sound.playInvalid();
      showNotice(`Need ${COSTS.HINT} coins for a Hint`, 'warn', 1900);
      return;
    }
    const best = getBestHint(allHoles, remainingPlanks, screwHoleIds);
    if (!best) {
      sound.playInvalid();
      showNotice('Try + Hole or Restart to clear this layout', 'warn', 2400);
      return;
    }
    sound.playCoin();
    setSave((prev) => ({ ...prev, coins: prev.coins - COSTS.HINT }));
    setSelectedHoleId(null);
    setHint(best);
    showNotice('Follow the golden arrow', 'good', 2600);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => {
      setHint(null);
    }, 4500);
  }, [allHoles, remainingPlanks, save.coins, screwHoleIds, showNotice, winSummary]);

  const handleExtraHole = useCallback(() => {
    if (winSummary || remainingPlanks.length === 0) return;
    if (extraHoles.length >= MAX_EXTRA_HOLES) {
      sound.playInvalid();
      showNotice(`Max ${MAX_EXTRA_HOLES} extra holes per level`, 'warn', 1900);
      return;
    }
    if (save.coins < COSTS.EXTRA_HOLE) {
      sound.playInvalid();
      showNotice(`Need ${COSTS.EXTRA_HOLE} coins for + Hole`, 'warn', 1900);
      return;
    }
    const pos = findBestExtraHolePosition(allHoles, remainingPlanks);
    const newHole: HoleDef = {
      id: `extra_${extraHoles.length + 1}`,
      x: pos.x,
      y: pos.y,
      isExtra: true,
    };
    sound.playDrill();
    spawnDust(pos.x, pos.y, 16, ['#e8d1a7', '#c79f68', '#9c7140']);
    setSave((prev) => ({ ...prev, coins: prev.coins - COSTS.EXTRA_HOLE }));
    setExtraHoles((prev) => [...prev, newHole]);
    setHint(null);
    showNotice('Drilled an extra empty hole!', 'good', 1800);
  }, [allHoles, extraHoles.length, remainingPlanks, save.coins, showNotice, spawnDust, winSummary]);

  // Daily bonus logic
  const dailyReady = canClaimDailyBonus(save);
  const dailyStreakNumber = getNextDailyStreak(save);
  const dailyRewardAmount = getDailyRewardForStreak(dailyStreakNumber);

  const handleClaimDaily = useCallback(() => {
    if (!canClaimDailyBonus(save)) return;
    const today = getTodayKey();
    const nextStreak = getNextDailyStreak(save);
    const reward = getDailyRewardForStreak(nextStreak);
    sound.playCoin();
    sound.playWin();
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + reward,
      daily: {
        lastClaimDate: today,
        streak: nextStreak,
      },
    }));
    setJustClaimedDaily(reward);
    showNotice(`Daily bonus claimed! +${reward} coins`, 'good', 2400);
  }, [save, showNotice]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLevelSelect || showDailyBonus) {
        if (e.key === 'Escape') {
          setShowLevelSelect(false);
          setShowDailyBonus(false);
        }
        return;
      }
      if (e.key === 'Escape') {
        setSelectedHoleId(null);
      } else if (e.key.toLowerCase() === 'r') {
        handleRestart();
      } else if (e.key.toLowerCase() === 'z') {
        handleUndo();
      } else if (e.key.toLowerCase() === 'h') {
        handleHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHint, handleRestart, handleUndo, showDailyBonus, showLevelSelect]);

  const planksCleared = level.planks.length - remainingPlanks.length;
  const hasNextLevel = level.id < LEVELS.length;

  return (
    <div className="workshop-backdrop flex h-dvh w-full flex-col overflow-hidden text-amber-50">
      <ConfettiCanvas active={confettiActive} />

      {/* Top Header */}
      <header className="mx-auto flex w-full max-w-[600px] shrink-0 items-center justify-between gap-2 px-3 pt-2.5 pb-1.5 sm:px-4 sm:pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-lg font-extrabold tracking-tight text-amber-50 sm:text-xl whitespace-nowrap">
            Nuts and Bolts
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Coin Balance */}
          <div
            className="flex h-9 items-center gap-1.5 rounded-xl bg-black/38 px-2.5 text-sm font-bold text-amber-300 ring-1 ring-amber-300/25 tabular-nums whitespace-nowrap"
            aria-label={`Coins: ${save.coins}`}
          >
            <Coins size={15} className="shrink-0 text-amber-400" />
            <span>{save.coins}</span>
          </div>

          {/* Daily Bonus */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setJustClaimedDaily(null);
              setShowDailyBonus(true);
            }}
            aria-label="Open Daily Bonus"
            className={`glossy-btn relative flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap ${
              dailyReady
                ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-stone-950'
                : 'bg-gradient-to-b from-[#5d4635] to-[#3f2f23] text-amber-100'
            }`}
          >
            <Gift size={15} className="shrink-0" />
            <span className="hidden sm:inline">Daily Bonus</span>
            {dailyReady && (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-rose-600 ring-1 ring-white"
              />
            )}
          </button>

          {/* Mute Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={save.muted ? 'Unmute sound' : 'Mute sound'}
            className="glossy-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#5d4635] to-[#3f2f23] text-amber-100"
          >
            {save.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        </div>
      </header>

      {/* Non-blocking Daily Bonus Ready Banner */}
      {dailyReady && !showDailyBonus && !showLevelSelect && !winSummary && (
        <div className="mx-auto w-full max-w-[600px] shrink-0 px-3 pb-1 sm:px-4">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setJustClaimedDaily(null);
              setShowDailyBonus(true);
            }}
            className="glossy-btn flex w-full items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-amber-500/95 via-amber-400/95 to-amber-500/95 px-3.5 py-1.5 text-left text-xs font-bold text-stone-950"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Gift size={14} className="shrink-0" />
              Daily Bonus Ready · Day {dailyStreakNumber} streak
            </span>
            <span className="shrink-0 underline decoration-stone-950/50 underline-offset-2 tabular-nums">
              Claim +{dailyRewardAmount}
            </span>
          </button>
        </div>
      )}

      {/* Level Meta Bar (Unboxed Clean Metadata) */}
      <div className="mx-auto flex w-full max-w-[600px] shrink-0 items-center justify-between gap-2 px-3 py-1 sm:px-4">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setShowLevelSelect(true);
          }}
          className="glossy-btn flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#594332] to-[#3e2e22] px-2.5 text-xs font-bold text-amber-50 whitespace-nowrap"
        >
          <Grid3X3 size={13} className="text-amber-300" />
          <span className="tabular-nums">Level {level.id}</span>
          <span className="hidden text-amber-200/70 sm:inline">· {level.name}</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-100/85 tabular-nums whitespace-nowrap">
          <span>Moves {moves}</span>
          <span aria-hidden="true" className="text-amber-200/40">·</span>
          <span>Planks {planksCleared}/{level.planks.length}</span>
          <span aria-hidden="true" className="hidden text-amber-200/40 sm:inline">·</span>
          <span className="hidden text-amber-200/75 sm:inline">Par {level.parMoves}</span>
        </div>
      </div>

      {/* Main Workshop Board Stage */}
      <main className="mx-auto flex min-h-0 w-full max-w-[540px] flex-1 flex-col items-center justify-center px-3 py-1 sm:px-4">
        <div className="relative flex aspect-[360/440] h-full max-h-full w-auto max-w-full items-center justify-center">
          <GameBoard
            holes={allHoles}
            remainingPlanks={remainingPlanks}
            screwHoleIds={screwSet}
            selectedHoleId={selectedHoleId}
            hint={hint}
            screwFinish={level.screwFinish ?? 'steel'}
            shakeHoleId={shakeHoleId}
            shakeNonce={shakeNonce}
            fallingPlanks={fallingPlanks}
            floatingCoins={floatingCoins}
            dustParticles={dustParticles}
            wobblePlankMap={wobblePlankMap}
            flyingScrew={flyingScrew}
            onSelectScrew={handleSelectScrew}
            onMoveScrew={handleMoveScrew}
            onInvalidMove={handleInvalidMove}
            onDeselect={handleDeselect}
          />
        </div>
      </main>

      {/* Instructions / Live Feedback Strip */}
      <div className="mx-auto flex h-7 w-full max-w-[600px] shrink-0 items-center justify-center px-3">
        {message ? (
          <p
            key={message.text}
            role="status"
            className={`animate-nb-toast truncate text-center text-xs font-bold sm:text-sm ${
              message.tone === 'warn'
                ? 'text-rose-300'
                : message.tone === 'good'
                  ? 'text-emerald-300'
                  : 'text-amber-100/90'
            }`}
          >
            {message.text}
          </p>
        ) : (
          <p className="truncate text-center text-xs font-medium text-amber-200/80 sm:text-[13px]">
            {selectedHoleId
              ? 'Now tap a highlighted empty hole'
              : 'Tap a screw, then tap an empty hole'}
          </p>
        )}
      </div>

      {/* Bottom Glossy Action Toolbar */}
      <footer className="mx-auto w-full max-w-[600px] shrink-0 px-3 pt-1 pb-3 sm:px-4 sm:pb-4">
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0 || Boolean(winSummary)}
            className="glossy-btn flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#6a503a] to-[#463324] px-1 text-amber-50 sm:h-13"
          >
            <span className="flex items-center gap-1 text-xs font-bold whitespace-nowrap sm:text-[13px]">
              <Undo2 size={14} />
              Undo
            </span>
            <span className="mt-0.5 flex items-center gap-0.5 text-[10px] font-semibold text-amber-300/90 tabular-nums">
              <Coins size={10} />
              {COSTS.UNDO}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="glossy-btn flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#6a503a] to-[#463324] px-1 text-amber-50 sm:h-13"
          >
            <span className="flex items-center gap-1 text-xs font-bold whitespace-nowrap sm:text-[13px]">
              <RotateCcw size={14} />
              Restart
            </span>
            <span className="mt-0.5 text-[10px] font-semibold text-amber-200/75">
              Free
            </span>
          </button>

          <button
            type="button"
            onClick={handleHint}
            disabled={Boolean(winSummary) || remainingPlanks.length === 0}
            className="glossy-btn flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-amber-500 to-amber-700 px-1 text-stone-950 sm:h-13"
          >
            <span className="flex items-center gap-1 text-xs font-extrabold whitespace-nowrap sm:text-[13px]">
              <Lightbulb size={14} />
              Hint
            </span>
            <span className="mt-0.5 flex items-center gap-0.5 text-[10px] font-bold text-stone-900/85 tabular-nums">
              <Coins size={10} />
              {COSTS.HINT}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExtraHole}
            disabled={Boolean(winSummary) || extraHoles.length >= MAX_EXTRA_HOLES}
            className="glossy-btn flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 px-1 text-white sm:h-13"
          >
            <span className="flex items-center gap-1 text-xs font-bold whitespace-nowrap sm:text-[13px]">
              <PlusCircle size={14} />
              + Hole
            </span>
            <span className="mt-0.5 flex items-center gap-0.5 text-[10px] font-semibold text-emerald-100 tabular-nums">
              {extraHoles.length >= MAX_EXTRA_HOLES ? (
                'Max'
              ) : (
                <>
                  <Coins size={10} />
                  {COSTS.EXTRA_HOLE}
                </>
              )}
            </span>
          </button>
        </div>
      </footer>

      {/* Modals */}
      <LevelSelectModal
        open={showLevelSelect}
        onClose={() => setShowLevelSelect(false)}
        currentLevel={level.id}
        unlockedLevel={save.unlockedLevel}
        levelsProgress={save.levels}
        onSelectLevel={handleSelectLevel}
      />

      <WinModal
        summary={winSummary}
        hasNextLevel={hasNextLevel}
        onNextLevel={() => {
          sound.playClick();
          const nextId = Math.min(LEVELS.length, level.id + 1);
          setSave((prev) => ({ ...prev, currentLevel: nextId }));
          loadLevelState(nextId);
        }}
        onReplay={() => {
          sound.playClick();
          loadLevelState(level.id);
        }}
        onOpenLevels={() => {
          sound.playClick();
          setWinSummary(null);
          setConfettiActive(false);
          setShowLevelSelect(true);
        }}
      />

      <DailyBonusModal
        open={showDailyBonus}
        onClose={() => setShowDailyBonus(false)}
        canClaim={dailyReady}
        currentStreak={dailyStreakNumber}
        nextReward={dailyRewardAmount}
        justClaimedAmount={justClaimedDaily}
        onClaim={handleClaimDaily}
      />
    </div>
  );
}
