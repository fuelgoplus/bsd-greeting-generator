import { AspectRatioId, CardMode, CardTemplate } from '../data/presets';

export const STORAGE_CUSTOM_TEMPLATES_KEY = 'winter_card_atelier_custom_templates_v2';
const LEGACY_CUSTOM_TEMPLATES_KEY = 'winter_card_atelier_custom_templates_v1';

export interface CustomTemplateLayout {
  defaultTextX?: number;
  defaultTextY?: number;
  defaultSigX?: number;
  defaultSigY?: number;
  defaultTextWidth?: number;
  defaultHeadlineSize?: number;
  defaultBodySize?: number;
  defaultLineHeight?: number;
  defaultSigScale?: number;
  defaultTextColor?: string;
  defaultAccentColor?: string;
  defaultSigColor?: string;
  defaultShowDateStamp?: boolean;
  defaultTextShadow?: boolean;
}

export interface StoredCustomTemplate {
  id: string;
  name: string;
  originalFileName?: string;
  mode: CardMode;
  officialVariant: 'blank' | 'chairman';
  recommendedRatio: AspectRatioId;
  imageUrl: string;
  isDark: boolean;
  createdAt: number;
  defaultLayout?: CustomTemplateLayout;
}

const SEED_BASE_TS = new Date('2026-12-30T16:00:00Z').getTime();

/**
 * Default preloaded images for the 「上傳」 view (2027 New Year).
 * Ordered newest-first: 無字版 (row 1) → 今展版 (row 2) → 董事長版 (row 3).
 * Any new user upload receives Date.now() and automatically appears first.
 */
export const SEEDED_UPLOAD_TEMPLATES: StoredCustomTemplate[] = [
  // Row 1 — 無字版 (editable blank editions)
  {
    id: 'custom_tpl_ny_blank_fireworks_2027',
    name: '2027 煙火綻放（無字版）',
    originalFileName: '無字版_1.png',
    mode: 'new-year-2027',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____1__fd71b619.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 9000,
    defaultLayout: {
      defaultTextX: 0.5,
      defaultTextY: 0.625,
      defaultSigX: 0.5,
      defaultSigY: 0.79,
      defaultTextWidth: 0.72,
      defaultHeadlineSize: 0.72,
      defaultBodySize: 0.84,
      defaultLineHeight: 1.5,
      defaultSigScale: 0.86,
      defaultTextColor: '#FBF8F1',
      defaultAccentColor: '#F2B5C4',
      defaultSigColor: '#FBF8F1',
      defaultShowDateStamp: false,
      defaultTextShadow: true,
    },
  },
  {
    id: 'custom_tpl_ny_blank_horizon_2027',
    name: '2027 曙光啟航（無字版）',
    originalFileName: '無字版_2.png',
    mode: 'new-year-2027',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____2__db6f6b16.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 8000,
    defaultLayout: {
      defaultTextX: 0.5,
      defaultTextY: 0.285,
      defaultSigX: 0.5,
      defaultSigY: 0.455,
      defaultTextWidth: 0.76,
      defaultHeadlineSize: 0.72,
      defaultBodySize: 0.84,
      defaultLineHeight: 1.5,
      defaultSigScale: 0.86,
      defaultTextColor: '#FBF8F1',
      defaultAccentColor: '#F4C6BE',
      defaultSigColor: '#F4C6BE',
      defaultShowDateStamp: false,
      defaultTextShadow: true,
    },
  },
  {
    id: 'custom_tpl_ny_blank_goat_2027',
    name: '2027 金羊迎春（無字版）',
    originalFileName: '無字版_3.png',
    mode: 'new-year-2027',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____3__87e843da.png',
    isDark: false,
    createdAt: SEED_BASE_TS + 7000,
    defaultLayout: {
      defaultTextX: 0.68,
      defaultTextY: 0.305,
      defaultSigX: 0.68,
      defaultSigY: 0.495,
      defaultTextWidth: 0.52,
      defaultHeadlineSize: 0.66,
      defaultBodySize: 0.78,
      defaultLineHeight: 1.48,
      defaultSigScale: 0.82,
      defaultTextColor: '#6D1D24',
      defaultAccentColor: '#8E1F2A',
      defaultSigColor: '#4A1217',
      defaultShowDateStamp: false,
      defaultTextShadow: false,
    },
  },
  // Row 2 — 今展科技 敬賀 (ready-to-share company editions)
  {
    id: 'custom_tpl_ny_company_fireworks_2027',
    name: '2027 煙火綻放（今展版）',
    originalFileName: '今展版_1.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_______1__4df3b398.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 6000,
  },
  {
    id: 'custom_tpl_ny_company_horizon_2027',
    name: '2027 曙光啟航（今展版）',
    originalFileName: '今展版_2.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_______2__2f3f30c9.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 5000,
  },
  {
    id: 'custom_tpl_ny_company_goat_2027',
    name: '2027 金羊迎春（今展版）',
    originalFileName: '今展版_3.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_______3__e8bdcaaa.png',
    isDark: false,
    createdAt: SEED_BASE_TS + 4000,
  },
  // Row 3 — 王琴賢董事長 敬賀 (ready-to-share chairman editions)
  {
    id: 'custom_tpl_ny_chairman_fireworks_2027',
    name: '2027 煙火綻放（董事長版）',
    originalFileName: '董事長版_1.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________1__8b27f8ea.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 3000,
  },
  {
    id: 'custom_tpl_ny_chairman_horizon_2027',
    name: '2027 曙光啟航（董事長版）',
    originalFileName: '董事長版_2.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________2__2f9cfa52.png',
    isDark: true,
    createdAt: SEED_BASE_TS + 2000,
  },
  {
    id: 'custom_tpl_ny_chairman_goat_2027',
    name: '2027 金羊迎春（董事長版）',
    originalFileName: '董事長版_3.png',
    mode: 'new-year-2027',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________3__913445ec.png',
    isDark: false,
    createdAt: SEED_BASE_TS + 1000,
  },
];

