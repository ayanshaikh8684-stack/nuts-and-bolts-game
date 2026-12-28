import { Check, Coins, Flame, Gift, Grid3X3, Lock, Play, RotateCcw, Star, Trophy, X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { DAILY_STREAK_REWARDS, LevelProgress, WinSummary } from '../game/types';

function StarRow({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          size={size}
          className={
            n <= count
              ? 'fill-amber-400 text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
              : 'fill-stone-800/70 text-stone-600/80'
          }
        />
      ))}
    </div>
  );
}

interface LevelSelectModalProps {
  open: boolean;
  onClose: () => void;
  currentLevel: number;
  unlockedLevel: number;
  levelsProgress: Record<number, LevelProgress>;
  onSelectLevel: (levelId: number) => void;
}

export function LevelSelectModal({
  open,
  onClose,
  currentLevel,
  unlockedLevel,
  levelsProgress,
  onSelectLevel,
}: LevelSelectModalProps) {
  if (!open) return null;

  const totalStars = Object.values(levelsProgress).reduce((sum, p) => sum + (p.bestStars || 0), 0);
  const completedCount = Object.values(levelsProgress).filter((p) => p.completed).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-select-title"
    >
      <div
        className="wood-panel animate-nb-pop-in flex max-h-[88dvh] w-full max-w-md flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4 border-b border-amber-100/10 pb-3">
          <div>
            <h2 id="level-select-title" className="text-xl font-bold tracking-tight text-amber-50">
              Select Level
            </h2>
            <p className="mt-0.5 text-xs text-amber-200/75 tabular-nums">
              {completedCount}/{LEVELS.length} cleared · {totalStars}/{LEVELS.length * 3} stars
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900/60 text-amber-100/80 hover:bg-stone-800 hover:text-amber-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5 overflow-y-auto pr-1 pt-1 pb-1">
          {LEVELS.map((lvl) => {
            const prog = levelsProgress[lvl.id];
            const unlocked = lvl.id <= unlockedLevel;
            const isCurrent = lvl.id === currentLevel;
            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  onSelectLevel(lvl.id);
                  onClose();
                }}
                className={`glossy-btn flex min-h-[76px] flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center transition ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-500 to-amber-700 text-stone-950 ring-2 ring-amber-200'
                    : unlocked
                      ? prog?.completed
                        ? 'bg-gradient-to-b from-[#6e523a] to-[#4e3826] text-amber-50'
                        : 'bg-gradient-to-b from-[#5d4735] to-[#423123] text-amber-50'
                      : 'bg-stone-900/55 text-stone-500'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="text-lg font-extrabold leading-none tabular-nums">
                      {lvl.id}
                    </span>
                    <div className="mt-1.5">
                      <StarRow count={prog?.bestStars ?? 0} size={11} />
                    </div>
                    <span
                      className={`mt-1 text-[10px] font-medium leading-none ${
                        isCurrent ? 'text-stone-900/80' : 'text-amber-200/65'
                      }`}
                    >
                      {lvl.difficulty}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock size={16} className="text-stone-500" />
                    <span className="mt-1 text-xs font-semibold tabular-nums">{lvl.id}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface WinModalProps {
  summary: WinSummary | null;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
}

export function WinModal({
  summary,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onOpenLevels,
}: WinModalProps) {
  if (!summary) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-title"
    >
      <div className="wood-panel animate-nb-pop-in relative w-full max-w-sm rounded-2xl p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 shadow-lg">
          <Trophy size={28} strokeWidth={2.3} />
        </div>

        <p className="text-xs font-semibold text-amber-300/90 tabular-nums">
          Level {summary.levelId} · {summary.levelName}
        </p>
        <h2 id="win-title" className="mt-1 text-2xl font-extrabold tracking-tight text-amber-50">
          {hasNextLevel ? 'Level Cleared!' : 'Workshop Mastered!'}
        </h2>

        <div className="mt-4 flex justify-center">
          <StarRow count={summary.stars} size={34} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-black/28 p-3.5 text-left">
          <div>
            <div className="text-[11px] text-amber-200/70">Moves</div>
            <div className="mt-0.5 text-lg font-bold text-amber-50 tabular-nums">
              {summary.moves}{' '}
              <span className="text-xs font-normal text-amber-200/60">/ par {summary.parMoves}</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-amber-200/70">Coins Earned</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-amber-300 tabular-nums">
              <Coins size={17} className="text-amber-400" />
              +{summary.totalEarned}
            </div>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-amber-100/10 pt-2 text-xs text-amber-200/75 tabular-nums">
            <span>Planks freed (+{summary.plankCoins})</span>
            <span>
              {summary.isFirstClear ? 'Clear bonus' : 'Replay bonus'} (+{summary.clearBonus})
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {hasNextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="glossy-btn flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 px-5 text-base font-bold text-white whitespace-nowrap"
            >
              <Play size={18} className="fill-current" />
              Next Level
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLevels}
              className="glossy-btn flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 text-base font-bold text-stone-950 whitespace-nowrap"
            >
              <Grid3X3 size={18} />
              All Levels
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="glossy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#694f39] to-[#4b3626] px-3 text-sm font-semibold text-amber-50 whitespace-nowrap"
            >
              <RotateCcw size={15} />
              Replay
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className="glossy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#5d4736] to-[#413023] px-3 text-sm font-semibold text-amber-50 whitespace-nowrap"
            >
              <Grid3X3 size={15} />
              Levels
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DailyBonusModalProps {
  open: boolean;
  onClose: () => void;
  canClaim: boolean;
  currentStreak: number; // streak after claim if already claimed, else next streak day
  nextReward: number;
  justClaimedAmount: number | null;
  onClaim: () => void;
}

export function DailyBonusModal({
  open,
  onClose,
  canClaim,
  currentStreak,
  nextReward,
  justClaimedAmount,
  onClaim,
}: DailyBonusModalProps) {
  if (!open) return null;

  const activeDayIndex = Math.min(Math.max(1, currentStreak), DAILY_STREAK_REWARDS.length);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-bonus-title"
    >
      <div
        className="wood-panel animate-nb-pop-in relative w-full max-w-sm rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4 border-b border-amber-100/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 shadow">
              <Gift size={20} />
            </div>
            <div>
              <h2 id="daily-bonus-title" className="text-lg font-bold text-amber-50">
                Daily Bonus
              </h2>
              <p className="flex items-center gap-1 text-xs text-amber-200/80 tabular-nums">
                <Flame size={12} className="text-orange-400" />
                {canClaim ? `Day ${currentStreak} ready` : `${currentStreak}-day streak`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily bonus"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900/60 text-amber-100/80 hover:bg-stone-800 hover:text-amber-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {DAILY_STREAK_REWARDS.map((amount, idx) => {
            const day = idx + 1;
            const isToday = day === activeDayIndex;
            const isClaimed = canClaim ? day < activeDayIndex : day <= activeDayIndex;
            const isDay7 = day === 7;
            return (
              <div
                key={day}
                className={`flex flex-col items-center justify-center rounded-xl px-1.5 py-2.5 text-center ${
                  isDay7 ? 'col-span-2' : ''
                } ${
                  isToday && canClaim
                    ? 'bg-gradient-to-b from-amber-400/95 to-amber-600 text-stone-950 ring-2 ring-amber-200'
                    : isClaimed
                      ? 'bg-emerald-950/60 text-emerald-200 ring-1 ring-emerald-500/35'
                      : 'bg-black/28 text-amber-100/75'
                }`}
              >
                <span className={`text-[10px] font-semibold ${isToday && canClaim ? 'text-stone-900/80' : 'opacity-75'}`}>
                  {day === 7 ? 'Day 7+' : `Day ${day}`}
                </span>
                <div className="mt-1 flex items-center gap-1 text-sm font-extrabold tabular-nums">
                  {isClaimed ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <Coins size={13} className={isToday && canClaim ? 'text-stone-900' : 'text-amber-400'} />
                  )}
                  +{amount}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4">
          {canClaim ? (
            <button
              type="button"
              onClick={onClaim}
              className="glossy-btn flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 text-base font-extrabold text-stone-950 whitespace-nowrap tabular-nums"
            >
              <Coins size={18} />
              Claim +{nextReward} Coins
            </button>
          ) : (
            <div className="rounded-xl bg-black/28 px-4 py-3 text-center text-sm text-amber-100/85">
              {justClaimedAmount !== null ? (
                <span className="font-semibold text-emerald-300 tabular-nums">
                  Claimed +{justClaimedAmount} coins today! Come back tomorrow.
                </span>
              ) : (
                <span>Today&apos;s bonus is already claimed. Come back tomorrow to keep your streak!</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
