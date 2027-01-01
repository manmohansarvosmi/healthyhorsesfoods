import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  options: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, icon, options, className, id, value, defaultValue, onChange, disabled, name, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    const hiddenSelectRef = useRef<HTMLSelectElement | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [internalVal, setInternalVal] = useState<string>(
      value !== undefined
        ? String(value)
        : defaultValue !== undefined
          ? String(defaultValue)
          : options[0]?.value ?? ''
    );

    const isControlled = value !== undefined;
    const currentValue = isControlled ? String(value) : internalVal;

    // Keep internal display value synced when react-hook-form reset()/setValue mutates hidden <select>
    useLayoutEffect(() => {
      if (!isControlled && hiddenSelectRef.current) {
        const domVal = hiddenSelectRef.current.value;
        if (domVal !== internalVal) {
          setInternalVal(domVal);
        }
      }
    });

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
        const idx = options.findIndex((o) => o.value === currentValue);
        setActiveIndex(idx >= 0 ? idx : 0);
      }
    }, [open, options, currentValue]);

    const setMergedRef = (el: HTMLSelectElement | null) => {
      hiddenSelectRef.current = el;
      if (typeof ref === 'function') {
        ref(el);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLSelectElement | null>).current = el;
      }
    };

    const emitSelect = (nextValue: string) => {
      setOpen(false);
      if (hiddenSelectRef.current) {
        const nativeSetter = Object.getOwnPropertyDescriptor(
          window.HTMLSelectElement.prototype,
          'value'
        )?.set;
        nativeSetter?.call(hiddenSelectRef.current, nextValue);
      }
      if (!isControlled) {
        setInternalVal(nextValue);
      }
      if (onChange && hiddenSelectRef.current) {
        const event = {
          target: hiddenSelectRef.current,
          currentTarget: hiddenSelectRef.current,
        } as unknown as React.ChangeEvent<HTMLSelectElement>;
        onChange(event);
      }
    };

    const selectedOption = options.find((o) => o.value === currentValue);

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (disabled) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((prev) => (prev + 1) % Math.max(options.length, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((prev) => (prev - 1 + options.length) % Math.max(options.length, 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!open) setOpen(true);
        else if (activeIndex >= 0 && options[activeIndex]) emitSelect(options[activeIndex].value);
      }
    };

    return (
      <div className="w-full" ref={containerRef}>
        {label && (
          <label htmlFor={selectId} className="block text-[0.6875rem] font-semibold text-navy-800 mb-1.5 tracking-[0.01em]">
            {label}
          </label>
        )}

        {/* Hidden native select preserves React Hook Form register/reset/validation seamlessly */}
        <select
          ref={setMergedRef}
          name={name}
          value={isControlled ? value : undefined}
          defaultValue={!isControlled ? defaultValue : undefined}
          onChange={onChange}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          {...props}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="relative">
          <button
            id={selectId}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => !disabled && setOpen((o) => !o)}
            onKeyDown={handleKeyDown}
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left text-xs sm:text-sm font-medium text-navy-900 shadow-[0_1px_2px_rgba(24,24,31,0.03)] transition-all duration-150 focus:outline-none',
              open
                ? 'border-teal-600 ring-2 ring-teal-600/15'
                : 'border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/40',
              error && 'border-red-500 ring-red-500/15',
              disabled && 'cursor-not-allowed bg-slate-50 text-slate-400',
              className
            )}
          >
            <span className="flex items-center gap-2 min-w-0">
              {icon && (
                <span className="shrink-0 text-slate-400 flex items-center">{icon}</span>
              )}
              <span className={cn('truncate', !selectedOption && 'text-slate-400')}>
                {selectedOption ? selectedOption.label : 'Select...'}
              </span>
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150',
                open && 'rotate-180 text-teal-600'
              )}
            />
          </button>

          {open && (
            <div
              role="listbox"
              className="absolute left-0 right-0 top-full z-50 mt-1.5 min-w-[11.25rem] max-h-60 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(15,34,61,0.18),0_2px_6px_rgba(15,34,61,0.06)]"
            >
              {options.map((opt, idx) => {
                const isSelected = opt.value === currentValue;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => emitSelect(opt.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                      isSelected
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : isHighlighted
                          ? 'bg-slate-100/80 text-navy-900'
                          : 'text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-teal-600" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';
