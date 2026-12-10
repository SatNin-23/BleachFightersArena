import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ControlsModal } from './components/ControlsModal';
import { MatchEndedSummary, MatchResultModal } from './components/MatchResultModal';
import { MoveListModal } from './components/MoveListModal';
import {
  OnlineLeaderboardPanel,
  OnlineProfileBar,
} from './components/OnlineAccountGate';
import {
  auth,
  ensurePlayerProfile,
  fetchOnlineLeaderboard,
  fetchPlayerMatchHistory,
  type FighterProfile,
  type OnlineMatchRecord,
  recordOnlineMatchResult,
  signInWithGoogle,
  signOutPlayer,
  updatePlayerProfile,
} from './firebase';
import {
  applyArcadeTubeGlassPass,
  getArcadeRasterContext,
  presentArcadeRasterBuffer,
} from './game/arcadeCrt';
import { sound } from './game/audio';
import { FIGHTERS, getFighter } from './game/characters';
import { computeCpuInput, createMatchState, stepMatch } from './game/engine';
import { drawBattleHudLayer, drawBattleScene } from './game/hud';
import { CPU_DIFFICULTIES, clampCpuLevel, getDifficultyLabel, t } from './game/i18n';
import { InputManager } from './game/input';
import {
  CHAR_RANDOM_IDX,
  drawCharSelectCanvas,
  drawStageSelectCanvas,
  drawTitleTextLayer,
  drawVsScreenCanvas,
  getCharGridLayout,
  getRandomTileRect,
  STAGE_GRID,
} from './game/menus';
import { OnlineClient, OnlineLobbyState } from './game/onlineClient';
import { preloadFighterSprites } from './game/fighterSprites';
import { preloadPortraitSheets } from './game/portraits';
import { preloadStageArt } from './game/stageArt';
import { STAGES } from './game/stages';
import {
  GameMode,
  GameSettings,
  INPUT,
  MatchConfig,
  MatchState,
  SceneId,
} from './game/types';

