import { getFighter } from './characters';
import { FLOOR_Y, STAGE_WIDTH } from './stages';
import {
  FighterDef,
  FighterRuntime,
  INPUT,
  MatchConfig,
  MatchState,
  MoveData,
  MoveSlot,
} from './types';
import { sound } from './audio';

export const GRAVITY = 0.56;
export const ROUND_TIME_FRAMES = 99 * 60;
const STAGE_MIN_X = 64;
const STAGE_MAX_X = STAGE_WIDTH - 64;
const VIEW_W = 640;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function nextRng(state: MatchState): number {
  // Deterministic Mulberry32-style step
  let t = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function makeFighter(side: 0 | 1, defId: string, fullMeter = false): FighterRuntime {
  const def = getFighter(defId);
  const maxHp = 820 + def.stats.life * 45;
  return {
    side,
    defId: def.id,
    x: side === 0 ? STAGE_WIDTH / 2 - 128 : STAGE_WIDTH / 2 + 128,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: maxHp,
    maxHp,
    displayHp: maxHp,
    meter: fullMeter ? 200 : 0,
    guard: 100,
    guardRegenDelay: 0,
    action: 'idle',
    actionFrame: 0,
    stunFrames: 0,
    invulnFrames: 0,
    flashFrames: 0,
    currentMove: null,
    moveHitConfirmed: false,
    moveHitsDone: 0,
    comboCount: 0,
    comboDamage: 0,
    comboTimer: 0,
    airActionUsed: false,
    lastInput: 0,
    dirHistory: [],
    doubleTapDir: 0,
    doubleTapFrame: -99,
    afterimages: [],
    lastFrameInfo: null,
  };
}

export function createMatchState(cfg: MatchConfig, seed = 1337): MatchState {
  const fullMeter = cfg.mode === 'training' && (cfg.trainingFullMeter ?? true);
  return {
    frame: 0,
    round: 1,
    roundsWon: [0, 0],
    timer: ROUND_TIME_FRAMES,
    phase: cfg.mode === 'training' ? 'fight' : 'intro',
    phaseTimer: cfg.mode === 'training' ? 0 : 90,
    winner: null,
    hitstop: 0,
    superFreeze: 0,
    superOwner: null,
    superName: '',
    superIsMax: false,
    shakeTimer: 0,
    shakeIntensity: 0,
    cameraX: STAGE_WIDTH / 2 - VIEW_W / 2,
    fighters: [
      makeFighter(0, cfg.p1Id, fullMeter),
      makeFighter(1, cfg.p2Id, fullMeter),
    ],
    projectiles: [],
    particles: [],
    nextProjId: 1,
    rngState: seed,
    announcement: cfg.mode === 'training' ? '' : 'ROUND 1',
    announcementTimer: cfg.mode === 'training' ? 0 : 75,
    announcementColor: '#ffd23f',
    koFlashFrames: 0,
    scores: [0, 0],
    roundBonus: null,
  };
}

export function resetRound(state: MatchState, cfg: MatchConfig): void {
  const fullMeter = cfg.mode === 'training' && (cfg.trainingFullMeter ?? true);
  const m0 = state.fighters[0].meter;
  const m1 = state.fighters[1].meter;
  state.fighters = [
    makeFighter(0, cfg.p1Id, fullMeter),
    makeFighter(1, cfg.p2Id, fullMeter),
  ];
  // Carry over Reiatsu meter between rounds like classic fighters
  if (!fullMeter) {
    state.fighters[0].meter = m0;
    state.fighters[1].meter = m1;
  }
  state.timer = ROUND_TIME_FRAMES;
  state.projectiles = [];
  state.particles = [];
  state.hitstop = 0;
  state.superFreeze = 0;
  state.superOwner = null;
  state.koFlashFrames = 0;
  state.roundBonus = null;
  state.phase = 'intro';
  state.phaseTimer = 90;
  state.announcement = `ROUND ${state.round}`;
  state.announcementTimer = 75;
  state.announcementColor = '#ffd23f';
  state.cameraX = STAGE_WIDTH / 2 - VIEW_W / 2;
}

export function getFighterHurtbox(f: FighterRuntime): Rect {
  const crouching = f.action === 'crouch' || f.action === 'crouchGuard';
  const h = crouching ? 72 : 108;
  const w = 48;
  return {
    x: f.x - w / 2,
    y: f.y - h,
    w,
    h,
  };
}

export function getMoveHitbox(f: FighterRuntime, mv: MoveData): Rect {
  const ox = (mv.offsetX ?? 0) * 1.4;
  const oy = (mv.offsetY ?? 0) * 1.5;
  const rx = Math.round(mv.rangeX * 1.48);
  const ry = Math.round(mv.rangeY * 1.5);
  if (mv.kind === 'aoe') {
    return {
      x: f.x - rx,
      y: f.y - ry - 14 + oy,
      w: rx * 2,
      h: ry + 20,
    };
  }
  const x =
    f.facing === 1
      ? f.x + 12 + ox
      : f.x - 12 - ox - rx;
  return {
    x,
    y: f.y - 88 + oy,
    w: rx,
    h: ry,
  };
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnHitSparks(
  state: MatchState,
  x: number,
  y: number,
  color: string,
  count: number,
  ring = false
) {
  if (ring) {
    state.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      radius: 8,
      color,
      life: 14,
      maxLife: 14,
      kind: 'ring',
    });
  }
  for (let i = 0; i < count; i++) {
    const ang = nextRng(state) * Math.PI * 2;
    const spd = 2.2 + nextRng(state) * 5.2;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 2 + Math.floor(nextRng(state) * 3),
      color: i % 3 === 0 ? '#ffffff' : color,
      life: 12 + Math.floor(nextRng(state) * 10),
      maxLife: 22,
      gravity: 0.14,
      kind: 'spark',
    });
  }
}

function spawnCallout(state: MatchState, x: number, y: number, text: string, color: string) {
  state.particles.push({
    x,
    y,
    vx: 0,
    vy: -0.9,
    size: 10,
    color,
    life: 40,
    maxLife: 40,
    kind: 'text',
    text,
  });
}

function getRelativeDir(input: number, facing: 1 | -1): { fwd: boolean; back: boolean; up: boolean; down: boolean } {
  const left = (input & INPUT.LEFT) !== 0;
  const right = (input & INPUT.RIGHT) !== 0;
  const up = (input & INPUT.UP) !== 0;
  const down = (input & INPUT.DOWN) !== 0;
  return {
    fwd: facing === 1 ? right && !left : left && !right,
    back: facing === 1 ? left && !right : right && !left,
    up,
    down,
  };
}

function hasMotion(f: FighterRuntime, pattern: number[], windowFrames = 14, nowFrame = 0): boolean {
  let idx = pattern.length - 1;
  for (let i = f.dirHistory.length - 1; i >= 0; i--) {
    const entry = f.dirHistory[i];
    if (nowFrame - entry.frame > windowFrames) break;
    if (entry.dir === pattern[idx]) {
      idx--;
      if (idx < 0) return true;
    }
  }
  return false;
}

