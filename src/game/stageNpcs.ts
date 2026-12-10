// Bleach: The Blade of Fate (Treasure / DS) Style Background Pixel-Art Stage NPCs
// Crisp integer pixel-art Bleach cast cameos & faction spectators with bold 1px #0b0916 outlines,
// 15-bit stepped cel shading, authentic manga hairstyles/outfits, and snappy 4-frame Treasure pixel cycles!
// Features Kon, Tatsuki, Keigo, Don Kanonji, Ikkaku, Hanataro, Yumichika, Ganju, Jinta, Ururu,
// Tessai, Pesche, Dondochakka, Arrancar guards, Wandenreich Soldat, and Hell Butterflies.

import { StageDef } from './types';

type NpcBehavior = 'cyclist' | 'walker' | 'cheerer' | 'clapper' | 'watcher' | 'kon' | 'kanonji' | 'spirit' | 'butterfly';

type HairPreset =
  | 'spiky'
  | 'short'
  | 'pigtails'
  | 'shaggy'
  | 'bald'
  | 'tallSpikes'
  | 'feathered'
  | 'bandana'
  | 'hollowMask'
  | 'pescheMask'
  | 'quincyCap'
  | 'strawHat'
  | 'cap'
  | 'mustache';

interface PixelNpcSpec {
  name: string;
  behavior: NpcBehavior;
  baseX: number; // world coordinate (0..960)
  y: number; // grounded background plane (~274..290)
  scale: number; // pixel magnification (1.0 = ~64px tall authentic DS background cameo!)
  speed: number;
  dir: 1 | -1;
  patrolMin?: number;
  patrolMax?: number;
  topColor: string;
  topShade: string;
  bottomColor: string;
  bottomShade: string;
  sashColor: string;
  hairColor: string;
  skinColor: string;
  skinShade: string;
  hair: HairPreset;
  prop?: 'sword' | 'bat' | 'banner' | 'cane' | 'none';
  phaseOffset: number;
}

const INK = '#0b0916';

/** Draws a crisp 1px-outlined Treasure pixel-art rectangle with optional cel-shadow edge */
function pxBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  shade?: string
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  // Bold 1px dark-ink outline
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  // Main vibrant cel fill
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
  // Crisp stepped cel-shading on left/bottom edge
  if (shade && rw >= 4) {
    ctx.fillStyle = shade;
    ctx.fillRect(rx, ry, Math.max(2, Math.floor(rw * 0.32)), rh);
  }
}

