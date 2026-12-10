import { drawArticulatedAnimeFighter } from './animeRig';
import { getLoadedPortraitImage } from './portraits';
import { FighterDef, FighterRuntime, MoveData, PowerFx, Projectile } from './types';

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime,
  def: FighterDef,
  cameraX: number,
  frame: number
): void {
  drawArticulatedAnimeFighter(ctx, fighter, def, cameraX, frame, drawAttackSwing);
}

// === AUTHENTIC BLEACH ANIME VFX HELPERS ===
function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  core: string,
  seed: number,
  width = 2.4
) {
  const segs = 6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = Math.sin(seed * 7.3 + i * 4.1) * 9;
    ctx.lineTo(x0 + (x1 - x0) * t + jitter * 0.4, y0 + (y1 - y0) * t + jitter);
  }
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = core;
  ctx.lineWidth = width * 0.45;
  ctx.stroke();
}

function drawAnimeFlameColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  color: string,
  core: string,
  frame: number
) {
  // Outer roaring hellfire pillar
  const grad = ctx.createLinearGradient(x, baseY, x, baseY - h);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, core);
  grad.addColorStop(0.6, color);
  grad.addColorStop(1, 'rgba(220,38,38,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.55, baseY);
  const steps = 7;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sway = Math.sin(frame * 0.45 + i * 1.4) * (4 + t * 6);
    ctx.lineTo(x - w * (0.55 - t * 0.35) + sway, baseY - h * t);
  }
  ctx.lineTo(x + Math.sin(frame * 0.5) * 4, baseY - h * 1.12);
  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    const sway = Math.cos(frame * 0.42 + i * 1.5) * (4 + t * 6);
    ctx.lineTo(x + w * (0.55 - t * 0.35) + sway, baseY - h * t);
  }
  ctx.lineTo(x + w * 0.55, baseY);
  ctx.closePath();
  ctx.fill();

  // Blazing white-gold inner fire tongue
  ctx.fillStyle = '#fffbeb';
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.22, baseY);
  ctx.quadraticCurveTo(x + Math.sin(frame * 0.6) * 5, baseY - h * 0.5, x, baseY - h * 0.78);
  ctx.quadraticCurveTo(x - Math.sin(frame * 0.6) * 5, baseY - h * 0.5, x + w * 0.22, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawAnimeIceCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  color: string,
  core: string
) {
  const grad = ctx.createLinearGradient(x, baseY, x, baseY - h);
  grad.addColorStop(0, core);
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, baseY);
  ctx.lineTo(x - w * 0.35, baseY - h * 0.74);
  ctx.lineTo(x, baseY - h);
  ctx.lineTo(x + w * 0.35, baseY - h * 0.74);
  ctx.lineTo(x + w * 0.5, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Inner crystal facet line
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x, baseY);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.stroke();
}

