import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import {
  CardState,
  CardTemplate,
  DEFAULT_TEMPLATES,
  FRAME_OPTIONS,
} from '../data/presets';

interface TemplatePanelProps {
  state: CardState;
  onSelectTemplate: (template: CardTemplate) => void;
  onUploadCustomImage: (dataUrl: string, fileName: string) => void;
  onClearCustomImage: () => void;
  onPatch: (partial: Partial<CardState>) => void;
  onGoToShare?: () => void;
}

const TemplateThumb: React.FC<{
  template: CardTemplate;
  active: boolean;
  onClick: () => void;
}> = ({ template, active, onClick }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const cropStyle: React.CSSProperties = template.cropInset
    ? {
        transform: `scale(${
          1 / Math.max(0.5, 1 - template.cropInset.left - template.cropInset.right)
        })`,
      }
    : {};

  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F2A] rounded-md cursor-pointer"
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

        {active && (
          <span
            aria-label="已選取"
            className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#8E1F2A] text-white flex items-center justify-center shadow-xs"
          >
            <Check className="w-3 h-3" strokeWidth={2.5} />
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span
          className={`text-xs font-medium truncate ${
            active ? 'text-[#8E1F2A]' : 'text-[#151B18]'
          }`}
        >
          {template.name}
        </span>
      </div>
      <div className="text-[11px] text-[#767F79] truncate">{template.styleTag}</div>
    </button>
  );
};

export const TemplatePanel: React.FC<TemplatePanelProps> = ({
  state,
  onSelectTemplate,
  onUploadCustomImage,
  onClearCustomImage,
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

  const officialTemplates = DEFAULT_TEMPLATES.filter((t) => t.group === 'official');
  const blankTemplates = officialTemplates.filter((t) => t.officialVariant !== 'chairman');
  const chairmanTemplates = officialTemplates.filter((t) => t.officialVariant === 'chairman');
  const curatedTemplates = DEFAULT_TEMPLATES.filter((t) => t.group !== 'official');

  return (
    <div className="space-y-7">
      {/* Official Default Backgrounds (User-supplied ARLITECH artworks) */}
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

        <div>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#4A524C]">無字版（可自由編輯）</span>
            <span className="text-[11px] text-[#8A928C] tabular-nums">
              {blankTemplates.length} 款
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {blankTemplates.map((tpl) => (
              <TemplateThumb
                key={tpl.id}
                template={tpl}
                active={!state.customImageUrl && state.templateId === tpl.id}
                onClick={() => onSelectTemplate(tpl)}
              />
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#ECEEEB]">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#4A524C]">
              董事長落詞版（可直接下載分享）
            </span>
            <span className="text-[11px] text-[#8A928C] tabular-nums">
              {chairmanTemplates.length} 款
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {chairmanTemplates.map((tpl) => (
              <TemplateThumb
                key={tpl.id}
                template={tpl}
                active={!state.customImageUrl && state.templateId === tpl.id}
                onClick={() => onSelectTemplate(tpl)}
              />
            ))}
          </div>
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
        )}

        {uploadError && (
          <p className="mt-2 text-xs text-[#8E1F2A]" role="alert">
            {uploadError}
          </p>
        )}
      </div>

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
            />
          ))}
        </div>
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
