import { useState } from 'react';
import { ACT_PALETTES, ACTS } from '../game/constants';
import { LEVELS, TOTAL_LEVELS } from '../game/levels';
import { formatTime, getLevelProgress } from '../game/storage';
import type { SaveData } from '../game/types';

interface StageDrawerProps {
  save: SaveData;
  currentLevel: number;
  isPlaying: boolean;
  onSelect: (levelId: number) => void;
  onClose: () => void;
  onToggleFreeSelect: () => void;
  onResetSave: () => void;
  onGoTitle: () => void;
}

export function StageDrawer({
  save,
  currentLevel,
  isPlaying,
  onSelect,
  onClose,
  onToggleFreeSelect,
  onResetSave,
  onGoTitle,
}: StageDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  let clearedCount = 0;
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    if (save.levels[i]?.cleared) clearedCount++;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120604]/78 backdrop-blur-[3px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="dd-pop-in relative flex max-h-[92dvh] w-full max-w-[760px] flex-col rounded-2xl border-2 border-[#D99B38]/50 bg-[#220F0B] text-[#FFF4E2] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FFF0D4]/10 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg tracking-wider text-[#FFF4E2] sm:text-xl">
              STAGES
            </h2>
            <span className="font-mono-num rounded-md border border-[#FFD043]/35 bg-[#FFD043]/12 px-2 py-0.5 text-xs font-bold text-[#FFD666]">
              {clearedCount}/{TOTAL_LEVELS}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#E8CFAF]">
            <span className="font-mono-num hidden items-center gap-1.5 sm:inline-flex" title="Total Deaths">
              <svg className="h-3.5 w-3.5 text-[#E8322A]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.9 2 3 5.8 3 10.6c0 3 1.5 5.6 3.9 7.2V20a2 2 0 0 0 2 2h6.2a2 2 0 0 0 2-2v-2.2c2.4-1.6 3.9-4.2 3.9-7.2C21 5.8 17.1 2 12 2zm-3.2 11a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm6.4 0a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" />
              </svg>
              {save.totalDeaths}
            </span>
            <span className="font-mono-num hidden sm:inline" title="Total Time">
              {formatTime(save.totalTime)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close stages"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#FFF0D4]/15 bg-[#331812] text-[#FFF4E2] transition hover:border-[#FFD043]/60 hover:bg-[#462119]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        {/* 5 Acts × 10 Continuous Stages */}
        <div className="dd-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-6">
          {ACTS.map(({ act, range, title }) => {
            const pal = ACT_PALETTES[act];
            const actLevels = LEVELS.slice(range[0] - 1, range[1]);
            const actCleared = actLevels.filter((l) => save.levels[l.id]?.cleared).length;
            return (
              <div key={act}>
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-black/40"
                      style={{ backgroundColor: pal.bgTop }}
                    />
                    <span className="text-[#F5DEC0]">
                      ACT {['I', 'II', 'III', 'IV', 'V'][act - 1]} · {title}
                    </span>
                  </div>
                  <span className="font-mono-num text-[#C9A886]">
                    {actCleared}/10
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2">
                  {actLevels.map((lv) => {
                    const prog = getLevelProgress(save, lv.id);
                    const unlocked = save.freeSelect || lv.id <= save.highestUnlocked || prog.cleared;
                    const isCurrent = lv.id === currentLevel;
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && onSelect(lv.id)}
                        title={
                          unlocked
                            ? `${String(lv.id).padStart(2, '0')} · ${lv.name}${prog.deaths ? ` (${prog.deaths} deaths)` : ''}`
                            : `Stage ${String(lv.id).padStart(2, '0')} — Locked`
                        }
                        className={[
                          'group relative flex h-11 flex-col items-center justify-center rounded-lg border text-xs font-bold transition sm:h-12',
                          !unlocked
                            ? 'cursor-not-allowed border-[#FFF0D4]/6 bg-[#170A07] text-[#6A4A3D]'
                            : prog.cleared
                              ? 'cursor-pointer border-[#FFD043]/65 bg-[#3A2312] text-[#FFE082] hover:-translate-y-0.5 hover:bg-[#4C2E17]'
                              : prog.skipped
                                ? 'cursor-pointer border-[#E88A3E]/50 bg-[#2E1911] text-[#F2B179] hover:-translate-y-0.5 hover:bg-[#3E2217]'
                                : 'cursor-pointer border-[#FFF0D4]/18 bg-[#311711] text-[#FFF4E2] hover:-translate-y-0.5 hover:border-[#FFF0D4]/45 hover:bg-[#442018]',
                          isCurrent ? 'ring-2 ring-[#E8322A] ring-offset-1 ring-offset-[#220F0B]' : '',
                        ].join(' ')}
                      >
                        <span className="font-mono-num text-[13px] leading-none">
                          {String(lv.id).padStart(2, '0')}
                        </span>
                        {unlocked && prog.deaths > 0 && (
                          <span className="font-mono-num mt-0.5 text-[9px] leading-none text-[#E0B796]/70">
                            ×{prog.deaths > 99 ? '99+' : prog.deaths}
                          </span>
                        )}
                        {!unlocked && (
                          <svg className="mt-0.5 h-2.5 w-2.5 opacity-45" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm-7-2a2 2 0 1 1 4 0v2h-4V7z" />
                          </svg>
                        )}
                        {prog.cleared && (
                          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#FFD043]" />
                        )}
                        {!prog.cleared && prog.skipped && (
                          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#E88A3E]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FFF0D4]/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFreeSelect}
              className={[
                'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase transition',
                save.freeSelect
                  ? 'border-[#FFD043]/70 bg-[#FFD043]/16 text-[#FFE082]'
                  : 'border-[#FFF0D4]/15 bg-[#2E1510] text-[#D7B899] hover:border-[#FFF0D4]/35',
              ].join(' ')}
            >
              <span
                className={[
                  'h-2 w-2 rounded-full transition',
                  save.freeSelect ? 'bg-[#FFD043]' : 'bg-[#6F4E41]',
                ].join(' ')}
              />
              Free Select
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                } else {
                  setConfirmReset(false);
                  onResetSave();
                }
              }}
              onMouseLeave={() => confirmReset && setConfirmReset(false)}
              className={[
                'cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase transition',
                confirmReset
                  ? 'border-[#E8322A] bg-[#E8322A] text-white'
                  : 'border-[#FFF0D4]/12 bg-transparent text-[#B89478] hover:border-[#E8322A]/50 hover:text-[#FF9E98]',
              ].join(' ')}
            >
              {confirmReset ? 'Confirm Reset' : 'Reset'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoTitle}
              className="cursor-pointer rounded-lg border border-[#FFF0D4]/15 bg-[#2E1510] px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#E8CFAF] uppercase transition hover:bg-[#411E17]"
            >
              Title
            </button>
            <button
              type="button"
              onClick={onClose}
              className="dd-btn-primary cursor-pointer rounded-lg px-4 py-1.5 text-[11px] font-bold tracking-wider uppercase"
            >
              {isPlaying ? 'Resume' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