function startMove(
  state: MatchState,
  f: FighterRuntime,
  def: FighterDef,
  slot: MoveSlot,
  silentAudio: boolean
) {
  const mv = def.moves[slot];
  if (mv.meterCost && f.meter < mv.meterCost) return;
  if (mv.meterCost) {
    f.meter = Math.max(0, f.meter - mv.meterCost);
  }
  f.action = 'attack';
  f.actionFrame = 0;
  f.currentMove = slot;
  f.moveHitConfirmed = false;
  f.moveHitsDone = 0;

  if (mv.invulnStartup) {
    f.invulnFrames = Math.max(f.invulnFrames, mv.startup + 4);
  }
  if (mv.moveVy) {
    f.vy = mv.moveVy;
  }

  // Super Freeze cinematic activation for Ultimates & Bankai!
  if (mv.superFreeze && mv.superFreeze > 0) {
    state.superFreeze = mv.superFreeze;
    state.superOwner = f.side;
    state.superName = mv.name;
    state.superIsMax = slot === 'ultimate2';
    state.shakeTimer = 18;
    state.shakeIntensity = slot === 'ultimate2' ? 7 : 4;
    spawnHitSparks(state, f.x, f.y - 70, def.visuals.reiatsu, 24, true);
    if (!silentAudio) {
      sound.superFreeze(slot === 'ultimate2');
      sound.playVoice(f.defId, slot === 'ultimate2' ? 'ultimate2' : 'ultimate', f.side);
    }
  } else if (!silentAudio) {
    if (mv.kind === 'projectile' || mv.kind === 'beam') sound.projectile();
    else if (mv.kind === 'teleport') sound.shunpo();
    else sound.slash();

    if (slot === 'ultimate2') {
      sound.playVoice(f.defId, 'ultimate2', f.side);
    } else if (slot === 'ultimate1') {
      sound.playVoice(f.defId, 'ultimate', f.side);
    } else if (slot.startsWith('special') || slot === 'airSpecial') {
      sound.playVoice(f.defId, 'special', f.side);
    } else if (
      slot === 'heavy' ||
      slot === 'fwdHeavy' ||
      slot === 'upHeavy' ||
      slot === 'throwFwd' ||
      slot === 'throwBack'
    ) {
      // Gentle fallback callout (6.2s+ post-silence cooldown) so melee/grappler fighters stay lively
      sound.playVoice(f.defId, 'callout', f.side);
    }
  }
}

function chooseMoveFromInput(
  f: FighterRuntime,
  def: FighterDef,
  input: number,
  justPressed: number,
  frame: number
): MoveSlot | null {
  const air = f.y < FLOOR_Y - 1;
  const rel = getRelativeDir(input, f.facing);

  // Max Ultimate [M] (2 bars)
  if ((justPressed & INPUT.M) && f.meter >= 200) return 'ultimate2';
  // Ultimate [U] (1 bar)
  if ((justPressed & INPUT.U) && f.meter >= 100) return 'ultimate1';

  // Throw [P] (ground only)
  if ((justPressed & INPUT.P) && !air) {
    return rel.back ? 'throwBack' : 'throwFwd';
  }

  // Special [C] — supports both simple directional and quarter-circle motions (↓↘→, →↓↘, ↓↙←)
  if (justPressed & INPUT.C) {
    if (air) return 'airSpecial';
    if (hasMotion(f, [6, 2, 3], 14, frame) || rel.up) return 'specialUp';
    if (hasMotion(f, [2, 1, 4], 14, frame) || rel.down) return 'specialDown';
    if (hasMotion(f, [2, 3, 6], 14, frame)) return 'specialN';
    if (rel.fwd) return 'specialFwd';
    if (rel.back) return 'specialBack';
    return 'specialN';
  }

  // Heavy [B]
  if (justPressed & INPUT.B) {
    if (air) return 'airHeavy';
    if (rel.up) return 'upHeavy';
    if (rel.down) return 'crouchHeavy';
    if (rel.fwd) return 'fwdHeavy';
    if (rel.back) return 'backHeavy';
    return 'heavy';
  }

  // Light [A] (3-hit autocombos + low + air)
  if (justPressed & INPUT.A) {
    if (air) return 'airLight';
    if (rel.down) return 'crouchLight';
    if (f.action === 'attack' && f.currentMove === 'light1' && f.actionFrame >= def.moves.light1.startup) {
      return 'light2';
    }
    if (f.action === 'attack' && f.currentMove === 'light2' && f.actionFrame >= def.moves.light2.startup) {
      return 'light3';
    }
    return 'light1';
  }

  return null;
}

function canCancelCurrentMove(f: FighterRuntime, def: FighterDef, next: MoveSlot): boolean {
  if (f.action !== 'attack' || !f.currentMove) return true;
  const cur = def.moves[f.currentMove];
  if (f.actionFrame < cur.startup) return false;
  // Light chain
  if (f.currentMove === 'light1' && next === 'light2') return true;
  if (f.currentMove === 'light2' && next === 'light3') return true;
  // Normal -> Heavy / Special / Ultimate cancel on hit or active
  const isNormal = ['light1', 'light2', 'light3', 'crouchLight', 'heavy', 'fwdHeavy', 'upHeavy', 'crouchHeavy'].includes(f.currentMove);
  const isSpecial = next.startsWith('special');
  const isUlt = next === 'ultimate1' || next === 'ultimate2';
  if (isNormal && (isSpecial || isUlt) && f.moveHitConfirmed) return true;
  if (f.currentMove.startsWith('special') && isUlt && f.moveHitConfirmed) return true;
  return false;
}

