import {
  ASPECT_RATIOS,
  BrandMarkConfig,
  CardState,
  CardTemplate,
  DEFAULT_TEMPLATES,
  EmbeddedChairmanCopy,
  FONT_PRESETS,
} from '../data/presets';
import { applyArtStyleToBackground } from './artStyleEngine';

export interface HitBox {
  x: number; // canvas logical coords
  y: number;
  w: number;
  h: number;
}

export interface RenderResult {
  textBox: HitBox;
  sigBox: HitBox;
}

// Simple image cache to prevent re-decoding on every slider drag
const imageCache = new Map<string, HTMLImageElement>();

// Registry of user-saved default templates synced from App state
let customTemplatesRegistry: CardTemplate[] = [];

export function setCustomTemplatesRegistry(list: CardTemplate[]) {
  customTemplatesRegistry = list;
}

export function loadImageCached(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Strips light/white paper background from uploaded signature images and optionally
 * tints opaque pixels to a target color so signatures blend naturally onto dark cards.
 */
export function buildProcessedSignatureCanvas(
  img: HTMLImageElement,
  removeWhiteThreshold: number,
  tintHex?: string,
  maxDim = 700
): HTMLCanvasElement {
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round(img.naturalWidth * ratio));
  const h = Math.max(1, Math.round(img.naturalHeight * ratio));

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.drawImage(img, 0, 0, w, h);

  if (removeWhiteThreshold <= 0 && !tintHex) {
    return off;
  }

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  let tr = 0;
  let tg = 0;
  let tb = 0;
  const applyTint = Boolean(tintHex && tintHex.startsWith('#') && tintHex.length === 7);
  if (applyTint && tintHex) {
    tr = parseInt(tintHex.slice(1, 3), 16);
    tg = parseInt(tintHex.slice(3, 5), 16);
    tb = parseInt(tintHex.slice(5, 7), 16);
  }

  const softBand = 38;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    if (removeWhiteThreshold > 0) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      // Only remove near-neutral bright pixels (paper background)
      if (lum >= removeWhiteThreshold && sat < 45) {
        d[i + 3] = 0;
        continue;
      } else if (lum >= removeWhiteThreshold - softBand && sat < 45) {
        const factor = (removeWhiteThreshold - lum) / softBand;
        d[i + 3] = Math.round(a * Math.max(0, Math.min(1, factor)));
      }
    }

    if (applyTint && d[i + 3] > 0) {
      d[i] = tr;
      d[i + 1] = tg;
      d[i + 2] = tb;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return off;
}

/**
 * CJK-aware text line wrapper. Respects explicit newlines, breaks English on spaces
 * and CJK characters cleanly without overflowing maxWidth.
 */
export function wrapMixedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.trim() === '') {
      lines.push('');
      continue;
    }

    // Tokenize: keep Latin words together, treat CJK chars individually
    const tokens = para.match(/[\u0020-\u007E]+|./gu) || [];
    let current = '';

    for (const token of tokens) {
      // Further split long Latin phrases by spaces while keeping spaces
      if (/^[\u0020-\u007E]+$/.test(token)) {
        const subTokens = token.match(/\S+|\s+/g) || [];
        for (const sub of subTokens) {
          const test = current + sub;
          if (ctx.measureText(test).width > maxWidth && current.trim().length > 0) {
            lines.push(current.trimEnd());
            current = sub.trimStart();
          } else {
            current = test;
          }
        }
      } else {
        const test = current + token;
        if (ctx.measureText(test).width > maxWidth && current.length > 0) {
          lines.push(current.trimEnd());
          current = token;
        } else {
          current = test;
        }
      }
    }
    if (current.length > 0) {
      lines.push(current.trimEnd());
    }
  }

  return lines;
}

