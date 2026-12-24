import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Move, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import {
  ASPECT_RATIOS,
  AspectRatioId,
  CardState,
  CardTemplate,
  DEFAULT_TEMPLATES,
  SavedDraft,
} from '../data/presets';
import { HitBox, renderCardToCanvas } from '../utils/cardRenderer';

interface CardStageProps {
  state: CardState;
  fontsReady: boolean;
  canUndo: boolean;
  drafts: SavedDraft[];
  onUndo: () => void;
  onResetLayout: () => void;
  onRatioChange: (ratio: AspectRatioId) => void;
  onSelectTemplate: (template: CardTemplate) => void;
  onUpdatePosition: (target: 'text' | 'sig', x: number, y: number) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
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
  onUndo,
  onResetLayout,
  onRatioChange,
  onSelectTemplate,
  onUpdatePosition,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
}) => {
  const officialTemplates = DEFAULT_TEMPLATES.filter((t) => t.group === 'official');
  const blankTemplates = officialTemplates.filter((t) => t.officialVariant !== 'chairman');
  const chairmanTemplates = officialTemplates.filter((t) => t.officialVariant === 'chairman');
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
  const renderTokenRef = useRef(0);

  const spec = ASPECT_RATIOS[state.aspectRatio];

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
      }
    });
  }, [state, fontsReady, hoverTarget, dragState, snap, spec.width, spec.height]);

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

  // Keep top template strip, compact toolbar, and live card preview balanced on desktop
  const maxHeightClass = 'max-h-[calc(100vh-310px)]';

  return (
    <section className="flex flex-col min-w-0 flex-1 bg-[#ECEDE9]">
      {/* Top Edge: Prominent Step 1 Default Official Backgrounds Gallery */}
      <div className="border-b border-[#DCE0DA] bg-white px-3 sm:px-5 py-3 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#151B18]">
            Step 1: 選擇預設官方底稿（點擊立即套用）
          </h2>
          <span className="text-[11px] text-[#767F79] whitespace-nowrap shrink-0">
            ARLITECH · <span className="tabular-nums">{officialTemplates.length}</span> 款
          </span>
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
            <div className="grid grid-cols-4 gap-2">
              {blankTemplates.map((tpl) => {
                const active = !state.customImageUrl && state.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer min-w-0"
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
                );
              })}
            </div>
          </div>

          {/* Ready-to-Share Chairman's Greeting Variants (3) */}
          <div className="space-y-1.5 pt-2.5 border-t border-[#ECEEEB] md:pt-0 md:border-t-0 md:pl-5 md:border-l md:flex-[3] min-w-0">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-medium text-[#4A524C]">
                董事長落詞版（可直接分享）
              </span>
              <span className="text-[10px] text-[#8A928C] tabular-nums">
                {chairmanTemplates.length} 款
              </span>
            </div>
            <div className="grid grid-cols-4 md:grid-cols-3 gap-2">
              {chairmanTemplates.map((tpl) => {
                const active = !state.customImageUrl && state.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer min-w-0"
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
                      {tpl.name.replace('（落詞版）', '')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Ultra-compact Single-row Workspace Toolbar */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2 border-b border-[#DCE0DA] bg-[#F4F5F2]">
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
                className={`px-2 py-1 text-[11px] leading-none font-medium rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] leading-none font-medium text-[#4A524C] hover:text-[#151B18] hover:bg-[#E4E7E2] rounded-[4px] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            <span>復原</span>
          </button>
          <button
            type="button"
            onClick={onResetLayout}
            title="重設文字與簽名位置"
            className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] leading-none font-medium text-[#4A524C] hover:text-[#151B18] hover:bg-[#E4E7E2] rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">重設</span>
          </button>
          <button
            type="button"
            onClick={onSaveDraft}
            title="存為草稿"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] leading-none font-medium text-[#151B18] bg-white border border-[#D4D8D2] hover:border-[#151B18] rounded-[4px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3 h-3" />
            <span className="sm:hidden">草稿</span>
            <span className="hidden sm:inline">存為草稿</span>
          </button>
        </div>
      </div>

      {/* Centered Card Canvas Drafting Mat */}
      <div className="drafting-mat flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-4 sm:py-5 min-h-[340px] lg:min-h-[420px]">
        <div
          className="relative transition-transform duration-200 ease-out"
          style={{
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
            className={`block w-auto max-w-full ${maxHeightClass} rounded-[2px] touch-none ${
              dragState
                ? 'cursor-grabbing'
                : hoverTarget !== 'none'
                ? 'cursor-grab'
                : 'cursor-default'
            }`}
            style={{
              aspectRatio: `${spec.width} / ${spec.height}`,
            }}
            aria-label="耶誕賀卡即時預覽畫布，可拖曳文字與簽名調整位置"
          />
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-[#646D67]">
          <Move className="w-3.5 h-3.5 opacity-75" />
          <span>可直接拖曳卡片上的文字與簽名調整位置</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {spec.width} × {spec.height} px
          </span>
        </div>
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
                  <div className="min-w-0 max-w-[130px]">
                    <div className="text-xs font-medium text-[#151B18] truncate">
                      {draft.name}
                    </div>
                    <div className="text-[11px] text-[#7A827C] tabular-nums">
                      {draft.savedAt}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`刪除草稿 ${draft.name}`}
                  onClick={() => onDeleteDraft(draft.id)}
                  className="p-1 text-[#9AA29C] hover:text-[#8E1F2A] transition-colors cursor-pointer"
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
