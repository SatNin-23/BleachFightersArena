// Bleach: The Blade of Fate (Treasure / DS) Pixel-Art Fighter Sprite Pipeline
// Extracts all 24 authentic Bleach anime character models, chroma-keys and despills them,
// then bakes them into crisp Treasure-style cel-shaded pixel-art sprites with:
//   1. Quantized 15-bit Kubo cel-shading color ramps & vibrant contrast
//   2. Bold 1px dark-ink pixel outlines (#0b0916) so every fighter pops off the stage
//   3. Crisp cyan/Reiatsu-tinted pixel silhouette canvases for Blade of Fate Shunpo chains
//   4. Pure white impact-flash silhouette canvases

type KeyColor = 'green' | 'cyan' | 'magenta';

interface SheetSpec {
  url: string;
  key: KeyColor;
  fighters: string[];
}

const SPRITE_SHEETS: SheetSpec[] = [
  {
    url: '/src/assets/images/bleach_sprites_1_1796452467038.jpg',
    key: 'green',
    fighters: ['ichigo', 'rukia', 'byakuya', 'kenpachi'],
  },
  {
    url: '/src/assets/images/bleach_sprites_2_1796452467933.jpg',
    key: 'green',
    fighters: ['toshiro', 'renji', 'aizen', 'ulquiorra'],
  },
  {
    url: '/src/assets/images/bleach_sprites_3_1796452470938.jpg',
    key: 'green',
    fighters: ['grimmjow', 'uryu', 'orihime', 'chad'],
  },
  {
    url: '/src/assets/images/bleach_sprites_4_1796452473609.jpg',
    key: 'cyan',
    fighters: ['urahara', 'yoruichi', 'yamamoto', 'shunsui'],
  },
  {
    url: '/src/assets/images/bleach_sprites_5_1796452474611.jpg',
    key: 'magenta',
    fighters: ['gin', 'starrk', 'nelliel', 'shinji'],
  },
  {
    url: '/src/assets/images/bleach_sprites_6_1796452477621.jpg',
    key: 'green',
    fighters: ['mayuri', 'soifon', 'unohana', 'yhwach'],
  },
  {
    url: '/src/assets/images/bleach_sprites_7_1796537513519.jpg',
    key: 'green',
    fighters: ['ikkaku', 'harribel', 'kira'],
  },
  {
    url: '/src/assets/images/bleach_sprites_8_1796538546041.jpg',
    key: 'green',
    fighters: ['szayelaporro', 'nnoitra', 'kaien'],
  },
  {
    url: '/src/assets/images/bleach_sprites_9_1796539595662.jpg',
    key: 'green',
    fighters: ['tosen', 'hisagi', 'komamura', 'rangiku'],
  },
  {
    url: '/src/assets/images/bleach_sprites_10_1796541311655.jpg',
    key: 'green',
    fighters: ['ichibei'],
  },
];

// Canonical Bleach anime relative heights scaled to arcade proportions
// (~38–44% of the 360px logical screen height)
const CANONICAL_HEIGHT: Record<string, number> = {
  ichigo: 144,
  rukia: 130,
  byakuya: 148,
  kenpachi: 156,
  toshiro: 128,
  renji: 148,
  aizen: 150,
  ulquiorra: 144,
  grimmjow: 148,
  uryu: 144,
  orihime: 136,
  chad: 156,
  urahara: 148,
  yoruichi: 138,
  yamamoto: 152,
  shunsui: 150,
  gin: 146,
  starrk: 148,
  nelliel: 142,
  shinji: 144,
  mayuri: 148,
  soifon: 132,
  unohana: 138,
  yhwach: 156,
  ikkaku: 148,
  harribel: 146,
  kira: 144,
  szayelaporro: 148,
  nnoitra: 156,
  kaien: 146,
  tosen: 146,
  hisagi: 146,
  komamura: 160,
  rangiku: 142,
  ichibei: 158,
};

// Native pixel-art height matching Treasure's Bleach: The Blade of Fate DS sprite density (~82-96px tall)
const PIXEL_ART_HEIGHT: Record<string, number> = {
  ichigo: 88,
  rukia: 80,
  byakuya: 90,
  kenpachi: 94,
  toshiro: 78,
  renji: 90,
  aizen: 90,
  ulquiorra: 88,
  grimmjow: 90,
  uryu: 88,
  orihime: 84,
  chad: 94,
  urahara: 90,
  yoruichi: 84,
  yamamoto: 92,
  shunsui: 90,
  gin: 88,
  starrk: 90,
  nelliel: 86,
  shinji: 88,
  mayuri: 90,
  soifon: 82,
  unohana: 84,
  yhwach: 94,
  ikkaku: 90,
  harribel: 88,
  kira: 88,
  szayelaporro: 90,
  nnoitra: 94,
  kaien: 88,
  tosen: 88,
  hisagi: 88,
  komamura: 96,
  rangiku: 86,
  ichibei: 95,
};

export type WeaponArmSide = 'left' | 'right' | 'both';
export type WeaponArmRest = 'down' | 'up' | 'upForward' | 'forward' | 'cast';

