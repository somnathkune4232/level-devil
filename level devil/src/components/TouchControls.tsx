import type { PointerEvent } from 'react';

interface TouchControlsProps {
  onLeft: (down: boolean) => void;
  onRight: (down: boolean) => void;
  onJump: (down: boolean) => void;
}

export function TouchControls({ onLeft, onRight, onJump }: TouchControlsProps) {
  const bind = (fn: (down: boolean) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      fn(true);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      fn(false);
    },
    onPointerCancel: () => fn(false),
    onLostPointerCapture: () => fn(false),
  });

  const padCls =
    'flex h-15 w-16 items-center justify-center rounded-2xl border-2 border-[#FFF0D4]/25 bg-[#1E0C08]/75 text-[#FFF4E2] shadow-[0_4px_0_rgba(0,0,0,0.55)] backdrop-blur-xs active:translate-y-0.5 active:border-[#FFD043]/80 active:bg-[#E8322A]/85';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex items-center gap-3">
        <button type="button" aria-label="Move left" className={padCls} {...bind(onLeft)}>
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button type="button" aria-label="Move right" className={padCls} {...bind(onRight)}>
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      <div className="pointer-events-auto">
        <button
          type="button"
          aria-label="Jump"
          className="flex h-16 w-24 items-center justify-center rounded-2xl border-2 border-[#FFD043]/55 bg-[#C9241E]/85 text-[#FFF6E6] shadow-[0_4px_0_rgba(0,0,0,0.6)] backdrop-blur-xs active:translate-y-0.5 active:bg-[#E8322A]"
          {...bind(onJump)}
        >
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