function applyHit(
  state: MatchState,
  attacker: FighterRuntime,
  defender: FighterRuntime,
  atkDef: FighterDef,
  mv: MoveData,
  silentAudio: boolean,
  isProjectile = false
) {
  if (defender.invulnFrames > 0) return;

  // Check Throw Tech!
  if (mv.kind === 'throw') {
    if (
      defender.action === 'attack' &&
      defender.currentMove &&
      (defender.currentMove === 'throwFwd' || defender.currentMove === 'throwBack') &&
      defender.actionFrame <= 9
    ) {
      // Throw Tech!
      attacker.vx = -attacker.facing * 6;
      defender.vx = -defender.facing * 6;
      attacker.action = 'idle';
      defender.action = 'idle';
      attacker.currentMove = null;
      defender.currentMove = null;
      state.hitstop = 8;
      spawnHitSparks(state, (attacker.x + defender.x) / 2, defender.y - 30, '#ffd23f', 12, true);
      spawnCallout(state, (attacker.x + defender.x) / 2, defender.y - 54, 'TECH!', '#ffd23f');
      if (!silentAudio) sound.block();
      return;
    }
  }

  // Check Guarding
  const relDef = getRelativeDir(defender.lastInput, defender.facing);
  const canGuardAction =
    defender.action === 'idle' ||
    defender.action === 'walk' ||
    defender.action === 'crouch' ||
    defender.action === 'guard' ||
    defender.action === 'crouchGuard' ||
    defender.action === 'blockstun';

  let blocked = false;
  if (!mv.unblockable && canGuardAction && relDef.back && defender.y >= FLOOR_Y - 1) {
    const crouching = relDef.down;
    if (mv.low && !crouching) blocked = false;
    else if (mv.overhead && crouching) blocked = false;
    else blocked = true;
  }

  const impactX = (attacker.x + defender.x) / 2;
  const impactY = defender.y - 28;

  if (blocked) {
    const chip = mv.chipDamage ?? 0;
    defender.hp = Math.max(1, defender.hp - chip);
    defender.guard = Math.max(0, defender.guard - Math.max(6, Math.round(mv.damage * 0.22)));
    defender.guardRegenDelay = 75;
    defender.meter = Math.min(200, defender.meter + 5);
    attacker.meter = Math.min(200, attacker.meter + Math.round((mv.meterGain ?? 6) * 0.5));
    state.hitstop = Math.max(3, Math.floor(mv.hitstop * 0.7));

    const remainingAttacker = Math.max(0, mv.startup + mv.active + mv.recovery - attacker.actionFrame);
    attacker.lastFrameInfo = {
      moveName: mv.name,
      startup: mv.startup,
      active: mv.active,
      recovery: mv.recovery,
      advantage: mv.blockstun - remainingAttacker,
      kind: 'block',
    };

    if (defender.guard <= 0) {
      // GUARD BREAK!
      defender.guard = 100;
      defender.action = 'guardBreak';
      defender.actionFrame = 0;
      defender.stunFrames = 38;
      defender.vx = attacker.facing * 5;
      state.shakeTimer = 14;
      state.shakeIntensity = 6;
      spawnHitSparks(state, impactX, impactY, '#ff4d4d', 18, true);
      spawnCallout(state, defender.x, defender.y - 126, 'GUARD BREAK!', '#ff4d4d');
      if (!silentAudio) sound.guardBreak();
    } else {
      defender.action = 'blockstun';
      defender.actionFrame = 0;
      defender.stunFrames = mv.blockstun;
      defender.vx = attacker.facing * mv.pushback * 0.65;
      spawnHitSparks(state, impactX, impactY, '#7fe3ff', 7, true);
      if (!silentAudio) sound.block();
    }
    return;
  }

  // HIT! Check Counter Hit
  const counterHit = defender.action === 'attack' && defender.currentMove !== null;
  const armorAbsorb =
    counterHit &&
    defender.currentMove &&
    getFighter(defender.defId).moves[defender.currentMove].armor &&
    !mv.meterCost &&
    mv.kind !== 'throw';

  // Combo scaling (classic fighting game diminishing returns)
  const hitCount = defender.comboTimer > 0 ? attacker.comboCount + 1 : 1;
  const scaling = Math.max(0.45, 1 - (hitCount - 1) * 0.08);
  const rawDmg = mv.multiHits && mv.multiHits > 1 && !isProjectile
    ? Math.round(mv.damage / Math.min(mv.multiHits, 4))
    : mv.damage;
  const finalDmg = Math.max(8, Math.round(rawDmg * scaling * (counterHit ? 1.15 : 1)));

  defender.hp = Math.max(0, defender.hp - finalDmg);
  defender.flashFrames = 6;
  attacker.meter = Math.min(200, attacker.meter + (mv.meterGain ?? 8));
  defender.meter = Math.min(200, defender.meter + Math.round(finalDmg * 0.09));

  if (defender.comboTimer > 0) {
    attacker.comboCount += 1;
    attacker.comboDamage += finalDmg;
  } else {
    attacker.comboCount = 1;
    attacker.comboDamage = finalDmg;
  }
  defender.comboTimer = mv.hitstun + 18;
  // Classic 1991 Street Fighter II arcade points on hit!
  state.scores[attacker.side] +=
    Math.round(finalDmg / 10) * 100 +
    (counterHit ? 500 : 0) +
    (attacker.comboCount >= 2 ? attacker.comboCount * 200 : 0);

  const remainingAttacker = Math.max(0, mv.startup + mv.active + mv.recovery - attacker.actionFrame);
  attacker.lastFrameInfo = {
    moveName: mv.name,
    startup: mv.startup,
    active: mv.active,
    recovery: mv.recovery,
    advantage: mv.hitstun - remainingAttacker,
    kind: 'hit',
  };

  state.hitstop = mv.hitstop;
  state.shakeTimer = mv.damage >= 90 || mv.meterCost ? 10 : 4;
  state.shakeIntensity = mv.meterCost ? 6 : mv.damage >= 90 ? 4 : 2;

  spawnHitSparks(state, impactX, impactY, atkDef.visuals.reiatsu, mv.meterCost ? 18 : 11, true);
  if (counterHit && !armorAbsorb) {
    spawnCallout(state, defender.x, defender.y - 128, 'COUNTER!', '#ffd23f');
  }

  if (!silentAudio) {
    if (mv.damage >= 75 || mv.meterCost) sound.hitHeavy();
    else sound.hitLight();
  }

  if (armorAbsorb && defender.hp > 0) {
    spawnCallout(state, defender.x, defender.y - 56, 'ARMOR', '#ffcf33');
    return;
  }

  // Apply hitstun / launch / knockdown
  defender.currentMove = null;
  defender.vx = (mv.pushback < 0 ? -attacker.facing : attacker.facing) * Math.abs(mv.pushback);
  if (mv.launchY) {
    defender.vy = mv.launchY;
  }
  if (defender.hp <= 0) {
    defender.action = 'knockdown';
    defender.vy = -5.5;
    defender.vx = attacker.facing * 7.5;
    defender.stunFrames = 999;
  } else if (mv.knockdown && (!mv.multiHits || attacker.moveHitsDone >= mv.multiHits - 1 || isProjectile)) {
    defender.action = 'hitstun';
    defender.stunFrames = mv.hitstun + (counterHit ? 4 : 0);
    if (defender.y >= FLOOR_Y - 1 && !mv.launchY) defender.vy = -3.4;
  } else {
    defender.action = 'hitstun';
    defender.actionFrame = 0;
    defender.stunFrames = mv.hitstun + (counterHit ? 4 : 0);
  }
}

