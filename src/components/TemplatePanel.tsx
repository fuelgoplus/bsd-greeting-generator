import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CardMode,
  CardState,
  CardTemplate,
  FRAME_OPTIONS,
} from '../data/presets';
import { formatTemplateTime } from '../utils/customTemplateStorage';

export interface CustomTemplateMeta {
  createdAt?: number;
  originalFileName?: string;
}

type TemplateFilter = 'all' | 'mine' | 'builtin';

interface TemplatePanelProps {
  state: CardState;
  templates: CardTemplate[];
  customMetaMap: Record<string, CustomTemplateMeta>;
  justUploadedIds: string[];
  scrollToMyUploadNonce: number;
  switchingMode: boolean;
  hiddenDefaultCount: number;
  onModeChange: (mode: CardMode) => void;
  onSelectTemplate: (template: CardTemplate) => void;
  onClearCustomImage: () => void;
  onOpenUploadDefault: (init?: {
    initialImageUrl?: string | null;
    initialFileName?: string | null;
  }) => void;
  onDeleteTemplate: (id: string) => void;
  onRenameTemplate: (id: string, nextName: string) => void;
  onRestoreDefaults: () => void;
  onPatch: (partial: Partial<CardState>) => void;
  onGoToShare?: () => void;
}

const TemplateThumb: React.FC<{
  template: CardTemplate;
  active: boolean;
  isCustom?: boolean;
  isJustUploaded?: boolean;
  uploadTimeLabel?: string;
  originalFileName?: string;
  alignMenuLeft?: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onClick: () => void;
  onDelete: () => void;
  onRename?: (nextName: string) => void;
  containerRef?: React.Ref<HTMLDivElement>;
}> = ({
  template,
  active,
  isCustom,
  isJustUploaded,
  uploadTimeLabel,
  originalFileName,
  alignMenuLeft,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onClick,
  onDelete,
  onRename,
  containerRef,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(template.name);

  useEffect(() => {
    if (!menuOpen) {
      setConfirmDelete(false);
      setIsRenaming(false);
      setRenameValue(template.name);
    }
  }, [menuOpen, template.name]);

  const cropStyle: React.CSSProperties = template.cropInset
    ? {
        transform: `scale(${
          1 / Math.max(0.5, 1 - template.cropInset.left - template.cropInset.right)
        })`,
      }
    : {};

  const subtitle = isCustom
    ? uploadTimeLabel
      ? `我的上傳 · ${uploadTimeLabel}`
      : '我的上傳'
    : template.styleTag;

  return (
    <div
      ref={containerRef}
      className={`group relative min-w-0 rounded-md transition-shadow ${
        isJustUploaded
          ? 'ring-2 ring-[#8E1F2A] ring-offset-2 ring-offset-white bg-[#8E1F2A]/[0.03]'
          : ''
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer"
        title={originalFileName || template.name}
      >
        <div
          className={`relative ${
            template.group === 'official' || isCustom ? 'aspect-square' : 'aspect-[4/3]'
          } w-full overflow-hidden rounded-md border transition-colors ${
            active
              ? 'border-[#8E1F2A] ring-2 ring-[#8E1F2A]/20'
              : isJustUploaded
              ? 'border-[#8E1F2A]'
              : 'border-[#E2E5E1] group-hover:border-[#9AA29C]'
          }`}
          style={{
            background: template.paperFill
              ? `linear-gradient(145deg, ${template.paperFill.primary}, ${template.paperFill.secondary})`
              : template.isDark
              ? '#1C2A24'
              : '#F3F0E8',
          }}
        >
          {template.imageUrl && !imgFailed ? (
            <img
              src={template.imageUrl}
              alt={template.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              style={cropStyle}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-2">
              <div
                className="w-full h-full rounded-[2px] border flex items-center justify-center text-[11px] tracking-widest"
                style={{
                  borderColor: template.paperFill?.accentLine || '#8E1F2A',
                  color: template.defaultTextColor,
                  opacity: 0.72,
                }}
              >
                {template.paperFill?.motif === 'pine-minimal' ? '✦' : '✶'}
              </div>
            </div>
          )}

          {template.embeddedChairmanCopy && (
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div className="flex-1 relative">
                <span
                  className="absolute text-[9px] leading-tight font-semibold text-center whitespace-nowrap drop-shadow"
                  style={{
                    left: `${template.embeddedChairmanCopy.x * 100}%`,
                    top: `${template.embeddedChairmanCopy.y * 100}%`,
                    transform: 'translate(-50%, -50%)',
                    color: template.embeddedChairmanCopy.color,
                    fontFamily: 'var(--font-display)',
                  }}
                >
                  落詞版
                  <br />
                  {template.embeddedChairmanCopy.signature.slice(0, 3)}董事長敬賀
                </span>
              </div>
              {template.embeddedChairmanCopy.showIvoryBand && (
                <div className="h-[14.5%] bg-[#F6F0E3] border-t border-[#C9A860]/70 flex items-center justify-center">
                  <span className="text-[7px] font-bold tracking-wider text-[#151B18]">
                    ARLITECH
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-left badge for custom uploads */}
          {isCustom && (
            <span
              className={`absolute top-1 left-1 px-1.5 py-0.5 text-[9px] font-semibold leading-none rounded-[3px] shadow-xs ${
                isJustUploaded
                  ? 'bg-[#8E1F2A] text-white'
                  : 'bg-[#151B18]/78 text-white backdrop-blur-[1px]'
              }`}
            >
              {isJustUploaded ? '剛上傳' : '我的上傳'}
            </span>
          )}

          {active && (
            <span
              aria-label="已選取"
              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8E1F2A] text-white flex items-center justify-center shadow-xs"
            >
              <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center justify-between gap-1">
          <span
            className={`text-[11px] leading-tight font-medium truncate ${
              active ? 'text-[#8E1F2A]' : 'text-[#151B18]'
            }`}
          >
            {template.name}
          </span>
        </div>
        <div className="text-[10px] leading-tight text-[#767F79] truncate tabular-nums">
          {subtitle}
        </div>
      </button>

      {/* Safe overflow menu button (>=40px touch target on mobile, tucked clear of top badges) */}
      <button
        type="button"
        aria-label={`更多操作：${template.name}`}
        title="更多操作"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMenu();
        }}
        className={`absolute bottom-[30px] right-0 min-w-[40px] min-h-[40px] sm:min-w-[28px] sm:min-h-[28px] sm:bottom-[34px] sm:right-0.5 flex items-end justify-end p-1 sm:items-center sm:justify-center sm:p-0 rounded-md transition-opacity cursor-pointer z-10 ${
          menuOpen
            ? 'opacity-100'
            : 'opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
        }`}
      >
        <span className="w-6 h-6 rounded-full bg-[#151B18]/78 hover:bg-[#151B18] text-white flex items-center justify-center shadow-xs">
          <MoreHorizontal className="w-3.5 h-3.5" />
        </span>
      </button>

      {menuOpen && (
        <div
          className={`absolute bottom-[66px] sm:bottom-[64px] ${
            alignMenuLeft ? 'left-0' : 'right-0'
          } z-30 ${isRenaming ? 'w-44' : 'w-36'} bg-white border border-[#DCE0DA] rounded-md shadow-lg p-1.5 space-y-1`}
          onClick={(e) => e.stopPropagation()}
        >
          {isRenaming && onRename ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = renameValue.trim();
                if (!trimmed) return;
                onRename(trimmed);
                onCloseMenu();
              }}
              className="space-y-1.5 p-0.5"
            >
              <label className="block text-[11px] font-medium text-[#4A524C]">
                重新命名
              </label>
              <input
                type="text"
                autoFocus
                maxLength={24}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full px-2 py-1 text-xs bg-[#FAFBF9] border border-[#D4D8D2] rounded text-[#151B18] focus:outline-none focus:border-[#8E1F2A]"
                placeholder="輸入新名稱"
              />
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setIsRenaming(false)}
                  className="py-1 text-[11px] text-[#4A524C] bg-white border border-[#DCE0DA] rounded cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!renameValue.trim()}
                  className="py-1 text-[11px] font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-50 rounded cursor-pointer"
                >
                  儲存
                </button>
              </div>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onClick();
                  onCloseMenu();
                }}
                className="w-full px-2.5 py-2 text-left text-xs text-[#151B18] hover:bg-[#F4F5F2] rounded cursor-pointer"
              >
                設為目前底稿
              </button>

              {isCustom && onRename && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    setRenameValue(template.name);
                    setIsRenaming(true);
                  }}
                  className="w-full px-2.5 py-2 text-left text-xs text-[#151B18] hover:bg-[#F4F5F2] rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0 text-[#5C645E]" />
                  <span>重新命名</span>
                </button>
              )}

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full px-2.5 py-2 text-left text-xs text-[#8E1F2A] hover:bg-[#8E1F2A]/8 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>移除底稿</span>
                </button>
              ) : (
                <div className="p-1.5 bg-[#8E1F2A]/6 rounded space-y-1.5">
                  <p className="text-[11px] font-medium text-[#8E1F2A] leading-tight">
                    確定移除這張？
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="py-1 text-[11px] text-[#4A524C] bg-white border border-[#DCE0DA] rounded cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete();
                        onCloseMenu();
                      }}
                      className="py-1 text-[11px] font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] rounded cursor-pointer"
                    >
                      移除
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

const SkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-3 gap-2.5" aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="space-y-1.5 animate-pulse">
        <div className="aspect-square w-full rounded-md bg-[#E8EBE7]" />
        <div className="h-2.5 w-3/4 rounded bg-[#E8EBE7]" />
        <div className="h-2 w-1/2 rounded bg-[#F0F2EE]" />
      </div>
    ))}
  </div>
);

export const TemplatePanel: React.FC<TemplatePanelProps> = ({
  state,
  templates,
  customMetaMap,
  justUploadedIds,
  scrollToMyUploadNonce,
  switchingMode,
  hiddenDefaultCount,
  onModeChange,
  onSelectTemplate,
  onClearCustomImage,
  onOpenUploadDefault,
  onDeleteTemplate,
  onRenameTemplate,
  onRestoreDefaults,
  onPatch,
  onGoToShare,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<TemplateFilter>('mine');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const myUploadsSectionRef = useRef<HTMLDivElement | null>(null);
  const firstUploadItemRef = useRef<HTMLDivElement | null>(null);
  const blankSectionRef = useRef<HTMLDivElement | null>(null);
  const chairmanSectionRef = useRef<HTMLDivElement | null>(null);
  const curatedSectionRef = useRef<HTMLDivElement | null>(null);

  const activeMode: CardMode = state.cardMode || 'christmas';

  // Close card overflow menu on outside click
  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = () => setOpenMenuId(null);
    window.addEventListener('click', handleOutside);
    return () => window.removeEventListener('click', handleOutside);
  }, [openMenuId]);

  // Switch smoothly between modes: default to 「上傳」 when that mode has uploads,
  // or 「全部」 when a mode has none so the grid never looks unexpectedly empty.
  useEffect(() => {
    setOpenMenuId(null);
    const hasModeUploads = templates.some(
      (t) => (t.mode || 'christmas') === activeMode && t.id.startsWith('custom_tpl_')
    );
    setFilter(hasModeUploads ? 'mine' : 'all');
  }, [activeMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll to 「上傳」 #1 when an image is uploaded or toast "查看" is tapped
  useEffect(() => {
    if (scrollToMyUploadNonce <= 0) return;
    setFilter('mine');
    setSearchQuery('');
    const timer = window.setTimeout(() => {
      const target = firstUploadItemRef.current || myUploadsSectionRef.current;
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [scrollToMyUploadNonce]);

  const modeTemplates = useMemo(
    () => templates.filter((t) => (t.mode || 'christmas') === activeMode),
    [templates, activeMode]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesQuery = (tpl: CardTemplate) => {
    if (!normalizedQuery) return true;
    const orig = customMetaMap[tpl.id]?.originalFileName || '';
    return (
      tpl.name.toLowerCase().includes(normalizedQuery) ||
      orig.toLowerCase().includes(normalizedQuery) ||
      tpl.styleTag.toLowerCase().includes(normalizedQuery)
    );
  };

  const allMyUploads = useMemo(
    () => modeTemplates.filter((t) => t.id.startsWith('custom_tpl_')),
    [modeTemplates]
  );
  const allBuiltIn = useMemo(
    () => modeTemplates.filter((t) => !t.id.startsWith('custom_tpl_')),
    [modeTemplates]
  );

  const myUploads = useMemo(
    () => (filter === 'builtin' ? [] : allMyUploads.filter(matchesQuery)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allMyUploads, filter, normalizedQuery, customMetaMap]
  );

  const builtInVisible = useMemo(
    () => (filter === 'mine' ? [] : allBuiltIn.filter(matchesQuery)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allBuiltIn, filter, normalizedQuery, customMetaMap]
  );

  const blankTemplates = builtInVisible.filter(
    (t) => t.group === 'official' && t.officialVariant !== 'chairman'
  );
  const chairmanTemplates = builtInVisible.filter(
    (t) => t.group === 'official' && t.officialVariant === 'chairman'
  );
  const curatedTemplates = builtInVisible.filter((t) => t.group !== 'official');

  const builtInBlankTotal = allBuiltIn.filter(
    (t) => t.group === 'official' && t.officialVariant !== 'chairman'
  ).length;
  const builtInChairmanTotal = allBuiltIn.filter(
    (t) => t.group === 'official' && t.officialVariant === 'chairman'
  ).length;
  const builtInCuratedTotal = allBuiltIn.filter((t) => t.group !== 'official').length;

  const hasAnyFilteredResults =
    myUploads.length > 0 ||
    blankTemplates.length > 0 ||
    chairmanTemplates.length > 0 ||
    curatedTemplates.length > 0;

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div
        className="grid grid-cols-2 gap-1 p-1 bg-[#F0F2EE] rounded-md"
        role="tablist"
        aria-label="賀卡模式"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'christmas'}
          onClick={() => onModeChange('christmas')}
          className={`py-2 px-2 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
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
          className={`py-2 px-2 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
            activeMode === 'new-year-2027'
              ? 'bg-[#8E1F2A] text-white shadow-xs'
              : 'text-[#5C645E] hover:text-[#151B18]'
          }`}
        >
          🧧 2027 新年卡
        </button>
      </div>

      {/* Header + Single Prominent Unified Upload CTA */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-[#151B18] whitespace-nowrap">
              Step 1: 選底稿
            </h2>
            <span className="text-[11px] text-[#767F79] tabular-nums whitespace-nowrap">
              共 {modeTemplates.length} 款
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {hiddenDefaultCount > 0 && (
              <button
                type="button"
                onClick={onRestoreDefaults}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5C645E] hover:text-[#151B18] bg-[#F4F5F2] hover:bg-[#E7EAE5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="還原已移除的內建預設底稿"
              >
                <RotateCcw className="w-3 h-3" />
                <span>恢復預設</span>
              </button>
            )}
            {onGoToShare && (
              <button
                type="button"
                onClick={onGoToShare}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#8E1F2A] bg-[#8E1F2A]/8 hover:bg-[#8E1F2A]/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Step 4</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Header */}

        {/* Active One-Time Custom Image Banner (shown only when using a non-saved image) */}
        {state.customImageUrl && (
          <div className="p-2.5 bg-[#FAFBF9] border border-[#8E1F2A]/25 rounded-md space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src={state.customImageUrl}
                alt="目前單次底稿"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-[4px] object-cover border border-[#E2E5E1] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#151B18] truncate">
                  {state.customImageName || '單次使用底稿'}
                </div>
                <div className="text-[11px] text-[#767F79]">
                  目前僅單次套用（尚未存入清單）
                </div>
              </div>
              <button
                type="button"
                onClick={onClearCustomImage}
                aria-label="移除單次底稿"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#767F79] hover:text-[#8E1F2A] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenUploadDefault({
                    initialImageUrl: state.customImageUrl,
                    initialFileName: state.customImageName,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#8E1F2A] bg-white border border-[#8E1F2A]/30 hover:bg-[#8E1F2A]/5 rounded transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>存入「我的上傳」</span>
              </button>
              <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#EFF1ED] rounded">
                <button
                  type="button"
                  onClick={() => onPatch({ customImageFit: 'cover' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap ${
                    state.customImageFit === 'cover'
                      ? 'bg-white text-[#151B18] font-medium shadow-xs'
                      : 'text-[#5C645E] hover:text-[#151B18]'
                  }`}
                >
                  填滿裁切
                </button>
                <button
                  type="button"
                  onClick={() => onPatch({ customImageFit: 'contain' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap ${
                    state.customImageFit === 'contain'
                      ? 'bg-white text-[#151B18] font-medium shadow-xs'
                      : 'text-[#5C645E] hover:text-[#151B18]'
                  }`}
                >
                  完整顯示
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search & Filter Controls */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C938E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋底稿名稱或原檔名..."
              aria-label="搜尋底稿"
              className="w-full pl-8 pr-8 py-1.5 text-base sm:text-xs bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] placeholder:text-[#9AA29C] focus:outline-none focus:border-[#8E1F2A]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="清除搜尋"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[#8C938E] hover:text-[#151B18] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'mine', label: `上傳 ${allMyUploads.length}` },
                { id: 'all', label: `全部 ${modeTemplates.length}` },
                { id: 'builtin', label: `內建 ${allBuiltIn.length}` },
              ] as { id: TemplateFilter; label: string }[]
            ).map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilter(chip.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[#151B18] text-white'
                      : 'bg-[#F0F2EE] text-[#4A524C] hover:bg-[#E2E5E1] hover:text-[#151B18]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Quick section jump pills */}
          {filter === 'all' && !normalizedQuery && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {allMyUploads.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    myUploadsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="text-[11px] text-[#8E1F2A] hover:underline underline-offset-2 tabular-nums cursor-pointer"
                >
                  上傳 ({allMyUploads.length})
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  blankSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-[11px] text-[#5C645E] hover:text-[#151B18] hover:underline underline-offset-2 tabular-nums cursor-pointer"
              >
                無字版 ({builtInBlankTotal})
              </button>
              <button
                type="button"
                onClick={() =>
                  chairmanSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-[11px] text-[#5C645E] hover:text-[#151B18] hover:underline underline-offset-2 tabular-nums cursor-pointer"
              >
                董事長落詞版 ({builtInChairmanTotal})
              </button>
              {builtInCuratedTotal > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    curatedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="text-[11px] text-[#5C645E] hover:text-[#151B18] hover:underline underline-offset-2 tabular-nums cursor-pointer"
                >
                  更多精選 ({builtInCuratedTotal})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Loading Skeleton during mode transition */}
      {switchingMode ? (
        <div className="space-y-4 pt-1">
          <div className="h-3 w-28 rounded bg-[#E8EBE7] animate-pulse" />
          <SkeletonGrid count={6} />
          <div className="h-3 w-36 rounded bg-[#E8EBE7] animate-pulse pt-2" />
          <SkeletonGrid count={3} />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Dedicated "我的上傳" Section at the VERY TOP */}
          {(filter === 'all' || filter === 'mine') && (
            <div ref={myUploadsSectionRef} className="scroll-mt-3 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[#151B18]">
                  上傳（最新在最前）
                </span>
                <span className="text-[11px] text-[#767F79] tabular-nums">
                  {myUploads.length} 款
                </span>
              </div>

              {myUploads.length === 0 ? (
                <div className="py-4 px-3 rounded-md border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-1">
                  <p className="text-xs text-[#646D67]">
                    {normalizedQuery
                      ? `「我的上傳」中找不到符合「${searchQuery}」的底稿`
                      : `此模式尚無自訂底稿，請滑至下方點「＋ 上傳我的底稿」立即加入`}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {myUploads.map((tpl, idx) => {
                    const meta = customMetaMap[tpl.id];
                    const isJust = justUploadedIds.includes(tpl.id);
                    return (
                      <TemplateThumb
                        key={tpl.id}
                        template={tpl}
                        active={!state.customImageUrl && state.templateId === tpl.id}
                        isCustom
                        isJustUploaded={isJust}
                        uploadTimeLabel={formatTemplateTime(meta?.createdAt)}
                        originalFileName={meta?.originalFileName}
                        alignMenuLeft={idx % 3 === 0}
                        menuOpen={openMenuId === tpl.id}
                        onToggleMenu={() =>
                          setOpenMenuId((prev) => (prev === tpl.id ? null : tpl.id))
                        }
                        onCloseMenu={() => setOpenMenuId(null)}
                        onClick={() => onSelectTemplate(tpl)}
                        onDelete={() => onDeleteTemplate(tpl.id)}
                        onRename={(nextName) => onRenameTemplate(tpl.id, nextName)}
                        containerRef={idx === 0 ? firstUploadItemRef : undefined}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Built-in Blank Templates */}
          {(filter === 'all' || filter === 'builtin') &&
            (!normalizedQuery || blankTemplates.length > 0) && (
              <div
                ref={blankSectionRef}
                className="pt-3 border-t border-[#ECEEEB] scroll-mt-3 space-y-2"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#4A524C]">
                    無字版（可自由編輯）
                  </span>
                  <span className="text-[11px] text-[#8A928C] tabular-nums">
                    {blankTemplates.length} 款
                  </span>
                </div>
                {blankTemplates.length === 0 ? (
                  <div className="py-4 px-3 rounded-md border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
                    <p className="text-xs text-[#767F79]">尚無內建無字版底稿</p>
                    {hiddenDefaultCount > 0 && (
                      <button
                        type="button"
                        onClick={onRestoreDefaults}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#8E1F2A] bg-white border border-[#8E1F2A]/30 hover:bg-[#8E1F2A]/5 rounded transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>恢復內建底稿</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {blankTemplates.map((tpl, idx) => (
                      <TemplateThumb
                        key={tpl.id}
                        template={tpl}
                        active={!state.customImageUrl && state.templateId === tpl.id}
                        alignMenuLeft={idx % 3 === 0}
                        menuOpen={openMenuId === tpl.id}
                        onToggleMenu={() =>
                          setOpenMenuId((prev) => (prev === tpl.id ? null : tpl.id))
                        }
                        onCloseMenu={() => setOpenMenuId(null)}
                        onClick={() => onSelectTemplate(tpl)}
                        onDelete={() => onDeleteTemplate(tpl.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Built-in Chairman Ready-to-Share Editions */}
          {(filter === 'all' || filter === 'builtin') &&
            (!normalizedQuery || chairmanTemplates.length > 0) && (
              <div
                ref={chairmanSectionRef}
                className="pt-3 border-t border-[#ECEEEB] scroll-mt-3 space-y-2"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#4A524C]">
                    董事長落詞版（直達 Step 4）
                  </span>
                  <span className="text-[11px] text-[#8A928C] tabular-nums">
                    {chairmanTemplates.length} 款
                  </span>
                </div>
                {chairmanTemplates.length === 0 ? (
                  <div className="py-4 px-3 rounded-md border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
                    <p className="text-xs text-[#767F79]">尚無落詞版底稿</p>
                    {hiddenDefaultCount > 0 && (
                      <button
                        type="button"
                        onClick={onRestoreDefaults}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#8E1F2A] bg-white border border-[#8E1F2A]/30 hover:bg-[#8E1F2A]/5 rounded transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>恢復內建底稿</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {chairmanTemplates.map((tpl, idx) => (
                      <TemplateThumb
                        key={tpl.id}
                        template={tpl}
                        active={!state.customImageUrl && state.templateId === tpl.id}
                        alignMenuLeft={idx % 3 === 0}
                        menuOpen={openMenuId === tpl.id}
                        onToggleMenu={() =>
                          setOpenMenuId((prev) => (prev === tpl.id ? null : tpl.id))
                        }
                        onCloseMenu={() => setOpenMenuId(null)}
                        onClick={() => onSelectTemplate(tpl)}
                        onDelete={() => onDeleteTemplate(tpl.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Curated Additional Templates (Christmas) */}
          {(filter === 'all' || filter === 'builtin') && curatedTemplates.length > 0 && (
            <div
              ref={curatedSectionRef}
              className="pt-3 border-t border-[#ECEEEB] scroll-mt-3 space-y-2"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#4A524C]">更多精選</span>
                <span className="text-[11px] text-[#8A928C] tabular-nums">
                  {curatedTemplates.length} 款
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {curatedTemplates.map((tpl, idx) => (
                  <TemplateThumb
                    key={tpl.id}
                    template={tpl}
                    active={!state.customImageUrl && state.templateId === tpl.id}
                    alignMenuLeft={idx % 3 === 0}
                    menuOpen={openMenuId === tpl.id}
                    onToggleMenu={() =>
                      setOpenMenuId((prev) => (prev === tpl.id ? null : tpl.id))
                    }
                    onCloseMenu={() => setOpenMenuId(null)}
                    onClick={() => onSelectTemplate(tpl)}
                    onDelete={() => onDeleteTemplate(tpl.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {normalizedQuery && !hasAnyFilteredResults && (
            <div className="py-6 px-3 text-center text-xs text-[#767F79] border-t border-[#ECEEEB]">
              找不到符合「{searchQuery}」的底稿，請試試其他關鍵字或切換至其他模式。
            </div>
          )}
        </div>
      )}

      {/* Primary Upload Entry & Browser-Local Notice (below all templates) */}
      <div className="pt-2 space-y-2">
        <button
          type="button"
          onClick={() => onOpenUploadDefault()}
          className="w-full py-2.5 px-3.5 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#8E1F2A] hover:bg-[#741822] rounded-md shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
          <span>上傳我的底稿</span>
          <span className="text-[10px] font-normal opacity-85 hidden sm:inline">
            （預設套用並置頂儲存）
          </span>
        </button>
        <p className="text-[11px] text-[#767F79] leading-relaxed">
          「我的上傳」只保存在此瀏覽器，清除快取或更換裝置會遺失，建議自行備份原圖。
        </p>
      </div>

      {/* Hairline divider */}
      <hr className="border-[#E8EBE7]" />

      {/* Frame & Atmosphere Adjustments */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[#151B18] mb-2.5">
            卡片邊框
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {FRAME_OPTIONS.map((opt) => {
              const active = state.frameStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onPatch({ frameStyle: opt.id })}
                  className={`py-2 px-1 text-xs rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#151B18] text-white border-[#151B18]'
                      : 'bg-white text-[#4A524C] border-[#E2E5E1] hover:border-[#9AA29C]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="overlay-slider" className="text-xs font-medium text-[#151B18]">
              底圖柔霧遮罩
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPatch({ overlayTint: 'dark' })}
                className={`text-[11px] cursor-pointer ${
                  state.overlayTint === 'dark'
                    ? 'text-[#151B18] font-semibold underline underline-offset-2'
                    : 'text-[#767F79]'
                }`}
              >
                壓暗
              </button>
              <span className="text-[#D0D5CE]" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={() => onPatch({ overlayTint: 'light' })}
                className={`text-[11px] cursor-pointer ${
                  state.overlayTint === 'light'
                    ? 'text-[#151B18] font-semibold underline underline-offset-2'
                    : 'text-[#767F79]'
                }`}
              >
                提亮
              </button>
              <span className="text-[11px] text-[#5C645E] tabular-nums w-8 text-right">
                {Math.round(state.overlayOpacity * 100)}%
              </span>
            </div>
          </div>
          <input
            id="overlay-slider"
            type="range"
            min={0}
            max={0.72}
            step={0.02}
            value={state.overlayOpacity}
            onChange={(e) => onPatch({ overlayOpacity: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
      </div>
    </div>
  );
};