function getStageNpcRoster(stage: StageDef): PixelNpcSpec[] {
  switch (stage.theme) {
    case 'karakura':
    case 'fakeKarakura':
      // Classic Karakura Town cameos: Tatsuki, Keigo, Don Kanonji, Kon & crisp pixel cyclist!
      return [
        {
          name: 'Karakura Cyclist',
          behavior: 'cyclist',
          baseX: 150,
          y: 286,
          scale: 1.0,
          speed: 0.92,
          dir: 1,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#16a34a',
          bottomShade: '#15803d',
          sashColor: '#ef4444',
          hairColor: '#1e1b2e',
          skinColor: '#f8cfa8',
          skinShade: '#dba57c',
          hair: 'short',
          phaseOffset: 0,
        },
        {
          name: 'Tatsuki Arisawa',
          behavior: 'cheerer',
          baseX: 252,
          y: 285,
          scale: 0.98,
          speed: 0,
          dir: 1,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#1e3a8a',
          bottomShade: '#172554',
          sashColor: '#e11d48',
          hairColor: '#1c192b',
          skinColor: '#f8cfa8',
          skinShade: '#dca67d',
          hair: 'spiky',
          phaseOffset: 0.4,
        },
        {
          name: 'Keigo Asano',
          behavior: 'cheerer',
          baseX: 304,
          y: 284,
          scale: 0.96,
          speed: 0,
          dir: 1,
          topColor: '#1e293b',
          topShade: '#0f172a',
          bottomColor: '#334155',
          bottomShade: '#1e293b',
          sashColor: '#f97316',
          hairColor: '#6b3e26',
          skinColor: '#f8cfa8',
          skinShade: '#dca67d',
          hair: 'shaggy',
          phaseOffset: 1.9,
        },
        {
          name: 'Don Kanonji',
          behavior: 'kanonji',
          baseX: 590,
          y: 285,
          scale: 1.06,
          speed: 0,
          dir: -1,
          topColor: '#7e22ce',
          topShade: '#581c87',
          bottomColor: '#f8fafc',
          bottomShade: '#cbd5e1',
          sashColor: '#facc15',
          hairColor: '#1e1b2e',
          skinColor: '#e6b286',
          skinShade: '#c68d61',
          hair: 'tallSpikes',
          prop: 'cane',
          phaseOffset: 1.2,
        },
        {
          name: 'Kon',
          behavior: 'kon',
          baseX: 662,
          y: 289,
          scale: 1.0,
          speed: 0,
          dir: -1,
          topColor: '#f59e0b',
          topShade: '#d97706',
          bottomColor: '#fef3c7',
          bottomShade: '#fde68a',
          sashColor: '#ef4444',
          hairColor: '#b45309',
          skinColor: '#fde68a',
          skinShade: '#f59e0b',
          hair: 'short',
          phaseOffset: 0.9,
        },
        {
          name: 'Karakura Patrol',
          behavior: 'walker',
          baseX: 740,
          y: 281,
          scale: 0.92,
          speed: 0.44,
          dir: -1,
          patrolMin: 420,
          patrolMax: 840,
          topColor: '#2563eb',
          topShade: '#1d4ed8',
          bottomColor: '#334155',
          bottomShade: '#1e293b',
          sashColor: '#facc15',
          hairColor: '#271e1a',
          skinColor: '#f5caa2',
          skinShade: '#d8a178',
          hair: 'cap',
          phaseOffset: 2.8,
        },
      ];

    case 'seireitei':
    case 'sokyoku':
    case 'rukongai':
      // Authentic Bleach: The Blade of Fate Rukongai & Soul Society cheering spectator crowd (matching 00:00-00:38 of clip!)
      return [
        {
          name: 'Rukongai Villager 1',
          behavior: 'clapper',
          baseX: 165,
          y: 280,
          scale: 0.96,
          speed: 0,
          dir: 1,
          topColor: '#5c6684',
          topShade: '#3e465f',
          bottomColor: '#4c546e',
          bottomShade: '#343a4f',
          sashColor: '#cbd5e1',
          hairColor: '#1f1c2b',
          skinColor: '#e8c4a6',
          skinShade: '#c69d7c',
          hair: 'short',
          phaseOffset: 0.2,
        },
        {
          name: 'Rukongai Villager 2',
          behavior: 'cheerer',
          baseX: 218,
          y: 277,
          scale: 1.0,
          speed: 0,
          dir: 1,
          topColor: '#6d7894',
          topShade: '#4f5870',
          bottomColor: '#5a637a',
          bottomShade: '#3d4558',
          sashColor: '#94a3b8',
          hairColor: '#272330',
          skinColor: '#e6be9c',
          skinShade: '#c29875',
          hair: 'spiky',
          phaseOffset: 1.1,
        },
        {
          name: 'Rukongai Maiden',
          behavior: 'clapper',
          baseX: 256,
          y: 284,
          scale: 0.88,
          speed: 0,
          dir: 1,
          topColor: '#8d5368',
          topShade: '#69394b',
          bottomColor: '#754255',
          bottomShade: '#542c3b',
          sashColor: '#d97706',
          hairColor: '#251e2c',
          skinColor: '#efd0b5',
          skinShade: '#cfa98b',
          hair: 'pigtails',
          phaseOffset: 2.0,
        },
        {
          name: 'Rukongai Elder',
          behavior: 'clapper',
          baseX: 304,
          y: 278,
          scale: 1.04,
          speed: 0,
          dir: 1,
          topColor: '#9a9688',
          topShade: '#767365',
          bottomColor: '#827e71',
          bottomShade: '#625f54',
          sashColor: '#475569',
          hairColor: '#4a4540',
          skinColor: '#e2b997',
          skinShade: '#bd926f',
          hair: 'short',
          phaseOffset: 0.7,
        },
        {
          name: 'Ikkaku Madarame',
          behavior: 'cheerer',
          baseX: 356,
          y: 282,
          scale: 1.0,
          speed: 0,
          dir: 1,
          topColor: '#1f2030',
          topShade: '#11121c',
          bottomColor: '#1c1d2b',
          bottomShade: '#0f1019',
          sashColor: '#f1f5f9',
          hairColor: '#e9c29e',
          skinColor: '#e9c29e',
          skinShade: '#c99b76',
          hair: 'bald',
          prop: 'sword',
          phaseOffset: 1.8,
        },
        {
          name: 'Rukongai Woman Blue',
          behavior: 'clapper',
          baseX: 410,
          y: 279,
          scale: 0.94,
          speed: 0,
          dir: -1,
          topColor: '#566480',
          topShade: '#3d485e',
          bottomColor: '#465269',
          bottomShade: '#30394a',
          sashColor: '#c08497',
          hairColor: '#1f1c2c',
          skinColor: '#eed0b4',
          skinShade: '#cca889',
          hair: 'shaggy',
          phaseOffset: 2.5,
        },
        {
          name: 'Rukongai Merchant',
          behavior: 'clapper',
          baseX: 468,
          y: 281,
          scale: 0.98,
          speed: 0,
          dir: -1,
          topColor: '#968f66',
          topShade: '#726c49',
          bottomColor: '#7c7653',
          bottomShade: '#5d583c',
          sashColor: '#57534e',
          hairColor: '#292524',
          skinColor: '#e5be9c',
          skinShade: '#c19673',
          hair: 'short',
          phaseOffset: 0.5,
        },
        {
          name: 'Rukongai Woman Maroon',
          behavior: 'clapper',
          baseX: 526,
          y: 280,
          scale: 0.94,
          speed: 0,
          dir: -1,
          topColor: '#7a4554',
          topShade: '#582f3b',
          bottomColor: '#663845',
          bottomShade: '#47252f',
          sashColor: '#e2c496',
          hairColor: '#231e2c',
          skinColor: '#efd1b6',
          skinShade: '#ceaa8b',
          hair: 'short',
          phaseOffset: 1.6,
        },
        {
          name: 'Rukongai Cheerer',
          behavior: 'cheerer',
          baseX: 586,
          y: 278,
          scale: 1.0,
          speed: 0,
          dir: -1,
          topColor: '#635c82',
          topShade: '#474161',
          bottomColor: '#4f4969',
          bottomShade: '#37334c',
          sashColor: '#d4d4d8',
          hairColor: '#1e1b2e',
          skinColor: '#e6bf9c',
          skinShade: '#c29775',
          hair: 'spiky',
          phaseOffset: 0.9,
        },
        {
          name: 'Hanataro Yamada',
          behavior: 'clapper',
          baseX: 642,
          y: 282,
          scale: 0.92,
          speed: 0,
          dir: -1,
          topColor: '#1f2030',
          topShade: '#11121c',
          bottomColor: '#1c1d2b',
          bottomShade: '#0f1019',
          sashColor: '#7dd3fc',
          hairColor: '#1e293b',
          skinColor: '#f0d2b6',
          skinShade: '#d1ac8b',
          hair: 'short',
          phaseOffset: 2.2,
        },
        {
          name: stage.theme === 'rukongai' ? 'Ganju Shiba' : 'Squad 11 Patrol',
          behavior: 'walker',
          baseX: 720,
          y: 285,
          scale: 0.94,
          speed: 0.44,
          dir: -1,
          patrolMin: 150,
          patrolMax: 810,
          topColor: stage.theme === 'rukongai' ? '#8c5332' : '#1f2030',
          topShade: stage.theme === 'rukongai' ? '#693c22' : '#11121c',
          bottomColor: '#1e1b2e',
          bottomShade: '#0f0d1a',
          sashColor: '#f1f5f9',
          hairColor: '#292524',
          skinColor: '#eab992',
          skinShade: '#c9946b',
          hair: stage.theme === 'rukongai' ? 'bandana' : 'spiky',
          prop: 'sword',
          phaseOffset: 2.3,
        },
        {
          name: 'Hell Butterfly',
          behavior: 'butterfly',
          baseX: 340,
          y: 204,
          scale: 1.0,
          speed: 0.55,
          dir: 1,
          patrolMin: 100,
          patrolMax: 860,
          topColor: '#111827',
          topShade: '#030712',
          bottomColor: '#ef4444',
          bottomShade: '#b91c1c',
          sashColor: '#f97316',
          hairColor: '#111827',
          skinColor: '#111827',
          skinShade: '#111827',
          hair: 'short',
          phaseOffset: 0.6,
        },
      ];

    case 'uraharaShop':
      // Iconic Urahara Shoten crew: Jinta (with iron bat), Ururu (pigtails), Tessai (mustache+apron), Kon!
      return [
        {
          name: 'Jinta Hanakari',
          behavior: 'cheerer',
          baseX: 236,
          y: 286,
          scale: 0.88,
          speed: 0,
          dir: 1,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#334155',
          bottomShade: '#1e293b',
          sashColor: '#ef4444',
          hairColor: '#dc2626',
          skinColor: '#f7cfa9',
          skinShade: '#d8a57d',
          hair: 'spiky',
          prop: 'bat',
          phaseOffset: 0.3,
        },
        {
          name: 'Ururu Tsumugiya',
          behavior: 'cheerer',
          baseX: 286,
          y: 286,
          scale: 0.84,
          speed: 0,
          dir: 1,
          topColor: '#1e293b',
          topShade: '#0f172a',
          bottomColor: '#f8fafc',
          bottomShade: '#cbd5e1',
          sashColor: '#ec4899',
          hairColor: '#181828',
          skinColor: '#f9dac0',
          skinShade: '#ddb495',
          hair: 'pigtails',
          phaseOffset: 1.7,
        },
        {
          name: 'Tessai Tsukabishi',
          behavior: 'watcher',
          baseX: 696,
          y: 286,
          scale: 1.14,
          speed: 0,
          dir: -1,
          topColor: '#1d4ed8',
          topShade: '#1e3a8a',
          bottomColor: '#1e293b',
          bottomShade: '#0f172a',
          sashColor: '#f8fafc',
          hairColor: '#292524',
          skinColor: '#e2aa7d',
          skinShade: '#bf855a',
          hair: 'mustache',
          phaseOffset: 2.1,
        },
        {
          name: 'Kon',
          behavior: 'kon',
          baseX: 632,
          y: 289,
          scale: 1.0,
          speed: 0,
          dir: -1,
          topColor: '#f59e0b',
          topShade: '#d97706',
          bottomColor: '#fef3c7',
          bottomShade: '#fde68a',
          sashColor: '#ef4444',
          hairColor: '#b45309',
          skinColor: '#fde68a',
          skinShade: '#f59e0b',
          hair: 'short',
          phaseOffset: 1.1,
        },
      ];

    case 'huecoMundo':
    case 'lasNoches':
      // Pesche & Dondochakka + Arrancar Fracción patrolling in crisp white Espada uniforms!
      return [
        {
          name: 'Pesche Guatiche',
          behavior: 'cheerer',
          baseX: 245,
          y: 286,
          scale: 0.96,
          speed: 0,
          dir: 1,
          topColor: '#a855f7',
          topShade: '#7e22ce',
          bottomColor: '#f8fafc',
          bottomShade: '#cbd5e1',
          sashColor: '#facc15',
          hairColor: '#f8fafc',
          skinColor: '#f8fafc',
          skinShade: '#cbd5e1',
          hair: 'pescheMask',
          phaseOffset: 0.5,
        },
        {
          name: 'Dondochakka',
          behavior: 'cheerer',
          baseX: 300,
          y: 286,
          scale: 1.12,
          speed: 0,
          dir: 1,
          topColor: '#facc15',
          topShade: '#ca8a04',
          bottomColor: '#1e293b',
          bottomShade: '#0f172a',
          sashColor: '#ef4444',
          hairColor: '#f8fafc',
          skinColor: '#e2e8f0',
          skinShade: '#94a3b8',
          hair: 'hollowMask',
          phaseOffset: 1.8,
        },
        {
          name: 'Arrancar Guard',
          behavior: 'walker',
          baseX: 680,
          y: 283,
          scale: 1.0,
          speed: 0.48,
          dir: -1,
          patrolMin: 480,
          patrolMax: 840,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#f1f5f9',
          bottomShade: '#94a3b8',
          sashColor: '#111827',
          hairColor: '#1e293b',
          skinColor: '#e2e8f0',
          skinShade: '#94a3b8',
          hair: 'hollowMask',
          prop: 'sword',
          phaseOffset: 2.9,
        },
      ];

    case 'silbern':
    case 'wahrwelt':
    case 'soulKingPalace':
      // Crisp pixel-art Wandenreich Soldat patrols & Quincy standard-bearer!
      return [
        {
          name: 'Quincy Soldat West',
          behavior: 'walker',
          baseX: 215,
          y: 284,
          scale: 0.98,
          speed: 0.54,
          dir: 1,
          patrolMin: 120,
          patrolMax: 450,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#e2e8f0',
          bottomShade: '#94a3b8',
          sashColor: '#0284c7',
          hairColor: '#1e293b',
          skinColor: '#f5caa2',
          skinShade: '#d8a178',
          hair: 'quincyCap',
          prop: 'sword',
          phaseOffset: 0.2,
        },
        {
          name: 'Quincy Banner Guard',
          behavior: 'cheerer',
          baseX: 342,
          y: 282,
          scale: 0.96,
          speed: 0,
          dir: 1,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#dbeafe',
          bottomShade: '#93c5fd',
          sashColor: '#0ea5e9',
          hairColor: '#334155',
          skinColor: '#f5caa2',
          skinShade: '#d8a178',
          hair: 'quincyCap',
          prop: 'banner',
          phaseOffset: 1.4,
        },
        {
          name: 'Quincy Soldat East',
          behavior: 'walker',
          baseX: 720,
          y: 284,
          scale: 0.98,
          speed: 0.54,
          dir: -1,
          patrolMin: 500,
          patrolMax: 850,
          topColor: '#f8fafc',
          topShade: '#cbd5e1',
          bottomColor: '#e2e8f0',
          bottomShade: '#94a3b8',
          sashColor: '#0284c7',
          hairColor: '#1e293b',
          skinColor: '#f5caa2',
          skinShade: '#d8a178',
          hair: 'quincyCap',
          prop: 'sword',
          phaseOffset: 2.7,
        },
      ];

    default:
      // Dangai / Muken / Inner World: Ethereal Zanpakuto spirit silhouette + Hell Butterflies!
      return [
        {
          name: 'Zanpakuto Echo',
          behavior: 'spirit',
          baseX: 220,
          y: 278,
          scale: 1.0,
          speed: 0.34,
          dir: 1,
          patrolMin: 120,
          patrolMax: 440,
          topColor: '#111827',
          topShade: '#030712',
          bottomColor: '#1e293b',
          bottomShade: '#0f172a',
          sashColor: stage.accent,
          hairColor: '#0f172a',
          skinColor: '#cbd5e1',
          skinShade: '#94a3b8',
          hair: 'shaggy',
          phaseOffset: 0.6,
        },
        {
          name: 'Hell Butterfly 1',
          behavior: 'butterfly',
          baseX: 310,
          y: 215,
          scale: 1.0,
          speed: 0.6,
          dir: 1,
          patrolMin: 80,
          patrolMax: 880,
          topColor: '#111827',
          topShade: '#030712',
          bottomColor: stage.accent,
          bottomShade: '#0284c7',
          sashColor: '#ffffff',
          hairColor: '#111827',
          skinColor: '#111827',
          skinShade: '#111827',
          hair: 'short',
          phaseOffset: 0.2,
        },
        {
          name: 'Hell Butterfly 2',
          behavior: 'butterfly',
          baseX: 680,
          y: 196,
          scale: 0.9,
          speed: 0.48,
          dir: -1,
          patrolMin: 80,
          patrolMax: 880,
          topColor: '#111827',
          topShade: '#030712',
          bottomColor: '#f97316',
          bottomShade: '#c2410c',
          sashColor: '#ffe135',
          hairColor: '#111827',
          skinColor: '#111827',
          skinShade: '#111827',
          hair: 'short',
          phaseOffset: 2.4,
        },
      ];
  }
}

