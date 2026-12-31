import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  Maximize2,
  X,
} from 'lucide-react';
import {
  ART_STYLE_OPTIONS,
  ArtStyleId,
  AspectRatioId,
  CardMode,
  CardState,
  CardTemplate,
  createInitialCardState,
  DEFAULT_TEMPLATES,
  EditorTab,
  GreetingPreset,
  SavedDraft,
  ScriptMode,
  SignatureData,
} from './data/presets';
import { CardStage } from './components/CardStage';
import { CustomTemplateMeta, TemplatePanel } from './components/TemplatePanel';
import { GreetingPanel } from './components/GreetingPanel';
import { TextSignaturePanel } from './components/TextSignaturePanel';
import { ExportFormat, SharePanel } from './components/SharePanel';
import { UploadDefaultModal } from './components/UploadDefaultModal';
import { renderCardToCanvas, setCustomTemplatesRegistry } from './utils/cardRenderer';
import {
  loadCustomTemplates,
  loadHiddenTemplateIds,
  saveCustomTemplates,
  saveHiddenTemplateIds,
  SEEDED_UPLOAD_TEMPLATES,
  StoredCustomTemplate,
  toCardTemplate,
} from './utils/customTemplateStorage';
import { convertScript } from './utils/scriptConverter';

const STORAGE_STATE_KEY = 'winter_card_atelier_state_v5';
const STORAGE_DRAFTS_KEY = 'winter_card_atelier_drafts_v1';

const NAV_TABS: { id: EditorTab; step: string; label: string }[] = [
  { id: 'template', step: 'Step 1', label: '選底稿' },
  { id: 'greeting', step: 'Step 2', label: '沒靈感時' },
  { id: 'text', step: 'Step 3', label: '加上個人簽名' },
  { id: 'share', step: 'Step 4', label: '下載與分享' },
];

function safeLoadInitialState(): CardState {
  const baseFallback = createInitialCardState();
  const initialCustom = loadCustomTemplates()
    .filter((t) => t.mode === 'new-year-2027' && t.officialVariant === 'blank')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
  const fallbackTpl = initialCustom
    ? toCardTemplate(initialCustom)
    : toCardTemplate(SEEDED_UPLOAD_TEMPLATES[0]);
  const fallback: CardState = {
    ...baseFallback,
    cardMode: 'new-year-2027',
    templateId: fallbackTpl.id,
    aspectRatio: fallbackTpl.recommendedRatio,
    frameStyle: fallbackTpl.defaultFrame,
    textColor: fallbackTpl.defaultTextColor,
    accentColor: fallbackTpl.defaultAccentColor,
    textAlign: fallbackTpl.defaultAlign,
    textX: fallbackTpl.defaultTextX,
    textY: fallbackTpl.defaultTextY,
    sigX: fallbackTpl.defaultSigX,
    sigY: fallbackTpl.defaultSigY,
    salutationSize: fallbackTpl.defaultBodySize ?? baseFallback.salutationSize,
    headlineSize: fallbackTpl.defaultHeadlineSize ?? baseFallback.headlineSize,
    bodySize: fallbackTpl.defaultBodySize ?? baseFallback.bodySize,
    lineHeight: fallbackTpl.defaultLineHeight ?? baseFallback.lineHeight,
    showDateStamp: fallbackTpl.defaultShowDateStamp ?? false,
    overlayOpacity: fallbackTpl.defaultOverlay,
    overlayTint: fallbackTpl.isDark ? 'dark' : 'light',
    textShadow: fallbackTpl.defaultTextShadow ?? false,
    signature: {
      ...baseFallback.signature,
      scale: fallbackTpl.defaultSigScale ?? baseFallback.signature.scale,
      tintColor: fallbackTpl.defaultSigColor ?? fallbackTpl.defaultTextColor,
    },
  };
  try {
    localStorage.removeItem('winter_card_atelier_state_v4');
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CardState>;
    const rawSigMode = (parsed.signature as { mode?: string } | undefined)?.mode;
    const safeSigMode = rawSigMode === 'image' ? 'image' : 'typed';
    const safeRatio: AspectRatioId = parsed.aspectRatio === '3:4' ? '3:4' : '1:1';
    const validStyles = new Set(ART_STYLE_OPTIONS.map((o) => o.id));
    const safeArtStyle: ArtStyleId =
      parsed.artStyle && validStyles.has(parsed.artStyle) ? parsed.artStyle : 'original';
    const safeScriptMode: ScriptMode =
      parsed.scriptMode === 'simplified' ? 'simplified' : 'traditional';
    const safeCardMode: CardMode =
      parsed.cardMode === 'christmas' ? 'christmas' : 'new-year-2027';
    return {
      ...fallback,
      ...parsed,
      cardMode: safeCardMode,
      aspectRatio: safeRatio,
      artStyle: safeArtStyle,
      scriptMode: safeScriptMode,
      salutationSize:
        typeof parsed.salutationSize === 'number'
          ? parsed.salutationSize
          : typeof parsed.bodySize === 'number'
          ? parsed.bodySize
          : fallback.salutationSize,
      signature: {
        ...fallback.signature,
        ...(parsed.signature || {}),
        mode: safeSigMode,
      },
    };
  } catch {
    return fallback;
  }
}

function safeLoadDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatShortTime(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}

