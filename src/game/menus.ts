import { FIGHTERS, getFighter } from './characters';
import { drawArcadeBannerText, drawBattleScene, drawPixelText, HD_SCALE } from './hud';
import { t } from './i18n';
import { drawFighterPortrait } from './sprites';
import { getStageImage } from './stageArt';
import { drawStage, getStage, STAGES } from './stages';
import { Faction, Lang, MatchConfig, MatchState } from './types';

export const STAGE_GRID = {
  cols: 7,
  cellW: 78,
  cellH: 28,
  gapX: 6,
  gapY: 5,
  startX: 29, // (640 - (7*78 + 6*6)) / 2
  startY: 274,
} as const;

export interface CharGridLayout {
  cols: number;
  rows: number;
  cell: number;
  gap: number;
  gridW: number;
  gridH: number;
  startX: number;
  startY: number;
}

export const CHAR_RANDOM_IDX = FIGHTERS.length;

export function getCharGridLayout(count: number): CharGridLayout {
  let cols = 6;
  let cell = 42;
  let gap = 5;
  let startY = 44;
  if (count > 35) {
    cols = 8;
    cell = 31;
    gap = 3;
    startY = 38;
  } else if (count > 28) {
    cols = 7;
    cell = 35;
    gap = 3;
    startY = 37;
  } else if (count > 24) {
    cols = 7;
    cell = 36;
    gap = 4;
    startY = 44;
  }
  const rows = Math.ceil(count / cols);
  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const startX = Math.floor((640 - gridW) / 2);
  return { cols, rows, cell, gap, gridW, gridH, startX, startY };
}

export function getRandomTileRect(count: number): { x: number; y: number; w: number; h: number } {
  const { startX, startY, gridW, gridH } = getCharGridLayout(count);
  return {
    x: startX,
    y: startY + gridH + 5,
    w: gridW,
    h: 19,
  };
}

// Stylized SF2-style Realm World Map coordinates for each Bleach Faction
const REALM_COORDS: Record<Faction, { x: number; y: number; label: string; flagTop: string; flagBot: string }> = {
  'Substitute & Allies': { x: 244, y: 112, label: 'KARAKURA', flagTop: '#ff6a1a', flagBot: '#18369c' },
  'Soul Society': { x: 320, y: 74, label: 'SEIREITEI', flagTop: '#f8fafc', flagBot: '#1e3a8a' },
  'Hueco Mundo': { x: 398, y: 114, label: 'LAS NOCHES', flagTop: '#e2e8f0', flagBot: '#0f172a' },
  Wandenreich: { x: 320, y: 158, label: 'SILBERN', flagTop: '#38bdf8', flagBot: '#0c1c54' },
};

function drawFactionFlag(
  ctx: CanvasRenderingContext2D,
  faction: Faction,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const r = REALM_COORDS[faction];
  ctx.fillStyle = r.flagTop;
  ctx.fillRect(x, y, w, h / 2);
  ctx.fillStyle = r.flagBot;
  ctx.fillRect(x, y + h / 2, w, h / 2);
  // Iconic central emblem dot/diamond like SF2 country flags
  ctx.fillStyle = '#ffe135';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, h * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, w, h);
}

// === 1. BLEACH FIGHTERS ARENA TITLE / ATTRACT SCREEN ===
export function drawTitleOverlay(
  ctx: CanvasRenderingContext2D,
  demoState: MatchState,
  demoCfg: MatchConfig,
  lang: Lang,
  frame: number,
  credits = 1
) {
  // Live attract-mode Bleach battle running behind the title screen (already scaled to 1080p!)
  drawBattleScene(ctx, demoState, demoCfg, lang, true, credits);
  drawTitleTextLayer(ctx, lang, frame, credits);
}

/**
 * Renders the crisp Full-HD Title screen logo, tagline, scoreboard, and prompts
 * cleanly ON TOP of the 240p CRT attract battle so every word is razor-sharp!
 */