function drawPixelButterfly(ctx: CanvasRenderingContext2D, npc: PixelNpcSpec, frame: number) {
  const step = Math.floor(frame / 4) % 4;
  const wingOpen = step === 0 || step === 2 ? 7 : step === 1 ? 10 : 3;
  const flutterY = Math.round(Math.sin(frame * 0.14 + npc.phaseOffset) * 8);

  ctx.save();
  ctx.translate(0, flutterY);
  // Crisp pixel Hell Butterfly (Jigokuchō) with glowing Reiatsu dust trail!
  pxBox(ctx, -wingOpen, -6, wingOpen - 1, 6, npc.topColor);
  pxBox(ctx, 1, -6, wingOpen - 1, 6, npc.topColor);
  ctx.fillStyle = npc.bottomColor;
  ctx.fillRect(-wingOpen + 2, -4, Math.max(1, wingOpen - 4), 2);
  ctx.fillRect(2, -4, Math.max(1, wingOpen - 4), 2);
  ctx.fillStyle = npc.sashColor;
  ctx.fillRect(-1, -5, 2, 7);
  // Tiny trailing spirit mote
  if (step % 2 === 0) {
    ctx.fillStyle = npc.bottomColor;
    ctx.fillRect(-14, 1, 2, 2);
  }
  ctx.restore();
}

