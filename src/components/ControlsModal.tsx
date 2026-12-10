import React from 'react';
import { t } from '../game/i18n';
import { KeyboardLayout, Lang } from '../game/types';

interface Props {
  lang: Lang;
  kbLayout: KeyboardLayout;
  onClose: () => void;
}

export const ControlsModal: React.FC<Props> = ({ lang, kbLayout, onClose }) => {
  const moveP1 = kbLayout === 'azerty' ? 'Z Q S D' : 'W A S D';

  const rows = [
    { action: lang === 'fr' ? 'Déplacement / Saut / Accroupi' : 'Move / Jump / Crouch', p1: `${moveP1} (or Arrows in 1P)`, p2: '↑ ← ↓ →', pad: 'D-Pad / Left Stick' },
    { action: lang === 'fr' ? 'Garde (bloquer)' : 'Guard / Block', p1: 'Hold Back (away)', p2: 'Hold Back (away)', pad: 'Hold Back' },
    { action: 'Shunpo / Sonído Dash', p1: 'Double-tap → or ←', p2: 'Double-tap → or ←', pad: 'Double-tap → or ←' },
    { action: '[A] Light Attack (3-hit chain)', p1: 'C', p2: 'J', pad: 'X / Square' },
    { action: '[B] Heavy Attack (directional)', p1: 'V', p2: 'K', pad: 'Y / Triangle' },
    { action: '[C] Special / Getsuga / Cero', p1: 'B', p2: 'L', pad: 'B / Circle' },
    { action: '[P] Throw & Throw Tech', p1: 'F', p2: 'U', pad: 'A / Cross' },
    { action: '[U] Ultimate (1 Reiatsu Bar)', p1: 'G', p2: 'I', pad: 'LB / LT' },
    { action: '[M] Bankai / Max Ultimate (2 Bars)', p1: 'H', p2: 'O', pad: 'RB / RT' },
  ];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#03081c]/90 p-4">
      <div className="sf2-panel flex max-h-[600px] w-full max-w-[820px] flex-col text-[#f0f4ff]">
        <div className="flex items-center justify-between border-b-2 border-[#ffe135] bg-[#061244] px-4 py-3">
          <h2 className="sf2-title-text text-sm font-bold italic tracking-wider">
            {t(lang, 'controlsTitle')}
          </h2>
          <button
            onClick={onClose}
            className="cursor-pointer border-2 border-[#ffe135] bg-[#112e96] px-3 py-1.5 text-xs font-bold text-[#ffe135] transition-colors hover:bg-[#ffe135] hover:text-[#08123b]"
          >
            {t(lang, 'back')} [ESC]
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          <table className="mb-5 w-full border-collapse text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#342954] text-[#a69ec4]">
                <th className="py-2 pr-3">ACTION</th>
                <th className="py-2 pr-3 text-[#3fe0ff]">PLAYER 1</th>
                <th className="py-2 pr-3 text-[#ff6666]">PLAYER 2 (LOCAL)</th>
                <th className="py-2 text-[#ffd23f]">GAMEPAD</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.action} className="border-b border-[#221b3a]">
                  <td className="py-2 pr-3 text-[#eceaf7]">{r.action}</td>
                  <td className="py-2 pr-3 font-bold text-[#9ff3ff]">{r.p1}</td>
                  <td className="py-2 pr-3 font-bold text-[#ffb0b0]">{r.p2}</td>
                  <td className="py-2 text-[#ffe45e]">{r.pad}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid grid-cols-1 gap-3 border-t border-[#342954] pt-4 text-[11px] leading-relaxed text-[#cfc4dc] md:grid-cols-2">
            <div>
              <h3 className="mb-1 text-xs font-bold text-[#ffd23f]">COMBOS & MOTION INPUTS</h3>
              <p>
                Chain <strong className="text-white">[A] → [A] → [A]</strong> for an automatic 3-hit combo, then cancel on hit into{' '}
                <strong className="text-white">[C] Special</strong> or <strong className="text-white">[U] / [M] Bankai</strong>.
                Directions (<strong className="text-white">→ ← ↑ ↓</strong>) and classic quarter-circles (<strong className="text-white">↓↘→ [C]</strong>, <strong className="text-white">→↓↘ [C]</strong>, <strong className="text-white">↓↙← [C]</strong>) trigger unique Bleach techniques.
              </p>
            </div>
            <div>
              <h3 className="mb-1 text-xs font-bold text-[#ffd23f]">DEFENSE, GUARD BREAK & TRAINING</h3>
              <p>
                Hold away from your opponent to block high/mid attacks, or hold down-back to block lows. Blocking drains your{' '}
                <strong className="text-[#7fe3ff]">Guard Gauge</strong>—if emptied, you suffer <strong className="text-[#ff5555]">GUARD BREAK</strong>.
                Press <strong className="text-white">[P]</strong> when grabbed to Throw Tech. In Training, press <strong className="text-white">TAB</strong> to switch Dummy behavior and <strong className="text-white">1</strong> to toggle Hitboxes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
