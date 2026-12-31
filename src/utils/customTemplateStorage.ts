import { AspectRatioId, CardMode, CardTemplate } from '../data/presets';

export const STORAGE_CUSTOM_TEMPLATES_KEY = 'winter_card_atelier_custom_templates_v1';

export interface StoredCustomTemplate {
  id: string;
  name: string;
  mode: CardMode;
  officialVariant: 'blank' | 'chairman';
  recommendedRatio: AspectRatioId;
  imageUrl: string;
  isDark: boolean;
  createdAt: number;
}

export interface ProcessedTemplateImage {
  dataUrl: string;
  ratio: AspectRatioId;
  isDark: boolean;
  suggestedName: string;
}

/**
 * Loads user-saved default templates from localStorage safely.
 */
export function loadCustomTemplates(): StoredCustomTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredCustomTemplate =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.imageUrl === 'string' &&
        (item.mode === 'christmas' || item.mode === 'new-year-2027') &&
        (item.officialVariant === 'blank' || item.officialVariant === 'chairman')
    );
  } catch {
    return [];
  }
}

/**
 * Saves user default templates to localStorage.
 * Returns false if browser storage quota is exceeded.
 */
export function saveCustomTemplates(list: StoredCustomTemplate[]): boolean {
  try {
    localStorage.setItem(STORAGE_CUSTOM_TEMPLATES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export const STORAGE_HIDDEN_TEMPLATES_KEY = 'winter_card_atelier_hidden_templates_v2';
const LEGACY_HIDDEN_TEMPLATES_KEY = 'winter_card_atelier_hidden_templates_v1';

/**
 * Loads IDs of built-in default templates removed/hidden by the user.
 * Automatically clears the legacy v1 key so previously hidden preloaded images reappear.
 */
export function loadHiddenTemplateIds(): string[] {
  try {
    localStorage.removeItem(LEGACY_HIDDEN_TEMPLATES_KEY);
    const raw = localStorage.getItem(STORAGE_HIDDEN_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

/**
 * Persists IDs of built-in default templates removed/hidden by the user.
 */
export function saveHiddenTemplateIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_HIDDEN_TEMPLATES_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('read_failed'));
      }
    };
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode_failed'));
    img.src = src;
  });
}

/**
 * Compresses an uploaded image (file or existing data URL) so it fits reliably in
 * localStorage while staying sharp for 1080×1080 / 900×1200 exports.
 * Also auto-detects recommended aspect ratio and dark/light text contrast.
 */
export async function processTemplateImageDataUrl(
  sourceDataUrl: string,
  fileName?: string
): Promise<ProcessedTemplateImage> {
  const img = await loadHtmlImage(sourceDataUrl);
  const natW = img.naturalWidth || 1080;
  const natH = img.naturalHeight || 1080;

  // Auto-detect closest supported aspect ratio
  const aspect = natW / natH;
  const ratio: AspectRatioId = aspect < 0.88 ? '3:4' : '1:1';

  // Resize down to at most 1280px on the longest side to stay within localStorage budget
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const outW = Math.max(1, Math.round(natW * scale));
  const outH = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('canvas_unavailable');
  }
  ctx.drawImage(img, 0, 0, outW, outH);

  // Sample luminance across a tiny grid to suggest dark/light default text color
  let avgLum = 120;
  try {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 24;
    sampleCanvas.height = 24;
    const sCtx = sampleCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, 24, 24);
      const pixels = sCtx.getImageData(0, 0, 24, 24).data;
      let sum = 0;
      const count = pixels.length / 4;
      for (let i = 0; i < pixels.length; i += 4) {
        sum += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      }
      avgLum = sum / Math.max(1, count);
    }
  } catch {
    // ignore sampling error
  }

  const isDark = avgLum < 140;
  // Use JPEG 0.84 for compact storage while preserving smooth gradients & crisp details
  const dataUrl = canvas.toDataURL('image/jpeg', 0.84);

  const cleanedName = (fileName || '自訂預設底稿')
    .replace(/\.[^.]+$/, '')
    .trim()
    .slice(0, 16);

  return {
    dataUrl,
    ratio,
    isDark,
    suggestedName: cleanedName || '自訂預設底稿',
  };
}

export async function processTemplateImageFile(file: File): Promise<ProcessedTemplateImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇 JPG、PNG 或 WebP 格式的圖片檔案。');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('圖片檔案過大，請選擇 15MB 以內的檔案。');
  }
  const raw = await readDataUrl(file);
  return processTemplateImageDataUrl(raw, file.name);
}

/**
 * Converts a stored custom template into a standard CardTemplate compatible with
 * the editor, drag positioning, art styles, chairman Step-4 jump, and export renderer.
 */
export function toCardTemplate(item: StoredCustomTemplate): CardTemplate {
  const isChairman = item.officialVariant === 'chairman';
  const defaultGold = item.isDark ? '#F5DA8E' : '#1B2420';
  const defaultAccent = item.isDark ? '#E5C77E' : '#8E1F2A';
  const modeLabel = item.mode === 'new-year-2027' ? '2027 新年' : '聖誕';

  return {
    id: item.id,
    mode: item.mode,
    name: item.name,
    styleTag: isChairman
      ? `自訂落詞版 · ${item.recommendedRatio} 直達 Step 4`
      : `自訂預設 · ${modeLabel} ${item.recommendedRatio}`,
    group: 'official',
    officialVariant: item.officialVariant,
    recommendedRatio: item.recommendedRatio,
    imageUrl: item.imageUrl,
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.5, y: 0.9 },
    dateStampTheme: item.isDark ? 'dark' : 'light',
    isDark: item.isDark,
    hasEmbeddedHeadline: isChairman,
    hasEmbeddedSignature: isChairman,
    defaultShowDateStamp: false,
    defaultHeadlineSize: 0.85,
    defaultBodySize: 0.92,
    defaultLineHeight: 1.55,
    defaultSigScale: 0.95,
    defaultSigColor: defaultGold,
    defaultTextShadow: item.isDark,
    defaultTextColor: defaultGold,
    defaultAccentColor: defaultAccent,
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.44,
    defaultSigX: 0.5,
    defaultSigY: 0.68,
    defaultTextWidth: 0.72,
    defaultOverlay: isChairman ? 0 : item.isDark ? 0.14 : 0.08,
  };
}
