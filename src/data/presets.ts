export type AspectRatioId = '1:1' | '3:4';

export type FrameStyleId = 'none' | 'thin-gold' | 'double-ink' | 'polaroid';

export type FontPresetId = 'editorial-serif' | 'handwritten' | 'clean-sans' | 'classic-en';

export type TextAlignMode = 'left' | 'center' | 'right';

export type SignatureMode = 'typed' | 'image';

export type CardMode = 'christmas' | 'new-year-2027';

export type GreetingCategory = 'all' | 'family' | 'business' | 'playful' | 'english';

export type NewYearGreetingCategory = 'all' | 'ny-business' | 'ny-family' | 'ny-tech';

export type EditorTab = 'template' | 'greeting' | 'text' | 'share';

export type ArtStyleId = 'original' | 'watercolor' | 'hand-drawn' | 'ukiyo-e' | 'storybook';

export type ScriptMode = 'traditional' | 'simplified';

export const ART_STYLE_OPTIONS: { id: ArtStyleId; label: string }[] = [
  { id: 'original', label: '原圖' },
  { id: 'watercolor', label: '水彩' },
  { id: 'hand-drawn', label: '手繪' },
  { id: 'ukiyo-e', label: '浮世繪' },
  { id: 'storybook', label: '童書' },
];

export interface CropInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface EmbeddedChairmanCopy {
  lines: string[];
  signature: string;
  x: number;
  y: number;
  width: number;
  color: string;
  fontSizeScale?: number;
  showIvoryBand?: boolean;
}

export interface BrandMarkConfig {
  variant: 'corner-white' | 'ivory-band';
  x: number;
  y: number;
}

export interface CardTemplate {
  id: string;
  mode?: CardMode; // defaults to 'christmas' when omitted
  name: string;
  styleTag: string;
  group?: 'official' | 'curated';
  officialVariant?: 'blank' | 'chairman';
  recommendedRatio: AspectRatioId;
  imageUrl?: string;
  /** Optional procedural solid paper gradient when no imageUrl is used */
  paperFill?: {
    primary: string;
    secondary: string;
    accentLine: string;
    motif: 'pine-minimal' | 'snow-vellum';
  };
  /** Crop away surrounding studio table margin so exported card is full-bleed */
  cropInset?: CropInset;
  /** Optional vector ARLITECH brand mark drawn on canvas (never overlaps date stamp) */
  brandMark?: BrandMarkConfig;
  /** Optional explicit normalized position for date stamp so it never collides with logo */
  dateStampPos?: { x: number; y: number };
  /** Contrast theme for the subtle date stamp pill backing (defaults to dark for dark cards) */
  dateStampTheme?: 'dark' | 'light';
  /** Optional vector-crisp embedded Chairman's greeting copy (for NY 2027 ready-to-share editions) */
  embeddedChairmanCopy?: EmbeddedChairmanCopy;
  isDark: boolean;
  hasEmbeddedHeadline?: boolean;
  hasEmbeddedSignature?: boolean;
  defaultShowDateStamp?: boolean;
  defaultHeadlineSize?: number;
  defaultBodySize?: number;
  defaultLineHeight?: number;
  defaultSigScale?: number;
  defaultSigColor?: string;
  defaultTextShadow?: boolean;
  defaultTextColor: string;
  defaultAccentColor: string;
  defaultFrame: FrameStyleId;
  defaultAlign: TextAlignMode;
  defaultTextX: number; // 0..1 normalized center/anchor X
  defaultTextY: number; // 0..1 normalized center Y
  defaultSigX: number;
  defaultSigY: number;
  defaultTextWidth: number; // fraction of canvas width
  defaultOverlay: number; // 0..0.75
}

export interface GreetingPreset {
  id: string;
  mode?: CardMode; // defaults to 'christmas' when omitted
  category: Exclude<GreetingCategory, 'all'> | Exclude<NewYearGreetingCategory, 'all'>;
  categoryLabel: string;
  title: string;
  salutation: string;
  body: string;
  fontPreset?: FontPresetId;
}

export interface SignatureData {
  mode: SignatureMode;
  typedName: string;
  typedSubtitle: string;
  uploadedDataUrl: string;
  /** 0 = off, 1..100 luminance threshold to remove white paper background from uploaded signature */
  removeWhiteThreshold: number;
  scale: number; // 0.5..1.8
  tintColor: string; // used for typed & optional signature preview
}

export interface CardState {
  cardMode: CardMode;
  templateId: string;
  customImageUrl: string | null;
  customImageName: string | null;
  customImageFit: 'cover' | 'contain';
  customImageBlur: number; // 0..16 px
  overlayOpacity: number; // 0..0.75
  overlayTint: 'dark' | 'light';
  aspectRatio: AspectRatioId;
  frameStyle: FrameStyleId;
  artStyle: ArtStyleId;
  scriptMode: ScriptMode;

  salutation: string;
  headline: string;
  body: string;

