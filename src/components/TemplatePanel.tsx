import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CardMode,
  CardState,
  CardTemplate,
  FRAME_OPTIONS,
} from '../data/presets';

interface TemplatePanelProps {
  state: CardState;
  templates: CardTemplate[];
  hiddenDefaultCount: number;
  onModeChange: (mode: CardMode) => void;
  onSelectTemplate: (template: CardTemplate) => void;
  onUploadCustomImage: (dataUrl: string, fileName: string) => void;
  onClearCustomImage: () => void;
  onOpenUploadDefault: (init?: {
    initialImageUrl?: string | null;
    initialFileName?: string | null;
  }) => void;
  onDeleteTemplate: (id: string) => void;
  onRestoreDefaults: () => void;
  onPatch: (partial: Partial<CardState>) => void;
  onGoToShare?: () => void;
}

const TemplateThumb: React.FC<{
  template: CardTemplate;
  active: boolean;
  onClick: () => void;
  onDelete?: () => void;
}> = ({ template, active, onClick, onDelete }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const cropStyle: React.CSSProperties = template.cropInset
    ? {
        transform: `scale(${
          1 / Math.max(0.5, 1 - template.cropInset.left - template.cropInset.right)
        })`,
      }
    : {};

  return (
    <div className="group relative min-w-0">
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer"
      >
        <div
          className={`relative ${
            template.group === 'official' ? 'aspect-square' : 'aspect-[4/3]'
          } w-full overflow-hidden rounded-md border transition-colors ${
            active
              ? 'border-[#8E1F2A] ring-2 ring-[#8E1F2A]/20'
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

          {active && (
            <span
              aria-label="已選取"
              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8E1F2A] text-white flex items-center justify-center shadow-xs"
            >
              <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
            </span>
          )}
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-1">
          <span
            className={`text-[11px] leading-tight font-medium truncate ${
              active ? 'text-[#8E1F2A]' : 'text-[#151B18]'
            }`}
          >
            {template.name}
          </span>
        </div>
        <div className="text-[10px] leading-tight text-[#767F79] truncate">
          {template.id.startsWith('custom_tpl_') ? '自訂預設' : template.styleTag}
        </div>
      </button>

      {onDelete && (
        <button
          type="button"
          aria-label={`移除底稿 ${template.name}`}
          title="移除此預設底稿"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute top-1 left-1 w-5 h-5 rounded-full bg-[#151B18]/75 hover:bg-[#8E1F2A] text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="w-3 h-3" strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
};

export const TemplatePanel: React.FC<TemplatePanelProps> = ({
  state,
  templates,
  hiddenDefaultCount,
  onModeChange,
  onSelectTemplate,
  onUploadCustomImage,
  onClearCustomImage,
  onOpenUploadDefault,
  onDeleteTemplate,
  onRestoreDefaults,
  onPatch,
  onGoToShare,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('請選擇 JPG、PNG 或 WebP 格式的圖片檔案。');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('圖片檔案過大，請選擇 15MB 以內的檔案。');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomImage(reader.result, file.name);
      }
    };
    reader.onerror = () => {
      setUploadError('圖片讀取失敗，請重新嘗試。');
    };
    reader.readAsDataURL(file);
  };

  const activeMode: CardMode = state.cardMode || 'christmas';
  const officialTemplates = templates.filter(
    (t) => t.group === 'official' && (t.mode || 'christmas') === activeMode
  );
  const blankTemplates = officialTemplates.filter((t) => t.officialVariant !== 'chairman');
  const chairmanTemplates = officialTemplates.filter((t) => t.officialVariant === 'chairman');
  const curatedTemplates =
    activeMode === 'christmas' ? templates.filter((t) => t.group !== 'official') : [];

  const chairmanSectionRef = useRef<HTMLDivElement | null>(null);
  const blankSectionRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="space-y-5">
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

      {/* Official Default Backgrounds */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-[#151B18] whitespace-nowrap">
              Step 1: 選底稿
            </h2>
            <span className="text-[11px] text-[#767F79] tabular-nums whitespace-nowrap">
              {officialTemplates.length} 款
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
                <span>前往 Step 4</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Quick section summary / jump controls so all blank & chairman counts are clear */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              blankSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }
            className="px-2 py-1 text-[11px] font-medium text-[#4A524C] hover:text-[#151B18] bg-[#F4F5F2] hover:bg-[#E7EAE5] rounded transition-colors tabular-nums cursor-pointer"
          >
            無字版 {blankTemplates.length} 款
          </button>
          <button
            type="button"
            onClick={() =>
              chairmanSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="px-2 py-1 text-[11px] font-medium text-[#8E1F2A] bg-[#8E1F2A]/6 hover:bg-[#8E1F2A]/12 rounded transition-colors tabular-nums cursor-pointer"
          >
            董事長落詞版 {chairmanTemplates.length} 款
          </button>
        </div>

        <div ref={blankSectionRef}>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#4A524C]">無字版（可自由編輯）</span>
            <span className="text-[11px] text-[#8A928C] tabular-nums">
              {blankTemplates.length} 款
            </span>
          </div>
          {blankTemplates.length === 0 ? (
            <div className="py-5 px-3 rounded-md border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
              <p className="text-xs text-[#767F79]">
                尚無無字版底稿，請點下方上傳或恢復內建預設
              </p>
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
              {blankTemplates.map((tpl) => (
                <TemplateThumb
                  key={tpl.id}
                  template={tpl}
                  active={!state.customImageUrl && state.templateId === tpl.id}
                  onClick={() => onSelectTemplate(tpl)}
                  onDelete={() => onDeleteTemplate(tpl.id)}
                />
              ))}
            </div>
          )}
        </div>

        <div ref={chairmanSectionRef} className="pt-3 border-t border-[#ECEEEB] scroll-mt-3">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#4A524C]">
              董事長落詞版（直達 Step 4 下載分享）
            </span>
            <span className="text-[11px] text-[#8A928C] tabular-nums">
              {chairmanTemplates.length} 款
            </span>
          </div>
          {chairmanTemplates.length === 0 ? (
            <div className="py-5 px-3 rounded-md border border-dashed border-[#D6DBD5] bg-[#FAFBF9] text-center space-y-2">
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
              {chairmanTemplates.map((tpl) => (
                <TemplateThumb
                  key={tpl.id}
                  template={tpl}
                  active={!state.customImageUrl && state.templateId === tpl.id}
                  onClick={() => onSelectTemplate(tpl)}
                  onDelete={() => onDeleteTemplate(tpl.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hairline divider */}
      <hr className="border-[#E8EBE7]" />

      {/* Custom Upload Section */}
      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#151B18]">自行上傳底稿</h2>
          <span className="text-[11px] text-[#767F79]">支援 JPG / PNG / WebP</span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {state.customImageUrl ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-2.5 bg-[#F6F7F5] border border-[#E2E5E1] rounded-md">
              <img
                src={state.customImageUrl}
                alt="自訂上傳底稿"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-[4px] object-cover border border-[#E2E5E1] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#151B18] truncate">
                  {state.customImageName || '已上傳的圖片'}
                </div>
                <div className="text-[11px] text-[#767F79] mt-0.5">
                  目前使用自訂圖片作為底稿
                </div>
              </div>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="px-2.5 py-1 text-xs font-medium text-[#151B18] bg-white border border-[#D7DBD6] hover:border-[#151B18] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                更換
              </button>
              <button
                type="button"
                onClick={onClearCustomImage}
                aria-label="移除自訂底稿"
                className="p-1.5 text-[#767F79] hover:text-[#8E1F2A] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenUploadDefault({
                  initialImageUrl: state.customImageUrl,
                  initialFileName: state.customImageName,
                })
              }
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#8E1F2A] bg-[#8E1F2A]/6 hover:bg-[#8E1F2A]/12 border border-[#8E1F2A]/25 rounded-md transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>將這張圖片設為預設底稿</span>
            </button>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#4A524C]">圖片顯示模式</span>
              <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F0F2EE] rounded-md">
                <button
                  type="button"
                  onClick={() => onPatch({ customImageFit: 'cover' })}
                  className={`px-3 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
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
                  className={`px-3 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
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
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDraggingFile(true);
              }}
              onDragLeave={() => setDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDraggingFile(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`w-full py-5 px-4 rounded-md border border-dashed flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                draggingFile
                  ? 'border-[#8E1F2A] bg-[#8E1F2A]/5'
                  : 'border-[#CFD4CE] bg-[#FAFBF9] hover:border-[#8E1F2A] hover:bg-[#F5F6F3]'
              }`}
            >
              {draggingFile ? (
                <ImageIcon className="w-5 h-5 text-[#8E1F2A]" />
              ) : (
                <Upload className="w-5 h-5 text-[#5C645E]" />
              )}
              <span className="text-xs font-medium text-[#151B18]">
                點擊上傳照片，或拖曳圖片至此處
              </span>
              <span className="text-[11px] text-[#767F79]">
                照片僅於本機瀏覽器處理，不會上傳至伺服器
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenUploadDefault()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#151B18] bg-white border border-[#D7DBD6] hover:border-[#8E1F2A] hover:text-[#8E1F2A] rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>上傳範本卡片並設為預設底稿</span>
            </button>
          </div>
        )}

        {uploadError && (
          <p className="mt-2 text-xs text-[#8E1F2A]" role="alert">
            {uploadError}
          </p>
        )}
      </div>

      {curatedTemplates.length > 0 && (
        <>
          {/* Hairline divider */}
          <hr className="border-[#E8EBE7]" />

          {/* Additional Curated Templates */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#151B18]">更多精選底稿</h2>
              <span className="text-[11px] text-[#767F79] tabular-nums">
                共 {curatedTemplates.length} 款
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-3.5 gap-y-4">
              {curatedTemplates.map((tpl) => (
                <TemplateThumb
                  key={tpl.id}
                  template={tpl}
                  active={!state.customImageUrl && state.templateId === tpl.id}
                  onClick={() => onSelectTemplate(tpl)}
                  onDelete={() => onDeleteTemplate(tpl.id)}
                />
              ))}
            </div>
          </div>
        </>
      )}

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