export function drawTitleTextLayer(
  ctx: CanvasRenderingContext2D,
  lang: Lang,
  frame: number,
  credits = 1
) {
  ctx.save();
  ctx.scale(HD_SCALE, HD_SCALE);
  ctx.imageSmoothingEnabled = true;

  // Classic arcade blue-black vignette framing the live attract demo
  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, 'rgba(5,12,44,0.88)');
  grad.addColorStop(0.32, 'rgba(6,14,48,0.34)');
  grad.addColorStop(0.68, 'rgba(6,14,48,0.44)');
  grad.addColorStop(1, 'rgba(4,9,32,0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 360);

  // Top arcade scoreboard bar
  drawPixelText(ctx, '1P', 16, 8, 8, '#ff4030', 'left', '#040814');
  drawPixelText(ctx, '000000', 42, 8, 8, '#ffffff', 'left', '#040814');
  drawPixelText(ctx, 'HI', 274, 8, 8, '#ff4030', 'left', '#040814');
  drawPixelText(ctx, '050000', 300, 8, 8, '#ffe84d', 'left', '#040814');
  drawPixelText(ctx, '2P', 536, 8, 8, '#3fe0ff', 'left', '#040814');
  drawPixelText(ctx, '000000', 624, 8, 8, '#ffffff', 'right', '#040814');

  // Fiery CPS-1 metallic diagonal speed flare behind the title logo
  ctx.save();
  const flareGrad = ctx.createLinearGradient(70, 50, 570, 145);
  flareGrad.addColorStop(0, 'rgba(255, 68, 20, 0)');
  flareGrad.addColorStop(0.25, 'rgba(255, 174, 0, 0.28)');
  flareGrad.addColorStop(0.5, 'rgba(255, 240, 110, 0.36)');
  flareGrad.addColorStop(0.75, 'rgba(235, 38, 18, 0.28)');
  flareGrad.addColorStop(1, 'rgba(255, 68, 20, 0)');
  ctx.fillStyle = flareGrad;
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(584, 42);
  ctx.lineTo(554, 128);
  ctx.lineTo(48, 138);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Iconic slanted fiery metallic logo lockup: BLEACH FIGHTERS ARENA
  drawArcadeBannerText(ctx, 'BLEACH', 320, 36, 40, '#fffce0', '#ffd500', '#e62212', 'center', true);
  drawArcadeBannerText(ctx, 'FIGHTERS ARENA', 320, 78, 27, '#fff8c4', '#ff9d00', '#c8120c', 'center', true);

  // Classic Cobalt-Blue & Gold "BIG WINS, BRIGHT LIGHTS" arcade tagline plaque!
  const plaqueX = 148;
  const plaqueY = 118;
  const plaqueW = 344;
  const plaqueH = 26;
  const pGrad = ctx.createLinearGradient(0, plaqueY, 0, plaqueY + plaqueH);
  pGrad.addColorStop(0, '#1940b8');
  pGrad.addColorStop(1, '#08185e');
  ctx.fillStyle = pGrad;
  ctx.fillRect(plaqueX, plaqueY, plaqueW, plaqueH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(plaqueX, plaqueY, plaqueW, plaqueH);
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(plaqueX + 2, plaqueY + 2, plaqueW - 4, plaqueH - 4);
  drawArcadeBannerText(
    ctx,
    'BIG WINS, BRIGHT LIGHTS',
    320,
    plaqueY + 5,
    13.5,
    '#ffffff',
    '#ffe866',
    '#ff9900',
    'center',
    true
  );

  const subtitleText =
    lang === 'fr'
      ? `BIG WINS, BRIGHT LIGHTS · ${FIGHTERS.length} COMBATTANTS · ${STAGES.length} ARÈNES`
      : `BIG WINS, BRIGHT LIGHTS · ${FIGHTERS.length} FIGHTERS · ${STAGES.length} STAGES`;
  drawPixelText(ctx, subtitleText, 320, 152, 7.2, '#e2ecff', 'center', '#05091c');

  // Flashing classic arcade INSERT COIN / PUSH 1P START prompt
  if (Math.floor(frame / 24) % 2 === 0) {
    ctx.fillStyle = 'rgba(11, 34, 120, 0.9)';
    ctx.fillRect(134, 254, 372, 30);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(134, 254, 372, 30);
    ctx.strokeStyle = '#ffe135';
    ctx.lineWidth = 1;
    ctx.strokeRect(136, 256, 368, 26);
    drawArcadeBannerText(
      ctx,
      credits > 0 ? 'PRESS START BUTTON' : 'INSERT COIN  [5 / ENTER]',
      320,
      262,
      12.5,
      '#fffce0',
      '#ffe135',
      '#ff6a00',
      'center'
    );
  }

  // Classic bottom arcade credit, controls & unofficial fan project notice
  drawPixelText(
    ctx,
    `CREDIT  ${String(credits).padStart(2, '0')}   ·   [5] INSERT COIN`,
    320,
    294,
    8,
    '#ffe866',
    'center',
    '#040814'
  );
  drawPixelText(
    ctx,
    'P1: WASD/ZQSD + C V B F G H   ·   P2: ARROWS + J K L U I O   ·   GAMEPAD',
    320,
    312,
    6.2,
    '#c8d8ff',
    'center',
    '#040814'
  );
  drawPixelText(
    ctx,
    lang === 'fr'
      ? 'PROJET DE FANS NON OFFICIEL ET NON COMMERCIAL · BLEACH © TITE KUBO / SHUEISHA / TV TOKYO / PIERROT'
      : 'UNOFFICIAL NON-COMMERCIAL FAN PROJECT · BLEACH © TITE KUBO / SHUEISHA / TV TOKYO / PIERROT',
    320,
    333,
    5.4,
    '#9bb8f5',
    'center',
    '#040814'
  );
  ctx.restore();
}

// === 2. STREET FIGHTER II WORLD-MAP STAGE SELECT ===
export function drawStageSelectCanvas(
  ctx: CanvasRenderingContext2D,
  stageIndex: number,
  lang: Lang,
  frame: number
) {
  ctx.save();
  ctx.scale(HD_SCALE, HD_SCALE);

  const stage = STAGES[stageIndex] ?? STAGES[0];
  drawStage(ctx, stage, 160 + Math.sin(frame * 0.015) * 80, frame, 0.22);

  // Classic SF2 Royal Cobalt Top Header Bar
  const topGrad = ctx.createLinearGradient(0, 0, 0, 42);
  topGrad.addColorStop(0, '#102d8e');
  topGrad.addColorStop(1, '#061347');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 640, 42);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 40, 640, 1.5);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 41.5, 640, 1.5);

  drawArcadeBannerText(
    ctx,
    `STAGE SELECT  (${stageIndex + 1}/${STAGES.length})`,
    320,
    13,
    13,
    '#fffce0',
    '#ffe135',
    '#e63312',
    'center',
    true
  );

  // Bottom SF2 Cobalt Destination Panel & 14-Map 2×7 Thumbnail Grid
  const botGrad = ctx.createLinearGradient(0, 228, 0, 360);
  botGrad.addColorStop(0, 'rgba(9,26,88,0.95)');
  botGrad.addColorStop(1, 'rgba(4,12,44,0.97)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 228, 640, 132);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 228, 640, 1.5);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 229.5, 640, 1.5);

  drawArcadeBannerText(ctx, stage.name[lang].toUpperCase(), 320, 236, 11.5, '#ffffff', '#ffe866', '#ff8800', 'center');
  drawPixelText(ctx, stage.subtitle[lang], 320, 255, 6.8, '#b8cdf8', 'center', '#040814');

  // 14 Stage thumbnails (2 rows × 7 columns) — exact STAGE_GRID coordinates preserved!
  const { cols, cellW, cellH, gapX, gapY, startX, startY } = STAGE_GRID;
  for (let i = 0; i < STAGES.length; i++) {
    const s = STAGES[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cellW + gapX);
    const y = startY + row * (cellH + gapY);
    const sel = i === stageIndex;

    const thumb = getStageImage(s.id);
    if (thumb) {
      ctx.drawImage(thumb, x, y, cellW, cellH);
    } else {
      const g = ctx.createLinearGradient(x, y, x, y + cellH);
      g.addColorStop(0, s.skyTop);
      g.addColorStop(0.65, s.skyBot);
      g.addColorStop(1, s.groundTop);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cellW, cellH);
    }

    if (!sel) {
      ctx.fillStyle = 'rgba(5,14,52,0.38)';
      ctx.fillRect(x, y, cellW, cellH);
    }
    ctx.fillStyle = 'rgba(5,12,44,0.82)';
    ctx.fillRect(x, y + cellH - 9, cellW, 9);
    const shortTitle = s.name[lang].split('—')[0].trim().slice(0, 10).toUpperCase();
    drawPixelText(ctx, shortTitle, x + cellW / 2, y + cellH - 7.5, 4.8, sel ? '#ffe135' : '#e6eeff', 'center', '');

    ctx.strokeStyle = sel ? (Math.floor(frame / 8) % 2 === 0 ? '#ffe135' : '#ffffff') : '#4d6cd6';
    ctx.lineWidth = sel ? 2 : 1;
    ctx.strokeRect(x, y, cellW, cellH);
  }

  drawPixelText(ctx, '← → ↑ ↓ SELECT   ·   R: RANDOM   ·   ENTER CONFIRM   ·   ESC BACK', 320, 344, 6.2, '#9bb4eb', 'center', '#040814');
  ctx.restore();
}