function drawPowerFxMelee(
  ctx: CanvasRenderingContext2D,
  fx: PowerFx,
  rx: number,
  ry: number,
  oy: number,
  color: string,
  core: string,
  activeTick: number,
  frame: number,
  isSuper: boolean
): boolean {
  switch (fx) {
    case 'petals':
    case 'senbonPillars': {
      // Swirling pink Senbonzakura razor blossom storm
      const count = isSuper ? 30 : 20;
      for (let i = 0; i < count; i++) {
        const ang = (i * 0.65) + activeTick * 0.32;
        const rad = 10 + ((i * 7 + activeTick * 5) % Math.max(24, rx));
        const px = 8 + Math.cos(ang) * rad * 0.85 + rad * 0.35;
        const py = oy + Math.sin(ang) * (ry * 0.45);
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? color : core;
        ctx.beginPath();
        ctx.ellipse(px, py, 3.8, 1.8, ang * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (fx === 'senbonPillars') {
        // Rising ghostly pink sword silhouettes
        for (let s = 0; s < 5; s++) {
          const bx = 14 + s * (rx * 0.18);
          ctx.fillStyle = 'rgba(244,114,182,0.42)';
          ctx.fillRect(bx, -68, 4.5, 68);
          ctx.fillStyle = '#fdf2f8';
          ctx.fillRect(bx + 1.5, -66, 1.5, 64);
        }
      }
      return true;
    }
    case 'shunkoLightning': {
      // Yoruichi's crackling multi-branching Shunko lightning arcs
      const bolts = isSuper ? 6 : 4;
      for (let b = 0; b < bolts; b++) {
        const targetX = 12 + rx * (0.65 + (b % 3) * 0.16);
        const targetY = oy + (b - bolts / 2) * 11;
        drawLightningBolt(ctx, 6, oy, targetX, targetY, color, '#ffffff', frame + b * 3, isSuper ? 3.2 : 2.1);
      }
      // Expanding electric shock ring
      ctx.strokeStyle = core;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(10 + rx * 0.35, oy, 12 + activeTick * 3.5, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }
    case 'ryujinFire': {
      // Yamamoto's roaring Ryujin Jakka / Zanka no Tachi fire wave
      const cols = isSuper ? 5 : 3;
      for (let c = 0; c < cols; c++) {
        const fxX = 14 + (c / Math.max(1, cols - 1)) * (rx * 0.85);
        drawAnimeFlameColumn(ctx, fxX, 4, isSuper ? 26 : 18, isSuper ? 96 : 56 + (c % 2) * 14, color, core, frame + c * 4);
      }
      return true;
    }
    case 'iceDragon':
    case 'icePillar': {
      // Frozen crystal spikes & frost burst
      const spikes = isSuper ? 5 : 3;
      for (let s = 0; s < spikes; s++) {
        const ix = 14 + s * (rx / spikes);
        drawAnimeIceCrystal(ctx, ix, 4, isSuper ? 18 : 13, isSuper ? 78 : 42 + (s % 2) * 14, color, core);
      }
      // Lunar white frost ground ring
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rx * 0.45, 2, rx * 0.55, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }
    case 'zabimaruWhip': {
      // Renji's multi-segmented extending Zabimaru bone whip-blade
      const segs = isSuper ? 11 : 7;
      for (let i = 0; i < segs; i++) {
        const t = i / segs;
        const sx = 10 + t * rx;
        const sy = oy + Math.sin(t * 4.5 + activeTick * 0.6) * 8;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.cos(t * 4.5 + activeTick * 0.6) * 0.35);
        ctx.fillStyle = '#1f2430';
        ctx.fillRect(-5, -4, 10, 8);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(2, -9);
        ctx.lineTo(5, -4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = core;
        ctx.fillRect(-4, -1.5, 9, 3);
        ctx.restore();
      }
      return true;
    }
    case 'shinsoNeedle': {
      // Gin's Mach-500 Kamishini no Yari supersonic needle thrust + triple shock cones
      ctx.fillStyle = color;
      ctx.fillRect(8, oy - 3.5, rx, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, oy - 1.4, rx, 2.8);
      for (let c = 1; c <= 3; c++) {
        const cx = 10 + (rx * c) / 3.4;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 10, oy - 10 - c * 2);
        ctx.lineTo(cx + 4, oy);
        ctx.lineTo(cx - 10, oy + 10 + c * 2);
        ctx.stroke();
      }
      return true;
    }
    case 'kendoWave': {
      // Kenpachi's colossal jagged golden-crimson Reiatsu cleave
      const r = Math.max(24, rx * 0.85);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(8, oy, r, -1.35, 1.15);
      ctx.arc(-4, oy, r * 0.68, 1.05, -1.25, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(10, oy, r * 0.88, -1.2, 1.0);
      ctx.stroke();
      // Jagged lightning crackles along the cleave
      drawLightningBolt(ctx, 10, oy - r * 0.7, 10 + r * 0.7, oy + r * 0.6, '#fef08a', '#ffffff', frame, 2);
      return true;
    }
    case 'desgarron': {
      // Grimmjow's 5 parallel glowing cobalt Panther Claw slashes
      for (let c = -2; c <= 2; c++) {
        const cy = oy + c * 7.5;
        ctx.strokeStyle = color;
        ctx.lineWidth = isSuper ? 4.2 : 2.8;
        ctx.beginPath();
        ctx.moveTo(8, cy - 8);
        ctx.quadraticCurveTo(10 + rx * 0.55, cy - 4, 12 + rx, cy + 6);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      return true;
    }
    case 'fairyShield': {
      // Orihime's radiant golden Shun Shun Rikka triangular barrier + orbiting fairies
      const rad = Math.min(rx, 24 + activeTick * 4);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(14 + rad, oy);
      ctx.lineTo(14 - rad * 0.45, oy - rad * 0.85);
      ctx.lineTo(14 - rad * 0.45, oy + rad * 0.85);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(251,191,36,0.24)';
      ctx.fill();
      for (let o = 0; o < 3; o++) {
        const a = frame * 0.25 + (o * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(14 + Math.cos(a) * rad * 0.6, oy + Math.sin(a) * rad * 0.6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'laMuerte': {
      // Chad's blazing crimson-black concussive demonic skull blast
      const cx = 14 + rx * 0.55;
      const rad = Math.max(16, rx * 0.34);
      ctx.fillStyle = '#18050b';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, oy - 3, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing hollow skull eyes & teeth
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(cx - rad * 0.32, oy - 5, rad * 0.2, rad * 0.24, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + rad * 0.32, oy - 5, rad * 0.2, rad * 0.24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(cx - rad * 0.38, oy + rad * 0.28, rad * 0.76, rad * 0.28);
      return true;
    }
    case 'benihimeNet': {
      // Urahara's crimson surgical energy lattice & blood arcs
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(10, oy - 22 + i * 14);
        ctx.lineTo(10 + rx, oy + 18 - i * 12);
        ctx.stroke();
      }
      ctx.strokeStyle = core;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(10 + rx * 0.45, oy, rx * 0.42, -1.2, 1.2);
      ctx.stroke();
      return true;
    }
    case 'shadowBlade': {
      // Shunsui's Kageoni shadow blades erupting from ink pool + scarlet Karamatsu threads
      ctx.fillStyle = '#09070f';
      ctx.beginPath();
      ctx.ellipse(14 + rx * 0.45, 2, rx * 0.52, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const bx = 14 + i * (rx * 0.24);
        ctx.fillStyle = '#180c24';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx - 5, 2);
        ctx.lineTo(bx + 6, oy - 26 - (i % 2) * 14);
        ctx.lineTo(bx + 9, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      return true;
    }
    case 'bloodSlash': {
      // Unohana's glossy arterial-crimson Minazuki blood-acid crescent & droplets
      const r = Math.max(20, rx * 0.84);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = isSuper ? 12 : 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(8, oy, r, -1.35, 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = isSuper ? 5 : 3.2;
      ctx.beginPath();
      ctx.arc(10, oy, r - 1.5, -1.2, 1.0);
      ctx.stroke();
      for (let d = 0; d < 7; d++) {
        const ang = -1.1 + d * 0.36;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(12 + Math.cos(ang) * (r + 5), oy + Math.sin(ang) * (r + 5), 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'sakanadeMist': {
      // Shinji's swirling inverted pink-magenta scent clouds & counter-rotating rings
      const rad = Math.min(rx, 20 + activeTick * 5);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(10 + rx * 0.35, oy, rad, frame * 0.15, frame * 0.15 + Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = core;
      ctx.beginPath();
      ctx.arc(10 + rx * 0.35, oy, rad * 0.65, -frame * 0.18, -frame * 0.18 + Math.PI * 1.4);
      ctx.stroke();
      for (let c = 0; c < 6; c++) {
        const a = frame * 0.12 + (c * Math.PI) / 3;
        ctx.fillStyle = 'rgba(232,121,249,0.28)';
        ctx.beginPath();
        ctx.arc(10 + rx * 0.35 + Math.cos(a) * rad * 0.6, oy + Math.sin(a) * rad * 0.45, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'poisonCloud': {
      // Mayuri's toxic purple-yellow Ashisogi Jizo billowing gas
      for (let c = 0; c < 8; c++) {
        const px = 12 + ((c * 15 + activeTick * 6) % Math.max(24, rx));
        const py = oy + Math.sin(c * 1.9 + frame * 0.15) * (ry * 0.35);
        ctx.fillStyle = c % 2 === 0 ? 'rgba(168,85,247,0.45)' : 'rgba(234,179,8,0.38)';
        ctx.beginPath();
        ctx.arc(px, py, 9 + (c % 3) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'greenDrill': {
      // Nelliel's spinning Lanzador Verde conical emerald vortex
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(10, oy - 12);
      ctx.lineTo(10 + rx, oy);
      ctx.lineTo(10, oy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let s = 0; s < 4; s++) {
        const sx = 14 + s * (rx * 0.2);
        const h = (1 - s * 0.22) * 11;
        ctx.beginPath();
        ctx.ellipse(sx, oy, 3.5, h, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return true;
    }
    case 'almightyDark': {
      // Yhwach's obsidian The Almighty darkness studded with glowing crimson eyes
      ctx.fillStyle = '#07050c';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(10 + rx * 0.48, oy, rx * 0.52, Math.max(16, ry * 0.45), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let e = 0; e < 5; e++) {
        const ex = 14 + e * (rx * 0.17);
        const ey = oy + Math.sin(e * 2.3) * 12;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, ey, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'mugetsu': {
      // Ichigo's towering obsidian Mugetsu sky-cleaving wall
      ctx.fillStyle = '#05040a';
      ctx.fillRect(10, -145, rx, 152);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, -145, rx, 152);
      drawLightningBolt(ctx, 10 + rx * 0.3, -140, 10 + rx * 0.7, 0, '#ef4444', '#ffffff', frame, 2.8);
      return true;
    }
    case 'getsugaCross': {
      // Ichigo's blazing X-shaped Getsuga Jujisho
      const cx = 14 + rx * 0.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 24, oy - 24);
      ctx.lineTo(cx + 24, oy + 24);
      ctx.moveTo(cx + 24, oy - 24);
      ctx.lineTo(cx - 24, oy + 24);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      return true;
    }
    case 'getsuga': {
      // Ichigo's blazing blue-white Getsuga Tensho crescent wave slash!
      const r = Math.max(22, rx * 0.85);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(10, oy, r, -1.35, 1.2);
      ctx.arc(0, oy, r * 0.65, 1.1, -1.25, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(12, oy, r * 0.9, -1.15, 1.05);
      ctx.arc(5, oy, r * 0.72, 0.95, -1.05, true);
      ctx.closePath();
      ctx.fill();
      return true;
    }
    case 'kurohitsugi': {
      // Aizen's shattering Kyoka Suigetsu mirror shards & dark violet Hado #90 sigil!
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = 'rgba(14, 6, 30, 0.65)';
      ctx.fillRect(14, oy - 24, rx * 0.8, 48);
      ctx.strokeRect(14, oy - 24, rx * 0.8, 48);
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(14, oy - 24);
      ctx.lineTo(14 + rx * 0.8, oy + 24);
      ctx.moveTo(14 + rx * 0.8, oy - 24);
      ctx.lineTo(14, oy + 24);
      ctx.stroke();
      return true;
    }
    case 'lanza': {
      // Ulquiorra's blazing emerald Luz de la Luna / Lanza del Relampago spear thrust!
      ctx.fillStyle = color;
      ctx.fillRect(10, oy - 3.5, rx, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, oy - 1.4, rx, 2.8);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(10 + rx + 12, oy);
      ctx.lineTo(10 + rx - 6, oy - 9);
      ctx.lineTo(10 + rx - 6, oy + 9);
      ctx.closePath();
      ctx.fill();
      drawLightningBolt(ctx, 12, oy, 10 + rx, oy, color, '#ffffff', frame, 2.0);
      return true;
    }
    case 'ceroOscuras': {
      // Pitch-black core with glowing neon rim Cero blast!
      ctx.fillStyle = color;
      ctx.fillRect(10, oy - 11, rx, 22);
      ctx.fillStyle = '#07060d';
      ctx.fillRect(10, oy - 4.5, rx, 9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(10 + rx * 0.6, oy, 5, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }
    case 'quincyArrow':
    case 'quincyCross': {
      // Glowing cyan Quincy Seele Schneider Reishi sword / Cross!
      ctx.fillStyle = color;
      ctx.fillRect(10, oy - 3, rx, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, oy - 1.2, rx, 2.4);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      const cx = 10 + rx * 0.55;
      ctx.beginPath();
      ctx.moveTo(cx, oy - 16);
      ctx.lineTo(cx, oy + 16);
      ctx.moveTo(cx - 12, oy);
      ctx.lineTo(cx + 12, oy);
      ctx.stroke();
      return true;
    }
    case 'wabisukeGravity': {
      // Kira's 90-degree square-hooked Wabisuke cleave + golden downward gravity pressure chevrons
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = isSuper ? 6 : 4;
      ctx.beginPath();
      ctx.moveTo(8, oy - 16);
      ctx.lineTo(10 + rx * 0.72, oy - 16);
      ctx.lineTo(10 + rx * 0.72, oy + 14);
      ctx.lineTo(10 + rx * 0.42, oy + 14);
      ctx.stroke();
      // Golden weight-doubling downward chevrons
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      const cx = 10 + rx * 0.56;
      for (let k = 0; k < 3; k++) {
        const yOff = oy - 22 + ((activeTick * 4 + k * 14) % 40);
        ctx.beginPath();
        ctx.moveTo(cx - 12, yOff - 5);
        ctx.lineTo(cx, yOff + 5);
        ctx.lineTo(cx + 12, yOff - 5);
        ctx.stroke();
      }
      return true;
    }
    case 'tenranVortex': {
      // Kira's Hado #58 Tenran swirling horizontal wind tornado
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const vx = 14 + i * (rx * 0.22);
        const rad = 6 + i * 4.5;
        ctx.beginPath();
        ctx.ellipse(vx, oy, 4, rad, 0, frame * 0.25 + i, frame * 0.25 + i + Math.PI * 1.45);
        ctx.stroke();
      }
      return true;
    }
    case 'enmaDome': {
      // Tosen's Suzumushi pulsing silver-violet concentric cricket sonic ripples
      const cx = 14 + rx * 0.45;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rad = 10 + ((activeTick * 5 + rIdx * 12) % Math.max(24, rx * 0.75));
        ctx.strokeStyle = rIdx % 2 === 0 ? '#a78bfa' : '#f5f3ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, oy, rad, -1.2, 1.2);
        ctx.stroke();
      }
      return true;
    }
    case 'fornicarasTendrils': {
      // Szayelaporro's hot-magenta curving Fornicaras bio-tendrils & pink pollen orbs
      for (let t = -1; t <= 1; t++) {
        ctx.strokeStyle = t === 0 ? '#f472b6' : '#c026d3';
        ctx.lineWidth = isSuper ? 4.5 : 3;
        ctx.beginPath();
        ctx.moveTo(8, oy + t * 6);
        ctx.bezierCurveTo(
          10 + rx * 0.35,
          oy + t * 24 + Math.sin(frame * 0.3 + t) * 7,
          10 + rx * 0.7,
          oy - t * 14,
          10 + rx,
          oy + t * 10
        );
        ctx.stroke();
        ctx.fillStyle = '#fdf2f8';
        ctx.beginPath();
        ctx.arc(10 + rx, oy + t * 10, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'cascadaTide': {
      // Harribel's boiling aqua-gold Tiburon shark-fin tidal wave slash
      const r = Math.max(20, rx * 0.85);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.78)';
      ctx.beginPath();
      ctx.moveTo(8, oy + 16);
      ctx.quadraticCurveTo(10 + r * 0.55, oy - 24, 10 + r, oy - 6);
      ctx.quadraticCurveTo(10 + r * 0.7, oy + 2, 10 + r * 0.85, oy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let f = 0; f < 5; f++) {
        ctx.beginPath();
        ctx.arc(16 + f * (r * 0.18), oy - 8 + (f % 2) * 10, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'nejibanaWhirlpool': {
      // Kaien's spinning cobalt-blue Nejibana twin-helix trident water vortex
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = isSuper ? 5 : 3.4;
      ctx.beginPath();
      for (let x = 0; x <= rx; x += 6) {
        const y = oy + Math.sin(x * 0.16 - frame * 0.45) * 13;
        if (x === 0) ctx.moveTo(10 + x, y);
        else ctx.lineTo(10 + x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= rx; x += 6) {
        const y = oy - Math.sin(x * 0.16 - frame * 0.45) * 13;
        if (x === 0) ctx.moveTo(10 + x, y);
        else ctx.lineTo(10 + x, y);
      }
      ctx.stroke();
      return true;
    }
    case 'ryumonCrest': {
      // Ikkaku's massive jagged obsidian-crimson Hozukimaru / Ryumon triple-axe cleave
      const r = Math.max(24, rx * 0.88);
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = isSuper ? 5 : 3.2;
      ctx.beginPath();
      ctx.arc(8, oy, r, -1.3, 1.15);
      ctx.lineTo(10 + r * 0.52, oy + 14);
      ctx.lineTo(10 + r * 0.68, oy);
      ctx.lineTo(10 + r * 0.52, oy - 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing scarlet Dragon Crest ring
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(10 + r * 0.55, oy, 9, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }
    case 'santaTeresaScythe': {
      // Nnoitra's crisscrossing twin golden-lime praying-mantis crescent scythe X-slash
      const cx = 12 + rx * 0.52;
      const r = Math.max(18, rx * 0.46);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = isSuper ? 6 : 4.2;
      ctx.beginPath();
      ctx.arc(cx, oy - 8, r, -0.9, 1.2);
      ctx.stroke();
      ctx.strokeStyle = '#bef264';
      ctx.beginPath();
      ctx.arc(cx, oy + 8, r, -1.2, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, oy - r * 0.7);
      ctx.lineTo(cx + r * 0.7, oy + r * 0.7);
      ctx.moveTo(cx + r * 0.7, oy - r * 0.7);
      ctx.lineTo(cx - r * 0.7, oy + r * 0.7);
      ctx.stroke();
      return true;
    }
    case 'kazeshiniReap': {
      // Hisagi's spinning dark-steel & crimson twin-bladed chained Kazeshini pinwheel
      const cx = 14 + rx * 0.6;
      // Whipping iron chain from fighter to spinning scythe
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(6, oy);
      ctx.quadraticCurveTo(cx * 0.5, oy + Math.sin(frame * 0.5) * 10, cx, oy);
      ctx.stroke();
      ctx.setLineDash([]);
      // Spinning twin curved scythe pinwheel
      ctx.save();
      ctx.translate(cx, oy);
      ctx.rotate(frame * 0.55);
      for (let b = 0; b < 2; b++) {
        ctx.rotate(Math.PI);
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(18, -14, 24, 4);
        ctx.quadraticCurveTo(12, -4, 0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }
    case 'tengenGiant': {
      // Komamura's spectral giant golden samurai armored gauntlet & colossal blade arc
      const r = Math.max(24, rx * 0.9);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.48)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = isSuper ? 4.5 : 3;
      // Giant armored samurai blade edge
      ctx.beginPath();
      ctx.moveTo(10, oy - r * 0.85);
      ctx.lineTo(12 + r, oy - 4);
      ctx.lineTo(12 + r * 0.85, oy + 22);
      ctx.lineTo(8, oy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ornate gold armor band markings
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(14, oy - 12, 16, 22);
      return true;
    }
    case 'hainekoAsh': {
      // Rangiku's swirling metallic silver-smoke ash cloud torn by 3 feline claw streaks
      for (let c = 0; c < 6; c++) {
        const ax = 14 + ((c * 14 + activeTick * 5) % Math.max(24, rx));
        const ay = oy + Math.sin(c * 1.7 + frame * 0.18) * 14;
        ctx.fillStyle = c % 2 === 0 ? 'rgba(203,213,225,0.45)' : 'rgba(148,163,184,0.38)';
        ctx.beginPath();
        ctx.arc(ax, ay, 10 + (c % 3) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // 3 glowing rose-silver cat-claw slashes ripping through the ash
      for (let claw = -1; claw <= 1; claw++) {
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(12, oy + claw * 9 - 6);
        ctx.quadraticCurveTo(10 + rx * 0.5, oy + claw * 9 - 12, 10 + rx, oy + claw * 9 + 6);
        ctx.stroke();
      }
      return true;
    }
    case 'ichimonjiInk': {
      // Ichibe's wild sumi-e black calligraphy brush stroke & flying ink droplets
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = isSuper ? 14 : 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, oy - 18);
      ctx.quadraticCurveTo(10 + rx * 0.55, oy - 8, 10 + rx, oy + 14);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let d = 0; d < 6; d++) {
        ctx.fillStyle = d % 2 === 0 ? '#09090b' : '#facc15';
        ctx.beginPath();
        ctx.arc(16 + d * (rx * 0.16), oy + Math.sin(d * 2.4 + frame * 0.2) * 16, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'suzumebachiSting': {
      // Soi Fon's golden hornet-stinger needle flash + Homonka black-gold butterfly death mark!
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(10, oy - 3);
      ctx.lineTo(10 + rx, oy);
      ctx.lineTo(10, oy + 3);
      ctx.closePath();
      ctx.fill();
      // Glowing Homonka butterfly crest at impact tip
      const tx = 10 + rx * 0.85;
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(tx - 6, oy - 5, 6, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(tx + 6, oy - 5, 6, 4, 0.4, 0, Math.PI * 2);
      ctx.ellipse(tx - 5, oy + 5, 5, 3, 0.4, 0, Math.PI * 2);
      ctx.ellipse(tx + 5, oy + 5, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return true;
    }
    default:
      return false;
  }
}

function drawAttackSwing(
  ctx: CanvasRenderingContext2D,
  mv: MoveData,
  color: string,
  core: string,
  activeTick: number,
  frame: number
) {
  ctx.save();
  const rx = mv.rangeX;
  const ry = mv.rangeY;
  const oy = (mv.offsetY ?? 0) - 26;

  if (mv.powerFx && drawPowerFxMelee(ctx, mv.powerFx, rx, ry, oy, color, core, activeTick, frame, Boolean(mv.meterCost))) {
    ctx.restore();
    return;
  }

  if (mv.kind === 'aoe') {
    const rad = Math.min(rx, 18 + activeTick * 8);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -24, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.28;
    ctx.fill();
  } else if (mv.slashStyle === 'thrust' || mv.slashStyle === 'arrows') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(10, oy - 6);
    ctx.lineTo(10 + rx, oy);
    ctx.lineTo(10, oy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(14, oy - 2.5);
    ctx.lineTo(10 + rx * 0.94, oy);
    ctx.lineTo(14, oy + 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (mv.slashStyle === 'petals') {
    for (let i = 0; i < 16; i++) {
      const px0 = 10 + ((i * 19 + activeTick * 10) % rx);
      const py0 = oy - ry / 2 + ((i * 23) % ry);
      ctx.fillStyle = i % 2 === 0 ? color : core;
      ctx.beginPath();
      ctx.ellipse(px0, py0, 3.2, 1.8, (i + activeTick) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sweeping cel-shaded crescent sword arc
    const r = Math.max(18, rx * 0.8);
    ctx.strokeStyle = color;
    ctx.lineWidth = mv.meterCost ? 9 : 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8, oy, r, -1.25, 1.05);
    ctx.stroke();
    ctx.strokeStyle = core;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(10, oy, r - 1.5, -1.1, 0.92);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  cameraX: number,
  frame: number
): void {
  const sx = p.x - cameraX;
  const sy = p.y;
  const dir = p.vx >= 0 ? 1 : -1;
  const fx = p.powerFx;

  ctx.save();
  ctx.translate(sx, sy);

  // === SUMMONED ZONE / PILLAR / DETONATION ANIME POWERS ===
  if (p.isZone) {
    const r = p.radius;
    const floorOffset = Math.max(0, 310 - sy);

    if (fx === 'kurohitsugi') {
      // Aizen's iconic pitch-black Hado #90 Kurohitsugi Gravity Coffin!
      const w = r * 1.45;
      const h = r * 2.55;
      ctx.fillStyle = 'rgba(10, 4, 24, 0.92)';
      ctx.fillRect(-w / 2, floorOffset - h, w, h);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.2;
      ctx.strokeRect(-w / 2, floorOffset - h, w, h);
      // Glowing violet runes & piercing black spears
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.4;
      for (let i = 1; i <= 4; i++) {
        const ry = floorOffset - (h * i) / 5;
        ctx.beginPath();
        ctx.moveTo(-w / 2 - 12, ry);
        ctx.lineTo(w / 2 + 12, ry);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-w / 2, floorOffset - h);
      ctx.lineTo(w / 2, floorOffset);
      ctx.moveTo(w / 2, floorOffset - h);
      ctx.lineTo(-w / 2, floorOffset);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'icePillar') {
      // Rukia's Hakka no Togame / Tsukishiro or Toshiro's Sennen Hyoro ice pillars!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.25, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224,242,254,0.28)';
      ctx.fill();
      drawAnimeIceCrystal(ctx, 0, floorOffset, r * 1.15, r * 2.8, p.color, p.coreColor);
      drawAnimeIceCrystal(ctx, -r * 0.6, floorOffset, r * 0.65, r * 1.8, p.color, '#ffffff');
      drawAnimeIceCrystal(ctx, r * 0.6, floorOffset, r * 0.65, r * 1.8, p.color, '#ffffff');
      ctx.restore();
      return;
    }

    if (fx === 'senbonPillars' || fx === 'petals') {
      // Byakuya's Senbonzakura Kageyoshi rising blade wall & blossom vortex
      for (let i = -3; i <= 3; i++) {
        const bx = i * (r * 0.28);
        ctx.fillStyle = 'rgba(244,114,182,0.52)';
        ctx.fillRect(bx - 3, floorOffset - r * 2.6, 6, r * 2.6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 1, floorOffset - r * 2.5, 2, r * 2.4);
      }
      for (let i = 0; i < 24; i++) {
        const ang = frame * 0.22 + i * 0.55;
        const px = Math.cos(ang) * r * (0.4 + (i % 4) * 0.2);
        const py = floorOffset - ((i * 11 + frame * 3) % (r * 2.6));
        ctx.fillStyle = i % 2 === 0 ? p.color : '#fdf2f8';
        ctx.beginPath();
        ctx.ellipse(px, py, 3.6, 1.8, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (fx === 'ryujinFire') {
      // Yamamoto's Ennetsu Jigoku towering inferno pillar
      drawAnimeFlameColumn(ctx, 0, floorOffset, r * 1.7, r * 3.1, p.color, p.coreColor, frame);
      drawAnimeFlameColumn(ctx, -r * 0.55, floorOffset, r * 0.9, r * 2.1, p.color, '#fef08a', frame + 5);
      drawAnimeFlameColumn(ctx, r * 0.55, floorOffset, r * 0.9, r * 2.1, p.color, '#fef08a', frame + 9);
      ctx.restore();
      return;
    }

    if (fx === 'quincyCross') {
      // Uryu's Sprenger / Yhwach's Sankt Zwinger giant glowing 5-pointed Quincy Cross & sky pillar!
      const grad = ctx.createLinearGradient(0, floorOffset, 0, floorOffset - r * 3.2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, p.color);
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-r * 0.65, floorOffset - r * 3.2, r * 1.3, r * 3.2);
      // Glowing 5-pointed Quincy star on floor
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2 + frame * 0.04;
        const rr = i % 2 === 0 ? r * 1.2 : r * 0.45;
        const px = Math.cos(a) * rr;
        const py = floorOffset + Math.sin(a) * rr * 0.28;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'lanza' || fx === 'jakuhoMissile') {
      // Colossal nuclear emerald (Lanza del Relámpago) or fiery gold (Jakuho Raikoben) detonation dome!
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.35);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, p.coreColor);
      grad.addColorStop(0.75, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      // Sky-piercing mushroom shockwave column
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = p.color;
      ctx.fillRect(-r * 0.36, -r * 2.4, r * 0.72, r * 2.4 + floorOffset);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.14, -r * 2.3, r * 0.28, r * 2.3 + floorOffset);
      // Expanding blast shock-ring
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.45, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'shadowBlade') {
      ctx.fillStyle = '#09070f';
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#180c24';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(i * 12 - 5, floorOffset);
        ctx.lineTo(i * 12, floorOffset - r * (1.8 + (Math.abs(i) % 2) * 0.5));
        ctx.lineTo(i * 12 + 5, floorOffset);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'poisonCloud' || fx === 'sakanadeMist') {
      for (let c = 0; c < 9; c++) {
        const a = frame * 0.08 + (c * Math.PI * 2) / 9;
        const cx = Math.cos(a) * r * 0.55;
        const cy = Math.sin(a) * r * 0.4;
        ctx.fillStyle = c % 2 === 0 ? p.color : p.coreColor;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (fx === 'shunkoLightning') {
      for (let b = -2; b <= 2; b++) {
        drawLightningBolt(ctx, b * 10, floorOffset - r * 2.8, b * 8, floorOffset, p.color, '#ffffff', frame + b * 3, 3.2);
      }
      ctx.restore();
      return;
    }

    if (fx === 'fairyShield' || fx === 'benihimeNet') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.restore();
      return;
    }

    if (fx === 'wabisukeGravity') {
      // Kira's Golden Gravity Weight Press — downward crushing slab & golden weight rings (totally distinct from Aizen!)
      const dropY = floorOffset - r * 2.1 + ((frame * 6) % Math.max(18, r * 0.7));
      // Cracked ground pressure ring
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.3, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 0.75, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Descending metallic square-hook guillotine bar & downward gravity chevrons
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.fillRect(-r * 0.9, floorOffset - r * 2.4, r * 1.8, r * 2.4);
      ctx.strokeStyle = '#e4e4e7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, dropY);
      ctx.lineTo(r * 0.95, dropY);
      ctx.lineTo(r * 0.95, dropY + 18);
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.8;
      for (let i = 0; i < 3; i++) {
        const cy = floorOffset - r * 1.9 + i * (r * 0.62);
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, cy - 8);
        ctx.lineTo(0, cy + 7);
        ctx.lineTo(r * 0.45, cy - 8);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'enmaDome') {
      // Tosen's Bankai Suzumushi Tsuishiki: Enma Korogi — pitch-black spherical dome with pulsing violet sonic waves!
      const domeR = r * 1.55;
      ctx.fillStyle = 'rgba(8, 5, 18, 0.92)';
      ctx.beginPath();
      ctx.arc(0, floorOffset, domeR, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Concentric glowing cricket sonic wave rings across the black sphere
      for (let k = 1; k <= 3; k++) {
        const sr = ((frame * 3 + k * 24) % Math.max(20, domeR * 0.9));
        ctx.strokeStyle = k % 2 === 0 ? '#ede9fe' : '#8b5cf6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, floorOffset - domeR * 0.35, sr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'fornicarasTendrils') {
      // Szayelaporro's Teatro de Titeres — rotating neon-magenta alchemy circle & shattering crystalline doll sigil
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.25, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Orbiting hot-pink Fornicaras bio-pollen orbs & tendrils
      for (let i = 0; i < 6; i++) {
        const a = frame * 0.14 + (i * Math.PI) / 3;
        const ox = Math.cos(a) * r * 0.85;
        const oy2 = floorOffset - r * 1.15 + Math.sin(a * 1.5) * r * 0.5;
        ctx.strokeStyle = '#d946ef';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, floorOffset - r * 1.15);
        ctx.lineTo(ox, oy2);
        ctx.stroke();
        ctx.fillStyle = '#fdf2f8';
        ctx.beginPath();
        ctx.arc(ox, oy2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Shattering pink crystalline puppet-core diamond
      ctx.fillStyle = 'rgba(232, 121, 249, 0.55)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, floorOffset - r * 1.9);
      ctx.lineTo(r * 0.45, floorOffset - r * 1.15);
      ctx.lineTo(0, floorOffset - r * 0.4);
      ctx.lineTo(-r * 0.45, floorOffset - r * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'cascadaTide') {
      // Harribel's Cascada towering ocean tsunami torrent with golden shark-fin crests & seafoam
      const w = r * 1.6;
      const h = r * 2.6;
      const g = ctx.createLinearGradient(0, floorOffset - h, 0, floorOffset);
      g.addColorStop(0, '#e0f2fe');
      g.addColorStop(0.35, '#06b6d4');
      g.addColorStop(1, '#0e7490');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w * 0.55, floorOffset);
      ctx.quadraticCurveTo(-w * 0.7, floorOffset - h * 0.65, -w * 0.15, floorOffset - h);
      ctx.quadraticCurveTo(w * 0.6, floorOffset - h * 0.75, w * 0.65, floorOffset);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Foaming wave spray curls
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-w * 0.35 + i * (w * 0.15), floorOffset - 6 - ((frame * 3 + i * 17) % (h * 0.7)), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (fx === 'nejibanaWhirlpool') {
      // Kaien's Suiten Sakamake vertical spiraling ocean waterspout maelstrom
      const h = r * 2.6;
      for (let s = 0; s < 6; s++) {
        const t = s / 5;
        const y = floorOffset - t * h;
        const rx2 = r * (0.45 + t * 0.75);
        ctx.strokeStyle = s % 2 === 0 ? '#0284c7' : '#bae6fd';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(Math.sin(frame * 0.25 + s) * 6, y, rx2, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(14, 165, 233, 0.26)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, floorOffset);
      ctx.lineTo(-r * 1.15, floorOffset - h);
      ctx.lineTo(r * 1.15, floorOffset - h);
      ctx.lineTo(r * 0.45, floorOffset);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    if (fx === 'ryumonCrest') {
      // Ikkaku's blazing scarlet Ryumon Dragon Crest & ground-shattering obsidian axe shockwave
      ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
      ctx.beginPath();
      ctx.arc(0, floorOffset - r * 1.1, r * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Jagged crimson-black axe blades slamming vertically into floor
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, floorOffset - r * 2.3);
      ctx.lineTo(r * 0.55, floorOffset - r * 2.3);
      ctx.lineTo(r * 0.2, floorOffset);
      ctx.lineTo(-r * 0.2, floorOffset);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'tengenGiant') {
      // Komamura's Kokujo Tengen Myo'o — giant golden-armored samurai fist & towering blade crashing down!
      const w = r * 1.45;
      const h = r * 2.8;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.fillRect(-w * 0.45, floorOffset - h, w * 0.9, h);
      ctx.strokeRect(-w * 0.45, floorOffset - h, w * 0.9, h);
      // Armored gold samurai plate segments
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 4; i++) {
        const py = floorOffset - (h * i) / 5;
        ctx.beginPath();
        ctx.moveTo(-w * 0.5, py);
        ctx.lineTo(w * 0.5, py);
        ctx.stroke();
      }
      // Seismic ground shock ring
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, floorOffset, r * 1.45, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'hainekoAsh') {
      // Rangiku's Unare, Haineko! — swirling metallic silver-ash tempest lacerated by pink cat-claw slashes
      for (let c = 0; c < 10; c++) {
        const a = frame * 0.14 + (c * Math.PI * 2) / 10;
        const cx = Math.cos(a) * r * 0.72;
        const cy = floorOffset - r * 1.05 + Math.sin(a * 1.4) * r * 0.72;
        ctx.fillStyle = c % 2 === 0 ? 'rgba(226,232,240,0.44)' : 'rgba(148,163,184,0.36)';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing feline claw slashes ripping diagonally across the ash cloud
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 3;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.85, floorOffset - r * 1.7 + s * 14);
        ctx.lineTo(r * 0.85, floorOffset - r * 0.45 + s * 14);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'ichimonjiInk') {
      // Ichibe's Shirafude Ichimonji / Futen Taisatsuryo — towering pitch-black sumi-e ink shrine & golden kanji seal!
      const w = r * 1.5;
      const h = r * 2.85;
      ctx.fillStyle = 'rgba(7, 7, 10, 0.95)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.6, floorOffset);
      ctx.lineTo(-w * 0.42, floorOffset - h);
      ctx.lineTo(w * 0.42, floorOffset - h);
      ctx.lineTo(w * 0.6, floorOffset);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Bold sumi-e ink brush strokes & golden seal crossbars
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-w * 0.32, floorOffset - h * 0.72);
      ctx.lineTo(w * 0.32, floorOffset - h * 0.72);
      ctx.moveTo(0, floorOffset - h * 0.88);
      ctx.lineTo(0, floorOffset - h * 0.25);
      ctx.moveTo(-w * 0.38, floorOffset - h * 0.45);
      ctx.lineTo(w * 0.38, floorOffset - h * 0.45);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'hyotenBlossom') {
      // Toshiro's Hyoten Hyakkaso — towering sky-blue 100-Ice-Flower frozen lotus blossom!
      const cx = 0;
      const cy = floorOffset - r * 1.15;
      // Sky snow shaft
      const grad = ctx.createLinearGradient(0, floorOffset - r * 3.1, 0, floorOffset);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
      grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.32)');
      grad.addColorStop(1, 'rgba(224, 242, 254, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(-r * 0.9, floorOffset - r * 3.1, r * 1.8, r * 3.1);
      // Blooming crystalline ice lotus petals
      for (let pIdx = 0; pIdx < 8; pIdx++) {
        const a = (pIdx * Math.PI) / 4 + frame * 0.03;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = pIdx % 2 === 0 ? 'rgba(56, 189, 248, 0.75)' : 'rgba(224, 242, 254, 0.85)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.45, -r * 0.38, r * 1.05, 0);
        ctx.quadraticCurveTo(r * 0.45, r * 0.38, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (fx === 'kazeshiniReap') {
      // Hisagi's Bakudo #62 Hyapporankan — fan of sky-blue Kido light rods pinning target!
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#38bdf8' : '#e0f2fe';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(i * 14, floorOffset - r * 2.5);
        ctx.lineTo(i * 6, floorOffset);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'santaTeresaScythe') {
      // Nnoitra's six-scythe golden-lime ground crescent explosion
      for (let k = -2; k <= 2; k++) {
        ctx.strokeStyle = k % 2 === 0 ? '#facc15' : '#bef264';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(k * 10, floorOffset - r * 0.8, r * 0.9, -1.3, 1.3);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
  }

  // === BEAM ANIME POWERS ===
  if (p.isBeam) {
    const len = p.beamLength ?? 220;
    const h = p.radius * 1.55 + Math.sin(frame * 0.9) * 3.5;

    if (fx === 'shinsoNeedle') {
      // Gin's razor-sharp blinding supersonic blade beam + Mach shock rings
      ctx.scale(dir, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(0, -4.5, len, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -2, len, 4);
      for (let i = 1; i <= 5; i++) {
        const cx = (len * i) / 5.5;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 12, -13);
        ctx.lineTo(cx + 5, 0);
        ctx.lineTo(cx - 12, 13);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'ceroOscuras') {
      // Iconic Arrancar Cero Oscuras: glowing neon rim with pitch-black inner core & spiral rings!
      ctx.scale(dir, 1);
      const g = ctx.createLinearGradient(0, -h * 0.65, 0, h * 0.65);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.22, p.color);
      g.addColorStop(0.5, '#07060d');
      g.addColorStop(0.78, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, -h * 0.65, len, h * 1.3);
      ctx.fillStyle = '#07060d';
      ctx.fillRect(0, -h * 0.24, len, h * 0.48);
      // Swirling spiral Cero shock rings
      ctx.strokeStyle = p.coreColor;
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const rx = ((frame * 14 + i * 52) % len);
        ctx.beginPath();
        ctx.ellipse(rx, 0, 5, h * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'almightyDark') {
      // Yhwach's obsidian The Almighty dark beam dotted with eerie crimson eyes
      ctx.scale(dir, 1);
      ctx.fillStyle = '#08050f';
      ctx.fillRect(0, -h * 0.55, len, h * 1.1);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(0, -h * 0.55, len, h * 1.1);
      for (let i = 1; i <= 6; i++) {
        const ex = (len * i) / 7;
        const ey = Math.sin(i * 2.1 + frame * 0.1) * (h * 0.25);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, ey, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (fx === 'mugetsu') {
      // Towering obsidian Mugetsu sky-cleaving darkness wave
      ctx.scale(dir, 1);
      ctx.fillStyle = '#05040a';
      ctx.fillRect(0, -145, len, 190);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(0, -145, len, 190);
      for (let b = 0; b < 3; b++) {
        drawLightningBolt(ctx, b * 65, -135, b * 65 + 70, 35, '#ef4444', '#ffffff', frame + b * 4, 2.5);
      }
      ctx.restore();
      return;
    }

    if (fx === 'ichimonjiInk') {
      // Ichibe's Futen Taisatsuryo pitch-black sumi-e ink tidal beam with golden seal rings
      ctx.scale(dir, 1);
      ctx.fillStyle = '#07070a';
      ctx.fillRect(0, -h * 0.68, len, h * 1.36);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, -h * 0.68, len, h * 1.36);
      for (let i = 1; i <= 5; i++) {
        const rx = (frame * 12 + i * 48) % len;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 6, h * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (fx === 'tengenGiant') {
      // Komamura's Bankai Kokujo Tengen Myo'o colossal golden samurai shockwave cleave beam
      ctx.scale(dir, 1);
      const g = ctx.createLinearGradient(0, -h * 0.8, 0, h * 0.8);
      g.addColorStop(0, 'rgba(245,158,11,0)');
      g.addColorStop(0.25, '#f59e0b');
      g.addColorStop(0.5, '#fef9c3');
      g.addColorStop(0.75, '#d97706');
      g.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, -h * 0.8, len, h * 1.6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.55);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, h * 0.55);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (fx === 'cascadaTide' || fx === 'nejibanaWhirlpool') {
      // Surging roaring ocean torrent beam (aqua-gold for Harribel, cobalt-spiral for Kaien)
      ctx.scale(dir, 1);
      const g = ctx.createLinearGradient(0, -h * 0.65, 0, h * 0.65);
      g.addColorStop(0, 'rgba(6,182,212,0)');
      g.addColorStop(0.25, p.color);
      g.addColorStop(0.5, '#e0f2fe');
      g.addColorStop(0.75, p.color);
      g.addColorStop(1, 'rgba(6,182,212,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, -h * 0.65, len, h * 1.3);
      ctx.strokeStyle = fx === 'cascadaTide' ? '#fde047' : '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 0; x <= len; x += 14) {
        const y = Math.sin(x * 0.08 - frame * 0.45) * (h * 0.38);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Standard high-energy Cero / Kido / Getsuga beam
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.2, p.color);
    g.addColorStop(0.5, p.coreColor);
    g.addColorStop(0.8, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(dir > 0 ? 0 : -len, -h / 2, len, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dir > 0 ? 0 : -len, -h * 0.16, len, h * 0.32);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(dir > 0 ? len : -len, 0, h * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // === TRAVELING ANIME PROJECTILES ===
  if (fx === 'quincyArrow' || fx === 'lichtRegen') {
    // Rotate cleanly along velocity vector (handles diagonal sky-rain Licht Regen!)
    const angle = Math.atan2(p.vy, p.vx);
    ctx.rotate(angle);
    const len = p.radius * 2.1;
    // Feathered Reishi energy tail
    const grad = ctx.createLinearGradient(-len * 1.4, 0, len, 0);
    grad.addColorStop(0, 'rgba(56,189,248,0)');
    grad.addColorStop(0.5, p.color);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-len * 1.3, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    // Sharp spirit arrowhead
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(len + 5, 0);
    ctx.lineTo(len - 7, -5.5);
    ctx.lineTo(len - 4, 0);
    ctx.lineTo(len - 7, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'iceDragon') {
    // Toshiro's serpentine crystalline Hyorinmaru Ice Dragon!
    ctx.scale(dir, 1);
    const r = p.radius;
    // Serpentine glowing frost tail
    ctx.strokeStyle = p.color;
    ctx.lineWidth = r * 0.72;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let s = 1; s <= 5; s++) {
      ctx.lineTo(-s * 12, Math.sin(frame * 0.45 + s * 1.1) * 7.5);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.24;
    ctx.stroke();
    // Sculpted Ice Dragon Head & Horns
    ctx.fillStyle = p.coreColor;
    ctx.beginPath();
    ctx.moveTo(r * 1.45, -1);
    ctx.lineTo(r * 0.3, -r * 0.75);
    ctx.lineTo(-r * 0.7, -r * 0.95); // horn
    ctx.lineTo(-r * 0.2, -r * 0.3);
    ctx.lineTo(-r * 0.5, r * 0.45);
    ctx.lineTo(r * 0.6, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Glowing cyan dragon eye
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(r * 0.45, -r * 0.18, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'lanza') {
    // Ulquiorra's blazing emerald lightning javelin in flight
    ctx.scale(dir, 1);
    const len = p.radius * 2.5;
    ctx.fillStyle = p.color;
    ctx.fillRect(-len, -2.5, len * 1.8, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len, -1.1, len * 1.8, 2.2);
    // Razor glowing spearhead
    ctx.fillStyle = p.coreColor;
    ctx.beginPath();
    ctx.moveTo(len * 1.15, 0);
    ctx.lineTo(len * 0.45, -8.5);
    ctx.lineTo(len * 0.6, 0);
    ctx.lineTo(len * 0.45, 8.5);
    ctx.closePath();
    ctx.fill();
    drawLightningBolt(ctx, -len * 0.8, 0, len * 0.9, 0, p.color, '#ffffff', frame, 1.8);
    ctx.restore();
    return;
  }

  if (fx === 'jakuhoMissile') {
    // Soi Fon's Bankai golden Jakuho Raikoben rocket missile!
    ctx.scale(dir, 1);
    const len = p.radius * 2.2;
    // Roaring fiery exhaust plume
    drawAnimeFlameColumn(ctx, -len * 0.85, 0, 14, 24, '#f97316', '#fef08a', frame);
    // Gleaming golden missile casing
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.7, -7);
    ctx.lineTo(len * 0.4, -7);
    ctx.lineTo(len * 1.05, 0);
    ctx.lineTo(len * 0.4, 7);
    ctx.lineTo(-len * 0.7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-len * 0.5, -2.2, len * 1.1, 3.2);
    ctx.restore();
    return;
  }

  if (fx === 'spiritWolf') {
    // Starrk's Los Lobos spectral cerulean spirit wolf!
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, -1); // snout
    ctx.lineTo(r * 0.35, -r * 0.65);
    ctx.lineTo(0, -r * 1.15); // ear
    ctx.lineTo(-r * 0.4, -r * 0.55);
    ctx.lineTo(-r * 1.5, -r * 0.25 + Math.sin(frame * 0.6) * 3); // fiery tail
    ctx.lineTo(-r * 1.2, r * 0.35);
    ctx.lineTo(r * 0.4, r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(r * 0.5, -r * 0.18, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'getsugaCross') {
    // Massive glowing X-shaped Getsuga Jujisho traveling wave!
    ctx.scale(dir, 1);
    const r = p.radius * 1.5;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r, -r);
    ctx.lineTo(r, r);
    ctx.moveTo(r, -r);
    ctx.lineTo(-r, r);
    ctx.stroke();
    ctx.strokeStyle = p.coreColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'desgarron') {
    // Five sweeping cobalt Panther Claw energy blades
    ctx.scale(dir, 1);
    for (let c = -2; c <= 2; c++) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-p.radius, c * 6 - 3);
      ctx.quadraticCurveTo(0, c * 6 - 6, p.radius * 1.2, c * 6 + 3);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'petals') {
    // Swirling cherry blossom petal projectile cluster
    for (let i = 0; i < 14; i++) {
      const a = frame * 0.25 + i * 0.6;
      const dist = (i % 4) * (p.radius * 0.32);
      ctx.fillStyle = i % 2 === 0 ? p.color : '#fdf2f8';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, 3.8, 1.8, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (fx === 'greenDrill') {
    // Spinning Lanzador Verde conical drill lance
    ctx.scale(dir, 1);
    const len = p.radius * 2.2;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.8, -p.radius * 0.7);
    ctx.lineTo(len, 0);
    ctx.lineTo(-len * 0.8, p.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    for (let s = 0; s < 3; s++) {
      const rx = -len * 0.4 + s * (len * 0.45);
      ctx.beginPath();
      ctx.ellipse(rx, 0, 3, p.radius * (0.6 - s * 0.16), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'kendoWave') {
    // Kenpachi's jagged golden-crimson Reiatsu Kendo cleave wave!
    ctx.scale(dir, 1);
    const r = p.radius * 1.5;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.35, 1.35);
    ctx.arc(-8, 0, r * 0.62, 1.15, -1.15, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    drawLightningBolt(ctx, -r * 0.2, -r * 0.85, r * 0.6, r * 0.85, '#fef08a', '#ffffff', frame, 2.2);
    ctx.restore();
    return;
  }

  if (fx === 'zabimaruWhip') {
    // Renji's segmented Zabimaru jaw/bone blast wave!
    ctx.scale(dir, 1);
    const r = p.radius;
    for (let s = 0; s < 5; s++) {
      const sx = -r * 1.4 + s * (r * 0.65);
      const sy = Math.sin(frame * 0.5 + s * 1.1) * 5;
      ctx.fillStyle = '#1f2430';
      ctx.fillRect(sx - 5, sy - 5, 10, 10);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 5);
      ctx.lineTo(sx + 2, sy - 12);
      ctx.lineTo(sx + 5, sy - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 3, sy - 1.5, 7, 3);
    }
    ctx.restore();
    return;
  }

  if (fx === 'ryujinFire') {
    // Yamamoto's blazing Ryujin Jakka inferno fire-wave!
    ctx.scale(dir, 1);
    const r = p.radius;
    drawAnimeFlameColumn(ctx, 0, r * 0.9, r * 1.5, r * 2.2, p.color, p.coreColor, frame);
    drawAnimeFlameColumn(ctx, -r * 0.65, r * 0.8, r * 1.0, r * 1.5, '#dc2626', '#fef08a', frame + 4);
    ctx.restore();
    return;
  }

  if (fx === 'laMuerte') {
    // Chad's demonic skull El Directo / La Muerte concussive blast!
    ctx.scale(dir, 1);
    const r = p.radius * 1.15;
    ctx.fillStyle = '#14050c';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing demonic skull eyes & jaw
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.16, r * 0.2, r * 0.24, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.3, -r * 0.16, r * 0.2, r * 0.24, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.color;
    ctx.fillRect(-r * 0.3, r * 0.24, r * 0.65, r * 0.28);
    ctx.restore();
    return;
  }

  if (fx === 'shunkoLightning') {
    // Yoruichi & Soi Fon's crackling Shunko lightning spear/orb!
    ctx.scale(dir, 1);
    const r = p.radius;
    drawLightningBolt(ctx, -r * 1.6, -5, r * 1.4, 0, p.color, '#ffffff', frame, 3.2);
    drawLightningBolt(ctx, -r * 1.4, 6, r * 1.2, 1, p.color, '#ffffff', frame + 5, 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.5, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'icePillar') {
    // Rukia's Tsugi no Mai: Hakuren crystalline frost lance wave!
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, -r * 0.55);
    ctx.lineTo(r * 1.4, 0);
    ctx.lineTo(-r * 1.5, r * 0.55);
    ctx.lineTo(-r * 0.9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.9, -1.5, r * 1.9, 3);
    ctx.restore();
    return;
  }

  if (fx === 'kurohitsugi') {
    // Aizen's advancing dark-violet Hado #90 Kurohitsugi gravity cube!
    const r = p.radius;
    ctx.fillStyle = 'rgba(10, 4, 24, 0.94)';
    ctx.fillRect(-r, -r * 1.15, r * 2, r * 2.3);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-r, -r * 1.15, r * 2, r * 2.3);
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r, -r * 1.15);
    ctx.lineTo(r, r * 1.15);
    ctx.moveTo(r, -r * 1.15);
    ctx.lineTo(-r, r * 1.15);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'shadowBlade') {
    // Shunsui's Bushogoma dark spinning wind-top & twin shadow blades!
    const r = p.radius;
    ctx.rotate(frame * 0.35);
    ctx.fillStyle = '#12081c';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 1.3, -4);
      ctx.lineTo(r * 0.85, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'tenranVortex' || fx === 'wabisukeGravity') {
    // Kira's Hadō #58 Tenran spinning jade-gold wind tornado / Wabisuke gravity ring
    ctx.scale(dir, 1);
    const r = p.radius;
    for (let i = 0; i < 4; i++) {
      const rx = -r * 1.1 + i * (r * 0.72);
      const ry2 = r * (0.45 + i * 0.24);
      ctx.strokeStyle = i % 2 === 0 ? '#fbbf24' : '#a7f3d0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(rx, 0, 5, ry2, 0, frame * 0.3 + i, frame * 0.3 + i + Math.PI * 1.6);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'enmaDome') {
    // Tosen's Suzumushi Nishiki: Benihiko flying floating crimson-silver sword swarm & sonic pulse!
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.fillStyle = '#ede9fe';
    ctx.fillRect(-r * 1.3, -2, r * 2.4, 4);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(-r * 1.3, -4.5, 4, 9);
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(r * 0.4, 0, r * 0.65, -1.1, 1.1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'fornicarasTendrils') {
    // Szayelaporro's glowing neon-magenta Fornicaras bio-pollen orb & whipping pink tendrils
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.fillStyle = '#d946ef';
    ctx.strokeStyle = '#fdf2f8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let t = -1; t <= 1; t++) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, t * 5);
      ctx.quadraticCurveTo(-r * 1.2, t * 14 + Math.sin(frame * 0.4 + t) * 5, -r * 1.9, t * 6);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'cascadaTide') {
    // Harribel's Ola Azul surging turquoise shark-fin ocean wave crest!
    ctx.scale(dir, 1);
    const r = p.radius * 1.35;
    ctx.fillStyle = '#06b6d4';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.65);
    ctx.quadraticCurveTo(0, -r * 1.15, r * 1.15, -r * 0.2);
    ctx.quadraticCurveTo(r * 0.45, 0, r * 0.8, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.65, -r * 0.15, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'nejibanaWhirlpool') {
    // Kaien's spinning cobalt-blue Nejibana vortex whirlpool wheel!
    const r = p.radius * 1.15;
    ctx.rotate(frame * 0.36 * dir);
    for (let w = 0; w < 3; w++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = w % 2 === 0 ? '#0284c7' : '#bae6fd';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 0.55);
      ctx.stroke();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'ryumonCrest') {
    // Ikkaku's blazing crimson-obsidian Ryumon twin guillotine axe crescent!
    ctx.scale(dir, 1);
    const r = p.radius * 1.35;
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.25, 1.25);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-r * 0.25, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'santaTeresaScythe') {
    // Nnoitra's rapidly spinning twin golden-lime praying-mantis crescent scythe wheel!
    const r = p.radius * 1.2;
    ctx.rotate(frame * 0.45 * dir);
    for (let i = 0; i < 2; i++) {
      ctx.rotate(Math.PI);
      ctx.strokeStyle = i === 0 ? '#facc15' : '#bef264';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.75, 0.95);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'kazeshiniReap') {
    // Hisagi's whirling charcoal & crimson twin-bladed Kazeshini pinwheel scythe!
    const r = p.radius * 1.15;
    ctx.rotate(frame * 0.55 * dir);
    for (let i = 0; i < 2; i++) {
      ctx.rotate(Math.PI);
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.65, r * 1.15, r * 0.2);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.15, 0, r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fx === 'tengenGiant') {
    // Komamura's giant spectral golden samurai sword-wave & armor crest
    ctx.scale(dir, 1);
    const r = p.radius * 1.4;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r);
    ctx.lineTo(r * 0.85, -r * 0.35);
    ctx.lineTo(r * 1.05, 0);
    ctx.lineTo(r * 0.85, r * 0.35);
    ctx.lineTo(-r * 0.6, r);
    ctx.lineTo(-r * 0.25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'hainekoAsh') {
    // Rangiku's advancing silver-smoke ash cloud slashed by glowing pink claw streaks!
    const r = p.radius;
    for (let i = 0; i < 6; i++) {
      const a = frame * 0.2 + i * 1.05;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(226,232,240,0.62)' : 'rgba(148,163,184,0.52)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -6);
    ctx.lineTo(r * 0.9, -2);
    ctx.moveTo(-r * 0.8, 5);
    ctx.lineTo(r * 0.9, 9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'ichimonjiInk') {
    // Ichibe's giant radiant golden Senri Tsutensho open monk palm / black sumi-e ink splash!
    ctx.scale(dir, 1);
    const r = p.radius * 1.1;
    ctx.fillStyle = p.color === '#facc15' ? 'rgba(250, 204, 21, 0.86)' : '#09090b';
    ctx.strokeStyle = p.color === '#facc15' ? '#ffffff' : '#facc15';
    ctx.lineWidth = 2.6;
    // Giant open palm silhouette
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let f = -2; f <= 2; f++) {
      ctx.fillRect(r * 0.25, f * (r * 0.26) - 3, r * 0.72, 5.5);
    }
    ctx.restore();
    return;
  }

  if (fx === 'suzumebachiSting') {
    // Soi Fon's golden hornet-stinger needle dart + Homonka butterfly wing flash
    ctx.scale(dir, 1);
    const r = p.radius * 1.4;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.9, -4.5);
    ctx.lineTo(-r * 0.65, 0);
    ctx.lineTo(-r * 0.9, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -6, 5, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.3, 6, 5, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'fairyShield') {
    // Orihime's Koten Zanshun golden Tsubaki dart + glowing prism wings!
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = 'rgba(255, 184, 48, 0.35)';
    ctx.beginPath();
    ctx.moveTo(r * 1.45, 0);
    ctx.lineTo(-r * 0.8, -r * 0.95);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.8, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fx === 'sakanadeMist' || fx === 'poisonCloud') {
    // Shinji's swirling magenta Inverted World Mist / Mayuri's toxic purple-yellow Ashisogi Jizo gas!
    const r = p.radius;
    for (let c = 0; c < 6; c++) {
      const a = frame * 0.14 + (c * Math.PI) / 3;
      const cx = Math.cos(a) * r * 0.45;
      const cy = Math.sin(a) * r * 0.45;
      ctx.fillStyle = c % 2 === 0 ? p.color : p.coreColor;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, frame * 0.2, frame * 0.2 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'ceroOscuras') {
    // Arrancar Cero / Cero Oscuras / Gran Rey Cero ringed energy comet!
    ctx.scale(dir, 1);
    const r = p.radius;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#07060d';
    ctx.beginPath();
    ctx.ellipse(r * 0.15, 0, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-r * 0.4, 0, 4, r * 0.85, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fx === 'bloodSlash' || fx === 'benihimeNet' || fx === 'getsuga' || p.style === 'wave') {
    // Authentic crescent Getsuga Tensho / Nake Benihime / Minazuki Blood wave
    ctx.scale(dir, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.45, -1.28, 1.28);
    ctx.arc(-6.5, 0, p.radius * 1.05, 1.15, -1.15, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.coreColor;
    ctx.beginPath();
    ctx.arc(2, 0, p.radius * 1.18, -1.08, 1.08);
    ctx.arc(-3.5, 0, p.radius * 0.92, 0.98, -0.98, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (p.style === 'arrows') {
    ctx.scale(dir, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-p.radius * 1.5, -2.5);
    ctx.lineTo(p.radius * 0.6, -2.5);
    ctx.lineTo(p.radius * 0.6, -6);
    ctx.lineTo(p.radius * 1.5, 0);
    ctx.lineTo(p.radius * 0.6, 6);
    ctx.lineTo(p.radius * 0.6, 2.5);
    ctx.lineTo(-p.radius * 1.5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-p.radius * 1.3, -1, p.radius * 2.2, 2);
  } else {
    // Cero / Kido glowing plasma sphere
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 1.25);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, p.coreColor);
    grad.addColorStop(0.85, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// High-resolution anime portrait renderer (uses real generated anime portrait sheets at native 1080p!)
export function drawFighterPortrait(
  ctx: CanvasRenderingContext2D,
  def: FighterDef,
  x: number,
  y: number,
  size: number,
  flip = false
): void {
  const loaded = getLoadedPortraitImage(def.id);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  if (loaded) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (flip) {
      ctx.translate(x + size, y);
      ctx.scale(-1, 1);
      ctx.drawImage(loaded.img, loaded.sx, loaded.sy, loaded.sw, loaded.sh, 0, 0, size, size);
    } else {
      ctx.drawImage(loaded.img, loaded.sx, loaded.sy, loaded.sw, loaded.sh, x, y, size, size);
    }
    ctx.restore();
    return;
  }

  // Graceful fallback backdrop while sheet is loading
  const v = def.visuals;
  const g = ctx.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, '#140f24');
  g.addColorStop(1, v.reiatsu);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, size, size);
  ctx.restore();
}