  fontPreset: FontPresetId;
  textAlign: TextAlignMode;
  textColor: string;
  accentColor: string;
  salutationSize: number; // scale multiplier 0.65..1.6
  headlineSize: number; // scale multiplier 0.6..1.6
  bodySize: number; // scale multiplier 0.65..1.5
  lineHeight: number; // 1.3..2.2
  textBackdrop: boolean; // subtle frosted scrim behind text for busy photos
  textShadow: boolean;

  textX: number; // 0.1..0.9
  textY: number; // 0.1..0.85
  sigX: number; // 0.1..0.9
  sigY: number; // 0.15..0.92
  showDateStamp: boolean;
  dateStampText: string;

  signature: SignatureData;
}

export interface SavedDraft {
  id: string;
  name: string;
  mode?: CardMode;
  savedAt: string;
  thumbnailDataUrl?: string;
  state: CardState;
}

export const ASPECT_RATIOS: Record<
  AspectRatioId,
  { label: string; width: number; height: number; ratioLabel: string }
> = {
  '1:1': { label: '方型', width: 1080, height: 1080, ratioLabel: '1:1' },
  '3:4': { label: '直式', width: 900, height: 1200, ratioLabel: '3:4' },
};

export const FRAME_OPTIONS: { id: FrameStyleId; label: string }[] = [
  { id: 'none', label: '無邊框' },
  { id: 'thin-gold', label: '細金線' },
  { id: 'double-ink', label: '雙線信箋' },
  { id: 'polaroid', label: '留白相框' },
];

export const FONT_PRESETS: {
  id: FontPresetId;
  label: string;
  sample: string;
  headlineFamily: string;
  bodyFamily: string;
  sigFamily: string;
  headlineWeight: string;
  letterSpacing: string;
}[] = [
  {
    id: 'editorial-serif',
    label: '典雅襯線',
    sample: '聖誕快樂',
    headlineFamily: '"Noto Serif TC", "Playfair Display", Georgia, serif',
    bodyFamily: '"Noto Serif TC", "Plus Jakarta Sans", serif',
    sigFamily: '"LXGW WenKai TC", "Caveat", cursive',
    headlineWeight: '700',
    letterSpacing: '0.08em',
  },
  {
    id: 'handwritten',
    label: '手寫鋼筆',
    sample: '冬日安好',
    headlineFamily: '"LXGW WenKai TC", "Caveat", cursive',
    bodyFamily: '"LXGW WenKai TC", "Noto Sans TC", sans-serif',
    sigFamily: '"LXGW WenKai TC", "Caveat", cursive',
    headlineWeight: '700',
    letterSpacing: '0.04em',
  },
  {
    id: 'clean-sans',
    label: '溫潤黑體',
    sample: '歲末順心',
    headlineFamily: '"Noto Sans TC", "Plus Jakarta Sans", sans-serif',
    bodyFamily: '"Noto Sans TC", "Plus Jakarta Sans", sans-serif',
    sigFamily: '"LXGW WenKai TC", "Caveat", cursive',
    headlineWeight: '700',
    letterSpacing: '0.1em',
  },
  {
    id: 'classic-en',
    label: '西洋花體',
    sample: 'Noël',
    headlineFamily: '"Playfair Display", "Noto Serif TC", Georgia, serif',
    bodyFamily: '"Plus Jakarta Sans", "Noto Serif TC", sans-serif',
    sigFamily: '"Caveat", "LXGW WenKai TC", cursive',
    headlineWeight: '700',
    letterSpacing: '0.02em',
  },
];

export const TEXT_COLOR_SWATCHES = [
  { label: '象牙白', value: '#FBF8F1' },
  { label: '松墨黑', value: '#1B2420' },
  { label: '古銅金', value: '#D6B87A' },
  { label: '深酒紅', value: '#7A1C26' },
  { label: '霧松綠', value: '#224436' },
  { label: '炭灰棕', value: '#4A4640' },
];

