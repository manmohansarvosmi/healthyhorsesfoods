import React from 'react';
import { cn } from '../../utils/cn';

interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, className }) => (
  <div className={cn('w-full', className)}>
    <div
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-100/80 p-1"
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1',
              active
                ? 'bg-white text-navy-900 font-semibold shadow-sm ring-1 ring-slate-200/80'
                : 'text-slate-600 hover:text-navy-900 hover:bg-white/60'
            )}
          >
            {tab.icon && (
              <span className={cn('shrink-0', active ? 'text-teal-600' : 'text-slate-400')}>
                {tab.icon}
              </span>
            )}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'inline-flex min-w-[1.125rem] items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold tabular-nums leading-none',
                  active
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-200/90 text-slate-600'
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);
