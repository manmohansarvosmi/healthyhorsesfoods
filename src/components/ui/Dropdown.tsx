import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  icon?: React.ReactNode;
}

interface DropdownProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
  className?: string;
  menuClassName?: string;
  ariaLabel?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  disabled = false,
  align = 'left',
  size = 'sm',
  className,
  menuClassName,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [open, options, value]);

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((prev) => (prev + 1) % Math.max(options.length, 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % Math.max(options.length, 1));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (activeIndex >= 0 && options[activeIndex]) {
        handleSelect(options[activeIndex].value);
      }
    }
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block min-w-0', className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-lg border bg-white text-left font-medium text-navy-900 shadow-[0_1px_2px_rgba(15,34,61,0.03)] transition-all duration-150 focus:outline-none',
          size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm',
          open
            ? 'border-teal-600 ring-2 ring-teal-600/15 bg-white'
            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/40',
          disabled && 'cursor-not-allowed bg-slate-50 text-slate-400 hover:border-slate-200'
        )}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          {selected?.badge && (
            <span className="inline-flex shrink-0 items-center rounded bg-navy-50 px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-navy-700">
              {selected.badge}
            </span>
          )}
          {selected?.icon && <span className="shrink-0 text-slate-500">{selected.icon}</span>}
          <span className={cn('truncate', !selected && 'text-slate-400')}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150',
            open && 'rotate-180 text-teal-600'
          )}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          className={cn(
            'absolute top-full z-50 mt-1.5 min-w-[14.375rem] max-h-72 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,34,61,0.18),0_2px_6px_rgba(15,34,61,0.06)]',
            align === 'right' ? 'right-0' : 'left-0',
            menuClassName
          )}
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">No options</p>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                    isSelected
                      ? 'bg-teal-50 text-teal-800 font-semibold'
                      : isHighlighted
                        ? 'bg-slate-100/80 text-navy-900'
                        : 'text-slate-700 hover:bg-slate-50'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {opt.badge && (
                      <span
                        className={cn(
                          'inline-flex shrink-0 items-center rounded px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold',
                          isSelected
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className={cn('block truncate text-[0.625rem] font-normal', isSelected ? 'text-teal-700/80' : 'text-slate-400')}>
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-teal-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