export interface FighterWeaponArmConfig {
  side: WeaponArmSide;
  rest: WeaponArmRest;
  backArmMinYRatio: number;
  backArmMaxYRatio: number;
  frontArmMinYRatio: number;
  frontArmMaxYRatio: number;
}

// Verified directly against all 6 sprite sheets (bleach_sprites_1..6.jpg, all facing right):
// 'left' = backArm (character's right arm on left side of sprite) holds the weapon / armored fist
// 'right' = frontArm (right side of sprite) holds the weapon / raised combat guard
// 'both' = both real arms actively hold/fire the weapon or twin blades
const DEFAULT_LEFT_SWORD_ARM: FighterWeaponArmConfig = {
  side: 'left',
  rest: 'down',
  backArmMinYRatio: 0.2,
  backArmMaxYRatio: 0.63,
  frontArmMinYRatio: 0.22,
  frontArmMaxYRatio: 0.58,
};

export const FIGHTER_WEAPON_ARM_CONFIG: Record<string, FighterWeaponArmConfig> = {
  ichigo: DEFAULT_LEFT_SWORD_ARM,
  byakuya: DEFAULT_LEFT_SWORD_ARM,
  toshiro: DEFAULT_LEFT_SWORD_ARM,
  renji: DEFAULT_LEFT_SWORD_ARM,
  aizen: DEFAULT_LEFT_SWORD_ARM,
  ulquiorra: DEFAULT_LEFT_SWORD_ARM,
  grimmjow: DEFAULT_LEFT_SWORD_ARM,
  yamamoto: DEFAULT_LEFT_SWORD_ARM,
  gin: DEFAULT_LEFT_SWORD_ARM,
  nelliel: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.65,
    frontArmMinYRatio: 0.26,
    frontArmMaxYRatio: 0.6,
  },
  shinji: DEFAULT_LEFT_SWORD_ARM,
  mayuri: DEFAULT_LEFT_SWORD_ARM,
  unohana: DEFAULT_LEFT_SWORD_ARM,
  yhwach: DEFAULT_LEFT_SWORD_ARM,
  ikkaku: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.72,
    frontArmMinYRatio: 0.24,
    frontArmMaxYRatio: 0.58,
  },
  harribel: DEFAULT_LEFT_SWORD_ARM,
  kira: DEFAULT_LEFT_SWORD_ARM,
  szayelaporro: DEFAULT_LEFT_SWORD_ARM,
  nnoitra: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.76,
    frontArmMinYRatio: 0.26,
    frontArmMaxYRatio: 0.58,
  },
  kaien: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.76,
    frontArmMinYRatio: 0.24,
    frontArmMaxYRatio: 0.58,
  },
  tosen: DEFAULT_LEFT_SWORD_ARM,
  hisagi: {
    side: 'both',
    rest: 'down',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.74,
    frontArmMinYRatio: 0.25,
    frontArmMaxYRatio: 0.72,
  },
  komamura: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.72,
    frontArmMinYRatio: 0.24,
    frontArmMaxYRatio: 0.6,
  },
  rangiku: DEFAULT_LEFT_SWORD_ARM,
  ichibei: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.68,
    frontArmMinYRatio: 0.28,
    frontArmMaxYRatio: 0.62,
  },
  // Kenpachi's right arm (backArm) is raised UP on his shoulder holding his sword; lower left is haori coat
  kenpachi: {
    side: 'left',
    rest: 'up',
    backArmMinYRatio: 0.08,
    backArmMaxYRatio: 0.47,
    frontArmMinYRatio: 0.28,
    frontArmMaxYRatio: 0.58,
  },
  // Chad's giant armored Brazo Derecha arm hangs down to 74% height on the left (backArm)
  chad: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.14,
    backArmMaxYRatio: 0.74,
    frontArmMinYRatio: 0.22,
    frontArmMaxYRatio: 0.58,
  },
  // Urahara grips Benihime's hilt in right hand (backArm) and scabbard in left hand (frontArm)
  urahara: {
    side: 'left',
    rest: 'down',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.53,
    frontArmMinYRatio: 0.22,
    frontArmMaxYRatio: 0.56,
  },
  // Rukia holds white Sode no Shirayuki upright-forward on the right side (frontArm)
  rukia: {
    side: 'right',
    rest: 'upForward',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.55,
    frontArmMinYRatio: 0.0,
    frontArmMaxYRatio: 0.61,
  },
  // Yoruichi's raised combat arm is on the right (frontArm), rear arm chambered at waist (backArm)
  yoruichi: {
    side: 'right',
    rest: 'upForward',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.47,
    frontArmMinYRatio: 0.08,
    frontArmMaxYRatio: 0.46,
  },
  // Soi Fon's golden Suzumebachi stinger is on her raised right-side arm (frontArm)
  soifon: {
    side: 'right',
    rest: 'upForward',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.47,
    frontArmMinYRatio: 0.08,
    frontArmMaxYRatio: 0.46,
  },
  // Uryu holds his glowing Quincy Spirit Bow extended forward in frontArm & draws string with backArm
  uryu: {
    side: 'both',
    rest: 'forward',
    backArmMinYRatio: 0.16,
    backArmMaxYRatio: 0.46,
    frontArmMinYRatio: 0.0,
    frontArmMaxYRatio: 0.58,
  },
  // Starrk aims his dual Los Lobos pistols forward on the right side (frontArm)
  starrk: {
    side: 'both',
    rest: 'forward',
    backArmMinYRatio: 0.2,
    backArmMaxYRatio: 0.48,
    frontArmMinYRatio: 0.14,
    frontArmMaxYRatio: 0.48,
  },
  // Shunsui wields twin Katen Kyokotsu swords in BOTH real arms hanging down
  shunsui: {
    side: 'both',
    rest: 'down',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.62,
    frontArmMinYRatio: 0.22,
    frontArmMaxYRatio: 0.62,
  },
  // Orihime casts Shun Shun Rikka gracefully with both real arms
  orihime: {
    side: 'both',
    rest: 'cast',
    backArmMinYRatio: 0.22,
    backArmMaxYRatio: 0.58,
    frontArmMinYRatio: 0.2,
    frontArmMaxYRatio: 0.5,
  },
};

