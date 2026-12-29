import { useCallback, useEffect, useRef, useState } from 'react';
import { StageDrawer } from './components/StageDrawer';
import { TouchControls } from './components/TouchControls';
import { SoundEngine } from './game/audio';
import {
  ACT_PALETTES,
  DEATH_QUICK_RETRY,
  DEATH_RESPAWN_DELAY,
  FIXED_DT,
  SKIP_DEATH_THRESHOLD,
  TRANSITION_DURATION,
  WIN_HOLD_DELAY,
} from './game/constants';
import { createLevelState, stepLevel } from './game/engine';
import { getLevel, LEVELS, TOTAL_LEVELS } from './game/levels';
import { GameRenderer, type TransitionView } from './game/renderer';
import {
  createDefaultSave,
  formatTime,
  getLevelProgress,
  loadSave,
  persistSave,
} from './game/storage';
import type { LevelState, SaveData } from './game/types';

type ScreenMode = 'title' | 'playing' | 'victory';

interface HudSnapshot {
  levelId: number;
  levelName: string;
  act: 1 | 2 | 3 | 4 | 5;
  stageDeaths: number;
  totalDeaths: number;
  keyCount: number;
  keyTotal: number;
  reversed: boolean;
  inverted: boolean;
  elapsedSec: number;
  muted: boolean;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const saveRef = useRef<SaveData>(loadSave(TOTAL_LEVELS));

  const [mode, setMode] = useState<ScreenMode>('title');
  const modeRef = useRef<ScreenMode>('title');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(false);
  const [isTouch, setIsTouch] = useState(false);
  const isTouchRef = useRef(false);
  const [saveView, setSaveView] = useState<SaveData>(() => saveRef.current);

  const stateRef = useRef<LevelState>(createLevelState(getLevel(1)));
  const transitionRef = useRef<TransitionView | null>(null);
  const stageDeathsRef = useRef(0);
  const stageTimeRef = useRef(0);
  const deathCountedRef = useRef(false);
  const winHandledRef = useRef(false);
  const lastSaveFlushRef = useRef(0);
  const lastHudSecRef = useRef(-1);

  const keysRef = useRef({
    left: false,
    right: false,
    jumpHeld: false,
    jumpQueued: false,
    touchLeft: false,
    touchRight: false,
    touchJump: false,
  });

  const makeHud = useCallback((): HudSnapshot => {
    const st = stateRef.current;
    const sv = saveRef.current;
    return {
      levelId: st.level.id,
      levelName: st.level.name,
      act: st.level.act,
      stageDeaths: stageDeathsRef.current,
      totalDeaths: sv.totalDeaths,
      keyCount: st.keyCount,
      keyTotal: st.level.keys.length,
      reversed: st.player.reversed,
      inverted: st.player.gravDir === -1,
      elapsedSec: Math.floor(sv.totalTime),
      muted: sv.muted,
    };
  }, []);

  const [hud, setHud] = useState<HudSnapshot>(() => makeHud());

  const syncHud = useCallback(() => {
    setHud(makeHud());
  }, [makeHud]);

  const commitSave = useCallback((updateView = true) => {
    persistSave(saveRef.current);
    if (updateView) {
      setSaveView({ ...saveRef.current, levels: { ...saveRef.current.levels } });
    }
  }, []);

