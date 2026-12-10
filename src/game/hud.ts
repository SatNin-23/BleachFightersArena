import { getFighter } from './characters';
import { getFighterHurtbox, getMoveHitbox } from './engine';
import { drawFighterPortrait, drawFighterSprite, drawProjectile } from './sprites';
import { drawStage, getStage } from './stages';
import { Lang, MatchConfig, MatchState } from './types';
import { getDifficultyColor, getDifficultyLabel, t } from './i18n';

export const HD_SCALE = 2; // 640x360 logical world -> 1280x720 crisp HD native canvas (2.25x faster fill rate!)

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
  shadow = '#050814'
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Authentic Street Fighter II CPS-1 arcade bitmap font rendered crisply at native 1080p
  const fontSize = Math.max(size, 4.6);
  ctx.font = `700 ${fontSize.toFixed(1)}px "Press Start 2P", "Silkscreen", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'miter';
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;

  if (shadow) {
    // Classic Street Fighter II hard pixel outline + stepped drop shadow for crisp legibility
    ctx.strokeStyle = shadow;
    ctx.lineWidth = Math.max(1.5, fontSize * 0.24);
    ctx.strokeText(text, rx, ry);
    ctx.fillStyle = shadow;
    ctx.fillText(text, rx + 1.0, ry + 1.2);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
  ctx.restore();
}

// Iconic 1991 Street Fighter II metallic gradient arcade lettering (razor-sharp Full HD!)
export function drawArcadeBannerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  topColor = '#fff7a8',
  midColor = '#ffd000',
  botColor = '#e63312',
  align: CanvasTextAlign = 'center',
  italic = false
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const sfSize = Math.max(size * 0.88, 6);
  ctx.font = `${italic ? 'italic ' : ''}900 ${sfSize.toFixed(1)}px "Press Start 2P", "Silkscreen", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'miter';
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;

  // Classic Street Fighter II 3D stepped cobalt/black arcade block extrusion
  ctx.fillStyle = '#050818';
  ctx.fillText(text, rx + 2.2, ry + 2.4);
  ctx.fillStyle = '#182b7c';
  ctx.fillText(text, rx + 1.2, ry + 1.3);

  // Crisp black arcade ink outline
  ctx.strokeStyle = '#040610';
  ctx.lineWidth = Math.max(2.2, sfSize * 0.19);
  ctx.strokeText(text, rx, ry);

  // Iconic Street Fighter II vertical metallic fire/gold gradient fill
  const grad = ctx.createLinearGradient(0, ry, 0, ry + sfSize * 1.05);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.48, midColor);
  grad.addColorStop(1, botColor);
  ctx.fillStyle = grad;
  ctx.fillText(text, rx, ry);
  ctx.restore();
}

