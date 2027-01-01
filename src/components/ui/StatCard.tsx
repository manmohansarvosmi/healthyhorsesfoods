import React from 'react';
import { cn } from '../../utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: 'navy' | 'teal' | 'amber' | 'red' | 'slate';
  icon?: React.ReactNode;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  accent = 'navy',
  icon,
  onClick,
}) => {
  const valueTone = {
    navy: 'text-navy-900',
    teal: 'text-teal-700',
    amber: 'text-amber-700',
    red: 'text-red-700',
    slate: 'text-slate-900',
  }[accent];

  const iconTone = {
    navy: 'bg-navy-50 text-navy-700',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    slate: 'bg-slate-100 text-slate-600',
  }[accent];

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group relative w-full rounded-xl p-4 text-left erp-surface',
        onClick && 'erp-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
        {icon && (
          <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors', iconTone)}>
            {icon}
          </span>
        )}
      </div>
      <p className={cn('mt-2 font-display text-2xl font-bold tabular-nums tracking-tight leading-none', valueTone)}>
        {value}
      </p>
      {subtext && <p className="mt-2 text-[0.6875rem] text-slate-500 truncate">{subtext}</p>}
    </Tag>
  );
};
