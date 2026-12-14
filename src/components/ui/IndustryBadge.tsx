import React from 'react';
import {
  Briefcase,
  Cpu,
  Factory,
  Flame,
  HardHat,
  Server,
  Sun,
} from 'lucide-react';
import { IndustryId } from '../../types/crm';
import { INDUSTRIES } from '../../data/industries';

export const IndustryIcon: React.FC<{ industry: IndustryId; className?: string }> = ({
  industry,
  className = 'h-3.5 w-3.5',
}) => {
  switch (industry) {
    case 'oil-gas':
      return <Flame className={className} />;
    case 'solar':
      return <Sun className={className} />;
    case 'iot':
      return <Cpu className={className} />;
    case 'manufacturing':
      return <Factory className={className} />;
    case 'construction':
      return <HardHat className={className} />;
    case 'it-software':
      return <Server className={className} />;
    case 'general':
      return <Briefcase className={className} />;
  }
};

export const IndustryBadge: React.FC<{ industry: IndustryId; compact?: boolean }> = ({
  industry,
  compact = false,
}) => {
  const cfg = INDUSTRIES[industry];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.badgeBg} ${cfg.badgeText}`}
    >
      <IndustryIcon industry={industry} className="h-3 w-3 shrink-0" />
      <span>{compact ? cfg.shortName : cfg.name}</span>
    </span>
  );
};
