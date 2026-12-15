import React from 'react';
import {
  Briefcase,
  Building2,
  Cpu,
  Factory,
  Flame,
  Globe,
  GraduationCap,
  HardHat,
  HeartPulse,
  Landmark,
  Leaf,
  Server,
  ShoppingBag,
  Sun,
  Truck,
  Wrench,
} from 'lucide-react';
import { IndustryIconName, IndustryId } from '../../types/crm';
import { useCrmStore } from '../../store/useCrmStore';

export const RenderIndustryIcon: React.FC<{
  icon?: IndustryIconName;
  className?: string;
  style?: React.CSSProperties;
}> = ({ icon = 'briefcase', className = 'h-3.5 w-3.5', style }) => {
  switch (icon) {
    case 'flame':
      return <Flame className={className} style={style} />;
    case 'sun':
      return <Sun className={className} style={style} />;
    case 'cpu':
      return <Cpu className={className} style={style} />;
    case 'factory':
      return <Factory className={className} style={style} />;
    case 'hard-hat':
      return <HardHat className={className} style={style} />;
    case 'server':
      return <Server className={className} style={style} />;
    case 'heart-pulse':
      return <HeartPulse className={className} style={style} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} style={style} />;
    case 'truck':
      return <Truck className={className} style={style} />;
    case 'landmark':
      return <Landmark className={className} style={style} />;
    case 'graduation-cap':
      return <GraduationCap className={className} style={style} />;
    case 'leaf':
      return <Leaf className={className} style={style} />;
    case 'building':
      return <Building2 className={className} style={style} />;
    case 'wrench':
      return <Wrench className={className} style={style} />;
    case 'globe':
      return <Globe className={className} style={style} />;
    case 'briefcase':
    default:
      return <Briefcase className={className} style={style} />;
  }
};

export const IndustryIcon: React.FC<{ industry: IndustryId; className?: string }> = ({
  industry,
  className = 'h-3.5 w-3.5',
}) => {
  const { industries } = useCrmStore();
  const cfg = industries[industry];
  return <RenderIndustryIcon icon={cfg?.icon} className={className} />;
};

export const IndustryBadge: React.FC<{ industry: IndustryId; compact?: boolean }> = ({
  industry,
  compact = false,
}) => {
  const { industries } = useCrmStore();
  const cfg = industries[industry];
  if (!cfg) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C4A8] bg-[#EDE6D3] px-2.5 py-0.5 text-xs font-medium text-[#0D1B2A]">
        {industry}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C4A8] bg-[#EDE6D3] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[#0D1B2A]">
      <RenderIndustryIcon
        icon={cfg.icon}
        className="h-3 w-3 shrink-0"
        style={{ color: cfg.accentHex === '#D4C4A8' ? '#415A77' : cfg.accentHex }}
      />
      <span>{compact ? cfg.shortName : cfg.name}</span>
    </span>
  );
};