// === 3. ICONIC STREET FIGHTER II: THE WORLD WARRIOR "PLAYER SELECT" SCREEN ===
export function drawCharSelectCanvas(
  ctx: CanvasRenderingContext2D,
  p1Idx: number,
  p2Idx: number,
  activeSlot: 0 | 1,
  p1Locked: boolean,
  lang: Lang,
  frame: number,
  hardcoreCleared: string[],
  modeLabel: string,
  p2Locked = false
) {
  ctx.save();
  ctx.scale(HD_SCALE, HD_SCALE);

  // Iconic Street Fighter II Royal Cobalt Blue Arcade Backdrop!
  const bg = ctx.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, '#0f2d96');
  bg.addColorStop(0.5, '#0a1e6c');
  bg.addColorStop(1, '#040c34');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 360);

  // Subtle CPS-1 arcade latitude/longitude world-map grid lines
  ctx.strokeStyle = 'rgba(130, 180, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < 640; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 32);
    ctx.lineTo(gx, 336);
    ctx.stroke();
  }
  for (let gy = 32; gy < 336; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(640, gy);
    ctx.stroke();
  }

  const isP1Random = p1Idx === CHAR_RANDOM_IDX;
  const isP2Random = p2Idx === CHAR_RANDOM_IDX;
  const cycleIdx1 = Math.floor(frame / 6) % FIGHTERS.length;
  const cycleIdx2 = (Math.floor(frame / 6) + 11) % FIGHTERS.length;
  const f1 = isP1Random ? FIGHTERS[cycleIdx1] : FIGHTERS[p1Idx] ?? FIGHTERS[0];
  const f2 = isP2Random ? FIGHTERS[cycleIdx2] : FIGHTERS[p2Idx] ?? FIGHTERS[7];

  // Stylized Realm World Map background behind center grid (glowing SF2 map pins & flight arc!)
  const p1Realm = REALM_COORDS[f1.faction];
  const p2Realm = REALM_COORDS[f2.faction];
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#3b82f6';
  // Decorative realm continents across the blue ocean backdrop
  ctx.beginPath();
  ctx.ellipse(244, 118, 52, 26, -0.15, 0, Math.PI * 2);
  ctx.ellipse(320, 82, 62, 22, 0.08, 0, Math.PI * 2);
  ctx.ellipse(398, 120, 54, 28, 0.2, 0, Math.PI * 2);
  ctx.ellipse(320, 178, 70, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Animated dotted flight line connecting P1 realm to P2 realm
  ctx.save();
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -(frame * 0.4);
  ctx.beginPath();
  ctx.moveTo(p1Realm.x, p1Realm.y);
  ctx.quadraticCurveTo(320, 48, p2Realm.x, p2Realm.y);
  ctx.stroke();
  ctx.restore();

  // Top Arcade Header Strip
  ctx.fillStyle = '#050d34';
  ctx.fillRect(0, 0, 640, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 30, 640, 1.5);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 31.5, 640, 1.5);

  drawPixelText(ctx, modeLabel, 12, 10, 7, '#99c2ff', 'left', '#030612');
  drawArcadeBannerText(ctx, 'PLAYER SELECT', 320, 8, 13, '#fffce0', '#ffe135', '#e63312', 'center', true);
  drawPixelText(
    ctx,
    activeSlot === 0 ? t(lang, 'selectP1') : t(lang, 'selectP2'),
    628,
    10,
    7,
    activeSlot === 0 ? '#5ce1ff' : '#ff6b6b',
    'right',
    '#030612'
  );

  // Left & Right Street Fighter II Full-HD Anime Fighter Spotlights (or Mystery Random Roulette Card!)
  if (isP1Random) {
    drawRandomCardPreview(ctx, f1, 12, 38, false, '#38bdf8', '1P', lang, frame);
  } else {
    drawFighterCardPreview(ctx, f1, 12, 38, false, '#38bdf8', '1P', p1Locked, lang, hardcoreCleared.includes(f1.id));
  }
  if (isP2Random) {
    drawRandomCardPreview(ctx, f2, 464, 38, true, '#ef4444', '2P', lang, frame);
  } else {
    drawFighterCardPreview(ctx, f2, 464, 38, true, '#ef4444', '2P', p2Locked, lang, hardcoreCleared.includes(f2.id));
  }

  // Center Responsive SF2 Beveled Portrait Grid (shared layout with click hit-testing & keyboard nav!)
  const { cols, cell, gap, gridW, gridH, startX, startY } = getCharGridLayout(FIGHTERS.length);
  const randRect = getRandomTileRect(FIGHTERS.length);
  const plateH = cell <= 34 ? 8 : 9;
  const nameFontSize = cell <= 34 ? 4.1 : cell <= 38 ? 4.4 : 4.8;

  // Classic metallic cobalt backing frame behind the character grid + ? RANDOM bar
  ctx.fillStyle = 'rgba(4, 10, 40, 0.72)';
  ctx.fillRect(startX - 5, startY - 4, gridW + 10, gridH + randRect.h + 13);
  ctx.strokeStyle = '#6088ff';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(startX - 5, startY - 4, gridW + 10, gridH + randRect.h + 13);

  for (let i = 0; i < FIGHTERS.length; i++) {
    const f = FIGHTERS[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cell + gap);
    const y = startY + row * (cell + gap);

    drawFighterPortrait(ctx, f, x, y, cell, false);

    // Subtle crisp SF2 name plate at bottom of tile
    ctx.fillStyle = 'rgba(5, 11, 38, 0.84)';
    ctx.fillRect(x, y + cell - plateH, cell, plateH);
    drawPixelText(
      ctx,
      f.shortName.slice(0, 7).toUpperCase(),
      x + cell / 2,
      y + cell - plateH + 1.2,
      nameFontSize,
      '#ffffff',
      'center',
      ''
    );

    if (hardcoreCleared.includes(f.id)) {
      ctx.fillStyle = '#ffe135';
      ctx.fillRect(x + cell - 7, y + 2, 5, 5);
    }

    const isP1 = i === p1Idx;
    const isP2 = i === p2Idx;
    if (isP1) {
      const blink = Math.floor(frame / 8) % 2 === 0 || p1Locked;
      ctx.strokeStyle = blink ? '#38bdf8' : '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x - 1.5, y - 1.5, cell + 3, cell + 3);
      ctx.fillStyle = '#0c30a8';
      ctx.fillRect(x, y, 15, 9);
      drawPixelText(ctx, '1P', x + 2, y + 1.5, 5.2, '#ffe135', 'left', '#030612');
    }
    if (isP2) {
      const blink = Math.floor(frame / 8) % 2 === 0 || p2Locked;
      ctx.strokeStyle = blink ? '#ff3b30' : '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      ctx.fillStyle = '#a81313';
      ctx.fillRect(x + cell - 15, y, 15, 9);
      drawPixelText(ctx, '2P', x + cell - 2, y + 1.5, 5.2, '#ffe135', 'right', '#030612');
    }
    if (!isP1 && !isP2) {
      ctx.strokeStyle = '#6f8ce8';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cell, cell);
    }
  }

  // Dedicated Arcade "? RANDOMIZE" Selector Tile directly below the 7x5 grid
  const randSelected = isP1Random || isP2Random;
  const rGrad = ctx.createLinearGradient(randRect.x, randRect.y, randRect.x + randRect.w, randRect.y);
  if (randSelected) {
    rGrad.addColorStop(0, '#1e3fa8');
    rGrad.addColorStop(0.5, '#593300');
    rGrad.addColorStop(1, '#1e3fa8');
  } else {
    rGrad.addColorStop(0, '#0a1c66');
    rGrad.addColorStop(0.5, '#132d8f');
    rGrad.addColorStop(1, '#0a1c66');
  }
  ctx.fillStyle = rGrad;
  ctx.fillRect(randRect.x, randRect.y, randRect.w, randRect.h);

  // Pulsing gold "?" emblem box on left of tile
  const pulse = 0.72 + Math.sin(frame * 0.14) * 0.28;
  ctx.fillStyle = `rgba(255, 225, 53, ${randSelected ? 0.95 : 0.22 * pulse + 0.12})`;
  ctx.fillRect(randRect.x + 2, randRect.y + 2, 18, randRect.h - 4);
  drawPixelText(
    ctx,
    '?',
    randRect.x + 11,
    randRect.y + 4.5,
    9,
    randSelected ? '#08123b' : '#ffe135',
    'center',
    randSelected ? '' : '#030612'
  );

  drawArcadeBannerText(
    ctx,
    `?  ${t(lang, 'randomFighter')}  [R]`,
    randRect.x + randRect.w / 2 + 6,
    randRect.y + 4.5,
    7.6,
    '#fffce0',
    '#ffe135',
    '#ff7a00',
    'center',
    true
  );

  if (isP1Random) {
    const blink = Math.floor(frame / 8) % 2 === 0;
    ctx.strokeStyle = blink ? '#38bdf8' : '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(randRect.x - 1.5, randRect.y - 1.5, randRect.w + 3, randRect.h + 3);
    ctx.fillStyle = '#0c30a8';
    ctx.fillRect(randRect.x, randRect.y, 15, 9);
    drawPixelText(ctx, '1P', randRect.x + 2, randRect.y + 1.5, 5.2, '#ffe135', 'left', '#030612');
  }
  if (isP2Random) {
    const blink = Math.floor(frame / 8) % 2 === 0;
    ctx.strokeStyle = blink ? '#ff3b30' : '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(randRect.x + 1, randRect.y + 1, randRect.w - 2, randRect.h - 2);
    ctx.fillStyle = '#a81313';
    ctx.fillRect(randRect.x + randRect.w - 15, randRect.y, 15, 9);
    drawPixelText(ctx, '2P', randRect.x + randRect.w - 2, randRect.y + 1.5, 5.2, '#ffe135', 'right', '#030612');
  }
  if (!randSelected) {
    ctx.strokeStyle = '#ffe135';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(randRect.x, randRect.y, randRect.w, randRect.h);
  }

  // Realm matchup banner cleanly positioned under the ? RANDOM bar (leaves room for bottom action buttons!)
  const mapBarY = randRect.y + randRect.h + 5;
  ctx.fillStyle = 'rgba(5, 13, 50, 0.88)';
  ctx.fillRect(startX - 5, mapBarY, gridW + 10, 34);
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(startX - 5, mapBarY, gridW + 10, 34);

  drawFactionFlag(ctx, f1.faction, startX + 2, mapBarY + 5, 20, 12);
  drawPixelText(
    ctx,
    isP1Random ? '???' : REALM_COORDS[f1.faction].label,
    startX + 26,
    mapBarY + 7.5,
    5.8,
    '#ffffff',
    'left',
    '#030612'
  );
  drawArcadeBannerText(ctx, 'VS', 320, mapBarY + 5.5, 10, '#fffce0', '#ffe135', '#e62212', 'center', true);
  drawFactionFlag(ctx, f2.faction, startX + gridW - 22, mapBarY + 5, 20, 12);
  drawPixelText(
    ctx,
    isP2Random ? '???' : REALM_COORDS[f2.faction].label,
    startX + gridW - 26,
    mapBarY + 7.5,
    5.8,
    '#ffffff',
    'right',
    '#030612'
  );
  drawPixelText(
    ctx,
    `${isP1Random ? 'RANDOM' : f1.shortName.toUpperCase()}  VS  ${isP2Random ? 'RANDOM' : f2.shortName.toUpperCase()}`,
    320,
    mapBarY + 22,
    6.2,
    '#ffe866',
    'center',
    '#030612'
  );

  // Bottom Controls Prompt Bar
  ctx.fillStyle = '#050d34';
  ctx.fillRect(0, 336, 640, 24);
  ctx.fillStyle = '#5373d8';
  ctx.fillRect(0, 336, 640, 1);
  drawPixelText(
    ctx,
    'ARROWS / WASD: MOVE · ENTER / CLICK: PICK · R: RANDOMIZE · ESC: BACK',
    320,
    344,
    6.2,
    '#b8cdf8',
    'center',
    '#030612'
  );
  ctx.restore();
}

