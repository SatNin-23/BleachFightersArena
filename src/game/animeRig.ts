// Live2D-Style 60FPS 8-Part Articulated Skeletal Animator for All 24 Authentic Bleach Models
// Keeps all 24 exact anime character models (bleach_sprites_1..6.jpg) & all Bleach powers 100% intact while
// animating head, torso, backArm, frontArm, backThigh, backShin, frontThigh, and frontShin at silky 60fps:
//   - Street Fighter II two-segment leg locomotion (knee-hinged walking strides, crouch knee-fold, jump knee-tuck,
//     forward flip somersault, flying horizontal jump kicks, wide Hadoken/sword lunges, knockdown bent knees)
//   - True arm-driven sword swings (overhead/horizontal/rising/low/thrust) for all sword & spear characters
//   - True Street Fighter II punching, uppercutting, two-hand Hadoken/Cero blasts, and sky-raised victory fists
//     for all fist/claw characters, plus authentic Quincy bow-draw, dual-pistol, and fairy-cast arm choreography

import {
  ArticulatedPartSet,
  getFighterWeaponArmConfig,
  getProcessedFighterSprite,
  ProcessedFighterSprite,
} from './fighterSprites';
import { FighterDef, FighterRuntime, MoveData, MoveSlot } from './types';

interface TargetRigPose {
  bodyX: number;
  bodyY: number;
  bodyRot: number;
  torsoRot: number;
  torsoSkewX: number;
  torsoScaleX: number;
  torsoScaleY: number;
  headRot: number;
  // Independent shoulder-pivoted arms
  backArmRot: number;
  frontArmRot: number;
  // Two-segment hip + knee articulated legs
  backThighRot: number;
  backShinRot: number;
  backLegY: number;
  frontThighRot: number;
  frontShinRot: number;
  frontLegY: number;
  hemWave: number;
  blendRate: number; // 0..1 per-frame exponential smoothing rate
}

interface BlendedRigState {
  initialized: boolean;
  lastDefId: string;
  lastFrame: number;
  wasAirborne: boolean;
  landSquash: number;
  hitWobble: number;
  prevHp: number;
  bodyX: number;
  bodyY: number;
  bodyRot: number;
  torsoRot: number;
  torsoSkewX: number;
  torsoScaleX: number;
  torsoScaleY: number;
  headRot: number;
  backArmRot: number;
  frontArmRot: number;
  backThighRot: number;
  backShinRot: number;
  backLegY: number;
  frontThighRot: number;
  frontShinRot: number;
  frontLegY: number;
  hemWave: number;
  trail: Array<{
    screenX: number;
    screenY: number;
    facing: 1 | -1;
    bodyX: number;
    bodyY: number;
    bodyRot: number;
    torsoRot: number;
    torsoSkewX: number;
    headRot: number;
    backArmRot: number;
    frontArmRot: number;
    backThighRot: number;
    backShinRot: number;
    frontThighRot: number;
    frontShinRot: number;
  }>;
  dust: Array<{
    worldX: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    life: number;
    maxLife: number;
    tint: string;
  }>;
  prevAction: string;
  knockBounce: number;
}

interface AttackAnimMeta {
  attackPhase: 'none' | 'startup' | 'active' | 'recovery';
  attackProgress: number;
  swingType:
    | 'none'
    | 'slashHoriz'
    | 'slashUp'
    | 'slashDown'
    | 'slashLow'
    | 'slashSpin'
    | 'slashAirSpin'
    | 'thrust'
    | 'punch'
    | 'uppercut'
    | 'twoHandBlast'
    | 'kickMid'
    | 'kickHigh'
    | 'kickLow'
    | 'kickAir'
    | 'barrage'
    | 'bow'
    | 'pistols'
    | 'cast';
  /** Draw real pixel-art backArm in front of torso when left-side weapon/armored arm swings forward */
  promoteBackArm: boolean;
  weaponSwingAngle: number;
  weaponArcStart: number;
  weaponArcEnd: number;
  weaponExtend: number;
  crouchFold: number;
  kickAngle: number;
  isSuper: boolean;
  enableTrail: boolean;
}

const rigStates: [BlendedRigState, BlendedRigState] = [createFreshRigState(), createFreshRigState()];

