import React from 'react';
import { formatCurrency } from '../../utils/format';

export const HorizontalBarBreakdown: React.FC<{
  items: { id: string; label: string; value: number; color: string; sublabel?: string }[];
  onSelect?: (id: string) => void;
}> = ({ items, onSelect }) => {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = item.value > 0 ? Math.max(4, Math.round((item.value / max) * 100)) : 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={onSelect ? () => onSelect(item.id) : undefined}
            className={`group block w-full text-left ${onSelect ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-[#0F172A] group-hover:text-[#2563EB]">
                {item.label}
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {formatCurrency(item.value, 'INR', true)}
                {item.sublabel && (
                  <span className="ml-1.5 font-normal text-[#64748B]">({item.sublabel})</span>
                )}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};