function drawRandomCardPreview(
  ctx: CanvasRenderingContext2D,
  previewFighter: (typeof FIGHTERS)[number],
  x: number,
  y: number,
  flip: boolean,
  borderCol: string,
  playerTag: '1P' | '2P',
  lang: Lang,
  frame: number
) {
  const w = 164;
  const h = 288;

  const cardGrad = ctx.createLinearGradient(0, y, 0, y + h);
  cardGrad.addColorStop(0, 'rgba(13, 36, 118, 0.94)');
  cardGrad.addColorStop(1, 'rgba(5, 13, 48, 0.96)');
  ctx.fillStyle = cardGrad;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

  // Top Player Tag
  ctx.fillStyle = playerTag === '1P' ? '#1240c4' : '#b81a1a';
  ctx.fillRect(x + 4, y + 4, w - 8, 16);
  drawPixelText(ctx, playerTag, x + 10, y + 8, 7.5, '#ffe135', 'left', '#030612');
  drawPixelText(ctx, 'RANDOM', x + w - 10, y + 8, 6.2, '#ffffff', 'right', '#030612');

  // Cycling blurred/dimmed fighter portrait with glowing golden "?" emblem overlay
  ctx.save();
  ctx.globalAlpha = 0.32;
  drawFighterPortrait(ctx, previewFighter, x + 22, y + 24, 120, flip);
  ctx.restore();
  ctx.fillStyle = 'rgba(6, 14, 52, 0.56)';
  ctx.fillRect(x + 22, y + 24, 120, 120);
  const qScale = 1 + Math.sin(frame * 0.16) * 0.08;
  ctx.save();
  ctx.translate(x + 82, y + 84);
  ctx.scale(qScale, qScale);
  drawArcadeBannerText(ctx, '?', 0, -28, 52, '#fffce0', '#ffe135', '#ff6600', 'center', true);
  ctx.restore();
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x + 22, y + 24, 120, 120);

  drawArcadeBannerText(ctx, '???', x + w / 2, y + 149, 11, '#fffce0', '#ffe135', '#ff6600', 'center', true);
  drawPixelText(ctx, t(lang, 'randomFighter'), x + w / 2, y + 165, 5.8, '#d4e2ff', 'center', '#030612');
  drawPixelText(ctx, `${FIGHTERS.length} FIGHTERS`, x + w / 2, y + 176, 5.5, '#7fd8ff', 'center', '#030612');

  // Animated roulette stat bars
  const stats = [
    { label: t(lang, 'life'), col: '#ffe135', phase: 0 },
    { label: t(lang, 'speed'), col: '#38bdf8', phase: 2.1 },
    { label: t(lang, 'power'), col: '#ff4d2e', phase: 4.2 },
  ];
  stats.forEach((st, idx) => {
    const sy = y + 191 + idx * 15;
    const wave = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.15 + st.phase));
    drawPixelText(ctx, st.label, x + 9, sy + 1, 5.6, '#b8cdf8', 'left', '#030612');
    ctx.fillStyle = '#040924';
    ctx.fillRect(x + 58, sy, 96, 8);
    ctx.fillStyle = st.col;
    ctx.fillRect(x + 58, sy + 1, Math.round(wave * 96), 6);
    ctx.strokeStyle = '#6088ff';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 58, sy, 96, 8);
  });

  drawPixelText(ctx, '[ENTER] ROLL & LOCK', x + w / 2, y + 243, 5.8, '#ffe135', 'center', '#030612');
  drawPixelText(ctx, '[R] QUICK SPIN', x + w / 2, y + 258, 5.4, '#8ce8ff', 'center', '#030612');
}

