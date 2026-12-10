export type Lang = 'en' | 'fr';

export type KeyboardLayout = 'qwerty' | 'azerty';

export type Faction = 'Soul Society' | 'Substitute & Allies' | 'Hueco Mundo' | 'Wandenreich';

export type MoveSlot =
  | 'light1'
  | 'light2'
  | 'light3'
  | 'crouchLight'
  | 'airLight'
  | 'heavy'
  | 'fwdHeavy'
  | 'backHeavy'
  | 'upHeavy'
  | 'crouchHeavy'
  | 'airHeavy'
  | 'specialN'
  | 'specialFwd'
  | 'specialBack'
  | 'specialUp'
  | 'specialDown'
  | 'airSpecial'
  | 'throwFwd'
  | 'throwBack'
  | 'ultimate1'
  | 'ultimate2';

export type MoveKind =
  | 'melee'
  | 'projectile'
  | 'beam'
  | 'rush'
  | 'antiAir'
  | 'teleport'
  | 'barrage'
  | 'aoe'
  | 'throw'
  | 'counter';

export interface MoveData {
  slot: MoveSlot;
  name: string;
  inputLabel: string;
  kind: MoveKind;
  startup: number; // frames at 60fps
  active: number;
  recovery: number;
  damage: number;
  chipDamage?: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  pushback: number;
  launchY?: number;
  knockdown?: boolean;
  low?: boolean; // must crouch block
  overhead?: boolean; // must stand block
  unblockable?: boolean;
  armor?: boolean;
  invulnStartup?: boolean;
  rangeX: number;
  rangeY: number;
  offsetX?: number;
  offsetY?: number;
  moveVx?: number;
  moveVy?: number;
  multiHits?: number;
  projectileSpeed?: number;
  projectileSize?: number;
  projectileColor?: string;
  meterCost?: number; // 0, 100, or 200
  meterGain?: number;
  superFreeze?: number;
  slashStyle?: 'arc' | 'thrust' | 'wave' | 'burst' | 'ice' | 'fire' | 'petals' | 'cero' | 'lightning' | 'arrows' | 'shadow';
  powerFx?: PowerFx;
  spawnAtTarget?: boolean;
  volleyCount?: number;
}

export type PowerFx =
  | 'getsuga'
  | 'getsugaCross'
  | 'mugetsu'
  | 'iceDragon'
  | 'icePillar'
  | 'petals'
  | 'senbonPillars'
  | 'kendoWave'
  | 'zabimaruWhip'
  | 'kurohitsugi'
  | 'ceroOscuras'
  | 'lanza'
  | 'desgarron'
  | 'quincyArrow'
  | 'lichtRegen'
  | 'fairyShield'
  | 'laMuerte'
  | 'benihimeNet'
  | 'shunkoLightning'
  | 'ryujinFire'
  | 'shadowBlade'
  | 'shinsoNeedle'
  | 'spiritWolf'
  | 'greenDrill'
  | 'sakanadeMist'
  | 'poisonCloud'
  | 'jakuhoMissile'
  | 'bloodSlash'
  | 'almightyDark'
  | 'quincyCross'
  | 'wabisukeGravity'
  | 'tenranVortex'
  | 'enmaDome'
  | 'fornicarasTendrils'
  | 'cascadaTide'
  | 'nejibanaWhirlpool'
  | 'ryumonCrest'
  | 'santaTeresaScythe'
  | 'kazeshiniReap'
  | 'tengenGiant'
  | 'hainekoAsh'
  | 'ichimonjiInk'
  | 'suzumebachiSting'
  | 'hyotenBlossom';

export type HairStyle =
  | 'spiky'
  | 'bob'
  | 'longStraight'
  | 'wildSpikes'
  | 'shortSpiky'
  | 'ponytail'
  | 'slickBack'
  | 'emoSweep'
  | 'jagged'
  | 'parted'
  | 'longWavy'
  | 'shaggy'
  | 'messyHat'
  | 'longPonytail'
  | 'baldBeard'
  | 'hatLong'
  | 'shortSilver'
  | 'wildLong'
  | 'bowlCut'
  | 'bizarreCrown'
  | 'twinBraid'
  | 'braidFront'
  | 'kingBeard';

