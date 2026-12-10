import React, { useEffect, useRef, useState } from 'react';
import { getFighter } from '../game/characters';
import { t } from '../game/i18n';
import { drawFighterPortrait } from '../game/sprites';
import { FighterDef, Lang, MatchConfig } from '../game/types';
import { sound } from '../game/audio';

export interface MatchEndedSummary {
  winner: 0 | 1 | 'draw';
  roundsWon: [number, number];
  arcadeCleared?: boolean;
  hardcoreCleared?: boolean;
}

interface Props {
  summary: MatchEndedSummary;
  cfg: MatchConfig;
  lang: Lang;
  onRematch: () => void;
  onChangeCharacters: () => void;
  onQuit: () => void;
}

const ResultPortrait: React.FC<{
  fighter: FighterDef;
  defeated?: boolean;
  mirror?: boolean;
}> = ({ fighter, defeated = false, mirror = false }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const canvas = ref.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx || !canvas) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawFighterPortrait(ctx, fighter, 0, 0, canvas.width, mirror);
    };
    render();
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(render);
    }, 200);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [fighter, mirror]);

  return (
    <div
      className={`relative aspect-square w-24 shrink-0 overflow-hidden sm:w-32 ${
        defeated
          ? 'border-2 border-[#c81e1e] bg-[#070d28]'
          : 'border-2 border-white bg-[#0a1d66] shadow-[0_0_24px_rgba(255,225,53,0.42)]'
      }`}
    >
      <canvas
        ref={ref}
        width={256}
        height={256}
        className={`h-full w-full ${
          defeated ? 'grayscale brightness-60 contrast-125' : ''
        }`}
      />
      {defeated && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#540808]/75 via-transparent to-[#050b24]/45" />
      )}
    </div>
  );
};