function drawPixelKon(ctx: CanvasRenderingContext2D, frame: number, excited: boolean, offset: number) {
  // Snappy 4-frame Treasure DS pixel animation!
  const step = Math.floor((frame * (excited ? 0.28 : 0.12) + offset) % 4);
  const hop = step === 1 ? (excited ? 10 : 4) : step === 2 ? (excited ? 14 : 6) : 0;
  const armUp = step === 1 || step === 2;

  // Ground pixel shadow
  ctx.fillStyle = 'rgba(8, 8, 22, 0.42)';
  ctx.fillRect(-10, 0, 20, 4);

  ctx.save();
  ctx.translate(0, -hop);

  // Little plush feet
  pxBox(ctx, -7, -6, 5, 5, '#f59e0b', '#d97706');
  pxBox(ctx, 2, -6, 5, 5, '#f59e0b', '#d97706');

  // Round orange plush torso + cream tummy
  pxBox(ctx, -8, -19, 16, 14, '#f59e0b', '#d97706');
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-4, -17, 8, 10);

  // Pumping arms!
  if (armUp) {
    pxBox(ctx, -13, -24, 5, 8, '#f59e0b', '#d97706');
    pxBox(ctx, 8, -24, 5, 8, '#f59e0b', '#d97706');
  } else {
    pxBox(ctx, -13, -17, 5, 7, '#f59e0b', '#d97706');
    pxBox(ctx, 8, -17, 5, 7, '#f59e0b', '#d97706');
  }

  // Big pixel lion mane + head
  pxBox(ctx, -10, -35, 20, 16, '#b45309', '#92400e');
  pxBox(ctx, -8, -33, 16, 12, '#fbbf24', '#f59e0b');
  // Plush lion ears
  pxBox(ctx, -11, -37, 4, 4, '#b45309');
  pxBox(ctx, 7, -37, 4, 4, '#b45309');
  // Button eyes & cheering mouth
  ctx.fillStyle = INK;
  ctx.fillRect(-4, -30, 2, 3);
  ctx.fillRect(3, -30, 2, 3);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-2, -25, 5, armUp ? 3 : 2);

  ctx.restore();
}

