import React, { useState } from 'react';
import { FIGHTERS, getFighter } from '../game/characters';
import { sound } from '../game/audio';
import {
  FighterProfile,
  HANDLE_PATTERN,
  OnlineMatchRecord,
  sanitizeHandle,
} from '../firebase';
import { Lang } from '../game/types';

interface OnlineAccountGateProps {
  lang: Lang;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  onSignIn: () => void;
  onBack: () => void;
}

export const OnlineAccountGate: React.FC<OnlineAccountGateProps> = ({
  lang,
  authReady,
  authLoading,
  authError,
  onSignIn,
  onBack,
}) => {
  const isFr = lang === 'fr';
  return (
    <div className="space-y-4 py-2 text-center">
      <div className="border border-[#ffe135]/50 bg-[#08133a]/90 px-4 py-4">
        <div className="mb-1 text-xs font-bold tracking-wider text-[#ffe135]">
          {isFr ? 'COMPTE REQUIS POUR MATCH RAPIDE & CLASSEMENT' : 'SIGN IN FOR QUICK MATCH & LEADERBOARD'}
        </div>
        <p className="mx-auto max-w-md text-[11px] leading-relaxed text-[#c6d6fa]">
          {isFr
            ? 'Les salons privés (Créer / Rejoindre un salon) fonctionnent sans connexion. Connectez-vous avec Google pour le Match Rapide, votre pseudo de combattant, vos stats V/D et le classement.'
            : 'Private rooms (Create & Join Room) work without signing in. Sign in with Google for Quick Match, your custom fighter handle, win/loss stats, and the online leaderboard.'}
        </p>

        <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <button
            type="button"
            disabled={!authReady || authLoading}
            onClick={() => {
              sound.menuConfirm();
              onSignIn();
            }}
            className="cursor-pointer border-2 border-[#ffffff] bg-[#ffe135] px-5 py-2.5 text-xs font-bold tracking-wide text-[#140d00] shadow-[0_0_16px_rgba(255,225,53,0.35)] transition hover:bg-[#fff08a] disabled:opacity-50"
          >
            {authLoading
              ? isFr
                ? 'CONNEXION...'
                : 'SIGNING IN...'
              : isFr
              ? 'SE CONNECTER AVEC GOOGLE'
              : 'SIGN IN WITH GOOGLE'}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.menuBack();
              onBack();
            }}
            className="cursor-pointer border border-[#4a62a8] px-4 py-2.5 text-xs text-[#b8cdf8] hover:border-[#ffe135] hover:text-[#ffe135]"
          >
            {isFr ? 'RETOUR AU MENU' : 'BACK TO MENU'}
          </button>
        </div>

        {authError && (
          <div className="mt-3 text-[11px] text-[#ff7373]">{authError}</div>
        )}
      </div>
    </div>
  );
};

interface OnlineProfileBarProps {
  lang: Lang;
  profile: FighterProfile;
  activeTab: 'lobby' | 'leaderboard';
  onTabChange: (tab: 'lobby' | 'leaderboard') => void;
  onSaveProfile: (handle: string, favoriteFighterId: string) => Promise<void>;
  onSignOut: () => void;
}

export const OnlineProfileBar: React.FC<OnlineProfileBarProps> = ({
  lang,
  profile,
  activeTab,
  onTabChange,
  onSaveProfile,
  onSignOut,
}) => {
  const isFr = lang === 'fr';
  const [editing, setEditing] = useState(false);
  const [handleInput, setHandleInput] = useState(profile.handle);
  const [favInput, setFavInput] = useState(profile.favoriteFighterId);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    const trimmed = handleInput.trim();
    if (trimmed.length < 2 || trimmed.length > 24 || !HANDLE_PATTERN.test(trimmed)) {
      setErr(
        isFr
          ? '2 à 24 caractères (lettres, chiffres, espaces, _ ou -)'
          : '2–24 characters (letters, numbers, spaces, _ or -)'
      );
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      await onSaveProfile(sanitizeHandle(trimmed, profile.handle), favInput);
      sound.menuConfirm();
      setEditing(false);
    } catch {
      setErr(isFr ? 'Échec de la mise à jour' : 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-3 border border-[#3251b8] bg-[#071133]/90 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center border border-[#ffe135] bg-[#142d8a] text-xs font-bold text-[#ffe135]">
            {profile.handle.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#ffffff]">{profile.handle}</span>
              <span className="border border-[#ffe135]/70 bg-[#ffe135]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ffe866]">
                {profile.rating} RP
              </span>
            </div>
            <div className="text-[10px] text-[#9eb7ef]">
              {profile.wins}W - {profile.losses}L · MAIN: {getFighter(profile.favoriteFighterId).shortName}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.menuMove();
              onTabChange(activeTab === 'lobby' ? 'leaderboard' : 'lobby');
            }}
            className={`cursor-pointer border px-2.5 py-1 text-[10px] font-bold transition ${
              activeTab === 'leaderboard'
                ? 'border-[#ffe135] bg-[#ffe135] text-[#140d00]'
                : 'border-[#3fe0ff]/70 bg-[#3fe0ff]/10 text-[#9ff3ff] hover:bg-[#3fe0ff]/25'
            }`}
          >
            {activeTab === 'leaderboard'
              ? isFr
                ? 'SALON EN LIGNE'
                : 'ONLINE LOBBY'
              : isFr
              ? 'CLASSEMENT'
              : 'LEADERBOARD'}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.menuMove();
              setHandleInput(profile.handle);
              setFavInput(profile.favoriteFighterId);
              setErr(null);
              setEditing((v) => !v);
            }}
            className="cursor-pointer border border-[#4a62a8] px-2.5 py-1 text-[10px] font-bold text-[#d4e2ff] hover:border-[#ffe135] hover:text-[#ffe135]"
          >
            {editing ? (isFr ? 'FERMER' : 'CLOSE') : isFr ? 'PROFIL' : 'EDIT'}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.menuBack();
              onSignOut();
            }}
            className="cursor-pointer border border-[#ff6666]/50 px-2 py-1 text-[10px] text-[#ff9b9b] hover:border-[#ff6666] hover:bg-[#ff6666]/15"
          >
            {isFr ? 'DÉCONNEXION' : 'SIGN OUT'}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-2.5 border-t border-[#223985] pt-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              maxLength={24}
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              placeholder={isFr ? 'Pseudo' : 'Fighter Handle'}
              className="border border-[#3d59b8] bg-[#050b24] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#ffe135]"
            />
            <select
              value={favInput}
              onChange={(e) => setFavInput(e.target.value)}
              className="border border-[#3d59b8] bg-[#050b24] px-2 py-1.5 text-xs text-white outline-none focus:border-[#ffe135]"
            >
              {FIGHTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="cursor-pointer border border-[#ffe135] bg-[#ffe135] px-3 py-1.5 text-xs font-bold text-[#140d00] hover:bg-[#fff08a] disabled:opacity-50"
            >
              {saving ? '...' : isFr ? 'ENREGISTRER' : 'SAVE PROFILE'}
            </button>
          </div>
          {err && <div className="mt-1.5 text-[10px] text-[#ff7373]">{err}</div>}
        </div>
      )}
    </div>
  );
};

