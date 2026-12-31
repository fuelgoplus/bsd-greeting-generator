import type { ArtStyleId } from '../data/presets';

const MAX_CACHE_SIZE = 10;
const styleCache = new Map<string, HTMLCanvasElement>();

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function luma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Fast separable box blur on RGBA Uint8ClampedArray (gives silky pigment washes) */
function boxBlurRGBA(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number
): Uint8ClampedArray {
  if (radius <= 0) return new Uint8ClampedArray(src);
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const diam = radius * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;

    for (let x = -radius; x <= radius; x++) {
      const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
      const idx = (rowOff + cx) * 4;
      sr += src[idx];
      sg += src[idx + 1];
      sb += src[idx + 2];
      sa += src[idx + 3];
    }

    for (let x = 0; x < w; x++) {
      const outIdx = (rowOff + x) * 4;
      tmp[outIdx] = sr / diam;
      tmp[outIdx + 1] = sg / diam;
      tmp[outIdx + 2] = sb / diam;
      tmp[outIdx + 3] = sa / diam;

      const xOut = x - radius < 0 ? 0 : x - radius;
      const xIn = x + radius + 1 >= w ? w - 1 : x + radius + 1;
      const iOut = (rowOff + xOut) * 4;
      const iIn = (rowOff + xIn) * 4;
      sr += src[iIn] - src[iOut];
      sg += src[iIn + 1] - src[iOut + 1];
      sb += src[iIn + 2] - src[iOut + 2];
      sa += src[iIn + 3] - src[iOut + 3];
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;

    for (let y = -radius; y <= radius; y++) {
      const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
      const idx = (cy * w + x) * 4;
      sr += tmp[idx];
      sg += tmp[idx + 1];
      sb += tmp[idx + 2];
      sa += tmp[idx + 3];
    }

    for (let y = 0; y < h; y++) {
      const outIdx = (y * w + x) * 4;
      dst[outIdx] = sr / diam;
      dst[outIdx + 1] = sg / diam;
      dst[outIdx + 2] = sb / diam;
      dst[outIdx + 3] = sa / diam;

      const yOut = y - radius < 0 ? 0 : y - radius;
      const yIn = y + radius + 1 >= h ? h - 1 : y + radius + 1;
      const iOut = (yOut * w + x) * 4;
      const iIn = (yIn * w + x) * 4;
      sr += tmp[iIn] - tmp[iOut];
      sg += tmp[iIn + 1] - tmp[iOut + 1];
      sb += tmp[iIn + 2] - tmp[iOut + 2];
      sa += tmp[iIn + 3] - tmp[iOut + 3];
    }
  }

  return dst;
}

/** Computes normalized Sobel edge magnitude (0..255) from RGBA array */
function computeEdgeMap(src: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    gray[i] = luma(src[o], src[o + 1], src[o + 2]);
  }

  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const tl = gray[row - w + x - 1];
      const tc = gray[row - w + x];
      const tr = gray[row - w + x + 1];
      const ml = gray[row + x - 1];
      const mr = gray[row + x + 1];
      const bl = gray[row + w + x - 1];
      const bc = gray[row + w + x];
      const br = gray[row + w + x + 1];

      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy) * 0.42;
      edges[row + x] = mag > 255 ? 255 : mag;
    }
  }
  return edges;
}

