import React from 'react';

type Tone = 'sage' | 'blue' | 'navy' | 'beige';

const TONE_MAP: Record<Tone, string> = {
  sage: 'bg-[#778D7A]/25 text-[#0D1B2A] border-[#778D7A]/60',
  blue: 'bg-[#415A77]/15 text-[#0D1B2A] border-[#415A77]/45',
  navy: 'bg-[#1B263B] text-[#F4F1DE] border-[#0D1B2A]',
  beige: 'bg-[#D4C4A8]/65 text-[#0D1B2A] border-[#D4C4A8]',
};

const DOT_MAP: Record<Tone, string> = {
  sage: 'bg-[#778D7A]',
  blue: 'bg-[#415A77]',
  navy: 'bg-[#D4C4A8]',
  beige: 'bg-[#1B263B]',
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
    s.includes('qualified')
  ) {
    return 'sage';
  }
  if (
    s.includes('critical') ||
    s.includes('alert') ||
    s.includes('urgent') ||
    s.includes('disqualified') ||
    s.includes('attention') ||
    s.includes('hold') ||
    s.includes('high') ||
    s.includes('review')
  ) {
    return 'navy';
  }
  if (
    s.includes('progress') ||
    s.includes('onboarding') ||
    s.includes('proposal') ||
    s.includes('contacted')
  ) {
    return 'blue';
  }
  return 'beige';
}

export const StatusBadge: React.FC<{
  label: string;
  tone?: Tone;
  showDot?: boolean;
}> = ({ label, tone, showDot = true }) => {
  const resolved = tone ?? inferStatusTone(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_MAP[resolved]}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[resolved]}`} aria-hidden="true" />}
      {label}
    </span>
  );
};