export function stepMatch(
  state: MatchState,
  cfg: MatchConfig,
  p1Input: number,
  p2Input: number,
  silentAudio = false
): void {
  state.frame++;

  // Update screen shake
  if (state.shakeTimer > 0) state.shakeTimer--;

  // Update particles even during hitstop/superfreeze for dramatic feel
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    if (pt.gravity) pt.vy += pt.gravity;
    if (pt.kind === 'ring' && pt.radius !== undefined) pt.radius += 2.6;
    pt.life--;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Smooth red trailing HP bar
  for (const f of state.fighters) {
    if (f.displayHp > f.hp) {
      f.displayHp = Math.max(f.hp, f.displayHp - Math.max(2, (f.displayHp - f.hp) * 0.08));
    } else {
      f.displayHp = f.hp;
    }
    if (f.flashFrames > 0) f.flashFrames--;
    for (let j = f.afterimages.length - 1; j >= 0; j--) {
      f.afterimages[j].alpha -= 0.1;
      if (f.afterimages[j].alpha <= 0) f.afterimages.splice(j, 1);
    }
  }

  if (state.announcementTimer > 0) state.announcementTimer--;
  if (state.koFlashFrames > 0) state.koFlashFrames--;

  // Super Freeze cinematic hold
  if (state.superFreeze > 0) {
    state.superFreeze--;
    if (state.superFreeze === 0) state.superOwner = null;
    return;
  }

  // Hitstop freeze frames
  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }

  // Phase management
  if (state.phase === 'intro') {
    if (state.phaseTimer === 89 && !silentAudio) {
      sound.setBattlePinch(false);
      sound.roundAnnounce();
    }
    if (state.phaseTimer === 72 && !silentAudio) {
      const speakerSide: 0 | 1 = state.round % 2 === 1 ? 0 : 1;
      const otherSide: 0 | 1 = speakerSide === 0 ? 1 : 0;
      sound.playVoice(state.fighters[speakerSide].defId, 'intro', speakerSide);
      sound.playVoice(state.fighters[otherSide].defId, 'intro', otherSide);
    }
    state.phaseTimer--;
    if (state.phaseTimer === 25) {
      state.announcement = 'FIGHT!';
      state.announcementTimer = 42;
      state.announcementColor = '#ff7a1a';
      if (!silentAudio) sound.roundFight();
    }
    if (state.phaseTimer <= 0) {
      state.phase = 'fight';
    }
    return;
  }

  if (state.phase === 'ko') {
    state.phaseTimer--;
    // Authentic 1991 Street Fighter II crunchy slow-motion K.O. launch arc (updates every 2nd frame!)
    if (state.phaseTimer % 2 === 0) {
      for (const f of state.fighters) {
        f.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f.x + f.vx * 0.55));
        f.y += f.vy * 0.55;
        if (f.y < FLOOR_Y) f.vy += GRAVITY * 0.52;
        else {
          f.y = FLOOR_Y;
          f.vy = 0;
          f.vx *= 0.78;
          if (f.hp <= 0) f.action = 'defeat';
        }
      }
    }
    if (state.phaseTimer <= 0) {
      const [f0, f1] = state.fighters;
      let roundWinner: 0 | 1 | 'draw' = 'draw';
      if (f0.hp > f1.hp) roundWinner = 0;
      else if (f1.hp > f0.hp) roundWinner = 1;

      if (roundWinner === 0) state.roundsWon[0]++;
      else if (roundWinner === 1) state.roundsWon[1]++;

      // Compute iconic SF2 post-round VITAL + TIME + PERFECT bonus!
      if (roundWinner !== 'draw') {
        const wf = state.fighters[roundWinner];
        const isPerfect = wf.hp === wf.maxHp;
        const vital = Math.round((wf.hp / wf.maxHp) * 100) * 100;
        const time = Math.ceil(state.timer / 60) * 100;
        const perfect = isPerfect ? 30000 : 0;
        const total = vital + time + perfect;
        state.roundBonus = {
          winner: roundWinner,
          vital,
          time,
          perfect,
          total,
          counted: 0,
          done: false,
        };
      }

      if (
        state.roundsWon[0] >= cfg.roundsToWin ||
        state.roundsWon[1] >= cfg.roundsToWin
      ) {
        if (state.roundBonus) {
          state.scores[state.roundBonus.winner] += state.roundBonus.total;
          state.roundBonus.counted = state.roundBonus.total;
          state.roundBonus.done = true;
        }
        state.phase = 'matchEnd';
        state.winner = state.roundsWon[0] > state.roundsWon[1] ? 0 : 1;
        state.fighters[state.winner].action = 'victory';
        const winName = getFighter(state.fighters[state.winner].defId).shortName;
        state.announcement = `${winName} WINS!`;
        state.announcementTimer = 9999;
        state.announcementColor = '#ffd23f';
        if (!silentAudio) {
          const isGrandVictory =
            cfg.mode === 'arcade' &&
            state.winner === 0 &&
            !!cfg.arcadeOpponents &&
            (cfg.arcadeStageIndex ?? 0) >= cfg.arcadeOpponents.length - 1;
          sound.startVictoryMusic(isGrandVictory);
          sound.playVoice(state.fighters[state.winner].defId, 'victory', state.winner);
        }
      } else {
        state.phase = 'roundEnd';
        state.phaseTimer = 118;
        if (roundWinner !== 'draw') {
          state.fighters[roundWinner].action = 'victory';
          const isPerfect = state.fighters[roundWinner].hp === state.fighters[roundWinner].maxHp;
          state.announcement = isPerfect ? 'PERFECT!' : `${getFighter(state.fighters[roundWinner].defId).shortName} WINS`;
          state.announcementTimer = 112;
          state.announcementColor = isPerfect ? '#3fe0ff' : '#ffd23f';
          if (!silentAudio) {
            sound.victoryFanfare();
            sound.playVoice(state.fighters[roundWinner].defId, 'victory', roundWinner);
          }
        }
      }
    }
    return;
  }

  if (state.phase === 'roundEnd') {
    state.phaseTimer--;
    // Iconic SF2 rapid score bonus tally tick-up!
    if (state.roundBonus && !state.roundBonus.done && state.phaseTimer < 100) {
      const stepAmt = Math.max(400, Math.ceil(state.roundBonus.total / 26 / 100) * 100);
      const remain = state.roundBonus.total - state.roundBonus.counted;
      const add = Math.min(remain, stepAmt);
      state.roundBonus.counted += add;
      state.scores[state.roundBonus.winner] += add;
      if (state.roundBonus.counted >= state.roundBonus.total) {
        state.roundBonus.done = true;
        if (!silentAudio) sound.scoreComplete();
      } else if (state.phaseTimer % 2 === 0 && !silentAudio) {
        sound.scoreTick();
      }
    }
    if (state.phaseTimer <= 0) {
      state.round++;
      resetRound(state, cfg);
    }
    return;
  }

  if (state.phase === 'matchEnd') {
    return;
  }

  // === ACTIVE FIGHT STEP ===
  const inputs: [number, number] = [p1Input, p2Input];

  // Training Mode auto-regeneration
  if (cfg.mode === 'training') {
    for (const f of state.fighters) {
      if (f.comboTimer <= 0 && f.action !== 'hitstun' && f.action !== 'knockdown') {
        f.hp = Math.min(f.maxHp, f.hp + 12);
        f.guard = Math.min(100, f.guard + 2);
      }
      if (cfg.trainingFullMeter !== false) {
        f.meter = 200;
      }
    }
  } else {
    state.timer = Math.max(0, state.timer - 1);
  }

  // Step each fighter
  for (let i = 0; i < 2; i++) {
    const f = state.fighters[i];
    const opp = state.fighters[1 - i];
    const def = getFighter(f.defId);
    const input = inputs[i];
    const justPressed = input & ~f.lastInput;
    const onGround = f.y >= FLOOR_Y - 1;

    // Record directional history for quarter-circle / double-tap Shunpo
    const rel = getRelativeDir(input, f.facing);
    let numpad = 5;
    if (rel.down && rel.fwd) numpad = 3;
    else if (rel.down && rel.back) numpad = 1;
    else if (rel.down) numpad = 2;
    else if (rel.up && rel.fwd) numpad = 9;
    else if (rel.up && rel.back) numpad = 7;
    else if (rel.up) numpad = 8;
    else if (rel.fwd) numpad = 6;
    else if (rel.back) numpad = 4;

    if (
      f.dirHistory.length === 0 ||
      f.dirHistory[f.dirHistory.length - 1].dir !== numpad
    ) {
      f.dirHistory.push({ dir: numpad, frame: state.frame });
      if (f.dirHistory.length > 24) f.dirHistory.shift();

      // Detect double-tap Forward/Back for Shunpo / Sonído Flash Step!
      if (numpad === 6 || numpad === 4) {
        const tapDir = numpad === 6 ? 1 : -1;
        if (f.doubleTapDir === tapDir && state.frame - f.doubleTapFrame <= 12) {
          if (onGround && (f.action === 'idle' || f.action === 'walk')) {
            f.action = tapDir === 1 ? 'dash' : 'backdash';
            f.actionFrame = 0;
            f.vx = f.facing * tapDir * (5.8 + def.stats.speed * 0.42);
            if (tapDir === -1) f.invulnFrames = 6;
            if (!silentAudio) sound.shunpo();
          }
          f.doubleTapDir = 0;
        } else {
          f.doubleTapDir = tapDir;
          f.doubleTapFrame = state.frame;
        }
      }
    }

    if (f.invulnFrames > 0) f.invulnFrames--;
    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer === 0) {
        opp.comboCount = 0;
        opp.comboDamage = 0;
      }
    }
    if (f.guardRegenDelay > 0) {
      f.guardRegenDelay--;
    } else if (f.guard < 100) {
      f.guard = Math.min(100, f.guard + 0.35);
    }

    // Auto-face opponent when neutral on ground
    if (
      onGround &&
      (f.action === 'idle' || f.action === 'walk' || f.action === 'crouch' || f.action === 'guard' || f.action === 'crouchGuard')
    ) {
      if (Math.abs(opp.x - f.x) > 4) {
        f.facing = opp.x >= f.x ? 1 : -1;
      }
    }

    f.actionFrame++;

    // Handle stunned / knocked down states
    if (f.action === 'hitstun' || f.action === 'blockstun' || f.action === 'guardBreak') {
      f.stunFrames--;
      f.vx *= onGround ? 0.82 : 0.96;
      if (f.stunFrames <= 0 && onGround) {
        f.action = 'idle';
        f.actionFrame = 0;
      }
    } else if (f.action === 'knockdown') {
      f.vx *= 0.82;
      if (f.actionFrame >= 32 && onGround) {
        f.action = 'wakeup';
        f.actionFrame = 0;
        f.invulnFrames = 14;
      }
    } else if (f.action === 'wakeup') {
      if (f.actionFrame >= 10) {
        f.action = 'idle';
        f.actionFrame = 0;
      }
    } else if (f.action === 'dash' || f.action === 'backdash') {
      if (f.actionFrame % 2 === 0) {
        f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, action: f.action, alpha: 0.9 });
      }
      f.vx *= 0.9;
      // Can cancel Shunpo dash directly into an attack!
      const cancelMove = chooseMoveFromInput(f, def, input, justPressed, state.frame);
      if (cancelMove) {
        startMove(state, f, def, cancelMove, silentAudio);
      } else if (f.actionFrame >= 12) {
        f.action = 'idle';
        f.actionFrame = 0;
      }
    } else if (f.action === 'attack' && f.currentMove) {
      const mv = def.moves[f.currentMove];
      // Check cancels (combo chain / special cancel / super cancel)
      const nextMove = chooseMoveFromInput(f, def, input, justPressed, state.frame);
      if (nextMove && canCancelCurrentMove(f, def, nextMove)) {
        startMove(state, f, def, nextMove, silentAudio);
      } else {
        // Movement & Anime Power Spawning during active frames
        if (f.actionFrame === mv.startup) {
          if (mv.kind === 'teleport') {
            f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, action: 'dash', alpha: 1 });
            // Shunpo / Kyoka Suigetsu / Kageoni behind opponent!
            const targetX = opp.x + f.facing * 42;
            f.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, targetX));
            f.facing = opp.x >= f.x ? 1 : -1;
            spawnHitSparks(state, f.x, f.y - 32, def.visuals.reiatsu, 14, true);
          } else if (mv.moveVx) {
            f.vx = f.facing * mv.moveVx;
            if (onGround) {
              spawnHitSparks(state, f.x - f.facing * 8, FLOOR_Y - 3, '#d8d4e8', 5, false);
            }
          }

          // Spawn Projectile, Beam, or Target-Summoned Anime Zone!
          if (mv.kind === 'projectile' || mv.kind === 'beam') {
            const isBeam = mv.kind === 'beam';
            if (mv.spawnAtTarget && mv.powerFx === 'lichtRegen') {
              // Uryu's Licht Regen: diagonal sky arrow barrage!
              const count = mv.volleyCount ?? 5;
              const perDmg = Math.max(16, Math.round(mv.damage / Math.min(count, 4)));
              for (let k = 0; k < count; k++) {
                const spread = (k - (count - 1) / 2) * 24;
                state.projectiles.push({
                  id: state.nextProjId++,
                  owner: f.side,
                  x: Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, opp.x - f.facing * 75 + spread)),
                  y: FLOOR_Y - 195 - k * 24,
                  vx: f.facing * 4.4,
                  vy: 10.6,
                  radius: mv.projectileSize ?? 14,
                  life: 44,
                  maxLife: 44,
                  damage: perDmg,
                  chipDamage: Math.max(4, Math.round((mv.chipDamage ?? 10) / 2)),
                  hitstun: mv.hitstun,
                  blockstun: mv.blockstun,
                  pushback: mv.pushback * 0.45,
                  launchY: -2.2,
                  knockdown: k === count - 1 && !!mv.knockdown,
                  color: mv.projectileColor ?? def.visuals.reiatsu,
                  coreColor: def.visuals.reiatsuCore,
                  style: mv.slashStyle,
                  powerFx: 'lichtRegen',
                  hitsRemaining: 1,
                  hitCooldown: 0,
                });
              }
            } else if (mv.spawnAtTarget) {
              // Kurohitsugi Coffin, Tsukishiro Ice Pillar, Senbonzakura Sword Pillars,
              // Ennetsu Jigoku Fire Pillars, Kageoni Shadow Blade, Sankt Zwinger Cross!
              const zoneX = Math.max(STAGE_MIN_X + 24, Math.min(STAGE_MAX_X - 24, opp.x));
              const zoneLife = mv.meterCost ? 46 : 32;
              const hits = mv.multiHits ?? (mv.meterCost ? 4 : 2);
              state.projectiles.push({
                id: state.nextProjId++,
                owner: f.side,
                x: zoneX,
                y: FLOOR_Y - 68,
                vx: 0,
                vy: 0,
                radius: Math.round((mv.projectileSize ?? 34) * 1.35),
                life: zoneLife,
                maxLife: zoneLife,
                damage: Math.max(18, Math.round(mv.damage / Math.min(hits, 4))),
                chipDamage: Math.max(5, Math.round((mv.chipDamage ?? 12) / 2)),
                hitstun: mv.hitstun,
                blockstun: mv.blockstun,
                pushback: mv.pushback * 0.4,
                launchY: mv.launchY ?? -3.2,
                knockdown: !!mv.knockdown,
                color: mv.projectileColor ?? def.visuals.reiatsu,
                coreColor: def.visuals.reiatsuCore,
                style: mv.slashStyle,
                powerFx: mv.powerFx,
                hitsRemaining: hits,
                hitCooldown: 0,
                isZone: true,
              });
              spawnHitSparks(state, zoneX, FLOOR_Y - 46, mv.projectileColor ?? def.visuals.reiatsu, 14, true);
            } else {
              const volley = mv.volleyCount ?? 1;
              const hits = isBeam ? (mv.multiHits ?? 4) : (mv.multiHits ?? 1);
              const perDmg =
                volley > 1
                  ? Math.max(16, Math.round(mv.damage / Math.min(volley, 4)))
                  : hits > 1
                  ? Math.max(18, Math.round(mv.damage / Math.min(hits, 4)))
                  : mv.damage;
              state.projectiles.push({
                id: state.nextProjId++,
                owner: f.side,
                x: f.x + f.facing * 42,
                y: f.y - 72 + (mv.offsetY ?? 0),
                vx: f.facing * (mv.projectileSpeed ?? 7.6),
                vy: 0,
                radius: Math.round((mv.projectileSize ?? 16) * 1.35),
                life: isBeam ? mv.active + 6 : 78,
                maxLife: isBeam ? mv.active + 6 : 78,
                damage: perDmg,
                chipDamage: mv.chipDamage ?? 10,
                hitstun: mv.hitstun,
                blockstun: mv.blockstun,
                pushback: mv.pushback * 0.72,
                launchY: mv.launchY ?? -2.2,
                knockdown: !!mv.knockdown,
                color: mv.projectileColor ?? def.visuals.reiatsu,
                coreColor: def.visuals.reiatsuCore,
                style: mv.slashStyle,
                powerFx: mv.powerFx,
                hitsRemaining: hits,
                hitCooldown: 0,
                isBeam,
                beamLength: f.currentMove === 'ultimate2' ? 400 : f.currentMove === 'ultimate1' ? 310 : 230,
              });
            }
          }
        }

        // Staggered multi-shot volleys (Starrk Cero Metralleta & Los Lobos, Uryu arrows, Grimmjow darts)
        if (
          mv.kind === 'projectile' &&
          !mv.spawnAtTarget &&
          (mv.volleyCount ?? 1) > 1 &&
          f.actionFrame > mv.startup &&
          f.actionFrame < mv.startup + mv.active
        ) {
          const volley = mv.volleyCount ?? 1;
          const interval = Math.max(2, Math.floor(mv.active / volley));
          const tick = f.actionFrame - mv.startup;
          if (tick % interval === 0 && Math.floor(tick / interval) < volley) {
            const shotIdx = Math.floor(tick / interval);
            const yJitter = ((shotIdx % 3) - 1) * 14;
            state.projectiles.push({
              id: state.nextProjId++,
              owner: f.side,
              x: f.x + f.facing * 42,
              y: f.y - 72 + yJitter,
              vx: f.facing * (mv.projectileSpeed ?? 9.2),
              vy: mv.powerFx === 'spiritWolf' ? -0.4 + (shotIdx % 2) * 0.8 : 0,
              radius: Math.round((mv.projectileSize ?? 14) * 1.3),
              life: 72,
              maxLife: 72,
              damage: Math.max(16, Math.round(mv.damage / Math.min(volley, 4))),
              chipDamage: Math.max(4, Math.round((mv.chipDamage ?? 10) / 2)),
              hitstun: mv.hitstun,
              blockstun: mv.blockstun,
              pushback: mv.pushback * 0.5,
              launchY: mv.launchY ?? -1.8,
              knockdown: shotIdx === volley - 1 && !!mv.knockdown,
              color: mv.projectileColor ?? def.visuals.reiatsu,
              coreColor: def.visuals.reiatsuCore,
              style: mv.slashStyle,
              powerFx: mv.powerFx,
              hitsRemaining: 1,
              hitCooldown: 0,
            });
          }
        }

        if (f.actionFrame >= mv.startup && f.actionFrame < mv.startup + mv.active) {
          if ((mv.kind === 'rush' || mv.kind === 'barrage') && f.actionFrame % 3 === 0) {
            f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, action: 'attack', alpha: 0.78 });
          }
          // Melee / Rush / Barrage / AoE / Throw Hitbox check
          if (mv.kind !== 'projectile' && mv.kind !== 'beam') {
            const maxHits = mv.multiHits ?? 1;
            const hitInterval = Math.max(3, Math.floor(mv.active / maxHits));
            const tickInActive = f.actionFrame - mv.startup;
            if (f.moveHitsDone < maxHits && tickInActive % hitInterval === 0) {
              const hitbox = getMoveHitbox(f, mv);
              const hurtbox = getFighterHurtbox(opp);
              if (rectsOverlap(hitbox, hurtbox)) {
                f.moveHitConfirmed = true;
                f.moveHitsDone++;
                applyHit(state, f, opp, def, mv, silentAudio, false);
              }
            }
          }
        }

        f.vx *= onGround ? 0.84 : 0.96;

        // End of move
        if (f.actionFrame >= mv.startup + mv.active + mv.recovery) {
          if (!f.moveHitConfirmed) {
            f.lastFrameInfo = {
              moveName: mv.name,
              startup: mv.startup,
              active: mv.active,
              recovery: mv.recovery,
              advantage: null,
              kind: 'whiff',
            };
          }
          f.action = onGround ? 'idle' : 'jump';
          f.currentMove = null;
          f.actionFrame = 0;
        }
      }
    } else {
      // Neutral movement & initiating attacks
      const nextMove = chooseMoveFromInput(f, def, input, justPressed, state.frame);
      if (nextMove) {
        startMove(state, f, def, nextMove, silentAudio);
      } else if (onGround) {
        const walkSpd = 2.4 + def.stats.speed * 0.25;
        if (rel.up) {
          f.vy = -12.6 - def.stats.speed * 0.16;
          f.vx = rel.fwd ? f.facing * walkSpd * 1.18 : rel.back ? -f.facing * walkSpd : 0;
          f.action = 'jump';
          f.actionFrame = 0;
          spawnHitSparks(state, f.x, FLOOR_Y - 2, '#e2ddf2', 5, false);
        } else if (rel.down) {
          f.vx = 0;
          f.action = rel.back ? 'crouchGuard' : 'crouch';
        } else if (rel.fwd) {
          f.vx = f.facing * walkSpd;
          f.action = 'walk';
          if (state.frame % 11 === 0) {
            spawnHitSparks(state, f.x - f.facing * 8, FLOOR_Y - 2, '#cfc8e2', 3, false);
          }
        } else if (rel.back) {
          f.vx = -f.facing * walkSpd * 0.78;
          // Show guard stance if opponent is attacking or projectile nearby
          const threat =
            opp.action === 'attack' ||
            state.projectiles.some((p) => p.owner !== f.side);
          f.action = threat ? 'guard' : 'walk';
        } else {
          f.vx *= 0.7;
          if (Math.abs(f.vx) < 0.2) f.vx = 0;
          f.action = 'idle';
        }
      }
    }

    // Physics integration
    f.x += f.vx;
    f.y += f.vy;
    if (f.y < FLOOR_Y) {
      f.vy += GRAVITY;
    } else {
      f.y = FLOOR_Y;
      if (f.vy > 0) {
        if (f.vy > 4.5) {
          spawnHitSparks(state, f.x, FLOOR_Y - 2, '#dfd9f0', 6, false);
        }
        f.vy = 0;
        if (f.action === 'jump') {
          f.action = 'idle';
          f.actionFrame = 0;
        } else if (f.action === 'hitstun' && f.stunFrames > 14) {
          f.action = 'knockdown';
          f.actionFrame = 0;
          state.shakeTimer = 6;
          state.shakeIntensity = 3;
          spawnHitSparks(state, f.x, FLOOR_Y - 3, '#e6e0f5', 10, false);
        }
      }
    }

    f.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f.x));
    f.lastInput = input;
  }

  // Pushbox collision so fighters don't overlap identically
  const [f0, f1] = state.fighters;
  const dist = Math.abs(f0.x - f1.x);
  const minDist = 54;
  if (dist < minDist && Math.abs(f0.y - f1.y) < 82) {
    const push = (minDist - dist) / 2;
    if (f0.x <= f1.x) {
      f0.x = Math.max(STAGE_MIN_X, f0.x - push);
      f1.x = Math.min(STAGE_MAX_X, f1.x + push);
    } else {
      f0.x = Math.min(STAGE_MAX_X, f0.x + push);
      f1.x = Math.max(STAGE_MIN_X, f1.x - push);
    }
  }

  // Clamp max separation so both fighters stay within 640px camera frame
  const maxSep = VIEW_W - 88;
  if (Math.abs(f0.x - f1.x) > maxSep) {
    const mid = (f0.x + f1.x) / 2;
    if (f0.x < f1.x) {
      f0.x = mid - maxSep / 2;
      f1.x = mid + maxSep / 2;
    } else {
      f0.x = mid + maxSep / 2;
      f1.x = mid - maxSep / 2;
    }
  }

  // Update Projectiles, Beams & Summoned Anime Zones
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (p.isBeam) {
      const owner = state.fighters[p.owner];
      p.x = owner.x + owner.facing * 20;
      p.y = owner.y - 34;
    } else if (!p.isZone) {
      p.x += p.vx;
      p.y += p.vy;
    }
    p.life--;
    if (p.hitCooldown > 0) p.hitCooldown--;

    const target = state.fighters[1 - p.owner];
    const owner = state.fighters[p.owner];
    const hurt = getFighterHurtbox(target);
    const pRect: Rect = p.isBeam
      ? {
          x: p.vx >= 0 ? p.x : p.x - (p.beamLength ?? 220),
          y: p.y - p.radius,
          w: p.beamLength ?? 220,
          h: p.radius * 2,
        }
      : p.isZone
      ? {
          x: p.x - p.radius,
          y: FLOOR_Y - p.radius * 2.4,
          w: p.radius * 2,
          h: p.radius * 2.5,
        }
      : {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

    if (p.hitCooldown === 0 && p.hitsRemaining > 0 && rectsOverlap(pRect, hurt)) {
      const atkDef = getFighter(owner.defId);
      const fakeMove: MoveData = {
        slot: 'specialN',
        name: 'Reiatsu Blast',
        inputLabel: '[C]',
        kind: p.isBeam ? 'beam' : 'projectile',
        startup: 0,
        active: 1,
        recovery: 0,
        damage: p.damage,
        chipDamage: p.chipDamage,
        hitstun: p.hitstun,
        blockstun: p.blockstun,
        hitstop: p.isBeam || p.isZone ? 4 : 6,
        pushback: p.pushback,
        launchY: p.launchY,
        knockdown: p.knockdown,
        rangeX: p.radius * 2,
        rangeY: p.radius * 2,
        meterGain: 4,
      };
      applyHit(state, owner, target, atkDef, fakeMove, silentAudio, true);
      p.hitsRemaining--;
      p.hitCooldown = p.isZone ? 7 : 5;

      // Iconic anime explosive detonation for Ulquiorra's Lanza & Soi Fon's Jakuho Raikoben!
      if (!p.isZone && (p.powerFx === 'lanza' || p.powerFx === 'jakuhoMissile')) {
        spawnHitSparks(state, p.x, p.y, p.color, 26, true);
        state.shakeTimer = 16;
        state.shakeIntensity = 7;
        p.isZone = true;
        p.vx = 0;
        p.vy = 0;
        p.radius = Math.max(p.radius * 1.6, 52);
        p.life = 22;
        p.maxLife = 22;
      } else if (!p.isBeam && !p.isZone && p.hitsRemaining <= 0) {
        p.life = 0;
      }
    }

    if (
      p.life <= 0 ||
      p.x < -90 ||
      p.x > STAGE_WIDTH + 90 ||
      (!p.isZone && p.y > FLOOR_Y + 18)
    ) {
      state.projectiles.splice(i, 1);
    }
  }

  // Smooth camera tracking both fighters
  const targetCamX = Math.max(
    0,
    Math.min(STAGE_WIDTH - VIEW_W, (f0.x + f1.x) / 2 - VIEW_W / 2)
  );
  state.cameraX += (targetCamX - state.cameraX) * 0.16;

  // Check K.O. or Time Over & Dynamic SF2 "HURRY UP!" Pinch Music (except in Training mode)
  if (cfg.mode !== 'training') {
    if (!silentAudio) {
      const isPinch =
        f0.hp / f0.maxHp < 0.26 ||
        f1.hp / f1.maxHp < 0.26 ||
        state.timer < 20 * 60;
      sound.setBattlePinch(isPinch);
    }

    if (f0.hp <= 0 || f1.hp <= 0 || state.timer <= 0) {
      state.phase = 'ko';
      state.phaseTimer = 96;
      state.koFlashFrames = 16;
      if (f0.hp <= 0 && f1.hp <= 0) {
        state.announcement = 'DOUBLE K.O.!';
      } else if (state.timer <= 0) {
        state.announcement = 'TIME OVER';
      } else {
        state.announcement = 'K.O.!';
      }
      state.announcementTimer = 96;
      state.announcementColor = '#ff3b1f';
      state.shakeTimer = 22;
      state.shakeIntensity = 8;
      if (!silentAudio) {
        sound.setBattlePinch(false);
        sound.ko();
        const projectedWinner: 0 | 1 | 'draw' =
          f0.hp > f1.hp ? 0 : f1.hp > f0.hp ? 1 : 'draw';
        const isMatchPointKo =
          projectedWinner !== 'draw' &&
          state.roundsWon[projectedWinner] + 1 >= cfg.roundsToWin;
        if (isMatchPointKo) {
          sound.fadeOutMusic(0.55);
        }
      }
    }
  }
}

