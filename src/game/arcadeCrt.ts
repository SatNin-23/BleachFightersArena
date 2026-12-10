// Authentic 1991 Capcom CPS-1 240p Low-Res Pixelation & CRT Phosphor Post-Processor
// Renders the 640×360 logical game world through a crisp 240p arcade buffer (426×240)
// with nearest-neighbor upscaling, horizontal scanlines, subtle RGB aperture grille,
// warm CRT phosphor bloom, and curved tube edge vignette.

export const CRT_BUFFER_W = 426; // Authentic 240p widescreen arcade resolution (16:9 equivalent of CPS-1 384×224)
export const CRT_BUFFER_H = 240;

let lowResCanvas: HTMLCanvasElement | null = null;
let lowResCtx: CanvasRenderingContext2D | null = null;
let scanlinePatternCanvas: HTMLCanvasElement | null = null;

function ensureLowResBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!lowResCanvas) {
    lowResCanvas = document.createElement('canvas');
    lowResCanvas.width = CRT_BUFFER_W;
    lowResCanvas.height = CRT_BUFFER_H;
    lowResCtx = lowResCanvas.getContext('2d', { alpha: false });
  }
  if (!lowResCanvas || !lowResCtx) return null;
  return { canvas: lowResCanvas, ctx: lowResCtx };
}

/**
 * Returns the 426×240 low-res arcade raster context so battle scenes can render
 * directly at native 240p (~20× fewer pixels than 1080p) before CRT presentation.
 */
export function getArcadeRasterContext(): CanvasRenderingContext2D | null {
  const buf = ensureLowResBuffer();
  if (!buf) return null;
  buf.ctx.imageSmoothingEnabled = false;
  return buf.ctx;
}

