import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CardState,
  FONT_PRESETS,
  SignatureData,
  SignatureMode,
  TEXT_COLOR_SWATCHES,
  TextAlignMode,
} from '../data/presets';

interface TextSignaturePanelProps {
  state: CardState;
  onPatch: (partial: Partial<CardState>) => void;
  onPatchSignature: (partial: Partial<SignatureData>) => void;
}

const SIG_MODES: { id: SignatureMode; label: string }[] = [
  { id: 'typed', label: '文字落款' },
  { id: 'image', label: '上傳簽名檔' },
];

export const TextSignaturePanel: React.FC<TextSignaturePanelProps> = ({
  state,
  onPatch,
  onPatchSignature,
}) => {
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const [sigError, setSigError] = useState<string | null>(null);

  const handleSigFile = (file: File | undefined) => {
    if (!file) return;
    setSigError(null);
    if (!file.type.startsWith('image/')) {
      setSigError('請上傳 PNG、JPG 或 WebP 格式的簽名圖片。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPatchSignature({
          mode: 'image',
          uploadedDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-7">
      {/* Personal Text Fields */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#151B18] mb-1">Step 3: 加上個人簽名</h2>
          <p className="text-xs text-[#646D67]">
            以下欄位皆可手動修改、替換詞組，或直接清空刪除賀詞（留白即不顯示）；也可回 Step 2 套用其他範本。
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-salutation" className="text-xs font-medium text-[#4A524C]">
            收件人稱謂
          </label>
          <input
            id="field-salutation"
            type="text"
            value={state.salutation}
            onChange={(e) => onPatch({ salutation: e.target.value })}
            placeholder="例如：親愛的小林、"
            className="w-full px-3 py-2 text-base sm:text-sm bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A] transition-colors"
          />
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="salutation-size-slider" className="text-[#4A524C]">
                收件人稱謂字體大小
              </label>
              <span className="text-[#767F79] tabular-nums">
                {Math.round((state.salutationSize ?? state.bodySize) * 100)}%
              </span>
            </div>
            <input
              id="salutation-size-slider"
              type="range"
              min={0.6}
              max={1.6}
              step={0.01}
              value={Math.min(1.6, Math.max(0.6, state.salutationSize ?? state.bodySize))}
              onChange={(e) => onPatch({ salutationSize: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-headline" className="text-xs font-medium text-[#4A524C]">
            卡片主標題
          </label>
          <input
            id="field-headline"
            type="text"
            value={state.headline}
            onChange={(e) => onPatch({ headline: e.target.value })}
            placeholder={
              state.cardMode === 'new-year-2027'
                ? '例如：新年快樂，萬事如意'
                : '例如：聖誕快樂，平安喜樂'
            }
            className="w-full px-3 py-2 text-base sm:text-sm bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A] transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-body" className="text-xs font-medium text-[#4A524C]">
            祝福內文
          </label>
          <textarea
            id="field-body"
            rows={4}
            value={state.body}
            onChange={(e) => onPatch({ body: e.target.value })}
            placeholder="寫下你想對收件人說的祝福..."
            className="w-full px-3 py-2 text-base sm:text-sm leading-relaxed bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A] transition-colors resize-y"
          />
        </div>
      </div>

      <hr className="border-[#E8EBE7]" />

      {/* Typography Controls */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-[#151B18]">字體與排版</h2>

        <div className="grid grid-cols-2 gap-2">
          {FONT_PRESETS.map((fp) => {
            const active = state.fontPreset === fp.id;
            return (
              <button
                key={fp.id}
                type="button"
                onClick={() => onPatch({ fontPreset: fp.id })}
                className={`px-3 py-2.5 text-left rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#8E1F2A] bg-[#8E1F2A]/[0.04]'
                    : 'border-[#E2E5E1] bg-white hover:border-[#9AA29C]'
                }`}
              >
                <div
                  className="text-base leading-tight text-[#151B18] mb-0.5"
                  style={{ fontFamily: fp.headlineFamily }}
                >
                  {fp.sample}
                </div>
                <div className="text-[11px] text-[#646D67]">{fp.label}</div>
              </button>
            );
          })}
        </div>

        {/* Alignment & Color Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F0F2EE] rounded-md">
            {(
              [
                { id: 'left', icon: AlignLeft, label: '靠左' },
                { id: 'center', icon: AlignCenter, label: '置中' },
                { id: 'right', icon: AlignRight, label: '靠右' },
              ] as { id: TextAlignMode; icon: typeof AlignLeft; label: string }[]
            ).map(({ id, icon: Icon, label }) => {
              const active = state.textAlign === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => onPatch({ textAlign: id })}
                  className={`p-2 rounded transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#151B18] shadow-xs'
                      : 'text-[#5C645E] hover:text-[#151B18]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {TEXT_COLOR_SWATCHES.map((swatch) => {
              const active = state.textColor.toLowerCase() === swatch.value.toLowerCase();
              return (
                <button
                  key={swatch.value}
                  type="button"
                  title={swatch.label}
                  aria-label={`文字顏色 ${swatch.label}`}
                  onClick={() =>
                    onPatch({
                      textColor: swatch.value,
                      signature: { ...state.signature, tintColor: swatch.value },
                    })
                  }
                  className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full border transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-[#8E1F2A] ring-offset-1' : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: swatch.value,
                    borderColor: swatch.value === '#FBF8F1' ? '#CFCBC2' : 'transparent',
                  }}
                />
              );
            })}
            <label
              title="自訂顏色"
              className="relative w-7 h-7 sm:w-6 sm:h-6 rounded-full overflow-hidden border border-[#CFD4CE] cursor-pointer ml-0.5 flex items-center justify-center bg-[conic-gradient(#c33,#e9b,#396,#36c,#c33)]"
            >
              <input
                type="color"
                value={state.textColor}
                onChange={(e) =>
                  onPatch({
                    textColor: e.target.value,
                    signature: { ...state.signature, tintColor: e.target.value },
                  })
                }
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                aria-label="自訂文字顏色"
              />
            </label>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#4A524C]">標題大小</span>
              <span className="text-[#767F79] tabular-nums">
                {Math.round(state.headlineSize * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.6}
              step={0.01}
              value={Math.min(1.6, Math.max(0.5, state.headlineSize))}
              onChange={(e) => onPatch({ headlineSize: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#4A524C]">內文大小</span>
              <span className="text-[#767F79] tabular-nums">
                {Math.round(state.bodySize * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.01}
              value={Math.min(1.5, Math.max(0.6, state.bodySize))}
              onChange={(e) => onPatch({ bodySize: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[#4A524C]">行距</span>
            <span className="text-[#767F79] tabular-nums">{state.lineHeight.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={1.35}
            max={2.2}
            step={0.05}
            value={state.lineHeight}
            onChange={(e) => onPatch({ lineHeight: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>

        {/* Readability Enhancements */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-[#4A524C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.textBackdrop}
              onChange={(e) => onPatch({ textBackdrop: e.target.checked })}
              className="accent-[#8E1F2A] w-3.5 h-3.5 rounded"
            />
            加入文字柔光底墊
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[#4A524C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.textShadow}
              onChange={(e) => onPatch({ textShadow: e.target.checked })}
              className="accent-[#8E1F2A] w-3.5 h-3.5 rounded"
            />
            文字柔和陰影
          </label>
        </div>

        {/* Date stamp */}
        <div className="pt-2 space-y-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A524C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.showDateStamp}
              onChange={(e) => onPatch({ showDateStamp: e.target.checked })}
              className="accent-[#8E1F2A] w-3.5 h-3.5 rounded"
            />
            顯示節日／日期印記（可自行編輯）
          </label>
          {state.showDateStamp && (
            <div className="space-y-1">
              <input
                type="text"
                value={state.dateStampText}
                onChange={(e) => onPatch({ dateStampText: e.target.value })}
                placeholder={state.cardMode === 'new-year-2027' ? 'January 2027' : 'December 2026'}
                className="w-full px-3 py-1.5 text-base sm:text-xs bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A]"
              />
              <p className="text-[11px] text-[#767F79]">
                此為節日紀念字樣（附深色半透明底墊），可改成任意日期或節日文字。
              </p>
            </div>
          )}
        </div>
      </div>

      <hr className="border-[#E8EBE7]" />

      {/* Online Signature Studio */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[#151B18]">個人化簽名檔</h2>
          <span className="text-[11px] text-[#767F79]">支援文字 / 圖檔</span>
        </div>

        <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F0F2EE] rounded-lg">
          {SIG_MODES.map((m) => {
            const active = state.signature.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onPatchSignature({ mode: m.id })}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#151B18] shadow-xs'
                    : 'text-[#5C645E] hover:text-[#151B18]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {state.signature.mode === 'typed' && (
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2 space-y-1">
              <label htmlFor="sig-name" className="text-xs text-[#5C645E]">
                署名
              </label>
              <input
                id="sig-name"
                type="text"
                value={state.signature.typedName}
                onChange={(e) => onPatchSignature({ typedName: e.target.value })}
                placeholder="你的名字"
                className="w-full px-3 py-2 text-base sm:text-sm bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sig-sub" className="text-xs text-[#5C645E]">
                落款詞
              </label>
              <input
                id="sig-sub"
                type="text"
                value={state.signature.typedSubtitle}
                onChange={(e) => onPatchSignature({ typedSubtitle: e.target.value })}
                placeholder="敬賀"
                className="w-full px-3 py-2 text-base sm:text-sm bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] focus:outline-none focus:border-[#8E1F2A]"
              />
            </div>
          </div>
        )}

        {state.signature.mode === 'image' && (
          <div className="space-y-3">
            <input
              ref={sigInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                handleSigFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {state.signature.uploadedDataUrl ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 p-3 bg-[#FAFBF9] border border-[#E2E5E1] rounded-md">
                  <img
                    src={state.signature.uploadedDataUrl}
                    alt="已上傳的簽名圖檔"
                    referrerPolicy="no-referrer"
                    className="h-12 max-w-[180px] object-contain"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => sigInputRef.current?.click()}
                      className="px-2.5 py-1 text-xs font-medium text-[#151B18] bg-white border border-[#D7DBD6] hover:border-[#151B18] rounded-md cursor-pointer"
                    >
                      更換
                    </button>
                    <button
                      type="button"
                      aria-label="移除簽名圖檔"
                      onClick={() => onPatchSignature({ uploadedDataUrl: '' })}
                      className="p-1.5 text-[#767F79] hover:text-[#8E1F2A] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4A524C]">自動去除白紙背景強度</span>
                    <span className="text-[#767F79] tabular-nums">
                      {state.signature.removeWhiteThreshold === 0
                        ? '關閉'
                        : state.signature.removeWhiteThreshold}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={250}
                    step={5}
                    value={state.signature.removeWhiteThreshold}
                    onChange={(e) =>
                      onPatchSignature({
                        removeWhiteThreshold: parseInt(e.target.value, 10),
                      })
                    }
                    className="studio-slider w-full"
                  />
                  <p className="text-[11px] text-[#767F79]">
                    若上傳的是白紙拍照簽名或印章，可向右微調以去除紙張底色。
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => sigInputRef.current?.click()}
                className="w-full py-5 px-4 rounded-md border border-dashed border-[#CFD4CE] bg-[#FAFBF9] hover:border-[#8E1F2A] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#5C645E]" />
                <span className="text-xs font-medium text-[#151B18]">
                  上傳手寫簽名或印章圖檔
                </span>
                <span className="text-[11px] text-[#767F79]">
                  建議使用透明 PNG 或白底簽名照
                </span>
              </button>
            )}

            {sigError && (
              <p className="text-xs text-[#8E1F2A]" role="alert">
                {sigError}
              </p>
            )}
          </div>
        )}

        {/* Signature Scale */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-[#4A524C]">簽名大小</span>
            <span className="text-[#767F79] tabular-nums">
              {Math.round(state.signature.scale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.7}
            step={0.01}
            value={Math.min(1.7, Math.max(0.5, state.signature.scale))}
            onChange={(e) =>
              onPatchSignature({ scale: parseFloat(e.target.value) })
            }
            className="studio-slider w-full"
          />
        </div>
      </div>
    </div>
  );
};