// Smart, reactive 4-tier Fighting Game CPU AI:
// 1 = Easy, 2 = Medium, 3 = Hard, 4 = Expert
interface CpuProfile {
  guardChance: number;
  crouchGuard: number;
  jumpProj: number;
  actRate: number;
  comboRate: number;
  specialCancel: number;
  throwRate: number;
  ultRate: number;
  bankaiRate: number;
  antiAir: number;
  punishRate: number;
  approachBias: number;
}

const CPU_PROFILES: Record<1 | 2 | 3 | 4, CpuProfile> = {
  // Easy: relaxed pace, low guard, rare combos, approachable for beginners
  1: {
    guardChance: 0.14,
    crouchGuard: 0.18,
    jumpProj: 0.04,
    actRate: 0.032,
    comboRate: 0.18,
    specialCancel: 0.1,
    throwRate: 0.04,
    ultRate: 0.22,
    bankaiRate: 0.18,
    antiAir: 0.1,
    punishRate: 0.15,
    approachBias: 0.56,
  },
  // Medium: balanced arcade fighter, blocks reliably and chains basic combos
  2: {
    guardChance: 0.38,
    crouchGuard: 0.32,
    jumpProj: 0.14,
    actRate: 0.068,
    comboRate: 0.48,
    specialCancel: 0.35,
    throwRate: 0.12,
    ultRate: 0.46,
    bankaiRate: 0.4,
    antiAir: 0.32,
    punishRate: 0.42,
    approachBias: 0.7,
  },
  // Hard: strong guard, anti-airs, jump-overs, special cancels, and active Ultimates
  3: {
    guardChance: 0.66,
    crouchGuard: 0.52,
    jumpProj: 0.28,
    actRate: 0.115,
    comboRate: 0.76,
    specialCancel: 0.68,
    throwRate: 0.2,
    ultRate: 0.72,
    bankaiRate: 0.65,
    antiAir: 0.6,
    punishRate: 0.72,
    approachBias: 0.82,
  },
  // Expert: Captain-level AI with tight defense, whiff punishes, throw mixups & Bankai confirms
  4: {
    guardChance: 0.86,
    crouchGuard: 0.72,
    jumpProj: 0.42,
    actRate: 0.175,
    comboRate: 0.92,
    specialCancel: 0.88,
    throwRate: 0.26,
    ultRate: 0.9,
    bankaiRate: 0.88,
    antiAir: 0.84,
    punishRate: 0.92,
    approachBias: 0.9,
  },
};