export type OutfitStyle =
  | 'shihakusho'
  | 'captainHaori'
  | 'espadaCoat'
  | 'quincyCloak'
  | 'uraharaCoat'
  | 'stealthSuit'
  | 'schoolUniform'
  | 'streetwear'
  | 'visoredSuit';

export type WeaponStyle =
  | 'giantCleaver'
  | 'katana'
  | 'twinBlades'
  | 'whipBlade'
  | 'spear'
  | 'bow'
  | 'gauntlets'
  | 'shieldOrbs'
  | 'barehand'
  | 'dualPistols'
  | 'scytheBlade'
  | 'broadsword';

export interface FighterVisuals {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  outfit: OutfitStyle;
  primary: string;
  secondary: string;
  accent: string;
  reiatsu: string;
  reiatsuCore: string;
  weapon: WeaponStyle;
  bladeColor: string;
  feature?: 'eyepatch' | 'scarf' | 'hollowMask' | 'glasses' | 'hat' | 'visor' | 'wings' | 'crown' | 'flowerPin' | 'horns' | 'strawHat' | 'mustache';
}

export interface FighterDef {
  id: string;
  name: string;
  shortName: string;
  title: { en: string; fr: string };
  faction: Faction;
  quote: { en: string; fr: string };
  stats: {
    life: number; // 1..10
    speed: number; // 1..10
    power: number; // 1..10
  };
  archetype: 'All-Rounder' | 'Rushdown' | 'Zoner' | 'Grappler / Heavy' | 'Mixup / Technical';
  visuals: FighterVisuals;
  moves: Record<MoveSlot, MoveData>;
}

export interface StageDef {
  id: string;
  name: { en: string; fr: string };
  subtitle: { en: string; fr: string };
  imageUrl: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  groundTop: string;
  groundBot: string;
  accent: string;
  particleType: 'sakura' | 'embers' | 'snow' | 'rain' | 'reiatsu' | 'sand' | 'sparks' | 'motes' | 'none';
  particleColor: string;
  theme:
    | 'karakura'
    | 'seireitei'
    | 'sokyoku'
    | 'huecoMundo'
    | 'lasNoches'
    | 'fakeKarakura'
    | 'dangai'
    | 'wahrwelt'
    | 'uraharaShop'
    | 'muken'
    | 'innerWorld'
    | 'silbern'
    | 'soulKingPalace'
    | 'rukongai';
}

// Deterministic 16-bit input bitmask (exact One Piexel layout)
export const INPUT = {
  LEFT: 1 << 0,
  RIGHT: 1 << 1,
  UP: 1 << 2,
  DOWN: 1 << 3,
  A: 1 << 4, // Light (C / J)
  B: 1 << 5, // Heavy (V / K)
  C: 1 << 6, // Special (B / L)
  P: 1 << 7, // Throw (F / U)
  U: 1 << 8, // Ultimate 1-bar (G / I)
  M: 1 << 9, // Max Ultimate 2-bar (H / O)
} as const;

export type FighterAction =
  | 'idle'
  | 'walk'
  | 'crouch'
  | 'jump'
  | 'dash'
  | 'backdash'
  | 'guard'
  | 'crouchGuard'
  | 'attack'
  | 'hitstun'
  | 'blockstun'
  | 'knockdown'
  | 'wakeup'
  | 'thrown'
  | 'victory'
  | 'defeat'
  | 'guardBreak';