export const DEFAULT_TEMPLATES: CardTemplate[] = [
  {
    id: 'arlitech-circuit',
    name: '電路聖誕樹',
    styleTag: '今展官方 · 1:1 科技藍金',
    group: 'official',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____1__0_ce623749.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.73, y: 0.87 },
    dateStampTheme: 'dark',
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: false,
    defaultHeadlineSize: 0.68,
    defaultBodySize: 0.8,
    defaultLineHeight: 1.48,
    defaultSigScale: 0.86,
    defaultSigColor: '#F5DA8E',
    defaultTextShadow: true,
    defaultTextColor: '#F5DA8E',
    defaultAccentColor: '#E5C77E',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.73,
    defaultTextY: 0.405,
    defaultSigX: 0.73,
    defaultSigY: 0.635,
    defaultTextWidth: 0.44,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-gala',
    name: '華麗煙火樹',
    styleTag: '今展官方 · 1:1 翡翠金輝',
    group: 'official',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____2__0_84b7ad8c.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.43, y: 0.705 },
    dateStampTheme: 'dark',
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: false,
    defaultHeadlineSize: 0.72,
    defaultBodySize: 0.82,
    defaultLineHeight: 1.5,
    defaultSigScale: 0.86,
    defaultSigColor: '#F3D680',
    defaultTextShadow: true,
    defaultTextColor: '#F3D680',
    defaultAccentColor: '#E8C96D',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.43,
    defaultTextY: 0.35,
    defaultSigX: 0.43,
    defaultSigY: 0.59,
    defaultTextWidth: 0.5,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-starry',
    name: '星空幾何松樹',
    styleTag: '今展官方 · 1:1 星空藍',
    group: 'official',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____4__0_f647181b.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.18, y: 0.17 },
    dateStampTheme: 'dark',
    isDark: false,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: false,
    defaultHeadlineSize: 0.58,
    defaultBodySize: 0.72,
    defaultLineHeight: 1.38,
    defaultSigScale: 0.76,
    defaultSigColor: '#0E5B6B',
    defaultTextShadow: false,
    defaultTextColor: '#2C261B',
    defaultAccentColor: '#0E5B6B',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.765,
    defaultSigX: 0.5,
    defaultSigY: 0.925,
    defaultTextWidth: 0.64,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-crimson',
    name: '緋紅幾何松樹',
    styleTag: '今展官方 · 1:1 緋紅金星',
    group: 'official',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/_____3__0_addebd0f.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.18, y: 0.17 },
    dateStampTheme: 'dark',
    isDark: false,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: false,
    defaultHeadlineSize: 0.58,
    defaultBodySize: 0.72,
    defaultLineHeight: 1.38,
    defaultSigScale: 0.76,
    defaultSigColor: '#8E1F2A',
    defaultTextShadow: false,
    defaultTextColor: '#2C221E',
    defaultAccentColor: '#8E1F2A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.765,
    defaultSigX: 0.5,
    defaultSigY: 0.925,
    defaultTextWidth: 0.64,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-gala-chairman',
    name: '華麗煙火樹（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________1__0_c28e2f96.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.43, y: 0.71 },
    dateStampTheme: 'dark',
    isDark: true,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#E8C96D',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.43,
    defaultTextY: 0.36,
    defaultSigX: 0.43,
    defaultSigY: 0.565,
    defaultTextWidth: 0.5,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-circuit-chairman',
    name: '電路聖誕樹（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________2__b004e486.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.73, y: 0.87 },
    dateStampTheme: 'dark',
    isDark: true,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: true,
    defaultTextColor: '#E5C77E',
    defaultAccentColor: '#E5C77E',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.73,
    defaultTextY: 0.415,
    defaultSigX: 0.73,
    defaultSigY: 0.6,
    defaultTextWidth: 0.44,
    defaultOverlay: 0,
  },
  {
    id: 'arlitech-starry-chairman',
    name: '星空幾何松樹（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/assets/aistudio/________3__0_829472c5.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    dateStampPos: { x: 0.18, y: 0.17 },
    dateStampTheme: 'dark',
    isDark: false,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: false,
    defaultTextColor: '#2C261B',
    defaultAccentColor: '#0E5B6B',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.79,
    defaultSigX: 0.5,
    defaultSigY: 0.94,
    defaultTextWidth: 0.64,
    defaultOverlay: 0,
  },
  {
    id: 'midnight-pine',
    name: '雪夜冷杉',
    styleTag: '深松綠 · 壓紋金雪',
    recommendedRatio: '3:4',
    imageUrl: '/src/assets/images/card_midnight_pine_1798095980704.jpg',
    cropInset: { top: 0.075, right: 0.095, bottom: 0.075, left: 0.095 },
    isDark: true,
    defaultTextColor: '#F6F1E6',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'thin-gold',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.36,
    defaultSigX: 0.5,
    defaultSigY: 0.68,
    defaultTextWidth: 0.72,
    defaultOverlay: 0,
  },
  {
    id: 'holly-botanical',
    name: '冬青棉紙',
    styleTag: '暖白 · 水彩植物',
    recommendedRatio: '3:4',
    imageUrl: '/src/assets/images/card_holly_botanical_1798095985543.jpg',
    cropInset: { top: 0.125, right: 0.145, bottom: 0.12, left: 0.145 },
    isDark: false,
    defaultTextColor: '#1E2C24',
    defaultAccentColor: '#8E1F2A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.45,
    defaultSigX: 0.5,
    defaultSigY: 0.72,
    defaultTextWidth: 0.68,
    defaultOverlay: 0,
  },
  {
    id: 'crimson-foil',
    name: '酒紅燙金',
    styleTag: '勃艮第 · 細線星紋',
    recommendedRatio: '3:4',
    imageUrl: '/src/assets/images/card_crimson_foil_1798095985322.jpg',
    cropInset: { top: 0.088, right: 0.105, bottom: 0.088, left: 0.105 },
    isDark: true,
    defaultTextColor: '#FAF4E8',
    defaultAccentColor: '#DFC389',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.4,
    defaultSigX: 0.5,
    defaultSigY: 0.73,
    defaultTextWidth: 0.68,
    defaultOverlay: 0,
  },
  {
    id: 'snowy-cabin',
    name: '北國木屋',
    styleTag: '暮藍 · 風景水粉',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/card_snowy_cabin_1798095982676.jpg',
    cropInset: { top: 0.036, right: 0.03, bottom: 0.038, left: 0.03 },
    isDark: true,
    defaultTextColor: '#FBF8F1',
    defaultAccentColor: '#E5CAA0',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.28,
    defaultSigX: 0.5,
    defaultSigY: 0.5,
    defaultTextWidth: 0.68,
    defaultOverlay: 0.08,
  },
  {
    id: 'gold-wreath',
    name: '尤加利花環',
    styleTag: '象牙 · 手繪花圈',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/card_gold_wreath_1798095983400.jpg',
    cropInset: { top: 0.095, right: 0.095, bottom: 0.095, left: 0.095 },
    isDark: false,
    defaultTextColor: '#1E2C24',
    defaultAccentColor: '#8E1F2A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.44,
    defaultSigX: 0.5,
    defaultSigY: 0.69,
    defaultTextWidth: 0.56,
    defaultOverlay: 0,
  },
  {
    id: 'candle-hearth',
    name: '燭光靜物',
    styleTag: '深褐 · 底片攝影',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/card_candle_hearth_1798095983685.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    isDark: true,
    defaultTextColor: '#F5EFE4',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'thin-gold',
    defaultAlign: 'left',
    defaultTextX: 0.66,
    defaultTextY: 0.4,
    defaultSigX: 0.66,
    defaultSigY: 0.72,
    defaultTextWidth: 0.5,
    defaultOverlay: 0.08,
  },
  {
    id: 'paper-spruce',
    name: '霧松素箋',
    styleTag: '純色 · 靜謐綠紙',
    recommendedRatio: '3:4',
    paperFill: {
      primary: '#233831',
      secondary: '#182823',
      accentLine: '#C9AD74',
      motif: 'pine-minimal',
    },
    isDark: true,
    defaultTextColor: '#F5F0E6',
    defaultAccentColor: '#D3B678',
    defaultFrame: 'thin-gold',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.42,
    defaultSigX: 0.5,
    defaultSigY: 0.72,
    defaultTextWidth: 0.72,
    defaultOverlay: 0,
  },
  {
    id: 'paper-snow',
    name: '雪白活版',
    styleTag: '純色 · 極簡棉白',
    recommendedRatio: '3:4',
    paperFill: {
      primary: '#FCFBF7',
      secondary: '#F2EFE6',
      accentLine: '#8E1F2A',
      motif: 'snow-vellum',
    },
    isDark: false,
    defaultTextColor: '#19221E',
    defaultAccentColor: '#8E1F2A',
    defaultFrame: 'double-ink',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.42,
    defaultSigX: 0.5,
    defaultSigY: 0.72,
    defaultTextWidth: 0.72,
    defaultOverlay: 0,
  },
  // ==== 2027 New Year ARLITECH Official Collection (4 Blank + 3 Chairman Editions) ====
  {
    id: 'ny-circuit-fireworks',
    mode: 'new-year-2027',
    name: '電路煙火',
    styleTag: '今展官方 · 1:1 午夜藍金',
    group: 'official',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_circuit_fireworks_1798690063582.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'corner-white', x: 0.79, y: 0.895 },
    dateStampPos: { x: 0.72, y: 0.755 },
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: true,
    defaultHeadlineSize: 0.68,
    defaultBodySize: 0.78,
    defaultLineHeight: 1.48,
    defaultSigScale: 0.82,
    defaultSigColor: '#E8C96D',
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.72,
    defaultTextY: 0.39,
    defaultSigX: 0.72,
    defaultSigY: 0.625,
    defaultTextWidth: 0.44,
    defaultOverlay: 0,
  },
  {
    id: 'ny-golden-clouds',
    mode: 'new-year-2027',
    name: '金色祥雲與晶片',
    styleTag: '今展官方 · 1:1 墨翡翠金',
    group: 'official',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_golden_clouds_1798690064670.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'corner-white', x: 0.81, y: 0.095 },
    dateStampPos: { x: 0.64, y: 0.685 },
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: true,
    defaultHeadlineSize: 0.68,
    defaultBodySize: 0.78,
    defaultLineHeight: 1.48,
    defaultSigScale: 0.82,
    defaultSigColor: '#E8C96D',
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.64,
    defaultTextY: 0.33,
    defaultSigX: 0.64,
    defaultSigY: 0.565,
    defaultTextWidth: 0.48,
    defaultOverlay: 0,
  },
  {
    id: 'ny-lantern-fiber',
    mode: 'new-year-2027',
    name: '紅金燈籠與光纖',
    styleTag: '今展官方 · 1:1 緋夜流金',
    group: 'official',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_lantern_fiber_1798690065299.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'corner-white', x: 0.79, y: 0.895 },
    dateStampPos: { x: 0.7, y: 0.76 },
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: true,
    defaultHeadlineSize: 0.68,
    defaultBodySize: 0.78,
    defaultLineHeight: 1.48,
    defaultSigScale: 0.82,
    defaultSigColor: '#E8C96D',
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#E2C278',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.7,
    defaultTextY: 0.39,
    defaultSigX: 0.7,
    defaultSigY: 0.625,
    defaultTextWidth: 0.44,
    defaultOverlay: 0,
  },
  {
    id: 'ny-2027-traces',
    mode: 'new-year-2027',
    name: '2027 數字光雕',
    styleTag: '今展官方 · 1:1 光雕藍金',
    group: 'official',
    officialVariant: 'blank',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_2027_traces_1798690066554.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'corner-white', x: 0.5, y: 0.925 },
    dateStampPos: { x: 0.5, y: 0.848 },
    isDark: true,
    hasEmbeddedHeadline: false,
    defaultShowDateStamp: true,
    defaultHeadlineSize: 0.66,
    defaultBodySize: 0.78,
    defaultLineHeight: 1.45,
    defaultSigScale: 0.8,
    defaultSigColor: '#E8C96D',
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.565,
    defaultSigX: 0.5,
    defaultSigY: 0.745,
    defaultTextWidth: 0.68,
    defaultOverlay: 0,
  },
  {
    id: 'ny-circuit-fireworks-chairman',
    mode: 'new-year-2027',
    name: '電路煙火（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_circuit_fireworks_1798690063582.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'ivory-band', x: 0.5, y: 0.925 },
    dateStampPos: { x: 0.71, y: 0.79 },
    embeddedChairmanCopy: {
      lines: [
        '敬愛的合作夥伴',
        '感謝過去一年的攜手同行',
        '2027 三陽開泰、財源廣進',
        '敬祝 新年快樂，萬事如意！',
      ],
      signature: '王琴賢董事長敬賀',
      x: 0.71,
      y: 0.42,
      width: 0.46,
      color: '#EBD07E',
      fontSizeScale: 0.92,
      showIvoryBand: true,
    },
    isDark: true,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.71,
    defaultTextY: 0.42,
    defaultSigX: 0.71,
    defaultSigY: 0.64,
    defaultTextWidth: 0.46,
    defaultOverlay: 0,
  },
  {
    id: 'ny-golden-clouds-chairman',
    mode: 'new-year-2027',
    name: '金色祥雲（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_golden_clouds_1798690064670.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'ivory-band', x: 0.5, y: 0.925 },
    dateStampPos: { x: 0.63, y: 0.775 },
    embeddedChairmanCopy: {
      lines: [
        '各位貴賓與好友',
        '新歲啟程，光耀未來',
        '願新的一年喜氣洋洋',
        '闔府安康，諸事順遂！',
      ],
      signature: '王琴賢董事長敬賀',
      x: 0.63,
      y: 0.36,
      width: 0.5,
      color: '#EBD07E',
      fontSizeScale: 0.95,
      showIvoryBand: true,
    },
    isDark: true,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.63,
    defaultTextY: 0.36,
    defaultSigX: 0.63,
    defaultSigY: 0.58,
    defaultTextWidth: 0.5,
    defaultOverlay: 0,
  },
  {
    id: 'ny-2027-traces-chairman',
    mode: 'new-year-2027',
    name: '2027 光雕（落詞版）',
    styleTag: '董事長落詞版 · 1:1 可直接分享',
    group: 'official',
    officialVariant: 'chairman',
    recommendedRatio: '1:1',
    imageUrl: '/src/assets/images/ny_2027_traces_1798690066554.jpg',
    cropInset: { top: 0, right: 0, bottom: 0, left: 0 },
    brandMark: { variant: 'ivory-band', x: 0.5, y: 0.925 },
    dateStampPos: { x: 0.5, y: 0.815 },
    embeddedChairmanCopy: {
      lines: [
        '致最珍貴的夥伴與同仁',
        '以創新為光，以品質為基',
        '與今展攜手共創高峰',
        '恭賀新禧，歲歲平安！',
      ],
      signature: '王琴賢董事長敬賀',
      x: 0.5,
      y: 0.61,
      width: 0.72,
      color: '#EBD07E',
      fontSizeScale: 0.92,
      showIvoryBand: true,
    },
    isDark: true,
    hasEmbeddedHeadline: true,
    hasEmbeddedSignature: true,
    defaultShowDateStamp: false,
    defaultTextShadow: true,
    defaultTextColor: '#E8C96D',
    defaultAccentColor: '#D6B87A',
    defaultFrame: 'none',
    defaultAlign: 'center',
    defaultTextX: 0.5,
    defaultTextY: 0.61,
    defaultSigX: 0.5,
    defaultSigY: 0.75,
    defaultTextWidth: 0.72,
    defaultOverlay: 0,
  },
];

