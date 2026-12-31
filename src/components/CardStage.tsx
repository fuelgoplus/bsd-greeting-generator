import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Languages,
  Maximize2,
  Move,
  Palette,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  ART_STYLE_OPTIONS,
  ArtStyleId,
  ASPECT_RATIOS,
  AspectRatioId,
  CardMode,
  CardState,
  SavedDraft,
  ScriptMode,
} from '../data/presets';
import { HitBox, renderCardToCanvas } from '../utils/cardRenderer';

interface CardStageProps {
  state: CardState;
  fontsReady: boolean;
  canUndo: boolean;
  drafts: SavedDraft[];
  isChairmanCard: boolean;
  switchingMode: boolean;
  onModeChange: (mode: CardMode) => void;
  onGoToShare: () => void;
  onUndo: () => void;
  onResetLayout: () => void;
  onRatioChange: (ratio: AspectRatioId) => void;
  onArtStyleChange: (style: ArtStyleId) => void;
  onToggleScript: (target: ScriptMode) => void;
  onUpdatePosition: (target: 'text' | 'sig', x: number, y: number) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenPreviewModal: () => void;
  onCanvasRendered?: (canvas: HTMLCanvasElement) => void;
}

const RATIO_ORDER: AspectRatioId[] = ['1:1', '3:4'];

function pointInBox(px: number, py: number, box: HitBox): boolean {
  return px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h;
}