/** Draws subtle cotton paper texture & minimal fine-line motifs for solid paper templates */
function drawPaperTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tpl: CardTemplate
) {
  const fill = tpl.paperFill;
  if (!fill) {
    ctx.fillStyle = '#F7F5F0';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.38, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  grad.addColorStop(0, fill.primary);
  grad.addColorStop(1, fill.secondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic paper grain
  ctx.save();
  ctx.fillStyle = tpl.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(21,27,24,0.022)';
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const r = rand() * 1.4 + 0.4;
    ctx.fillRect(gx, gy, r, r);
  }
  ctx.restore();

  // Subtle minimalist corner star/pine accent
  ctx.save();
  ctx.strokeStyle = fill.accentLine;
  ctx.globalAlpha = tpl.isDark ? 0.45 : 0.35;
  ctx.lineWidth = Math.max(1.2, w * 0.0018);

  const drawTinyStar = (cx: number, cy: number, radius: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    const d = radius * 0.52;
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  };

  if (fill.motif === 'pine-minimal') {
    drawTinyStar(w * 0.5, h * 0.14, w * 0.018);
    // Tiny falling gold flecks
    ctx.fillStyle = fill.accentLine;
    for (let i = 0; i < 28; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.85;
      if (Math.abs(sx - w * 0.5) < w * 0.3 && sy > h * 0.22 && sy < h * 0.72) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, rand() * (w * 0.0032) + w * 0.0012, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawTinyStar(w * 0.5, h * 0.15, w * 0.016);
    drawTinyStar(w * 0.5, h * 0.85, w * 0.012);
  }
  ctx.restore();
}

function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frameStyle: CardState['frameStyle'],
  accentColor: string,
  textColor: string
) {
  if (frameStyle === 'none') return;

  ctx.save();
  if (frameStyle === 'thin-gold') {
    const pad = Math.min(w, h) * 0.045;
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = Math.max(1.2, w * 0.0018);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  } else if (frameStyle === 'double-ink') {
    const pad1 = Math.min(w, h) * 0.038;
    const pad2 = Math.min(w, h) * 0.052;
    ctx.strokeStyle = textColor;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = Math.max(1.1, w * 0.0015);
    ctx.strokeRect(pad1, pad1, w - pad1 * 2, h - pad1 * 2);
    ctx.globalAlpha = 0.18;
    ctx.strokeRect(pad2, pad2, w - pad2 * 2, h - pad2 * 2);
  } else if (frameStyle === 'polaroid') {
    const side = Math.min(w, h) * 0.048;
    const bottom = Math.min(w, h) * 0.11;
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, w, side);
    ctx.fillRect(0, 0, side, h);
    ctx.fillRect(w - side, 0, side, h);
    ctx.fillRect(0, h - bottom, w, bottom);

    // Inner hairline edge around window
    ctx.strokeStyle = 'rgba(21, 27, 24, 0.09)';
    ctx.lineWidth = 1;
    ctx.strokeRect(side, side, w - side * 2, h - side - bottom);
  }
  ctx.restore();
}

/**
 * Draws the geometric ARLITECH mark (dual-tone red + ink/white triangle "A" + bold wordmark)
 * so New Year editions match the authentic official corporate greeting cards with razor clarity.
 */
