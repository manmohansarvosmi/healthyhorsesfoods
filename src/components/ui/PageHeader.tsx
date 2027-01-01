import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, icon, actions }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-2.5">
    <div className="flex items-center gap-3 min-w-0">
      {icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-50 to-teal-50 border border-slate-200/90 text-navy-800 shadow-[0_1px_2px_rgba(15,34,61,0.04)]">
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <h1 className="font-display text-lg sm:text-xl font-bold text-navy-900 tracking-tight truncate leading-snug">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500 truncate">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);
