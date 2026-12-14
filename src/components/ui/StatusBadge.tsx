import React from 'react';

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

const TONE_MAP: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_MAP: Record<Tone, string> = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  blue: 'bg-blue-600',
  slate: 'bg-slate-400',
};

export function inferStatusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (
    s.includes('active') ||
    s.includes('operational') ||
    s.includes('on track') ||
    s.includes('won') ||
    s.includes('completed') ||
    s.includes('done') ||
    s.includes('converted') ||
    s.includes('positive') ||
    s.includes('qualified')
  ) {
    return 'green';
  }
  if (
    s.includes('risk') ||
    s.includes('critical') ||
    s.includes('alert') ||
    s.includes('urgent') ||
    s.includes('churned') ||
    s.includes('disqualified') ||
    s.includes('action required')
  ) {
    return 'red';
  }
  if (
    s.includes('attention') ||
    s.includes('review') ||
    s.includes('hold') ||
    s.includes('high') ||
    s.includes('proposal')
  ) {
    return 'amber';
  }
  if (s.includes('onboarding') || s.includes('progress') || s.includes('new') || s.includes('contacted')) {
    return 'blue';
  }
  return 'slate';
}

export const StatusBadge: React.FC<{
  label: string;
  tone?: Tone;
  showDot?: boolean;
}> = ({ label, tone, showDot = true }) => {
  const resolved = tone ?? inferStatusTone(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_MAP[resolved]}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[resolved]}`} />}
      {label}
    </span>
  );
};
