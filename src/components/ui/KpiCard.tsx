import React from 'react';
import { LucideIcon, TrendingDown, TrendingUp } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  subtitle?: string;
  icon: LucideIcon;
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  delta,
  positive = true,
  subtitle,
  icon: Icon,
  onClick,
}) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors ${
        onClick ? 'cursor-pointer hover:border-[#2563EB]/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-[#64748B]">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#172554] ring-1 ring-[#E2E8F0]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
          {value}
        </span>
        {delta && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
              positive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {delta}
          </span>
        )}
      </div>
      {subtitle && <p className="mt-1.5 text-xs text-[#64748B]">{subtitle}</p>}
    </Tag>
  );
};
