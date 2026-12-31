import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Plus, Upload, X } from 'lucide-react';
import { AspectRatioId, CardMode } from '../data/presets';
import {
  processTemplateImageDataUrl,
  processTemplateImageFile,
  StoredCustomTemplate,
} from '../utils/customTemplateStorage';

interface DraftTemplateItem {
  key: string;
  dataUrl: string;
  name: string;
  originalFileName: string;
  ratio: AspectRatioId;
  isDark: boolean;
}

interface UploadDefaultModalProps {
  open: boolean;
  defaultMode: CardMode;
  /** Optional preloaded image (e.g., saving a one-time image into 我的上傳) */
  initialImageUrl?: string | null;
  initialFileName?: string | null;
  onClose: () => void;
  onSave: (templates: StoredCustomTemplate[]) => boolean;
  onUseOnce: (dataUrl: string, fileName: string, ratio: AspectRatioId, isDark: boolean) => void;
}

function makeDraftKey(index = 0): string {
  return `draft_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

export const UploadDefaultModal: React.FC<UploadDefaultModalProps> = ({
  open,
  defaultMode,
  initialImageUrl,
  initialFileName,
  onClose,
  onSave,
  onUseOnce,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processingText, setProcessingText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [items, setItems] = useState<DraftTemplateItem[]>([]);
  const [mode, setMode] = useState<CardMode>(defaultMode);
  const [variant, setVariant] = useState<'blank' | 'chairman'>('blank');
  const [useOnceOnly, setUseOnceOnly] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setMode(defaultMode);
    setVariant('blank');
    setUseOnceOnly(false);
    setDragging(false);

    if (initialImageUrl) {
      setProcessingText('正在最佳化圖片...');
      processTemplateImageDataUrl(initialImageUrl, initialFileName || '自訂底稿')
        .then((res) => {
          setItems([
            {
              key: makeDraftKey(0),
              dataUrl: res.dataUrl,
              name: res.suggestedName,
              originalFileName: res.originalFileName,
              ratio: res.ratio,
              isDark: res.isDark,
            },
          ]);
        })
        .catch(() => {
          setError('無法讀取目前的圖片，請重新上傳圖檔。');
        })
        .finally(() => setProcessingText(null));
    } else {
      setItems([]);
      setProcessingText(null);
    }
  }, [open, defaultMode, initialImageUrl, initialFileName]);

  if (!open) return null;

  const isProcessing = Boolean(processingText);
  const modeLabel = mode === 'new-year-2027' ? '2027 新年卡' : '聖誕卡';

  const handleFiles = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setError(null);

    const added: DraftTemplateItem[] = [];
    const failedMessages: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProcessingText(
        files.length > 1
          ? `正在最佳化圖片 (${i + 1} / ${files.length})...`
          : '正在最佳化圖片...'
      );
      try {
        const res = await processTemplateImageFile(file);
        added.push({
          key: makeDraftKey(i),
          dataUrl: res.dataUrl,
          name: res.suggestedName,
          originalFileName: res.originalFileName,
          ratio: res.ratio,
          isDark: res.isDark,
        });
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : '格式不支援或讀取失敗';
        failedMessages.push(`${file.name}：${msg}`);
      }
    }

    setProcessingText(null);

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }
    if (failedMessages.length > 0) {
      setError(
        failedMessages.length === 1
          ? failedMessages[0]
          : `已略過 ${failedMessages.length} 張無法處理的圖片（${failedMessages[0]}）`
      );
    }
  };

  const handleUpdateItem = (
    key: string,
    partial: Partial<Pick<DraftTemplateItem, 'name' | 'ratio'>>
  ) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...partial } : it)));
  };

  const handleRemoveItem = (key: string) => {
    setItems((prev) => prev.filter((it) => it.key !== key));
    setError(null);
  };

  const handleApplyRatioAll = (nextRatio: AspectRatioId) => {
    setItems((prev) => prev.map((it) => ({ ...it, ratio: nextRatio })));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError('請先上傳至少一張底稿圖片。');
      return;
    }

    if (useOnceOnly) {
      const first = items[0];
      onUseOnce(first.dataUrl, first.name.trim() || first.originalFileName, first.ratio, first.isDark);
      onClose();
      return;
    }

    const baseTs = Date.now();
    const templates: StoredCustomTemplate[] = items.map((it, idx) => ({
      id: `custom_tpl_${baseTs}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: it.name.trim().slice(0, 24) || it.originalFileName.replace(/\.[^.]+$/, '').slice(0, 24) || `自訂底稿 ${idx + 1}`,
      originalFileName: it.originalFileName,
      mode,
      officialVariant: variant,
      recommendedRatio: it.ratio,
      imageUrl: it.dataUrl,
      isDark: it.isDark,
      createdAt: baseTs + (items.length - 1 - idx),
    }));

    const ok = onSave(templates);
    if (!ok) {
      setError(
        items.length > 1
          ? '瀏覽器儲存空間不足，請減少此次上傳張數，或移除部分舊的「我的上傳」底稿後再試。'
          : '瀏覽器儲存空間不足，請移除部分舊的「我的上傳」底稿後再試。'
      );
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#151B18]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-default-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-lg border border-[#E2E5E1] shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8EBE7] shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3 id="upload-default-title" className="text-sm font-semibold text-[#151B18]">
              上傳我的底稿
            </h3>
            {items.length > 0 && (
              <span className="text-[11px] text-[#767F79] tabular-nums whitespace-nowrap">
                已選 {items.length} 張
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#646D67] hover:text-[#151B18] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto studio-scroll">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Dropzone / Batch Queue */}
          {items.length === 0 ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`w-full py-8 px-4 rounded-md border border-dashed flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                dragging
                  ? 'border-[#8E1F2A] bg-[#8E1F2A]/5'
                  : 'border-[#CFD4CE] bg-[#FAFBF9] hover:border-[#8E1F2A]'
              }`}
            >
              {dragging ? (
                <ImageIcon className="w-5 h-5 text-[#8E1F2A]" />
              ) : (
                <Upload className="w-5 h-5 text-[#5C645E]" />
              )}
              <span className="text-xs font-medium text-[#151B18]">
                {processingText || '點擊選擇一張或多張圖片，或拖曳至此處'}
              </span>
              <span className="text-[11px] text-[#767F79]">
                支援批次上傳 JPG / PNG / WebP · 預設套用並存入「我的上傳」
              </span>
            </button>
          ) : (
            <div
              className={`space-y-2.5 rounded-md transition-colors ${
                dragging ? 'ring-2 ring-[#8E1F2A]/35 bg-[#8E1F2A]/3 p-2 -m-2' : ''
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget === e.target) setDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#4A524C]">
                    待處理圖片（{items.length}）
                  </span>
                  {items.length > 1 && !useOnceOnly && (
                    <div className="inline-flex items-center gap-1 text-[11px] text-[#767F79]">
                      <span>全部設為：</span>
                      <button
                        type="button"
                        onClick={() => handleApplyRatioAll('1:1')}
                        className="px-1.5 py-0.5 bg-[#F0F2EE] hover:bg-[#E2E5E1] text-[#4A524C] rounded transition-colors cursor-pointer"
                      >
                        1:1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyRatioAll('3:4')}
                        className="px-1.5 py-0.5 bg-[#F0F2EE] hover:bg-[#E2E5E1] text-[#4A524C] rounded transition-colors cursor-pointer"
                      >
                        3:4
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#151B18] bg-white border border-[#D4D8D2] hover:border-[#8E1F2A] hover:text-[#8E1F2A] disabled:opacity-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{processingText ? '處理中...' : '再加入圖片'}</span>
                </button>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto studio-scroll pr-0.5">
                {items.map((it, idx) => (
                  <div
                    key={it.key}
                    className={`flex items-center gap-3 p-2.5 border rounded-md ${
                      useOnceOnly && idx > 0
                        ? 'bg-[#F4F5F2]/60 border-[#E8EBE7] opacity-55'
                        : 'bg-[#FAFBF9] border-[#E2E5E1]'
                    }`}
                  >
                    <div
                      className="w-12 shrink-0 rounded-[4px] overflow-hidden border border-[#DCE0DA] bg-[#ECEDE9]"
                      style={{ aspectRatio: it.ratio === '3:4' ? '3 / 4' : '1 / 1' }}
                    >
                      <img
                        src={it.dataUrl}
                        alt={it.name || '底稿預覽'}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <input
                        type="text"
                        maxLength={24}
                        value={it.name}
                        onChange={(e) => handleUpdateItem(it.key, { name: e.target.value })}
                        placeholder="底稿名稱（預設原檔名）"
                        aria-label="底稿名稱"
                        className="w-full px-2.5 py-1 text-base sm:text-xs bg-white border border-[#E2E5E1] rounded text-[#151B18] focus:outline-none focus:border-[#8E1F2A]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#767F79] truncate">
                          {useOnceOnly && idx > 0
                            ? '僅套用第 1 張'
                            : it.isDark
                            ? '深色底（配淺金字）'
                            : '淺色底（配深墨字）'}
                        </span>
                        <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#EFF1ED] rounded shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUpdateItem(it.key, { ratio: '1:1' })}
                            className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors cursor-pointer ${
                              it.ratio === '1:1'
                                ? 'bg-white text-[#151B18] shadow-xs'
                                : 'text-[#5C645E] hover:text-[#151B18]'
                            }`}
                          >
                            1:1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateItem(it.key, { ratio: '3:4' })}
                            className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors cursor-pointer ${
                              it.ratio === '3:4'
                                ? 'bg-white text-[#151B18] shadow-xs'
                                : 'text-[#5C645E] hover:text-[#151B18]'
                            }`}
                          >
                            3:4
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(it.key)}
                      aria-label={`移除 ${it.name}`}
                      title="移除此張"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8A928C] hover:text-[#8E1F2A] rounded shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {processingText && (
                <p className="text-[11px] text-[#5C645E]">{processingText}</p>
              )}
            </div>
          )}

          {/* Save-to-list toggle (default: save AND apply) */}
          <label className="flex items-start gap-2.5 p-3 rounded-md bg-[#F6F7F5] border border-[#E2E5E1] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useOnceOnly}
              onChange={(e) => setUseOnceOnly(e.target.checked)}
              className="mt-0.5 accent-[#8E1F2A] w-4 h-4 rounded shrink-0"
            />
            <span className="text-xs leading-relaxed text-[#4A524C]">
              <span className="font-medium text-[#151B18]">只用這一次，不存入清單</span>
              <span className="block text-[11px] text-[#767F79] mt-0.5">
                {useOnceOnly
                  ? '僅套用目前賀卡背景（第 1 張），不會加入「我的上傳」清單。'
                  : `取消勾選時，會同時設為目前底稿並置頂存入「我的上傳」（${modeLabel}）。`}
              </span>
            </span>
          </label>

          {/* Shared Batch Mode & Variant Selection (only when saving to list) */}
          {!useOnceOnly && (
            <>
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#4A524C]">
                  存入哪個模式{items.length > 1 ? '（套用至全部圖片）' : ''}
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F0F2EE] rounded-md">
                  <button
                    type="button"
                    onClick={() => setMode('christmas')}
                    className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      mode === 'christmas'
                        ? 'bg-white text-[#151B18] shadow-xs'
                        : 'text-[#5C645E] hover:text-[#151B18]'
                    }`}
                  >
                    🎄 聖誕卡
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('new-year-2027')}
                    className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      mode === 'new-year-2027'
                        ? 'bg-[#8E1F2A] text-white shadow-xs'
                        : 'text-[#5C645E] hover:text-[#151B18]'
                    }`}
                  >
                    🧧 2027 新年卡
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#4A524C]">
                  底稿類型{items.length > 1 ? '（套用至全部圖片）' : ''}
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F0F2EE] rounded-md">
                  <button
                    type="button"
                    onClick={() => setVariant('blank')}
                    className={`py-2 px-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      variant === 'blank'
                        ? 'bg-white text-[#151B18] shadow-xs'
                        : 'text-[#5C645E] hover:text-[#151B18]'
                    }`}
                  >
                    無字版（自由編輯）
                  </button>
                  <button
                    type="button"
                    onClick={() => setVariant('chairman')}
                    className={`py-2 px-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      variant === 'chairman'
                        ? 'bg-white text-[#151B18] shadow-xs'
                        : 'text-[#5C645E] hover:text-[#151B18]'
                    }`}
                  >
                    落詞版（直達 Step 4）
                  </button>
                </div>
                <p className="text-[11px] text-[#767F79]">
                  {variant === 'chairman'
                    ? '適合已印好祝福文字與署名的成品圖，點選後會自動前往 Step 4 下載分享。'
                    : '套用後可繼續在 Step 2／3 編輯賀詞、署名與字體樣式。'}
                </p>
              </div>
            </>
          )}

          <p className="text-[11px] text-[#767F79] leading-relaxed">
            提醒：「我的上傳」僅保存在此瀏覽器本機空間，清除快取或更換裝置會遺失，建議自行保留原圖備份。
          </p>

          {error && (
            <p className="text-xs text-[#8E1F2A]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECEEEB]">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-3.5 py-2 text-xs font-medium text-[#4A524C] hover:text-[#151B18] disabled:opacity-50 bg-[#F4F5F2] rounded-md cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isProcessing || items.length === 0}
              className="px-4 py-2 text-xs font-medium text-white bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {useOnceOnly
                ? '套用這一次'
                : items.length > 1
                ? `套用並存入 ${items.length} 張（${modeLabel}）`
                : `套用並存入「我的上傳」（${modeLabel}）`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