function ensureScanlineOverlay(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (
    scanlinePatternCanvas &&
    scanlinePatternCanvas.width === width &&
    scanlinePatternCanvas.height === height
  ) {
    return scanlinePatternCanvas;
  }

  const ov = document.createElement('canvas');
  ov.width = width;
  ov.height = height;
  const octx = ov.getContext('2d');
  if (!octx) return null;

  // 1. Authentic 240p CRT Horizontal Scanline Gaps (4.5px per logical 240p line on 1080p)
  const linePitch = height / CRT_BUFFER_H; // 4.5px at 1080p
  const gapH = Math.max(1, Math.floor(linePitch * 0.36));
  const beamOff = Math.floor(linePitch * 0.45);
  octx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  for (let row = 0; row < CRT_BUFFER_H; row++) {
    octx.fillRect(0, Math.round(row * linePitch), width, gapH);
  }
  octx.fillStyle = 'rgba(255, 250, 235, 0.045)';
  for (let row = 0; row < CRT_BUFFER_H; row++) {
    octx.fillRect(0, Math.round(row * linePitch) + beamOff, width, 1);
  }

  // 2. Subtle Sony Trinitron / Arcade CRT Vertical RGB Aperture Grille Triad (fast 3×1 pattern tile)
  const rgbTile = document.createElement('canvas');
  rgbTile.width = 3;
  rgbTile.height = 1;
  const rctx = rgbTile.getContext('2d');
  if (rctx) {
    rctx.fillStyle = 'rgba(255, 40, 40, 0.035)';
    rctx.fillRect(0, 0, 1, 1);
    rctx.fillStyle = 'rgba(40, 255, 80, 0.03)';
    rctx.fillRect(1, 0, 1, 1);
    rctx.fillStyle = 'rgba(60, 130, 255, 0.038)';
    rctx.fillRect(2, 0, 1, 1);
    const pat = octx.createPattern(rgbTile, 'repeat');
    if (pat) {
      octx.fillStyle = pat;
      octx.fillRect(0, 0, width, height);
    }
  }

  // 3. Warm Curved Arcade CRT Glass Corner Vignette
  const vig = octx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    height * 0.36,
    width * 0.5,
    height * 0.5,
    width * 0.64
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.72, 'rgba(0, 0, 0, 0.08)');
  vig.addColorStop(0.92, 'rgba(2, 4, 12, 0.36)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
  octx.fillStyle = vig;
  octx.fillRect(0, 0, width, height);

  // 4. Subtle overhead arcade tube glass reflection band near top curve
  const sheen = octx.createLinearGradient(0, 0, 0, height * 0.24);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
  sheen.addColorStop(0.5, 'rgba(200, 225, 255, 0.015)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  octx.fillStyle = sheen;
  octx.fillRect(0, 0, width, height * 0.24);

  scanlinePatternCanvas = ov;
  return ov;
}

/**
 * Presents the already-rendered 426×240 arcade raster buffer onto the 1920×1080
 * display canvas with sharp nearest-neighbor upscaling and warm CRT phosphor bloom.
 */
export function presentArcadeRasterBuffer(
  mainCtx: CanvasRenderingContext2D,
  mainCanvas: HTMLCanvasElement
): void {
  const buf = ensureLowResBuffer();
  if (!buf) return;

  const w = mainCanvas.width;
  const h = mainCanvas.height;

  mainCtx.save();
  mainCtx.imageSmoothingEnabled = false;
  mainCtx.drawImage(buf.canvas, 0, 0, CRT_BUFFER_W, CRT_BUFFER_H, 0, 0, w, h);

  // Subtle warm phosphor glow pass (classic 90s CRT bloom on bright yellows/whites)
  mainCtx.globalCompositeOperation = 'screen';
  mainCtx.globalAlpha = 0.12;
  mainCtx.imageSmoothingEnabled = true;
  mainCtx.drawImage(buf.canvas, 0, 0, CRT_BUFFER_W, CRT_BUFFER_H, -2, 0, w + 4, h);
  mainCtx.globalCompositeOperation = 'source-over';
  mainCtx.globalAlpha = 1;
  mainCtx.restore();
}

/**
 * Stage 1 of the 1991 CPS-1 240p CRT pipeline:
 * Downsamples the game world to 240p (426×240), blits nearest-neighbor back to 1080p,
 * and adds warm CRT phosphor bloom — keeping all battle graphics 100% authentic.
 */
export function applyArcadeRasterPass(
  mainCtx: CanvasRenderingContext2D,
  mainCanvas: HTMLCanvasElement
): void {
  const buf = ensureLowResBuffer();
  if (!buf) return;

  const w = mainCanvas.width;
  const h = mainCanvas.height;

  // Step 1: Downsample full scene into crisp 240p arcade raster buffer
  buf.ctx.save();
  buf.ctx.imageSmoothingEnabled = false;
  buf.ctx.drawImage(mainCanvas, 0, 0, w, h, 0, 0, CRT_BUFFER_W, CRT_BUFFER_H);
  buf.ctx.restore();

  // Step 2 & 3: Blit 240p arcade buffer back with nearest-neighbor scaling + phosphor bloom
  presentArcadeRasterBuffer(mainCtx, mainCanvas);
}

/**
 * Stage 2 of the 1991 CPS-1 CRT pipeline:
 * Draws the 240p horizontal scanlines, RGB Trinitron aperture grille, curved arcade
 * glass vignette, top glass sheen, and 60Hz rolling shimmer across the whole screen
 * (including crisp Street Fighter II HUD & menu typography!).
 */
export function applyArcadeTubeGlassPass(
  mainCtx: CanvasRenderingContext2D,
  mainCanvas: HTMLCanvasElement,
  frame: number
): void {
  const w = mainCanvas.width;
  const h = mainCanvas.height;

  mainCtx.save();
  // Step 4: Pre-baked 240p horizontal scanlines + RGB aperture grille + curved glass vignette
  const overlay = ensureScanlineOverlay(w, h);
  if (overlay) {
    mainCtx.drawImage(overlay, 0, 0);
  }

  // Step 5: Very subtle rolling 60Hz CRT refresh shimmer band (like filming an arcade CRT!)
  const rollY = ((frame * 3.5) % (h + 180)) - 90;
  const rollGrad = mainCtx.createLinearGradient(0, rollY - 45, 0, rollY + 45);
  rollGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  rollGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.028)');
  rollGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  mainCtx.fillStyle = rollGrad;
  mainCtx.fillRect(0, rollY - 45, w, 90);
  mainCtx.restore();
}

/**
 * Applies the full authentic 1991 CPS-1 240p pixelated arcade CRT pipeline in-place
 * onto the 1920×1080 display canvas.
 */
export function applyArcadeCrtPass(
  mainCtx: CanvasRenderingContext2D,
  mainCanvas: HTMLCanvasElement,
  frame: number
): void {
  applyArcadeRasterPass(mainCtx, mainCanvas);
  applyArcadeTubeGlassPass(mainCtx, mainCanvas, frame);
}
