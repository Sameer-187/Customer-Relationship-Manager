import React, { useEffect, useState } from 'react';
import { LucideIcon } from 'lucide-react';

export type KpiAccent = 'navy' | 'blue' | 'sage' | 'beige';

interface KpiCardProps {
  label: string;
  value: string;
  numericValue?: number;
  formatAnimated?: (n: number) => string;
  subtitle?: string;
  icon: LucideIcon;
  accent?: KpiAccent;
  onClick?: () => void;
}

const CARD_STYLE_MAP: Record<
  KpiAccent,
  {
    surface: string;
    bar: string;
    label: string;
    value: string;
    subtitle: string;
    iconWrap: string;
  }
> = {
  navy: {
    surface: 'crm-dark-card',
    bar: 'from-[#415A77] to-[#778D7A]',
    label: 'text-[#D4C4A8]',
    value: 'text-[#FFFFFF]',
    subtitle: 'text-[#F4F1DE]/80',
    iconWrap: 'bg-[#1B263B] text-[#D4C4A8] border-[#415A77]',
  },
  blue: {
    surface: 'crm-card',
    bar: 'from-[#415A77] to-[#1B263B]',
    label: 'text-[#415A77]',
    value: 'text-[#0D1B2A]',
    subtitle: 'text-[#1B263B]/80',
    iconWrap: 'bg-[#415A77] text-white border-[#415A77]',
  },
  sage: {
    surface: 'crm-card',
    bar: 'from-[#778D7A] to-[#415A77]',
    label: 'text-[#415A77]',
    value: 'text-[#0D1B2A]',
    subtitle: 'text-[#1B263B]/80',
    iconWrap: 'bg-[#778D7A] text-[#0D1B2A] border-[#778D7A]',
  },
  beige: {
    surface: 'crm-beige-card',
    bar: 'from-[#1B263B] to-[#415A77]',
    label: 'text-[#1B263B]',
    value: 'text-[#0D1B2A]',
    subtitle: 'text-[#1B263B]/85',
    iconWrap: 'bg-[#0D1B2A] text-[#F4F1DE] border-[#0D1B2A]',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  numericValue,
  formatAnimated,
  subtitle,
  icon: Icon,
  accent = 'blue',
  onClick,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const style = CARD_STYLE_MAP[accent];

  useEffect(() => {
    if (numericValue === undefined || !formatAnimated) {
      setDisplayValue(value);
      return;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || numericValue === 0) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const duration = 620;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(numericValue * eased);
      setDisplayValue(formatAnimated(current));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericValue, value, formatAnimated]);

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`${style.surface} relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left ${
        onClick
          ? 'crm-card-hover cursor-pointer active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[#415A77]'
          : ''
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.bar}`}
      />
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className={`text-xs font-semibold ${style.label}`}>{label}</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-xs ${style.iconWrap}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${style.value}`}>
        {displayValue}
      </div>
      {subtitle && <p className={`mt-1.5 text-xs ${style.subtitle}`}>{subtitle}</p>}
    </Tag>
  );
};
