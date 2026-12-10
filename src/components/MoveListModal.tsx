import React, { useEffect, useRef, useState } from 'react';
import { FIGHTERS, getFighter } from '../game/characters';
import { t } from '../game/i18n';
import { drawFighterPortrait } from '../game/sprites';
import { sound } from '../game/audio';
import { FighterDef, Lang, MoveSlot } from '../game/types';

interface Props {
  initialFighterId: string;
  lang: Lang;
  onClose: () => void;
}

const DISPLAY_SLOTS: Array<{ group: string; slots: MoveSlot[] }> = [
  { group: 'ULTIMATES / BANKAI', slots: ['ultimate1', 'ultimate2'] },
  {
    group: 'SPECIAL MOVES',
    slots: ['specialN', 'specialFwd', 'specialBack', 'specialUp', 'specialDown', 'airSpecial'],
  },
  {
    group: 'NORMAL MOVES',
    slots: ['light1', 'light2', 'light3', 'crouchLight', 'heavy', 'fwdHeavy', 'backHeavy', 'upHeavy', 'crouchHeavy', 'airLight', 'airHeavy'],
  },
  { group: 'THROWS', slots: ['throwFwd', 'throwBack'] },
];

const FighterPortraitCanvas: React.FC<{ fighter: FighterDef; size: number }> = ({ fighter, size }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const render = () => {
      const ctx = ref.current?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, size * 2, size * 2);
        drawFighterPortrait(ctx, fighter, 0, 0, size * 2, false);
      }
    };
    render();
    // Re-render shortly in case portrait sheet was still decoding
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(render);
    }, 250);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [fighter, size]);

  return (
    <canvas
      ref={ref}
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      className="shrink-0 border border-[#ffd23f]/70 bg-[#0b0816]"
    />
  );
};

export const MoveListModal: React.FC<Props> = ({ initialFighterId, lang, onClose }) => {
  const [selectedId, setSelectedId] = useState(initialFighterId);
  const fighter = getFighter(selectedId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown') {
        e.preventDefault();
        sound.menuMove();
        setSelectedId((prev) => {
          const idx = FIGHTERS.findIndex((f) => f.id === prev);
          return FIGHTERS[(idx + 1) % FIGHTERS.length].id;
        });
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.key === 'ArrowUp') {
        e.preventDefault();
        sound.menuMove();
        setSelectedId((prev) => {
          const idx = FIGHTERS.findIndex((f) => f.id === prev);
          return FIGHTERS[(idx - 1 + FIGHTERS.length) % FIGHTERS.length].id;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#03081c]/90 p-4">
      <div className="sf2-panel flex h-full max-h-[660px] w-full max-w-[980px] flex-col text-[#f0f4ff]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#ffe135] bg-[#061244] px-4 py-3">
          <div>
            <h2 className="sf2-title-text text-sm font-bold italic tracking-wider">
              {fighter.name.toUpperCase()} — {fighter.title[lang].toUpperCase()}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#9eb4eb]">
              {fighter.faction} · {fighter.archetype} · {t(lang, 'frameDataNote')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer border-2 border-[#ffe135] bg-[#112e96] px-3 py-1.5 text-xs font-bold text-[#ffe135] transition-colors hover:bg-[#ffe135] hover:text-[#08123b]"
          >
            {t(lang, 'back')} [ESC]
          </button>
        </div>

        {/* Body split: Roster list + Move Table */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[220px_1fr]">
          {/* Fighter Selector Sidebar */}
          <div className="overflow-y-auto border-b border-[#3b61d1] bg-[#06113e] p-2 md:border-r md:border-b-0">
            <div className="grid grid-cols-3 gap-1 md:grid-cols-1">
              {FIGHTERS.map((f) => {
                const active = f.id === selectedId;
                return (
                  <button
                    key={f.id}
                    onClick={() => setSelectedId(f.id)}
                    className={`flex cursor-pointer items-center justify-between px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                      active
                        ? 'bg-[#ffe135] font-bold text-[#08123b]'
                        : 'text-[#d4e2ff] hover:bg-[#1434a4]'
                    }`}
                  >
                    <span className="truncate">{f.shortName}</span>
                    <span
                      className="ml-2 h-2 w-2 shrink-0"
                      style={{ backgroundColor: active ? '#120b00' : f.visuals.reiatsu }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Moves & Frame Data */}
          <div className="overflow-y-auto p-4">
            {/* Anime Portrait Hero + Stats strip */}
            <div className="mb-4 flex flex-wrap items-center gap-4 border-b border-[#2b2248] pb-4">
              <FighterPortraitCanvas fighter={fighter} size={88} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[#a69ec4]">{t(lang, 'life')}</span>
                    <span className="font-mono font-bold text-[#4ade80] tabular-nums">{fighter.stats.life}/10</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#a69ec4]">{t(lang, 'speed')}</span>
                    <span className="font-mono font-bold text-[#3fe0ff] tabular-nums">{fighter.stats.speed}/10</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#a69ec4]">{t(lang, 'power')}</span>
                    <span className="font-mono font-bold text-[#ff7a1a] tabular-nums">{fighter.stats.power}/10</span>
                  </div>
                </div>
                <p className="text-xs italic text-[#cfc4dc]">"{fighter.quote[lang]}"</p>
              </div>
            </div>

            {DISPLAY_SLOTS.map((section) => (
              <div key={section.group} className="mb-5">
                <h3 className="mb-2 text-xs font-bold tracking-wider text-[#ffd23f]">
                  {section.group}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#342954] text-[#a69ec4]">
                        <th className="py-1.5 pr-3">INPUT</th>
                        <th className="py-1.5 pr-3">TECHNIQUE</th>
                        <th className="py-1.5 pr-3 text-right">DMG</th>
                        <th className="py-1.5 pr-3 text-right">START</th>
                        <th className="py-1.5 pr-3 text-right">ACT</th>
                        <th className="py-1.5 pr-3 text-right">REC</th>
                        <th className="py-1.5 text-right">NOTES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {section.slots.map((slot) => {
                        const mv = fighter.moves[slot];
                        const notes: string[] = [];
                        if (mv.meterCost) notes.push(`${mv.meterCost / 100} BAR`);
                        if (mv.low) notes.push('LOW');
                        if (mv.overhead) notes.push('OVERHEAD');
                        if (mv.unblockable) notes.push('THROW');
                        if (mv.armor) notes.push('ARMOR');
                        if (mv.invulnStartup) notes.push('INVULN');
                        if (mv.knockdown) notes.push('KD');
                        if (mv.kind === 'teleport') notes.push('SHUNPO');
                        return (
                          <tr key={slot} className="border-b border-[#221b3a]/80 hover:bg-[#1a1330]">
                            <td className="py-1.5 pr-3 font-bold text-[#ffd23f] whitespace-nowrap">
                              {mv.inputLabel}
                            </td>
                            <td className="py-1.5 pr-3 text-[#ffffff]">{mv.name}</td>
                            <td className="py-1.5 pr-3 text-right text-[#ff9a1f]">{mv.damage}</td>
                            <td className="py-1.5 pr-3 text-right text-[#7fd4ff]">{mv.startup}f</td>
                            <td className="py-1.5 pr-3 text-right text-[#4ade80]">{mv.active}f</td>
                            <td className="py-1.5 pr-3 text-right text-[#cfc4dc]">{mv.recovery}f</td>
                            <td className="py-1.5 text-right text-[10px] text-[#a69ec4]">
                              {notes.join(' · ') || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