function drawPixelCyclist(ctx: CanvasRenderingContext2D, npc: PixelNpcSpec, frame: number) {
  const step = Math.floor(frame / 4) % 4;
  const pedalY = step === 0 ? -12 : step === 1 ? -16 : step === 2 ? -12 : -8;

  // Pixel ground shadow
  ctx.fillStyle = 'rgba(8, 8, 22, 0.42)';
  ctx.fillRect(-24, 0, 48, 4);

  // Rear & Front Crisp Pixel Bicycle Wheels
  for (const wx of [-15, 15]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(wx - 8, -18, 16, 16);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(wx - 6, -16, 12, 12);
    // Alternating pixel spokes
    ctx.fillStyle = '#e2e8f0';
    if (step % 2 === 0) {
      ctx.fillRect(wx - 1, -16, 2, 12);
      ctx.fillRect(wx - 6, -11, 12, 2);
    } else {
      ctx.fillRect(wx - 4, -14, 2, 2);
      ctx.fillRect(wx + 2, -8, 2, 2);
      ctx.fillRect(wx + 2, -14, 2, 2);
      ctx.fillRect(wx - 4, -8, 2, 2);
    }
  }

  // Pixel Bicycle Frame
  pxBox(ctx, -14, -14, 18, 3, npc.sashColor);
  pxBox(ctx, -6, -25, 18, 3, npc.sashColor);
  pxBox(ctx, 10, -31, 3, 20, '#94a3b8');
  pxBox(ctx, 9, -33, 7, 3, INK);

  // Pedaling Legs
  pxBox(ctx, -9, -27, 6, 14 + (pedalY + 12) * 0.4, npc.bottomColor, npc.bottomShade);
  pxBox(ctx, -4, -12 + (pedalY + 12) * 0.4, 7, 4, '#ffffff');

  // Rider Torso & Arms
  pxBox(ctx, -11, -46, 13, 20, npc.topColor, npc.topShade);
  pxBox(ctx, -2, -41, 13, 5, npc.skinColor, npc.skinShade);

  // Rider Anime Pixel Head
  pxBox(ctx, -9, -59, 12, 12, npc.skinColor, npc.skinShade);
  pxBox(ctx, -11, -63, 14, 6, npc.hairColor);
  ctx.fillStyle = INK;
  ctx.fillRect(0, -54, 2, 3);
}

