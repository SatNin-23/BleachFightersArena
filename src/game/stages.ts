import { getStageImage, STAGE_IMAGE_URLS } from './stageArt';
import { drawStageNpcs } from './stageNpcs';
import { StageDef } from './types';

export const STAGES: StageDef[] = [
  {
    id: 'karakura',
    name: { en: 'Karakura Town', fr: 'Ville de Karakura' },
    subtitle: { en: 'Sunset Overpass · World of the Living', fr: 'Pont au crépuscule · Monde des Vivants' },
    imageUrl: STAGE_IMAGE_URLS['karakura'],
    skyTop: '#1c1033',
    skyMid: '#7c2d54',
    skyBot: '#f59e42',
    groundTop: '#3c3a4d',
    groundBot: '#1d1c29',
    accent: '#ff8a3d',
    particleType: 'motes',
    particleColor: '#ffd27d',
    theme: 'karakura',
  },
  {
    id: 'seireitei',
    name: { en: 'Soul Society — Seireitei', fr: 'Soul Society — Seireitei' },
    subtitle: { en: '6th Division Courtyard · Cherry Blossoms', fr: 'Cour de la 6e Division · Cerisiers' },
    imageUrl: STAGE_IMAGE_URLS['seireitei'],
    skyTop: '#1a2a5e',
    skyMid: '#4c73b8',
    skyBot: '#c6dff7',
    groundTop: '#d6d1c4',
    groundBot: '#8b8375',
    accent: '#ff94c8',
    particleType: 'sakura',
    particleColor: '#ffb3d9',
    theme: 'seireitei',
  },
  {
    id: 'sokyoku',
    name: { en: 'Sokyoku Hill', fr: 'Colline du Sokyoku' },
    subtitle: { en: 'Execution Scaffold · Twilight Seireitei', fr: 'Échafaud · Crépuscule du Seireitei' },
    imageUrl: STAGE_IMAGE_URLS['sokyoku'],
    skyTop: '#240b1f',
    skyMid: '#8a1e2c',
    skyBot: '#f5842c',
    groundTop: '#7d6352',
    groundBot: '#3b2b24',
    accent: '#ff5c33',
    particleType: 'embers',
    particleColor: '#ffaa44',
    theme: 'sokyoku',
  },
  {
    id: 'hueco-mundo',
    name: { en: 'Hueco Mundo — Desert', fr: 'Hueco Mundo — Désert' },
    subtitle: { en: 'White Quartz Sands · Eternal Crescent', fr: 'Sables de quartz blanc · Croissant éternel' },
    imageUrl: STAGE_IMAGE_URLS['hueco-mundo'],
    skyTop: '#04050c',
    skyMid: '#0c1226',
    skyBot: '#1d2d4d',
    groundTop: '#dce6f2',
    groundBot: '#94a7bf',
    accent: '#60c5ff',
    particleType: 'sand',
    particleColor: '#e2effa',
    theme: 'huecoMundo',
  },
  {
    id: 'las-noches',
    name: { en: 'Las Noches — Dome Rooftop', fr: 'Las Noches — Toit du Dôme' },
    subtitle: { en: 'Above the Artificial Sky · Espada Citadel', fr: 'Au-dessus du ciel artificiel · Citadelle Espada' },
    imageUrl: STAGE_IMAGE_URLS['las-noches'],
    skyTop: '#050712',
    skyMid: '#0d1933',
    skyBot: '#21426b',
    groundTop: '#e8eef5',
    groundBot: '#9fb0c7',
    accent: '#38e8b0',
    particleType: 'reiatsu',
    particleColor: '#56f5c4',
    theme: 'lasNoches',
  },
  {
    id: 'fake-karakura',
    name: { en: 'Fake Karakura Town', fr: 'Fausse Karakura' },
    subtitle: { en: 'Four Pillars Battlefield · Winter War', fr: 'Champ de bataille des Quatre Piliers' },
    imageUrl: STAGE_IMAGE_URLS['fake-karakura'],
    skyTop: '#160d1c',
    skyMid: '#4f1f30',
    skyBot: '#b84a2a',
    groundTop: '#4a4a57',
    groundBot: '#24242e',
    accent: '#ff6633',
    particleType: 'embers',
    particleColor: '#ff7744',
    theme: 'fakeKarakura',
  },
  {
    id: 'dangai',
    name: { en: 'Dangai — Precipice World', fr: 'Dangai — Monde de Précipice' },
    subtitle: { en: 'Interdimensional Passage · Koryu Currents', fr: 'Passage interdimensionnel · Courants Koryu' },
    imageUrl: STAGE_IMAGE_URLS['dangai'],
    skyTop: '#241809',
    skyMid: '#634314',
    skyBot: '#b88228',
    groundTop: '#8f6b35',
    groundBot: '#473317',
    accent: '#ffd24c',
    particleType: 'sparks',
    particleColor: '#ffe07d',
    theme: 'dangai',
  },
  {
    id: 'wahrwelt',
    name: { en: 'Royal Palace — Wahrwelt', fr: 'Palais Royal — Wahrwelt' },
    subtitle: { en: 'Wandenreich Citadel · Soul King Realm', fr: 'Citadelle du Wandenreich · Palais du Roi' },
    imageUrl: STAGE_IMAGE_URLS['wahrwelt'],
    skyTop: '#0e1938',
    skyMid: '#264d8f',
    skyBot: '#a8d5ff',
    groundTop: '#f0f5fc',
    groundBot: '#9fb5d4',
    accent: '#48c8ff',
    particleType: 'reiatsu',
    particleColor: '#9be7ff',
    theme: 'wahrwelt',
  },
  {
    id: 'urahara-shop',
    name: { en: "Urahara's Underground Arena", fr: 'Arène souterraine d’Urahara' },
    subtitle: { en: 'Secret Training Cavern · Karakura', fr: 'Caverne d’entraînement secrète' },
    imageUrl: STAGE_IMAGE_URLS['urahara-shop'],
    skyTop: '#140f17',
    skyMid: '#2e2124',
    skyBot: '#593e33',
    groundTop: '#856b54',
    groundBot: '#423326',
    accent: '#ffaa44',
    particleType: 'motes',
    particleColor: '#ffc875',
    theme: 'uraharaShop',
  },
  {
    id: 'muken',
    name: { en: 'Muken — Infinite Prison', fr: 'Muken — Prison Infinie' },
    subtitle: { en: 'Lowest Level of Central Great Underground Prison', fr: 'Niveau le plus profond de la prison centrale' },
    imageUrl: STAGE_IMAGE_URLS['muken'],
    skyTop: '#040308',
    skyMid: '#0b0817',
    skyBot: '#18102e',
    groundTop: '#1d1633',
    groundBot: '#090612',
    accent: '#a855f7',
    particleType: 'reiatsu',
    particleColor: '#b97aff',
    theme: 'muken',
  },
  {
    id: 'inner-world',
    name: { en: "Ichigo's Inner World", fr: 'Monde Intérieur d’Ichigo' },
    subtitle: { en: 'Inverted Skyscraper City · Zangetsu’s Mindscape', fr: 'Cité inversée · Esprit de Zangetsu' },
    imageUrl: STAGE_IMAGE_URLS['inner-world'],
    skyTop: '#1a6ec4',
    skyMid: '#56aaf2',
    skyBot: '#d6efff',
    groundTop: '#3e546e',
    groundBot: '#1c2938',
    accent: '#5cd6ff',
    particleType: 'rain',
    particleColor: '#cceeff',
    theme: 'innerWorld',
  },
  {
    id: 'silbern',
    name: { en: 'Wandenreich — Silbern', fr: 'Wandenreich — Silbern' },
    subtitle: { en: 'Quincy Ice Fortress · Shadow Empire Courtyard', fr: 'Forteresse de glace Quincy · Empire de l’Ombre' },
    imageUrl: STAGE_IMAGE_URLS['silbern'],
    skyTop: '#0f0b24',
    skyMid: '#4c1830',
    skyBot: '#8db4e2',
    groundTop: '#cfdced',
    groundBot: '#7c94b0',
    accent: '#7ce3ff',
    particleType: 'snow',
    particleColor: '#d9f4ff',
    theme: 'silbern',
  },
  {
    id: 'soul-king-palace',
    name: { en: 'Soul King Palace — Reiokyu', fr: 'Palais du Roi Spirituel — Reiokyu' },
    subtitle: { en: 'Floating Golden Cities · Zero Division Sanctuary', fr: 'Cités dorées flottantes · Division Zéro' },
    imageUrl: STAGE_IMAGE_URLS['soul-king-palace'],
    skyTop: '#8aa4cc',
    skyMid: '#f7df99',
    skyBot: '#fff6d1',
    groundTop: '#ede4cc',
    groundBot: '#b59f6e',
    accent: '#ffd23f',
    particleType: 'sparks',
    particleColor: '#fff0a6',
    theme: 'soulKingPalace',
  },
  {
    id: 'rukongai',
    name: { en: 'Rukongai — Kusajishi District', fr: 'Rukongai — District de Kusajishi' },
    subtitle: { en: 'Moonlit Bamboo Outskirts · Outer Soul Society', fr: 'Forêt de bambous au clair de lune · Soul Society' },
    imageUrl: STAGE_IMAGE_URLS['rukongai'],
    skyTop: '#071221',
    skyMid: '#152b3d',
    skyBot: '#294854',
    groundTop: '#5e5042',
    groundBot: '#2a231c',
    accent: '#9bd4ff',
    particleType: 'motes',
    particleColor: '#bfe3ff',
    theme: 'rukongai',
  },
];