function drawFighterCardPreview(
  ctx: CanvasRenderingContext2D,
  f: (typeof FIGHTERS)[number],
  x: number,
  y: number,
  flip: boolean,
  borderCol: string,
  playerTag: '1P' | '2P',
  locked: boolean,
  lang: Lang,
  cleared: boolean
) {
  const w = 164;
  const h = 288;

  // Classic SF2 Royal Cobalt Beveled Side Panel
  const cardGrad = ctx.createLinearGradient(0, y, 0, y + h);
  cardGrad.addColorStop(0, 'rgba(13, 36, 118, 0.94)');
  cardGrad.addColorStop(1, 'rgba(5, 13, 48, 0.96)');
  ctx.fillStyle = cardGrad;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = locked ? '#ffe135' : '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = locked ? '#ff6a00' : borderCol;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

  // Top Player Tag + Realm Flag Strip
  ctx.fillStyle = playerTag === '1P' ? '#1240c4' : '#b81a1a';
  ctx.fillRect(x + 4, y + 4, w - 8, 16);
  drawPixelText(ctx, playerTag, x + 10, y + 8, 7.5, '#ffe135', 'left', '#030612');
  drawFactionFlag(ctx, f.faction, x + w - 26, y + 6, 18, 12);

  // Crisp High-Res Anime Fighter Portrait
  drawFighterPortrait(ctx, f, x + 22, y + 24, 120, flip);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 22, y + 24, 120, 120);

  drawArcadeBannerText(ctx, f.shortName.toUpperCase(), x + w / 2, y + 149, 11, '#fffce0', '#ffe135', '#ff6600', 'center', true);
  drawPixelText(ctx, f.title[lang].slice(0, 21), x + w / 2, y + 165, 5.8, '#d4e2ff', 'center', '#030612');
  drawPixelText(ctx, f.faction.toUpperCase(), x + w / 2, y + 176, 5.5, '#7fd8ff', 'center', '#030612');

  // Stat bars (Life / Speed / Power)
  const stats = [
    { label: t(lang, 'life'), val: f.stats.life, col: '#ffe135' },
    { label: t(lang, 'speed'), val: f.stats.speed, col: '#38bdf8' },
    { label: t(lang, 'power'), val: f.stats.power, col: '#ff4d2e' },
  ];
  stats.forEach((st, idx) => {
    const sy = y + 191 + idx * 15;
    drawPixelText(ctx, st.label, x + 9, sy + 1, 5.6, '#b8cdf8', 'left', '#030612');
    ctx.fillStyle = '#040924';
    ctx.fillRect(x + 58, sy, 96, 8);
    ctx.fillStyle = st.col;
    ctx.fillRect(x + 58, sy + 1, Math.round((st.val / 10) * 96), 6);
    ctx.strokeStyle = '#6088ff';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 58, sy, 96, 8);
  });

  // Ultimate previews
  drawPixelText(ctx, '[U] ' + f.moves.ultimate1.name.slice(0, 19), x + 8, y + 240, 5.4, '#8ce8ff', 'left', '#030612');
  drawPixelText(ctx, '[M] ' + f.moves.ultimate2.name.slice(0, 19), x + 8, y + 253, 5.4, '#ffe135', 'left', '#030612');

  if (locked) {
    drawArcadeBannerText(ctx, 'READY!', x + w / 2, y + 269, 9, '#ffffff', '#4ade80', '#15803d', 'center');
  } else if (cleared) {
    drawPixelText(ctx, '★ HARDCORE CLEAR', x + w / 2, y + 271, 5.8, '#ffe135', 'center', '#030612');
  }
}