interface OnlineLeaderboardPanelProps {
  lang: Lang;
  currentUid: string;
  leaderboard: FighterProfile[];
  history: OnlineMatchRecord[];
  loading: boolean;
  onRefresh: () => void;
}

export const OnlineLeaderboardPanel: React.FC<OnlineLeaderboardPanelProps> = ({
  lang,
  currentUid,
  leaderboard,
  history,
  loading,
  onRefresh,
}) => {
  const isFr = lang === 'fr';
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-bold tracking-wider text-[#ffe135]">
          {isFr ? 'TOP COMBATTANTS EN LIGNE' : 'TOP ONLINE FIGHTERS'}
        </div>
        <button
          type="button"
          onClick={() => {
            sound.menuMove();
            onRefresh();
          }}
          className="cursor-pointer border border-[#3fe0ff]/60 px-2 py-0.5 text-[10px] text-[#9ff3ff] hover:bg-[#3fe0ff]/20"
        >
          {loading ? '...' : isFr ? 'ACTUALISER' : 'REFRESH'}
        </button>
      </div>

      <div className="max-h-40 overflow-y-auto border border-[#223985] bg-[#050b24]">
        {leaderboard.length === 0 ? (
          <div className="p-3 text-center text-[11px] text-[#9eb7ef]">
            {loading
              ? isFr
                ? 'Chargement...'
                : 'Loading leaderboard...'
              : isFr
              ? 'Aucun joueur classé pour le moment.'
              : 'No ranked fighters yet. Play an online match!'}
          </div>
        ) : (
          <table className="w-full text-left text-[11px]">
            <thead className="border-b border-[#223985] bg-[#0b194d] text-[10px] text-[#9eb7ef]">
              <tr>
                <th className="px-2 py-1">#</th>
                <th className="px-2 py-1">{isFr ? 'JOUEUR' : 'FIGHTER'}</th>
                <th className="px-2 py-1">MAIN</th>
                <th className="px-2 py-1 text-right">W-L</th>
                <th className="px-2 py-1 text-right">RP</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((p, idx) => (
                <tr
                  key={p.uid}
                  className={`border-b border-[#162766] ${
                    p.uid === currentUid ? 'bg-[#173399]/50 text-[#ffe866]' : 'text-[#e5eeff]'
                  }`}
                >
                  <td className="px-2 py-1 font-mono font-bold text-[#ffe135]">{idx + 1}</td>
                  <td className="px-2 py-1 font-bold">{p.handle}</td>
                  <td className="px-2 py-1 text-[#9eb7ef]">
                    {getFighter(p.favoriteFighterId).shortName}
                  </td>
                  <td className="px-2 py-1 text-right font-mono">
                    {p.wins}-{p.losses}
                  </td>
                  <td className="px-2 py-1 text-right font-mono font-bold text-[#3fe0ff]">
                    {p.rating}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div>
        <div className="mb-1 text-[11px] font-bold tracking-wider text-[#9ff3ff]">
          {isFr ? 'VOS DERNIERS MATCHS EN LIGNE' : 'YOUR RECENT ONLINE MATCHES'}
        </div>
        <div className="max-h-28 overflow-y-auto border border-[#223985] bg-[#050b24]">
          {history.length === 0 ? (
            <div className="p-2.5 text-center text-[10px] text-[#9eb7ef]">
              {isFr ? 'Aucun match en ligne enregistré.' : 'No online matches recorded yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[#162766]">
              {history.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-2.5 py-1.5 text-[10px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono font-bold ${
                        m.outcome === 'win' ? 'text-[#4ade80]' : 'text-[#ff7373]'
                      }`}
                    >
                      {m.outcome === 'win' ? 'WIN' : 'LOSS'}
                    </span>
                    <span className="text-[#e5eeff]">
                      {getFighter(m.playerFighterId).shortName} vs{' '}
                      {getFighter(m.opponentFighterId).shortName} ({m.opponentHandle})
                    </span>
                  </div>
                  <span className="font-mono text-[#ffe866]">
                    {m.roundsFor}-{m.roundsAgainst}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
