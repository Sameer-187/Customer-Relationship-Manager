import React, { useEffect, useState } from 'react';
import { formatCurrency } from '../../utils/format';

export const HorizontalBarBreakdown: React.FC<{
  items: {
    id: string;
    label: string;
    value: number;
    color: string;
    sublabel?: string;
    formattedValue?: string;
    percent?: number;
  }[];
  onSelect?: (id: string) => void;
}> = ({ items, onSelect }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const pct =
          item.percent !== undefined
            ? item.percent
            : item.value > 0
              ? Math.max(5, Math.round((item.value / max) * 100))
              : 0;
        const Tag = onSelect ? 'button' : 'div';
        return (
          <Tag
            key={item.id}
            type={onSelect ? 'button' : undefined}
            onClick={onSelect ? () => onSelect(item.id) : undefined}
            className={`group block w-full text-left ${onSelect ? 'cursor-pointer' : ''}`}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
              <span
                className={`font-medium text-[#1B263B] ${
                  onSelect ? 'group-hover:text-[#415A77] group-hover:underline' : ''
                }`}
              >
                {item.label}
              </span>
              <span className="font-semibold text-[#0D1B2A] tabular-nums">
                {item.formattedValue ?? formatCurrency(item.value, 'INR', true)}
                {item.sublabel && (
                  <span className="ml-1.5 font-normal text-[#415A77]">({item.sublabel})</span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDE6D3] ring-1 ring-[#D4C4A8]">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out motion-reduce:transition-none"
                style={{
                  width: mounted ? `${pct}%` : '0%',
                  backgroundColor: item.color,
                }}
              />
            </div>
          </Tag>
        );
      })}
    </div>
  );
};

export const VerticalBarChart: React.FC<{
  bars: {
    id: string;
    label: string;
    value: number;
    color: string;
    formattedValue: string;
  }[];
}> = ({ bars }) => {
  const max = Math.max(...bars.map((b) => b.value), 1);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="grid grid-cols-4 items-end gap-3 pt-4 sm:gap-5">
      {bars.map((bar) => {
        const heightPct = bar.value > 0 ? Math.max(12, Math.round((bar.value / max) * 100)) : 6;
        return (
          <div key={bar.id} className="group flex flex-col items-center">
            <div className="mb-2 text-center text-[11px] font-bold text-[#0D1B2A] tabular-nums">
              {bar.formattedValue}
            </div>
            <div className="flex h-36 w-full max-w-[68px] items-end rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/65 p-1.5">
              <div
                className="w-full rounded-lg transition-all duration-700 ease-out group-hover:opacity-90 motion-reduce:transition-none"
                style={{
                  height: mounted ? `${heightPct}%` : '0%',
                  background: `linear-gradient(180deg, ${bar.color} 0%, #1B263B 145%)`,
                }}
              />
            </div>
            <div className="mt-2.5 text-center text-[11px] font-medium text-[#415A77]">
              {bar.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};