export function getFighterWeaponArmConfig(fighterId: string): FighterWeaponArmConfig {
  return FIGHTER_WEAPON_ARM_CONFIG[fighterId] ?? DEFAULT_LEFT_SWORD_ARM;
}

export interface ArticulatedPartSet {
  head: HTMLCanvasElement;
  torso: HTMLCanvasElement;
  backArm: HTMLCanvasElement;
  frontArm: HTMLCanvasElement;
  backThigh: HTMLCanvasElement;
  backShin: HTMLCanvasElement;
  frontThigh: HTMLCanvasElement;
  frontShin: HTMLCanvasElement;
}

export interface ProcessedFighterSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  ghostCanvas: HTMLCanvasElement; // Crisp Blade of Fate cyan-blue Shunpo afterimage silhouette
  parts: ArticulatedPartSet;
  flashParts: ArticulatedPartSet;
  /** Which real sprite arm holds the character's weapon / primary strike limb */
  weaponArmSide: WeaponArmSide;
  weaponArmRest: WeaponArmRest;
  /** Normalized anatomical joint pivot coordinates (0..1 of width / height) */
  neckXRatio: number;
  neckYRatio: number;
  backShoulderXRatio: number;
  frontShoulderXRatio: number;
  shoulderYRatio: number;
  hipXRatio: number;
  hipYRatio: number;
  backKneeXRatio: number;
  frontKneeXRatio: number;
  kneeYRatio: number;
  width: number;
  height: number;
  /** Horizontal pivot (0..1) aligned to character's feet/stance center */
  pivotXRatio: number;
  /** Target logical height in 640x360 world coordinates */
  targetHeight: number;
}

const spriteCache = new Map<string, ProcessedFighterSprite>();
let preloaded = false;

function isStrongKeyPixel(r: number, g: number, b: number, key: KeyColor): boolean {
  if (key === 'green') {
    return g > 135 && g - Math.max(r, b) > 52;
  }
  if (key === 'cyan') {
    return g > 135 && b > 135 && Math.min(g, b) - r > 52;
  }
  return r > 135 && b > 135 && Math.min(r, b) - g > 52;
}

function getKeySpill(r: number, g: number, b: number, key: KeyColor): number {
  if (key === 'green') return Math.max(0, g - Math.max(r, b));
  if (key === 'cyan') return Math.max(0, Math.min(g, b) - r);
  return Math.max(0, Math.min(r, b) - g);
}

/**
 * Bakes a cropped anime sprite into an authentic Treasure / Bleach: The Blade of Fate
 * DS pixel-art sprite: crisp 80–94px pixel grid, 15-bit Kubo cel-shaded palette quantization,
 * saturation/contrast punch, and a bold 1px ink-black outer pixel outline!
 */
