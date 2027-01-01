import React, { useEffect } from 'react';
import {
  X,
  UserPlus,
  Users,
  Building2,
  GitBranch,
  Receipt,
  FileText,
  ShoppingCart,
  Package,
  Truck,
  Utensils,
  Factory,
  Clock,
  CalendarOff,
  Wallet,
  Landmark,
  CheckSquare,
  Sparkles,
  FileBadge2,
  Stethoscope,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  iconTone?: 'brand' | 'danger' | 'success' | 'warning' | 'neutral';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const TONE_CLASSES: Record<NonNullable<ModalProps['iconTone']>, string> = {
  brand: 'bg-white border-teal-200/80 text-teal-700',
  danger: 'bg-red-50 border-red-200/80 text-red-600',
  success: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
  warning: 'bg-amber-50 border-amber-200/80 text-amber-700',
  neutral: 'bg-white border-slate-200/90 text-navy-700',
};

function resolveAutoIcon(title: string): React.ReactNode {
  const t = title.toLowerCase();
  const cls = 'h-4 w-4';
  if (t.includes('refund') || t.includes('reverse')) return <RotateCcw className={cls} />;
  if (t.includes('patient') || t.includes('admit')) return <Stethoscope className={cls} />;
  if (t.includes('employee') && t.includes('add')) return <UserPlus className={cls} />;
  if (t.includes('employee') || t.includes('staff')) return <Users className={cls} />;
  if (t.includes('document') || t.includes('kyc')) return <FileBadge2 className={cls} />;
  if (t.includes('branch')) return <GitBranch className={cls} />;
  if (t.includes('hospital')) return <Building2 className={cls} />;
  if (t.includes('payslip') || t.includes('salary') || t.includes('advance') || t.includes('loan')) return <Wallet className={cls} />;
  if (t.includes('bank') || t.includes('payment') || t.includes('transfer')) return <Landmark className={cls} />;
  if (t.includes('receipt') || t.includes('invoice') || t.includes('voucher') || t.includes('kot')) return <Receipt className={cls} />;
  if (t.includes('purchase') || t.includes('vendor') || t.includes('requisition') || t.includes('grn') || t.includes(' po')) return <ShoppingCart className={cls} />;
  if (t.includes('stock') || t.includes('item') || t.includes('inventory') || t.includes('warehouse')) return <Package className={cls} />;
  if (t.includes('delivery') || t.includes('dispatch') || t.includes('qr')) return <Truck className={cls} />;
  if (t.includes('diet') || t.includes('recipe') || t.includes('meal') || t.includes('kitchen')) return <Utensils className={cls} />;
  if (t.includes('production') || t.includes('batch')) return <Factory className={cls} />;
  if (t.includes('punch') || t.includes('shift') || t.includes('attendance')) return <Clock className={cls} />;
  if (t.includes('leave')) return <CalendarOff className={cls} />;
  if (t.includes('task')) return <CheckSquare className={cls} />;
  if (t.includes('journal') || t.includes('ledger')) return <FileText className={cls} />;
  return <Sparkles className={cls} />;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  iconTone = 'brand',
  size = 'md',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'animate-modal-in flex max-h-[90vh] w-full flex-col rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_64px_-16px_rgba(24,24,31,0.28),0_6px_20px_-6px_rgba(181,11,118,0.1)] overflow-hidden',
          sizes[size]
        )}
      >
        {/* Modern tinted header with icon well */}
        <div
          className={cn(
            'flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 sm:px-6 py-4',
            iconTone === 'danger'
              ? 'bg-gradient-to-r from-red-50/80 via-white to-white'
              : 'bg-gradient-to-r from-teal-50/75 via-white to-[#faf6fa]'
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs',
                TONE_CLASSES[iconTone]
              )}
            >
              {icon || resolveAutoIcon(title)}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-navy-900 tracking-tight truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="mt-0.5 text-[0.6875rem] sm:text-xs text-slate-500 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-slate-200 hover:bg-white hover:text-navy-900 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 bg-white">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 bg-slate-50/80 px-5 sm:px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
