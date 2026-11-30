import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { MosquitoIcon } from './components/MosquitoIcon';
import { playGameOverSound, playHitSound, playMissSound } from './utils/sound';

type GameState = 'IDLE' | 'PLAYING' | 'GAME_OVER';

const GAME_DURATION_MS = 30_000;
const GRID_SIZE = 9;
const HIGH_SCORE_STORAGE_KEY = 'mosquito_tap_high_score';

const MIN_VISIBLE_MS = 420;
const MAX_VISIBLE_MS = 1150;
const MIN_GAP_MS = 55;
const MAX_GAP_MS = 180;

function readSavedHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSavedHighScore(value: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(value));
  } catch {
    // Ignore storage failures
  }
}

function pickRandomCell(excludeIndex: number | null): number {
  const candidates: number[] = [];
  for (let i = 0; i < GRID_SIZE; i++) {
    if (i !== excludeIndex) {
      candidates.push(i);
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('IDLE');
  const [timeLeftMs, setTimeLeftMs] = useState<number>(GAME_DURATION_MS);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => readSavedHighScore());
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [hitCell, setHitCell] = useState<{ index: number; key: number } | null>(null);
  const [missCell, setMissCell] = useState<{ index: number; key: number } | null>(null);
  const [muted, setMuted] = useState<boolean>(false);

  const endTimeRef = useRef<number>(0);
  const lastCellRef = useRef<number | null>(null);
  const spawnTimeoutRef = useRef<number | null>(null);
  const despawnTimeoutRef = useRef<number | null>(null);
  const feedbackTimeoutRef = useRef<number | null>(null);
  const missTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const mutedRef = useRef<boolean>(muted);
  const highScoreRef = useRef<number>(highScore);
  const scoreRef = useRef<number>(score);
  const startingHighScoreRef = useRef<number>(highScore);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  const clearGameTimers = useCallback(() => {
    if (spawnTimeoutRef.current !== null) {
      window.clearTimeout(spawnTimeoutRef.current);
      spawnTimeoutRef.current = null;
    }
    if (despawnTimeoutRef.current !== null) {
      window.clearTimeout(despawnTimeoutRef.current);
      despawnTimeoutRef.current = null;
    }
    if (feedbackTimeoutRef.current !== null) {
      window.clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    if (missTimeoutRef.current !== null) {
      window.clearTimeout(missTimeoutRef.current);
      missTimeoutRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const getPacing = useCallback(() => {
    const remaining = Math.max(0, endTimeRef.current - performance.now());
    const progress = Math.min(1, Math.max(0, (GAME_DURATION_MS - remaining) / GAME_DURATION_MS));
    // Smooth acceleration curve from start (0) to end (1)
    const eased = Math.pow(progress, 0.85);
    const visibleMs = Math.round(MAX_VISIBLE_MS - eased * (MAX_VISIBLE_MS - MIN_VISIBLE_MS));
    const gapMs = Math.round(MAX_GAP_MS - eased * (MAX_GAP_MS - MIN_GAP_MS));
    return { visibleMs, gapMs, remaining };
  }, []);

  const scheduleNextSpawn = useCallback(
    (delayMs: number) => {
      if (!isPlayingRef.current) return;
      if (spawnTimeoutRef.current !== null) {
        window.clearTimeout(spawnTimeoutRef.current);
      }
      spawnTimeoutRef.current = window.setTimeout(() => {
        if (!isPlayingRef.current) return;
        const { visibleMs, gapMs, remaining } = getPacing();
        if (remaining <= 0) return;

        const nextCell = pickRandomCell(lastCellRef.current);
        lastCellRef.current = nextCell;
        setActiveCell(nextCell);

        if (despawnTimeoutRef.current !== null) {
          window.clearTimeout(despawnTimeoutRef.current);
        }
        despawnTimeoutRef.current = window.setTimeout(() => {
          if (!isPlayingRef.current) return;
          setActiveCell(null);
          scheduleNextSpawn(gapMs);
        }, Math.min(visibleMs, remaining));
      }, delayMs);
    },
    [getPacing],
  );

  const finishGame = useCallback(() => {
    isPlayingRef.current = false;
    clearGameTimers();
    setActiveCell(null);
    setTimeLeftMs(0);
    setGameState('GAME_OVER');
    playGameOverSound(mutedRef.current);
  }, [clearGameTimers]);

  const startGame = useCallback(() => {
    clearGameTimers();
    isPlayingRef.current = true;
    startingHighScoreRef.current = highScoreRef.current;
    scoreRef.current = 0;
    lastCellRef.current = null;

    setScore(0);
    setIsNewHighScore(false);
    setActiveCell(null);
    setHitCell(null);
    setMissCell(null);
    setTimeLeftMs(GAME_DURATION_MS);
    setGameState('PLAYING');

    endTimeRef.current = performance.now() + GAME_DURATION_MS;

    const tick = () => {
      if (!isPlayingRef.current) return;
      const remaining = Math.max(0, endTimeRef.current - performance.now());
      setTimeLeftMs(remaining);

      if (remaining <= 0) {
        finishGame();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    scheduleNextSpawn(120);
  }, [clearGameTimers, finishGame, scheduleNextSpawn]);

  useEffect(() => {
    return () => {
      isPlayingRef.current = false;
      clearGameTimers();
    };
  }, [clearGameTimers]);

  const handleCellTap = useCallback(
    (index: number) => {
      if (!isPlayingRef.current || gameState !== 'PLAYING') return;

      if (activeCell === index) {
        if (despawnTimeoutRef.current !== null) {
          window.clearTimeout(despawnTimeoutRef.current);
          despawnTimeoutRef.current = null;
        }
        setActiveCell(null);

        const nextScore = scoreRef.current + 1;
        scoreRef.current = nextScore;
        setScore(nextScore);

        if (nextScore > highScoreRef.current) {
          highScoreRef.current = nextScore;
          setHighScore(nextScore);
          writeSavedHighScore(nextScore);
          if (nextScore > startingHighScoreRef.current) {
            setIsNewHighScore(true);
          }
        }

        const key = Date.now();
        setHitCell({ index, key });
        if (feedbackTimeoutRef.current !== null) {
          window.clearTimeout(feedbackTimeoutRef.current);
        }
        feedbackTimeoutRef.current = window.setTimeout(() => {
          setHitCell(null);
        }, 380);

        playHitSound(mutedRef.current);

        const { gapMs, remaining } = getPacing();
        if (remaining > 40) {
          scheduleNextSpawn(gapMs);
        }
      } else {
        setMissCell({ index, key: Date.now() });
        if (missTimeoutRef.current !== null) {
          window.clearTimeout(missTimeoutRef.current);
        }
        missTimeoutRef.current = window.setTimeout(() => {
          setMissCell(null);
        }, 180);
        playMissSound(mutedRef.current);
      }
    },
    [activeCell, gameState, getPacing, scheduleNextSpawn],
  );

  // Keyboard support: 1-9 taps grid boxes while playing
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (event.key >= '1' && event.key <= '9') {
        const idx = Number.parseInt(event.key, 10) - 1;
        handleCellTap(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleCellTap]);

  const formattedTime = (timeLeftMs / 1000).toFixed(1);
  const progressPercent = Math.max(0, Math.min(100, (timeLeftMs / GAME_DURATION_MS) * 100));
  const isFinalSeconds = gameState === 'PLAYING' && timeLeftMs <= 5000 && timeLeftMs > 0;

  return (
    <div className="min-h-dvh w-full bg-[#F3F5F4] text-[#111827] flex flex-col items-center justify-center px-4 py-5 select-none">
      <main className="w-full max-w-[460px] flex flex-col gap-4">
        {/* Clean Header */}
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#111827] whitespace-nowrap">
            Mosquito Tap
          </h1>
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D1D9D4] bg-white text-xs font-semibold text-[#374151] hover:bg-[#E7ECE9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Muted' : 'Sound'}</span>
          </button>
        </header>

        {/* Unboxed HUD Strip */}
        <section
          aria-label="Game scoreboard"
          className="bg-white border border-[#D1D9D4] rounded-xl px-4 py-3 flex flex-col gap-2.5"
        >
          <div className="grid grid-cols-3 divide-x divide-[#E5EAE7]">
            <div className="pr-3 flex flex-col">
              <span className="text-xs font-semibold text-[#4B5563]">
                {isFinalSeconds ? 'Time · Hurry' : 'Time'}
              </span>
              <span
                className={`font-mono-tabular text-2xl sm:text-[26px] font-bold leading-tight ${
                  isFinalSeconds ? 'text-[#DC2626]' : 'text-[#111827]'
                }`}
              >
                {formattedTime}s
              </span>
            </div>

            <div className="px-3 flex flex-col">
              <span className="text-xs font-semibold text-[#4B5563]">Score</span>
              <span className="font-mono-tabular text-2xl sm:text-[26px] font-bold leading-tight text-[#111827]">
                {score}
              </span>
            </div>

            <div className="pl-3 flex flex-col">
              <span className="text-xs font-semibold text-[#4B5563]">High Score</span>
              <span className="font-mono-tabular text-2xl sm:text-[26px] font-bold leading-tight text-[#0F766E]">
                {highScore}
              </span>
            </div>
          </div>

          {/* Time progress track */}
          <div
            className="w-full h-1.5 bg-[#E7ECE9] rounded-full overflow-hidden"
            role="progressbar"
            aria-label="Time remaining"
            aria-valuenow={Math.ceil(timeLeftMs / 1000)}
            aria-valuemin={0}
            aria-valuemax={30}
          >
            <div
              className={`h-full transition-colors duration-150 ${
                isFinalSeconds ? 'bg-[#DC2626]' : 'bg-[#0F766E]'
              }`}
              style={{
                width: `${progressPercent}%`,
              }}
            />
          </div>
        </section>

        {/* 3x3 Tap Arena */}
        <section className="relative bg-[#E7ECE9] border border-[#CBD5CF] rounded-2xl p-3 sm:p-4">
          <div
            className="grid grid-cols-3 gap-2.5 sm:gap-3"
            role="grid"
            aria-label="3 by 3 mosquito grid"
          >
            {Array.from({ length: GRID_SIZE }, (_, index) => {
              const isMosquitoHere = gameState === 'PLAYING' && activeCell === index;
              const isHitHere = hitCell?.index === index;
              const isMissHere = missCell?.index === index;

              return (
                <button
                  key={index}
                  type="button"
                  onPointerDown={() => handleCellTap(index)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCellTap(index);
                    }
                  }}
                  disabled={gameState !== 'PLAYING'}
                  aria-label={
                    isMosquitoHere
                      ? `Box ${index + 1}: Mosquito! Tap to score`
                      : `Box ${index + 1}`
                  }
                  style={{ touchAction: 'manipulation' }}
                  className={`relative aspect-square min-h-[72px] rounded-xl border flex items-center justify-center transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] ${
                    isMosquitoHere
                      ? 'bg-[#FFFFFF] border-[#0F766E] shadow-sm cursor-crosshair active:scale-95'
                      : 'bg-[#FFFFFF] border-[#D1D9D4] hover:border-[#9CA3AF] cursor-pointer active:bg-[#F9FAFB]'
                  } ${isMissHere ? 'animate-miss-nudge border-[#EF4444]/60' : ''}`}
                >
                  {isMosquitoHere && (
                    <div className="animate-mosquito-pop flex items-center justify-center pointer-events-none">
                      <MosquitoIcon className="w-14 h-14 sm:w-16 sm:h-16" />
                    </div>
                  )}

                  {isHitHere && (
                    <div
                      key={hitCell.key}
                      className="animate-hit-float pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <span className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#DC2626]">
                        +1
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Start / Game Over Overlay */}
          {gameState !== 'PLAYING' && (
            <div className="absolute inset-0 rounded-2xl bg-[#F3F5F4]/88 backdrop-blur-[2px] flex items-center justify-center p-5">
              <div className="w-full max-w-[300px] bg-white border border-[#D1D9D4] rounded-xl p-6 text-center shadow-sm flex flex-col items-center gap-4">
                {gameState === 'IDLE' ? (
                  <>
                    <div className="w-14 h-14 rounded-xl bg-[#F3F5F4] border border-[#E5EAE7] flex items-center justify-center">
                      <MosquitoIcon className="w-11 h-11" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h2 className="text-xl font-bold text-[#111827]">
                        Ready in 30 seconds
                      </h2>
                      <p className="text-sm text-[#4B5563] leading-relaxed">
                        Tap the mosquito before it disappears. Each second gets faster.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startGame}
                      className="w-full py-3 px-6 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.98] text-white text-base font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] whitespace-nowrap cursor-pointer"
                    >
                      Start
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-bold text-[#111827]">Time is up</h2>
                      {isNewHighScore && (
                        <p className="text-sm font-semibold text-[#0F766E]">
                          New high score
                        </p>
                      )}
                    </div>

                    <div className="w-full grid grid-cols-2 divide-x divide-[#E5EAE7] py-2 border-y border-[#E5EAE7]">
                      <div className="pr-3 flex flex-col items-center">
                        <span className="text-xs font-semibold text-[#4B5563]">Score</span>
                        <span className="font-mono-tabular text-2xl font-bold text-[#111827]">
                          {score}
                        </span>
                      </div>
                      <div className="pl-3 flex flex-col items-center">
                        <span className="text-xs font-semibold text-[#4B5563]">
                          High Score
                        </span>
                        <span className="font-mono-tabular text-2xl font-bold text-[#0F766E]">
                          {highScore}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={startGame}
                      className="w-full py-3 px-6 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.98] text-white text-base font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] whitespace-nowrap cursor-pointer"
                    >
                      Play again
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Quiet 1-line helper text */}
        <p className="text-center text-xs text-[#4B5563]">
          Tap or click a box — or press keys 1–9 while playing.
        </p>
      </main>
    </div>
  );
}