export function drawBattleScene(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  cfg: MatchConfig,
  lang: Lang,
  isDemo = false,
  credits = 1
): void {
  const stage = getStage(cfg.stageId);

  ctx.save();
  const scaleX = ctx.canvas.width / 640;
  const scaleY = ctx.canvas.height / 360;
  ctx.scale(scaleX, scaleY);

  // Camera shake offset
  if (state.shakeTimer > 0) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 640, 360);
  }
  ctx.save();
  if (state.shakeTimer > 0) {
    const sx = Math.sin(state.frame * 2.1) * state.shakeIntensity;
    const sy = Math.cos(state.frame * 2.7) * state.shakeIntensity * 0.65;
    ctx.translate(sx, sy);
  }

  // Stage backdrop + animated moving background NPCs reacting to combat!
  const superDim = state.superFreeze > 0 ? 0.72 : 0;
  const focusX = (state.fighters[0].x + state.fighters[1].x) * 0.5;
  const excited =
    state.shakeTimer > 0 ||
    state.superFreeze > 0 ||
    state.phase === 'roundEnd' ||
    state.fighters[0].comboCount >= 3 ||
    state.fighters[1].comboCount >= 3;
  drawStage(ctx, stage, state.cameraX, state.frame, superDim, focusX, excited);

  // Draw Fighters + Classic SF2 Orbiting Dizzy Stars on Guard Break!
  for (const f of state.fighters) {
    drawFighterSprite(ctx, f, getFighter(f.defId), state.cameraX, state.frame);
    if (f.action === 'guardBreak') {
      const fx = f.x - state.cameraX;
      const fy = f.y - 134;
      for (let s = 0; s < 4; s++) {
        const ang = state.frame * 0.22 + (s * Math.PI) / 2;
        const sx = fx + Math.cos(ang) * 24;
        const sy = fy + Math.sin(ang) * 6;
        ctx.fillStyle = s % 2 === 0 ? '#ffe838' : '#ffffff';
        ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
        ctx.fillStyle = '#ff6a00';
        ctx.fillRect(sx - 1, sy - 4.5, 2, 9);
        ctx.fillRect(sx - 4.5, sy - 1, 9, 2);
      }
    }
  }

  // Draw Projectiles & Beams
  for (const p of state.projectiles) {
    drawProjectile(ctx, p, state.cameraX, state.frame);
  }

  // Training Hitbox / Hurtbox Viewer
  if (cfg.mode === 'training' && cfg.showHitboxes) {
    for (const f of state.fighters) {
      const hurt = getFighterHurtbox(f);
      ctx.strokeStyle = '#22e584';
      ctx.lineWidth = 1;
      ctx.strokeRect(hurt.x - state.cameraX, hurt.y, hurt.w, hurt.h);
      if (f.action === 'attack' && f.currentMove) {
        const mv = getFighter(f.defId).moves[f.currentMove];
        if (f.actionFrame >= mv.startup && f.actionFrame < mv.startup + mv.active) {
          const hit = getMoveHitbox(f, mv);
          ctx.strokeStyle = '#ff3b30';
          ctx.fillStyle = 'rgba(255,59,48,0.22)';
          ctx.fillRect(hit.x - state.cameraX, hit.y, hit.w, hit.h);
          ctx.strokeRect(hit.x - state.cameraX, hit.y, hit.w, hit.h);
        }
      }
    }
  }

  // Draw Sharp Angular Bleach: The Blade of Fate Hit Sparks, Starburst Flares & Callouts (00:08!)
  for (const pt of state.particles) {
    const px = pt.x - state.cameraX;
    const py = pt.y;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'ring' && pt.radius !== undefined) {
      // Sharp jagged 6-blade Treasure DS orange-yellow impact starburst + blinding white diamond core!
      const r = pt.radius * 1.15;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(state.frame * 0.08);
      // Outer orange-red jagged anime impact flare
      ctx.fillStyle = '#ff6a00';
      ctx.strokeStyle = '#0b0916';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const spikes = 7;
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const dist = i % 2 === 0 ? r * (1.28 + (i % 4 === 0 ? 0.35 : 0)) : r * 0.32;
        if (i === 0) ctx.moveTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
        else ctx.lineTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner blazing yellow-gold flare
      ctx.fillStyle = '#ffe94d';
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes + 0.14;
        const dist = i % 2 === 0 ? r * 0.92 : r * 0.24;
        if (i === 0) ctx.moveTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
        else ctx.lineTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
      }
      ctx.closePath();
      ctx.fill();

      // White hot impact flash core
      if (alpha > 0.38) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, r * 0.36), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (pt.kind === 'text' && pt.text) {
      drawArcadeBannerText(ctx, pt.text, px, py, 8.5, '#ffffff', pt.color, '#d92316', 'center');
    } else {
      // Sharp diagonal anime hit-spark shards flying out of impact (00:08!)
      const sz = Math.max(3, pt.size * 1.4);
      const ang = Math.atan2(pt.vy || 0.1, pt.vx || 1);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(sz * 1.6, 0);
      ctx.lineTo(0, sz * 0.45);
      ctx.lineTo(-sz * 1.2, 0);
      ctx.lineTo(0, -sz * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-sz * 0.3, -sz * 0.18, sz * 0.9, sz * 0.36);
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.restore(); // End camera shake

  // === ICONIC 1991 STREET FIGHTER II K.O. IMPACT STROBE FLASH ===
  if (state.koFlashFrames > 0) {
    const strobe = state.koFlashFrames % 4;
    if (strobe === 0 || strobe === 1) {
      ctx.fillStyle = strobe === 0 ? 'rgba(255, 255, 240, 0.72)' : 'rgba(255, 64, 24, 0.48)';
      ctx.fillRect(0, 0, 640, 360);
    }
  }

  if (!isDemo) {
    drawBattleOverlayInternal(ctx, state, cfg, lang, credits);
  }

  ctx.restore(); // End 3x 1080p scale
}