export const MatchResultModal: React.FC<Props> = ({
  summary,
  cfg,
  lang,
  onRematch,
  onChangeCharacters,
  onQuit,
}) => {
  const f1 = getFighter(cfg.p1Id);
  const f2 = getFighter(cfg.p2Id);
  const p2Tag = cfg.mode === 'vsLocal' || cfg.mode === 'online' ? '2P' : 'CPU';

  const isDraw = summary.winner === 'draw';
  const isArcadeNext =
    cfg.mode === 'arcade' && summary.winner === 0 && !summary.arcadeCleared;
  const canPrimary = !(cfg.mode === 'arcade' && cfg.hardcore && summary.winner === 1);

  // Arrange cards so Winner is always highlighted on the left and Loser on the right
  const leftSide: 0 | 1 = summary.winner === 1 ? 1 : 0;
  const rightSide: 0 | 1 = leftSide === 0 ? 1 : 0;
  const leftFighter = leftSide === 0 ? f1 : f2;
  const rightFighter = rightSide === 0 ? f1 : f2;
  const leftRole = leftSide === 0 ? '1P' : p2Tag;
  const rightRole = rightSide === 0 ? '1P' : p2Tag;
  const leftScore = summary.roundsWon[leftSide];
  const rightScore = summary.roundsWon[rightSide];

  const actions: Array<{
    id: 'primary' | 'change' | 'quit';
    label: string;
    onClick: () => void;
    variant: 'gold' | 'neutral' | 'danger';
  }> = [];

  if (canPrimary) {
    actions.push({
      id: 'primary',
      label: isArcadeNext ? `▶ ${t(lang, 'nextBattle')}` : `↻ ${t(lang, 'rematch')}`,
      onClick: onRematch,
      variant: 'gold',
    });
  }
  actions.push({
    id: 'change',
    label: t(lang, 'changeCharacters'),
    onClick: onChangeCharacters,
    variant: 'neutral',
  });
  actions.push({
    id: 'quit',
    label: t(lang, 'quit'),
    onClick: onQuit,
    variant: 'danger',
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  // Keyboard navigation inside the Post-Match Victory Screen
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key;
      const len = actionsRef.current.length;
      if (len === 0) return;

      if (
        code === 'ArrowRight' ||
        code === 'KeyD' ||
        code === 'ArrowDown' ||
        code === 'KeyS' ||
        key === 'ArrowRight' ||
        key === 'ArrowDown'
      ) {
        e.preventDefault();
        e.stopPropagation();
        sound.menuMove();
        setSelectedIdx((i) => (i + 1) % len);
      } else if (
        code === 'ArrowLeft' ||
        code === 'KeyA' ||
        code === 'ArrowUp' ||
        code === 'KeyW' ||
        key === 'ArrowLeft' ||
        key === 'ArrowUp'
      ) {
        e.preventDefault();
        e.stopPropagation();
        sound.menuMove();
        setSelectedIdx((i) => (i - 1 + len) % len);
      } else if (
        code === 'Enter' ||
        code === 'NumpadEnter' ||
        code === 'Space' ||
        code === 'KeyC' ||
        code === 'KeyJ' ||
        key === 'Enter'
      ) {
        e.preventDefault();
        e.stopPropagation();
        sound.menuConfirm();
        actionsRef.current[selectedIdxRef.current]?.onClick();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#03081c]/85 p-3 backdrop-blur-[2px]">
      <div className="sf2-panel w-full max-w-[680px] text-[#f0f4ff]">
        {/* Top Street Fighter II Victory Header */}
        <div className="flex flex-col items-center border-b-2 border-[#ffe135] bg-[#061244] px-4 py-2.5 text-center">
          <div className="text-[10px] font-bold tracking-[0.24em] text-[#9eb4eb]">
            {t(lang, 'matchResult')}
          </div>
          {summary.hardcoreCleared ? (
            <div className="sf2-title-text mt-0.5 text-sm font-bold italic tracking-widest sm:text-lg">
              ★ {t(lang, 'hardcoreCleared')} ★
            </div>
          ) : summary.arcadeCleared ? (
            <div className="sf2-title-text mt-0.5 text-sm font-bold italic tracking-widest sm:text-lg">
              ★ {t(lang, 'arcadeCleared')} ★
            </div>
          ) : (
            <div className="sf2-title-text mt-0.5 text-base font-bold italic tracking-widest sm:text-xl">
              {isDraw
                ? t(lang, 'draw')
                : `${leftFighter.name.toUpperCase()} ${t(lang, 'wins')}`}
            </div>
          )}
          {cfg.mode === 'arcade' && !summary.arcadeCleared && summary.winner === 0 && (
            <div className="mt-0.5 text-[10px] tracking-wider text-[#ffe866]">
              STAGE {(cfg.arcadeStageIndex ?? 0) + 1} / {cfg.arcadeOpponents?.length ?? 6} CLEARED
            </div>
          )}
        </div>

        {/* Winner & Defeated Character Portraits (SF2 Classic Post-Fight Screen) */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3.5 sm:gap-4 sm:px-6">
          {/* Winner Card */}
          <div className="flex flex-col items-center border-2 border-[#ffe135] bg-gradient-to-b from-[#163cb5]/65 to-[#061240] p-3 text-center">
            <div className="mb-2 flex w-full items-center justify-between text-[10px] font-bold tracking-wider">
              <span className="text-[#ffe135]">
                {isDraw ? leftRole : `★ ${t(lang, 'winner')}`}
              </span>
              <span className="text-[#5ce1ff]">{leftRole}</span>
            </div>
            <ResultPortrait fighter={leftFighter} defeated={false} mirror={false} />
            <div className="mt-2 text-xs font-bold tracking-wide text-white sm:text-sm">
              {leftFighter.name}
            </div>
            <div className="text-[10px] text-[#b8cdf8]">{leftFighter.title[lang]}</div>
          </div>

          {/* Center Final Score */}
          <div className="flex flex-col items-center justify-center px-1 text-center">
            <div className="text-[9px] font-bold tracking-widest text-[#9eb4eb]">
              {t(lang, 'finalScore')}
            </div>
            <div className="mt-1 flex items-center gap-2 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              <span className="text-[#ffe135]">{leftScore}</span>
              <span className="text-sm text-[#6088ff]">—</span>
              <span className={isDraw ? 'text-[#ffe135]' : 'text-[#ff4d4d]'}>{rightScore}</span>
            </div>
          </div>

          {/* Defeated Card (Classic bruised/darkened SF2 loser portrait) */}
          <div className="flex flex-col items-center border-2 border-[#a81a1a] bg-gradient-to-b from-[#4c0d14]/60 to-[#061240] p-3 text-center">
            <div className="mb-2 flex w-full items-center justify-between text-[10px] font-bold tracking-wider">
              <span className="text-[#ff5959]">
                {isDraw ? rightRole : t(lang, 'defeated')}
              </span>
              <span className="text-[#9eb4eb]">{rightRole}</span>
            </div>
            <ResultPortrait fighter={rightFighter} defeated={!isDraw} mirror={true} />
            <div className="mt-2 text-xs font-bold tracking-wide text-[#c8d4f0] sm:text-sm">
              {rightFighter.name}
            </div>
            <div className="text-[10px] text-[#8ba0d6]">{rightFighter.title[lang]}</div>
          </div>
        </div>

        {/* Classic Street Fighter II Winner Victory Quote Strip */}
        {!isDraw && (
          <div className="mx-4 mb-3 border border-[#4c72e0] bg-[#050e36] px-4 py-2 text-center sm:mx-6">
            <p className="text-[11px] font-bold tracking-wide text-[#ffe866] sm:text-xs">
              "{leftFighter.quote[lang]}"
            </p>
          </div>
        )}

        {/* Post-Match Arcade Menu Actions */}
        <div className="border-t-2 border-[#3b61d1] bg-[#061244] px-4 py-3">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {actions.map((act, idx) => {
              const focused = idx === selectedIdx;
              const styleClass =
                act.variant === 'gold'
                  ? focused
                    ? 'border-white bg-[#ffe135] text-[#08123b] shadow-[0_0_18px_rgba(255,225,53,0.5)]'
                    : 'border-[#ffe135] bg-[#1434a4] text-[#ffe135] hover:bg-[#ffe135] hover:text-[#08123b]'
                  : act.variant === 'danger'
                  ? focused
                    ? 'border-white bg-[#e62212] text-white'
                    : 'border-[#4d6cd6] bg-[#0a1b5c] text-[#d4e2ff] hover:border-[#ff4d4d] hover:text-white'
                  : focused
                  ? 'border-[#ffe135] bg-[#1b46cc] text-white'
                  : 'border-[#4d6cd6] bg-[#0a1b5c] text-[#f0f4ff] hover:border-[#ffe135]';

              return (
                <button
                  key={act.id}
                  onMouseEnter={() => {
                    if (selectedIdx !== idx) {
                      setSelectedIdx(idx);
                      sound.menuMove();
                    }
                  }}
                  onClick={() => {
                    sound.menuConfirm();
                    act.onClick();
                  }}
                  className={`cursor-pointer border-2 px-4 py-2 text-xs font-bold tracking-wider whitespace-nowrap transition-transform ${
                    focused ? 'scale-[1.03]' : ''
                  } ${styleClass}`}
                >
                  {act.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 text-center text-[9px] tracking-wider text-[#9eb4eb]">
            ← → SELECT · ENTER CONFIRM
          </div>
        </div>
      </div>
    </div>
  );
};
