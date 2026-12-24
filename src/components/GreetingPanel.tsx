import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Search } from 'lucide-react';
import {
  CardState,
  GREETING_CATEGORIES,
  GREETING_PRESETS,
  GreetingCategory,
  GreetingPreset,
} from '../data/presets';

interface GreetingPanelProps {
  state: CardState;
  onApplyPreset: (preset: GreetingPreset) => void;
  onApplyPartial: (partial: Partial<CardState>) => void;
  onGoToShare?: () => void;
}

export const GreetingPanel: React.FC<GreetingPanelProps> = ({
  state,
  onApplyPreset,
  onApplyPartial,
  onGoToShare,
}) => {
  const [category, setCategory] = useState<GreetingCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GREETING_PRESETS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.salutation.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <h2 className="text-sm font-semibold text-[#151B18]">Step 2: 沒靈感時</h2>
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
        <p className="text-xs text-[#646D67]">
          點選任一賀詞立即套用至卡片；完成賀詞後可直接前往 Step 4，或至 Step 3 加上個人簽名。
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8C938E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋關鍵字，例如：平安、合作、新年..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAFBF9] border border-[#E2E5E1] rounded-md text-[#151B18] placeholder:text-[#9AA29C] focus:outline-none focus:border-[#8E1F2A] transition-colors"
        />
      </div>

      {/* Category Filter Segmented Controls */}
      <div
        className="flex items-center gap-1 overflow-x-auto studio-scroll pb-0.5"
        role="tablist"
        aria-label="賀詞分類"
      >
        {GREETING_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#151B18] text-white'
                  : 'bg-[#F0F2EE] text-[#4A524C] hover:bg-[#E2E5E1] hover:text-[#151B18]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Greeting List */}
      <div className="divide-y divide-[#E8EBE7] border-t border-b border-[#E8EBE7]">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#767F79]">
            找不到符合「{query}」的賀詞，試試其他關鍵字或自行輸入文字。
          </div>
        ) : (
          filtered.map((item) => {
            const isSelected =
              state.headline.trim() === item.title.trim() &&
              state.body.trim() === item.body.trim();

            return (
              <div
                key={item.id}
                className={`py-4 transition-colors ${
                  isSelected ? 'bg-[#8E1F2A]/[0.03] -mx-5 px-5' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="text-[11px] text-[#767F79]">{item.categoryLabel}</span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8E1F2A]">
                      <Check className="w-3 h-3" />
                      套用中
                    </span>
                  )}
                </div>

                <h3
                  className="text-[15px] font-semibold text-[#151B18] mb-1"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {item.title}
                </h3>

                <p className="text-xs leading-relaxed text-[#4E5650] whitespace-pre-line mb-3">
                  {item.salutation} {item.body}
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onApplyPreset(item)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#8E1F2A] text-white'
                        : 'bg-[#151B18] text-white hover:bg-[#8E1F2A]'
                    }`}
                  >
                    套用整組賀詞
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPartial({ headline: item.title })}
                    className="text-xs text-[#5C645E] hover:text-[#151B18] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    僅套用標題
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyPartial({
                        salutation: item.salutation,
                        body: item.body,
                      })
                    }
                    className="text-xs text-[#5C645E] hover:text-[#151B18] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    僅套用內文
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
