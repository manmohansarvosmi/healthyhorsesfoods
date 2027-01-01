import React from 'react';
import { cn } from '../../utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-[0.6875rem] font-semibold text-navy-800 mb-1.5 tracking-[0.01em]">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 flex items-center">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(24,24,31,0.03)] transition-all hover:border-slate-300 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 disabled:bg-slate-50 disabled:text-slate-500',
              icon && 'pl-9',
              error && 'border-red-500 focus:border-red-500 focus:ring-red-500/15',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-[0.6875rem] font-medium text-red-600">{error}</p>}
        {!error && hint && <p className="mt-1 text-[0.6875rem] text-slate-500">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
