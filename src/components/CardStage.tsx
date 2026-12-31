import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Languages,
  Move,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  ART_STYLE_OPTIONS,
  ArtStyleId,
  ASPECT_RATIOS,
  AspectRatioId,
  CardMode,
  CardState,
  CardTemplate,
  SavedDraft,
  ScriptMode,
} from '../data/presets';
import { HitBox, renderCardToCanvas } from '../utils/cardRenderer';

interface CardStageProps {
  state: CardState;
  fontsReady: boolean;
  canUndo: boolean;
  drafts: SavedDraft[];
  templates: CardTemplate[];
  hiddenDefaultCount: number;
  isChairmanCard: boolean;
  onModeChange: (mode: CardMode) => void;
  onGoToShare: () => void;
  onUndo: () => void;
  onResetLayout: () => void;
  onRatioChange: (ratio: AspectRatioId) => void;
  onArtStyleChange: (style: ArtStyleId) => void;
  onToggleScript: (target: ScriptMode) => void;
  onSelectTemplate: (template: CardTemplate) => void;
  onOpenUploadDefault: () => void;
  onDeleteTemplate: (id: string) => void;
  onRestoreDefaults: () => void;
  onUpdatePosition: (target: 'text' | 'sig', x: number, y: number) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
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
  templates,
  hiddenDefaultCount,
  isChairmanCard,
  onModeChange,
  onGoToShare,
  onUndo,
  onResetLayout,
  onRatioChange,
  onArtStyleChange,
  onToggleScript,
  onSelectTemplate,
  onOpenUploadDefault,
  onDeleteTemplate,
  onRestoreDefaults,
  onUpdatePosition,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onCanvasRendered,
}) => {
  const activeMode: CardMode = state.cardMode || 'christmas';
  const officialTemplates = templates.filter(
    (t) => t.group === 'official' && (t.mode || 'christmas') === activeMode
  );
  const blankTemplates = officialTemplates.filter((t) => t.officialVariant !== 'chairman');
  const chairmanTemplates = officialTemplates.filter((t) => t.officialVariant === 'chairman');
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

  // Strictly compute locked integer canvas dimensions on cold start, container resize, and window resize
  useEffect(() => {
    const computeSize = () => {
      const mat = matRef.current;
      if (!mat) return;
      const styles = window.getComputedStyle(mat);
      const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
      const availW = Math.max(180, mat.clientWidth - padX);
      const isDesktop = window.innerWidth >= 1024;
      const maxH = isDesktop
        ? Math.max(300, window.innerHeight - 315)
        : Math.max(220, Math.min(window.innerHeight * 0.56, 480));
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
    // Keep preview crisp without allocating giant buffers on 4K displays
    const previewScale = Math.min(dpr, 1600 / Math.max(spec.width, spec.height));

    renderCardToCanvas(canvas, state, previewScale, {
      highlight: dragState ? dragState.target : hoverTarget,
      snapX: Boolean(dragState && snap.x),
      snapY: Boolean(dragState && snap.y),
    }).then((result) => {
      if (renderTokenRef.current === token) {
        hitBoxesRef.current = result;
        onCanvasRendered?.(canvas);
        // Ensure container box recalibrates after async image decode on cold start
        const mat = matRef.current;
        if (mat) {
          const styles = window.getComputedStyle(mat);
          const padX =
            (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
          const availW = Math.max(180, mat.clientWidth - padX);
          const isDesktop = window.innerWidth >= 1024;
          const maxH = isDesktop
            ? Math.max(300, window.innerHeight - 315)
            : Math.max(220, Math.min(window.innerHeight * 0.56, 480));
          const w = Math.floor(Math.min(availW, maxH * targetRatio));
          const h = Math.floor(w / targetRatio);
          setCanvasBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
        }
      }
    });
  }, [state, fontsReady, hoverTarget, dragState, snap, spec.width, spec.height, targetRatio, onCanvasRendered]);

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
    <section className="flex flex-col min-w-0 flex-1 bg-[#ECEDE9]">
      {/* Top Edge: Prominent Step 1 Mode Switch + Official Backgrounds Gallery */}
      <div className="border-b border-[#DCE0DA] bg-white px-3 sm:px-5 py-2.5 sm:py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-xs font-semibold text-[#151B18] truncate">
              Step 1: 選擇預設底稿<span className="hidden sm:inline">（點擊立即套用）</span>
            </h2>
            <span className="text-[11px] text-[#767F79] whitespace-nowrap shrink-0 hidden md:inline">
              ARLITECH · <span className="tabular-nums">{officialTemplates.length}</span> 款
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hiddenDefaultCount > 0 && (
              <button
                type="button"
                onClick={onRestoreDefaults}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5C645E] hover:text-[#151B18] bg-[#F4F5F2] hover:bg-[#E7EAE5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="還原已移除的內建預設底稿"
              >
                <RotateCcw className="w-3 h-3" />
                <span>恢復預設底稿</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenUploadDefault}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#151B18] bg-white border border-[#D4D8D2] hover:border-[#8E1F2A] hover:text-[#8E1F2A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>新增預設底稿</span>
            </button>

            {/* Mode Switcher: Christmas vs 2027 New Year */}
            <div
              className="inline-flex items-center gap-0.5 p-0.5 bg-[#EFF1ED] rounded-md shrink-0"
              role="tablist"
              aria-label="賀卡模式切換"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'christmas'}
                onClick={() => onModeChange('christmas')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  activeMode === 'christmas'
                    ? 'bg-white text-[#151B18] shadow-xs'
                    : 'text-[#5C645E] hover:text-[#151B18]'
                }`}
              >
                🎄 聖誕卡
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'new-year-2027'}
                onClick={() => onModeChange('new-year-2027')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  activeMode === 'new-year-2027'
                    ? 'bg-[#8E1F2A] text-white shadow-xs'
                    : 'text-[#5C645E] hover:text-[#151B18]'
                }`}
              >
                🧧 2027 新年卡
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-start gap-3 md:gap-5">
          {/* Editable Blank Variants (4) */}
          <div className="space-y-1.5 md:flex-[4] min-w-0">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-medium text-[#4A524C]">
                無字版（自由編輯）
              </span>
              <span className="text-[10px] text-[#8A928C] tabular-nums">
                {blankTemplates.length} 款
              </span>
            </div>
            {blankTemplates.length === 0 ? (
              <div className="py-4 px-3 rounded-[5px] border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
                <p className="text-[11px] text-[#767F79]">
                  尚無無字版底稿，可點擊「新增預設底稿」上傳
                </p>
                {hiddenDefaultCount > 0 && (
                  <button
                    type="button"
                    onClick={onRestoreDefaults}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#8E1F2A] bg-white border border-[#8E1F2A]/30 hover:bg-[#8E1F2A]/5 rounded transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>恢復內建底稿</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {blankTemplates.map((tpl) => {
                  const active = !state.customImageUrl && state.templateId === tpl.id;
                  return (
                    <div key={tpl.id} className="group relative min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectTemplate(tpl)}
                        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer min-w-0"
                      >
                        <div
                          className={`relative aspect-square w-full overflow-hidden rounded-[5px] border transition-colors ${
                            active
                              ? 'border-[#8E1F2A] ring-2 ring-[#8E1F2A]/20'
                              : 'border-[#E2E5E1] group-hover:border-[#8E1F2A]'
                          }`}
                        >
                          {tpl.imageUrl && (
                            <img
                              src={tpl.imageUrl}
                              alt={tpl.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          )}
                          {active && (
                            <span
                              aria-label="目前使用中"
                              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8E1F2A] text-white flex items-center justify-center shadow-xs"
                            >
                              <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
                            </span>
                          )}
                        </div>
                        <div
                          className={`mt-1 text-[11px] leading-tight font-medium truncate ${
                            active ? 'text-[#8E1F2A]' : 'text-[#151B18]'
                          }`}
                        >
                          {tpl.name}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`移除底稿 ${tpl.name}`}
                        title="移除此預設底稿"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTemplate(tpl.id);
                        }}
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#151B18]/70 hover:bg-[#8E1F2A] text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" strokeWidth={2.5} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ready-to-Share Chairman's Greeting Variants */}
          <div className="space-y-1.5 pt-2.5 border-t border-[#ECEEEB] md:pt-0 md:border-t-0 md:pl-5 md:border-l md:flex-[3] min-w-0">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-medium text-[#4A524C]">
                董事長落詞版（直達 Step 4）
              </span>
              <span className="text-[10px] text-[#8A928C] tabular-nums">
                {chairmanTemplates.length} 款
              </span>
            </div>
            {chairmanTemplates.length === 0 ? (
              <div className="py-4 px-3 rounded-[5px] border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
                <p className="text-[11px] text-[#767F79]">尚無落詞版底稿</p>
                {hiddenDefaultCount > 0 && (
                  <button
                    type="button"
                    onClick={onRestoreDefaults}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#8E1F2A] bg-white border border-[#8E1F2A]/30 hover:bg-[#8E1F2A]/5 rounded transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>恢復內建底稿</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {chairmanTemplates.map((tpl) => {
                  const active = !state.customImageUrl && state.templateId === tpl.id;
                  return (
                    <div key={tpl.id} className="group relative min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectTemplate(tpl)}
                        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer min-w-0"
                      >
                        <div
                          className={`relative aspect-square w-full overflow-hidden rounded-[5px] border transition-colors ${
                            active
                              ? 'border-[#8E1F2A] ring-2 ring-[#8E1F2A]/20'
                              : 'border-[#E2E5E1] group-hover:border-[#8E1F2A]'
                          }`}
                        >
                          {tpl.imageUrl && (
                            <img
                              src={tpl.imageUrl}
                              alt={tpl.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          )}
                          {tpl.embeddedChairmanCopy && (
                            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                              <div className="flex-1 relative">
                                <span
                                  className="absolute text-[6px] leading-[1.25] font-semibold text-center whitespace-nowrap drop-shadow"
                                  style={{
                                    left: `${tpl.embeddedChairmanCopy.x * 100}%`,
                                    top: `${tpl.embeddedChairmanCopy.y * 100}%`,
                                    transform: 'translate(-50%, -50%)',
                                    color: tpl.embeddedChairmanCopy.color,
                                    fontFamily: 'var(--font-display)',
                                  }}
                                >
                                  落詞版
                                  <br />
                                  {tpl.embeddedChairmanCopy.signature.slice(0, 3)}董事長
                                </span>
                              </div>
                              {tpl.embeddedChairmanCopy.showIvoryBand && (
                                <div className="h-[14.5%] bg-[#F6F0E3] border-t border-[#C9A860]/70 flex items-center justify-center">
                                  <span className="text-[5px] font-bold tracking-wider text-[#151B18]">
                                    ARLITECH
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                          {active && (
                            <span
                              aria-label="目前使用中"
                              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8E1F2A] text-white flex items-center justify-center shadow-xs"
                            >
                              <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
                            </span>
                          )}
                        </div>
                        <div
                          className={`mt-1 text-[11px] leading-tight font-medium truncate ${
                            active ? 'text-[#8E1F2A]' : 'text-[#151B18]'
                          }`}
                        >
                          {tpl.name.replace('（落詞版）', '')}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`移除底稿 ${tpl.name}`}
                        title="移除此預設底稿"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTemplate(tpl.id);
                        }}
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#151B18]/70 hover:bg-[#8E1F2A] text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" strokeWidth={2.5} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ultra-compact Single-row Workspace Toolbar */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 border-b border-[#DCE0DA] bg-[#F4F5F2]">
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
        {/* Top row on mobile: Label + Traditional/Simplified toggle */}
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

        {/* Full-width even 5-column style grid on mobile, inline on desktop */}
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

      {/* Centered Card Canvas Drafting Mat */}
      <div
        ref={matRef}
        className="drafting-mat flex-1 flex flex-col items-center justify-center px-3 sm:px-8 py-4 sm:py-5 min-h-[260px] lg:min-h-[420px]"
      >
        <div
          className={`relative mx-auto shrink-0 transition-transform duration-200 ease-out ${
            canvasBox
              ? ''
              : state.aspectRatio === '3:4'
              ? 'w-full max-w-[min(100%,calc(54vh*0.75))] lg:max-w-[min(100%,calc((100vh-315px)*0.75))]'
              : 'w-full max-w-[min(100%,54vh)] lg:max-w-[min(100%,calc(100vh-315px))]'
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
            className={`block w-full h-full rounded-[2px] touch-none ${
              dragState
                ? 'cursor-grabbing'
                : hoverTarget !== 'none'
                ? 'cursor-grab'
                : 'cursor-default'
            }`}
            aria-label="耶誕與新年賀卡即時預覽畫布，可拖曳文字與簽名調整位置"
          />
        </div>

        {isChairmanCard ? (
          <div className="mt-3.5 max-w-full flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-3.5 py-2 rounded-md bg-white/95 border border-[#8E1F2A]/20 shadow-xs">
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
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-[#646D67] text-center leading-tight px-2">
            <span className="inline-flex items-center gap-1">
              <Move className="w-3.5 h-3.5 opacity-75 shrink-0" />
              <span>可直接拖曳卡片上的文字與簽名</span>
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