// === 4. ICONIC 1991 STREET FIGHTER II PRE-MATCH "VS" + WORLD MAP AIRPLANE FLIGHT ===
const STAGE_MAP_PINS: Record<string, { x: number; y: number; region: string }> = {
  karakura: { x: 148, y: 174, region: 'KARAKURA, JAPAN' },
  'fake-karakura': { x: 186, y: 204, region: 'FAKE KARAKURA' },
  'urahara-shop': { x: 122, y: 214, region: 'URAHARA SHOTEN' },
  seireitei: { x: 308, y: 112, region: 'SEIREITEI' },
  sokyoku: { x: 348, y: 92, region: 'SOKYOKU HILL' },
  rukongai: { x: 266, y: 132, region: 'RUKONGAI DISTRICT' },
  muken: { x: 326, y: 156, region: 'MUKEN ABYSS' },
  dangai: { x: 234, y: 162, region: 'THE DANGAI' },
  'inner-world': { x: 188, y: 124, region: 'INNER WORLD' },
  'hueco-mundo': { x: 486, y: 186, region: 'HUECO MUNDO' },
  'las-noches': { x: 526, y: 146, region: 'LAS NOCHES DOME' },
  silbern: { x: 432, y: 236, region: 'SILBERN CITADEL' },
  wahrwelt: { x: 470, y: 102, region: 'WAHRWELT' },
  'soul-king-palace': { x: 392, y: 74, region: 'ROYAL PALACE' },
};