export const GREETING_CATEGORIES: { id: GreetingCategory; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'family', label: '親友溫暖' },
  { id: 'business', label: '商務致意' },
  { id: 'playful', label: '輕鬆幽默' },
  { id: 'english', label: '英文祝福' },
];

export const GREETING_PRESETS: GreetingPreset[] = [
  {
    id: 'fam-1',
    category: 'family',
    categoryLabel: '親友溫暖',
    title: '聖誕快樂，平安喜樂',
    salutation: '親愛的朋友，',
    body: '謝謝這一年裡的每一次相聚與問候。\n願冬日的燈火為你帶來溫暖與寧靜，\n新的一年，日子舒緩而閃閃發光。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'fam-2',
    category: 'family',
    categoryLabel: '親友溫暖',
    title: '冬日安好，歲末順心',
    salutation: '給最親愛的家人，',
    body: '無論身在何處，你們總是最安心的港灣。\n願這個耶誕夜充滿熱湯、笑聲與好夢，\n祝願全家健康平安，年年相伴。',
    fontPreset: 'handwritten',
  },
  {
    id: 'fam-3',
    category: 'family',
    categoryLabel: '親友溫暖',
    title: '願你被溫柔以待',
    salutation: 'Dear 摯友，',
    body: '辛苦了一整年，請記得好好犒賞自己。\n把遺憾留在十二月，把期待裝進襪子裡，\n聖誕節快樂，明天會更好。',
    fontPreset: 'handwritten',
  },
  {
    id: 'fam-4',
    category: 'family',
    categoryLabel: '親友溫暖',
    title: '星光落滿整個冬天',
    salutation: '好久不見，',
    body: '雖然各自忙碌，但每逢佳節總會想起你。\n願這張小小的卡片替我捎去遠方的祝福，\nMerry Christmas，期待早日重逢。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'biz-1',
    category: 'business',
    categoryLabel: '商務致意',
    title: '佳節愉快，謹致謝忱',
    salutation: '敬愛的合作夥伴，',
    body: '感謝貴團隊過去一年的信任與支持，\n讓我們得以攜手完成許多重要里程碑。\n敬祝 聖誕快樂，來年業績長紅、順遂平安。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'biz-2',
    category: 'business',
    categoryLabel: '商務致意',
    title: '歲末感恩，展望新程',
    salutation: '親愛的客戶您好，',
    body: '歲末年終之際，謹代表團隊獻上誠摯祝福。\n謝謝您一路以來的肯定與建議，\n願新的一年持續與您同行，共創佳績。',
    fontPreset: 'clean-sans',
  },
  {
    id: 'biz-3',
    category: 'business',
    categoryLabel: '商務致意',
    title: '平安喜樂，萬事順遂',
    salutation: '各位夥伴，',
    body: '感謝這一年彼此的補位與努力，\n每一個看似微小的堅持都值得喝采。\n祝大家聖誕假期放鬆充電，新年好運連連。',
    fontPreset: 'clean-sans',
  },
  {
    id: 'biz-4',
    category: 'business',
    categoryLabel: '商務致意',
    title: 'Season’s Greetings',
    salutation: '尊敬的貴賓，',
    body: '值此溫馨佳節，謹致上最誠摯的問候。\n願聖誕的喜悅與新年的希望伴隨您左右，\n敬祝 闔府安康，商祺。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'play-1',
    category: 'playful',
    categoryLabel: '輕鬆幽默',
    title: '聖誕老人今年加薪了嗎',
    salutation: 'Hey 你好呀，',
    body: '希望你許下的願望今年都不會塞車，\n熱量在十二月自動歸零，錢包自動長胖。\n吃飽喝足，聖誕快樂！',
    fontPreset: 'handwritten',
  },
  {
    id: 'play-2',
    category: 'playful',
    categoryLabel: '輕鬆幽默',
    title: '把煩惱都打包退貨',
    salutation: '親愛的戰友，',
    body: '2026 的 KPI 已經差不多結束了，\n今晚唯一重要的任務就是好好放空與慶祝。\n乾杯，祝你假期睡到自然醒！',
    fontPreset: 'clean-sans',
  },
  {
    id: 'play-3',
    category: 'playful',
    categoryLabel: '輕鬆幽默',
    title: '沒有雪，也有好心情',
    salutation: '嗨，老朋友，',
    body: '雖然窗外沒有下雪，也不太會有麋鹿經過，\n但還是要認真過節、好好吃一頓大餐。\nMerry Christmas & Happy Eating!',
    fontPreset: 'handwritten',
  },
  {
    id: 'en-1',
    category: 'english',
    categoryLabel: '英文祝福',
    title: 'Merry Christmas',
    salutation: 'Dear Friend,',
    body: 'May your days be filled with quiet warmth,\ngood company, and gentle moments of joy.\nWishing you peace and bright beginnings ahead.',
    fontPreset: 'classic-en',
  },
  {
    id: 'en-2',
    category: 'english',
    categoryLabel: '英文祝福',
    title: 'Joy & Peace to You',
    salutation: 'Dearest Family,',
    body: 'Sending love across the miles this winter.\nThank you for making every year feel like home.\nCheers to laughter, grace, and new memories.',
    fontPreset: 'classic-en',
  },
  {
    id: 'en-3',
    category: 'english',
    categoryLabel: '英文祝福',
    title: 'Warmest Wishes',
    salutation: 'To Our Valued Partner,',
    body: 'Thank you for your trust and collaboration\nthroughout this remarkable year.\nWishing you a restful holiday and a prosperous New Year.',
    fontPreset: 'classic-en',
  },
];