export interface ProcessedTemplateImage {
  dataUrl: string;
  ratio: AspectRatioId;
  isDark: boolean;
  suggestedName: string;
  originalFileName: string;
}

export function formatTemplateTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}

/**
 * Loads user-saved templates for the 「上傳」 view from localStorage.
 * Clears legacy v1 entries and seeds the 9 official 2027 templates on first load.
 */
export function loadCustomTemplates(): StoredCustomTemplate[] {
  try {
    localStorage.removeItem(LEGACY_CUSTOM_TEMPLATES_KEY);
    const raw = localStorage.getItem(STORAGE_CUSTOM_TEMPLATES_KEY);
    if (raw === null) {
      saveCustomTemplates(SEEDED_UPLOAD_TEMPLATES);
      return [...SEEDED_UPLOAD_TEMPLATES];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      saveCustomTemplates(SEEDED_UPLOAD_TEMPLATES);
      return [...SEEDED_UPLOAD_TEMPLATES];
    }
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
    return [...SEEDED_UPLOAD_TEMPLATES];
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

  // Sample luminance weighted toward the center text region (75% center + 25% overall)
  // so light-center cards with dark borders correctly receive dark ink text.
  let avgLum = 120;
  try {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 24;
    sampleCanvas.height = 24;
    const sCtx = sampleCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, 24, 24);
      const pixels = sCtx.getImageData(0, 0, 24, 24).data;
      let allSum = 0;
      let allCount = 0;
      let centerSum = 0;
      let centerCount = 0;
      for (let y = 0; y < 24; y++) {
        for (let x = 0; x < 24; x++) {
          const i = (y * 24 + x) * 4;
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          allSum += lum;
          allCount++;
          if (x >= 5 && x <= 18 && y >= 7 && y <= 18) {
            centerSum += lum;
            centerCount++;
          }
        }
      }
      const overallAvg = allSum / Math.max(1, allCount);
      const centerAvg = centerSum / Math.max(1, centerCount);
      avgLum = centerAvg * 0.75 + overallAvg * 0.25;
    }
  } catch {
    // ignore sampling error
  }

  const isDark = avgLum < 136;
  // Use JPEG 0.84 for compact storage while preserving smooth gradients & crisp details
  const dataUrl = canvas.toDataURL('image/jpeg', 0.84);

  const rawFileName = (fileName || '自訂底稿').trim();
  const cleanedName = rawFileName
    .replace(/\.[^.]+$/, '')
    .trim()
    .slice(0, 24);

  return {
    dataUrl,
    ratio,
    isDark,
    suggestedName: cleanedName || '自訂底稿',
    originalFileName: rawFileName || '自訂底稿',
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
  const defaultInk = item.isDark ? '#F5DA8E' : '#18242D';
  const defaultAccent = item.isDark ? '#E5C77E' : '#8E1F2A';
  const modeLabel = item.mode === 'new-year-2027' ? '2027 新年' : '聖誕';

  const layout = item.defaultLayout;

  return {
    id: item.id,
    mode: item.mode,
    name: item.name,
    styleTag: isChairman
      ? `落詞版 · ${item.recommendedRatio} 直達 Step 4`
      : `可編輯 · ${modeLabel} ${item.recommendedRatio}`,
    group: 'official',
    officialVariant: item.officialVariant,
    recommendedRatio: item.recommendedRatio,
    imageUrl: item.imageUrl,
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.5, y: 0.895 },
    dateStampTheme: 'dark',
    isDark: item.isDark,
    hasEmbeddedHeadline: isChairman,
    hasEmbeddedSignature: isChairman,
    defaultShowDateStamp: layout?.defaultShowDateStamp ?? false,
    defaultHeadlineSize: layout?.defaultHeadlineSize ?? 0.8,
    defaultBodySize: layout?.defaultBodySize ?? 0.88,
    defaultLineHeight: layout?.defaultLineHeight ?? 1.52,
    defaultSigScale: layout?.defaultSigScale ?? 0.88,
    defaultSigColor: layout?.defaultSigColor ?? defaultInk,
    defaultTextShadow: layout?.defaultTextShadow ?? item.isDark,
    defaultTextColor: layout?.defaultTextColor ?? defaultInk,
    defaultAccentColor: layout?.defaultAccentColor ?? defaultAccent,
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: layout?.defaultTextX ?? 0.5,
    defaultTextY: layout?.defaultTextY ?? 0.45,
    defaultSigX: layout?.defaultSigX ?? 0.5,
    defaultSigY: layout?.defaultSigY ?? 0.74,
    defaultTextWidth: layout?.defaultTextWidth ?? 0.72,
    defaultOverlay: 0,
  };
}