export interface FighterRuntime {
  side: 0 | 1;
  defId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  displayHp: number; // red trail damage bar
  meter: number; // 0..200 (100 = 1 bar, 200 = 2 bars)
  guard: number; // 0..100
  guardRegenDelay: number;
  action: FighterAction;
  actionFrame: number;
  stunFrames: number;
  invulnFrames: number;
  flashFrames: number;
  currentMove: MoveSlot | null;
  moveHitConfirmed: boolean;
  moveHitsDone: number;
  comboCount: number;
  comboDamage: number;
  comboTimer: number;
  airActionUsed: boolean;
  lastInput: number;
  dirHistory: Array<{ dir: number; frame: number }>;
  doubleTapDir: -1 | 0 | 1;
  doubleTapFrame: number;
  afterimages: Array<{ x: number; y: number; facing: 1 | -1; action: FighterAction; alpha: number }>;
  lastFrameInfo: {
    moveName: string;
    startup: number;
    active: number;
    recovery: number;
    advantage: number | null;
    kind: 'hit' | 'block' | 'whiff';
  } | null;
}

export interface Projectile {
  id: number;
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  launchY: number;
  knockdown: boolean;
  color: string;
  coreColor: string;
  style: MoveData['slashStyle'];
  powerFx?: PowerFx;
  hitsRemaining: number;
  hitCooldown: number;
  isBeam?: boolean;
  beamLength?: number;
  /** Stationary zone/pillar/coffin/explosion anchored in place (e.g. Kurohitsugi, Tsukishiro) */
  isZone?: boolean;
}

export interface VfxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
  kind?: 'spark' | 'ring' | 'slash' | 'text' | 'smoke' | 'petal';
  text?: string;
  angle?: number;
  radius?: number;
}

export interface MatchConfig {
  mode: GameMode;
  p1Id: string;
  p2Id: string;
  stageId: string;
  roundsToWin: number;
  cpuLevel: number; // 1..5
  hardcore?: boolean;
  arcadeStageIndex?: number;
  arcadeOpponents?: string[];
  trainingDummy?: 'stand' | 'crouch' | 'guard' | 'cpu';
  trainingFullMeter?: boolean;
  showHitboxes?: boolean;
  onlineRole?: 'host' | 'guest' | 'spectator';
  roomCode?: string;
}

export interface MatchState {
  frame: number;
  round: number;
  roundsWon: [number, number];
  timer: number; // frames remaining (99 * 60)
  phase: 'intro' | 'fight' | 'ko' | 'roundEnd' | 'matchEnd';
  phaseTimer: number;
  winner: 0 | 1 | 'draw' | null;
  hitstop: number;
  superFreeze: number;
  superOwner: 0 | 1 | null;
  superName: string;
  superIsMax: boolean;
  shakeTimer: number;
  shakeIntensity: number;
  cameraX: number;
  fighters: [FighterRuntime, FighterRuntime];
  projectiles: Projectile[];
  particles: VfxParticle[];
  nextProjId: number;
  rngState: number;
  announcement: string;
  announcementTimer: number;
  announcementColor: string;
  koFlashFrames: number;
  scores: [number, number];
  roundBonus: {
    winner: 0 | 1;
    vital: number;
    time: number;
    perfect: number;
    total: number;
    counted: number;
    done: boolean;
  } | null;
}

export type GameMode = 'demo' | 'arcade' | 'vsCpu' | 'vsLocal' | 'training' | 'online';

export type SceneId =
  | 'title'
  | 'menu'
  | 'arcadeSetup'
  | 'charSelect'
  | 'stageSelect'
  | 'onlineLobby'
  | 'battle'
  | 'controls'
  | 'moveList'
  | 'options';

export interface GameSettings {
  lang: Lang;
  keyboardLayout: KeyboardLayout;
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  voiceVolume: number; // 0..1 (Japanese character voiceovers)
  scanlines: boolean;
  arcadeCrt: boolean; // Authentic 90s 240p pixelated CPS-1 CRT display
  showHitboxes: boolean;
  cpuLevel: number;
  roundsToWin: number;
  hardcoreCleared: string[]; // fighter IDs that cleared Arcade Hardcore
}