function adjustSaturationAndWarmth(
  r: number,
  g: number,
  b: number,
  satFactor: number,
  warmR: number,
  warmG: number,
  warmB: number
): [number, number, number] {
  const y = luma(r, g, b);
  const nr = y + (r - y) * satFactor + warmR;
  const ng = y + (g - y) * satFactor + warmG;
  const nb = y + (b - y) * satFactor + warmB;
  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

/** Smooth posterization step with gentle curve so flat fills look painted, not noisy */
function posterizeChannel(v: number, levels: number): number {
  const step = 255 / (levels - 1);
  return clampByte(Math.round(v / step) * step);
}

/** Draws deterministic fine-grain paper or fibrous washi texture onto a context */
function overlayPaperTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: 'watercolor' | 'sketch' | 'washi' | 'gouache'
) {
  ctx.save();
  const seedInit = kind === 'washi' ? 91 : kind === 'sketch' ? 37 : kind === 'gouache' ? 53 : 19;
  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (kind === 'watercolor') {
    // Soft cotton cold-press mottling
    ctx.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 420; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const rad = (rand() * 0.06 + 0.015) * w;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(232,224,205,0.08)' : 'rgba(248,243,230,0.06)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(130, 118, 96, 0.045)';
    for (let i = 0; i < 2400; i++) {
      ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
    }
  } else if (kind === 'sketch') {
    // Subtle toothy drawing paper grain
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(110, 96, 80, 0.055)';
    for (let i = 0; i < 2800; i++) {
      ctx.fillRect(rand() * w, rand() * h, rand() * 1.8 + 0.6, 1);
    }
  } else if (kind === 'washi') {
    // Delicate horizontal mulberry fibers typical of Japanese washi paper
    ctx.globalCompositeOperation = 'overlay';
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.14)';
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 380; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const len = rand() * w * 0.075 + 10;
      const angle = (rand() - 0.5) * 0.28;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(92, 74, 52, 0.04)';
    for (let i = 0; i < 1800; i++) {
      ctx.fillRect(rand() * w, rand() * h, 2, 1);
    }
  } else {
    // Soft powdery storybook gouache matte board grain
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(255, 246, 222, 0.14)';
    for (let i = 0; i < 160; i++) {
      const px = rand() * w;
      const py = rand() * h;
      ctx.beginPath();
      ctx.arc(px, py, rand() * w * 0.05 + 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Generates (and caches) a stylized version of the already-cropped background canvas.
 * Runs 100% locally in the browser with zero API cost.
 */
export function applyArtStyleToBackground(
  targetCtx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  style: ArtStyleId,
  cacheKey: string,
  targetW: number,
  targetH: number
): void {
  if (style === 'original') {
    targetCtx.drawImage(sourceCanvas, 0, 0, targetW, targetH);
    return;
  }

  const fullKey = `${cacheKey}|${style}|${Math.round(targetW)}x${Math.round(targetH)}`;
  const cached = styleCache.get(fullKey);
  if (cached) {
    targetCtx.drawImage(cached, 0, 0, targetW, targetH);
    return;
  }

  // Run pixel stylization on a crisp working buffer (fast ~80-160ms)
  const maxWork = 720;
  const ratio = Math.min(1, maxWork / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(64, Math.round(sourceCanvas.width * ratio));
  const h = Math.max(64, Math.round(sourceCanvas.height * ratio));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) {
    targetCtx.drawImage(sourceCanvas, 0, 0, targetW, targetH);
    return;
  }
  wctx.drawImage(sourceCanvas, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const src = imgData.data;

  // Precompute edge map from original crisp luminance
  const edgeSmooth = boxBlurRGBA(src, w, h, 1);
  const edges = computeEdgeMap(edgeSmooth, w, h);

  let out: Uint8ClampedArray;

  if (style === 'watercolor') {
    // Two-pass soft wet pigment wash
    const pass1 = boxBlurRGBA(src, w, h, 3);
    const pass2 = boxBlurRGBA(pass1, w, h, 2);
    out = new Uint8ClampedArray(src.length);

    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      // Blend crisp detail lightly with soft bloom for organic watercolor pooling
      const mr = pass2[o] * 0.72 + src[o] * 0.28;
      const mg = pass2[o + 1] * 0.72 + src[o + 1] * 0.28;
      const mb = pass2[o + 2] * 0.72 + src[o + 2] * 0.28;

      let [r, g, b] = adjustSaturationAndWarmth(mr, mg, mb, 1.24, 9, 5, -2);
      // Lift shadows softly toward cream cotton paper
      r = clampByte(r * 0.86 + 248 * 0.14);
      g = clampByte(g * 0.86 + 242 * 0.14);
      b = clampByte(b * 0.86 + 228 * 0.14);

      // Gentle pigment edge backrun darkening
      const e = edges[i];
      if (e > 16) {
        const edgeDark = Math.min(0.32, ((e - 16) / 140) * 0.32);
        r = clampByte(r * (1 - edgeDark * 0.85));
        g = clampByte(g * (1 - edgeDark * 0.92));
        b = clampByte(b * (1 - edgeDark));
      }

      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }
  } else if (style === 'hand-drawn') {
    // Soft colored-pencil paper base + warm sepia ink linework + diagonal cross-hatching
    const wash = boxBlurRGBA(src, w, h, 2);
    out = new Uint8ClampedArray(src.length);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const o = i * 4;
        const [cr, cg, cb] = adjustSaturationAndWarmth(
          wash[o],
          wash[o + 1],
          wash[o + 2],
          0.62,
          8,
          5,
          -4
        );
        // Lift significantly onto warm sketch paper (#F6F1E5)
        let r = clampByte(cr * 0.62 + 246 * 0.38);
        let g = clampByte(cg * 0.62 + 241 * 0.38);
        let b = clampByte(cb * 0.62 + 229 * 0.38);

        const lum = luma(wash[o], wash[o + 1], wash[o + 2]);
        // Subtle diagonal pencil hatching in darker shadows
        if (lum < 120) {
          const d1 = (x + y) % 7 === 0;
          const d2 = lum < 68 && (x - y + 4096) % 9 === 0;
          if (d1 || d2) {
            const strength = d2 ? 0.28 : 0.16;
            r = clampByte(r * (1 - strength) + 46 * strength);
            g = clampByte(g * (1 - strength) + 39 * strength);
            b = clampByte(b * (1 - strength) + 34 * strength);
          }
        }

        // Crisp ink contour strokes
        const e = edges[i];
        if (e > 14) {
          const ink = Math.min(0.86, ((e - 14) / 72) * 0.86);
          r = clampByte(r * (1 - ink) + 40 * ink);
          g = clampByte(g * (1 - ink) + 34 * ink);
          b = clampByte(b * (1 - ink) + 30 * ink);
        }

        out[o] = r;
        out[o + 1] = g;
        out[o + 2] = b;
        out[o + 3] = 255;
      }
    }
  } else if (style === 'ukiyo-e') {
    // Stepped mineral pigment woodblock planes + bold sumi-ink outlines
    const flat1 = boxBlurRGBA(src, w, h, 3);
    const flat2 = boxBlurRGBA(flat1, w, h, 2);
    out = new Uint8ClampedArray(src.length);

    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      let r = posterizeChannel(flat2[o], 6);
      let g = posterizeChannel(flat2[o + 1], 6);
      let b = posterizeChannel(flat2[o + 2], 6);

      // Push toward traditional warm mineral woodblock inks (ivory, ochre, indigo, vermilion)
      [r, g, b] = adjustSaturationAndWarmth(r, g, b, 1.15, 14, 6, -12);
      // Warm washi cream tint across highlights
      r = clampByte(r * 0.92 + 240 * 0.08);
      g = clampByte(g * 0.9 + 228 * 0.1);
      b = clampByte(b * 0.88 + 196 * 0.12);

      // Bold sumi-ink carved keyblock lines
      const e = edges[i];
      if (e > 22) {
        const ink = Math.min(0.92, ((e - 22) / 52) * 0.92);
        r = clampByte(r * (1 - ink) + 27 * ink);
        g = clampByte(g * (1 - ink) + 22 * ink);
        b = clampByte(b * (1 - ink) + 18 * ink);
      }

      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }
  } else {
    // storybook: cozy golden gouache illustration with soft brown pencil outlines
    const soft1 = boxBlurRGBA(src, w, h, 4);
    const soft2 = boxBlurRGBA(soft1, w, h, 2);
    out = new Uint8ClampedArray(src.length);

    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      // Gentle matte gouache color stepping blended smoothly
      const qr = posterizeChannel(soft2[o], 8);
      const qg = posterizeChannel(soft2[o + 1], 8);
      const qb = posterizeChannel(soft2[o + 2], 8);

      const mr = qr * 0.45 + soft2[o] * 0.55;
      const mg = qg * 0.45 + soft2[o + 1] * 0.55;
      const mb = qb * 0.45 + soft2[o + 2] * 0.55;

      // Cheerful golden picture-book warmth + lifted velvety shadows
      let [r, g, b] = adjustSaturationAndWarmth(mr, mg, mb, 1.32, 16, 10, -8);
      r = clampByte(r * 0.84 + 252 * 0.16);
      g = clampByte(g * 0.84 + 236 * 0.16);
      b = clampByte(b * 0.84 + 210 * 0.16);

      // Soft warm brown storybook pencil contours
      const e = edges[i];
      if (e > 20) {
        const ink = Math.min(0.48, ((e - 20) / 96) * 0.48);
        r = clampByte(r * (1 - ink) + 76 * ink);
        g = clampByte(g * (1 - ink) + 52 * ink);
        b = clampByte(b * (1 - ink) + 40 * ink);
      }

      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }
  }

  imgData.data.set(out);
  wctx.putImageData(imgData, 0, 0);

  // Add style-specific paper/fiber texture at working resolution
  overlayPaperTexture(
    wctx,
    w,
    h,
    style === 'watercolor'
      ? 'watercolor'
      : style === 'hand-drawn'
      ? 'sketch'
      : style === 'ukiyo-e'
      ? 'washi'
      : 'gouache'
  );

  // Gentle warm vignette for storybook & watercolor depth
  if (style === 'storybook' || style === 'watercolor') {
    const vig = wctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.28,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 248, 224, 0)');
    vig.addColorStop(
      1,
      style === 'storybook' ? 'rgba(92, 62, 34, 0.22)' : 'rgba(116, 98, 72, 0.14)'
    );
    wctx.fillStyle = vig;
    wctx.fillRect(0, 0, w, h);
  }

  // LRU cache management
  if (styleCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = styleCache.keys().next().value;
    if (oldestKey) styleCache.delete(oldestKey);
  }
  styleCache.set(fullKey, work);

  targetCtx.drawImage(work, 0, 0, targetW, targetH);
}
