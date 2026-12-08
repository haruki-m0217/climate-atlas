import React from 'react';
import { Check, CircleDashed, RotateCcw } from 'lucide-react';
import type { MasteryStatus } from '../types/climate';

interface MasteryBadgeProps {
  status: MasteryStatus;
  compact?: boolean;
}

const BADGE_STYLE: Record<
  MasteryStatus,
  { label: string; className: string; Icon: React.FC<{ className?: string }> }
> = {
  unattempted: {
    label: '未挑戦',
    className: 'border-stone-200 bg-stone-50 text-stone-600',
    Icon: CircleDashed,
  },
  review: {
    label: '要復習',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
    Icon: RotateCcw,
  },
  mastered: {
    label: '習得済み',
    className: 'border-teal-200 bg-teal-50 text-teal-800',
    Icon: Check,
  },
};

export const MasteryBadge: React.FC<MasteryBadgeProps> = ({ status, compact = false }) => {
  const cfg = BADGE_STYLE[status];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-medium ${cfg.className} ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <Icon className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
      {cfg.label}
    </span>
  );
};