function createFreshRigState(): BlendedRigState {
  return {
    initialized: false,
    lastDefId: '',
    lastFrame: -1,
    wasAirborne: false,
    landSquash: 0,
    hitWobble: 0,
    prevHp: 1000,
    bodyX: 0,
    bodyY: 0,
    bodyRot: 0,
    torsoRot: 0,
    torsoSkewX: 0,
    torsoScaleX: 1,
    torsoScaleY: 1,
    headRot: 0,
    backArmRot: 0,
    frontArmRot: 0,
    backThighRot: 0,
    backShinRot: 0,
    backLegY: 0,
    frontThighRot: 0,
    frontShinRot: 0,
    frontLegY: 0,
    hemWave: 0,
    trail: [],
    dust: [],
    prevAction: 'idle',
    knockBounce: 0,
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

// Pure fist / gauntlet / martial-arts fighters (Chad, Yoruichi, Soi Fon — Grimmjow holds his katana in sprite!)
function isMartialFighter(def: FighterDef): boolean {
  return def.visuals.weapon === 'barehand' || def.visuals.weapon === 'gauntlets';
}

type StancePersonality = 'aggressive' | 'stoic' | 'agile';

function getStancePersonality(def: FighterDef): StancePersonality {
  if (
    def.id === 'byakuya' ||
    def.id === 'aizen' ||
    def.id === 'ulquiorra' ||
    def.id === 'gin' ||
    def.id === 'uryu' ||
    def.id === 'starrk' ||
    def.id === 'yamamoto' ||
    def.id === 'shunsui' ||
    def.id === 'yhwach' ||
    def.id === 'unohana'
  ) {
    return 'stoic';
  }
  if (
    def.id === 'yoruichi' ||
    def.id === 'soifon' ||
    def.id === 'toshiro' ||
    def.id === 'rukia' ||
    def.id === 'nelliel' ||
    def.id === 'urahara' ||
    def.id === 'orihime' ||
    def.id === 'mayuri'
  ) {
    return 'agile';
  }
  return 'aggressive';
}

function computeTargetPoseAndMeta(
  fighter: FighterRuntime,
  def: FighterDef,
  frame: number
): { target: TargetRigPose; meta: AttackAnimMeta } {
  const act = fighter.action;
  const f = fighter.actionFrame;
  const stance = getStancePersonality(def);
  const martial = isMartialFighter(def);
  const armCfg = getFighterWeaponArmConfig(def.id);

  // Smooth 60fps Street Fighter II martial-arts breathing & guard pulse (00:00, 00:15, 00:21!)
  const tSec = frame / 60;
  const breathFreq = stance === 'agile' ? 5.6 : stance === 'stoic' ? 3.5 : 4.6;
  const breath = Math.sin(tSec * breathFreq);
  const weightShift = Math.sin(tSec * breathFreq * 0.5);
  const guardPulse = Math.sin(tSec * breathFreq + 0.65);
  const clothWind = Math.sin(tSec * 4.8) * 1.1 + Math.sin(tSec * 8.4) * 0.4;

  // Tailored idle arm sway that respects each character's actual sprite pose (sword-down, shoulder-sword, bow, pistols, raised guard)
  const idleBackArm =
    armCfg.rest === 'forward'
      ? guardPulse * 0.035
      : armCfg.rest === 'up'
      ? -0.03 + guardPulse * 0.05
      : armCfg.rest === 'upForward'
      ? -0.04 + guardPulse * 0.06
      : -0.06 + guardPulse * (stance === 'stoic' ? 0.04 : 0.08);
  const idleFrontArm =
    armCfg.rest === 'forward'
      ? -guardPulse * 0.03
      : armCfg.rest === 'upForward'
      ? -0.05 - guardPulse * 0.075
      : -0.06 - guardPulse * (stance === 'stoic' ? 0.04 : 0.08);

  const idleTarget: TargetRigPose = {
    bodyX: weightShift * (stance === 'stoic' ? 0.7 : 2.1),
    bodyY:
      stance === 'agile'
        ? -Math.abs(breath) * 3.4
        : stance === 'aggressive'
        ? -Math.abs(breath) * 2.2
        : breath * 0.9,
    bodyRot: 0,
    torsoRot:
      stance === 'aggressive'
        ? 0.06 + breath * 0.032
        : stance === 'agile'
        ? 0.05 + breath * 0.036
        : 0.015 + breath * 0.016,
    torsoSkewX: stance === 'stoic' ? breath * 0.014 : 0.024 + breath * 0.026,
    torsoScaleX: 1 + breath * (stance === 'stoic' ? 0.012 : 0.022),
    torsoScaleY: 1 - breath * (stance === 'stoic' ? 0.014 : 0.026),
    headRot: Math.sin(tSec * breathFreq - 0.7) * (stance === 'stoic' ? 0.025 : 0.058),
    backArmRot: idleBackArm,
    frontArmRot: idleFrontArm,
    // Planted athletic knee-flex bounce
    backThighRot: (martial ? 0.12 : 0.05) + weightShift * (stance === 'stoic' ? 0.02 : 0.06),
    backShinRot: (martial ? -0.08 : -0.03) - Math.max(0, breath) * 0.06,
    backLegY: 0,
    frontThighRot: (martial ? -0.14 : -0.06) - weightShift * (stance === 'stoic' ? 0.02 : 0.06),
    frontShinRot: (martial ? 0.16 : 0.07) + Math.max(0, breath) * 0.07,
    frontLegY: 0,
    hemWave: clothWind * (stance === 'stoic' ? 1.3 : 1.0),
    blendRate: 0.24,
  };

  const baseMeta: AttackAnimMeta = {
    attackPhase: 'none',
    attackProgress: 0,
    swingType: 'none',
    promoteBackArm: false,
    weaponSwingAngle: 0,
    weaponArcStart: -1.2,
    weaponArcEnd: 1.0,
    weaponExtend: 1,
    crouchFold: 0,
    kickAngle: 0,
    isSuper: false,
    enableTrail: false,
  };

  if (act === 'idle') return { target: idleTarget, meta: baseMeta };

  // === WALK: TRUE STREET FIGHTER II KNEE-BENDING LEG STRIDE + COUNTER-SWINGING ARMS (00:17, 00:20!) ===
  if (act === 'walk') {
    const movingBack = fighter.vx * fighter.facing < -0.1;
    const dirSign = movingBack ? -1 : 1;
    const strideFreq = movingBack ? 0.28 : 0.34;
    const phase = frame * strideFreq * dirSign;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const bounce = Math.abs(s);

    // Realistic two-segment gait: thigh swings forward/back while knee bends on lift & straightens on plant!
    const frontLift = Math.max(0, c);
    const backLift = Math.max(0, -c);

    return {
      target: {
        bodyX: dirSign * 4.5,
        bodyY: -bounce * 7.5,
        bodyRot: dirSign * 0.035,
        torsoRot: movingBack ? -0.08 + bounce * 0.04 : 0.2 + bounce * 0.07,
        torsoSkewX: movingBack ? -0.06 + s * 0.04 : 0.13 + s * 0.05,
        torsoScaleX: 1.04,
        torsoScaleY: 0.95 + bounce * 0.05,
        headRot: movingBack ? 0.06 : -0.1 - c * 0.06,
        // Arms swing in opposite rhythm to legs while respecting bow/pistols/shoulder-sword rest pose
        backArmRot:
          armCfg.rest === 'forward'
            ? -s * 0.1
            : armCfg.rest === 'up'
            ? -0.04 - s * 0.14
            : -0.14 - s * 0.32,
        frontArmRot:
          armCfg.rest === 'forward'
            ? s * 0.08
            : armCfg.rest === 'upForward'
            ? -0.06 + s * 0.18
            : -0.16 + s * 0.32,
        // Articulated thigh + knee-hinged shin walking stride!
        backThighRot: s * 0.56,
        backShinRot: backLift * 0.74 + 0.08,
        backLegY: -backLift * 8,
        frontThighRot: -s * 0.56,
        frontShinRot: frontLift * 0.74 + 0.08,
        frontLegY: -frontLift * 8,
        hemWave: 2.5 * dirSign + s * 1.4,
        blendRate: 0.38,
      },
      meta: baseMeta,
    };
  }

  // === SHUNPO FLASH-STEP DASH (LOW FORWARD BLITZ WITH DEEP KNEE DRIVE) ===
  if (act === 'dash') {
    const p = frame * 0.52;
    const s = Math.sin(p);
    return {
      target: {
        bodyX: 15,
        bodyY: -3 - Math.abs(s) * 4,
        bodyRot: 0.09,
        torsoRot: 0.4,
        torsoSkewX: 0.28,
        torsoScaleX: 1.12,
        torsoScaleY: 0.89,
        headRot: -0.26,
        backArmRot: 0.65 + s * 0.2,
        frontArmRot: -0.52 - s * 0.2,
        backThighRot: 0.64 + s * 0.2,
        backShinRot: 0.72,
        backLegY: -7,
        frontThighRot: -0.58 - s * 0.2,
        frontShinRot: 0.55,
        frontLegY: -5,
        hemWave: 3.8,
        blendRate: 0.48,
      },
      meta: { ...baseMeta, enableTrail: true },
    };
  }

  // === BACKDASH (SPRINGY BACKWARD HOP WITH TUCKED KNEES) ===
  if (act === 'backdash') {
    return {
      target: {
        bodyX: -12,
        bodyY: -10,
        bodyRot: -0.1,
        torsoRot: -0.24,
        torsoSkewX: -0.18,
        torsoScaleX: 1.06,
        torsoScaleY: 0.93,
        headRot: 0.16,
        backArmRot: -0.55,
        frontArmRot: -0.72,
        backThighRot: -0.36,
        backShinRot: 0.78,
        backLegY: -9,
        frontThighRot: 0.32,
        frontShinRot: 0.45,
        frontLegY: -6,
        hemWave: -3.4,
        blendRate: 0.48,
      },
      meta: { ...baseMeta, enableTrail: true },
    };
  }

  // === CROUCH & CROUCH GUARD (EXACT SF2 LOW KNEE-FOLD STANCE WITH REAL GUARD ARMS — 00:01!) ===
  if (act === 'crouch' || act === 'crouchGuard') {
    const guarding = act === 'crouchGuard';
    const crouchBackArm =
      armCfg.rest === 'forward'
        ? guarding
          ? -0.18
          : -0.08
        : armCfg.rest === 'up'
        ? guarding
          ? 0.56
          : 0.18
        : guarding
        ? -0.92
        : -0.32;
    const crouchFrontArm =
      armCfg.rest === 'forward'
        ? guarding
          ? -0.2
          : 0.1
        : armCfg.rest === 'upForward'
        ? guarding
          ? -0.24
          : -0.08
        : guarding
        ? -0.68
        : -0.28;
    return {
      target: {
        bodyX: guarding ? -4 : 3,
        bodyY: 26,
        bodyRot: 0,
        torsoRot: guarding ? -0.06 : 0.22,
        torsoSkewX: guarding ? -0.06 : 0.1,
        torsoScaleX: 1.12,
        torsoScaleY: 0.79,
        headRot: guarding ? 0.08 : -0.14,
        backArmRot: crouchBackArm,
        frontArmRot: crouchFrontArm,
        // Deep folded thighs + tucked knees (one knee low, front knee bent forward!)
        backThighRot: 0.56,
        backShinRot: -0.48,
        backLegY: -10,
        frontThighRot: -0.66,
        frontShinRot: 0.76,
        frontLegY: -11,
        hemWave: clothWind * 0.6,
        blendRate: 0.38,
      },
      meta: {
        ...baseMeta,
        crouchFold: 1,
        promoteBackArm: guarding && armCfg.side === 'left',
      },
    };
  }

  // === JUMP, AERIAL KNEE-TUCK & FORWARD SOMERSAULT FLIP (EXACT SF2 00:01, 00:03, 00:04, 00:16!) ===
  if (act === 'jump') {
    const rising = fighter.vy < -1.2;
    const movingFwd = fighter.vx * fighter.facing > 1.0;
    const movingBack = fighter.vx * fighter.facing < -1.0;

    // Classic Street Fighter II forward jump tucked somersault flip (00:16!)
    const inFlipWindow = movingFwd && fighter.y < 245 && fighter.vy > -6.5 && fighter.vy < 4.5;
    const flipProgress = inFlipWindow ? clamp01((fighter.vy + 6.5) / 11) : 0;
    const flipRot = inFlipWindow ? flipProgress * Math.PI * 1.85 : movingFwd ? 0.18 : movingBack ? -0.16 : 0.04;

    return {
      target: {
        bodyX: movingFwd ? 4 : movingBack ? -4 : 0,
        bodyY: rising ? -8 : 0,
        bodyRot: flipRot,
        torsoRot: inFlipWindow ? 0.34 : rising ? 0.18 : 0.22,
        torsoSkewX: rising ? 0.08 : -0.05,
        torsoScaleX: rising ? 0.92 : 1.04,
        torsoScaleY: rising ? 1.08 : 0.95,
        headRot: inFlipWindow ? 0.22 : rising ? -0.12 : 0.14,
        // Arms tucked tightly to chest during jump & flip (00:03, 00:04, 00:16!)
        backArmRot: inFlipWindow ? -0.72 : -0.48,
        frontArmRot: inFlipWindow ? -0.88 : -0.62,
        // Knees driven high up into chest (00:01, 00:03, 00:04!)
        backThighRot: rising || inFlipWindow ? -0.34 : 0.22,
        backShinRot: rising || inFlipWindow ? 0.92 : 0.42,
        backLegY: rising || inFlipWindow ? -13 : -6,
        frontThighRot: rising || inFlipWindow ? -0.86 : -0.28,
        frontShinRot: rising || inFlipWindow ? 1.14 : 0.48,
        frontLegY: rising || inFlipWindow ? -19 : -9,
        hemWave: rising ? -3.2 : 3.6,
        blendRate: inFlipWindow ? 0.42 : 0.32,
      },
      meta: baseMeta,
    };
  }

  // === STANDING GUARD & BLOCKSTUN (REAL WEAPON/ARMORED ARM RAISED TO PARRY + BRACED STANCE!) ===
  if (act === 'guard' || act === 'blockstun') {
    const push = act === 'blockstun' ? -9 + Math.sin(frame * 2.1) * 3.2 : -3;
    const guardBackArm =
      armCfg.rest === 'forward' ? -0.18 : armCfg.rest === 'up' ? 0.62 : -1.04;
    const guardFrontArm =
      armCfg.rest === 'forward' ? -0.22 : armCfg.rest === 'upForward' ? -0.26 : -0.64;
    return {
      target: {
        bodyX: push,
        bodyY: 6,
        bodyRot: -0.04,
        torsoRot: -0.16,
        torsoSkewX: -0.12,
        torsoScaleX: 0.97,
        torsoScaleY: 0.93,
        headRot: 0.12,
        backArmRot: guardBackArm,
        frontArmRot: guardFrontArm,
        backThighRot: 0.34,
        backShinRot: -0.14,
        backLegY: 0,
        frontThighRot: -0.28,
        frontShinRot: 0.32,
        frontLegY: 0,
        hemWave: -2.2,
        blendRate: 0.48,
      },
      meta: {
        ...baseMeta,
        promoteBackArm: armCfg.side === 'left',
      },
    };
  }

  // === HITSTUN & GUARD BREAK (ARMS FLUNG WIDE + CHEST ARCHED / MID-AIR LAUNCH TUMBLE — 00:06, 00:18!) ===
  if (act === 'hitstun' || act === 'guardBreak') {
    const inAirLaunch = fighter.y < 296;
    if (inAirLaunch) {
      // Dramatic SF2 / Bleach mid-air horizontal launch tumble (00:06!)
      const spin = -0.85 - Math.min(2.4, f * 0.2);
      return {
        target: {
          bodyX: -6,
          bodyY: -10,
          bodyRot: spin,
          torsoRot: -0.34,
          torsoSkewX: -0.18,
          torsoScaleX: 0.95,
          torsoScaleY: 1.06,
          headRot: -0.38,
          backArmRot: 0.85,
          frontArmRot: -1.15,
          backThighRot: -0.25,
          backShinRot: 0.88,
          backLegY: -8,
          frontThighRot: -0.58,
          frontShinRot: 0.96,
          frontLegY: -12,
          hemWave: -3.5,
          blendRate: 0.62,
        },
        meta: baseMeta,
      };
    }

    // Grounded hitstun reel-back (Dhalsim at 00:18: arms flung open, torso arched back, front knee lifted!)
    const shake = Math.sin(frame * 2.4) * 4.5;
    return {
      target: {
        bodyX: -11 + shake,
        bodyY: -3,
        bodyRot: -0.12,
        torsoRot: -0.38,
        torsoSkewX: -0.26,
        torsoScaleX: 0.92,
        torsoScaleY: 1.08,
        headRot: -0.44,
        backArmRot: 0.78,
        frontArmRot: -0.98,
        backThighRot: 0.14,
        backShinRot: 0.12,
        backLegY: 0,
        frontThighRot: -0.38,
        frontShinRot: 0.56,
        frontLegY: -7,
        hemWave: -3.2,
        blendRate: 0.6,
      },
      meta: baseMeta,
    };
  }

  // === KNOCKDOWN & DEFEAT (ARC -> FLAT ON BACK WITH KNEES BENT UP — 00:00 & 00:07!) ===
  if (act === 'knockdown' || act === 'defeat') {
    const ease = easeOutCubic(Math.min(1, f / 9));
    const bounceArc =
      f < 9
        ? -Math.sin(clamp01(f / 9) * Math.PI) * 24
        : f < 16
        ? -Math.sin(clamp01((f - 9) / 7) * Math.PI) * 9
        : 0;
    return {
      target: {
        bodyX: -12 * ease,
        bodyY: bounceArc + 8 * ease,
        bodyRot: (-Math.PI / 2) * ease,
        torsoRot: -0.22 * ease,
        torsoSkewX: -0.1 * ease,
        torsoScaleX: 1,
        torsoScaleY: 1,
        headRot: 0.24 * ease,
        backArmRot: 0.68 * ease,
        frontArmRot: -0.82 * ease,
        // Bent knees & kicking shins on the mat just like Dhalsim at 00:00 & 00:07!
        backThighRot: -0.24 * ease,
        backShinRot: 0.72 * ease,
        backLegY: 0,
        frontThighRot: -0.52 * ease,
        frontShinRot: 0.92 * ease,
        frontLegY: 0,
        hemWave: 0,
        blendRate: 0.48,
      },
      meta: baseMeta,
    };
  }

  // === WAKEUP (SPRINGY ROLL-UP BACK INTO STANCE) ===
  if (act === 'wakeup') {
    const ease = easeOutCubic(Math.min(1, f / 11));
    return {
      target: {
        bodyX: -10 * (1 - ease),
        bodyY: -Math.sin(ease * Math.PI) * 16,
        bodyRot: (-Math.PI / 2) * (1 - ease),
        torsoRot: 0.18 * ease,
        torsoSkewX: 0.06 * ease,
        torsoScaleX: 1 + (1 - ease) * 0.08,
        torsoScaleY: 1 - (1 - ease) * 0.08,
        headRot: -0.06 * ease,
        backArmRot: -0.2 * ease,
        frontArmRot: -0.3 * ease,
        backThighRot: 0.22 * (1 - ease),
        backShinRot: 0.4 * (1 - ease),
        backLegY: 0,
        frontThighRot: -0.3 * (1 - ease),
        frontShinRot: 0.5 * (1 - ease),
        frontLegY: 0,
        hemWave: 1.8,
        blendRate: 0.38,
      },
      meta: baseMeta,
    };
  }

  // === VICTORY (RAISES EACH FIGHTER'S REAL SWORD ARM / ARMORED FIST / BOW / PISTOLS SKYWARD — 00:08–00:14!) ===
  if (act === 'victory') {
    const raiseEase = easeOutCubic(Math.min(1, f / 14));
    let vicBackArm = 0.22 * raiseEase;
    let vicFrontArm = 0.22 * raiseEase;
    let promoteBackArm = false;

    if (armCfg.side === 'left' && armCfg.rest === 'down') {
      // Raise real sword-holding right arm or Chad's giant Brazo Derecha arm proudly toward the sky!
      vicBackArm = -2.55 * raiseEase;
      vicFrontArm = 0.22 * raiseEase;
      promoteBackArm = true;
    } else if (armCfg.side === 'left' && armCfg.rest === 'up') {
      // Kenpachi lifts his already-raised shoulder sword proudly higher!
      vicBackArm = -0.36 * raiseEase;
      vicFrontArm = 0.24 * raiseEase;
      promoteBackArm = true;
    } else if (armCfg.side === 'right') {
      // Rukia / Yoruichi / Soi Fon lift their real front sword / fist / Suzumebachi stinger skyward!
      vicBackArm = 0.22 * raiseEase;
      vicFrontArm = -0.48 * raiseEase;
    } else if (armCfg.side === 'both' && armCfg.rest === 'down') {
      // Shunsui raises both twin-blade arms!
      vicBackArm = -2.42 * raiseEase;
      vicFrontArm = -1.78 * raiseEase;
      promoteBackArm = true;
    } else if (armCfg.side === 'both' && armCfg.rest === 'forward') {
      // Uryu lifts Quincy Bow / Starrk lifts dual pistols!
      vicBackArm = -0.18 * raiseEase;
      vicFrontArm = -0.34 * raiseEase;
    } else {
      // Orihime raises both arms happily!
      vicBackArm = -1.18 * raiseEase;
      vicFrontArm = -0.42 * raiseEase;
      promoteBackArm = true;
    }

    return {
      target: {
        ...idleTarget,
        bodyX: 0,
        bodyY: -2 + Math.sin(tSec * 3.2) * 1.4,
        torsoRot: -0.06 * raiseEase,
        torsoScaleX: 1.03,
        torsoScaleY: 1.04,
        headRot: -0.08 * raiseEase + Math.sin(tSec * 2.4) * 0.03,
        backArmRot: vicBackArm,
        frontArmRot: vicFrontArm,
        backThighRot: 0.14,
        backShinRot: -0.06,
        frontThighRot: -0.14,
        frontShinRot: 0.1,
        hemWave: clothWind * 2.0,
        blendRate: 0.22,
      },
      meta: {
        ...baseMeta,
        promoteBackArm,
        weaponSwingAngle: -Math.PI * 0.48,
      },
    };
  }

  // === ATTACK CHOREOGRAPHY (SF2 LEGS + SWINGING SWORD ARMS / PUNCHING FIST ARMS!) ===
  if (act === 'attack' && fighter.currentMove) {
    return computeAttackTarget(idleTarget, def, fighter.currentMove, def.moves[fighter.currentMove], f, frame);
  }

  return { target: idleTarget, meta: baseMeta };
}

function computeAttackTarget(
  idle: TargetRigPose,
  def: FighterDef,
  slot: MoveSlot,
  mv: MoveData,
  actionFrame: number,
  globalFrame: number
): { target: TargetRigPose; meta: AttackAnimMeta } {
  const inStartup = actionFrame < mv.startup;
  const inActive = actionFrame >= mv.startup && actionFrame < mv.startup + mv.active;
  const phase: AttackAnimMeta['attackPhase'] = inStartup
    ? 'startup'
    : inActive
    ? 'active'
    : 'recovery';

  const sT = easeInOutQuad(actionFrame / Math.max(1, mv.startup));
  const aT = inActive ? clamp01((actionFrame - mv.startup) / Math.max(1, mv.active)) : 1;
  const rT =
    phase === 'recovery'
      ? easeOutCubic((actionFrame - mv.startup - mv.active) / Math.max(1, mv.recovery))
      : 0;

  const coil = phase === 'startup' ? sT : phase === 'active' ? Math.max(0, 1 - aT * 4.5) : 0;
  const snap =
    phase === 'startup'
      ? 0
      : phase === 'active'
      ? easeOutCubic(Math.min(1, aT * 2.8))
      : 1 - rT;

  const martial = isMartialFighter(def);
  const armCfg = getFighterWeaponArmConfig(def.id);
  const w = def.visuals.weapon;
  const isSuper = slot === 'ultimate1' || slot === 'ultimate2';
  const isGin = def.id === 'gin';
  const isRenji = def.id === 'renji';
  const isBeamOrProjectile = mv.kind === 'projectile' || mv.kind === 'beam';

  let swingType: AttackAnimMeta['swingType'] = 'slashHoriz';
  let lunge = 14;
  let liftY = 0;
  let crouch = 0;
  let torsoStrike = 0.28;
  let skewStrike = 0.22;
  let arcStart = -1.65;
  let arcEnd = 1.05;
  let kickPower = 0;
  let kickAngle = 0;
  let weaponExtend = 1;

  if (mv.kind === 'barrage') {
    swingType = w === 'dualPistols' ? 'pistols' : w === 'bow' ? 'bow' : 'barrage';
    lunge = 15;
    torsoStrike = 0.28;
    skewStrike = 0.24;
    weaponExtend = isGin ? 2.2 : isRenji ? 1.7 : 1.15;
  } else if (slot === 'crouchLight' || slot === 'crouchHeavy') {
    const isSweep = slot === 'crouchHeavy';
    swingType = martial
      ? 'kickLow'
      : w === 'bow'
      ? 'bow'
      : w === 'dualPistols'
      ? 'pistols'
      : w === 'shieldOrbs'
      ? 'cast'
      : 'slashLow';
    crouch = 1.0;
    lunge = isSweep ? 16 : 10;
    torsoStrike = martial ? -0.16 : 0.26;
    skewStrike = martial ? -0.1 : 0.22;
    kickPower = martial ? (isSweep ? 0.92 : 0.68) : 0;
    kickAngle = 0.22;
    arcStart = 0.65;
    arcEnd = -0.35;
  } else if (slot === 'airLight' || slot === 'airHeavy' || slot === 'airSpecial') {
    const isAirBlast = martial && slot === 'airSpecial' && isBeamOrProjectile;
    swingType =
      w === 'bow'
        ? 'bow'
        : w === 'dualPistols'
        ? 'pistols'
        : w === 'shieldOrbs'
        ? 'cast'
        : isAirBlast
        ? 'twoHandBlast'
        : martial
        ? 'kickAir'
        : 'slashAirSpin';
    lunge = 12;
    torsoStrike = martial && !isAirBlast ? -0.2 : 0.26;
    skewStrike = martial && !isAirBlast ? -0.12 : 0.22;
    kickPower = martial && !isAirBlast ? 1.0 : 0;
    kickAngle = 0.08;
    arcStart = -Math.PI * 1.1;
    arcEnd = Math.PI * 1.15;
  } else if (slot === 'upHeavy' || slot === 'specialUp') {
    swingType =
      w === 'bow'
        ? 'bow'
        : w === 'dualPistols'
        ? 'pistols'
        : w === 'shieldOrbs'
        ? 'cast'
        : martial
        ? 'uppercut'
        : 'slashUp';
    lunge = 12;
    liftY = -15;
    torsoStrike = -0.18;
    skewStrike = 0.16;
    arcStart = 1.2;
    arcEnd = -1.85;
  } else if (slot === 'light1') {
    swingType =
      w === 'bow'
        ? 'bow'
        : w === 'dualPistols'
        ? 'pistols'
        : w === 'shieldOrbs'
        ? 'cast'
        : isGin || w === 'spear'
        ? 'thrust'
        : martial
        ? 'punch'
        : 'slashHoriz';
    lunge = 12;
    torsoStrike = 0.24;
    skewStrike = 0.2;
    arcStart = -1.35;
    arcEnd = 0.92;
  } else if (slot === 'light2') {
    swingType =
      w === 'bow'
        ? 'bow'
        : w === 'dualPistols'
        ? 'pistols'
        : w === 'shieldOrbs'
        ? 'cast'
        : martial
        ? 'kickMid'
        : 'slashUp';
    lunge = 14;
    torsoStrike = martial ? -0.22 : 0.22;
    skewStrike = martial ? -0.12 : 0.18;
    kickPower = martial ? 0.84 : 0;
    kickAngle = -0.05;
    arcStart = 1.1;
    arcEnd = -1.45;
  } else if (slot === 'light3' || slot === 'heavy' || slot === 'fwdHeavy' || slot === 'backHeavy') {
    const isKickFinisher = martial && (slot === 'light3' || slot === 'backHeavy');
    swingType =
      w === 'bow'
        ? 'bow'
        : w === 'dualPistols'
        ? 'pistols'
        : w === 'shieldOrbs'
        ? 'cast'
        : isKickFinisher
        ? 'kickHigh'
        : martial
        ? 'punch'
        : isGin || w === 'spear'
        ? 'thrust'
        : slot === 'backHeavy'
        ? 'slashSpin'
        : 'slashDown';
    lunge = slot === 'fwdHeavy' ? 21 : 17;
    torsoStrike = isKickFinisher ? -0.3 : 0.36;
    skewStrike = isKickFinisher ? -0.18 : 0.28;
    kickPower = isKickFinisher ? 0.98 : 0;
    kickAngle = -0.45;
    arcStart = -2.05;
    arcEnd = 1.25;
    weaponExtend = isGin ? 2.1 : isRenji ? 1.65 : 1.18;
  } else if (slot === 'throwFwd' || slot === 'throwBack') {
    swingType = 'twoHandBlast';
    lunge = slot === 'throwBack' ? -11 : 14;
    torsoStrike = slot === 'throwBack' ? -0.26 : 0.3;
    skewStrike = slot === 'throwBack' ? -0.18 : 0.22;
  } else {
    // Specials & Ultimates / Bankai!
    if (w === 'bow') {
      swingType = 'bow';
      lunge = 10;
      torsoStrike = 0.16;
      skewStrike = 0.12;
    } else if (w === 'dualPistols') {
      swingType = 'pistols';
      lunge = 12;
      torsoStrike = 0.2;
      skewStrike = 0.16;
    } else if (w === 'shieldOrbs' || mv.kind === 'aoe' || mv.spawnAtTarget) {
      swingType = 'cast';
      lunge = 12;
      liftY = isSuper ? -8 : -4;
      torsoStrike = 0.18;
      skewStrike = 0.14;
    } else if (isGin || w === 'spear') {
      swingType = 'thrust';
      lunge = 19;
      torsoStrike = 0.34;
      skewStrike = 0.28;
      weaponExtend = isGin ? 2.8 : 1.45;
    } else if (martial) {
      // Iconic Street Fighter II Hadoken two-arm forward blast for El Directo / Shunko / La Muerte (00:02, 00:18!)
      const useTwoHands = isBeamOrProjectile || isSuper || slot === 'specialN';
      swingType = useTwoHands ? 'twoHandBlast' : 'punch';
      lunge = isSuper ? 22 : 18;
      torsoStrike = 0.34;
      skewStrike = 0.28;
    } else {
      swingType = 'slashDown';
      lunge = isSuper ? 22 : 17;
      torsoStrike = 0.36;
      skewStrike = 0.3;
      arcStart = -2.15;
      arcEnd = 1.3;
      weaponExtend = isRenji ? 1.85 : 1.25;
    }
  }

  // Expressive Street Fighter II + Bleach full-body strike choreography!
  const lungeBoost = 1.38;
  const bodyX = -coil * 9 + snap * lunge * lungeBoost;
  const lungeDrop = crouch > 0.5 ? 25 : liftY < 0 ? 0 : snap * (lunge >= 15 ? 11 : 6);
  const bodyY = lungeDrop + coil * 3.5 + snap * liftY;
  const torsoRot = -coil * 0.28 + snap * torsoStrike * 1.18;
  const torsoSkewX = -coil * 0.22 + snap * skewStrike * 1.18;
  const headRot = -coil * 0.18 + snap * (kickPower > 0 ? 0.22 : -0.18);

  // === TWO-SEGMENT STREET FIGHTER II LEG POSES DURING ATTACKS ===
  let backThighRot = 0.12;
  let backShinRot = -0.06;
  let backLegY = 0;
  let frontThighRot = -0.14;
  let frontShinRot = 0.16;
  let frontLegY = 0;

  if (swingType === 'kickAir') {
    // EXACT RYU 00:19 FLYING JUMP KICK: back knee tucked tight under hip, front leg shot STRAIGHT OUT horizontally!
    backThighRot = -0.42;
    backShinRot = 1.18;
    backLegY = -12;
    frontThighRot = -0.35 - snap * 0.96;
    frontShinRot = 0.85 * (1 - snap) + 0.05;
    frontLegY = -14;
  } else if (swingType === 'kickLow') {
    // Low crouching sweep: rear knee folded down, front leg swept straight out along the floor!
    backThighRot = 0.62;
    backShinRot = -0.56;
    backLegY = -10;
    frontThighRot = -0.52 - snap * 0.52;
    frontShinRot = 0.62 * (1 - snap) + 0.12;
    frontLegY = -6;
  } else if (kickPower > 0) {
    // Standing Mid / High Kick: back leg planted solid, front thigh swings high + shin snaps STRAIGHT OUT!
    backThighRot = 0.18 + snap * 0.14;
    backShinRot = -0.12;
    frontThighRot = -coil * 0.45 - snap * (swingType === 'kickHigh' ? 1.42 : 1.15);
    frontShinRot = coil * 0.95 + (1 - snap) * 0.72 + 0.04;
    frontLegY = -snap * (swingType === 'kickHigh' ? 24 : 16);
  } else if (swingType === 'uppercut') {
    // Shoryuken rising uppercut: front knee drives HIGH into the air!
    backThighRot = 0.24 * snap;
    backShinRot = 0.28 * snap;
    frontThighRot = -0.88 * snap;
    frontShinRot = 1.05 * snap;
    frontLegY = -16 * snap;
  } else if (crouch > 0.5) {
    // Crouching sword slash / crouch shot
    backThighRot = 0.56;
    backShinRot = -0.5;
    backLegY = -10;
    frontThighRot = -0.66 - snap * 0.16;
    frontShinRot = 0.74;
    frontLegY = -11;
  } else {
    // EXACT RYU 00:02 & 00:18 WIDE MARTIAL LUNGE (front knee bent far forward, back leg stretched straight back!)
    backThighRot = -coil * 0.14 + snap * 0.58;
    backShinRot = -snap * 0.08;
    frontThighRot = coil * 0.16 - snap * 0.58;
    frontShinRot = snap * 0.56;
    frontLegY = -snap * 3;
  }

  // Weapon energy arc smoothly progresses from startup windup -> explosive active crescent -> recovery follow-through!
  const weaponAngle =
    swingType === 'barrage'
      ? Math.sin(globalFrame * 2.2) * 1.55
      : phase === 'startup'
      ? lerp(arcStart * 0.55, arcStart, sT)
      : phase === 'active'
      ? lerp(arcStart, arcEnd, easeOutCubic(Math.min(1, aT * 1.55)))
      : lerp(arcEnd, arcEnd * 0.55, rT);

  // === REAL PIXEL-ART WEAPON-HOLDING ARM KINEMATICS (ZERO FAKE / IMAGINARY ARMS!) ===
  // Drives the EXACT real sprite arm holding each character's sword, armored fist, stinger, bow, or pistols!
  const swT = easeOutCubic(Math.min(1, aT * 1.65));
  const punchT = easeOutCubic(Math.min(1, aT * 2.1));
  const sweepVal = (restA: number, windA: number, strikeA: number, activeEase = swT): number =>
    phase === 'startup'
      ? lerp(restA, windA, sT)
      : phase === 'active'
      ? lerp(windA, strikeA, activeEase)
      : lerp(strikeA, restA, rT);

  let backArmRot = idle.backArmRot;
  let frontArmRot = idle.frontArmRot;
  let promoteBackArm = false;

  if (kickPower > 0) {
    // Martial-arts kicks: real arms balance naturally without obstructing the kicking leg
    if (armCfg.rest === 'upForward') {
      frontArmRot = -0.35 * snap;
      backArmRot = 0.45 * snap;
    } else {
      backArmRot = 0.52 * snap;
      frontArmRot = -0.58 * snap;
    }
  } else if (armCfg.side === 'left' && armCfg.rest === 'down') {
    // 16 fighters whose real sword-holding right arm (or Chad's giant armored Brazo Derecha!) is backArm hanging down!
    // Promote backArm IN FRONT of torso so their real sword/armored arm visibly swings across into the strike!
    promoteBackArm = true;
    if (swingType === 'slashDown' || swingType === 'slashSpin' || swingType === 'slashAirSpin') {
      backArmRot = sweepVal(-0.1, -2.42, -0.78);
      frontArmRot = -0.22 * coil + 0.38 * snap;
    } else if (swingType === 'slashHoriz') {
      backArmRot = sweepVal(-0.1, 0.65, -1.62);
      frontArmRot = -0.24 * coil + 0.4 * snap;
    } else if (swingType === 'slashUp') {
      backArmRot = sweepVal(-0.1, 0.58, -2.46);
      frontArmRot = 0.36 * snap;
    } else if (swingType === 'slashLow') {
      backArmRot = sweepVal(-0.1, 0.62, -1.28);
      frontArmRot = 0.34 * snap;
    } else if (swingType === 'thrust' || swingType === 'punch') {
      backArmRot = sweepVal(-0.1, 0.74, -1.58, punchT);
      frontArmRot = -0.28 * coil + 0.44 * snap;
    } else if (swingType === 'uppercut') {
      backArmRot = sweepVal(-0.1, 0.65, -2.42, punchT);
      frontArmRot = 0.42 * snap;
    } else if (swingType === 'barrage') {
      backArmRot =
        phase === 'startup'
          ? lerp(-0.1, 0.55, sT)
          : phase === 'active'
          ? -1.48 + Math.sin(globalFrame * 1.8) * 0.68
          : lerp(-1.35, -0.1, rT);
      frontArmRot = 0.34 * snap;
    } else {
      // twoHandBlast / cast (Chad's El Directo & La Muerte, Captain Kido & AoE specials)
      backArmRot = sweepVal(-0.1, 0.62, -1.56, punchT);
      frontArmRot = sweepVal(-0.1, 0.54, -1.44, punchT);
    }
  } else if (armCfg.side === 'left' && armCfg.rest === 'up') {
    // Kenpachi: his real sword-holding right arm (backArm) is ALREADY raised on his shoulder!
    // Clockwise (+rad) chops his sword powerfully forward & down right across his chest!
    promoteBackArm = true;
    if (swingType === 'slashUp') {
      backArmRot = sweepVal(0, 0.85, -0.45);
      frontArmRot = 0.34 * snap;
    } else if (swingType === 'barrage') {
      backArmRot =
        phase === 'startup'
          ? lerp(0, -0.38, sT)
          : phase === 'active'
          ? 0.68 + Math.sin(globalFrame * 1.8) * 0.72
          : lerp(0.85, 0, rT);
      frontArmRot = 0.32 * snap;
    } else if (swingType === 'cast' || swingType === 'twoHandBlast') {
      backArmRot = sweepVal(0, -0.38, 1.25);
      frontArmRot = sweepVal(0, 0.45, -1.35);
    } else {
      const targetChop = swingType === 'slashLow' ? 1.68 : 1.48;
      backArmRot = sweepVal(0, -0.42, targetChop);
      frontArmRot = -0.24 * coil + 0.38 * snap;
    }
  } else if (armCfg.side === 'right' && armCfg.rest === 'upForward') {
    // Rukia (Sode no Shirayuki upright-forward), Yoruichi (raised martial arm), Soi Fon (golden Suzumebachi stinger)!
    // Their real combat arm is ALREADY parts.frontArm in front of torso!
    if (swingType === 'slashUp' || swingType === 'uppercut') {
      frontArmRot = sweepVal(0, 0.62, -0.74, swingType === 'uppercut' ? punchT : swT);
      backArmRot = 0.38 * snap;
    } else if (swingType === 'punch' || swingType === 'thrust') {
      frontArmRot = sweepVal(0, -0.58, 0.64, punchT);
      backArmRot = -0.25 * coil + 0.44 * snap;
    } else if (swingType === 'twoHandBlast' || swingType === 'cast') {
      promoteBackArm = swingType === 'twoHandBlast';
      frontArmRot = sweepVal(0, -0.45, 0.56, punchT);
      backArmRot = sweepVal(0, 0.55, -1.35, punchT);
    } else if (swingType === 'barrage') {
      frontArmRot =
        phase === 'active' ? 0.14 + Math.sin(globalFrame * 2.0) * 0.58 : -0.35 * coil;
      backArmRot =
        phase === 'active' ? -0.62 - Math.sin(globalFrame * 2.0) * 0.42 : 0.3 * coil;
    } else {
      // Rukia's overhead / horizontal / low ice-sword slashes with her real Sode no Shirayuki!
      const targetSlash = swingType === 'slashLow' ? 1.18 : 0.96;
      frontArmRot = sweepVal(0, -0.72, targetSlash);
      backArmRot = -0.28 * coil + 0.38 * snap;
    }
  } else if (armCfg.side === 'both' && armCfg.rest === 'down') {
    // Shunsui: wields twin Katen Kyokotsu blades in BOTH real arms!
    promoteBackArm = true;
    if (swingType === 'slashUp') {
      backArmRot = sweepVal(-0.1, 0.55, -2.4);
      frontArmRot = sweepVal(-0.1, 0.45, -2.15);
    } else if (swingType === 'slashHoriz' || swingType === 'slashLow') {
      backArmRot = sweepVal(-0.1, 0.62, -1.58);
      frontArmRot = sweepVal(-0.1, -0.35, -1.25);
    } else if (swingType === 'barrage') {
      backArmRot = phase === 'active' ? -1.45 + Math.sin(globalFrame * 1.9) * 0.65 : 0.45 * coil;
      frontArmRot = phase === 'active' ? -1.45 - Math.sin(globalFrame * 1.9) * 0.65 : -0.35 * coil;
    } else if (swingType === 'cast' || swingType === 'twoHandBlast') {
      backArmRot = sweepVal(-0.1, 0.52, -1.52);
      frontArmRot = sweepVal(-0.1, 0.42, -1.42);
    } else {
      backArmRot = sweepVal(-0.1, -2.35, -0.75);
      frontArmRot = sweepVal(-0.1, -2.05, -0.65);
    }
  } else if (armCfg.side === 'both' && armCfg.rest === 'forward') {
    // Uryu (glowing Quincy Spirit Bow already extended forward) & Starrk (dual Los Lobos pistols aimed forward)!
    const aimElev =
      slot === 'upHeavy' || slot === 'specialUp'
        ? -0.38 * snap
        : crouch > 0.5
        ? 0.2 * snap
        : 0;
    if (def.id === 'uryu') {
      frontArmRot = aimElev - 0.08 * coil + 0.08 * snap;
      backArmRot = 0.28 * coil - 0.22 * snap;
    } else {
      const recoil =
        phase === 'active' ? -0.26 - Math.abs(Math.sin(globalFrame * 1.7)) * 0.14 : 0;
      frontArmRot = aimElev + recoil;
      backArmRot = 0.16 * coil - 0.14 * snap;
    }
  } else {
    // Orihime: graceful two-hand Shun Shun Rikka fairy casting!
    promoteBackArm = true;
    frontArmRot = sweepVal(0, -0.35, 0.38);
    backArmRot = sweepVal(0, 0.35, -1.28);
  }

  return {
    target: {
      ...idle,
      bodyX,
      bodyY,
      bodyRot:
        swingType === 'slashAirSpin' && phase === 'active'
          ? aT * Math.PI * 2
          : swingType === 'slashUp' && phase === 'active'
          ? -0.1 * snap
          : 0,
      torsoRot,
      torsoSkewX,
      torsoScaleX: 1 - coil * 0.07 + snap * (isSuper ? 0.16 : 0.1),
      torsoScaleY: (crouch > 0.5 ? 0.79 : 1) + coil * 0.05 - snap * 0.07,
      headRot,
      backArmRot,
      frontArmRot,
      backThighRot,
      backShinRot,
      backLegY,
      frontThighRot,
      frontShinRot,
      frontLegY,
      hemWave: -coil * 1.8 + snap * 3.6,
      blendRate: phase === 'active' ? 0.65 : phase === 'startup' ? 0.5 : 0.3,
    },
    meta: {
      attackPhase: phase,
      attackProgress: phase === 'startup' ? sT : phase === 'active' ? aT : rT,
      swingType,
      promoteBackArm,
      weaponSwingAngle: weaponAngle,
      weaponArcStart: arcStart,
      weaponArcEnd: arcEnd,
      weaponExtend,
      crouchFold: crouch,
      kickAngle,
      isSuper,
      enableTrail: phase === 'active' && (lunge >= 12 || isSuper),
    },
  };
}

// === UPDATE 60FPS PERSISTENT SPRING-BLENDED RIG STATE ===
function updateBlendedRig(
  fighter: FighterRuntime,
  def: FighterDef,
  target: TargetRigPose,
  meta: AttackAnimMeta,
  screenX: number,
  screenY: number,
  frame: number
): BlendedRigState {
  const st = rigStates[fighter.side];

  if (!st.initialized || st.lastDefId !== def.id || frame < st.lastFrame) {
    st.initialized = true;
    st.lastDefId = def.id;
    st.lastFrame = frame;
    st.wasAirborne = fighter.y < 306;
    st.landSquash = 0;
    st.hitWobble = 0;
    st.prevHp = fighter.hp;
    st.bodyX = target.bodyX;
    st.bodyY = target.bodyY;
    st.bodyRot = target.bodyRot;
    st.torsoRot = target.torsoRot;
    st.torsoSkewX = target.torsoSkewX;
    st.torsoScaleX = target.torsoScaleX;
    st.torsoScaleY = target.torsoScaleY;
    st.headRot = target.headRot;
    st.backArmRot = target.backArmRot;
    st.frontArmRot = target.frontArmRot;
    st.backThighRot = target.backThighRot;
    st.backShinRot = target.backShinRot;
    st.backLegY = target.backLegY;
    st.frontThighRot = target.frontThighRot;
    st.frontShinRot = target.frontShinRot;
    st.frontLegY = target.frontLegY;
    st.hemWave = target.hemWave;
    st.trail = [];
    st.dust = [];
    st.prevAction = fighter.action;
    st.knockBounce = 0;
    return st;
  }

  if (frame === st.lastFrame) return st;
  st.lastFrame = frame;

  const spawnDustCloud = (
    count: number,
    spreadX: number,
    baseVx: number,
    sizeMin: number,
    sizeMax: number,
    tint = '#f5f0e1'
  ) => {
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
      const life = 14 + ((frame + i * 5) % 10);
      st.dust.push({
        worldX: fighter.x + frac * spreadX,
        y: 306 - (i % 3) * 2.5,
        vx: baseVx + frac * 1.6,
        vy: -0.45 - (i % 3) * 0.35,
        size: sizeMin + ((i * 7 + frame) % Math.max(2, sizeMax - sizeMin)),
        life,
        maxLife: life,
        tint,
      });
    }
    if (st.dust.length > 26) {
      st.dust.splice(0, st.dust.length - 26);
    }
  };

  const isAirborne = fighter.y < 305;
  if (!st.wasAirborne && isAirborne) {
    spawnDustCloud(5, 34, -fighter.vx * 0.25, 8, 15, '#f6f1e4');
  }
  if (st.wasAirborne && !isAirborne) {
    st.landSquash = 1.0;
    spawnDustCloud(7, 56, 0, 10, 18, '#f6f1e4');
  }
  st.wasAirborne = isAirborne;
  st.landSquash *= 0.78;
  if (st.landSquash < 0.01) st.landSquash = 0;

  if (fighter.action !== st.prevAction) {
    if (fighter.action === 'dash' || fighter.action === 'backdash') {
      spawnDustCloud(
        6,
        32,
        -fighter.facing * (fighter.action === 'dash' ? 2.4 : -2.2),
        10,
        18,
        fighter.action === 'dash' ? '#e0f7ff' : '#f6f1e4'
      );
    } else if (fighter.action === 'knockdown' || fighter.action === 'defeat') {
      spawnDustCloud(9, 70, -fighter.facing * 0.8, 12, 22, '#efe7d2');
    }
  }
  if ((fighter.action === 'walk' || fighter.action === 'dash') && !isAirborne && frame % 6 === 0) {
    spawnDustCloud(2, 16, -fighter.vx * 0.3, 7, 13, fighter.action === 'dash' ? '#dff6ff' : '#f4eee0');
  }
  if ((fighter.action === 'knockdown' || fighter.action === 'defeat') && fighter.actionFrame === 9) {
    spawnDustCloud(8, 68, 0, 11, 20, '#f3ebd8');
  }
  st.prevAction = fighter.action;

  for (let i = st.dust.length - 1; i >= 0; i--) {
    const p = st.dust[i];
    p.worldX += p.vx;
    p.y += p.vy;
    p.vx *= 0.92;
    p.vy *= 0.94;
    p.size += 0.42;
    p.life--;
    if (p.life <= 0) st.dust.splice(i, 1);
  }

  if (fighter.hp < st.prevHp) {
    st.hitWobble = 1.0;
  }
  st.prevHp = fighter.hp;
  st.hitWobble *= 0.84;
  if (st.hitWobble < 0.01) st.hitWobble = 0;

  const a = target.blendRate;
  st.bodyX = lerp(st.bodyX, target.bodyX, a);
  st.bodyY = lerp(st.bodyY, target.bodyY, a);
  st.bodyRot = Math.abs(target.bodyRot - st.bodyRot) > 2.2 ? target.bodyRot : lerp(st.bodyRot, target.bodyRot, a);
  st.torsoRot = lerp(st.torsoRot, target.torsoRot, a);
  st.torsoSkewX = lerp(st.torsoSkewX, target.torsoSkewX, a);
  st.torsoScaleX = lerp(st.torsoScaleX, target.torsoScaleX, a);
  st.torsoScaleY = lerp(st.torsoScaleY, target.torsoScaleY, a);
  st.headRot = lerp(st.headRot, target.headRot, a * 0.9);
  st.backArmRot = lerp(st.backArmRot, target.backArmRot, a);
  st.frontArmRot = lerp(st.frontArmRot, target.frontArmRot, a);
  st.backThighRot = lerp(st.backThighRot, target.backThighRot, a);
  st.backShinRot = lerp(st.backShinRot, target.backShinRot, a);
  st.backLegY = lerp(st.backLegY, target.backLegY, a);
  st.frontThighRot = lerp(st.frontThighRot, target.frontThighRot, a);
  st.frontShinRot = lerp(st.frontShinRot, target.frontShinRot, a);
  st.frontLegY = lerp(st.frontLegY, target.frontLegY, a);
  st.hemWave = lerp(st.hemWave, target.hemWave, 0.24);

  if (meta.enableTrail) {
    st.trail.push({
      screenX,
      screenY,
      facing: fighter.facing,
      bodyX: st.bodyX,
      bodyY: st.bodyY,
      bodyRot: st.bodyRot,
      torsoRot: st.torsoRot,
      torsoSkewX: st.torsoSkewX,
      headRot: st.headRot,
      backArmRot: st.backArmRot,
      frontArmRot: st.frontArmRot,
      backThighRot: st.backThighRot,
      backShinRot: st.backShinRot,
      frontThighRot: st.frontThighRot,
      frontShinRot: st.frontShinRot,
    });
    if (st.trail.length > 4) st.trail.shift();
  } else if (st.trail.length > 0) {
    st.trail.shift();
  }

  return st;
}

// === SEAMLESS 8-PART HIERARCHICAL ARTICULATED SPRITE RENDERER (ZERO IMAGINARY ARMS OR FAKE OVERLAYS!) ===
function drawArticulatedParts(
  ctx: CanvasRenderingContext2D,
  parts: ArticulatedPartSet,
  sprite: ProcessedFighterSprite,
  drawW: number,
  drawH: number,
  pivotX: number,
  pose: {
    bodyX: number;
    bodyY: number;
    bodyRot: number;
    torsoRot: number;
    torsoSkewX: number;
    torsoScaleX: number;
    torsoScaleY: number;
    headRot: number;
    backArmRot: number;
    frontArmRot: number;
    backThighRot: number;
    backShinRot: number;
    backLegY: number;
    frontThighRot: number;
    frontShinRot: number;
    frontLegY: number;
    hemWave: number;
    landSquash: number;
    hitWobble: number;
  },
  frame: number,
  promoteBackArm = false
) {
  ctx.imageSmoothingEnabled = false;

  // Measured joint pivots in sprite-local space (feet ground origin x=0, y=0; top of sprite y=-drawH)
  const hipX = -pivotX + sprite.hipXRatio * drawW;
  const hipY = -drawH + sprite.hipYRatio * drawH;
  const neckX = -pivotX + sprite.neckXRatio * drawW;
  const neckY = -drawH + sprite.neckYRatio * drawH;
  const backShX = -pivotX + sprite.backShoulderXRatio * drawW;
  const frontShX = -pivotX + sprite.frontShoulderXRatio * drawW;
  const shY = -drawH + sprite.shoulderYRatio * drawH;
  const backKneeX = -pivotX + sprite.backKneeXRatio * drawW;
  const frontKneeX = -pivotX + sprite.frontKneeXRatio * drawW;
  const kneeY = -drawH + sprite.kneeYRatio * drawH;

  const squashX = 1 + pose.landSquash * 0.12;
  const squashY = 1 - pose.landSquash * 0.14;
  const wobbleX = pose.hitWobble > 0.02 ? Math.sin(frame * 2.4) * 3.5 * pose.hitWobble : 0;
  const hemSkew = pose.hemWave * 0.016;

  ctx.save();
  ctx.translate(pose.bodyX + wobbleX, pose.bodyY);
  if (Math.abs(pose.bodyRot) > 0.001) {
    ctx.rotate(pose.bodyRot);
  }
  ctx.scale(squashX, squashY);

  // 1. BACK LEG (HIP -> BACK THIGH -> KNEE -> BACK SHIN!)
  ctx.save();
  ctx.translate(hipX, hipY + pose.backLegY);
  ctx.rotate(pose.backThighRot);
  ctx.transform(1, 0, hemSkew, 1, 0, 0);
  ctx.drawImage(parts.backThigh, -hipX - pivotX, -hipY - drawH, drawW, drawH);
  // Knee hinge -> back shin
  ctx.save();
  ctx.translate(backKneeX - hipX, kneeY - hipY);
  ctx.rotate(pose.backShinRot);
  ctx.drawImage(parts.backShin, -backKneeX - pivotX, -kneeY - drawH, drawW, drawH);
  ctx.restore();
  ctx.restore();

  // 2. FRONT LEG (HIP -> FRONT THIGH -> KNEE -> FRONT SHIN — true walking strides & SF2 flying kicks!)
  ctx.save();
  ctx.translate(hipX, hipY + pose.frontLegY);
  ctx.rotate(pose.frontThighRot);
  ctx.transform(1, 0, hemSkew * 0.85, 1, 0, 0);
  ctx.drawImage(parts.frontThigh, -hipX - pivotX, -hipY - drawH, drawW, drawH);
  // Knee hinge -> front shin
  ctx.save();
  ctx.translate(frontKneeX - hipX, kneeY - hipY);
  ctx.rotate(pose.frontShinRot);
  ctx.drawImage(parts.frontShin, -frontKneeX - pivotX, -kneeY - drawH, drawW, drawH);
  ctx.restore();
  ctx.restore();

  // 3. TORSO + SHOULDERS + REAL PIXEL-ART ARMS + HEAD (hierarchical child of hip!)
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoRot);
  ctx.transform(1, 0, pose.torsoSkewX, 1, 0, 0);
  ctx.scale(pose.torsoScaleX, pose.torsoScaleY);

  const relBackShX = backShX - hipX;
  const relFrontShX = frontShX - hipX;
  const relShY = shY - hipY;

  const drawRealBackArm = () => {
    ctx.save();
    ctx.translate(relBackShX, relShY);
    ctx.rotate(pose.backArmRot);
    ctx.drawImage(parts.backArm, -backShX - pivotX, -shY - drawH, drawW, drawH);
    ctx.restore();
  };

  // 3a. BACK ARM (behind torso at rest/walking/right-arm attacks)
  if (!promoteBackArm) {
    drawRealBackArm();
  }

  // 3b. CENTRAL TORSO CORE
  ctx.drawImage(parts.torso, -hipX - pivotX, -hipY - drawH, drawW, drawH);

  // 3c. HEAD (child of torso — nods & recoils smoothly on neck!)
  const relNeckX = neckX - hipX;
  const relNeckY = neckY - hipY;
  ctx.save();
  ctx.translate(relNeckX, relNeckY);
  ctx.rotate(pose.headRot);
  ctx.drawImage(parts.head, -neckX - pivotX, -neckY - drawH, drawW, drawH);
  ctx.restore();

  // 3d. REAL FRONT ARM (in front of torso)
  ctx.save();
  ctx.translate(relFrontShX, relShY);
  ctx.rotate(pose.frontArmRot);
  ctx.drawImage(parts.frontArm, -frontShX - pivotX, -shY - drawH, drawW, drawH);
  ctx.restore();

  // 3e. PROMOTED REAL BACK ARM (in front of torso when sword-holding right arm / Chad's Brazo Derecha swings!)
  if (promoteBackArm) {
    drawRealBackArm();
  }

  ctx.restore();
  ctx.restore();
}