function drawWorldMapPlaneScreen(
  ctx: CanvasRenderingContext2D,
  cfg: MatchConfig,
  lang: Lang,
  flightElapsed: number,
  flightTotal: number
) {
  const f1 = getFighter(cfg.p1Id);
  const f2 = getFighter(cfg.p2Id);
  const stage = getStage(cfg.stageId);

  // Classic Street Fighter II ocean-blue arcade world map backdrop
  ctx.fillStyle = '#0e349e';
  ctx.fillRect(0, 0, 640, 360);

  // Chunky latitude / longitude CRT map grid
  ctx.strokeStyle = 'rgba(120, 185, 255, 0.2)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < 640; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 36);
    ctx.lineTo(gx, 304);
    ctx.stroke();
  }
  for (let gy = 36; gy < 304; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(640, gy);
    ctx.stroke();
  }

  // Classic 16-bit emerald/olive map continents with dark drop-shadow coastlines
  const drawContinent = (pts: Array<[number, number]>) => {
    ctx.fillStyle = '#071a5c';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 4, py + 4) : ctx.lineTo(px + 4, py + 4)));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2fa85a';
    ctx.strokeStyle = '#9cf5a4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // World of the Living (West)
  drawContinent([
    [76, 128], [164, 108], [218, 146], [214, 218], [156, 252], [92, 234], [64, 178],
  ]);
  // Soul Society & Royal Realm (Center-North)
  drawContinent([
    [244, 72], [354, 58], [428, 86], [404, 152], [336, 178], [254, 154],
  ]);
  // Hueco Mundo Desert Wastes (East)
  drawContinent([
    [454, 114], [556, 110], [586, 168], [546, 218], [462, 204], [442, 156],
  ]);
  // Wandenreich Shadow Empire (South-East)
  drawContinent([
    [372, 212], [466, 206], [492, 254], [430, 274], [362, 252],
  ]);

  // Draw all 4 Realm flags & blinking destination pin
  const originFactionPin =
    f1.faction === 'Substitute & Allies'
      ? STAGE_MAP_PINS.karakura
      : f1.faction === 'Soul Society'
      ? STAGE_MAP_PINS.seireitei
      : f1.faction === 'Hueco Mundo'
      ? STAGE_MAP_PINS['las-noches']
      : STAGE_MAP_PINS.silbern;
  const destPin = STAGE_MAP_PINS[stage.id] ?? STAGE_MAP_PINS.seireitei;
  const startX =
    Math.hypot(originFactionPin.x - destPin.x, originFactionPin.y - destPin.y) < 40
      ? 148
      : originFactionPin.x;
  const startY =
    Math.hypot(originFactionPin.x - destPin.x, originFactionPin.y - destPin.y) < 40
      ? 222
      : originFactionPin.y;

  // Flags on map landmarks
  drawFactionFlag(ctx, 'Substitute & Allies', 110, 146, 22, 14);
  drawFactionFlag(ctx, 'Soul Society', 284, 84, 22, 14);
  drawFactionFlag(ctx, 'Hueco Mundo', 514, 122, 22, 14);
  drawFactionFlag(ctx, 'Wandenreich', 418, 246, 22, 14);

  // Animated progress t along flight path (0 -> 1)
  const tProg = Math.min(1, flightElapsed / Math.max(1, flightTotal - 16));
  const ctrlX = (startX + destPin.x) * 0.5;
  const ctrlY = Math.min(startY, destPin.y) - 48;

  // Classic SF2 red-white dotted flight trail behind the plane!
  const steps = 22;
  for (let i = 0; i <= Math.floor(steps * tProg); i++) {
    const u = i / steps;
    const inv = 1 - u;
    const px = inv * inv * startX + 2 * inv * u * ctrlX + u * u * destPin.x;
    const py = inv * inv * startY + 2 * inv * u * ctrlY + u * u * destPin.y;
    ctx.fillStyle = i % 2 === 0 ? '#ffe135' : '#ff3b1f';
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  // Destination blinking target crosshair
  const blink = Math.floor(flightElapsed / 5) % 2 === 0;
  ctx.strokeStyle = blink ? '#ffe135' : '#ff2e1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(destPin.x, destPin.y, blink ? 11 : 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff2e1f';
  ctx.fillRect(destPin.x - 3, destPin.y - 3, 6, 6);

  // Classic 16-bit Pixel Jet Airplane flying along the Bezier arc!
  const inv = 1 - tProg;
  const planeX = inv * inv * startX + 2 * inv * tProg * ctrlX + tProg * tProg * destPin.x;
  const planeY = inv * inv * startY + 2 * inv * tProg * ctrlY + tProg * tProg * destPin.y;
  const dx = 2 * inv * (ctrlX - startX) + 2 * tProg * (destPin.x - ctrlX);
  const dy = 2 * inv * (ctrlY - startY) + 2 * tProg * (destPin.y - ctrlY);
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(planeX, planeY);
  ctx.rotate(angle);
  // Drop shadow on map below plane
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(-10, 18);
  ctx.lineTo(-5, 10);
  ctx.lineTo(-10, 2);
  ctx.closePath();
  ctx.fill();
  // Crisp white/red 1991 SF2 jumbo jet silhouette
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#071033';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(3, -3);
  ctx.lineTo(-4, -14);
  ctx.lineTo(-8, -13);
  ctx.lineTo(-4, -3);
  ctx.lineTo(-12, -2);
  ctx.lineTo(-15, -7);
  ctx.lineTo(-17, -6);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-17, 6);
  ctx.lineTo(-15, 7);
  ctx.lineTo(-12, 2);
  ctx.lineTo(-4, 3);
  ctx.lineTo(-8, 13);
  ctx.lineTo(-4, 14);
  ctx.lineTo(3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Red fuselage stripe
  ctx.fillStyle = '#e62212';
  ctx.fillRect(-10, -1, 18, 2);
  ctx.restore();

  // Top Header Bar
  ctx.fillStyle = '#050c30';
  ctx.fillRect(0, 0, 640, 36);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 35, 640, 2);
  drawArcadeBannerText(
    ctx,
    `${f1.shortName.toUpperCase()}  VS  ${f2.shortName.toUpperCase()}`,
    320,
    10,
    11.5,
    '#fffce0',
    '#ffe135',
    '#e62212',
    'center',
    true
  );

  // Bottom SF2 Destination Country / Stage Plate
  ctx.fillStyle = '#050c30';
  ctx.fillRect(0, 294, 640, 66);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 294, 640, 1.5);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 296, 640, 1.5);

  drawPixelText(ctx, destPin.region, 320, 304, 7.5, '#7fd8ff', 'center', '#030612');
  drawArcadeBannerText(
    ctx,
    stage.name[lang].toUpperCase(),
    320,
    319,
    12.5,
    '#fffce0',
    '#ffe135',
    '#ff5500',
    'center',
    true
  );
  drawPixelText(ctx, 'PRESS ENTER TO SKIP', 628, 344, 5.5, '#9bb4eb', 'right', '#030612');
}