const SETTINGS_KEY = 'bleach_piexel_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  lang: 'en',
  keyboardLayout: 'qwerty',
  sfxVolume: 0.55,
  musicVolume: 0.38,
  voiceVolume: 0.88,
  scanlines: true,
  arcadeCrt: true,
  showHitboxes: false,
  cpuLevel: 2,
  roundsToWin: 2,
  hardcoreCleared: [],
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    return {
      ...merged,
      cpuLevel: clampCpuLevel(merged.cpuLevel),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function buildArcadeLadder(playerId: string, hardcore: boolean): string[] {
  const pool = FIGHTERS.filter(
    (f) => f.id !== playerId && f.id !== 'aizen' && f.id !== 'yhwach'
  );
  // Deterministic-feeling shuffled selection of 4 opponents + Aizen & Yhwach bosses
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const stages = shuffled.slice(0, 4).map((f) => f.id);
  if (hardcore) {
    stages.push(playerId === 'aizen' ? 'yamamoto' : 'aizen');
    stages.push(playerId === 'yhwach' ? 'ichigo' : 'yhwach');
  } else {
    stages.push(playerId === 'ulquiorra' ? 'grimmjow' : 'ulquiorra');
    stages.push(playerId === 'aizen' ? 'yhwach' : 'aizen');
  }
  return stages;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputManager | null>(null);
  const onlineRef = useRef<OnlineClient | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [scene, setScene] = useState<SceneId>('title');
  const [selectedMode, setSelectedMode] = useState<GameMode>('arcade');
  const [arcadeHardcore, setArcadeHardcore] = useState(false);

  // Canvas-integrated selection states
  const [menuIdx, setMenuIdx] = useState(0);
  const [arcadeRow, setArcadeRow] = useState(0);
  const [optionsRow, setOptionsRow] = useState(0);
  const [pauseIdx, setPauseIdx] = useState(0);
  const [lobbyIdx, setLobbyIdx] = useState(0);
  const [p1Idx, setP1Idx] = useState(0); // Ichigo
  const [p2Idx, setP2Idx] = useState(7); // Ulquiorra
  const [pickSlot, setPickSlot] = useState<0 | 1>(0);
  const [p1Locked, setP1Locked] = useState(false);
  const [stageIdx, setStageIdx] = useState(1); // Seireitei

  // Battle overlay states & classic 90s arcade coin credit counter
  const [credits, setCredits] = useState(1);
  const creditsRef = useRef(credits);
  creditsRef.current = credits;
  const [paused, setPaused] = useState(false);
  const [showMoveList, setShowMoveList] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [matchEnded, setMatchEnded] = useState<MatchEndedSummary | null>(null);
  const matchEndedRef = useRef<MatchEndedSummary | null>(matchEnded);
  matchEndedRef.current = matchEnded;

  // Online Lobby UI state
  const [lobby, setLobby] = useState<OnlineLobbyState>({
    connected: false,
    code: null,
    role: null,
    opponentJoined: false,
    queued: false,
    p1Id: 'ichigo',
    p2Id: 'ulquiorra',
    p1Handle: 'Player 1',
    p2Handle: 'Player 2',
    stageId: 'seireitei',
    p1Ready: false,
    p2Ready: false,
    spectators: 0,
    error: null,
  });
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Firebase Online Player Account, Profile & Leaderboard State (Online Mode only)
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [playerProfile, setPlayerProfile] = useState<FighterProfile | null>(null);
  const playerProfileRef = useRef<FighterProfile | null>(null);
  playerProfileRef.current = playerProfile;
  const [onlineTab, setOnlineTab] = useState<'lobby' | 'leaderboard'>('lobby');
  const onlineTabRef = useRef<'lobby' | 'leaderboard'>('lobby');
  onlineTabRef.current = onlineTab;
  const [leaderboard, setLeaderboard] = useState<FighterProfile[]>([]);
  const [matchHistory, setMatchHistory] = useState<OnlineMatchRecord[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // Responsive 16:9 canvas scale
  const [canvasDims, setCanvasDims] = useState({ width: 960, height: 540 });

  // Mutable refs for 60 FPS game loop & stable keyboard listeners
  const sceneRef = useRef<SceneId>(scene);
  sceneRef.current = scene;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const showMoveListRef = useRef(showMoveList);
  showMoveListRef.current = showMoveList;
  const showControlsRef = useRef(showControls);
  showControlsRef.current = showControls;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const menuIdxRef = useRef(menuIdx);
  menuIdxRef.current = menuIdx;
  const arcadeRowRef = useRef(arcadeRow);
  arcadeRowRef.current = arcadeRow;
  const optionsRowRef = useRef(optionsRow);
  optionsRowRef.current = optionsRow;
  const pauseIdxRef = useRef(pauseIdx);
  pauseIdxRef.current = pauseIdx;
  const lobbyIdxRef = useRef(lobbyIdx);
  lobbyIdxRef.current = lobbyIdx;
  const lobbyRef = useRef(lobby);
  lobbyRef.current = lobby;
  const p1IdxRef = useRef(p1Idx);
  p1IdxRef.current = p1Idx;
  const p2IdxRef = useRef(p2Idx);
  p2IdxRef.current = p2Idx;
  const pickSlotRef = useRef(pickSlot);
  pickSlotRef.current = pickSlot;
  const p1LockedRef = useRef(p1Locked);
  p1LockedRef.current = p1Locked;
  const stageIdxRef = useRef(stageIdx);
  stageIdxRef.current = stageIdx;
  const modeRef = useRef(selectedMode);
  modeRef.current = selectedMode;
  const hardcoreRef = useRef(arcadeHardcore);
  hardcoreRef.current = arcadeHardcore;
  const rouletteTimerRef = useRef<number | null>(null);
  const lastGridColRef = useRef(3);

  // Match state refs (live fight + title screen attract demo)
  const demoCfgRef = useRef<MatchConfig>({
    mode: 'demo',
    p1Id: 'ichigo',
    p2Id: 'ulquiorra',
    stageId: 'las-noches',
    roundsToWin: 99,
    cpuLevel: 4,
  });
  const demoStateRef = useRef<MatchState>(createMatchState(demoCfgRef.current, 2026));
  const matchCfgRef = useRef<MatchConfig | null>(null);
  const matchStateRef = useRef<MatchState | null>(null);

  // Online latest remote inputs
  const remoteInputsRef = useRef<[number, number]>([0, 0]);
  const onlineRoleRef = useRef<'host' | 'guest' | 'spectator' | null>(null);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      sound.setVolumes(next.sfxVolume, next.musicVolume, next.voiceVolume);
      inputRef.current?.setLayout(next.keyboardLayout);
      return next;
    });
  }, []);

  // Street Fighter II pre-match VS screen (0..73) + World Map Airplane Flight (74..151)
  const VS_INTRO_TOTAL = 152;
  const vsIntroRef = useRef(0);

  const launchMatch = useCallback((cfg: MatchConfig, seed?: number) => {
    matchCfgRef.current = cfg;
    matchStateRef.current = createMatchState(cfg, seed ?? Math.floor(Math.random() * 999999) + 1);
    setMatchEnded(null);
    setPaused(false);
    setShowMoveList(false);
    setShowControls(false);
    setScene('battle');

    if (cfg.mode === 'arcade' || cfg.mode === 'vsCpu' || cfg.mode === 'vsLocal') {
      vsIntroRef.current = VS_INTRO_TOTAL;
      sound.vsClash();
    } else {
      vsIntroRef.current = 0;
    }

    sound.preloadVoice(cfg.p1Id);
    sound.preloadVoice(cfg.p2Id);
    const isBossFight =
      cfg.mode === 'arcade' &&
      Boolean(cfg.arcadeOpponents && (cfg.arcadeStageIndex ?? 0) >= cfg.arcadeOpponents.length - 2);
    sound.startBattleMusic(cfg.stageId, cfg.p2Id, isBossFight);
  }, []);

  // Initialize InputManager, Sound, Portrait Sheets, and OnlineClient
  useEffect(() => {
    preloadPortraitSheets();
    preloadFighterSprites();
    preloadStageArt();
    sound.setVolumes(settings.sfxVolume, settings.musicVolume, settings.voiceVolume);

    // Unlock Web Audio & start active scene BGM on the user's very first interaction
    const onFirstGesture = () => {
      sound.unlock();
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });

    const mgr = new InputManager();
    mgr.setLayout(settings.keyboardLayout);
    mgr.attach();
    inputRef.current = mgr;

    const client = new OnlineClient({
      onLobbyChange: (st) => {
        setLobby(st);
        lobbyRef.current = st;
        onlineRoleRef.current = st.role;

        if (st.opponentJoined && st.role) {
          const p1i = Math.max(0, FIGHTERS.findIndex((f) => f.id === st.p1Id));
          const p2i = Math.max(0, FIGHTERS.findIndex((f) => f.id === st.p2Id));
          const si = Math.max(0, STAGES.findIndex((s) => s.id === st.stageId));

          if (sceneRef.current === 'onlineLobby') {
            modeRef.current = 'online';
            setSelectedMode('online');
            const ownSlot: 0 | 1 = st.role === 'guest' ? 1 : 0;
            pickSlotRef.current = ownSlot;
            setPickSlot(ownSlot);
            p1IdxRef.current = p1i;
            setP1Idx(p1i);
            p2IdxRef.current = p2i;
            setP2Idx(p2i);
            stageIdxRef.current = si;
            setStageIdx(si);
            p1LockedRef.current = st.p1Ready;
            setP1Locked(st.p1Ready);
            setScene('charSelect');
          } else if (sceneRef.current === 'charSelect' && modeRef.current === 'online') {
            if (st.role === 'host') {
              p2IdxRef.current = p2i;
              setP2Idx(p2i);
            } else if (st.role === 'guest') {
              p1IdxRef.current = p1i;
              setP1Idx(p1i);
            } else {
              p1IdxRef.current = p1i;
              setP1Idx(p1i);
              p2IdxRef.current = p2i;
              setP2Idx(p2i);
            }
            p1LockedRef.current = st.p1Ready;
            setP1Locked(st.p1Ready);
          } else if (
            sceneRef.current === 'stageSelect' &&
            modeRef.current === 'online' &&
            st.role !== 'host'
          ) {
            stageIdxRef.current = si;
            setStageIdx(si);
          }
        }
      },
      onStageSelect: ({ p1Id, p2Id, stageId }) => {
        const p1i = Math.max(0, FIGHTERS.findIndex((f) => f.id === p1Id));
        const p2i = Math.max(0, FIGHTERS.findIndex((f) => f.id === p2Id));
        const si = Math.max(0, STAGES.findIndex((s) => s.id === stageId));
        modeRef.current = 'online';
        setSelectedMode('online');
        p1IdxRef.current = p1i;
        setP1Idx(p1i);
        p2IdxRef.current = p2i;
        setP2Idx(p2i);
        stageIdxRef.current = si;
        setStageIdx(si);
        sound.menuConfirm();
        setScene('stageSelect');
      },
      onCharSelect: () => {
        if (sceneRef.current === 'battle') {
          sound.stopMusic();
        }
        setMatchEnded(null);
        modeRef.current = 'online';
        setSelectedMode('online');
        const ownSlot: 0 | 1 = onlineRoleRef.current === 'guest' ? 1 : 0;
        pickSlotRef.current = ownSlot;
        setPickSlot(ownSlot);
        p1LockedRef.current = false;
        setP1Locked(false);
        setScene('charSelect');
      },
      onStartMatch: ({ p1Id, p2Id, stageId, seed }) => {
        remoteInputsRef.current = [0, 0];
        launchMatch(
          {
            mode: 'online',
            p1Id,
            p2Id,
            stageId,
            roundsToWin: 2,
            cpuLevel: 3,
            onlineRole: onlineRoleRef.current ?? 'guest',
            roomCode: lobbyRef.current.code ?? undefined,
          },
          seed
        );
      },
      onRemoteInput: (side, input) => {
        remoteInputsRef.current[side] = input;
      },
      onStateSync: (snapshot) => {
        if (
          matchStateRef.current &&
          (onlineRoleRef.current === 'guest' || onlineRoleRef.current === 'spectator')
        ) {
          const snap = snapshot as Partial<MatchState>;
          if (snap.fighters && matchStateRef.current) {
            // Reconcile positions, HP, meter, round state smoothly
            for (let i = 0; i < 2; i++) {
              const sF = snap.fighters[i];
              const lF = matchStateRef.current.fighters[i];
              if (sF && lF) {
                lF.x = sF.x;
                lF.y = sF.y;
                lF.hp = sF.hp;
                lF.meter = sF.meter;
                lF.guard = sF.guard;
                lF.facing = sF.facing;
              }
            }
            if (typeof snap.timer === 'number') matchStateRef.current.timer = snap.timer;
            if (snap.roundsWon) matchStateRef.current.roundsWon = snap.roundsWon;
          }
        }
      },
      onPeerLeft: () => {
        if (
          (sceneRef.current === 'battle' && matchCfgRef.current?.mode === 'online') ||
          ((sceneRef.current === 'charSelect' || sceneRef.current === 'stageSelect') &&
            modeRef.current === 'online')
        ) {
          if (sceneRef.current === 'battle') sound.stopMusic();
          setMatchEnded(null);
          setScene('onlineLobby');
        }
      },
    });
    onlineRef.current = client;

    // Auto-join room from URL ?room=XXXXX or language ?lang=fr
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    if (urlLang === 'fr' || urlLang === 'en') {
      updateSettings({ lang: urlLang });
    }
    const urlRoom = params.get('room');
    if (urlRoom) {
      const code = urlRoom.toUpperCase();
      setJoinCodeInput(code);
      setScene('onlineLobby');
      client.joinRoom(code, playerProfileRef.current?.handle).catch(() => {});
    }

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      mgr.detach();
      client.disconnect();
      sound.stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firebase Auth listener for Online Mode accounts
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setPlayerProfile(null);
        setLeaderboard([]);
        setMatchHistory([]);
        return;
      }
      setAuthLoading(true);
      setAuthError(null);
      try {
        const profile = await ensurePlayerProfile(user);
        setPlayerProfile(profile);
      } catch (err) {
        console.error(err);
        setAuthError('Could not load fighter profile. Please try signing in again.');
      } finally {
        setAuthLoading(false);
      }
    });
    return unsub;
  }, []);

  const refreshOnlineStats = useCallback(async (uid?: string) => {
    const targetUid = uid || auth.currentUser?.uid;
    if (!targetUid) return;
    setLeaderboardLoading(true);
    try {
      const [lb, hist] = await Promise.all([
        fetchOnlineLeaderboard(),
        fetchPlayerMatchHistory(targetUid),
      ]);
      setLeaderboard(lb);
      setMatchHistory(hist);
    } catch (err) {
      console.error(err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (scene === 'onlineLobby' && onlineTab === 'leaderboard' && authUser) {
      void refreshOnlineStats(authUser.uid);
    }
  }, [scene, onlineTab, authUser, refreshOnlineStats]);

  const handleOnlineSignIn = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in failed. Please allow popups and try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleOnlineSignOut = useCallback(async () => {
    onlineRef.current?.leave();
    await signOutPlayer();
    setPlayerProfile(null);
    setOnlineTab('lobby');
  }, []);

  const handleSaveOnlineProfile = useCallback(
    async (handle: string, favoriteFighterId: string) => {
      const current = playerProfileRef.current;
      if (!current) return;
      const updated = await updatePlayerProfile(current.uid, handle, favoriteFighterId);
      setPlayerProfile((prev) =>
        prev
          ? {
              ...prev,
              handle: updated.handle,
              favoriteFighterId: updated.favoriteFighterId,
            }
          : prev
      );
    },
    []
  );

  // Scene-reactive multi-track BGM switching (Menu / Fighter Select / Battle / Victory)
  useEffect(() => {
    if (scene === 'title' || scene === 'menu' || scene === 'arcadeSetup' || scene === 'options' || scene === 'onlineLobby') {
      sound.playBgm('menu');
    } else if (scene === 'charSelect' || scene === 'stageSelect') {
      sound.playBgm('select');
    } else if (scene === 'battle' && matchEnded) {
      sound.playBgm('victory');
    }
  }, [scene, matchEnded]);

  // Viewport resize calculation keeping exact 16:9 ratio
  useEffect(() => {
    const computeSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const aspect = 640 / 360;
      let w = vw;
      let h = Math.floor(vw / aspect);
      if (h > vh) {
        h = vh;
        w = Math.floor(vh * aspect);
      }
      setCanvasDims({ width: Math.max(320, w), height: Math.max(180, h) });
    };
    computeSize();
    window.addEventListener('resize', computeSize);
    return () => window.removeEventListener('resize', computeSize);
  }, []);

  // Main Menu items matching One Piexel
  const mainMenuItems: Array<{ label: string; action: () => void }> = [
    {
      label: t(settings.lang, 'menuArcade'),
      action: () => {
        setSelectedMode('arcade');
        setScene('arcadeSetup');
      },
    },
    {
      label: t(settings.lang, 'menuVsCpu'),
      action: () => {
        setSelectedMode('vsCpu');
        setPickSlot(0);
        setP1Locked(false);
        setScene('charSelect');
      },
    },
    {
      label: t(settings.lang, 'menuVsLocal'),
      action: () => {
        setSelectedMode('vsLocal');
        setPickSlot(0);
        setP1Locked(false);
        setScene('charSelect');
      },
    },
    {
      label: t(settings.lang, 'menuTraining'),
      action: () => {
        setSelectedMode('training');
        setPickSlot(0);
        setP1Locked(false);
        setScene('charSelect');
      },
    },
    {
      label: t(settings.lang, 'menuOnline'),
      action: () => {
        setSelectedMode('online');
        setScene('onlineLobby');
      },
    },
    {
      label: t(settings.lang, 'menuMoveList'),
      action: () => setShowMoveList(true),
    },
    {
      label: t(settings.lang, 'menuControls'),
      action: () => setShowControls(true),
    },
    {
      label: t(settings.lang, 'menuOptions'),
      action: () => setScene('options'),
    },
  ];

  const clearRoulette = useCallback(() => {
    if (rouletteTimerRef.current !== null) {
      window.clearTimeout(rouletteTimerRef.current);
      rouletteTimerRef.current = null;
    }
  }, []);

  const pickRandomFighterIdx = useCallback((exclude: number[]): number => {
    const total = FIGHTERS.length;
    const pool: number[] = [];
    for (let i = 0; i < total; i++) {
      if (!exclude.includes(i)) pool.push(i);
    }
    if (pool.length === 0) return Math.floor(Math.random() * total);
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const finalizeCharacterPick = useCallback(
    (resolvedIdx?: number) => {
      const m = modeRef.current;
      if (m === 'online') {
        const role = onlineRoleRef.current;
        if (role !== 'host' && role !== 'guest') return;
        const side: 0 | 1 = role === 'host' ? 0 : 1;
        const alreadyReady = side === 0 ? lobbyRef.current.p1Ready : lobbyRef.current.p2Ready;
        if (alreadyReady) {
          sound.menuBack();
          onlineRef.current?.updatePick({ ready: false });
          return;
        }
        sound.menuConfirm();
        const curIdx = side === 0 ? p1IdxRef.current : p2IdxRef.current;
        const idx =
          typeof resolvedIdx === 'number'
            ? resolvedIdx
            : curIdx >= FIGHTERS.length
            ? pickRandomFighterIdx(side === 1 ? [p1IdxRef.current] : [])
            : curIdx;
        if (side === 0) {
          p1IdxRef.current = idx;
          setP1Idx(idx);
          p1LockedRef.current = true;
          setP1Locked(true);
        } else {
          p2IdxRef.current = idx;
          setP2Idx(idx);
        }
        const fighterId = FIGHTERS[idx].id;
        sound.playVoice(fighterId, 'select', side);
        sound.preloadVoice(fighterId);
        onlineRef.current?.updatePick({ fighterId, ready: true });
        return;
      }

      sound.menuConfirm();
      if (m === 'arcade') {
        const idx =
          typeof resolvedIdx === 'number'
            ? resolvedIdx
            : p1IdxRef.current >= FIGHTERS.length
            ? pickRandomFighterIdx([])
            : p1IdxRef.current;
        p1IdxRef.current = idx;
        setP1Idx(idx);
        const p1 = FIGHTERS[idx].id;
        sound.playVoice(p1, 'select', 0);
        sound.preloadVoice(p1);
        const ladder = buildArcadeLadder(p1, hardcoreRef.current);
        const stageId = STAGES[Math.floor(Math.random() * STAGES.length)].id;
        launchMatch({
          mode: 'arcade',
          p1Id: p1,
          p2Id: ladder[0],
          stageId,
          roundsToWin: hardcoreRef.current ? 2 : settingsRef.current.roundsToWin,
          cpuLevel: hardcoreRef.current ? 4 : clampCpuLevel(settingsRef.current.cpuLevel),
          hardcore: hardcoreRef.current,
          arcadeStageIndex: 0,
          arcadeOpponents: ladder,
        });
        return;
      }

      if (pickSlotRef.current === 0) {
        const idx =
          typeof resolvedIdx === 'number'
            ? resolvedIdx
            : p1IdxRef.current >= FIGHTERS.length
            ? pickRandomFighterIdx([])
            : p1IdxRef.current;
        p1IdxRef.current = idx;
        setP1Idx(idx);
        const p1 = FIGHTERS[idx].id;
        sound.playVoice(p1, 'select', 0);
        sound.preloadVoice(p1);
        setP1Locked(true);
        setPickSlot(1);
      } else {
        const idx =
          typeof resolvedIdx === 'number'
            ? resolvedIdx
            : p2IdxRef.current >= FIGHTERS.length
            ? pickRandomFighterIdx([p1IdxRef.current])
            : p2IdxRef.current;
        p2IdxRef.current = idx;
        setP2Idx(idx);
        const p2 = FIGHTERS[idx].id;
        sound.playVoice(p2, 'select', 1);
        sound.preloadVoice(p2);
        setScene('stageSelect');
      }
    },
    [launchMatch, pickRandomFighterIdx]
  );

  const triggerRandomize = useCallback(
    (target: 0 | 1 | 'both', autoConfirmAfter = false) => {
      clearRoulette();
      const total = FIGHTERS.length;

      if (target === 'both') {
        const finalP1 = pickRandomFighterIdx([p1IdxRef.current]);
        const finalP2 = pickRandomFighterIdx([finalP1, p2IdxRef.current]);
        let step = 0;
        const steps = 7;
        const runTick = () => {
          step++;
          if (step < steps) {
            sound.menuMove();
            const r1 = Math.floor(Math.random() * total);
            const r2 = (r1 + 1 + Math.floor(Math.random() * (total - 1))) % total;
            p1IdxRef.current = r1;
            p2IdxRef.current = r2;
            setP1Idx(r1);
            setP2Idx(r2);
            rouletteTimerRef.current = window.setTimeout(runTick, 36 + step * 5);
          } else {
            rouletteTimerRef.current = null;
            p1IdxRef.current = finalP1;
            p2IdxRef.current = finalP2;
            setP1Idx(finalP1);
            setP2Idx(finalP2);
            setP1Locked(false);
            setPickSlot(0);
            sound.menuConfirm();
            sound.playVoice(FIGHTERS[finalP1].id, 'select', 0);
          }
        };
        runTick();
        return;
      }

      const curIdx = target === 0 ? p1IdxRef.current : p2IdxRef.current;
      const exclude = target === 1 ? [curIdx, p1IdxRef.current] : [curIdx];
      const finalIdx = pickRandomFighterIdx(exclude);
      let step = 0;
      const steps = autoConfirmAfter ? 6 : 7;

      const runTick = () => {
        step++;
        if (step < steps) {
          sound.menuMove();
          const r = Math.floor(Math.random() * total);
          if (target === 0) {
            p1IdxRef.current = r;
            setP1Idx(r);
          } else {
            p2IdxRef.current = r;
            setP2Idx(r);
          }
          rouletteTimerRef.current = window.setTimeout(runTick, 34 + step * 5);
        } else {
          rouletteTimerRef.current = null;
          if (target === 0) {
            p1IdxRef.current = finalIdx;
            setP1Idx(finalIdx);
          } else {
            p2IdxRef.current = finalIdx;
            setP2Idx(finalIdx);
          }
          if (autoConfirmAfter) {
            finalizeCharacterPick(finalIdx);
          } else {
            sound.menuConfirm();
            sound.playVoice(FIGHTERS[finalIdx].id, 'select', target);
            if (
              modeRef.current === 'online' &&
              (onlineRoleRef.current === 'host' || onlineRoleRef.current === 'guest')
            ) {
              onlineRef.current?.updatePick({ fighterId: FIGHTERS[finalIdx].id, ready: false });
            }
          }
        }
      };
      runTick();
    },
    [clearRoulette, finalizeCharacterPick, pickRandomFighterIdx]
  );

  const confirmCharacterPick = useCallback(() => {
    if (modeRef.current === 'online') {
      const role = onlineRoleRef.current;
      if (role !== 'host' && role !== 'guest') return;
      const alreadyReady = role === 'host' ? lobbyRef.current.p1Ready : lobbyRef.current.p2Ready;
      if (alreadyReady) {
        clearRoulette();
        sound.menuBack();
        onlineRef.current?.updatePick({ ready: false });
        return;
      }
    }
    const slot = pickSlotRef.current;
    const activeIdx = slot === 0 ? p1IdxRef.current : p2IdxRef.current;
    if (activeIdx === CHAR_RANDOM_IDX) {
      triggerRandomize(slot, true);
      return;
    }
    clearRoulette();
    finalizeCharacterPick();
  }, [clearRoulette, finalizeCharacterPick, triggerRandomize]);

  const confirmStagePick = useCallback(() => {
    const stageId = STAGES[stageIdxRef.current].id;
    const m = modeRef.current;
    if (m === 'online') {
      if (onlineRoleRef.current !== 'host') return;
      sound.menuConfirm();
      onlineRef.current?.confirmStage(stageId);
      return;
    }
    sound.menuConfirm();
    const p1Id = (FIGHTERS[p1IdxRef.current] ?? FIGHTERS[0]).id;
    const p2Id = (FIGHTERS[p2IdxRef.current] ?? FIGHTERS[7]).id;
    launchMatch({
      mode: m,
      p1Id,
      p2Id,
      stageId,
      roundsToWin: settingsRef.current.roundsToWin,
      cpuLevel: clampCpuLevel(settingsRef.current.cpuLevel),
      trainingDummy: 'stand',
      trainingFullMeter: true,
      showHitboxes: settingsRef.current.showHitboxes,
    });
  }, [launchMatch]);

  const mainMenuItemsRef = useRef(mainMenuItems);
  mainMenuItemsRef.current = mainMenuItems;

  const confirmCharacterPickRef = useRef(confirmCharacterPick);
  confirmCharacterPickRef.current = confirmCharacterPick;
  const triggerRandomizeRef = useRef(triggerRandomize);
  triggerRandomizeRef.current = triggerRandomize;
  const confirmStagePickRef = useRef(confirmStagePick);
  confirmStagePickRef.current = confirmStagePick;
  const launchMatchRef = useRef(launchMatch);
  launchMatchRef.current = launchMatch;
  const updateSettingsRef = useRef(updateSettings);
  updateSettingsRef.current = updateSettings;

  // Reset sub-menu focus cleanly whenever entering a scene or opening pause
  useEffect(() => {
    clearRoulette();
    if (scene === 'arcadeSetup') setArcadeRow(0);
    if (scene === 'options') setOptionsRow(0);
    if (scene === 'onlineLobby') setLobbyIdx(0);
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    return () => clearRoulette();
  }, [scene, clearRoulette]);

  useEffect(() => {
    if (paused) {
      const cfg = matchCfgRef.current;
      const hasDiff = cfg && (cfg.mode === 'vsCpu' || cfg.mode === 'training');
      setPauseIdx(hasDiff ? 1 : 0);
      if (document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }
    }
  }, [paused]);

  // Global Keyboard Navigation across Title, Main Menu, Arcade Setup, Options, Online Lobby, Character Select, Stage Select, Battle Pause & Training Hotkeys
  useEffect(() => {
    const isUp = (e: KeyboardEvent) =>
      e.code === 'ArrowUp' || e.code === 'KeyW' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'z' || e.key === 'Z';
    const isDown = (e: KeyboardEvent) =>
      e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S';
    const isLeft = (e: KeyboardEvent) =>
      e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'q' || e.key === 'Q';
    const isRight = (e: KeyboardEvent) =>
      e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D';
    const isConfirm = (e: KeyboardEvent) =>
      e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyC' || e.code === 'KeyJ' || e.key === 'Enter';
    const isBack = (e: KeyboardEvent) =>
      e.code === 'Escape' || e.key === 'Escape' || e.code === 'Backspace';

    const blurButton = () => {
      if (document.activeElement instanceof HTMLButtonElement || document.activeElement instanceof HTMLInputElement) {
        document.activeElement.blur();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      // Only allow typing unobstructed in text inputs, textareas, and native selects (NOT range sliders!)
      if (
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && (target as HTMLInputElement).type !== 'range')
      ) {
        if (e.code === 'Escape' || e.key === 'Escape') {
          target?.blur();
        }
        return;
      }

      if (showMoveListRef.current || showControlsRef.current) {
        if (e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          sound.menuBack();
          setShowMoveList(false);
          setShowControls(false);
        }
        return;
      }

      // Classic 1991 Arcade Coin Drop Hotkey ([5] like MAME/CPS-1 cabinets!)
      if (e.code === 'Digit5') {
        e.preventDefault();
        sound.coinInsert();
        setCredits((c) => Math.min(99, c + 1));
        return;
      }

      const cur = sceneRef.current;

      if (cur === 'title') {
        if (isConfirm(e)) {
          e.preventDefault();
          blurButton();
          sound.coinInsert();
          setCredits((c) => Math.max(1, Math.min(99, c + 1)));
          setScene('menu');
        }
        return;
      }

      if (cur === 'menu') {
        const items = mainMenuItemsRef.current;
        if (isUp(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setMenuIdx((i) => (i - 1 + items.length) % items.length);
        } else if (isDown(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setMenuIdx((i) => (i + 1) % items.length);
        } else if (isConfirm(e)) {
          e.preventDefault();
          blurButton();
          sound.menuConfirm();
          items[menuIdxRef.current]?.action();
        } else if (e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          setScene('title');
        }
        return;
      }

      if (cur === 'arcadeSetup') {
        const isHC = hardcoreRef.current;
        const maxRows = isHC ? 2 : 4; // Normal: [mode, diff, rounds, launch]; Hardcore: [mode, launch]
        const row = Math.min(arcadeRowRef.current, maxRows - 1);
        const launchRow = maxRows - 1;

        if (isUp(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setArcadeRow((r) => (Math.min(r, maxRows - 1) - 1 + maxRows) % maxRows);
        } else if (isDown(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setArcadeRow((r) => (Math.min(r, maxRows - 1) + 1) % maxRows);
        } else if (isLeft(e) || isRight(e)) {
          e.preventDefault();
          blurButton();
          const dir = isRight(e) ? 1 : -1;
          if (row === 0) {
            sound.menuMove();
            setArcadeHardcore((hc) => !hc);
          } else if (!isHC && row === 1) {
            sound.menuMove();
            const curLv = clampCpuLevel(settingsRef.current.cpuLevel);
            const nextLv = ((curLv - 1 + dir + 4) % 4) + 1;
            updateSettingsRef.current({ cpuLevel: nextLv });
          } else if (!isHC && row === 2) {
            sound.menuMove();
            const curR = settingsRef.current.roundsToWin;
            const nextR = ((curR - 1 + dir + 3) % 3) + 1;
            updateSettingsRef.current({ roundsToWin: nextR });
          }
        } else if (isConfirm(e)) {
          e.preventDefault();
          blurButton();
          if (row === launchRow || e.code === 'Enter' || e.code === 'NumpadEnter') {
            sound.menuConfirm();
            setPickSlot(0);
            setP1Locked(false);
            setScene('charSelect');
          } else if (row === 0) {
            sound.menuMove();
            setArcadeHardcore((hc) => !hc);
          }
        } else if (isBack(e)) {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          setScene('menu');
        }
        return;
      }

      if (cur === 'options') {
        const totalRows = 9;
        const row = optionsRowRef.current;
        const s = settingsRef.current;

        if (isUp(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setOptionsRow((r) => (r - 1 + totalRows) % totalRows);
        } else if (isDown(e)) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          setOptionsRow((r) => (r + 1) % totalRows);
        } else if (isLeft(e) || isRight(e) || isConfirm(e)) {
          e.preventDefault();
          blurButton();
          const dir = isLeft(e) ? -1 : 1;
          sound.menuMove();
          if (row === 0) {
            updateSettingsRef.current({ lang: s.lang === 'en' ? 'fr' : 'en' });
          } else if (row === 1) {
            const curLv = clampCpuLevel(s.cpuLevel);
            const nextLv = ((curLv - 1 + dir + 4) % 4) + 1;
            updateSettingsRef.current({ cpuLevel: nextLv });
          } else if (row === 2) {
            const nextR = ((s.roundsToWin - 1 + dir + 3) % 3) + 1;
            updateSettingsRef.current({ roundsToWin: nextR });
          } else if (row === 3) {
            updateSettingsRef.current({
              keyboardLayout: s.keyboardLayout === 'qwerty' ? 'azerty' : 'qwerty',
            });
          } else if (row === 4) {
            const nextV = Math.max(0, Math.min(1, Math.round((s.sfxVolume + dir * 0.05) * 20) / 20));
            updateSettingsRef.current({ sfxVolume: nextV });
          } else if (row === 5) {
            const nextV = Math.max(0, Math.min(1, Math.round((s.musicVolume + dir * 0.05) * 20) / 20));
            updateSettingsRef.current({ musicVolume: nextV });
          } else if (row === 6) {
            const nextV = Math.max(0, Math.min(1, Math.round((s.voiceVolume + dir * 0.05) * 20) / 20));
            updateSettingsRef.current({ voiceVolume: nextV });
          } else if (row === 7) {
            const nextCrt = !s.arcadeCrt;
            updateSettingsRef.current({ arcadeCrt: nextCrt, scanlines: nextCrt });
          } else if (row === 8) {
            updateSettingsRef.current({ showHitboxes: !s.showHitboxes });
          }
        } else if (isBack(e)) {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          setScene('menu');
        }
        return;
      }

      if (cur === 'onlineLobby') {
        const lb = lobbyRef.current;
        const prof = playerProfileRef.current;
        const typingInInput =
          document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'SELECT';
        if (!typingInInput && onlineTabRef.current === 'lobby') {
          if (!lb.code && !lb.queued) {
            if (prof && (isLeft(e) || isRight(e) || isUp(e) || isDown(e))) {
              e.preventDefault();
              blurButton();
              sound.menuMove();
              setLobbyIdx((i) => (i === 0 ? 1 : 0));
            } else if (isConfirm(e)) {
              e.preventDefault();
              blurButton();
              sound.menuConfirm();
              if (!prof || lobbyIdxRef.current === 0) {
                onlineRef.current?.createRoom(prof?.handle).catch(() => {});
              } else {
                onlineRef.current?.quickMatch(prof.handle).catch(() => {});
              }
            }
          } else if (lb.code && lb.opponentJoined && lb.role !== 'spectator' && isConfirm(e)) {
            e.preventDefault();
            blurButton();
            sound.menuConfirm();
            const isReady = lb.role === 'host' ? !lb.p1Ready : !lb.p2Ready;
            onlineRef.current?.updatePick({ ready: isReady });
          }
        }
        if (e.code === 'Escape' || e.key === 'Escape') {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          onlineRef.current?.leave();
          setScene('menu');
        }
        return;
      }

      if (cur === 'charSelect') {
        const isOnline = modeRef.current === 'online';
        const role = onlineRoleRef.current;
        const isOnlineSpec = isOnline && role !== 'host' && role !== 'guest';
        const isOnlineLocked =
          isOnline &&
          (role === 'host'
            ? lobbyRef.current.p1Ready
            : role === 'guest'
            ? lobbyRef.current.p2Ready
            : true);

        const total = FIGHTERS.length;
        const { cols, rows } = getCharGridLayout(total);
        const stepGrid = (dir: 'left' | 'right' | 'up' | 'down') => {
          if (isOnlineLocked) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          const curIdx = pickSlotRef.current === 0 ? p1IdxRef.current : p2IdxRef.current;
          let next = curIdx;

          if (curIdx === CHAR_RANDOM_IDX) {
            if (dir === 'up') {
              const lastRowStart = (rows - 1) * cols;
              next = Math.min(total - 1, lastRowStart + lastGridColRef.current);
            } else if (dir === 'down') {
              next = Math.min(total - 1, lastGridColRef.current);
            } else if (dir === 'left') {
              next = total - 1;
            } else {
              next = 0;
            }
          } else {
            const col = curIdx % cols;
            const row = Math.floor(curIdx / cols);
            lastGridColRef.current = col;
            if (dir === 'right') {
              next = curIdx === total - 1 ? CHAR_RANDOM_IDX : curIdx + 1;
            } else if (dir === 'left') {
              next = curIdx === 0 ? CHAR_RANDOM_IDX : curIdx - 1;
            } else if (dir === 'down') {
              if (row === rows - 1 || curIdx + cols >= total) {
                next = CHAR_RANDOM_IDX;
              } else {
                next = curIdx + cols;
              }
            } else if (dir === 'up') {
              if (row === 0) {
                next = CHAR_RANDOM_IDX;
              } else {
                next = curIdx - cols;
              }
            }
          }

          if (pickSlotRef.current === 0) {
            p1IdxRef.current = next;
            setP1Idx(next);
          } else {
            p2IdxRef.current = next;
            setP2Idx(next);
          }
          if (isOnline && next < total) {
            onlineRef.current?.updatePick({ fighterId: FIGHTERS[next].id, ready: false });
          }
        };
        if (isRight(e)) stepGrid('right');
        else if (isLeft(e)) stepGrid('left');
        else if (isDown(e)) stepGrid('down');
        else if (isUp(e)) stepGrid('up');
        else if (e.code === 'KeyR') {
          if (isOnlineLocked) return;
          e.preventDefault();
          blurButton();
          if (e.shiftKey && modeRef.current !== 'arcade' && !isOnline) {
            triggerRandomizeRef.current('both', false);
          } else {
            triggerRandomizeRef.current(pickSlotRef.current, false);
          }
        } else if (modeRef.current === 'vsCpu' && (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
          e.preventDefault();
          blurButton();
          sound.menuMove();
          const dir = e.code === 'BracketRight' ? 1 : -1;
          const curLv = clampCpuLevel(settingsRef.current.cpuLevel);
          updateSettingsRef.current({ cpuLevel: ((curLv - 1 + dir + 4) % 4) + 1 });
        } else if (isConfirm(e)) {
          if (isOnlineSpec) return;
          e.preventDefault();
          blurButton();
          confirmCharacterPickRef.current();
        } else if (isBack(e)) {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          if (isOnline) {
            if (!isOnlineSpec && isOnlineLocked) {
              onlineRef.current?.updatePick({ ready: false });
            } else {
              onlineRef.current?.leave();
              setScene('onlineLobby');
            }
          } else if (pickSlotRef.current === 1) {
            setPickSlot(0);
            setP1Locked(false);
          } else {
            setScene(modeRef.current === 'arcade' ? 'arcadeSetup' : 'menu');
          }
        }
        return;
      }

      if (cur === 'stageSelect') {
        const isOnline = modeRef.current === 'online';
        const canPickStage = !isOnline || onlineRoleRef.current === 'host';
        const applyStageChange = (nextIdx: number) => {
          stageIdxRef.current = nextIdx;
          setStageIdx(nextIdx);
          if (isOnline) {
            onlineRef.current?.updatePick({ stageId: STAGES[nextIdx].id });
          }
        };

        if (isRight(e)) {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          applyStageChange((stageIdxRef.current + 1) % STAGES.length);
        } else if (isLeft(e)) {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          applyStageChange((stageIdxRef.current - 1 + STAGES.length) % STAGES.length);
        } else if (isDown(e)) {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          applyStageChange((stageIdxRef.current + STAGE_GRID.cols) % STAGES.length);
        } else if (isUp(e)) {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          applyStageChange((stageIdxRef.current - STAGE_GRID.cols + STAGES.length) % STAGES.length);
        } else if (e.code === 'KeyR') {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          sound.menuMove();
          let next = Math.floor(Math.random() * STAGES.length);
          if (next === stageIdxRef.current && STAGES.length > 1) next = (next + 1) % STAGES.length;
          applyStageChange(next);
        } else if (isConfirm(e)) {
          if (!canPickStage) return;
          e.preventDefault();
          blurButton();
          confirmStagePickRef.current();
        } else if (isBack(e)) {
          e.preventDefault();
          blurButton();
          sound.menuBack();
          if (isOnline) {
            if (onlineRoleRef.current === 'host' || onlineRoleRef.current === 'guest') {
              onlineRef.current?.backToCharSelect();
            } else {
              onlineRef.current?.leave();
              setScene('onlineLobby');
            }
          } else {
            setScene('charSelect');
          }
        }
        return;
      }

      if (cur === 'battle') {
        if (matchEndedRef.current) return;

        if (vsIntroRef.current > 0) {
          if (isConfirm(e)) {
            e.preventDefault();
            vsIntroRef.current = 0;
            sound.roundFight();
          }
          return;
        }

        if (e.code === 'Escape' || e.key === 'Escape') {
          if (matchCfgRef.current?.mode !== 'online') {
            e.preventDefault();
            blurButton();
            sound.menuMove();
            setPaused((p) => !p);
          }
          return;
        }

        // Keyboard navigation inside Battle Pause Menu
        if (pausedRef.current) {
          const cfg = matchCfgRef.current;
          const hasDiff = Boolean(cfg && (cfg.mode === 'vsCpu' || cfg.mode === 'training'));
          const pauseActions = [
            ...(hasDiff ? (['difficulty'] as const) : []),
            'resume',
            'restart',
            'moveList',
            'controls',
            'charSelect',
            'mainMenu',
          ] as const;
          const total = pauseActions.length;
          const curIdx = Math.min(pauseIdxRef.current, total - 1);
          const selectedAction = pauseActions[curIdx];

          if (isUp(e)) {
            e.preventDefault();
            blurButton();
            sound.menuMove();
            setPauseIdx((i) => (Math.min(i, total - 1) - 1 + total) % total);
          } else if (isDown(e)) {
            e.preventDefault();
            blurButton();
            sound.menuMove();
            setPauseIdx((i) => (Math.min(i, total - 1) + 1) % total);
          } else if (selectedAction === 'difficulty' && (isLeft(e) || isRight(e)) && cfg) {
            e.preventDefault();
            blurButton();
            sound.menuMove();
            const dir = isRight(e) ? 1 : -1;
            const curLv = clampCpuLevel(cfg.cpuLevel);
            const nextLv = ((curLv - 1 + dir + 4) % 4) + 1;
            cfg.cpuLevel = nextLv;
            updateSettingsRef.current({ cpuLevel: nextLv });
          } else if (isConfirm(e)) {
            e.preventDefault();
            blurButton();
            sound.menuConfirm();
            if (selectedAction === 'resume') {
              setPaused(false);
            } else if (selectedAction === 'restart' && cfg) {
              launchMatchRef.current({ ...cfg });
            } else if (selectedAction === 'moveList') {
              setShowMoveList(true);
            } else if (selectedAction === 'controls') {
              setShowControls(true);
            } else if (selectedAction === 'charSelect') {
              setPaused(false);
              setPickSlot(0);
              setP1Locked(false);
              setScene('charSelect');
            } else if (selectedAction === 'mainMenu') {
              setPaused(false);
              setScene('menu');
            }
          }
          return;
        }

        if (matchCfgRef.current?.mode === 'training') {
          if (e.code === 'Tab') {
            e.preventDefault();
            const order: Array<'stand' | 'crouch' | 'guard' | 'cpu'> = ['stand', 'crouch', 'guard', 'cpu'];
            const next = order[(order.indexOf(matchCfgRef.current.trainingDummy ?? 'stand') + 1) % order.length];
            matchCfgRef.current.trainingDummy = next;
            sound.menuMove();
          } else if (e.code === 'Digit1') {
            matchCfgRef.current.showHitboxes = !matchCfgRef.current.showHitboxes;
            sound.menuMove();
          } else if (e.code === 'Digit2') {
            matchCfgRef.current.trainingFullMeter = !(matchCfgRef.current.trainingFullMeter ?? true);
            sound.menuMove();
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // Fixed 60 FPS Deterministic Canvas Loop
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    let acc = 0;
    let uiFrame = 0;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    let cachedCanvas: HTMLCanvasElement | null = null;
    const STEP = 1000 / 60;

    const tick = (now: number) => {
      let dt = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;
      // Snap normal 60Hz vsync jitter (14.5..18.5ms) to exact 16.6667ms so we never double-step or drop a frame
      if (dt >= 14.5 && dt <= 18.5) {
        dt = STEP;
      }
      acc += dt;
      let steps = 0;

      while (acc >= STEP && steps < 2) {
        acc -= STEP;
        steps++;
        uiFrame++;
        const cur = sceneRef.current;

        if (cur === 'title' || cur === 'menu' || cur === 'arcadeSetup' || cur === 'options' || cur === 'onlineLobby') {
          // Run live CPU vs CPU attract battle in background!
          const dState = demoStateRef.current;
          const dCfg = demoCfgRef.current;
          if (dState.phase === 'matchEnd' || dState.fighters[0].hp <= 150 || dState.fighters[1].hp <= 150) {
            const r1 = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)].id;
            let r2 = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)].id;
            if (r2 === r1) r2 = 'ulquiorra';
            const rStage = STAGES[Math.floor(Math.random() * STAGES.length)].id;
            demoCfgRef.current = { ...dCfg, p1Id: r1, p2Id: r2, stageId: rStage };
            demoStateRef.current = createMatchState(demoCfgRef.current, uiFrame + 77);
            demoStateRef.current.phase = 'fight';
          } else {
            const i1 = computeCpuInput(dState, 0, 3);
            const i2 = computeCpuInput(dState, 1, 3);
            stepMatch(dState, dCfg, i1, i2, true);
          }
        } else if (cur === 'battle' && !pausedRef.current && matchStateRef.current && matchCfgRef.current) {
          if (vsIntroRef.current > 0) {
            const elapsed = VS_INTRO_TOTAL - vsIntroRef.current;
            if (elapsed === 74) {
              sound.planeFlight();
            }
            vsIntroRef.current--;
            continue;
          }
          const st = matchStateRef.current;
          const cfg = matchCfgRef.current;
          const mgr = inputRef.current;

          let in1 = 0;
          let in2 = 0;

          if (cfg.mode === 'vsLocal') {
            in1 = mgr?.pollP1(false) ?? 0;
            in2 = mgr?.pollP2() ?? 0;
          } else if (cfg.mode === 'training') {
            in1 = mgr?.pollP1(true) ?? 0;
            const dummy = cfg.trainingDummy ?? 'stand';
            if (dummy === 'crouch') in2 = INPUT.DOWN;
            else if (dummy === 'guard') {
              const away = st.fighters[1].facing === 1 ? INPUT.LEFT : INPUT.RIGHT;
              in2 = away;
            } else if (dummy === 'cpu') {
              in2 = computeCpuInput(st, 1, cfg.cpuLevel);
            }
          } else if (cfg.mode === 'online') {
            const role = onlineRoleRef.current;
            const localBits = mgr?.pollP1(true) ?? 0;
            if (role === 'host') {
              in1 = localBits;
              in2 = remoteInputsRef.current[1];
              onlineRef.current?.sendInput(in1, st.frame);
              if (st.frame % 12 === 0) {
                onlineRef.current?.sendSync({
                  timer: st.timer,
                  roundsWon: st.roundsWon,
                  fighters: st.fighters.map((f) => ({
                    x: f.x,
                    y: f.y,
                    hp: f.hp,
                    meter: f.meter,
                    guard: f.guard,
                    facing: f.facing,
                  })),
                });
              }
            } else if (role === 'guest') {
              in1 = remoteInputsRef.current[0];
              in2 = localBits;
              onlineRef.current?.sendInput(in2, st.frame);
            } else {
              in1 = remoteInputsRef.current[0];
              in2 = remoteInputsRef.current[1];
            }
          } else {
            // Arcade / VS CPU
            in1 = mgr?.pollP1(true) ?? 0;
            in2 = computeCpuInput(st, 1, cfg.cpuLevel);
          }

          const wasEnded = st.phase === 'matchEnd';
          stepMatch(st, cfg, in1, in2, false);

          if (!wasEnded && st.phase === 'matchEnd' && st.winner !== null) {
            const winSide = st.winner;
            let clearedArcade = false;
            let clearedHC = false;
            if (cfg.mode === 'arcade' && winSide === 0 && cfg.arcadeOpponents) {
              const idx = cfg.arcadeStageIndex ?? 0;
              if (idx >= cfg.arcadeOpponents.length - 1) {
                clearedArcade = true;
                if (cfg.hardcore) {
                  clearedHC = true;
                  const existing = settingsRef.current.hardcoreCleared;
                  if (!existing.includes(cfg.p1Id)) {
                    updateSettings({ hardcoreCleared: [...existing, cfg.p1Id] });
                  }
                }
              }
            }
            setMatchEnded({
              winner: winSide,
              roundsWon: [st.roundsWon[0], st.roundsWon[1]],
              arcadeCleared: clearedArcade,
              hardcoreCleared: clearedHC,
            });

            // Record ranked Online Match result atomically in Firestore for signed-in participants
            if (
              cfg.mode === 'online' &&
              (cfg.onlineRole === 'host' || cfg.onlineRole === 'guest') &&
              (winSide === 0 || winSide === 1) &&
              playerProfileRef.current
            ) {
              const mySide = cfg.onlineRole === 'host' ? 0 : 1;
              const didWin = winSide === mySide;
              const lb = lobbyRef.current;
              const oppHandle = mySide === 0 ? lb.p2Handle : lb.p1Handle;
              void recordOnlineMatchResult({
                profile: playerProfileRef.current,
                opponentHandle: oppHandle,
                playerFighterId: mySide === 0 ? cfg.p1Id : cfg.p2Id,
                opponentFighterId: mySide === 0 ? cfg.p2Id : cfg.p1Id,
                stageId: cfg.stageId,
                outcome: didWin ? 'win' : 'loss',
                roundsFor: st.roundsWon[mySide],
                roundsAgainst: st.roundsWon[mySide === 0 ? 1 : 0],
                roomCode: cfg.roomCode || lb.code || 'ARENA',
              })
                .then((updatedProfile) => setPlayerProfile(updatedProfile))
                .catch((err) => console.error('Online stats save failed:', err));
            }
          }
        }
      }

      if (acc >= STEP * 2) acc = 0;

      // Render game world directly into the 426×240 CRT raster buffer when arcadeCrt is ON (~20× less fill rate!),
      // present it crisp-pixelated to 1080p, draw crisp SF2 pixel HUD/text at native 1080p, then apply CRT tube glass!
      const canvas = canvasRef.current;
      if (canvas && canvas !== cachedCanvas) {
        cachedCanvas = canvas;
        cachedCtx = canvas.getContext('2d', { alpha: false });
      }
      const ctx = cachedCtx;
      if (ctx && canvas) {
        const useCrt = settingsRef.current.arcadeCrt;
        const worldCtx = useCrt ? getArcadeRasterContext() ?? ctx : ctx;
        const renderWorld = (
          st: MatchState,
          cfg: MatchConfig,
          lang: GameSettings['lang'],
          isDemo: boolean,
          credits: number
        ) => {
          worldCtx.imageSmoothingEnabled = !useCrt;
          worldCtx.imageSmoothingQuality = 'low';
          drawBattleScene(worldCtx, st, cfg, lang, isDemo, credits);
          if (useCrt && worldCtx !== ctx) {
            presentArcadeRasterBuffer(ctx, canvas);
          }
        };

        ctx.imageSmoothingEnabled = !useCrt;
        ctx.imageSmoothingQuality = 'low';
        const cur = sceneRef.current;
        if (cur === 'title') {
          renderWorld(demoStateRef.current, demoCfgRef.current, settingsRef.current.lang, true, creditsRef.current);
          drawTitleTextLayer(ctx, settingsRef.current.lang, uiFrame, creditsRef.current);
          if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
        } else if (cur === 'menu' || cur === 'arcadeSetup' || cur === 'options' || cur === 'onlineLobby') {
          renderWorld(demoStateRef.current, demoCfgRef.current, settingsRef.current.lang, true, creditsRef.current);
          ctx.fillStyle = 'rgba(5, 13, 46, 0.78)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
        } else if (cur === 'charSelect') {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';
          const curDiff = getDifficultyLabel(
            settingsRef.current.lang,
            hardcoreRef.current ? 4 : settingsRef.current.cpuLevel
          );
          const label =
            modeRef.current === 'arcade'
              ? hardcoreRef.current
                ? `ARCADE HARDCORE · ${curDiff}`
                : `ARCADE · ${curDiff}`
              : modeRef.current === 'vsLocal'
              ? 'VERSUS LOCAL 2P'
              : modeRef.current === 'training'
              ? 'TRAINING'
              : modeRef.current === 'online'
              ? `ONLINE ${lobbyRef.current.code ?? ''} · ${
                  onlineRoleRef.current === 'host'
                    ? 'P1'
                    : onlineRoleRef.current === 'guest'
                    ? 'P2'
                    : 'SPEC'
                }`
              : `VERSUS COMPUTER · ${curDiff}`;
          drawCharSelectCanvas(
            ctx,
            p1IdxRef.current,
            p2IdxRef.current,
            pickSlotRef.current,
            p1LockedRef.current,
            settingsRef.current.lang,
            uiFrame,
            settingsRef.current.hardcoreCleared,
            label,
            modeRef.current === 'online' ? lobbyRef.current.p2Ready : false
          );
          if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
        } else if (cur === 'stageSelect') {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          drawStageSelectCanvas(ctx, stageIdxRef.current, settingsRef.current.lang, uiFrame);
          if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
        } else if (cur === 'battle' && matchStateRef.current && matchCfgRef.current) {
          if (vsIntroRef.current > 0) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            drawVsScreenCanvas(
              ctx,
              matchCfgRef.current,
              settingsRef.current.lang,
              VS_INTRO_TOTAL - vsIntroRef.current,
              VS_INTRO_TOTAL
            );
            if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
          } else {
            // 1 & 2. Draw battle world directly into 240p CRT buffer (or 1080p if CRT off) and present with phosphor bloom
            renderWorld(matchStateRef.current, matchCfgRef.current, settingsRef.current.lang, true, creditsRef.current);
            // 3. Draw crisp Street Fighter II HUD, fighter names, timer, combos, and READY/FIGHT banners
            drawBattleHudLayer(ctx, matchStateRef.current, matchCfgRef.current, settingsRef.current.lang, creditsRef.current);
            // 4. Apply CRT scanlines, RGB aperture grille, curved glass vignette, and 60Hz shimmer over the full screen
            if (useCrt) applyArcadeTubeGlassPass(ctx, canvas, uiFrame);
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [updateSettings]);

  // Direct Canvas Click Support for Title, Character Select Grid, and Stage Select Thumbnails
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 640;
    const y = ((e.clientY - rect.top) / rect.height) * 360;

    if (scene === 'title') {
      sound.coinInsert();
      setScene('menu');
      return;
    }

    if (scene === 'battle' && vsIntroRef.current > 0) {
      vsIntroRef.current = 0;
      sound.roundFight();
      return;
    }

    if (scene === 'charSelect') {
      const isOnline = selectedMode === 'online';
      const isOnlineLocked =
        isOnline &&
        (lobby.role === 'host'
          ? lobby.p1Ready
          : lobby.role === 'guest'
          ? lobby.p2Ready
          : true);
      if (isOnlineLocked) return;

      const { cols, cell, gap, startX, startY } = getCharGridLayout(FIGHTERS.length);
      for (let i = 0; i < FIGHTERS.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = startX + col * (cell + gap);
        const cy = startY + row * (cell + gap);
        if (x >= cx && x <= cx + cell && y >= cy && y <= cy + cell) {
          clearRoulette();
          if (pickSlot === 0) {
            if (p1Idx === i) {
              confirmCharacterPick();
            } else {
              sound.menuMove();
              p1IdxRef.current = i;
              setP1Idx(i);
              if (isOnline) {
                onlineRef.current?.updatePick({ fighterId: FIGHTERS[i].id, ready: false });
              }
            }
          } else {
            if (p2Idx === i) {
              confirmCharacterPick();
            } else {
              sound.menuMove();
              p2IdxRef.current = i;
              setP2Idx(i);
              if (isOnline) {
                onlineRef.current?.updatePick({ fighterId: FIGHTERS[i].id, ready: false });
              }
            }
          }
          return;
        }
      }

      // Click on dedicated "? RANDOMIZE FIGHTER" arcade tile right under the grid!
      const randRect = getRandomTileRect(FIGHTERS.length);
      if (
        x >= randRect.x &&
        x <= randRect.x + randRect.w &&
        y >= randRect.y &&
        y <= randRect.y + randRect.h
      ) {
        const isAlreadyOnRandom =
          (pickSlot === 0 && p1Idx === CHAR_RANDOM_IDX) ||
          (pickSlot === 1 && p2Idx === CHAR_RANDOM_IDX);
        triggerRandomize(pickSlot, isAlreadyOnRandom);
        return;
      }
      return;
    }

    if (scene === 'stageSelect') {
      const isOnline = selectedMode === 'online';
      if (isOnline && lobby.role !== 'host') return;

      const { cols, cellW, cellH, gapX, gapY, startX, startY } = STAGE_GRID;
      for (let i = 0; i < STAGES.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const sx = startX + col * (cellW + gapX);
        const sy = startY + row * (cellH + gapY);
        if (x >= sx && x <= sx + cellW && y >= sy && y <= sy + cellH) {
          if (stageIdx === i) {
            confirmStagePick();
          } else {
            sound.menuMove();
            stageIdxRef.current = i;
            setStageIdx(i);
            if (isOnline) {
              onlineRef.current?.updatePick({ stageId: STAGES[i].id });
            }
          }
          return;
        }
      }
      // Clicking center preview confirms selected stage
      if (y > 42 && y < 230) {
        confirmStagePick();
      }
    }
  };

  const handleNextArcadeOrRematch = () => {
    const cfg = matchCfgRef.current;
    if (!cfg) return;
    if (cfg.mode === 'online') {
      onlineRef.current?.requestRematch();
      return;
    }
    if (
      cfg.mode === 'arcade' &&
      matchEnded?.winner === 0 &&
      cfg.arcadeOpponents &&
      (cfg.arcadeStageIndex ?? 0) < cfg.arcadeOpponents.length - 1
    ) {
      const nextIdx = (cfg.arcadeStageIndex ?? 0) + 1;
      const nextStage = STAGES[Math.floor(Math.random() * STAGES.length)].id;
      launchMatch({
        ...cfg,
        p2Id: cfg.arcadeOpponents[nextIdx],
        stageId: nextStage,
        arcadeStageIndex: nextIdx,
        cpuLevel: cfg.hardcore ? 4 : Math.min(4, clampCpuLevel(cfg.cpuLevel) + (nextIdx >= 4 ? 1 : 0)),
      });
      return;
    }
    // Rematch
    launchMatch({ ...cfg });
  };

  const copyInviteLink = () => {
    if (!lobby.code) return;
    const url = `${window.location.origin}/?room=${lobby.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const lang = settings.lang;
  const currentCfg = matchCfgRef.current;

  return (
    <main id="stage" onMouseDown={() => window.focus()}>
      <div
        className={`relative flex items-center justify-center ${
          settings.arcadeCrt ? 'crt-cabinet-frame' : ''
        }`}
        style={{ width: canvasDims.width, height: canvasDims.height }}
      >
        {/* Arcade CRT / Crisp HD Canvas */}
        <canvas
          id="screen"
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={handleCanvasClick}
          className="h-full w-full cursor-pointer"
          aria-label="Bleach Fighters Arena"
        />
        {settings.arcadeCrt && <div className="crt-dom-overlay" aria-hidden="true" />}

        {/* === MAIN MENU OVERLAY === */}
        {scene === 'menu' && (
          <div className="pointer-events-auto absolute inset-0 z-10 flex flex-col items-center justify-center px-6">
            <div className="mb-3 text-center">
              <div className="sf2-title-text text-xl font-black italic tracking-wider sm:text-2xl">
                BLEACH FIGHTERS ARENA
              </div>
              <div className="sf2-arcade-font mx-auto mt-1.5 inline-block border border-[#ffe135] bg-[#0b237a] px-3.5 py-1 text-[10px] font-bold italic tracking-[0.14em] text-[#ffe866]">
                BIG WINS, BRIGHT LIGHTS
              </div>
            </div>

            <div className="sf2-panel flex w-full max-w-[368px] flex-col gap-1.5 p-3">
              {mainMenuItems.map((item, idx) => {
                const active = idx === menuIdx;
                return (
                  <button
                    key={item.label}
                    onMouseEnter={() => {
                      if (menuIdx !== idx) {
                        setMenuIdx(idx);
                        sound.menuMove();
                      }
                    }}
                    onClick={() => {
                      sound.menuConfirm();
                      item.action();
                    }}
                    className={`sf2-arcade-font cursor-pointer border-2 px-3.5 py-2 text-left text-[11px] font-bold tracking-wide transition-transform sm:text-xs ${
                      active
                        ? 'translate-x-1 border-white bg-[#ffe135] text-[#08123b] shadow-[0_0_14px_rgba(255,225,53,0.45)]'
                        : 'border-[#385cd0] bg-[#071654]/90 text-[#f0f4ff] hover:border-[#ffe135]'
                    }`}
                  >
                    {active ? '▶ ' : '  '}
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#b8cdf8]">
              <button
                onClick={() => updateSettings({ lang: lang === 'en' ? 'fr' : 'en' })}
                className="cursor-pointer underline hover:text-[#ffe135]"
              >
                {lang === 'en' ? 'Français' : 'English'}
              </button>
              <span>·</span>
              <button
                onClick={() => {
                  sound.coinInsert();
                  setCredits((c) => Math.min(99, c + 1));
                }}
                className="cursor-pointer font-bold text-[#ffe866] hover:text-white"
              >
                CREDIT {String(credits).padStart(2, '0')} [+COIN]
              </button>
              <span>·</span>
              <button
                onClick={() => {
                  sound.menuMove();
                  const next = !settings.arcadeCrt;
                  updateSettings({ arcadeCrt: next, scanlines: next });
                }}
                className="cursor-pointer underline hover:text-[#ffe135]"
              >
                {settings.arcadeCrt ? 'CRT 240P' : 'HD 1080P'}
              </button>
            </div>

            <div className="mt-2.5 max-w-[460px] text-center text-[9px] leading-snug text-[#8fa8dc]/85">
              {lang === 'fr'
                ? 'Projet de fans non officiel et non commercial. Bleach et tous les personnages associés appartiennent à Tite Kubo, Shueisha, TV Tokyo et Studio Pierrot.'
                : 'Unofficial, non-commercial fan project. Bleach and all related characters & trademarks belong to Tite Kubo, Shueisha, TV Tokyo, and Studio Pierrot.'}
            </div>
          </div>
        )}

        {/* === ARCADE SETUP (NORMAL & HARDCORE) === */}
        {scene === 'arcadeSetup' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
            <div className="sf2-panel w-full max-w-[520px] p-5 text-[#f0f4ff]">
              <div className="mb-4 flex items-center justify-between border-b-2 border-[#ffe135] pb-2">
                <h2 className="sf2-title-text text-base font-bold italic">{t(lang, 'menuArcade')}</h2>
                <button
                  onClick={() => {
                    sound.menuBack();
                    setScene('menu');
                  }}
                  className="cursor-pointer text-xs text-[#b8cdf8] hover:text-[#ffe135]"
                >
                  {t(lang, 'back')} [ESC]
                </button>
              </div>

              <div
                onMouseEnter={() => setArcadeRow(0)}
                className={`grid grid-cols-1 gap-3 p-1.5 transition-colors sm:grid-cols-2 ${
                  arcadeRow === 0 ? 'bg-[#ffd23f]/8 outline outline-1 outline-[#ffd23f]/60' : ''
                }`}
              >
                <button
                  onClick={() => {
                    setArcadeRow(0);
                    setArcadeHardcore(false);
                  }}
                  className={`cursor-pointer border p-3 text-left transition-colors ${
                    !arcadeHardcore
                      ? 'border-[#ffd23f] bg-[#ffd23f]/15'
                      : 'border-[#342954] bg-[#0b0816]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#ffd23f]">{t(lang, 'arcadeNormal')}</div>
                  <p className="mt-1 text-[11px] text-[#cfc4dc]">{t(lang, 'arcadeNormalDesc')}</p>
                </button>

                <button
                  onClick={() => {
                    setArcadeRow(0);
                    setArcadeHardcore(true);
                  }}
                  className={`cursor-pointer border p-3 text-left transition-colors ${
                    arcadeHardcore
                      ? 'border-[#ff5533] bg-[#ff5533]/20'
                      : 'border-[#342954] bg-[#0b0816]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#ff7a1a]">{t(lang, 'arcadeHardcore')}</div>
                  <p className="mt-1 text-[11px] text-[#cfc4dc]">{t(lang, 'arcadeHardcoreDesc')}</p>
                </button>
              </div>

              {!arcadeHardcore && (
                <div className="mt-3 flex flex-col gap-2.5 border-t border-[#2b2248] pt-3 text-xs">
                  <div
                    onMouseEnter={() => setArcadeRow(1)}
                    className={`flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 ${
                      arcadeRow === 1 ? 'bg-[#ffd23f]/12 outline outline-1 outline-[#ffd23f]/60' : ''
                    }`}
                  >
                    <div className={arcadeRow === 1 ? 'font-bold text-[#ffd23f]' : 'text-[#a69ec4]'}>
                      {arcadeRow === 1 ? '▶ ' : ''}
                      {t(lang, 'difficulty')}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {CPU_DIFFICULTIES.map((d) => {
                        const active = clampCpuLevel(settings.cpuLevel) === d.level;
                        return (
                          <button
                            key={d.level}
                            onClick={() => {
                              setArcadeRow(1);
                              sound.menuMove();
                              updateSettings({ cpuLevel: d.level });
                            }}
                            className={`cursor-pointer border px-2.5 py-1 text-[11px] font-bold tracking-wide transition-colors ${
                              active
                                ? 'border-[#ffd23f] bg-[#ffd23f] text-[#140d00]'
                                : 'border-[#342954] bg-[#0b0816] text-[#eceaf7] hover:border-[#ffd23f]/60'
                            }`}
                          >
                            {t(lang, d.key)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div
                    onMouseEnter={() => setArcadeRow(2)}
                    className={`flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 ${
                      arcadeRow === 2 ? 'bg-[#ffd23f]/12 outline outline-1 outline-[#ffd23f]/60' : ''
                    }`}
                  >
                    <div className={arcadeRow === 2 ? 'font-bold text-[#ffd23f]' : 'text-[#a69ec4]'}>
                      {arcadeRow === 2 ? '▶ ' : ''}
                      {t(lang, 'rounds')}
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3].map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            setArcadeRow(2);
                            sound.menuMove();
                            updateSettings({ roundsToWin: r });
                          }}
                          className={`cursor-pointer border px-3 py-1 font-mono ${
                            settings.roundsToWin === r
                              ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                              : 'border-[#342954] bg-[#0b0816] text-[#eceaf7] hover:border-[#ffd23f]/60'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <div className="text-[11px] text-[#a69ec4]">
                  ★ Hardcore Cleared: {settings.hardcoreCleared.length}/{FIGHTERS.length}
                </div>
                <button
                  onMouseEnter={() => setArcadeRow(arcadeHardcore ? 1 : 3)}
                  onClick={() => {
                    sound.menuConfirm();
                    setPickSlot(0);
                    setP1Locked(false);
                    setScene('charSelect');
                  }}
                  className={`cursor-pointer border-2 px-5 py-2 text-xs font-bold transition-all ${
                    arcadeRow === (arcadeHardcore ? 1 : 3)
                      ? 'scale-105 border-[#ffffff] bg-[#ffd23f] text-[#140d00] shadow-[0_0_18px_rgba(255,210,63,0.45)]'
                      : 'border-[#ffd23f] bg-[#ffd23f]/85 text-[#140d00] hover:bg-[#ffe45e]'
                  }`}
                >
                  ▶ {t(lang, 'launch')}
                </button>
              </div>
              <div className="mt-3 text-center text-[9px] tracking-wider text-[#7e749c]">
                ↑↓ ROW · ←→ CHANGE · ENTER LAUNCH · ESC BACK
              </div>
            </div>
          </div>
        )}

        {/* === CHARACTER SELECT QUICK ACTION BAR & VS CPU DIFFICULTY === */}
        {scene === 'charSelect' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[7.2%] z-10 flex flex-col items-center gap-1.5">
            {selectedMode === 'vsCpu' && (
              <div className="pointer-events-auto flex items-center gap-1.5 border border-[#3a3366] bg-[#0b0816]/95 px-2.5 py-0.5">
                <span className="mr-1 text-[10px] font-bold tracking-wider text-[#a69ec4]">
                  {t(lang, 'difficulty')}:
                </span>
                {CPU_DIFFICULTIES.map((d) => {
                  const active = clampCpuLevel(settings.cpuLevel) === d.level;
                  return (
                    <button
                      key={d.level}
                      onClick={() => {
                        sound.menuMove();
                        updateSettings({ cpuLevel: d.level });
                      }}
                      className={`cursor-pointer border px-2 py-0.5 text-[10px] font-bold tracking-wider transition-colors ${
                        active
                          ? 'border-[#ffd23f] bg-[#ffd23f] text-[#140d00]'
                          : 'border-[#342954] bg-[#120d1f] text-[#eceaf7] hover:border-[#ffd23f]/60'
                      }`}
                    >
                      {t(lang, d.key)}
                    </button>
                  );
                })}
              </div>
            )}
            {selectedMode === 'online' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 border border-[#ffe135]/70 bg-[#071133]/95 px-3 py-1 text-[10px] font-bold tracking-wider text-[#f0f4ff]">
                <span className="text-[#ffe135]">ROOM {lobby.code}</span>
                <span className="text-[#3fe0ff]">
                  {lobby.p1Handle}:{' '}
                  {lobby.p1Ready ? (
                    <span className="text-[#4ade80]">✓ READY</span>
                  ) : (
                    <span>{lang === 'fr' ? 'CHOIX...' : 'PICKING...'}</span>
                  )}
                </span>
                <span className="text-[#8da6e8]">VS</span>
                <span className="text-[#ff7373]">
                  {lobby.p2Handle}:{' '}
                  {lobby.p2Ready ? (
                    <span className="text-[#4ade80]">✓ READY</span>
                  ) : (
                    <span>{lang === 'fr' ? 'CHOIX...' : 'PICKING...'}</span>
                  )}
                </span>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {selectedMode === 'online' ? (
                <>
                  {lobby.role === 'host' || lobby.role === 'guest' ? (
                    (() => {
                      const selfLocked =
                        lobby.role === 'host' ? lobby.p1Ready : lobby.p2Ready;
                      return (
                        <>
                          <button
                            onClick={confirmCharacterPick}
                            className={`pointer-events-auto cursor-pointer border px-3.5 py-1 text-[11px] font-bold ${
                              selfLocked
                                ? 'border-[#4ade80] bg-[#4ade80] text-[#091a10] hover:bg-[#86efac]'
                                : 'border-[#ffd23f] bg-[#ffd23f] text-[#140d00] hover:bg-[#ffe566]'
                            }`}
                          >
                            {selfLocked
                              ? lang === 'fr'
                                ? '✓ PRÊT — CHANGER [ENTER]'
                                : '✓ READY — CHANGE [ENTER]'
                              : `${t(lang, 'confirm')} [ENTER]`}
                          </button>
                          {!selfLocked && (
                            <button
                              onClick={() => triggerRandomize(pickSlot, false)}
                              className="pointer-events-auto cursor-pointer border border-[#ffe135] bg-[#112a88]/95 px-3 py-1 text-[11px] font-bold text-[#ffe866] hover:bg-[#1c3eb8] hover:text-white"
                            >
                              ? {t(lang, 'randomize')} [R]
                            </button>
                          )}
                          <button
                            onClick={() => {
                              clearRoulette();
                              sound.menuBack();
                              if (selfLocked) {
                                onlineRef.current?.updatePick({ ready: false });
                              } else {
                                onlineRef.current?.leave();
                                setScene('onlineLobby');
                              }
                            }}
                            className="pointer-events-auto cursor-pointer border border-[#3a3366] bg-[#120d1f]/90 px-3 py-1 text-[11px] text-[#a69ec4] hover:text-white"
                          >
                            {selfLocked
                              ? lang === 'fr'
                                ? 'ANNULER [ESC]'
                                : 'UNLOCK [ESC]'
                              : lang === 'fr'
                              ? 'QUITTER [ESC]'
                              : 'LEAVE ROOM [ESC]'}
                          </button>
                        </>
                      );
                    })()
                  ) : (
                    <button
                      onClick={() => {
                        sound.menuBack();
                        onlineRef.current?.leave();
                        setScene('onlineLobby');
                      }}
                      className="pointer-events-auto cursor-pointer border border-[#3a3366] bg-[#120d1f]/90 px-3 py-1 text-[11px] text-[#a69ec4] hover:text-white"
                    >
                      {lang === 'fr' ? 'QUITTER [ESC]' : 'LEAVE ROOM [ESC]'}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={confirmCharacterPick}
                    className="pointer-events-auto cursor-pointer border border-[#ffd23f] bg-[#ffd23f] px-3.5 py-1 text-[11px] font-bold text-[#140d00] hover:bg-[#ffe566]"
                  >
                    {t(lang, 'confirm')} [ENTER]
                  </button>
                  <button
                    onClick={() => triggerRandomize(pickSlot, false)}
                    className="pointer-events-auto cursor-pointer border border-[#ffe135] bg-[#112a88]/95 px-3 py-1 text-[11px] font-bold text-[#ffe866] hover:bg-[#1c3eb8] hover:text-white"
                  >
                    ? {t(lang, 'randomize')} [R]
                  </button>
                  {selectedMode !== 'arcade' && (
                    <button
                      onClick={() => triggerRandomize('both', false)}
                      className="pointer-events-auto cursor-pointer border border-[#3fe0ff]/80 bg-[#0a235e]/95 px-3 py-1 text-[11px] font-bold text-[#9ff3ff] hover:border-[#3fe0ff] hover:bg-[#143787] hover:text-white"
                    >
                      ? {t(lang, 'randomBoth')}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      clearRoulette();
                      sound.menuBack();
                      if (pickSlot === 1) {
                        setPickSlot(0);
                        setP1Locked(false);
                      } else {
                        setScene(selectedMode === 'arcade' ? 'arcadeSetup' : 'menu');
                      }
                    }}
                    className="pointer-events-auto cursor-pointer border border-[#3a3366] bg-[#120d1f]/90 px-3 py-1 text-[11px] text-[#a69ec4] hover:text-white"
                  >
                    {t(lang, 'back')} [ESC]
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* === STAGE SELECT QUICK ACTION BAR === */}
        {scene === 'stageSelect' && (
          <div className="pointer-events-none absolute top-11 right-3 z-10 flex items-center gap-2">
            {selectedMode === 'online' && lobby.role !== 'host' ? (
              <div className="pointer-events-auto border border-[#ffe135]/70 bg-[#071133]/95 px-3 py-1 text-[11px] font-bold text-[#ffe135]">
                {lang === 'fr'
                  ? `EN ATTENTE DE ${lobby.p1Handle} POUR L'ARÈNE...`
                  : `WAITING FOR ${lobby.p1Handle} TO PICK STAGE...`}
              </div>
            ) : (
              <>
                <button
                  onClick={confirmStagePick}
                  className="pointer-events-auto cursor-pointer border border-[#ffd23f] bg-[#ffd23f] px-4 py-1 text-[11px] font-bold text-[#140d00]"
                >
                  ▶ FIGHT [ENTER]
                </button>
                <button
                  onClick={() => {
                    sound.menuMove();
                    let next = Math.floor(Math.random() * STAGES.length);
                    if (next === stageIdxRef.current && STAGES.length > 1) {
                      next = (next + 1) % STAGES.length;
                    }
                    stageIdxRef.current = next;
                    setStageIdx(next);
                    if (selectedMode === 'online') {
                      onlineRef.current?.updatePick({ stageId: STAGES[next].id });
                    }
                  }}
                  className="pointer-events-auto cursor-pointer border border-[#ffe135] bg-[#112a88]/95 px-3 py-1 text-[11px] font-bold text-[#ffe866] hover:bg-[#1c3eb8] hover:text-white"
                >
                  ? {t(lang, 'random')} [R]
                </button>
              </>
            )}
            <button
              onClick={() => {
                sound.menuBack();
                if (selectedMode === 'online') {
                  if (lobby.role === 'host' || lobby.role === 'guest') {
                    onlineRef.current?.backToCharSelect();
                  } else {
                    onlineRef.current?.leave();
                    setScene('onlineLobby');
                  }
                } else {
                  setScene('charSelect');
                }
              }}
              className="pointer-events-auto cursor-pointer border border-[#3a3366] bg-[#120d1f]/90 px-3 py-1 text-[11px] text-[#cfc4dc]"
            >
              {t(lang, 'back')}
            </button>
          </div>
        )}

        {/* === ONLINE LOBBY (ACCOUNTS + LEADERBOARD + REAL WEBSOCKET ROOMS) === */}
        {scene === 'onlineLobby' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
            <div className="sf2-panel max-h-[92%] w-full max-w-[600px] overflow-y-auto p-5 text-[#f0f4ff]">
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#ffe135] pb-2">
                <h2 className="sf2-title-text text-sm font-bold italic">{t(lang, 'onlineTitle')}</h2>
                <button
                  onClick={() => {
                    sound.menuBack();
                    onlineRef.current?.leave();
                    setScene('menu');
                  }}
                  className="cursor-pointer text-xs text-[#b8cdf8] hover:text-[#ffe135]"
                >
                  {t(lang, 'back')} [ESC]
                </button>
              </div>

              {authUser && playerProfile ? (
                <OnlineProfileBar
                  lang={lang}
                  profile={playerProfile}
                  activeTab={onlineTab}
                  onTabChange={setOnlineTab}
                  onSaveProfile={handleSaveOnlineProfile}
                  onSignOut={handleOnlineSignOut}
                />
              ) : (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-[#3251b8] bg-[#071133]/90 px-3 py-2.5">
                  <div className="text-[11px] text-[#c6d6fa]">
                    <span className="font-bold text-[#ffe135]">
                      {lang === 'fr' ? 'SALONS PRIVÉS' : 'PRIVATE ROOMS'}
                    </span>
                    <span className="ml-1.5 text-[#9eb7ef]">
                      {lang === 'fr'
                        ? '· Connectez-vous pour débloquer Match Rapide & Classement'
                        : '· Sign in with Google to unlock Quick Match & Leaderboard'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!authReady || authLoading}
                    onClick={() => {
                      sound.menuConfirm();
                      void handleOnlineSignIn();
                    }}
                    className="cursor-pointer border border-[#ffe135] bg-[#ffe135] px-3 py-1 text-[10px] font-bold text-[#140d00] hover:bg-[#fff08a] disabled:opacity-50"
                  >
                    {authLoading
                      ? '...'
                      : lang === 'fr'
                      ? 'CONNEXION GOOGLE'
                      : 'SIGN IN WITH GOOGLE'}
                  </button>
                  {authError && (
                    <div className="w-full text-[10px] text-[#ff7373]">{authError}</div>
                  )}
                </div>
              )}

              {authUser && playerProfile && onlineTab === 'leaderboard' ? (
                <OnlineLeaderboardPanel
                  lang={lang}
                  currentUid={playerProfile.uid}
                  leaderboard={leaderboard}
                  history={matchHistory}
                  loading={leaderboardLoading}
                  onRefresh={() => void refreshOnlineStats(playerProfile.uid)}
                />
              ) : (
                <>
                  {!lobby.code && !lobby.queued && (
                    <div className="space-y-4">
                      <div
                        className={`grid grid-cols-1 gap-3 ${
                          authUser && playerProfile ? 'sm:grid-cols-2' : ''
                        }`}
                      >
                        <button
                          onMouseEnter={() => setLobbyIdx(0)}
                          onClick={() => {
                            sound.menuConfirm();
                            onlineRef.current?.createRoom(playerProfile?.handle).catch(() => {});
                          }}
                          className={`cursor-pointer border-2 px-4 py-3 text-xs font-bold transition-all ${
                            !authUser || lobbyIdx === 0
                              ? 'border-[#ffffff] bg-[#ffd23f] text-[#140d00] shadow-[0_0_16px_rgba(255,210,63,0.4)]'
                              : 'border-[#ffd23f]/70 bg-[#ffd23f]/20 text-[#ffd23f] hover:bg-[#ffd23f] hover:text-[#140d00]'
                          }`}
                        >
                          {!authUser || lobbyIdx === 0 ? '▶ ' : '+ '}{t(lang, 'createRoom')}
                        </button>
                        {authUser && playerProfile && (
                          <button
                            onMouseEnter={() => setLobbyIdx(1)}
                            onClick={() => {
                              sound.menuConfirm();
                              onlineRef.current?.quickMatch(playerProfile.handle).catch(() => {});
                            }}
                            className={`cursor-pointer border-2 px-4 py-3 text-xs font-bold transition-all ${
                              lobbyIdx === 1
                                ? 'border-[#ffffff] bg-[#3fe0ff] text-[#05141f] shadow-[0_0_16px_rgba(63,224,255,0.4)]'
                                : 'border-[#3fe0ff] bg-[#3fe0ff]/15 text-[#9ff3ff] hover:bg-[#3fe0ff]/25'
                            }`}
                          >
                            {lobbyIdx === 1 ? '▶ ' : '⚡ '}{t(lang, 'quickMatch')}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 border-t border-[#2b2248] pt-4">
                        <input
                          type="text"
                          maxLength={6}
                          value={joinCodeInput}
                          onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                          placeholder={t(lang, 'enterCode')}
                          className="flex-1 border border-[#342954] bg-[#0a0714] px-3 py-2 font-mono text-sm tracking-widest text-[#ffd23f] uppercase outline-none focus:border-[#ffd23f]"
                        />
                        <button
                          onClick={() => {
                            if (!joinCodeInput.trim()) return;
                            sound.menuConfirm();
                            onlineRef.current?.joinRoom(joinCodeInput, playerProfile?.handle).catch(() => {});
                          }}
                          className="cursor-pointer border border-[#ffd23f] px-4 py-2 text-xs font-bold text-[#ffd23f] hover:bg-[#ffd23f] hover:text-[#140d00]"
                        >
                          {t(lang, 'joinRoom')}
                        </button>
                      </div>

                      {lobby.error && (
                        <div className="text-xs text-[#ff6666]">{lobby.error}</div>
                      )}
                    </div>
                  )}

                      {lobby.queued && (
                        <div className="py-6 text-center">
                          <div className="text-sm font-bold text-[#ffd23f]">
                            {t(lang, 'waitingOpponent')}
                          </div>
                          <p className="mt-1 text-xs text-[#a69ec4]">
                            Open another tab or have a friend press Quick Match to pair instantly.
                          </p>
                          <button
                            onClick={() => onlineRef.current?.leave()}
                            className="mt-4 cursor-pointer border border-[#342954] px-4 py-1.5 text-xs text-[#cfc4dc] hover:border-[#ffd23f]"
                          >
                            CANCEL
                          </button>
                        </div>
                      )}

                      {lobby.code && (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#342954] bg-[#0a0714] p-3">
                            <div>
                              <div className="text-[10px] text-[#a69ec4]">{t(lang, 'shareCode')}</div>
                              <div className="font-mono text-xl font-bold tracking-[0.25em] text-[#ffd23f]">
                                {lobby.code}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={copyInviteLink}
                                className="cursor-pointer border border-[#3fe0ff] px-3 py-1.5 text-[11px] font-bold text-[#9ff3ff] hover:bg-[#3fe0ff]/20"
                              >
                                {copiedLink ? t(lang, 'copied') : t(lang, 'copyLink')}
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className={lobby.opponentJoined ? 'text-[#4ade80]' : 'text-[#ffd23f]'}>
                              {lobby.opponentJoined ? t(lang, 'connected') : t(lang, 'waitingOpponent')}
                            </span>
                            <span className="text-[#a69ec4]">
                              ROLE: {lobby.role?.toUpperCase()} · SPECTATORS: {lobby.spectators}
                            </span>
                          </div>

                          {!lobby.opponentJoined ? (
                            <div className="border-t border-[#2b2248] pt-4 text-center">
                              <p className="text-xs text-[#b8cdf8]">
                                {lang === 'fr'
                                  ? 'Partagez le code ou le lien ci-dessus. L’écran de sélection des combattants et de l’arène s’ouvrira automatiquement dès qu’un adversaire rejoindra le salon.'
                                  : 'Share the room code or invite link above. The Character Select and Stage Select screens will open automatically once an opponent joins.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  sound.menuBack();
                                  onlineRef.current?.leave();
                                }}
                                className="mt-3 cursor-pointer border border-[#342954] px-4 py-1.5 text-xs text-[#cfc4dc] hover:border-[#ffd23f] hover:text-[#ffd23f]"
                              >
                                {lang === 'fr' ? 'QUITTER LE SALON' : 'LEAVE ROOM'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2248] pt-4">
                              <button
                                type="button"
                                onClick={() => {
                                  sound.menuConfirm();
                                  modeRef.current = 'online';
                                  setSelectedMode('online');
                                  const ownSlot: 0 | 1 = lobby.role === 'guest' ? 1 : 0;
                                  pickSlotRef.current = ownSlot;
                                  setPickSlot(ownSlot);
                                  setScene('charSelect');
                                }}
                                className="cursor-pointer border border-[#ffd23f] bg-[#ffd23f] px-4 py-1.5 text-xs font-bold text-[#140d00] hover:bg-[#ffe566]"
                              >
                                {lang === 'fr' ? '▶ CHOIX DES COMBATTANTS' : '▶ OPEN CHARACTER SELECT'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  sound.menuBack();
                                  onlineRef.current?.leave();
                                }}
                                className="cursor-pointer border border-[#342954] px-4 py-1.5 text-xs text-[#cfc4dc] hover:border-[#ffd23f] hover:text-[#ffd23f]"
                              >
                                {lang === 'fr' ? 'QUITTER LE SALON' : 'LEAVE ROOM'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
            </div>
          </div>
        )}

        {/* === OPTIONS OVERLAY === */}
        {scene === 'options' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
            <div className="sf2-panel w-full max-w-[470px] p-5 text-[#f0f4ff]">
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#ffe135] pb-2">
                <h2 className="sf2-title-text text-sm font-bold italic">{t(lang, 'optionsTitle')}</h2>
                <button
                  onClick={() => {
                    sound.menuBack();
                    setScene('menu');
                  }}
                  className="cursor-pointer text-xs text-[#b8cdf8] hover:text-[#ffe135]"
                >
                  {t(lang, 'back')} [ESC]
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <div
                  onMouseEnter={() => setOptionsRow(0)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 0 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 0 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 0 ? '▶ ' : ''}{t(lang, 'language')}
                  </span>
                  <div className="flex gap-1">
                    {(['en', 'fr'] as const).map((l) => (
                      <button
                        key={l}
                        onClick={() => updateSettings({ lang: l })}
                        className={`cursor-pointer border px-3 py-1 uppercase ${
                          settings.lang === l
                            ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                            : 'border-[#342954]'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(1)}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 ${
                    optionsRow === 1 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 1 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 1 ? '▶ ' : ''}{t(lang, 'difficulty')}
                  </span>
                  <div className="flex gap-1">
                    {CPU_DIFFICULTIES.map((d) => {
                      const active = clampCpuLevel(settings.cpuLevel) === d.level;
                      return (
                        <button
                          key={d.level}
                          onClick={() => {
                            sound.menuMove();
                            updateSettings({ cpuLevel: d.level });
                          }}
                          className={`cursor-pointer border px-2 py-1 text-[10px] font-bold ${
                            active
                              ? 'border-[#ffd23f] bg-[#ffd23f] text-[#140d00]'
                              : 'border-[#342954] hover:border-[#ffd23f]/60'
                          }`}
                        >
                          {t(lang, d.key)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(2)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 2 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 2 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 2 ? '▶ ' : ''}{t(lang, 'rounds')}
                  </span>
                  <div className="flex gap-1">
                    {[1, 2, 3].map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          sound.menuMove();
                          updateSettings({ roundsToWin: r });
                        }}
                        className={`cursor-pointer border px-3 py-1 font-mono ${
                          settings.roundsToWin === r
                            ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                            : 'border-[#342954]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(3)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 3 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 3 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 3 ? '▶ ' : ''}{t(lang, 'kbLayout')}
                  </span>
                  <div className="flex gap-1">
                    {(['qwerty', 'azerty'] as const).map((kb) => (
                      <button
                        key={kb}
                        onClick={() => updateSettings({ keyboardLayout: kb })}
                        className={`cursor-pointer border px-3 py-1 uppercase ${
                          settings.keyboardLayout === kb
                            ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                            : 'border-[#342954]'
                        }`}
                      >
                        {kb === 'qwerty' ? 'WASD' : 'ZQSD'}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(4)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 4 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 4 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 4 ? '▶ ' : ''}{t(lang, 'sfxVol')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                    className="w-36 accent-[#ffd23f]"
                  />
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(5)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 5 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 5 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 5 ? '▶ ' : ''}{t(lang, 'musicVol')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume}
                    onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
                    className="w-36 accent-[#ffd23f]"
                  />
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(6)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 6 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 6 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 6 ? '▶ ' : ''}{t(lang, 'voiceVol')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.voiceVolume}
                    onChange={(e) => updateSettings({ voiceVolume: Number(e.target.value) })}
                    className="w-36 accent-[#ffd23f]"
                  />
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(7)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 7 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 7 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 7 ? '▶ ' : ''}{t(lang, 'scanlines')}
                  </span>
                  <button
                    onClick={() => {
                      const nextCrt = !settings.arcadeCrt;
                      updateSettings({ arcadeCrt: nextCrt, scanlines: nextCrt });
                    }}
                    className={`cursor-pointer border px-3 py-1 ${
                      settings.arcadeCrt
                        ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                        : 'border-[#342954]'
                    }`}
                  >
                    {settings.arcadeCrt ? '240P CRT' : '1080P HD'}
                  </button>
                </div>

                <div
                  onMouseEnter={() => setOptionsRow(8)}
                  className={`flex items-center justify-between px-2 py-1.5 ${
                    optionsRow === 8 ? 'bg-[#ffd23f]/14 outline outline-1 outline-[#ffd23f]/65' : ''
                  }`}
                >
                  <span className={optionsRow === 8 ? 'font-bold text-[#ffd23f]' : ''}>
                    {optionsRow === 8 ? '▶ ' : ''}{t(lang, 'hitboxes')}
                  </span>
                  <button
                    onClick={() => updateSettings({ showHitboxes: !settings.showHitboxes })}
                    className={`cursor-pointer border px-3 py-1 ${
                      settings.showHitboxes
                        ? 'border-[#ffd23f] bg-[#ffd23f] font-bold text-[#140d00]'
                        : 'border-[#342954]'
                    }`}
                  >
                    {settings.showHitboxes ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <div className="mt-3 text-center text-[9px] tracking-wider text-[#7e749c]">
                ↑↓ SELECT · ←→ ADJUST · ESC BACK
              </div>
            </div>
          </div>
        )}

        {/* === BATTLE PAUSE OVERLAY === */}
        {scene === 'battle' && paused && !showMoveList && !showControls && (() => {
          const hasDiff = Boolean(currentCfg && (currentCfg.mode === 'vsCpu' || currentCfg.mode === 'training'));
          const offset = hasDiff ? 1 : 0;
          const pauseBtnClass = (idx: number, danger = false) =>
            `cursor-pointer border py-2 text-xs font-bold tracking-wider transition-all ${
              pauseIdx === idx
                ? danger
                  ? 'translate-x-1 border-[#ff5d73] bg-[#ff5d73] text-white'
                  : 'translate-x-1 border-[#ffd23f] bg-[#ffd23f] text-[#140d00]'
                : danger
                ? 'border-[#342954] text-[#a69ec4] hover:border-[#ff5555] hover:text-white'
                : 'border-[#342954] text-white hover:border-[#ffd23f]'
            }`;

          return (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#03081c]/82">
              <div className="sf2-panel flex w-full max-w-[310px] flex-col gap-2 p-5 text-center">
                <h2 className="sf2-title-text mb-1 text-base font-bold italic tracking-widest">
                  {t(lang, 'paused')}
                </h2>
                {hasDiff && currentCfg && (
                  <div
                    onMouseEnter={() => setPauseIdx(0)}
                    className={`mb-1 border p-2 ${
                      pauseIdx === 0
                        ? 'border-[#ffd23f] bg-[#ffd23f]/15'
                        : 'border-[#342954] bg-[#0b0816]'
                    }`}
                  >
                    <div className={`mb-1 text-[10px] font-bold tracking-wider ${pauseIdx === 0 ? 'text-[#ffd23f]' : 'text-[#a69ec4]'}`}>
                      {pauseIdx === 0 ? '◀ ' : ''}{t(lang, 'difficulty')}{pauseIdx === 0 ? ' ▶' : ''}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {CPU_DIFFICULTIES.map((d) => {
                        const active = clampCpuLevel(currentCfg.cpuLevel) === d.level;
                        return (
                          <button
                            key={d.level}
                            onClick={() => {
                              setPauseIdx(0);
                              sound.menuMove();
                              currentCfg.cpuLevel = d.level;
                              updateSettings({ cpuLevel: d.level });
                            }}
                            className={`cursor-pointer border py-1 text-[9px] font-bold ${
                              active
                                ? 'border-[#ffd23f] bg-[#ffd23f] text-[#140d00]'
                                : 'border-[#342954] text-[#eceaf7] hover:border-[#ffd23f]/60'
                            }`}
                          >
                            {t(lang, d.key)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <button
                  onMouseEnter={() => setPauseIdx(offset + 0)}
                  onClick={() => setPaused(false)}
                  className={pauseBtnClass(offset + 0)}
                >
                  {pauseIdx === offset + 0 ? '▶ ' : ''}{t(lang, 'resume')}
                </button>
                <button
                  onMouseEnter={() => setPauseIdx(offset + 1)}
                  onClick={() => currentCfg && launchMatch({ ...currentCfg })}
                  className={pauseBtnClass(offset + 1)}
                >
                  {pauseIdx === offset + 1 ? '▶ ' : ''}{t(lang, 'restart')}
                </button>
                <button
                  onMouseEnter={() => setPauseIdx(offset + 2)}
                  onClick={() => setShowMoveList(true)}
                  className={pauseBtnClass(offset + 2)}
                >
                  {pauseIdx === offset + 2 ? '▶ ' : ''}{t(lang, 'moveList')}
                </button>
                <button
                  onMouseEnter={() => setPauseIdx(offset + 3)}
                  onClick={() => setShowControls(true)}
                  className={pauseBtnClass(offset + 3)}
                >
                  {pauseIdx === offset + 3 ? '▶ ' : ''}{t(lang, 'menuControls')}
                </button>
                <button
                  onMouseEnter={() => setPauseIdx(offset + 4)}
                  onClick={() => {
                    setPaused(false);
                    setPickSlot(0);
                    setP1Locked(false);
                    setScene('charSelect');
                  }}
                  className={pauseBtnClass(offset + 4)}
                >
                  {pauseIdx === offset + 4 ? '▶ ' : ''}{t(lang, 'charSelect')}
                </button>
                <button
                  onMouseEnter={() => setPauseIdx(offset + 5)}
                  onClick={() => {
                    setPaused(false);
                    setScene('menu');
                  }}
                  className={pauseBtnClass(offset + 5, true)}
                >
                  {pauseIdx === offset + 5 ? '▶ ' : ''}{t(lang, 'mainMenu')}
                </button>
                <div className="mt-1 text-[9px] tracking-wider text-[#7e749c]">
                  ↑↓ SELECT · ENTER CONFIRM · ESC RESUME
                </div>
              </div>
            </div>
          );
        })()}

        {/* === POST-MATCH RESULT MENU (WINNER & LOSER PORTRAITS + REMATCH / CHANGE / QUIT) === */}
        {scene === 'battle' && matchEnded && currentCfg && (
          <MatchResultModal
            summary={matchEnded}
            cfg={currentCfg}
            lang={lang}
            onRematch={handleNextArcadeOrRematch}
            onChangeCharacters={() => {
              setMatchEnded(null);
              if (currentCfg.mode === 'online') {
                onlineRef.current?.backToCharSelect();
              } else {
                setPickSlot(0);
                setP1Locked(false);
                setScene('charSelect');
              }
            }}
            onQuit={() => {
              setMatchEnded(null);
              if (currentCfg.mode === 'online') onlineRef.current?.leave();
              setScene('menu');
            }}
          />
        )}

        {/* Battle corner pause hint */}
        {scene === 'battle' && !paused && !matchEnded && currentCfg?.mode !== 'online' && (
          <button
            onClick={() => setPaused(true)}
            className="absolute top-1.5 left-1/2 -translate-x-1/2 cursor-pointer opacity-0 transition-opacity hover:opacity-100 bg-[#07040c]/80 px-2 py-0.5 text-[9px] text-[#ffd23f]"
          >
            PAUSE [ESC]
          </button>
        )}

        {/* === MOVE LIST & CONTROLS MODALS === */}
        {showMoveList && (
          <MoveListModal
            initialFighterId={matchCfgRef.current?.p1Id ?? (FIGHTERS[p1Idx] ?? FIGHTERS[0]).id}
            lang={lang}
            onClose={() => setShowMoveList(false)}
          />
        )}
        {showControls && (
          <ControlsModal
            lang={lang}
            kbLayout={settings.keyboardLayout}
            onClose={() => setShowControls(false)}
          />
        )}
      </div>
    </main>
  );
}