/**
 * Renders the crisp Full-HD Battle HUD, Super Cut-In Banner, Combo Counter,
 * and READY/FIGHT/K.O. announcements cleanly ON TOP of the 240p CRT game world
 * so every single piece of text stays razor-sharp while game graphics remain 100% untouched.
 */
export function drawBattleHudLayer(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  cfg: MatchConfig,
  lang: Lang,
  credits = 1
): void {
  ctx.save();
  ctx.scale(HD_SCALE, HD_SCALE);
  ctx.imageSmoothingEnabled = true;
  drawBattleOverlayInternal(ctx, state, cfg, lang, credits);
  ctx.restore();
}

function drawBattleOverlayInternal(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  cfg: MatchConfig,
  lang: Lang,
  credits: number
): void {
  // === BANKAI / SUPER COMBO FINISH FLASH CUT-IN BANNER (CRISP FULL-HD TEXT!) ===
  if (state.superFreeze > 0 && state.superOwner !== null) {
    const owner = state.fighters[state.superOwner];
    const def = getFighter(owner.defId);
    const bandY = 112;
    const bandH = state.superIsMax ? 104 : 84;

    const bandGrad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
    bandGrad.addColorStop(0, 'rgba(8,22,74,0.96)');
    bandGrad.addColorStop(0.5, 'rgba(14,42,130,0.95)');
    bandGrad.addColorStop(1, 'rgba(6,14,48,0.97)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, bandY, 640, bandH);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, bandY, 640, 2);
    ctx.fillRect(0, bandY + bandH - 2, 640, 2);
    ctx.fillStyle = '#ffe135';
    ctx.fillRect(0, bandY + 2, 640, 2.5);
    ctx.fillRect(0, bandY + bandH - 4.5, 640, 2.5);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let s = 0; s < 9; s++) {
      const sx = ((s * 92 + state.frame * 28) % 740) - 70;
      ctx.fillRect(sx, bandY + 10 + (s % 4) * 20, 78, 3);
    }

    const portraitSize = bandH - 12;
    const portraitX = state.superOwner === 0 ? 18 : 640 - portraitSize - 18;
    drawFighterPortrait(ctx, def, portraitX, bandY + 6, portraitSize, state.superOwner === 1);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(portraitX - 1, bandY + 5, portraitSize + 2, portraitSize + 2);
    ctx.strokeStyle = '#ffe135';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(portraitX, bandY + 6, portraitSize, portraitSize);

    const textX = state.superOwner === 0 ? portraitX + portraitSize + 14 : portraitX - 14;
    const align: CanvasTextAlign = state.superOwner === 0 ? 'left' : 'right';
    drawArcadeBannerText(
      ctx,
      state.superIsMax ? t(lang, 'maxUlt') : t(lang, 'ult'),
      textX,
      bandY + 12,
      11,
      '#fff8b0',
      '#ffe135',
      '#ff6600',
      align,
      true
    );
    drawArcadeBannerText(
      ctx,
      state.superName.toUpperCase(),
      textX,
      bandY + 32,
      state.superIsMax ? 16 : 14,
      '#ffffff',
      '#d8f3ff',
      def.visuals.reiatsu,
      align,
      true
    );
    drawPixelText(
      ctx,
      `"${def.quote[lang]}"`,
      textX,
      bandY + (state.superIsMax ? 66 : 58),
      8,
      '#ffe89a',
      align
    );
  }

  drawBattleHud(ctx, state, cfg, lang, credits);
}

function drawVictoryEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  won: boolean
) {
  // Classic Street Fighter II Golden "V" Victory Crown Medal!
  ctx.save();
  ctx.translate(cx, cy);
  if (won) {
    ctx.fillStyle = '#060a1e';
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(0, -5, 0, 5);
    g.addColorStop(0, '#fff7a8');
    g.addColorStop(0.5, '#ffd000');
    g.addColorStop(1, '#d9480f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Crisp red "V" stamp inside medallion
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.4, -2.2);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(2.4, -2.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(10, 20, 66, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#536bb8';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBattleHud(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  cfg: MatchConfig,
  lang: Lang,
  credits: number
) {
  const [f0, f1] = state.fighters;
  const d0 = getFighter(f0.defId);
  const d1 = getFighter(f1.defId);

  // === 1. CLASSIC STREET FIGHTER II TOP ARCADE SCOREBOARD (1P / HI / 2P) ===
  const p1Score = state.scores[0];
  const p2Score = state.scores[1];
  const hiScore = Math.max(50000, p1Score, p2Score);

  drawPixelText(ctx, '1P', 12, 4, 7.5, '#ff4030', 'left', '#050814');
  drawPixelText(ctx, String(p1Score).padStart(6, '0'), 34, 4, 7.5, '#ffffff', 'left', '#050814');

  drawPixelText(ctx, 'HI', 274, 4, 7.5, '#ff4030', 'left', '#050814');
  drawPixelText(ctx, String(hiScore).padStart(6, '0'), 298, 4, 7.5, '#ffe84d', 'left', '#050814');

  if (cfg.mode === 'vsLocal' || cfg.mode === 'online') {
    drawPixelText(ctx, '2P', 540, 4, 7.5, '#3fe0ff', 'left', '#050814');
    drawPixelText(ctx, String(p2Score).padStart(6, '0'), 628, 4, 7.5, '#ffffff', 'right', '#050814');
  } else {
    // Classic blinking "PUSH START" / CPU tag on 2P side just like an SF2 arcade cab!
    const blink = Math.floor(state.frame / 24) % 2 === 0;
    const diffLabel = getDifficultyLabel(lang, cfg.cpuLevel).toUpperCase();
    const cpuText = cfg.mode === 'training'
      ? 'FREE PLAY'
      : blink
      ? `${cfg.hardcore ? 'HC' : 'CPU'} ${diffLabel}`
      : '2P PUSH START';
    drawPixelText(
      ctx,
      cpuText,
      628,
      4,
      7,
      blink ? getDifficultyColor(cfg.cpuLevel) : '#ffe84d',
      'right',
      '#050814'
    );
  }

  // === 2. COMPACT BEVELED ANIME PORTRAITS FLANKING THE SF2 HEALTH BARS ===
  const portSize = 36;
  const portY = 16;
  drawFighterPortrait(ctx, d0, 10, portY, portSize, false);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(10, portY, portSize, portSize);
  ctx.strokeStyle = '#18349c';
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, portY - 1.5, portSize + 3, portSize + 3);

  drawFighterPortrait(ctx, d1, 640 - 10 - portSize, portY, portSize, true);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(640 - 10 - portSize, portY, portSize, portSize);
  ctx.strokeStyle = '#18349c';
  ctx.lineWidth = 1;
  ctx.strokeRect(640 - 11.5 - portSize, portY - 1.5, portSize + 3, portSize + 3);

  // === 3. ICONIC STREET FIGHTER II: THE WORLD WARRIOR YELLOW-ON-RED LIFE BARS + CENTER "KO" ===
  const barW = 242;
  const barH = 14;
  const barY = 18;
  const p1X = 52;
  const p2X = 640 - 52 - barW;

  // Outer navy arcade shadow plate behind both bars
  ctx.fillStyle = '#070f38';
  ctx.fillRect(p1X - 2, barY - 2, barW + 4, barH + 4);
  ctx.fillRect(p2X - 2, barY - 2, barW + 4, barH + 4);

  // P1 Life Bar (Classic SF2 bright red background -> golden yellow health draining from left toward KO!)
  ctx.fillStyle = '#d91e18';
  ctx.fillRect(p1X, barY, barW, barH);
  const p1Trail = Math.max(0, f0.displayHp / f0.maxHp) * barW;
  const p1Fill = Math.max(0, f0.hp / f0.maxHp) * barW;
  // Trailing orange damage flash
  ctx.fillStyle = '#ff6b1a';
  ctx.fillRect(p1X + (barW - p1Trail), barY + 1, p1Trail, barH - 2);
  // Iconic Street Fighter II bright gold-yellow life fill
  const p1Low = f0.hp / f0.maxHp < 0.24 && Math.floor(state.frame / 5) % 2 === 0;
  const hpGrad1 = ctx.createLinearGradient(0, barY, 0, barY + barH);
  hpGrad1.addColorStop(0, p1Low ? '#ffffff' : '#fff566');
  hpGrad1.addColorStop(0.55, p1Low ? '#ffdd33' : '#ffd500');
  hpGrad1.addColorStop(1, '#e69b00');
  ctx.fillStyle = hpGrad1;
  ctx.fillRect(p1X + (barW - p1Fill), barY + 1, p1Fill, barH - 2);
  // Crisp white SF2 arcade frame
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(p1X, barY, barW, barH);

  // P2 Life Bar (draining from right toward center KO!)
  ctx.fillStyle = '#d91e18';
  ctx.fillRect(p2X, barY, barW, barH);
  const p2Trail = Math.max(0, f1.displayHp / f1.maxHp) * barW;
  const p2Fill = Math.max(0, f1.hp / f1.maxHp) * barW;
  ctx.fillStyle = '#ff6b1a';
  ctx.fillRect(p2X, barY + 1, p2Trail, barH - 2);
  const p2Low = f1.hp / f1.maxHp < 0.24 && Math.floor(state.frame / 5) % 2 === 0;
  const hpGrad2 = ctx.createLinearGradient(0, barY, 0, barY + barH);
  hpGrad2.addColorStop(0, p2Low ? '#ffffff' : '#fff566');
  hpGrad2.addColorStop(0.55, p2Low ? '#ffdd33' : '#ffd500');
  hpGrad2.addColorStop(1, '#e69b00');
  ctx.fillStyle = hpGrad2;
  ctx.fillRect(p2X, barY + 1, p2Fill, barH - 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(p2X, barY, barW, barH);

  // === 4. ICONIC CENTER METALLIC "K.O." BADGE ===
  const koBoxX = 297;
  const koBoxY = 14;
  const koBoxW = 46;
  const koBoxH = 22;
  const koFlash = state.phase === 'roundEnd' && Math.floor(state.frame / 5) % 2 === 0;
  const koBg = ctx.createLinearGradient(0, koBoxY, 0, koBoxY + koBoxH);
  koBg.addColorStop(0, koFlash ? '#ff5522' : '#263a96');
  koBg.addColorStop(1, koFlash ? '#8f0f0a' : '#091242');
  ctx.fillStyle = koBg;
  ctx.fillRect(koBoxX, koBoxY, koBoxW, koBoxH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(koBoxX, koBoxY, koBoxW, koBoxH);
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(koBoxX + 1.5, koBoxY + 1.5, koBoxW - 3, koBoxH - 3);
  drawArcadeBannerText(ctx, 'KO', 320, koBoxY + 5, 12, '#ffffff', '#ffe600', '#ff3b14', 'center');

  // === 5. GIANT GOLDEN STREET FIGHTER II COUNTDOWN TIMER BELOW KO ===
  const secs = cfg.mode === 'training' ? '∞' : String(Math.ceil(state.timer / 60)).padStart(2, '0');
  const lowTime = cfg.mode !== 'training' && state.timer < 15 * 60;
  drawArcadeBannerText(
    ctx,
    secs,
    320,
    39,
    18,
    lowTime ? '#ffd0cc' : '#fff9b3',
    lowTime ? '#ff4030' : '#ffcf00',
    lowTime ? '#990b0b' : '#e65100',
    'center'
  );

  // === 6. FIGHTER NAMES + GOLDEN "V" VICTORY MEDALS + COMPACT GUARD GAUGE ===
  drawArcadeBannerText(ctx, d0.shortName.toUpperCase(), p1X + 2, barY + barH + 5, 8.5, '#ffffff', '#ffe866', '#ff9900', 'left');
  drawArcadeBannerText(ctx, d1.shortName.toUpperCase(), p2X + barW - 2, barY + barH + 5, 8.5, '#ffffff', '#ffe866', '#ff9900', 'right');

  // Guard gauges tucked neatly under inner half of life bars
  const gW = 76;
  ctx.fillStyle = '#070e33';
  ctx.fillRect(p1X + barW - gW, barY + barH + 3, gW, 3.5);
  ctx.fillStyle = f0.guard < 30 ? '#ff3b30' : '#58d8ff';
  ctx.fillRect(p1X + barW - (gW * f0.guard) / 100, barY + barH + 3, (gW * f0.guard) / 100, 3.5);

  ctx.fillStyle = '#070e33';
  ctx.fillRect(p2X, barY + barH + 3, gW, 3.5);
  ctx.fillStyle = f1.guard < 30 ? '#ff3b30' : '#58d8ff';
  ctx.fillRect(p2X, barY + barH + 3, (gW * f1.guard) / 100, 3.5);

  // Golden SF2 "V" Victory Crowns
  if (cfg.mode !== 'training') {
    for (let r = 0; r < cfg.roundsToWin; r++) {
      drawVictoryEmblem(ctx, p1X + barW - 8 - r * 14, barY + barH + 14, r < state.roundsWon[0]);
      drawVictoryEmblem(ctx, p2X + 8 + r * 14, barY + barH + 14, r < state.roundsWon[1]);
    }
  }

  // === 7. BOTTOM SUPER / REIATSU ARCADE METERS + CLASSIC CREDIT STRIP ===
  const mW = 192;
  const mH = 10;
  const mY = 340;
  drawMeterBar(ctx, 16, mY, mW, mH, f0.meter, d0.visuals.reiatsu, false, state.frame);
  drawMeterBar(ctx, 640 - 16 - mW, mY, mW, mH, f1.meter, d1.visuals.reiatsu, true, state.frame);

  // Classic bottom-center arcade cabinet credit display
  drawPixelText(
    ctx,
    cfg.mode === 'training' ? 'FREE PLAY' : `CREDIT ${String(credits).padStart(2, '0')}`,
    320,
    343,
    6.5,
    '#ffe866',
    'center',
    '#050814'
  );

  // === 8. ARCADE COMBO CALLOUTS ===
  if (f0.comboCount >= 2) {
    drawArcadeBannerText(ctx, `${f0.comboCount} ${t(lang, 'hits')}`, 18, 76, 15, '#ffffff', '#ffe135', '#ff4500', 'left', true);
    drawPixelText(ctx, `${f0.comboDamage} PTS`, 20, 96, 7.5, '#fff4a8', 'left', '#050814');
  }
  if (f1.comboCount >= 2) {
    drawArcadeBannerText(ctx, `${f1.comboCount} ${t(lang, 'hits')}`, 622, 76, 15, '#ffffff', '#ffe135', '#ff4500', 'right', true);
    drawPixelText(ctx, `${f1.comboDamage} PTS`, 620, 96, 7.5, '#fff4a8', 'right', '#050814');
  }

  // === 9. TRAINING MODE LIVE FRAME DATA BOX (SF2 BLUE BEVEL PANEL) ===
  if (cfg.mode === 'training') {
    const info = f0.lastFrameInfo;
    ctx.fillStyle = 'rgba(8,20,70,0.88)';
    ctx.fillRect(14, 266, 232, 56);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(14, 266, 232, 56);
    ctx.strokeStyle = '#ffe135';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(16, 268, 228, 52);
    drawPixelText(ctx, 'TRAINING · FRAME DATA', 22, 272, 6.5, '#ffe135', 'left');
    if (info) {
      drawPixelText(ctx, info.moveName.slice(0, 26), 22, 283, 6.5, '#ffffff', 'left');
      const advStr =
        info.advantage === null
          ? 'WHIFF'
          : `${info.kind.toUpperCase()} ${info.advantage >= 0 ? '+' : ''}${info.advantage}F`;
      const advCol =
        info.advantage === null
          ? '#a6b8e8'
          : info.advantage >= 0
          ? '#4ade80'
          : '#ff7a59';
      drawPixelText(
        ctx,
        `S:${info.startup} A:${info.active} R:${info.recovery} | ${advStr}`,
        22,
        295,
        6.5,
        advCol,
        'left'
      );
    } else {
      drawPixelText(ctx, 'PERFORM A MOVE TO INSPECT', 22, 286, 6.5, '#a6b8e8', 'left');
    }
    const dummyLabel =
      cfg.trainingDummy === 'cpu'
        ? `CPU (${getDifficultyLabel(lang, cfg.cpuLevel)})`
        : (cfg.trainingDummy ?? 'stand').toUpperCase();
    drawPixelText(
      ctx,
      `[TAB] DUMMY: ${dummyLabel} · [1] HITBOX`,
      22,
      309,
      6,
      '#7fd4ff',
      'left'
    );
  }

  // === 10. ICONIC BLEACH: THE BLADE OF FATE BLUE-FLAME READY / FIGHT! / K.O.! CENTER SPLASH (00:40-00:41!) ===
  if (state.announcementTimer > 0 && state.announcement) {
    const isFightOrKO =
      state.announcement.includes('FIGHT') ||
      state.announcement.includes('K.O') ||
      state.announcement.includes('WIN') ||
      state.announcement.includes('PERFECT');
    const hasBonus = state.phase === 'roundEnd' && state.roundBonus !== null;
    const bannerY = hasBonus ? 96 : 136;

    // Iconic Blade of Fate blazing blue-outlined white spirit flames flanking the announcement!
    ctx.save();
    const flameW = 460;
    const fx0 = 320 - flameW / 2;
    const fy0 = bannerY + 28;
    const wave = Math.sin(state.frame * 0.32) * 5;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx0 - 24, fy0 - 14 + wave);
    ctx.quadraticCurveTo(fx0 + 18, fy0 - 44, fx0 + 42, fy0 - 24);
    ctx.lineTo(fx0 + flameW - 42, fy0 - 24);
    ctx.quadraticCurveTo(fx0 + flameW - 18, fy0 - 44, fx0 + flameW + 24, fy0 - 14 - wave);
    ctx.quadraticCurveTo(fx0 + flameW - 10, fy0 + 26, fx0 + flameW - 56, fy0 + 28);
    ctx.lineTo(fx0 + 56, fy0 + 28);
    ctx.quadraticCurveTo(fx0 + 10, fy0 + 26, fx0 - 24, fy0 - 14 + wave);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bold red horizontal accent bar beneath the lettering (00:40-00:41!)
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(fx0 + 38, fy0 + 17, flameW - 76, 6);
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(fx0 + 38, fy0 + 17, flameW - 76, 6);
    ctx.restore();

    drawArcadeBannerText(
      ctx,
      state.announcement,
      320,
      bannerY + (isFightOrKO ? 12 : 15),
      isFightOrKO ? 26 : 22,
      '#ff4d4d',
      isFightOrKO ? '#ef233c' : '#ff3333',
      '#990011',
      'center',
      true
    );

    // Classic 1991 Street Fighter II Post-Round VITAL / TIME / PERFECT Bonus Tally!
    if (hasBonus && state.roundBonus) {
      const b = state.roundBonus;
      const bx = 192;
      const by = 164;
      const bw = 256;
      const bh = b.perfect > 0 ? 84 : 68;

      ctx.fillStyle = 'rgba(6, 16, 56, 0.9)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.strokeStyle = '#ffe135';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);

      drawPixelText(ctx, 'TIME', bx + 16, by + 10, 8, '#ffe84d', 'left', '#040814');
      drawPixelText(ctx, String(b.time).padStart(6, '0'), bx + bw - 16, by + 10, 8, '#ffffff', 'right', '#040814');

      drawPixelText(ctx, 'VITAL', bx + 16, by + 26, 8, '#ffe84d', 'left', '#040814');
      drawPixelText(ctx, String(b.vital).padStart(6, '0'), bx + bw - 16, by + 26, 8, '#ffffff', 'right', '#040814');

      let nextY = by + 42;
      if (b.perfect > 0) {
        drawPixelText(ctx, 'PERFECT!', bx + 16, nextY, 8, '#3fe0ff', 'left', '#040814');
        drawPixelText(ctx, String(b.perfect).padStart(6, '0'), bx + bw - 16, nextY, 8, '#3fe0ff', 'right', '#040814');
        nextY += 16;
      }

      ctx.fillStyle = '#ffe135';
      ctx.fillRect(bx + 12, nextY - 3, bw - 24, 1);

      drawPixelText(ctx, 'BONUS', bx + 16, nextY + 3, 8.5, '#ff5c33', 'left', '#040814');
      drawPixelText(
        ctx,
        String(b.counted).padStart(6, '0'),
        bx + bw - 16,
        nextY + 3,
        8.5,
        b.done ? '#ffe135' : '#ffffff',
        'right',
        '#040814'
      );
    }
  }
}

function drawMeterBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  meter: number,
  color: string,
  rightAlign: boolean,
  frame: number
) {
  // CPS-1 metallic blue-steel super meter trough
  ctx.fillStyle = '#071038';
  ctx.fillRect(x, y, w, h);

  const ratio = Math.min(1, meter / 200);
  const fillW = w * ratio;
  const pulse = meter >= 200 && Math.floor(frame / 5) % 2 === 0;

  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (meter >= 200) {
    grad.addColorStop(0, pulse ? '#ffffff' : '#fff59d');
    grad.addColorStop(0.5, '#ffd000');
    grad.addColorStop(1, '#ff4500');
  } else if (meter >= 100) {
    grad.addColorStop(0, '#c2f7ff');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, '#103ea8');
  } else {
    grad.addColorStop(0, '#6a8ee0');
    grad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = grad;

  if (rightAlign) {
    ctx.fillRect(x + (w - fillW), y + 1, fillW, h - 2);
  } else {
    ctx.fillRect(x, y + 1, fillW, h - 2);
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w / 2, y, 1.2, h);

  const label =
    meter >= 200
      ? 'SUPER MAX [M]!'
      : meter >= 100
      ? 'SUPER LV.1 [U]'
      : `SUPER ${Math.floor(meter / 2)}%`;
  const labelColor = meter >= 200 ? '#ffe135' : meter >= 100 ? '#7fe8ff' : '#b8c8f5';
  drawPixelText(ctx, label, rightAlign ? x + w : x, y - 10, 6.5, labelColor, rightAlign ? 'right' : 'left', '#050814');
}
