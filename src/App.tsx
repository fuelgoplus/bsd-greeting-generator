import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import {
  AspectRatioId,
  CardState,
  CardTemplate,
  createInitialCardState,
  DEFAULT_TEMPLATES,
  EditorTab,
  GreetingPreset,
  SavedDraft,
  SignatureData,
} from './data/presets';
import { CardStage } from './components/CardStage';
import { TemplatePanel } from './components/TemplatePanel';
import { GreetingPanel } from './components/GreetingPanel';
import { TextSignaturePanel } from './components/TextSignaturePanel';
import { ExportFormat, SharePanel } from './components/SharePanel';
import { renderCardToCanvas } from './utils/cardRenderer';

const STORAGE_STATE_KEY = 'winter_card_atelier_state_v3';
const STORAGE_DRAFTS_KEY = 'winter_card_atelier_drafts_v1';

const NAV_TABS: { id: EditorTab; step: string; label: string }[] = [
  { id: 'template', step: 'Step 1', label: '選底稿' },
  { id: 'greeting', step: 'Step 2', label: '沒靈感時' },
  { id: 'text', step: 'Step 3', label: '加上個人簽名' },
  { id: 'share', step: 'Step 4', label: '下載與分享' },
];

function safeLoadInitialState(): CardState {
  const fallback = createInitialCardState();
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CardState>;
    const rawSigMode = (parsed.signature as { mode?: string } | undefined)?.mode;
    const safeSigMode = rawSigMode === 'image' ? 'image' : 'typed';
    const safeRatio: AspectRatioId = parsed.aspectRatio === '3:4' ? '3:4' : '1:1';
    return {
      ...fallback,
      ...parsed,
      aspectRatio: safeRatio,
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
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const dragSnapshotTakenRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const panelScrollRef = useRef<HTMLDivElement | null>(null);
  const savedEditableContentRef = useRef<{
    salutation: string;
    headline: string;
    body: string;
    typedName: string;
    typedSubtitle: string;
    uploadedDataUrl: string;
    sigMode: SignatureData['mode'];
  } | null>(null);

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

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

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
        const prevTpl = DEFAULT_TEMPLATES.find((t) => t.id === prev.templateId);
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
            nextSalutation = restored?.salutation ?? fallback.salutation;
            nextHeadline = restored?.headline ?? fallback.headline;
            nextBody = restored?.body ?? fallback.body;
            nextSigName = restored?.typedName ?? fallback.signature.typedName;
            nextSigSubtitle = restored?.typedSubtitle ?? fallback.signature.typedSubtitle;
            nextSigUpload = restored?.uploadedDataUrl ?? '';
            nextSigMode = restored?.sigMode ?? 'typed';
          }
          nextHeadline = tpl.hasEmbeddedHeadline
            ? nextHeadline === '聖誕快樂，平安喜樂' || nextHeadline === '聖誕快樂！'
              ? ''
              : nextHeadline
            : nextHeadline.trim() || '聖誕快樂！';
        }

        return {
          ...prev,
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
          sigX: tpl.defaultSigX,
          sigY: tpl.defaultSigY,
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
        goToTab('share');
        notify('已套用董事長落詞版，已直接前往 Step 4 下載或分享圖檔。');
      }
    },
    [commitState, goToTab, notify]
  );

  const handleUploadCustomImage = useCallback(
    (dataUrl: string, fileName: string) => {
      commitState((prev) => ({
        ...prev,
        customImageUrl: dataUrl,
        customImageName: fileName,
        customImageFit: 'cover',
        overlayOpacity: Math.max(prev.overlayOpacity, 0.22),
        overlayTint: 'dark',
        textColor: '#FBF8F1',
        textShadow: true,
        signature: {
          ...prev.signature,
          tintColor: '#FBF8F1',
        },
      }));
      notify('已套用自訂底稿，可微調遮罩與文字顏色。');
    },
    [commitState, notify]
  );

  const handleClearCustomImage = useCallback(() => {
    const tpl =
      DEFAULT_TEMPLATES.find((t) => t.id === state.templateId) || DEFAULT_TEMPLATES[0];
    handleSelectTemplate(tpl);
  }, [handleSelectTemplate, state.templateId]);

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

  const handleUpdatePosition = useCallback(
    (target: 'text' | 'sig', x: number, y: number) => {
      if (!dragSnapshotTakenRef.current) {
        dragSnapshotTakenRef.current = true;
        setHistory((h) => [...h.slice(-24), state]);
        window.setTimeout(() => {
          dragSnapshotTakenRef.current = false;
        }, 450);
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
    const tpl =
      DEFAULT_TEMPLATES.find((t) => t.id === state.templateId) || DEFAULT_TEMPLATES[0];
    commitState((prev) => ({
      ...prev,
      textX: tpl.defaultTextX,
      textY: tpl.defaultTextY,
      sigX: tpl.defaultSigX,
      sigY: tpl.defaultSigY,
      textAlign: tpl.defaultAlign,
    }));
    notify('已重設文字與簽名位置');
  }, [commitState, notify, state.templateId]);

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

  const triggerDownload = useCallback(
    async (format: ExportFormat = 'jpeg', scale = 1) => {
      setExporting(true);
      try {
        const blob = await renderExportBlob(format, scale);
        if (!blob) throw new Error('export failed');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const safeTitle = (state.headline || 'christmas-card')
          .replace(/[\\/:*?"<>|]/g, '')
          .trim()
          .slice(0, 28);
        a.href = url;
        a.download = `${safeTitle || 'christmas-card'}.${format === 'jpeg' ? 'jpg' : 'png'}`;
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
    [notify, renderExportBlob, state.headline]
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
        const ext = format === 'jpeg' ? 'jpg' : 'png';
        const safeTitle = (state.headline || 'christmas-card')
          .replace(/[\\/:*?"<>|]/g, '')
          .trim()
          .slice(0, 28);
        const file = new File([blob], `${safeTitle || 'christmas-card'}.${ext}`, {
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
    [renderExportBlob, state.headline]
  );

  const handleSaveDraft = useCallback(async () => {
    try {
      const thumbCanvas = document.createElement('canvas');
      await renderCardToCanvas(thumbCanvas, state, 0.16);
      const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
      const newDraft: SavedDraft = {
        id: `draft_${Date.now()}`,
        name: state.headline.trim().slice(0, 14) || '未命名賀卡',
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
        aspectRatio: draft.state.aspectRatio === '3:4' ? '3:4' : '1:1',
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
      <header className="sticky top-0 z-30 h-14 flex items-center justify-between gap-8 px-4 sm:px-6 bg-white/95 backdrop-blur-xs border-b border-[#E2E5E1]">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('template');
          }}
          className="text-lg font-semibold tracking-wide text-[#151B18] whitespace-nowrap shrink-0"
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
            const completed = idx < currentStepIndex;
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
                  onClick={() => goToTab(tab.id)}
                  aria-current={active ? 'step' : undefined}
                  className={`py-1 px-1 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#8E1F2A] border-[#8E1F2A] font-semibold'
                      : completed
                      ? 'text-[#1B3B2F] border-transparent hover:text-[#151B18]'
                      : 'text-[#6A736D] border-transparent hover:text-[#151B18]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-semibold tabular-nums inline-flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#8E1F2A] text-white'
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
            onClick={() => triggerDownload('jpeg', 1)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          onUndo={handleUndo}
          onResetLayout={handleResetLayout}
          onRatioChange={handleRatioChange}
          onSelectTemplate={handleSelectTemplate}
          onUpdatePosition={handleUpdatePosition}
          onSaveDraft={handleSaveDraft}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
        />

        {/* Right Inspector Sidebar */}
        <aside className="w-full lg:w-[420px] xl:w-[448px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#E2E5E1] flex flex-col lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14">
          {/* Clean Segmented Tab Bar */}
          <div
            className="grid grid-cols-4 border-b border-[#E2E5E1] bg-white shrink-0"
            role="tablist"
            aria-label="賀卡編輯面板"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => goToTab(tab.id)}
                  className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#8E1F2A] border-[#8E1F2A] bg-[#FAFBF9]'
                      : 'text-[#5C645E] border-transparent hover:text-[#151B18]'
                  }`}
                >
                  <span className="text-[10px] tracking-wide opacity-70">{tab.step}</span>
                  <span className="text-xs font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Panel Content */}
          <div
            ref={panelScrollRef}
            className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6"
          >
            {activeTab === 'template' && (
              <TemplatePanel
                state={state}
                onSelectTemplate={handleSelectTemplate}
                onUploadCustomImage={handleUploadCustomImage}
                onClearCustomImage={handleClearCustomImage}
                onPatch={handlePatch}
                onGoToShare={() => goToTab('share')}
              />
            )}

            {activeTab === 'greeting' && (
              <GreetingPanel
                state={state}
                onApplyPreset={handleApplyPreset}
                onApplyPartial={handlePatch}
                onGoToShare={() => goToTab('share')}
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
                onDownload={triggerDownload}
                onCopyImage={handleCopyImage}
                onNativeShare={handleNativeShare}
              />
            )}
          </div>

          {/* Guided Step-by-Step Footer Bar */}
          <div className="shrink-0 border-t border-[#E2E5E1] bg-[#FAFBF9] px-5 py-3 flex items-center justify-between gap-3">
            {prevStep ? (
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
              {currentStepIndex + 1} / {NAV_TABS.length}
            </span>

            {nextStep ? (
              <button
                type="button"
                onClick={() => goToTab(nextStep.id)}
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
                onClick={() => triggerDownload('jpeg', 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下載 JPG</span>
              </button>
            )}
          </div>
        </aside>
      </main>

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#151B18] text-white text-xs font-medium rounded-md shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