function drawArlitechWordmark(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  height: number,
  theme: 'light-on-dark' | 'dark-on-ivory',
  showTagline = false
) {
  ctx.save();
  const textFill = theme === 'light-on-dark' ? '#FFFFFF' : '#111413';
  const redFill = '#D71920';
  const fontSize = height * 0.88;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
  const restText = 'RLITECH';
  const restW = ctx.measureText(restText).width;
  const triW = height * 1.02;
  const gap = height * 0.06;
  const totalW = triW + gap + restW;

  const startX = centerX - totalW / 2;
  const wordCenterY = showTagline ? centerY - height * 0.28 : centerY;
  const triTop = wordCenterY - height * 0.44;
  const triBot = wordCenterY + height * 0.42;

  // Main triangle "A" body
  ctx.fillStyle = textFill;
  ctx.beginPath();
  ctx.moveTo(startX + triW * 0.52, triTop);
  ctx.lineTo(startX + triW, triBot);
  ctx.lineTo(startX, triBot);
  ctx.closePath();
  ctx.fill();

  // Signature left crimson slash triangle inside "A"
  ctx.fillStyle = redFill;
  ctx.beginPath();
  ctx.moveTo(startX + triW * 0.34, triTop + (triBot - triTop) * 0.32);
  ctx.lineTo(startX + triW * 0.62, triBot);
  ctx.lineTo(startX, triBot);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle cutout notch at bottom center of A so it reads immediately as "A"
  ctx.fillStyle = theme === 'light-on-dark' ? 'rgba(11, 25, 44, 0.22)' : '#F6F0E3';
  ctx.beginPath();
  ctx.moveTo(startX + triW * 0.55, triBot - (triBot - triTop) * 0.19);
  ctx.lineTo(startX + triW * 0.69, triBot + 0.5);
  ctx.lineTo(startX + triW * 0.46, triBot + 0.5);
  ctx.closePath();
  ctx.fill();

  // Wordmark "RLITECH"
  ctx.fillStyle = textFill;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(restText, startX + triW + gap, wordCenterY + height * 0.03);

  // Optional tagline matching official Chairman card ivory band
  if (showTagline) {
    const tagSize = Math.max(12, Math.round(height * 0.42));
    ctx.font = `500 ${tagSize}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
    const partA = 'See the ';
    const partB = 'Possibilities';
    const wA = ctx.measureText(partA).width;
    const wB = ctx.measureText(partB).width;
    const tagStartX = centerX - (wA + wB) / 2;
    const tagY = wordCenterY + height * 0.86;
    ctx.fillStyle = '#1D2220';
    ctx.fillText(partA, tagStartX, tagY);
    ctx.fillStyle = redFill;
    ctx.fillText(partB, tagStartX + wA, tagY);
  }

  ctx.restore();
}

function drawBrandMark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brandMark: BrandMarkConfig
) {
  const baseUnit = Math.min(w, h);
  if (brandMark.variant === 'ivory-band') {
    const bandH = Math.round(h * 0.145);
    const bandY = h - bandH;
    const rulePad = Math.max(3, Math.round(bandH * 0.065));

    ctx.save();
    ctx.fillStyle = '#F6F0E3';
    ctx.fillRect(0, bandY, w, bandH);

    // Subtle brushed gold border rules at top & bottom of ivory band
    ctx.strokeStyle = '#C9A860';
    ctx.lineWidth = Math.max(1.5, baseUnit * 0.0022);
    ctx.beginPath();
    ctx.moveTo(0, bandY + rulePad);
    ctx.lineTo(w, bandY + rulePad);
    ctx.moveTo(0, h - rulePad);
    ctx.lineTo(w, h - rulePad);
    ctx.stroke();

    drawArlitechWordmark(
      ctx,
      w * 0.5,
      bandY + bandH * 0.49,
      bandH * 0.36,
      'dark-on-ivory',
      true
    );
    ctx.restore();
  } else {
    const markH = Math.max(20, baseUnit * 0.042);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    drawArlitechWordmark(ctx, brandMark.x * w, brandMark.y * h, markH, 'light-on-dark', false);
    ctx.restore();
  }
}

function drawEmbeddedChairmanCopy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  copy: EmbeddedChairmanCopy
) {
  const baseUnit = Math.min(w, h);
  const scaleFactor = copy.fontSizeScale ?? 1;
  const linePx = Math.round(baseUnit * 0.039 * scaleFactor);
  const sigPx = Math.round(baseUnit * 0.044 * scaleFactor);
  const dividerGap = baseUnit * 0.034;

  const anchorX = copy.x * w;
  const maxAllowedW = copy.width * w;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = copy.color;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 2;

  // Auto-fit lines slightly if container narrows on 3:4 portrait
  ctx.font = `600 ${linePx}px "Noto Serif TC", "Playfair Display", Georgia, serif`;
  let longest = 0;
  for (const line of copy.lines) {
    longest = Math.max(longest, ctx.measureText(line).width);
  }
  const fitRatio = longest > maxAllowedW ? maxAllowedW / longest : 1;
  const fittedLinePx = Math.max(18, Math.round(linePx * fitRatio));
  const fittedLineH = fittedLinePx * 1.5;
  const fittedSigPx = Math.max(20, Math.round(sigPx * fitRatio));

  const bodyBlockH = copy.lines.length * fittedLineH;
  const totalH = bodyBlockH + dividerGap + fittedSigPx;
  let cursorY = copy.y * h - totalH / 2 + fittedLineH / 2;

  ctx.font = `600 ${fittedLinePx}px "Noto Serif TC", "Playfair Display", Georgia, serif`;
  for (const line of copy.lines) {
    ctx.fillText(line, anchorX, cursorY);
    cursorY += fittedLineH;
  }

  // Delicate gold ornament rule between greeting lines & Chairman signature
  const ruleY = cursorY - fittedLineH / 2 + dividerGap * 0.36;
  const ruleW = Math.min(maxAllowedW * 0.42, baseUnit * 0.16);
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = copy.color;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = Math.max(1.2, baseUnit * 0.0018);
  ctx.beginPath();
  ctx.moveTo(anchorX - ruleW / 2, ruleY);
  ctx.lineTo(anchorX + ruleW / 2, ruleY);
  ctx.stroke();
  // Small center diamond accent
  const d = Math.max(3, baseUnit * 0.0045);
  ctx.fillStyle = copy.color;
  ctx.beginPath();
  ctx.moveTo(anchorX, ruleY - d);
  ctx.lineTo(anchorX + d, ruleY);
  ctx.lineTo(anchorX, ruleY + d);
  ctx.lineTo(anchorX - d, ruleY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Official Chairman's signature line
  ctx.font = `700 ${fittedSigPx}px "Noto Serif TC", "Playfair Display", Georgia, serif`;
  const sigY = ruleY + dividerGap * 0.56 + fittedSigPx * 0.4;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.06em';
  }
  ctx.fillText(copy.signature, anchorX, sigY);
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  }

  ctx.restore();
}

function drawCroppedCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetX: number,
  targetY: number,
  targetW: number,
  targetH: number,
  fit: 'cover' | 'contain',
  cropInset?: { top: number; right: number; bottom: number; left: number },
  blurPx = 0
) {
  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;

  const sxBase = cropInset ? natW * cropInset.left : 0;
  const syBase = cropInset ? natH * cropInset.top : 0;
  const swBase = cropInset ? natW * (1 - cropInset.left - cropInset.right) : natW;
  const shBase = cropInset ? natH * (1 - cropInset.top - cropInset.bottom) : natH;

  ctx.save();
  if (blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }

  if (fit === 'contain') {
    // Soft backdrop fill derived from slightly enlarged blurred cover
    ctx.fillStyle = '#E8E6E0';
    ctx.fillRect(targetX, targetY, targetW, targetH);

    const scale = Math.min(targetW / swBase, targetH / shBase);
    const dw = swBase * scale;
    const dh = shBase * scale;
    const dx = targetX + (targetW - dw) / 2;
    const dy = targetY + (targetH - dh) / 2;
    ctx.drawImage(img, sxBase, syBase, swBase, shBase, dx, dy, dw, dh);
  } else {
    const srcRatio = swBase / shBase;
    const dstRatio = targetW / targetH;
    let sx = sxBase;
    let sy = syBase;
    let sw = swBase;
    let sh = shBase;

    if (srcRatio > dstRatio) {
      sw = shBase * dstRatio;
      sx = sxBase + (swBase - sw) / 2;
    } else {
      sh = swBase / dstRatio;
      sy = syBase + (shBase - sh) / 2;
    }

    // Bleed slightly if blur is active so edges don't feather white
    const bleed = blurPx > 0 ? blurPx * 2.2 : 0;
    ctx.drawImage(
      img,
      sx,
      sy,
      sw,
      sh,
      targetX - bleed,
      targetY - bleed,
      targetW + bleed * 2,
      targetH + bleed * 2
    );
  }

  ctx.restore();
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function parseHexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim();
  const match3 = /^#([0-9a-f]{3})$/i.exec(cleaned);
  if (match3) {
    const s = match3[1];
    return {
      r: parseInt(s[0] + s[0], 16),
      g: parseInt(s[1] + s[1], 16),
      b: parseInt(s[2] + s[2], 16),
    };
  }
  const match6 = /^#([0-9a-f]{6})$/i.exec(cleaned);
  if (match6) {
    const s = match6[1];
    return {
      r: parseInt(s.slice(0, 2), 16),
      g: parseInt(s.slice(2, 4), 16),
      b: parseInt(s.slice(4, 6), 16),
    };
  }
  return null;
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function wcagContrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Samples average luminance of a logical canvas region from the actual rendered pixels. */
function sampleRegionLuminance(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  scale: number,
  x: number,
  y: number,
  w: number,
  h: number
): number | null {
  try {
    const px = Math.max(0, Math.floor(x * scale));
    const py = Math.max(0, Math.floor(y * scale));
    const pw = Math.min(canvas.width - px, Math.max(1, Math.floor(w * scale)));
    const ph = Math.min(canvas.height - py, Math.max(1, Math.floor(h * scale)));
    if (pw <= 0 || ph <= 0) return null;
    const data = ctx.getImageData(px, py, pw, ph).data;
    const step = Math.max(1, Math.floor(Math.sqrt((pw * ph) / 180)));
    let lumSum = 0;
    let count = 0;
    for (let row = 0; row < ph; row += step) {
      for (let col = 0; col < pw; col += step) {
        const idx = (row * pw + col) * 4;
        lumSum += relativeLuminance(data[idx], data[idx + 1], data[idx + 2]);
        count++;
      }
    }
    return count > 0 ? lumSum / count : null;
  } catch {
    return null;
  }
}

export async function renderCardToCanvas(
  canvas: HTMLCanvasElement,
  state: CardState,
  scale = 1,
  options?: {
    highlight?: 'none' | 'text' | 'sig';
    snapX?: boolean;
    snapY?: boolean;
  }
): Promise<RenderResult> {
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const logicalW = spec.width;
  const logicalH = spec.height;

  canvas.width = Math.round(logicalW * scale);
  canvas.height = Math.round(logicalH * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      textBox: { x: 0, y: 0, w: 0, h: 0 },
      sigBox: { x: 0, y: 0, w: 0, h: 0 },
    };
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, logicalW, logicalH);

  const tpl =
    [...DEFAULT_TEMPLATES, ...customTemplatesRegistry].find(
      (t) => t.id === state.templateId
    ) || DEFAULT_TEMPLATES[0];

  // 1. Background image or procedural cotton paper (+ optional free artistic style filter)
  const artStyle = state.artStyle || 'original';
  const drawBgTo = async (targetCtx: CanvasRenderingContext2D) => {
    if (state.customImageUrl) {
      try {
        const img = await loadImageCached(state.customImageUrl);
        drawCroppedCoverImage(
          targetCtx,
          img,
          0,
          0,
          logicalW,
          logicalH,
          state.customImageFit,
          undefined,
          state.customImageBlur
        );
      } catch {
        drawPaperTemplate(targetCtx, logicalW, logicalH, tpl);
      }
    } else if (tpl.imageUrl) {
      try {
        const img = await loadImageCached(tpl.imageUrl);
        drawCroppedCoverImage(
          targetCtx,
          img,
          0,
          0,
          logicalW,
          logicalH,
          'cover',
          tpl.cropInset,
          state.customImageBlur
        );
      } catch {
        drawPaperTemplate(targetCtx, logicalW, logicalH, tpl);
      }
    } else {
      drawPaperTemplate(targetCtx, logicalW, logicalH, tpl);
    }
  };

  if (artStyle === 'original') {
    await drawBgTo(ctx);
  } else {
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = logicalW;
    bgCanvas.height = logicalH;
    const bgCtx = bgCanvas.getContext('2d');
    if (bgCtx) {
      await drawBgTo(bgCtx);
      const cacheKey = state.customImageUrl
        ? `custom:${state.customImageName || ''}:${state.customImageUrl.slice(0, 64)}:${state.customImageFit}`
        : `tpl:${tpl.id}`;
      applyArtStyleToBackground(ctx, bgCanvas, artStyle, cacheKey, logicalW, logicalH);
    } else {
      await drawBgTo(ctx);
    }
  }

  // 2. Scrim overlay for legibility
  if (state.overlayOpacity > 0.005) {
    ctx.fillStyle =
      state.overlayTint === 'dark'
        ? `rgba(18, 22, 20, ${state.overlayOpacity})`
        : `rgba(252, 250, 244, ${state.overlayOpacity})`;
    ctx.fillRect(0, 0, logicalW, logicalH);
  }

  // 3. Frame border overlay
  drawFrameOverlay(
    ctx,
    logicalW,
    logicalH,
    state.frameStyle,
    state.accentColor,
    state.textColor
  );

  // 3b. Official vector ARLITECH brand mark & optional embedded Chairman greeting (2027 New Year editions)
  if (!state.customImageUrl && tpl.brandMark) {
    drawBrandMark(ctx, logicalW, logicalH, tpl.brandMark);
  }
  if (!state.customImageUrl && tpl.embeddedChairmanCopy) {
    drawEmbeddedChairmanCopy(ctx, logicalW, logicalH, tpl.embeddedChairmanCopy);
  }

  // 4. Typography setup
  const fontPreset =
    FONT_PRESETS.find((f) => f.id === state.fontPreset) || FONT_PRESETS[0];

  const baseUnit = Math.min(logicalW, logicalH);
  const salutationPx = Math.round(baseUnit * 0.036 * (state.salutationSize ?? state.bodySize));
  const rawHeadlinePx = Math.round(baseUnit * 0.068 * state.headlineSize);
  const bodyPx = Math.round(baseUnit * 0.031 * state.bodySize);
  const datePx = Math.round(baseUnit * 0.024);

  const blockMaxW = state.customImageUrl
    ? logicalW * 0.72
    : logicalW * (tpl.defaultTextWidth || 0.72);
  const contentAnchorX = state.textX * logicalW;
  const contentCenterY = state.textY * logicalH;

  // Auto-shrink headline slightly when a manual single line would awkwardly wrap onto 2 lines
  let headlinePx = rawHeadlinePx;
  const trimmedHeadline = state.headline.trim();
  if (trimmedHeadline) {
    const manualLines = trimmedHeadline.split('\n').filter((l) => l.trim().length > 0);
    const minHeadlinePx = Math.max(20, Math.round(rawHeadlinePx * 0.68));
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        fontPreset.letterSpacing;
    }
    while (headlinePx > minHeadlinePx) {
      ctx.font = `${fontPreset.headlineWeight} ${headlinePx}px ${fontPreset.headlineFamily}`;
      const longestManual = manualLines.reduce(
        (maxW, line) => Math.max(maxW, ctx.measureText(line).width),
        0
      );
      if (longestManual <= blockMaxW) break;
      headlinePx -= 2;
    }
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    }
  }

  // Compute wrapped lines
  ctx.font = `600 ${salutationPx}px ${fontPreset.bodyFamily}`;
  const salutationLines = state.salutation.trim()
    ? wrapMixedText(ctx, state.salutation.trim(), blockMaxW)
    : [];

  ctx.font = `${fontPreset.headlineWeight} ${headlinePx}px ${fontPreset.headlineFamily}`;
  const headlineLines = trimmedHeadline
    ? wrapMixedText(ctx, trimmedHeadline, blockMaxW)
    : [];

  ctx.font = `400 ${bodyPx}px ${fontPreset.bodyFamily}`;
  const bodyLines = state.body.trim()
    ? wrapMixedText(ctx, state.body.trim(), blockMaxW)
    : [];

  // Measure heights
  const salLineH = salutationPx * 1.48;
  const headLineH = headlinePx * 1.28;
  const bodyLineH = bodyPx * state.lineHeight;

  const salHeight = salutationLines.length * salLineH;
  const headHeight = headlineLines.length * headLineH;
  const dividerHeight = headlineLines.length > 0 && bodyLines.length > 0 ? baseUnit * 0.03 : 0;
  const bodyHeight = bodyLines.length * bodyLineH;
  const gapAfterSal = salutationLines.length > 0 && headlineLines.length > 0 ? baseUnit * 0.016 : 0;
  const totalTextH = salHeight + gapAfterSal + headHeight + dividerHeight + bodyHeight;

  // Determine exact left/right bounds for hit box
  let measuredMaxLineW = Math.min(blockMaxW * 0.55, baseUnit * 0.3);
  ctx.font = `600 ${salutationPx}px ${fontPreset.bodyFamily}`;
  for (const l of salutationLines) measuredMaxLineW = Math.max(measuredMaxLineW, ctx.measureText(l).width);
  ctx.font = `${fontPreset.headlineWeight} ${headlinePx}px ${fontPreset.headlineFamily}`;
  for (const l of headlineLines) measuredMaxLineW = Math.max(measuredMaxLineW, ctx.measureText(l).width);
  ctx.font = `400 ${bodyPx}px ${fontPreset.bodyFamily}`;
  for (const l of bodyLines) measuredMaxLineW = Math.max(measuredMaxLineW, ctx.measureText(l).width);

  measuredMaxLineW = Math.min(blockMaxW, measuredMaxLineW);

  const padX = baseUnit * 0.036;
  const padY = baseUnit * 0.03;

  let drawAnchorX = contentAnchorX;
  let boxX = contentAnchorX - measuredMaxLineW / 2 - padX;
  if (state.textAlign === 'left') {
    boxX = contentAnchorX - measuredMaxLineW / 2 - padX;
    drawAnchorX = boxX + padX;
  } else if (state.textAlign === 'right') {
    boxX = contentAnchorX - measuredMaxLineW / 2 - padX;
    drawAnchorX = boxX + measuredMaxLineW + padX;
  }
  const boxW = measuredMaxLineW + padX * 2;
  const safeTopEdge = logicalH * 0.04;
  const rawBoxY = contentCenterY - totalTextH / 2 - padY;
  const boxY = Math.max(safeTopEdge, rawBoxY);
  const effectiveTextStartY = boxY + padY;
  const boxH = Math.max(baseUnit * 0.1, totalTextH + padY * 2);

  // Evaluate real-world WCAG AA contrast against the rendered background behind the text block
  const hasMessageContent =
    salutationLines.length > 0 || headlineLines.length > 0 || bodyLines.length > 0;
  const textRgb = parseHexToRgb(state.textColor);
  const textLum = textRgb ? relativeLuminance(textRgb.r, textRgb.g, textRgb.b) : tpl.isDark ? 0.8 : 0.05;
  const bgLum = hasMessageContent
    ? sampleRegionLuminance(canvas, ctx, scale, boxX, boxY, boxW, boxH)
    : null;
  const textContrast = bgLum !== null ? wcagContrastRatio(textLum, bgLum) : 10;
  const needsAutoBackdrop = hasMessageContent && !state.textBackdrop && textContrast < 4.5;
  const isLightInk = textLum > 0.35;

  // Frosted readability backdrop (user-enabled OR automatic WCAG AA safety net)
  if (hasMessageContent && (state.textBackdrop || needsAutoBackdrop)) {
    ctx.save();
    ctx.fillStyle = isLightInk
      ? needsAutoBackdrop
        ? 'rgba(14, 20, 26, 0.64)'
        : 'rgba(18, 24, 21, 0.56)'
      : needsAutoBackdrop
      ? 'rgba(252, 250, 245, 0.84)'
      : 'rgba(252, 250, 245, 0.74)';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.min(18, baseUnit * 0.02));
    ctx.fill();
    ctx.strokeStyle = isLightInk
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(21, 27, 24, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Draw text layers
  ctx.save();
  ctx.textAlign = state.textAlign;
  ctx.textBaseline = 'top';
  if (state.textShadow || needsAutoBackdrop) {
    ctx.shadowColor = isLightInk ? 'rgba(0,0,0,0.72)' : 'rgba(255,255,255,0.78)';
    ctx.shadowBlur = needsAutoBackdrop ? 10 : 14;
    ctx.shadowOffsetY = needsAutoBackdrop ? 1 : 2;
  }

  let cursorY = effectiveTextStartY;

  // Salutation (higher opacity & crisp weight for strong legibility)
  if (salutationLines.length > 0) {
    ctx.font = `600 ${salutationPx}px ${fontPreset.bodyFamily}`;
    ctx.fillStyle = state.textColor;
    ctx.globalAlpha = 0.98;
    for (const line of salutationLines) {
      ctx.fillText(line, drawAnchorX, cursorY);
      cursorY += salLineH;
    }
    cursorY += gapAfterSal;
    ctx.globalAlpha = 1;
  }

  // Headline
  if (headlineLines.length > 0) {
    ctx.font = `${fontPreset.headlineWeight} ${headlinePx}px ${fontPreset.headlineFamily}`;
    ctx.fillStyle = state.textColor;
    // Slightly support letter spacing on modern browsers
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        fontPreset.letterSpacing;
    }
    for (const line of headlineLines) {
      ctx.fillText(line, drawAnchorX, cursorY);
      cursorY += headLineH;
    }
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    }
  }

  // Subtle decorative divider line
  if (dividerHeight > 0) {
    const ruleW = Math.min(baseUnit * 0.09, measuredMaxLineW * 0.35);
    const ruleY = cursorY + dividerHeight * 0.42;
    let ruleStartX = drawAnchorX - ruleW / 2;
    if (state.textAlign === 'left') ruleStartX = drawAnchorX;
    if (state.textAlign === 'right') ruleStartX = drawAnchorX - ruleW;

    ctx.save();
    ctx.strokeStyle = state.accentColor;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = Math.max(1.2, baseUnit * 0.002);
    ctx.beginPath();
    ctx.moveTo(ruleStartX, ruleY);
    ctx.lineTo(ruleStartX + ruleW, ruleY);
    ctx.stroke();
    ctx.restore();
    cursorY += dividerHeight;
  }

  // Body
  if (bodyLines.length > 0) {
    ctx.font = `400 ${bodyPx}px ${fontPreset.bodyFamily}`;
    ctx.fillStyle = state.textColor;
    ctx.globalAlpha = 0.92;
    for (const line of bodyLines) {
      if (line.trim() !== '') {
        ctx.fillText(line, drawAnchorX, cursorY);
      }
      cursorY += bodyLineH;
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 5. Signature block (with safe-zone separation & WCAG AA contrast backing)
  const sigCenterX = state.sigX * logicalW;
  let sigCenterY = state.sigY * logicalH;
  const sigScale = state.signature.scale;
  let sigW = baseUnit * 0.28 * sigScale;
  let sigH = baseUnit * 0.1 * sigScale;

  // Estimate signature height early for safe default clearance below text block
  const estNamePx = Math.round(baseUnit * 0.052 * sigScale);
  const estSubPx = Math.round(baseUnit * 0.026 * sigScale);
  const hasTypedSig =
    state.signature.mode === 'typed' && Boolean(state.signature.typedName.trim());
  const hasSubSig = hasTypedSig && Boolean(state.signature.typedSubtitle.trim());
  const estSigH = hasTypedSig
    ? hasSubSig
      ? estNamePx + estSubPx * 1.9
      : estNamePx * 1.45
    : sigH;

  // Keep signature cleanly below body copy when near the template's default Y (never overrides manual drags)
  const isNearDefaultSigY = Math.abs(state.sigY - tpl.defaultSigY) < 0.035;
  if (hasMessageContent && isNearDefaultSigY && state.sigY >= state.textY) {
    const minClearY = boxY + boxH + baseUnit * 0.022 + estSigH / 2;
    const maxSafeY = state.showDateStamp ? logicalH * 0.82 : logicalH * 0.91;
    if (sigCenterY < minClearY && minClearY <= maxSafeY) {
      sigCenterY = minClearY;
    }
  }

  ctx.save();
  const sigColor = state.signature.tintColor || state.textColor;
  const sigRgb = parseHexToRgb(sigColor);
  const sigLum = sigRgb ? relativeLuminance(sigRgb.r, sigRgb.g, sigRgb.b) : isLightInk ? 0.8 : 0.05;
  const sigIsLight = sigLum > 0.35;

  const sigSampleW = sigW * 1.1;
  const sigSampleH = estSigH * 1.05;
  const sigBgLum =
    hasTypedSig || (state.signature.mode === 'image' && state.signature.uploadedDataUrl)
      ? sampleRegionLuminance(
          canvas,
          ctx,
          scale,
          sigCenterX - sigSampleW / 2,
          sigCenterY - sigSampleH / 2,
          sigSampleW,
          sigSampleH
        )
      : null;
  const sigContrast = sigBgLum !== null ? wcagContrastRatio(sigLum, sigBgLum) : 10;
  const needsSigBacking =
    hasTypedSig && sigContrast < 4.5;

  if (state.textShadow || needsSigBacking) {
    ctx.shadowColor = sigIsLight ? 'rgba(0,0,0,0.72)' : 'rgba(255,255,255,0.78)';
    ctx.shadowBlur = needsSigBacking ? 10 : 12;
    ctx.shadowOffsetY = needsSigBacking ? 1 : 2;
  }

  if (state.signature.mode === 'image' && state.signature.uploadedDataUrl) {
    try {
      const sigImg = await loadImageCached(state.signature.uploadedDataUrl);
      const processed = buildProcessedSignatureCanvas(
        sigImg,
        state.signature.removeWhiteThreshold,
        undefined
      );
      const maxSigW = baseUnit * 0.34 * sigScale;
      const maxSigH = baseUnit * 0.17 * sigScale;
      const ratio = Math.min(maxSigW / (processed.width || 1), maxSigH / (processed.height || 1));
      sigW = processed.width * ratio;
      sigH = processed.height * ratio;
      ctx.drawImage(processed, sigCenterX - sigW / 2, sigCenterY - sigH / 2, sigW, sigH);
    } catch {
      // ignore
    }
  } else if (hasTypedSig) {
    const namePx = estNamePx;
    const subPx = estSubPx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `700 ${namePx}px ${fontPreset.sigFamily}`;
    const nameW = ctx.measureText(state.signature.typedName.trim()).width;
    let subW = 0;
    if (hasSubSig) {
      ctx.font = `500 ${subPx}px ${fontPreset.bodyFamily}`;
      subW = ctx.measureText(state.signature.typedSubtitle.trim()).width;
    }

    sigW = Math.max(baseUnit * 0.18, Math.max(nameW, subW) + baseUnit * 0.04);
    sigH = estSigH;

    // Auto frosted pill backing when signature contrast dips below WCAG AA 4.5:1
    if (needsSigBacking) {
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = sigIsLight
        ? 'rgba(14, 20, 26, 0.64)'
        : 'rgba(252, 250, 245, 0.84)';
      drawRoundedRect(
        ctx,
        sigCenterX - sigW / 2 - baseUnit * 0.015,
        sigCenterY - sigH / 2 - baseUnit * 0.008,
        sigW + baseUnit * 0.03,
        sigH + baseUnit * 0.016,
        Math.min(14, baseUnit * 0.018)
      );
      ctx.fill();
      ctx.restore();
    }

    ctx.font = `700 ${namePx}px ${fontPreset.sigFamily}`;
    ctx.fillStyle = sigColor;
    const nameY = hasSubSig ? sigCenterY - subPx * 0.68 : sigCenterY;
    ctx.fillText(state.signature.typedName.trim(), sigCenterX, nameY);

    if (hasSubSig) {
      ctx.font = `500 ${subPx}px ${fontPreset.bodyFamily}`;
      ctx.globalAlpha = 0.94;
      ctx.fillText(
        state.signature.typedSubtitle.trim(),
        sigCenterX,
        sigCenterY + namePx * 0.62
      );
      ctx.globalAlpha = 1;
    }
  }

  // Unified high-contrast dark pill date stamp for BOTH Christmas and 2027 New Year cards
  if (state.showDateStamp && state.dateStampText.trim()) {
    const stampLabel = state.dateStampText.trim();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${datePx}px "Playfair Display", "Noto Serif TC", serif`;
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.06em';
    }
    const labelW = ctx.measureText(stampLabel).width;
    const padX = datePx * 0.76;
    const padY = datePx * 0.38;
    const pillW = labelW + padX * 2;
    const pillH = datePx + padY * 2;

    const defaultStampY =
      state.frameStyle === 'polaroid'
        ? logicalH - Math.min(logicalW, logicalH) * 0.055
        : logicalH - Math.min(logicalW, logicalH) * 0.088;
    const hasCustomPos = Boolean(!state.customImageUrl && tpl.dateStampPos);
    const stampX = hasCustomPos && tpl.dateStampPos ? tpl.dateStampPos.x * logicalW : logicalW * 0.5;
    let stampY = hasCustomPos && tpl.dateStampPos ? tpl.dateStampPos.y * logicalH : defaultStampY;

    // Guarantee clearance above ivory band in both 1:1 and 3:4 exports
    if (!state.customImageUrl && tpl.brandMark?.variant === 'ivory-band') {
      const bandTop = logicalH * (1 - 0.145);
      stampY = Math.min(stampY, bandTop - pillH * 0.75);
    }

    // Clamp cleanly inside canvas borders
    const margin = baseUnit * 0.025;
    const clampedX = Math.max(margin + pillW / 2, Math.min(logicalW - margin - pillW / 2, stampX));
    const clampedY = Math.max(margin + pillH / 2, Math.min(logicalH - margin - pillH / 2, stampY));

    // Unified dark translucent rounded backing + light gold-ivory text (WCAG AAA contrast on all cards)
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(14, 19, 26, 0.78)';
    drawRoundedRect(ctx, clampedX - pillW / 2, clampedY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 201, 109, 0.62)';
    ctx.lineWidth = Math.max(1, baseUnit * 0.0014);
    ctx.stroke();

    ctx.fillStyle = '#FAF0CE';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.globalAlpha = 1;
    ctx.fillText(stampLabel, clampedX, clampedY + 1);
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    }
    ctx.restore();
  }
  ctx.restore();

  const textBox: HitBox = { x: boxX, y: boxY, w: boxW, h: boxH };
  const sigBox: HitBox = {
    x: sigCenterX - sigW / 2 - 12,
    y: sigCenterY - sigH / 2 - 10,
    w: sigW + 24,
    h: sigH + 20,
  };

  // 6. Editor-only interactive guides (never rendered in exported downloads)
  if (options?.snapX) {
    ctx.save();
    ctx.strokeStyle = '#8E1F2A';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 5]);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(logicalW * 0.5, 0);
    ctx.lineTo(logicalW * 0.5, logicalH);
    ctx.stroke();
    ctx.restore();
  }
  if (options?.snapY) {
    ctx.save();
    ctx.strokeStyle = '#8E1F2A';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 5]);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, logicalH * 0.5);
    ctx.lineTo(logicalW, logicalH * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  if (options?.highlight && options.highlight !== 'none') {
    const target = options.highlight === 'text' ? textBox : sigBox;
    ctx.save();
    ctx.strokeStyle = '#8E1F2A';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.globalAlpha = 0.85;
    drawRoundedRect(ctx, target.x, target.y, target.w, target.h, 8);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return { textBox, sigBox };
}