function bakeBladeOfFatePixelSprite(
  src: HTMLCanvasElement,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  targetPixelH: number
): HTMLCanvasElement {
  const pad = 3; // room for crisp outer ink outline on all sides
  const innerH = Math.max(96, Math.round(targetPixelH * 2));
  const innerW = Math.max(48, Math.round((srcW / srcH) * innerH));
  const outW = innerW + pad * 2;
  const outH = innerH + pad * 2;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!octx) return out;

  // Step 1: Crisp HD downsample preserving facial details, hair, and weapon edges
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(src, srcX, srcY, srcW, srcH, pad, pad, innerW, innerH);

  const imgData = octx.getImageData(0, 0, outW, outH);
  const d = imgData.data;
  const total = outW * outH;
  const opaque = new Uint8Array(total);

  // Step 2: Hard alpha threshold + 15-bit Kubo Cel-Shading Palette Quantization & Vibrant Contrast
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const a = d[o + 3];
    if (a < 118) {
      d[o + 3] = 0;
      continue;
    }
    opaque[i] = 1;
    d[o + 3] = 255;

    let r = d[o];
    let g = d[o + 1];
    let b = d[o + 2];

    // Slight anime cel-contrast & saturation boost (Treasure DS vivid 15-bit look)
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const satBoost = 1.18;
    r = luma + (r - luma) * satBoost;
    g = luma + (g - luma) * satBoost;
    b = luma + (b - luma) * satBoost;

    // Gentle S-curve contrast so dark Shihakusho blacks & bright hair highlights pop crisply
    const contrast = (c: number) => {
      const n = Math.max(0, Math.min(255, c));
      const centered = (n - 124) * 1.14 + 124;
      return Math.max(0, Math.min(255, centered));
    };
    r = contrast(r);
    g = contrast(g);
    b = contrast(b);

    // Quantize to crisp 15-bit Nintendo DS cel-shading steps (step size 16)
    const quant = (c: number) => Math.min(255, Math.round(c / 16) * 16);
    d[o] = quant(r);
    d[o + 1] = quant(g);
    d[o + 2] = quant(b);
  }

  // Step 3: Crisp anime dark-ink outline around the entire sprite silhouette
  const outlineMask = new Uint8Array(total);
  for (let y = 2; y < outH - 2; y++) {
    for (let x = 2; x < outW - 2; x++) {
      const idx = y * outW + x;
      if (opaque[idx]) continue;
      if (
        opaque[idx - 1] ||
        opaque[idx + 1] ||
        opaque[idx - outW] ||
        opaque[idx + outW] ||
        opaque[idx - 2] ||
        opaque[idx + 2] ||
        opaque[idx - outW * 2] ||
        opaque[idx + outW * 2]
      ) {
        outlineMask[idx] = 1;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (outlineMask[i]) {
      const o = i * 4;
      d[o] = 11; // Deep anime ink outline (#0b0916)
      d[o + 1] = 9;
      d[o + 2] = 22;
      d[o + 3] = 255;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}

function extractFighterFromSheet(
  img: HTMLImageElement,
  col: number,
  numCols: number,
  key: KeyColor,
  fighterId: string
): ProcessedFighterSprite | null {
  const fullW = img.naturalWidth;
  const fullH = img.naturalHeight;
  if (fullW <= 0 || fullH <= 0) return null;

  const cellW = Math.floor(fullW / numCols);
  const trimLeft = col === 0 ? 2 : Math.max(5, Math.round(fullW * 0.0055));
  const trimRight = col === numCols - 1 ? 2 : Math.max(5, Math.round(fullW * 0.0055));
  const sx = col * cellW + trimLeft;
  const sw = cellW - trimLeft - trimRight;
  const sy = 2;
  const sh = fullH - 4;
  if (sw <= 16 || sh <= 16) return null;

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;

  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = wctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const total = sw * sh;

  // 1. Mark candidate chroma-key pixels
  const isCandidate = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (isStrongKeyPixel(data[o], data[o + 1], data[o + 2], key)) {
      isCandidate[i] = 1;
    }
  }

  // 2. Connected-component BFS to cleanly extract fighter silhouette
  const visited = new Uint8Array(total);
  const isBackground = new Uint8Array(total);
  const queue = new Int32Array(total);
  const compPixels = new Int32Array(total);

  for (let idx = 0; idx < total; idx++) {
    if (!isCandidate[idx] || visited[idx]) continue;

    let qHead = 0;
    let qTail = 0;
    let compLen = 0;
    let touchesBorder = false;

    queue[qTail++] = idx;
    visited[idx] = 1;

    while (qHead < qTail) {
      const cur = queue[qHead++];
      compPixels[compLen++] = cur;
      const cx = cur % sw;
      const cy = (cur - cx) / sw;
      if (cx === 0 || cx === sw - 1 || cy === 0 || cy === sh - 1) {
        touchesBorder = true;
      }

      if (cx > 0) {
        const n = cur - 1;
        if (isCandidate[n] && !visited[n]) {
          visited[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cx < sw - 1) {
        const n = cur + 1;
        if (isCandidate[n] && !visited[n]) {
          visited[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy > 0) {
        const n = cur - sw;
        if (isCandidate[n] && !visited[n]) {
          visited[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy < sh - 1) {
        const n = cur + sw;
        if (isCandidate[n] && !visited[n]) {
          visited[n] = 1;
          queue[qTail++] = n;
        }
      }
    }

    if (touchesBorder || compLen >= 60) {
      for (let k = 0; k < compLen; k++) {
        isBackground[compPixels[k]] = 1;
      }
    }
  }

  // 3. Apply transparency + fringe despill
  for (let i = 0; i < total; i++) {
    if (isBackground[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < sh - 1; y++) {
      for (let x = 1; x < sw - 1; x++) {
        const idx = y * sw + x;
        const o = idx * 4;
        if (data[o + 3] === 0) continue;

        const nearBg =
          data[(idx - 1) * 4 + 3] < 40 ||
          data[(idx + 1) * 4 + 3] < 40 ||
          data[(idx - sw) * 4 + 3] < 40 ||
          data[(idx + sw) * 4 + 3] < 40;

        if (!nearBg) continue;

        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const spill = getKeySpill(r, g, b, key);

        if (spill > 16) {
          if (key === 'green') {
            data[o + 1] = Math.min(g, Math.max(r, b));
          } else if (key === 'cyan') {
            const cap = Math.round(r + spill * 0.2);
            data[o + 1] = Math.min(g, cap);
            data[o + 2] = Math.min(b, cap);
          } else {
            const cap = Math.round(g + spill * 0.2);
            data[o] = Math.min(r, cap);
            data[o + 2] = Math.min(b, cap);
          }

          if (spill > 34) {
            data[o + 3] = Math.max(0, Math.round(data[o + 3] * (1 - (spill - 34) / 75)));
          }
        }
      }
    }
  }

  // 4. Tight bounding box
  let minX = sw;
  let maxX = 0;
  let minY = sh;
  let maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  // Foot-zone horizontal pivot
  const footStartY = Math.max(minY, Math.floor(maxY - (maxY - minY) * 0.14));
  let footSumX = 0;
  let footCount = 0;
  for (let y = footStartY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * sw + x) * 4 + 3] > 40) {
        footSumX += x - minX;
        footCount++;
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const pivotXRatio =
    footCount > 10 ? Math.max(0.28, Math.min(0.72, footSumX / footCount / cropW)) : 0.5;

  // 5. Bake authentic Treasure / Bleach: The Blade of Fate DS pixel-art sprite!
  const spriteCanvas = bakeBladeOfFatePixelSprite(
    work,
    minX,
    minY,
    cropW,
    cropH,
    PIXEL_ART_HEIGHT[fighterId] ?? 88
  );
  const pW = spriteCanvas.width;
  const pH = spriteCanvas.height;

  // Pure white hit-flash pixel silhouette
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = pW;
  flashCanvas.height = pH;
  const fctx = flashCanvas.getContext('2d');
  if (fctx) {
    fctx.imageSmoothingEnabled = false;
    fctx.drawImage(spriteCanvas, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, pW, pH);
  }

  // Signature Blade of Fate electric-cyan Shunpo Flash-Step pixel silhouette!
  const ghostCanvas = document.createElement('canvas');
  ghostCanvas.width = pW;
  ghostCanvas.height = pH;
  const gctx = ghostCanvas.getContext('2d');
  if (gctx) {
    gctx.imageSmoothingEnabled = false;
    gctx.drawImage(spriteCanvas, 0, 0);
    gctx.globalCompositeOperation = 'source-in';
    const grad = gctx.createLinearGradient(0, 0, 0, pH);
    grad.addColorStop(0, '#9beeff');
    grad.addColorStop(0.55, '#38bdf8');
    grad.addColorStop(1, '#1d4ed8');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, pW, pH);
  }

  // 6. Seamless 8-part anatomical cutout segmentation (ZERO change to character artwork!)
  const {
    parts,
    neckXRatio,
    neckYRatio,
    backShoulderXRatio,
    frontShoulderXRatio,
    shoulderYRatio,
    hipXRatio,
    hipYRatio,
    backKneeXRatio,
    frontKneeXRatio,
    kneeYRatio,
  } = buildArticulatedParts(spriteCanvas, pivotXRatio, fighterId);

  const tintPart = (srcPart: HTMLCanvasElement, mode: 'flash' | 'ghost'): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = srcPart.width;
    out.height = srcPart.height;
    const octx = out.getContext('2d');
    if (octx) {
      octx.imageSmoothingEnabled = false;
      octx.drawImage(srcPart, 0, 0);
      octx.globalCompositeOperation = 'source-in';
      if (mode === 'flash') {
        octx.fillStyle = '#ffffff';
      } else {
        const grad = octx.createLinearGradient(0, 0, 0, srcPart.height);
        grad.addColorStop(0, '#9beeff');
        grad.addColorStop(0.55, '#38bdf8');
        grad.addColorStop(1, '#1d4ed8');
        octx.fillStyle = grad;
      }
      octx.fillRect(0, 0, srcPart.width, srcPart.height);
    }
    return out;
  };

  const makeTintedSet = (mode: 'flash' | 'ghost'): ArticulatedPartSet => ({
    head: tintPart(parts.head, mode),
    torso: tintPart(parts.torso, mode),
    backArm: tintPart(parts.backArm, mode),
    frontArm: tintPart(parts.frontArm, mode),
    backThigh: tintPart(parts.backThigh, mode),
    backShin: tintPart(parts.backShin, mode),
    frontThigh: tintPart(parts.frontThigh, mode),
    frontShin: tintPart(parts.frontShin, mode),
  });

  const flashParts = makeTintedSet('flash');

  const armCfg = getFighterWeaponArmConfig(fighterId);

  return {
    canvas: spriteCanvas,
    flashCanvas,
    ghostCanvas,
    parts,
    flashParts,
    weaponArmSide: armCfg.side,
    weaponArmRest: armCfg.rest,
    neckXRatio,
    neckYRatio,
    backShoulderXRatio,
    frontShoulderXRatio,
    shoulderYRatio,
    hipXRatio,
    hipYRatio,
    backKneeXRatio,
    frontKneeXRatio,
    kneeYRatio,
    width: pW,
    height: pH,
    pivotXRatio,
    targetHeight: CANONICAL_HEIGHT[fighterId] ?? 144,
  };
}

/**
 * Splits a baked pixel-art fighter sprite into 8 seamless overlapping anatomical layers
 * (head, torso, backArm, frontArm, backThigh, backShin, frontThigh, frontShin)
 * using the silhouette's real neck, chest/shoulder, hip, knee, and foot-gap geometry.
 * At rest (0° rotations), compositing all 8 layers reproduces the exact original sprite!
 */
function buildArticulatedParts(
  spriteCanvas: HTMLCanvasElement,
  pivotXRatio: number,
  fighterId: string
): {
  parts: ArticulatedPartSet;
  neckXRatio: number;
  neckYRatio: number;
  backShoulderXRatio: number;
  frontShoulderXRatio: number;
  shoulderYRatio: number;
  hipXRatio: number;
  hipYRatio: number;
  backKneeXRatio: number;
  frontKneeXRatio: number;
  kneeYRatio: number;
} {
  const w = spriteCanvas.width;
  const h = spriteCanvas.height;
  const sctx = spriteCanvas.getContext('2d', { willReadFrequently: true });

  const makeBlank = () => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  const head = makeBlank();
  const torso = makeBlank();
  const backArm = makeBlank();
  const frontArm = makeBlank();
  const backThigh = makeBlank();
  const backShin = makeBlank();
  const frontThigh = makeBlank();
  const frontShin = makeBlank();

  if (!sctx) {
    return {
      parts: { head, torso, backArm, frontArm, backThigh, backShin, frontThigh, frontShin },
      neckXRatio: pivotXRatio,
      neckYRatio: 0.24,
      backShoulderXRatio: Math.max(0.2, pivotXRatio - 0.14),
      frontShoulderXRatio: Math.min(0.8, pivotXRatio + 0.14),
      shoulderYRatio: 0.3,
      hipXRatio: pivotXRatio,
      hipYRatio: 0.56,
      backKneeXRatio: Math.max(0.2, pivotXRatio - 0.1),
      frontKneeXRatio: Math.min(0.8, pivotXRatio + 0.1),
      kneeYRatio: 0.77,
    };
  }

  const src = sctx.getImageData(0, 0, w, h);
  const d = src.data;

  // 1. Detect true head horizontal center (y = 8%..20%, biased near stance center so side blades don't pull it!)
  const yHeadMin = Math.floor(h * 0.07);
  const yHeadMax = Math.floor(h * 0.21);
  const searchMinX = Math.max(0, Math.floor(w * (pivotXRatio - 0.34)));
  const searchMaxX = Math.min(w - 1, Math.ceil(w * (pivotXRatio + 0.34)));
  let headSumX = 0;
  let headCount = 0;
  for (let y = yHeadMin; y <= yHeadMax; y++) {
    for (let x = searchMinX; x <= searchMaxX; x++) {
      if (d[(y * w + x) * 4 + 3] > 128) {
        headSumX += x;
        headCount++;
      }
    }
  }
  const neckX = headCount > 8 ? Math.round(headSumX / headCount) : Math.round(w * pivotXRatio);

  // Tuned neck ratio for tall hair/headdress characters vs standard proportions
  const neckRatioBase =
    fighterId === 'kenpachi'
      ? 0.28
      : fighterId === 'mayuri' || fighterId === 'nelliel'
      ? 0.27
      : fighterId === 'shunsui' || fighterId === 'urahara'
      ? 0.24
      : 0.22;
  const neckY = Math.round(h * neckRatioBase);
  const hipY = Math.round(h * 0.55);
  const shoulderY = Math.round(neckY + (hipY - neckY) * 0.22);
  const kneeY = Math.round(h * 0.77);

  // 2. Measure true torso chest width to locate exact left/right shoulder pivots
  const chestY0 = Math.max(neckY + 2, Math.floor(h * 0.32));
  const chestY1 = Math.min(hipY - 2, Math.floor(h * 0.48));
  const chestBandHalf = Math.max(8, Math.round(w * 0.36));
  let chestMinX = w;
  let chestMaxX = 0;
  for (let y = chestY0; y <= chestY1; y++) {
    for (let x = Math.max(0, neckX - chestBandHalf); x <= Math.min(w - 1, neckX + chestBandHalf); x++) {
      if (d[(y * w + x) * 4 + 3] > 128) {
        if (x < chestMinX) chestMinX = x;
        if (x > chestMaxX) chestMaxX = x;
      }
    }
  }
  const measuredChestSpan = chestMaxX > chestMinX ? chestMaxX - chestMinX : Math.round(w * 0.4);
  const coreHalfW = Math.max(6, Math.min(Math.round(w * 0.17), Math.round(measuredChestSpan * 0.32)));
  const backShoulderX = Math.max(3, neckX - coreHalfW);
  const frontShoulderX = Math.min(w - 4, neckX + coreHalfW);

  // 3. Detect true horizontal split between back leg and front leg in the foot/shin zone (y = 74%..96%)
  const footY0 = Math.floor(h * 0.74);
  const footY1 = Math.floor(h * 0.96);
  let footMinX = w;
  let footMaxX = 0;
  for (let y = footY0; y <= footY1; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 128) {
        if (x < footMinX) footMinX = x;
        if (x > footMaxX) footMaxX = x;
      }
    }
  }
  const footMidX = footMaxX > footMinX ? Math.round((footMinX + footMaxX) * 0.5) : Math.round(w * pivotXRatio);
  let bestSplitX = footMidX;
  let minColDensity = Infinity;
  const splitSpan = Math.max(4, Math.round(w * 0.14));
  for (let x = Math.max(2, footMidX - splitSpan); x <= Math.min(w - 3, footMidX + splitSpan); x++) {
    let colCount = 0;
    for (let y = footY0; y <= footY1; y++) {
      if (d[(y * w + x) * 4 + 3] > 128) colCount++;
    }
    const score = colCount + Math.abs(x - footMidX) * 0.08;
    if (score < minColDensity) {
      minColDensity = score;
      bestSplitX = x;
    }
  }

  // Measure horizontal center of mass for both knees around kneeY ± 4px so shins hinge cleanly!
  let backKneeSumX = 0;
  let backKneeCnt = 0;
  let frontKneeSumX = 0;
  let frontKneeCnt = 0;
  for (let y = Math.max(hipY, kneeY - 4); y <= Math.min(h - 1, kneeY + 4); y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 128) {
        if (x <= bestSplitX) {
          backKneeSumX += x;
          backKneeCnt++;
        } else {
          frontKneeSumX += x;
          frontKneeCnt++;
        }
      }
    }
  }
  const backKneeX = backKneeCnt > 4 ? Math.round(backKneeSumX / backKneeCnt) : Math.max(2, bestSplitX - 6);
  const frontKneeX = frontKneeCnt > 4 ? Math.round(frontKneeSumX / frontKneeCnt) : Math.min(w - 3, bestSplitX + 6);

  // Head horizontal bounding radius (protects tall side weapons like Rukia's blade tip & Uryu's bow!)
  const headHalfW = Math.max(
    11,
    Math.round(
      w *
        (fighterId === 'shunsui' || fighterId === 'mayuri' || fighterId === 'nelliel'
          ? 0.34
          : fighterId === 'kenpachi' || fighterId === 'yhwach' || fighterId === 'orihime'
          ? 0.3
          : 0.25)
    )
  );

  const hCtx = head.getContext('2d')!;
  const tCtx = torso.getContext('2d')!;
  const baCtx = backArm.getContext('2d')!;
  const faCtx = frontArm.getContext('2d')!;
  const btCtx = backThigh.getContext('2d')!;
  const bsCtx = backShin.getContext('2d')!;
  const ftCtx = frontThigh.getContext('2d')!;
  const fsCtx = frontShin.getContext('2d')!;

  const hImg = hCtx.createImageData(w, h);
  const tImg = tCtx.createImageData(w, h);
  const baImg = baCtx.createImageData(w, h);
  const faImg = faCtx.createImageData(w, h);
  const btImg = btCtx.createImageData(w, h);
  const bsImg = bsCtx.createImageData(w, h);
  const ftImg = ftCtx.createImageData(w, h);
  const fsImg = fsCtx.createImageData(w, h);

  const copyPx = (dst: Uint8ClampedArray, idx4: number) => {
    dst[idx4] = d[idx4];
    dst[idx4 + 1] = d[idx4 + 1];
    dst[idx4 + 2] = d[idx4 + 2];
    dst[idx4 + 3] = d[idx4 + 3];
  };

  const ov = Math.max(1, Math.round(h / 90));
  const armCfg = getFighterWeaponArmConfig(fighterId);
  const backArmMinY = Math.round(h * armCfg.backArmMinYRatio);
  const backArmMaxY = Math.round(h * armCfg.backArmMaxYRatio);
  const frontArmMinY = Math.round(h * armCfg.frontArmMinYRatio);
  const frontArmMaxY = Math.round(h * armCfg.frontArmMaxYRatio);
  const isChad = fighterId === 'chad';
  const isKenpachi = fighterId === 'kenpachi';
  const backArmRightEdge = backShoulderX + (isChad ? 4 : 2) * ov;
  const frontArmLeftEdge = frontShoulderX - 2 * ov;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx4 = (y * w + x) * 4;
      if (d[idx4 + 3] === 0) continue;

      let assigned = false;
      const inHeadX = Math.abs(x - neckX) <= headHalfW;
      const isHeadPx = y <= neckY + 2 * ov && inHeadX;

      // 1. Head layer (top down to neckY overlap for seamless nodding!)
      if (isHeadPx) {
        copyPx(hImg.data, idx4);
        assigned = true;
      }

      // 2. Central Torso core (neckY down to hipY, spanning between both shoulders with seamless overlap)
      if (y >= neckY - ov && y <= hipY + 3 * ov && x >= backShoulderX - 2 * ov && x <= frontShoulderX + 2 * ov) {
        copyPx(tImg.data, idx4);
        assigned = true;
      }

      // 3. Back Arm & Front Arm layers
      const isKenpachiBladeTip = isKenpachi && !isHeadPx && y <= neckY + 3 * ov && x > neckX + headHalfW;
      const isBackArmPx =
        (!isHeadPx && y >= backArmMinY && y <= backArmMaxY && x <= backArmRightEdge) || isKenpachiBladeTip;
      const isFrontArmPx =
        !isHeadPx && !isKenpachiBladeTip && y >= frontArmMinY && y <= frontArmMaxY && x >= frontArmLeftEdge;

      if (isBackArmPx) {
        copyPx(baImg.data, idx4);
        assigned = true;
      }
      if (isFrontArmPx) {
        copyPx(faImg.data, idx4);
        assigned = true;
      }

      // 4. Two-Segment Articulated Legs (Thighs + Knee-Hinged Shins with joint overlap)
      const excludeOuterBackArmFromThigh =
        isBackArmPx && x < backShoulderX - (isChad ? 1 : 3) * ov && y <= backArmMaxY - ov;
      const excludeOuterFrontArmFromThigh =
        isFrontArmPx && x > frontShoulderX + 3 * ov && y <= frontArmMaxY - ov;

      if (y >= hipY - 2 * ov && y <= kneeY + 3 * ov) {
        if (x <= bestSplitX + 2 * ov && !excludeOuterBackArmFromThigh) {
          copyPx(btImg.data, idx4);
          assigned = true;
        }
        if (x >= bestSplitX - 2 * ov && !excludeOuterFrontArmFromThigh) {
          copyPx(ftImg.data, idx4);
          assigned = true;
        }
      }
      if (y >= kneeY - 2 * ov) {
        if (x <= bestSplitX + 2 * ov) {
          copyPx(bsImg.data, idx4);
          assigned = true;
        }
        if (x >= bestSplitX - 2 * ov) {
          copyPx(fsImg.data, idx4);
          assigned = true;
        }
      }

      // 5. Zero-gap coverage fallback (guarantees 100% original sprite fidelity at rest for coats/hair/ribbons!)
      if (!assigned) {
        if (y <= neckY + 2 * ov) {
          copyPx(hImg.data, idx4);
        } else if (y <= hipY + 2 * ov) {
          copyPx(tImg.data, idx4);
        } else if (y <= kneeY + 2 * ov) {
          copyPx(x <= bestSplitX ? btImg.data : ftImg.data, idx4);
        } else {
          copyPx(x <= bestSplitX ? bsImg.data : fsImg.data, idx4);
        }
      }
    }
  }

  hCtx.putImageData(hImg, 0, 0);
  tCtx.putImageData(tImg, 0, 0);
  baCtx.putImageData(baImg, 0, 0);
  faCtx.putImageData(faImg, 0, 0);
  btCtx.putImageData(btImg, 0, 0);
  bsCtx.putImageData(bsImg, 0, 0);
  ftCtx.putImageData(ftImg, 0, 0);
  fsCtx.putImageData(fsImg, 0, 0);

  return {
    parts: { head, torso, backArm, frontArm, backThigh, backShin, frontThigh, frontShin },
    neckXRatio: neckX / w,
    neckYRatio: neckY / h,
    backShoulderXRatio: backShoulderX / w,
    frontShoulderXRatio: frontShoulderX / w,
    shoulderYRatio: shoulderY / h,
    hipXRatio: bestSplitX / w,
    hipYRatio: hipY / h,
    backKneeXRatio: backKneeX / w,
    frontKneeXRatio: frontKneeX / w,
    kneeYRatio: kneeY / h,
  };
}

