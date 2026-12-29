import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Grid2x2,
  Heart,
  Home,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RedBallEmblem } from './components/RedBallEmblem';
import { GameEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { getLevelRecord } from './game/storage';
import { THEMES } from './game/theme';
import type { GameSnapshot } from './game/types';

/** Formats elapsed seconds cleanly as M:SS.d (e.g. 0:18.4). */
function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);

  // Boot the Canvas Game Engine once when the component mounts
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (nextSnapshot) => {
      setSnap(nextSnapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Full-viewport 2D Game Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" aria-label="Red Ball Bounce game canvas" />

      {/* =================================================================== */}
      {/* ACTIVE GAMEPLAY HUD (Top edge, unobstructed playfield)              */}
      {/* =================================================================== */}
      {snap && (snap.screen === 'playing' || snap.screen === 'paused') && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
          {/* Left: Level info & subtle progress bar */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-white/88 px-3 py-2 shadow-lg shadow-slate-900/10 backdrop-blur-md sm:px-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 whitespace-nowrap">
                <span>Level {snap.levelId}</span>
                <span className="hidden text-slate-400 sm:inline" aria-hidden="true">·</span>
                <span className="hidden truncate font-semibold text-slate-700 sm:inline">
                  {snap.levelName}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 sm:w-36">
                <div
                  className="h-full rounded-full bg-[#E83232] transition-[width] duration-150"
                  style={{ width: `${snap.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center: Lives, Stars & Timer */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-white/88 px-4 py-2 text-sm font-bold text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md sm:gap-5">
            {/* Lives */}
            <div className="flex items-center gap-1" aria-label={`${snap.lives} lives remaining`}>
              {Array.from({ length: snap.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 sm:h-5 sm:w-5 ${
                    i < snap.lives ? 'fill-[#E83232] text-[#E83232]' : 'fill-slate-200 text-slate-300'
                  }`}
                />
              ))}
            </div>

            <span className="text-slate-300" aria-hidden="true">·</span>

            {/* Stars collected */}
            <div
              className="flex items-center gap-1 whitespace-nowrap tabular-nums"
              aria-label={`${snap.starsCollected} of ${snap.totalStars} stars`}
            >
              <Star className="h-4 w-4 fill-amber-400 text-amber-500 sm:h-5 sm:w-5" />
              <span>
                {snap.starsCollected}/{snap.totalStars}
              </span>
            </div>

            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">·</span>

            {/* Timer */}
            <span className="hidden min-w-[3.4rem] text-right tabular-nums text-slate-700 sm:inline">
              {formatTime(snap.elapsedSeconds)}
            </span>
          </div>

          {/* Right: Audio, Restart, Pause */}
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => engine?.toggleMute()}
              aria-label={snap.muted ? 'Unmute sound' : 'Mute sound'}
              title={snap.muted ? 'Unmute sound' : 'Mute sound'}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/88 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-transform hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {snap.muted ? <VolumeX className="h-5 w-5 text-slate-500" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => engine?.restartLevel()}
              aria-label="Restart level"
              title="Restart level (R)"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/88 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-transform hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => engine?.togglePause()}
              aria-label={snap.screen === 'paused' ? 'Resume game' : 'Pause game'}
              title="Pause (P or Esc)"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/88 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-transform hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {snap.screen === 'paused' ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
            </button>
          </div>
        </header>
      )}

      {/* Subtle checkpoint indicator text when activated */}
      {snap && snap.screen === 'playing' && snap.checkpointReached && (
        <div className="pointer-events-none fixed left-4 top-20 z-10 text-xs font-bold text-emerald-950/80 sm:left-6">
          Checkpoint saved
        </div>
      )}

      {/* Mobile / Touch Controls (hidden on large desktop viewports) */}
      {snap && snap.screen === 'playing' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex items-end justify-between px-4 lg:hidden">
          <div className="pointer-events-auto flex items-center gap-3">
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={() => engine?.setTouchMove('left', true)}
              onPointerUp={() => engine?.setTouchMove('left', false)}
              onPointerLeave={() => engine?.setTouchMove('left', false)}
              onPointerCancel={() => engine?.setTouchMove('left', false)}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 text-slate-900 shadow-lg backdrop-blur-md active:scale-95 active:bg-white"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={() => engine?.setTouchMove('right', true)}
              onPointerUp={() => engine?.setTouchMove('right', false)}
              onPointerLeave={() => engine?.setTouchMove('right', false)}
              onPointerCancel={() => engine?.setTouchMove('right', false)}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 text-slate-900 shadow-lg backdrop-blur-md active:scale-95 active:bg-white"
            >
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={() => engine?.triggerTouchJump(true)}
            onPointerUp={() => engine?.triggerTouchJump(false)}
            onPointerLeave={() => engine?.triggerTouchJump(false)}
            onPointerCancel={() => engine?.triggerTouchJump(false)}
            className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E83232]/92 text-white shadow-xl active:scale-95"
          >
            <ArrowUp className="h-7 w-7" />
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* START SCREEN (Clean floating title over the live Level 1 canvas)    */}
      {/* =================================================================== */}
      {snap && snap.screen === 'start' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center px-6">
          {/* Corner sound button */}
          <button
            type="button"
            onClick={() => engine?.toggleMute()}
            aria-label={snap.muted ? 'Unmute sound' : 'Mute sound'}
            className="fixed right-5 top-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/88 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-transform hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {snap.muted ? <VolumeX className="h-5 w-5 text-slate-500" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <div className="animate-panel-pop flex w-full max-w-md flex-col items-center rounded-3xl bg-white/90 px-8 py-9 text-center shadow-2xl shadow-slate-900/15 backdrop-blur-md">
            <div className="animate-gentle-bob mb-4">
              <RedBallEmblem size={88} />
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Red Ball Bounce
            </h1>
            <p className="mt-2 text-sm font-semibold text-slate-600 sm:text-base">
              Roll · Jump · Reach the checkered flag
            </p>

            <div className="mt-7 flex w-full flex-col gap-3">
              <button
                type="button"
                onClick={() => engine?.startLevel(Math.min(snap.saveData.unlockedLevel - 1, LEVELS.length - 1))}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E83232] px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-[#D12424] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E83232]"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Start Game</span>
              </button>

              <button
                type="button"
                onClick={() => engine?.openLevelSelect()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-6 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-200/80 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
              >
                <Grid2x2 className="h-4 w-4" />
                <span>Select Level</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-500">
              <span>Arrows / A &amp; D to roll</span>
              <span aria-hidden="true">·</span>
              <span>Space / W / Up to jump</span>
              <span aria-hidden="true">·</span>
              <span>P to pause</span>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* LEVEL SELECTION SCREEN                                              */}
      {/* =================================================================== */}
      {snap && snap.screen === 'levels' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/22 px-4 py-6 backdrop-blur-[2px]">
          <div className="animate-panel-pop w-full max-w-2xl rounded-3xl bg-white/94 p-6 shadow-2xl shadow-slate-900/18 backdrop-blur-md sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                  Select Level
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-slate-500">
                  {LEVELS.filter((l) => getLevelRecord(snap.saveData, l.id).completed).length} of{' '}
                  {LEVELS.length} cleared
                </p>
              </div>
              <button
                type="button"
                onClick={() => engine?.openStart()}
                className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 whitespace-nowrap shrink-0"
              >
                <Home className="h-4 w-4" />
                <span>Back</span>
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {LEVELS.map((level, index) => {
                const isUnlocked = level.id <= snap.saveData.unlockedLevel;
                const record = getLevelRecord(snap.saveData, level.id);
                const theme = THEMES[level.theme];

                return (
                  <button
                    key={level.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => engine?.startLevel(index)}
                    className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                      isUnlocked
                        ? 'border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:translate-y-0'
                        : 'cursor-not-allowed border-slate-200/70 bg-slate-50/90 opacity-70'
                    }`}
                  >
                    {/* Mini painted sky & hill swatch showing the level's atmosphere */}
                    <div
                      className="relative h-16 w-full overflow-hidden"
                      style={{
                        background: `linear-gradient(180deg, ${theme.skyTop} 0%, ${theme.skyBottom} 100%)`,
                      }}
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 h-5 rounded-t-[100%]"
                        style={{ backgroundColor: theme.hillNear }}
                      />
                      <div className="absolute right-3 top-2.5 flex items-center gap-0.5">
                        {Array.from({ length: level.stars.length }).map((_, s) => (
                          <Star
                            key={s}
                            className={`h-4 w-4 drop-shadow-sm ${
                              s < record.bestStars
                                ? 'fill-amber-400 text-amber-600'
                                : 'fill-white/50 text-white/70'
                            }`}
                          />
                        ))}
                      </div>
                      {!isUnlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35">
                          <Lock className="h-5 w-5 text-white" />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <div className="font-display text-lg font-bold text-slate-900 truncate">
                          {level.id}. {level.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <span>{level.difficulty}</span>
                          {record.bestTime !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">Best {formatTime(record.bestTime)}</span>
                            </>
                          )}
                        </div>
                      </div>
                      {isUnlocked && (
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white transition-transform group-hover:scale-105"
                          style={{ backgroundColor: theme.accentHex }}
                        >
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PAUSE MENU                                                          */}
      {/* =================================================================== */}
      {snap && snap.screen === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/32 px-4 backdrop-blur-[2px]">
          <div className="animate-panel-pop flex w-full max-w-sm flex-col items-center rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-slate-900">Paused</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Level {snap.levelId} · {snap.levelName}
            </p>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engine?.togglePause()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E83232] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#D12424] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => engine?.restartLevel()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-200 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart Level</span>
              </button>
              <button
                type="button"
                onClick={() => engine?.openLevelSelect()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-200 active:scale-[0.98]"
              >
                <Grid2x2 className="h-4 w-4" />
                <span>Select Level</span>
              </button>
              <button
                type="button"
                onClick={() => engine?.openStart()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                <Home className="h-4 w-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* GAME OVER SCREEN                                                    */}
      {/* =================================================================== */}
      {snap && snap.screen === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/38 px-4 backdrop-blur-[2px]">
          <div className="animate-panel-pop flex w-full max-w-sm flex-col items-center rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-slate-900">Game Over</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Level {snap.levelId} · {snap.levelName}
            </p>

            <div className="mt-5 flex items-center justify-center gap-3 text-sm font-bold text-slate-700 tabular-nums">
              <span>
                Stars {snap.starsCollected}/{snap.totalStars}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>Time {formatTime(snap.elapsedSeconds)}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>{snap.progressPercent}%</span>
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engine?.restartLevel()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E83232] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#D12424] active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={() => engine?.openLevelSelect()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-200 active:scale-[0.98]"
              >
                <Grid2x2 className="h-4 w-4" />
                <span>Select Level</span>
              </button>
              <button
                type="button"
                onClick={() => engine?.openStart()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                <Home className="h-4 w-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VICTORY SCREEN                                                      */}
      {/* =================================================================== */}
      {snap && snap.screen === 'victory' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/24 px-4 backdrop-blur-[1px]">
          <div className="animate-panel-pop flex w-full max-w-sm flex-col items-center rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Trophy className="h-7 w-7" />
            </div>

            <h2 className="font-display text-3xl font-bold text-slate-900">
              {snap.isFinalLevel ? 'You Won!' : 'Level Complete'}
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              {snap.isFinalLevel
                ? `All ${snap.totalLevels} levels cleared`
                : `Level ${snap.levelId} · ${snap.levelName}`}
            </p>

            {/* Stars earned display */}
            <div className="mt-5 flex items-center justify-center gap-2">
              {Array.from({ length: snap.totalStars }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-10 w-10 transition-transform ${
                    i < snap.starsCollected
                      ? 'scale-105 fill-amber-400 text-amber-500 drop-shadow-sm'
                      : 'fill-slate-100 text-slate-300'
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-center gap-2.5 text-sm font-bold text-slate-700 tabular-nums">
              <span>Time {formatTime(snap.elapsedSeconds)}</span>
              {snap.isNewBestTime && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-emerald-600">New Best</span>
                </>
              )}
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              {!snap.isFinalLevel ? (
                <button
                  type="button"
                  onClick={() => engine?.nextLevel()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E83232] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#D12424] active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Next Level</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engine?.openLevelSelect()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E83232] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#D12424] active:scale-[0.98]"
                >
                  <Grid2x2 className="h-4 w-4" />
                  <span>Select Level</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => engine?.restartLevel()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-200 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay Level</span>
              </button>

              <button
                type="button"
                onClick={() => engine?.openStart()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                <Home className="h-4 w-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