function drawPixelHumanoidCameo(
  ctx: CanvasRenderingContext2D,
  npc: PixelNpcSpec,
  frame: number,
  excited: boolean
) {
  const isWalking = npc.behavior === 'walker';
  const isClapping = npc.behavior === 'clapper';
  const isCheering = npc.behavior === 'cheerer' || npc.behavior === 'kanonji';
  const isKanonji = npc.behavior === 'kanonji';
  const isSpirit = npc.behavior === 'spirit';

  // Snappy stepped Treasure DS background crowd cadence (matching 00:00-00:38!)
  const speedDiv = excited ? 6 : isWalking ? 8 : isClapping ? 11 : 12;
  const step = Math.floor((frame + npc.phaseOffset * 18) / speedDiv) % 4;
  const bobY = isSpirit
    ? Math.round(Math.sin(frame * 0.08 + npc.phaseOffset) * 5) - 6
    : isCheering
    ? step === 1 || step === 2
      ? excited
        ? -4
        : -2
      : 0
    : isClapping
    ? step === 1 || step === 3
      ? excited
        ? -2
        : -1
      : 0
    : isWalking
    ? step === 1 || step === 3
      ? -2
      : 0
    : step === 2
    ? -1
    : 0;

  if (isSpirit) {
    ctx.globalAlpha = 0.46 + Math.sin(frame * 0.07) * 0.1;
  } else {
    // Subtle background crowd depth softness so foreground fighters pop crisply just like in the video!
    ctx.globalAlpha = 0.9;
  }

  // Soft grounded oval shadow (matches the clip's Rukongai dirt shadows!)
  ctx.fillStyle = isSpirit ? 'rgba(255,255,255,0.16)' : 'rgba(24, 18, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 11, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, bobY);

  // 1. Don Kanonji flowing cape
  if (isKanonji) {
    const capeWave = step === 1 || step === 2 ? 4 : 0;
    pxBox(ctx, -13 - capeWave, -44, 13 + capeWave, 34, '#6b21a8', '#4c1d95');
  }

  // 2. Refined Anime-Proportioned Kimono Lower Robes / Legs & Sandals
  const stride = isWalking ? (step === 1 ? 4 : step === 3 ? -4 : 0) : 0;
  if (isClapping || (isCheering && !isKanonji && npc.prop !== 'bat')) {
    // Authentic Rukongai full-length kimono skirt with subtle fold shade & sandals!
    pxBox(ctx, -7, -25, 14, 22, npc.bottomColor, npc.bottomShade);
    ctx.fillStyle = npc.bottomShade;
    ctx.fillRect(-1, -24, 2, 20);
    pxBox(ctx, -6, -3, 4, 3, '#e2d8c5');
    pxBox(ctx, 2, -3, 4, 3, '#e2d8c5');
  } else {
    pxBox(ctx, -6 - stride, -23, 5, 20, npc.bottomColor, npc.bottomShade);
    pxBox(ctx, -7 - stride, -3, 6, 3, '#f1f5f9', '#94a3b8');
    pxBox(ctx, 1 + stride, -23, 5, 20, npc.bottomColor, npc.bottomShade);
    pxBox(ctx, 1 + stride, -3, 7, 3, '#f1f5f9', '#94a3b8');
  }

  // 3. Slimmer Traditional Kimono / Shihakusho Torso (matches Blade of Fate background proportions!)
  pxBox(ctx, -8, -47, 16, 24, npc.topColor, npc.topShade);
  // Crisp crossed kimono collar & obi sash
  ctx.fillStyle = '#ede8dc';
  ctx.fillRect(-2, -47, 4, 6);
  ctx.fillStyle = npc.sashColor;
  ctx.fillRect(-8, -28, 16, 4);

  // 4. Stepped Spectator Arms: Clapping in front of chest OR One-Arm Fist-Pump Cheer (00:00-00:38!)
  const cheerHigh = isCheering && (step === 1 || step === 2);
  if (isKanonji) {
    pxBox(ctx, -12, -43, 24, 6, npc.topColor, npc.topShade);
    if (cheerHigh) {
      ctx.fillStyle = '#ffe135';
      ctx.fillRect(-15, -54, 4, 4);
      ctx.fillRect(13, -52, 4, 4);
    }
  } else if (isClapping) {
    // Classic Blade of Fate Rukongai spectator clapping hands together in front of chest!
    const clapIn = step === 1 || step === 3;
    pxBox(ctx, -11, -43, 4, 12, npc.topColor, npc.topShade);
    pxBox(ctx, 7, -43, 4, 12, npc.topColor, npc.topShade);
    pxBox(ctx, clapIn ? -4 : -7, -37, 4, 4, npc.skinColor);
    pxBox(ctx, clapIn ? 0 : 3, -37, 4, 4, npc.skinColor);
  } else if (isCheering) {
    // Authentic single-arm raised fist-pump cheer (just like the tall Rukongai spectators in 00:00-00:38!)
    pxBox(ctx, -11, -43, 4, 13, npc.topColor, npc.topShade);
    const armY = cheerHigh ? -61 : -53;
    pxBox(ctx, 7, armY + 4, 4, 14, npc.topColor, npc.topShade);
    pxBox(ctx, 7, armY, 4, 4, npc.skinColor);

    if (npc.prop === 'sword') {
      pxBox(ctx, 9, armY - 22, 3, 20, '#e2e8f0', '#94a3b8');
      pxBox(ctx, 7, armY - 2, 7, 2, '#facc15');
    } else if (npc.prop === 'bat') {
      pxBox(ctx, 8, armY - 22, 4, 19, '#d97706', '#92400e');
    } else if (npc.prop === 'banner') {
      const wave = step === 1 || step === 2 ? 3 : 0;
      pxBox(ctx, 9, armY - 30, 2, 28, '#b45309');
      pxBox(ctx, 11, armY - 29 + wave, 14, 13, '#f8fafc', '#cbd5e1');
      ctx.fillStyle = npc.sashColor;
      ctx.fillRect(15, armY - 26 + wave, 6, 7);
    }
  } else if (npc.behavior === 'watcher') {
    pxBox(ctx, -10, -41, 20, 6, npc.topColor, npc.topShade);
  } else {
    pxBox(ctx, -11 + stride * 0.6, -44, 4, 14, npc.topColor, npc.topShade);
    pxBox(ctx, 7 - stride * 0.6, -44, 4, 14, npc.topColor, npc.topShade);
    if (npc.prop === 'sword') {
      pxBox(ctx, 9 - stride * 0.6, -32, 15, 3, '#e2e8f0', '#94a3b8');
    }
  }

  // 5. Refined Anime Pixel Head & Subtle Face
  pxBox(ctx, -5, -59, 10, 11, npc.skinColor, npc.skinShade);

  // Subtle expressive eyes
  ctx.fillStyle = INK;
  ctx.fillRect(1, -55, 2, 2);
  ctx.fillRect(-3, -55, 2, 2);

  // 6. Iconic Bleach Character Hairstyles / Masks / Hats (1px pixel-outlined!)
  if (npc.hair === 'bald') {
    // Ikkaku Madarame gleaming shaved head + red eye corner mark!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -60, 4, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, -56, 2, 2);
  } else if (npc.hair === 'spiky') {
    pxBox(ctx, -9, -65, 17, 6, npc.hairColor);
    pxBox(ctx, -10, -63, 4, 7, npc.hairColor);
    pxBox(ctx, 4, -67, 5, 4, npc.hairColor);
  } else if (npc.hair === 'pigtails') {
    pxBox(ctx, -8, -65, 16, 6, npc.hairColor);
    pxBox(ctx, -12, -60, 4, 10, npc.hairColor);
    pxBox(ctx, 7, -60, 4, 9, npc.hairColor);
  } else if (npc.hair === 'tallSpikes') {
    // Don Kanonji tall vertical hair + shades + goatee!
    pxBox(ctx, -8, -71, 16, 12, npc.hairColor);
    pxBox(ctx, -1, -57, 8, 4, '#facc15'); // shades!
    ctx.fillStyle = npc.hairColor;
    ctx.fillRect(1, -50, 4, 2);
  } else if (npc.hair === 'mustache') {
    // Tessai big glasses + mustache!
    pxBox(ctx, -8, -64, 16, 5, npc.hairColor);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, -57, 6, 4);
    ctx.fillStyle = INK;
    ctx.fillRect(1, -56, 4, 2);
    pxBox(ctx, -1, -52, 8, 3, npc.hairColor);
  } else if (npc.hair === 'hollowMask') {
    pxBox(ctx, -8, -62, 16, 14, '#f8fafc', '#cbd5e1');
    ctx.fillStyle = INK;
    ctx.fillRect(1, -57, 4, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-6, -59, 4, 2);
    ctx.fillRect(2, -52, 4, 2);
  } else if (npc.hair === 'pescheMask') {
    pxBox(ctx, -8, -64, 16, 16, '#f8fafc', '#cbd5e1');
    pxBox(ctx, -3, -68, 6, 4, '#f8fafc');
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(1, -57, 5, 3);
  } else if (npc.hair === 'quincyCap') {
    pxBox(ctx, -9, -66, 18, 6, '#f8fafc', '#cbd5e1');
    pxBox(ctx, -5, -67, 10, 3, '#0284c7');
    pxBox(ctx, 1, -61, 9, 2, '#0b0916'); // peaked visor
  } else if (npc.hair === 'bandana') {
    pxBox(ctx, -8, -65, 16, 6, npc.hairColor);
    pxBox(ctx, -8, -62, 16, 3, '#ef4444');
  } else if (npc.hair === 'feathered') {
    pxBox(ctx, -9, -65, 17, 7, npc.hairColor);
    pxBox(ctx, -10, -59, 4, 9, npc.hairColor);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, -58, 3, 2);
  } else if (npc.hair === 'cap') {
    pxBox(ctx, -8, -65, 16, 6, npc.sashColor);
    pxBox(ctx, 1, -61, 9, 2, npc.sashColor);
  } else if (npc.hair === 'strawHat') {
    pxBox(ctx, -13, -63, 26, 4, '#eab308', '#ca8a04');
    pxBox(ctx, -7, -67, 14, 4, '#facc15', '#ca8a04');
  } else {
    pxBox(ctx, -8, -65, 16, 6, npc.hairColor);
    pxBox(ctx, -9, -60, 3, 6, npc.hairColor);
  }

  ctx.restore();
}