interface PendingExtraction {
  img: HTMLImageElement;
  col: number;
  numCols: number;
  sheetKey: KeyColor;
  fighterId: string;
}

const pendingExtractions = new Map<string, PendingExtraction>();

export function preloadFighterSprites(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;

  for (const sheet of SPRITE_SHEETS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const numCols = sheet.fighters.length;
      sheet.fighters.forEach((fighterId, col) => {
        if (!spriteCache.has(fighterId)) {
          pendingExtractions.set(fighterId, {
            img,
            col,
            numCols,
            sheetKey: sheet.key,
            fighterId,
          });
        }
      });
    };
    img.src = sheet.url;
  }
}

export function getProcessedFighterSprite(fighterId: string): ProcessedFighterSprite | null {
  if (!preloaded) preloadFighterSprites();
  const cached = spriteCache.get(fighterId);
  if (cached) return cached;

  // On-demand priority extraction for fighters currently on screen
  const pending = pendingExtractions.get(fighterId);
  if (pending) {
    pendingExtractions.delete(fighterId);
    const processed = extractFighterFromSheet(
      pending.img,
      pending.col,
      pending.numCols,
      pending.sheetKey,
      pending.fighterId
    );
    if (processed) {
      spriteCache.set(fighterId, processed);
      return processed;
    }
  }
  return null;
}