  const setScreenMode = useCallback((next: ScreenMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const setDrawer = useCallback((open: boolean) => {
    drawerRef.current = open;
    setDrawerOpen(open);
    if (open) {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.jumpHeld = false;
      keysRef.current.jumpQueued = false;
      keysRef.current.touchLeft = false;
      keysRef.current.touchRight = false;
      keysRef.current.touchJump = false;
      setSaveView({ ...saveRef.current, levels: { ...saveRef.current.levels } });
    }
  }, []);

  const loadStage = useCallback(
    (levelId: number, opts?: { slideFromCurrent?: boolean; dir?: 1 | -1; clearMarks?: boolean }) => {
      const clamped = Math.max(1, Math.min(TOTAL_LEVELS, levelId));
      const nextState = createLevelState(getLevel(clamped));
      const prev = stateRef.current;

      if (opts?.slideFromCurrent && prev.level.id !== clamped) {
        transitionRef.current = {
          from: prev,
          to: nextState,
          progress: 0,
          dir: opts.dir ?? (clamped > prev.level.id ? 1 : -1),
        };
      } else {
        transitionRef.current = null;
      }

      stateRef.current = nextState;
      stageDeathsRef.current = 0;
      stageTimeRef.current = 0;
      deathCountedRef.current = false;
      winHandledRef.current = false;
      keysRef.current.jumpQueued = false;
      rendererRef.current?.resetForLevel(clamped, opts?.clearMarks ?? true);

      saveRef.current.currentLevel = clamped;
      commitSave(true);
      syncHud();
    },
    [commitSave, syncHud]
  );

  const respawnCurrent = useCallback(() => {
    const id = stateRef.current.level.id;
    stateRef.current = createLevelState(getLevel(id));
    stageTimeRef.current = 0;
    deathCountedRef.current = false;
    winHandledRef.current = false;
    keysRef.current.jumpQueued = false;
    rendererRef.current?.resetForLevel(id, false);
    syncHud();
  }, [syncHud]);

  const startPlay = useCallback(
    (levelId: number) => {
      soundRef.current?.unlock();
      soundRef.current?.playClick();
      setDrawer(false);
      setScreenMode('playing');
      loadStage(levelId, { slideFromCurrent: false, clearMarks: true });
    },
    [loadStage, setDrawer, setScreenMode]
  );

  const handleSkip = useCallback(() => {
    if (modeRef.current !== 'playing') return;
    soundRef.current?.unlock();
    soundRef.current?.playClick();
    const curId = stateRef.current.level.id;
    const sv = saveRef.current;
    const prev = getLevelProgress(sv, curId);
    if (!prev.cleared) {
      sv.levels[curId] = { ...prev, skipped: true };
    }
    if (curId < TOTAL_LEVELS) {
      sv.highestUnlocked = Math.max(sv.highestUnlocked, curId + 1);
      loadStage(curId + 1, { slideFromCurrent: true, dir: 1, clearMarks: true });
    } else {
      commitSave(true);
      setScreenMode('victory');
      rendererRef.current?.spawnVictoryBurst();
    }
  }, [commitSave, loadStage, setScreenMode]);

  const toggleMute = useCallback(() => {
    const next = !saveRef.current.muted;
    saveRef.current.muted = next;
    soundRef.current?.setMuted(next);
    if (!next) {
      soundRef.current?.unlock();
      soundRef.current?.playClick();
    }
    commitSave(false);
    syncHud();
  }, [commitSave, syncHud]);

  const toggleFreeSelect = useCallback(() => {
    soundRef.current?.unlock();
    soundRef.current?.playClick();
    saveRef.current.freeSelect = !saveRef.current.freeSelect;
    commitSave(true);
  }, [commitSave]);

  const resetSave = useCallback(() => {
    soundRef.current?.unlock();
    soundRef.current?.playClick();
    const muted = saveRef.current.muted;
    saveRef.current = { ...createDefaultSave(), muted };
    commitSave(true);
    loadStage(1, { slideFromCurrent: false, clearMarks: true });
    setDrawer(false);
  }, [commitSave, loadStage, setDrawer]);

  const goTitle = useCallback(() => {
    soundRef.current?.playClick();
    setDrawer(false);
    setScreenMode('title');
    transitionRef.current = null;
    stateRef.current = createLevelState(getLevel(1));
    rendererRef.current?.resetForLevel(1, true);
    setSaveView({ ...saveRef.current, levels: { ...saveRef.current.levels } });
  }, [setDrawer, setScreenMode]);

  // Detect touch / coarse pointer devices
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => {
      const has = mq.matches || navigator.maxTouchPoints > 0;
      isTouchRef.current = has;
      setIsTouch(has);
    };
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      soundRef.current?.unlock();

      if (code === 'KeyV' || code === 'KeyM') {
        if (!e.repeat) toggleMute();
        return;
      }

      if (code === 'Escape' || code === 'KeyL') {
        if (e.repeat) return;
        if (modeRef.current === 'playing') {
          soundRef.current?.playClick();
          setDrawer(!drawerRef.current);
        } else if (drawerRef.current) {
          setDrawer(false);
        }
        return;
      }

      if (modeRef.current === 'title' && !drawerRef.current) {
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          startPlay(saveRef.current.currentLevel || 1);
        }
        return;
      }

      if (modeRef.current !== 'playing' || drawerRef.current) return;

      if (code === 'KeyR' && !e.repeat) {
        if (!transitionRef.current) respawnCurrent();
        return;
      }

      const k = keysRef.current;
      if (code === 'ArrowLeft' || code === 'KeyA') k.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') k.right = true;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space' || code === 'KeyZ') {
        if (!k.jumpHeld && !e.repeat) {
          k.jumpQueued = true;
          // Quick-retry on jump press shortly after death!
          const p = stateRef.current.player;
          if (!p.alive && p.deathTimer >= DEATH_QUICK_RETRY && !transitionRef.current) {
            respawnCurrent();
          }
        }
        k.jumpHeld = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const k = keysRef.current;
      if (code === 'ArrowLeft' || code === 'KeyA') k.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') k.right = false;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space' || code === 'KeyZ') {
        k.jumpHeld = false;
      }
    };

    const onBlur = () => {
      const k = keysRef.current;
      k.left = false;
      k.right = false;
      k.jumpHeld = false;
      k.jumpQueued = false;
      k.touchLeft = false;
      k.touchRight = false;
      k.touchJump = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [respawnCurrent, setDrawer, startPlay, toggleMute]);

  // Main fixed-timestep simulation + DPR-scaled canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new GameRenderer();
    rendererRef.current = renderer;
    const sound = new SoundEngine();
    sound.setMuted(saveRef.current.muted);
    soundRef.current = sound;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let accum = 0;

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const curMode = modeRef.current;
      const paused = drawerRef.current;

      // Advance seamless continuous chamber transition
      if (transitionRef.current) {
        transitionRef.current.progress += rawDt / TRANSITION_DURATION;
        if (transitionRef.current.progress >= 1) {
          transitionRef.current = null;
          renderer.resetScarf();
        }
      }

      const st = stateRef.current;
      let hudDirty = false;

      if (curMode === 'playing' && !paused && !transitionRef.current) {
        if (renderer.hitstop <= 0) {
          accum += rawDt;
          const prevKeys = st.keyCount;
          const prevRev = st.player.reversed;
          const prevGrav = st.player.gravDir;

          while (accum >= FIXED_DT) {
            accum -= FIXED_DT;
            const k = keysRef.current;
            const jumpPressed = k.jumpQueued;
            k.jumpQueued = false;

            stepLevel(
              st,
              {
                left: k.left || k.touchLeft,
                right: k.right || k.touchRight,
                jumpHeld: k.jumpHeld || k.touchJump,
                jumpPressed,
              },
              FIXED_DT
            );

            if (st.player.alive && !st.player.won) {
              stageTimeRef.current += FIXED_DT;
              saveRef.current.totalTime += FIXED_DT;
            }

            if (st.events.length > 0) {
              for (const ev of st.events) {
                sound.handleEvent(ev, st.level.id);
              }
              renderer.consumeEvents(st.events, st);
              st.events.length = 0;
            }

            // Record death once per attempt
            if (!st.player.alive && !deathCountedRef.current) {
              deathCountedRef.current = true;
              stageDeathsRef.current++;
              const sv = saveRef.current;
              sv.totalDeaths++;
              const lp = getLevelProgress(sv, st.level.id);
              sv.levels[st.level.id] = { ...lp, deaths: lp.deaths + 1 };
              persistSave(sv);
              hudDirty = true;
            }

            // Auto-respawn cleanly and swiftly!
            if (!st.player.alive && st.player.deathTimer >= DEATH_RESPAWN_DELAY) {
              respawnCurrent();
              accum = 0;
              break;
            }

            // Handle stage clear -> seamless continuous advance to next level!
            if (st.player.won && !winHandledRef.current && st.player.winTimer >= WIN_HOLD_DELAY) {
              winHandledRef.current = true;
              const curId = st.level.id;
              const sv = saveRef.current;
              const lp = getLevelProgress(sv, curId);
              const best =
                lp.bestTime === null
                  ? stageTimeRef.current
                  : Math.min(lp.bestTime, stageTimeRef.current);
              sv.levels[curId] = {
                ...lp,
                cleared: true,
                skipped: false,
                bestTime: best,
              };
              if (curId < TOTAL_LEVELS) {
                sv.highestUnlocked = Math.max(sv.highestUnlocked, curId + 1);
                loadStage(curId + 1, { slideFromCurrent: true, dir: 1, clearMarks: true });
              } else {
                commitSave(true);
                sound.playVictoryFanfare();
                renderer.spawnVictoryBurst();
                setScreenMode('victory');
              }
              accum = 0;
              break;
            }
          }

          if (
            st.keyCount !== prevKeys ||
            st.player.reversed !== prevRev ||
            st.player.gravDir !== prevGrav
          ) {
            hudDirty = true;
          }
          const sec = Math.floor(saveRef.current.totalTime);
          if (sec !== lastHudSecRef.current) {
            lastHudSecRef.current = sec;
            hudDirty = true;
          }
          if (ts - lastSaveFlushRef.current > 5000) {
            lastSaveFlushRef.current = ts;
            persistSave(saveRef.current);
          }
        }
      } else if (curMode === 'title') {
        // Keep the live Level 01 diorama breathing peacefully behind the title emblem
        stepLevel(st, { left: false, right: false, jumpHeld: false, jumpPressed: false }, Math.min(rawDt, FIXED_DT));
        st.events.length = 0;
      }

      if (!paused) {
        renderer.updateVfx(rawDt, stateRef.current);
      }

      if (hudDirty) {
        syncHud();
      }

      const topInset = curMode === 'playing' ? 48 : 8;
      const bottomInset = curMode === 'playing' && isTouchRef.current ? 84 : 8;

      renderer.render(ctx, viewW, viewH, stateRef.current, {
        topInset,
        bottomInset,
        isTitle: curMode === 'title',
        transition: transitionRef.current,
      });
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      persistSave(saveRef.current);
    };
  }, [commitSave, loadStage, respawnCurrent, setScreenMode, syncHud]);

  // Derived stats for title / victory
  const clearedCount = LEVELS.reduce(
    (acc, l) => acc + (saveView.levels[l.id]?.cleared ? 1 : 0),
    0
  );
  const zeroDeathCount = LEVELS.reduce(
    (acc, l) => acc + (saveView.levels[l.id]?.cleared && (saveView.levels[l.id]?.deaths ?? 0) === 0 ? 1 : 0),
    0
  );
  const hasProgress =
    saveView.currentLevel > 1 || clearedCount > 0 || saveView.totalDeaths > 0;
  const activePalette = ACT_PALETTES[hud.act];

  return (
    <div
      className="relative h-dvh w-screen overflow-hidden"
      style={{ backgroundColor: activePalette.outerBg }}
    >
      {/* Full-viewport live game canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Minimal In-Game HUD sitting cleanly inside the top masonry border */}
      {mode === 'playing' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-12 items-center justify-between gap-2 px-3 sm:px-5">
          {/* Left: Stage number + punchy title + active state chips */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="font-mono-num flex items-baseline gap-1 rounded-md border border-[#FFD043]/35 bg-[#160805]/80 px-2 py-0.5 text-sm font-extrabold text-[#FFF4E2]">
              <span className="text-[#FFD043]">{String(hud.levelId).padStart(2, '0')}</span>
              <span className="text-[11px] font-semibold text-[#C9A886]">/{TOTAL_LEVELS}</span>
            </div>
            <span className="hidden truncate text-xs font-bold tracking-[0.14em] text-[#F4DEC0] uppercase sm:inline">
              {hud.levelName}
            </span>
            {hud.keyTotal > 0 && (
              <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-[#FFD043]/40 bg-[#2E1A08]/85 px-1.5 py-0.5 text-[11px] font-bold text-[#FFE066]">
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 14a5 5 0 1 1 4.9-6H21v4h-2v3h-3v-3h-4.1A5 5 0 0 1 7 14zm0-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
                </svg>
                {hud.keyCount}/{hud.keyTotal}
              </span>
            )}
            {hud.reversed && (
              <span className="inline-flex items-center rounded-md border border-[#FF78EB]/60 bg-[#320A2D]/90 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#FFD0F8] uppercase">
                ⇄ REV
              </span>
            )}
          </div>

          {/* Center: Ultra-slim 50-stage continuous progress strip */}
          <div
            className="hidden max-w-[340px] flex-1 items-center gap-[2px] lg:flex"
            aria-label={`Stage ${hud.levelId} of ${TOTAL_LEVELS}`}
          >
            {LEVELS.map((lv) => {
              const prog = saveView.levels[lv.id];
              const isCur = lv.id === hud.levelId;
              const isActBreak = lv.id % 10 === 0 && lv.id < TOTAL_LEVELS;
              return (
                <span
                  key={lv.id}
                  className={[
                    'h-1.5 flex-1 rounded-[1px] transition-all duration-200',
                    isActBreak ? 'mr-1' : '',
                    isCur
                      ? 'h-2.5 bg-[#E8322A] shadow-[0_0_6px_#E8322A]'
                      : prog?.cleared
                        ? 'bg-[#FFD043]'
                        : prog?.skipped
                          ? 'bg-[#E88A3E]/65'
                          : 'bg-[#FFF0D4]/16',
                  ].join(' ')}
                />
              );
            })}
          </div>

          {/* Right: Deaths, timer & compact icon controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <div
              className="font-mono-num flex items-center gap-1.5 rounded-md border border-[#FFF0D4]/12 bg-[#160805]/75 px-2 py-1 text-xs font-bold text-[#FFF4E2]"
              title="Deaths (total)"
            >
              <svg className="h-3.5 w-3.5 text-[#E8322A]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.9 2 3 5.8 3 10.6c0 3 1.5 5.6 3.9 7.2V20a2 2 0 0 0 2 2h6.2a2 2 0 0 0 2-2v-2.2c2.4-1.6 3.9-4.2 3.9-7.2C21 5.8 17.1 2 12 2zm-3.2 11a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm6.4 0a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" />
              </svg>
              <span>{hud.totalDeaths}</span>
            </div>

            <span className="font-mono-num hidden text-xs font-semibold text-[#DEC3A2]/80 md:inline">
              {formatTime(hud.elapsedSec)}
            </span>

            {hud.stageDeaths >= SKIP_DEATH_THRESHOLD && (
              <button
                type="button"
                onClick={handleSkip}
                title="Skip this stage (you can return anytime)"
                className="cursor-pointer rounded-md border border-[#FFD043]/50 bg-[#3B210E]/90 px-2 py-1 text-[10px] font-extrabold tracking-wider text-[#FFE082] uppercase transition hover:bg-[#522E13]"
              >
                Skip ›
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundRef.current?.unlock();
                respawnCurrent();
              }}
              title="Restart stage (R)"
              aria-label="Restart stage"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#FFF0D4]/15 bg-[#160805]/75 text-[#F4DEC0] transition hover:border-[#FFD043]/55 hover:text-white sm:h-8 sm:w-8"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => {
                soundRef.current?.unlock();
                soundRef.current?.playClick();
                setDrawer(true);
              }}
              title="All 50 stages (L / Esc)"
              aria-label="Open stage map"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#FFF0D4]/15 bg-[#160805]/75 text-[#F4DEC0] transition hover:border-[#FFD043]/55 hover:text-white sm:h-8 sm:w-8"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                <rect x="3" y="3" width="7" height="7" rx="1.4" />
                <rect x="14" y="3" width="7" height="7" rx="1.4" />
                <rect x="3" y="14" width="7" height="7" rx="1.4" />
                <rect x="14" y="14" width="7" height="7" rx="1.4" />
              </svg>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#FFF0D4]/15 bg-[#160805]/75 text-[#F4DEC0] transition hover:border-[#FFD043]/55 hover:text-white sm:h-8 sm:w-8"
            >
              {hud.muted ? (
                <svg className="h-3.5 w-3.5 text-[#E86A5E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M22 9l-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M19 5a10 10 0 0 1 0 14" />
                </svg>
              )}
            </button>
          </div>
        </header>
      )}

      {/* Frameless Live-Canvas Title Overlay (floats cleanly in the open upper chamber) */}
      {mode === 'title' && !drawerOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-4 pb-[10vh]">
          <div className="dd-float relative flex flex-col items-center text-center">
            {/* Compact horned emblem crest */}
            <svg
              className="mb-1 h-12 w-20 drop-shadow-[0_4px_0_#1D0906] sm:h-14 sm:w-24"
              viewBox="0 0 96 56"
              fill="none"
            >
              <path
                d="M28 30C18 22 14 10 18 4C24 11 32 16 38 18L28 30Z"
                fill="#FFE399"
                stroke="#1D0906"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M68 30C78 22 82 10 78 4C72 11 64 16 58 18L68 30Z"
                fill="#FFE399"
                stroke="#1D0906"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <circle cx="48" cy="33" r="19" fill="#E82E26" stroke="#1D0906" strokeWidth="3.5" />
              <path
                d="M35 30L45 34L36 37L35 30ZM61 30L51 34L60 37L61 30Z"
                fill="#FFF8E6"
              />
            </svg>

            <h1
              className="font-display text-[clamp(3.1rem,8.5vw,6.2rem)] leading-[0.9] tracking-tight text-[#FFF6E5] uppercase"
              style={{
                WebkitTextStroke: '3px #1E0A06',
                textShadow: '0 7px 0 #1E0A06, 0 14px 28px rgba(30, 10, 6, 0.42)',
              }}
            >
              DARE <span className="text-[#E82E26]">DEVIL</span>
            </h1>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-[#1E0A06] bg-[#2B120C]/90 px-3.5 py-1 text-[11px] font-extrabold tracking-[0.2em] text-[#FFD45C] uppercase shadow-[0_3px_0_#1E0A06]">
              <span>{TOTAL_LEVELS} CONTINUOUS STAGES</span>
            </div>
          </div>

          <div className="pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startPlay(hasProgress ? saveView.currentLevel : 1)}
              className="dd-btn-primary font-display cursor-pointer rounded-xl px-9 py-3.5 text-lg tracking-wider uppercase sm:text-xl"
            >
              {hasProgress ? `CONTINUE · ${String(saveView.currentLevel).padStart(2, '0')}` : 'PLAY'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundRef.current?.unlock();
                soundRef.current?.playClick();
                setDrawer(true);
              }}
              className="dd-btn-secondary font-display cursor-pointer rounded-xl px-6 py-3.5 text-base tracking-wider uppercase sm:text-lg"
            >
              STAGES
            </button>
          </div>

          {/* Minimal single-line keycap glyph hint */}
          <div className="mt-5 hidden items-center gap-3 text-[11px] font-bold tracking-wider text-[#2B110A]/85 uppercase sm:flex">
            <span className="rounded border border-[#2B110A]/45 bg-[#FFF4DF]/55 px-1.5 py-0.5 font-mono-num">
              A D / ← →
            </span>
            <span className="rounded border border-[#2B110A]/45 bg-[#FFF4DF]/55 px-1.5 py-0.5 font-mono-num">
              SPACE / W / ↑
            </span>
            <span className="rounded border border-[#2B110A]/45 bg-[#FFF4DF]/55 px-1.5 py-0.5 font-mono-num">
              R
            </span>
          </div>
        </div>
      )}

      {/* Stage 50 Victory Overlay */}
      {mode === 'victory' && !drawerOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140604]/70 p-4 backdrop-blur-[2px]">
          <div className="dd-pop-in flex w-full max-w-md flex-col items-center rounded-2xl border-2 border-[#FFD043]/75 bg-[#220D0A] px-6 py-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
            <svg className="mb-2 h-14 w-16 text-[#FFD447] drop-shadow-[0_3px_0_#140604]" viewBox="0 0 64 52" fill="currentColor">
              <path d="M8 42L4 14l16 12L32 6l12 20 16-12-4 28H8z" stroke="#140604" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <h2 className="font-display text-3xl tracking-tight text-[#FFF4E0] uppercase sm:text-4xl">
              {clearedCount >= TOTAL_LEVELS ? 'CROWNED' : 'STAGE 50 DONE'}
            </h2>
            <p className="mt-1 text-xs font-bold tracking-[0.18em] text-[#FFD45C] uppercase">
              {clearedCount}/{TOTAL_LEVELS} STAGES CLEARED
            </p>

            <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[#FFF0D4]/12 bg-[#160806] px-2 py-3">
                <div className="font-mono-num text-xl font-extrabold text-[#FF6B61]">
                  {saveView.totalDeaths}
                </div>
                <div className="mt-0.5 text-[10px] font-bold tracking-widest text-[#C4A282] uppercase">
                  Deaths
                </div>
              </div>
              <div className="rounded-xl border border-[#FFF0D4]/12 bg-[#160806] px-2 py-3">
                <div className="font-mono-num text-xl font-extrabold text-[#FFF4E0]">
                  {formatTime(saveView.totalTime)}
                </div>
                <div className="mt-0.5 text-[10px] font-bold tracking-widest text-[#C4A282] uppercase">
                  Time
                </div>
              </div>
              <div className="rounded-xl border border-[#FFF0D4]/12 bg-[#160806] px-2 py-3">
                <div className="font-mono-num text-xl font-extrabold text-[#FFD447]">
                  {zeroDeathCount}
                </div>
                <div className="mt-0.5 text-[10px] font-bold tracking-widest text-[#C4A282] uppercase">
                  Flawless
                </div>
              </div>
            </div>

            <div className="mt-7 flex w-full items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startPlay(1)}
                className="dd-btn-primary font-display flex-1 cursor-pointer rounded-xl py-3 text-sm tracking-wider uppercase"
              >
                Run Again
              </button>
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="dd-btn-secondary font-display flex-1 cursor-pointer rounded-xl py-3 text-sm tracking-wider uppercase"
              >
                Stages
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch Controls (shown only on touch devices during active play) */}
      {mode === 'playing' && isTouch && !drawerOpen && (
        <TouchControls
          onLeft={(down) => {
            soundRef.current?.unlock();
            keysRef.current.touchLeft = down;
          }}
          onRight={(down) => {
            soundRef.current?.unlock();
            keysRef.current.touchRight = down;
          }}
          onJump={(down) => {
            soundRef.current?.unlock();
            if (down && !keysRef.current.touchJump) {
              keysRef.current.jumpQueued = true;
              const p = stateRef.current.player;
              if (!p.alive && p.deathTimer >= DEATH_QUICK_RETRY && !transitionRef.current) {
                respawnCurrent();
              }
            }
            keysRef.current.touchJump = down;
          }}
        />
      )}

      {/* 50-Stage Map / Pause Drawer */}
      {drawerOpen && (
        <StageDrawer
          save={saveView}
          currentLevel={hud.levelId}
          isPlaying={mode === 'playing'}
          onSelect={(id) => startPlay(id)}
          onClose={() => {
            soundRef.current?.playClick();
            setDrawer(false);
          }}
          onToggleFreeSelect={toggleFreeSelect}
          onResetSave={resetSave}
          onGoTitle={goTitle}
        />
      )}
    </div>
  );
}

export default App;