const stageNpcRosterCache = new Map<string, PixelNpcSpec[]>();

export function drawStageNpcs(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  cameraX: number,
  frame: number,
  focusWorldX = 480,
  excited = false
): void {
  let npcs = stageNpcRosterCache.get(stage.id);
  if (!npcs) {
    npcs = getStageNpcRoster(stage);
    stageNpcRosterCache.set(stage.id, npcs);
  }
  if (npcs.length === 0) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const npc of npcs) {
    let worldX = npc.baseX;
    let facing: 1 | -1 = npc.dir;

    if (npc.behavior === 'cyclist') {
      const span = 1120;
      const offset = (frame * npc.speed * npc.dir + npc.baseX + span * 10) % span;
      worldX = offset - 80;
      facing = npc.dir;
    } else if (npc.behavior === 'walker' || npc.behavior === 'spirit' || npc.behavior === 'butterfly') {
      const minX = npc.patrolMin ?? 140;
      const maxX = npc.patrolMax ?? 820;
      const range = Math.max(40, maxX - minX);
      const raw = (frame * npc.speed + (npc.baseX - minX)) % (range * 2);
      if (raw <= range) {
        worldX = minX + raw;
        facing = 1;
      } else {
        worldX = maxX - (raw - range);
        facing = -1;
      }
    } else {
      facing = focusWorldX >= worldX ? 1 : -1;
    }

    const screenX = Math.round(worldX - cameraX * 0.88 - 40);
    if (screenX < -64 || screenX > 704) continue;

    ctx.save();
    ctx.translate(screenX, Math.round(npc.y));
    ctx.scale(facing * npc.scale, npc.scale);

    if (npc.behavior === 'butterfly') {
      drawPixelButterfly(ctx, npc, frame);
    } else if (npc.behavior === 'cyclist') {
      drawPixelCyclist(ctx, npc, frame);
    } else if (npc.behavior === 'kon') {
      drawPixelKon(ctx, frame, excited, npc.phaseOffset);
    } else {
      drawPixelHumanoidCameo(ctx, npc, frame, excited);
    }

    ctx.restore();
  }
  ctx.restore();
}