export const NEW_YEAR_GREETING_CATEGORIES: { id: NewYearGreetingCategory; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'ny-business', label: '正式商務' },
  { id: 'ny-family', label: '溫馨親友' },
  { id: 'ny-tech', label: '科技感' },
];

// 2027 = 丁未羊年 (Year of the Sheep): strictly uses sheep idioms (三陽開泰 / 喜氣洋洋), zero horse idioms
export const NEW_YEAR_GREETING_PRESETS: GreetingPreset[] = [
  // 正式商務 (5)
  {
    id: 'ny-biz-1',
    mode: 'new-year-2027',
    category: 'ny-business',
    categoryLabel: '正式商務',
    title: '新年快樂，萬事如意',
    salutation: '敬愛的合作夥伴，',
    body: '感謝貴團隊過去一年的信任與支持，\n讓我們得以攜手再創里程碑。\n敬祝 2027 新年鴻圖大展、平安順遂。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-biz-2',
    mode: 'new-year-2027',
    category: 'ny-business',
    categoryLabel: '正式商務',
    title: '2027，三陽開泰、財源廣進',
    salutation: '尊敬的貴賓您好，',
    body: '歲序更新，萬象啟明。\n值此丁未羊年新春之際，謹致上誠摯祝福，\n敬祝 事業長虹、吉星高照、闔府安康。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-biz-3',
    mode: 'new-year-2027',
    category: 'ny-business',
    categoryLabel: '正式商務',
    title: '恭賀新禧，共創佳績',
    salutation: '親愛的客戶您好，',
    body: '感謝您一路以來的肯定與託付，\n新的一年我們將持續以專業與用心相伴，\n期盼與您攜手迎接豐收的 2027。',
    fontPreset: 'clean-sans',
  },
  {
    id: 'ny-biz-4',
    mode: 'new-year-2027',
    category: 'ny-business',
    categoryLabel: '正式商務',
    title: '喜氣洋洋，商祺順泰',
    salutation: '敬愛的先進，',
    body: '回首過去，感謝每段寶貴的並肩同行；\n展望新年，願與您再拓新局、共享榮耀。\n謹賀 2027 羊年大吉、業務蒸蒸日上。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-biz-5',
    mode: 'new-year-2027',
    category: 'ny-business',
    categoryLabel: '正式商務',
    title: '新歲大吉，百業興隆',
    salutation: '各位夥伴與長官，',
    body: '感謝過去一整年的全力以赴與彼此扶持。\n2027 願我們保持默契與熱情，\n再締卓越，祝大家新春愉快、平安喜樂。',
    fontPreset: 'clean-sans',
  },
  // 溫馨親友 (5)
  {
    id: 'ny-fam-1',
    mode: 'new-year-2027',
    category: 'ny-family',
    categoryLabel: '溫馨親友',
    title: '歲歲平安，年年有餘',
    salutation: '親愛的家人，',
    body: '不管新的一年有多忙碌，\n你們永遠是我最溫暖的歸處。\n願 2027 全家身體健康、笑聲不斷。',
    fontPreset: 'handwritten',
  },
  {
    id: 'ny-fam-2',
    mode: 'new-year-2027',
    category: 'ny-family',
    categoryLabel: '溫馨親友',
    title: '喜氣洋洋迎新年',
    salutation: '親愛的朋友，',
    body: '把舊年的疲憊輕輕放下，\n帶著好心情迎接閃閃發亮的 2027！\n祝你日子溫柔、荷包飽滿、每天都開心。',
    fontPreset: 'handwritten',
  },
  {
    id: 'ny-fam-3',
    mode: 'new-year-2027',
    category: 'ny-family',
    categoryLabel: '溫馨親友',
    title: '願新年勝舊年',
    salutation: 'Dear 摯友，',
    body: '謝謝你一直都在，讓平凡的日子多了許多光。\n願 2027 的每一天都有好事發生，\n平安順心，我們新的一年見！',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-fam-4',
    mode: 'new-year-2027',
    category: 'ny-family',
    categoryLabel: '溫馨親友',
    title: '團圓安暖，諸事圓滿',
    salutation: '給遠方的你，',
    body: '雖然隔著距離，但祝福從不遲到。\n願新歲的燈火點亮你的餐桌與笑容，\n祝 2027 三陽開泰、常樂常安。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-fam-5',
    mode: 'new-year-2027',
    category: 'ny-family',
    categoryLabel: '溫馨親友',
    title: '平安喜樂，好事連連',
    salutation: '嗨，好久不見，',
    body: '願你在 2027 羊年裡健康自在、心想事成，\n想去的旅行都順利成行，\n想見的人都能如期重逢。',
    fontPreset: 'handwritten',
  },
  // 科技感 (5) — 呼應 ARLITECH
  {
    id: 'ny-tech-1',
    mode: 'new-year-2027',
    category: 'ny-tech',
    categoryLabel: '科技感',
    title: '新歲啟程，創新無限',
    salutation: '致前瞻同行的夥伴，',
    body: '以精準工藝串聯世界，以創新能量驅動未來。\n2027 讓我們持續點亮無限可能，\n敬祝 新年快樂、領航新局。',
    fontPreset: 'clean-sans',
  },
  {
    id: 'ny-tech-2',
    mode: 'new-year-2027',
    category: 'ny-tech',
    categoryLabel: '科技感',
    title: 'See the Possibilities 2027',
    salutation: '敬愛的技術與商業夥伴，',
    body: '每一次微小的突破，都為未來築起更穩固的基石。\n感謝攜手前行，願 2027 動能滿格、\n再創產業新標竿，平安順遂。',
    fontPreset: 'clean-sans',
  },
  {
    id: 'ny-tech-3',
    mode: 'new-year-2027',
    category: 'ny-tech',
    categoryLabel: '科技感',
    title: '智啟新章，光耀未來',
    salutation: '各位研發與專案夥伴，',
    body: '在瞬息萬變的科技浪潮中，\n穩健與遠見是最閃亮的光束。\n祝 2027 靈感湧現、專案滿分、成果輝煌。',
    fontPreset: 'editorial-serif',
  },
  {
    id: 'ny-tech-4',
    mode: 'new-year-2027',
    category: 'ny-tech',
    categoryLabel: '科技感',
    title: '能量滿載，揚帆 2027',
    salutation: 'Dear 夥伴，',
    body: '切換至 2027 全新頻道，\n願你的效率穩定升級、好運低延遲抵達。\n新的一年喜氣洋洋，共赴下個高峰！',
    fontPreset: 'clean-sans',
  },
  {
    id: 'ny-tech-5',
    mode: 'new-year-2027',
    category: 'ny-tech',
    categoryLabel: '科技感',
    title: '精益求精，領先啟航',
    salutation: '致所有信任今展的夥伴，',
    body: '我們深信每一次穩定的訊號，都源自對品質的堅持。\n2027 三陽開泰，期盼與您共築更卓越的智慧未來。',
    fontPreset: 'editorial-serif',
  },
];

