// Preloader & image cache for all 14 high-resolution Bleach anime stage artworks.
// Images live in /src/assets/images/ and are copied into dist/src/assets on build.

export const STAGE_IMAGE_URLS: Record<string, string> = {
  karakura: '/src/assets/images/stage_karakura_town_1796447529675.jpg',
  seireitei: '/src/assets/images/stage_seireitei_courtyard_1796447531020.jpg',
  sokyoku: '/src/assets/images/stage_sokyoku_hill_1796447531878.jpg',
  'hueco-mundo': '/src/assets/images/stage_hueco_mundo_1796447534130.jpg',
  'las-noches': '/src/assets/images/stage_las_noches_1796447533834.jpg',
  'fake-karakura': '/src/assets/images/stage_fake_karakura_1796447536947.jpg',
  dangai: '/src/assets/images/stage_dangai_precipice_1796447535548.jpg',
  wahrwelt: '/src/assets/images/stage_wahrwelt_1796447557952.jpg',
  'urahara-shop': '/src/assets/images/stage_urahara_arena_1796447559825.jpg',
  muken: '/src/assets/images/stage_muken_prison_1796447560746.jpg',
  'inner-world': '/src/assets/images/stage_inner_world_1796447561969.jpg',
  silbern: '/src/assets/images/stage_wandenreich_silbern_1796447562459.jpg',
  'soul-king-palace': '/src/assets/images/stage_soul_king_palace_1796447564522.jpg',
  rukongai: '/src/assets/images/stage_rukongai_district_1796447565278.jpg',
};

const imageCache: Record<string, HTMLImageElement> = {};
const loadedFlags: Record<string, boolean> = {};
let preloaded = false;

export function preloadStageArt(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  for (const [stageId, url] of Object.entries(STAGE_IMAGE_URLS)) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedFlags[stageId] = true;
    };
    img.src = url;
    imageCache[stageId] = img;
  }
}

export function getStageImage(stageId: string): HTMLImageElement | null {
  if (!preloaded) preloadStageArt();
  const img = imageCache[stageId];
  if (img && loadedFlags[stageId] && img.naturalWidth > 0) {
    return img;
  }
  return null;
}