const stageById = new Map<string, StageDef>(STAGES.map((s) => [s.id, s]));

export function getStage(id: string): StageDef {
  return stageById.get(id) ?? STAGES[0];
}

export const FLOOR_Y = 308;
export const STAGE_WIDTH = 960;

const stageScrimCache = new WeakMap<
  CanvasRenderingContext2D,
  { topScrim: CanvasGradient; botScrim: CanvasGradient }
>();
const stageBackdropCache = new Map<string, HTMLCanvasElement>();

function getScaledStageBackdrop(stageId: string, bgImg: HTMLImageElement, drawW: number, drawH: number): HTMLCanvasElement | HTMLImageElement {
  const cached = stageBackdropCache.get(stageId);
  if (cached) return cached;
  if (typeof document === 'undefined') return bgImg;
  const off = document.createElement('canvas');
  off.width = drawW * 2;
  off.height = drawH * 2;
  const octx = off.getContext('2d', { alpha: false });
  if (!octx) return bgImg;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(bgImg, 0, 0, off.width, off.height);
  stageBackdropCache.set(stageId, off);
  return off;
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  cameraX: number,
  frame: number,
  superDim = 0,
  focusWorldX = 480,
  excited = false
): void {
  const W = 640;
  const H = 360;

  // High-resolution illustrated Bleach anime stage artwork with smooth camera parallax!
  const bgImg = getStageImage(stage.id);
  if (bgImg) {
    const drawW = 780;
    const drawH = Math.round((drawW * 9) / 16); // 439px at 16:9
    const panRatio = Math.max(0, Math.min(1, cameraX / (STAGE_WIDTH - W)));
    const drawX = Math.round(-panRatio * (drawW - W));
    const drawY = -Math.round((drawH - H) * 0.62);

    const backdrop = getScaledStageBackdrop(stage.id, bgImg, drawW, drawH);
    ctx.drawImage(backdrop, drawX, drawY, drawW, drawH);

    // Subtle top HUD readability & bottom grounding gradients (cached per ctx to avoid per-frame allocations)
    let scrims = stageScrimCache.get(ctx);
    if (!scrims) {
      const topScrim = ctx.createLinearGradient(0, 0, 0, 56);
      topScrim.addColorStop(0, 'rgba(6,4,14,0.44)');
      topScrim.addColorStop(1, 'rgba(6,4,14,0)');

      const botScrim = ctx.createLinearGradient(0, FLOOR_Y - 6, 0, H);
      botScrim.addColorStop(0, 'rgba(0,0,0,0)');
      botScrim.addColorStop(0.28, 'rgba(0,0,0,0.08)');
      botScrim.addColorStop(1, 'rgba(5,3,12,0.38)');
      scrims = { topScrim, botScrim };
      stageScrimCache.set(ctx, scrims);
    }
    ctx.fillStyle = scrims.topScrim;
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = scrims.botScrim;
    ctx.fillRect(0, FLOOR_Y - 6, W, H - FLOOR_Y + 6);

    // Faint horizon accent glow at the battle plane
    ctx.fillStyle = stage.accent;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, FLOOR_Y, W, 1);
    ctx.globalAlpha = 1;

    // Animated Street Fighter II-style moving background NPCs & spectators!
    drawStageNpcs(ctx, stage, cameraX, frame, focusWorldX, excited);

    drawStageParticles(ctx, stage, W, frame);

    if (superDim > 0) {
      ctx.fillStyle = `rgba(4,2,12,${Math.min(0.78, superDim)})`;
      ctx.fillRect(0, 0, W, H);
    }
    return;
  }

  // Instant procedural fallback while stage image loads
  const skyGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  skyGrad.addColorStop(0, stage.skyTop);
  skyGrad.addColorStop(0.55, stage.skyMid);
  skyGrad.addColorStop(1, stage.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, FLOOR_Y);

  const pFar = Math.round(-cameraX * 0.2);
  const pMid = Math.round(-cameraX * 0.45);
  const pNear = Math.round(-cameraX * 0.85);

  // Theme-specific iconic Bleach landmarks
  switch (stage.theme) {
    case 'karakura': {
      // Setting sun
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(320 + pFar * 0.3, 178, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9233';
      ctx.fillRect(270 + pFar * 0.3, 186, 100, 4);
      ctx.fillRect(276 + pFar * 0.3, 196, 88, 3);

      // Far city skyline
      ctx.fillStyle = '#251738';
      for (let i = -2; i < 24; i++) {
        const bx = i * 38 + pFar;
        const bh = 50 + ((i * 37) % 70);
        ctx.fillRect(bx, FLOOR_Y - 56 - bh, 32, bh + 56);
        // Lit windows
        ctx.fillStyle = '#ffbe6b';
        for (let wy = FLOOR_Y - 50 - bh; wy < FLOOR_Y - 62; wy += 9) {
          if ((i + wy) % 3 === 0) ctx.fillRect(bx + 6, wy, 4, 4);
          if ((i * 2 + wy) % 4 === 0) ctx.fillRect(bx + 18, wy, 4, 4);
        }
        ctx.fillStyle = '#251738';
      }

      // River reflection strip
      ctx.fillStyle = '#40204c';
      ctx.fillRect(0, FLOOR_Y - 46, W, 24);
      ctx.fillStyle = '#ff9c47';
      for (let r = 0; r < 14; r++) {
        const rw = 26 + ((r * 13) % 30);
        const rx = 250 + Math.sin(frame * 0.04 + r) * 14 + (r - 7) * 9;
        ctx.fillRect(rx, FLOOR_Y - 44 + (r % 5) * 4, rw, 2);
      }

      // Bridge railing & streetlights
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(0, FLOOR_Y - 26, W, 6);
      for (let i = -2; i < 16; i++) {
        const lx = i * 90 + pNear;
        ctx.fillStyle = '#28253b';
        ctx.fillRect(lx, FLOOR_Y - 96, 4, 96);
        ctx.fillRect(lx - 6, FLOOR_Y - 98, 16, 4);
        ctx.fillStyle = 'rgba(255,214,120,0.22)';
        ctx.beginPath();
        ctx.arc(lx + 2, FLOOR_Y - 92, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff1b5';
        ctx.fillRect(lx - 2, FLOOR_Y - 94, 8, 4);
      }
      break;
    }

    case 'seireitei': {
      // Shakonmaku distant blue dome hint & clouds
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      for (let c = 0; c < 6; c++) {
        const cx = ((c * 140 + frame * 0.12) % 820) - 90;
        ctx.fillRect(cx, 38 + (c % 3) * 24, 78, 10);
        ctx.fillRect(cx + 12, 30 + (c % 3) * 24, 48, 8);
      }
      // Traditional Soul Society pagodas & roofs
      for (let i = -2; i < 12; i++) {
        const px = i * 95 + pMid;
        // White plaster walls
        ctx.fillStyle = '#e8e5dc';
        ctx.fillRect(px + 10, FLOOR_Y - 90, 64, 90);
        ctx.fillStyle = '#c5bfb3';
        ctx.fillRect(px + 10, FLOOR_Y - 90, 64, 8);
        // Dark tiled roof
        ctx.fillStyle = '#24293d';
        ctx.fillRect(px, FLOOR_Y - 102, 84, 14);
        ctx.fillRect(px + 8, FLOOR_Y - 114, 68, 12);
        ctx.fillRect(px + 18, FLOOR_Y - 122, 48, 8);
        // Wood beams
        ctx.fillStyle = '#4a352a';
        ctx.fillRect(px + 14, FLOOR_Y - 82, 4, 82);
        ctx.fillRect(px + 66, FLOOR_Y - 82, 4, 82);
        // Division lantern
        ctx.fillStyle = '#ffe599';
        ctx.fillRect(px + 38, FLOOR_Y - 68, 8, 12);
      }
      // Cherry blossom canopy silhouettes
      for (let i = -1; i < 8; i++) {
        const tx = i * 140 + pNear;
        ctx.fillStyle = '#4a2c2a';
        ctx.fillRect(tx + 18, FLOOR_Y - 115, 12, 115);
        ctx.fillStyle = '#f48fb1';
        ctx.fillRect(tx - 16, FLOOR_Y - 150, 82, 38);
        ctx.fillStyle = '#ffc1dd';
        ctx.fillRect(tx - 6, FLOOR_Y - 158, 62, 22);
      }
      break;
    }

    case 'sokyoku': {
      // Dramatic giant Sokyoku execution halberd frame in background
      const sx = 320 + pFar;
      ctx.fillStyle = '#38151d';
      ctx.fillRect(sx - 90, 56, 14, 252);
      ctx.fillRect(sx + 76, 56, 14, 252);
      ctx.fillRect(sx - 108, 66, 216, 14);
      // Giant glowing halberd silhouette
      ctx.fillStyle = '#ff6b2b';
      ctx.fillRect(sx - 4, 34, 8, 220);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(sx - 2, 42, 4, 180);
      // Distant Seireitei cliff vista
      ctx.fillStyle = '#331421';
      for (let i = -2; i < 16; i++) {
        const rx = i * 64 + pMid;
        const rh = 34 + ((i * 23) % 38);
        ctx.fillRect(rx, FLOOR_Y - rh, 68, rh);
      }
      // Cliff pillars
      ctx.fillStyle = '#4a2626';
      for (let i = -1; i < 8; i++) {
        const px = i * 130 + pNear;
        ctx.fillRect(px, FLOOR_Y - 24, 20, 24);
      }
      break;
    }

    case 'huecoMundo': {
      // Stars
      ctx.fillStyle = '#dbeafe';
      for (let s = 0; s < 36; s++) {
        const sx = ((s * 97) % W);
        const sy = 14 + ((s * 53) % 150);
        const tw = ((frame + s * 11) % 60) < 30 ? 2 : 1;
        ctx.fillRect(sx, sy, tw, tw);
      }
      // Iconic Hueco Mundo Crescent Moon
      const mx = 460 + pFar * 0.4;
      const my = 86;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(mx, my, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = stage.skyMid;
      ctx.beginPath();
      ctx.arc(mx - 12, my - 6, 30, 0, Math.PI * 2);
      ctx.fill();

      // Distant white sand dunes
      ctx.fillStyle = '#253554';
      for (let i = -2; i < 12; i++) {
        const dx = i * 110 + pMid;
        ctx.beginPath();
        ctx.arc(dx, FLOOR_Y + 35, 86, Math.PI, 0);
        ctx.fill();
      }
      // Skeletal white quartz trees
      ctx.fillStyle = '#cbd8e8';
      for (let i = -1; i < 9; i++) {
        const tx = i * 125 + pNear;
        ctx.fillRect(tx, FLOOR_Y - 120, 8, 120);
        ctx.fillRect(tx - 18, FLOOR_Y - 96, 20, 5);
        ctx.fillRect(tx + 6, FLOOR_Y - 108, 22, 5);
        ctx.fillRect(tx - 18, FLOOR_Y - 118, 5, 22);
        ctx.fillRect(tx + 24, FLOOR_Y - 130, 5, 24);
      }
      break;
    }

    case 'lasNoches': {
      // Moonlit sky + giant Las Noches dome & twin spires
      const cx = 320 + pFar;
      ctx.fillStyle = '#e2f1ff';
      ctx.beginPath();
      ctx.arc(cx + 150, 74, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = stage.skyMid;
      ctx.beginPath();
      ctx.arc(cx + 140, 68, 25, 0, Math.PI * 2);
      ctx.fill();

      // Massive white palace towers
      ctx.fillStyle = '#25395c';
      ctx.fillRect(cx - 210, 80, 44, 230);
      ctx.fillRect(cx + 166, 80, 44, 230);
      ctx.fillStyle = '#3b5882';
      ctx.fillRect(cx - 120, 126, 240, 182);
      // Giant dome curve
      ctx.fillStyle = '#cfdced';
      ctx.beginPath();
      ctx.arc(cx, 178, 92, Math.PI, 0);
      ctx.fill();
      // Broken foreground pillars
      for (let i = -2; i < 10; i++) {
        const px = i * 118 + pNear;
        const ph = 84 + ((i * 29) % 44);
        ctx.fillStyle = '#dfe7f2';
        ctx.fillRect(px, FLOOR_Y - ph, 22, ph);
        ctx.fillStyle = '#a3b5cc';
        ctx.fillRect(px + 16, FLOOR_Y - ph, 6, ph);
      }
      break;
    }

    case 'fakeKarakura': {
      // Four giant glowing spiritual pillars in the distance
      for (let p = 0; p < 4; p++) {
        const px = 90 + p * 160 + pFar;
        ctx.fillStyle = 'rgba(255,140,66,0.22)';
        ctx.fillRect(px - 10, 0, 28, FLOOR_Y);
        ctx.fillStyle = '#ffbb66';
        ctx.fillRect(px, 0, 8, FLOOR_Y);
      }
      // Shattered buildings
      ctx.fillStyle = '#261e2e';
      for (let i = -2; i < 18; i++) {
        const bx = i * 52 + pMid;
        const bh = 62 + ((i * 41) % 86);
        ctx.fillRect(bx, FLOOR_Y - bh, 42, bh);
        // Cracks / glow
        ctx.fillStyle = '#ff6b35';
        ctx.fillRect(bx + 12, FLOOR_Y - bh + 18, 6, 4);
        ctx.fillStyle = '#261e2e';
      }
      break;
    }

    case 'dangai': {
      // Swirling golden geometric Dangai walls
      for (let i = -2; i < 16; i++) {
        const wx = i * 64 + pMid;
        const pulse = Math.sin(frame * 0.05 + i) * 6;
        ctx.fillStyle = i % 2 === 0 ? '#7a5219' : '#5e3c0f';
        ctx.fillRect(wx, 18 + pulse, 58, FLOOR_Y - 18);
        ctx.fillStyle = '#d99b38';
        ctx.fillRect(wx + 8, 36 + pulse, 42, 6);
        ctx.fillRect(wx + 8, 112 + pulse, 42, 6);
        ctx.fillRect(wx + 8, 198 + pulse, 42, 6);
      }
      // Glowing Koryu mist band
      ctx.fillStyle = 'rgba(255,214,92,0.16)';
      ctx.fillRect(0, FLOOR_Y - 72, W, 38);
      break;
    }

    case 'wahrwelt': {
      // Radiant golden/cyan Quincy rays
      const cx = 320 + pFar * 0.5;
      ctx.fillStyle = 'rgba(135,215,255,0.16)';
      for (let r = -3; r <= 3; r++) {
        ctx.fillRect(cx + r * 68, 0, 22, FLOOR_Y);
      }
      // Floating marble Quincy cross towers
      for (let i = -1; i < 8; i++) {
        const tx = i * 135 + pMid;
        ctx.fillStyle = '#dce8f7';
        ctx.fillRect(tx, 54, 38, FLOOR_Y - 54);
        ctx.fillStyle = '#99b8de';
        ctx.fillRect(tx + 28, 54, 10, FLOOR_Y - 54);
        // Quincy 5-point / cross motif
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(tx + 16, 86, 6, 30);
        ctx.fillRect(tx + 6, 98, 26, 6);
      }
      break;
    }

    case 'uraharaShop': {
      // Vast cavern ceiling stalactites
      ctx.fillStyle = '#1f1618';
      for (let i = -2; i < 20; i++) {
        const sx = i * 44 + pFar;
        const sh = 24 + ((i * 29) % 44);
        ctx.fillRect(sx, 0, 36, sh);
      }
      // Crimson Torii gate in center
      const gx = 320 + pMid;
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(gx - 70, 126, 12, FLOOR_Y - 126);
      ctx.fillRect(gx + 58, 126, 12, FLOOR_Y - 126);
      ctx.fillRect(gx - 88, 122, 176, 12);
      ctx.fillRect(gx - 78, 146, 156, 8);
      // Warm lanterns
      for (let i = -1; i < 6; i++) {
        const lx = i * 160 + pNear;
        ctx.fillStyle = 'rgba(255,180,70,0.22)';
        ctx.beginPath();
        ctx.arc(lx, FLOOR_Y - 54, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(lx - 5, FLOOR_Y - 62, 10, 16);
      }
      break;
    }

    case 'muken': {
      // Infinite pitch-black abyss with eerie violet reiatsu pillars & chains
      for (let i = -2; i < 14; i++) {
        const px = i * 78 + pMid;
        const alpha = 0.08 + 0.05 * Math.sin(frame * 0.04 + i);
        ctx.fillStyle = `rgba(168,85,247,${alpha})`;
        ctx.fillRect(px, 0, 2, FLOOR_Y);
        if (i % 2 === 0) {
          ctx.fillStyle = '#251a42';
          for (let cy = 20; cy < FLOOR_Y; cy += 14) {
            ctx.fillRect(px + 28, cy, 4, 8);
          }
        }
      }
      break;
    }
  }

  // Ground surface with perspective pixel tiles
  const groundGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  groundGrad.addColorStop(0, stage.groundTop);
  groundGrad.addColorStop(1, stage.groundBot);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

  // Horizon floor edge highlight
  ctx.fillStyle = stage.accent;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, FLOOR_Y, W, 2);
  ctx.globalAlpha = 1;

  // Perspective floor lines scrolling with camera
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 1;
  const tileSpacing = 48;
  const offset = ((-cameraX % tileSpacing) + tileSpacing) % tileSpacing;
  for (let x = offset - tileSpacing; x < W + tileSpacing; x += tileSpacing) {
    const spread = (x - W / 2) * 1.45 + W / 2;
    ctx.beginPath();
    ctx.moveTo(Math.round(x), FLOOR_Y);
    ctx.lineTo(Math.round(spread), H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, FLOOR_Y + 14, W, 1);
  ctx.fillRect(0, FLOOR_Y + 32, W, 1);

  drawStageNpcs(ctx, stage, cameraX, frame, focusWorldX, excited);

  drawStageParticles(ctx, stage, W, frame);

  // Super / Bankai dramatic sky dim
  if (superDim > 0) {
    ctx.fillStyle = `rgba(4,2,12,${Math.min(0.78, superDim)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawStageParticles(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  W: number,
  frame: number
): void {
  if (stage.particleType === 'none') return;

  ctx.save();
  ctx.fillStyle = stage.particleColor;
  ctx.strokeStyle = stage.particleColor;

  if (stage.particleType === 'rain') {
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.34;
    for (let i = 0; i < 38; i++) {
      const seed = i * 59;
      const rx = ((seed * 17 - frame * 2.4) % W + W) % W;
      const ry = ((seed * 13 + frame * 7.5) % (FLOOR_Y + 20)) - 10;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  for (let i = 0; i < 28; i++) {
    const seed = i * 73;
    if (stage.particleType === 'sakura') {
      const px = ((seed * 17 - frame * (0.7 + (i % 3) * 0.25)) % W + W) % W;
      const py = (seed * 11 + frame * (0.5 + (i % 2) * 0.35)) % FLOOR_Y;
      ctx.globalAlpha = 0.78;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(frame * 0.04 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (stage.particleType === 'snow') {
      const px = ((seed * 17 + Math.sin(frame * 0.03 + i) * 18 - frame * 0.35) % W + W) % W;
      const py = (seed * 11 + frame * (0.45 + (i % 3) * 0.2)) % FLOOR_Y;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(px, py, 1 + (i % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage.particleType === 'embers' || stage.particleType === 'reiatsu' || stage.particleType === 'sparks') {
      const px = ((seed * 19 + Math.sin(frame * 0.04 + i) * 16) % W + W) % W;
      const py = FLOOR_Y - ((seed * 7 + frame * (0.65 + (i % 3) * 0.25)) % FLOOR_Y);
      ctx.globalAlpha = 0.65 + Math.sin(frame * 0.1 + i) * 0.2;
      ctx.beginPath();
      ctx.arc(px, py, 1.2 + (i % 2) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage.particleType === 'sand') {
      const px = ((seed * 23 - frame * (1.2 + (i % 3) * 0.4)) % W + W) % W;
      const py = ((seed * 13 + Math.sin(frame * 0.03 + i) * 8) % (FLOOR_Y - 12)) + 12;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(px, py, 5, 1);
    } else {
      const px = ((seed * 23 + frame * 0.35) % W + W) % W;
      const py = ((seed * 13 + Math.sin(frame * 0.03 + i) * 10) % (FLOOR_Y - 20)) + 10;
      ctx.globalAlpha = 0.48;
      ctx.beginPath();
      ctx.arc(px, py, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