export function createInitialCardState(): CardState {
  const defaultTemplate =
    DEFAULT_TEMPLATES.find((t) => t.id === 'ny-circuit-fireworks') ||
    DEFAULT_TEMPLATES.find(
      (t) =>
        t.mode === 'new-year-2027' &&
        t.group === 'official' &&
        t.officialVariant !== 'chairman'
    ) ||
    DEFAULT_TEMPLATES[0];

  const isNy = (defaultTemplate.mode || 'christmas') === 'new-year-2027';

  return {
    cardMode: isNy ? 'new-year-2027' : 'christmas',
    templateId: defaultTemplate.id,
    customImageUrl: null,
    customImageName: null,
    customImageFit: 'cover',
    customImageBlur: 0,
    overlayOpacity: defaultTemplate.defaultOverlay,
    overlayTint: defaultTemplate.isDark ? 'dark' : 'light',
    aspectRatio: defaultTemplate.recommendedRatio,
    frameStyle: defaultTemplate.defaultFrame,
    artStyle: 'original',
    scriptMode: 'traditional',

    salutation: '親愛的合作夥伴',
    headline: defaultTemplate.hasEmbeddedHeadline
      ? ''
      : isNy
      ? '新年快樂，萬事如意'
      : '聖誕快樂！',
    body: isNy
      ? '感謝過去一年的信任與支持，\n敬祝 2027 三陽開泰、順遂平安。'
      : '感謝過去一年的信任與支持，\n願來年業績長紅、順遂平安。',

    fontPreset: 'editorial-serif',
    textAlign: defaultTemplate.defaultAlign,
    textColor: defaultTemplate.defaultTextColor,
    accentColor: defaultTemplate.defaultAccentColor,
    salutationSize: defaultTemplate.defaultBodySize ?? 1,
    headlineSize: defaultTemplate.defaultHeadlineSize ?? 1,
    bodySize: defaultTemplate.defaultBodySize ?? 1,
    lineHeight: defaultTemplate.defaultLineHeight ?? 1.75,
    textBackdrop: false,
    textShadow: defaultTemplate.defaultTextShadow ?? false,

    textX: defaultTemplate.defaultTextX,
    textY: defaultTemplate.defaultTextY,
    sigX: defaultTemplate.defaultSigX,
    sigY: defaultTemplate.defaultSigY,
    showDateStamp: defaultTemplate.defaultShowDateStamp ?? true,
    dateStampText: isNy ? 'January 2027' : 'December 2026',

    signature: {
      mode: 'typed',
      typedName: '你的名字',
      typedSubtitle: '敬賀',
      uploadedDataUrl: '',
      removeWhiteThreshold: 215,
      scale: defaultTemplate.defaultSigScale ?? 0.9,
      tintColor: defaultTemplate.defaultSigColor ?? defaultTemplate.defaultTextColor,
    },
  };
}