// === RAZOR-EDGED BLEACH: THE BLADE OF FATE CEL-PIXEL WEAPON SWING & STRIKE OVERLAY ===
function drawBladeOfFateActionOverlay(
  ctx: CanvasRenderingContext2D,
  def: FighterDef,
  st: BlendedRigState,
  meta: AttackAnimMeta,
  drawH: number,
  frame: number
) {
  if (meta.attackPhase === 'none' || meta.swingType === 'none') return;

  const v = def.visuals;
  const glow = v.reiatsu;
  const core = v.reiatsuCore;
  const isStartup = meta.attackPhase === 'startup';
  const isActive = meta.attackPhase === 'active';
  const isRecovery = meta.attackPhase === 'recovery';

  const hScale = drawH / 76;
  const crouchDrop = meta.crouchFold * 14 * hScale;
  const anchorX = 11 * hScale + st.bodyX * 0.55;
  const anchorY = -drawH * 0.56 + crouchDrop + st.bodyY * 0.45;

  if (isStartup) {
    const glintR = (4 + meta.attackProgress * 9) * hScale;
    ctx.save();
    ctx.translate(anchorX - 8 * hScale, anchorY - 6 * hScale);
    ctx.fillStyle = '#0b0916';
    ctx.beginPath();
    ctx.moveTo(0, -glintR - 2);
    ctx.lineTo(4, -4);
    ctx.lineTo(glintR + 2, 0);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, glintR + 2);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-glintR - 2, 0);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -glintR);
    ctx.lineTo(2.5, -2.5);
    ctx.lineTo(glintR, 0);
    ctx.lineTo(2.5, 2.5);
    ctx.lineTo(0, glintR);
    ctx.lineTo(-2.5, 2.5);
    ctx.lineTo(-glintR, 0);
    ctx.lineTo(-2.5, -2.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = glow;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
    return;
  }

  const fadeAlpha = isActive
    ? 1 - meta.attackProgress * 0.2
    : isRecovery
    ? Math.max(0, (1 - meta.attackProgress * 2.4) * 0.55)
    : 0;
  if (fadeAlpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = fadeAlpha;
  const swing = meta.swingType;

  if (swing === 'kickLow' || swing === 'kickMid' || swing === 'kickHigh' || swing === 'kickAir') {
    const ky =
      swing === 'kickLow'
        ? -12
        : swing === 'kickHigh'
        ? -drawH * 0.64
        : swing === 'kickAir'
        ? -drawH * 0.44
        : -drawH * 0.36;
    const kickLen = (swing === 'kickHigh' ? 44 : 38) * (hScale * 0.72);
    const arcR = (swing === 'kickLow' ? 32 : 40) * (hScale * 0.75);

    ctx.save();
    ctx.translate(anchorX - 4, ky);

    const a0 = swing === 'kickLow' ? -0.4 : swing === 'kickHigh' ? -1.3 : -0.85;
    const a1 = swing === 'kickLow' ? 0.38 : swing === 'kickHigh' ? 0.2 : 0.48;
    const cy = swing === 'kickLow' ? 4 : swing === 'kickHigh' ? 14 : 6;

    ctx.strokeStyle = '#0b0916';
    ctx.lineWidth = meta.isSuper ? 15 : 11;
    ctx.beginPath();
    ctx.arc(-4, cy, arcR, a0, a1);
    ctx.stroke();

    ctx.strokeStyle = glow;
    ctx.lineWidth = meta.isSuper ? 11 : 7.5;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-4, cy, arcR + 3, a0 + 0.15, a1);
    ctx.stroke();

    const tipX = kickLen * (0.72 + meta.attackProgress * 0.32);
    const tipY = Math.sin(meta.kickAngle) * 14;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, 5 + meta.attackProgress * 6, 13 + meta.attackProgress * 7, meta.kickAngle, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'twoHandBlast') {
    // Exact Street Fighter II 00:02 & 00:18 glowing Hadoken / Cero / Shunko palm-energy burst!
    const blastX = anchorX + 32 * (hScale * 0.72);
    const blastY = anchorY - 2;
    const r = (10 + meta.attackProgress * 12) * (meta.isSuper ? 1.35 : 1.0);
    ctx.save();
    ctx.translate(blastX, blastY);
    ctx.fillStyle = glow;
    ctx.globalAlpha = fadeAlpha * 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = fadeAlpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = core;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(6, 0, 5 + meta.attackProgress * 5, r * 1.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'punch' || swing === 'uppercut') {
    const isUpper = swing === 'uppercut';
    const reach =
      (meta.isSuper ? 44 : 34) *
      (hScale * 0.72) *
      (0.68 + easeOutCubic(Math.min(1, meta.attackProgress * 2.2)) * 0.38);
    const px = anchorX + (isUpper ? 12 : reach);
    const py = anchorY + (isUpper ? -reach * 0.88 : -2);

    ctx.save();
    // Crisp anime speed-lines & Reiatsu impact ring around the articulated striking fist (no duplicate floating hand!)
    ctx.strokeStyle = glow;
    ctx.lineWidth = def.id === 'chad' ? 11 : 7;
    ctx.lineCap = 'round';
    ctx.globalAlpha = fadeAlpha * 0.65;
    ctx.beginPath();
    ctx.moveTo(anchorX + 2, anchorY);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.globalAlpha = fadeAlpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(anchorX + 10, anchorY);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(
      px + (isUpper ? 0 : 5),
      py + (isUpper ? -5 : 0),
      isUpper ? 16 : 5,
      isUpper ? 5 : 16 + meta.attackProgress * 7,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'barrage') {
    ctx.save();
    ctx.translate(anchorX + 18, anchorY);
    for (let k = 0; k < 5; k++) {
      const phase = frame * 0.72 + k * 1.4;
      const by = Math.sin(phase) * 24;
      const bx = Math.cos(phase * 1.1) * 12;
      const ang = Math.sin(phase * 0.85) * 0.65;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.fillStyle = '#0b0916';
      ctx.fillRect(-16, -3.5, 48 * meta.weaponExtend, 7);
      ctx.fillStyle = k % 2 === 0 ? glow : '#ffffff';
      ctx.fillRect(-14, -2, 44 * meta.weaponExtend, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -0.8, 36 * meta.weaponExtend, 1.6);
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'bow') {
    ctx.save();
    ctx.translate(anchorX + 18, anchorY - 4);
    ctx.strokeStyle = '#0b0916';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-8, 0, 26, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#38c8ff';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const arrowLen = 28 + meta.attackProgress * 32;
    ctx.fillStyle = '#38c8ff';
    ctx.fillRect(-2, -3, arrowLen, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -1.2, arrowLen + 6, 2.4);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'pistols') {
    ctx.save();
    ctx.translate(anchorX + 20, anchorY - 6);
    for (const pyOff of [-8, 8]) {
      const r = 8 + ((frame * 3) % 10);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, pyOff);
      ctx.lineTo(24 + r, pyOff - 7);
      ctx.lineTo(18 + r, pyOff);
      ctx.lineTo(24 + r, pyOff + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, pyOff - 2, 22 + r * 0.6, 4);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'cast') {
    ctx.save();
    ctx.translate(anchorX + 18, anchorY - 4);
    const r = 16 + meta.attackProgress * 18;
    if (def.id === 'orihime') {
      ctx.strokeStyle = '#0b0916';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(-r * 0.55, -r * 0.9);
      ctx.lineTo(-r * 0.55, r * 0.9);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = '#ffb830';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 184, 48, 0.28)';
      ctx.fill();
    } else {
      ctx.strokeStyle = '#0b0916';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.45, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(26 + meta.attackProgress * 20, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (swing === 'thrust') {
    const L = (52 + meta.attackProgress * 30) * meta.weaponExtend;
    ctx.save();
    ctx.translate(anchorX, anchorY);

    ctx.fillStyle = def.id === 'ulquiorra' ? '#22e584' : def.id === 'nelliel' ? '#4ade80' : v.bladeColor;
    ctx.strokeStyle = '#0b0916';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(L - 10, -3);
    ctx.lineTo(L + 15, 0);
    ctx.lineTo(L - 10, 3);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -1.2, L + 6, 2.4);

    for (let c = 0; c < 3; c++) {
      const cx = L * (0.35 + c * 0.28);
      ctx.strokeStyle = c % 2 === 0 ? '#ffffff' : glow;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, 0, 4, 15 - c * 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  const bladeLen =
    (v.weapon === 'giantCleaver' ? 62 : v.weapon === 'broadsword' ? 54 : 48) *
    meta.weaponExtend *
    (drawH / 84);
  const swingCenterX = anchorX + 4;
  const swingCenterY = swing === 'slashLow' ? -24 : anchorY;

  ctx.save();
  ctx.translate(swingCenterX, swingCenterY);

  const isCCW = meta.weaponArcEnd < meta.weaponArcStart;
  const spanAngle =
    swing === 'slashAirSpin'
      ? Math.PI * 1.65
      : Math.min(2.35, 1.15 + meta.attackProgress * 1.15);
  const trailSpan = (isCCW ? 1 : -1) * spanAngle;
  const trailStart = meta.weaponSwingAngle + trailSpan;

  // Massive translucent Bleach: The Blade of Fate sweeping crescent wave (matching 00:08 & 00:35!)
  const outerR = bladeLen * 1.24;
  const innerR = bladeLen * (meta.isSuper ? 0.34 : 0.44);

  // 1. Soft feathered trailing energy wake
  ctx.save();
  ctx.globalAlpha = fadeAlpha * 0.46;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 1.07, trailStart, meta.weaponSwingAngle, isCCW);
  ctx.arc(0, 0, innerR * 0.85, meta.weaponSwingAngle, trailStart, !isCCW);
  ctx.closePath();
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.restore();

  // 2. Vibrant mid crescent body with crisp anime gradient
  const slashGrad = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
  slashGrad.addColorStop(0, 'rgba(255,255,255,0)');
  slashGrad.addColorStop(0.35, glow);
  slashGrad.addColorStop(0.76, core);
  slashGrad.addColorStop(1, '#ffffff');
  ctx.beginPath();
  ctx.arc(0, 0, outerR, trailStart, meta.weaponSwingAngle, isCCW);
  ctx.arc(0, 0, innerR, meta.weaponSwingAngle, trailStart, !isCCW);
  ctx.closePath();
  ctx.fillStyle = slashGrad;
  ctx.fill();

  // 3. Razor-sharp gleaming white leading edge (00:08 & 00:35 signature!)
  const midStart = trailStart * 0.32 + meta.weaponSwingAngle * 0.68;
  ctx.beginPath();
  ctx.arc(0, 0, outerR + 1, midStart, meta.weaponSwingAngle, isCCW);
  ctx.arc(0, 0, outerR - (meta.isSuper ? 14 : 9), meta.weaponSwingAngle, midStart, !isCCW);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // 4. Crisp sparkling slash motes flying off the blade rim
  for (let sp = 0; sp < 5; sp++) {
    const frac = (sp + 0.4) / 5;
    const ang = lerp(trailStart, meta.weaponSwingAngle, frac);
    const rad = outerR + 5 + ((sp * 9 + frame * 2) % 14);
    ctx.fillStyle = sp % 2 === 0 ? '#ffffff' : core;
    ctx.fillRect(Math.round(Math.cos(ang) * rad - 2), Math.round(Math.sin(ang) * rad - 2), 4, 4);
  }

  ctx.restore();
  ctx.restore();
}

function drawPassiveSignatureAura(
  ctx: CanvasRenderingContext2D,
  def: FighterDef,
  drawH: number,
  frame: number,
  isSpecialOrSuper: boolean
) {
  if (def.id === 'orihime') {
    for (let i = 0; i < 4; i++) {
      const a = frame * 0.08 + (i * Math.PI) / 2;
      const ox = Math.round(Math.cos(a) * 38);
      const oy = Math.round(-drawH * 0.58 + Math.sin(a * 1.4) * 24);
      ctx.fillStyle = '#0b0916';
      ctx.fillRect(ox - 4, oy - 4, 8, 8);
      ctx.fillStyle = '#ffb830';
      ctx.fillRect(ox - 3, oy - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 1, oy - 1, 2, 2);
    }
  } else if (def.id === 'yamamoto') {
    for (let i = 0; i < 4; i++) {
      const ex = Math.round(Math.sin(frame * 0.12 + i * 1.7) * 34);
      const ey = Math.round(-((frame * 2.1 + i * 32) % (drawH * 0.9)));
      ctx.fillStyle = i % 2 === 0 ? '#ff5500' : '#fef08a';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }
  } else if (def.id === 'byakuya' && isSpecialOrSuper) {
    for (let i = 0; i < 6; i++) {
      const a = frame * 0.16 + i * 1.05;
      ctx.fillStyle = i % 2 === 0 ? '#ff8ec7' : '#ffffff';
      ctx.fillRect(Math.round(Math.cos(a) * 42), Math.round(-drawH * 0.52 + Math.sin(a) * 34), 5, 3);
    }
  } else if (def.id === 'yoruichi' && isSpecialOrSuper) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, -drawH * 0.7);
    ctx.lineTo(-8, -drawH * 0.52);
    ctx.lineTo(-18, -drawH * 0.35);
    ctx.moveTo(20, -drawH * 0.65);
    ctx.lineTo(10, -drawH * 0.45);
    ctx.lineTo(24, -drawH * 0.25);
    ctx.stroke();
  }
}

// === MAIN 60FPS SMOOTH ARTICULATED ANIME FIGHTER RENDERER ===
export function drawArticulatedAnimeFighter(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime,
  def: FighterDef,
  cameraX: number,
  frame: number,
  drawAttackSwingCb: (
    ctx: CanvasRenderingContext2D,
    mv: MoveData,
    color: string,
    core: string,
    activeTick: number,
    frame: number
  ) => void
): void {
  const v = def.visuals;
  const screenX = Math.round(fighter.x - cameraX);
  const screenY = Math.round(fighter.y);
  const act = fighter.action;
  const f = fighter.actionFrame;
  const isAttacking = act === 'attack' && Boolean(fighter.currentMove);
  const activeMove = isAttacking && fighter.currentMove ? def.moves[fighter.currentMove] : null;
  const inActiveFrames = Boolean(
    activeMove && f >= activeMove.startup && f < activeMove.startup + activeMove.active
  );
  const isSuper = fighter.currentMove === 'ultimate1' || fighter.currentMove === 'ultimate2';
  const isSpecialOrSuper = Boolean(
    isSuper || (fighter.currentMove && fighter.currentMove.startsWith('special'))
  );
  const hitFlash = fighter.flashFrames > 0;

  const sprite = getProcessedFighterSprite(def.id);
  const { target, meta } = computeTargetPoseAndMeta(fighter, def, frame);
  const st = updateBlendedRig(fighter, def, target, meta, screenX, screenY, frame);

  const drawH = sprite ? sprite.targetHeight : 144;
  const drawW = sprite ? (sprite.width / sprite.height) * drawH : 96;
  const pivotX = sprite ? drawW * sprite.pivotXRatio : drawW * 0.5;
  const hScale = drawH / 76;

  // 1. ICONIC BLEACH: THE BLADE OF FATE CYAN SHUNPO PIXEL AFTERIMAGES! (single-blit fast path!)
  if (sprite && fighter.afterimages.length > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const ghost of fighter.afterimages) {
      const gx = Math.round(ghost.x - cameraX);
      const gy = Math.round(ghost.y);
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.56;
      ctx.translate(gx, gy);
      ctx.scale(ghost.facing, 1);
      ctx.drawImage(sprite.ghostCanvas, st.bodyX - pivotX, st.bodyY - drawH, drawW, drawH);

      ctx.globalAlpha = ghost.alpha * 0.72;
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(-30, -drawH * 0.72, 46, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-36, -drawH * 0.44, 54, 2.5);
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(-24, -drawH * 0.22, 38, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // 1b. SILKY 3-STAGE MOTION-BLUR STRIKE TRAIL (single-blit fast path!)
  if (sprite && st.trail.length > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < st.trail.length; i++) {
      const tr = st.trail[i];
      const frac = (i + 1) / (st.trail.length + 1);
      ctx.save();
      ctx.globalAlpha = frac * 0.34;
      ctx.translate(tr.screenX + tr.bodyX * tr.facing, tr.screenY + tr.bodyY);
      ctx.scale(tr.facing, 1);
      if (Math.abs(tr.bodyRot) > 0.001) ctx.rotate(tr.bodyRot);
      ctx.drawImage(sprite.ghostCanvas, -pivotX, -drawH, drawW, drawH);
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Ground Contact Shadow (scales dynamically with height & stride!)
  const groundDist = Math.max(0, 308 - fighter.y);
  const shadowScale = Math.max(0.35, 1 - groundDist / 190);
  ctx.fillStyle = 'rgba(6, 6, 18, 0.52)';
  ctx.beginPath();
  ctx.ellipse(
    Math.round(screenX + st.bodyX * fighter.facing * 0.55),
    310,
    Math.round((38 + st.landSquash * 10) * shadowScale),
    Math.round(7.4 * shadowScale),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Billowing Treasure DS / Blade of Fate Volumetric Pixel Dust Clouds (00:03, 00:14, 00:21, 00:29, 00:42, 00:47!)
  if (st.dust.length > 0) {
    ctx.save();
    for (const puff of st.dust) {
      const px = Math.round(puff.worldX - cameraX);
      const py = Math.round(puff.y);
      const a = Math.max(0, puff.life / puff.maxLife);
      const r = puff.size * 0.52;
      ctx.globalAlpha = a * 0.85;
      // Soft dark warm-grey puff base
      ctx.fillStyle = '#b8ad96';
      ctx.beginPath();
      ctx.arc(px, py + 1.5, r, 0, Math.PI * 2);
      ctx.arc(px - r * 0.55, py + 2, r * 0.68, 0, Math.PI * 2);
      ctx.arc(px + r * 0.55, py + 2, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      // Bright cream/white billowing top highlight
      ctx.fillStyle = puff.tint;
      ctx.beginPath();
      ctx.arc(px, py - 0.5, r * 0.85, 0, Math.PI * 2);
      ctx.arc(px - r * 0.45, py + 0.5, r * 0.58, 0, Math.PI * 2);
      ctx.arc(px + r * 0.45, py + 0.5, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.scale(fighter.facing, 1);

  if (fighter.invulnFrames > 0 && Math.floor(frame / 2) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  // 3. Reiatsu Aura & Super Spiritual Pressure Pillars
  if (fighter.meter >= 100 || isSuper || act === 'victory') {
    const auraH = isSuper ? drawH + 26 : fighter.meter >= 200 ? drawH + 12 : drawH + 4;
    const pulse = Math.sin(frame * 0.25) * 4;
    ctx.save();
    const auraGrad = ctx.createRadialGradient(
      st.bodyX,
      -drawH * 0.48,
      4,
      st.bodyX,
      -drawH * 0.48,
      auraH * 0.6
    );
    auraGrad.addColorStop(0, v.reiatsuCore);
    auraGrad.addColorStop(0.5, v.reiatsu);
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = isSuper ? 0.78 : 0.34;
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.ellipse(st.bodyX, -drawH * 0.48, 42 + pulse * 1.4, auraH * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isSuper || fighter.meter >= 200) {
      ctx.globalAlpha = isSuper ? 0.75 : 0.36;
      ctx.strokeStyle = v.reiatsu;
      ctx.lineWidth = isSuper ? 2.6 : 1.6;
      const ringR = 34 + ((frame * 2.8) % 48);
      ctx.beginPath();
      ctx.ellipse(st.bodyX, -2, ringR, ringR * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < (isSuper ? 8 : 5); k++) {
        const rx = Math.round(st.bodyX + Math.sin(frame * 0.19 + k * 1.6) * 32);
        const ry = Math.round(-((frame * 3.2 + k * 23) % (drawH + 14)));
        ctx.fillStyle = k % 2 === 0 ? v.reiatsu : '#ffffff';
        ctx.fillRect(rx - 2, ry - 10, 4, 16);
      }
    }
    ctx.restore();
  }

  // 4. 60FPS SMOOTH 8-PART ARTICULATED ANIME FIGHTER MODEL (REAL SPRITE LEGS & WEAPON-HOLDING ARMS!)
  if (sprite) {
    drawArticulatedParts(
      ctx,
      hitFlash ? sprite.flashParts : sprite.parts,
      sprite,
      drawW,
      drawH,
      pivotX,
      st,
      frame,
      meta.promoteBackArm
    );
  }

  // 4b. Passive signature anime details
  drawPassiveSignatureAura(ctx, def, drawH, frame, isSpecialOrSuper);

  // 5. BESPOKE CANONICAL BLEACH WEAPON SWING & SLASH OVERLAY!
  drawBladeOfFateActionOverlay(ctx, def, st, meta, drawH, frame);

  // 6. HEXAGONAL REIATSU GUARD BARRIER!
  if (act === 'guard' || act === 'crouchGuard' || act === 'blockstun') {
    const crouchY = act === 'crouchGuard' ? 22 : 0;
    const gy = Math.round(-drawH * 0.48 + crouchY);
    ctx.save();
    ctx.strokeStyle = '#0b0916';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(28, gy, 46, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();

    ctx.strokeStyle = v.reiatsu;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(30, gy, 44, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();

    ctx.globalAlpha = 0.2;
    ctx.fillStyle = v.reiatsu;
    ctx.fill();
    ctx.restore();
  }

  // 7. ALL 30 AUTHENTIC BLEACH ANIME POWER VFX!
  if (activeMove && inActiveFrames) {
    ctx.save();
    const fxScale = Math.max(1.35, hScale * 0.92);
    ctx.scale(fxScale, fxScale);
    drawAttackSwingCb(ctx, activeMove, v.reiatsu, v.reiatsuCore, f - activeMove.startup, frame);
    ctx.restore();
  }

  ctx.restore();
}