export default function App() {
  const [state, setState] = useState<CardState>(() => safeLoadInitialState());
  const [history, setHistory] = useState<CardState[]>([]);
  const [activeTab, setActiveTab] = useState<EditorTab>('template');
  const [fontsReady, setFontsReady] = useState(false);
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => safeLoadDrafts());
  const [exportFormat, setExportFormat] = useState<ExportFormat>('jpeg');
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const [highlightShare, setHighlightShare] = useState(false);
  const [miniPreviewOpen, setMiniPreviewOpen] = useState(true);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [justUploadedIds, setJustUploadedIds] = useState<string[]>([]);
  const [scrollToMyUploadNonce, setScrollToMyUploadNonce] = useState(0);
  const [switchingMode, setSwitchingMode] = useState(false);
  const dragSnapshotTakenRef = useRef(false);
  const sigManuallyPositionedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const justUploadedTimerRef = useRef<number | null>(null);
  const modeSwitchTimerRef = useRef<number | null>(null);
  const panelScrollRef = useRef<HTMLDivElement | null>(null);
  const asideRef = useRef<HTMLElement | null>(null);
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const savedEditableContentRef = useRef<{
    salutation: string;
    headline: string;
    body: string;
    typedName: string;
    typedSubtitle: string;
    uploadedDataUrl: string;
    sigMode: SignatureData['mode'];
  } | null>(null);
  const savedPerModeRef = useRef<
    Partial<
      Record<
        CardMode,
        {
          templateId: string;
          headline: string;
          body: string;
          textColor: string;
          accentColor: string;
          sigTintColor: string;
          dateStampText: string;
          showDateStamp: boolean;
          textX: number;
          textY: number;
          sigX: number;
          sigY: number;
          overlayOpacity: number;
          overlayTint: 'dark' | 'light';
          frameStyle: CardState['frameStyle'];
          aspectRatio: AspectRatioId;
        }
      >
    >
  >({});

  const [customTemplates, setCustomTemplates] = useState<StoredCustomTemplate[]>(() =>
    loadCustomTemplates()
  );
  const [hiddenTemplateIds, setHiddenTemplateIds] = useState<string[]>(() =>
    loadHiddenTemplateIds()
  );
  const [uploadDefaultModal, setUploadDefaultModal] = useState<{
    open: boolean;
    initialImageUrl?: string | null;
    initialFileName?: string | null;
  }>({ open: false });

  const customCardTemplates = useMemo(
    () =>
      [...customTemplates]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .map(toCardTemplate),
    [customTemplates]
  );
  const customMetaMap = useMemo<Record<string, CustomTemplateMeta>>(() => {
    const map: Record<string, CustomTemplateMeta> = {};
    for (const item of customTemplates) {
      map[item.id] = {
        createdAt: item.createdAt,
        originalFileName: item.originalFileName || item.name,
      };
    }
    return map;
  }, [customTemplates]);
  const visibleBuiltInTemplates = useMemo(
    () => DEFAULT_TEMPLATES.filter((t) => !hiddenTemplateIds.includes(t.id)),
    [hiddenTemplateIds]
  );
  const allTemplates = useMemo(
    () => [...customCardTemplates, ...visibleBuiltInTemplates],
    [customCardTemplates, visibleBuiltInTemplates]
  );

  // Keep renderer registry immediately synchronized so cold-start & exports find custom defaults
  setCustomTemplatesRegistry(customCardTemplates);

  const currentTemplate =
    allTemplates.find((t) => t.id === state.templateId) ||
    DEFAULT_TEMPLATES.find((t) => t.id === state.templateId);
  const isChairmanCard = Boolean(currentTemplate?.hasEmbeddedSignature && !state.customImageUrl);

  const currentStepIndex = NAV_TABS.findIndex((t) => t.id === activeTab);
  const prevStep = currentStepIndex > 0 ? NAV_TABS[currentStepIndex - 1] : null;
  const nextStep =
    currentStepIndex >= 0 && currentStepIndex < NAV_TABS.length - 1
      ? NAV_TABS[currentStepIndex + 1]
      : null;

  const goToTab = useCallback((tabId: EditorTab) => {
    setActiveTab(tabId);
    panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const guideToShare = useCallback(
    (pulse = false) => {
      setActiveTab('share');
      panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      if (pulse) {
        setHighlightShare(true);
        if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = window.setTimeout(() => {
          setHighlightShare(false);
        }, 1800);
      }
      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
        window.requestAnimationFrame(() => {
          asideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    []
  );

  const notify = useCallback(
    (msg: string, action?: { label: string; onClick: () => void }, durationMs?: number) => {
      setToast({
        message: msg,
        actionLabel: action?.label,
        onAction: action?.onClick,
      });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, durationMs ?? (action ? 4800 : 2800));
    },
    []
  );

  const jumpToMyUploads = useCallback(() => {
    setActiveTab('template');
    setScrollToMyUploadNonce((n) => n + 1);
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      window.requestAnimationFrame(() => {
        asideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  const syncMiniPreview = useCallback((source: HTMLCanvasElement) => {
    sourceCanvasRef.current = source;
    const mini = miniCanvasRef.current;
    if (!mini || source.width === 0 || source.height === 0) return;
    const targetH = 384;
    const targetW = Math.max(1, Math.round((source.width / source.height) * targetH));
    if (mini.width !== targetW || mini.height !== targetH) {
      mini.width = targetW;
      mini.height = targetH;
    }
    const ctx = mini.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(source, 0, 0, targetW, targetH);
    }
  }, []);

  useEffect(() => {
    if (miniPreviewOpen && activeTab !== 'share' && sourceCanvasRef.current) {
      syncMiniPreview(sourceCanvasRef.current);
    }
  }, [activeTab, miniPreviewOpen, state.aspectRatio, syncMiniPreview]);

  // Render crisp enlarged preview whenever modal opens or state updates while open
  useEffect(() => {
    if (!previewModalOpen) return;
    const canvas = modalCanvasRef.current;
    if (!canvas) return;
    renderCardToCanvas(canvas, state, 1);
  }, [previewModalOpen, state, fontsReady]);

  // Ensure Google Fonts are loaded before final canvas render
  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  // Persist current card state (safely skipping giant inline images if storage quota is full)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
    } catch {
      try {
        const lightweight: CardState = {
          ...state,
          customImageUrl: null,
          customImageName: null,
        };
        localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(lightweight));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [state]);

  // Cleanup transient timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      if (justUploadedTimerRef.current) window.clearTimeout(justUploadedTimerRef.current);
      if (modeSwitchTimerRef.current) window.clearTimeout(modeSwitchTimerRef.current);
    };
  }, []);

  // Persist drafts gallery
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // ignore storage quota errors
    }
  }, [drafts]);

  const commitState = useCallback(
    (updater: (prev: CardState) => CardState, recordUndo = true) => {
      setState((prev) => {
        if (recordUndo) {
          setHistory((h) => [...h.slice(-24), prev]);
        }
        return updater(prev);
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setState(previous);
      return h.slice(0, -1);
    });
  }, []);

  const handlePatch = useCallback(
    (partial: Partial<CardState>) => {
      commitState((prev) => ({ ...prev, ...partial }));
    },
    [commitState]
  );

  const handlePatchSignature = useCallback(
    (partial: Partial<SignatureData>) => {
      commitState((prev) => ({
        ...prev,
        signature: { ...prev.signature, ...partial },
      }));
    },
    [commitState]
  );

  const handleSelectTemplate = useCallback(
    (tpl: CardTemplate) => {
      commitState((prev) => {
        const prevTpl = allTemplates.find((t) => t.id === prev.templateId);
        const wasEmbedded = Boolean(prevTpl?.hasEmbeddedSignature && !prev.customImageUrl);
        const isEmbedded = Boolean(tpl.hasEmbeddedSignature);

        let nextSalutation = prev.salutation;
        let nextHeadline = prev.headline;
        let nextBody = prev.body;
        let nextSigName = prev.signature.typedName;
        let nextSigSubtitle = prev.signature.typedSubtitle;
        let nextSigUpload = prev.signature.uploadedDataUrl;
        let nextSigMode = prev.signature.mode;

        if (isEmbedded) {
          // Remember user's editable text/signature so switching back restores it
          if (
            !wasEmbedded &&
            (prev.salutation ||
              prev.headline ||
              prev.body ||
              prev.signature.typedName ||
              prev.signature.uploadedDataUrl)
          ) {
            savedEditableContentRef.current = {
              salutation: prev.salutation,
              headline: prev.headline,
              body: prev.body,
              typedName: prev.signature.typedName,
              typedSubtitle: prev.signature.typedSubtitle,
              uploadedDataUrl: prev.signature.uploadedDataUrl,
              sigMode: prev.signature.mode,
            };
          }
          nextSalutation = '';
          nextHeadline = '';
          nextBody = '';
          nextSigName = '';
          nextSigSubtitle = '';
          nextSigUpload = '';
          nextSigMode = 'typed';
        } else {
          if (wasEmbedded) {
            const restored = savedEditableContentRef.current;
            const fallback = createInitialCardState();
            const isNy = (tpl.mode || prev.cardMode) === 'new-year-2027';
            nextSalutation = restored?.salutation ?? fallback.salutation;
            nextHeadline =
              restored?.headline ??
              (isNy ? convertScript('新年快樂，萬事如意', prev.scriptMode) : fallback.headline);
            nextBody =
              restored?.body ??
              (isNy
                ? convertScript('感謝過去一年的信任與支持，\n敬祝 2027 三陽開泰、順遂平安。', prev.scriptMode)
                : fallback.body);
            nextSigName = restored?.typedName ?? fallback.signature.typedName;
            nextSigSubtitle = restored?.typedSubtitle ?? fallback.signature.typedSubtitle;
            nextSigUpload = restored?.uploadedDataUrl ?? '';
            nextSigMode = restored?.sigMode ?? 'typed';
          }
          const isNy = (tpl.mode || prev.cardMode) === 'new-year-2027';
          const defaultHead = isNy
            ? convertScript('新年快樂，萬事如意', prev.scriptMode)
            : convertScript('聖誕快樂！', prev.scriptMode);
          nextHeadline = tpl.hasEmbeddedHeadline
            ? nextHeadline === '聖誕快樂，平安喜樂' || nextHeadline === '聖誕快樂！'
              ? ''
              : nextHeadline
            : nextHeadline.trim() || defaultHead;
        }

        // Preserve user's manually dragged signature unless it collides with the template's top hero zone
        const isTracesHero = tpl.id === 'ny-2027-traces' && prev.sigY < 0.52;
        const keepDraggedSig =
          !isEmbedded && !wasEmbedded && sigManuallyPositionedRef.current && !isTracesHero;
        const nextSigX = keepDraggedSig ? prev.sigX : tpl.defaultSigX;
        const nextSigY = keepDraggedSig ? prev.sigY : tpl.defaultSigY;
        if (!keepDraggedSig) {
          sigManuallyPositionedRef.current = false;
        }

        return {
          ...prev,
          cardMode: tpl.mode || prev.cardMode,
          templateId: tpl.id,
          customImageUrl: null,
          customImageName: null,
          customImageBlur: 0,
          aspectRatio: tpl.recommendedRatio,
          frameStyle: tpl.defaultFrame,
          textColor: tpl.defaultTextColor,
          accentColor: tpl.defaultAccentColor,
          textAlign: tpl.defaultAlign,
          textX: tpl.defaultTextX,
          textY: tpl.defaultTextY,
          sigX: nextSigX,
          sigY: nextSigY,
          salutationSize: tpl.defaultBodySize ?? 1,
          headlineSize: tpl.defaultHeadlineSize ?? 1,
          bodySize: tpl.defaultBodySize ?? 1,
          lineHeight: tpl.defaultLineHeight ?? 1.75,
          showDateStamp: tpl.defaultShowDateStamp ?? true,
          overlayOpacity: tpl.defaultOverlay,
          overlayTint: tpl.isDark ? 'dark' : 'light',
          textBackdrop: false,
          textShadow: tpl.defaultTextShadow ?? false,
          salutation: nextSalutation,
          headline: nextHeadline,
          body: nextBody,
          signature: {
            ...prev.signature,
            mode: nextSigMode,
            typedName: nextSigName,
            typedSubtitle: nextSigSubtitle,
            uploadedDataUrl: nextSigUpload,
            scale: tpl.defaultSigScale ?? prev.signature.scale,
            tintColor: tpl.defaultSigColor ?? tpl.defaultTextColor,
          },
        };
      });
      if (tpl.hasEmbeddedSignature) {
        guideToShare(true);
        notify(
          tpl.id.startsWith('custom_tpl_')
            ? '已套用自訂落詞版，已為你前往 Step 4 下載與分享。'
            : tpl.mode === 'new-year-2027'
            ? '已套用 2027 新年董事長落詞版，已為你前往 Step 4 下載與分享。'
            : '已套用董事長落詞版，已為你前往 Step 4 下載與分享。'
        );
      }
    },
    [allTemplates, commitState, guideToShare, notify]
  );

  const handleModeChange = useCallback(
    (nextMode: CardMode) => {
      if (nextMode === state.cardMode) return;
      setSwitchingMode(true);
      if (modeSwitchTimerRef.current) window.clearTimeout(modeSwitchTimerRef.current);
      modeSwitchTimerRef.current = window.setTimeout(() => {
        setSwitchingMode(false);
      }, 420);
      commitState((prev) => {
        // Snapshot current mode's template & copy so switching back restores it intact
        savedPerModeRef.current[prev.cardMode] = {
          templateId: prev.templateId,
          headline: prev.headline,
          body: prev.body,
          textColor: prev.textColor,
          accentColor: prev.accentColor,
          sigTintColor: prev.signature.tintColor,
          dateStampText: prev.dateStampText,
          showDateStamp: prev.showDateStamp,
          textX: prev.textX,
          textY: prev.textY,
          sigX: prev.sigX,
          sigY: prev.sigY,
          overlayOpacity: prev.overlayOpacity,
          overlayTint: prev.overlayTint,
          frameStyle: prev.frameStyle,
          aspectRatio: prev.aspectRatio,
        };

        const cached = savedPerModeRef.current[nextMode];
        const fallbackTpl =
          allTemplates.find(
            (t) =>
              t.group === 'official' &&
              (t.mode || 'christmas') === nextMode &&
              t.officialVariant !== 'chairman'
          ) || DEFAULT_TEMPLATES[0];

        const targetTpl =
          (cached && allTemplates.find((t) => t.id === cached.templateId)) || fallbackTpl;

        const isNy = nextMode === 'new-year-2027';
        const defaultHeadline = isNy
          ? convertScript('新年快樂，萬事如意', prev.scriptMode)
          : convertScript('聖誕快樂！', prev.scriptMode);
        const defaultBody = isNy
          ? convertScript('感謝過去一年的信任與支持，\n敬祝 2027 三陽開泰、順遂平安。', prev.scriptMode)
          : convertScript('感謝過去一年的信任與支持，\n願來年業績長紅、順遂平安。', prev.scriptMode);

        // Preserve user's entered recipient (salutation), signature & typography style settings,
        // while ALWAYS matching text contrast to the target template (never force gold onto light cards)
        return {
          ...prev,
          cardMode: nextMode,
          templateId: targetTpl.id,
          customImageUrl: null,
          customImageName: null,
          aspectRatio: cached?.aspectRatio ?? targetTpl.recommendedRatio,
          frameStyle: cached?.frameStyle ?? targetTpl.defaultFrame,
          overlayOpacity: cached?.overlayOpacity ?? targetTpl.defaultOverlay,
          overlayTint: cached?.overlayTint ?? (targetTpl.isDark ? 'dark' : 'light'),
          headline: cached?.headline ?? defaultHeadline,
          body: cached?.body ?? defaultBody,
          textColor: cached?.textColor ?? targetTpl.defaultTextColor,
          accentColor: cached?.accentColor ?? targetTpl.defaultAccentColor,
          textX: cached?.textX ?? targetTpl.defaultTextX,
          textY: cached?.textY ?? targetTpl.defaultTextY,
          sigX: cached?.sigX ?? targetTpl.defaultSigX,
          sigY: cached?.sigY ?? targetTpl.defaultSigY,
          dateStampText: cached?.dateStampText ?? (isNy ? 'January 2027' : 'December 2026'),
          showDateStamp: cached?.showDateStamp ?? (targetTpl.defaultShowDateStamp ?? false),
          signature: {
            ...prev.signature,
            tintColor:
              cached?.sigTintColor ?? targetTpl.defaultSigColor ?? targetTpl.defaultTextColor,
          },
        };
      });
      notify(
        nextMode === 'new-year-2027'
          ? '已切換至「2027 新年卡」模式，已保留你的收件人、署名與文字樣式。'
          : '已切換回「聖誕卡」模式，已還原原有底稿與賀詞。'
      );
    },
    [allTemplates, commitState, notify, state.cardMode]
  );

  const handleUseOnceCustomImage = useCallback(
    (dataUrl: string, fileName: string, ratio: AspectRatioId, isDark: boolean) => {
      commitState((prev) => ({
        ...prev,
        customImageUrl: dataUrl,
        customImageName: fileName,
        customImageFit: 'cover',
        aspectRatio: ratio,
        overlayOpacity: isDark ? Math.max(prev.overlayOpacity, 0.14) : 0.08,
        overlayTint: isDark ? 'dark' : 'light',
        textColor: isDark ? '#FBF8F1' : '#1B2420',
        textShadow: isDark,
        signature: {
          ...prev.signature,
          tintColor: isDark ? '#FBF8F1' : '#1B2420',
        },
      }));
      notify('已套用這一次（未存入「我的上傳」），可隨時點「存入『我的上傳』」保留。');
    },
    [commitState, notify]
  );

  const handleClearCustomImage = useCallback(() => {
    const tpl =
      allTemplates.find((t) => t.id === state.templateId) || DEFAULT_TEMPLATES[0];
    handleSelectTemplate(tpl);
  }, [allTemplates, handleSelectTemplate, state.templateId]);

  const handleOpenUploadDefault = useCallback(
    (init?: { initialImageUrl?: string | null; initialFileName?: string | null }) => {
      setUploadDefaultModal({
        open: true,
        initialImageUrl: init?.initialImageUrl ?? null,
        initialFileName: init?.initialFileName ?? null,
      });
    },
    []
  );

  const handleSaveCustomTemplate = useCallback(
    (items: StoredCustomTemplate[]): boolean => {
      if (items.length === 0) return true;
      const nextList = [...items, ...customTemplates];
      if (!saveCustomTemplates(nextList)) {
        return false;
      }
      const nextCardTemplates = [...nextList]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .map(toCardTemplate);
      setCustomTemplatesRegistry(nextCardTemplates);
      setCustomTemplates(nextList);

      const firstItem = items[0];
      const firstCardTpl = toCardTemplate(firstItem);
      const savedModeLabel = firstItem.mode === 'new-year-2027' ? '2027 新年卡' : '聖誕卡';

      // Highlight newly uploaded cards for 3 seconds
      const uploadedIds = items.map((it) => it.id);
      setJustUploadedIds(uploadedIds);
      if (justUploadedTimerRef.current) window.clearTimeout(justUploadedTimerRef.current);
      justUploadedTimerRef.current = window.setTimeout(() => {
        setJustUploadedIds([]);
      }, 3000);

      handleSelectTemplate(firstCardTpl);

      if (firstItem.officialVariant !== 'chairman') {
        setActiveTab('template');
        setScrollToMyUploadNonce((n) => n + 1);
      }

      const toastMsg =
        items.length > 1
          ? `已加入 ${savedModeLabel}「我的上傳」共 ${items.length} 張`
          : `已加入 ${savedModeLabel}「我的上傳」第 1 張`;

      notify(toastMsg, {
        label: '查看',
        onClick: () => jumpToMyUploads(),
      });
      return true;
    },
    [customTemplates, handleSelectTemplate, jumpToMyUploads, notify]
  );

  const handleRenameTemplate = useCallback(
    (id: string, nextName: string) => {
      const cleaned = nextName.trim().slice(0, 24);
      if (!cleaned) return;
      const nextList = customTemplates.map((item) =>
        item.id === id ? { ...item, name: cleaned } : item
      );
      if (!saveCustomTemplates(nextList)) {
        notify('重新命名失敗，瀏覽器儲存空間不足。');
        return;
      }
      const nextCardTemplates = [...nextList]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .map(toCardTemplate);
      setCustomTemplatesRegistry(nextCardTemplates);
      setCustomTemplates(nextList);
      notify(`已將底稿重新命名為「${cleaned}」`);
    },
    [customTemplates, notify]
  );

  const handleDeleteTemplate = useCallback(
    (id: string) => {
      const isCustom = id.startsWith('custom_tpl_');
      const targetCustomItem = isCustom
        ? customTemplates.find((item) => item.id === id)
        : undefined;
      const targetName =
        targetCustomItem?.name ||
        allTemplates.find((t) => t.id === id)?.name ||
        '預設底稿';

      let nextRemaining: CardTemplate[] = [];
      if (isCustom) {
        const nextCustom = customTemplates.filter((item) => item.id !== id);
        saveCustomTemplates(nextCustom);
        const nextCustomCards = [...nextCustom]
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
          .map(toCardTemplate);
        setCustomTemplatesRegistry(nextCustomCards);
        setCustomTemplates(nextCustom);
        nextRemaining = [...nextCustomCards, ...visibleBuiltInTemplates];
      } else {
        const nextHidden = hiddenTemplateIds.includes(id)
          ? hiddenTemplateIds
          : [...hiddenTemplateIds, id];
        saveHiddenTemplateIds(nextHidden);
        setHiddenTemplateIds(nextHidden);
        nextRemaining = [
          ...customCardTemplates,
          ...DEFAULT_TEMPLATES.filter((t) => !nextHidden.includes(t.id)),
        ];
      }

      (['christmas', 'new-year-2027'] as CardMode[]).forEach((m) => {
        if (savedPerModeRef.current[m]?.templateId === id) {
          delete savedPerModeRef.current[m];
        }
      });

      if (state.templateId === id) {
        const fallback =
          nextRemaining.find(
            (t) =>
              t.group === 'official' &&
              (t.mode || 'christmas') === state.cardMode &&
              t.officialVariant !== 'chairman'
          ) ||
          nextRemaining.find((t) => (t.mode || 'christmas') === state.cardMode) ||
          nextRemaining[0];
        if (fallback) {
          handleSelectTemplate(fallback);
        }
      }

      notify(`已移除底稿「${targetName}」`, {
        label: '復原',
        onClick: () => {
          if (isCustom && targetCustomItem) {
            setCustomTemplates((prev) => {
              const restored = prev.some((it) => it.id === targetCustomItem.id)
                ? prev
                : [targetCustomItem, ...prev];
              saveCustomTemplates(restored);
              setCustomTemplatesRegistry(
                [...restored]
                  .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                  .map(toCardTemplate)
              );
              return restored;
            });
            notify(`已復原「${targetName}」至「我的上傳」`);
          } else {
            setHiddenTemplateIds((prev) => {
              const next = prev.filter((hid) => hid !== id);
              saveHiddenTemplateIds(next);
              return next;
            });
            notify(`已復原預設底稿「${targetName}」`);
          }
        },
      });
    },
    [
      allTemplates,
      customCardTemplates,
      customTemplates,
      handleSelectTemplate,
      hiddenTemplateIds,
      notify,
      state.cardMode,
      state.templateId,
      visibleBuiltInTemplates,
    ]
  );

  const handleRestoreDefaults = useCallback(() => {
    saveHiddenTemplateIds([]);
    setHiddenTemplateIds([]);
    notify('已恢復所有內建預設底稿');
  }, [notify]);

  const handleApplyPreset = useCallback(
    (preset: GreetingPreset) => {
      commitState((prev) => ({
        ...prev,
        salutation: preset.salutation,
        headline: preset.title,
        body: preset.body,
        fontPreset: preset.fontPreset || prev.fontPreset,
      }));
      notify(`已套用「${preset.title}」`);
    },
    [commitState, notify]
  );

  const handleRatioChange = useCallback(
    (ratio: AspectRatioId) => {
      commitState((prev) => ({
        ...prev,
        aspectRatio: ratio,
      }));
    },
    [commitState]
  );

  const handleArtStyleChange = useCallback(
    (style: ArtStyleId) => {
      commitState((prev) => ({
        ...prev,
        artStyle: style,
      }));
      const label = ART_STYLE_OPTIONS.find((o) => o.id === style)?.label || '原圖';
      notify(style === 'original' ? '已恢復原圖畫風' : `已套用「${label}」畫風`);
    },
    [commitState, notify]
  );

  const handleToggleScript = useCallback(
    (target: ScriptMode) => {
      const tpl = allTemplates.find((t) => t.id === state.templateId);
      const isEmbedded = Boolean(tpl?.hasEmbeddedSignature && !state.customImageUrl);

      commitState((prev) => ({
        ...prev,
        scriptMode: target,
        salutation: convertScript(prev.salutation, target),
        headline: convertScript(prev.headline, target),
        body: convertScript(prev.body, target),
        signature: {
          ...prev.signature,
          typedName: convertScript(prev.signature.typedName, target),
          typedSubtitle: convertScript(prev.signature.typedSubtitle, target),
        },
      }));

      if (isEmbedded) {
        notify(
          `已切換賀詞選單為${target === 'simplified' ? '簡體' : '繁體'}中文（落詞版內嵌圖片文字不會變動）`
        );
      } else {
        notify(`已將賀卡文字轉換為${target === 'simplified' ? '簡體' : '繁體'}中文`);
      }
    },
    [allTemplates, commitState, notify, state.customImageUrl, state.templateId]
  );

  const handleUpdatePosition = useCallback(
    (target: 'text' | 'sig', x: number, y: number) => {
      if (!dragSnapshotTakenRef.current) {
        dragSnapshotTakenRef.current = true;
        setHistory((h) => [...h.slice(-24), state]);
        window.setTimeout(() => {
          dragSnapshotTakenRef.current = false;
        }, 450);
      }
      if (target === 'sig') {
        sigManuallyPositionedRef.current = true;
      }
      setState((prev) =>
        target === 'text'
          ? { ...prev, textX: x, textY: y }
          : { ...prev, sigX: x, sigY: y }
      );
    },
    [state]
  );

  const handleResetLayout = useCallback(() => {
    sigManuallyPositionedRef.current = false;
    const tpl =
      allTemplates.find((t) => t.id === state.templateId) || DEFAULT_TEMPLATES[0];
    commitState((prev) => ({
      ...prev,
      textX: tpl.defaultTextX,
      textY: tpl.defaultTextY,
      sigX: tpl.defaultSigX,
      sigY: tpl.defaultSigY,
      textAlign: tpl.defaultAlign,
    }));
    notify('已重設文字與簽名位置');
  }, [allTemplates, commitState, notify, state.templateId]);

  const renderExportBlob = useCallback(
    async (format: ExportFormat, scale: number): Promise<Blob | null> => {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }
      const off = document.createElement('canvas');
      await renderCardToCanvas(off, state, scale);
      const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const quality = format === 'jpeg' ? 0.92 : 1;
      return new Promise((resolve) => {
        off.toBlob((blob) => resolve(blob), mime, quality);
      });
    },
    [state]
  );

  const buildExportFilename = useCallback(
    (format: ExportFormat) => {
      const ext = format === 'jpeg' ? 'jpg' : 'png';
      return state.cardMode === 'new-year-2027'
        ? `2027-new-year-card.${ext}`
        : `2026-christmas-card.${ext}`;
    },
    [state.cardMode]
  );

  const triggerDownload = useCallback(
    async (format: ExportFormat = exportFormat, scale = 1) => {
      setExporting(true);
      try {
        const blob = await renderExportBlob(format, scale);
        if (!blob) throw new Error('export failed');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = buildExportFilename(format);
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        notify('賀卡已下載完成');
      } catch {
        notify('下載時發生問題，請稍後再試。');
      } finally {
        setExporting(false);
      }
    },
    [buildExportFilename, exportFormat, notify, renderExportBlob]
  );

  const handleCopyImage = useCallback(async (): Promise<boolean> => {
    setExporting(true);
    try {
      const blob = await renderExportBlob('png', 1);
      if (!blob || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        return false;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    } catch {
      return false;
    } finally {
      setExporting(false);
    }
  }, [renderExportBlob]);

  const handleNativeShare = useCallback(
    async (
      format: ExportFormat,
      scale: number
    ): Promise<'shared' | 'unsupported' | 'cancelled'> => {
      if (!navigator.share) return 'unsupported';
      setExporting(true);
      try {
        const blob = await renderExportBlob(format, scale);
        if (!blob) return 'unsupported';
        const file = new File([blob], buildExportFilename(format), {
          type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
          });
          return 'shared';
        }
        return 'unsupported';
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return 'cancelled';
        }
        return 'unsupported';
      } finally {
        setExporting(false);
      }
    },
    [buildExportFilename, renderExportBlob]
  );

  const handleSaveDraft = useCallback(async () => {
    try {
      const thumbCanvas = document.createElement('canvas');
      await renderCardToCanvas(thumbCanvas, state, 0.16);
      const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
      const defaultName = state.cardMode === 'new-year-2027' ? '2027 新年賀卡' : '未命名賀卡';
      const newDraft: SavedDraft = {
        id: `draft_${Date.now()}`,
        name: state.headline.trim().slice(0, 14) || defaultName,
        mode: state.cardMode,
        savedAt: formatShortTime(new Date()),
        thumbnailDataUrl,
        state: {
          ...state,
          // Keep thumbnail & avoid exceeding storage with very large custom photo duplicates
          customImageUrl:
            state.customImageUrl && state.customImageUrl.length > 900_000
              ? null
              : state.customImageUrl,
        },
      };
      setDrafts((prev) => [newDraft, ...prev].slice(0, 10));
      notify('已儲存為草稿');
    } catch {
      notify('儲存草稿失敗，請稍後再試。');
    }
  }, [notify, state]);

  const handleLoadDraft = useCallback(
    (draft: SavedDraft) => {
      commitState(() => ({
        ...draft.state,
        cardMode: draft.mode || draft.state.cardMode || 'christmas',
        aspectRatio: draft.state.aspectRatio === '3:4' ? '3:4' : '1:1',
        artStyle: draft.state.artStyle || 'original',
        scriptMode: draft.state.scriptMode === 'simplified' ? 'simplified' : 'traditional',
        salutationSize:
          typeof draft.state.salutationSize === 'number'
            ? draft.state.salutationSize
            : typeof draft.state.bodySize === 'number'
            ? draft.state.bodySize
            : 1,
        signature: {
          ...draft.state.signature,
          mode:
            (draft.state.signature.mode as string) === 'image'
              ? 'image'
              : 'typed',
        },
      }));
      notify(`已載入草稿「${draft.name}」`);
    },
    [commitState, notify]
  );

  const handleDeleteDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] text-[#151B18]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 flex items-center justify-between gap-3 sm:gap-8 px-3.5 sm:px-6 bg-white/95 backdrop-blur-xs border-b border-[#E2E5E1]">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('template');
          }}
          className="text-base sm:text-lg font-semibold tracking-wide text-[#151B18] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          歲末卡片工坊
        </a>

        {/* Zone 2: Step-by-step single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-2 text-sm font-medium"
          aria-label="編輯步驟導覽"
        >
          {NAV_TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            const isSkippable = isChairmanCard && (tab.id === 'greeting' || tab.id === 'text');
            const completed = !isSkippable && idx < currentStepIndex;
            return (
              <React.Fragment key={tab.id}>
                {idx > 0 && (
                  <ChevronRight
                    className="w-3.5 h-3.5 text-[#C2C7C0] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  onClick={() => (tab.id === 'share' ? guideToShare(false) : goToTab(tab.id))}
                  aria-current={active ? 'step' : undefined}
                  title={isSkippable ? '董事長落詞版已內嵌文字，可略過此步驟' : undefined}
                  className={`py-1 px-1 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#8E1F2A] border-[#8E1F2A] font-semibold'
                      : isSkippable
                      ? 'text-[#9AA29C] border-transparent hover:text-[#4A524C] opacity-70'
                      : completed
                      ? 'text-[#1B3B2F] border-transparent hover:text-[#151B18]'
                      : 'text-[#6A736D] border-transparent hover:text-[#151B18]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-semibold tabular-nums inline-flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#8E1F2A] text-white'
                        : isSkippable
                        ? 'bg-[#ECEFE9] text-[#9AA29C]'
                        : completed
                        ? 'bg-[#1B3B2F] text-white'
                        : 'bg-[#E6EAE4] text-[#5C645E]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{tab.label === '加上個人簽名' ? '個人簽名' : tab.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={() => triggerDownload(exportFormat, 1)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? '匯出中' : '下載賀卡'}</span>
          </button>
        </div>
      </header>

      {/* Main Split Studio Workspace */}
      <main id="top" className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Dominant Visual Anchor: Live Interactive Card Canvas */}
        <CardStage
          state={state}
          fontsReady={fontsReady}
          canUndo={history.length > 0}
          drafts={drafts}
          isChairmanCard={isChairmanCard}
          switchingMode={switchingMode}
          onModeChange={handleModeChange}
          onGoToShare={() => guideToShare(true)}
          onUndo={handleUndo}
          onResetLayout={handleResetLayout}
          onRatioChange={handleRatioChange}
          onArtStyleChange={handleArtStyleChange}
          onToggleScript={handleToggleScript}
          onUpdatePosition={handleUpdatePosition}
          onSaveDraft={handleSaveDraft}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onOpenPreviewModal={() => setPreviewModalOpen(true)}
          onCanvasRendered={syncMiniPreview}
        />

        {/* Right Inspector Sidebar (Top on mobile so Step 1 sits first) */}
        <aside
          ref={asideRef}
          className={`order-1 lg:order-2 scroll-mt-14 w-full lg:w-[420px] xl:w-[448px] shrink-0 bg-white border-b lg:border-b-0 lg:border-l flex flex-col lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 transition-shadow duration-300 ${
            highlightShare
              ? 'border-[#8E1F2A] ring-2 ring-inset ring-[#8E1F2A]/30'
              : 'border-[#E2E5E1]'
          }`}
        >
          {/* Sticky Tab Bar + Narrow-viewport Live Mini-preview */}
          <div className="sticky top-14 z-20 lg:static shrink-0 bg-white/95 backdrop-blur-xs">
            <div
              className="grid grid-cols-4 border-b border-[#E2E5E1]"
              role="tablist"
              aria-label="賀卡編輯面板"
            >
              {NAV_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const isSkippable = isChairmanCard && (tab.id === 'greeting' || tab.id === 'text');
                const shortLabel =
                  tab.label === '加上個人簽名'
                    ? '個人簽名'
                    : tab.label === '下載與分享'
                    ? '下載分享'
                    : tab.label;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => (tab.id === 'share' ? guideToShare(false) : goToTab(tab.id))}
                    className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap border-b-2 cursor-pointer ${
                      active
                        ? 'text-[#8E1F2A] border-[#8E1F2A] bg-[#FAFBF9]'
                        : isSkippable
                        ? 'text-[#9AA29C] border-transparent hover:text-[#4A524C]'
                        : 'text-[#5C645E] border-transparent hover:text-[#151B18]'
                    }`}
                  >
                    <span className="text-[10px] tracking-wide opacity-70">
                      {isSkippable ? `${tab.step} 可略過` : tab.step}
                    </span>
                    <span className="text-[11px] sm:text-xs font-medium">
                      <span className="sm:hidden">{shortLabel}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Narrow-viewport sticky live preview for Step 1–3 (>=50% screen width for clear overlap checks) */}
            {activeTab !== 'share' && (
              <div className="lg:hidden border-b border-[#E2E5E1] bg-[#F4F5F2]/95 px-3.5 py-2.5">
                {miniPreviewOpen ? (
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewModalOpen(true)}
                      className="relative shrink-0 rounded-[5px] overflow-hidden border border-[#CFD4CE] shadow-sm cursor-pointer w-[54vw] max-w-[228px]"
                      style={{
                        aspectRatio: state.aspectRatio === '3:4' ? '3 / 4' : '1 / 1',
                        maxHeight: '228px',
                      }}
                      title="點擊放大檢視賀卡"
                      aria-label="放大檢視即時賀卡預覽"
                    >
                      <canvas ref={miniCanvasRef} className="block w-full h-full" />
                      <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-[#151B18]/75 text-white flex items-center justify-center shadow-xs">
                        <Maximize2 className="w-3 h-3" />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-2 pt-0.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#151B18]">
                          <Eye className="w-3.5 h-3.5 text-[#8E1F2A] shrink-0" />
                          <span>即時預覽</span>
                        </div>
                        <p className="text-[11px] leading-snug text-[#646D67]">
                          可直接看清文字與重疊，點圖可全螢幕放大。
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewModalOpen(true)}
                          className="w-full inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] rounded-md cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>放大檢視</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMiniPreviewOpen(false)}
                          className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#4A524C] hover:text-[#151B18] bg-white border border-[#DCE0DA] rounded-md cursor-pointer"
                          aria-label="收合即時預覽"
                        >
                          <span>收合</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMiniPreviewOpen(true)}
                    className="w-full flex items-center justify-between text-xs font-medium text-[#4A524C] hover:text-[#151B18] py-1 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#8E1F2A]" />
                      <span>展開即時預覽</span>
                    </span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable Panel Content */}
          <div
            ref={panelScrollRef}
            className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-6 pb-8 lg:pb-6"
          >
            {isChairmanCard && (activeTab === 'greeting' || activeTab === 'text') && (
              <div className="mb-5 p-3.5 rounded-md border border-[#8E1F2A]/25 bg-[#8E1F2A]/5 space-y-2.5">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#8E1F2A] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#151B18]">
                      已選用董事長落詞版（免編輯文字）
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#5C645E]">
                      此底稿已內嵌完整賀詞與落款，無須填寫 Step 2 或 Step 3，可直接前往 Step 4 下載與分享。
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  <button
                    type="button"
                    onClick={() => guideToShare(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] rounded-md transition-colors cursor-pointer"
                  >
                    <span>前往 Step 4 下載與分享</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToTab('template')}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#4A524C] hover:text-[#151B18] bg-white border border-[#DCE0DA] rounded-md transition-colors cursor-pointer"
                  >
                    改選無字版
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'template' && (
              <TemplatePanel
                state={state}
                templates={allTemplates}
                customMetaMap={customMetaMap}
                justUploadedIds={justUploadedIds}
                scrollToMyUploadNonce={scrollToMyUploadNonce}
                switchingMode={switchingMode}
                hiddenDefaultCount={hiddenTemplateIds.length}
                onModeChange={handleModeChange}
                onSelectTemplate={handleSelectTemplate}
                onClearCustomImage={handleClearCustomImage}
                onOpenUploadDefault={handleOpenUploadDefault}
                onDeleteTemplate={handleDeleteTemplate}
                onRenameTemplate={handleRenameTemplate}
                onRestoreDefaults={handleRestoreDefaults}
                onPatch={handlePatch}
                onGoToShare={() => guideToShare(true)}
              />
            )}

            {activeTab === 'greeting' && (
              <GreetingPanel
                state={state}
                onApplyPreset={handleApplyPreset}
                onApplyPartial={handlePatch}
                onGoToShare={() => guideToShare(true)}
              />
            )}

            {activeTab === 'text' && (
              <TextSignaturePanel
                state={state}
                onPatch={handlePatch}
                onPatchSignature={handlePatchSignature}
              />
            )}

            {activeTab === 'share' && (
              <SharePanel
                state={state}
                exporting={exporting}
                format={exportFormat}
                onFormatChange={setExportFormat}
                isChairmanCard={isChairmanCard}
                onGoToTemplate={() => goToTab('template')}
                onDownload={triggerDownload}
                onCopyImage={handleCopyImage}
                onNativeShare={handleNativeShare}
              />
            )}
          </div>

          {/* Guided Step-by-Step Footer Bar */}
          <div className="sticky bottom-0 z-20 lg:static shrink-0 border-t border-[#E2E5E1] bg-[#FAFBF9]/95 backdrop-blur-xs px-3.5 sm:px-5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:py-3 flex items-center justify-between gap-2 sm:gap-3">
            {isChairmanCard && activeTab === 'share' ? (
              <button
                type="button"
                onClick={() => goToTab('template')}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#4A524C] hover:text-[#151B18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>重選底稿</span>
              </button>
            ) : prevStep ? (
              <button
                type="button"
                onClick={() => goToTab(prevStep.id)}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#4A524C] hover:text-[#151B18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一步</span>
              </button>
            ) : (
              <span className="w-16" aria-hidden="true" />
            )}

            <span className="text-[11px] text-[#767F79] tabular-nums whitespace-nowrap">
              {isChairmanCard && activeTab === 'share'
                ? '已就緒'
                : `${currentStepIndex + 1} / ${NAV_TABS.length}`}
            </span>

            {isChairmanCard && activeTab !== 'share' ? (
              <button
                type="button"
                onClick={() => guideToShare(true)}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>前往 Step 4 下載分享</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : nextStep ? (
              <button
                type="button"
                onClick={() => (nextStep.id === 'share' ? guideToShare(false) : goToTab(nextStep.id))}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#151B18] hover:bg-[#8E1F2A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  下一步：{nextStep.label === '加上個人簽名' ? '個人簽名' : nextStep.label}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={exporting}
                onClick={() => triggerDownload(exportFormat, 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportFormat === 'png' ? '下載 PNG' : '下載 JPG'}</span>
              </button>
            )}
          </div>
        </aside>
      </main>

      {/* Upload Custom Default Template Modal */}
      <UploadDefaultModal
        open={uploadDefaultModal.open}
        defaultMode={state.cardMode}
        initialImageUrl={uploadDefaultModal.initialImageUrl}
        initialFileName={uploadDefaultModal.initialFileName}
        onClose={() => setUploadDefaultModal({ open: false })}
        onSave={handleSaveCustomTemplate}
        onUseOnce={handleUseOnceCustomImage}
      />

      {/* Enlarged Lightbox Preview Modal for Clear Text/Overlap Inspection */}
      {previewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-[#151B18]/80 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="放大預覽賀卡"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-[min(92vw,760px)] flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between text-white">
              <span className="text-xs font-medium opacity-90">
                放大預覽 · {state.aspectRatio}
              </span>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                aria-label="關閉放大預覽"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="w-full max-h-[78vh] flex items-center justify-center"
              onClick={(e) => {
                if (e.target === e.currentTarget) setPreviewModalOpen(false);
              }}
            >
              <canvas
                ref={modalCanvasRef}
                className="max-w-full max-h-[78vh] w-auto h-auto rounded-[4px] shadow-2xl"
                style={{ aspectRatio: state.aspectRatio === '3:4' ? '3 / 4' : '1 / 1' }}
              />
            </div>
            <p className="text-[11px] text-white/75">
              點擊空白處或右上角「×」關閉預覽
            </p>
          </div>
        </div>
      )}

      {/* Actionable feedback toast (supports 查看 / 復原 buttons) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)] px-4 py-2.5 bg-[#151B18] text-white text-xs font-medium leading-relaxed rounded-md shadow-lg flex items-center gap-3"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.onAction;
                setToast(null);
                if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
                fn?.();
              }}
              className="px-2 py-1 text-[11px] font-semibold text-[#F8E7B2] hover:text-white bg-white/12 hover:bg-white/20 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