export function computeCpuInput(
  state: MatchState,
  side: 0 | 1,
  level: number
): number {
  const lv = (level <= 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : 4) as 1 | 2 | 3 | 4;
  const p = CPU_PROFILES[lv];
  const me = state.fighters[side];
  const opp = state.fighters[1 - side];
  const dist = Math.abs(opp.x - me.x);
  const toward = opp.x >= me.x ? INPUT.RIGHT : INPUT.LEFT;
  const away = opp.x >= me.x ? INPUT.LEFT : INPUT.RIGHT;

  // Deterministic pseudo-random per-frame hash
  const r = Math.abs(Math.sin(state.frame * 12.9898 + side * 78.233) * 43758.5453) % 1;
  const r2 = Math.abs(Math.sin(state.frame * 39.346 + side * 11.135) * 23421.631) % 1;

  // 1. Defensive Reactions: Guard incoming attacks & projectiles
  const incomingProj = state.projectiles.some(
    (proj) => proj.owner !== side && Math.abs(proj.x - me.x) < 135
  );
  if ((opp.action === 'attack' && dist < 108) || incomingProj) {
    // High-tier AI jumps forward over incoming projectiles to close gap
    if (incomingProj && dist > 95 && r2 < p.jumpProj) {
      return toward | INPUT.UP;
    }
    if (r < p.guardChance) {
      const oppLow = opp.currentMove === 'crouchHeavy' || opp.currentMove === 'crouchLight';
      const shouldCrouch = oppLow ? r2 < p.crouchGuard + 0.25 : r2 < p.crouchGuard;
      return away | (shouldCrouch ? INPUT.DOWN : 0);
    }
  }

  // 2. Anti-Air DP when opponent jumps in close
  if (opp.y < -18 && dist < 82 && r < p.antiAir * 0.35) {
    return INPUT.UP | INPUT.C;
  }

  // 3. Hit-Confirmed Combo Chains & Bankai/Ultimate Cancels
  if (
    me.action === 'attack' &&
    (me.currentMove === 'light1' || me.currentMove === 'light2') &&
    me.moveHitConfirmed
  ) {
    if (lv >= 3 && me.meter >= 200 && r < p.bankaiRate * 0.65) {
      return INPUT.M;
    }
    if (lv >= 2 && me.meter >= 100 && me.currentMove === 'light2' && r < p.ultRate * 0.55) {
      return INPUT.U;
    }
    if (me.currentMove === 'light1' && r < p.comboRate) {
      return INPUT.A;
    }
    if (me.currentMove === 'light2' && r < p.specialCancel) {
      return r2 < 0.5 ? toward | INPUT.C : INPUT.C;
    }
  }

  // 4. Raw Bankai / Ultimate Punish when meter is charged
  if (me.meter >= 200 && dist < 215 && r < p.actRate * p.bankaiRate) {
    return INPUT.M;
  }
  if (me.meter >= 100 && dist < 195 && r < p.actRate * p.ultRate) {
    return INPUT.U;
  }

  // 5. Whiff / Hitstun Punish for Hard & Expert
  if (
    dist < 95 &&
    (opp.action === 'hitstun' || (opp.action === 'attack' && opp.actionFrame > 18)) &&
    r < p.actRate * (1 + p.punishRate)
  ) {
    if (dist < 56) return r2 < 0.55 ? INPUT.A : INPUT.B;
    return toward | INPUT.B;
  }

  // 6. Close-range offense & mixups
  if (dist < 58) {
    if (r < p.actRate) {
      if (r2 < p.throwRate) return INPUT.P; // Throw mixup
      if (r2 < p.throwRate + 0.34) return INPUT.A; // Fast light starter
      if (r2 < p.throwRate + 0.54) return INPUT.B; // Heavy hit
      if (r2 < p.throwRate + 0.72) return INPUT.DOWN | INPUT.B; // Low sweep
      return INPUT.UP | INPUT.C; // Rising special
    }
    // Easy AI occasionally pauses or steps back; Expert stays glued for pressure
    if (lv === 1 && r2 < 0.32) return 0;
    return r2 < 1 - p.approachBias * 0.65 ? away : toward;
  }

  // 7. Mid-range footsies & specials
  if (dist < 145) {
    if (r < p.actRate * 0.92) {
      if (r2 < 0.32) return toward | INPUT.B;
      if (r2 < 0.62) return toward | INPUT.C;
      if (r2 < 0.82) return INPUT.C;
      return INPUT.DOWN | INPUT.C;
    }
    if (lv >= 3 && r < p.actRate * 1.15 && r2 < 0.16) {
      return toward | INPUT.UP; // Jump-in pressure
    }
    return r2 < p.approachBias ? toward : 0;
  }

  // 8. Far range: approach or launch Getsuga / Cero / Heilig Pfeil
  if (r < p.actRate * 0.78) {
    return r2 < 0.65 ? INPUT.C : toward | INPUT.C;
  }
  return r2 < p.approachBias + 0.1 ? toward : 0;
}
