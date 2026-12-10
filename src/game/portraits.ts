export interface PortraitSpec {
  sheetUrl: string;
  col: 0 | 1;
  row: 0 | 1;
  single?: boolean;
}

const FIGHTER_PORTRAIT_IDS = [
  'ichigo',
  'rukia',
  'byakuya',
  'kenpachi',
  'toshiro',
  'renji',
  'aizen',
  'ulquiorra',
  'grimmjow',
  'uryu',
  'orihime',
  'chad',
  'urahara',
  'yoruichi',
  'yamamoto',
  'shunsui',
  'gin',
  'starrk',
  'nelliel',
  'shinji',
  'mayuri',
  'soifon',
  'unohana',
  'yhwach',
  'ikkaku',
  'harribel',
  'kira',
  'szayelaporro',
  'nnoitra',
  'kaien',
  'tosen',
  'hisagi',
  'komamura',
  'rangiku',
  'ichibei',
] as const;

const PORTRAIT_VERSION = '2';

export const PORTRAIT_MAP: Record<string, PortraitSpec> = Object.fromEntries(
  FIGHTER_PORTRAIT_IDS.map((id) => [
    id,
    { sheetUrl: `/assets/portraits/${id}.jpg?v=${PORTRAIT_VERSION}`, col: 0, row: 0, single: true },
  ])
);

const imageCache = new Map<string, HTMLImageElement>();

export function preloadPortraitSheets(): void {
  if (typeof window === 'undefined') return;
  for (const id of FIGHTER_PORTRAIT_IDS) {
    const url = `/assets/portraits/${id}.jpg?v=${PORTRAIT_VERSION}`;
    if (!imageCache.has(url)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      imageCache.set(url, img);
    }
  }
}

export function getLoadedPortraitImage(fighterId: string): {
  img: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
} | null {
  const spec = PORTRAIT_MAP[fighterId];
  if (!spec) return null;
  let img = imageCache.get(spec.sheetUrl);
  if (!img && typeof window !== 'undefined') {
    img = new Image();
    img.src = spec.sheetUrl;
    imageCache.set(spec.sheetUrl, img);
  }
  if (!img || !img.complete || img.naturalWidth === 0) return null;

  return {
    img,
    sx: 0,
    sy: 0,
    sw: img.naturalWidth,
    sh: img.naturalHeight,
  };
}