export const CardStage: React.FC<CardStageProps> = ({
  state,
  fontsReady,
  canUndo,
  drafts,
  isChairmanCard,
  switchingMode,
  onModeChange,
  onGoToShare,
  onUndo,
  onResetLayout,
  onRatioChange,
  onArtStyleChange,
  onToggleScript,
  onUpdatePosition,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onOpenPreviewModal,
  onCanvasRendered,
}) => {
  const activeMode: CardMode = state.cardMode || 'christmas';
  const matRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<{ textBox: HitBox; sigBox: HitBox }>({
    textBox: { x: 0, y: 0, w: 0, h: 0 },
    sigBox: { x: 0, y: 0, w: 0, h: 0 },
  });

  const [hoverTarget, setHoverTarget] = useState<'none' | 'text' | 'sig'>('none');
  const [dragState, setDragState] = useState<{
    target: 'text' | 'sig';
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [snap, setSnap] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [canvasBox, setCanvasBox] = useState<{ w: number; h: number } | null>(null);
  const renderTokenRef = useRef(0);

  const spec = ASPECT_RATIOS[state.aspectRatio];
  const targetRatio = spec.width / spec.height;

  // Strictly compute locked integer canvas dimensions so the entire card fits cleanly above the fold on desktop and mobile
  useEffect(() => {
    const computeSize = () => {
      const mat = matRef.current;
      if (!mat) return;
      const styles = window.getComputedStyle(mat);
      const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
      const availW = Math.max(180, mat.clientWidth - padX);
      const isDesktop = window.innerWidth >= 1024;
      const maxH = isDesktop
        ? Math.max(300, window.innerHeight - 210)
        : Math.max(220, Math.min(window.innerHeight * 0.48, 390));
      const w = Math.floor(Math.min(availW, maxH * targetRatio));
      const h = Math.floor(w / targetRatio);
      setCanvasBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };

    computeSize();
    const raf = window.requestAnimationFrame(computeSize);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(computeSize) : null;
    if (observer && matRef.current) {
      observer.observe(matRef.current);
    }
    window.addEventListener('resize', computeSize);
    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('resize', computeSize);
    };
  }, [targetRatio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const token = ++renderTokenRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const previewScale = Math.min(dpr, 1600 / Math.max(spec.width, spec.height));

    renderCardToCanvas(canvas, state, previewScale, {
      highlight: dragState ? dragState.target : hoverTarget,
      snapX: Boolean(dragState && snap.x),
      snapY: Boolean(dragState && snap.y),
    }).then((result) => {
      if (renderTokenRef.current === token) {
        hitBoxesRef.current = result;
        onCanvasRendered?.(canvas);
        const mat = matRef.current;
        if (mat) {
          const styles = window.getComputedStyle(mat);
          const padX =
            (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
          const availW = Math.max(180, mat.clientWidth - padX);
          const isDesktop = window.innerWidth >= 1024;
          const maxH = isDesktop
            ? Math.max(300, window.innerHeight - 210)
            : Math.max(220, Math.min(window.innerHeight * 0.48, 390));
          const w = Math.floor(Math.min(availW, maxH * targetRatio));
          const h = Math.floor(w / targetRatio);
          setCanvasBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
        }
      }
    });
  }, [
    state,
    fontsReady,
    hoverTarget,
    dragState,
    snap,
    spec.width,
    spec.height,
    targetRatio,
    onCanvasRendered,
  ]);

  const toLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * spec.width,
      y: ((e.clientY - rect.top) / rect.height) * spec.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = toLogicalCoords(e);
    const { textBox, sigBox } = hitBoxesRef.current;

    let hit: 'text' | 'sig' | null = null;
    if (pointInBox(pt.x, pt.y, sigBox)) {
      hit = 'sig';
    } else if (pointInBox(pt.x, pt.y, textBox)) {
      hit = 'text';
    }

    if (!hit) return;

    canvas.setPointerCapture(e.pointerId);
    const anchorX = (hit === 'text' ? state.textX : state.sigX) * spec.width;
    const anchorY = (hit === 'text' ? state.textY : state.sigY) * spec.height;
    setDragState({
      target: hit,
      offsetX: anchorX - pt.x,
      offsetY: anchorY - pt.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toLogicalCoords(e);

    if (!dragState) {
      const { textBox, sigBox } = hitBoxesRef.current;
      if (pointInBox(pt.x, pt.y, sigBox)) {
        setHoverTarget('sig');
      } else if (pointInBox(pt.x, pt.y, textBox)) {
        setHoverTarget('text');
      } else {
        setHoverTarget('none');
      }
      return;
    }

    let nextX = (pt.x + dragState.offsetX) / spec.width;
    let nextY = (pt.y + dragState.offsetY) / spec.height;

    const snapThreshold = 0.022;
    let snappedX = false;
    let snappedY = false;

    if (Math.abs(nextX - 0.5) < snapThreshold) {
      nextX = 0.5;
      snappedX = true;
    }
    if (Math.abs(nextY - 0.5) < snapThreshold) {
      nextY = 0.5;
      snappedY = true;
    }

    nextX = Math.max(0.12, Math.min(0.88, nextX));
    nextY = Math.max(0.1, Math.min(0.95, nextY));

    setSnap({ x: snappedX, y: snappedY });
    onUpdatePosition(dragState.target, nextX, nextY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState) return;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragState(null);
    setSnap({ x: false, y: false });
  };

  return (
    <section className="order-2 lg:order-1 flex flex-col min-w-0 flex-1 bg-[#ECEDE9]">
      {/* Ultra-compact Single-row Workspace Toolbar (no duplicate gallery above canvas) */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 border-b border-[#DCE0DA] bg-[#F4F5F2]">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="inline-flex items-center gap-0.5 p-0.5 bg-[#E4E7E2] rounded-md shrink-0"
            role="group"
            aria-label="賀卡比例"
          >
            {RATIO_ORDER.map((ratioId) => {
              const item = ASPECT_RATIOS[ratioId];
              const active = state.aspectRatio === ratioId;
              return (
                <button
                  key={ratioId}
                  type="button"
                  onClick={() => onRatioChange(ratioId)}
                  className={`px-2 py-1.5 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#151B18] shadow-xs'
                      : 'text-[#5C645E] hover:text-[#151B18]'
                  }`}
                >
                  {item.label}{' '}
                  <span className="tabular-nums opacity-65">{item.ratioLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Subtle mode quick switch on desktop so switching works from any Step tab */}
          <div
            className="hidden lg:inline-flex items-center gap-0.5 p-0.5 bg-[#E4E7E2] rounded-md shrink-0"
            role="group"
            aria-label="快速切換賀卡模式"
          >
            <button
              type="button"
              onClick={() => onModeChange('christmas')}
              className={`px-2 py-1.5 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                activeMode === 'christmas'
                  ? 'bg-white text-[#151B18] shadow-xs'
                  : 'text-[#5C645E] hover:text-[#151B18]'
              }`}
            >
              🎄 聖誕
            </button>
            <button
              type="button"
              onClick={() => onModeChange('new-year-2027')}
              className={`px-2 py-1.5 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                activeMode === 'new-year-2027'
                  ? 'bg-[#8E1F2A] text-white shadow-xs'
                  : 'text-[#5C645E] hover:text-[#151B18]'
              }`}
            >
              🧧 新年
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="復原上一步"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] leading-none font-medium text-[#4A524C] hover:text-[#151B18] hover:bg-[#E4E7E2] rounded-[4px] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
            <span>復原</span>
          </button>
          <button
            type="button"
            onClick={onResetLayout}
            title="重設文字與簽名位置"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] leading-none font-medium text-[#4A524C] hover:text-[#151B18] hover:bg-[#E4E7E2] rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
            <span className="hidden sm:inline">重設</span>
          </button>
          <button
            type="button"
            onClick={onSaveDraft}
            title="存為草稿"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] leading-none font-medium text-[#151B18] bg-white border border-[#D4D8D2] hover:border-[#151B18] rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
            <span className="sm:hidden">草稿</span>
            <span className="hidden sm:inline">存為草稿</span>
          </button>
        </div>
      </div>

      {/* One-Click Style Bar: Art Style Filters + Traditional/Simplified Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3 sm:px-5 py-2 border-b border-[#DCE0DA] bg-white">
        <div className="flex items-center justify-between sm:contents">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C645E] whitespace-nowrap shrink-0 sm:order-1">
            <Palette className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-[#8E1F2A]" />
            <span>一鍵改風格</span>
          </span>

          <div
            className="inline-flex items-center gap-1 shrink-0 sm:order-3"
            role="group"
            aria-label="繁體簡體切換"
          >
            <Languages className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-[#5C645E] shrink-0" />
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F0F2EE] rounded-md">
              <button
                type="button"
                onClick={() => onToggleScript('traditional')}
                aria-pressed={(state.scriptMode || 'traditional') === 'traditional'}
                className={`px-2.5 sm:px-2 py-1 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  (state.scriptMode || 'traditional') === 'traditional'
                    ? 'bg-white text-[#151B18] shadow-xs'
                    : 'text-[#5C645E] hover:text-[#151B18]'
                }`}
              >
                繁體
              </button>
              <button
                type="button"
                onClick={() => onToggleScript('simplified')}
                aria-pressed={state.scriptMode === 'simplified'}
                className={`px-2.5 sm:px-2 py-1 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  state.scriptMode === 'simplified'
                    ? 'bg-white text-[#151B18] shadow-xs'
                    : 'text-[#5C645E] hover:text-[#151B18]'
                }`}
              >
                簡體
              </button>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-5 sm:inline-flex items-center gap-0.5 p-0.5 bg-[#F0F2EE] rounded-md sm:order-2 sm:mr-auto"
          role="group"
          aria-label="一鍵改畫風"
        >
          {ART_STYLE_OPTIONS.map((opt) => {
            const active = (state.artStyle || 'original') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onArtStyleChange(opt.id)}
                aria-pressed={active}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap text-center cursor-pointer ${
                  active
                    ? 'bg-[#8E1F2A] text-white shadow-xs'
                    : 'text-[#4A524C] hover:text-[#151B18] hover:bg-white/70'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Card Canvas Drafting Mat — fully visible above the fold on desktop & mobile */}
      <div
        ref={matRef}
        className="drafting-mat flex-1 flex flex-col items-center justify-center px-3 sm:px-8 py-3.5 sm:py-5 min-h-[260px] lg:min-h-[420px]"
      >
        <div
          className={`relative mx-auto shrink-0 transition-transform duration-200 ease-out ${
            canvasBox
              ? ''
              : state.aspectRatio === '3:4'
              ? 'w-full max-w-[min(100%,calc(48vh*0.75))] lg:max-w-[min(100%,calc((100vh-210px)*0.75))]'
              : 'w-full max-w-[min(100%,48vh)] lg:max-w-[min(100%,calc(100vh-210px))]'
          }`}
          style={{
            ...(canvasBox ? { width: `${canvasBox.w}px`, height: `${canvasBox.h}px` } : {}),
            aspectRatio: state.aspectRatio === '3:4' ? '3 / 4' : '1 / 1',
            boxShadow:
              '0 22px 48px -18px rgba(21, 27, 24, 0.28), 0 4px 12px -4px rgba(21, 27, 24, 0.12)',
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              if (!dragState) setHoverTarget('none');
            }}
            className={`block w-full h-full rounded-[2px] touch-none transition-opacity duration-200 ${
              switchingMode ? 'opacity-40' : 'opacity-100'
            } ${
              dragState
                ? 'cursor-grabbing'
                : hoverTarget !== 'none'
                ? 'cursor-grab'
                : 'cursor-default'
            }`}
            aria-label="耶誕與新年賀卡即時預覽畫布，可拖曳文字與簽名調整位置"
          />

          {/* Mode switching loading shimmer */}
          {switchingMode && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[2px] bg-[#FAFBF9]/65 backdrop-blur-[2px]"
              aria-live="polite"
            >
              <div className="w-6 h-6 rounded-full border-2 border-[#8E1F2A]/25 border-t-[#8E1F2A] animate-spin" />
              <span className="text-xs font-medium text-[#151B18]">
                正在切換至{activeMode === 'new-year-2027' ? ' 2027 新年卡' : '聖誕卡'}…
              </span>
            </div>
          )}

          {/* Subtle enlarge button for quick full-screen inspection */}
          <button
            type="button"
            onClick={onOpenPreviewModal}
            aria-label="放大預覽賀卡"
            title="放大檢視細節"
            className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-[#151B18]/65 hover:bg-[#151B18]/85 text-white flex items-center justify-center backdrop-blur-[2px] shadow-sm transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {isChairmanCard ? (
          <div className="mt-3 max-w-full flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-3.5 py-2 rounded-md bg-white/95 border border-[#8E1F2A]/20 shadow-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#151B18]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8E1F2A] shrink-0" />
              <span>已套用董事長落詞版</span>
              <span className="text-[11px] font-normal text-[#767F79] tabular-nums hidden sm:inline">
                · {spec.width} × {spec.height} px
              </span>
            </span>
            <button
              type="button"
              onClick={onGoToShare}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>前往 Step 4 下載與分享</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-[#646D67] text-center leading-tight px-2">
            <span className="inline-flex items-center gap-1">
              <Move className="w-3.5 h-3.5 opacity-75 shrink-0" />
              <span>可拖曳卡片上的文字與簽名</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="tabular-nums opacity-80">
              {spec.width} × {spec.height} px
            </span>
          </div>
        )}
      </div>

      {/* Saved Drafts Strip (Only rendered when user has saved drafts) */}
      {drafts.length > 0 && (
        <div className="border-t border-[#DCE0DA] bg-[#F4F5F2] px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#4A524C]">
              已儲存草稿 · <span className="tabular-nums">{drafts.length}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto studio-scroll pb-1">
            {drafts.map((draft) => (
              <div
                key={draft.id}
                className="group relative flex items-center gap-2.5 pl-1.5 pr-2 py-1.5 bg-white border border-[#E2E5E1] hover:border-[#8E1F2A] rounded-md shrink-0 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onLoadDraft(draft)}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  {draft.thumbnailDataUrl ? (
                    <img
                      src={draft.thumbnailDataUrl}
                      alt={draft.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 object-cover rounded-[3px] border border-[#E2E5E1]"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-[3px] bg-[#E8EAE6]" />
                  )}
                  <div className="min-w-0 max-w-[140px]">
                    <div className="text-xs font-medium text-[#151B18] truncate">
                      {draft.name}
                    </div>
                    <div className="text-[11px] text-[#7A827C] tabular-nums whitespace-nowrap">
                      {(draft.mode || draft.state.cardMode) === 'new-year-2027'
                        ? '新年'
                        : '聖誕'}{' '}
                      · {draft.savedAt}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`刪除草稿 ${draft.name}`}
                  onClick={() => onDeleteDraft(draft.id)}
                  className="p-1.5 text-[#9AA29C] hover:text-[#8E1F2A] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