export function drawVsScreenCanvas(
  ctx: CanvasRenderingContext2D,
  cfg: MatchConfig,
  lang: Lang,
  elapsed: number,
  totalFrames: number
) {
  ctx.save();
  ctx.scale(HD_SCALE, HD_SCALE);

  const vsPhaseEnd = 74;
  if (elapsed >= vsPhaseEnd) {
    drawWorldMapPlaneScreen(ctx, cfg, lang, elapsed - vsPhaseEnd, totalFrames - vsPhaseEnd);
    ctx.restore();
    return;
  }

  const f1 = getFighter(cfg.p1Id);
  const f2 = getFighter(cfg.p2Id);
  const stage = getStage(cfg.stageId);

  // Iconic Street Fighter II Deep Cobalt Royal Blue + Horizontal Arcade Speed Bands
  const bg = ctx.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, '#07144a');
  bg.addColorStop(0.5, '#1236a8');
  bg.addColorStop(1, '#050e36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 360);

  // Dramatic racing speed-lines across the VS backdrop
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 14; i++) {
    const sy = 20 + i * 24;
    const sw = 80 + (i % 4) * 55;
    const sx = ((elapsed * (16 + (i % 3) * 7) + i * 110) % 780) - 100;
    ctx.fillRect(sx, sy, sw, 2.5);
  }

  // Smooth slide-in easing (first 16 frames)
  const slideT = Math.min(1, elapsed / 16);
  const ease = 1 - Math.pow(1 - slideT, 3);

  const portSize = 166;
  const leftX = -180 + ease * 212; // settles at x = 32
  const rightX = 640 + 180 - ease * 212 - portSize; // settles at x = 442
  const portY = 74;

  // Stage Header Banner
  ctx.fillStyle = '#050c30';
  ctx.fillRect(0, 0, 640, 40);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 39, 640, 2);
  const topTitle =
    cfg.mode === 'arcade'
      ? `ARCADE STAGE ${(cfg.arcadeStageIndex ?? 0) + 1} / ${cfg.arcadeOpponents?.length ?? 6}`
      : cfg.mode === 'vsLocal'
      ? 'VERSUS MATCH · 1P VS 2P'
      : 'VERSUS BATTLE';
  drawArcadeBannerText(ctx, topTitle, 320, 12, 12, '#fffce0', '#ffe135', '#e63312', 'center', true);

  // Left Fighter (1P)
  ctx.fillStyle = '#06113e';
  ctx.fillRect(leftX - 4, portY - 4, portSize + 8, portSize + 8);
  drawFighterPortrait(ctx, f1, leftX, portY, portSize, false);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(leftX, portY, portSize, portSize);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(leftX - 3, portY - 3, portSize + 6, portSize + 6);
  drawFactionFlag(ctx, f1.faction, leftX, portY + portSize + 10, 24, 15);
  drawArcadeBannerText(ctx, f1.shortName.toUpperCase(), leftX + 30, portY + portSize + 11, 13, '#ffffff', '#ffe866', '#ff8800', 'left', true);
  drawPixelText(ctx, f1.title[lang], leftX, portY + portSize + 30, 6.5, '#b8cdf8', 'left', '#030612');

  // Right Fighter (2P / CPU)
  ctx.fillStyle = '#06113e';
  ctx.fillRect(rightX - 4, portY - 4, portSize + 8, portSize + 8);
  drawFighterPortrait(ctx, f2, rightX, portY, portSize, true);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(rightX, portY, portSize, portSize);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(rightX - 3, portY - 3, portSize + 6, portSize + 6);
  drawFactionFlag(ctx, f2.faction, rightX + portSize - 24, portY + portSize + 10, 24, 15);
  drawArcadeBannerText(ctx, f2.shortName.toUpperCase(), rightX + portSize - 30, portY + portSize + 11, 13, '#ffffff', '#ffe866', '#ff8800', 'right', true);
  drawPixelText(ctx, f2.title[lang], rightX + portSize, portY + portSize + 30, 6.5, '#b8cdf8', 'right', '#030612');

  // Colossal Street Fighter II Beveled Gold-Red "VS" Slam Emblem in Center!
  const vsScale = elapsed < 12 ? 1.75 - (elapsed / 12) * 0.75 : 1 + Math.sin(elapsed * 0.25) * 0.04;
  ctx.save();
  ctx.translate(320, 156);
  ctx.scale(vsScale, vsScale);
  ctx.fillStyle = 'rgba(255, 225, 53, 0.26)';
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  drawArcadeBannerText(ctx, 'VS', 0, -24, 42, '#fffce0', '#ffd500', '#e61c0e', 'center', true);
  ctx.restore();

  // Bottom Stage Destination Strip
  ctx.fillStyle = '#050c30';
  ctx.fillRect(0, 304, 640, 56);
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 304, 640, 2);
  drawPixelText(ctx, 'NEXT DESTINATION', 320, 312, 6.5, '#8cb4ff', 'center', '#030612');
  drawArcadeBannerText(ctx, stage.name[lang].toUpperCase(), 320, 324, 10.5, '#ffffff', '#ffe866', '#ff8800', 'center');

  // Subtle countdown progress line & skip prompt
  const remainRatio = Math.max(0, 1 - elapsed / Math.max(1, totalFrames));
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 357, 640 * remainRatio, 3);
  drawPixelText(ctx, 'PRESS ENTER TO FIGHT NOW', 628, 344, 5.5, '#9bb4eb', 'right', '#030612');

  ctx.restore();
}
