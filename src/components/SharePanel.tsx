import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { ASPECT_RATIOS, CardState } from '../data/presets';

export type ExportFormat = 'png' | 'jpeg';

interface SharePanelProps {
  state: CardState;
  exporting: boolean;
  format: ExportFormat;
  onFormatChange: (format: ExportFormat) => void;
  isChairmanCard?: boolean;
  onGoToTemplate?: () => void;
  onDownload: (format: ExportFormat, scale: number) => Promise<void>;
  onCopyImage: () => Promise<boolean>;
  onNativeShare: (format: ExportFormat, scale: number) => Promise<'shared' | 'unsupported' | 'cancelled'>;
}

export const SharePanel: React.FC<SharePanelProps> = ({
  state,
  exporting,
  format,
  onFormatChange,
  isChairmanCard = false,
  onGoToTemplate,
  onDownload,
  onCopyImage,
  onNativeShare,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const scale = 1;
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const outW = spec.width;
  const outH = spec.height;

  const sigLine = `${state.signature.typedName || ''}${
    state.signature.typedSubtitle ? ` ${state.signature.typedSubtitle}` : ''
  }`.trim();
  const shareMessage = [
    state.headline?.trim(),
    state.salutation?.trim(),
    state.body?.trim(),
    sigLine ? `— ${sigLine}` : '',
  ]
    .filter(Boolean)
    .join('\n')
    .trim();

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const handleCopyText = async () => {
    if (!shareMessage) {
      showToast('目前卡片為落詞成品圖，無額外文字可複製，請直接分享或下載圖檔。');
      return;
    }
    try {
      await navigator.clipboard.writeText(shareMessage);
      showToast('已複製賀詞內容，可直接貼上至訊息視窗。');
    } catch {
      showToast('無法自動複製，請手動選取文字。');
    }
  };

  const handleCopyImg = async () => {
    const ok = await onCopyImage();
    showToast(
      ok
        ? '已複製賀卡圖檔！可直接在 LINE、WeChat 或 Email 中貼上圖片。'
        : '目前瀏覽器不支援直接複製圖片，請改用「下載賀卡」。'
    );
  };

  const shareImageViaApp = async (channelName: string, openMailtoAfter = false) => {
    const res = await onNativeShare(format, scale);
    if (res === 'shared' || res === 'cancelled') {
      if (res === 'shared') {
        showToast(`已夾帶賀卡圖檔開啟分享選單，請選擇 ${channelName} 傳送圖片。`);
      }
      return;
    }

    // Fallback: never share the APP URL — download the actual finished image file instead
    await onDownload(format, scale);
    const copied = await onCopyImage();

    if (openMailtoAfter) {
      const subject = encodeURIComponent(state.headline || '聖誕快樂');
      const anchor = document.createElement('a');
      anchor.href = `mailto:?subject=${subject}`;
      anchor.click();
      showToast(
        copied
          ? '已下載並複製賀卡圖檔，請在 Email 內貼上或夾帶剛下載的圖片寄出。'
          : '已下載賀卡圖檔，請在 Email 內夾帶剛下載的圖片寄出。'
      );
      return;
    }

    showToast(
      copied
        ? `已下載並複製賀卡圖檔，請開啟 ${channelName} 直接傳送圖片。`
        : `已下載賀卡圖檔，請開啟 ${channelName} 直接傳送圖片。`
    );
  };

  const handleNative = async () => {
    const res = await onNativeShare(format, scale);
    if (res === 'shared') {
      showToast('已夾帶賀卡圖檔開啟系統分享選單。');
    } else if (res === 'unsupported') {
      await onDownload(format, scale);
      showToast('此裝置不支援直接夾帶圖檔，已為你下載賀卡圖片檔。');
    }
  };

  const snsLinks = [
    {
      name: 'LINE',
      note: '分享完成的賀卡圖檔（非網頁連結）',
      actionLabel: '傳送圖檔',
      action: () => shareImageViaApp('LINE'),
    },
    {
      name: 'WeChat 微信',
      note: '分享完成的賀卡圖檔（非網頁連結）',
      actionLabel: '傳送圖檔',
      action: () => shareImageViaApp('WeChat 微信'),
    },
    {
      name: 'Email',
      note: '夾帶或下載賀卡圖檔後以信件寄出',
      actionLabel: '傳送圖檔',
      action: () => shareImageViaApp('Email', true),
    },
  ];

  return (
    <div className="space-y-7">
      {/* Download Configuration */}
      <div className="space-y-4">
        {isChairmanCard && (
          <div className="p-3 rounded-md border border-[#1B3B2F]/20 bg-[#1B3B2F]/6 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#1B3B2F] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-[#151B18]">
                {state.cardMode === 'new-year-2027'
                  ? '2027 新年董事長落詞版已就緒'
                  : '董事長落詞版已就緒'}
              </p>
              <p className="text-[11px] leading-relaxed text-[#4A524C]">
                卡片已內嵌完整賀詞與落款，可直接下載或分享圖檔至 LINE、WeChat、Email。
              </p>
              {onGoToTemplate && (
                <button
                  type="button"
                  onClick={onGoToTemplate}
                  className="text-[11px] font-medium text-[#8E1F2A] hover:underline underline-offset-2 cursor-pointer"
                >
                  切換其他底稿
                </button>
              )}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-sm font-semibold text-[#151B18] mb-1">Step 4: 下載與分享</h2>
          <p className="text-xs text-[#646D67]">
            輸出尺寸：<span className="tabular-nums font-medium text-[#151B18]">{outW} × {outH} px</span>
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-[#5C645E]">檔案格式</span>
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F0F2EE] rounded-md">
            <button
              type="button"
              onClick={() => onFormatChange('jpeg')}
              className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                format === 'jpeg'
                  ? 'bg-white text-[#151B18] shadow-xs'
                  : 'text-[#5C645E] hover:text-[#151B18]'
              }`}
            >
              JPG 輕量
            </button>
            <button
              type="button"
              onClick={() => onFormatChange('png')}
              className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                format === 'png'
                  ? 'bg-white text-[#151B18] shadow-xs'
                  : 'text-[#5C645E] hover:text-[#151B18]'
              }`}
            >
              PNG 高畫質
            </button>
          </div>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={() => onDownload(format, scale)}
          className="w-full py-3 px-4 bg-[#8E1F2A] hover:bg-[#741822] disabled:opacity-60 text-white text-sm font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>
            {exporting
              ? '正在產生賀卡...'
              : `下載 ${format === 'jpeg' ? 'JPG' : 'PNG'} 賀卡`}
          </span>
        </button>

        <div className={`grid gap-2.5 ${shareMessage ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            disabled={exporting}
            onClick={handleCopyImg}
            className="py-2 px-3 bg-white border border-[#DCE0DA] hover:border-[#151B18] text-xs font-medium text-[#151B18] rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>複製賀卡圖片</span>
          </button>
          {shareMessage && (
            <button
              type="button"
              onClick={handleCopyText}
              className="py-2 px-3 bg-white border border-[#DCE0DA] hover:border-[#151B18] text-xs font-medium text-[#151B18] rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>複製賀詞文字</span>
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-start gap-2 py-2.5 px-3 bg-[#1B3B2F]/8 border border-[#1B3B2F]/20 rounded-md text-xs text-[#1B3B2F]"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      <hr className="border-[#E8EBE7]" />

      {/* SNS Sharing (Image File Only) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#151B18] mb-1">透過 SNS APP 分享圖檔</h2>
          <p className="text-xs text-[#646D67]">
            所有分享管道僅傳送完成的賀卡圖片檔，不會附上此工具的網頁連結。
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleNative}
          className="w-full py-2.5 px-4 bg-[#151B18] hover:bg-[#26302B] disabled:opacity-60 text-white text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>系統分享（直接夾帶賀卡圖檔）</span>
        </button>

        <div className="divide-y divide-[#ECEFE9] border-t border-b border-[#ECEFE9]">
          {snsLinks.map((sns) => (
            <button
              key={sns.name}
              type="button"
              disabled={exporting}
              onClick={sns.action}
              className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F8F9F7] disabled:opacity-60 transition-colors px-1 cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-[#151B18] flex items-center gap-1.5">
                  {sns.name === 'Email' && <Mail className="w-3.5 h-3.5 text-[#5C645E]" />}
                  {sns.name === 'WeChat 微信' && (
                    <MessageCircle className="w-3.5 h-3.5 text-[#1B3B2F]" />
                  )}
                  <span>{sns.name}</span>
                </div>
                <div className="text-[11px] text-[#767F79] mt-0.5">{sns.note}</div>
              </div>
              <span className="text-xs text-[#8E1F2A] font-medium shrink-0">
                {sns.actionLabel}
              </span>
            </button>
          ))}
        </div>

        <p className="text-[11px] leading-relaxed text-[#767F79]">
          小提醒：手機瀏覽器會直接夾帶圖片檔開啟分享選單；若在電腦瀏覽器上點選，系統會自動下載並複製賀卡圖檔，讓你直接貼上或夾帶傳送。
        </p>
      </div>
    </div>
  );
};
